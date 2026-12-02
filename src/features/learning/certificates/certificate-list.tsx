import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CertificateData } from "@/lib/contracts/learning";
import type { PageData } from "@/lib/types";
import { certificateDate, certificateStatuses } from "./certificates.utils";

export function CertificateList({
  data,
  selectedId,
  selectedCertificate,
  onSelect,
  onPage,
}: {
  data: PageData<CertificateData>;
  selectedId: string;
  selectedCertificate?: CertificateData | null;
  onSelect: (id: string) => void;
  onPage: (page: number) => void;
}) {
  return (
    <section
      className="certificates-picker certificates-panel"
      aria-label="Chứng chỉ của bạn"
    >
      <div>
        <label htmlFor="certificate-selection">
          Chứng chỉ của bạn <span>({data.total})</span>
        </label>
        <select
          id="certificate-selection"
          disabled={!data.items.length}
          value={
            data.items.some((c) => c.id === selectedId) ||
            selectedCertificate?.id === selectedId
              ? selectedId
              : ""
          }
          onChange={(e) => onSelect(e.target.value)}
        >
          {!data.items.length ? (
            <option value="">Chưa có chứng chỉ</option>
          ) : (
            <>
              <option value="" disabled>
                Chọn chứng chỉ trên trang này
              </option>
              {selectedCertificate &&
                !data.items.some((c) => c.id === selectedCertificate.id) && (
                  <option value={selectedCertificate.id}>
                    Đang xem:{" "}
                    {selectedCertificate.courseTitle?.trim() ||
                      `Khóa ${selectedCertificate.courseId.slice(0, 8)}`}{" "}
                    · v{selectedCertificate.contentVersion} ·{" "}
                    {certificateStatuses[selectedCertificate.status].label}{" "}
                    (ngoài trang này)
                  </option>
                )}
              {data.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseTitle?.trim() || `Khóa ${c.courseId.slice(0, 8)}`} ·
                  v{c.contentVersion} · {certificateDate(c.issuedAt)} ·{" "}
                  {certificateStatuses[c.status].label}
                </option>
              ))}
            </>
          )}
        </select>
      </div>
      {data.total > data.limit && (
        <nav aria-label="Phân trang chứng chỉ" className="certificates-pager">
          <button
            type="button"
            disabled={data.page === 1}
            onClick={() => onPage(data.page - 1)}
            aria-label="Trang chứng chỉ trước"
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Trang {data.page}/{Math.max(1, Math.ceil(data.total / data.limit))}
          </span>
          <button
            type="button"
            disabled={data.page * data.limit >= data.total}
            onClick={() => onPage(data.page + 1)}
            aria-label="Trang chứng chỉ sau"
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
