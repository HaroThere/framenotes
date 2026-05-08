"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";

type SortPref = "newest" | "oldest" | "active";

type StoredProject = {
  dashboardToken: string;
  createdAt: string;
};

type FetchedProject = {
  dashboardToken: string;
  title: string;
  status: "active" | "submitted" | "archived";
  commentCount: number;
  createdAt: string;
};

function readStorage(): StoredProject[] {
  try {
    return JSON.parse(localStorage.getItem("framenotes:projects") || "[]");
  } catch {
    return [];
  }
}

function writeStorage(projects: StoredProject[]) {
  try {
    localStorage.setItem("framenotes:projects", JSON.stringify(projects));
  } catch {}
}

function readSortPref(): SortPref {
  try {
    const v = localStorage.getItem("framenotes:sortPreference");
    if (v === "newest" || v === "oldest" || v === "active") return v;
  } catch {}
  return "newest";
}

function writeSortPref(pref: SortPref) {
  try {
    localStorage.setItem("framenotes:sortPreference", pref);
  } catch {}
}

function sortProjects(projects: FetchedProject[], pref: SortPref): FetchedProject[] {
  const copy = [...projects];
  if (pref === "newest") {
    return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  if (pref === "oldest") {
    return copy.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }
  // active: Active → Submitted → Archived, then newest within group
  const order = { active: 0, submitted: 1, archived: 2 };
  return copy.sort((a, b) => {
    const diff = (order[a.status] ?? 3) - (order[b.status] ?? 3);
    if (diff !== 0) return diff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const STATUS_PILL: Record<string, string> = {
  active: "bg-[#1a1a1a] border border-[#2a2a2a] text-[#a8a8a8]",
  submitted: "bg-[#6b8caf]/15 text-[#8aa5c4] border border-[#6b8caf]/30",
  archived: "bg-[#1a1a1a] text-[#6e6e6e] border border-transparent",
};

const SORT_LABELS: Record<SortPref, string> = {
  newest: "Newest ↓",
  oldest: "Oldest ↓",
  active: "Active first ↓",
};

export default function Home() {
  const router = useRouter();
  const [showClient, setShowClient] = useState(false);
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");

  // Recent projects state — all undefined until client hydrates
  const [storedProjects, setStoredProjects] = useState<StoredProject[] | null>(null);
  const [fetchedProjects, setFetchedProjects] = useState<FetchedProject[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState<SortPref>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const stored = readStorage();
    const pref = readSortPref();
    setStoredProjects(stored);
    setSort(pref);
  }, []);

  // Fetch project details whenever storedProjects changes
  useEffect(() => {
    if (storedProjects === null) return;
    if (storedProjects.length === 0) {
      setFetchedProjects([]);
      return;
    }

    setLoading(true);
    const tokens = storedProjects.map((p) => p.dashboardToken);

    fetch("/api/projects/by-tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tokens }),
    })
      .then((r) => r.json())
      .then((data) => {
        const fetched: FetchedProject[] = data.projects || [];
        // Remove stale tokens from localStorage
        const validTokens = new Set(fetched.map((p) => p.dashboardToken));
        const remaining = storedProjects.filter((p) => validTokens.has(p.dashboardToken));
        if (remaining.length !== storedProjects.length) {
          writeStorage(remaining);
          setStoredProjects(remaining);
        }
        setFetchedProjects(fetched);
      })
      .catch(() => {
        setFetchedProjects([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [storedProjects]);

  // Close sort dropdown on outside click
  useEffect(() => {
    if (!sortOpen) return;
    function handleClick(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [sortOpen]);

  // Close tooltip on outside click
  useEffect(() => {
    if (!showTooltip) return;
    function handleClick(e: MouseEvent) {
      if (tooltipRef.current && !tooltipRef.current.contains(e.target as Node)) {
        setShowTooltip(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showTooltip]);

  function removeProject(token: string) {
    const updated = (storedProjects || []).filter((p) => p.dashboardToken !== token);
    writeStorage(updated);
    setStoredProjects(updated);
    setFetchedProjects((prev) => (prev || []).filter((p) => p.dashboardToken !== token));
  }

  function selectSort(pref: SortPref) {
    setSort(pref);
    writeSortPref(pref);
    setSortOpen(false);
  }

  function openClientLink(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const url = new URL(link.trim());
      const match = url.pathname.match(/\/review\/([A-Za-z0-9_-]+)/);
      if (match) {
        router.push(`/review/${match[1]}`);
        return;
      }
      setErr("That doesn't look like a review link.");
    } catch {
      const token = link.trim();
      if (/^[A-Za-z0-9_-]{6,}$/.test(token)) {
        router.push(`/review/${token}`);
        return;
      }
      setErr("Please paste the full review link.");
    }
  }

  const showRecentSection =
    storedProjects !== null &&
    storedProjects.length > 0 &&
    (loading || (fetchedProjects !== null && fetchedProjects.length > 0));

  const sorted = fetchedProjects ? sortProjects(fetchedProjects, sort) : [];

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{
        background:
          "radial-gradient(ellipse at 50% 45%, rgba(107,140,175,0.07) 0%, rgba(245,245,245,0.03) 35%, #121212 70%)",
      }}
    >
      <div className="w-full flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-xs text-center flex flex-col items-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#6e6e6e] mb-6">
          Timestamped Feedback
        </p>

        <h1
          className="font-serif text-7xl md:text-8xl font-normal tracking-tight text-[#f5f5f5] mb-4"
          style={{
            textShadow:
              "0 0 80px rgba(245,245,245,0.15), 0 0 160px rgba(107,140,175,0.1)",
          }}
        >
          FrameNotes
        </h1>

        <p className="text-sm tracking-wide text-[#a8a8a8] mb-12">
          No accounts required.
        </p>

        {!showClient ? (
          <div className="flex flex-col gap-4 w-full">
            <Link href="/editor" className="btn-primary w-full">
              I&rsquo;m an Editor
            </Link>
            <button
              onClick={() => setShowClient(true)}
              className="btn-secondary w-full"
            >
              I&rsquo;m a Client
            </button>
          </div>
        ) : (
          <form onSubmit={openClientLink} className="space-y-3 w-full text-left">
            <label className="block text-sm text-[#a8a8a8]">
              Paste the review link your editor shared with you
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…/review/abc123"
              className="input-field"
              autoFocus
            />
            {err && <p className="text-sm text-[#d4574a]">{err}</p>}
            <button type="submit" className="btn-primary w-full">
              Open review
            </button>
            <button
              type="button"
              onClick={() => setShowClient(false)}
              className="w-full py-2 text-sm text-[#6e6e6e] hover:text-[#a8a8a8] transition-colors duration-200"
            >
              ← Back
            </button>
          </form>
        )}

        </div>

        {/* Recent projects section */}
        {showRecentSection && (
          <div className="w-full max-w-sm mt-10 text-left">
            {/* Section header */}
            <div className="flex items-center justify-between py-2 mb-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs uppercase tracking-[0.12em] text-[#6e6e6e] whitespace-nowrap">
                  Your projects on this device
                </span>
                <div className="relative" ref={tooltipRef}>
                  <button
                    onClick={() => setShowTooltip((v) => !v)}
                    className="text-[#5e5e5e] hover:text-[#a8a8a8] transition-colors duration-200 flex items-center"
                    aria-label="Info"
                  >
                    <Info size={14} />
                  </button>
                  {showTooltip && (
                    <div className="absolute left-0 top-5 z-20 w-56 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-3 shadow-lg text-xs text-[#a8a8a8] leading-relaxed">
                      Saved in this browser only. Won&rsquo;t appear on other devices or after clearing browser data.
                    </div>
                  )}
                </div>
              </div>

              {/* Sort control */}
              <div className="relative" ref={sortRef}>
                <button
                  onClick={() => setSortOpen((v) => !v)}
                  className="text-xs text-[#a8a8a8] hover:text-[#f5f5f5] transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  Sort: {SORT_LABELS[sort]}
                </button>
                {sortOpen && (
                  <div className="absolute right-0 top-6 z-20 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-1 shadow-lg min-w-[140px]">
                    {(["newest", "oldest", "active"] as SortPref[]).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => selectSort(opt)}
                        className="w-full flex items-center justify-between px-3 py-1.5 rounded-md text-xs hover:bg-[#232323] transition-colors duration-150 cursor-pointer"
                      >
                        <span className={sort === opt ? "text-[#f5f5f5]" : "text-[#a8a8a8]"}>
                          {opt === "newest" ? "Newest first" : opt === "oldest" ? "Oldest first" : "Active first"}
                        </span>
                        {sort === opt && <span className="text-[#6b8caf] ml-2">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Project list */}
            <div
              className="overflow-y-auto scrollbar-soft"
              style={{
                maxHeight: "280px",
                maskImage: "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
              }}
            >
              {loading ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-14 bg-[#1a1a1a] animate-pulse rounded-lg" />
                  ))}
                </div>
              ) : (
                <div className="space-y-0.5">
                  {sorted.map((project) => (
                    <div
                      key={project.dashboardToken}
                      onClick={() => router.push(`/dashboard/${project.dashboardToken}`)}
                      className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-[#1a1a1a] transition-colors duration-150 cursor-pointer group"
                    >
                      <div className="flex-1 min-w-0 mr-3">
                        <div className="text-[15px] text-[#f5f5f5] font-medium truncate">
                          {project.title}
                        </div>
                        <div className="text-xs text-[#6e6e6e] mt-0.5">
                          Created {formatDate(project.createdAt)} · {project.commentCount} comment{project.commentCount !== 1 ? "s" : ""}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium uppercase tracking-wider ${STATUS_PILL[project.status] ?? STATUS_PILL.archived}`}
                        >
                          {project.status}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeProject(project.dashboardToken);
                          }}
                          className="text-[#6e6e6e] hover:text-[#d4574a] transition-colors duration-150 text-base leading-none"
                          aria-label="Remove from list"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-[#6e6e6e] pb-8">&copy; 2026</p>
    </main>
  );
}
