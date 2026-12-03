"use client";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { reportError } from "./reports.utils";

export function ReportError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="learning-reports-error" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <p>{reportError(error)}</p>
      {error instanceof ApiClientError && error.requestId && (
        <small>Mã hỗ trợ: {error.requestId}</small>
      )}
      {error instanceof ApiClientError && error.status === 401 ? (
        <Link href="/login?next=%2Fdashboard%2Finstructor%2Freports">
          Đăng nhập lại
        </Link>
      ) : (
        <button type="button" onClick={retry}>
          <RefreshCw size={14} aria-hidden="true" />
          Thử lại
        </button>
      )}
    </div>
  );
}

export function ReportLoading({
  label = "Đang tải dữ liệu báo cáo…",
}: {
  label?: string;
}) {
  return (
    <p className="learning-reports-loading" role="status">
      {label}
    </p>
  );
}
