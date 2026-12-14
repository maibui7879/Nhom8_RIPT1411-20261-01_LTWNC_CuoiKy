import type { Course } from "@/lib/types";
import type { CourseOutline } from "./learning-types";

import type { CourseRevisionData as CourseRevision } from "@/lib/contracts/course";
export type { CourseRevisionData as CourseRevision } from "@/lib/contracts/course";

import type { QuizData } from "@/lib/contracts/quiz";
export type EditorQuiz = Pick<
  QuizData,
  "id" | "title" | "status" | "assessmentVersion" | "placement" | "courseId"
>;
export interface AuthoringData {
  quizzes?: EditorQuiz[];
  course: Course;
  outline: CourseOutline;
  revision: CourseRevision | null;
}
