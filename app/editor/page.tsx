"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export default function EditorCreate() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [editorName, setEditorName] = useState("");
  const [clientName, setClientName] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!title.trim() || !videoUrl.trim()) {
      setErr("Title and video URL are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          editor_name: editorName.trim() || null,
          client_name: clientName.trim() || null,
          video_url: videoUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      try {
        const stored = JSON.parse(localStorage.getItem("framenotes:projects") || "[]");
        stored.unshift({ dashboardToken: data.dashboard_token, createdAt: new Date().toISOString() });
        localStorage.setItem("framenotes:projects", JSON.stringify(stored));
      } catch {}
      const params = new URLSearchParams({
        share: data.share_token,
        dash: data.dashboard_token,
      });
      router.push(`/editor/success?${params.toString()}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to create project");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#121212] px-6 py-16">
      <SiteHeader />
      <div className="max-w-lg mx-auto">
        <Link
          href="/"
          className="text-sm text-[#6e6e6e] hover:text-[#f5f5f5] transition-colors duration-200"
        >
          ← Back
        </Link>

        <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-tight text-[#f5f5f5] mt-8 mb-2">
          New Project
        </h1>
        <p className="text-[#a8a8a8] mb-10">
          Paste a Google Drive video link. We&rsquo;ll generate a client review URL and an editor
          dashboard URL.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Field label="Project title" required>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Q4 Brand Film — v3"
              autoFocus
            />
          </Field>

          <Field label="Your name (optional)">
            <input
              type="text"
              value={editorName}
              onChange={(e) => setEditorName(e.target.value)}
              className="input-field"
              placeholder="Alex"
            />
          </Field>

          <Field label="Client name (optional)">
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="input-field"
              placeholder="Acme Co."
            />
          </Field>

          <Field label="Google Drive video link" required>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="input-field"
              placeholder="https://drive.google.com/file/d/…/view"
            />
            <p className="text-xs text-[#6e6e6e] mt-2">
              Make sure the file is shared with &ldquo;Anyone with the link&rdquo;.
            </p>
          </Field>

          {err && <p className="text-sm text-[#d4574a]">{err}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full"
          >
            {submitting ? "Creating…" : "Create review link"}
          </button>
        </form>
      </div>
    </main>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-[#a8a8a8] tracking-[0.1em] uppercase">
        {label}
        {required && <span className="text-[#d4574a] ml-0.5">*</span>}
      </span>
      <div className="mt-2">{children}</div>
    </label>
  );
}
