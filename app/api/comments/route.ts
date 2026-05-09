import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { share_token, timestamp_seconds, comment_text } = await req.json();

    if (!share_token || typeof comment_text !== "string" || !comment_text.trim()) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // null means "general comment with no specific timestamp" — that's valid
    let ts: number | null = null;
    if (timestamp_seconds !== null && timestamp_seconds !== undefined) {
      ts = Number(timestamp_seconds);
      if (!Number.isFinite(ts) || ts < 0) {
        return NextResponse.json({ error: "Invalid timestamp" }, { status: 400 });
      }
    }

    // Look up project, ensure active
    const { data: project, error: pErr } = await supabase
      .from("projects")
      .select("id, status")
      .eq("share_token", share_token)
      .single();

    if (pErr || !project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    if (project.status !== "active") {
      return NextResponse.json(
        { error: "This project is locked. Comments can no longer be added." },
        { status: 403 }
      );
    }

    const { data: comment, error } = await supabase
      .from("comments")
      .insert({
        project_id: project.id,
        timestamp_seconds: ts,
        comment_text: comment_text.trim(),
      })
      .select("id, timestamp_seconds, comment_text, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ comment });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
