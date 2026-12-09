import { Suspense } from "react";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import Loading from "@/app/loading";
import {
  findOwnedCourse,
  listOwnedRevisions,
} from "@/services/course-authoring.server";
import { requireUser } from "@/lib/require-user";
import { instructorStatuses } from "@/features/courses/instructor-query";
import { paths } from "@/route/paths";

export const metadata = { title: "Lịch sử bản cập nhật" };

type Props = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ page?: string }>;
};

async function Updates({ params, searchParams }: Props) {
  const { courseId } = await params;
  const href = paths.courseUpdates(courseId);
  const user = await requireUser(href, ["INSTRUCTOR"]);
  const course = await findOwnedCourse(courseId, user);
  if (!course) notFound();

  const requested = Number((await searchParams).page ?? 1);
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= 100000
      ? requested
      : 1;
  const revisions = await listOwnedRevisions(courseId, page).catch((error) => {
    unstable_rethrow(error);
    return null;
  });
  const date = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const pages = Math.max(
    1,
    Math.ceil((revisions?.total ?? 0) / (revisions?.limit ?? 15)),
  );
  return (
    <main className="course-management">
      <Link href={paths.manageCourse(courseId)} className="dashboard-text-link">
        ← Quản lý khóa học
      </Link>
      <header className="course-management-heading">
        <div>
          <h1>Lịch sử bản cập nhật</h1>
          <p>{course.title}</p>
        </div>
      </header>
      {course.status === "PUBLISHED" && (
        <p>Phiên bản đang xuất bản: v{course.contentVersion}</p>
      )}
      {!revisions ? (
        <p role="alert">
          Không tải được lịch sử bản cập nhật.{" "}
          <Link href={`${href}?page=${page}`}>Thử lại</Link>
        </p>
      ) : revisions.items.length ? (
        <div className="admin-review-history">
          <ol>
            {revisions.items.map((revision) => {
              const timestamp =
                revision.publishedAt ??
                revision.submittedAt ??
                revision.createdAt;
              return (
                <li key={revision.id}>
                  <Link
                    href={paths.editCourse(courseId, revision.id)}
                    className="dashboard-text-link"
                  >
                    {revision.contentVersion
                      ? `Phiên bản v${revision.contentVersion}`
                      : `Bản cập nhật từ v${revision.baseContentVersion}`}
                  </Link>
                  {" · "}
                  {instructorStatuses[revision.status]}
                  <time dateTime={timestamp}>
                    {revision.publishedAt
                      ? "Xuất bản"
                      : revision.submittedAt
                        ? "Đã gửi"
                        : "Đã tạo"}{" "}
                    {date.format(new Date(timestamp))}
                  </time>
                  {revision.rejectionReason && (
                    <p>Lý do từ chối: {revision.rejectionReason}</p>
                  )}
                  {revision.patchNote && (
                    <details className="course-patch-notices">
                      <summary>Nội dung cập nhật</summary>
                      <p className="patch-notice-message">
                        {revision.patchNote}
                      </p>
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <p>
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
    </main>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Updates {...props} />
    </Suspense>
  );
}
