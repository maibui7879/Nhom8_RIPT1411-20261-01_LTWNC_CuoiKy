import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connection } from "next/server";
import { ApiClientError } from "@/lib/api-client";
import type { CertificateVerificationData } from "@/lib/contracts/learning";
import { learningService } from "@/services/learning.service";
import {
  PublicCertificateVerification,
  PublicVerificationStart,
} from "../public-verification/public-verification";
import { CertificateVerification } from "../certificate-verification";
import { CertificateList } from "../certificate-list";
import { certificate } from "./certificates.fixture";

vi.mock("@/services/learning.service", () => ({
  learningService: { verifyCertificate: vi.fn() },
}));
vi.mock("next/server", () => ({ connection: vi.fn() }));
const code = "a".repeat(32);
const active: CertificateVerificationData = {
  valid: true,
  status: "ACTIVE",
  courseTitle: "Khóa học tiếng Việt",
  issuedAt: "2026-12-02T09:42:41Z",
  recipientName: null,
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(connection).mockResolvedValue(undefined);
});
afterEach(cleanup);
async function show(value = active, suppliedCode = code) {
  vi.mocked(learningService.verifyCertificate).mockResolvedValue(value);
  render(
    await PublicCertificateVerification({
      params: Promise.resolve({ code: suppliedCode }),
    }),
  );
}
it("CERT-05 waits for a live request before reading verification state", async () => {
  let receiveRequest!: () => void;
  vi.mocked(connection).mockReturnValue(
    new Promise<void>((resolve) => {
      receiveRequest = resolve;
    }),
  );
  vi.mocked(learningService.verifyCertificate).mockResolvedValue(active);
  const pending = PublicCertificateVerification({
    params: Promise.resolve({ code }),
  });
  expect(learningService.verifyCertificate).not.toHaveBeenCalled();
  receiveRequest();
  await pending;
  expect(learningService.verifyCertificate).toHaveBeenCalledWith(
    code,
    expect.any(AbortSignal),
  );
});
it("CERT-05 renders public ACTIVE data without requiring a profile or a private endpoint", async () => {
  await show();
  expect(
    screen.getByRole("heading", { name: "Chứng chỉ có hiệu lực" }),
  ).toBeVisible();
  expect(screen.getByText(active.courseTitle!)).toBeVisible();
  expect(screen.getByText("02/12/2026")).toBeVisible();
  expect(screen.queryByText("Người nhận")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Tải PDF" }),
  ).not.toBeInTheDocument();
  expect(learningService.verifyCertificate).toHaveBeenCalledWith(
    code,
    expect.any(AbortSignal),
  );
});
it("CERT-05 distinguishes a historical replacement from an ACTIVE certificate", async () => {
  await show({ ...active, status: "SUPERSEDED" });
  expect(
    screen.getByRole("heading", { name: "Chứng chỉ đã được thay thế" }),
  ).toBeVisible();
  expect(screen.queryByText("Chứng chỉ có hiệu lực")).not.toBeInTheDocument();
});
it("CERT-05 hides certificate details on REVOKED even if a stale payload includes them", async () => {
  await show({
    ...active,
    status: "REVOKED",
    valid: false,
    recipientName: "Tên riêng",
  });
  expect(
    screen.getByRole("heading", { name: "Chứng chỉ đã thu hồi" }),
  ).toBeVisible();
  expect(screen.queryByText(active.courseTitle!)).not.toBeInTheDocument();
  expect(screen.queryByText("Tên riêng")).not.toBeInTheDocument();
});
it.each([code, "invalid-code"])(
  "CERT-05 handles unknown/malformed code %s",
  async (input) => {
    await show(
      {
        valid: false,
        status: null,
        courseTitle: null,
        recipientName: null,
        issuedAt: null,
      },
      input,
    );
    expect(
      screen.getByRole("heading", { name: "Không tìm thấy chứng chỉ" }),
    ).toBeVisible();
    if (input !== code)
      expect(learningService.verifyCertificate).not.toHaveBeenCalled();
  },
);
it.each([
  new Error("offline"),
  new ApiClientError("slow", 429, undefined, undefined, undefined, undefined),
])(
  "CERT-05 a transport error never claims the certificate is invalid",
  async (error) => {
    vi.mocked(learningService.verifyCertificate).mockRejectedValue(error);
    render(
      await PublicCertificateVerification({
        params: Promise.resolve({ code }),
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Chưa xác minh được chứng chỉ",
    );
    expect(
      screen.queryByText("Không tìm thấy chứng chỉ"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Thử lại" })).toHaveAttribute(
      "href",
      `/certificates/verify/${code}`,
    );
  },
);
it.each([undefined, "  ", [code, code]])(
  "CERT-05 shows the form without verifying an empty or ambiguous query",
  async (value) => {
    render(
      await PublicCertificateVerification({
        params: Promise.resolve({ code: value }),
      }),
    );
    expect(screen.getByRole("textbox", { name: "Mã xác minh" })).toBeVisible();
    expect(learningService.verifyCertificate).not.toHaveBeenCalled();
  },
);
it("CERT-05 exposes a public GET form with a labeled code field", () => {
  render(<PublicVerificationStart />);
  const field = screen.getByRole("textbox", { name: "Mã xác minh" });
  expect(field).toBeRequired();
  expect(field.closest("form")).toHaveAttribute(
    "action",
    "/certificates/verify",
  );
  expect(field.closest("form")).toHaveAttribute("method", "get");
});
it("CERT-05 open and copy share the frontend origin rather than a backend API link", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  render(
    <CertificateVerification
      code={code}
      data={active}
      pending={false}
      error={null}
      fetching={false}
      refresh={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("link", { name: "Mở liên kết xác minh" }),
  ).toHaveAttribute("href", `/certificates/verify/${code}`);
  fireEvent.click(screen.getByRole("button", { name: "Sao chép liên kết" }));
  await screen.findByText("Đã sao chép liên kết xác minh.");
  expect(writeText).toHaveBeenCalledWith(
    `${window.location.origin}/certificates/verify/${code}`,
  );
});
it("CERT-03 keeps snapshot names for revoked and cross-page selected certificates", () => {
  const selected = certificate({
    id: "selected",
    courseTitle: "Tên lúc cấp",
    status: "REVOKED",
  });
  render(
    <CertificateList
      data={{
        page: 2,
        limit: 20,
        total: 21,
        items: [certificate({ id: "other", courseTitle: "Khóa khác" })],
      }}
      selectedId="selected"
      selectedCertificate={selected}
      onSelect={vi.fn()}
      onPage={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("option", {
      name: /Đang xem: Tên lúc cấp.*Đã thu hồi.*ngoài trang này/,
    }),
  ).toBeInTheDocument();
});
