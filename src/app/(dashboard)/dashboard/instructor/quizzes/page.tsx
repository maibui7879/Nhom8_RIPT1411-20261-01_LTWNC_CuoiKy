import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { QuizManagement } from "@/features/quiz/quiz-management";
import { paths } from "@/route/paths";

export const metadata = { title: "Quản lý quiz" };

async function Content() {
  await requireUser(paths.instructorQuizzes, ["INSTRUCTOR"]);
  return <QuizManagement />;
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang mở trang quản lý quiz…</p>}>
      <Content />
    </Suspense>
  );
}
