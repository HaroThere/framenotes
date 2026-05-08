"use client";

import { useEffect, useRef, useState } from "react";
import { formatTimestamp } from "@/lib/time";

type Props = {
  suggestedTime: number | null;
  onAdd: (timestamp: number | null, text: string) => Promise<void>;
};

function parseTimestampInput(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  const parts = s.split(":").map((p) => parseInt(p, 10));
  if (parts.length > 3 || parts.some((n) => isNaN(n) || n < 0)) return null;
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export default function CommentForm({ suggestedTime, onAdd }: Props) {
  const [timestampInput, setTimestampInput] = useState("");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tsError, setTsError] = useState("");
  const [err, setErr] = useState("");
  const [isMac, setIsMac] = useState<boolean | null>(null);
  const timestampRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad|iPod/.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (suggestedTime !== null) {
      setTimestampInput(formatTimestamp(suggestedTime));
    }
  }, [suggestedTime]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        timestampRef.current?.focus();
        timestampRef.current?.select();
      }
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        textRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTsError("");
    setErr("");

    const trimmed = timestampInput.trim();
    let parsedTs: number | null = null;

    if (trimmed) {
      parsedTs = parseTimestampInput(trimmed);
      if (parsedTs === null) {
        setTsError("Please enter a valid time like 0:42");
        return;
      }
    }

    if (!text.trim()) return;

    setSubmitting(true);
    try {
      await onAdd(parsedTs, text.trim());
      setText("");
      timestampRef.current?.focus();
      timestampRef.current?.select();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to add");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Timestamp field */}
      <div>
        <label className="block text-xs font-medium text-[#6e6e6e] mb-1.5">
          ⏱ Timestamp{" "}
          <span className="font-normal text-[#6e6e6e]">(optional)</span>
        </label>
        <input
          ref={timestampRef}
          type="text"
          value={timestampInput}
          onChange={(e) => {
            setTimestampInput(e.target.value);
            setTsError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              textRef.current?.focus();
            }
          }}
          placeholder="0:00"
          className="w-full px-3 py-2.5 rounded-lg border border-[#2a2a2a] text-sm font-mono bg-[#6b8caf]/10 text-[#f5f5f5] placeholder:text-[#6e6e6e] focus:outline-none focus:border-[#6b8caf] focus:shadow-[0_0_0_3px_rgba(107,140,175,0.15)] transition-all duration-200"
        />
        {tsError ? (
          <p className="text-xs text-[#d4574a] mt-1.5">{tsError}</p>
        ) : (
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-xs text-[#6e6e6e]">
              💡 Pause the video and copy the time shown in the Drive player
            </p>
            {isMac !== null && (
              <span className="hidden sm:block text-xs text-[#6e6e6e] whitespace-nowrap shrink-0">
                Enter ↵ to continue
              </span>
            )}
          </div>
        )}
      </div>

      {/* Comment textarea */}
      <div>
        <textarea
          ref={textRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setErr("");
          }}
          placeholder="Add a comment… (press C to focus)"
          rows={3}
          className="w-full px-3 py-2.5 rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] text-sm text-[#f5f5f5] resize-none focus:outline-none focus:border-[#6b8caf] focus:shadow-[0_0_0_3px_rgba(107,140,175,0.15)] transition-all duration-200 placeholder:text-[#6e6e6e]"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              handleSubmit(e as unknown as React.FormEvent);
            }
          }}
        />
        {err ? (
          <p className="text-xs text-[#d4574a] mt-1">{err}</p>
        ) : isMac !== null ? (
          <p className="hidden sm:block text-xs text-[#6e6e6e] text-right mt-1">
            {isMac ? "⌘" : "Ctrl"}+Enter to submit
          </p>
        ) : null}
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={submitting || !text.trim()}
        className="btn-soft w-full py-2 rounded-lg text-sm"
      >
        {submitting ? (
          "Adding…"
        ) : (
          <span className="flex items-center justify-center gap-2">
            Add comment
            {isMac !== null && (
              <kbd className="hidden sm:inline font-mono text-[10px] rounded px-1 py-px border border-current opacity-50 leading-none">
                {isMac ? "⌘↵" : "⌃↵"}
              </kbd>
            )}
          </span>
        )}
      </button>
    </form>
  );
}
