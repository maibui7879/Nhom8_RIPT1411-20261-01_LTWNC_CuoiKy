import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DashboardRefresh } from "./dashboard-refresh";
import { toast } from "@/components/shared/toast";
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/shared/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
it("PRG-05 refresh does not claim success before new server data arrives", async () => {
  const view = render(<DashboardRefresh refreshVersion="v1" />);
  fireEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  expect(router.refresh).toHaveBeenCalledOnce();
  expect(toast.success).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "Đang làm mới Dashboard" }),
  ).toBeDisabled();
  view.rerender(<DashboardRefresh refreshVersion="v2" />);
  await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  expect(screen.getByRole("button", { name: "Làm mới" })).toBeEnabled();
  view.rerender(<DashboardRefresh refreshVersion="v3" />);
  expect(toast.success).toHaveBeenCalledOnce();
});
it("PRG-05 a refreshed error branch reports failure even after the button remounts", async () => {
  const view = render(<DashboardRefresh refreshVersion="before-error" />);
  fireEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  view.unmount();
  render(
    <DashboardRefresh
      label="Thử lại"
      refreshVersion="error-result"
      refreshFailed
    />,
  );
  await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
  expect(toast.success).not.toHaveBeenCalled();
});
