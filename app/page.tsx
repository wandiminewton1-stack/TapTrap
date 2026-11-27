 "use client";

import { useState, type FormEvent } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Search,
  Link2,
  RotateCcw,
  Lock,
  Copy,
  Check,
  Eye,
  Sparkles,
} from "lucide-react";

interface Finding {
  title: string;
  reason: string;
  points: number;
}

interface ScannedLink {
  url: string;
  hostname: string;
  protocol: string;
  findings: Finding[];
}

interface ScanResult {
  verdict: "SAFE" | "SUSPICIOUS" | "HIGH_RISK";
  score: number;
  summary: string;
  links: ScannedLink[];
  findings: Finding[];
}

const SCAM_SAMPLE =
  "URGENT: Your M-Pesa account will be suspended today. Verify details immediately at http://mpesa-verify-portal.tk/login or share your PIN.";

const LOAN_SAMPLE =
  "CONGRATULATIONS! You qualify for an instant KSh 45,000 loan with zero paperwork. Claim reward now at https://bit.ly/3xClaimFast99 before offer expires today.";

const SAFE_SAMPLE =
  "Lab session starts at 2:00 PM today. Reference guide: https://example.org/guide";

const HIGHLIGHT_TERMS = [
  "urgent",
  "immediately",
  "suspended",
  "verify",
  "pin",
  "otp",
  "password",
  "congratulations",
  "winner",
  "claim",
  "reward",
  "loan",
  "reversal",
  "expires today",
  "mpesa-verify-portal.tk",
  "bit.ly",
];

function renderHighlightedText(text: string) {
  const escaped = HIGHLIGHT_TERMS.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    const isMatch = HIGHLIGHT_TERMS.some(
      (term) => term.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <mark
          key={`${part}-${index}`}
          className="rounded bg-amber-200/90 px-1 py-0.5 font-medium text-amber-950"
        >
          {part}
        </mark>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export default function TapTrapPage() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [scanCount, setScanCount] = useState(0);

  async function runScan(text: string) {
    setError("");
    setCopiedReport(false);
    setLoading(true);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: text }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to scan input.");
        setResult(null);
      } else {
        setResult(data);
        setScanCount((prev) => prev + 1);
      }
    } catch {
      setError("Network error while contacting /api/scan.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runScan(input);
  }

  function handleClear() {
    setInput("");
    setResult(null);
    setError("");
    setCopiedReport(false);
  }

  async function handleCopyReport() {
    if (!result) return;
    const lines = [
      `TapTrap Scan Report`,
      `Verdict: ${result.verdict.replace("_", " ")} (${result.score}/100)`,
      `Summary: ${result.summary}`,
      result.links.length > 0
        ? `Links: ${result.links.map((l) => l.url).join(", ")}`
        : `Links: None`,
      result.findings.length > 0
        ? `Indicators: ${result.findings.map((f) => `${f.title} (+${f.points})`).join("; ")}`
        : `Indicators: None`,
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  }

  async function handleCopyLink(url: string) {
    await navigator.clipboard.writeText(url);
    setCopiedLink(url);
    setTimeout(() => setCopiedLink(null), 2000);
  }

  const isScamDetected =
    result?.verdict === "HIGH_RISK" || result?.verdict === "SUSPICIOUS";

  const verdictCardStyle =
    result?.verdict === "HIGH_RISK"
      ? "border-red-200 bg-red-50 text-red-950"
      : result?.verdict === "SUSPICIOUS"
        ? "border-amber-200 bg-amber-50 text-amber-950"
        : "border-emerald-200 bg-emerald-50 text-emerald-950";

  const meterBarStyle =
    result?.verdict === "HIGH_RISK"
      ? "bg-red-600"
      : result?.verdict === "SUSPICIOUS"
        ? "bg-amber-500"
        : "bg-emerald-600";

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-100 via-sky-50 to-blue-100/80 px-4 py-10 text-slate-900">
      <style jsx global>{`
        @keyframes taptrapPopIn {
          0% {
            opacity: 0;
            transform: scale(0.84) translateY(12px);
          }
          65% {
            opacity: 1;
            transform: scale(1.03) translateY(-2px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        .animate-taptrap-popup {
          animation: taptrapPopIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      <div className="mx-auto max-w-2xl space-y-6">
        {/* Top Brand Header */}
        <header className="flex items-center justify-between gap-4 rounded-2xl border border-sky-200/90 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-100 text-sky-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Tap<span className="text-sky-600">Trap</span>
              </h1>
              <p className="text-sm text-slate-600">
                Verify suspicious SMS messages, mobile-money prompts, and links before you click
              </p>
            </div>
          </div>
          <span className="hidden rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800 sm:inline-block">
            Scam &amp; Link Guard
          </span>
        </header>

        {/* Input & Sample Controls */}
        <section className="space-y-4 rounded-2xl border border-sky-200/90 bg-white p-5 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="taptrap-input"
                  className="text-sm font-semibold text-slate-800"
                >
                  Paste SMS Text or Link
                </label>
                <span className="text-xs text-slate-400">
                  {input.length} chars
                </span>
              </div>
              <textarea
                id="taptrap-input"
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste a suspicious SMS, WhatsApp forward, loan offer, or URL..."
                className="w-full rounded-xl border border-sky-200 bg-sky-50/40 p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  <Search className="h-4 w-4" />
                  {loading ? "Scanning..." : "Scan Now"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInput(SCAM_SAMPLE);
                    runScan(SCAM_SAMPLE);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Scam SMS
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInput(LOAN_SAMPLE);
                    runScan(LOAN_SAMPLE);
                  }}
                  className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100"
                >
                  Fake Loan Bait
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInput(SAFE_SAMPLE);
                    runScan(SAFE_SAMPLE);
                  }}
                  className="cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  Safe Link
                </button>
              </div>

              {(input || result || error) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </form>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </section>

        {/* Scan Output */}
        {result && (
          <section className="space-y-5 rounded-2xl border border-sky-200/90 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Scan Breakdown
              </h2>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100"
              >
                {copiedReport ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied Report
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Summary
                  </>
                )}
              </button>
            </div>

            {/* Verdict & Score Bar */}
            <div className={`space-y-3 rounded-xl border p-4 ${verdictCardStyle}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {result.verdict === "HIGH_RISK" ? (
                    <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                  ) : result.verdict === "SUSPICIOUS" ? (
                    <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                  )}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider">
                      {result.verdict.replace("_", " ")}
                    </p>
                    <p className="mt-0.5 text-sm">{result.summary}</p>
                  </div>
                </div>

                <div className="shrink-0 rounded-lg bg-white/90 px-3 py-1.5 text-right">
                  <div className="text-[11px] text-slate-500">Risk Score</div>
                  <div className="text-lg font-bold text-slate-900">
                    {result.score}/100
                  </div>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className={`h-full transition-all duration-300 ${meterBarStyle}`}
                  style={{ width: `${Math.min(100, Math.max(0, result.score))}%` }}
                />
              </div>
            </div>

            {/* Animated Verdict Image */}
            <div
              key={`${scanCount}-${result.verdict}`}
              className={`animate-taptrap-popup overflow-hidden rounded-2xl border p-3 ${
                isScamDetected
                  ? "border-red-200 bg-red-50/60"
                  : "border-emerald-200 bg-emerald-50/60"
              }`}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isScamDetected ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {isScamDetected
                    ? "Scam Threat Caught"
                    : "Verified Safe Message / Link"}
                </span>
                <span className="text-[11px] text-slate-500">
                  {result.verdict.replace("_", " ")}
                </span>
              </div>

              <img
                src={
                  isScamDetected
                    ? "/scam-detected.jpg"
                    : "/safe-verified.png"
                }
                alt={
                  isScamDetected
                    ? "Guard dog pinning down a scammer beside a winking officer"
                    : "Masked scammer running with a dollar bag while an officer pursues"
                }
                className="mx-auto max-h-64 w-full rounded-xl object-contain"
              />
            </div>

            {/* Highlighted Text Cue Preview */}
            {input.trim() && (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Eye className="h-4 w-4 text-sky-600" />
                  Cue Highlight Preview
                </h3>
                <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-sm leading-relaxed text-slate-800">
                  {renderHighlightedText(input)}
                </div>
              </div>
            )}

            {/* Extracted Links */}
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <Link2 className="h-4 w-4 text-sky-600" />
                Links Found ({result.links.length})
              </h3>
              {result.links.length === 0 ? (
                <p className="text-sm text-slate-500">No links detected.</p>
              ) : (
                <div className="space-y-2">
                  {result.links.map((link) => (
                    <div
                      key={link.url}
                      className="flex items-start justify-between gap-3 rounded-xl border border-sky-100 bg-sky-50/60 p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="break-all font-mono text-xs font-medium text-slate-900 sm:text-sm">
                          {link.url}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          Host: {link.hostname} · Protocol:{" "}
                          {link.protocol.toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(link.url)}
                        className="shrink-0 cursor-pointer rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-sky-100/70"
                      >
                        {copiedLink === link.url ? "Copied" : "Copy"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Indicators */}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-800">
                Indicators ({result.findings.length})
              </h3>
              {result.findings.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No risk indicators triggered.
                </p>
              ) : (
                <div className="space-y-2">
                  {result.findings.map((item, index) => (
                    <div
                      key={`${item.title}-${index}`}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {item.title}
                        </span>
                        <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">
                          +{item.points}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Quick Safety Note */}
        <section className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-white/85 px-4 py-3.5 text-xs text-slate-600 shadow-xs">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <p>
            Never share your PIN, password, or one-time verification code through
            links in text messages. Always open official apps or websites
            directly.
          </p>
        </section>

        {/* Pursuit Banner Above Footer */}
        <section className="overflow-hidden rounded-2xl border border-sky-200/80 bg-white/95 p-3 shadow-xs">
          <img
            src="/pursuit-banner.jpg"
            alt="Officer chasing a masked scammer carrying a large dollar bag"
            className="mx-auto max-h-64 w-full rounded-xl object-cover"
          />
        </section>

        {/* Developer Footer */}
        <footer className="rounded-2xl border border-sky-200/80 bg-white/90 px-5 py-4 text-center text-xs text-slate-600 shadow-xs sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>
            Developed by{" "}
            <span className="font-semibold text-slate-900">Newton Wandimi</span>
          </p>
          <p className="mt-1 text-slate-500 sm:mt-0">
            TapTrap · Link &amp; SMS Scam Detector
          </p>
        </footer>
      </div>
    </main>
  );
}