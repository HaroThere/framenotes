import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { supabase } from "@/lib/supabase";
import { isValidDriveUrl } from "@/lib/drive";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, editor_name, client_name, video_url } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (!video_url || typeof video_url !== "string") {
      return NextResponse.json({ error: "Video URL is required" }, { status: 400 });
    }
    if (!isValidDriveUrl(video_url)) {
      return NextResponse.json(
        { error: "That doesn't look like a valid Google Drive video link." },
        { status: 400 }
      );
    }

    const share_token = nanoid(12);
    const dashboard_token = nanoid(12);

    const { data, error } = await supabase
      .from("projects")
      .insert({
        share_token,
        dashboard_token,
        title: title.trim(),
        editor_name: editor_name || null,
        client_name: client_name || null,
        video_url: video_url.trim(),
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      id: data.id,
      share_token: data.share_token,
      dashboard_token: data.dashboard_token,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
