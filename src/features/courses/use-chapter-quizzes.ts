"use client";

import { useEffect, useState } from "react";
import type { ChapterOutline } from "@/lib/contracts/course";
import type { EditorQuiz } from "./authoring-types";
import type { QuizData } from "@/lib/contracts/quiz";
import { quizApi } from "@/features/quiz/api";

type QuizSummary = Pick<
  QuizData,
  "id" | "title" | "status" | "assessmentVersion"
>;
type QuizEntry = { quiz?: QuizSummary; error?: string };

// Course outlines contain references, not Quiz titles/status. Reload those
// details whenever the editor replaces its chapters with a fresh outline.
export function useChapterQuizzes(
  courseId: string,
  chapters: ChapterOutline[],
  quizzes?: EditorQuiz[],
) {
  const [snapshot, setSnapshot] = useState<{
    courseId: string;
    entries: Record<string, QuizEntry>;
  }>({ courseId, entries: {} });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const references = [
        ...new Map<
          string,
          {
            quizId: string;
            assessmentVersion: number;
            placement: "LESSON" | "SECTION_END";
          }
        >(
          chapters.flatMap((chapter) => [
            ...(chapter.endSectionQuiz
              ? [
                  [
                    chapter.endSectionQuiz.quizId,
                    {
                      ...chapter.endSectionQuiz,
                      placement: "SECTION_END" as const,
                    },
                  ] as const,
                ]
              : []),
            ...chapter.lessons.flatMap((lesson) =>
              lesson.items.flatMap((item) =>
                item.type === "QUIZ"
                  ? [
                      [
                        item.quizId,
                        { ...item, placement: "LESSON" as const },
                      ] as const,
                    ]
                  : [],
              ),
            ),
          ]),
        ).values(),
      ];
      const byId = new Map((retry ? [] : quizzes)?.map((q) => [q.id, q]));
      const results = await Promise.allSettled(
        references.map(async (reference) => {
          const cached = byId.get(reference.quizId);
          const data =
            cached?.assessmentVersion === reference.assessmentVersion &&
            cached.placement === reference.placement &&
            cached.courseId === courseId
              ? cached
              : (await quizApi.get(reference.quizId)).data;
          // A revision can inherit a published Quiz from an older chapter ID.
          // The current outline reference is authoritative in that case.
          if (
            data.id !== reference.quizId ||
            data.courseId !== courseId ||
            data.placement !== reference.placement ||
            data.assessmentVersion !== reference.assessmentVersion
          )
            throw new Error("Quiz không khớp tham chiếu trong giáo trình.");
          return {
            id: data.id,
            title: data.title,
            status: data.status,
            assessmentVersion: data.assessmentVersion,
          };
        }),
      );
      if (!cancelled)
        setSnapshot({
          courseId,
          entries: Object.fromEntries(
            results.map((result, index) => [
              references[index].quizId,
              result.status === "fulfilled"
                ? { quiz: result.value }
                : { error: "Không tải được thông tin Quiz." },
            ]),
          ),
        });
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [courseId, chapters, retry, quizzes]);

  return {
    entries: snapshot.courseId === courseId ? snapshot.entries : {},
    retry: () => setRetry((value) => value + 1),
  };
}
