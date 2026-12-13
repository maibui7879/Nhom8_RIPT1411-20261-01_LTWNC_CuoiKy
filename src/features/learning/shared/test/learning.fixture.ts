import type {
  LearningItemData,
  CourseOutlineData,
} from "@/lib/contracts/course";
import type { LearningPlayerData } from "../../player/player.types";
import type {
  CourseChapterAccessData,
  LearningDashboardData,
  LearningResumeData,
} from "@/lib/contracts/learning";

export const reading: LearningItemData = {
  id: "item-1",
  courseId: "course-1",
  lessonId: "lesson-1",
  revisionId: "revision-1",
  order: 1,
  contentVersion: 1,
  version: 1,
  title: "Biến và kiểu dữ liệu",
  type: "READING",
  body: "Nội dung bài đọc từ Course.",
  bodyFormat: "PLAIN_TEXT",
  required: true,
};

export function playerFixture(): LearningPlayerData {
  return {
    courseId: "course-1",
    title: "Nhập môn TypeScript",
    user: { displayName: "Học viên thử", email: "learner@example.test" },
    progress: {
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
    },
    selected: {
      item: { ...reading },
      chapterId: "chapter-1",
      chapterTitle: "Chương 1",
      lessonTitle: "Bài mở đầu",
    },
    chapters: [
      {
        id: "chapter-1",
        title: "Chương 1",
        access: {
          chapterId: "chapter-1",
          order: 1,
          contentVersion: 1,
          completedLessons: 0,
          totalLessons: 1,
          progressPercent: 0,
          status: "UNLOCKED",
          reason: null,
        },
        lessons: [
          {
            id: "lesson-1",
            title: "Bài mở đầu",
            items: [
              {
                id: reading.id,
                title: reading.title,
                type: reading.type,
                required: true,
              },
            ],
          },
        ],
      },
    ],
    lessonProgress: {
      userId: "user-1",
      courseId: "course-1",
      lessonId: "lesson-1",
      contentVersion: 1,
      status: "IN_PROGRESS",
      completedAt: null,
      items: [
        {
          learningItemId: "item-1",
          contentVersion: 1,
          status: "NOT_STARTED",
          completedAt: null,
          invalidatedAt: null,
          invalidationReason: null,
        },
      ],
    },
    resume: null,
    blockedChapter: null,
    versionMismatch: false,
  };
}

export function outlineFixture(): CourseOutlineData {
  return {
    courseId: "course-1",
    contentVersion: 1,
    revisionId: "revision-1",
    chapters: [
      {
        id: "chapter-1",
        title: "Chương 1",
        order: 1,
        courseId: "course-1",
        revisionId: "revision-1",
        version: 1,
        endSectionQuiz: null,
        lessons: [
          {
            id: "lesson-1",
            title: "Bài mở đầu",
            order: 1,
            courseId: "course-1",
            chapterId: "chapter-1",
            revisionId: "revision-1",
            version: 1,
            items: [{ ...reading }],
          },
        ],
      },
      {
        id: "chapter-2",
        title: "Chương 2",
        order: 2,
        courseId: "course-1",
        revisionId: "revision-1",
        version: 1,
        endSectionQuiz: null,
        lessons: [
          {
            id: "lesson-2",
            title: "Bài tiếp theo",
            order: 1,
            courseId: "course-1",
            chapterId: "chapter-2",
            revisionId: "revision-1",
            version: 1,
            items: [{ ...reading, id: "item-2", lessonId: "lesson-2" }],
          },
        ],
      },
    ],
  };
}

export function accessFixture(): CourseChapterAccessData {
  return {
    courseId: "course-1",
    contentVersion: 1,
    chapters: [
      {
        chapterId: "chapter-1",
        order: 1,
        contentVersion: 1,
        completedLessons: 0,
        totalLessons: 1,
        progressPercent: 0,
        status: "UNLOCKED",
        reason: null,
      },
      {
        chapterId: "chapter-2",
        order: 2,
        contentVersion: 1,
        completedLessons: 0,
        totalLessons: 1,
        progressPercent: 0,
        status: "LOCKED",
        reason: "PREVIOUS_CHAPTER_NOT_COMPLETED",
      },
    ],
  };
}

export const resume: LearningResumeData = {
  userId: "user-1",
  courseId: "course-1",
  lessonId: "lesson-1",
  learningItemId: "item-1",
  contentVersion: 1,
  positionSeconds: null,
  revision: 4,
  updatedAt: "2026-12-01T00:00:00Z",
};

export function dashboardFixture(): LearningDashboardData {
  return {
    courses: [
      {
        ...playerFixture().progress,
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
