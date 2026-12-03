import "server-only";

import { unstable_rethrow } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import { dashboardServer } from "@/services/dashboard.server";
import { courseService } from "@/services/course.service";
import type { ApiResponse } from "@/lib/types";
import type { CourseOutlineData } from "@/lib/contracts/course";
import type { LearningDashboardCourse } from "@/lib/contracts/learning";
import { paths } from "@/route/paths";
import { findNextDashboardCourse, formatPosition } from "./dashboard.utils";
import type { DashboardCourse, StudentDashboardData } from "./dashboard.types";

async function courseAction(
  course: LearningDashboardCourse,
): Promise<DashboardCourse["action"]> {
  const step = course.nextStep;
  const fallback = {
    href: paths.learn(course.courseId),
    label: "Mở giáo trình",
    description: "Xem nội dung và điều kiện hoàn thành khóa học.",
  };
  if (!step) return fallback;

  if (step.kind === "LEARNING_ITEM") {
    return {
      href: paths.learn(course.courseId, step.learningItemId),
      label: course.status === "NOT_STARTED" ? "Bắt đầu học" : "Học tiếp",
      description:
        step.positionSeconds !== null && step.positionSeconds > 0
          ? `Tiếp tục từ ${formatPosition(step.positionSeconds)} ở nội dung đang học.`
          : course.status === "NOT_STARTED"
            ? "Bắt đầu bài học đầu tiên của khóa học."
            : "Tiếp tục bài học còn dang dở trong khóa học.",
    };
  }

  // Resolve a lesson/quiz into the existing player's item URL, using the
  // authenticated student's snapshot. An unmatched version never supplies IDs.
  try {
    const { data: outline } = await serverApiRequest<
      ApiResponse<CourseOutlineData>
    >(`/api/v1/courses/${encodeURIComponent(course.courseId)}/outline`, {
      signal: AbortSignal.timeout(12_000),
    });
    if (outline.contentVersion !== course.contentVersion) return fallback;
    const lessons = outline.chapters.flatMap((chapter) => chapter.lessons);
    const item =
      step.kind === "COMPLETE_LESSON"
        ? lessons
            .find((lesson) => lesson.id === step.lessonId)
            ?.items.filter((entry) => entry.type !== "QUIZ")
            .at(-1)
        : lessons
            .flatMap((lesson) => lesson.items)
            .find(
              (entry) =>
                entry.type === "QUIZ" &&
                entry.quizId === step.quizId &&
                entry.assessmentVersion === step.assessmentVersion,
            );
    return {
      href: paths.learn(course.courseId, item?.id),
      label: step.kind === "COMPLETE_LESSON" ? "Mở bài học" : "Mở giáo trình",
      description:
        step.kind === "COMPLETE_LESSON"
          ? "Các nội dung đã học xong; mở bài để xác nhận hoàn thành."
          : "Hoàn thành quiz bắt buộc theo điều kiện của khóa học để tiếp tục.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return fallback;
  }
}

export async function loadStudentDashboard(): Promise<StudentDashboardData> {
  const dashboard = await dashboardServer.student();
  const unfinished = dashboard.courses.filter(
    (course) => course.status !== "COMPLETED" || course.nextStep !== null,
  );
  let metadataUnavailable = false;
  const continuing = await Promise.all(
    unfinished.slice(0, 3).map(async (progress): Promise<DashboardCourse> => {
      const [metadata, action] = await Promise.all([
        courseService.getCourse(progress.courseId).catch((error: unknown) => {
          unstable_rethrow(error);
          metadataUnavailable = true;
          return null;
        }),
        courseAction(progress),
      ]);
      return {
        progress,
        thumbnailUrl: metadata?.thumbnailUrl ?? null,
        category: metadata?.category?.join(" · ") || null,
        action,
      };
    }),
  );
  const nextProgress = findNextDashboardCourse(unfinished);
  const nextCourse = nextProgress
    ? (continuing.find(
        (course) => course.progress.courseId === nextProgress.courseId,
      ) ?? {
        progress: nextProgress,
        thumbnailUrl: null,
        category: null,
        action: await courseAction(nextProgress),
      })
    : null;
  return {
    dashboard,
    continuing,
    remainingCount: unfinished.length,
    nextCourse,
    metadataUnavailable,
  };
}
