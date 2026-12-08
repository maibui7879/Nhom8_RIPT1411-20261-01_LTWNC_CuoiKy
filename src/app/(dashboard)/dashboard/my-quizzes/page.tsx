import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { MyQuizzes } from "@/features/quiz/my-quizzes";

export const metadata = { title: "Bài kiểm tra của tôi" };

async function Content() {
  const user = await requireUser(paths.myQuizzes, [
    "STUDENT",
    "INSTRUCTOR",
    "ADMIN",
  ]);
  return <MyQuizzes key={user.id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải bài kiểm tra…" />}>
      <Content />
    </Suspense>
  );
}
