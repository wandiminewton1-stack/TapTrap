 "use client";

import React, { useState } from "react";

interface ScanIndicator {
  label: string;
  detail: string;
  points: number;
}

interface ScanResult {
  input: string;
  isScamDetected: boolean;
  riskScore: number;
  verdictTitle: string;
  verdictDescription: string;
  links: string[];
  indicators: ScanIndicator[];
}

const SAMPLE_SCAM_SMS =
  "CONGRATULATIONS! You qualify for an instant KSh 45,000 loan with zero paperwork. Claim reward now at https://bit.ly/3xClaimFast99 before offer expires today.";

const SAMPLE_LOAN_BAIT =
  "URGENT: Your account is suspended! Verify your PIN and ID immediately at http://secure-verify-help.xyz/login or lose access in 2 hours.";

const SAMPLE_SAFE_LINK =
  "Lab session starts at 2:00 PM today. Reference guide: https://example.org/guide";

function analyzeText(rawText: string): ScanResult {
  const input = rawText.trim();
  const lower = input.toLowerCase();

  const urlRegex =
    /(https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9-]+\.(?:com|org|net|io|co|ke|xyz|info|biz|ly|me|top|click)(?:\/[^\s]*)?)/gi;
  const links = Array.from(new Set(input.match(urlRegex) ?? []));

  const indicators: ScanIndicator[] = [];

  if (
    /\b(urgent|immediately|expires today|last chance|suspended|locked|final warning|act now|within \d+ hours?)\b/i.test(
      lower
    )
  ) {
    indicators.push({
      label: "Urgent pressure language",
      detail: "Scams push quick action before you verify the sender.",
      points: 20,
    });
  }

  if (
    /\b(congratulations|winner|won|prize|reward|instant loan|loan|ksh|kes|\$|free money|claim now|bonus|grant|zero paperwork)\b/i.test(
      lower
    )
  ) {
    indicators.push({
      label: "Unsolicited reward or loan hook",
      detail: "Fake prizes, loans, and giveaways are common phishing lures.",
      points: 22,
    });
  }

  if (
    links.some((url) =>
      /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|rb\.gy|cutt\.ly|is\.gd)\b/i.test(
        url
      )
    )
  ) {
    indicators.push({
      label: "Shortened link",
      detail: "URL shorteners hide the real destination.",
      points: 20,
    });
  }

  if (
    links.some((url) =>
      /\.(xyz|top|click|gq|tk|ml|ga|cf|zip|mov)(\/|$)/i.test(url)
    ) || /\b(pin|password|otp|verification code|cvv|id number)\b/i.test(lower)
  ) {
    indicators.push({
      label: "High-risk domain or credential bait",
      detail:
        "Requests for PINs, codes, or suspicious domains strongly signal phishing.",
      points: 25,
    });
  }

  const rawScore = indicators.reduce((sum, item) => sum + item.points, 0);
  const riskScore = Math.min(100, rawScore);
  const isScamDetected = riskScore >= 35;

  return {
    input,
    isScamDetected,
    riskScore,
    verdictTitle: isScamDetected ? "HIGH RISK" : "SAFE",
    verdictDescription: isScamDetected
      ? "High phishing or scam risk detected. Do not tap the link or share personal details."
      : "No strong scam indicators found in this heuristic check.",
    links,
    indicators,
  };
}

export default function TapTrapPage() {
  const [text, setText] = useState<string>(SAMPLE_SAFE_LINK);
  const [result, setResult] = useState<ScanResult>(() =>
    analyzeText(SAMPLE_SAFE_LINK)
  );

  const handleScan = (valueToScan?: string) => {
    const target = typeof valueToScan === "string" ? valueToScan : text;
    if (!target.trim()) return;
    setResult(analyzeText(target));
  };

  const handlePreset = (presetText: string) => {
    setText(presetText);
    setResult(analyzeText(presetText));
  };

  const handleClear = () => {
    setText("");
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 py-6 px-4">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Input Card */}
        <section className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="taptrap-input"
              className="text-sm font-semibold text-slate-800"
            >
              Paste SMS Text or Link
            </label>
            <span className="text-xs text-slate-400">{text.length} chars</span>
          </div>

          <textarea
            id="taptrap-input"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a suspicious SMS, M-Pesa/loan message, or link here..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleScan()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
            >
              Scan Now
            </button>
            <button
              type="button"
              onClick={() => handlePreset(SAMPLE_SCAM_SMS)}
              className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 border border-rose-200 hover:bg-rose-100 transition"
            >
              Scam SMS
            </button>
            <button
              type="button"
              onClick={() => handlePreset(SAMPLE_LOAN_BAIT)}
              className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
            >
              Fake Loan Bait
            </button>
            <button
              type="button"
              onClick={() => handlePreset(SAMPLE_SAFE_LINK)}
              className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
            >
              Safe Link
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="ml-auto rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              Clear
            </button>
          </div>
        </section>

        {/* Scan Breakdown Card */}
        <section className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Scan Breakdown
            </h2>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard?.writeText(
                  `${result.verdictTitle} (${result.riskScore}/100): ${result.input}`
                )
              }
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Copy Summary
            </button>
          </div>

          {/* Verdict + Risk Score */}
          <div
            className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
              result.isScamDetected
                ? "border-rose-200 bg-rose-50/70"
                : "border-emerald-200 bg-emerald-50/70"
            }`}
          >
            <div>
              <div
                className={`text-sm font-bold ${
                  result.isScamDetected ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {result.verdictTitle}
              </div>
              <p className="mt-1 text-sm text-slate-700">
                {result.verdictDescription}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] font-medium text-slate-500">
                Risk Score
              </div>
              <div className="text-lg font-extrabold text-slate-900">
                {result.riskScore}/100
              </div>
            </div>
          </div>

          {/* Conditional Verdict Illustration */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold tracking-wide uppercase">
              <span
                className={
                  result.isScamDetected ? "text-rose-700" : "text-emerald-700"
                }
              >
                {result.isScamDetected
                  ? "Scam Threat Caught"
                  : "Verified Safe Message / Link"}
              </span>
              <span
                className={
                  result.isScamDetected ? "text-rose-600" : "text-emerald-600"
                }
              >
                {result.isScamDetected ? "HIGH RISK" : "SAFE"}
              </span>
            </div>

            <div className="flex justify-center overflow-hidden rounded-xl bg-white p-2 border border-slate-200/80">
              {result.isScamDetected ? (
                <img
                  key="scam-verdict"
                  src="/scam-detected.jpg"
                  alt="Scam threat detected illustration"
                  style={{ maxHeight: "260px", width: "auto" }}
                  className="animate-taptrap-popup max-h-64 w-auto rounded-lg object-contain"
                />
              ) : (
                <img
                  key="safe-verdict"
                  src="/safe-verified.png"
                  alt="Verified safe message or link illustration"
                  style={{ maxHeight: "260px", width: "auto" }}
                  className="animate-taptrap-popup max-h-64 w-auto rounded-lg object-contain"
                />
              )}
            </div>
          </div>

          {/* Analyzed Text Preview */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500">
              Cue Highlight Preview
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 break-words">
              {result.input || "No text entered."}
            </div>
          </div>

          {/* Links Found */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500">
              Links Found ({result.links.length})
            </div>
            {result.links.length > 0 ? (
              <div className="space-y-2">
                {result.links.map((link) => (
                  <div
                    key={link}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 break-all"
                  >
                    {link}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No URLs detected in message.
              </p>
            )}
          </div>

          {/* Indicators */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-500">
              Indicators ({result.indicators.length})
            </div>
            {result.indicators.length > 0 ? (
              <div className="space-y-2">
                {result.indicators.map((ind) => (
                  <div
                    key={ind.label}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {ind.label}
                      </div>
                      <div className="text-slate-500 mt-0.5">{ind.detail}</div>
                    </div>
                    <span className="rounded-md bg-rose-100 px-2 py-0.5 font-semibold text-rose-700 shrink-0">
                      +{ind.points}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No risk indicators triggered.
              </p>
            )}
          </div>
        </section>

        {/* Safety Tip */}
        <section className="rounded-xl bg-white px-4 py-3 shadow-sm border border-slate-200 text-xs text-slate-600">
          Never share your PIN, password, or one-time verification code through
          links in text messages. Always open official apps or websites directly.
        </section>

        {/* Pursuit Banner + Footer */}
        <footer className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
            <img
              src="/pursuit-banner.jpg"
              alt="TapTrap pursuit banner"
              style={{
                maxHeight: "220px",
                width: "100%",
                objectFit: "cover",
                objectPosition: "top",
              }}
              className="h-48 sm:h-56 w-full rounded-xl object-cover object-top"
            />
          </div>

          <div className="rounded-2xl bg-white px-4 py-3.5 text-center shadow-sm border border-slate-200">
            <p className="text-xs text-slate-700">
              Developed by{" "}
              <span className="font-semibold text-slate-900">
                Newton Wandimi
              </span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              TapTrap · Link &amp; SMS Scam Detector
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}