import type {
  LearningDashboardCourse,
  RecommendationData,
} from "@/lib/contracts/learning";

export type RecommendationCourse = Pick<
  LearningDashboardCourse,
  "courseId" | "title" | "contentVersion"
>;

export interface DashboardRecommendation {
  recommendation: RecommendationData;
  courseTitle: string;
  title: string;
  href: string;
  actionLabel: "Ôn bài" | "Làm Quiz" | "Xem khóa học";
}
