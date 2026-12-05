import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { paths } from "@/route/paths";
import { DashboardRefresh } from "./dashboard-refresh";
import "./dashboard.css";

export function DashboardLoading() {
  return (
    <div
      className="learning-dashboard-dashboard"
      role="status"
      aria-label="Đang tải Dashboard học viên"
    >
      <span className="sr-only">Đang tải tiến độ học tập…</span>
      <div className="learning-dashboard-stats" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="learning-dashboard-stat">
            <div className="learning-dashboard-skeletonLabel" />
            <div className="learning-dashboard-skeletonValue" />
          </div>
        ))}
      </div>
      <div className="learning-dashboard-columns" aria-hidden="true">
        <div className="learning-dashboard-main">
          <h2 className="learning-dashboard-sectionTitle">Tiếp tục học tập</h2>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="learning-dashboard-skeletonCard" />
          ))}
        </div>
        <div className="learning-dashboard-panel">
          <h2>Kết quả quiz gần đây</h2>
          <div className="learning-dashboard-skeletonCard" />
        </div>
      </div>
    </div>
  );
}

export function DashboardError({
  status,
  requestId,
  title = "Chưa tải được tiến độ học tập",
}: {
  status?: number;
  requestId?: string;
  title?: string;
}) {
  const expired = status === 401;
  return (
    <section
      className={`${"learning-dashboard-panel"} ${"learning-dashboard-error"}`}
      role="alert"
    >
      <CircleAlert size={20} aria-hidden="true" />
      <h2>
        {expired
          ? "Phiên đăng nhập đã hết hạn"
          : status === 403
            ? "Không thể xem tiến độ của tài khoản này"
            : title}
      </h2>
      <p>
        {expired
          ? "Đăng nhập lại để tiếp tục xem Dashboard."
          : "Dữ liệu tiến độ hiện chưa tải được. Vui lòng thử lại."}
      </p>
      {requestId && (
        <p className="learning-dashboard-requestId">Mã hỗ trợ: {requestId}</p>
      )}
      {expired ? (
        <Link
          className="learning-dashboard-textAction"
          href={`${paths.login}?next=${encodeURIComponent(paths.dashboard)}`}
        >
          Đăng nhập lại
        </Link>
      ) : (
        <DashboardRefresh
          label="Thử lại"
          refreshVersion={new Date().toISOString()}
          refreshFailed
        />
      )}
    </section>
  );
}
