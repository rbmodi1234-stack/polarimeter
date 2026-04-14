"use client";

import { useState, useRef } from "react";

interface FormData {
  measurement: string;
  compound: string;
  concentration: string;
  solvent: string;
  temperature: string;
  notes: string;
}

export default function Home() {
  const [form, setForm] = useState<FormData>({
    measurement: "",
    compound: "",
    concentration: "",
    solvent: "",
    temperature: "20",
    notes: "",
  });
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.measurement) return;

    setLoading(true);
    setAnalysis("");
    setError("");

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const { error } = await res.json();
        throw new Error(error || "Request failed");
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const { text } = JSON.parse(data);
              setAnalysis((prev) => prev + text);
            } catch {
              // skip malformed lines
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError((err as Error).message || "An error occurred");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setLoading(false);
  }

  function handleReset() {
    handleStop();
    setForm({
      measurement: "",
      compound: "",
      concentration: "",
      solvent: "",
      temperature: "20",
      notes: "",
    });
    setAnalysis("");
    setError("");
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-sm font-bold">
            P
          </div>
          <div>
            <h1 className="font-semibold text-white leading-tight">
              Polarimeter
            </h1>
            <p className="text-xs text-gray-400">
              Optical rotation analysis · Claude AI
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input panel */}
        <section>
          <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-5">
            Measurement Input
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Required */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Observed Rotation (α)
                <span className="text-violet-400 ml-1">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="measurement"
                  value={form.measurement}
                  onChange={handleChange}
                  placeholder="+12.5"
                  step="0.01"
                  required
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 pr-8 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                />
                <span className="absolute right-3 top-2.5 text-gray-400 text-sm">
                  °
                </span>
              </div>
            </div>

            {/* Optional fields */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Compound / Sample
                </label>
                <input
                  type="text"
                  name="compound"
                  value={form.compound}
                  onChange={handleChange}
                  placeholder="e.g. D-glucose"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Concentration
                </label>
                <div className="relative">
                  <input
                    type="number"
                    name="concentration"
                    value={form.concentration}
                    onChange={handleChange}
                    placeholder="1.0"
                    step="0.001"
                    min="0"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 pr-14 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  />
                  <span className="absolute right-3 top-2.5 text-gray-400 text-xs">
                    g/mL
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Solvent
                </label>
                <input
                  type="text"
                  name="solvent"
                  value={form.solvent}
                  onChange={handleChange}
                  placeholder="e.g. water, CHCl₃"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Temperature
                </label>
                <div className="relative">
                  <input
                    type="number"
                    name="temperature"
                    value={form.temperature}
                    onChange={handleChange}
                    placeholder="20"
                    step="0.1"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 pr-8 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  />
                  <span className="absolute right-3 top-2.5 text-gray-400 text-sm">
                    °C
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Notes
              </label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Path length, cell type, additional context..."
                rows={3}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                disabled={loading || !form.measurement}
                className="flex-1 bg-violet-600 hover:bg-violet-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium py-2.5 rounded-lg transition-colors"
              >
                {loading ? "Analyzing…" : "Analyze"}
              </button>
              {loading && (
                <button
                  type="button"
                  onClick={handleStop}
                  className="px-4 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                >
                  Stop
                </button>
              )}
              {(analysis || error) && !loading && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>

          {/* Quick reference */}
          <div className="mt-6 p-4 bg-gray-900 border border-gray-800 rounded-lg">
            <p className="text-xs font-medium text-gray-400 mb-2">
              Specific Rotation Formula
            </p>
            <p className="font-mono text-sm text-cyan-400">
              [α]ᴅ = α / (l × c)
            </p>
            <p className="text-xs text-gray-500 mt-1">
              α = observed (°) · l = path length (dm) · c = conc. (g/mL)
            </p>
          </div>
        </section>

        {/* Output panel */}
        <section>
          <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-5">
            AI Analysis
          </h2>

          <div className="min-h-80 bg-gray-900 border border-gray-800 rounded-lg p-5">
            {error && (
              <div className="flex items-start gap-2 text-red-400 text-sm">
                <span className="mt-0.5">⚠</span>
                <span>{error}</span>
              </div>
            )}

            {!analysis && !loading && !error && (
              <p className="text-gray-600 text-sm">
                Enter a measurement and click Analyze to get an AI-powered
                interpretation of your polarimetric data.
              </p>
            )}

            {(analysis || loading) && (
              <div className="text-gray-200 leading-relaxed whitespace-pre-wrap text-sm">
                {analysis}
                {loading && (
                  <span className="inline-block w-1.5 h-4 bg-violet-400 animate-pulse ml-0.5 align-middle" />
                )}
              </div>
            )}
          </div>

          {analysis && (
            <button
              onClick={() => {
                navigator.clipboard.writeText(analysis);
              }}
              className="mt-3 text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              Copy to clipboard
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
