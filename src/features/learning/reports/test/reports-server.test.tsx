import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { serverApiRequest } from "@/lib/server-api";
import { learningService } from "@/services/learning.service";
import { prepareReports } from "../reports.server";
import { ReportsWorkspace } from "../reports-workspace";
import { analytics, courseId, learner } from "./reports.fixture";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server-api", () => ({ serverApiRequest: vi.fn() }));
vi.mock("@/services/learning.service", () => ({
  learningService: {
    getInstructorAnalytics: vi.fn(),
    getInstructorStatistics: vi.fn(),
    getInstructorLearners: vi.fn(),
    getInstructorWeakSkills: vi.fn(async () => ({ skills: [] })),
  },
}));
vi.mock("../reports.api", async (original) => ({
  ...(await original<typeof import("../reports.api")>()),
  reportsApi: { courses: vi.fn(), profiles: vi.fn(async () => ({})) },
}));
const now = "2026-12-13T10:00:00Z";
const course = { id: courseId, title: "Test INS", status: "PUBLISHED" };
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

it("INS never preloads an unapproved or unknown course", async () => {
  vi.mocked(serverApiRequest).mockImplementation(async (url) => {
    if (url.includes("report-overview")) throw new Error("Denied");
    return { data: { items: [course, { id: "other", status: "DRAFT" }] } };
  });
  for (const id of ["missing", "other"]) {
    const state = await prepareReports("teacher", id, now);
    expect(state.queries).toHaveLength(1);
  }
  expect(serverApiRequest).toHaveBeenCalledTimes(4);
});

it("INS hydrates one settled snapshot even when the overview arrives late", async () => {
  const delayed = Promise.withResolvers<void>();
  vi.mocked(serverApiRequest).mockImplementation(async (url) => {
    if (!url.includes("report-overview"))
      return {
        data: {
          items: [{ ...course, description: "Long course description" }],
        },
      };
    await delayed.promise;
    return {
      data: {
        analytics: analytics(),
        learners: { items: [learner(1)], page: 1, total: 105, limit: 20 },
        statistics: { enrolledCount: 105, completedCount: 42 },
      },
    };
  });
  const request = prepareReports("teacher", courseId, now);
  await new Promise((resolve) => setTimeout(resolve, 0));
  delayed.resolve();
  const state = await request;
  expect(state.queries).toHaveLength(4);
  const list = state.queries.find((q) => q.queryKey[2] === "courses");
  expect(list?.state.data).toEqual({ items: [course] });
  for (const query of state.queries) {
    expect(query.state.status).toBe("success");
    expect(query.promise).toBeUndefined();
  }
  expect(serverApiRequest).toHaveBeenCalledTimes(2);
});

it("INS renders the approved report without requesting its three queries twice", async () => {
  vi.mocked(serverApiRequest).mockImplementation(async (url) => ({
    data: url.includes("report-overview")
      ? {
          analytics: { ...analytics(), quizScores: [] },
          learners: { items: [learner(1)], page: 1, total: 105, limit: 20 },
          statistics: {
            enrolledCount: 105,
            completedCount: 42,
            completionRatePercent: 40,
            averageProgressPercent: 64,
          },
        }
      : { items: [course], page: 1, total: 1, limit: 20 },
  }));
  const state = await prepareReports("teacher", courseId, now);
  render(
    <AlertModalProvider>
      <ReportsWorkspace
        initialState={state}
        initialCourseId={courseId}
        viewerId="teacher"
        now={now}
      />
    </AlertModalProvider>,
  );
  expect(
    await screen.findByRole("button", { name: /Xem chi tiết/ }),
  ).toBeVisible();
  expect(
    await screen.findByRole("region", { name: "Tổng quan toàn khóa" }),
  ).toHaveTextContent("105");
  expect(
    document.querySelector(".learning-reports-chart-grid svg"),
  ).toBeTruthy();
  expect(learningService.getInstructorAnalytics).not.toHaveBeenCalled();
  expect(learningService.getInstructorStatistics).not.toHaveBeenCalled();
  expect(learningService.getInstructorLearners).not.toHaveBeenCalled();
});
