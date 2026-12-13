import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api-client";
import type { CertificateData } from "@/lib/contracts/learning";
import { courseService } from "@/services/course.service";
import { learningService } from "@/services/learning.service";
import { CertificatesPage } from "../certificates-page";
vi.mock("@/components/modals/alert-modal", () => ({
  useAlertModal: () => ({ confirm: async () => true }),
}));
import {
  certificate,
  courseId,
  enrollment,
  progress,
  viewerId,
} from "./certificates.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: {
    getMyCertificates: vi.fn(),
    verifyCertificate: vi.fn(),
    issueCertificate: vi.fn(),
    getCourseProgress: vi.fn(),
  },
}));
vi.mock("@/services/course.service", () => ({
  courseService: { listMyEnrollments: vi.fn() },
}));
vi.mock("../certificate-pdf", () => ({
  CertificatePdf: ({ certificateId }: { certificateId: string }) => (
    <p>PDF {certificateId}</p>
  ),
}));
let rows: CertificateData[];
beforeEach(() => {
  vi.resetAllMocks();
  rows = [];
  vi.mocked(learningService.getMyCertificates).mockImplementation(
    async (query) => {
      const page = query?.page ?? 1,
        limit = query?.limit ?? 20;
      return {
        page,
        limit,
        total: rows.length,
        items: rows.slice((page - 1) * limit, page * limit),
      };
    },
  );
  vi.mocked(learningService.verifyCertificate).mockResolvedValue({
    valid: true,
    status: "ACTIVE",
    courseTitle: "Khóa học tiếng Việt",
    recipientName: null,
    issuedAt: "2026-12-02T00:00:00Z",
  });
  vi.mocked(courseService.listMyEnrollments).mockResolvedValue({
    page: 1,
    limit: 100,
    total: 1,
    items: [enrollment()],
  });
  vi.mocked(learningService.getCourseProgress).mockResolvedValue(progress());
});
afterEach(cleanup);
it("CERT-03 uses the first server page once and still verifies and refreshes", async () => {
  rows = [certificate()];
  render(
    <CertificatesPage
      viewerId={viewerId}
      initialPage={{ page: 1, limit: 20, total: 1, items: rows }}
    />,
  );
  expect(await screen.findByText("PDF certificate-1")).toBeVisible();
  await waitFor(() =>
    expect(learningService.verifyCertificate).toHaveBeenCalled(),
  );
  expect(learningService.getMyCertificates).not.toHaveBeenCalled();
  const refresh = screen.getByRole("button", { name: "Làm mới" });
  await waitFor(() => expect(refresh).toBeEnabled());
  fireEvent.click(refresh);
  await waitFor(() =>
    expect(learningService.getMyCertificates).toHaveBeenCalledTimes(1),
  );
});
it("CERT-01/03 issues from an empty account then selects and refreshes the real result", async () => {
  vi.mocked(learningService.issueCertificate).mockImplementation(async () => {
    const c = certificate();
    rows = [c];
    return c;
  });
  render(<CertificatesPage viewerId={viewerId} initialCourseId={courseId} />);
  expect(await screen.findByText("Bạn chưa có chứng chỉ")).toBeVisible();
  const button = screen.getByRole("button", { name: "Yêu cầu cấp chứng chỉ" });
  await waitFor(() => expect(button).toBeEnabled());
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(await screen.findByText("PDF certificate-1")).toBeVisible();
  expect(
    await screen.findByText(
      "Chứng chỉ phiên bản 1 đã sẵn sàng để xem và tải PDF.",
    ),
  ).toBeVisible();
  await waitFor(() =>
    expect(
      screen.getByRole("combobox", { name: /Chứng chỉ của bạn/ }),
    ).toHaveValue("certificate-1"),
  );
  expect(rows).toHaveLength(1);
});
it("CERT-03 missing/foreign certificate URL cannot fall back to another owner's PDF", async () => {
  rows = [certificate()];
  render(
    <CertificatesPage viewerId={viewerId} initialCertificateId="not-owned" />,
  );
  expect(await screen.findByText("Không tìm thấy chứng chỉ")).toBeVisible();
  expect(screen.queryByText("PDF certificate-1")).not.toBeInTheDocument();
  expect(learningService.verifyCertificate).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Về danh sách chứng chỉ" }),
  );
  expect(await screen.findByText("PDF certificate-1")).toBeVisible();
});
it("CERT-03/06 follows a replacement outside the visible page and keeps selection consistent", async () => {
  rows = Array.from({ length: 21 }, (_, i) =>
    certificate({
      id: `c${i}`,
      verificationCode: String(i).padStart(32, "0"),
      contentVersion: 21 - i,
    }),
  );
  rows[20] = {
    ...rows[20],
    status: "SUPERSEDED",
    supersededByCertificateId: "c0",
  };
  render(<CertificatesPage viewerId={viewerId} />);
  await screen.findByText("PDF c0");
  fireEvent.click(screen.getByRole("button", { name: "Trang chứng chỉ sau" }));
  expect(await screen.findByText("PDF c20")).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Xem chứng chỉ thay thế" }),
  );
  expect(await screen.findByText("PDF c0")).toBeVisible();
  expect(screen.getByRole("combobox")).toHaveValue("c0");
  expect(
    screen.getByRole("option", { name: /ngoài trang này/ }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Trang chứng chỉ sau" }),
  ).toBeDisabled();
});
it("CERT-03 expired identity shows sign-in action without exposing a cached certificate", async () => {
  vi.mocked(learningService.getMyCertificates).mockRejectedValue(
    new ApiClientError("expired", 401, "UNAUTHORIZED", "request-auth", {}, {}),
  );
  render(<CertificatesPage viewerId={viewerId} />);
  expect(
    await screen.findByRole("link", { name: "Đăng nhập lại" }),
  ).toHaveAttribute("href", "/login?next=%2Fdashboard%2Fcertificates");
  expect(learningService.verifyCertificate).not.toHaveBeenCalled();
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
});
