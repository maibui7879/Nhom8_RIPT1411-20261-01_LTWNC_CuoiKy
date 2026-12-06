import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authError, isSameOrigin, serverUser } from "@/lib/auth-server";
import { BodyTooLarge, readBody } from "@/lib/request-body";

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sign") }).strict(),
  z
    .object({
      action: z.literal("verify"),
      publicId: z.string().min(1).max(300),
    })
    .strict(),
]);

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Thiếu cấu hình biến môi trường ${name}.`);
  }
  return value;
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return authError(403, "FORBIDDEN", "Origin không hợp lệ.");
  }

  try {
    const session = await serverUser();
    if (!session.user) {
      return authError(
        session.status,
        "UNAUTHORIZED",
        "Phiên đăng nhập không hợp lệ.",
      );
    }

    const rawBody = await readBody(request, 4096);
    const parsed = requestSchema.safeParse(
      JSON.parse(new TextDecoder().decode(rawBody)),
    );
    if (!parsed.success) {
      return authError(
        400,
        "VALIDATION_ERROR",
        "Yêu cầu tải ảnh không hợp lệ.",
      );
    }

    const cloudName = requiredEnv("CLOUDINARY_CLOUD_NAME");
    const apiKey = requiredEnv("CLOUDINARY_API_KEY");
    const apiSecret = requiredEnv("CLOUDINARY_API_SECRET");
    const uploadPreset =
      process.env.CLOUDINARY_IMAGE_UPLOAD_PRESET?.trim() || "ml_default";

    const prefix = `lms/avatars/${session.user.id}/`;

    if (parsed.data.action === "sign") {
      const timestamp = Math.floor(Date.now() / 1000);
      const publicId = `${prefix}${randomUUID()}`;
      const params = {
        overwrite: "false" as const,
        public_id: publicId,
        timestamp,
        upload_preset: uploadPreset,
      };

      const toSign = Object.entries(params)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v}`)
        .join("&");

      const signature = createHash("sha256")
        .update(`${toSign}${apiSecret}`)
        .digest("hex");

      return NextResponse.json(
        {
          cloudName,
          apiKey,
          resourceType: "image",
          signature,
          params: {
            timestamp,
            upload_preset: uploadPreset,
            public_id: publicId,
            overwrite: "false",
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (
      !parsed.data.publicId.startsWith(prefix) ||
      !/^[a-zA-Z0-9_/-]+$/.test(parsed.data.publicId)
    ) {
      return authError(400, "VALIDATION_ERROR", "Mã ảnh không hợp lệ.");
    }

    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const verifyRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/image/upload/${encodeURIComponent(parsed.data.publicId)}`,
      {
        headers: { Authorization: `Basic ${auth}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      },
    );

    if (!verifyRes.ok) {
      return authError(
        502,
        "CLOUDINARY_VERIFICATION_FAILED",
        "Không thể xác minh ảnh trên Cloudinary. Vui lòng thử lại.",
      );
    }

    const asset = z
      .object({
        public_id: z.literal(parsed.data.publicId),
        secure_url: z.url().startsWith("https://"),
      })
      .parse(await verifyRes.json());

    return NextResponse.json(
      { secure_url: asset.secure_url },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      return authError(413, "PAYLOAD_TOO_LARGE", "Dữ liệu gửi lên quá lớn.");
    }
    if (error instanceof SyntaxError) {
      return authError(400, "VALIDATION_ERROR", "Dữ liệu JSON không hợp lệ.");
    }
    const message =
      error instanceof Error
        ? error.message
        : "Không thể hoàn tất tải ảnh đại diện.";
    return authError(500, "UPLOAD_UNAVAILABLE", message);
  }
}
