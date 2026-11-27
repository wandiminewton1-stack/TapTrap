 import { NextResponse } from "next/server";

type Verdict = "SAFE" | "SUSPICIOUS" | "HIGH_RISK";

interface Finding {
  title: string;
  reason: string;
  points: number;
}

const RISKY_TLDS = [".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".click", ".zip"];
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "rb.gy", "cutt.ly"];
const BRANDS = ["mpesa", "m-pesa", "safaricom", "equity", "kcb", "ncba", "absa", "ecitizen", "kra", "fuliza"];

const MESSAGE_RULES: { regex: RegExp; title: string; reason: string; points: number }[] = [
  {
    regex: /\b(urgent|immediately|right now|expires? today|final notice)\b/i,
    title: "Urgent pressure language",
    reason: "Scams push quick action before you verify the sender.",
    points: 20,
  },
  {
    regex: /\b(account (suspended|locked|blocked)|verify (your )?(account|details|pin|id))\b/i,
    title: "Account suspension or verification claim",
    reason: "Threatens account lockouts to force clicks or replies.",
    points: 25,
  },
  {
    regex: /\b(pin|password|otp|verification code|mpesa pin)\b/i,
    title: "PIN or verification code request",
    reason: "Legitimate services do not ask for PINs or codes via text links.",
    points: 30,
  },
  {
    regex: /\b(congratulations|winner|claim (prize|reward|loan)|free (airtime|data|cash))\b/i,
    title: "Unsolicited reward or loan hook",
    reason: "Fake prizes, loans, and giveaways are common phishing lures.",
    points: 22,
  },
  {
    regex: /\b(reversal|wrong transaction|sent (ksh|kes)?\s?\d+)\b/i,
    title: "Mobile-money reversal lure",
    reason: "Matches common mobile-money fraud scripts.",
    points: 25,
  },
];

function extractUrls(text: string): string[] {
  const matches =
    text.match(/\b(?:https?:\/\/|www\.)[^\s<>"')]+|(?:[a-z0-9-]+\.)+(?:tk|ml|ga|cf|gq|xyz|top|click|zip|co\.ke|com|org|net|io|ly)\b[^\s<>"')]*/gi) ?? [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,!?;:]+$/, ""))));
}

function scanUrl(rawUrl: string) {
  const findings: Finding[] = [];
  let hostname = rawUrl;
  let protocol = "unknown";

  try {
    const parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`);
    hostname = parsed.hostname.toLowerCase();
    protocol = parsed.protocol.replace(":", "");

    if (protocol !== "https") {
      findings.push({
        title: "Unencrypted HTTP link",
        reason: "Not using HTTPS, which is unsafe for logins or payments.",
        points: 18,
      });
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      findings.push({
        title: "Raw IP address host",
        reason: "Phishing pages sometimes use raw IP addresses instead of domains.",
        points: 30,
      });
    }
    if (RISKY_TLDS.some((tld) => hostname.endsWith(tld))) {
      findings.push({
        title: "High-risk domain extension",
        reason: "Extensions like .tk, .xyz, or .top see frequent scam abuse.",
        points: 25,
      });
    }
    if (SHORTENERS.some((s) => hostname === s || hostname.endsWith(`.${s}`))) { findings.push({ title: "Shortened link", reason: "URL shorteners hide the real destination.", points: 20, }); }  const matchedBrand = BRANDS.find((b) => hostname.replace(/[^a-z0-9]/g, "").includes(b.replace(/[^a-z0-9]/g, ""))); if (matchedBrand && ![`${matchedBrand}.co.ke`, `www.${matchedBrand}.co.ke`, `${matchedBrand}.com`, `www.${matchedBrand}.com`].includes(hostname)) { findings.push({ title: `Possible "${matchedBrand}" lookalike domain`,
        reason: `References "${matchedBrand}" on "${hostname}" rather than a standard official domain.`,
        points: 35,
      });
    }
  } catch {
    findings.push({
      title: "Unusual link format",
      reason: "Could not parse link cleanly.",
      points: 15,
    });
  }

  return { url: rawUrl, hostname, protocol, findings };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const input = typeof body?.input === "string" ? body.input.trim() : "";

  if (!input) {
    return NextResponse.json({ error: "Enter an SMS message or link to scan." }, { status: 400 });
  }

  const messageFindings: Finding[] = MESSAGE_RULES
    .filter((rule) => rule.regex.test(input))
    .map(({ title, reason, points }) => ({ title, reason, points }));

  const links = extractUrls(input).map(scanUrl);
  const allFindings = [...messageFindings, ...links.flatMap((l) => l.findings)];
  const score = Math.min(100, allFindings.reduce((sum, f) => sum + f.points, 0));

  const verdict: Verdict = score >= 50 ? "HIGH_RISK" : score >= 20 ? "SUSPICIOUS" : "SAFE";
  const summary =
    verdict === "HIGH_RISK"
      ? "High phishing or scam risk detected. Do not tap the link or share personal details."
      : verdict === "SUSPICIOUS"
        ? "Some warning signs found. Confirm the sender through an official channel first."
        : "No strong scam indicators found in this heuristic check.";

  return NextResponse.json({ verdict, score, summary, links, findings: allFindings });
}