import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { QuizCreate } from "@/features/quiz/quiz-create";

export const metadata = { title: "Tạo quiz" };

async function Content() {
  const user = await requireUser(paths.newQuiz, ["INSTRUCTOR"]);
  return <QuizCreate viewerId={user.id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang mở trang tạo quiz…</p>}>
      <Content />
    </Suspense>
  );
}
