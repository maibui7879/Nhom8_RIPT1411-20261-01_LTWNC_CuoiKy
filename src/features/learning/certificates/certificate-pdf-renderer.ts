export interface CertificateRenderRequest {
  data: ArrayBuffer;
  width: number;
}

export type CertificateRenderResponse =
  | { kind: "certificate-render"; bitmap: ImageBitmap; description: string }
  | { kind: "certificate-render"; error: string };

function inWorker(
  data: ArrayBuffer,
  width: number,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./certificate-render.worker.ts", import.meta.url),
      { type: "module" },
    );
    const cleanup = () => {
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      worker.terminate();
    };
    const abort = () => {
      cleanup();
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("PDF worker timed out"));
    }, 20_000);
    worker.onmessage = ({
      data: result,
    }: MessageEvent<CertificateRenderResponse>) => {
      if (!result || result.kind !== "certificate-render") return;
      cleanup();
      if ("error" in result) {
        reject(new Error(result.error));
        return;
      }
      try {
        signal.throwIfAborted();
        canvas.width = result.bitmap.width;
        canvas.height = result.bitmap.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(result.bitmap, 0, 0);
        resolve(result.description);
      } catch (error) {
        reject(error);
      } finally {
        result.bitmap.close();
      }
    };
    worker.onerror = () => {
      cleanup();
      reject(new Error("PDF worker failed"));
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    worker.postMessage({ data, width } satisfies CertificateRenderRequest, [
      data,
    ]);
  });
}

/** Parse/render off the UI thread; retain the accurate renderer for older browsers. */
export async function renderCertificatePdf(
  pdf: Blob,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
) {
  const width = Math.min(
    1600,
    Math.ceil(
      (canvas.parentElement?.clientWidth || 600) *
        Math.min(window.devicePixelRatio || 1, 2),
    ),
  );
  signal.throwIfAborted();
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    try {
      const data = await pdf.arrayBuffer();
      signal.throwIfAborted();
      const description = await inWorker(data, width, canvas, signal);
      return { description, renderer: "worker" as const };
    } catch {
      signal.throwIfAborted();
    }
  }
  const { renderOnMainThread } = await import("./certificate-pdf-fallback");
  signal.throwIfAborted();
  const description = await renderOnMainThread(pdf, width, canvas, signal);
  return { description, renderer: "main" as const };
}
