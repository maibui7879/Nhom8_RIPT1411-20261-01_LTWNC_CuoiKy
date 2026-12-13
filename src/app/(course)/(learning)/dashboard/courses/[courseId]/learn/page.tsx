import { Suspense } from "react";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { learningServer } from "@/services/learning.server";
import { ApiClientError } from "@/lib/api-client";
import { courseService } from "@/services/course.service";
import { paths } from "@/route/paths";
import { CoursePlayer } from "@/components/courses/course-player";
import Loading from "@/app/loading";
import { AuthenticatedMainLayout } from "@/components/layout/authenticated-main-layout";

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
    ["STUDENT", "INSTRUCTOR", "ADMIN"],
  );
  const progress = await learningServer
    .getCourseProgress(courseId)
    .catch((error) => {
      if (
        error instanceof ApiClientError &&
        error.code === "ENROLLMENT_REQUIRED"
      )
        redirect(paths.course(courseId));
      throw error;
    });
  const [course, outline, access, resume] = await Promise.all([
    courseService.getCourse(courseId),
    learningServer.getCourseOutline(courseId),
    learningServer.getChapterAccess(courseId),
    learningServer.getResume(courseId),
  ]);
  if (
    outline.contentVersion !== progress.contentVersion ||
    access.contentVersion !== progress.contentVersion
  )
    return (
      <main className="page-status">
        <h1>Phiên bản nội dung chưa đồng bộ</h1>
        <p>
          Giáo trình hiện tại khác phiên bản nhập học. Vui lòng liên hệ giảng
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
    ? await learningServer.getLessonProgress(
        selected.lesson.id,
        courseId,
        progress.contentVersion,
      )
    : null;
  const tree = outline.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    endSectionQuiz: chapter.endSectionQuiz,
    locked: !canOpen(chapter.id),
    lockReason: access.chapters.find((row) => row.chapterId === chapter.id)
      ?.reason,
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
      courseInstructorId={course.instructorId}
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
    <AuthenticatedMainLayout learning>
      <Suspense fallback={<Loading />}>
        <LearningPage {...props} />
      </Suspense>
    </AuthenticatedMainLayout>
  );
}
