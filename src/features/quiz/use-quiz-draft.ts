"use client";

import { useRef, useState } from "react";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type { QuizData } from "@/lib/contracts/quiz";
import { quizApi } from "./api";
import {
  buildCreateQuizRequest,
  type QuizConfigurationValues,
  type SelectedQuizLocation,
} from "./quiz-configuration";

export function useQuizDraft() {
  const { confirm } = useAlertModal();
  const busy = useRef(false);
  const created = useRef<QuizData | null>(null);
  const uncertain = useRef(false);
  const [pending, setPending] = useState(false);
  const [createdQuiz, setCreatedQuiz] = useState<QuizData | null>(null);
  const [creationUncertain, setCreationUncertain] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createDraft(
    location: SelectedQuizLocation,
    values: QuizConfigurationValues,
  ) {
    if (busy.current || created.current || uncertain.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    let sent = false;
    try {
      const payload = buildCreateQuizRequest(location, values);
      const accepted = await confirm({
        title: "Tạo Quiz nháp?",
        message: `Tạo Quiz “${payload.title}” tại ${location.courseTitle} · ${location.chapterTitle}${location.lessonTitle ? ` · ${location.lessonTitle}` : " · Cuối chương"}. Quiz được lưu ở trạng thái nháp.`,
        confirmLabel: "Tạo Quiz nháp",
        cancelLabel: "Hủy",
      });
      if (!accepted) return;
      sent = true;
      const { data } = await quizApi.create(payload);
      if (!data?.id || data.status !== "DRAFT")
        throw new Error("Phản hồi tạo Quiz không hợp lệ.");
      // Preserve the server's ID and versions unchanged for question authoring.
      created.current = data;
      setCreatedQuiz(data);
      toast.success("Đã tạo Quiz nháp.");
    } catch (cause) {
      const definiteRejection =
        cause instanceof ApiClientError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 408;
      const unknownOutcome = sent && !definiteRejection;
      if (unknownOutcome) {
        // POST create has no backend idempotency. Never automatically resend
        // after an ambiguous network/server failure that may have committed.
        uncertain.current = true;
        setCreationUncertain(true);
      }
      const message = unknownOutcome
        ? "Chưa xác định được Quiz đã tạo hay chưa. Đã chặn gửi lại để tránh tạo trùng. Hãy kiểm tra danh sách Quiz trước khi tạo lại."
        : cause instanceof Error
          ? cause.message
          : "Không tạo được Quiz nháp. Hãy thử lại.";
      setError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { createDraft, pending, createdQuiz, creationUncertain, error };
}
