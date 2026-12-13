import { unstable_rethrow } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import { loadMyQuizzes } from "@/features/quiz/my-quizzes-data";
import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { MyQuizzes } from "@/features/quiz/my-quizzes";

export const metadata = { title: "Bài kiểm tra của tôi" };

async function Content() {
  const [user, initial] = await Promise.all([
    requireUser(paths.myQuizzes, ["STUDENT", "INSTRUCTOR", "ADMIN"]),
    loadMyQuizzes(serverApiRequest).catch((error: unknown) => {
      unstable_rethrow(error);
      return null;
    }),
  ]);
  return <MyQuizzes key={user.id} initial={initial} />;
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải bài kiểm tra…" />}>
      <Content />
    </Suspense>
  );
}
