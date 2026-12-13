import { Suspense } from "react";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { learningServer } from "@/services/learning.server";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { CoursePlayer } from "@/components/courses/course-player";
import Loading from "@/app/loading";
import { MainLayout } from "@/components/layout/main-layout";

export const metadata = { title: "Học khóa học" };
async function LearningPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}) {
  const [{ courseId }, search] = await Promise.all([params, searchParams]);
  const itemId = typeof search.item === "string" ? search.item : undefined;
  // Both requests use the current session. Never render player data before authorization.
  const pending = learningServer
    .getPlayerProgress(courseId, itemId)
    .catch((error: unknown) => ({ error }));
  const user = await requireUser(paths.learn(courseId, itemId), [
    "STUDENT",
    "INSTRUCTOR",
    "ADMIN",
  ]);
  return (
    <MainLayout initialUser={user} learning>
      <Suspense fallback={<Loading />}>
        <LessonContent pending={pending} courseId={courseId} userId={user.id} />
      </Suspense>
    </MainLayout>
  );
}

async function LessonContent({
  pending,
  courseId,
  userId,
}: {
  pending: Promise<
    | Awaited<ReturnType<typeof learningServer.getPlayerProgress>>
    | { error: unknown }
  >;
  courseId: string;
  userId: string;
}) {
  const data = await pending;
  if ("error" in data) {
    const { error } = data;
    if (!(error instanceof ApiClientError)) throw error;
    if (error.code === "ENROLLMENT_REQUIRED") redirect(paths.course(courseId));
    if (error.code === "NOT_FOUND" || error.code === "VALIDATION_ERROR")
      notFound();
    if (error.code !== "CONTENT_VERSION_MISMATCH") throw error;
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
  }
  if (data.userId !== userId || data.courseId !== courseId.toLowerCase())
    throw new Error("Dữ liệu học tập không khớp với phiên hiện tại.");
  const { player, ...progress } = data;
  return (
    <CoursePlayer
      key={`${player.selected?.item.id ?? "empty"}:${progress.updatedAt}:${player.resume?.revision ?? 0}`}
      courseId={courseId}
      progress={progress}
      {...player}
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
