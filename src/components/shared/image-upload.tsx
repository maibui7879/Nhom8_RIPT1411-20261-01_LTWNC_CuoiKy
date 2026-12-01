"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";

export function ImageUpload({
  value,
  onChange,
  upload,
  disabled,
  onBusy,
}: {
  value: string;
  onChange: (url: string, file?: File) => void;
  upload?: (file: File, signal: AbortSignal) => Promise<string>;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const id = useId();
  const controller = useRef<AbortController | null>(null);
  const localUrl = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      controller.current?.abort();
      if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    },
    [],
  );
  return (
    <div className="shared-image-upload" aria-busy={busy}>
      <label htmlFor={id}>Ảnh bìa</label>
      {value && (
        <Image
          src={value}
          alt="Ảnh bìa đã chọn"
          width={480}
          height={270}
          unoptimized
          className="shared-image-preview"
        />
      )}
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || busy}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setError("");
          if (
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size === 0 ||
            file.size > 10 * 1024 * 1024
          ) {
            setError("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB.");
            return;
          }
          if (!upload) {
            if (localUrl.current) URL.revokeObjectURL(localUrl.current);
            localUrl.current = URL.createObjectURL(file);
            onChange(localUrl.current, file);
            return;
          }
          const abort = new AbortController();
          controller.current = abort;
          setBusy(true);
          onBusy?.(true);
          try {
            onChange(await upload(file, abort.signal));
          } catch (cause) {
            setError(
              abort.signal.aborted
                ? "Đã hủy tải ảnh."
                : cause instanceof Error
                  ? cause.message
                  : "Không thể tải ảnh.",
            );
          } finally {
            setBusy(false);
            onBusy?.(false);
            controller.current = null;
          }
        }}
      />
      <small>JPG, PNG, WebP · Tối đa 10 MB</small>
      {busy ? (
        <div role="status">
          Đang tải ảnh…{" "}
          <button type="button" onClick={() => controller.current?.abort()}>
            Hủy tải
          </button>
        </div>
      ) : (
        value && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange("")}
          >
            Bỏ ảnh
          </button>
        )
      )}
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
    </div>
  );
}
