import type { Uuid } from "./common";
import type { CourseProgressData } from "./learning";
export type CourseProgressSummary = Omit<
  CourseProgressData,
  "userId" | "enrollmentId"
>;
export interface LearnerProgressSummary {
  displayName?: string | null;
  userId: Uuid;
  progress: CourseProgressSummary;
}
export interface LearnerProgressDetail extends LearnerProgressSummary {
  completedLessons: { lessonId: Uuid; title: string; completedAt: string }[];
  lastActivityAt: string | null;
}
export interface LearnerAssessmentSummary {
  userId: Uuid;
  courseId: Uuid;
  quizId: Uuid;
  gradedAttempts: number;
  bestScorePercent: number | null;
  passed: boolean;
  assessmentVersion: number;
}
