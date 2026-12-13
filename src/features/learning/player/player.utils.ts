import type { CourseOutlineData } from "@/lib/contracts/course";
import type {
  ChapterAccessReason,
  CourseChapterAccessData,
  LearningResumeData,
} from "@/lib/contracts/learning";
import type { CurriculumChapter, SelectedLearningItem } from "./player.types";

export const chapterLockMessages: Record<ChapterAccessReason, string> = {
  ENROLLMENT_REQUIRED: "Ghi danh khóa học để mở nội dung này.",
  COURSE_NOT_PUBLISHED: "Khóa học hiện chưa mở cho học viên.",
  PREVIOUS_CHAPTER_NOT_COMPLETED:
    "Hoàn thành các điều kiện của chương trước để mở chương này.",
  PREREQUISITE_NOT_COMPLETED:
    "Hoàn thành nội dung tiên quyết để mở chương này.",
};

export function orderedContent(
  outline: CourseOutlineData,
): SelectedLearningItem[] {
  return [...outline.chapters]
    .sort((a, b) => a.order - b.order)
    .flatMap((chapter) =>
      [...chapter.lessons]
        .sort((a, b) => a.order - b.order)
        .flatMap((lesson) =>
          [...lesson.items]
            .sort((a, b) => a.order - b.order)
            .map((item) => ({
              item,
              chapterId: chapter.id,
              chapterTitle: chapter.title,
              lessonTitle: lesson.title,
            })),
        ),
    );
}

export function resolveLearningSelection(
  outline: CourseOutlineData,
  access: CourseChapterAccessData,
  resume: LearningResumeData | null,
  requestedItemId?: string,
) {
  const entries = orderedContent(outline);
  const canOpen = (chapterId: string) =>
    access.chapters.some(
      (chapter) =>
        chapter.chapterId === chapterId && chapter.status !== "LOCKED",
    );
  const requested = requestedItemId
    ? entries.find(({ item }) => item.id === requestedItemId)
    : undefined;
  const saved =
    resume?.contentVersion === outline.contentVersion
      ? entries.find(
          ({ item, chapterId }) =>
            item.id === resume.learningItemId &&
            item.lessonId === resume.lessonId &&
            canOpen(chapterId),
        )
      : undefined;
  const active =
    requested ?? saved ?? entries.find(({ chapterId }) => canOpen(chapterId));
  return {
    selected: active && canOpen(active.chapterId) ? active : null,
    blockedChapterId:
      active && !canOpen(active.chapterId) ? active.chapterId : null,
    missingRequestedItem: Boolean(requestedItemId && !requested),
  };
}

export function filterCurriculum(chapters: CurriculumChapter[], query: string) {
  const normalize = (value: string) =>
    value
      .toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/đ/g, "d");
  const term = normalize(query.trim());
  if (!term) return chapters;
  return chapters.flatMap((chapter) => {
    if (normalize(chapter.title).includes(term)) return [chapter];
    const lessons = chapter.lessons.flatMap((lesson) => {
      if (normalize(lesson.title).includes(term)) return [lesson];
      const items = lesson.items.filter((item) =>
        normalize(item.title).includes(term),
      );
      return items.length ? [{ ...lesson, items }] : [];
    });
    return lessons.length ? [{ ...chapter, lessons }] : [];
  });
}

export function playbackPosition(seconds: number, declaredDuration: number) {
  if (!Number.isFinite(seconds) || !Number.isFinite(declaredDuration)) return 0;
  return Math.min(
    Math.max(0, declaredDuration),
    Math.max(0, Math.floor(seconds)),
  );
}

export function formatDuration(seconds: number) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function learningErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
  if (code === "CONTENT_VERSION_MISMATCH")
    return "Giáo trình đã thay đổi. Tải lại dữ liệu trước khi lưu tiếp.";
  if (code === "COURSE_REQUIREMENTS_NOT_MET")
    return "Bạn cần hoàn thành các nội dung bắt buộc của bài trước khi xác nhận hoàn thành bài học.";
  if (
    code === "PREREQUISITE_NOT_COMPLETED" ||
    code === "PREVIOUS_CHAPTER_NOT_COMPLETED"
  )
    return "Bạn chưa hoàn thành điều kiện tiên quyết. Kiểm tra chương trước trong giáo trình.";
  if (code === "ENROLLMENT_REQUIRED")
    return "Bạn cần ghi danh khóa học trước khi học và lưu tiến độ.";
  if (typeof error === "object" && error !== null && "status" in error) {
    if (error.status === 401)
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    if (error.status === 403)
      return "Bạn chưa có quyền thực hiện thao tác này hoặc nội dung đang bị khóa.";
  }
  return "Chưa lưu được dữ liệu học tập. Kiểm tra kết nối và thử lại.";
}
