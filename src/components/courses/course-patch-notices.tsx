"use client";

import { useRef, useState } from "react";
import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData } from "@/lib/types";

interface PatchNotice {
  id: string;
  revisionId: string;
  title: string;
  message: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  requiresAction: boolean;
  publishedAt: string;
}

export function CoursePatchNotices({ courseId }: { courseId: string }) {
  const [data, setData] = useState<PageData<PatchNotice> | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [read, setRead] = useState<string[]>([]);
  const [reading, setReading] = useState<string | null>(null);
  const busy = useRef(false);
  const readBusy = useRef(false);
  async function load(page: number) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await authenticatedApiRequest<
        ApiResponse<PageData<PatchNotice>>
      >(`/api/v1/courses/${encodeURIComponent(courseId)}/patch-notices`, {
        query: { page, limit: 5 },
      });
      setData(response.data);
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
      await authenticatedApiRequest(
        `/api/v1/patch-notices/${encodeURIComponent(id)}/read`,
        { method: "POST" },
      );
      setRead((previous) => [...previous, id]);
    } catch {
      setError("Không đánh dấu đã đọc được. Thử lại.");
    } finally {
      readBusy.current = false;
      setReading(null);
    }
  }
  return (
    <details
      className="course-patch-notices"
      onToggle={(event) => {
        if (event.currentTarget.open && !data) void load(1);
      }}
    >
      <summary>Cập nhật khóa học</summary>
      <div aria-busy={pending}>
        {pending && <p role="status">Đang tải cập nhật…</p>}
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
                {notice.severity === "CRITICAL"
                  ? "Cập nhật quan trọng"
                  : "Lưu ý"}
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
    </details>
  );
}
