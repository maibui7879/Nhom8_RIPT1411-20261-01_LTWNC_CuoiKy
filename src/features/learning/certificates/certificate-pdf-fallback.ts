import type { PDFDocumentLoadingTask, RenderTask } from "unpdf/pdfjs";

export async function renderOnMainThread(
  pdf: Blob,
  width: number,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  let document: PDFDocumentLoadingTask | undefined;
  let render: RenderTask | undefined;
  let destruction: Promise<void> | undefined;
  const destroy = () => {
    if (document) destruction ??= document.destroy().catch(() => undefined);
    return destruction;
  };
  const abort = () => {
    render?.cancel();
    void destroy();
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    const [{ getDocument }, bytes] = await Promise.all([
      import("unpdf/pdfjs"),
      pdf.arrayBuffer(),
    ]);
    signal.throwIfAborted();
    document = getDocument({ data: new Uint8Array(bytes) });
    const parsed = await document.promise;
    signal.throwIfAborted();
    if (parsed.numPages !== 1) throw new Error("Unexpected certificate pages");
    const page = await parsed.getPage(1);
    signal.throwIfAborted();
    const viewport = page.getViewport({
      scale: width / page.getViewport({ scale: 1 }).width,
    });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    render = page.render({ canvas, viewport });
    const text = await page.getTextContent();
    await render.promise;
    signal.throwIfAborted();
    return text.items.map((item) => ("str" in item ? item.str : "")).join(" ");
  } finally {
    signal.removeEventListener("abort", abort);
    await destroy();
  }
}
