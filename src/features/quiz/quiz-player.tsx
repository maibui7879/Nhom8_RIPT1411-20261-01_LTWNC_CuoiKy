"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { create } from "zustand";
import { persist as persistStore } from "zustand/middleware";
import { useAuth } from "@/components/auth/auth-provider";
import { useAlertModal } from "@/components/modals/alert-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type {
  QuizAnswer,
  QuizData,
  StartAttemptData,
} from "@/lib/contracts/quiz";
import type { QuizResultV2Data } from "@/lib/contracts/quiz-result";
import { quizService } from "@/services/quiz.service";
import { QuestionNavigation } from "./question-navigation";

type Draft = {
  attemptId: string | null;
  revision: number;
  answers: QuizAnswer[];
  startKey: string | null;
  submitKey: string | null;
  selectedId: string;
};
const useAttemptDrafts = create(
  persistStore<{ drafts: Record<string, Draft> }>(() => ({ drafts: {} }), {
    name: "lms:quiz-attempts:v1",
  }),
);
type QuizContextValue = {
  attempt: StartAttemptData;
  answers: QuizAnswer[];
  selectedId: string;
  select: (id: string) => void;
  choose: (choiceId: string, checked: boolean) => void;
  remaining: number;
  disabled: boolean;
  pending: boolean;
  submit: () => Promise<void>;
};
const QuizContext = createContext<QuizContextValue | null>(null);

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
  children,
}: {
  quizId: string;
  userId: string;
  assessmentVersion: number;
  onSubmitted?: () => void;
  children: ReactNode;
}) {
  const { confirm } = useAlertModal();
  const storageKey = `lms:quiz-attempt:v1:${userId}:${quizId}:${assessmentVersion}`;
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
  const busy = useRef(false);
  const clockOffset = useRef(0);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [attempt, setAttempt] = useState<StartAttemptData | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [selectedId, select] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState<QuizResultV2Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [saved, setSaved] = useState(true);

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
    if (
      restore &&
      local.attemptId === value.attemptId &&
      local.revision !== value.revision
    )
      setError("Lượt làm đã thay đổi. Đã tải đáp án mới nhất từ server.");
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
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        try {
          const value = useAttemptDrafts.getState().drafts[storageKey];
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
        const data = await quizService.get(quizId);
        if (data.assessmentVersion !== assessmentVersion)
          throw new Error("Phiên bản Quiz đã thay đổi. Tải lại giáo trình.");
        let attemptId = draft.current.attemptId;
        if (!attemptId) {
          // Find an unfinished attempt even when this browser has no local draft.
          for (let page = 1; ; page++) {
            const history = await quizService.listMyAttempts({
              quizId,
              page,
              limit: 100,
            });
            attemptId =
              history.items.find(
                (row) =>
                  row.attemptStatus === "IN_PROGRESS" &&
                  row.assessmentVersion === assessmentVersion,
              )?.attemptId ?? null;
            if (attemptId || page * history.limit >= history.total) break;
          }
        }
        const resumed = attemptId
          ? await quizService.getAttempt(attemptId)
          : null;
        const outcome =
          resumed && resumed.attemptStatus !== "IN_PROGRESS"
            ? await quizService.getResult(resumed.attemptId)
            : null;
        if (!active) return;
        setQuiz(data);
        if (resumed) accept(resumed, true);
        if (outcome) setResult(outcome);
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
    };
    // A new account, quiz or assessment mounts a new QuizRoot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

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
      cause instanceof ApiClientError && cause.status === 409
        ? "Lượt làm đã thay đổi ở phiên khác. Đồng bộ lại trước khi tiếp tục."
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
    if (busy.current || !quiz) return;
    busy.current = true;
    setPending(true);
    try {
      if (
        !(await confirm({
          title: "Bắt đầu Quiz?",
          message: `Thời lượng ${quiz.policy.durationSeconds} giây. Đồng hồ tiếp tục chạy khi bạn rời trang.`,
          confirmLabel: "Bắt đầu",
        }))
      )
        return;
      setError(null);
      // Reuse the same key after an ambiguous response or a reload.
      const key = draft.current.startKey ?? crypto.randomUUID();
      persist({
        startKey: key,
        attemptId: null,
        answers: [],
        revision: 0,
        submitKey: null,
      });
      const value = await quizService.startAttempt(quizId, key);
      accept(value, false);
      setResult(null);
      if (value.attemptStatus !== "IN_PROGRESS")
        setResult(await quizService.getResult(value.attemptId));
      toast.success("Đã mở lượt làm Quiz.");
    } catch (cause) {
      fail(cause);
    } finally {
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
          title: keepAnswers ? "Lưu lại đáp án?" : "Đồng bộ lượt làm?",
          message: keepAnswers
            ? "Kiểm tra lượt làm và gửi lại các lựa chọn chưa lưu."
            : "Đáp án trên server sẽ thay các lựa chọn chưa lưu trên máy này.",
          confirmLabel: keepAnswers ? "Lưu đáp án" : "Đồng bộ",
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
          "Lượt làm trên server đã thay đổi. Kiểm tra và dùng Đồng bộ lượt làm trước khi sửa tiếp.",
        );
      setError(null);
      accept(value, keepAnswers);
      if (keepAnswers && value.attemptStatus === "IN_PROGRESS")
        await saveAnswers();
      if (value.attemptStatus !== "IN_PROGRESS") {
        setResult(await quizService.getResult(value.attemptId));
        onSubmitted?.();
      }
      toast.info("Đã đồng bộ lượt làm.");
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
      setError(null);
      persist({ answers: [], submitKey: null });
      toast.success("Đã nộp bài Quiz.");
      onSubmitted?.();
    } catch (cause) {
      fail(cause);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  function choose(choiceId: string, checked: boolean) {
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
    const question = value.questions.find((row) => row.id === selectedId);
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

  if (loading) return <LoadingSpinner label="Đang tải Quiz…" />;
  return (
    <section className="quiz-player" aria-label="Bài kiểm tra">
      <h2>{quiz?.title ?? "Quiz"}</h2>
      {storageError && (
        <p role="alert">
          Không lưu được trên trình duyệt. Đáp án chưa gửi có thể mất khi tải
          lại trang.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {!quiz ? (
        <button type="button" onClick={() => window.location.reload()}>
          Tải lại trang
        </button>
      ) : result ? (
        <div role="status">
          {result.gradingStatus === "GRADED" ? (
            <p>
              Điểm: {result.score} / {result.maxScore} ·{" "}
              {result.passed ? "Đạt" : "Chưa đạt"}
            </p>
          ) : (
            <p>
              {result.attemptStatus === "EXPIRED"
                ? "Lượt làm đã hết hạn."
                : "Bài đã nộp, chưa có điểm."}
            </p>
          )}
          <button
            type="button"
            className="course-action"
            disabled={pending || quiz.status !== "PUBLISHED"}
            onClick={() => void start()}
          >
            {pending ? "Đang xử lý…" : "Làm lượt mới"}
          </button>
        </div>
      ) : !attempt ? (
        <>
          <p>
            Thời lượng: {quiz.policy.durationSeconds} giây · Điểm đạt:{" "}
            {quiz.policy.passingScorePercent}% · Tối đa{" "}
            {quiz.policy.maxAttempts} lượt
          </p>
          <button
            type="button"
            className="course-action"
            disabled={pending || quiz.status !== "PUBLISHED"}
            onClick={() => void start()}
          >
            {pending ? "Đang xử lý…" : "Bắt đầu Quiz"}
          </button>
        </>
      ) : (
        <QuizContext.Provider
          value={{
            attempt,
            answers,
            selectedId,
            select: (id) => {
              select(id);
              persist({ selectedId: id });
            },
            choose,
            remaining,
            disabled:
              pending ||
              blocked ||
              remaining <= 0 ||
              attempt.attemptStatus !== "IN_PROGRESS",
            pending,
            submit,
          }}
        >
          {remaining <= 0 && (
            <p role="alert">
              Đã hết thời gian làm bài. Không thể sửa đáp án hoặc nộp bài.
            </p>
          )}
          <p role="status">
            {saved
              ? "Đáp án đã lưu trên server."
              : "Có đáp án chưa lưu trên server."}
          </p>
          <button type="button" disabled={pending} onClick={() => void sync()}>
            Đồng bộ lượt làm
          </button>
          {blocked && !saved && remaining > 0 && (
            <button
              type="button"
              disabled={pending}
              onClick={() => void sync(true)}
            >
              Lưu lại đáp án
            </button>
          )}
          {children}
        </QuizContext.Provider>
      )}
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
      {String(Math.floor(remaining / 60)).padStart(2, "0")}:
      {String(remaining % 60).padStart(2, "0")}
    </p>
  );
}

function QuizNavigation() {
  const { attempt, answers, selectedId, select, pending } = useQuiz();
  return (
    <QuestionNavigation
      questions={attempt.questions}
      selectedId={selectedId}
      onSelect={select}
      disabled={pending}
      answeredIds={answers
        .filter((row) => row.selectedChoiceIds.length)
        .map((row) => row.questionId)}
    />
  );
}

function QuizQuestion() {
  const { attempt, answers, selectedId, choose, disabled } = useQuiz();
  const index = attempt.questions.findIndex((row) => row.id === selectedId);
  const question = attempt.questions[index];
  if (!question) return <p>Không có câu hỏi.</p>;
  const selected =
    answers.find((row) => row.questionId === question.id)?.selectedChoiceIds ??
    [];
  return (
    <fieldset className="quiz-player-question" disabled={disabled}>
      <legend>
        Câu {index + 1} · {question.points} điểm
      </legend>
      <p>{question.prompt}</p>
      {question.choices.map((choice) => (
        <label key={choice.id}>
          <input
            type={question.type === "SINGLE_CHOICE" ? "radio" : "checkbox"}
            name={`quiz-${attempt.attemptId}-${question.id}`}
            checked={selected.includes(choice.id)}
            onChange={(event) => choose(choice.id, event.target.checked)}
          />
          <span>{choice.text}</span>
        </label>
      ))}
      {selected.length > 0 && (
        <button
          type="button"
          onClick={() => selected.forEach((id) => choose(id, false))}
        >
          Bỏ lựa chọn
        </button>
      )}
    </fieldset>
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

export function QuizPlayer(props: {
  quizId: string;
  assessmentVersion: number;
  onSubmitted?: () => void;
}) {
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && !user) {
      try {
        useAttemptDrafts.setState({ drafts: {} });
      } catch {
        // The in-memory state is cleared even when browser storage is blocked.
      }
    }
  }, [user, loading]);
  if (loading) return <LoadingSpinner label="Đang kiểm tra đăng nhập…" />;
  if (!user) return <p role="alert">Đăng nhập để làm Quiz.</p>;
  return (
    <Quiz
      key={`${user.id}:${props.quizId}:${props.assessmentVersion}`}
      {...props}
      userId={user.id}
    >
      <Quiz.Timer />
      <Quiz.Navigation />
      <Quiz.Question />
      <Quiz.Submit />
    </Quiz>
  );
}
