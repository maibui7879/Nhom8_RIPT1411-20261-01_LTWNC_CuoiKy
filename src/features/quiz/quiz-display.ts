import type { QuizStatus } from "@/lib/contracts/quiz";

export const quizStatusLabels: Record<QuizStatus, string> = {
  DRAFT: "Chưa hoàn tất",
  PUBLISHED: "Đã hoàn tất",
  ARCHIVED: "Đã lưu trữ",
};
