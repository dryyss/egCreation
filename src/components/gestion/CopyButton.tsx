"use client";

import { useState } from "react";

export function CopyButton({
  text,
  label = "Copier le lien",
  done = "Lien copié.",
}: {
  text: string;
  label?: string;
  done?: string;
}) {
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
        {status === "copied" ? done : status === "failed" ? "Copie impossible : sélectionnez le texte à la main." : ""}
      </span>
    </span>
  );
}
