import { StrictMode, type ReactNode } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { LearnerDetail } from "../learner-detail";
import { LearnerTable } from "../learner-table";
import {
  LessonTrend,
  ProgressDistribution,
  QuizScores,
} from "../report-charts";
import { ReportFilters } from "../report-filters";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { WeakSkills } from "../weak-skills";
import { analytics, courseId, detail, learner } from "./reports.fixture";

vi.mock("@/services/learning.service", () => ({
  learningService: {
    getInstructorLearner: vi.fn(),
    getInstructorLearners: vi.fn(),
  },
}));
vi.mock("../reports.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../reports.api")>()),
  reportSignal: (s: AbortSignal) => s,
  reportsApi: { profiles: vi.fn(async () => ({})) },
}));
function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return (
    <AlertModalProvider>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </AlertModalProvider>
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    }),
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    }),
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("INS-03 shows lesson completion separately from course status and lists exact completed lessons", async () => {
  vi.mocked(learningService.getInstructorLearner).mockResolvedValue(detail());
  const close = vi.fn();
  render(
    <StrictMode>
      <LearnerDetail
        viewerId="teacher"
        courseId={courseId}
        userId="learner-96"
        name="Học viên 096"
        onClose={close}
      />
    </StrictMode>,
    { wrapper },
  );
  expect(await screen.findByText("4/4 bài · 100%")).toBeVisible();
  expect(screen.getByText("Đang học")).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  expect(screen.getByText("Bài 4: Kiểm thử tiến độ")).toBeVisible();
  expect(screen.getByText(/30\/11\/2026/)).toBeVisible();
  fireEvent(
    screen.getByRole("dialog"),
    new Event("cancel", { cancelable: true }),
  );
  expect(close).toHaveBeenCalledOnce();
});
it("INS-03 distinguishes no completed lessons and no activity", async () => {
  vi.mocked(learningService.getInstructorLearner).mockResolvedValue({
    ...learner(1, 0),
    completedLessons: [],
    lastActivityAt: null,
  });
  render(
    <LearnerDetail
      viewerId="teacher"
      courseId={courseId}
      userId="learner-1"
      name="Học viên 001"
      onClose={vi.fn()}
    />,
    { wrapper },
  );
  expect(await screen.findByText("0/4 bài · 0%")).toBeVisible();
  expect(screen.getByText("Chưa có hoạt động")).toBeVisible();
  expect(screen.getByText("Chưa có bài học hoàn thành.")).toBeVisible();
});
it.each([
  ["OUTDATED", "Có nội dung cần học lại"],
  ["RESET", "Cần học lại"],
] as const)(
  "INS-03 preserves backend status %s without calling it completed",
  async (status, label) => {
    const row = learner(1, 0);
    row.progress.status = status;
    vi.mocked(learningService.getInstructorLearner).mockResolvedValue({
      ...row,
      completedLessons: [],
      lastActivityAt: "2026-11-30T05:00:00Z",
    });
    render(
      <LearnerDetail
        viewerId="teacher"
        courseId={courseId}
        userId={row.userId}
        name="Học viên học lại"
        onClose={vi.fn()}
      />,
      { wrapper },
    );
    expect(await screen.findByText(label)).toBeVisible();
    expect(screen.getByText("0/4 bài · 0%")).toBeVisible();
    expect(screen.queryByText("Đã hoàn thành")).not.toBeInTheDocument();
  },
);

it("INS-03 retries detail failures without displaying fabricated results", async () => {
  vi.mocked(learningService.getInstructorLearner)
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce(detail());
  render(
    <LearnerDetail
      viewerId="teacher"
      courseId={courseId}
      userId="learner-96"
      name="Học viên"
      onClose={vi.fn()}
    />,
    { wrapper },
  );
  await screen.findByRole("alert");
  expect(screen.queryByText("4/4 bài · 100%")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /Thử lại/ }));
  expect(await screen.findByText("4/4 bài · 100%")).toBeVisible();
});
it("INS-03 paginates 105 learners through six pages without assuming the first 20 are the whole roster", async () => {
  vi.mocked(learningService.getInstructorLearners).mockImplementation(
    async (_id, query) => {
      const p = query?.page ?? 1;
      return {
        page: p,
        limit: 20,
        total: 105,
        items: Array.from(
          { length: Math.min(20, 105 - (p - 1) * 20) },
          (_, i) => learner((p - 1) * 20 + i + 1),
        ),
      };
    },
  );
  render(
    <LearnerTable
      viewerId="teacher"
      courseId={courseId}
      courseTitle="Khóa thử"
    />,
    { wrapper },
  );
  await screen.findByText("Trang 1/6");
  expect(screen.getAllByRole("button", { name: /Xem chi tiết/ })).toHaveLength(
    20,
  );
  expect(screen.getByRole("button", { name: /Trước/ })).toBeDisabled();
  for (let p = 2; p <= 6; p++) {
    await userEvent.click(screen.getByRole("button", { name: /Sau/ }));
    await screen.findByText(`Trang ${p}/6`);
  }
  expect(screen.getAllByRole("button", { name: /Xem chi tiết/ })).toHaveLength(
    5,
  );
  expect(screen.getByRole("button", { name: /Sau/ })).toBeDisabled();
  expect(
    vi
      .mocked(learningService.getInstructorLearners)
      .mock.calls.map((c) => c[1]?.page),
  ).toEqual([1, 2, 3, 4, 5, 6]);
});
it("INS-09 charts preserve band counts, show gaps as zero and keep quiz versions separate", async () => {
  const data = analytics();
  render(
    <>
      <ProgressDistribution data={data} />
      <LessonTrend
        data={data}
        range={{ from: "2026-11-25", to: "2026-11-28" }}
      />
      <QuizScores
        data={data}
        quizNames={{
          "quiz-test:1": "Kiến thức nền tảng",
          "quiz-test:2": "Tổng kết",
        }}
      />
    </>,
  );
  const titles = document.querySelectorAll("svg circle title");
  expect(titles).toHaveLength(4);
  for (const title of titles) {
    expect(title.childNodes).toHaveLength(1);
    expect(title.textContent).toMatch(/^\d{2}\/\d{2}: \d+ bài$/);
  }
  const bands = screen.getByRole("list", {
    name: "Số học viên theo phần trăm bài hoàn thành",
  });
  expect(
    within(bands)
      .getAllByRole("progressbar")
      .map((el) => el.getAttribute("value")),
  ).toEqual(["24", "26", "25", "30"]);
  expect(
    screen.getByRole("img", { name: /Số bài hoàn thành theo thời gian/ }),
  ).toBeInTheDocument();
  expect(screen.getByText("39,1%")).toBeVisible();
  expect(
    screen.getByRole("option", { name: "Kiến thức nền tảng · v1" }),
  ).toBeVisible();
  expect(screen.getByRole("option", { name: "Tổng kết · v2" })).toBeVisible();
  await userEvent.selectOptions(
    screen.getByLabelText("Quiz / phiên bản"),
    "quiz-test:2",
  );
  expect(screen.getByText("50%")).toBeVisible();
  expect(screen.queryByText("39,1%")).not.toBeInTheDocument();
  await userEvent.click(screen.getByText("Xem bảng số liệu biểu đồ"));
  const dayRow = screen.getByRole("cell", { name: "26/11" }).closest("tr")!;
  expect(within(dayRow).getByText("0")).toBeVisible();
});
it("INS-07 only counts learners with evidence in the weak-skill rate", () => {
  render(
    <WeakSkills
      data={{
        courseId,
        enrolledCount: 105,
        skills: [
          {
            skillId: "skill",
            skillName: "Đọc hiểu dữ liệu tiếng Việt",
            assessedLearnerCount: 10,
            weakLearnerCount: 8,
            weakRatePercent: 80,
          },
        ],
        updatedAt: "2026-12-01T08:00:00Z",
      }}
    />,
  );
  expect(
    screen.getByRole("row", { name: /Đọc hiểu dữ liệu tiếng Việt 10 8 80%/ }),
  ).toBeVisible();
});
it("INS-09 rejects reversed dates before changing the active filter and accepts a valid range", async () => {
  const change = vi.fn();
  render(
    <ReportFilters
      range={{ from: "2026-11-25", to: "2026-12-01" }}
      now="2026-12-01T09:00:00Z"
      onChange={change}
    />,
  );
  await userEvent.click(screen.getByText("25/11 – 01/12/2026"));
  fireEvent.change(screen.getByLabelText("Từ ngày (UTC)"), {
    target: { value: "2026-12-02" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Ngày kết thúc");
  expect(change).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Từ ngày (UTC)"), {
    target: { value: "2026-12-01" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Áp dụng" }));
  await waitFor(() =>
    expect(change).toHaveBeenCalledWith({
      from: "2026-12-01",
      to: "2026-12-01",
    }),
  );
});
