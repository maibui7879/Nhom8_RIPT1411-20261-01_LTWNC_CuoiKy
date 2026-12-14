import { Suspense } from "react";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import {
  getInstructorCourse,
  listOwnedRevisions,
} from "@/services/course-authoring.server";
import { ApiClientError } from "@/lib/api-client";
import { requireUser } from "@/lib/require-user";
import { instructorStatuses } from "@/features/courses/instructor-query";
import { paths } from "@/route/paths";

export const metadata = { title: "Lịch sử bản cập nhật" };

type Props = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ page?: string }>;
};

async function Updates({ params, searchParams }: Props) {
  const [{ courseId }, query] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound();
  const href = paths.courseUpdates(courseId);
  const requested = Number(query.page ?? 1);
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= 100000
      ? requested
      : 1;
  const session = requireUser(href, ["INSTRUCTOR"]);
  const [user, course, revisions] = await Promise.all([
    session,
    getInstructorCourse(courseId),
    listOwnedRevisions(courseId, page).catch((error) => {
      unstable_rethrow(error);
      return null;
    }),
  ]).catch(async (error) => {
    await session;
    if (error instanceof ApiClientError && [403, 404].includes(error.status))
      notFound();
    throw error;
  });
  if (
    user.status === "INACTIVE" ||
    course.id !== courseId ||
    course.instructorId !== user.id
  )
    notFound();
  const date = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const pages = Math.max(
    1,
    Math.ceil((revisions?.total ?? 0) / (revisions?.limit ?? 15)),
  );
  return (
    <div className="course-management course-update-history">
      <Link href={paths.manageCourse(courseId)} className="dashboard-text-link">
        ← Quản lý khóa học
      </Link>
      <header className="course-management-heading">
        <div>
          <h1>Lịch sử bản cập nhật</h1>
          <p>{course.title}</p>
        </div>
        {course.status === "PUBLISHED" && (
          <span className="dashboard-course-status status-published">
            Đang xuất bản · v{course.contentVersion}
          </span>
        )}
      </header>
      {!revisions ? (
        <p className="course-update-state" role="alert">
          Không tải được lịch sử bản cập nhật.{" "}
          <Link href={`${href}?page=${page}`}>Thử lại</Link>
        </p>
      ) : revisions.items.length ? (
        <ol className="course-update-list">
          {revisions.items.map((revision) => {
            const timestamp =
              revision.publishedAt ??
              revision.submittedAt ??
              revision.createdAt;
            return (
              <li key={revision.id}>
                <div className="course-update-row">
                  <div className="course-update-detail">
                    <div className="course-update-title">
                      <h2>
                        {revision.contentVersion
                          ? `Phiên bản v${revision.contentVersion}`
                          : `Bản cập nhật từ v${revision.baseContentVersion}`}
                      </h2>
                      <span
                        className={`dashboard-course-status status-${revision.status.toLowerCase()}`}
                      >
                        {instructorStatuses[revision.status]}
                      </span>
                    </div>
                    <time dateTime={timestamp}>
                      {revision.publishedAt
                        ? "Xuất bản"
                        : revision.submittedAt
                          ? "Đã gửi"
                          : "Đã tạo"}{" "}
                      {date.format(new Date(timestamp))}
                    </time>
                  </div>
                  <Link
                    href={paths.editCourse(courseId, revision.id)}
                    prefetch={false}
                    className="instructor-secondary-action"
                  >
                    {revision.status === "IN_REVIEW"
                      ? "Xem bản đã gửi"
                      : "Mở bản cập nhật"}
                  </Link>
                </div>
                {revision.rejectionReason && (
                  <p>Lý do từ chối: {revision.rejectionReason}</p>
                )}
                {revision.patchNote && (
                  <details className="course-patch-notices">
                    <summary>Nội dung cập nhật</summary>
                    <p className="patch-notice-message">{revision.patchNote}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="course-update-state">
          {page > 1
            ? "Trang này không có bản cập nhật."
            : "Chưa có bản cập nhật."}
        </p>
      )}
      {revisions && (pages > 1 || page > 1) && (
        <nav
          className="catalog-pagination"
          aria-label="Phân trang bản cập nhật"
        >
          {page > 1 ? (
            <Link href={`${href}?page=${Math.min(page - 1, pages)}`}>
              ← Trang trước
            </Link>
          ) : (
            <span />
          )}
          <span>
            Trang {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={`${href}?page=${page + 1}`}>Trang sau →</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Updates {...props} />
    </Suspense>
  );
}
