 "use client";

import { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Search,
  Link2,
  Trash2,
  CheckCircle2,
  Info,
} from "lucide-react";
import type { ScanResult } from "./api/scan/route";

const SAMPLE_SCAM =
  "Congratulations! Your M-PESA line has been selected for a KSh 30,000 bonus. Click http://mpesa-reward-claim.xyz/verify and enter your PIN within 2 hours to receive.";

const SAMPLE_SAFE =
  "Access official government services directly at https://ecitizen.go.ke or check tax compliance on https://itax.kra.go.ke.";

export default function TapTrap() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleScan(textToScan?: string) {
    const payload = (textToScan ?? input).trim();
    if (!payload) {
      setError("Paste an SMS message or website link first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: payload }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Scan failed.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error while scanning. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <header className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                TapTrap <span className="text-emerald-400">ScamGuard</span>
              </h1>
              <p className="text-xs text-slate-400">
                Verify suspicious SMS messages, mobile-money prompts, and links before you click
              </p>
            </div>
          </div>
        </header>

        {/* Input Card */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="scan-input" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Paste SMS Text or Website URL
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setInput(SAMPLE_SCAM);
                  handleScan(SAMPLE_SCAM);
                }}
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                Test Scam SMS
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput(SAMPLE_SAFE);
                  handleScan(SAMPLE_SAFE);
                }}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
              >
                Test Safe Link
              </button>
            </div>
          </div>

          <textarea
            id="scan-input"
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Example: Paste a forwarded WhatsApp link, loan offer SMS, or M-Pesa message here..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
          />

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleScan()}
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              {loading ? "Analyzing Threat Signals..." : "Scan Link / Message"}
            </button>

            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput("");
                  setResult(null);
                  setError(null);
                }}
                className="flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-slate-300 hover:bg-slate-700"
                title="Clear"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Results Card */}
        {result && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl space-y-5">
            {/* Verdict Banner */}
            <div
              className={`flex items-center justify-between rounded-xl border p-4 ${
                result.verdict === "High Risk"
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                  : result.verdict === "Suspicious"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              }`}
            >
              <div className="flex items-center gap-3">
                {result.verdict === "High Risk" ? (
                  <ShieldAlert className="h-7 w-7 text-rose-400" />
                ) : result.verdict === "Suspicious" ? (
                  <AlertTriangle className="h-7 w-7 text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                )}
                <div>
                  <p className="text-xs uppercase tracking-wider opacity-80">Verdict</p>
                  <h2 className="text-lg font-bold">{result.verdict}</h2>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wider opacity-80">Risk Score</p>
                <p className="text-xl font-extrabold">{result.score}/100</p>
              </div>
            </div>

            {/* Extracted URLs */}
            {result.extractedUrls.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Detected Links ({result.extractedUrls.length})
                </h3>
                <div className="space-y-1.5">
                  {result.extractedUrls.map((url) => (
                    <div
                      key={url}
                      className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-300 break-all"
                    >
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      {url}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Forensic Findings */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Forensic Findings
              </h3>
              <ul className="space-y-2">
                {result.findings.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-200"
                  >
                    <Info
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        item.severity === "danger"
                          ? "text-rose-400"
                          : item.severity === "warning"
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }`}
                    />
                    <div>
                      <span className="font-semibold text-slate-300">[{item.category}] </span>
                      {item.message}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Actionable Safety Advice */}
            <div className="space-y-2 border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                What You Should Do
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <footer className="text-center text-xs text-slate-500">
          TapTrap Citizen Cyber Defense • Built by Wandimi Muthoni
        </footer>
      </div>
    </main>
  );
}