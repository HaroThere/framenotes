"use client";

import { formatTimestamp } from "@/lib/time";

type Comment = {
  id: string;
  timestamp_seconds: number | null;
  comment_text: string;
  created_at: string;
};

type Props = {
  comments: Comment[];
  onJump: (t: number) => void;
  readOnly?: boolean;
  verbose?: boolean;
};

export default function CommentList({ comments, onJump, readOnly, verbose }: Props) {
  return (
    <ul className={readOnly && verbose ? "" : "space-y-1"}>
      {comments.map((c) => {
        const hasTimestamp = c.timestamp_seconds !== null;
        return (
          <li
            key={c.id}
            className={
              readOnly && verbose
                ? "px-5 py-4 hover:bg-[#1a1a1a] transition-colors duration-200"
                : hasTimestamp
                ? "px-3 py-3 rounded-lg hover:bg-[#1a1a1a] cursor-pointer transition-colors duration-200"
                : "px-3 py-3 rounded-lg transition-colors duration-200"
            }
            onClick={() => {
              if (!readOnly && hasTimestamp) onJump(c.timestamp_seconds as number);
            }}
          >
            <div className="flex items-start gap-3">
              {hasTimestamp ? (
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#6b8caf]/15 text-[#8aa5c4] flex-shrink-0 mt-0.5 tabular-nums">
                  {formatTimestamp(c.timestamp_seconds as number)}
                </span>
              ) : (
                <span className="text-xs px-2 py-0.5 rounded-md bg-[#2a2a2a] text-[#a8a8a8] flex-shrink-0 mt-0.5">
                  General
                </span>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-[15px] text-[#f5f5f5] whitespace-pre-wrap break-words leading-relaxed">
                  {c.comment_text}
                </p>
                {verbose && (
                  <p className="text-[13px] text-[#6e6e6e] mt-1.5">
                    {new Date(c.created_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
