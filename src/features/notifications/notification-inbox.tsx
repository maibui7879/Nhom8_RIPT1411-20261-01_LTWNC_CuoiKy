"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  GraduationCap,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { notificationsApi, type Notification } from "./api";
import type { ApiResponse, Course, PageData, UserRole } from "@/lib/types";
import { authenticatedApiRequest, ApiClientError } from "@/lib/api-client";
import { useUnreadCount } from "./unread-count";
import { paths } from "@/route/paths";
import { toast } from "@/components/shared/toast";
import { DetailDialog } from "@/components/modals/detail-modal";
import { useAlertModal } from "@/components/modals/alert-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { useAuthStore } from "@/store/auth-store";

function isReviewSubmission(type: Notification["type"]) {
  return type === "COURSE_SUBMITTED" || type === "REVISION_SUBMITTED";
}

function NotificationCourseContext({
  courseId,
  revisionId,
  role,
  submittedTitle,
}: {
  courseId: string;
  revisionId: string | null;
  role: UserRole;
  submittedTitle?: string;
}) {
  const [title, setTitle] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const encoded = encodeURIComponent(courseId);
      if (role === "ADMIN") {
        return authenticatedApiRequest<ApiResponse<Course>>(
          `/api/v1/admin/courses/${encoded}`,
          { signal: controller.signal },
        );
      }
      if (role === "INSTRUCTOR") {
        try {
          return await authenticatedApiRequest<ApiResponse<Course>>(
            `/api/v1/instructor/courses/${encoded}`,
            { signal: controller.signal },
          );
        } catch (error) {
          if (
            !(error instanceof ApiClientError) ||
            ![403, 404].includes(error.status)
          )
            throw error;
        }
      }
      return authenticatedApiRequest<ApiResponse<Course>>(
        `/api/v1/courses/${encoded}`,
        { signal: controller.signal },
      );
    }
    void load()
      .then(({ data }) => {
        if (!controller.signal.aborted) setTitle(data.title);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [courseId, role, retry]);
  return (
    <div className="notification-course-context">
      <div>
        <BookOpen size={17} aria-hidden="true" />
        <div>
          <span className="notification-context-label">Khóa học</span>
          {title ? (
            <strong>{title}</strong>
          ) : failed && submittedTitle ? (
            <strong>{submittedTitle}</strong>
          ) : failed ? (
            <p>
              Không tải được tên khóa học. Khóa học có thể không còn tồn tại
              hoặc bạn không còn quyền xem.
            </p>
          ) : (
            <LoadingSpinner inline label="Đang tải tên khóa học…" />
          )}
        </div>
      </div>
      {failed && !submittedTitle && (
        <button
          type="button"
          className="notification-action"
          onClick={() => {
            setFailed(false);
            setRetry((value) => value + 1);
          }}
        >
          Thử lại
        </button>
      )}
      {revisionId && (
        <p className="notification-context-revision">
          Bản cập nhật: <span>{revisionId}</span>
        </p>
      )}
    </div>
  );
}

function destination(item: Notification, role: UserRole) {
  const courseId = item.courseId;
  if (item.type.startsWith("INSTRUCTOR_") || item.type === "ROLE_CHANGED") {
    if (item.type === "INSTRUCTOR_REQUESTED")
      return role === "ADMIN" ? paths.teacherRequests : null;
    return paths.profile;
  }
  if (item.type.startsWith("CERTIFICATE_")) return "/dashboard/certificates";
  if (!courseId) return null;
  if (isReviewSubmission(item.type))
    return role === "ADMIN"
      ? paths.reviewCourse(courseId, item.revisionId ?? undefined)
      : null;
  if (
    [
      "COURSE_APPROVED",
      "COURSE_REJECTED",
      "REVISION_APPROVED",
      "REVISION_REJECTED",
      "COURSE_UNSUSPENDED",
    ].includes(item.type)
  )
    return role === "INSTRUCTOR"
      ? paths.manageCourse(courseId)
      : paths.course(courseId);
  if (item.type === "COURSE_SUSPENDED")
    return role === "INSTRUCTOR" ? paths.manageCourse(courseId) : null;
  // A discussion's resourceId is a discussion ID, not a lesson or learning-item ID.
  if (item.type === "DISCUSSION_CREATED")
    return role === "INSTRUCTOR"
      ? paths.manageCourse(courseId)
      : paths.learn(courseId);
  if (item.type === "DISCUSSION_REPLIED") return paths.course(courseId);
  if (
    ["ENROLLMENT_SUCCEEDED", "COURSE_COMPLETED", "QUIZ_GRADED"].includes(
      item.type,
    )
  )
    return paths.learn(courseId);
  return null;
}

function notificationIcon(type: Notification["type"]) {
  if (type.startsWith("DISCUSSION_")) return MessageSquare;
  if (type.startsWith("CERTIFICATE_") || type === "COURSE_COMPLETED")
    return GraduationCap;
  if (type.startsWith("INSTRUCTOR_") || type === "ROLE_CHANGED")
    return UserRound;
  if (type.includes("REJECTED") || type.includes("SUSPENDED"))
    return CircleAlert;
  if (type.includes("APPROVED") || type.includes("SUBMITTED"))
    return ShieldCheck;
  return BookOpen;
}

export function NotificationInbox({
  role,
  initial,
}: {
  role: UserRole;
  initial?: { data: PageData<Notification>; count: number } | null;
}) {
  const router = useRouter();
  const { confirm } = useAlertModal();
  const activeViewRole = useAuthStore((state) => state.activeViewRole);
  const setActiveViewRole = useAuthStore((state) => state.setActiveViewRole);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<PageData<Notification> | null>(
    initial?.data ?? null,
  );
  const [sharedCount, setCount] = useUnreadCount();
  const count = sharedCount ?? initial?.count ?? null;
  useEffect(() => {
    if (initial) setCount(initial.count);
  }, [initial, setCount]);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const lock = useRef(false);
  const [selected, setSelected] = useState<Notification | null>(null);
  const dialogId = useId();
  const trigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();
    void Promise.all([
      notificationsApi.list({ page, limit: 15, unreadOnly }, controller.signal),
      notificationsApi.getUnreadCount(controller.signal).catch(() => null),
    ])
      .then(([response, unread]) => {
        if (controller.signal.aborted) return;
        if (response.data.items.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setData(response.data);
        if (unread) setCount(unread.data.count);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError("Không thể tải thông báo. Vui lòng thử lại.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [loading, page, unreadOnly, reload, setCount]);

  function refresh() {
    setLoading(true);
    setError(null);
    setReload((value) => value + 1);
  }
  async function markRead(item: Notification) {
    if (item.readAt || lock.current) return;
    lock.current = true;
    setPending(item.id);
    try {
      const { data: updated } = await notificationsApi.markAsRead(item.id);
      setData((previous) =>
        previous
          ? {
              ...previous,
              items: previous.items.map((row) =>
                row.id === updated.id ? updated : row,
              ),
            }
          : previous,
      );
      setCount((previous) =>
        previous === null ? null : Math.max(0, previous - 1),
      );
      setSelected((previous) =>
        previous?.id === updated.id ? updated : previous,
      );
      if (unreadOnly) refresh();
    } catch {
      toast.error("Không thể đánh dấu đã đọc. Vui lòng thử lại.");
    } finally {
      lock.current = false;
      setPending(null);
    }
  }
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 15));
  const selectedDestination = selected ? destination(selected, role) : null;
  return (
    <div className="notification-inbox">
      <header className="notification-heading">
        <div>
          <h1>Thông báo</h1>
          <p aria-live="polite">{count === null ? "" : `${count} chưa đọc`}</p>
        </div>
        <button
          type="button"
          className="notification-action"
          disabled={loading || pending !== null}
          onClick={refresh}
        >
          <RefreshCw size={16} aria-hidden="true" /> Tải lại
        </button>
      </header>
      <section
        className="notification-panel"
        aria-label="Danh sách thông báo"
        aria-busy={loading}
      >
        <div className="notification-toolbar">
          <div
            className="notification-filters"
            role="group"
            aria-label="Lọc thông báo"
          >
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={value === unreadOnly}
                disabled={pending !== null}
                onClick={() => {
                  if (value === unreadOnly) return;
                  setLoading(true);
                  setError(null);
                  setUnreadOnly(value);
                  setPage(1);
                }}
              >
                {value ? "Chưa đọc" : "Tất cả"}
              </button>
            ))}
          </div>
          {!loading && !error && data && (
            <span className="notification-total">{data.total} thông báo</span>
          )}
        </div>
        {loading ? (
          <div className="notification-state">
            <LoadingSpinner inline label="Đang tải thông báo…" />
          </div>
        ) : error ? (
          <div className="notification-state">
            <CircleAlert size={28} aria-hidden="true" />
            <p role="alert">{error}</p>
            <button
              type="button"
              className="notification-action"
              onClick={refresh}
            >
              Thử lại
            </button>
          </div>
        ) : !data?.items.length ? (
          <div className="notification-state">
            <Bell size={30} aria-hidden="true" />
            <p>
              {unreadOnly
                ? "Không có thông báo chưa đọc."
                : "Chưa có thông báo."}
            </p>
          </div>
        ) : (
          <ul className="notification-list">
            {data.items.map((item) => {
              const Icon = notificationIcon(item.type);
              return (
                <li
                  key={item.id}
                  className={`notification-row ${!item.readAt ? "notification-unread" : ""}`}
                >
                  <button
                    type="button"
                    className="notification-open"
                    aria-haspopup="dialog"
                    aria-label={`Xem thông báo: ${item.title}`}
                    onClick={(event) => {
                      trigger.current = event.currentTarget;
                      setSelected(item);
                      void markRead(item);
                    }}
                  >
                    <span className="notification-icon">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <span className="notification-content">
                      <span className="notification-rowHeading">
                        <span className="notification-title">
                          {!item.readAt && (
                            <span
                              className="notification-dot"
                              aria-label="Chưa đọc"
                            />
                          )}
                          {item.title}
                        </span>
                        <time dateTime={item.createdAt}>
                          {new Date(item.createdAt).toLocaleString("vi-VN", {
                            timeZone: "Asia/Ho_Chi_Minh",
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </span>
                      <span className="notification-preview">
                        {item.message}
                      </span>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!loading && !error && !!data?.items.length && (
          <nav
            className="notification-pagination"
            aria-label="Phân trang thông báo"
          >
            <span>
              Trang {page} / {pages}
            </span>
            <button
              type="button"
              aria-label="Trang trước"
              disabled={page <= 1 || pending !== null}
              onClick={() => {
                setLoading(true);
                setPage((value) => value - 1);
              }}
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Trang sau"
              disabled={page >= pages || pending !== null}
              onClick={() => {
                setLoading(true);
                setPage((value) => value + 1);
              }}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
      {selected && (
        <DetailDialog
          id={dialogId}
          title={selected.title}
          subtitle={new Date(selected.createdAt).toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
          })}
          dialogClassName="notification-detail"
          onClose={() => {
            setSelected(null);
            trigger.current?.focus();
            if (unreadOnly) refresh();
          }}
        >
          {selected.courseId && (
            <NotificationCourseContext
              key={`${selected.id}:${role}`}
              courseId={selected.courseId}
              revisionId={selected.revisionId}
              role={role}
              submittedTitle={
                role === "ADMIN" && isReviewSubmission(selected.type)
                  ? selected.message.trim() || undefined
                  : undefined
              }
            />
          )}
          <p className="notification-detail-message">{selected.message}</p>
          <div className="notification-detail-footer">
            {pending === selected.id ? (
              <LoadingSpinner inline label="Đang đánh dấu đã đọc…" />
            ) : selected.readAt ? (
              <span className="notification-read">
                <Check size={14} aria-hidden="true" /> Đã đọc
              </span>
            ) : (
              <button
                type="button"
                className="notification-action"
                onClick={() => void markRead(selected)}
              >
                Thử lại đánh dấu đã đọc
              </button>
            )}
            {selectedDestination && (
              <Link
                href={selectedDestination}
                className="notification-action"
                onClick={(event) => {
                  if (
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    role !== "ADMIN" ||
                    activeViewRole !== "STUDENT" ||
                    !selectedDestination.startsWith("/dashboard/admin/")
                  )
                    return;
                  event.preventDefault();
                  void confirm({
                    title: "Chuyển sang trang quản trị?",
                    message:
                      "Bạn đang ở chế độ học viên. Để mở nội dung này, cần chuyển sang trang quản trị.",
                    confirmLabel: "Chuyển sang quản trị",
                    cancelLabel: "Ở lại chế độ học viên",
                    variant: "warning",
                  }).then((accepted) => {
                    if (!accepted) return;
                    setActiveViewRole("ADMIN");
                    router.push(selectedDestination);
                    router.refresh();
                  });
                }}
              >
                Mở nội dung liên quan{" "}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </DetailDialog>
      )}
    </div>
  );
}
