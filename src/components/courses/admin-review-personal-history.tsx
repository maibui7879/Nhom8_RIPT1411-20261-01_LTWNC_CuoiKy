import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  XCircle,
} from "lucide-react";
import { courseReviewServer } from "@/services/course-review.server";
import { paths } from "@/route/paths";
import { CourseCover } from "./course-cover";
import { CourseInstructor } from "./course-instructor";

export type ReviewView = "pending" | "approved" | "rejected";
export function reviewListHref(view: ReviewView, page = 1) {
  const query = new URLSearchParams();
  if (view !== "pending") query.set("view", view);
  if (page > 1) query.set("page", String(page));
  return `${paths.courseApprovals}${query.size ? `?${query}` : ""}`;
}

export function AdminReviewNavigation({ view }: { view: ReviewView }) {
  return (
    <nav className="admin-review-navigation" aria-label="Danh sách xét duyệt">
      {(
        [
          ["pending", "Chờ duyệt", ClipboardCheck],
          ["approved", "Đã duyệt", CheckCircle2],
          ["rejected", "Đã từ chối", XCircle],
        ] as const
      ).map(([value, label, Icon]) => (
        <Link
          key={value}
          href={reviewListHref(value)}
          aria-current={view === value ? "page" : undefined}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export async function AdminReviewPersonalHistory({
  view,
  page,
}: {
  view: "approved" | "rejected";
  page: number;
}) {
  const data = await courseReviewServer
    .listMyReviews({
      decision: view === "approved" ? "APPROVE" : "REJECT",
      page,
      limit: 12,
    })
    .catch(() => null);
  const title = view === "approved" ? "Đã duyệt" : "Đã từ chối";
  return (
    <div className="dashboard-page admin-review-page">
      <header className="admin-review-heading">
        <h1>Duyệt khóa học</h1>
        {data && <span>{data.total} lần xét duyệt</span>}
      </header>
      <AdminReviewNavigation view={view} />
      <div className="admin-review-list-heading">
        <h2>{title}</h2>
        <span>Mới nhất trước</span>
      </div>
      {!data ? (
        <section className="admin-review-empty" role="alert">
          <h2>Không tải được lịch sử xét duyệt</h2>
          <Link href={reviewListHref(view, page)}>Thử lại</Link>
        </section>
      ) : !data.items.length ? (
        <section className="admin-review-empty">
          <ClipboardCheck size={28} aria-hidden="true" />
          <h2>
            {data.total
              ? "Trang này không có lịch sử"
              : view === "approved"
                ? "Bạn chưa duyệt khóa học nào"
                : "Bạn chưa từ chối khóa học nào"}
          </h2>
          {page > 1 && <Link href={reviewListHref(view)}>Về trang đầu</Link>}
        </section>
      ) : (
        <ul className="admin-review-queue admin-review-personal-history">
          {data.items.map((entry) => (
            <li key={entry.id}>
              <CourseCover
                src={entry.course?.thumbnailUrl}
                title={entry.course?.title ?? "Khóa học không còn khả dụng"}
              />
              <div className="admin-review-queue-copy">
                <span
                  className={`dashboard-course-status status-${entry.decision === "APPROVE" ? "published" : "rejected"}`}
                >
                  {entry.decision === "APPROVE" ? "Đã duyệt" : "Đã từ chối"}
                </span>
                <h2>{entry.course?.title ?? "Khóa học không còn khả dụng"}</h2>
                {entry.course && (
                  <CourseInstructor instructorId={entry.course.instructorId} />
                )}
                <time dateTime={entry.reviewedAt}>
                  {new Intl.DateTimeFormat("vi-VN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(entry.reviewedAt))}
                </time>
                <span className="admin-review-history-version">
                  Phiên bản xét duyệt {entry.version}
                </span>
                {entry.rejectionReason && (
                  <details className="admin-review-history-reason">
                    <summary>Lý do từ chối</summary>
                    <p>{entry.rejectionReason}</p>
                  </details>
                )}
              </div>
              {entry.course && (
                <Link
                  className="dashboard-text-link"
                  href={paths.reviewCourse(entry.courseId)}
                >
                  Xem khóa học <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && data.total > data.limit && (
        <nav
          className="catalog-pagination"
          aria-label="Phân trang lịch sử xét duyệt"
        >
          {page > 1 ? (
            <Link href={reviewListHref(view, page - 1)}>Trang trước</Link>
          ) : (
            <span />
          )}
          <span>
            Trang {page} / {Math.ceil(data.total / data.limit)}
          </span>
          {page * data.limit < data.total ? (
            <Link href={reviewListHref(view, page + 1)}>Trang sau</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
