import { type NextRequest, NextResponse } from "next/server";
import { authError, serverUser } from "@/lib/auth-server";
import {
  findOwnedCourse,
  loadCourseAuthoring,
} from "@/services/course-authoring.server";
import { ApiClientError } from "@/lib/api-client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const result = await serverUser();
    if (!result.user)
      return authError(
        result.status,
        "UNAUTHORIZED",
        "Không thể xác minh phiên đăng nhập.",
      );
    if (result.user.role !== "INSTRUCTOR")
      return authError(403, "FORBIDDEN", "Chỉ giảng viên được soạn khóa học.");
    const { courseId } = await params;
    const course = await findOwnedCourse(courseId, result.user);
    if (!course)
      return authError(404, "NOT_FOUND", "Không tìm thấy khóa học của bạn.");
    const revisionId =
      request.nextUrl.searchParams.get("revisionId") ?? undefined;
    if (revisionId && !/^[0-9a-f-]{36}$/i.test(revisionId))
      return authError(400, "VALIDATION_ERROR", "ID bản sửa không hợp lệ.");
    const data = await loadCourseAuthoring(course, revisionId);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return authError(
      error instanceof ApiClientError ? error.status : 503,
      error instanceof ApiClientError
        ? (error.code ?? "UPSTREAM_ERROR")
        : "SERVICE_UNAVAILABLE",
      "Không tải được dữ liệu soạn khóa học.",
    );
  }
}
