export interface ThreatIndicator {
  label: string;
  detail: string;
  points: number;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const urlCache = new Map<string, CacheEntry<ThreatIndicator[]>>();
const domainAgeCache = new Map<string, CacheEntry<ThreatIndicator[]>>();

// Guard VirusTotal free tier (4 requests / minute)
const vtRequestTimestamps: number[] = [];

function canCallVirusTotal(): boolean {
  const now = Date.now();
  while (vtRequestTimestamps.length > 0 && now - vtRequestTimestamps[0] > 60_000) {
    vtRequestTimestamps.shift();
  }
  if (vtRequestTimestamps.length >= 4) {
    return false;
  }
  vtRequestTimestamps.push(now);
  return true;
}

function toBase64Url(input: string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function getRegistrableDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split(".").filter(Boolean);
  if (parts.length <= 2) return hostname.toLowerCase();
  // Handle common second-level ccTLDs like .co.ke, .ac.ke, .or.ke, .co.uk
  const sldSet = new Set(["co", "ac", "or", "go", "ne", "me", "org", "com", "net"]);
  if (parts.length >= 3 && sldSet.has(parts[parts.length - 2])) {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

async function checkGoogleSafeBrowsing(targetUrl: string): Promise<ThreatIndicator[]> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          client: {
            clientId: "taptrap-scam-detector",
            clientVersion: "2.0.0",
          },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url: targetUrl }],
          },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) return [];
    const data = (await res.json()) as {
      matches?: Array<{ threatType?: string }>;
    };

    if (Array.isArray(data.matches) && data.matches.length > 0) {
      const types = Array.from(
        new Set(data.matches.map((m) => m.threatType || "SOCIAL_ENGINEERING"))
      ).join(", ");
      return [
        {
          label: "Flagged by Google Safe Browsing",
          detail: `Live threat feed matched active danger category: ${types}.`,
          points: 60,
        },
      ];
    }
  } catch {
    // Ignore timeout or transient network failure
  }

  return [];
}

async function checkVirusTotal(targetUrl: string): Promise<ThreatIndicator[]> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey || !canCallVirusTotal()) return [];

  try {
    const urlId = toBase64Url(targetUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      method: "GET",
      headers: {
        "x-apikey": apiKey,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return [];

    const payload = (await res.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: {
            malicious?: number;
            suspicious?: number;
          };
        };
      };
    };

    const stats = payload.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;

    if (malicious >= 2) {
      return [
        {
          label: `Flagged malicious on VirusTotal (${malicious} engines)`,
          detail: `${malicious} security vendor(s) and ${suspicious} suspicious flag(s) reported this URL.`,
          points: 60,
        },
      ];
    }

    if (malicious === 1 || suspicious >= 2) {
      return [
        {
          label: "Suspicious reputation on VirusTotal",
          detail: `Security scanners flagged ${malicious} malicious and ${suspicious} suspicious detection(s).`,
          points: 30,
        },
      ];
    }
  } catch {
    // Ignore timeout or transient network failure
  }

  return [];
}

async function checkDomainAgeRdap(hostname: string): Promise<ThreatIndicator[]> {
  const rootDomain = getRegistrableDomain(hostname);

  // Skip reserved/example test domains
  if (
    rootDomain.endsWith(".example.com") ||
    rootDomain.endsWith(".example.org") ||
    rootDomain.endsWith(".example.net") ||
    rootDomain.endsWith(".test") ||
    rootDomain.endsWith(".invalid") ||
    rootDomain === "example.com" ||
    rootDomain === "example.org" ||
    rootDomain === "example.net"
  ) {
    return [];
  }

  const now = Date.now();
  const cached = domainAgeCache.get(rootDomain);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const findings: ThreatIndicator[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(rootDomain)}`, {
      method: "GET",
      headers: { Accept: "application/rdap+json, application/json" },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        events?: Array<{ eventAction?: string; eventDate?: string }>;
      };

      const regEvent = data.events?.find(
        (e) =>
          e.eventAction === "registration" ||
          e.eventAction === "registered"
      );

      if (regEvent?.eventDate) {
        const createdMs = Date.parse(regEvent.eventDate);
        if (!Number.isNaN(createdMs)) {
          const ageDays = Math.floor((now - createdMs) / (1000 * 60 * 60 * 24));
          if (ageDays >= 0 && ageDays <= 30) {
            findings.push({
              label: `Newly registered domain (${ageDays} day${ageDays === 1 ? "" : "s"} old)`,
              detail: `${rootDomain} was registered very recently—newly created domains are heavily used in phishing campaigns.`,
              points: 28,
            });
          } else if (ageDays > 30 && ageDays <= 90) {
            findings.push({
              label: `Young domain (${ageDays} days old)`,
              detail: `${rootDomain} was registered less than 3 months ago. Verify carefully before trusting.`,
              points: 15,
            });
          }
        }
      }
    }
  } catch {
    // RDAP not available for all TLDs; skip silently
  }

  domainAgeCache.set(rootDomain, {
    value: findings,
    expiresAt: now + CACHE_TTL_MS,
  });

  return findings;
}

export async function runThreatIntelligenceChecks(
  targetUrl: string,
  finalHostname: string
): Promise<ThreatIndicator[]> {
  const cacheKey = `${targetUrl}::${finalHostname}`;
  const now = Date.now();
  const cached = urlCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const [gsbResults, vtResults, rdapResults] = await Promise.all([
    checkGoogleSafeBrowsing(targetUrl),
    checkVirusTotal(targetUrl),
    checkDomainAgeRdap(finalHostname),
  ]);

  const combined = [...gsbResults, ...vtResults, ...rdapResults];

  urlCache.set(cacheKey, {
    value: combined,
    expiresAt: now + CACHE_TTL_MS,
  });

  return combined;
}