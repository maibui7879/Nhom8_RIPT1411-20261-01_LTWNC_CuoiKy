"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { useAlertModal } from "@/components/modals/alert-modal";
import { courseReviewApi } from "@/features/courses/review-api";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { toast } from "@/components/shared/toast";

export function AdminReviewActions({
  courseId,
  revisionId,
  version,
  status,
}: {
  courseId: string;
  revisionId?: string;
  version: number;
  status: string;
}) {
  const router = useRouter();
  const { confirm } = useAlertModal();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [committed, setCommitted] = useState(false);
  async function review(decision: "APPROVE" | "REJECT") {
    if (lock.current || pending || stale || committed || status !== "IN_REVIEW")
      return;
    if (decision === "REJECT" && !reason.trim()) {
      setError("Nhập lý do từ chối để giảng viên chỉnh sửa.");
      return;
    }
    lock.current = true;
    try {
      const accepted = await confirm({
        title:
          decision === "APPROVE" ? "Duyệt và xuất bản?" : "Từ chối yêu cầu?",
        message:
          decision === "APPROVE"
            ? "Nội dung gửi duyệt sẽ được xuất bản. Giảng viên sẽ nhận thông báo kết quả."
            : "Lý do từ chối sẽ được gửi cho giảng viên để chỉnh sửa và gửi lại.",
        confirmLabel: decision === "APPROVE" ? "Duyệt và xuất bản" : "Từ chối",
        variant: decision === "APPROVE" ? "warning" : "danger",
      });
      if (!accepted) return;
      setPending(true);
      setError(null);
      const body =
        decision === "REJECT"
          ? { decision, reason: reason.trim(), expectedVersion: version }
          : { decision, expectedVersion: version };
      if (revisionId) await courseReviewApi.reviewRevision(revisionId, body);
      else await courseReviewApi.reviewCourse(courseId, body);
      setCommitted(true);
      toast.success(
        decision === "APPROVE"
          ? "Đã duyệt và xuất bản."
          : "Đã từ chối yêu cầu.",
      );
      router.replace(paths.courseApprovals);
      router.refresh();
    } catch (cause) {
      const uncertain =
        cause instanceof ApiClientError
          ? cause.status === 409 || cause.status >= 500
          : true;
      setStale(uncertain);
      setError(
        uncertain
          ? "Trạng thái có thể đã thay đổi. Tải lại dữ liệu trước khi thao tác tiếp để tránh gửi quyết định trùng."
          : cause instanceof Error
            ? cause.message
            : "Không thể xử lý yêu cầu.",
      );
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <section
      className="admin-review-decision"
      aria-labelledby="review-decision-title"
    >
      <h2 id="review-decision-title">Kết quả xét duyệt</h2>
      {status !== "IN_REVIEW" ? (
        <p role="status">Yêu cầu không còn ở trạng thái chờ duyệt.</p>
      ) : (
        <>
          {rejecting && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void review("REJECT");
              }}
            >
              <label htmlFor="review-reason">
                Lý do từ chối <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="review-reason"
                required
                maxLength={5000}
                rows={4}
                value={reason}
                disabled={pending || stale || committed}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Nêu nội dung cần chỉnh sửa và yêu cầu cụ thể."
              />
              <div className="admin-review-buttons">
                <button
                  type="button"
                  disabled={pending || committed}
                  onClick={() => setRejecting(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="admin-review-reject"
                  disabled={pending || stale || committed || !reason.trim()}
                >
                  {pending ? "Đang xử lý…" : "Xác nhận từ chối"}
                </button>
              </div>
            </form>
          )}
          {!rejecting && (
            <div className="admin-review-buttons admin-review-primary-actions">
              <button
                type="button"
                disabled={pending || stale || committed}
                onClick={() => setRejecting(true)}
              >
                <X size={16} aria-hidden="true" />
                Từ chối
              </button>
              <button
                type="button"
                className="course-action"
                disabled={pending || stale || committed}
                onClick={() => void review("APPROVE")}
              >
                <Check size={16} aria-hidden="true" />
                {pending ? "Đang xử lý…" : "Duyệt và xuất bản"}
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <div className="editor-error" role="alert">
          <p>{error}</p>
          {stale && (
            <button type="button" onClick={() => window.location.reload()}>
              Tải lại dữ liệu
            </button>
          )}
        </div>
      )}
    </section>
  );
}
