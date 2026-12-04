"use client";

import { uploadToCloudinary } from "./client";
import type { SignedCloudinaryUpload } from "./types";

export async function uploadAvatarImage(
  file: File,
  signal?: AbortSignal,
): Promise<string> {
  async function request(body: object) {
    const response = await fetch("/api/users/avatar/upload", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(
        payload.error?.message ?? "Không thể tải ảnh đại diện lên.",
      );
    }
    return payload;
  }

  const signed = (await request({ action: "sign" })) as SignedCloudinaryUpload;
  const asset = await uploadToCloudinary(file, signed, { signal });
  const verified = await request({
    action: "verify",
    publicId: asset.public_id,
  });
  return verified.secure_url as string;
}
