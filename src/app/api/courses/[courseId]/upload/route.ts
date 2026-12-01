import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { authError, isSameOrigin, serverUser } from "@/lib/auth-server";
import {
  findOwnedCourse,
  getOwnedRevision,
} from "@/services/course-authoring.server";
import {
  createCloudinaryUploadSignature,
  CloudinaryError,
  verifyCloudinaryAsset,
} from "@/lib/cloudinary/server";
import { BodyTooLarge, readBody } from "@/lib/request-body";
import { ApiClientError } from "@/lib/api-client";

const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("sign"),
      resourceType: z.enum(["image", "video"]),
      revisionId: z.string().uuid().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal("verify"),
      resourceType: z.enum(["image", "video"]),
      publicId: z.string().min(1).max(300),
      revisionId: z.string().uuid().optional(),
    })
    .strict(),
]);
const requests = new Map<string, { count: number; until: number }>();
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  if (!isSameOrigin(request))
    return authError(403, "FORBIDDEN", "Origin không hợp lệ.");
  try {
    const session = await serverUser();
    if (!session.user)
      return authError(
        session.status,
        "UNAUTHORIZED",
        "Phiên đăng nhập không hợp lệ.",
      );
    if (
      session.user.role !== "INSTRUCTOR" ||
      session.user.status === "INACTIVE"
    )
      return authError(403, "FORBIDDEN", "Chỉ giảng viên được upload.");
    const now = Date.now();
    for (const [id, row] of requests) if (row.until < now) requests.delete(id);
    const previous = requests.get(session.user.id);
    if ((previous?.count ?? 0) >= 60 || (!previous && requests.size >= 4096))
      return authError(
        429,
        "RATE_LIMITED",
        "Quá nhiều yêu cầu upload. Thử lại sau một phút.",
      );
    requests.set(session.user.id, {
      count: (previous?.count ?? 0) + 1,
      until: previous?.until ?? now + 60000,
    });
    const input = schema.safeParse(
      JSON.parse(new TextDecoder().decode(await readBody(request, 4096))),
    );
    if (!input.success)
      return authError(400, "VALIDATION_ERROR", "Yêu cầu upload không hợp lệ.");
    const { courseId } = await params;
    const course = await findOwnedCourse(courseId, session.user);
    if (!course)
      return authError(404, "NOT_FOUND", "Không tìm thấy khóa học của bạn.");
    const revision = input.data.revisionId
      ? await getOwnedRevision(courseId, input.data.revisionId)
      : null;
    if (revision && input.data.resourceType !== "video")
      return authError(
        400,
        "VALIDATION_ERROR",
        "Bản sửa hiện chỉ hỗ trợ upload video giáo trình.",
      );
    if (
      revision
        ? course.status !== "PUBLISHED" ||
          !["DRAFT", "REJECTED"].includes(revision.status)
        : !["DRAFT", "REJECTED"].includes(course.status)
    )
      return authError(
        409,
        "INVALID_COURSE_TRANSITION",
        "Khóa học hiện không cho phép chỉnh sửa.",
      );
    const data =
      input.data.action === "sign"
        ? createCloudinaryUploadSignature({
            courseId,
            resourceType: input.data.resourceType,
          })
        : await verifyCloudinaryAsset(
            courseId,
            input.data.resourceType,
            input.data.publicId,
          );
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryError)
      return authError(error.status, error.code, error.message);
    if (error instanceof Error && error.name === "TimeoutError")
      return authError(
        504,
        "UPLOAD_VERIFICATION_TIMEOUT",
        "Cloudinary phản hồi chậm khi xác minh file. Vui lòng thử lại.",
      );
    if (error instanceof BodyTooLarge)
      return authError(413, "PAYLOAD_TOO_LARGE", "Request quá lớn.");
    if (error instanceof SyntaxError)
      return authError(400, "VALIDATION_ERROR", "JSON không hợp lệ.");
    if (error instanceof ApiClientError)
      return authError(
        error.status,
        error.code ?? "UPSTREAM_ERROR",
        error.message,
      );
    return authError(
      503,
      "UPLOAD_UNAVAILABLE",
      "Không thể hoàn tất yêu cầu upload. Vui lòng thử lại.",
    );
  }
}
