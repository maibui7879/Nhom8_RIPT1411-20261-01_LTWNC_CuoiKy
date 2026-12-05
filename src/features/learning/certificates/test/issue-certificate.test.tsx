import type { ReactNode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api-client";
import { learningService } from "@/services/learning.service";
import { readEnrollments } from "../certificates-data";
import { IssueCertificate } from "../issue-certificate";
import { toast } from "@/components/shared/toast";
import {
  certificate,
  courseId,
  deferred,
  enrollment,
  progress,
  viewerId,
} from "./certificates.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: { getCourseProgress: vi.fn(), issueCertificate: vi.fn() },
}));
vi.mock("../certificates-data", () => ({ readEnrollments: vi.fn() }));
const modal = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock("@/components/modals/alert-modal", () => ({
  useAlertModal: () => modal,
}));
vi.mock("@/components/shared/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  vi.resetAllMocks();
  modal.confirm.mockResolvedValue(true);
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  vi.mocked(readEnrollments).mockResolvedValue([enrollment()]);
  vi.mocked(learningService.getCourseProgress).mockResolvedValue(progress());
});
afterEach(() => {
  cleanup();
  client.clear();
});
function mount() {
  const onIssued = vi.fn();
  render(
    <IssueCertificate
      viewerId={viewerId}
      initialCourseId={courseId}
      onIssued={onIssued}
    />,
    { wrapper },
  );
  return onIssued;
}
const submit = () =>
  screen.getByRole("button", { name: "Yêu cầu cấp chứng chỉ" });
it("CERT-01 canceling confirmation sends no issuance request", async () => {
  modal.confirm.mockResolvedValue(false);
  mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  await waitFor(() => expect(modal.confirm).toHaveBeenCalledOnce());
  expect(modal.confirm).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Yêu cầu cấp chứng chỉ?",
      confirmLabel: "Gửi yêu cầu",
    }),
  );
  await waitFor(() => expect(submit()).toBeEnabled());
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
});
it("CERT-01 unmounting while confirmation is open prevents issuance", async () => {
  const approval = deferred<boolean>();
  modal.confirm.mockReturnValue(approval.promise);
  mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  cleanup();
  await act(async () => approval.resolve(true));
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
});
it("CERT-01 eligibility changing during confirmation prevents stale issuance", async () => {
  const approval = deferred<boolean>();
  modal.confirm.mockReturnValue(approval.promise);
  mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  await act(async () => {
    client.setQueriesData(
      { queryKey: ["learning-certificates", viewerId, "progress"] },
      { ...progress(), status: "IN_PROGRESS" },
    );
  });
  await screen.findByText(/Bạn cần hoàn thành khóa học/);
  await act(async () => approval.resolve(true));
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
});
it("CERT-01 never issues automatically; blocks repeated clicks while a request is pending", async () => {
  const result = deferred<ReturnType<typeof certificate>>();
  vi.mocked(learningService.issueCertificate).mockReturnValue(result.promise);
  const onIssued = mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
  const button = submit();
  fireEvent.click(button);
  fireEvent.click(button);
  await screen.findByRole("button", { name: "Đang gửi yêu cầu…" });
  expect(learningService.issueCertificate).toHaveBeenCalledOnce();
  await act(async () => result.resolve(certificate()));
  expect(onIssued).toHaveBeenCalledWith(certificate());
  expect(toast.success).toHaveBeenCalledWith(
    "Chứng chỉ đã sẵn sàng để xem và tải PDF.",
  );
});
it.each([
  "in progress",
  "old version",
  "other enrollment",
  "other user",
  "other course",
])("CERT-01 refuses stale or ineligible progress: %s", async (kind) => {
  const p = progress();
  if (kind === "in progress") p.status = "IN_PROGRESS";
  if (kind === "old version") p.contentVersion = 2;
  if (kind === "other enrollment") p.enrollmentId = "old";
  if (kind === "other user") p.userId = "other";
  if (kind === "other course") p.courseId = "other";
  vi.mocked(learningService.getCourseProgress).mockResolvedValue(p);
  mount();
  await screen.findByText(
    kind === "in progress"
      ? /Bạn cần hoàn thành khóa học/
      : /Thông tin phiên bản chưa khớp/,
  );
  expect(submit()).toBeDisabled();
  expect(learningService.issueCertificate).not.toHaveBeenCalled();
});
it("CERT-06 uncertain timeout retry uses the same Idempotency-Key", async () => {
  vi.mocked(learningService.issueCertificate)
    .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
    .mockResolvedValueOnce(certificate());
  mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  await screen.findByText(/Chứng chỉ đã sẵn sàng/);
  const calls = vi.mocked(learningService.issueCertificate).mock.calls;
  expect(calls).toHaveLength(2);
  expect(calls[0][1]).toBe(calls[1][1]);
  expect(calls[0][1]).toBeTruthy();
});
it("CERT-01 complete progress still shows server policy rejection without claiming success", async () => {
  vi.mocked(learningService.issueCertificate).mockRejectedValue(
    new ApiClientError(
      "disabled policy",
      409,
      "CERTIFICATE_NOT_ELIGIBLE",
      "request-123",
      {},
      {},
    ),
  );
  const onIssued = mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "khóa học chưa bật cấp chứng chỉ",
  );
  expect(screen.getByText(/request-123/)).toBeVisible();
  expect(onIssued).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalled();
});
it.each(["user", "course", "version"])(
  "CERT-01 rejects an issuance response with mismatched %s",
  async (field) => {
    vi.mocked(learningService.issueCertificate).mockResolvedValue(
      certificate(
        field === "user"
          ? { userId: "other" }
          : field === "course"
            ? { courseId: "other" }
            : { contentVersion: 2 },
      ),
    );
    const onIssued = mount();
    await waitFor(() => expect(submit()).toBeEnabled());
    fireEvent.click(submit());
    await screen.findByRole("alert");
    expect(onIssued).not.toHaveBeenCalled();
  },
);
it("CERT-06 a new pinned content version uses a new intent key", async () => {
  vi.mocked(learningService.issueCertificate).mockResolvedValue(certificate());
  mount();
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  await screen.findByText(/Chứng chỉ đã sẵn sàng/);
  const oldKey = vi.mocked(learningService.issueCertificate).mock.calls[0][1];
  vi.mocked(learningService.getCourseProgress).mockResolvedValue(
    progress({ contentVersion: 2, enrollmentId: "new" }),
  );
  await act(async () =>
    client.setQueryData(
      ["learning-certificates", viewerId, "enrollments"],
      [
        enrollment({
          enrollmentId: "new",
          contentVersion: 2,
          enrolledAt: "2026-12-02T00:00:00Z",
        }),
      ],
    ),
  );
  await screen.findByRole("option", { name: "Khóa học tiếng Việt · v2" });
  vi.mocked(learningService.issueCertificate).mockResolvedValue(
    certificate({ contentVersion: 2 }),
  );
  await waitFor(() => expect(submit()).toBeEnabled());
  fireEvent.click(submit());
  await waitFor(() =>
    expect(learningService.issueCertificate).toHaveBeenCalledTimes(2),
  );
  expect(vi.mocked(learningService.issueCertificate).mock.calls[1][1]).not.toBe(
    oldKey,
  );
});
