"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copier le lien" }: { text: string; label?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} className="btn btn-ink min-h-11 px-4">
        {label}
      </button>
      <span role="status" className="text-sm text-slate">
        {status === "copied" ? "Lien copié." : status === "failed" ? "Copie impossible : sélectionnez le lien à la main." : ""}
      </span>
    </span>
  );
}
