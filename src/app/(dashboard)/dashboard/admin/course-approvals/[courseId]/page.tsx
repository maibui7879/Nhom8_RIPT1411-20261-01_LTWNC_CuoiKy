import { Suspense } from "react";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/require-user";
import { ApiClientError } from "@/lib/api-client";
import { courseReviewServer } from "@/services/course-review.server";
import { paths } from "@/route/paths";
import { CourseInstructor } from "@/components/courses/course-instructor";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseContent } from "@/components/courses/course-content";
import { AdminReviewActions } from "@/components/courses/admin-review-actions";
import { AdminReviewOutline } from "@/components/courses/admin-review-outline";
import { AdminReviewChanges } from "@/components/courses/admin-review-changes";
import { AdminReviewCompletionPolicy } from "@/components/courses/admin-review-completion-policy";
import { AdminReviewTabs } from "@/components/courses/admin-review-tabs";
import Loading from "@/app/loading";

export const metadata = { title: "Xét duyệt khóa học" };
type Props = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ revisionId?: string; revisionPage?: string }>;
};
const statuses = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
  REJECTED: "Đã từ chối",
};
async function Detail({ params, searchParams }: Props) {
  const { courseId } = await params;
  const search = await searchParams;
  if (
    !z.uuid().safeParse(courseId).success ||
    (search.revisionId && !z.uuid().safeParse(search.revisionId).success)
  )
    notFound();
  const parsed = Number(search.revisionPage);
  const revisionPage = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
  const session = requireUser(paths.reviewCourse(courseId, search.revisionId), [
    "ADMIN",
  ]);
  const outlineRequest = search.revisionId
    ? courseReviewServer.getRevisionOutline(search.revisionId)
    : courseReviewServer.getOutline(courseId);
  const policyRequest = courseReviewServer
    .getCompletionPolicy(courseId, search.revisionId)
    .catch((error) => {
      unstable_rethrow(error);
      return null;
    });
  const [, result, history, revisions] = await Promise.all([
    session,
    Promise.all([
      outlineRequest,
      courseReviewServer.getCourse(courseId),
      search.revisionId
        ? courseReviewServer.getRevision(search.revisionId)
        : null,
    ])
      .then(([outline, course, revision]) => {
        if (
          course.id !== courseId ||
          outline.courseId !== courseId ||
          (search.revisionId &&
            (revision?.id !== search.revisionId ||
              revision.courseId !== courseId ||
              outline.revisionId !== revision.id))
        )
          return null;
        return { course, revision, outline };
      })
      .catch((error) => {
        unstable_rethrow(error);
        if (error instanceof ApiClientError && error.status === 404)
          return "missing" as const;
        return null;
      }),
    courseReviewServer
      .listHistory(courseId, { page: 1, limit: 10 })
      .catch(() => null),
    courseReviewServer
      .listRevisions(courseId, { page: revisionPage, limit: 10 })
      .catch(() => null),
    Promise.all([session, outlineRequest])
      .then(([, outline]) => {
        if (
          outline.courseId === courseId &&
          (!search.revisionId || outline.revisionId === search.revisionId)
        )
          courseReviewServer.preloadQuizzes(outline);
      })
      .catch(unstable_rethrow),
  ]);
  if (result === "missing") notFound();
  if (!result)
    return (
      <div className="dashboard-page admin-review-page">
        <Link href={paths.courseApprovals}>← Yêu cầu duyệt</Link>
        <section className="admin-review-empty" role="alert">
          <h1>Không tải được nội dung gửi duyệt</h1>
          <p>Không thể đưa ra quyết định khi chưa tải được đúng giáo trình.</p>
          <Link href={paths.reviewCourse(courseId, search.revisionId)}>
            Tải lại
          </Link>
        </section>
      </div>
    );
  const { course, revision, outline } = result;
  const revisionHref = (page: number) =>
    `${paths.reviewCourse(courseId, revision?.id)}${revision ? "&" : "?"}revisionPage=${page}`;
  return (
    <div className="dashboard-page admin-review-page admin-review-detail">
      <Link href={paths.courseApprovals} className="dashboard-text-link">
        ← Yêu cầu duyệt khóa học
      </Link>
      <header className="admin-review-heading">
        <CourseCover src={course.thumbnailUrl} title={course.title} />
        <div className="admin-review-title">
          <h1>{course.title}</h1>
          <CourseInstructor instructorId={course.instructorId} />
        </div>
        <span
          className={`dashboard-course-status status-${(revision?.status ?? course.status).toLowerCase()}`}
        >
          {revision ? "Bản sửa · " : ""}
          {statuses[revision?.status ?? course.status]}
        </span>
      </header>
      {revision && (
        <p className="admin-review-notice">
          Đang xét duyệt revision tạo ngày{" "}
          {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(
            new Date(revision.createdAt),
          )}
          , từ phiên bản nội dung {revision.baseContentVersion}. Đây là giáo
          trình của bản sửa, không phải bản đã xuất bản.
        </p>
      )}
      <div className="admin-review-detail-grid">
        <div className="admin-review-detail-main">
          <AdminReviewTabs
            key={revision?.id ?? course.id}
            information={
              <section
                id="review-information"
                className="admin-review-metadata"
              >
                <h2>Thông tin khóa học</h2>
                {course.subtitle && <p>{course.subtitle}</p>}
                <CourseContent
                  body={course.description}
                  format={course.descriptionFormat}
                />
                <dl>
                  {!!course.category?.length && (
                    <div>
                      <dt>Phân loại</dt>
                      <dd>{course.category.join(" · ")}</dd>
                    </div>
                  )}
                  {course.language && (
                    <div>
                      <dt>Ngôn ngữ</dt>
                      <dd>
                        {(
                          {
                            vi: "Tiếng Việt",
                            en: "Tiếng Anh",
                            "vi-VN": "Tiếng Việt",
                            "en-US": "Tiếng Anh",
                          } as Record<string, string>
                        )[course.language] ?? course.language}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Phiên bản nội dung</dt>
                    <dd>
                      {revision?.contentVersion ??
                        (revision
                          ? `Bản sửa từ v${revision.baseContentVersion}`
                          : course.contentVersion)}
                    </dd>
                  </div>
                </dl>
                <div className="admin-review-learning-info">
                  {[
                    ["Mục tiêu học tập", course.learningOutcomes],
                    ["Yêu cầu đầu vào", course.prerequisites],
                    ["Đối tượng học", course.targetAudience],
                  ].map(([title, values]) =>
                    Array.isArray(values) && values.length ? (
                      <div key={String(title)}>
                        <h3>{String(title)}</h3>
                        <ul>
                          {values.map((text, index) => (
                            <li key={index}>{text}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null,
                  )}
                </div>
              </section>
            }
            curriculum={
              <>
                {revision && (
                  <Suspense
                    fallback={<p role="status">Đang tải danh sách thay đổi…</p>}
                  >
                    <AdminReviewChanges revision={revision} />
                  </Suspense>
                )}
                <Suspense
                  fallback={<p role="status">Đang tải điều kiện hoàn thành…</p>}
                >
                  <AdminReviewCompletionPolicy
                    outline={outline}
                    policyRequest={policyRequest}
                  />
                </Suspense>
                <AdminReviewOutline outline={outline} />
              </>
            }
            history={
              <section id="review-history" className="admin-review-history">
                <h2>Lịch sử duyệt khóa học</h2>
                {history ? (
                  history.items.length ? (
                    <>
                      <ol>
                        {history.items.map((entry) => (
                          <li key={entry.id}>
                            <strong>
                              {entry.decision === "APPROVE"
                                ? "Đã duyệt"
                                : "Đã từ chối"}
                            </strong>
                            <time dateTime={entry.reviewedAt}>
                              {new Intl.DateTimeFormat("vi-VN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(entry.reviewedAt))}
                            </time>
                            {entry.rejectionReason && (
                              <p>{entry.rejectionReason}</p>
                            )}
                          </li>
                        ))}
                      </ol>
                      {history.total > history.limit && (
                        <p>
                          Hiển thị {history.items.length}/{history.total} lần
                          xét duyệt gần nhất.
                        </p>
                      )}
                    </>
                  ) : (
                    <p>Chưa có lần xét duyệt trước.</p>
                  )
                ) : (
                  <p role="status">Không tải được lịch sử xét duyệt.</p>
                )}
              </section>
            }
          />
        </div>
        <aside className="admin-review-detail-side">
          <AdminReviewActions
            key={`${revision?.id ?? course.id}:${revision?.version ?? course.version}`}
            courseId={courseId}
            revisionId={revision?.id}
            version={revision?.version ?? course.version}
            status={revision?.status ?? course.status}
          />
          <section className="admin-review-revisions">
            <h2>Bản sửa giáo trình</h2>
            {revisions ? (
              <>
                {revision && (
                  <Link href={paths.reviewCourse(courseId)}>
                    Xem khóa học hiện tại
                  </Link>
                )}
                {!revisions.items.length && <p>Chưa có bản sửa.</p>}
                <ul>
                  {revisions.items.map((entry) => (
                    <li key={entry.id}>
                      <Link
                        href={paths.reviewCourse(courseId, entry.id)}
                        aria-current={
                          revision?.id === entry.id ? "page" : undefined
                        }
                      >
                        {statuses[entry.status]} ·{" "}
                        {new Intl.DateTimeFormat("vi-VN", {
                          dateStyle: "short",
                        }).format(new Date(entry.createdAt))}
                      </Link>
                    </li>
                  ))}
                </ul>
                {revisions.total > revisions.limit && (
                  <nav aria-label="Phân trang bản sửa">
                    {revisionPage > 1 && (
                      <Link href={revisionHref(revisionPage - 1)}>Trước</Link>
                    )}
                    <span>
                      {revisionPage}/
                      {Math.ceil(revisions.total / revisions.limit)}
                    </span>
                    {revisionPage * revisions.limit < revisions.total && (
                      <Link href={revisionHref(revisionPage + 1)}>Sau</Link>
                    )}
                  </nav>
                )}
              </>
            ) : (
              <p>Không tải được danh sách bản sửa.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail {...props} />
    </Suspense>
  );
}
