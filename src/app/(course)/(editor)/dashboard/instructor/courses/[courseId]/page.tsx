import { VerifiedSession } from "@/components/auth/verified-session";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/loading";
import { CoursePlayer } from "@/components/courses/course-player";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { ApiClientError } from "@/lib/api-client";
import { getInstructorCourse } from "@/services/course-authoring.server";
import { learningServer } from "@/services/learning.server";

export const metadata = { title: "Quản lý khóa học" };

async function Management({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const { courseId } = await params;
  const query = await searchParams;
  const itemId = typeof query.item === "string" ? query.item : undefined;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound();
  const session = requireUser(paths.manageCourse(courseId, itemId), [
    "INSTRUCTOR",
  ]);
  // Both endpoints enforce access. Use the current outline, never a draft revision.
  const [user, course, outline] = await Promise.all([
    session,
    getInstructorCourse(courseId),
    learningServer.getCourseOutline(courseId),
  ]).catch(async (error) => {
    await session;
    if (error instanceof ApiClientError && [403, 404].includes(error.status))
      notFound();
    throw error;
  });
  if (
    user.status === "INACTIVE" ||
    course.id !== courseId ||
    course.instructorId !== user.id
  )
    notFound();
  const entries = outline.chapters.flatMap((chapter) =>
    chapter.lessons.flatMap((lesson) =>
      lesson.items.map((item) => ({
        item,
        lessonTitle: lesson.title,
        chapterTitle: chapter.title,
      })),
    ),
  );
  const selected = itemId
    ? entries.find((entry) => entry.item.id === itemId)
    : entries[0];
  if (itemId && !selected) notFound();
  return (
    <>
      <VerifiedSession user={user} />
      <CoursePlayer
        key={`${course.id}:${selected?.item.id ?? "empty"}`}
        courseId={course.id}
        courseInstructorId={course.instructorId}
        title={course.title}
        chapters={outline.chapters.map((chapter) => ({
          id: chapter.id,
          title: chapter.title,
          locked: false,
          completed: false,
          lessons: chapter.lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            items: lesson.items,
          })),
        }))}
        selected={selected ?? null}
        progress={null}
        lessonProgress={null}
        resume={null}
        locked={false}
        instructor
      />
    </>
  );
}

export default function Page(props: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Management {...props} />
    </Suspense>
  );
}
