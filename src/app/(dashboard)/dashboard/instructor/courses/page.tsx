import { InstructorCourseFilters } from "@/components/courses/instructor-course-filters";
import { Suspense } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import {
  Plus,
  BookOpen,
  AlertCircle,
  Eye,
  Pencil,
  LockKeyhole,
} from "lucide-react";
import { requireUser } from "@/lib/require-user";
import { CourseCover } from "@/components/courses/course-cover";
import {
  InstructorCourseActions,
  InstructorListRefresh,
} from "@/components/courses/instructor-course-actions";
import { loadInstructorCourses } from "@/services/instructor-courses.server";
import {
  instructorStatuses as statuses,
  instructorQuery,
  instructorHref,
} from "@/features/courses/instructor-query";
import { paths } from "@/route/paths";
import Loading from "@/app/loading";
import type { CatalogSearchParams } from "@/features/courses/catalog-query";

// Keep this concrete route beside the dashboard catch-all, not in another route group.
export const metadata = { title: "Quản lý khóa học" };

async function CourseList({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const query = instructorQuery(params);
  const [, data] = await Promise.all([
    requireUser(paths.instructorCourses, ["INSTRUCTOR"]),
    loadInstructorCourses(query).catch((error) => {
      unstable_rethrow(error);
      return null;
    }),
  ]);
  if (!data) {
    return (
      <div className="course-management">
        <header className="course-management-heading">
          <h1>Quản lý khóa học</h1>
        </header>
        <section className="course-list-empty">
          <AlertCircle size={28} aria-hidden="true" />
          <h2>Không tải được danh sách khóa học</h2>
          <p role="alert">
            Vui lòng thử lại. Các khóa học của bạn chưa bị thay đổi.
          </p>
          <InstructorListRefresh />
        </section>
      </div>
    );
  }
  const { counts, courseCount } = data;
  const pages = Math.max(1, Math.ceil(data.total / data.limit));
  const filtered = !!(query.search || query.status);
  const outOfRange = !data.items.length && data.total > 0;
  const href = (status = query.status, page = 1) =>
    instructorHref(query, status, page);
  const allHref = instructorHref({ ...query, status: undefined });
  const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
  return (
    <div className="course-management">
      <header className="course-management-heading">
        <h1>Quản lý khóa học</h1>
        <Link href={paths.newCourse} className="course-action">
          <Plus size={17} aria-hidden="true" />
          Tạo khóa học
        </Link>
      </header>
      {typeof params.created === "string" &&
        data.items.some(({ course }) => course.id === params.created) && (
          <p role="status" className="course-success">
            Đã tạo khóa học nháp.
          </p>
        )}
      <nav aria-label="Trạng thái khóa học" className="course-status-tabs">
        <Link href={allHref} aria-current={!query.status ? "page" : undefined}>
          Tất cả<span>{courseCount}</span>
        </Link>
        {Object.entries(statuses).map(([key, label]) => (
          <Link
            key={key}
            href={href(key as keyof typeof statuses)}
            aria-current={query.status === key ? "page" : undefined}
          >
            {label}
            <span>{counts[key as keyof typeof statuses]}</span>
          </Link>
        ))}
      </nav>
      <InstructorCourseFilters
        search={query.search ?? ""}
        order={`${query.sort}:${query.direction}`}
      />
      <div className="instructor-results">
        <p className="course-total" role="status">
          {data.total}{" "}
          {query.search
            ? `kết quả cho “${query.search}”`
            : query.status && query.status !== "PUBLISHED"
              ? "khóa học và bản cập nhật"
              : "khóa học"}
          {data.items.length > 0 &&
            ` · Hiển thị ${(data.page - 1) * data.limit + 1}–${Math.min(data.page * data.limit, data.total)}`}
        </p>
        {filtered && <Link href={paths.instructorCourses}>Xóa bộ lọc</Link>}
      </div>
      {data.items.length ? (
        <ul className="course-management-grid">
          {data.items.map(({ course, revision, activeRevision }) => {
            const suspended = course.moderationStatus === "SUSPENDED";
            const status = revision?.status ?? course.status;
            const entryId = revision?.id ?? course.id;
            const entryHref = revision
              ? paths.editCourse(course.id, revision.id)
              : paths.manageCourse(course.id);
            return (
              <li key={entryId}>
                <article aria-labelledby={`course-title-${entryId}`}>
                  <div className="course-management-cover">
                    <CourseCover
                      src={course.thumbnailUrl}
                      title={course.title}
                    />
                  </div>
                  <div className="course-management-copy">
                    {suspended && (
                      <span className="instructor-suspended">
                        <AlertCircle size={15} aria-hidden="true" />
                        Đang tạm ngưng
                      </span>
                    )}
                    {!!course.category?.length && (
                      <p className="instructor-categories">
                        {course.category.join(" · ")}
                      </p>
                    )}
                    <div className="instructor-card-title">
                      <h2 id={`course-title-${entryId}`}>
                        <Link href={entryHref}>{course.title}</Link>
                      </h2>
                      <span
                        className={`dashboard-course-status status-${status.toLowerCase()}`}
                      >
                        {statuses[status]}
                      </span>
                    </div>
                    {revision ? (
                      <p className="instructor-status-note">
                        Bản cập nhật từ v{revision.baseContentVersion}
                      </p>
                    ) : course.status === "PUBLISHED" ? (
                      <p className="instructor-status-note">
                        Phiên bản v{course.contentVersion}
                      </p>
                    ) : null}
                    {activeRevision && (
                      <Link
                        className="dashboard-text-link"
                        href={paths.editCourse(course.id, activeRevision.id)}
                      >
                        Bản cập nhật · {statuses[activeRevision.status]}
                      </Link>
                    )}
                    {(course.subtitle || course.description) && (
                      <p>
                        {course.subtitle ||
                          course.description
                            .replace(/<[^>]*>/g, " ")
                            .replace(/\s+/g, " ")
                            .trim()}
                      </p>
                    )}
                    <time
                      dateTime={
                        revision?.submittedAt ??
                        revision?.createdAt ??
                        course.updatedAt
                      }
                    >
                      {revision?.submittedAt
                        ? "Đã gửi"
                        : revision
                          ? "Đã tạo"
                          : "Cập nhật"}{" "}
                      {date.format(
                        new Date(
                          revision?.submittedAt ??
                            revision?.createdAt ??
                            course.updatedAt,
                        ),
                      )}
                    </time>
                    {suspended && (
                      <p className="instructor-status-note">
                        Không hiển thị công khai và không nhận nhập học mới.
                      </p>
                    )}
                    {status === "IN_REVIEW" && (
                      <p className="instructor-status-note">
                        <LockKeyhole size={13} aria-hidden="true" />
                        Tạm khóa chỉnh sửa trong khi chờ duyệt.
                      </p>
                    )}
                    {revision?.rejectionReason && (
                      <p className="instructor-status-note">
                        {revision.rejectionReason}
                      </p>
                    )}
                  </div>
                  <div className="instructor-card-footer">
                    <div className="instructor-course-links">
                      <Link
                        href={paths.manageCourse(course.id)}
                        className="instructor-secondary-action"
                      >
                        <Eye size={16} aria-hidden="true" />
                        Quản lý
                      </Link>
                      {revision ? (
                        <Link
                          href={entryHref}
                          className="instructor-secondary-action"
                        >
                          <Eye size={16} aria-hidden="true" />
                          {revision.status === "IN_REVIEW"
                            ? "Xem bản đã gửi"
                            : "Mở bản cập nhật"}
                        </Link>
                      ) : (
                        status !== "IN_REVIEW" && (
                          <Link
                            href={paths.editCourse(course.id)}
                            className="instructor-secondary-action"
                          >
                            <Pencil size={16} aria-hidden="true" />
                            Sửa
                          </Link>
                        )
                      )}
                    </div>
                    {!revision && (
                      <InstructorCourseActions
                        key={`${course.id}-${course.version}`}
                        course={{
                          id: course.id,
                          title: course.title,
                          status: course.status,
                          moderationStatus: course.moderationStatus,
                          version: course.version,
                        }}
                      />
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      ) : (
        <section className="course-list-empty">
          <BookOpen size={30} aria-hidden="true" />
          <h2>
            {outOfRange
              ? "Trang này không có khóa học"
              : filtered
                ? "Không có khóa học phù hợp"
                : "Bạn chưa có khóa học"}
          </h2>
          {outOfRange ? (
            <Link href={href()}>Về trang đầu</Link>
          ) : filtered ? (
            <Link href={paths.instructorCourses}>Xóa bộ lọc</Link>
          ) : (
            <Link href={paths.newCourse} className="course-action">
              Tạo khóa học
            </Link>
          )}
        </section>
      )}
      {pages > 1 && (
        <nav className="catalog-pagination" aria-label="Phân trang khóa học">
          {data.page > 1 ? (
            <Link href={href(query.status, Math.min(data.page - 1, pages))}>
              ← Trang trước
            </Link>
          ) : (
            <span />
          )}
          <span>
            Trang {data.page} / {pages}
          </span>
          {data.page < pages ? (
            <Link href={href(query.status, data.page + 1)}>Trang sau →</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
export default function InstructorCoursesPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <CourseList searchParams={searchParams} />
    </Suspense>
  );
}
