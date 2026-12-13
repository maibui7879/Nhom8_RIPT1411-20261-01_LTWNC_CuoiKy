import { Suspense } from "react";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import {
  loadProgress,
  PersonalProgress,
  ProgressHeading,
} from "@/features/learning/dashboard/progress/progress-page";

export const metadata = { title: "Tiến độ học tập" };

async function ProgressContent() {
  // PersonalProgress handles the cached result or error after session checks.
  void loadProgress().catch(() => {});
  const user = await requireUser(paths.progress, [
    "STUDENT",
    "INSTRUCTOR",
    "ADMIN",
  ]);
  return (
    <div className="dashboard-page">
      <Suspense
        fallback={
          <>
            <ProgressHeading />
            <p role="status">Đang tải tiến độ học tập…</p>
          </>
        }
      >
        <PersonalProgress viewerId={user.id} />
      </Suspense>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang kiểm tra phiên đăng nhập…</p>}>
      <ProgressContent />
    </Suspense>
  );
}
