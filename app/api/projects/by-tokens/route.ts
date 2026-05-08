import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { tokens } = await req.json();
    if (!Array.isArray(tokens) || tokens.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    const { data: projects, error } = await supabase
      .from("projects")
      .select("id, dashboard_token, title, status, created_at")
      .in("dashboard_token", tokens);

    if (error) throw error;
    if (!projects || projects.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    const projectIds = projects.map((p) => p.id);
    const { data: comments } = await supabase
      .from("comments")
      .select("project_id")
      .in("project_id", projectIds);

    const commentCounts: Record<string, number> = {};
    for (const c of comments || []) {
      commentCounts[c.project_id] = (commentCounts[c.project_id] || 0) + 1;
    }

    const result = projects.map((p) => ({
      dashboardToken: p.dashboard_token,
      title: p.title,
      status: p.status,
      commentCount: commentCounts[p.id] || 0,
      createdAt: p.created_at,
    }));

    return NextResponse.json({ projects: result });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
