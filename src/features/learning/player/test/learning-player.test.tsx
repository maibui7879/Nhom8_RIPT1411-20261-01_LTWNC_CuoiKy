import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { LearningPlayer } from "../learning-player";
import { playerFixture } from "../../shared/test/learning.fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/services/learning.service", () => ({
  learningService: {
    saveResume: vi.fn(),
    completeItem: vi.fn(),
    completeLesson: vi.fn(),
  },
}));
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("shows lesson progress from the backend separately from item progress", () => {
  const data = playerFixture();
  data.progress.progressPercent = 100;
  render(<LearningPlayer data={data} />, { wrapper: AlertModalProvider });
  expect(
    screen.getByRole("progressbar", { name: "Tiến độ bài học của khóa" }),
  ).toHaveAttribute("value", "0");
  expect(screen.getByText("Nội dung bài đọc từ Course.")).toBeInTheDocument();
});
it("keeps a locked chapter unclickable and explains its policy", () => {
  const data = playerFixture();
  data.chapters[0].access!.status = "LOCKED";
  data.chapters[0].access!.reason = "PREVIOUS_CHAPTER_NOT_COMPLETED";
  render(<LearningPlayer data={data} />, { wrapper: AlertModalProvider });
  expect(
    screen.getByText(/Hoàn thành các điều kiện của chương trước/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: /Biến và kiểu dữ liệu/ }),
  ).not.toBeInTheDocument();
});
it("switches resource tabs with the keyboard and shows an honest empty state", async () => {
  render(<LearningPlayer data={playerFixture()} />, {
    wrapper: AlertModalProvider,
  });
  const user = userEvent.setup();
  screen.getByRole("tab", { name: "Nội dung bài học" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("tab", { name: /Tài liệu tải về/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(
    screen.getByText("Chưa có tài liệu đính kèm cho nội dung này."),
  ).toBeVisible();
});
it("does not display the manual completion control for a quiz", () => {
  const data = playerFixture();
  data.selected!.item = {
    ...data.selected!.item,
    type: "QUIZ",
    quizId: "quiz-1",
    assessmentVersion: 1,
  };
  render(<LearningPlayer data={data} />, { wrapper: AlertModalProvider });
  expect(
    screen.queryByRole("button", { name: /^Hoàn thành nội dung$/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText(/Không thể đánh dấu hoàn thành bằng tay/),
  ).toBeInTheDocument();
});
