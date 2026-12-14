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
import { DetailDialog } from "@/components/modals/detail-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { authoringApi, loadAuthoring } from "@/features/courses/authoring-api";
import {
  checkCourseQuizzes,
  reviewReadinessAlert,
} from "@/features/courses/review-readiness";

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

export function InstructorCourseActions({
  course,
}: {
  course: Pick<
    Course,
    "id" | "title" | "status" | "moderationStatus" | "version"
  >;
}) {
  const { confirm, alert } = useAlertModal();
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
  const [historyError, setHistoryError] = useState<string | null>(null);
  const historyTrigger = useRef<HTMLButtonElement>(null);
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
      else {
        await authoringApi.checkReviewReadiness(course.id);
        const authoring = await loadAuthoring(course.id);
        await checkCourseQuizzes(authoring.outline);
        await coursesApi.submitReview(course.id, {
          expectedVersion: course.version,
        });
      }
      setCommitted(true);
      toast.success(
        action === "delete" ? "Đã xóa khóa học." : "Đã gửi khóa học xét duyệt.",
      );
      router.refresh();
    } catch (cause) {
      const warning = action === "submit" && reviewReadinessAlert(cause);
      if (warning) {
        await alert(warning);
        return;
      }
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
    setHistoryError(null);
    try {
      const { data } = await coursesApi.getReviewHistory(course.id, {
        page,
        limit: 5,
      });
      setHistory(data);
    } catch {
      setHistoryError("Không tải được lịch sử xét duyệt. Vui lòng thử lại.");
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
            ref={historyTrigger}
            className="instructor-secondary-action"
            disabled={!!pending || committed}
            aria-haspopup="dialog"
            aria-expanded={showHistory}
            aria-controls={region}
            onClick={() => {
              setShowHistory(true);
              void loadHistory();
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
      {committed && (
        <div className="instructor-save-status">
          <LoadingSpinner inline label="Đã lưu. Đang cập nhật danh sách…" />
        </div>
      )}
      {showHistory && (
        <DetailDialog
          id={region}
          title="Lịch sử xét duyệt"
          subtitle={course.title}
          dialogClassName="instructor-history-dialog"
          onClose={() => {
            setShowHistory(false);
            historyTrigger.current?.focus();
          }}
        >
          <div className="instructor-review-history">
            {pending === "history" ? (
              <LoadingSpinner inline label="Đang tải lịch sử duyệt…" />
            ) : historyError ? (
              <div role="alert" className="instructor-action-error">
                <p>{historyError}</p>
                <button
                  type="button"
                  onClick={() => void loadHistory(history?.page ?? 1)}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              history &&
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
                        {review.rejectionReason && (
                          <p>{review.rejectionReason}</p>
                        )}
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
                        {history.page} /{" "}
                        {Math.ceil(history.total / history.limit)}
                      </span>
                      <button
                        disabled={
                          !!pending ||
                          history.page * history.limit >= history.total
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
              ))
            )}
          </div>
        </DetailDialog>
      )}
    </div>
  );
}
