"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardCheck, FileText, Video } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import type { QuizData } from "@/lib/contracts/quiz";
import { quizApi } from "@/features/quiz/api";
import { QuizConfigurationStep } from "@/features/quiz/quiz-configuration-step";
import {
  quizConfigurationDefaults,
  quizConfigurationSchema,
  type QuizConfigurationValues,
  type SelectedQuizLocation,
} from "@/features/quiz/quiz-configuration";
import { useQuizDraft } from "@/features/quiz/use-quiz-draft";
import { QuizEdit } from "@/features/quiz/quiz-edit";
import {
  linkQuizDraft,
  type QuizLinkResult,
} from "@/features/courses/quiz-link";

type Recovery = {
  quizId: string | null;
  creationUncertain: boolean;
  linkUncertain: boolean;
};
export type CourseQuizRecovery = Map<string, Recovery>;
type Props = {
  location: SelectedQuizLocation;
  instructorId: string;
  linkedQuizId?: string;
  disabled: boolean;
  recovery: CourseQuizRecovery;
  onBusy: (busy: boolean) => void;
  onDirty: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onStatusChange: (quiz: Pick<QuizData, "id" | "status"> | null) => void;
  onLinked: (result: QuizLinkResult) => void;
  onBack: () => void;
  onContentType?: (type: "VIDEO" | "READING") => void;
};
const emptyRecovery: Recovery = {
  quizId: null,
  creationUncertain: false,
  linkUncertain: false,
};

// Only recovery IDs/operation markers are stored. Server responses are reloaded
// and checked against the current instructor, course and revision on reopening.
export function CourseQuizDraft(props: Props) {
  const { location, instructorId, linkedQuizId, recovery } = props;
  const recoveryKey = `lms:course-quiz:v1:${instructorId}:${location.courseId}:${location.revisionId ?? "original"}:${location.placement}:${location.chapterId}:${location.lessonId ?? ""}`;
  const [initial, setInitial] = useState<{
    quiz: QuizData | null;
    record: Recovery;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    // A linked Quiz uses the shared editor's detail query and permissions.
    if (linkedQuizId) return;
    let cancelled = false;
    async function restore() {
      try {
        let record = recovery.get(recoveryKey);
        if (!record) {
          let stored: string | null = null;
          try {
            stored = sessionStorage.getItem(recoveryKey);
          } catch {
            /* In-memory recovery remains available. */
          }
          record = stored
            ? (JSON.parse(stored) as Recovery)
            : { ...emptyRecovery };
          if (
            !record ||
            typeof record.creationUncertain !== "boolean" ||
            typeof record.linkUncertain !== "boolean" ||
            (record.quizId !== null &&
              (typeof record.quizId !== "string" ||
                !/^[0-9a-f-]{36}$/i.test(record.quizId)))
          )
            throw new Error(
              "Dữ liệu khôi phục Quiz không hợp lệ. Kiểm tra Quiz đã tạo trước khi tiếp tục.",
            );
          recovery.set(recoveryKey, record);
        }
        const id = linkedQuizId ?? record.quizId;
        const quiz = id ? (await quizApi.get(id)).data : null;
        if (
          quiz &&
          (quiz.courseId !== location.courseId ||
            quiz.instructorId !== instructorId ||
            quiz.placement !== location.placement ||
            (!linkedQuizId &&
              (quiz.chapterId !== location.chapterId ||
                quiz.lessonId !== location.lessonId ||
                (quiz.revisionId ?? null) !== location.revisionId)))
        )
          throw new Error(
            "Quiz khôi phục không thuộc vị trí giáo trình hiện tại.",
          );
        if (!cancelled) {
          setInitial({ quiz, record });
          setError(null);
        }
      } catch (cause) {
        if (!cancelled)
          setError(
            cause instanceof Error
              ? cause.message
              : "Không khôi phục được Quiz.",
          );
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [
    recoveryKey,
    linkedQuizId,
    recovery,
    instructorId,
    location.courseId,
    location.chapterId,
    location.lessonId,
    location.placement,
    location.revisionId,
    retry,
  ]);
  if (linkedQuizId)
    return (
      <QuizEdit
        quizId={linkedQuizId}
        viewerId={instructorId}
        courseLocation={location}
        disabled={props.disabled}
        onBack={props.onBack}
        onDirtyChange={props.onDirtyChange}
        onBusyChange={props.onBusy}
        onStatusChange={props.onStatusChange}
      />
    );
  if (error)
    return (
      <div className="editor-error" role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setRetry((value) => value + 1);
          }}
        >
          Thử lại
        </button>
      </div>
    );
  if (!initial) return <LoadingSpinner label="Đang kiểm tra Quiz đã tạo…" />;
  return (
    <CourseQuizDraftForm
      {...props}
      key={`${recoveryKey}:${initial.quiz?.id ?? "new"}:${linkedQuizId ?? "unlinked"}`}
      initial={initial}
      recoveryKey={recoveryKey}
    />
  );
}

function CourseQuizDraftForm({
  location,
  disabled,
  linkedQuizId,
  recovery,
  recoveryKey,
  initial,
  onBusy,
  onDirty,
  onStatusChange,
  onLinked,
  onBack,
  onContentType,
}: Props & {
  initial: { quiz: QuizData | null; record: Recovery };
  recoveryKey: string;
}) {
  const record = useRef(initial.record);
  const lock = useRef(false);
  const [working, setWorking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [attached, setAttached] = useState(!!linkedQuizId);
  const [linkUncertain, setLinkUncertain] = useState(
    initial.record.linkUncertain,
  );
  function remember(patch: Partial<Recovery>) {
    record.current = { ...record.current, ...patch };
    recovery.set(recoveryKey, record.current);
    try {
      sessionStorage.setItem(recoveryKey, JSON.stringify(record.current));
    } catch {
      /* Keep the editor's in-memory recovery. */
    }
  }
  const draft = useQuizDraft({
    initialQuiz: initial.quiz,
    initialUncertain: initial.record.creationUncertain,
    onStateChange: ({ createdQuiz, creationUncertain }) =>
      remember({ quizId: createdQuiz?.id ?? null, creationUncertain }),
  });
  const form = useForm<QuizConfigurationValues>({
    resolver: zodResolver(quizConfigurationSchema),
    defaultValues: initial.quiz
      ? { title: initial.quiz.title, ...initial.quiz.policy }
      : quizConfigurationDefaults,
  });
  useEffect(() => {
    onBusy(working);
    return () => onBusy(false);
  }, [working, onBusy]);
  useEffect(() => {
    onStatusChange(draft.createdQuiz);
  }, [draft.createdQuiz, onStatusChange]);

  async function attach(quiz: QuizData) {
    let writeStarted = false;
    try {
      const result = await linkQuizDraft(quiz, {
        checkOnly: record.current.linkUncertain,
        onBeforeWrite: () => {
          writeStarted = true;
          remember({ linkUncertain: true });
          setLinkUncertain(true);
        },
      });
      setAttached(true);
      setLinkError(null);
      recovery.delete(recoveryKey);
      try {
        sessionStorage.removeItem(recoveryKey);
      } catch {
        /* Server reference now owns recovery. */
      }
      toast.success("Đã gắn Quiz nháp vào giáo trình.");
      onLinked(result);
    } catch (cause) {
      if (
        writeStarted &&
        cause instanceof ApiClientError &&
        cause.status >= 400 &&
        cause.status < 500 &&
        cause.status !== 408
      ) {
        remember({ linkUncertain: false });
        setLinkUncertain(false);
      }
      const message =
        cause instanceof Error
          ? cause.message
          : "Không gắn được Quiz vào giáo trình.";
      setLinkError(`Quiz đã được tạo. ${message}`);
      toast.error(message);
    }
  }
  async function run(values?: QuizConfigurationValues) {
    if (disabled || lock.current || attached) return;
    lock.current = true;
    setWorking(true);
    try {
      const quiz = values
        ? await draft.createDraft(location, values)
        : draft.createdQuiz;
      if (quiz) await attach(quiz);
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  return (
    <div className="course-quiz-composer">
      <QuizConfigurationStep
        variant="course"
        location={location}
        form={form}
        pending={working}
        disabled={disabled || !!linkedQuizId}
        createdQuizId={draft.createdQuiz?.id ?? null}
        creationUncertain={draft.creationUncertain}
        error={linkError ?? draft.error}
        onBack={onBack}
        onDirty={onDirty}
        onCreate={(values) => run(values)}
        status={
          attached ? (
            <p role="status">Quiz đã được gắn vào giáo trình.</p>
          ) : draft.creationUncertain ? (
            <p role="alert">
              Chưa xác định được kết quả tạo Quiz. Kiểm tra Quiz đã tạo trước
              khi tạo lại.
            </p>
          ) : draft.createdQuiz ? (
            <p role="status">
              Quiz nháp đã tạo, chưa xác nhận liên kết với giáo trình.
            </p>
          ) : null
        }
        actions={
          draft.createdQuiz && !attached ? (
            <button
              type="button"
              className="instructor-secondary-action"
              disabled={disabled || working}
              onClick={() => void run()}
            >
              {linkUncertain ? "Kiểm tra liên kết" : "Thử gắn lại Quiz"}
            </button>
          ) : null
        }
        contentTypeSwitcher={
          onContentType ? (
            <div
              className="editor-content-types"
              role="group"
              aria-label="Loại nội dung"
            >
              <button
                type="button"
                disabled={working}
                onClick={() => onContentType("VIDEO")}
              >
                <Video size={18} aria-hidden="true" />
                Video
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => onContentType("READING")}
              >
                <FileText size={18} aria-hidden="true" />
                Bài đọc
              </button>
              <button type="button" aria-pressed="true" disabled={working}>
                <ClipboardCheck size={18} aria-hidden="true" />
                Quiz
              </button>
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
