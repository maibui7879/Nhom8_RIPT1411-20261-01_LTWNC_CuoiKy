"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock3, ListChecks } from "lucide-react";
import { quizService } from "@/services/quiz.service";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { ContentTabs } from "@/components/shared/content-tabs";
import { useAlertModal } from "@/components/modals/alert-modal";
import type { QuizData } from "@/lib/contracts/quiz";
import { QuizQueryProvider } from "./quiz-query-provider";
import { QuizConfigurationStep } from "./quiz-configuration-step";
import { QuizQuestionList } from "./quiz-question-list";
import { useQuizLocation } from "./use-quiz-location";
import { useQuizEditor } from "./use-quiz-editor";
import { useQuizQuestions } from "./use-quiz-questions";
import { quizStatusLabels } from "./quiz-display";
import "./quiz-management.css";

function QuizEditForm({ quiz }: { quiz: QuizData }) {
  const editor = useQuizEditor(quiz);
  const context = useQuizLocation(quiz);
  const router = useRouter();
  const { confirm } = useAlertModal();
  const courseStatus =
    context.data?.revision?.status ?? context.data?.course.status;
  const editable =
    quiz.status === "DRAFT" &&
    context.revisionMatches &&
    !context.positionMissing &&
    (courseStatus === "DRAFT" || courseStatus === "REJECTED");
  const questions = useQuizQuestions(quiz, editable && !editor.requiresReload);
  const pending = editor.pending || questions.pending;
  const dirty = editor.form.formState.isDirty || questions.dirty;
  const count = questions.query.data?.length;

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
          Không tìm thấy vị trí của Quiz trong giáo trình hiện tại. Tham chiếu
          gốc được giữ nguyên.
        </p>
      )}
      {context.isSuccess && !editable && (
        <p role="status">Quiz hoặc giáo trình đang ở trạng thái chỉ xem.</p>
      )}
      <section className="quiz-edit-card" aria-label={quiz.title}>
        <div className="quiz-edit-context">
          <div>
            <strong>
              {context.isPending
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
            <span>
              <Clock3 size={15} aria-hidden="true" />
              {quiz.policy.durationSeconds % 60 === 0
                ? `${quiz.policy.durationSeconds / 60} phút`
                : `${quiz.policy.durationSeconds} giây`}
            </span>
            <span>
              <ListChecks size={15} aria-hidden="true" />
              {typeof count === "number"
                ? `${count} câu hỏi`
                : questions.query.isError
                  ? "Chưa tải được số câu hỏi"
                  : "Đang tải câu hỏi…"}
            </span>
          </div>
        </div>
        <ContentTabs
          label="Chỉnh sửa Quiz"
          keepMounted
          disabled={pending}
          tabs={[
            {
              id: "configuration",
              label: "Cấu hình Quiz",
              content: context.location && (
                <QuizConfigurationStep
                  embedded
                  variant="edit"
                  location={context.location}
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
                    editor.requiresReload || editor.error ? (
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
}: {
  quizId: string;
  viewerId: string;
}) {
  const query = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: () => quizService.get(quizId),
  });
  return (
    <main className="quiz-management quiz-edit-page">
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
        <QuizEditForm key={quizId} quiz={query.data} />
      )}
    </main>
  );
}

export function QuizEdit(props: { quizId: string; viewerId: string }) {
  return (
    <QuizQueryProvider>
      <QuizEditContent {...props} />
    </QuizQueryProvider>
  );
}
