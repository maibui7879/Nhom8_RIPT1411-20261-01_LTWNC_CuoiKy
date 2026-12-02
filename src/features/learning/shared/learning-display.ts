import type { LearningStatus } from "@/lib/contracts/learning";

export const learningStatusLabels: Record<LearningStatus, string> = {
  NOT_STARTED: "Chưa bắt đầu",
  IN_PROGRESS: "Đang học",
  COMPLETED: "Đã hoàn thành",
  OUTDATED: "Có nội dung cần học lại",
  RESET: "Cần học lại",
};

const percentFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});
export function formatPercent(value: number) {
  return `${percentFormatter.format(value)}%`;
}
