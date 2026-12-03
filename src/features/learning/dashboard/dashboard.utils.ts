import type { LearningDashboardCourse } from "@/lib/contracts/learning";

export {
  learningStatusLabels,
  formatPercent,
} from "../shared/learning-display";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function formatActivityDate(value: string) {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? dateFormatter.format(timestamp) : null;
}

export function formatPosition(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
export function findNextDashboardCourse(courses: LearningDashboardCourse[]) {
  return courses
    .filter((course) => course.nextStep !== null)
    .sort((a, b) => {
      const notStarted =
        Number(a.status === "NOT_STARTED") - Number(b.status === "NOT_STARTED");
      if (notStarted) return notStarted;
      const activity = (course: LearningDashboardCourse) => {
        const time = Date.parse(course.lastActivityAt);
        return Number.isFinite(time) ? time : 0;
      };
      return activity(b) - activity(a);
    })[0];
}
