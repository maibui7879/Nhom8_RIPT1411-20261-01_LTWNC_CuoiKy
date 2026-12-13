import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProgressWorkspace } from "../progress-workspace";
import { readProgressChapters, readProgressDashboard } from "../progress-data";
import { dashboardFixture } from "../../dashboard.fixture";
import type {
  CourseChapterAccessData,
  LearningDashboardData,
} from "@/lib/contracts/learning";
import { ApiClientError } from "@/lib/api-client";
import { toast } from "@/components/shared/toast";
vi.mock("@/components/shared/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../progress-data", () => ({
  readProgressDashboard: vi.fn(),
  readProgressChapters: vi.fn(),
}));
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(
          (cb) => {
            window.addEventListener("popstate", cb);
            return () => window.removeEventListener("popstate", cb);
          },
          () => window.location.search,
          () => "",
        ),
      ),
  };
});
function data(): LearningDashboardData {
  const base = dashboardFixture();
  base.courses.push({
    ...base.courses[0],
    courseId: "course-2",
    enrollmentId: "enroll-2",
    title: "React nâng cao",
    status: "COMPLETED",
    completedRequiredLessons: 1,
    lessonProgressPercent: 100,
  });
  return base;
}
function chapters(id: string): CourseChapterAccessData {
  return {
    courseId: id,
    contentVersion: 1,
    chapters: [
      {
        chapterId: id + "-chapter",
        contentVersion: 1,
        order: 1,
        completedLessons: id === "course-2" ? 1 : 0,
        totalLessons: 1,
        progressPercent: id === "course-2" ? 100 : 0,
        status: id === "course-2" ? "COMPLETED" : "UNLOCKED",
        reason: null,
      },
    ],
  };
}
beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/dashboard/progress");
  const originalPush = window.history.pushState.bind(window.history);
  vi.spyOn(window.history, "pushState").mockImplementation((...args) => {
    originalPush(...args);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(readProgressChapters).mockImplementation(async (id) =>
    chapters(id),
  );
  vi.mocked(readProgressDashboard).mockResolvedValue(data());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("PRG-03 uses the chapter snapshot from the dashboard without a second request", async () => {
  const initial = data();
  for (const course of initial.courses) {
    course.chapterAccess = chapters(course.courseId);
  }
  render(<ProgressWorkspace viewerId="user-1" initialData={initial} />);
  await screen.findByRole("heading", { name: "Tiến độ chương 0/1 hoàn thành" });
  expect(readProgressChapters).not.toHaveBeenCalled();
});
async function open() {
  render(<ProgressWorkspace viewerId="user-1" initialData={data()} />);
  await screen.findByRole("heading", { name: "Tiến độ chương 0/1 hoàn thành" });
}
it("PRG-05 successful progress refresh shows a toast after real requests finish", async () => {
  await open();
  fireEvent.click(screen.getByRole("button", { name: "Làm mới tiến độ" }));
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith("Đã làm mới tiến độ học tập."),
  );
  expect(toast.error).not.toHaveBeenCalled();
});
it("PRG-05 failed progress refresh shows an error toast and preserves loaded courses", async () => {
  await open();
  vi.mocked(readProgressDashboard).mockRejectedValueOnce(new Error("network"));
  fireEvent.click(screen.getByRole("button", { name: "Làm mới tiến độ" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.success).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Tóm tắt tiến độ cá nhân")).toBeVisible();
});
function filter(status: string) {
  fireEvent.change(screen.getByRole("combobox", { name: "Trạng thái" }), {
    target: { value: status },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lọc" }));
}
it("PRG-05 filters locally without reloading the summary or refetching the dashboard", async () => {
  await open();
  const summary = screen.getByLabelText("Tóm tắt tiến độ cá nhân");
  filter("COMPLETED");
  expect(
    screen.getByRole("heading", { name: "Tiến độ theo khóa 1 khóa" }),
  ).toBeVisible();
  expect(screen.getByLabelText("Tóm tắt tiến độ cá nhân")).toBe(summary);
  expect(window.location.search).toBe("?status=COMPLETED");
  expect(readProgressDashboard).not.toHaveBeenCalled();
  await screen.findByRole("heading", { name: "Tiến độ chương 1/1 hoàn thành" });
});
it("PRG-05 search and clear reuse loaded course data and cached chapters", async () => {
  await open();
  fireEvent.change(screen.getByRole("searchbox", { name: "Tìm khóa học" }), {
    target: { value: "không tồn tại" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lọc" }));
  expect(
    screen.getByText("Không có khóa học phù hợp với bộ lọc."),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: "Xóa bộ lọc" }));
  await screen.findByRole("heading", { name: "Tiến độ chương 0/1 hoàn thành" });
  expect(readProgressDashboard).not.toHaveBeenCalled();
  expect(readProgressChapters).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("combobox", { name: "Trạng thái" })).toHaveValue(
    "ALL",
  );
});
it("PRG-03 cancels an old chapter request when a different course is selected", async () => {
  let finishOld!: (value: CourseChapterAccessData) => void;
  let oldSignal!: AbortSignal;
  vi.mocked(readProgressChapters).mockImplementation((id, signal) =>
    id === "course-1"
      ? new Promise((resolve) => {
          oldSignal = signal;
          finishOld = resolve;
        })
      : Promise.resolve(chapters(id)),
  );
  render(<ProgressWorkspace viewerId="user-1" initialData={data()} />);
  await waitFor(() => expect(readProgressChapters).toHaveBeenCalledTimes(1));
  fireEvent.click(
    screen.getByRole("link", { name: /React nâng cao.*Đã hoàn thành/ }),
  );
  await screen.findByRole("heading", { name: "Tiến độ chương 1/1 hoàn thành" });
  expect(oldSignal.aborted).toBe(true);
  finishOld(chapters("course-1"));
  expect(screen.getByRole("heading", { name: "React nâng cao" })).toBeVisible();
  expect(readProgressDashboard).not.toHaveBeenCalled();
});
it("PRG-05 refresh keeps controls and current values mounted while only its button is pending", async () => {
  await open();
  let finish!: (value: LearningDashboardData) => void;
  vi.mocked(readProgressDashboard).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const summary = screen.getByLabelText("Tóm tắt tiến độ cá nhân");
  fireEvent.click(screen.getByRole("button", { name: "Làm mới tiến độ" }));
  expect(
    await screen.findByRole("button", { name: "Đang cập nhật tiến độ" }),
  ).toBeDisabled();
  expect(screen.getByRole("button", { name: "Lọc" })).toBeEnabled();
  expect(screen.getByLabelText("Tóm tắt tiến độ cá nhân")).toBe(summary);
  finish(data());
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Làm mới tiến độ" }),
    ).toBeEnabled(),
  );
  expect(readProgressDashboard).toHaveBeenCalledTimes(1);
});
it("PRG-03 a chapter error can be retried without reloading the dashboard", async () => {
  vi.mocked(readProgressChapters).mockRejectedValueOnce(new Error("offline"));
  render(<ProgressWorkspace viewerId="user-1" initialData={data()} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Thử lại tiến độ chương" }),
  );
  await screen.findByRole("heading", { name: "Tiến độ chương 0/1 hoàn thành" });
  expect(readProgressDashboard).not.toHaveBeenCalled();
  expect(readProgressChapters).toHaveBeenCalledTimes(2);
});
it("PRG-03 never shows chapters from a different enrollment content version", async () => {
  vi.mocked(readProgressChapters).mockResolvedValue({
    ...chapters("course-1"),
    contentVersion: 2,
  });
  render(<ProgressWorkspace viewerId="user-1" initialData={data()} />);
  await screen.findByText(/Phiên bản nhập học đã thay đổi/);
  expect(
    screen.queryByRole("heading", { name: "Tiến độ chương 0/1 hoàn thành" }),
  ).not.toBeInTheDocument();
});
it("PRG-05 keeps prior data on network failure but hides it when the session is rejected", async () => {
  await open();
  vi.mocked(readProgressDashboard).mockRejectedValueOnce(new Error("offline"));
  fireEvent.click(screen.getByRole("button", { name: "Làm mới tiến độ" }));
  await screen.findByText(/Dữ liệu lần tải trước vẫn được giữ/);
  expect(screen.getByLabelText("Tóm tắt tiến độ cá nhân")).toBeVisible();
  vi.mocked(readProgressDashboard).mockRejectedValueOnce(
    new ApiClientError(
      "expired",
      401,
      undefined,
      undefined,
      undefined,
      undefined,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Làm mới tiến độ" }));
  await screen.findByRole("link", { name: "Đăng nhập lại" });
  expect(
    screen.queryByLabelText("Tóm tắt tiến độ cá nhân"),
  ).not.toBeInTheDocument();
});
