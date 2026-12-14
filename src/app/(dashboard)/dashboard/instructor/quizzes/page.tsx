import { unstable_rethrow } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData, Course } from "@/lib/types";
import type { InstructorQuizListItemData } from "@/lib/contracts/quiz";
import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { QuizManagement } from "@/features/quiz/quiz-management";
import { paths } from "@/route/paths";

export const metadata = { title: "Quản lý quiz" };

async function preload<T>(path: string, query: object) {
  try {
    const { data } = await serverApiRequest<ApiResponse<PageData<T>>>(path, {
      query,
    });
    return data;
  } catch (error) {
    unstable_rethrow(error);
    // Let the existing query handle retries and show errors independently.
    return undefined;
  }
}

async function Content() {
  const [user, quizzes, courses] = await Promise.all([
    requireUser(paths.instructorQuizzes, ["INSTRUCTOR"]),
    preload<InstructorQuizListItemData>("/api/v1/quizzes/mine", {
      page: 1,
      limit: 20,
      includeLocations: true,
    }),
    preload<Course>("/api/v1/instructor/courses", {
      page: 1,
      limit: 20,
      sort: "title",
      direction: "asc",
    }),
  ]);
  return <QuizManagement key={user.id} initial={{ quizzes, courses }} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang mở trang quản lý quiz…</p>}>
      <Content />
    </Suspense>
  );
}
