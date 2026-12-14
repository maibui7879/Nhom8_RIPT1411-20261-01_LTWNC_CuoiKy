import { Suspense } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ClipboardCheck, ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/require-user";
import { courseReviewServer } from "@/services/course-review.server";
import { paths } from "@/route/paths";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseInstructor } from "@/components/courses/course-instructor";
import Loading from "@/app/loading";
import {
  AdminReviewNavigation,
  AdminReviewPersonalHistory,
} from "@/components/courses/admin-review-personal-history";

export const metadata = { title: "Duyệt khóa học" };
async function Queue({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; view?: string }>;
}) {
  const search = await searchParams;
  const session = requireUser(paths.courseApprovals, ["ADMIN"]);
  const parsed = Number(search.page);
  const page = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
  if (search.view === "approved" || search.view === "rejected") {
    await session;
    return <AdminReviewPersonalHistory view={search.view} page={page} />;
  }
  const [, data] = await Promise.all([
    session,
    courseReviewServer.listQueue({ page, limit: 12 }).catch((error) => {
      unstable_rethrow(error);
      return null;
    }),
  ]);
  return (
    <div className="dashboard-page admin-review-page">
      <header className="admin-review-heading">
        <h1>Duyệt khóa học</h1>
        {data && <span>{data.total} yêu cầu chờ duyệt</span>}
      </header>
      <AdminReviewNavigation view="pending" />
      {!data ? (
        <section className="admin-review-empty" role="alert">
          <h2>Không tải được yêu cầu duyệt</h2>
          <p>Kiểm tra kết nối và tải lại danh sách.</p>
          <Link href={`${paths.courseApprovals}?page=${page}`}>Tải lại</Link>
        </section>
      ) : (
        <>
          <div className="admin-review-list-heading">
            <h2>Khóa học chờ duyệt</h2>
            <span>Yêu cầu cập nhật lâu nhất trước</span>
          </div>
          {!data.items.length ? (
            <section className="admin-review-empty">
              <ClipboardCheck size={28} aria-hidden="true" />
              <h2>
                {data.total
                  ? "Trang này không có yêu cầu"
                  : "Không có khóa học chờ duyệt"}
              </h2>
              {page > 1 && (
                <Link href={paths.courseApprovals}>Về trang đầu</Link>
              )}
            </section>
          ) : (
            <ul className="admin-review-queue">
              {data.items.map((course) => (
                <li key={course.id}>
                  <CourseCover src={course.thumbnailUrl} title={course.title} />
                  <div className="admin-review-queue-copy">
                    <span className="dashboard-course-status status-in_review">
                      Chờ duyệt
                    </span>
                    <h2>
                      <Link
                        prefetch={false}
                        href={paths.reviewCourse(course.id)}
                      >
                        {course.title}
                      </Link>
                    </h2>
                    <CourseInstructor instructorId={course.instructorId} />
                    <time dateTime={course.updatedAt}>
                      Cập nhật:{" "}
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(course.updatedAt))}
                    </time>
                  </div>
                  <Link
                    className="course-action"
                    prefetch={false}
                    href={paths.reviewCourse(course.id)}
                  >
                    Xem xét duyệt <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.total > data.limit && (
            <nav
              className="catalog-pagination"
              aria-label="Phân trang yêu cầu duyệt"
            >
              {page > 1 ? (
                <Link href={`${paths.courseApprovals}?page=${page - 1}`}>
                  Trang trước
                </Link>
              ) : (
                <span />
              )}
              <span>
                Trang {page} / {Math.ceil(data.total / data.limit)}
              </span>
              {page * data.limit < data.total ? (
                <Link href={`${paths.courseApprovals}?page=${page + 1}`}>
                  Trang sau
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
export default function Page(props: {
  searchParams: Promise<{ page?: string; view?: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Queue {...props} />
    </Suspense>
  );
}
