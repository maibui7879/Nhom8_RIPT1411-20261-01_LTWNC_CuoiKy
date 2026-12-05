import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { QuizManagement } from "@/features/quiz/quiz-management";

export const metadata = { title: "Quản lý quiz" };

async function Content() {
  await requireUser("/dashboard/instructor/quizzes", ["INSTRUCTOR"]);
  return <QuizManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang mở trang quản lý quiz…</p>}>
      <Content />
    </Suspense>
  );
}
