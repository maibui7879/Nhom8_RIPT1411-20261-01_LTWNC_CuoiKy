import { useState } from "react";
import { Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { toast } from "@/components/shared/toast";
import type { CertificateVerificationData } from "@/lib/contracts/learning";
import { verificationLink } from "./certificates.utils";
import { CertificateError, CertificateLoading } from "./certificate-states";

export function CertificateVerification({
  code,
  data,
  pending,
  error,
  refresh,
  fetching,
}: {
  code: string;
  data?: CertificateVerificationData;
  pending: boolean;
  error: unknown;
  refresh: () => void | Promise<{ isError: boolean; error: unknown }>;
  fetching: boolean;
}) {
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const link = verificationLink(code);
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(link, window.location.origin).href,
      );
      setCopyMessage("Đã sao chép liên kết xác minh.");
      toast.success("Đã sao chép liên kết xác minh.");
    } catch {
      setCopyMessage(
        "Không thể sao chép tự động. Bạn có thể mở liên kết xác minh bên dưới.",
      );
      toast.error("Không thể sao chép liên kết. Vui lòng thử lại.");
    }
  }
  async function check() {
    try {
      const result = await refresh();
      if (result?.isError)
        toast.error("Chưa kiểm tra được trạng thái chứng chỉ.");
      else if (result) toast.success("Đã kiểm tra trạng thái chứng chỉ.");
    } catch {
      toast.error("Chưa kiểm tra được trạng thái chứng chỉ.");
    }
  }
  const message =
    data?.status === "REVOKED"
      ? "Không hợp lệ — chứng chỉ đã thu hồi."
      : data?.valid && data.status === "ACTIVE"
        ? "Đã xác minh — đây là bản hiện hành."
        : data?.valid && data.status === "SUPERSEDED"
          ? "Đã xác minh — đây là bằng chứng lịch sử, đã có bản thay thế."
          : "Không tìm thấy chứng chỉ hợp lệ theo mã này.";
  return (
    <section
      className="certificates-panel certificates-verification"
      aria-labelledby="certificate-verification-title"
    >
      <h2 id="certificate-verification-title">
        <ShieldCheck size={18} aria-hidden="true" /> Xác minh chứng chỉ
      </h2>
      {pending ? (
        <CertificateLoading>Đang kiểm tra mã xác minh…</CertificateLoading>
      ) : error ? (
        <CertificateError error={error} retry={refresh} />
      ) : (
        <p role="status">{message}</p>
      )}
      <button type="button" onClick={() => void check()} disabled={fetching}>
        {fetching ? "Đang kiểm tra…" : "Kiểm tra lại"}
      </button>
      <button type="button" onClick={() => void copy()}>
        <Copy size={15} aria-hidden="true" /> Sao chép liên kết
      </button>
      <a href={link} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={14} aria-hidden="true" /> Mở liên kết xác minh
      </a>
      {copyMessage && (
        <p className="certificates-note" role="status">
          {copyMessage}
        </p>
      )}
    </section>
  );
}
