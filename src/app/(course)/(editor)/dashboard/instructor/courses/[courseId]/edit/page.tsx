import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import {
  findOwnedCourse,
  loadCourseAuthoring,
} from "@/services/course-authoring.server";
import { paths } from "@/route/paths";
import { CourseEditor } from "@/components/courses/course-editor";
import Loading from "@/app/loading";

export const metadata = { title: "Soạn khóa học" };
async function Editor({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser(paths.editCourse(courseId), ["INSTRUCTOR"]);
  const course = await findOwnedCourse(courseId, user);
  if (!course) notFound();
  return <CourseEditor initial={await loadCourseAuthoring(course)} />;
}
export default function Page(props: { params: Promise<{ courseId: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <Editor {...props} />
    </Suspense>
  );
}
