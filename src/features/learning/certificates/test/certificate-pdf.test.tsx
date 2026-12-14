import { Blob as NodeBlob } from "node:buffer";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { CertificatePdf } from "../certificate-pdf";
import { CertificatePdfProvider } from "../certificate-pdf-context";
import { CertificateDownloads } from "../certificate-downloads";
import { deferred } from "./certificates.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: { downloadCertificate: vi.fn() },
}));
vi.mock("../certificate-pdf-preview", () => ({
  CertificatePdfPreview: () => <canvas aria-label="PDF bytes preview" />,
}));
const pdf = (text = "%PDF-1.7 real downloaded bytes") =>
  new NodeBlob([text], { type: "application/pdf" }) as unknown as Blob;

it("CERT-02 preview and download rail share one request and one PDF URL", async () => {
  vi.mocked(learningService.downloadCertificate).mockResolvedValue(pdf());
  render(
    <CertificatePdfProvider certificateId="shared">
      <CertificatePdf certificateId="shared" />
      <CertificateDownloads />
    </CertificatePdfProvider>,
  );
  expect(await screen.findByRole("link", { name: "Tải PDF" })).toHaveAttribute(
    "href",
    "blob:real-pdf",
  );
  expect(screen.getByRole("link", { name: "Mở bản lớn" })).toHaveAttribute(
    "href",
    "blob:real-pdf",
  );
  expect(learningService.downloadCertificate).toHaveBeenCalledOnce();
  expect(URL.createObjectURL).toHaveBeenCalledOnce();
});
beforeEach(() => {
  vi.resetAllMocks();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:real-pdf"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("CERT-02 starts the renderer during download and releases it on cancellation", () => {
  const terminate = vi.fn();
  const WorkerMock = vi.fn(
    class {
      terminate = terminate;
    },
  );
  vi.stubGlobal("Worker", WorkerMock);
  vi.stubGlobal("OffscreenCanvas", class {});
  vi.mocked(learningService.downloadCertificate).mockReturnValueOnce(
    deferred<Blob>().promise,
  );
  const { unmount } = render(<CertificatePdf certificateId="pending" />);
  expect(WorkerMock).toHaveBeenCalledOnce();
  expect(terminate).not.toHaveBeenCalled();
  unmount();
  expect(terminate).toHaveBeenCalledOnce();
});
it("CERT-02 previews and downloads the exact server PDF; releases URL on unmount", async () => {
  const binary = pdf();
  vi.mocked(learningService.downloadCertificate).mockResolvedValue(binary);
  const { container, unmount } = render(
    <CertificatePdf certificateId="issued" />,
  );
  const link = await screen.findByRole("link", { name: "Tải PDF" });
  expect(link).toHaveAttribute("href", "blob:real-pdf");
  expect(link).toHaveAttribute("download", "chung-chi-issued.pdf");
  expect(URL.createObjectURL).toHaveBeenCalledWith(binary);
  expect(container.querySelector("canvas")).toHaveAttribute(
    "aria-label",
    "PDF bytes preview",
  );
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:real-pdf");
});
it.each(["", '{"error":"not a PDF"}'])(
  "CERT-02 refuses invalid binary and supports retry: %s",
  async (invalid) => {
    vi.mocked(learningService.downloadCertificate)
      .mockResolvedValueOnce(pdf(invalid))
      .mockResolvedValueOnce(pdf());
    render(<CertificatePdf certificateId="issued" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("PDF hợp lệ");
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("link", { name: "Tải PDF" })).toBeVisible();
  },
);
it("CERT-02 a late response from the old certificate cannot replace the new preview", async () => {
  const old = deferred<Blob>();
  vi.mocked(learningService.downloadCertificate)
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce(pdf());
  const { rerender } = render(<CertificatePdf key="old" certificateId="old" />);
  rerender(<CertificatePdf key="new" certificateId="new" />);
  await screen.findByRole("link", { name: "Tải PDF" });
  await act(async () => old.resolve(pdf()));
  await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledOnce());
  expect(screen.getByRole("link", { name: "Tải PDF" })).toHaveAttribute(
    "download",
    "chung-chi-new.pdf",
  );
});
