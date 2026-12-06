"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { useAlertModal } from "@/components/modals/alert-modal";
import type { QuizData } from "@/lib/contracts/quiz";
import { QuizQueryProvider } from "./quiz-query-provider";
import { QuizConfigurationStep } from "./quiz-configuration-step";
import { QuizQuestionList } from "./quiz-question-list";
import { useQuizLocation } from "./use-quiz-location";
import { useQuizEditor } from "./use-quiz-editor";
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
  async function back() {
    if (editor.pending) return;
    if (
      editor.form.formState.isDirty &&
      !(await confirm({
        title: "Bỏ thay đổi chưa lưu?",
        message: "Các thay đổi cấu hình chưa lưu sẽ bị mất.",
        confirmLabel: "Bỏ thay đổi",
        cancelLabel: "Hủy",
      }))
    )
      return;
    router.push(paths.instructorQuizzes);
  }
  return (
    <>
      <header className="quiz-management-heading">
        <h1>{quiz.title}</h1>
        <span>{quizStatusLabels[quiz.status]}</span>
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
      {context.location && (
        <QuizConfigurationStep
          variant="edit"
          location={context.location}
          form={editor.form}
          pending={editor.pending}
          disabled={!editable || editor.requiresReload}
          createdQuizId={null}
          creationUncertain={false}
          error={editor.error}
          onBack={() => void back()}
          onCreate={editor.save}
          submitLabel="Lưu cấu hình"
          actions={
            <button
              type="button"
              className="instructor-secondary-action"
              disabled={editor.pending}
              onClick={() => void editor.reload()}
            >
              Tải lại Quiz
            </button>
          }
        />
      )}
      <QuizQuestionList quizId={quiz.id} />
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
