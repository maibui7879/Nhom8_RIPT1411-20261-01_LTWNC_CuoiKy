import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { dashboardServer } from "@/services/dashboard.server";
import { MyLearning } from "@/components/courses/my-learning";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { ApiClientError } from "@/lib/api-client";
import { DashboardError } from "@/features/learning/dashboard/dashboard-states";

export const metadata = { title: "Khóa học của tôi" };

async function Courses() {
  const [user, dashboard, roster] = await Promise.all([
    requireUser(paths.myLearning, ["STUDENT", "INSTRUCTOR", "ADMIN"]),
    dashboardServer.student().catch((error: unknown) => {
      unstable_rethrow(error);
      return { error };
    }),
    dashboardServer.enrolledCourses().catch((error: unknown) => {
      unstable_rethrow(error);
      return null;
    }),
  ]);
  if (
    "error" in dashboard ||
    dashboard.courses.some((c) => c.userId !== user.id)
  ) {
    const error = "error" in dashboard ? dashboard.error : undefined;
    return (
      <div className="dashboard-page">
        <h1>Khóa học của tôi</h1>
        <DashboardError
          title="Chưa tải được khóa học của bạn"
          status={error instanceof ApiClientError ? error.status : undefined}
          requestId={
            error instanceof ApiClientError ? error.requestId : undefined
          }
        />
      </div>
    );
  }
  // Progress remains authoritative if enrollment metadata is unavailable or changed.
  const items = dashboard.courses.map((course) => {
    const row = roster?.get(course.enrollmentId);
    const details =
      row?.enrollment.userId === user.id &&
      row.enrollment.courseId === course.courseId &&
      row.course.id === course.courseId
        ? row.course
        : null;
    return {
      ...course,
      thumbnailUrl: details?.thumbnailUrl ?? null,
      instructorId: details?.instructorId ?? null,
    };
  });
  return <MyLearning courses={items} />;
}

export default function MyLearningPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải khóa học của bạn…" />}>
      <Courses />
    </Suspense>
  );
}
