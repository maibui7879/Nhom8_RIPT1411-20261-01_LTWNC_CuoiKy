import { ApiClientError } from "@/lib/api-client";

export function authoringErrorMessage(cause: unknown) {
  if (!(cause instanceof ApiClientError))
    return cause instanceof Error ? cause.message : "Không thể lưu thay đổi.";
  if (
    cause.status === 413 ||
    ["BODY_TOO_LARGE", "PAYLOAD_TOO_LARGE"].includes(cause.code ?? "")
  )
    return "Nội dung vượt giới hạn lưu của máy chủ. Hãy chia tài liệu thành nhiều bài đọc; ngắt trang vẫn thuộc cùng một bài nên không giảm dung lượng. Nội dung đang nhập được giữ lại.";
  if (cause.status === 400 || cause.status === 422)
    return "Máy chủ từ chối dữ liệu bài học. Kiểm tra nội dung và xem chi tiết lỗi bên dưới. Tải lại dữ liệu không khắc phục lỗi dữ liệu gửi lên.";
  if (cause.status === 403)
    return "Tài khoản không có quyền thực hiện thao tác hoặc quyền đã thay đổi.";
  if (cause.status === 429)
    return "Bạn đang gửi quá nhiều yêu cầu. Chờ một lúc rồi thử lưu lại; nội dung đang nhập được giữ lại.";
  if (/^Request rejected(?:\s*\(.*\))?$/i.test(cause.message))
    return "Máy chủ đã từ chối yêu cầu. Xem mã lỗi và mã yêu cầu bên dưới để xác định nguyên nhân.";
  return cause.message;
}

export function authoringValidationIssues(
  cause: ApiClientError | null,
): string[] {
  const details = cause?.details;
  if (
    !details ||
    typeof details !== "object" ||
    !("issues" in details) ||
    !Array.isArray(details.issues)
  )
    return [];
  return details.issues
    .filter((issue): issue is string => typeof issue === "string")
    .slice(0, 8);
}
