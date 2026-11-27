 import { NextResponse } from "next/server";

interface ServerIndicator {
  label: string;
  detail: string;
  points: number;
}

const URL_REGEX =
  /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\b(?:\/[^\s]*)?)/gi;

function normalizeUrl(raw: string): URL | null {
  try {
    const cleaned = raw.replace(/[),.;!?]+$/, "");
    const withProto = /^https?:\/\//i.test(cleaned)
      ? cleaned
      : `https://${cleaned}`;
    const parsed = new URL(withProto);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function inspectUrl(parsed: URL): Promise<ServerIndicator[]> {
  const found: ServerIndicator[] = [];

  if (parsed.protocol === "http:") {
    found.push({
      label: `Unencrypted HTTP link (${parsed.hostname})`,
      detail:
        "Plain HTTP does not encrypt traffic between your device and the website.",
      points: 12,
    });
  }

  // Safely follow redirects with a short timeout
  let currentUrl = parsed.toString();
  const initialHost = parsed.hostname.toLowerCase();
  let finalHost = initialHost;
  let hops = 0;

  try {
    for (let i = 0; i < 4; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "TapTrap-Link-Checker/1.0",
        },
      });
      clearTimeout(timer);

      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        const nextUrl = new URL(location, currentUrl);
        currentUrl = nextUrl.toString();
        finalHost = nextUrl.hostname.toLowerCase();
        hops += 1;
      } else {
        break;
      }
    }
  } catch {
    // Network timeout or blocked request is normal for unreachable/test hosts
  }

  if (hops > 0 && finalHost !== initialHost) {
    found.push({
      label: `Cross-domain redirect (${initialHost} -> ${finalHost})`,
      detail: `The link redirected across ${hops} hop(s) to a different host (${finalHost}).`,
      points: 18,
    });
  }

  return found;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json({ indicators: [] });
    }

    const rawMatches = Array.from(new Set(text.match(URL_REGEX) ?? [])).slice(
      0,
      3
    );
    const indicators: ServerIndicator[] = [];

    for (const raw of rawMatches) {
      const parsed = normalizeUrl(raw);
      if (!parsed) continue;
      const urlFindings = await inspectUrl(parsed);
      indicators.push(...urlFindings);
    }

    // Deduplicate by label
    const unique = Array.from(
      new Map(indicators.map((item) => [item.label, item])).values()
    );

    return NextResponse.json({ indicators: unique });
  } catch {
    return NextResponse.json({ indicators: [] }, { status: 200 });
  }
}