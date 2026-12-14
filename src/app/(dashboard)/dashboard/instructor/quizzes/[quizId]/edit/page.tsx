import { Suspense } from "react";
import { notFound, unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import type { QuestionAuthoringDTO, QuizData } from "@/lib/contracts/quiz";
import type { AuthoringData } from "@/features/courses/authoring-types";
import { QuizEdit } from "@/features/quiz/quiz-edit";

export const metadata = { title: "Chỉnh sửa Quiz" };

// Failed preloads leave the existing query, retry and error UI in charge.
async function preload<T>(path: string, query: object) {
  try {
    return (await serverApiRequest<ApiResponse<T>>(path, { query })).data;
  } catch (error) {
    unstable_rethrow(error);
    return undefined;
  }
}

async function Content({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      quizId,
    )
  )
    notFound();
  const path = "/api/v1/quizzes/" + quizId;
  const [user, detail] = await Promise.all([
    requireUser(paths.editQuiz(quizId), ["INSTRUCTOR"]),
    preload<{
      quiz: QuizData;
      authoring: AuthoringData;
      questions?: QuestionAuthoringDTO[];
    }>(path, { editor: true }),
  ]);
  const initial =
    detail?.quiz?.id === quizId && detail.quiz.instructorId === user.id
      ? detail
      : undefined;
  return <QuizEdit quizId={quizId} viewerId={user.id} initial={initial} />;
}

export default function Page(props: { params: Promise<{ quizId: string }> }) {
  return (
    <Suspense fallback={<p role="status">Đang mở trang chỉnh sửa Quiz…</p>}>
      <Content {...props} />
    </Suspense>
  );
}
