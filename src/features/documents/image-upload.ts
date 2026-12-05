"use client";

import { courseUploadApi } from "@/features/courses/upload-api";
import { uploadToCloudinary } from "@/lib/cloudinary/client";
import type { DocumentImportResult } from "./api";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
export const MAX_DOCUMENT_IMAGES = 20;

export async function uploadReadingImage(
  courseId: string,
  revisionId: string | undefined,
  file: File,
  signal: AbortSignal,
) {
  if (
    !IMAGE_TYPES.includes(file.type) ||
    !file.size ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Chọn ảnh PNG, JPEG, GIF hoặc WebP, tối đa 10 MB.");
  const context = { courseId, revisionId, resourceType: "image" as const };
  const signed = await courseUploadApi.sign(context, signal);
  const asset = await uploadToCloudinary(file, signed, { signal });
  const verified = await courseUploadApi.verify(
    { ...context, publicId: asset.public_id },
    signal,
  );
  return verified.secure_url;
}

/** Resolve temporary DOCX references before anything enters the editor. */
export async function uploadDocumentImages(
  document: DocumentImportResult,
  courseId: string,
  revisionId: string | undefined,
  signal: AbortSignal,
): Promise<DocumentImportResult> {
  if (!document.html || !document.images?.length) return document;
  if (document.images.length > MAX_DOCUMENT_IMAGES)
    throw new Error("Mỗi lần nhập hỗ trợ tối đa 20 ảnh.");
  const parsed = new DOMParser().parseFromString(document.html, "text/html");
  for (const image of document.images) {
    signal.throwIfAborted();
    const bytes = Uint8Array.from(atob(image.base64), (char) =>
      char.charCodeAt(0),
    );
    const file = new File([bytes], `document-${image.id}`, {
      type: image.contentType,
    });
    const url = await uploadReadingImage(courseId, revisionId, file, signal);
    for (const element of parsed.querySelectorAll("img")) {
      if (element.getAttribute("src") === image.source)
        element.setAttribute("src", url);
    }
  }
  return { ...document, images: undefined, html: parsed.body.innerHTML };
}
