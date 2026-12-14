import { ExternalLink, FileText } from "lucide-react";
import { CertificateError, CertificateLoading } from "./certificate-states";
import { CertificatePdfPreview } from "./certificate-pdf-preview";
import {
  CertificatePdfProvider,
  useCertificatePdf,
} from "./certificate-pdf-context";
import { CertificateDownloads } from "./certificate-downloads";

/** The page rail and preview share one provider; standalone use remains supported. */
export function CertificatePdf({ certificateId }: { certificateId: string }) {
  const context = useCertificatePdf();
  if (context?.certificateId === certificateId) return <PdfContent />;
  return (
    <CertificatePdfProvider key={certificateId} certificateId={certificateId}>
      <PdfContent />
      <CertificateDownloads />
    </CertificatePdfProvider>
  );
}

function PdfContent() {
  const { state, retry } = useCertificatePdf()!;

  if (!state)
    return (
      <div className="certificates-pdf-placeholder certificates-pdf-frame">
        <FileText size={28} aria-hidden="true" />
        <CertificateLoading>Đang tải bản PDF của chứng chỉ…</CertificateLoading>
      </div>
    );
  if ("error" in state)
    return (
      <div className="certificates-pdf-placeholder certificates-pdf-frame">
        <CertificateError error={state.error} retry={retry} />
      </div>
    );
  return (
    <>
      <CertificatePdfPreview pdf={state.pdf} worker={state.worker} />
      <footer className="certificates-preview-footer">
        <span>
          <FileText size={14} aria-hidden="true" /> Bản PDF chính thức
        </span>
        <a href={state.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" /> Mở bản lớn
        </a>
      </footer>
    </>
  );
}
