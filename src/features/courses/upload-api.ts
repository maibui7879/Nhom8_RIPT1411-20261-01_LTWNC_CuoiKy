import type { SignedCloudinaryUpload } from "@/lib/cloudinary/types";
type UploadContext = {
  courseId: string;
  resourceType: "image" | "video";
  revisionId?: string;
};
interface VerifiedUpload {
  secure_url: string;
  duration?: number;
}
async function request(
  context: UploadContext,
  body: { action: "sign" } | { action: "verify"; publicId: string },
  signal?: AbortSignal,
) {
  const { courseId, ...input } = context;
  const response = await fetch(
    `/api/courses/${encodeURIComponent(courseId)}/upload`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, ...body }),
      signal,
    },
  );
  const payload = await response.json();
  if (!response.ok)
    throw new Error(payload.error?.message ?? "Không thể upload.");
  return payload;
}
export const courseUploadApi = {
  async sign(
    context: UploadContext,
    signal?: AbortSignal,
  ): Promise<SignedCloudinaryUpload> {
    return request(context, { action: "sign" }, signal);
  },
  async verify(
    context: UploadContext & { publicId: string },
    signal?: AbortSignal,
  ): Promise<VerifiedUpload> {
    const { publicId, ...input } = context;
    return request(input, { action: "verify", publicId }, signal);
  },
};
