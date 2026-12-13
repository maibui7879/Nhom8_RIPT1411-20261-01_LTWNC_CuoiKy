import { Suspense } from "react";
import { connection } from "next/server";
import { requireUser } from "@/lib/require-user";
import { ReportsWorkspace } from "@/features/learning/reports/reports-workspace";

import {
  prepareReports,
  prefetchPublishedCourses,
  prefetchReportOverview,
} from "@/features/learning/reports/reports.server";

export const metadata = { title: "Báo cáo học tập" };

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string | string[] }>;
}) {
  await connection();
  const { courseId } = await searchParams;
  const selected =
    typeof courseId === "string" &&
    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(courseId)
      ? courseId
      : undefined;
  const now = new Date().toISOString();
  const prefetched = selected
    ? prefetchReportOverview(selected, now)
    : undefined;
  const courses = prefetchPublishedCourses();
  const user = await requireUser("/dashboard/instructor/reports", [
    "INSTRUCTOR",
  ]);
  const initialState = await prepareReports(
    user.id,
    selected,
    now,
    prefetched,
    courses,
  );
  return (
    <ReportsWorkspace
      key={user.id}
      viewerId={user.id}
      initialCourseId={selected}
      now={now}
      initialState={initialState}
    />
  );
}

export default function ReportsPage(props: {
  searchParams: Promise<{ courseId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p>Đang tải báo cáo học tập…</p>}>
      <ReportsContent {...props} />
    </Suspense>
  );
}
