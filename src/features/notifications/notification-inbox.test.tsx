import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import type { Notification } from "./api";
import { notificationsApi } from "./api";
import { paths } from "@/route/paths";
import { useAuthStore } from "@/store/auth-store";
import { NotificationInbox } from "./notification-inbox";

const { push, refresh } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock("./api", () => ({
  notificationReadEvent: "lms:notification-read",
  notificationsApi: {
    list: vi.fn(),
    getUnreadCount: vi.fn(),
    markAsRead: vi.fn(),
  },
}));

vi.mock("@/lib/api-client", () => ({
  authenticatedApiRequest: vi.fn(() =>
    Promise.resolve({ data: { title: "Khóa học" } }),
  ),
  ApiClientError: class ApiClientError extends Error {
    status: number;
    constructor(status: number) {
      super();
      this.status = status;
    }
  },
}));

const notification: Notification = {
  id: "notification-1",
  courseId: "course-1",
  revisionId: null,
  type: "COURSE_SUBMITTED",
  title: "Khóa học cần duyệt",
  message: "Có khóa học mới cần duyệt.",
  createdAt: "2026-12-10T00:00:00.000Z",
  readAt: "2026-12-10T00:00:00.000Z",
};

function renderInbox() {
  return render(
    <AlertModalProvider>
      <NotificationInbox role="ADMIN" />
    </AlertModalProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    session: null,
    loading: false,
    activeViewRole: "STUDENT",
  });
  vi.mocked(notificationsApi.list).mockResolvedValue({
    data: { items: [notification], page: 1, limit: 15, total: 1 },
    meta: { requestId: "request-1" },
  });
  vi.mocked(notificationsApi.getUnreadCount).mockResolvedValue({
    data: { count: 0 },
    meta: { requestId: "request-2" },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value() {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value() {
      this.open = false;
    },
  });
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({
    session: null,
    loading: false,
    activeViewRole: null,
  });
});

it("uses the server page once and fetches fresh data after filtering and reloading", async () => {
  const user = userEvent.setup();
  render(
    <AlertModalProvider>
      <NotificationInbox
        role="ADMIN"
        initial={{
          data: { items: [notification], page: 1, limit: 15, total: 22 },
          count: 0,
        }}
      />
    </AlertModalProvider>,
  );
  expect(screen.getByText("0 chưa đọc")).toBeTruthy();
  expect(notificationsApi.list).not.toHaveBeenCalled();
  expect(notificationsApi.getUnreadCount).not.toHaveBeenCalled();
  for (const name of ["Chưa đọc", "Tất cả", "Tải lại"]) {
    await user.click(screen.getByRole("button", { name }));
    await waitFor(() =>
      expect(notificationsApi.list).toHaveBeenLastCalledWith(
        { page: 1, limit: 15, unreadOnly: name === "Chưa đọc" },
        expect.any(AbortSignal),
      ),
    );
  }
  expect(notificationsApi.list).toHaveBeenCalledTimes(3);
});

it("returns to a fresh first page if the last page becomes empty", async () => {
  const user = userEvent.setup();
  vi.mocked(notificationsApi.list).mockResolvedValueOnce({
    data: { items: [], page: 2, limit: 15, total: 15 },
    meta: { requestId: "empty-page" },
  });
  render(
    <AlertModalProvider>
      <NotificationInbox
        role="ADMIN"
        initial={{
          data: { items: [notification], page: 1, limit: 15, total: 16 },
          count: 0,
        }}
      />
    </AlertModalProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Trang sau" }));
  expect(await screen.findByText("1 thông báo")).toBeTruthy();
  expect(
    vi.mocked(notificationsApi.list).mock.calls.map(([q]) => q?.page),
  ).toEqual([2, 1]);
});

describe("NotificationInbox role transitions", () => {
  async function openReviewNotification(
    user: ReturnType<typeof userEvent.setup>,
  ) {
    renderInbox();
    await user.click(
      await screen.findByRole("button", {
        name: "Xem thông báo: Khóa học cần duyệt",
      }),
    );
    return screen.findByRole("link", { name: /Mở nội dung liên quan/ });
  }

  it("asks before switching an admin from student view to course review", async () => {
    const user = userEvent.setup();
    const destination = await openReviewNotification(user);
    await user.click(await destination);

    expect(
      await screen.findByRole("alertdialog", {
        name: "Chuyển sang trang quản trị?",
      }),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().activeViewRole).toBe("STUDENT");
    expect(push).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Chuyển sang quản trị" }),
    );

    await waitFor(() => {
      expect(useAuthStore.getState().activeViewRole).toBe("ADMIN");
      expect(push).toHaveBeenCalledWith(
        paths.reviewCourse("course-1", undefined),
      );
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("stays in student view when the admin cancels the transition", async () => {
    const user = userEvent.setup();
    const destination = await openReviewNotification(user);
    await user.click(await destination);
    await user.click(
      await screen.findByRole("button", {
        name: "Ở lại chế độ học viên",
      }),
    );

    expect(useAuthStore.getState().activeViewRole).toBe("STUDENT");
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });
});
