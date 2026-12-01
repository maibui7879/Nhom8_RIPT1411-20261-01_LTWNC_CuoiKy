"use client";

import { useEffect, useId, useRef, useState } from "react";

export function DocumentImport({
  disabled,
  onImport,
  onBusy,
}: {
  disabled?: boolean;
  onImport: (text: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function run(body: FormData | string) {
    if (busy || disabled) return;
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    onBusy?.(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/documents/import", {
        method: "POST",
        credentials: "same-origin",
        body,
        ...(typeof body === "string"
          ? { headers: { "Content-Type": "application/json" } }
          : {}),
        signal: abort.signal,
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.error?.message ?? "Không nhập được tài liệu.");
      if (typeof payload.text !== "string" || !payload.text.trim())
        throw new Error("Tài liệu không có văn bản.");
      onImport(payload.text);
      setNotice(
        "Đã thêm văn bản vào cuối nội dung. Kiểm tra lại trước khi lưu.",
      );
    } catch (cause) {
      setError(
        abort.signal.aborted
          ? "Đã hủy nhập tài liệu."
          : cause instanceof Error
            ? cause.message
            : "Không nhập được tài liệu.",
      );
    } finally {
      setBusy(false);
      onBusy?.(false);
      controller.current = null;
    }
  }
  return (
    <details className="document-import">
      <summary>Nhập từ DOCX, PDF hoặc Google Docs</summary>
      <div className="document-import-fields">
        <label htmlFor={`${id}-file`}>File DOCX hoặc PDF</label>
        <input
          id={`${id}-file`}
          type="file"
          accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          disabled={disabled || busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            if (file.size > 10 * 1024 * 1024) {
              setError("Chọn file tối đa 10 MB.");
              return;
            }
            const form = new FormData();
            form.set("file", file);
            void run(form);
          }}
        />
        <label htmlFor={`${id}-google`}>Liên kết Google Docs</label>
        <div className="document-import-google">
          <input
            id={`${id}-google`}
            type="url"
            placeholder="https://docs.google.com/document/d/…"
            value={url}
            disabled={disabled || busy}
            onChange={(event) => setUrl(event.target.value)}
          />
          <button
            type="button"
            disabled={disabled || busy || !url.trim()}
            onClick={() => void run(JSON.stringify({ url: url.trim() }))}
          >
            Nhập văn bản
          </button>
        </div>
        <small>
          Tối đa 10 MB, PDF tối đa 200 trang. Chỉ nhập văn bản; không giữ hình
          ảnh và bố cục gốc. Google Docs cần quyền xem bằng liên kết và cho phép
          tải xuống.
        </small>
        {busy && (
          <div role="status">
            Đang đọc tài liệu…{" "}
            <button type="button" onClick={() => controller.current?.abort()}>
              Hủy
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
      </div>
    </details>
  );
}
