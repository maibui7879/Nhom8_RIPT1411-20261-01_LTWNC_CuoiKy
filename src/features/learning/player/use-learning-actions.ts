"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { learningService } from "@/services/learning.service";
import type {
  ItemProgressData,
  LessonProgressData,
} from "@/lib/contracts/learning";
import type { LearningPlayerData } from "./player.types";
import { learningErrorMessage, playbackPosition } from "./player.utils";

export function useLearningActions(data: LearningPlayerData) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const revision = useRef(data.resume?.revision ?? 0);
  const running = useRef(false);
  const mounted = useRef(false);
  const departing = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const [operation, setOperation] = useState<
    "resume" | "item" | "lesson" | null
  >(null);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [resumeConflict, setResumeConflict] = useState(false);
  const [itemResult, setItemResult] = useState<ItemProgressData | null>(null);
  const [lessonResult, setLessonResult] = useState<LessonProgressData | null>(
    null,
  );
  const selected = data.selected?.item;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  async function savePosition() {
    if (
      !selected ||
      running.current ||
      resumeConflict ||
      !mounted.current ||
      departing.current
    )
      return;
    // A video that has not loaded metadata must not replace a real saved position with zero.
    if (
      selected.type === "VIDEO" &&
      (!video.current || video.current.readyState < 1)
    ) {
      setError(
        "Video chưa tải được vị trí phát. Thử lại sau khi video sẵn sàng.",
      );
      return;
    }
    running.current = true;
    setOperation("resume");
    setError(null);
    setMessage(null);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const saved = await learningService.saveResume(
        data.courseId,
        {
          lessonId: selected.lessonId,
          learningItemId: selected.id,
          contentVersion: data.progress.contentVersion,
          positionSeconds:
            selected.type === "VIDEO"
              ? playbackPosition(
                  video.current?.currentTime ?? 0,
                  selected.durationSeconds,
                )
              : null,
          expectedRevision: revision.current,
        },
        AbortSignal.any([abort.signal, AbortSignal.timeout(25_000)]),
      );
      if (!mounted.current) return;
      revision.current = saved.revision;
      setMessage("Đã lưu vị trí học.");
    } catch (cause) {
      if (!mounted.current) return;
      if (cause instanceof ApiClientError && cause.status === 409) {
        setResumeConflict(true);
        setError(
          "Vị trí học đã thay đổi ở phiên khác. Tải lại dữ liệu trước khi lưu tiếp để tránh ghi đè.",
        );
      } else setError(learningErrorMessage(cause));
    } finally {
      running.current = false;
      if (mounted.current) setOperation(null);
    }
  }

  async function complete(kind: "item" | "lesson") {
    if (
      !selected ||
      running.current ||
      !mounted.current ||
      departing.current ||
      (kind === "item" && selected.type === "QUIZ")
    )
      return;
    running.current = true;
    setOperation(kind);
    setError(null);
    setMessage(null);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const body = {
        completed: true as const,
        contentVersion: data.progress.contentVersion,
      };
      if (kind === "item") {
        const result = await learningService.completeItem(
          selected.id,
          body,
          AbortSignal.any([abort.signal, AbortSignal.timeout(25_000)]),
          data.courseId,
        );
        if (mounted.current) setItemResult(result);
      } else {
        const result = await learningService.completeLesson(
          selected.lessonId,
          body,
          AbortSignal.any([abort.signal, AbortSignal.timeout(25_000)]),
          data.courseId,
        );
        if (mounted.current) setLessonResult(result);
      }
      if (mounted.current) {
        setMessage(
          kind === "item"
            ? "Đã lưu hoàn thành nội dung."
            : "Đã lưu hoàn thành bài học.",
        );
        startTransition(() => router.refresh());
      }
    } catch (cause) {
      if (mounted.current) setError(learningErrorMessage(cause));
    } finally {
      running.current = false;
      if (mounted.current) setOperation(null);
    }
  }

  const lessonProgress = lessonResult ?? data.lessonProgress;
  const itemProgress =
    itemResult ??
    lessonProgress?.items.find(
      (item) => item.learningItemId === selected?.id,
    ) ??
    null;
  return {
    video,
    operation,
    busy: operation !== null || refreshing,
    error,
    message,
    resumeConflict,
    lessonProgress,
    itemProgress,
    savePosition,
    complete,
    refresh: () => startTransition(() => router.refresh()),
    prepareNavigation: () => {
      if (running.current) return false;
      departing.current = true;
      return true;
    },
  };
}
