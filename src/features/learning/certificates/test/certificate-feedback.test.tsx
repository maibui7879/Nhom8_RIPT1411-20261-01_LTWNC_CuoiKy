import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CertificateVerification } from "../certificate-verification";
import { toast } from "@/components/shared/toast";
vi.mock("@/components/shared/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
const props = {
  code: "a".repeat(32),
  data: {
    valid: false,
    status: "REVOKED" as const,
    courseTitle: null,
    recipientName: null,
    issuedAt: null,
  },
  pending: false,
  error: null,
  fetching: false,
};
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
it("CERT-05 copy succeeds with a toast and retains the public verification URL", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  render(<CertificateVerification {...props} refresh={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Sao chép liên kết/ }));
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith(
      "Đã sao chép liên kết xác minh.",
    ),
  );
  expect(writeText).toHaveBeenCalledWith(
    new URL("/certificates/verify/" + props.code, window.location.origin).href,
  );
});
it("CERT-05 clipboard failure produces an error toast", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
  });
  render(<CertificateVerification {...props} refresh={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Sao chép liên kết/ }));
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.success).not.toHaveBeenCalled();
});
it("CERT-05 checking a revoked certificate reports completion without claiming validity", async () => {
  render(
    <CertificateVerification
      {...props}
      refresh={vi.fn().mockResolvedValue({ isError: false, error: null })}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra lại" }));
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith(
      "Đã kiểm tra trạng thái chứng chỉ.",
    ),
  );
  expect(
    screen.getByText("Không hợp lệ — chứng chỉ đã thu hồi."),
  ).toBeVisible();
});
it("CERT-05 failed verification refresh has no false success toast", async () => {
  render(
    <CertificateVerification
      {...props}
      refresh={vi
        .fn()
        .mockResolvedValue({ isError: true, error: new Error("network") })}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra lại" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.success).not.toHaveBeenCalled();
});
