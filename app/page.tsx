 "use client";

import React, { useState } from "react";
import {
  analyzeText,
  SAMPLE_LOAN_BAIT,
  SAMPLE_SAFE_LINK,
  SAMPLE_SCAM_SMS,
  ScanIndicator,
  ScanResult,
} from "@/lib/scanner";

export default function TapTrapPage() {
  const [text, setText] = useState<string>("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const runFullScan = async (valueToScan: string) => {
    const trimmed = valueToScan.trim();
    if (!trimmed) {
      setResult(null);
      return;
    }

    // 1. Instant local heuristic result
    const baseResult = analyzeText(trimmed);
    setResult(baseResult);

    // 2. Enrich with server link inspection when URLs are present
    if (baseResult.links.length === 0) return;

    setIsScanning(true);
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          indicators?: ScanIndicator[];
        };
        const serverIndicators = Array.isArray(data.indicators)
          ? data.indicators
          : [];
        setResult(analyzeText(trimmed, serverIndicators, true));
      }
    } catch {
      // Keep local heuristic result if server check is unavailable
    } finally {
      setIsScanning(false);
    }
  };

  const handleScan = () => {
    void runFullScan(text);
  };

  const handlePreset = (presetText: string) => {
    setText(presetText);
    void runFullScan(presetText);
  };

  const handleClear = () => {
    setText("");
    setResult(null);
  };

  return (
    <main className="taptrap-five-color-bg min-h-screen text-slate-900 py-6 px-4">
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Brand Header Card */}
        <header className="rounded-2xl bg-white/95 p-5 shadow-sm shadow-sky-900/10 border border-sky-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 border border-sky-300 text-sky-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Tap<span className="text-sky-600">Trap</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Verify suspicious SMS messages, mobile-money prompts, and links
                before you click
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-300">
            Scam &amp; Link Guard
          </span>
        </header>

        {/* Input Card */}
        <section className="rounded-2xl bg-white/95 p-5 shadow-sm shadow-sky-900/10 border border-sky-200 space-y-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="taptrap-input"
              className="text-sm font-semibold text-slate-800"
            >
              Paste SMS Text or Link
            </label>
            <span className="text-xs font-medium text-sky-700">
              {text.length} chars
            </span>
          </div>

          <textarea
            id="taptrap-input"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a suspicious SMS, WhatsApp forward, loan offer, or URL..."
            className="w-full rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleScan}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-70 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              {isScanning ? "Scanning..." : "Scan Now"}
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
              className="ml-auto rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900 hover:bg-sky-100 transition"
            >
              Clear
            </button>
          </div>
        </section>

        {/* Scan Breakdown Card — Hidden on initial load until a scan is run */}
        {result !== null && (
          <section className="rounded-2xl bg-white/95 p-5 shadow-sm shadow-sky-900/10 border border-sky-200 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-sky-800 uppercase">
                Scan Breakdown
              </h2>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard?.writeText(
                    `${result.verdictTitle} (${result.riskScore}/100): ${result.input}`
                  )
                }
                className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100"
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
                  {result.verdictTitle} · {result.riskTier}
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {result.verdictDescription}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {result.educationSummary}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] font-medium text-slate-500">
                  Estimated Risk
                </div>
                <div className="text-lg font-extrabold text-slate-900">
                  {result.riskScore}/100
                </div>
              </div>
            </div>

            {/* Conditional Verdict Illustration */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 space-y-3">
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

              <div className="flex justify-center overflow-hidden rounded-xl bg-white p-2 border border-sky-200">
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

            {/* Detailed Mode Guidance (Scam vs Safe) */}
            <div
              className={`rounded-xl border p-4 space-y-4 ${
                result.isScamDetected
                  ? "border-rose-200/90 bg-rose-50/40"
                  : "border-emerald-200/90 bg-emerald-50/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`text-xs font-bold tracking-wide uppercase ${
                    result.isScamDetected ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  {result.isScamDetected
                    ? "Scam Defense & Safety Guide"
                    : "Safe Mode Verification Guide"}
                </div>
                <span className="text-[11px] font-medium text-slate-500">
                  {result.isScamDetected
                    ? "High-Risk Guidance"
                    : "Safe Guidance"}
                </span>
              </div>

              <div className="space-y-3.5">
                {result.guidanceSections.map((section) => (
                  <div key={section.heading} className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">
                      {section.heading}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-700">
                      {section.items.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Analyzed Text Preview */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-sky-800">
                Cue Highlight Preview
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50/75 p-3 text-sm text-slate-700 break-words">
                {result.input || "No text entered."}
              </div>
            </div>

            {/* Links Found */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-sky-800">
                Links Found ({result.links.length})
              </div>
              {result.links.length > 0 ? (
                <div className="space-y-2">
                  {result.links.map((link) => (
                    <div
                      key={link}
                      className="rounded-xl border border-sky-200 bg-sky-50/75 px-3 py-2 text-xs text-slate-700 break-all"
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
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-sky-800">
                  Indicators ({result.indicators.length})
                </div>
                {result.links.length > 0 && (
                  <span className="text-[11px] text-slate-500">
                    {result.checkedLiveLinks
                      ? "Heuristic + link check complete"
                      : "Heuristic check"}
                  </span>
                )}
              </div>
              {result.indicators.length > 0 ? (
                <div className="space-y-2">
                  {result.indicators.map((ind) => (
                    <div
                      key={ind.label}
                      className="flex items-start justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs"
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
        )}

        {/* Pursuit Banner + Footer */}
        <footer className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white/95 p-2 shadow-sm shadow-sky-900/10">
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

            {/* Safety Tip */}
        <section className="rounded-xl bg-white/95 px-4 py-3 shadow-sm shadow-sky-900/10 border border-sky-200 text-xs text-slate-700">
          Never share your PIN, password, or one-time verification code through
          links in text messages. Always open official apps or websites directly.
        </section>


          <div className="rounded-2xl bg-white/95 px-4 py-3.5 text-center shadow-sm shadow-sky-900/10 border border-sky-200">
            <p className="text-xs text-slate-700">
              Developed by{" "}
              <span className="font-semibold text-slate-900">
              Wandimi Muthoni👌
              </span>
            </p>
            <p className="text-[11px] text-sky-700 mt-0.5">
              TapTrap · Link &amp; SMS Scam Detector
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}