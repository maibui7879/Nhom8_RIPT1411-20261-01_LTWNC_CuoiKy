import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Course, PageData } from "@/lib/types";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { learningService } from "@/services/learning.service";
import { reportsApi } from "../reports.api";
import { exportLearnerProgress } from "../reports-export";
import { ReportsWorkspace } from "../reports-workspace";
import { analytics, learner } from "./reports.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: {
    getInstructorStatistics: vi.fn(),
    getInstructorAnalytics: vi.fn(),
    getInstructorWeakSkills: vi.fn(),
    getInstructorLearners: vi.fn(),
    getInstructorLearner: vi.fn(),
  },
}));
vi.mock("../reports.api", () => ({
  reportSignal: (s: AbortSignal) => s,
  reportQuizKey: (q: { quizId: string; assessmentVersion: number }) =>
    `${q.quizId}:${q.assessmentVersion}`,
  reportsApi: {
    courses: vi.fn(),
    course: vi.fn(),
    profiles: vi.fn(),
    quizNames: vi.fn(),
  },
}));
vi.mock("../reports-export", () => ({ exportLearnerProgress: vi.fn() }));
vi.mock("@/components/shared/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
const courseA = { id: "course-a", title: "Khóa React cơ bản" } as Course;
const courseB = { id: "course-b", title: "Khóa TypeScript nâng cao" } as Course;
const page = (items: Course[]): PageData<Course> => ({
  items,
  page: 1,
  limit: 20,
  total: items.length,
});
beforeEach(() => {
  vi.resetAllMocks();
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false;
    },
  });
  vi.mocked(reportsApi.courses).mockImplementation(async (_page, search) =>
    page(search ? [courseB] : [courseA, courseB]),
  );
  vi.mocked(reportsApi.profiles).mockResolvedValue({});
  vi.mocked(reportsApi.quizNames).mockResolvedValue({});
  vi.mocked(learningService.getInstructorStatistics).mockImplementation(
    async (id) => ({
      courseId: id,
      enrolledCount: 1,
      completedCount: 0,
      completionRatePercent: 0,
      averageProgressPercent: 50,
      updatedAt: "2026-12-05T00:00:00Z",
    }),
  );
  vi.mocked(learningService.getInstructorAnalytics).mockImplementation(
    async (id) => ({ ...analytics(), courseId: id, quizScores: [] }),
  );
  vi.mocked(learningService.getInstructorWeakSkills).mockImplementation(
    async (id) => ({
      courseId: id,
      enrolledCount: 1,
      skills: [],
      updatedAt: "2026-12-05T00:00:00Z",
    }),
  );
  vi.mocked(learningService.getInstructorLearners).mockImplementation(
    async (id) => ({
      page: 1,
      limit: 20,
      total: 1,
      items: [
        { ...learner(1), progress: { ...learner(1).progress, courseId: id } },
      ],
    }),
  );
  vi.mocked(exportLearnerProgress).mockResolvedValue(1);
});
afterEach(cleanup);
async function mount() {
  render(
    <AlertModalProvider>
      <ReportsWorkspace viewerId="teacher" now="2026-12-05T09:00:00Z" />
    </AlertModalProvider>,
  );
  await screen.findByRole("button", { name: /Khóa học báo cáo: Khóa React/ });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Làm mới" })).toBeEnabled(),
  );
}
it("INS search stays inside the picker and does not switch the report before selection", async () => {
  await mount();
  await userEvent.click(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  );
  await userEvent.type(screen.getByRole("searchbox"), "TypeScript");
  await waitFor(() =>
    expect(reportsApi.courses).toHaveBeenCalledWith(
      1,
      "TypeScript",
      expect.any(AbortSignal),
    ),
  );
  const option = await screen.findByRole("option", { name: courseB.title });
  await waitFor(() => expect(option).toBeEnabled());
  expect(
    vi
      .mocked(learningService.getInstructorStatistics)
      .mock.calls.some(([id]) => id === courseB.id),
  ).toBe(false);
  expect(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  ).toHaveTextContent(courseA.title);
  await userEvent.click(option);
  await waitFor(() =>
    expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
      courseB.id,
      undefined,
      expect.any(AbortSignal),
    ),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("INS picker Escape closes without selecting; the current report remains", async () => {
  await mount();
  await userEvent.click(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  );
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  ).toHaveTextContent(courseA.title);
});
it("INS date preset changes analytics only; whole-course counts and roster do not refetch", async () => {
  await mount();
  const counts = vi.mocked(learningService.getInstructorStatistics).mock.calls
    .length;
  const roster = vi.mocked(learningService.getInstructorLearners).mock.calls
    .length;
  await userEvent.click(screen.getByRole("button", { name: "7 ngày" }));
  await waitFor(() =>
    expect(learningService.getInstructorAnalytics).toHaveBeenLastCalledWith(
      courseA.id,
      { fromAt: "2026-11-29T00:00:00.000Z", toAt: "2026-12-06T00:00:00.000Z" },
      expect.any(AbortSignal),
    ),
  );
  expect(learningService.getInstructorStatistics).toHaveBeenCalledTimes(counts);
  expect(learningService.getInstructorLearners).toHaveBeenCalledTimes(roster);
});
it("INS custom dates stay collapsed until opened; reversed dates do not reach the API", async () => {
  await mount();
  expect(screen.getByLabelText("Từ ngày (UTC)")).not.toBeVisible();
  await userEvent.click(screen.getByText("06/11 – 05/12/2026"));
  const before = vi.mocked(learningService.getInstructorAnalytics).mock.calls
    .length;
  fireEvent.change(screen.getByLabelText("Từ ngày (UTC)"), {
    target: { value: "2026-12-07" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Ngày kết thúc");
  expect(learningService.getInstructorAnalytics).toHaveBeenCalledTimes(before);
  fireEvent.change(screen.getByLabelText("Từ ngày (UTC)"), {
    target: { value: "2026-11-01" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  await waitFor(() =>
    expect(learningService.getInstructorAnalytics).toHaveBeenLastCalledWith(
      courseA.id,
      { fromAt: "2026-11-01T00:00:00.000Z", toAt: "2026-12-06T00:00:00.000Z" },
      expect.any(AbortSignal),
    ),
  );
  expect(screen.getByLabelText("Từ ngày (UTC)")).not.toBeVisible();
});
it("INS refresh reports success only after the requests finish", async () => {
  await mount();
  let release!: (
    v: Awaited<ReturnType<typeof learningService.getInstructorStatistics>>,
  ) => void;
  vi.mocked(learningService.getInstructorStatistics).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  expect(screen.getByRole("button", { name: /Đang làm mới/ })).toBeDisabled();
  expect(toast.success).not.toHaveBeenCalled();
  await act(async () =>
    release({
      courseId: courseA.id,
      enrolledCount: 1,
      completedCount: 1,
      completionRatePercent: 100,
      averageProgressPercent: 100,
      updatedAt: "2026-12-05T09:10:00Z",
    }),
  );
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith("Đã làm mới báo cáo học tập."),
  );
});
it("INS refresh failure shows error toast and no false success", async () => {
  await mount();
  vi.mocked(learningService.getInstructorStatistics).mockRejectedValueOnce(
    new Error("network"),
  );
  await userEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.success).not.toHaveBeenCalled();
});
it("INS CSV cancellation sends no export; confirmation produces one file and a success toast", async () => {
  await mount();
  await userEvent.click(
    screen.getByRole("button", { name: "Xuất CSV toàn bộ" }),
  );
  const first = await screen.findByRole("alertdialog");
  expect(exportLearnerProgress).not.toHaveBeenCalled();
  await userEvent.click(within(first).getByRole("button", { name: "Hủy" }));
  expect(exportLearnerProgress).not.toHaveBeenCalled();
  await userEvent.click(
    screen.getByRole("button", { name: "Xuất CSV toàn bộ" }),
  );
  await userEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Xuất CSV",
    }),
  );
  await waitFor(() => expect(exportLearnerProgress).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(toast.success).toHaveBeenCalledWith(
      "Đã xuất tiến độ của 1 học viên.",
    ),
  );
});
it("INS CSV errors show an error toast without claiming a file was exported", async () => {
  await mount();
  vi.mocked(exportLearnerProgress).mockRejectedValueOnce(
    new Error("Danh sách đã thay đổi"),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Xuất CSV toàn bộ" }),
  );
  await userEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Xuất CSV",
    }),
  );
  await waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith("Danh sách đã thay đổi"),
  );
  expect(toast.success).not.toHaveBeenCalled();
});
