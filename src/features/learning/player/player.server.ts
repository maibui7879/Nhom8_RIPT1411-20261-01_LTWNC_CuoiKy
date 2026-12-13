import "server-only";
import { notFound } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, AuthUser, Course } from "@/lib/types";
import type { CourseOutlineData } from "@/lib/contracts/course";
import type {
  CourseChapterAccessData,
  CourseProgressData,
  LearningResumeData,
  LessonProgressData,
} from "@/lib/contracts/learning";
import type { LearningPlayerData } from "./player.types";
import { orderedContent, resolveLearningSelection } from "./player.utils";

const load = async <T>(path: string) =>
  (
    await serverApiRequest<ApiResponse<T>>(path, {
      signal: AbortSignal.timeout(25_000),
    })
  ).data;

export async function loadLearningPlayer(
  courseId: string,
  user: AuthUser,
  requestedItemId?: string,
): Promise<LearningPlayerData> {
  const prefix = `/api/v1/learning/courses/${encodeURIComponent(courseId)}`;
  const progress = await load<CourseProgressData>(`${prefix}/progress`);
  const [course, outline, access, storedResume] = await Promise.all([
    load<Course>(`/api/v1/courses/${encodeURIComponent(courseId)}`),
    load<CourseOutlineData>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
    ),
    load<CourseChapterAccessData>(`${prefix}/chapters/access`),
    load<LearningResumeData | null>(`${prefix}/resume`),
  ]);
  const base = {
    courseId,
    title: course.title,
    user: { displayName: user.displayName, email: user.email },
    progress,
    selected: null,
    lessonProgress: null,
    resume: null,
    blockedChapter: null,
  };
  if (
    outline.contentVersion !== progress.contentVersion ||
    access.contentVersion !== progress.contentVersion
  ) {
    return { ...base, chapters: [], versionMismatch: true };
  }
  const resume =
    storedResume?.contentVersion === progress.contentVersion
      ? storedResume
      : null;
  const resolved = resolveLearningSelection(
    outline,
    access,
    resume,
    requestedItemId,
  );
  if (resolved.missingRequestedItem) notFound();
  const entries = orderedContent(outline);
  const chapters = [...outline.chapters]
    .sort((a, b) => a.order - b.order)
    .map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      access:
        access.chapters.find((row) => row.chapterId === chapter.id) ?? null,
      lessons: [...chapter.lessons]
        .sort((a, b) => a.order - b.order)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          items: entries
            .filter((row) => row.item.lessonId === lesson.id)
            .map(({ item }) => ({
              id: item.id,
              title: item.title,
              type: item.type,
              required: item.required,
            })),
        })),
    }));
  const lessonProgress = resolved.selected
    ? await load<LessonProgressData>(
        `/api/v1/learning/lessons/${encodeURIComponent(resolved.selected.item.lessonId)}/progress`,
      )
    : null;
  if (
    lessonProgress &&
    lessonProgress.contentVersion !== progress.contentVersion
  )
    return { ...base, chapters: [], versionMismatch: true };
  return {
    ...base,
    chapters,
    selected: resolved.selected,
    resume,
    lessonProgress,
    blockedChapter:
      chapters.find((chapter) => chapter.id === resolved.blockedChapterId) ??
      null,
    versionMismatch: false,
  };
}
