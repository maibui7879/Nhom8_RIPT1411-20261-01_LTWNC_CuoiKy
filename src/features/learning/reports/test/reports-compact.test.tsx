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
const courseA: Course = {
  id: "course-a",
  instructorId: "teacher",
  title: "Khóa React cơ bản",
  description: "Nội dung khóa học thử",
  thumbnailUrl: null,
  status: "PUBLISHED",
  moderationStatus: "ACTIVE",
  version: 1,
  contentVersion: 1,
  createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z",
};
const courseB: Course = {
  ...courseA,
  id: "course-b",
  title: "Khóa TypeScript nâng cao",
};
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
function showWorkspace(initialCourseId?: string) {
  render(
    <AlertModalProvider>
      <ReportsWorkspace
        viewerId="teacher"
        initialCourseId={initialCourseId}
        now="2026-12-05T09:00:00Z"
      />
    </AlertModalProvider>,
  );
}
async function mount() {
  showWorkspace();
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
it("INS-03 renders roster names without individual profile calls even for an unavailable name", async () => {
  vi.mocked(learningService.getInstructorLearners).mockImplementation(
    async (id) => ({
      page: 1,
      limit: 20,
      total: 105,
      items: Array.from({ length: 20 }, (_, i) => ({
        ...learner(1),
        userId: String(i),
        displayName: i === 0 ? null : "Tên thử " + i,
        progress: { ...learner(1).progress, courseId: id },
      })),
    }),
  );
  await mount();
  expect(await screen.findByText("Tên thử 19")).toBeVisible();
  expect(screen.getByText("Học viên 0")).toBeVisible();
  expect(reportsApi.profiles).not.toHaveBeenCalled();
});

it("INS-03 reuses complete fresh profiles on refresh while refetching progress", async () => {
  vi.mocked(reportsApi.profiles).mockImplementation(
    async (ids) =>
      Object.fromEntries(
        ids.map((id) => [id, { id, displayName: "Học viên thử" }]),
      ) as Awaited<ReturnType<typeof reportsApi.profiles>>,
  );
  await mount();
  await screen.findByText("Học viên thử");
  await userEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalled());
  expect(reportsApi.profiles).toHaveBeenCalledTimes(1);
  expect(learningService.getInstructorLearners).toHaveBeenCalledTimes(2);
});

it("INS-03 retries only missing names when one public profile is unavailable", async () => {
  vi.mocked(learningService.getInstructorLearners).mockImplementation(
    async (id) => ({
      page: 1,
      limit: 20,
      total: 2,
      items: ["one", "two"].map((userId) => ({
        ...learner(1),
        userId,
        progress: { ...learner(1).progress, courseId: id },
      })),
    }),
  );
  vi.mocked(reportsApi.profiles).mockResolvedValueOnce({
    one: {
      id: "one",
      displayName: "An",
      firstName: null,
      lastName: null,
      role: "STUDENT",
      avatarUrl: null,
      bio: null,
      githubUrl: null,
      linkedinUrl: null,
      createdAt: "2026-12-01T00:00:00Z",
    },
  });
  await mount();
  await screen.findByText("An");
  await userEvent.click(screen.getByRole("button", { name: "Làm mới" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalled());
  expect(vi.mocked(reportsApi.profiles).mock.calls.map(([ids]) => ids)).toEqual(
    [["one", "two"], ["two"]],
  );
  expect(screen.getByText("An")).toBeInTheDocument();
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

function expectNoReportRequests() {
  expect(learningService.getInstructorStatistics).not.toHaveBeenCalled();
  expect(learningService.getInstructorAnalytics).not.toHaveBeenCalled();
  expect(learningService.getInstructorWeakSkills).not.toHaveBeenCalled();
  expect(learningService.getInstructorLearners).not.toHaveBeenCalled();
  expect(exportLearnerProgress).not.toHaveBeenCalled();
}

it("INS-03 defaults to an approved course and hides unapproved picker entries", async () => {
  const unapproved = (["DRAFT", "IN_REVIEW", "REJECTED"] as const).map(
    (status) => ({ ...courseA, id: status, title: `Khóa ${status}`, status }),
  );
  // Defend against an old cached/unfiltered response as well as the API filter.
  vi.mocked(reportsApi.courses).mockResolvedValue(
    page([...unapproved, courseA, courseB]),
  );
  await mount();
  await waitFor(() =>
    expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
      courseA.id,
      undefined,
      expect.any(AbortSignal),
    ),
  );
  await userEvent.click(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  );
  expect(screen.getAllByRole("option").map((row) => row.textContent)).toEqual([
    courseA.title,
    courseB.title,
  ]);
  expect(reportsApi.course).not.toHaveBeenCalled();
  expect(
    vi
      .mocked(learningService.getInstructorStatistics)
      .mock.calls.map(([id]) => id),
  ).toEqual([courseA.id]);
});

it.each(["DRAFT", "IN_REVIEW", "REJECTED"] as const)(
  "INS-03 rejects direct links to a %s course before requesting reports",
  async (status) => {
    const unapproved = { ...courseB, status };
    vi.mocked(reportsApi.courses).mockResolvedValue(page([courseA]));
    vi.mocked(reportsApi.course).mockResolvedValue(unapproved);
    showWorkspace(unapproved.id);
    expect(await screen.findByText("Khóa học chưa được duyệt")).toBeVisible();
    expect(reportsApi.course).toHaveBeenCalledWith(
      unapproved.id,
      expect.any(AbortSignal),
    );
    expectNoReportRequests();
    expect(
      screen.queryByRole("button", { name: "Xuất CSV toàn bộ" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
    );
    await userEvent.click(screen.getByRole("option", { name: courseA.title }));
    await waitFor(() =>
      expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
        courseA.id,
        undefined,
        expect.any(AbortSignal),
      ),
    );
    expect(
      screen.queryByText("Khóa học chưa được duyệt"),
    ).not.toBeInTheDocument();
  },
);

it("INS-03 validates an approved direct link outside the picker page", async () => {
  vi.mocked(reportsApi.courses).mockResolvedValue(page([courseA]));
  vi.mocked(reportsApi.course).mockResolvedValue(courseB);
  showWorkspace(courseB.id);
  await waitFor(() =>
    expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
      courseB.id,
      undefined,
      expect.any(AbortSignal),
    ),
  );
  expect(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  ).toHaveTextContent(courseB.title);
  expect(
    vi
      .mocked(learningService.getInstructorStatistics)
      .mock.calls.map(([id]) => id),
  ).toEqual([courseB.id]);
});

it("INS-03 shows no-approved-course state and refresh discovers a newly approved course", async () => {
  vi.mocked(reportsApi.courses)
    .mockResolvedValueOnce(page([]))
    .mockResolvedValue(page([courseA]));
  showWorkspace();
  expect(
    await screen.findByText("Bạn chưa có khóa học đã được duyệt"),
  ).toBeVisible();
  expectNoReportRequests();
  const refresh = screen.getByRole("button", { name: "Làm mới" });
  await waitFor(() => expect(refresh).toBeEnabled());
  await userEvent.click(refresh);
  await waitFor(() =>
    expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
      courseA.id,
      undefined,
      expect.any(AbortSignal),
    ),
  );
  expect(
    screen.queryByText("Bạn chưa có khóa học đã được duyệt"),
  ).not.toBeInTheDocument();
});

it("INS-03 keeps the current approved report while browsing another picker page", async () => {
  const firstPage = Array.from({ length: 20 }, (_, index) =>
    index === 0
      ? courseA
      : {
          ...courseA,
          id: `approved-${index}`,
          title: `Khóa đã duyệt ${index}`,
        },
  );
  vi.mocked(reportsApi.courses).mockImplementation(async (currentPage) => ({
    items: currentPage === 1 ? firstPage : [courseB],
    page: currentPage,
    limit: 20,
    total: 21,
  }));
  await mount();
  await userEvent.click(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Trang khóa học sau" }),
  );
  const option = await screen.findByRole("option", { name: courseB.title });
  await waitFor(() => expect(option).toBeEnabled());
  expect(reportsApi.courses).toHaveBeenCalledWith(
    2,
    "",
    expect.any(AbortSignal),
  );
  // An unchanged initial search must not reset a quickly opened second page.
  await act(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 350));
  });
  expect(screen.getByText("Trang 2/2")).toBeVisible();
  expect(screen.getByRole("option", { name: courseB.title })).toBe(option);
  expect(
    screen.getByRole("button", { name: /Khóa học báo cáo:/ }),
  ).toHaveTextContent(courseA.title);
  expect(
    vi
      .mocked(learningService.getInstructorStatistics)
      .mock.calls.some(([id]) => id === courseB.id),
  ).toBe(false);
  await userEvent.click(option);
  await waitFor(() =>
    expect(learningService.getInstructorStatistics).toHaveBeenCalledWith(
      courseB.id,
      undefined,
      expect.any(AbortSignal),
    ),
  );
});

it("INS-03 does not request reports when direct-link verification fails", async () => {
  vi.mocked(reportsApi.courses).mockResolvedValue(page([courseA]));
  vi.mocked(reportsApi.course).mockRejectedValue(new Error("Course not found"));
  showWorkspace("missing-course");
  expect(await screen.findByRole("alert")).toBeVisible();
  expectNoReportRequests();
});

it("INS-03 allows an approved course with zero learners", async () => {
  vi.mocked(learningService.getInstructorStatistics).mockResolvedValue({
    courseId: courseA.id,
    enrolledCount: 0,
    completedCount: 0,
    completionRatePercent: 0,
    averageProgressPercent: null,
    updatedAt: "2026-12-05T00:00:00Z",
  });
  await mount();
  const statistics = await screen.findByRole("region", {
    name: "Tổng quan toàn khóa",
  });
  expect(within(statistics).getAllByText("0")).toHaveLength(2);
  expect(within(statistics).getByText("—")).toBeVisible();
  expect(
    screen.queryByText("Khóa học chưa được duyệt"),
  ).not.toBeInTheDocument();
});
