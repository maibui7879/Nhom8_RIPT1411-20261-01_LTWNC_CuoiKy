import { ApiClientError } from "@/lib/api-client";
import { quizApi } from "@/features/quiz/api";
import type { CourseOutlineData } from "@/lib/contracts/course";

class IncompleteCourseQuizzes extends Error {
  constructor(readonly issues: string[]) {
    super("Khóa học có Quiz chưa hoàn tất.");
  }
}

export async function checkCourseQuizzes(outline: CourseOutlineData) {
  const references = outline.chapters.flatMap((chapter) => [
    ...(chapter.endSectionQuiz
      ? [
          {
            ...chapter.endSectionQuiz,
            location: `Quiz cuối chương “${chapter.title}”`,
          },
        ]
      : []),
    ...chapter.lessons.flatMap((lesson) =>
      lesson.items.flatMap((item) =>
        item.type === "QUIZ"
          ? [
              {
                ...item,
                location: `“${item.title}” · Bài “${lesson.title}” · Chương “${chapter.title}”`,
              },
            ]
          : [],
      ),
    ),
  ]);
  const quizzes = new Map<string, ReturnType<typeof quizApi.get>>();
  const results = await Promise.all(
    references.map(async ({ quizId, assessmentVersion, location }) => {
      try {
        const request = quizzes.get(quizId) ?? quizApi.get(quizId);
        quizzes.set(quizId, request);
        const { data: quiz } = await request;
        if (
          quiz.courseId !== outline.courseId ||
          quiz.assessmentVersion !== assessmentVersion
        )
          return `${location}: tham chiếu Quiz không khớp. Kiểm tra lại trong giáo trình.`;
        if (quiz.status === "DRAFT")
          return `${location}: “${quiz.title}” chưa hoàn tất.`;
        if (quiz.status !== "PUBLISHED")
          return `${location}: “${quiz.title}” không còn khả dụng.`;
        return null;
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404)
          return `${location}: không tìm thấy Quiz.`;
        throw error;
      }
    }),
  );
  const issues = results.filter((issue) => issue !== null);
  if (issues.length) throw new IncompleteCourseQuizzes(issues);
}

export function reviewReadinessAlert(error: unknown) {
  if (error instanceof IncompleteCourseQuizzes) {
    return {
      title: "Chưa thể gửi duyệt",
      message:
        "Mở các Quiz dưới đây trong giáo trình và chọn “Hoàn tất tạo Quiz” cho những Quiz còn dang dở.",
      details: (
        <ul>
          {error.issues.map((issue, index) => (
            <li key={index}>{issue}</li>
          ))}
        </ul>
      ),
      confirmLabel: "Đóng",
    };
  }
  if (
    !(error instanceof ApiClientError) ||
    error.code !== "INVALID_COURSE_REQUIREMENTS" ||
    !error.details ||
    typeof error.details !== "object" ||
    !("missing" in error.details) ||
    !Array.isArray(error.details.missing)
  )
    return null;
  const missing = error.details.missing.filter(
    (message): message is string => typeof message === "string",
  );
  if (!missing.length) return null;
  return {
    title: "Chưa thể gửi duyệt",
    message: "Hãy bổ sung các mục sau rồi gửi duyệt lại.",
    details: (
      <ul>
        {missing.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>
    ),
    confirmLabel: "Đóng",
  };
}
