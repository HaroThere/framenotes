"use client";

import { useEffect, useRef, useState } from "react";
import { extractDriveFileId, toDrivePreviewUrl } from "@/lib/drive";

type Props = {
  videoUrl: string;
  seekTarget: number | null;
  onPause?: (t: number) => void;
};

export default function VideoPlayer({ videoUrl, seekTarget, onPause }: Props) {
  const fileId = extractDriveFileId(videoUrl);
  const [mode, setMode] = useState<"native" | "iframe">("native");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const directUrl = fileId
    ? `https://drive.google.com/uc?export=download&id=${fileId}`
    : videoUrl;
  const previewUrl = fileId ? toDrivePreviewUrl(fileId) : null;

  useEffect(() => {
    if (mode === "native" && seekTarget != null && videoRef.current) {
      videoRef.current.currentTime = seekTarget;
      videoRef.current.play().catch(() => {});
    }
  }, [seekTarget, mode]);

  if (!fileId) {
    return (
      <div className="aspect-video w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-[#6e6e6e] text-sm px-6 text-center">
        Couldn&rsquo;t parse a Google Drive file ID from this link. Make sure the URL looks like
        <br />
        <code className="text-xs mt-2 block font-mono text-[#a8a8a8]">
          https://drive.google.com/file/d/FILE_ID/view
        </code>
      </div>
    );
  }

  return (
    <div>
      <div className="aspect-video w-full bg-black rounded-lg border border-[#2a2a2a] overflow-hidden">
        {mode === "native" ? (
          <video
            ref={videoRef}
            src={directUrl}
            controls
            className="w-full h-full"
            onPause={() => {
              if (videoRef.current && onPause) {
                onPause(videoRef.current.currentTime);
              }
            }}
            onError={() => setMode("iframe")}
          />
        ) : previewUrl ? (
          <iframe
            src={previewUrl}
            allow="autoplay"
            allowFullScreen
            className="w-full h-full"
          />
        ) : null}
      </div>

      {mode === "native" && (
        <p className="mt-2 text-xs text-[#6e6e6e]">
          If the video doesn&rsquo;t load, the file may not allow direct streaming —
          refresh to switch to the Drive player.
        </p>
      )}
    </div>
  );
}
