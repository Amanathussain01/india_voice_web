
"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageProvider";

export default function ArticleSummary({
  slug,
}: {
  slug: string;
}) {
  const { lang } = useLanguage();

  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function summarize() {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          slug,
          language: lang,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Could not summarize this article."
        );
      }

      if (!data.summary) {
        throw new Error("Summary was not generated.");
      }

      setSummary(data.summary);

    } catch (err) {
      console.error("News Summary Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Could not summarize this article."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="mt-6 rounded-lg border border-line bg-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-5"
      aria-live="polite"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="font-semibold text-navyDeep dark:text-white">
            {lang === "en"
              ? "Quick Summary"
              : "खबर का संक्षिप्त सार"}
          </h2>

          <p className="mt-1 text-sm text-ink/60 dark:text-white/60">
            {lang === "en"
              ? "Get the key points with AI."
              : "AI से खबर के मुख्य बिंदु पढ़ें।"}
          </p>
        </div>

        {/* Summarize Button */}
        <button
          type="button"
          onClick={summarize}
          disabled={loading}
          className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navyDeep disabled:cursor-wait disabled:opacity-60 dark:bg-marigold dark:text-navyDeep"
        >
          {loading ? (
            lang === "en"
              ? "Summarizing..."
              : "सारांश बन रहा है..."
          ) : summary ? (
            lang === "en"
              ? "Refresh Summary"
              : "फिर से सारांश बनाएँ"
          ) : (
            lang === "en"
              ? "✨ Summarize News"
              : "✨ खबर का सारांश"
          )}
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {/* Loading Indicator */}
      {loading && (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink/60 dark:text-white/60">
          <span className="animate-spin">⏳</span>
          {lang === "en"
            ? "AI is reading the news and generating a summary..."
            : "AI खबर पढ़कर उसका सारांश तैयार कर रहा है..."}
        </div>
      )}

      {/* Generated Summary */}
      {summary && (
        <div className="mt-4 whitespace-pre-line border-t border-line pt-4 text-[15px] leading-relaxed text-ink dark:border-white/10 dark:text-white/85">

          <div className="mb-2 flex items-center gap-2 font-semibold text-navyDeep dark:text-marigold">
            <span>✨</span>
            {lang === "en"
              ? "AI Generated Summary"
              : "AI द्वारा तैयार सारांश"}
          </div>

          {summary}

        </div>
      )}

    </section>
  );
}
