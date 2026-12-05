"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DocumentSourceIcon } from "./document-source-icon";
import { LoadingSpinner } from "./loading-spinner";
import { documentsApi } from "@/features/documents/api";
import type { DocumentImportResult } from "@/features/documents/api";
import { uploadDocumentImages } from "@/features/documents/image-upload";

export function DocumentImport({
  disabled,
  onImport,
  onBusy,
  courseId,
  revisionId,
}: {
  disabled?: boolean;
  onImport: (document: DocumentImportResult) => void;
  onBusy?: (busy: boolean) => void;
  courseId: string;
  revisionId?: string;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [googleOpen, setGoogleOpen] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function run(body: FormData | { url: string }) {
    if (busy || disabled) return;
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    onBusy?.(true);
    setError("");
    setNotice("");
    try {
      const payload = await documentsApi.importText(body, abort.signal);
      const resolved = await uploadDocumentImages(
        payload,
        courseId,
        revisionId,
        abort.signal,
      );
      abort.signal.throwIfAborted();
      onImport(resolved);
      setNotice(
        [
          "Đã thêm nội dung vào cuối bài đọc.",
          resolved.pageBreaks
            ? `Nhận ${resolved.pageBreaks} mốc ngắt trang từ tài liệu.`
            : "",
          ...(resolved.warnings ?? []),
          "Kiểm tra lại trước khi lưu.",
        ]
          .filter(Boolean)
          .join(" "),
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
    <section
      className="document-import document-import-sources"
      aria-label="Nhập tài liệu"
    >
      <div className="document-source-bar">
        <span className="document-source-label">Nhập tài liệu</span>
        {(["word", "pdf"] as const).map((source) => (
          <label
            key={source}
            className="document-source-button"
            aria-disabled={disabled || busy}
          >
            <DocumentSourceIcon source={source} />
            <span>
              {source === "word" ? "Word" : "PDF"}
              <small>{source === "word" ? ".docx" : ".pdf"}</small>
            </span>
            <input
              className="sr-only"
              type="file"
              accept={
                source === "word"
                  ? ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  : ".pdf,application/pdf"
              }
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
          </label>
        ))}
        <button
          type="button"
          className="document-source-button"
          disabled={disabled || busy}
          aria-expanded={googleOpen}
          aria-controls={`${id}-google-panel`}
          onClick={() => setGoogleOpen(!googleOpen)}
        >
          <DocumentSourceIcon source="google" />
          <span>
            Google Docs<small>Nhập bằng liên kết</small>
          </span>
        </button>
      </div>
      <div className="document-import-fields">
        {googleOpen && (
          <div id={`${id}-google-panel`} className="document-google-panel">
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
                onClick={() => void run({ url: url.trim() })}
              >
                Nhập văn bản
              </button>
            </div>
          </div>
        )}
        <small>
          DOCX giữ chữ, bảng và tối đa 20 ảnh PNG/JPEG/GIF/WebP (tổng ảnh tối đa
          10 MB). File tối đa 10 MB. PDF tối đa 200 trang, chỉ nhập chữ; tiêu đề
          suy luận từ cỡ chữ. PDF ngắt theo từng trang; DOCX dùng mốc ngắt trang
          lưu sẵn, không tự dàn trang như Word. Google Docs nhập văn bản thuần,
          cần quyền xem bằng liên kết và cho phép tải xuống.
        </small>
        {busy && (
          <div role="status">
            <LoadingSpinner inline label="Đang đọc tài liệu…" />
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
    </section>
  );
}
