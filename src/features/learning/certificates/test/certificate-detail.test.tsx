import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { CertificateDetail } from "../certificate-detail";
import { CertificateList } from "../certificate-list";
import { certificate, viewerId } from "./certificates.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: { verifyCertificate: vi.fn() },
}));
vi.mock("../certificate-pdf", () => ({
  CertificatePdf: ({ certificateId }: { certificateId: string }) => (
    <p>PDF {certificateId}</p>
  ),
}));
let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  vi.resetAllMocks();
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
});
afterEach(() => {
  cleanup();
  client.clear();
});
it("CERT-05 fresh QR revocation immediately removes PDF even when the list still says ACTIVE", async () => {
  vi.mocked(learningService.verifyCertificate).mockResolvedValue({
    valid: false,
    status: "REVOKED",
    courseTitle: null,
    recipientName: null,
    issuedAt: null,
  });
  render(
    <CertificateDetail
      viewerId={viewerId}
      certificate={certificate()}
      onSelect={vi.fn()}
    >
      {null}
    </CertificateDetail>,
    { wrapper },
  );
  expect(
    await screen.findByText("Không hợp lệ — chứng chỉ đã thu hồi."),
  ).toBeVisible();
  expect(screen.queryByText("PDF certificate-1")).not.toBeInTheDocument();
});
it.each(["REVOKED", "SUPERSEDED"] as const)(
  "CERT-05 stale ACTIVE verification never restores %s",
  async (status) => {
    vi.mocked(learningService.verifyCertificate).mockResolvedValue({
      valid: true,
      status: "ACTIVE",
      courseTitle: "Khóa học tiếng Việt",
      recipientName: null,
      issuedAt: "2026-12-02T00:00:00Z",
    });
    render(
      <CertificateDetail
        viewerId={viewerId}
        certificate={certificate({ status })}
        onSelect={vi.fn()}
      >
        {null}
      </CertificateDetail>,
      { wrapper },
    );
    await screen.findByText(
      status === "REVOKED"
        ? "Không hợp lệ — chứng chỉ đã thu hồi."
        : /Đã xác minh — đây là bằng chứng lịch sử/,
    );
    expect(screen.queryByText(/đây là bản hiện hành/)).not.toBeInTheDocument();
    if (status === "REVOKED")
      expect(screen.queryByText("PDF certificate-1")).not.toBeInTheDocument();
    else expect(screen.getByText("PDF certificate-1")).toBeVisible();
  },
);
it("CERT-06 replacement action selects the stored target ID", async () => {
  vi.mocked(learningService.verifyCertificate).mockResolvedValue({
    valid: true,
    status: "SUPERSEDED",
    courseTitle: "Khóa học tiếng Việt",
    recipientName: null,
    issuedAt: "2026-12-02T00:00:00Z",
  });
  const onSelect = vi.fn();
  render(
    <CertificateDetail
      viewerId={viewerId}
      certificate={certificate({
        status: "SUPERSEDED",
        supersededByCertificateId: "new-version",
      })}
      onSelect={onSelect}
    >
      {null}
    </CertificateDetail>,
    { wrapper },
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Xem chứng chỉ thay thế" }),
  );
  expect(onSelect).toHaveBeenCalledWith("new-version");
});
it("CERT-03 cross-page linked selection remains visible in the picker", () => {
  const linked = certificate({ id: "linked", contentVersion: 2 });
  render(
    <CertificateList
      data={{
        page: 2,
        limit: 20,
        total: 21,
        items: [certificate({ id: "old" })],
      }}
      selectedId="linked"
      selectedCertificate={linked}
      onSelect={vi.fn()}
      onPage={vi.fn()}
    />,
  );
  expect(screen.getByRole("combobox")).toHaveValue("linked");
  expect(
    screen.getByRole("option", { name: /Đang xem.*v2.*ngoài trang này/ }),
  ).toBeInTheDocument();
});
