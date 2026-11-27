export interface ScanIndicator {
  label: string;
  detail: string;
  points: number;
}

export interface GuidanceSection {
  heading: string;
  items: string[];
}

export interface ScanResult {
  input: string;
  isScamDetected: boolean;
  riskScore: number;
  riskTier: "LOW RISK" | "MODERATE RISK" | "HIGH RISK";
  verdictTitle: string;
  verdictDescription: string;
  educationSummary: string;
  guidanceSections: GuidanceSection[];
  links: string[];
  indicators: ScanIndicator[];
  checkedLiveLinks?: boolean;
}

export const SAMPLE_SCAM_SMS =
  "CONGRATULATIONS! You qualify for an instant KSh 45,000 loan with zero paperwork. Claim reward now at https://bit.ly/3xClaimFast99 before offer expires today.";

export const SAMPLE_LOAN_BAIT =
  "URGENT: Your account is suspended! Verify your PIN and ID immediately at http://secure-verify-help.xyz/login or lose access in 2 hours.";

export const SAMPLE_SAFE_LINK =
  "Lab session starts at 2:00 PM today. Reference guide: https://example.org/guide";

export const SCAM_EDUCATION_SECTIONS: GuidanceSection[] = [
  {
    heading: "Why This Message Is Dangerous",
    items: [
      "Attackers manufacture artificial urgency or exciting windfalls (instant loans, cash prizes, reversals, or account lockouts) so you act before pausing to verify.",
      "Links in suspicious texts often lead to look-alike login pages, credential harvesters, advance-fee traps, or redirect chains designed to capture PINs, passwords, or OTPs.",
    ],
  },
  {
    heading: "Immediate Action Steps",
    items: [
      "Do not click any links, reply to the sender, or call phone numbers listed inside the suspicious message.",
      "If you already entered a PIN, password, ID details, or one-time code, change your credentials immediately from a trusted device and contact your bank, mobile money provider, or platform support.",
      "Block the sender number and report/delete the message so you do not tap it by accident later.",
    ],
  },
  {
    heading: "How to Verify Safely",
    items: [
      "Open the official app or type the known official website address yourself rather than following SMS or chat shortcuts.",
      "Check account status or loan/service offers directly inside your verified account dashboard or official customer care line.",
    ],
  },
];

export const SAFE_EDUCATION_SECTIONS: GuidanceSection[] = [
  {
    heading: "What This Heuristic Check Means",
    items: [
      "No high-pressure urgency cues, credential traps, or known high-risk lure patterns were triggered in the text you pasted.",
      "Heuristic scanning helps spot common red flags quickly, though no automated check can guarantee 100% safety on every link.",
    ],
  },
  {
    heading: "Smart Habits Before Tapping Any Link",
    items: [
      "Confirm the sender or context matches what you were expecting (for example, a real class, colleague, or service you actively use).",
      "Inspect the full domain name carefully for typosquatting, extra hyphens, or unexpected subdomains before signing in anywhere.",
    ],
  },
  {
    heading: "When to Stay Cautious Anyway",
    items: [
      "Even harmless-looking messages can be compromised if a trusted contact's account was hijacked or a link redirects later.",
      "Never enter sensitive personal IDs, banking PINs, or verification codes on unfamiliar pages—even if the surrounding message sounds routine.",
    ],
  },
];

function normalizeObfuscatedText(text: string): string {
  return text
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/[@]/g, "a")
    .replace(/[$]/g, "s");
}

function extractHostname(rawUrl: string): string | null {
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    const parsed = new URL(withProtocol);
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function analyzeText(
  rawText: string,
  extraIndicators: ScanIndicator[] = [],
  checkedLiveLinks = false
): ScanResult {
  const input = rawText.trim();
  const lower = input.toLowerCase();
  const normalizedLower = normalizeObfuscatedText(lower);

  const urlRegex =
    /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\b(?:\/[^\s]*)?)/gi;
  const links = Array.from(new Set(input.match(urlRegex) ?? []));

  const indicators: ScanIndicator[] = [];

  // 1. Urgency & pressure cues
  const hasUrgency =
    /\b(urgent|urgently|immediately|expires today|last chance|suspended|locked|final warning|act now|within \d+\s*(hours?|mins?|minutes?)|account restricted|verify now)\b/i.test(
      normalizedLower
    );
  if (hasUrgency) {
    indicators.push({
      label: "Urgent pressure language",
      detail: "Scams push quick action before you verify the sender.",
      points: 18,
    });
  }

  // 2. Reward, loan, fee, or money lures (fixed standalone 'free' & 'instant')
  const hasFinancialHook =
    /\b(congratulations|winner|won|prize|reward|free|instant|loan|ksh|kes|free money|claim now|bonus|grant|zero paperwork|processing fee|registration fee|refund|reversal)\b/i.test(
      normalizedLower
    );
  if (hasFinancialHook) {
    indicators.push({
      label: "Unsolicited reward, loan, or fee lure",
      detail:
        "Unexpected prizes, instant loans, refunds, or upfront fee requests are common lures.",
      points: 20,
    });
  }

  // 3. Credential or sensitive personal info requests
  const hasCredentialBait =
    /\b(pin|password|otp|one.?time.?code|verification code|cvv|id number|national id|passport|bank account|card number)\b/i.test(
      normalizedLower
    );
  if (hasCredentialBait) {
    indicators.push({
      label: "Credential or sensitive info request",
      detail:
        "Requests for PINs, passwords, OTPs, or ID numbers strongly signal phishing.",
      points: 25,
    });
  }

  // 4. Link & domain anatomy checks
  for (const url of links) {
    const host = extractHostname(url);
    if (!host) continue;

    if (
      /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|rb\.gy|cutt\.ly|is\.gd|s\.id|tiny\.cc)$/i.test(
        host
      )
    ) {
      indicators.push({
        label: `Shortened link (${host})`,
        detail: "URL shorteners hide the final destination until clicked.",
        points: 18,
      });
    }

    if (
      /\.(xyz|top|click|gq|tk|ml|ga|cf|zip|mov|icu|rest|cam|loan|cfd)$/i.test(
        host
      )
    ) {
      indicators.push({
        label: `High-risk domain ending (${host})`,
        detail:
          "Certain cheap or newly abused domain extensions appear frequently in short-lived scams.",
        points: 20,
      });
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      indicators.push({
        label: `Raw IP address link (${host})`,
        detail:
          "Legitimate consumer services rarely send links using raw IP addresses instead of a domain.",
        points: 22,
      });
    }

    if (host.includes("xn--")) {
      indicators.push({
        label: `Punycode look-alike domain (${host})`,
        detail:
          "Punycode domains can visually mimic familiar brands using look-alike characters.",
        points: 25,
      });
    }

    const labels = host.split(".");
    if (labels.length >= 4 || (host.includes("-") && labels.length >= 3)) {
      indicators.push({
        label: `Complex or hyphenated domain (${host})`,
        detail:
          "Attackers often chain extra words or hyphens onto domains to look official.",
        points: 12,
      });
    }
  }

  // 5. Compound risk boost when urgency + link + financial/credential bait appear together
  if (
    hasUrgency &&
    links.length > 0 &&
    (hasFinancialHook || hasCredentialBait)
  ) {
    indicators.push({
      label: "High-risk phishing combination",
      detail:
        "Combines urgency, a link, and a financial or credential trigger in one message.",
      points: 15,
    });
  }

  // Merge any server/reputation indicators
  const allIndicators = [...indicators, ...extraIndicators];
  const rawScore = allIndicators.reduce((sum, item) => sum + item.points, 0);
  const riskScore = Math.min(100, rawScore);

  const isScamDetected = riskScore >= 35;
  const riskTier: ScanResult["riskTier"] =
    riskScore >= 35 ? "HIGH RISK" : riskScore >= 18 ? "MODERATE RISK" : "LOW RISK";

  return {
    input,
    isScamDetected,
    riskScore,
    riskTier,
    verdictTitle: isScamDetected ? "HIGH RISK" : "SAFE",
    verdictDescription: isScamDetected
      ? "High phishing or scam risk detected. Do not tap the link or share personal details."
      : riskScore >= 18
      ? "Some minor signals were noticed, but no strong scam threshold was crossed. Verify carefully before acting."
      : "No strong scam indicators found in this heuristic check.",
    educationSummary: isScamDetected
      ? "This message matches patterns commonly used in smishing (SMS phishing), fake loan/reward lures, advance-fee traps, or credential theft attempts. Slow down and verify through an independent official channel."
      : "This message does not show obvious phishing red flags right now. Always verify the sender and destination domain before sharing personal or account information.",
    guidanceSections: isScamDetected
      ? SCAM_EDUCATION_SECTIONS
      : SAFE_EDUCATION_SECTIONS,
    links,
    indicators: allIndicators,
    checkedLiveLinks,
  };
}