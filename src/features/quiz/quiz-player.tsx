"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { create } from "zustand";
import { persist as persistStore } from "zustand/middleware";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ListChecks,
  Target,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useAlertModal } from "@/components/modals/alert-modal";
import { DetailDialog } from "@/components/modals/detail-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type {
  QuizAnswer,
  QuizData,
  StartAttemptData,
  QuizAttemptSummaryData,
  QuizReviewData,
} from "@/lib/contracts/quiz";
import type { QuizResultV2Data } from "@/lib/contracts/quiz-result";
import { quizService } from "@/services/quiz.service";
import { QuestionNavigation } from "./question-navigation";
import { formatQuizDuration } from "./quiz-duration.utils";
import "./quiz-management.css";

type Draft = {
  attemptId: string | null;
  revision: number;
  answers: QuizAnswer[];
  startKey: string | null;
  submitKey: string | null;
  selectedId: string;
};
type QuizEnrollment = { id: string; enrolledAt: string };
const useAttemptDrafts = create(
  persistStore<{ drafts: Record<string, Draft> }>(() => ({ drafts: {} }), {
    name: "lms:quiz-attempts:v3",
  }),
);
type QuizContextValue = {
  attempt: StartAttemptData;
  answers: QuizAnswer[];
  selectedId: string;
  select: (id: string) => void;
  choose: (questionId: string, choiceId: string, checked: boolean) => void;
  remaining: number;
  disabled: boolean;
  pending: boolean;
  submit: () => Promise<void>;
  review: QuizReviewData | null;
};
const QuizContext = createContext<QuizContextValue | null>(null);
const scoreFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

function isStartConnectionIssue(cause: unknown): boolean {
  return cause instanceof ApiClientError
    ? [502, 503, 504].includes(cause.status)
    : cause instanceof TypeError;
}

function useQuiz() {
  const value = useContext(QuizContext);
  if (!value) throw new Error("Các phần của Quiz phải nằm trong <Quiz>.");
  return value;
}

function QuizRoot({
  quizId,
  userId,
  assessmentVersion,
  onSubmitted,
  onResult,
  onReturnToLesson,
  initialAttemptId,
  lessonContext,
  required,
  enrollment,
  children,
}: {
  quizId: string;
  userId: string;
  assessmentVersion: number;
  onSubmitted?: () => void;
  onResult?: () => void;
  onReturnToLesson?: () => void;
  initialAttemptId?: string;
  lessonContext?: string;
  required?: boolean;
  enrollment?: QuizEnrollment;
  children: ReactNode;
}) {
  const { confirm } = useAlertModal();
  const startDialogId = useId();
  const legacyStorageKey = `lms:quiz-attempt:v1:${userId}:${quizId}:${assessmentVersion}`;
  const storageKey = enrollment
    ? `${legacyStorageKey}:${enrollment.id}`
    : legacyStorageKey;
  const enrolledAt = enrollment ? Date.parse(enrollment.enrolledAt) : null;
  const draft = useRef<Draft>({
    attemptId: null,
    revision: 0,
    answers: [],
    startKey: null,
    submitKey: null,
    selectedId: "",
  });
  const current = useRef<StartAttemptData | null>(null);
  const answerRef = useRef<QuizAnswer[]>([]);
  const dirty = useRef(false);
  const saving = useRef<Promise<void> | null>(null);
  const starting = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const clockOffset = useRef(0);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [attempt, setAttempt] = useState<StartAttemptData | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [selectedId, select] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState<QuizResultV2Data | null>(null);
  const [viewedAttempt, setViewedAttempt] = useState<StartAttemptData | null>(
    null,
  );
  const [review, setReview] = useState<QuizReviewData | null>(null);
  const [history, setHistory] = useState<QuizAttemptSummaryData[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [startPhase, setStartPhase] = useState<
    "starting" | "preparing" | "retrying" | "unconfirmed" | null
  >(null);
  const [showStartDialog, setShowStartDialog] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [saved, setSaved] = useState(true);
  const usedAttempts =
    history === null || historyError
      ? null
      : history.filter((row) => row.assessmentVersion === assessmentVersion)
          .length;
  const attemptsLeft =
    quiz && usedAttempts !== null
      ? Math.max(0, quiz.policy.maxAttempts - usedAttempts)
      : null;
  const canStart =
    !historyError &&
    attemptsLeft !== null &&
    attemptsLeft > 0 &&
    !history?.some(
      (row) =>
        row.assessmentVersion === assessmentVersion &&
        row.attemptStatus === "IN_PROGRESS",
    );

  async function refreshHistory() {
    try {
      const history = await quizService.loadMyAttempts(quizId);
      const rows =
        enrolledAt === null
          ? history
          : history.filter(
              ({ startedAt }) => Date.parse(startedAt) >= enrolledAt,
            );
      setHistory(rows);
      setHistoryError(null);
      return rows;
    } catch {
      setHistoryError("Không tải được lịch sử và số lượt còn lại.");
      return null;
    }
  }

  async function viewAttempt(attemptId: string) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setReview(null);
    setError(null);
    try {
      const value = await quizService.getAttempt(attemptId);
      if (value.userId !== userId || value.quizId !== quizId)
        throw new Error("Lượt làm không thuộc tài khoản hoặc Quiz này.");
      if (
        value.attemptStatus === "IN_PROGRESS" &&
        value.assessmentVersion === assessmentVersion
      ) {
        accept(value, true);
        setResult(null);
        setViewedAttempt(null);
      } else {
        const outcome = await quizService.getResult(attemptId);
        setViewedAttempt(value);
        setResult(outcome);
      }
      await refreshHistory();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không xem được lượt làm.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function openReview() {
    if (
      busy.current ||
      !result ||
      !viewedAttempt ||
      result.gradingStatus !== "GRADED" ||
      viewedAttempt.policySnapshot.reviewPolicy !== "AFTER_SUBMISSION"
    )
      return;
    busy.current = true;
    setPending(true);
    setReview(null);
    setError(null);
    try {
      const data = await quizService.getReview(result.attemptId);
      if (
        data.attemptId !== result.attemptId ||
        data.assessmentVersion !== viewedAttempt.assessmentVersion
      )
        throw new Error("Dữ liệu xem lại không khớp lượt làm.");
      // Correct answers and explanations come only from this authorized endpoint.
      setReview(data);
      select(data.questions[0]?.questionId ?? "");
    } catch (cause) {
      setError(
        cause instanceof ApiClientError && cause.status === 403
          ? "Bạn chưa được phép xem lại lượt làm này."
          : cause instanceof Error
            ? cause.message
            : "Không tải được bài làm để xem lại.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function persist(patch: Partial<Draft>) {
    draft.current = { ...draft.current, ...patch };
    try {
      useAttemptDrafts.setState((state) => ({
        drafts: { ...state.drafts, [storageKey]: draft.current },
      }));
    } catch {
      setStorageError(true);
    }
  }

  function secondsLeft(value: StartAttemptData) {
    return Math.max(
      0,
      Math.ceil(
        (Date.parse(value.expiresAt) - Date.now() - clockOffset.current) / 1000,
      ),
    );
  }

  function accept(value: StartAttemptData, restore: boolean) {
    if (
      value.userId !== userId ||
      value.quizId !== quizId ||
      value.assessmentVersion !== assessmentVersion
    )
      throw new Error("Lượt làm không khớp tài khoản hoặc phiên bản Quiz.");
    if (
      !Number.isFinite(Date.parse(value.serverTime)) ||
      !Number.isFinite(Date.parse(value.expiresAt))
    )
      throw new Error("Thời hạn của lượt làm không hợp lệ.");
    clockOffset.current = Date.parse(value.serverTime) - Date.now();
    const local = draft.current;
    // Restore unsaved choices only against the exact server revision they used.
    const useLocal =
      restore &&
      value.attemptStatus === "IN_PROGRESS" &&
      local.attemptId === value.attemptId &&
      local.revision === value.revision;
    const next = useLocal ? local.answers : value.answers;
    if (
      next.some((answer) => {
        const question = value.questions.find(
          (row) => row.id === answer.questionId,
        );
        return (
          !question ||
          !Array.isArray(answer.selectedChoiceIds) ||
          answer.selectedChoiceIds.some(
            (id) => !question.choices.some((choice) => choice.id === id),
          ) ||
          new Set(answer.selectedChoiceIds).size !==
            answer.selectedChoiceIds.length ||
          (question.type === "SINGLE_CHOICE" &&
            answer.selectedChoiceIds.length > 1)
        );
      }) ||
      new Set(next.map((answer) => answer.questionId)).size !== next.length
    )
      throw new Error(
        "Đáp án lưu trên máy không hợp lệ. Không thể khôi phục lượt làm.",
      );
    current.current = value;
    answerRef.current = next;
    dirty.current =
      useLocal && JSON.stringify(next) !== JSON.stringify(value.answers);
    setSaved(!dirty.current);
    setAttempt(value);
    setAnswers(next);
    const selected =
      useLocal && value.questions.some((row) => row.id === local.selectedId)
        ? local.selectedId
        : (value.questions[0]?.id ?? "");
    select(selected);
    setRemaining(secondsLeft(value));
    setBlocked(false);
    persist({
      attemptId: value.attemptId,
      revision: value.revision,
      answers: value.attemptStatus === "IN_PROGRESS" ? next : [],
      selectedId: selected,
      startKey: null,
    });
    setStartPhase(null);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [data, rows] = await Promise.all([
          quizService.get(quizId),
          refreshHistory(),
        ]);
        try {
          const drafts = useAttemptDrafts.getState().drafts;
          const legacy = drafts[legacyStorageKey];
          const value =
            drafts[storageKey] ??
            (legacy?.attemptId &&
            rows?.some(({ attemptId }) => attemptId === legacy.attemptId)
              ? legacy
              : undefined);
          if (value) {
            if (
              !value ||
              !Array.isArray(value.answers) ||
              !Number.isInteger(value.revision) ||
              (value.attemptId !== null &&
                typeof value.attemptId !== "string") ||
              (value.startKey !== null && typeof value.startKey !== "string") ||
              (value.submitKey !== null &&
                typeof value.submitKey !== "string") ||
              typeof value.selectedId !== "string"
            )
              throw new Error("Bản lưu lượt làm không hợp lệ.");
            draft.current = value;
          }
        } catch {
          throw new Error(
            "Không đọc được bản lưu lượt làm. Hãy kiểm tra bộ nhớ trình duyệt trước khi tiếp tục.",
          );
        }
        if (data.assessmentVersion !== assessmentVersion)
          throw new Error("Phiên bản Quiz đã thay đổi. Tải lại giáo trình.");
        const currentRows = rows?.filter(
          (row) => row.assessmentVersion === assessmentVersion,
        );
        let bestAttempt: QuizAttemptSummaryData | null = null;
        let bestPercent = -1;
        for (const row of currentRows ?? []) {
          if (
            row.gradingStatus !== "GRADED" ||
            row.score === null ||
            row.maxScore === null ||
            row.maxScore <= 0
          )
            continue;
          const percent = (row.score / row.maxScore) * 100;
          if (percent > bestPercent) {
            bestPercent = percent;
            bestAttempt = row;
          }
        }
        const attemptId =
          initialAttemptId ??
          bestAttempt?.attemptId ??
          currentRows?.find((row) => row.attemptStatus === "IN_PROGRESS")
            ?.attemptId ??
          currentRows?.find((row) => row.attemptId === draft.current.attemptId)
            ?.attemptId ??
          currentRows?.[0]?.attemptId ??
          null;
        let resumed: StartAttemptData | null = null;
        if (attemptId) {
          try {
            resumed = await quizService.getAttempt(attemptId);
          } catch (cause) {
            // A stale local draft must not block a fresh Quiz attempt.
            if (
              !initialAttemptId &&
              cause instanceof ApiClientError &&
              (cause.status === 404 || cause.status === 409)
            ) {
              draft.current = {
                attemptId: null,
                revision: 0,
                answers: [],
                startKey: null,
                submitKey: null,
                selectedId: "",
              };
              persist(draft.current);
            } else {
              throw cause;
            }
          }
        }
        const outcome =
          resumed && resumed.attemptStatus !== "IN_PROGRESS"
            ? await quizService.getResult(resumed.attemptId)
            : null;
        if (!active) return;
        setQuiz(data);
        setError(null);
        // Viewing a result must not replace the saved draft of an ongoing attempt.
        if (resumed && !outcome) accept(resumed, true);
        if (outcome) {
          setViewedAttempt(resumed);
          setResult(outcome);
          onResult?.();
        }
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Không tải được Quiz.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      starting.current?.abort();
    };
    // A new account, quiz or assessment mounts a new QuizRoot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, initialAttemptId]);

  useEffect(() => {
    if (!attempt || result) return;
    const tick = () => setRemaining(secondsLeft(attempt));
    const timer = window.setInterval(tick, 250);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [attempt, result]);

  useEffect(() => {
    if (!attempt || result || remaining > 0) return;
    let active = true;
    let timer: number | undefined;
    async function updateExpiredAttempt() {
      if (busy.current) {
        timer = window.setTimeout(updateExpiredAttempt, 1000);
        return;
      }
      try {
        if (saving.current) await saving.current.catch(() => {});
        if (!active) return;
        const value = await quizService.getAttempt(attempt!.attemptId);
        if (!active) return;
        if (value.attemptStatus === "IN_PROGRESS") {
          accept(value, true);
          if (secondsLeft(value) <= 0)
            timer = window.setTimeout(updateExpiredAttempt, 2000);
          return;
        }
        const outcome = await quizService.getResult(value.attemptId);
        if (!active) return;
        accept(value, false);
        setViewedAttempt(value);
        setResult(outcome);
        setReview(null);
        void refreshHistory();
        onSubmitted?.();
      } catch {
        if (active)
          setError(
            "Chưa cập nhật được kết quả hết giờ. Chọn Tải lại bài làm để thử lại.",
          );
      }
    }
    void updateExpiredAttempt();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // Poll only after the deadline; the backend decides when expiry/grading completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt?.attemptId, remaining > 0, result]);

  async function saveAnswers() {
    while (saving.current) await saving.current;
    if (!dirty.current) return;
    const value = current.current;
    if (
      !value ||
      secondsLeft(value) <= 0 ||
      value.attemptStatus !== "IN_PROGRESS"
    )
      throw new Error("Lượt làm đã hết hạn hoặc đã kết thúc.");
    const snapshot = answerRef.current;
    const request = (async () => {
      const updated = await quizService.saveAnswers(value.attemptId, {
        answers: snapshot,
        expectedRevision: value.revision,
      });
      current.current = { ...value, ...updated };
      setAttempt(current.current);
      dirty.current = answerRef.current !== snapshot;
      setSaved(!dirty.current);
      persist({ revision: updated.revision, answers: answerRef.current });
    })();
    saving.current = request;
    try {
      await request;
    } finally {
      if (saving.current === request) saving.current = null;
    }
  }

  function fail(cause: unknown) {
    const message =
      cause instanceof ApiClientError && cause.code === "REVISION_CONFLICT"
        ? "Bài làm đã thay đổi ở phiên khác. Tải lại bài làm trước khi tiếp tục."
        : cause instanceof Error
          ? cause.message
          : "Không lưu được lượt làm.";
    setError(message);
    setBlocked(true);
    toast.error(message);
  }

  useEffect(() => {
    if (
      !attempt ||
      result ||
      blocked ||
      pending ||
      !dirty.current ||
      remaining <= 0
    )
      return;
    const timer = window.setTimeout(() => {
      void saveAnswers().catch(fail);
    }, 600);
    return () => window.clearTimeout(timer);
    // Autosave is debounced by answer changes; requests are serialized above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, attempt, result, blocked, pending, remaining > 0]);

  async function start() {
    if (busy.current || !quiz || !canStart) return;
    const controller = new AbortController();
    starting.current = controller;
    busy.current = true;
    setPending(true);
    let opening = true;
    let progressTimer: number | undefined;
    try {
      if (
        startPhase !== "unconfirmed" &&
        !(await confirm({
          title: "Bắt đầu Quiz?",
          message: `Thời lượng ${formatQuizDuration(quiz.policy.durationSeconds)}. Đồng hồ tiếp tục chạy khi bạn rời trang.`,
          confirmLabel: "Bắt đầu",
        }))
      )
        return;
      if (controller.signal.aborted) return;
      setError(null);
      setShowStartDialog(true);
      setStartPhase("starting");
      progressTimer = window.setTimeout(() => {
        setStartPhase((phase) => (phase === "starting" ? "preparing" : phase));
      }, 1800);
      // Reuse the same key after an ambiguous response or a reload.
      const key = draft.current.startKey ?? crypto.randomUUID();
      persist({
        startKey: key,
        attemptId: null,
        answers: [],
        revision: 0,
        submitKey: null,
      });
      let value: StartAttemptData;
      try {
        value = await quizService.startAttempt(quizId, key, controller.signal);
      } catch (cause) {
        if (controller.signal.aborted || !isStartConnectionIssue(cause))
          throw cause;
        setStartPhase("retrying");
        value = await quizService.startAttempt(quizId, key, controller.signal);
      }
      if (controller.signal.aborted) return;
      opening = false;
      accept(value, false);
      setResult(null);
      setViewedAttempt(null);
      setReview(null);
      if (value.attemptStatus !== "IN_PROGRESS") {
        setViewedAttempt(value);
        setResult(await quizService.getResult(value.attemptId));
      }
      await refreshHistory();
      toast.success("Đã mở lượt làm Quiz.");
    } catch (cause) {
      if (controller.signal.aborted) return;
      if (opening && isStartConnectionIssue(cause)) {
        setStartPhase("unconfirmed");
      } else {
        setStartPhase(null);
        fail(cause);
      }
    } finally {
      window.clearTimeout(progressTimer);
      starting.current = null;
      busy.current = false;
      setPending(false);
    }
  }

  async function sync(keepAnswers = false) {
    if (busy.current || !current.current) return;
    busy.current = true;
    setPending(true);
    try {
      if (
        !(await confirm({
          title: keepAnswers ? "Lưu lại đáp án?" : "Tải lại bài làm?",
          message: keepAnswers
            ? "Kiểm tra lượt làm và gửi lại các lựa chọn chưa lưu."
            : "Đáp án đã lưu sẽ thay các lựa chọn chưa lưu trên thiết bị này.",
          confirmLabel: keepAnswers ? "Lưu đáp án" : "Tải lại",
        }))
      )
        return;
      if (saving.current) await saving.current.catch(() => {});
      const value = await quizService.getAttempt(current.current.attemptId);
      if (
        keepAnswers &&
        value.attemptStatus === "IN_PROGRESS" &&
        value.revision !== draft.current.revision
      )
        throw new Error(
          "Bài làm đã thay đổi. Chọn Tải lại bài làm trước khi tiếp tục.",
        );
      setError(null);
      accept(value, keepAnswers);
      if (keepAnswers && value.attemptStatus === "IN_PROGRESS")
        await saveAnswers();
      if (value.attemptStatus !== "IN_PROGRESS") {
        setViewedAttempt(value);
        setResult(await quizService.getResult(value.attemptId));
        setReview(null);
        await refreshHistory();
        onSubmitted?.();
      }
      toast.info("Đã tải lại bài làm.");
    } catch (cause) {
      fail(cause);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function submit() {
    if (
      busy.current ||
      blocked ||
      !current.current ||
      secondsLeft(current.current) <= 0
    )
      return;
    busy.current = true;
    setPending(true);
    try {
      const unanswered =
        current.current.questions.length -
        answerRef.current.filter((row) => row.selectedChoiceIds.length).length;
      if (
        !(await confirm({
          title: "Nộp bài Quiz?",
          message: unanswered
            ? `Bạn còn ${unanswered} câu chưa trả lời. Nộp bài ngay?`
            : "Bạn không thể sửa đáp án sau khi nộp bài.",
          confirmLabel: "Nộp bài",
        }))
      )
        return;
      await saveAnswers();
      const value = current.current;
      if (secondsLeft(value) <= 0) throw new Error("Đã hết thời gian làm bài.");
      const key = draft.current.submitKey ?? crypto.randomUUID();
      persist({ submitKey: key });
      const outcome = await quizService.submitAttempt(
        value.attemptId,
        { expectedRevision: value.revision },
        key,
      );
      setResult(outcome);
      onResult?.();
      setViewedAttempt({
        ...value,
        attemptStatus: outcome.attemptStatus,
        gradingStatus: outcome.gradingStatus,
      });
      setReview(null);
      setError(null);
      persist({ answers: [], submitKey: null });
      toast.success("Đã nộp bài Quiz.");
      await refreshHistory();
      onSubmitted?.();
    } catch (cause) {
      fail(cause);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function choose(questionId: string, choiceId: string, checked: boolean) {
    const value = current.current;
    if (
      !value ||
      busy.current ||
      blocked ||
      result ||
      secondsLeft(value) <= 0 ||
      value.attemptStatus !== "IN_PROGRESS"
    )
      return;
    const question = value.questions.find((row) => row.id === questionId);
    if (!question) return;
    const previous =
      answerRef.current.find((row) => row.questionId === question.id)
        ?.selectedChoiceIds ?? [];
    const selection =
      question.type === "SINGLE_CHOICE"
        ? checked
          ? [choiceId]
          : []
        : checked
          ? [...new Set([...previous, choiceId])]
          : previous.filter((id) => id !== choiceId);
    const next = [
      ...answerRef.current.filter((row) => row.questionId !== question.id),
      { questionId: question.id, selectedChoiceIds: selection },
    ];
    answerRef.current = next;
    dirty.current = true;
    setSaved(false);
    persist({ answers: next });
    setAnswers(next);
  }

  const displayAttempt =
    review && viewedAttempt
      ? {
          ...viewedAttempt,
          questions: review.questions.map((row) => ({
            id: row.questionId,
            type: row.type,
            prompt: row.prompt,
            choices: row.choices,
            points: row.maxPoints,
          })),
        }
      : attempt;
  const displayAnswers = review
    ? review.questions.map((row) => ({
        questionId: row.questionId,
        selectedChoiceIds: row.selectedChoiceIds,
      }))
    : answers;
  const resultPolicy = viewedAttempt?.policySnapshot;
  const canReview =
    result?.gradingStatus === "GRADED" &&
    resultPolicy?.reviewPolicy === "AFTER_SUBMISSION";
  const resultPercent =
    result?.gradingStatus === "GRADED" && result.maxScore > 0
      ? (result.score / result.maxScore) * 100
      : null;
  const startProgressLabel =
    startPhase === "starting"
      ? "Đang khởi tạo lượt làm…"
      : startPhase === "preparing"
        ? quiz?.policy.shuffleQuestions
          ? "Đang chờ máy chủ chuẩn bị và trộn câu hỏi…"
          : "Đang chờ máy chủ chuẩn bị câu hỏi…"
        : startPhase === "retrying"
          ? "Máy chủ phản hồi chậm. Đang kiểm tra lại lượt làm…"
          : null;

  if (loading) return <LoadingSpinner label="Đang tải Quiz…" />;
  return (
    <section
      className={`quiz-player${displayAttempt && (!result || review) ? " is-active" : ""}${review ? " is-review" : ""}`}
      aria-label="Bài kiểm tra"
    >
      {!displayAttempt && !result && (
        <div className="quiz-player-intro">
          {lessonContext && <p>{lessonContext}</p>}
          <h2>{quiz?.title ?? "Quiz"}</h2>
        </div>
      )}
      {storageError && (
        <p className="quiz-player-notice" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            Không lưu được trên trình duyệt. Đáp án chưa gửi có thể mất khi tải
            lại trang.
          </span>
        </p>
      )}
      {error && (
        <p className="quiz-player-notice" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {startProgressLabel &&
        (showStartDialog ? (
          <DetailDialog
            id={startDialogId}
            title="Đang mở Quiz"
            closeLabel="Ẩn tiến trình"
            onClose={() => setShowStartDialog(false)}
          >
            <LoadingSpinner inline label={startProgressLabel} />
          </DetailDialog>
        ) : (
          <LoadingSpinner inline label={startProgressLabel} />
        ))}
      {startPhase === "unconfirmed" && (
        <p className="quiz-player-notice" role="status">
          Chưa xác nhận được lượt làm. Bạn có thể thử lại mà không tạo thêm
          lượt.
        </p>
      )}
      <div className={result && !review ? "quiz-result-layout" : undefined}>
        {!quiz ? (
          <button type="button" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        ) : result && !review ? (
          <div className="quiz-result">
            <div
              className={`quiz-result-summary ${result.gradingStatus === "GRADED" ? (result.passed ? "is-passed" : "is-failed") : ""}`}
              role="status"
            >
              {result.gradingStatus === "GRADED" ? (
                <>
                  <div
                    className="quiz-result-ring"
                    role="img"
                    aria-label={
                      resultPercent !== null
                        ? `Phần trăm điểm: ${scoreFormat.format(resultPercent)}%`
                        : "Chưa có phần trăm điểm"
                    }
                  >
                    <svg viewBox="0 0 128 128" aria-hidden="true">
                      <circle
                        className="quiz-result-ring-track"
                        cx="64"
                        cy="64"
                        r="54"
                      />
                      <circle
                        className="quiz-result-ring-value"
                        cx="64"
                        cy="64"
                        r="54"
                        pathLength="100"
                        opacity={
                          resultPercent !== null && resultPercent > 0 ? 1 : 0
                        }
                        strokeDasharray={`${Math.min(100, Math.max(0, resultPercent ?? 0))} 100`}
                        transform="rotate(-90 64 64)"
                      />
                    </svg>
                    <strong aria-hidden="true">
                      {resultPercent !== null
                        ? `${scoreFormat.format(resultPercent)}%`
                        : "—"}
                    </strong>
                  </div>
                  <div className="quiz-result-info">
                    <h3>
                      {result.passed ? (
                        <CheckCircle2 size={24} aria-hidden="true" />
                      ) : (
                        <XCircle size={24} aria-hidden="true" />
                      )}
                      {result.passed ? "Đạt yêu cầu" : "Chưa đạt"}
                    </h3>
                    <p className="quiz-result-score">
                      {scoreFormat.format(result.score)}{" "}
                      <span>/ {scoreFormat.format(result.maxScore)} điểm</span>
                    </p>
                    <dl className="quiz-result-metrics">
                      <div>
                        <dt>Điểm yêu cầu để đạt</dt>
                        <dd>
                          {resultPolicy
                            ? `${scoreFormat.format(resultPolicy.passingScorePercent)}%`
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </>
              ) : (
                <h3>
                  {result.attemptStatus === "EXPIRED"
                    ? "Đã hết giờ, đang chờ kết quả"
                    : "Bài đã nộp, chưa có điểm"}
                </h3>
              )}
              {result.attemptStatus === "EXPIRED" &&
                result.gradingStatus === "GRADED" && (
                  <p>Lượt làm kết thúc do hết thời gian.</p>
                )}
            </div>
            {viewedAttempt &&
              viewedAttempt.assessmentVersion !== assessmentVersion && (
                <p>
                  Đang xem kết quả phiên bản Quiz{" "}
                  {viewedAttempt.assessmentVersion}.
                </p>
              )}
            <div className="quiz-result-actions">
              {canReview && (
                <button
                  type="button"
                  className="instructor-secondary-action"
                  disabled={pending}
                  onClick={() => void openReview()}
                >
                  Xem lại bài làm
                </button>
              )}
              {result.gradingStatus !== "GRADED" && (
                <button
                  type="button"
                  className="instructor-secondary-action"
                  disabled={pending}
                  onClick={() => void viewAttempt(result.attemptId)}
                >
                  Cập nhật kết quả
                </button>
              )}
              {canStart && (
                <button
                  type="button"
                  className="course-action"
                  disabled={pending}
                  onClick={() => void start()}
                >
                  Làm lượt mới
                </button>
              )}
              {onReturnToLesson && (
                <button
                  type="button"
                  className="instructor-secondary-action"
                  disabled={pending}
                  onClick={onReturnToLesson}
                >
                  Quay lại bài học
                </button>
              )}
            </div>
            {attemptsLeft === 0 && (
              <p role="status">
                Bạn đã dùng hết số lượt làm cho phiên bản Quiz này.
              </p>
            )}
            {result.gradingStatus === "GRADED" &&
              resultPolicy?.reviewPolicy === "NEVER" && (
                <p>
                  Giảng viên không cho phép xem lại đáp án và lời giải của lượt
                  này.
                </p>
              )}
          </div>
        ) : !displayAttempt ? (
          <section className="quiz-player-overview" aria-label="Thông tin Quiz">
            <div className="quiz-player-stats">
              <div className="quiz-player-stat">
                <Clock3 size={18} aria-hidden="true" />
                <span>
                  <small>Thời lượng</small>
                  <strong>
                    {formatQuizDuration(quiz.policy.durationSeconds)}
                  </strong>
                </span>
              </div>
              <div className="quiz-player-stat">
                <Target size={18} aria-hidden="true" />
                <span>
                  <small>Điểm đạt</small>
                  <strong>{quiz.policy.passingScorePercent}%</strong>
                </span>
              </div>
              <div className="quiz-player-stat">
                <ListChecks size={18} aria-hidden="true" />
                <span>
                  <small>Số lượt làm</small>
                  <strong>{quiz.policy.maxAttempts} lượt</strong>
                </span>
              </div>
            </div>
          </section>
        ) : (
          <QuizContext.Provider
            value={{
              attempt: displayAttempt,
              answers: displayAnswers,
              selectedId,
              select: (id) => {
                select(id);
                if (!review) persist({ selectedId: id });
              },
              choose,
              remaining,
              disabled:
                pending ||
                !!review ||
                blocked ||
                remaining <= 0 ||
                displayAttempt.attemptStatus !== "IN_PROGRESS",
              pending,
              submit,
              review,
            }}
          >
            <div className="quiz-player-content">
              <header className="quiz-player-header">
                <div className="quiz-player-heading">
                  {lessonContext && (
                    <p className="quiz-player-context">{lessonContext}</p>
                  )}
                  <h2 title={quiz.title}>{quiz.title}</h2>
                  {required !== undefined && (
                    <p className="quiz-player-required">
                      {required ? "Nội dung bắt buộc" : "Nội dung bổ sung"}
                    </p>
                  )}
                </div>
                <div className="quiz-player-header-actions">
                  {review ? (
                    <button
                      type="button"
                      className="instructor-secondary-action"
                      onClick={() => setReview(null)}
                    >
                      Quay lại kết quả
                    </button>
                  ) : (
                    <>
                      <Quiz.Timer />
                      <Quiz.Submit />
                    </>
                  )}
                </div>
              </header>
              {!review && remaining <= 0 && (
                <p className="quiz-player-notice" role="alert">
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>
                    Đã hết thời gian làm bài. Không thể sửa đáp án hoặc nộp bài.
                  </span>
                </p>
              )}
              {!review &&
                (blocked ||
                  remaining <= 0 ||
                  displayAttempt.attemptStatus !== "IN_PROGRESS") && (
                  <div className="quiz-player-recovery">
                    <button
                      type="button"
                      className="instructor-secondary-action"
                      disabled={pending}
                      onClick={() => void sync()}
                    >
                      Tải lại bài làm
                    </button>
                    {blocked && !saved && remaining > 0 && (
                      <button
                        type="button"
                        className="course-action"
                        disabled={pending}
                        onClick={() => void sync(true)}
                      >
                        Lưu lại đáp án
                      </button>
                    )}
                  </div>
                )}
              {children}
            </div>
          </QuizContext.Provider>
        )}
        {quiz && !review && (result || !attempt) && (
          <section
            className="quiz-attempt-history"
            aria-label="Lịch sử lượt làm"
          >
            <header className="quiz-attempt-history-heading">
              <div>
                <h3>Lịch sử lượt làm</h3>
                {usedAttempts !== null && (
                  <p>
                    Đã sử dụng {usedAttempts}/{quiz.policy.maxAttempts} lượt ở
                    phiên bản hiện tại
                  </p>
                )}
              </div>
              {attemptsLeft !== null && (
                <div className="quiz-attempt-remaining">
                  <strong>{attemptsLeft} lượt</strong>
                  <span>Còn lại</span>
                </div>
              )}
            </header>
            {usedAttempts !== null && quiz.policy.maxAttempts > 0 && (
              <progress
                className="quiz-attempt-progress"
                value={usedAttempts}
                max={quiz.policy.maxAttempts}
                aria-label={`Đã sử dụng ${usedAttempts} trên ${quiz.policy.maxAttempts} lượt làm`}
              />
            )}
            {historyError && (
              <p role="alert">
                {historyError}{" "}
                <button
                  type="button"
                  className="quiz-player-clear"
                  disabled={pending}
                  onClick={() => void refreshHistory()}
                >
                  Thử lại
                </button>
              </p>
            )}
            {history && history.length === 0 && <p>Chưa có lượt làm.</p>}
            {history && history.length > 0 && (
              <ol className="quiz-attempt-cards">
                {history.map((row, index) => {
                  const score =
                    row.gradingStatus === "GRADED" &&
                    row.score !== null &&
                    row.maxScore !== null
                      ? { value: row.score, total: row.maxScore }
                      : null;
                  const percent =
                    score && score.total > 0
                      ? (score.value / score.total) * 100
                      : null;
                  const viewing = row.attemptId === result?.attemptId;
                  return (
                    <li
                      key={row.attemptId}
                      className={`quiz-attempt-card${score ? (row.passed ? " is-passed" : " is-failed") : ""}`}
                      aria-current={viewing ? "true" : undefined}
                    >
                      <div className="quiz-attempt-card-main">
                        <span className="quiz-attempt-icon" aria-hidden="true">
                          {score ? (
                            row.passed ? (
                              <CheckCircle2 size={22} />
                            ) : (
                              <XCircle size={22} />
                            )
                          ) : (
                            <Clock3 size={22} />
                          )}
                        </span>
                        <div className="quiz-attempt-details">
                          <div className="quiz-attempt-title">
                            <h4>Lượt làm {history.length - index}</h4>
                          </div>
                          <time dateTime={row.startedAt}>
                            {new Date(row.startedAt).toLocaleString("vi-VN", {
                              timeZone: "Asia/Ho_Chi_Minh",
                            })}
                          </time>
                          {row.assessmentVersion !== assessmentVersion && (
                            <small>Phiên bản {row.assessmentVersion}</small>
                          )}
                        </div>
                        <div className="quiz-attempt-score">
                          <p>
                            {score ? (
                              <>
                                <strong>
                                  {scoreFormat.format(score.value)}
                                </strong>{" "}
                                / {scoreFormat.format(score.total)}
                              </>
                            ) : (
                              "—"
                            )}
                          </p>
                          <span>
                            {score
                              ? row.passed
                                ? "Đạt yêu cầu"
                                : "Chưa đạt"
                              : row.attemptStatus === "IN_PROGRESS"
                                ? "Đang làm"
                                : "Chưa có điểm"}
                          </span>
                        </div>
                      </div>
                      <div className="quiz-attempt-card-footer">
                        <span>
                          {row.attemptStatus === "IN_PROGRESS"
                            ? "Đang làm"
                            : row.attemptStatus === "EXPIRED"
                              ? "Hết giờ"
                              : "Đã nộp bài"}
                          {percent !== null &&
                            ` · ${scoreFormat.format(percent)}% điểm`}
                        </span>
                        {(row.attemptStatus !== "IN_PROGRESS" ||
                          row.assessmentVersion === assessmentVersion) && (
                          <button
                            type="button"
                            className="quiz-attempt-view"
                            disabled={pending || viewing}
                            aria-label={`${viewing ? "Đang xem" : row.attemptStatus === "IN_PROGRESS" ? "Tiếp tục" : "Xem kết quả"} lượt làm ${history.length - index}`}
                            onClick={() => void viewAttempt(row.attemptId)}
                          >
                            {viewing
                              ? "Đang xem"
                              : row.attemptStatus === "IN_PROGRESS"
                                ? "Tiếp tục làm"
                                : "Xem kết quả"}
                            {!viewing && (
                              <ChevronRight size={16} aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        )}
        {quiz && !review && !displayAttempt && (
          <div className="quiz-player-start-action">
            <button
              type="button"
              className="course-action"
              disabled={pending || !canStart}
              aria-haspopup="dialog"
              onClick={() => void start()}
            >
              {pending
                ? "Đang xử lý…"
                : startPhase === "unconfirmed"
                  ? "Thử lại"
                  : "Bắt đầu Quiz"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function QuizTimer() {
  const { remaining } = useQuiz();
  return (
    <p
      className="quiz-player-timer"
      role="timer"
      aria-label="Thời gian còn lại"
    >
      <Clock3 size={18} aria-hidden="true" />
      <span>
        {String(Math.floor(remaining / 60)).padStart(2, "0")}:
        {String(remaining % 60).padStart(2, "0")}
      </span>
    </p>
  );
}

function QuizNavigation() {
  const { attempt, answers, selectedId, select, pending, review } = useQuiz();
  const navigation = useRef<HTMLElement>(null);
  return (
    <aside
      className="quiz-player-navigation"
      ref={navigation}
      aria-label="Điều hướng câu hỏi"
    >
      <h3>Câu hỏi</h3>
      <p>
        {answers.filter((row) => row.selectedChoiceIds.length).length} /{" "}
        {attempt.questions.length} đã trả lời
      </p>
      <QuestionNavigation
        questions={attempt.questions}
        selectedId={selectedId}
        onSelect={(id) => {
          select(id);
          const content = navigation.current?.closest(".quiz-player-content");
          const target = content?.querySelector<HTMLElement>(
            `[data-question-id="${id}"]`,
          );
          const header = content?.querySelector<HTMLElement>(
            ".quiz-player-header",
          );
          if (content && target) {
            content.scrollTo({
              top:
                content.scrollTop +
                target.getBoundingClientRect().top -
                content.getBoundingClientRect().top -
                (header?.offsetHeight ?? 0) -
                16,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            });
          }
          target?.focus({ preventScroll: true });
        }}
        disabled={pending}
        answeredIds={answers
          .filter((row) => row.selectedChoiceIds.length)
          .map((row) => row.questionId)}
        questionStates={
          review
            ? Object.fromEntries(
                review.questions.map((row) => [
                  row.questionId,
                  row.selectedChoiceIds.length === 0
                    ? "unanswered"
                    : row.pointsAwarded === row.maxPoints
                      ? "correct"
                      : "incorrect",
                ]),
              )
            : undefined
        }
      />
      <div
        className="quiz-player-navigation-key"
        aria-label="Trạng thái câu hỏi"
      >
        <span>
          <i className="is-current" aria-hidden="true" />
          Đang chọn
        </span>
        {review ? (
          <>
            <span>
              <i className="is-correct" aria-hidden="true" />
              Đúng
            </span>
            <span>
              <i className="is-incorrect" aria-hidden="true" />
              Sai
            </span>
          </>
        ) : (
          <span>
            <i className="is-answered" aria-hidden="true" />
            Đã trả lời
          </span>
        )}
        <span>
          <i aria-hidden="true" />
          Chưa trả lời
        </span>
      </div>
    </aside>
  );
}

function QuizQuestion() {
  const { attempt, answers, selectedId, select, choose, disabled, review } =
    useQuiz();
  return (
    <div className="quiz-player-questions">
      {attempt.questions.map((question, index) => {
        const selected =
          answers.find((row) => row.questionId === question.id)
            ?.selectedChoiceIds ?? [];
        const titleId = `quiz-${attempt.attemptId}-${question.id}-title`;
        const reviewed = review?.questions.find(
          (row) => row.questionId === question.id,
        );
        const state = reviewed
          ? selected.length === 0
            ? "unanswered"
            : reviewed.pointsAwarded === reviewed.maxPoints
              ? "correct"
              : "incorrect"
          : undefined;
        return (
          <section
            key={question.id}
            className="quiz-player-question"
            data-question-id={question.id}
            data-current={selectedId === question.id}
            data-review-state={state}
            tabIndex={-1}
            aria-labelledby={titleId}
            onFocusCapture={() => select(question.id)}
          >
            <header>
              <h3 id={titleId}>Câu {String(index + 1).padStart(2, "0")}</h3>
              <span>
                {reviewed
                  ? `${scoreFormat.format(reviewed.pointsAwarded)} / ${scoreFormat.format(reviewed.maxPoints)}`
                  : question.points}{" "}
                điểm
              </span>
            </header>
            <p className="quiz-player-prompt">{question.prompt}</p>
            {reviewed && (
              <p className="quiz-review-question-status">
                {state === "correct"
                  ? "Đúng"
                  : state === "incorrect"
                    ? "Sai"
                    : "Chưa trả lời"}
              </p>
            )}
            <fieldset disabled={disabled}>
              <legend className="sr-only">Các phương án câu {index + 1}</legend>
              {question.choices.map((choice) => (
                <label
                  key={choice.id}
                  className="quiz-player-choice"
                  onClick={(event) => {
                    if (
                      !review &&
                      question.type === "SINGLE_CHOICE" &&
                      selected.includes(choice.id)
                    ) {
                      event.preventDefault();
                      choose(question.id, choice.id, false);
                    }
                  }}
                  data-correct={reviewed?.correctChoiceIds.includes(choice.id)}
                  data-incorrect={
                    reviewed
                      ? selected.includes(choice.id) &&
                        !reviewed.correctChoiceIds.includes(choice.id)
                      : undefined
                  }
                >
                  <input
                    type={
                      question.type === "SINGLE_CHOICE" ? "radio" : "checkbox"
                    }
                    name={`quiz-${attempt.attemptId}-${question.id}`}
                    checked={selected.includes(choice.id)}
                    onChange={(event) =>
                      choose(question.id, choice.id, event.target.checked)
                    }
                  />
                  <span>{choice.text}</span>
                  {reviewed &&
                    (selected.includes(choice.id) ||
                      reviewed.correctChoiceIds.includes(choice.id)) && (
                      <small className="quiz-review-choice-label">
                        {reviewed.correctChoiceIds.includes(choice.id)
                          ? "Đáp án đúng"
                          : "Bạn đã chọn"}
                        {reviewed.correctChoiceIds.includes(choice.id) &&
                        selected.includes(choice.id)
                          ? " · Bạn đã chọn"
                          : ""}
                      </small>
                    )}
                </label>
              ))}
            </fieldset>
            {reviewed?.explanation && (
              <div className="quiz-review-explanation">
                <strong>Lời giải</strong>
                <p>{reviewed.explanation}</p>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function QuizSubmit() {
  const { disabled, pending, submit } = useQuiz();
  return (
    <button
      type="button"
      className="course-action"
      disabled={disabled}
      onClick={() => void submit()}
    >
      {pending ? "Đang xử lý…" : "Nộp bài"}
    </button>
  );
}

export const Quiz = Object.assign(QuizRoot, {
  Question: QuizQuestion,
  Timer: QuizTimer,
  Navigation: QuizNavigation,
  Submit: QuizSubmit,
});

const subscribeToHydration = () => () => {};

export function QuizPlayer(props: {
  quizId: string;
  assessmentVersion: number;
  onSubmitted?: () => void;
  onResult?: () => void;
  onReturnToLesson?: () => void;
  initialAttemptId?: string;
  lessonContext?: string;
  required?: boolean;
  enrollment?: QuizEnrollment;
}) {
  const { user, loading } = useAuth();
  // The auth provider can restore the session before this streamed quiz hydrates.
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  useEffect(() => {
    try {
      const cleanupKey = "lms:quiz-attempts:cleanup-v3";
      if (!window.localStorage.getItem(cleanupKey)) {
        for (
          let index = window.localStorage.length - 1;
          index >= 0;
          index -= 1
        ) {
          const key = window.localStorage.key(index);
          if (key?.startsWith("lms:quiz-attempt")) {
            window.localStorage.removeItem(key);
          }
        }
        window.localStorage.setItem(cleanupKey, "1");
        useAttemptDrafts.setState({ drafts: {} });
      }
    } catch {
      // Ignore unavailable browser storage.
    }
    if (!loading && !user) {
      try {
        useAttemptDrafts.setState({ drafts: {} });
      } catch {
        // The in-memory state is cleared even when browser storage is blocked.
      }
    }
  }, [user, loading]);
  if (!hydrated || loading)
    return <LoadingSpinner label="Đang kiểm tra đăng nhập…" />;
  if (!user) return <p role="alert">Đăng nhập để làm Quiz.</p>;
  return (
    <Quiz
      key={`${user.id}:${props.quizId}:${props.assessmentVersion}:${props.enrollment?.id ?? ""}:${props.initialAttemptId ?? "current"}`}
      {...props}
      userId={user.id}
    >
      <div className="quiz-player-layout">
        <Quiz.Navigation />
        <Quiz.Question />
      </div>
    </Quiz>
  );
}
