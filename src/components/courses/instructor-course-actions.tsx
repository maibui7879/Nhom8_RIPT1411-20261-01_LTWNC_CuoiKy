"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { History, Send, Trash2 } from "lucide-react";
import { coursesApi } from "@/features/courses/api";
import { ApiClientError } from "@/lib/api-client";
import type { Course, PageData } from "@/lib/types";
import type { CourseReviewData } from "@/lib/contracts/course";
import { toast } from "@/components/shared/toast";
import { useAlertModal } from "@/components/modals/alert-modal";

export function InstructorListRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="instructor-secondary-action"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "Đang tải lại…" : "Tải lại danh sách"}
    </button>
  );
}

export function InstructorCourseActions({ course }: { course: Course }) {
  const { confirm } = useAlertModal();
  const router = useRouter();
  const lock = useRef(false);
  const [pending, setPending] = useState<
    "submit" | "delete" | "history" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [history, setHistory] = useState<PageData<CourseReviewData> | null>(
    null,
  );
  const [showHistory, setShowHistory] = useState(false);
  const editable = course.status === "DRAFT" || course.status === "REJECTED";
  const disabled = !!pending || stale || committed;
  const region = `course-review-${course.id}`;

  async function perform(action: "submit" | "delete") {
    if (lock.current || disabled) return;
    const prompt =
      action === "delete"
        ? `Xóa khóa học “${course.title}”? Không thể khôi phục thao tác này.`
        : `Gửi khóa học “${course.title}” để xét duyệt? Bạn không thể sửa trong khi chờ duyệt.`;
    if (
      !(await confirm({
        title: action === "delete" ? "Xóa khóa học?" : "Gửi xét duyệt?",
        message: prompt,
        confirmLabel: action === "delete" ? "Xóa khóa học" : "Gửi duyệt",
        variant: action === "delete" ? "danger" : "warning",
      }))
    )
      return;
    lock.current = true;
    setPending(action);
    setError(null);
    try {
      if (action === "delete")
        await coursesApi.remove(course.id, course.version);
      else
        await coursesApi.submitReview(course.id, {
          expectedVersion: course.version,
        });
      setCommitted(true);
      toast.success(
        action === "delete" ? "Đã xóa khóa học." : "Đã gửi khóa học xét duyệt.",
      );
      router.refresh();
    } catch (cause) {
      const conflict = cause instanceof ApiClientError && cause.status === 409;
      setStale(conflict);
      setError(
        conflict
          ? "Khóa học đã thay đổi hoặc không cho phép thao tác này. Tải lại danh sách trước khi tiếp tục."
          : cause instanceof ApiClientError && cause.status === 401
            ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            : cause instanceof Error
              ? cause.message
              : "Không thể lưu thay đổi. Vui lòng thử lại.",
      );
    } finally {
      lock.current = false;
      setPending(null);
    }
  }
  async function loadHistory(page = 1) {
    if (lock.current) return;
    lock.current = true;
    setPending("history");
    setError(null);
    try {
      const { data } = await coursesApi.getReviewHistory(course.id, {
        page,
        limit: 5,
      });
      setHistory(data);
      setShowHistory(true);
    } catch {
      setError("Không tải được lịch sử xét duyệt. Vui lòng thử lại.");
    } finally {
      lock.current = false;
      setPending(null);
    }
  }
  return (
    <div className="instructor-course-actions" aria-busy={!!pending}>
      <div className="instructor-course-buttons">
        {editable && course.moderationStatus !== "SUSPENDED" && (
          <button
            className="instructor-secondary-action"
            disabled={disabled}
            onClick={() => void perform("submit")}
          >
            <Send size={15} aria-hidden="true" />
            {pending === "submit" ? "Đang gửi…" : "Gửi duyệt"}
          </button>
        )}
        {editable && (
          <button
            className="instructor-delete-action"
            disabled={disabled}
            aria-label={`Xóa khóa học ${course.title}`}
            onClick={() => void perform("delete")}
          >
            <Trash2 size={15} aria-hidden="true" />
            {pending === "delete" ? "Đang xóa…" : "Xóa"}
          </button>
        )}
        {course.status !== "DRAFT" && (
          <button
            className="instructor-secondary-action"
            disabled={!!pending || committed}
            aria-expanded={showHistory}
            aria-controls={region}
            onClick={() => {
              if (showHistory) setShowHistory(false);
              else void loadHistory();
            }}
          >
            <History size={15} aria-hidden="true" />
            {pending === "history" ? "Đang tải…" : "Lịch sử duyệt"}
          </button>
        )}
      </div>
      {error && (
        <div className="instructor-action-error" role="alert">
          <p>{error}</p>
          {stale && (
            <button
              onClick={() => {
                router.refresh();
              }}
            >
              Tải lại danh sách
            </button>
          )}
        </div>
      )}
      {committed && <p role="status">Đã lưu. Đang cập nhật danh sách…</p>}
      <section
        id={region}
        hidden={!showHistory}
        className="instructor-review-history"
        aria-label={`Lịch sử duyệt ${course.title}`}
      >
        {history &&
          (history.items.length ? (
            <>
              <ol>
                {history.items.map((review) => (
                  <li key={review.id}>
                    <strong>
                      {review.decision === "APPROVE"
                        ? "Đã phê duyệt"
                        : "Yêu cầu chỉnh sửa"}
                    </strong>
                    <time dateTime={review.reviewedAt}>
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "medium",
                      }).format(new Date(review.reviewedAt))}
                    </time>
                    {review.rejectionReason && <p>{review.rejectionReason}</p>}
                  </li>
                ))}
              </ol>
              {history.total > history.limit && (
                <nav aria-label="Phân trang lịch sử duyệt">
                  <button
                    disabled={!!pending || history.page <= 1}
                    onClick={() => void loadHistory(history.page - 1)}
                  >
                    Trước
                  </button>
                  <span>
                    {history.page} / {Math.ceil(history.total / history.limit)}
                  </span>
                  <button
                    disabled={
                      !!pending || history.page * history.limit >= history.total
                    }
                    onClick={() => void loadHistory(history.page + 1)}
                  >
                    Sau
                  </button>
                </nav>
              )}
            </>
          ) : (
            <p>Chưa có kết quả xét duyệt.</p>
          ))}
      </section>
    </div>
  );
}
