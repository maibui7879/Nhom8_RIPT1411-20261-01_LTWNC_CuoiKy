import Link from "next/link";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { dashboardServer } from "@/services/dashboard.server";
import type { LearningDashboardData } from "@/lib/contracts/learning";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { DashboardError } from "../dashboard-states";
import { ProgressWorkspace } from "./progress-workspace";
import "./progress.css";

export const loadProgress = cache(() => dashboardServer.student(true));

export async function PersonalProgress({ viewerId }: { viewerId: string }) {
  let data: LearningDashboardData;
  try {
    data = await loadProgress();
    if (data.courses.some((course) => course.userId !== viewerId)) {
      throw new Error("Unexpected progress owner");
    }
  } catch (error) {
    unstable_rethrow(error);
    return (
      <>
        <ProgressHeading />
        <DashboardError
          status={error instanceof ApiClientError ? error.status : undefined}
          requestId={
            error instanceof ApiClientError ? error.requestId : undefined
          }
        />
      </>
    );
  }
  return (
    <ProgressWorkspace key={viewerId} viewerId={viewerId} initialData={data} />
  );
}

export function ProgressHeading() {
  return (
    <header className="personal-progress-heading">
      <div>
        <Link href={paths.dashboard}>Về tổng quan</Link>
        <h1>Tiến độ học tập</h1>
      </div>
    </header>
  );
}
