"use client";
import { useState, type RefObject } from "react";
import { ExternalLink } from "lucide-react";
import { safeMediaUrl } from "@/components/courses/course-content";
import type { LearningItemData } from "@/lib/contracts/course";
import type { LearningResumeData } from "@/lib/contracts/learning";
import { playbackPosition } from "./player.utils";

export function LearningVideo({
  item,
  resume,
  contentVersion,
  videoRef,
  onSave,
}: {
  item: Extract<LearningItemData, { type: "VIDEO" }>;
  resume: LearningResumeData | null;
  contentVersion: number;
  videoRef: RefObject<HTMLVideoElement | null>;
  onSave: () => Promise<void>;
}) {
  const source = safeMediaUrl(item.videoUrl);
  const [failed, setFailed] = useState(false);
  return (
    <section className="learning-player-video" aria-label="Video bài học">
      {source ? (
        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          src={source}
          onLoadedMetadata={() => {
            const target = videoRef.current;
            if (
              target &&
              resume?.learningItemId === item.id &&
              resume.contentVersion === contentVersion &&
              resume.positionSeconds !== null
            ) {
              const actual = Number.isFinite(target.duration)
                ? target.duration
                : item.durationSeconds;
              target.currentTime = playbackPosition(
                resume.positionSeconds,
                Math.min(actual, item.durationSeconds),
              );
            }
          }}
          onPause={() => void onSave()}
          onEnded={() => void onSave()}
          onError={() => setFailed(true)}
        />
      ) : (
        <p role="alert">Đường dẫn video không hợp lệ.</p>
      )}
      {failed && (
        <p role="alert">
          Chưa tải được video. Kiểm tra kết nối hoặc dùng liên kết mở video trực
          tiếp.
        </p>
      )}
      {source && (
        <a
          className="learning-player-text-link"
          href={source}
          target="_blank"
          rel="noopener noreferrer"
        >
          Mở video trực tiếp <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
