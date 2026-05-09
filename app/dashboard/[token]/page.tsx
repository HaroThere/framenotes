"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import CommentList from "@/components/CommentList";
import { generateRevisionsPDF } from "@/lib/pdf";
import SiteHeader from "@/components/SiteHeader";

type Project = {
  id: string;
  title: string;
  editor_name: string | null;
  client_name: string | null;
  video_url: string;
  status: "active" | "submitted" | "archived";
  created_at: string;
  submitted_at: string | null;
  share_token: string;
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

export default function DashboardPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;

  const [project, setProject] = useState<Project | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${token}?role=editor`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Not found");
      setProject(data.project);
      setComments(sortComments(data.comments));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function deleteProject() {
    if (!confirm("Delete this project and all its comments? This cannot be undone.")) return;
    const res = await fetch(`/api/projects/${token}?role=editor`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Failed to delete");
      return;
    }
    router.push("/");
  }

  function downloadPDF() {
    if (!project) return;
    generateRevisionsPDF(project, comments);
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
          <h1 className="font-serif text-2xl font-normal text-[#f5f5f5] mb-2">Dashboard not found</h1>
          <p className="text-[#a8a8a8]">{error || "This dashboard link is invalid."}</p>
        </div>
      </div>
    );
  }

  const statusConfig = {
    active: {
      label: "Active",
      classes: "bg-[#1a1a1a] text-[#a8a8a8] border border-[#2a2a2a]",
    },
    submitted: {
      label: "Submitted",
      classes: "bg-[#6b8caf]/15 text-[#8aa5c4] border border-[#6b8caf]/30",
    },
    archived: {
      label: "Archived",
      classes: "bg-[#1a1a1a] text-[#6e6e6e] border border-[#2a2a2a]",
    },
  }[project.status];

  return (
    <main className="min-h-screen bg-[#121212] px-6 py-16">
      <SiteHeader />
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-2">
          <div className="min-w-0">
            <h1 className="font-serif text-3xl font-normal tracking-tight text-[#f5f5f5] leading-snug">
              {project.title}
            </h1>
            <div className="text-sm text-[#6e6e6e] mt-1">
              {project.editor_name && <>Editor: {project.editor_name}</>}
              {project.editor_name && project.client_name && <span> · </span>}
              {project.client_name && <>Client: {project.client_name}</>}
            </div>
          </div>
          <span
            className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-medium mt-1 ${statusConfig.classes}`}
          >
            {statusConfig.label}
          </span>
        </div>

        <div className="text-xs text-[#6e6e6e] mb-10">
          Created {new Date(project.created_at).toLocaleString()}
          {project.submitted_at && (
            <> · Submitted {new Date(project.submitted_at).toLocaleString()}</>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 mb-10">
          <button
            onClick={downloadPDF}
            disabled={comments.length === 0}
            className="btn-primary"
          >
            Download PDF
          </button>
          <a
            href={`/review/${project.share_token}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            View client link
          </a>
          <button
            onClick={deleteProject}
            className="btn-danger ml-auto"
          >
            Delete
          </button>
        </div>

        {/* Comments */}
        <div>
          <div className="text-xs font-medium text-[#6e6e6e] uppercase tracking-wide mb-4">
            Comments ({comments.length})
          </div>
          {comments.length === 0 ? (
            <div className="text-[#6e6e6e] text-sm py-16 text-center">
              No comments yet. Share the client link to get started.
            </div>
          ) : (
            <div className="border border-[#2a2a2a] rounded-xl overflow-hidden bg-[#1a1a1a] divide-y divide-[#2a2a2a]">
              <CommentList comments={comments} onJump={() => {}} readOnly verbose />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
