import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { CloudinaryResourceType, SignedCloudinaryUpload } from "./types";
import { z } from "zod";

export class CloudinaryError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 503,
  ) {
    super(message);
    this.name = "CloudinaryError";
  }
}

export async function verifyCloudinaryAsset(
  courseId: string,
  resourceType: CloudinaryResourceType,
  publicId: string,
) {
  if (
    !publicId.startsWith(`lms/courses/${courseId}/`) ||
    !/^[a-zA-Z0-9_/-]+$/.test(publicId)
  )
    throw new Error("Asset does not belong to this course");
  const cloudName = required("CLOUDINARY_CLOUD_NAME");
  const authorization = Buffer.from(
    `${required("CLOUDINARY_API_KEY")}:${required("CLOUDINARY_API_SECRET")}`,
  ).toString("base64");
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${resourceType}/upload/${encodeURIComponent(publicId)}${resourceType === "video" ? "?media_metadata=true" : ""}`,
    {
      headers: { Authorization: `Basic ${authorization}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok)
    throw new CloudinaryError(
      "CLOUDINARY_VERIFICATION_FAILED",
      response.status === 404
        ? "Không tìm thấy file vừa tải trên Cloudinary."
        : response.status === 401 || response.status === 403
          ? "Cloudinary từ chối xác minh file. Kiểm tra API key và secret trên server."
          : response.status === 429
            ? "Cloudinary đang giới hạn số yêu cầu. Vui lòng thử lại sau."
            : "Không thể xác minh file trên Cloudinary. Vui lòng thử lại.",
      502,
    );
  const asset = z
    .object({
      public_id: z.literal(publicId),
      resource_type: z.literal(resourceType),
      secure_url: z.url().startsWith("https://"),
      duration: z.number().nonnegative().optional(),
      bytes: z.number().nonnegative(),
    })
    .parse(await response.json());
  if (resourceType === "video" && (!asset.duration || asset.duration <= 0))
    throw new CloudinaryError(
      "VIDEO_METADATA_UNAVAILABLE",
      "Video đã tải lên nhưng chưa lấy được thời lượng. Vui lòng thử lại.",
      502,
    );
  return asset;
}

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value)
    throw new CloudinaryError(
      "UPLOAD_CONFIGURATION_MISSING",
      `Server chưa cấu hình ${name}.`,
    );
  return value;
}

/** Call only after verifying the instructor owns this course. Node.js runtime required. */
export function createCloudinaryUploadSignature({
  courseId,
  resourceType,
}: {
  courseId: string;
  resourceType: CloudinaryResourceType;
}): SignedCloudinaryUpload {
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      courseId,
    )
  )
    throw new Error("Invalid course ID");
  if (resourceType !== "image" && resourceType !== "video")
    throw new Error("Unsupported upload resource type");
  const cloudName = required("CLOUDINARY_CLOUD_NAME");
  if (!/^[a-z0-9_-]+$/i.test(cloudName))
    throw new Error("Invalid Cloudinary cloud name");
  const apiKey = required("CLOUDINARY_API_KEY");
  const secret = required("CLOUDINARY_API_SECRET");
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    upload_preset: required(
      resourceType === "video"
        ? "CLOUDINARY_VIDEO_UPLOAD_PRESET"
        : "CLOUDINARY_IMAGE_UPLOAD_PRESET",
    ),
    public_id: `lms/courses/${courseId}/${randomUUID()}`,
    overwrite: "false" as const,
  };
  const serialized = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const signature = createHash("sha256")
    .update(serialized + secret)
    .digest("hex");
  return { cloudName, apiKey, resourceType, params, signature };
}
