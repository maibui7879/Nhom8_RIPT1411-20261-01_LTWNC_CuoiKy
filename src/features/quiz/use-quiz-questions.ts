"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import { quizService } from "@/services/quiz.service";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
  QuizData,
} from "@/lib/contracts/quiz";
import { quizQuestionSchema } from "./quiz-question-schema";
import { quizSkillsApi } from "./authoring-api";
import { useQuestionForm } from "./use-question-form";

export function useQuizQuestions(
  quiz: QuizData,
  editable: boolean,
  initialData?: QuestionAuthoringDTO[],
) {
  const client = useQueryClient();
  const { confirm } = useAlertModal();
  const queryKey = ["quiz-questions", quiz.id];
  const query = useQuery({
    queryKey,
    initialData,
    queryFn: () => quizService.loadQuestions(quiz.id),
  });
  const skills = useQuery({
    queryKey: ["quiz-skills", quiz.courseId],
    queryFn: async () => (await quizSkillsApi.list(quiz.courseId)).data.skills,
  });
  const [selection, setSelection] = useState<
    QuestionAuthoringDTO | "new" | null
  >(null);
  const form = useQuestionForm();
  const dirty = form.isDirty;
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const uncertainCreate = useRef<CreateQuestionRequest | null>(null);
  const canWrite = editable && !pending && !blocked && query.isSuccess;

  async function choose(next: typeof selection) {
    if (busy.current) return;
    if (
      next !== null &&
      next !== "new" &&
      selection !== null &&
      selection !== "new" &&
      next.id === selection.id
    )
      return;
    if (next === "new" && (!editable || blocked)) return;
    busy.current = true;
    try {
      if (
        dirty &&
        !(await confirm({
          title: "Bỏ thay đổi câu hỏi?",
          message: "Nội dung câu hỏi chưa lưu sẽ bị mất nếu bạn tiếp tục.",
          confirmLabel: "Bỏ thay đổi",
          cancelLabel: "Hủy",
        }))
      )
        return;
      form.reset(next === "new" || next === null ? undefined : next);
      setSelection(next);
      // Keep an unresolved create tied to its current draft until reconciled.
      if (!blocked) setError(null);
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Không đọc được dữ liệu câu hỏi.";
      setError(message);
      toast.error(message);
    } finally {
      busy.current = false;
    }
  }

  async function refresh() {
    const [questions, freshQuiz] = await Promise.all([
      quizService.loadQuestions(quiz.id),
      quizService.get(quiz.id),
    ]);
    client.setQueryData(queryKey, questions);
    client.setQueryData(["quiz", quiz.id], freshQuiz);
    void client.invalidateQueries({ queryKey: ["instructor-quizzes"] });
    return questions;
  }

  function fail(cause: unknown, uncertain: boolean) {
    const stale =
      cause instanceof ApiClientError &&
      [401, 403, 404, 409].includes(cause.status);
    setBlocked(uncertain || stale);
    const message = uncertain
      ? "Chưa xác định được kết quả thao tác. Nội dung đang nhập được giữ lại; hãy tải lại danh sách để kiểm tra trước khi lưu tiếp."
      : cause instanceof ApiClientError && cause.status === 409
        ? "Câu hỏi hoặc Quiz đã thay đổi. Nội dung đang nhập được giữ lại; tải lại danh sách trước khi sửa tiếp."
        : cause instanceof Error
          ? cause.message
          : "Không lưu được câu hỏi.";
    setError(message);
    toast.error(message);
  }

  async function save(body: CreateQuestionRequest): Promise<boolean> {
    if (!canWrite || busy.current || selection === null) return false;
    busy.current = true;
    setPending(true);
    setError(null);
    let sent = false;
    let committed = false;
    const target = selection === "new" ? null : selection;
    try {
      const payload = quizQuestionSchema.parse(body);
      if (
        !(await confirm({
          title: target ? "Lưu thay đổi câu hỏi?" : "Thêm câu hỏi vào Quiz?",
          message: target
            ? "Cập nhật nội dung và đáp án của câu hỏi đang chọn."
            : "Lưu câu hỏi này vào Quiz.",
          confirmLabel: "Lưu câu hỏi",
          cancelLabel: "Hủy",
        }))
      )
        return false;
      sent = true;
      const saved = target
        ? await quizService.updateQuestion(target.id, {
            ...payload,
            expectedVersion: target.version,
          })
        : await quizService.createQuestion(quiz.id, payload);
      if (
        !saved?.id ||
        !Number.isSafeInteger(saved.version) ||
        saved.version < 1 ||
        (target && (saved.id !== target.id || saved.version <= target.version))
      )
        throw new Error(
          "Phản hồi lưu câu hỏi không hợp lệ. Tải lại danh sách để kiểm tra kết quả.",
        );
      // Validate and hydrate the form before accepting a successful response.
      form.reset(saved);
      committed = true;
      client.setQueryData<QuestionAuthoringDTO[]>(queryKey, (rows) => {
        if (!rows) return [saved];
        return rows.some((row) => row.id === saved.id)
          ? rows.map((row) => (row.id === saved.id ? saved : row))
          : [...rows, saved];
      });
      setSelection(saved);
      uncertainCreate.current = null;
      try {
        const rows = await refresh();
        const index = rows.findIndex((row) => row.id === saved.id);
        if (index >= 0) {
          form.reset(rows[index]);
          setSelection(rows[index]);
          setPage(Math.floor(index / 20) + 1);
        }
        setBlocked(false);
        toast.success(target ? "Đã cập nhật câu hỏi." : "Đã thêm câu hỏi.");
      } catch {
        setBlocked(true);
        const message =
          "Câu hỏi đã lưu nhưng chưa tải lại được dữ liệu mới. Tải lại danh sách trước khi sửa tiếp.";
        setError(message);
        toast.info(message);
      }
      return true;
    } catch (cause) {
      const definite =
        cause instanceof ApiClientError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 408;
      const uncertain = sent && !committed && !definite;
      if (!target && uncertain) uncertainCreate.current = body;
      fail(cause, uncertain);
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function remove(question: QuestionAuthoringDTO) {
    if (!canWrite || busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    let sent = false;
    try {
      const selected =
        selection !== null &&
        selection !== "new" &&
        selection.id === question.id;
      if (
        !(await confirm({
          title: "Xóa câu hỏi?",
          message: `Xóa câu hỏi này khỏi Quiz.${selected && dirty ? " Các thay đổi chưa lưu của câu hỏi cũng sẽ bị bỏ." : ""}`,
          confirmLabel: "Xóa câu hỏi",
          cancelLabel: "Hủy",
          variant: "danger",
        }))
      )
        return;
      sent = true;
      await quizService.removeQuestion(question.id, question.version);
      client.setQueryData<QuestionAuthoringDTO[]>(queryKey, (rows) =>
        rows?.filter((row) => row.id !== question.id),
      );
      if (selected) {
        setSelection(null);
        form.reset();
      }
      try {
        await refresh();
        setBlocked(false);
        toast.success("Đã xóa câu hỏi.");
      } catch {
        setBlocked(true);
        setError(
          "Câu hỏi đã xóa nhưng chưa tải lại được danh sách. Tải lại trước khi sửa tiếp.",
        );
        toast.info("Đã xóa câu hỏi; chưa tải lại được danh sách.");
      }
    } catch (cause) {
      const definite =
        cause instanceof ApiClientError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 408;
      fail(cause, sent && !definite);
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
        dirty &&
        !uncertainCreate.current &&
        !(await confirm({
          title: "Tải lại câu hỏi?",
          message: "Dữ liệu mới từ server sẽ thay nội dung câu hỏi chưa lưu.",
          confirmLabel: "Tải lại",
          cancelLabel: "Hủy",
        }))
      )
        return;
      const rows = await refresh();
      if (uncertainCreate.current) {
        const payload = uncertainCreate.current;
        const matches = rows.filter(
          (row) =>
            row.type === payload.type &&
            row.prompt === payload.prompt &&
            row.choices.length === payload.choices.length &&
            row.choices.every((choice) =>
              payload.choices.some((old) => old.id === choice.id),
            ),
        );
        if (matches.length !== 1) {
          setBlocked(true);
          setError(
            "Chưa xác định được câu hỏi đã tạo hay chưa. Đã chặn gửi lại để tránh tạo trùng; kiểm tra lại danh sách sau.",
          );
          return;
        }
        form.reset(matches[0]);
        setSelection(matches[0]);
        uncertainCreate.current = null;
      } else if (selection !== null && selection !== "new") {
        const fresh = rows.find((row) => row.id === selection.id);
        form.reset(fresh);
        setSelection(fresh ?? null);
      } else {
        form.reset();
      }
      setBlocked(false);
      setError(null);
      toast.info("Đã tải lại câu hỏi.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không tải lại được câu hỏi.",
      );
      toast.error("Không tải lại được câu hỏi.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return {
    query,
    skills,
    selection,
    dirty,
    form,
    page,
    pending,
    blocked,
    error,
    canWrite,
    choose,
    save,
    remove,
    reload,
    setPage,
  };
}

export type QuizQuestionsState = ReturnType<typeof useQuizQuestions>;
