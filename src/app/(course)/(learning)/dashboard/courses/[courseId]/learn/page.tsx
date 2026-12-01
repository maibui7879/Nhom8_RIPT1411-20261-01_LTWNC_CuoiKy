import { Suspense } from "react";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import { ApiClientError } from "@/lib/api-client";
import { courseService } from "@/services/course.service";
import { paths } from "@/route/paths";
import { CoursePlayer } from "@/components/courses/course-player";
import type { ApiResponse } from "@/lib/types";
import type {
  ChapterAccess,
  CourseOutline,
  CourseProgress,
  LearningResume,
  LessonProgress,
} from "@/features/courses/learning-types";
import Loading from "@/app/loading";

export const metadata = { title: "Học khóa học" };
async function LearningPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const { courseId } = await params;
  const search = await searchParams;
  await requireUser(
    paths.learn(
      courseId,
      typeof search.item === "string" ? search.item : undefined,
    ),
    ["STUDENT"],
  );
  const prefix = `/api/v1/learning/courses/${encodeURIComponent(courseId)}`;
  const load = async <T,>(url: string) =>
    (await serverApiRequest<ApiResponse<T>>(url)).data;
  const progress = await load<CourseProgress>(`${prefix}/progress`).catch(
    (error) => {
      if (
        error instanceof ApiClientError &&
        error.code === "ENROLLMENT_REQUIRED"
      )
        redirect(paths.course(courseId));
      throw error;
    },
  );
  const [course, outline, access, resume] = await Promise.all([
    courseService.getCourse(courseId),
    load<CourseOutline>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
    ),
    load<ChapterAccess>(`${prefix}/chapters/access`),
    load<LearningResume | null>(`${prefix}/resume`),
  ]);
  if (
    outline.contentVersion !== progress.contentVersion ||
    access.contentVersion !== progress.contentVersion
  )
    return (
      <main className="page-status">
        <h1>Phiên bản nội dung chưa đồng bộ</h1>
        <p>
          Giáo trình hiện tại khác phiên bản ghi danh. Vui lòng liên hệ giảng
          viên trước khi tiếp tục.
        </p>
        <Link href={paths.course(courseId)} className="page-status-action">
          Thông tin khóa học
        </Link>
        <CoursePatchNotices key={courseId} courseId={courseId} />
      </main>
    );
  const entries = outline.chapters.flatMap((chapter) =>
    chapter.lessons.flatMap((lesson) =>
      lesson.items.map((item) => ({ chapter, lesson, item })),
    ),
  );
  const canOpen = (chapterId: string) =>
    access.chapters.some(
      (chapter) =>
        chapter.chapterId === chapterId && chapter.status !== "LOCKED",
    );
  const requested =
    typeof search.item === "string"
      ? entries.find((entry) => entry.item.id === search.item)
      : undefined;
  if (typeof search.item === "string" && !requested) notFound();
  const active =
    requested ??
    entries.find(
      (entry) =>
        entry.item.id === resume?.learningItemId && canOpen(entry.chapter.id),
    ) ??
    entries.find((entry) => canOpen(entry.chapter.id));
  const selected = active && canOpen(active.chapter.id) ? active : undefined;
  const lessonProgress = selected
    ? await load<LessonProgress>(
        `/api/v1/learning/lessons/${encodeURIComponent(selected.lesson.id)}/progress`,
      )
    : null;
  const tree = outline.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    locked: !canOpen(chapter.id),
    completed:
      access.chapters.find((row) => row.chapterId === chapter.id)?.status ===
      "COMPLETED",
    lessons: chapter.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      items: lesson.items.map((item) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        required: item.required,
      })),
    })),
  }));
  return (
    <CoursePlayer
      key={`${selected?.item.id ?? "empty"}:${progress.updatedAt}:${resume?.revision ?? 0}`}
      courseId={courseId}
      title={course.title}
      chapters={tree}
      progress={progress}
      selected={
        selected
          ? {
              item: selected.item,
              lessonTitle: selected.lesson.title,
              chapterTitle: selected.chapter.title,
            }
          : null
      }
      lessonProgress={lessonProgress}
      resume={resume}
      locked={Boolean(active && !canOpen(active.chapter.id))}
    />
  );
}
export default function Page(props: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <LearningPage {...props} />
    </Suspense>
  );
}
