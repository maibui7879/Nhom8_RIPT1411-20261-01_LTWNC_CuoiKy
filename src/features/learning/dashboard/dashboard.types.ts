import type {
  LearningDashboardCourse,
  LearningDashboardData,
} from "@/lib/contracts/learning";

export interface DashboardCourse {
  progress: LearningDashboardCourse;
  thumbnailUrl: string | null;
  category: string | null;
  action: { href: string; label: string; description: string };
}

export interface StudentDashboardData {
  dashboard: LearningDashboardData;
  continuing: DashboardCourse[];
  remainingCount: number;
  nextCourse: DashboardCourse | null;
  metadataUnavailable: boolean;
}
