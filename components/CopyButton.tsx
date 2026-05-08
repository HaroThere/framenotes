"use client";

import { useState } from "react";

export default function CopyButton({ text, disabled }: { text: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (disabled || !text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={disabled}
      className="btn-secondary px-4 py-2 text-sm shrink-0 rounded-full disabled:opacity-40"
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}
