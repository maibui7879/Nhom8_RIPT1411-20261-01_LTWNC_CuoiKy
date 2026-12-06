import type { QuizStatus } from "@/lib/contracts/quiz";

export const quizStatusLabels: Record<QuizStatus, string> = {
  DRAFT: "Bản nháp",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Đã lưu trữ",
};
