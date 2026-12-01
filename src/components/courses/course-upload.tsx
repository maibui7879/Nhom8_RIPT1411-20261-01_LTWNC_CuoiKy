"use client";
import { useEffect, useRef, useState } from "react";
import { uploadToCloudinary } from "@/lib/cloudinary/client";
import { courseUploadApi } from "@/features/courses/upload-api";

export function CourseUpload({
  courseId,
  revisionId,
  resourceType,
  onUploaded,
  disabled,
  onBusy,
}: {
  courseId: string;
  revisionId?: string;
  resourceType: "image" | "video";
  onUploaded: (asset: { url: string; duration?: number }) => void;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  return (
    <div className="course-upload">
      <label>
        {resourceType === "image" ? "Tải ảnh bìa" : "Tải video"}
        <input
          type="file"
          accept={
            resourceType === "image"
              ? "image/png,image/jpeg,image/webp"
              : "video/*"
          }
          disabled={disabled || busy}
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            const abort = new AbortController();
            controller.current = abort;
            setBusy(true);
            onBusy?.(true);
            setProgress(0);
            setError(null);
            try {
              const signed = await courseUploadApi.sign(
                { courseId, revisionId, resourceType },
                abort.signal,
              );
              const asset = await uploadToCloudinary(file, signed, {
                signal: abort.signal,
                onProgress: setProgress,
              });
              const verified = await courseUploadApi.verify(
                {
                  courseId,
                  revisionId,
                  resourceType,
                  publicId: asset.public_id,
                },
                abort.signal,
              );
              onUploaded({
                url: verified.secure_url,
                ...(typeof verified.duration === "number"
                  ? { duration: Math.max(1, Math.ceil(verified.duration)) }
                  : {}),
              });
            } catch (cause) {
              setError(
                abort.signal.aborted
                  ? "Đã hủy upload."
                  : cause instanceof Error
                    ? cause.message
                    : "Upload thất bại.",
              );
            } finally {
              setBusy(false);
              onBusy?.(false);
              controller.current = null;
            }
          }}
        />
      </label>
      {busy && (
        <div>
          <progress aria-label="Tiến độ upload" value={progress} max={100} />
          <span>{progress}%</span>
          <button type="button" onClick={() => controller.current?.abort()}>
            Hủy upload
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
    </div>
  );
}
