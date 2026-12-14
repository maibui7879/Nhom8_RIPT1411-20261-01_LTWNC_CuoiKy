import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { QuizCreate } from "@/features/quiz/quiz-create";

export const metadata = { title: "Tạo quiz" };

async function Content() {
  const [user, response] = await Promise.all([
    requireUser(paths.newQuiz, ["INSTRUCTOR"]),
    serverApiRequest<ApiResponse<PageData<Course>>>(
      "/api/v1/instructor/courses",
      {
        query: { page: 1, limit: 20, sort: "title", direction: "asc" },
        signal: AbortSignal.timeout(2000),
      },
    ).catch((error) => {
      unstable_rethrow(error);
      // Keep the client loader available for retries and session refresh.
      return null;
    }),
  ]);
  const page = response?.data;
  const initialCourses = page && {
    items: page.items
      .filter((course) => course.instructorId === user.id)
      .map(({ id, title }) => ({ id, title })),
    total: page.total,
  };
  return (
    <QuizCreate
      key={user.id}
      viewerId={user.id}
      initialCourses={initialCourses}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang mở trang tạo quiz…</p>}>
      <Content />
    </Suspense>
  );
}
