import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// role=client → look up by share_token (sanitize fields)
// role=editor → look up by dashboard_token (full payload)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role") || "client";
  const { token } = await params;

  const column = role === "editor" ? "dashboard_token" : "share_token";

  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq(column, token)
    .single();

  if (error || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { data: comments } = await supabase
    .from("comments")
    .select("id, timestamp_seconds, comment_text, created_at")
    .eq("project_id", project.id)
    .order("timestamp_seconds", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: true });

  // Strip dashboard_token for client role
  const safe =
    role === "editor"
      ? project
      : {
          id: project.id,
          title: project.title,
          editor_name: project.editor_name,
          client_name: project.client_name,
          video_url: project.video_url,
          status: project.status,
        };

  return NextResponse.json({ project: safe, comments: comments || [] });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  // Only editors (dashboard token holders) may delete.
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  if (role !== "editor") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { token } = await params;
  const { data: project, error: findErr } = await supabase
    .from("projects")
    .select("id")
    .eq("dashboard_token", token)
    .single();

  if (findErr || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // Comments cascade via FK ON DELETE CASCADE
  const { error: delErr } = await supabase.from("projects").delete().eq("id", project.id);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
