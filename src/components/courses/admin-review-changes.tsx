import { unstable_rethrow } from "next/navigation";
import type { CourseRevisionData } from "@/lib/contracts/course";
import { courseReviewServer } from "@/services/course-review.server";

export async function AdminReviewChanges({
  revision,
}: {
  revision: CourseRevisionData;
}) {
  const preview = await courseReviewServer
    .previewRevisionChanges(revision.id)
    .catch((error) => {
      unstable_rethrow(error);
      return null;
    });
  return (
    <section
      className="admin-review-metadata admin-review-changes"
      aria-labelledby="review-changes-title"
    >
      <h2 id="review-changes-title">Thay đổi trong bản sửa</h2>
      <p>So với phiên bản nội dung v{revision.baseContentVersion}.</p>
      {!preview ? (
        <p role="status">Không tải được danh sách thay đổi.</p>
      ) : preview.revisionVersion !== revision.version ? (
        <p role="status">
          Bản sửa vừa thay đổi. Tải lại trang để xem đúng phiên bản.
        </p>
      ) : preview.changes.length || preview.policyChanges.length ? (
        <ul>
          {preview.changes.map(
            ({ entityId, entityType, changeType, summary }) => (
              <li key={`${entityType}:${entityId}`}>
                {changeType === "DELETED" ? (
                  summary
                ) : (
                  <a
                    className="dashboard-text-link"
                    href={`#review-content-${entityId}`}
                  >
                    {summary}
                  </a>
                )}
              </li>
            ),
          )}
          {preview.policyChanges.map((summary, index) => (
            <li key={index}>
              <a className="dashboard-text-link" href="#review-policy-title">
                {summary}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có thay đổi về giáo trình hoặc điều kiện hoàn thành.</p>
      )}
    </section>
  );
}
