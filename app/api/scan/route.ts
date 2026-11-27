import { NextResponse } from "next/server";

export type RiskLevel = "Safe" | "Suspicious" | "High Risk";

export interface ScanFinding {
  category: "URL & Domain" | "Social Engineering" | "Mobile Money & Banking" | "Transport & SSL";
  severity: "info" | "warning" | "danger";
  message: string;
}

export interface ScanResult {
  verdict: RiskLevel;
  score: number; // 0 (safe) to 100 (high risk)
  extractedUrls: string[];
  findings: ScanFinding[];
  recommendations: string[];
}

const SUSPICIOUS_TLDS = [
  ".xyz",
  ".top",
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".gq",
  ".icu",
  ".buzz",
  ".click",
  ".work",
  ".loan",
  ".win",
  ".vip",
  ".rest",
  ".shop",
];

const URL_SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "is.gd",
  "cutt.ly",
  "shorturl.at",
  "rebrand.ly",
  "ow.ly",
];

const IMPERSONATED_BRANDS = [
  { brand: "Safaricom / M-Pesa", pattern: /safaricom|m-?pesa|fuliza|mshwari|kcb\s*m-?pesa/i, officialDomains: ["safaricom.co.ke", "m-pesa.africa"] },
  { brand: "Equity Bank", pattern: /equity\s*bank|eazzy|equitel/i, officialDomains: ["equitygroupholdings.com", "equitybankgroup.com"] },
  { brand: "KCB Bank", pattern: /\bkcb\b|vooma/i, officialDomains: ["kcbgroup.com"] },
  { brand: "Co-operative Bank", pattern: /co-?op\s*bank|mco-?op/i, officialDomains: ["co-opbank.co.ke"] },
  { brand: "eCitizen / Government", pattern: /ecitizen|kra\b|itax|ntsa|helb|sha\b|nhif/i, officialDomains: ["ecitizen.go.ke", "kra.go.ke", "ntsa.go.ke", "helb.co.ke", "sha.go.ke"] },
];

const SCAM_PHRASES: { pattern: RegExp; weight: number; reason: string; category: ScanFinding["category"] }[] = [
  {
    pattern: /(share|enter|send|confirm|reply\s+with)\s+(your\s+)?(m-?pesa\s+)?(pin|otp|one-?time\s+password|password)/i,
    weight: 45,
    reason: "Asks for a PIN, OTP, or password—legitimate banks, telcos, and government agencies never ask for these.",
    category: "Mobile Money & Banking",
  },
  {
    pattern: /(congratulations|you\s+have\s+won|selected\s+to\s+receive|claim\s+your\s+(reward|bonus|grant|loan|airtime))/i,
    weight: 30,
    reason: "Uses unsolicited prize, bonus, grant, or instant-loan bait language.",
    category: "Social Engineering",
  },
  {
    pattern: /(account\s+(will\s+be\s+)?(suspended|blocked|deactivated|frozen)|urgent\s+action\s+required|within\s+\d+\s+(hours?|mins?|minutes?))/i,
    weight: 25,
    reason: "Creates artificial urgency or threatens account suspension to rush you into clicking.",
    category: "Social Engineering",
  },
  {
    pattern: /(confirmed\.\s*ksh|reversal|wrong\s+number|please\s+refund|send\s+back\s+to)/i,
    weight: 25,
    reason: "Matches common fake M-Pesa confirmation or reversal social-engineering phrasing.",
    category: "Mobile Money & Banking",
  },
  {
    pattern: /(processing\s+fee|activation\s+fee|registration\s+fee|pay\s+ksh\s*\d+\s+to\s+(unlock|receive|claim))/i,
    weight: 35,
    reason: "Requests an upfront fee to unlock a loan, job, or reward.",
    category: "Mobile Money & Banking",
  },
];

function extractUrls(input: string): string[] {
  const urlRegex = /\b((?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+)/gi;
  const matches = input.match(urlRegex) || [];
  return Array.from(
    new Set(
      matches.map((raw) => {
        const cleaned = raw.replace(/[),.;!?]+$/, "");
        return cleaned.startsWith("http://") || cleaned.startsWith("https://")
          ? cleaned
          : `https://${cleaned}`;
      })
    )
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = typeof body?.input === "string" ? body.input.trim() : "";

    if (!input) {
      return NextResponse.json(
        { error: "Paste a suspicious link or SMS message to scan." },
        { status: 400 }
      );
    }

    let score = 0;
    const findings: ScanFinding[] = [];
    const extractedUrls = extractUrls(input);

    // 1. Check text/SMS social-engineering & mobile money patterns
    for (const rule of SCAM_PHRASES) {
      if (rule.pattern.test(input)) {
        score += rule.weight;
        findings.push({
          category: rule.category,
          severity: rule.weight >= 35 ? "danger" : "warning",
          message: rule.reason,
        });
      }
    }

    // 2. Inspect every extracted URL
    for (const urlStr of extractedUrls) {
      let parsed: URL;
      try {
        parsed = new URL(urlStr);
      } catch {
        score += 25;
        findings.push({
          category: "URL & Domain",
          severity: "warning",
          message: `Malformed URL structure detected: ${urlStr}`,
        });
        continue;
      }

      const hostname = parsed.hostname.toLowerCase();

      if (parsed.protocol === "http:") {
        score += 20;
        findings.push({
          category: "Transport & SSL",
          severity: "warning",
          message: `Unencrypted HTTP link (${hostname})—never enter personal details or passwords on non-HTTPS sites.`,
        });
      }

      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
        score += 40;
        findings.push({
          category: "URL & Domain",
          severity: "danger",
          message: `Raw IP address used instead of a registered domain name (${hostname}).`,
        });
      }

      if (URL_SHORTENERS.some((shortener) => hostname === shortener || hostname.endsWith(`.${shortener}`))) {
        score += 20;
        findings.push({
          category: "URL & Domain",
          severity: "warning",
          message: `Uses a URL shortener (${hostname}) that hides the true destination website.`,
        });
      }

      if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
        score += 25;
        findings.push({
          category: "URL & Domain",
          severity: "warning",
          message: `Uses a high-risk top-level domain (${hostname}) frequently abused in phishing campaigns.`,
        });
      }

      if (hostname.includes("xn--")) {
        score += 40;
        findings.push({
          category: "URL & Domain",
          severity: "danger",
          message: `Internationalized Punycode domain (${hostname}) detected—often used to spoof lookalike characters.`,
        });
      }

      if (hostname.split(".").length >= 4) {
        score += 15;
        findings.push({
          category: "URL & Domain",
          severity: "warning",
          message: `Deeply nested subdomains (${hostname}) often used to disguise untrusted hosts.`,
        });
      }

      // Check brand impersonation against official domains
      for (const item of IMPERSONATED_BRANDS) {
        const mentionsBrandInInput = item.pattern.test(input) || item.pattern.test(hostname);
        const matchesOfficial = item.officialDomains.some(
          (official) => hostname === official || hostname.endsWith(`.${official}`)
        );

        if (mentionsBrandInInput && !matchesOfficial) {
          score += 45;
          findings.push({
            category: "URL & Domain",
            severity: "danger",
            message: `Mentions ${item.brand}, but the domain (${hostname}) does not match official ${item.brand} domains (${item.officialDomains.join(", ")}).`,
          });
        }
      }
    }

    const cappedScore = Math.min(100, score);
    const verdict: RiskLevel =
      cappedScore >= 50 ? "High Risk" : cappedScore >= 20 ? "Suspicious" : "Safe";

    if (findings.length === 0) {
      findings.push({
        category: "URL & Domain",
        severity: "info",
        message: "No common phishing keywords, URL shorteners, or brand-spoofing domains were detected in this text.",
      });
    }

    const recommendations =
      verdict === "High Risk"
        ? [
            "Do NOT click the link, reply to the message, or enter your PIN/OTP.",
            "Verify directly using official apps (e.g., M-Pesa app, official bank app, or typed .go.ke address).",
            "Forward fraudulent SMS messages to 333 (Safaricom) or report to KE-CIRT/CC (incidents@ke-cirt.go.ke).",
          ]
        : verdict === "Suspicious"
        ? [
            "Proceed with caution—verify the sender through an independent, official phone number before taking action.",
            "Avoid entering personal ID numbers, passwords, or payment details on shortened or unfamiliar links.",
          ]
        : [
            "No obvious red flags found, but always double-check sender identity before sending money or sharing personal info.",
          ];

    const result: ScanResult = {
      verdict,
      score: cappedScore,
      extractedUrls,
      findings,
      recommendations,
    };

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to analyze input right now. Please try again." },
      { status: 500 }
    );
  }
}