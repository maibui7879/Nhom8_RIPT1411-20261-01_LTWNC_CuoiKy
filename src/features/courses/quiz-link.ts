import { loadAuthoring, authoringApi } from "./authoring-api";
import type { AuthoringData } from "./authoring-types";
import type { QuizData } from "@/lib/contracts/quiz";

export type QuizLinkResult = { authoring: AuthoringData; itemId?: string };

export async function linkQuizDraft(
  quiz: QuizData,
  options: { checkOnly: boolean; onBeforeWrite: () => void },
): Promise<QuizLinkResult> {
  const revisionId = quiz.revisionId;
  const read = () => loadAuthoring(quiz.courseId, revisionId);
  const data = await read();
  if (
    data.course.id !== quiz.courseId ||
    data.outline.courseId !== quiz.courseId ||
    data.course.instructorId !== quiz.instructorId ||
    (data.revision?.id ?? null) !== (revisionId ?? null) ||
    (revisionId && data.outline.revisionId !== revisionId)
  )
    throw new Error("Giáo trình không khớp khóa học hoặc bản sửa của Quiz.");
  const chapter = data.outline.chapters.find(
    (row) => row.id === quiz.chapterId,
  );
  if (!chapter) throw new Error("Chương của Quiz không còn trong giáo trình.");
  if (quiz.placement === "SECTION_END") {
    const reference = chapter.endSectionQuiz;
    if (reference) {
      if (
        reference.quizId === quiz.id &&
        reference.assessmentVersion === quiz.assessmentVersion &&
        reference.passingScorePercent === quiz.policy.passingScorePercent
      )
        return { authoring: data };
      throw new Error(
        "Chương đã có bài kiểm tra khác. Không ghi đè liên kết hiện tại.",
      );
    }
  } else {
    const lesson = chapter.lessons.find((row) => row.id === quiz.lessonId);
    if (!lesson) throw new Error("Bài học của Quiz không còn trong chương.");
    const matches = lesson.items.filter(
      (row) => row.type === "QUIZ" && row.quizId === quiz.id,
    );
    if (
      matches.length === 1 &&
      matches[0].type === "QUIZ" &&
      matches[0].assessmentVersion === quiz.assessmentVersion
    )
      return { authoring: data, itemId: matches[0].id };
    if (matches.length)
      throw new Error(
        "Liên kết Quiz trong bài học không khớp phiên bản hoặc bị trùng. Hãy kiểm tra giáo trình.",
      );
  }
  if (options.checkOnly)
    throw new Error(
      "Chưa tìm thấy liên kết Quiz. Chưa gửi lại yêu cầu gắn vì lần trước có thể vẫn đang xử lý. Hãy kiểm tra lại sau.",
    );
  const status = data.revision?.status ?? data.course.status;
  if (!["DRAFT", "REJECTED"].includes(status) || quiz.status !== "DRAFT")
    throw new Error(
      "Chỉ gắn Quiz nháp vào giáo trình đang cho phép chỉnh sửa.",
    );
  options.onBeforeWrite();
  let itemId: string | undefined;
  if (quiz.placement === "SECTION_END") {
    await authoringApi.updateChapter(chapter.id, {
      title: chapter.title,
      expectedVersion: chapter.version,
      ...(revisionId ? { revisionId } : {}),
      endSectionQuiz: {
        quizId: quiz.id,
        assessmentVersion: quiz.assessmentVersion,
        passingScorePercent: quiz.policy.passingScorePercent,
      },
    });
  } else {
    const { data: item } = await authoringApi.createItem(quiz.lessonId, {
      type: "QUIZ",
      title: quiz.title,
      required: quiz.policy.requiredForCompletion,
      quizId: quiz.id,
      assessmentVersion: quiz.assessmentVersion,
      ...(revisionId ? { revisionId } : {}),
    });
    itemId = item.id;
  }
  return { authoring: await read(), itemId };
}
