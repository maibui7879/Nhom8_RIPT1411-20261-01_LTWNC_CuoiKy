import { Blob as NodeBlob } from "node:buffer";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getDocument } from "unpdf/pdfjs";
import { CertificatePdfPreview } from "../certificate-pdf-preview";
import { deferred } from "./certificates.fixture";
vi.mock("unpdf/pdfjs", () => ({ getDocument: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);
const blob = () => new NodeBlob(["%PDF-actual"]) as unknown as Blob;
it.each([
  [842, 595],
  [595, 842],
])(
  "CERT-02 renders actual binary and Vietnamese text at %sx%s",
  async (width, height) => {
    const destroy = vi.fn(async () => undefined),
      cancel = vi.fn(),
      draw = vi.fn(() => ({ promise: Promise.resolve(), cancel }));
    vi.mocked(getDocument).mockReturnValue({
      destroy,
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => ({
          getViewport: ({ scale }: { scale: number }) => ({
            width: width * scale,
            height: height * scale,
          }),
          render: draw,
          getTextContent: async () => ({
            items: [
              { str: "Học viên thử Learning" },
              { str: "Khóa học tiếng Việt" },
            ],
          }),
        }),
      }),
    } as unknown as ReturnType<typeof getDocument>);
    const { unmount } = render(<CertificatePdfPreview pdf={blob()} />);
    expect(
      await screen.findByRole("img", {
        name: "Học viên thử Learning Khóa học tiếng Việt",
      }),
    ).toBeVisible();
    expect(draw).toHaveBeenCalledOnce();
    const canvas = screen.getByRole("img") as HTMLCanvasElement;
    expect(canvas.width).toBeLessThanOrEqual(1600);
    expect(canvas.width / canvas.height).toBeCloseTo(width / height, 2);
    expect(getDocument).toHaveBeenCalledWith({
      data: new Uint8Array(await blob().arrayBuffer()),
    });
    unmount();
    expect(cancel).not.toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledOnce();
  },
);
it("CERT-02 failed parsing has an actionable fallback, never a blank preview", async () => {
  vi.mocked(getDocument).mockReturnValue({
    promise: Promise.reject(new Error("corrupt PDF")),
    destroy: vi.fn(async () => undefined),
  } as unknown as ReturnType<typeof getDocument>);
  render(<CertificatePdfPreview pdf={blob()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "tải PDF hoặc mở bản lớn",
  );
});
it("CERT-02 leaving during parsing destroys the task without drawing stale content", async () => {
  const parsed = deferred<{
    numPages: number;
    getPage: ReturnType<typeof vi.fn>;
  }>();
  const destroy = vi.fn(async () => undefined),
    getPage = vi.fn(async () => ({}));
  vi.mocked(getDocument).mockReturnValue({
    promise: parsed.promise,
    destroy,
  } as unknown as ReturnType<typeof getDocument>);
  const { unmount } = render(<CertificatePdfPreview pdf={blob()} />);
  await act(async () => {
    await Promise.resolve();
  });
  unmount();
  await act(async () => parsed.resolve({ numPages: 1, getPage }));
  expect(destroy).toHaveBeenCalledOnce();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(getPage).not.toHaveBeenCalled();
});
