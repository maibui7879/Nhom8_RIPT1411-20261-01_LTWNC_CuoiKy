import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { QuizEdit } from "@/features/quiz/quiz-edit";

export const metadata = { title: "Chỉnh sửa Quiz" };

async function Content({ params }: { params: Promise<{ quizId: string }> }) {
  const { quizId } = await params;
  const user = await requireUser(paths.editQuiz(quizId), ["INSTRUCTOR"]);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      quizId,
    )
  )
    notFound();
  return <QuizEdit quizId={quizId} viewerId={user.id} />;
}

export default function Page(props: { params: Promise<{ quizId: string }> }) {
  return (
    <Suspense fallback={<p role="status">Đang mở trang chỉnh sửa Quiz…</p>}>
      <Content {...props} />
    </Suspense>
  );
}
