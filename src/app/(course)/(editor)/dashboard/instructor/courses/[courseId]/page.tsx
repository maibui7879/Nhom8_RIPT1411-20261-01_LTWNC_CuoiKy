import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/loading";
import { CoursePlayer } from "@/components/courses/course-player";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { findOwnedCourse } from "@/services/course-authoring.server";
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
  const user = await requireUser(paths.manageCourse(courseId, itemId), [
    "INSTRUCTOR",
  ]);
  const course = await findOwnedCourse(courseId, user);
  if (!course) notFound();
  // Read the actual course outline, not an automatically selected draft revision.
  // Ownership is verified above and again by the outline endpoint on the backend.
  const outline = await learningServer.getCourseOutline(course.id);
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
