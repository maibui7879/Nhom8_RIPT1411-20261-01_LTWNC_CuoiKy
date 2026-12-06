import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EnrollButton } from "./enroll-button";
import { courseService } from "@/services/course.service";
import { useAuth } from "@/components/auth/auth-provider";
import { loginForCourse } from "@/route/paths";

vi.mock("@/components/auth/auth-provider", () => ({ useAuth: vi.fn() }));
vi.mock("@/services/course.service", () => ({
  courseService: { enrollInCourse: vi.fn() },
}));
const { push, confirm } = vi.hoisted(() => ({
  push: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock("@/components/modals/alert-modal", () => ({
  useAlertModal: () => ({ confirm }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeEach(() => {
  vi.clearAllMocks();
  confirm.mockReset();
  confirm.mockResolvedValue(false);
});
afterEach(cleanup);
function session(role: "STUDENT" | "INSTRUCTOR" | "ADMIN" | null) {
  vi.mocked(useAuth).mockReturnValue({
    user: role ? { id: "user-1", email: "user@example.test", role } : null,
    loading: false,
  } as ReturnType<typeof useAuth>);
}

it("asks guests to log in with a return URL without attempting enrollment", () => {
  session(null);
  render(<EnrollButton courseId="course-1" />);
  expect(
    screen.getByRole("link", { name: "Đăng nhập để nhập học" }),
  ).toHaveAttribute("href", loginForCourse("course-1"));
  expect(courseService.enrollInCourse).not.toHaveBeenCalled();
});

it("enrolls only after a signed-in student confirms", async () => {
  session("STUDENT");
  vi.mocked(courseService.enrollInCourse).mockResolvedValue({
    enrollmentId: "enrollment-1",
    courseId: "course-1",
    userId: "user-1",
    status: "ACTIVE",
    contentVersion: 1,
    enrolledAt: "2026-12-01T00:00:00Z",
  });
  confirm.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  render(<EnrollButton courseId="course-1" />);
  expect(courseService.enrollInCourse).not.toHaveBeenCalled();
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Nhập học khóa học" }));
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Bạn đã nhập học khóa học này.",
  );
  expect(courseService.enrollInCourse).toHaveBeenCalledExactlyOnceWith(
    "course-1",
  );
  expect(confirm).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ title: "Xác nhận nhập học" }),
  );
  expect(confirm).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ variant: "success", confirmLabel: "Học ngay" }),
  );
  expect(push).not.toHaveBeenCalled();
});

it("does not enroll when the confirmation is cancelled", async () => {
  session("STUDENT");
  render(<EnrollButton courseId="course-1" />);
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Nhập học khóa học" }));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(courseService.enrollInCourse).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});

it("navigates to learning only when the student chooses to start", async () => {
  session("STUDENT");
  confirm.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
  vi.mocked(courseService.enrollInCourse).mockResolvedValue({
    enrollmentId: "enrollment-1",
    courseId: "course-1",
    userId: "user-1",
    status: "ACTIVE",
    contentVersion: 1,
    enrolledAt: "2026-12-01T00:00:00Z",
  });
  render(<EnrollButton courseId="course-1" />);
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Nhập học khóa học" }));
  await waitFor(() =>
    expect(push).toHaveBeenCalledExactlyOnceWith(
      "/dashboard/courses/course-1/learn",
    ),
  );
});

it("shows enrollment errors without opening a success confirmation", async () => {
  session("STUDENT");
  confirm.mockResolvedValueOnce(true);
  vi.mocked(courseService.enrollInCourse).mockRejectedValueOnce(
    new Error("Không thể nhập học"),
  );
  render(<EnrollButton courseId="course-1" />);
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Nhập học khóa học" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Không thể nhập học",
  );
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(push).not.toHaveBeenCalled();
});

it.each(["INSTRUCTOR", "ADMIN"] as const)(
  "offers learner enrollment to %s",
  (role) => {
    session(role);
    render(<EnrollButton courseId="course-1" instructorId="another-user" />);
    expect(
      screen.getByRole("button", { name: "Nhập học khóa học" }),
    ).toBeEnabled();
    expect(courseService.enrollInCourse).not.toHaveBeenCalled();
  },
);

it("does not offer enrollment in the instructor's own course", () => {
  session("INSTRUCTOR");
  render(<EnrollButton courseId="course-1" instructorId="user-1" />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(courseService.enrollInCourse).not.toHaveBeenCalled();
});
