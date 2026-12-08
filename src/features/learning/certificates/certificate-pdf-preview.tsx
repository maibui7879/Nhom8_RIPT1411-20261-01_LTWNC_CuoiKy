import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, RenderTask } from "unpdf/pdfjs";
import { CertificateLoading } from "./certificate-states";

/** Draw the downloaded PDF itself; never reconstruct certificate fields in HTML. */
export function CertificatePdfPreview({ pdf }: { pdf: Blob }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [description, setDescription] = useState("");
  useEffect(() => {
    let cancelled = false;
    let document: PDFDocumentLoadingTask | undefined;
    let render: RenderTask | undefined;
    void (async () => {
      try {
        const [{ getDocument }, bytes] = await Promise.all([
          import("unpdf/pdfjs"),
          pdf.arrayBuffer(),
        ]);
        if (cancelled) return;
        document = getDocument({ data: new Uint8Array(bytes) });
        const parsed = await document.promise;
        // Existing landscape documents and the new portrait template are both immutable PDFs.
        if (parsed.numPages !== 1)
          throw new Error("Unexpected certificate pages");
        const page = await parsed.getPage(1);
        if (cancelled || !canvas.current) return;
        const width = canvas.current.parentElement?.clientWidth || 600;
        const density = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({
          scale:
            Math.min(1600, Math.ceil(width * density)) /
            page.getViewport({ scale: 1 }).width,
        });
        canvas.current.width = Math.ceil(viewport.width);
        canvas.current.height = Math.ceil(viewport.height);
        render = page.render({ canvas: canvas.current, viewport });
        const text = await page.getTextContent();
        await render.promise;
        if (!cancelled) {
          setDescription(
            text.items.map((item) => ("str" in item ? item.str : "")).join(" "),
          );
          setReady(true);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      render?.cancel();
      void document?.destroy().catch(() => undefined);
    };
  }, [pdf]);
  return (
    <div className="certificates-pdf-viewer" aria-busy={!ready && !failed}>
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
