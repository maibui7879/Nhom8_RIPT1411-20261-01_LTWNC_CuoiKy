"use client";

import { z } from "zod";
import type { CloudinaryAsset, SignedCloudinaryUpload } from "./types";

const assetSchema = z.object({
  asset_id: z.string().min(1),
  public_id: z.string().min(1),
  resource_type: z.enum(["image", "video"]),
  secure_url: z.url().startsWith("https://"),
  bytes: z.number().nonnegative(),
  format: z.string().min(1),
  width: z.number().nonnegative().optional(),
  height: z.number().nonnegative().optional(),
  duration: z.number().nonnegative().optional(),
});

/** Upload directly to Cloudinary. Only return these credentials from an authenticated server route. */
export async function uploadToCloudinary(
  file: File,
  signed: SignedCloudinaryUpload,
  options: {
    signal?: AbortSignal;
    onProgress?: (percent: number) => void;
  } = {},
): Promise<CloudinaryAsset> {
  if (!file.size) throw new Error("Không thể tải lên file rỗng.");
  if (
    !/^[a-z0-9_-]+$/i.test(signed.cloudName) ||
    !["image", "video"].includes(signed.resourceType)
  )
    throw new Error("Cấu hình upload không hợp lệ.");
  if (!file.type.startsWith(`${signed.resourceType}/`))
    throw new Error("Loại file không phù hợp với yêu cầu upload.");
  const endpoint = `https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`;
  const chunkSize = 20 * 1024 * 1024;
  const chunked = signed.resourceType === "video" && file.size > chunkSize;
  const uploadId = crypto.randomUUID();
  let finalPayload: unknown;
  options.onProgress?.(0);
  for (
    let start = 0;
    start < file.size;
    start += chunked ? chunkSize : file.size
  ) {
    options.signal?.throwIfAborted();
    const end = chunked ? Math.min(start + chunkSize, file.size) : file.size;
    const body = new FormData();
    for (const [key, value] of Object.entries(signed.params))
      body.append(key, String(value));
    body.append("api_key", signed.apiKey);
    body.append("signature", signed.signature);
    body.append(
      "file",
      chunked ? file.slice(start, end, file.type) : file,
      file.name,
    );
    const response = await fetch(endpoint, {
      method: "POST",
      body,
      signal: options.signal,
      credentials: "omit",
      ...(chunked
        ? {
            headers: {
              "X-Unique-Upload-Id": uploadId,
              "Content-Range": `bytes ${start}-${end - 1}/${file.size}`,
            },
          }
        : {}),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok)
      throw new Error(
        typeof payload?.error?.message === "string"
          ? payload.error.message
          : `Upload thất bại (${response.status}).`,
      );
    finalPayload = payload;
    if (end < file.size)
      options.onProgress?.(Math.floor((end / file.size) * 100));
  }
  const asset = assetSchema.parse(finalPayload);
  if (
    asset.resource_type !== signed.resourceType ||
    asset.public_id !== signed.params.public_id
  )
    throw new Error("Kết quả upload không khớp yêu cầu.");
  if (asset.resource_type === "video" && asset.duration === undefined)
    throw new Error("Cloudinary chưa trả thời lượng video.");
  options.onProgress?.(100);
  return asset;
}
