"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type { QuizData, UpdateQuizRequest } from "@/lib/contracts/quiz";
import { quizService } from "@/services/quiz.service";
import {
  quizConfigurationSchema,
  type QuizConfigurationValues,
} from "./quiz-configuration";

const valuesFromQuiz = (quiz: QuizData): QuizConfigurationValues => ({
  title: quiz.title,
  ...quiz.policy,
});

export function useQuizEditor(quiz: QuizData) {
  const client = useQueryClient();
  const { confirm } = useAlertModal();
  const busy = useRef(false);
  // Bind the version to the loaded form, not a background cache refresh.
  const baseVersion = useRef(quiz.version);
  const [pending, setPending] = useState(false);
  const [requiresReload, setRequiresReload] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<QuizConfigurationValues>({
    resolver: zodResolver(quizConfigurationSchema),
    defaultValues: valuesFromQuiz(quiz),
  });

  async function save(values: QuizConfigurationValues) {
    if (busy.current || requiresReload || quiz.status !== "DRAFT") return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const { title, ...policy } = quizConfigurationSchema.parse(values);
      const payload: UpdateQuizRequest = {
        title,
        policy,
        expectedVersion: baseVersion.current,
      };
      if (
        !(await confirm({
          title: "Lưu cấu hình Quiz?",
          message: `Cập nhật cấu hình của Quiz “${title}”.`,
          confirmLabel: "Lưu cấu hình",
          cancelLabel: "Hủy",
        }))
      )
        return;
      const updated = await quizService.update(quiz.id, payload);
      if (
        updated.id !== quiz.id ||
        updated.status !== "DRAFT" ||
        updated.version <= payload.expectedVersion
      )
        throw new Error(
          "Phản hồi cập nhật Quiz không hợp lệ. Tải lại Quiz để kiểm tra kết quả.",
        );
      client.setQueryData(["quiz", quiz.id], updated);
      baseVersion.current = updated.version;
      form.reset(valuesFromQuiz(updated));
      void client.invalidateQueries({ queryKey: ["instructor-quizzes"] });
      toast.success("Đã lưu cấu hình Quiz.");
    } catch (cause) {
      const mustReload =
        !(cause instanceof ApiClientError) ||
        cause.status === 409 ||
        cause.status === 408 ||
        cause.status >= 500;
      setRequiresReload(mustReload);
      const message =
        cause instanceof ApiClientError && cause.status === 409
          ? "Quiz hoặc giáo trình đã thay đổi. Nội dung đang nhập được giữ lại; tải lại Quiz trước khi lưu tiếp."
          : cause instanceof Error
            ? cause.message
            : "Không lưu được cấu hình Quiz.";
      setError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function reload() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      if (
        form.formState.isDirty &&
        !(await confirm({
          title: "Tải lại Quiz?",
          message:
            "Các thay đổi cấu hình chưa lưu sẽ bị thay bằng dữ liệu mới nhất từ server.",
          confirmLabel: "Tải lại",
          cancelLabel: "Hủy",
        }))
      )
        return;
      const fresh = await quizService.get(quiz.id);
      client.setQueryData(["quiz", quiz.id], fresh);
      baseVersion.current = fresh.version;
      form.reset(valuesFromQuiz(fresh));
      await client.invalidateQueries({
        queryKey: ["quiz-course", fresh.courseId],
      });
      setRequiresReload(false);
      setError(null);
      toast.info("Đã tải lại Quiz.");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Không tải lại được Quiz.";
      setError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { form, pending, requiresReload, error, save, reload };
}
