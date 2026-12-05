import { Download, ExternalLink, FileText } from "lucide-react";
import { useCertificatePdf } from "./certificate-pdf-context";
import { toast } from "@/components/shared/toast";

export function CertificateDownloads() {
  const pdf = useCertificatePdf();
  const state = pdf?.state;
  const ready = state && !("error" in state) ? state : null;
  const size = ready
    ? new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
        ready.bytes / 1024,
      )
    : null;
  return (
    <section
      className="certificates-panel certificates-downloads"
      aria-labelledby="certificate-download-title"
    >
      <h2 id="certificate-download-title">
        <Download size={17} aria-hidden="true" /> Tùy chọn tải về
      </h2>
      {ready ? (
        <>
          <a
            className="certificates-download-primary"
            href={ready.url}
            download={`chung-chi-${pdf!.certificateId}.pdf`}
            aria-label="Tải PDF"
            onClick={() => toast.info("Đã bắt đầu tải bản PDF chứng chỉ.")}
          >
            <FileText size={25} aria-hidden="true" />
            <span>
              <strong>Tải bản PDF</strong>
              <small>PDF · {size} KB</small>
            </span>
            <Download size={17} aria-hidden="true" />
          </a>
          <a
            className="certificates-download-secondary"
            href={ready.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={18} aria-hidden="true" /> Mở bản PDF lớn
          </a>
        </>
      ) : (
        <p className="certificates-note">
          {state && "error" in state
            ? "Chưa tải được PDF. Bạn có thể thử lại ở vùng xem chứng chỉ."
            : "Đang chuẩn bị bản PDF…"}
        </p>
      )}
    </section>
  );
}
