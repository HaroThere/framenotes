"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import VideoPlayer from "@/components/VideoPlayer";
import CommentList from "@/components/CommentList";
import CommentForm from "@/components/CommentForm";
import SiteHeader from "@/components/SiteHeader";

type Project = {
  id: string;
  title: string;
  editor_name: string | null;
  client_name: string | null;
  video_url: string;
  status: "active" | "submitted" | "archived";
};

type Comment = {
  id: string;
  timestamp_seconds: number | null;
  comment_text: string;
  created_at: string;
};

function sortComments(list: Comment[]): Comment[] {
  return [...list].sort((a, b) => {
    if (a.timestamp_seconds === null && b.timestamp_seconds === null)
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (a.timestamp_seconds === null) return -1;
    if (b.timestamp_seconds === null) return 1;
    return a.timestamp_seconds - b.timestamp_seconds;
  });
}

function WelcomeBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      className="rounded-xl p-5 m-1"
      style={{
        background: "rgba(107, 140, 175, 0.06)",
        border: "1px solid rgba(107, 140, 175, 0.2)",
      }}
    >
      <p className="text-xs uppercase tracking-[0.15em] text-[#6b8caf] mb-3">
        👋 Quick guide
      </p>
      <ol className="space-y-2 text-sm text-[#a8a8a8] leading-relaxed list-decimal list-inside">
        <li>Press play and watch the video</li>
        <li>Pause at any moment you want to flag</li>
        <li>Type your note in the form below</li>
        <li>Click <span className="text-[#f5f5f5]">Add comment</span> to attach it to that timestamp</li>
        <li>When finished, click <span className="text-[#f5f5f5]">Submit Revisions</span></li>
      </ol>
      <button
        onClick={onDismiss}
        className="btn-ghost mt-4 text-xs px-0 text-[#6e6e6e] hover:text-[#a8a8a8]"
      >
        Dismiss
      </button>
    </div>
  );
}

export default function ReviewPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [project, setProject] = useState<Project | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const [suggestedTime, setSuggestedTime] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${token}?role=client`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Not found");
      setProject(data.project);
      setComments(sortComments(data.comments));
      setSubmitted(data.project.status !== "active");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function addComment(timestamp: number | null, text: string) {
    if (!project) return;
    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        share_token: token,
        timestamp_seconds: timestamp,
        comment_text: text,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed");
    setComments((prev) => sortComments([...prev, data.comment]));
  }

  async function submitRevisions() {
    if (!project) return;
    if (!confirm("Submit these revisions? You won't be able to add more comments after this.")) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/submit/${token}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setSubmitted(true);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#6e6e6e]">
        Loading…
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <h1 className="font-serif text-2xl font-normal text-[#f5f5f5] mb-2">Link not found</h1>
          <p className="text-[#a8a8a8]">
            {error || "This review link is invalid or has been removed."}
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <SiteHeader />
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4 text-[#6b8caf]">✓</div>
          <h1 className="font-serif text-3xl font-normal tracking-tight text-[#f5f5f5] mb-2">
            Revisions submitted
          </h1>
          <p className="text-[#a8a8a8]">
            The editor has been notified. Thanks for your feedback on{" "}
            <span className="text-[#f5f5f5]">{project.title}</span>.
          </p>
          <div className="mt-8 text-left max-w-sm mx-auto bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 max-h-72 overflow-y-auto scrollbar-soft">
            <CommentList comments={comments} onJump={() => {}} readOnly />
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen flex flex-col lg:flex-row bg-[#121212]">
      <SiteHeader />
      {/* Video pane */}
      <div className="lg:w-[68%] w-full px-4 pt-16 pb-4 lg:px-8 lg:pb-8">
        <div className="mb-5">
          <h1 className="font-serif text-2xl font-normal tracking-tight text-[#f5f5f5]">
            {project.title}
          </h1>
          {(project.editor_name || project.client_name) && (
            <div className="text-xs text-[#6e6e6e] mt-1">
              {project.editor_name && <>Editor: {project.editor_name}</>}
              {project.editor_name && project.client_name && <span> · </span>}
              {project.client_name && <>Client: {project.client_name}</>}
            </div>
          )}
        </div>
        <VideoPlayer
          videoUrl={project.video_url}
          seekTarget={seekTarget}
          onPause={setSuggestedTime}
        />
      </div>

      {/* Comments pane */}
      <aside className="lg:w-[32%] w-full border-t lg:border-t-0 lg:border-l border-[#2a2a2a] flex flex-col bg-[#0e0e0e] max-h-screen">
        {/* Sidebar header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a]">
          <div className="text-sm font-medium text-[#f5f5f5]">Revisions</div>
          <div className="text-xs text-[#6e6e6e] mt-0.5">
            {comments.length} comment{comments.length === 1 ? "" : "s"}
          </div>
          <p className="hidden sm:block text-xs text-[#6e6e6e] mt-2.5">
            💡 Tip: Use{" "}
            <kbd className="font-mono text-[10px] bg-[#1a1a1a] border border-[#2a2a2a] rounded px-1 py-px text-[#a8a8a8]">
              Enter
            </kbd>{" "}
            and{" "}
            <kbd className="font-mono text-[10px] bg-[#1a1a1a] border border-[#2a2a2a] rounded px-1 py-px text-[#a8a8a8]">
              ⌘/Ctrl ↵
            </kbd>{" "}
            to move quickly
          </p>
        </div>

        {/* Comment list */}
        <div className="flex-1 overflow-y-auto scrollbar-soft p-3">
          {comments.length === 0 && !bannerDismissed ? (
            <WelcomeBanner onDismiss={() => setBannerDismissed(true)} />
          ) : comments.length === 0 ? (
            <div className="text-center text-[#6e6e6e] text-sm py-10 px-4 leading-relaxed">
              No comments yet. Pause the video and add your first note below.
            </div>
          ) : (
            <CommentList comments={comments} onJump={(t) => setSeekTarget(t)} />
          )}
        </div>

        {/* Comment form */}
        <div className="border-t border-[#2a2a2a] p-4 bg-[#0e0e0e] space-y-3">
          <CommentForm suggestedTime={suggestedTime} onAdd={addComment} />
          <button
            onClick={submitRevisions}
            disabled={submitting || comments.length === 0}
            className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? "Submitting…" : "Submit Revisions"}
          </button>
        </div>
      </aside>
    </main>
  );
}
