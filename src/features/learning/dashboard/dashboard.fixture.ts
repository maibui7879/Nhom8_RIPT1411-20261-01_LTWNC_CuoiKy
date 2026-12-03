import type { LearningDashboardData } from "@/lib/contracts/learning";

export function dashboardFixture(): LearningDashboardData {
  return {
    courses: [
      {
        userId: "user-1",
        courseId: "course-1",
        enrollmentId: "enroll-1",
        contentVersion: 1,
        status: "IN_PROGRESS",
        completedRequiredItems: 0,
        totalRequiredItems: 1,
        progressPercent: 0,
        completedRequiredLessons: 0,
        totalRequiredLessons: 1,
        lessonProgressPercent: 0,
        passedRequiredAssessments: 0,
        totalRequiredAssessments: 1,
        completedAt: null,
        updatedAt: "2026-12-01T00:00:00Z",
        title: "Nhập môn TypeScript",
        lastActivityAt: "2026-12-01T00:00:00Z",
        nextStep: {
          kind: "LEARNING_ITEM",
          lessonId: "lesson-1",
          learningItemId: "item-1",
          positionSeconds: null,
        },
      },
    ],
    recentQuizzes: [],
    updatedAt: "2026-12-01T00:00:00Z",
  };
}
