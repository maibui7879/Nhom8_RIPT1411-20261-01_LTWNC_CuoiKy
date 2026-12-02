import type { LearningAnalyticsData } from "@/lib/contracts/learning";
import type {
  LearnerProgressDetail,
  LearnerProgressSummary,
} from "@/lib/contracts/reporting";

export const courseId = "4addd740-be6c-460a-896b-b3c37c62d83a";
export function learner(index: number, lessons = 4): LearnerProgressSummary {
  return {
    userId: `learner-${index}`,
    progress: {
      courseId,
      contentVersion: 1,
      status: "IN_PROGRESS",
      completedRequiredItems: lessons,
      totalRequiredItems: 4,
      progressPercent: lessons * 25,
      completedRequiredLessons: lessons,
      totalRequiredLessons: 4,
      lessonProgressPercent: lessons * 25,
      passedRequiredAssessments: 0,
      totalRequiredAssessments: 1,
      completedAt: null,
      updatedAt: "2026-11-30T05:00:00.000Z",
    },
  };
}
export function detail(): LearnerProgressDetail {
  return {
    ...learner(96),
    completedLessons: Array.from({ length: 4 }, (_, i) => ({
      lessonId: `lesson-${i}`,
      title: `Bài ${i + 1}: Kiểm thử tiến độ`,
      completedAt: `2026-11-${25 + i}T05:00:00.000Z`,
    })),
    lastActivityAt: "2026-11-30T06:00:00.000Z",
  };
}
export function analytics(): LearningAnalyticsData {
  const bands = (counts: number[]) =>
    counts.map((count, i) => ({
      fromPercent: i * 25,
      toPercent: (i + 1) * 25,
      count,
    }));
  return {
    courseId,
    enrolledCount: 105,
    lessonProgressDistribution: bands([24, 26, 25, 30]),
    lessonProgressTrend: [
      { day: "2026-11-25", completedLessons: 16 },
      { day: "2026-11-27", completedLessons: 20 },
    ],
    quizScores: [
      {
        quizId: "quiz-test",
        assessmentVersion: 1,
        gradedAttempts: 11,
        scoreDistribution: bands([8, 0, 0, 3]),
        trend: [
          {
            day: "2026-11-30",
            gradedAttempts: 11,
            averageScorePercent: 430 / 11,
          },
        ],
      },
      {
        quizId: "quiz-test",
        assessmentVersion: 2,
        gradedAttempts: 1,
        scoreDistribution: bands([0, 0, 1, 0]),
        trend: [
          { day: "2026-11-30", gradedAttempts: 1, averageScorePercent: 50 },
        ],
      },
    ],
    updatedAt: "2026-12-01T08:00:00.000Z",
  };
}
