"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Clock3,
  ListChecks,
  Send,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";
import { quizService } from "@/services/quiz.service";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { ContentTabs } from "@/components/shared/content-tabs";
import { useAlertModal } from "@/components/modals/alert-modal";
import type { QuizData, QuestionAuthoringDTO } from "@/lib/contracts/quiz";
import { QuizQueryProvider } from "./quiz-query-provider";
import { QuizConfigurationStep } from "./quiz-configuration-step";
import { QuizQuestionList } from "./quiz-question-list";
import { useQuizLocation } from "./use-quiz-location";
import { useQuizEditor } from "./use-quiz-editor";
import { useQuizQuestions } from "./use-quiz-questions";
import { quizStatusLabels } from "./quiz-display";
import { formatQuizDuration } from "./quiz-duration.utils";
import type { SelectedQuizLocation } from "./quiz-configuration";
import { quizPublishIssue } from "./quiz-configuration";
import type { AuthoringData } from "@/features/courses/authoring-types";
import "./quiz-management.css";

type WorkspaceProps = {
  initial?: {
    quiz: QuizData;
    authoring: AuthoringData;
    questions?: QuestionAuthoringDTO[];
  };
  quizId: string;
  viewerId: string;
  courseLocation?: SelectedQuizLocation;
  disabled?: boolean;
  onBack?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
  onStatusChange?: (quiz: Pick<QuizData, "id" | "status"> | null) => void;
  configurationExtra?: ReactNode;
  initialTabId?: string;
  externalDirty?: boolean;
  onPublished?: (data: AuthoringData) => void;
};

function QuizEditForm({ quiz, ...props }: WorkspaceProps & { quiz: QuizData }) {
  const { onDirtyChange, onBusyChange } = props;
  const editor = useQuizEditor(quiz);
  const context = useQuizLocation(quiz, props.initial?.authoring);
  const router = useRouter();
  const { confirm } = useAlertModal();
  const courseStatus =
    context.data?.revision?.status ?? context.data?.course.status;
  const editable =
    !props.disabled &&
    (!props.courseLocation ||
      (quiz.courseId === props.courseLocation.courseId &&
        quiz.chapterId === props.courseLocation.chapterId &&
        quiz.lessonId === props.courseLocation.lessonId &&
        (quiz.revisionId ?? null) === props.courseLocation.revisionId)) &&
    quiz.status === "DRAFT" &&
    context.revisionMatches &&
    !context.positionMissing &&
    !context.positionInherited &&
    (courseStatus === "DRAFT" || courseStatus === "REJECTED");
  const readOnlyReason =
    quiz.status === "PUBLISHED"
      ? "Quiz đã hoàn tất, không thể chỉnh sửa."
      : courseStatus === "IN_REVIEW"
        ? "Không thể chỉnh sửa Quiz khi giáo trình đang chờ duyệt."
        : quiz.status === "DRAFT" && courseStatus === "PUBLISHED"
          ? "Không thể chỉnh sửa Quiz trong khóa học đã xuất bản."
          : context.positionInherited
            ? "Quiz được giữ lại từ phiên bản giáo trình khác; chỉ có thể xem tại vị trí này."
            : "Quiz hoặc giáo trình đang ở trạng thái chỉ xem.";
  const showReadOnlyNotice = context.isSuccess && !editable;
  const questions = useQuizQuestions(
    quiz,
    editable && !editor.requiresReload,
    props.initial?.questions,
  );
  const pending = editor.pending || questions.pending;
  const dirty = editor.form.formState.isDirty || questions.dirty;
  const count = questions.query.data?.length;
  const publishReason =
    dirty || props.externalDirty
      ? "Lưu cấu hình, câu hỏi và thông tin nội dung đang chỉnh sửa trước khi hoàn tất Quiz."
      : editor.requiresReload || questions.blocked
        ? "Tải lại dữ liệu để kiểm tra kết quả thao tác trước khi hoàn tất Quiz."
        : !editable
          ? readOnlyReason
          : questions.pending || questions.query.isFetching
            ? "Đang tải hoặc lưu câu hỏi."
            : quizPublishIssue(quiz, questions.query.data);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    onBusyChange?.(pending);
    return () => onBusyChange?.(false);
  }, [pending, onBusyChange]);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty || pending) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, pending]);

  async function back() {
    if (pending) return;
    if (props.onBack) {
      props.onBack();
      return;
    }
    if (
      dirty &&
      !(await confirm({
        title: "Bỏ thay đổi chưa lưu?",
        message: "Các thay đổi cấu hình hoặc câu hỏi chưa lưu sẽ bị mất.",
        confirmLabel: "Bỏ thay đổi",
        cancelLabel: "Hủy",
      }))
    )
      return;
    router.push(paths.instructorQuizzes);
  }
  return (
    <>
      {!props.courseLocation && (
        <>
          <button
            type="button"
            className="quiz-back-link"
            disabled={pending}
            onClick={() => void back()}
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Quay lại quản lý Quiz
          </button>
          <header className="quiz-edit-heading">
            <div>
              <h1>
                {quiz.status === "DRAFT" ? "Chỉnh sửa Quiz" : "Thông tin Quiz"}
              </h1>
              <p>{quiz.title}</p>
            </div>
            <span className="quiz-edit-status">
              {quizStatusLabels[quiz.status]}
            </span>
          </header>
        </>
      )}
      {context.isPending && <LoadingSpinner label="Đang tải vị trí Quiz…" />}
      {context.isError && (
        <div role="alert">
          <p>Không tải được giáo trình để kiểm tra quyền chỉnh sửa.</p>
          <button type="button" onClick={() => void context.refetch()}>
            Thử lại
          </button>
        </div>
      )}
      {context.positionMissing && (
        <p role="status">
          Chưa xác định được vị trí của Quiz trong giáo trình đang hiển thị.
        </p>
      )}
      {context.positionInherited && (
        <p role="status">
          Quiz được giữ lại từ phiên bản giáo trình trước. Vị trí đang hiển thị
          thuộc giáo trình v{context.data?.outline.contentVersion}.
        </p>
      )}
      {showReadOnlyNotice && (
        <div
          id="quiz-readonly-reason"
          className="quiz-revision-notice quiz-readonly-notice"
          role="alert"
        >
          <AlertTriangle size={20} aria-hidden="true" />
          <span>{readOnlyReason}</span>
        </div>
      )}
      <section className="quiz-edit-card" aria-label={quiz.title}>
        <div className="quiz-edit-context">
          <div>
            <strong>
              {props.courseLocation
                ? quiz.title
                : context.isPending
                  ? "Đang tải khóa học…"
                  : context.location?.courseTitle}
            </strong>
            <p>
              {context.isPending ? (
                "Đang tải vị trí…"
              ) : (
                <>
                  {context.location?.chapterTitle} ·{" "}
                  {context.location?.lessonTitle ?? "Cuối chương"}
                  {quiz.revisionId && " · Bản sửa giáo trình"}
                </>
              )}
            </p>
          </div>
          <div className="quiz-edit-metrics">
            {props.courseLocation && (
              <span className="quiz-edit-status">
                {quizStatusLabels[quiz.status]}
              </span>
            )}
            <span>
              <Clock3 size={15} aria-hidden="true" />
              {formatQuizDuration(quiz.policy.durationSeconds)}
            </span>
            <span>
              <ListChecks size={15} aria-hidden="true" />
              {typeof count === "number"
                ? `${count} câu hỏi`
                : questions.query.isError
                  ? "Chưa tải được số câu hỏi"
                  : "Đang tải câu hỏi…"}
            </span>
            {quiz.status === "DRAFT" && (
              <button
                type="button"
                className="course-action quiz-publish-button"
                disabled={pending || !!publishReason}
                aria-describedby={
                  publishReason ? "quiz-publish-reason" : undefined
                }
                onClick={() =>
                  void editor.publish({
                    blockedReason: publishReason,
                    onPublished: props.onPublished,
                  })
                }
              >
                {editor.pending ? (
                  <LoaderCircle
                    size={16}
                    aria-hidden="true"
                    className="quiz-publish-spinner"
                  />
                ) : (
                  <Send size={16} aria-hidden="true" />
                )}
                Hoàn tất tạo Quiz
              </button>
            )}
          </div>
          {quiz.status === "DRAFT" && publishReason && (
            <span id="quiz-publish-reason" className="sr-only">
              {publishReason}
            </span>
          )}
        </div>
        {editor.publishError && (
          <div className="quiz-publish-notice" role="alert">
            <p>{editor.publishError}</p>
            <button
              type="button"
              disabled={pending}
              className="instructor-secondary-action"
              onClick={() => void editor.syncPublished(props.onPublished)}
            >
              {quiz.status === "PUBLISHED" ? "Đồng bộ lại" : "Tải lại Quiz"}
            </button>
          </div>
        )}
        <ContentTabs
          label="Chỉnh sửa Quiz"
          keepMounted
          disabled={pending}
          initialTabId={props.initialTabId}
          tabs={[
            {
              id: "configuration",
              label: "Cấu hình Quiz",
              content: context.location && (
                <>
                  <QuizConfigurationStep
                    embedded
                    variant="edit"
                    location={props.courseLocation ?? context.location}
                    form={editor.form}
                    pending={pending}
                    disabled={!editable || editor.requiresReload}
                    createdQuizId={null}
                    creationUncertain={false}
                    error={editor.error}
                    onBack={() => void back()}
                    onCreate={editor.save}
                    submitLabel="Lưu cấu hình"
                    actions={
                      (editor.requiresReload || editor.error) &&
                      !editor.publishError ? (
                        <button
                          type="button"
                          className="instructor-secondary-action"
                          disabled={pending}
                          onClick={() => void editor.reload()}
                        >
                          Tải lại Quiz
                        </button>
                      ) : null
                    }
                  />
                  {props.configurationExtra}
                </>
              ),
            },
            {
              id: "questions",
              label:
                typeof count === "number" ? `Câu hỏi (${count})` : "Câu hỏi",
              content: (
                <QuizQuestionList
                  quiz={quiz}
                  state={questions}
                  disabled={editor.pending}
                />
              ),
            },
          ]}
        />
      </section>
    </>
  );
}

function QuizEditContent({
  quizId,
  viewerId,
  onStatusChange,
  ...props
}: WorkspaceProps) {
  const query = useQuery({
    queryKey: ["quiz", quizId],
    initialData: props.initial?.quiz,
    queryFn: () => quizService.get(quizId),
  });
  const quiz = query.data;
  useEffect(() => {
    if (quiz?.instructorId === viewerId) onStatusChange?.(quiz);
  }, [quiz, viewerId, onStatusChange]);
  return (
    <section
      className={
        props.courseLocation
          ? "quiz-edit-page course-quiz-workspace"
          : "quiz-management quiz-edit-page"
      }
    >
      {query.isPending ? (
        <LoadingSpinner label="Đang tải Quiz…" />
      ) : query.isError ? (
        <div role="alert">
          <p>{query.error.message}</p>
          <button type="button" onClick={() => void query.refetch()}>
            Thử lại
          </button>
          <p>
            <Link href={paths.instructorQuizzes}>Quay lại Quản lý Quiz</Link>
          </p>
        </div>
      ) : query.data?.instructorId !== viewerId ? (
        <p role="alert">Bạn không có quyền chỉnh sửa Quiz này.</p>
      ) : (
        <QuizEditForm
          key={quizId}
          quiz={query.data}
          quizId={quizId}
          viewerId={viewerId}
          {...props}
        />
      )}
    </section>
  );
}

export function QuizEdit(props: WorkspaceProps) {
  return (
    <QuizQueryProvider>
      <QuizEditContent {...props} />
    </QuizQueryProvider>
  );
}
