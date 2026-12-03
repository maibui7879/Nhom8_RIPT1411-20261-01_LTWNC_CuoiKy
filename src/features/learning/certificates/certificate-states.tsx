import Link from "next/link";
import { ApiClientError } from "@/lib/api-client";
import { certificateError } from "./certificates.utils";

export function CertificateLoading({
  children = "Đang tải chứng chỉ…",
}: {
  children?: string;
}) {
  return (
    <p className="certificates-message" role="status">
      {children}
    </p>
  );
}
export function CertificateError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="certificates-error" role="alert">
      <p>{certificateError(error)}</p>
      {error instanceof ApiClientError && error.requestId && (
        <small>Mã yêu cầu: {error.requestId}</small>
      )}
      {error instanceof ApiClientError && error.status === 401 ? (
        <Link href="/login?next=%2Fdashboard%2Fcertificates">
          Đăng nhập lại
        </Link>
      ) : (
        <button type="button" onClick={retry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
