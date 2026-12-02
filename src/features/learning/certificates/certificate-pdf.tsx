import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { learningService } from "@/services/learning.service";
import { CertificateError, CertificateLoading } from "./certificate-states";
import { certificateSignal } from "./certificates.utils";
import { CertificatePdfPreview } from "./certificate-pdf-preview";

type PdfState =
  { url: string; bytes: number; pdf: Blob } | { error: unknown } | null;

/** Mounted separately for each certificate. Blob URLs never survive selection/account changes. */
export function CertificatePdf({ certificateId }: { certificateId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<PdfState>(null);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let url: string | undefined;
    void (async () => {
      try {
        const pdf = await learningService.downloadCertificate(
          certificateId,
          certificateSignal(controller.signal),
        );
        if (!pdf.size || (await pdf.slice(0, 5).text()) !== "%PDF-")
          throw new Error("Invalid PDF response");
        if (!active) return;
        url = URL.createObjectURL(
          pdf.type === "application/pdf"
            ? pdf
            : new Blob([pdf], { type: "application/pdf" }),
        );
        setState({ url, bytes: pdf.size, pdf });
      } catch (error) {
        if (active && !controller.signal.aborted) setState({ error });
      }
    })();
    return () => {
      active = false;
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [certificateId, attempt]);

  if (!state)
    return (
      <div className="certificates-pdf-placeholder">
        <FileText size={28} aria-hidden="true" />
        <CertificateLoading>Đang tải bản PDF của chứng chỉ…</CertificateLoading>
      </div>
    );
  if ("error" in state)
    return (
      <div className="certificates-pdf-placeholder">
        <CertificateError
          error={state.error}
          retry={() => {
            setState(null);
            setAttempt((v) => v + 1);
          }}
        />
      </div>
    );
  const size = new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 1,
  }).format(state.bytes / 1024);
  return (
    <>
      <div className="certificates-pdf-toolbar">
        <span>
          <FileText size={16} aria-hidden="true" /> PDF · {size} KB
        </span>
        <a href={state.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> Mở bản lớn
        </a>
        <a
          className="certificates-primary"
          href={state.url}
          download={`chung-chi-${certificateId}.pdf`}
        >
          <Download size={16} aria-hidden="true" /> Tải PDF
        </a>
      </div>
      <CertificatePdfPreview pdf={state.pdf} />
    </>
  );
}
