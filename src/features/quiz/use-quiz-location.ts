"use client";

import { useQuery } from "@tanstack/react-query";
import { loadAuthoring } from "@/features/courses/authoring-api";
import { quizService } from "@/services/quiz.service";
import { courseService } from "@/services/course.service";
import type { QuizData } from "@/lib/contracts/quiz";
import type { SelectedQuizLocation } from "./quiz-configuration";

export function useQuizLocation(quiz: QuizData | undefined) {
  const context = useQuery({
    queryKey: ["quiz-course", quiz?.courseId, quiz?.revisionId ?? "current"],
    enabled: !!quiz,
    queryFn: async () => {
      const data = await loadAuthoring(quiz!.courseId, quiz!.revisionId);
      // The authoring endpoint automatically opens an active course revision.
      // A Quiz without revisionId must use the published/original outline.
      if (!quiz!.revisionId && data.revision) {
        const outline = await courseService.getCourseOutline(quiz!.courseId);
        return { ...data, revision: null, outline };
      }
      return data;
    },
  });
  const authoring = context.data;
  const revisionMatches =
    !!authoring &&
    (authoring.revision?.id ?? null) === (quiz?.revisionId ?? null);
  const chapter = revisionMatches
    ? authoring?.outline.chapters.find((row) => row.id === quiz?.chapterId)
    : undefined;
  const lesson = chapter?.lessons.find((row) => row.id === quiz?.lessonId);
  const location: SelectedQuizLocation | null = quiz
    ? {
        courseId: quiz.courseId,
        courseTitle: authoring?.course.title ?? "Không tải được tên khóa học",
        chapterId: quiz.chapterId,
        chapterTitle:
          chapter?.title ?? "Không tìm thấy chương trong giáo trình hiện tại",
        placement: quiz.placement,
        lessonId: quiz.lessonId,
        lessonTitle: quiz.lessonId
          ? (lesson?.title ??
            "Không tìm thấy bài học trong giáo trình hiện tại")
          : null,
        revisionId: quiz.revisionId ?? null,
      }
    : null;
  return {
    ...context,
    location,
    revisionMatches,
    positionMissing: !!authoring && (!chapter || (!!quiz?.lessonId && !lesson)),
  };
}

export function useQuizListLocation(quizId: string) {
  // The list does not contain revisionId; detail resolves the correct revision.
  const detail = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: () => quizService.get(quizId),
  });
  const context = useQuizLocation(detail.data);
  return { detail, context };
}
