import { Suspense } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import Loading from "@/app/loading";

async function LegacyDiscussions({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  await requireUser(paths.instructorCourses, ["INSTRUCTOR"]);
  const { courseId } = await searchParams;
  return redirect(
    courseId && z.uuid().safeParse(courseId).success
      ? paths.manageCourse(courseId)
      : paths.instructorCourses,
  );
}
export default function Page(props: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <LegacyDiscussions {...props} />
    </Suspense>
  );
}
