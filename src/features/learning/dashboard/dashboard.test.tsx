import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DashboardStats } from "./dashboard-stats";
import { DashboardCourseCard } from "./dashboard-course-card";
import { DashboardCourseList } from "./dashboard-course-list";
import { courseService } from "@/services/course.service";
import { dashboardFixture } from "./dashboard.fixture";
import { formatActivityDate } from "./dashboard.utils";
import { StudentDashboard } from "./student-dashboard";
import { loadStudentDashboard } from "./dashboard.server";
import { ApiClientError } from "@/lib/api-client";

vi.mock("./dashboard.server", () => ({ loadStudentDashboard: vi.fn() }));
vi.mock("@/services/course.service", () => ({
  courseService: { getCourse: vi.fn() },
}));
vi.mock("next/navigation", () => ({
  unstable_rethrow: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
beforeEach(() => vi.clearAllMocks());

afterEach(cleanup);
it("keeps the lesson link usable before and after a cover request fails", async () => {
  const progress = dashboardFixture().courses[0];
  const action = { href: "/learn?item=1", label: "Học tiếp", description: "" };
  let fail!: () => void;
  vi.mocked(courseService.getCourse).mockReturnValueOnce(
    new Promise((_, reject) => {
      fail = () => reject(new Error("offline"));
    }),
  );
  render(<DashboardCourseList courses={[{ progress, action }]} />);
  const link = screen.getByRole("link", { name: action.label });
  expect(link).toHaveAttribute("href", action.href);
  expect(screen.getByText(progress.title)).toBeInTheDocument();
  fail();
  expect(await screen.findByText(/Một số ảnh/)).toBeInTheDocument();
  expect(link).toBeInTheDocument();
});
it("shows a dash for missing quiz results and a real zero for a zero score", () => {
  const data = dashboardFixture();
  const { rerender } = render(<DashboardStats data={data} />);
  expect(screen.getByText("—")).toBeInTheDocument();
  data.recentQuizzes = [
    {
      attemptId: "attempt-1",
      courseId: "course-1",
      quizId: "quiz-1",
      assessmentVersion: 1,
      scorePercent: 0,
      passed: false,
      gradedAt: "2026-12-01T00:00:00Z",
    },
  ];
  rerender(<DashboardStats data={data} />);
  expect(screen.getByText("0%")).toBeInTheDocument();
});
it("does not confuse 100% lessons with course completion when a quiz is still missing", () => {
  const progress = dashboardFixture().courses[0];
  progress.completedRequiredLessons = 1;
  progress.lessonProgressPercent = 100;
  render(
    <DashboardCourseCard
      course={{
        progress,
        action: {
          href: "/dashboard/courses/course-1/learn?item=item-1",
          label: "Học tiếp",
          description: "",
        },
      }}
    />,
  );
  expect(screen.getByText("100%")).toBeInTheDocument();
  expect(screen.getByText("Còn Quiz bắt buộc")).toBeInTheDocument();
  expect(
    screen.getByText(/Điều kiện Quiz của khóa vẫn chưa được đáp ứng/),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Học tiếp" })).toHaveAttribute(
    "href",
    "/dashboard/courses/course-1/learn?item=item-1",
  );
});
it("explains a course that requires relearning without inventing completion", () => {
  const progress = dashboardFixture().courses[0];
  progress.status = "OUTDATED";
  render(
    <DashboardCourseCard
      course={{
        progress,
        action: { href: "/learn", label: "Học tiếp", description: "" },
      }}
    />,
  );
  expect(screen.getByText("Có nội dung cần học lại")).toBeInTheDocument();
  expect(screen.getByText(/Học lại phần được yêu cầu/)).toBeInTheDocument();
});
it("formats dates in Vietnam and safely ignores invalid timestamps", () => {
  expect(formatActivityDate("2026-12-01T00:00:00Z")).toContain("07:00");
  expect(formatActivityDate("invalid")).toBeNull();
});

it("renders the new-student empty state with discovery available", async () => {
  vi.mocked(loadStudentDashboard).mockResolvedValue({
    dashboard: {
      courses: [],
      recentQuizzes: [],
      updatedAt: "2026-12-01T00:00:00Z",
    },
    continuing: [],
    remainingCount: 0,
    nextCourse: null,
  });
  render(await StudentDashboard({ displayName: "Học viên mới" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Học viên mới",
  );
  expect(
    screen.getByRole("heading", { name: "Bạn chưa có khóa học đang học" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Khám phá khóa học" }),
  ).toHaveAttribute("href", "/dashboard/courses");
});

it("shows the completed-course state separately from never enrolled", async () => {
  const dashboard = dashboardFixture();
  dashboard.courses[0].status = "COMPLETED";
  dashboard.courses[0].nextStep = null;
  vi.mocked(loadStudentDashboard).mockResolvedValue({
    dashboard,
    continuing: [],
    remainingCount: 0,
    nextCourse: null,
  });
  render(await StudentDashboard({}));
  expect(
    screen.getByRole("heading", {
      name: "Đã hoàn thành các khóa đang theo học",
    }),
  ).toBeInTheDocument();
});

it("retains the Course section and offers retry if Learning fails", async () => {
  vi.mocked(loadStudentDashboard).mockRejectedValue(new Error("offline"));
  render(await StudentDashboard({ catalog: <p>Danh mục vẫn khả dụng</p> }));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Chưa tải được tiến độ học tập",
  );
  expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  expect(screen.getByText("Danh mục vẫn khả dụng")).toBeInTheDocument();
});

it("provides a login return path after a session expires", async () => {
  vi.mocked(loadStudentDashboard).mockRejectedValue(
    new ApiClientError(
      "expired",
      401,
      "UNAUTHORIZED",
      undefined,
      undefined,
      undefined,
    ),
  );
  render(await StudentDashboard({}));
  expect(screen.getByRole("link", { name: "Đăng nhập lại" })).toHaveAttribute(
    "href",
    "/login?next=%2Fdashboard",
  );
});
