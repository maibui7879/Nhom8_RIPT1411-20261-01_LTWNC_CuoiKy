import { ApiClientError } from "@/lib/api-client";
import type { CertificateStatus } from "@/lib/contracts/learning";
import { getGatewayBaseUrl } from "@/lib/gateway-config";

export const certificateStatuses: Record<
  CertificateStatus,
  { label: string; description: string }
> = {
  ACTIVE: {
    label: "Đang có hiệu lực",
    description: "Chứng chỉ hiện hành của phiên bản đã được cấp.",
  },
  SUPERSEDED: {
    label: "Đã được thay thế",
    description:
      "Bản lịch sử. Chứng chỉ mới đã được cấp cho phiên bản khóa học mới hơn.",
  },
  REVOKED: {
    label: "Đã thu hồi",
    description: "Chứng chỉ không còn hợp lệ và không thể tải PDF.",
  },
};
export function certificateDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);
}
export const certificateSignal = (signal: AbortSignal) =>
  AbortSignal.any([signal, AbortSignal.timeout(20_000)]);
export function createCertificateKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
export const verificationLink = (code: string) =>
  new URL(
    `/api/v1/certificates/verify/${encodeURIComponent(code)}`,
    process.env.NEXT_PUBLIC_API_URL?.trim() || getGatewayBaseUrl(),
  ).href;
export function certificateError(error: unknown): string {
  if (error instanceof Error && error.message === "Invalid PDF response")
    return "Máy chủ chưa trả về file PDF hợp lệ. Vui lòng thử lại.";
  if (error instanceof ApiClientError) {
    if (error.code === "CERTIFICATE_NOT_ELIGIBLE")
      return "Chưa đủ điều kiện cấp chứng chỉ cho phiên bản đang học, hoặc khóa học chưa bật cấp chứng chỉ.";
    if (error.code === "CERTIFICATE_REVOKED")
      return "Chứng chỉ đã bị thu hồi. Không thể tải hoặc yêu cầu cấp lại cùng phiên bản.";
    if (error.code === "ENROLLMENT_REQUIRED")
      return "Bạn cần có lượt ghi danh hợp lệ vào khóa học này.";
    if (error.status === 401)
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    if (error.status === 403)
      return "Bạn không có quyền thực hiện thao tác này.";
    if (error.status === 404)
      return "Không tìm thấy chứng chỉ thuộc tài khoản của bạn.";
    if (error.status === 429)
      return "Có quá nhiều yêu cầu. Vui lòng chờ một lát rồi thử lại.";
    if (error.status === 504)
      return "Máy chủ phản hồi quá chậm. Vui lòng thử lại.";
  }
  if (error instanceof DOMException && error.name === "TimeoutError")
    return "Máy chủ phản hồi quá chậm. Vui lòng thử lại.";
  return "Chưa tải được dữ liệu chứng chỉ. Kiểm tra kết nối và thử lại.";
}
