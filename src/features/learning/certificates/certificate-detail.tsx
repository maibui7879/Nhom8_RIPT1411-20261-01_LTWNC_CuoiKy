import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  CertificateData,
  CertificateStatus,
} from "@/lib/contracts/learning";
import { learningService } from "@/services/learning.service";
import {
  certificateDate,
  certificateSignal,
  certificateStatuses,
} from "./certificates.utils";
import { CertificatePdf } from "./certificate-pdf";
import { CertificateVerification } from "./certificate-verification";
import { CertificatePdfProvider } from "./certificate-pdf-context";
import { CertificateDownloads } from "./certificate-downloads";
import { CalendarDays, FileCheck2, Layers3 } from "lucide-react";

export function CertificateDetail({
  viewerId,
  certificate,
  onSelect,
  children,
}: {
  viewerId: string;
  certificate: CertificateData;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const verification = useQuery({
    queryKey: [
      "learning-certificates",
      viewerId,
      "verify",
      certificate.verificationCode,
    ],
    queryFn: ({ signal }) =>
      learningService.verifyCertificate(
        certificate.verificationCode,
        certificateSignal(signal),
      ),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  // Status transitions only move forward; never restore an older ACTIVE view.
  const status: CertificateStatus =
    certificate.status === "REVOKED" || verification.data?.status === "REVOKED"
      ? "REVOKED"
      : certificate.status === "SUPERSEDED" ||
          verification.data?.status === "SUPERSEDED"
        ? "SUPERSEDED"
        : "ACTIVE";
  const title =
    certificate.courseTitle?.trim() ||
    verification.data?.courseTitle ||
    "Chứng chỉ hoàn thành khóa học";
  const verified = verification.data
    ? {
        ...verification.data,
        status,
        valid: status === "REVOKED" ? false : verification.data.valid,
      }
    : undefined;
  const content = (
    <div className="certificates-detail-grid">
      <div className="certificates-main">
        <section
          className="certificates-panel certificates-document"
          aria-label="Chứng chỉ đang xem"
        >
          <header>
            <h2>{title}</h2>
            <span
              className={`certificate-status status-${status.toLowerCase()}`}
            >
              {certificateStatuses[status].label}
            </span>
          </header>
          {status === "REVOKED" ? (
            <div className="certificates-pdf-placeholder">
              <p>Chứng chỉ đã bị thu hồi.</p>
              <p className="certificates-note">
                Bản ghi được giữ trong lịch sử. Không thể xem hoặc tải PDF.
              </p>
            </div>
          ) : (
            <CertificatePdf
              key={`${certificate.id}:${status}`}
              certificateId={certificate.id}
            />
          )}
        </section>
        <section
          className="certificates-panel certificates-metadata"
          aria-labelledby="certificate-info-title"
        >
          <h2 id="certificate-info-title">
            <FileCheck2 size={18} aria-hidden="true" /> Thông tin chứng chỉ
          </h2>
          <p className="certificates-note">
            {certificateStatuses[status].description}
          </p>
          <dl>
            <div>
              <dt>
                <CalendarDays size={15} aria-hidden="true" /> Ngày cấp
              </dt>
              <dd>{certificateDate(certificate.issuedAt)}</dd>
            </div>
            <div>
              <dt>
                <Layers3 size={15} aria-hidden="true" /> Phiên bản khóa học
              </dt>
              <dd>v{certificate.contentVersion}</dd>
            </div>
            <div>
              <dt>Mã xác minh</dt>
              <dd className="certificates-code">
                {certificate.verificationCode}
              </dd>
            </div>
            <div>
              <dt>Mã chứng chỉ</dt>
              <dd className="certificates-code">{certificate.id}</dd>
            </div>
          </dl>
          {certificate.supersededByCertificateId && (
            <button
              type="button"
              onClick={() => onSelect(certificate.supersededByCertificateId!)}
            >
              Xem chứng chỉ thay thế
            </button>
          )}
        </section>
      </div>
      <aside className="certificates-side">
        {status !== "REVOKED" && <CertificateDownloads />}
        <CertificateVerification
          code={certificate.verificationCode}
          data={verified}
          pending={verification.isPending}
          error={verification.error}
          refresh={() => void verification.refetch()}
          fetching={verification.isFetching}
        />
        {children}
      </aside>
    </div>
  );
  return status === "REVOKED" ? (
    content
  ) : (
    <CertificatePdfProvider
      key={`${certificate.id}:${status}`}
      certificateId={certificate.id}
    >
      {content}
    </CertificatePdfProvider>
  );
}
