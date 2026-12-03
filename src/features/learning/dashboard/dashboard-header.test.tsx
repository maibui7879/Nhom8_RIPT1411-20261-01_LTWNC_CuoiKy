import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { DashboardHeader } from "./dashboard-header";
import { dashboardFixture } from "./dashboard.fixture";
import { findNextDashboardCourse } from "./dashboard.utils";
import type { StudentDashboardData } from "./dashboard.types";

afterEach(cleanup);

function headerData(): StudentDashboardData {
  const dashboard = dashboardFixture();
  return {
    dashboard,
    continuing: [],
    remainingCount: 1,
    nextCourse: {
      progress: dashboard.courses[0],
      thumbnailUrl: null,
      category: null,
      action: {
        href: "/dashboard/courses/course-1/learn?item=item-1",
        label: "Học tiếp",
        description: "Tiếp tục bài học.",
      },
    },
    metadataUnavailable: false,
  };
}

it("PRG-05 greets the verified student and shows the real resume destination", () => {
  const data = headerData();
  render(<DashboardHeader displayName="  Nguyễn An  " data={data} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Chào mừng trở lại, Nguyễn An!",
  );
  expect(
    screen.getByRole("link", { name: /Học ngay bài gần nhất/ }),
  ).toHaveAttribute("href", "/dashboard/courses/course-1/learn?item=item-1");
  expect(
    screen.queryByText(/thời khóa biểu|Trở thành giảng viên/i),
  ).not.toBeInTheDocument();
});

it("PRG-05 counts course completion from status even when all lessons are done", () => {
  const data = headerData();
  const pendingQuiz = data.dashboard.courses[0];
  pendingQuiz.completedRequiredLessons = 1;
  pendingQuiz.lessonProgressPercent = 100;
  data.dashboard.courses.push(
    {
      ...pendingQuiz,
      courseId: "completed",
      status: "COMPLETED",
      nextStep: null,
      completedRequiredLessons: 4,
    },
    {
      ...pendingQuiz,
      courseId: "new",
      status: "NOT_STARTED",
      completedRequiredLessons: 0,
    },
  );
  render(<DashboardHeader data={data} />);
  const summary = screen.getByRole("banner").querySelector("p")!;
  expect(summary).toHaveTextContent(
    "Bạn đang học 1 khóa, đã hoàn thành 1 khóa và 5 bài học bắt buộc.",
  );
});

it("PRG-05 a new enrollee gets a first-lesson action instead of a fabricated resume", () => {
  const data = headerData();
  data.nextCourse!.progress.status = "NOT_STARTED";
  data.nextCourse!.action.label = "Bắt đầu học";
  render(<DashboardHeader data={data} />);
  expect(screen.getByRole("link", { name: /Bắt đầu học/ })).toBeVisible();
  expect(
    screen.queryByRole("link", { name: /Học ngay bài gần nhất/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("banner")).toHaveTextContent("đang học 0 khóa");
});

it("PRG-05 never invents a lesson URL for a quiz or lesson-completion next step", () => {
  const data = headerData();
  data.nextCourse!.progress.nextStep = {
    kind: "QUIZ",
    quizId: "quiz-1",
    assessmentVersion: 2,
  };
  data.nextCourse!.action = {
    href: "/dashboard/courses/course-1/learn",
    label: "Mở giáo trình",
    description: "",
  };
  render(<DashboardHeader data={data} />);
  expect(screen.getByRole("link", { name: /Mở giáo trình/ })).toHaveAttribute(
    "href",
    "/dashboard/courses/course-1/learn",
  );
  expect(
    screen.queryByRole("link", { name: /Học ngay bài gần nhất/ }),
  ).not.toBeInTheDocument();
});

it("PRG-05 no enrolments or remaining next step means no resume link", () => {
  const data = headerData();
  data.dashboard.courses = [];
  data.nextCourse = null;
  const { rerender } = render(<DashboardHeader data={data} />);
  expect(screen.getByText("Bạn chưa ghi danh khóa học nào.")).toBeVisible();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  data.dashboard.courses = [
    { ...dashboardFixture().courses[0], status: "COMPLETED", nextStep: null },
  ];
  rerender(<DashboardHeader data={data} />);
  expect(screen.getByRole("banner")).toHaveTextContent("đã hoàn thành 1 khóa");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

it("PRG-05 unavailable Learning data keeps identity without displaying false zero counts", () => {
  render(<DashboardHeader displayName="Nguyễn An" />);
  const header = screen.getByRole("banner");
  expect(within(header).getByRole("heading")).toHaveTextContent("Nguyễn An");
  expect(header.querySelector("p")).toBeNull();
  expect(within(header).queryByRole("link")).not.toBeInTheDocument();
});

it("PRG-05 missing display name uses the screen title instead of a fake name", () => {
  render(<DashboardHeader displayName="   " data={headerData()} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Tổng quan học tập",
  );
});

it("PRG-08 prefers the most recently studied eligible course over a newer enrolment", () => {
  const base = dashboardFixture().courses[0];
  const old = {
    ...base,
    courseId: "old",
    lastActivityAt: "2026-12-01T08:00:00Z",
  };
  const latest = {
    ...base,
    courseId: "latest",
    lastActivityAt: "2026-12-02T08:00:00Z",
  };
  const newlyEnrolled = {
    ...base,
    courseId: "new",
    status: "NOT_STARTED" as const,
    lastActivityAt: "2026-12-03T08:00:00Z",
  };
  const finished = {
    ...base,
    courseId: "done",
    status: "COMPLETED" as const,
    nextStep: null,
    lastActivityAt: "2026-12-03T09:00:00Z",
  };
  const courses = [newlyEnrolled, finished, old, latest];
  expect(findNextDashboardCourse(courses)?.courseId).toBe("latest");
  expect(courses.map((course) => course.courseId)).toEqual([
    "new",
    "done",
    "old",
    "latest",
  ]);
});

it("PRG-08 only new courses falls back to the latest enrolment; none eligible has no action", () => {
  const base = dashboardFixture().courses[0];
  const older = { ...base, courseId: "old", status: "NOT_STARTED" as const };
  const latest = {
    ...older,
    courseId: "new",
    lastActivityAt: "2026-12-02T08:00:00Z",
  };
  expect(findNextDashboardCourse([older, latest])?.courseId).toBe("new");
  expect(
    findNextDashboardCourse([{ ...base, nextStep: null }]),
  ).toBeUndefined();
  expect(findNextDashboardCourse([])).toBeUndefined();
});

it("PRG-08 invalid activity dates cannot outrank a valid recent activity", () => {
  const base = dashboardFixture().courses[0];
  const invalid = {
    ...base,
    courseId: "invalid",
    lastActivityAt: "not-a-date",
  };
  expect(findNextDashboardCourse([invalid, base])?.courseId).toBe(
    base.courseId,
  );
});
