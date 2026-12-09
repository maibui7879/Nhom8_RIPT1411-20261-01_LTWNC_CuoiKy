"use client";

import { createElement, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type { QuizData, UpdateQuizRequest } from "@/lib/contracts/quiz";
import { quizService } from "@/services/quiz.service";
import {
  authoringApi,
  type AuthoringData,
} from "@/features/courses/authoring-api";
import { loadQuizAuthoring } from "./use-quiz-location";
import { formatQuizDuration } from "./quiz-duration.utils";
import {
  quizConfigurationSchema,
  quizPublishIssue,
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
  const [publishError, setPublishError] = useState<string | null>(null);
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
  async function publish(options: {
    blockedReason: string | null;
    onPublished?: (data: AuthoringData) => void;
  }) {
    if (busy.current || pending || quiz.status !== "DRAFT") return;
    if (options.blockedReason || form.formState.isDirty || requiresReload) {
      const message =
        options.blockedReason ??
        "Lưu hoặc tải lại cấu hình trước khi hoàn tất Quiz.";
      setPublishError(message);
      toast.error(message);
      return;
    }
    busy.current = true;
    setPending(true);
    setPublishError(null);
    let sent = false;
    let committed = false;
    try {
      const [fresh, rows, authoring] = await Promise.all([
        quizService.get(quiz.id),
        quizService.loadQuestions(quiz.id),
        loadQuizAuthoring(quiz),
      ]);
      if (
        fresh.status !== "DRAFT" ||
        fresh.version !== baseVersion.current ||
        fresh.assessmentVersion !== quiz.assessmentVersion
      ) {
        setRequiresReload(true);
        throw new Error("Quiz đã thay đổi. Tải lại Quiz trước khi hoàn tất.");
      }
      const issue = quizPublishIssue(fresh, rows);
      if (issue) throw new Error(issue);
      if (
        authoring.course.instructorId !== fresh.instructorId ||
        authoring.course.id !== fresh.courseId ||
        (authoring.revision?.id ?? null) !== (fresh.revisionId ?? null) ||
        !["DRAFT", "REJECTED"].includes(
          authoring.revision?.status ?? authoring.course.status,
        )
      )
        throw new Error(
          "Giáo trình hoặc bản cập nhật hiện tại không cho phép hoàn tất Quiz.",
        );
      const chapter = authoring.outline.chapters.find(
        (row) => row.id === fresh.chapterId,
      );
      const reference =
        fresh.placement === "SECTION_END"
          ? chapter?.endSectionQuiz
          : chapter?.lessons
              .find((lesson) => lesson.id === fresh.lessonId)
              ?.items.find(
                (item) => item.type === "QUIZ" && item.quizId === fresh.id,
              );
      if (
        !reference ||
        !("quizId" in reference) ||
        reference.quizId !== fresh.id ||
        reference.assessmentVersion !== fresh.assessmentVersion
      )
        throw new Error(
          "Giáo trình chưa liên kết đúng Quiz và phiên bản. Kiểm tra liên kết trước khi hoàn tất.",
        );
      const syncScore =
        fresh.placement === "SECTION_END" &&
        "passingScorePercent" in reference &&
        reference.passingScorePercent !== fresh.policy.passingScorePercent;
      const policy = fresh.policy;
      const summary: Array<[string, string | number]> = [
        ["Tên Quiz", fresh.title],
        ["Số câu hỏi", rows.length],
        ["Tổng điểm", rows.reduce((sum, row) => sum + row.points, 0)],
        [
          "Loại Quiz",
          policy.quizType === "GRADED" ? "Có chấm điểm" : "Luyện tập",
        ],
        ["Thời lượng", formatQuizDuration(policy.durationSeconds)],
        ["Điểm đạt", `${policy.passingScorePercent}%`],
        ["Số lần làm tối đa", policy.maxAttempts],
        [
          "Bắt buộc hoàn thành khóa học",
          policy.requiredForCompletion ? "Có" : "Không",
        ],
        ["Trộn câu hỏi", policy.shuffleQuestions ? "Có" : "Không"],
        ["Trộn đáp án", policy.shuffleChoices ? "Có" : "Không"],
        [
          "Xem đáp án và lời giải",
          policy.reviewPolicy === "AFTER_SUBMISSION"
            ? "Sau khi nộp bài"
            : "Không cho xem",
        ],
      ];
      if (
        !(await confirm({
          title: "Hoàn tất tạo Quiz?",
          message: `Sau khi hoàn tất, bạn không thể sửa cấu hình hoặc câu hỏi của Quiz này.${syncScore ? " Điểm đạt của Quiz cuối chương sẽ được đồng bộ trước khi hoàn tất." : ""}`,
          details: createElement(
            "dl",
            { className: "quiz-publish-summary" },
            summary.map(([label, value]) =>
              createElement(
                "div",
                { key: label },
                createElement("dt", null, label),
                createElement("dd", null, value),
              ),
            ),
          ),
          confirmLabel: "Xác nhận hoàn tất",
          cancelLabel: "Hủy",
        }))
      )
        return;
      if (syncScore && chapter) {
        sent = true;
        await authoringApi.updateChapter(chapter.id, {
          title: chapter.title,
          expectedVersion: chapter.version,
          ...(fresh.revisionId ? { revisionId: fresh.revisionId } : {}),
          endSectionQuiz: {
            quizId: fresh.id,
            assessmentVersion: fresh.assessmentVersion,
            passingScorePercent: policy.passingScorePercent,
          },
        });
      }
      sent = true;
      const published = await quizService.publish(fresh.id, fresh.version);
      if (
        published.id !== fresh.id ||
        published.status !== "PUBLISHED" ||
        published.version <= fresh.version ||
        published.assessmentVersion !== fresh.assessmentVersion
      )
        throw new Error(
          "Không xác nhận được Quiz đã hoàn tất. Tải lại Quiz để kiểm tra trạng thái.",
        );
      committed = true;
      client.setQueryData(["quiz", quiz.id], published);
      baseVersion.current = published.version;
      form.reset(valuesFromQuiz(published));
      await client.invalidateQueries({ queryKey: ["instructor-quizzes"] });
      try {
        const [latest, outline, latestRows] = await Promise.all([
          quizService.get(quiz.id),
          loadQuizAuthoring(published),
          quizService.loadQuestions(quiz.id),
        ]);
        if (
          latest.id !== published.id ||
          latest.status !== "PUBLISHED" ||
          latest.assessmentVersion !== published.assessmentVersion ||
          latest.version < published.version
        )
          throw new Error(
            "Chưa nhận được trạng thái Quiz đã hoàn tất mới nhất.",
          );
        client.setQueryData(["quiz", quiz.id], latest);
        client.setQueryData(["quiz-questions", quiz.id], latestRows);
        client.setQueryData(
          ["quiz-course", quiz.courseId, quiz.revisionId ?? "current"],
          outline,
        );
        options.onPublished?.(outline);
        toast.success("Đã hoàn tất tạo Quiz.");
      } catch {
        setPublishError(
          "Quiz đã hoàn tất nhưng chưa đồng bộ được đầy đủ dữ liệu. Dùng nút Đồng bộ lại để kiểm tra.",
        );
        toast.info("Quiz đã hoàn tất; chưa tải lại được đầy đủ dữ liệu.");
      }
    } catch (cause) {
      const definite =
        cause instanceof ApiClientError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 408;
      if (
        sent &&
        !committed &&
        (!definite || (cause instanceof ApiClientError && cause.status === 409))
      )
        setRequiresReload(true);
      const message =
        cause instanceof Error ? cause.message : "Không thể hoàn tất Quiz.";
      setPublishError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function syncPublished(onPublished?: (data: AuthoringData) => void) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const fresh = await quizService.get(quiz.id);
      const outline = await loadQuizAuthoring(fresh);
      client.setQueryData(["quiz", quiz.id], fresh);
      client.setQueryData(
        ["quiz-course", quiz.courseId, quiz.revisionId ?? "current"],
        outline,
      );
      baseVersion.current = fresh.version;
      form.reset(valuesFromQuiz(fresh));
      setRequiresReload(false);
      await client.invalidateQueries({ queryKey: ["instructor-quizzes"] });
      onPublished?.(outline);
      setPublishError(null);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Chưa đồng bộ được Quiz.";
      setPublishError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return {
    form,
    pending,
    requiresReload,
    error,
    publishError,
    save,
    reload,
    publish,
    syncPublished,
  };
}
