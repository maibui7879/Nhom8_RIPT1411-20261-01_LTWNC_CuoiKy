import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData } from "@/lib/types";
import type { QuizAttemptSummaryData } from "@/lib/contracts/quiz";
import { paths } from "@/route/paths";

type CatalogCourse = {
  courseId: string;
  title: string;
  enrolledAt: string;
  missing: number;
  unavailable: number;
  items: {
    quizId: string;
    title: string;
    assessmentVersion: number;
    chapterTitle: string;
    chapterItemId?: string;
    lessonTitle: string | null;
    itemId?: string;
    locked: boolean;
  }[];
};
type AttemptPage = PageData<QuizAttemptSummaryData> & {
  catalog?: CatalogCourse[];
};

export async function loadMyQuizzes(
  request: typeof authenticatedApiRequest = authenticatedApiRequest,
) {
  const attempts: QuizAttemptSummaryData[] = [];
  let catalog: CatalogCourse[] | undefined;
  for (let page = 1; ; page++) {
    const { data } = await request<ApiResponse<AttemptPage>>(
      "/api/v1/attempts/me",
      {
        query: {
          page,
          limit: 100,
          includeCatalog: page === 1 ? true : undefined,
        },
      },
    );
    if (page === 1) catalog = data.catalog;
    attempts.push(...data.items);
    if (page * data.limit >= data.total) break;
  }
  if (!catalog) throw new Error("Không tải được danh sách bài kiểm tra.");
  const warnings: string[] = [];
  const courses = catalog.map((c) => ({ id: c.courseId, title: c.title }));
  const rows = catalog.flatMap((enrollment, index) => {
    const course = courses[index];
    if (enrollment.missing || enrollment.unavailable) {
      const reasons = [
        enrollment.missing && `${enrollment.missing} bài không tìm thấy`,
        enrollment.unavailable && `${enrollment.unavailable} bài chưa khả dụng`,
      ].filter(Boolean);
      warnings.push(`${course.title}: ${reasons.join(", ")}.`);
    }
    return enrollment.items.map((reference) => {
      const quiz = { id: reference.quizId, title: reference.title };
      const href = paths.learn(course.id, reference.itemId);
      const history = attempts.filter(
        (attempt) =>
          attempt.quizId === quiz.id &&
          attempt.courseId === course.id &&
          attempt.assessmentVersion === reference.assessmentVersion &&
          Date.parse(attempt.gradedAt ?? attempt.startedAt) >=
            Date.parse(enrollment.enrolledAt),
      );
      // Learning compares percentages within the enrollment and assessment version.
      // History is newest first, so equal scores keep the newer attempt.
      let bestAttempt: QuizAttemptSummaryData | null = null;
      let bestPercent = -1;
      for (const attempt of history) {
        if (
          attempt.gradingStatus !== "GRADED" ||
          attempt.score === null ||
          attempt.maxScore === null ||
          attempt.maxScore <= 0
        )
          continue;
        const percent = (attempt.score / attempt.maxScore) * 100;
        if (percent > bestPercent) {
          bestPercent = percent;
          bestAttempt = attempt;
        }
      }

      return {
        quiz,
        course,
        assessmentVersion: reference.assessmentVersion,
        chapter: {
          title: reference.chapterTitle,
          href: paths.learn(course.id, reference.chapterItemId),
        },
        lesson:
          reference.lessonTitle === null
            ? undefined
            : { title: reference.lessonTitle, href },
        locked: reference.locked,
        bestAttempt,
        activeAttempt:
          history.find((a) => a.attemptStatus === "IN_PROGRESS") ?? null,
        latestAttempt: history[0] ?? null,
      };
    });
  });
  return { courses, rows, warnings };
}
export type MyQuizData = Awaited<ReturnType<typeof loadMyQuizzes>>;
export type QuizCard = MyQuizData["rows"][number];
