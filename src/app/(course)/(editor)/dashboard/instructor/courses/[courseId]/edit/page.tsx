import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { requireUser } from "@/lib/require-user";
import {
  findOwnedCourse,
  loadCourseAuthoring,
} from "@/services/course-authoring.server";
import { paths } from "@/route/paths";
import { CourseEditor } from "@/components/courses/course-editor";
import Loading from "@/app/loading";
import type { CurriculumSelection } from "@/components/courses/course-curriculum-tree";

export const metadata = { title: "Soạn khóa học" };
function initialSelectionFromQuery(search: {
  editor?: string;
  editorId?: string;
  contentType?: string;
}): CurriculumSelection | undefined {
  const { editor, editorId, contentType } = search;
  if (
    editor === "course" ||
    editor === "review" ||
    editor === "completion" ||
    editor === "new-chapter"
  ) {
    return { type: editor };
  }
  if (!editorId) return undefined;
  if (editor === "new-lesson") return { type: editor, id: editorId };
  if (editor === "new-item") {
    return {
      type: editor,
      id: editorId,
      ...(contentType === "VIDEO" || contentType === "READING"
        ? { contentType }
        : {}),
    };
  }
  if (
    editor === "chapter" ||
    editor === "lesson" ||
    editor === "item" ||
    editor === "chapter-policy" ||
    editor === "chapter-quiz" ||
    editor === "lesson-quiz"
  ) {
    return { type: editor, id: editorId };
  }
  return undefined;
}

async function Editor({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{
    editor?: string;
    editorId?: string;
    contentType?: string;
    quizTab?: string;
    revisionId?: string;
  }>;
}) {
  const { courseId } = await params;
  const search = await searchParams;
  const revisionId = search.revisionId;
  if (revisionId && !/^[0-9a-f-]{36}$/i.test(revisionId)) notFound();
  const user = await requireUser(paths.editCourse(courseId, revisionId), [
    "INSTRUCTOR",
  ]);
  const course = await findOwnedCourse(courseId, user);
  if (!course) notFound();
  const initial = await loadCourseAuthoring(course, revisionId).catch(
    (error) => {
      if (error instanceof ApiClientError && [403, 404].includes(error.status))
        notFound();
      throw error;
    },
  );
  return (
    <CourseEditor
      key={`${initial.revision?.id ?? course.id}:${initial.revision?.status ?? course.status}`}
      initial={initial}
      initialSelection={initialSelectionFromQuery(search)}
      initialQuizTab={search.quizTab}
    />
  );
}
export default function Page(props: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{
    editor?: string;
    editorId?: string;
    contentType?: string;
    quizTab?: string;
    revisionId?: string;
  }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Editor {...props} />
    </Suspense>
  );
}
