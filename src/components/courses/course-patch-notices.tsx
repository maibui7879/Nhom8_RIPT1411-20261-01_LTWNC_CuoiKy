"use client";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { Bell, ChevronRight } from "lucide-react";
import { DetailModal } from "@/components/modals/detail-modal";
import { useAlertModal } from "@/components/modals/alert-modal";
import { useRouter } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";

import { useRef, useState } from "react";
import {
  patchNoticesApi,
  type PatchNotice,
} from "@/features/courses/patch-notices-api";
import type { PageData } from "@/lib/types";
import type { EnrollmentRestartData } from "@/lib/contracts/enrollment";

export function CoursePatchNotices({
  courseId,
  variant = "inline",
}: {
  courseId: string;
  variant?: "inline" | "sidebar";
}) {
  const router = useRouter();
  const { confirm } = useAlertModal();
  const [data, setData] = useState<PageData<PatchNotice> | null>(null);
  const [latest, setLatest] = useState<EnrollmentRestartData | null>(null);
  const [restarting, setRestarting] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [read, setRead] = useState<string[]>([]);
  const [reading, setReading] = useState<string | null>(null);
  const busy = useRef(false);
  const readBusy = useRef(false);
  const restartBusy = useRef(false);
  async function load(page: number) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const [notices, availability] = await Promise.allSettled([
        patchNoticesApi.list(courseId, { page, limit: 5 }),
        patchNoticesApi.restartAvailability(courseId),
      ]);
      setLatest(
        availability.status === "fulfilled"
          ? availability.value.data.latest
          : null,
      );
      if (notices.status === "rejected") throw notices.reason;
      setData(notices.value.data);
      if (availability.status === "rejected")
        setError("Không kiểm tra được phiên bản có thể nhập học lại. Thử lại.");
    } catch {
      setError("Không tải được thông báo cập nhật. Thử lại.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  async function markRead(id: string) {
    if (readBusy.current) return;
    readBusy.current = true;
    setReading(id);
    setError(null);
    try {
      await patchNoticesApi.markRead(id);
      setRead((previous) => [...previous, id]);
    } catch {
      setError("Không đánh dấu đã đọc được. Thử lại.");
    } finally {
      readBusy.current = false;
      setReading(null);
    }
  }
  async function restart(close?: () => void) {
    if (!latest || pending || restartBusy.current) return;
    restartBusy.current = true;
    try {
      const accepted = await confirm({
        title: "Nhập học lại?",
        message:
          "Lượt ghi danh hiện tại sẽ kết thúc. Bạn sẽ bắt đầu tiến độ mới trên phiên bản mới nhất của khóa học.",
        confirmLabel: "Nhập học lại",
        cancelLabel: "Hủy",
      });
      if (!accepted) return;
      setRestarting(true);
      setError(null);
      await patchNoticesApi.restart(courseId, latest.enrollmentId);
      setLatest(null);
      close?.();
      router.replace(paths.learn(courseId));
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.status === 409) {
        setLatest(null);
        router.refresh();
        setError(
          "Lượt ghi danh hoặc phiên bản đã thay đổi. Hãy tải lại cập nhật.",
        );
      } else {
        setError("Không thể nhập học lại. Vui lòng thử lại.");
      }
    } finally {
      restartBusy.current = false;
      setRestarting(false);
    }
  }
  const content = (close?: () => void) => (
    <div aria-busy={pending}>
      {pending && <LoadingSpinner inline label="Đang tải cập nhật…" />}
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button
            type="button"
            disabled={pending || !!reading}
            onClick={() => void load(data?.page ?? 1)}
          >
            Tải lại
          </button>
        </div>
      )}
      {latest && (
        <button
          type="button"
          className="course-action"
          disabled={pending || restarting}
          onClick={() => void restart(close)}
        >
          {restarting
            ? "Đang nhập học lại…"
            : `Nhập học lại (v${latest.contentVersion})`}
        </button>
      )}
      {data?.items.length === 0 && <p>Chưa có thông báo cập nhật.</p>}
      {data?.items.map((notice) => (
        <article key={notice.id}>
          <h3>{notice.title}</h3>
          <time dateTime={notice.publishedAt}>
            {new Intl.DateTimeFormat("vi-VN", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(notice.publishedAt))}
          </time>
          {notice.severity !== "INFO" && (
            <strong>
              {notice.severity === "CRITICAL" ? "Cập nhật quan trọng" : "Lưu ý"}
            </strong>
          )}
          <p className="patch-notice-message">{notice.message}</p>
          {notice.requiresAction && (
            <p>Bản cập nhật này yêu cầu bạn kiểm tra lại nội dung học.</p>
          )}
          <button
            type="button"
            disabled={!!reading || read.includes(notice.id)}
            onClick={() => void markRead(notice.id)}
          >
            {read.includes(notice.id)
              ? "Đã đọc"
              : reading === notice.id
                ? "Đang lưu…"
                : "Đánh dấu đã đọc"}
          </button>
        </article>
      ))}
      {data && data.total > data.limit && (
        <nav aria-label="Trang thông báo cập nhật">
          <button
            type="button"
            disabled={pending || data.page <= 1}
            onClick={() => void load(data.page - 1)}
          >
            Trang trước
          </button>
          <span>
            Trang {data.page} / {Math.ceil(data.total / data.limit)}
          </span>
          <button
            type="button"
            disabled={pending || data.page * data.limit >= data.total}
            onClick={() => void load(data.page + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
    </div>
  );
  if (variant === "sidebar") {
    return (
      <DetailModal
        title="Cập nhật khóa học"
        triggerClassName="learning-updates-trigger"
        onOpen={() => {
          void load(1);
        }}
        trigger={
          <>
            <Bell size={18} aria-hidden="true" />
            <span>Cập nhật khóa học</span>
            <ChevronRight size={16} aria-hidden="true" />
          </>
        }
      >
        {(close) => (
          <div className="course-patch-notices course-patch-notices-modal">
            {content(close)}
          </div>
        )}
      </DetailModal>
    );
  }
  return (
    <details
      className="course-patch-notices"
      onToggle={(event) => {
        if (event.currentTarget.open) void load(1);
      }}
    >
      <summary>Cập nhật khóa học</summary>
      {content()}
    </details>
  );
}
