import { useEffect, useRef, useState } from "react";
import {
  renderCertificatePdf,
  type preparePdfWorker,
} from "./certificate-pdf-renderer";
import { CertificateLoading } from "./certificate-states";

/** Draw the downloaded PDF itself; never reconstruct certificate fields in HTML. */
export function CertificatePdfPreview({
  pdf,
  worker,
}: {
  pdf: Blob;
  worker?: ReturnType<typeof preparePdfWorker>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [description, setDescription] = useState("");
  const [renderer, setRenderer] = useState<"worker" | "main">();
  useEffect(() => {
    const controller = new AbortController();
    const target = canvas.current;
    if (!target) return;
    void renderCertificatePdf(pdf, target, controller.signal, worker)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDescription(result.description);
        setRenderer(result.renderer);
        setReady(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [pdf, worker]);
  return (
    <div
      className="certificates-pdf-viewer"
      aria-busy={!ready && !failed}
      data-renderer={renderer}
    >
      {failed ? (
        <p role="alert">
          Chưa hiển thị được bản xem trước. Bạn có thể tải PDF hoặc mở bản lớn ở
          phía trên.
        </p>
      ) : (
        <>
          {!ready && (
            <CertificateLoading>Đang hiển thị nội dung PDF…</CertificateLoading>
          )}
          <canvas
            ref={canvas}
            hidden={!ready}
            role="img"
            aria-label={description || "Bản PDF chứng chỉ chính thức"}
          />
        </>
      )}
    </div>
  );
}
