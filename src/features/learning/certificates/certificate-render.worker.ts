import { getDocument } from "unpdf/pdfjs";
import type {
  CertificateRenderRequest,
  CertificateRenderResponse,
} from "./certificate-pdf-renderer";

class OffscreenCanvasFactory {
  getNoAlphaContext(canvas: OffscreenCanvas) {
    return canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  }
  create(width: number, height: number) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Offscreen canvas unavailable");
    return { canvas, context };
  }
  reset(entry: { canvas: OffscreenCanvas }, width: number, height: number) {
    entry.canvas.width = width;
    entry.canvas.height = height;
  }
  destroy(entry: {
    canvas: OffscreenCanvas | null;
    context: OffscreenCanvasRenderingContext2D | null;
  }) {
    if (entry.canvas) {
      entry.canvas.width = 1;
      entry.canvas.height = 1;
    }
    entry.canvas = null;
    entry.context = null;
  }
}

const worker = self as unknown as {
  onmessage: (event: MessageEvent<CertificateRenderRequest>) => void;
  postMessage: (
    message: CertificateRenderResponse,
    transfer?: Transferable[],
  ) => void;
};

worker.onmessage = async ({ data }) => {
  const task = getDocument({
    data: new Uint8Array(data.data),
    CanvasFactory: OffscreenCanvasFactory,
    disableFontFace: true,
    useSystemFonts: false,
    maxImageSize: 16_777_216,
  });
  try {
    const document = await task.promise;
    if (document.numPages !== 1)
      throw new Error("Unexpected certificate pages");
    const page = await document.getPage(1);
    const viewport = page.getViewport({
      scale: data.width / page.getViewport({ scale: 1 }).width,
    });
    if (viewport.width * viewport.height > 12_000_000)
      throw new Error("PDF preview too large");
    const canvas = new OffscreenCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height),
    );
    await page.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      viewport,
    }).promise;
    const text = await page.getTextContent();
    const bitmap = canvas.transferToImageBitmap();
    worker.postMessage(
      {
        kind: "certificate-render",
        bitmap,
        description: text.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" "),
      },
      [bitmap],
    );
  } catch (error) {
    worker.postMessage({
      kind: "certificate-render",
      error: error instanceof Error ? error.message : "Cannot render PDF",
    });
  } finally {
    await task.destroy().catch(() => undefined);
  }
};
