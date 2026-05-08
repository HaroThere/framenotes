"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import SiteHeader from "@/components/SiteHeader";

function SuccessInner() {
  const params = useSearchParams();
  const share = params.get("share");
  const dash = params.get("dash");

  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  if (!share || !dash) {
    return (
      <div className="text-center text-[#a8a8a8]">
        Missing tokens.{" "}
        <Link href="/editor" className="text-[#6b8caf] underline underline-offset-2">
          Create a new project
        </Link>
        .
      </div>
    );
  }

  const shareUrl = origin ? `${origin}/review/${share}` : null;
  const dashUrl = origin ? `${origin}/dashboard/${dash}` : null;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-tight text-[#f5f5f5]">
          Project Created
        </h1>
        <p className="text-[#a8a8a8] mt-3">
          Bookmark both links. You&rsquo;ll need the dashboard URL to view comments later.
        </p>
      </div>

      <div className="space-y-4">
        <LinkCard
          label="Send this to your client"
          description="They can watch the video and leave timestamped comments."
          url={shareUrl}
        />
        <LinkCard
          label="Your editor dashboard"
          eyebrow="Bookmark this"
          description="This is the only way to access your comments later."
          url={dashUrl}
          accent
        />
      </div>

      <div className="flex gap-4 pt-2">
        <Link
          href="/editor"
          className="text-sm text-[#6e6e6e] hover:text-[#f5f5f5] transition-colors duration-200"
        >
          + Create another
        </Link>
        <span className="text-[#2a2a2a]">·</span>
        {dashUrl && (
          <Link
            href={dashUrl}
            className="text-sm text-[#6e6e6e] hover:text-[#f5f5f5] transition-colors duration-200"
          >
            Open dashboard →
          </Link>
        )}
      </div>
    </div>
  );
}

function LinkCard({
  label,
  eyebrow,
  description,
  url,
  accent,
}: {
  label: string;
  eyebrow?: string;
  description: string;
  url: string | null;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-6 transition-all duration-200 bg-[#1a1a1a] ${
        accent ? "border-[#6b8caf]/40" : "border-[#2a2a2a]"
      }`}
    >
      {eyebrow && (
        <p className="text-xs uppercase tracking-[0.15em] text-[#6b8caf] mb-2">{eyebrow}</p>
      )}
      <div className="text-[13px] font-medium text-[#a8a8a8] uppercase tracking-wide mb-1">
        {label}
      </div>
      <div className="text-sm text-[#6e6e6e] mb-4">{description}</div>
      <div className="flex gap-2 items-stretch">
        <input
          readOnly
          value={url ?? "Generating link…"}
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#2a2a2a] bg-[#121212] font-mono text-[#a8a8a8] focus:outline-none focus:border-[#6b8caf] transition-colors duration-200 min-w-0"
          onFocus={(e) => e.currentTarget.select()}
        />
        <CopyButton text={url ?? ""} disabled={!url} />
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <main className="min-h-screen bg-[#121212] px-6 py-16">
      <SiteHeader />
      <div className="max-w-xl mx-auto">
        <Suspense fallback={<div className="text-[#6e6e6e]">Loading…</div>}>
          <SuccessInner />
        </Suspense>
      </div>
    </main>
  );
}
