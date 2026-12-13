import type { ReactNode } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { loadStudentDashboard } from "./dashboard.server";
import { DashboardStats } from "./dashboard-stats";
import { DashboardHeader } from "./dashboard-header";
import { DashboardCourseList } from "./dashboard-course-list";
import { DashboardActivity } from "./dashboard-activity";
import { DashboardRefresh } from "./dashboard-refresh";
import { DashboardError } from "./dashboard-states";
import { DashboardRecommendations } from "./recommendations/dashboard-recommendations";
import type { StudentDashboardData } from "./dashboard.types";
import "./dashboard.css";

export async function StudentDashboard({
  catalog,
  displayName,
}: {
  catalog?: ReactNode;
  displayName?: string;
}) {
  let data: StudentDashboardData;
  try {
    data = await loadStudentDashboard();
  } catch (error) {
    unstable_rethrow(error);
    return (
      <div className="learning-dashboard-dashboard">
        <DashboardHeader displayName={displayName} />
        <DashboardError
          status={error instanceof ApiClientError ? error.status : undefined}
          requestId={
            error instanceof ApiClientError ? error.requestId : undefined
          }
        />
        {catalog}
      </div>
    );
  }
  const allCompleted =
    data.dashboard.courses.length > 0 && data.remainingCount === 0;
  const EmptyIcon = allCompleted ? CheckCircle2 : BookOpen;
  const refreshVersion = new Date().toISOString();
  return (
    <div className="learning-dashboard-dashboard">
      <DashboardHeader displayName={displayName} data={data} />
      <DashboardStats data={data.dashboard} />
      <div className="learning-dashboard-columns">
        <section
          className="learning-dashboard-continue"
          id="learning-continue"
          aria-labelledby="learning-continue-title"
        >
          <div className="learning-dashboard-sectionHeading">
            <h2 id="learning-continue-title">
              Tiếp tục học tập <span>{data.remainingCount} khóa</span>
            </h2>
            <div className="learning-dashboard-sectionActions">
              <Link
                className="learning-dashboard-textAction"
                href={paths.progress}
                prefetch={false}
              >
                Xem tất cả tiến độ <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <DashboardRefresh refreshVersion={refreshVersion} />
            </div>
          </div>
          {data.continuing.length ? (
            <>
              <DashboardCourseList
                key={refreshVersion}
                courses={data.continuing}
              />
              {data.remainingCount > data.continuing.length && (
                <p className="learning-dashboard-listNote">
                  Hiển thị {data.continuing.length} khóa có hoạt động gần nhất
                  trong {data.remainingCount} khóa còn bước học tiếp theo.
                </p>
              )}
            </>
          ) : (
            <div className="learning-dashboard-empty">
              <EmptyIcon size={28} strokeWidth={1.5} aria-hidden="true" />
              <h3>
                {allCompleted
                  ? "Đã hoàn thành các khóa đang theo học"
                  : "Bạn chưa có khóa học đang học"}
              </h3>
              <p>
                {allCompleted
                  ? "Bạn có thể xem lại nội dung đã học hoặc chọn một khóa học mới."
                  : "Nhập học một khóa học để lưu tiến độ và tiếp tục học tại đây."}
              </p>
              <Link
                className="learning-dashboard-textAction"
                href={paths.courses}
              >
                Khám phá khóa học
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
        <DashboardRecommendations
          key={data.dashboard.courses[0]?.userId ?? "no-courses"}
          viewerId={data.dashboard.courses[0]?.userId ?? "no-courses"}
          courses={data.dashboard.courses.map(
            ({ courseId, title, contentVersion }) => ({
              courseId,
              title,
              contentVersion,
            }),
          )}
          refreshVersion={refreshVersion}
        />
        <DashboardActivity data={data} />
        {catalog && <div className="learning-dashboard-catalog">{catalog}</div>}
      </div>
    </div>
  );
}
