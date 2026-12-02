import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { ReportsWorkspace } from "@/features/learning/reports/reports-workspace";

export const metadata = { title: "Báo cáo học tập" };

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string | string[] }>;
}) {
  const user = await requireUser("/dashboard/instructor/reports", [
    "INSTRUCTOR",
  ]);
  const { courseId } = await searchParams;
  const selected =
    typeof courseId === "string" &&
    /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(courseId)
      ? courseId
      : undefined;
  return (
    <ReportsWorkspace
      key={user.id}
      viewerId={user.id}
      initialCourseId={selected}
      now={new Date().toISOString()}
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
