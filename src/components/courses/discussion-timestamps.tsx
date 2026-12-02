import type { ReactNode } from "react";
import { Play } from "lucide-react";

/** Render text only; timestamps never become HTML or arbitrary links. */
export function DiscussionTimestamps({
  body,
  onSeek,
  duration,
}: {
  body: string;
  onSeek?: (seconds: number) => void;
  duration?: number;
}) {
  if (!onSeek) return body;
  const content: ReactNode[] = [];
  let cursor = 0;
  const pattern =
    /(?<![\p{L}\p{N}:])(?:\d{1,3}:)?\d{1,3}:[0-5]\d(?![\p{L}\p{N}:])/gu;
  for (const match of body.matchAll(pattern)) {
    const parts = match[0].split(":").map(Number);
    const seconds = parts.reduce((total, value) => total * 60 + value, 0);
    if (
      (parts.length === 3 && parts[1] > 59) ||
      (duration !== undefined && seconds > duration)
    )
      continue;
    content.push(body.slice(cursor, match.index));
    content.push(
      <button
        key={match.index}
        type="button"
        className="discussion-timestamp"
        aria-label={`Phát video từ ${match[0]}`}
        onClick={() => onSeek(seconds)}
      >
        <Play size={11} aria-hidden="true" />
        {match[0]}
      </button>,
    );
    cursor = match.index + match[0].length;
  }
  content.push(body.slice(cursor));
  return <>{content}</>;
}
