import { z } from "zod";
import type { CreateQuizRequest } from "@/lib/contracts/quiz";

export type SelectedQuizLocation = {
  courseId: string;
  courseTitle: string;
  chapterId: string;
  chapterTitle: string;
  placement: "SECTION_END" | "LESSON";
  lessonId: string | null;
  lessonTitle: string | null;
  revisionId: string | null;
};

// Mirrors CreateQuizRequest/QuizPolicy in the backend contract, including
// parseContract's extra rule for PRACTICE. The backend supplies no defaults.
export const quizConfigurationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Nhập tiêu đề Quiz.")
      .max(200, "Tiêu đề tối đa 200 ký tự."),
    quizType: z.enum(["PRACTICE", "GRADED"]),
    durationSeconds: z
      .number({ error: "Nhập thời lượng bằng giây." })
      .int("Thời lượng phải là số nguyên.")
      .min(1, "Thời lượng tối thiểu 1 giây."),
    passingScorePercent: z
      .number({ error: "Nhập điểm đạt từ 0 đến 100%." })
      .min(0, "Điểm đạt không nhỏ hơn 0%.")
      .max(100, "Điểm đạt không vượt quá 100%."),
    maxAttempts: z
      .number({ error: "Nhập số lần làm tối đa." })
      .int("Số lần làm phải là số nguyên.")
      .min(1, "Cho phép làm ít nhất 1 lần."),
    requiredForCompletion: z.boolean(),
    shuffleQuestions: z.boolean(),
    shuffleChoices: z.boolean(),
    reviewPolicy: z.enum(["AFTER_SUBMISSION", "NEVER"]),
  })
  .refine(
    (value) => value.quizType !== "PRACTICE" || !value.requiredForCompletion,
    {
      path: ["requiredForCompletion"],
      message: "Quiz luyện tập không được bắt buộc để hoàn thành khóa học.",
    },
  );

export type QuizConfigurationValues = z.infer<typeof quizConfigurationSchema>;

// Initial form values, explicitly sent to the API rather than server defaults.
export const quizConfigurationDefaults: QuizConfigurationValues = {
  title: "",
  quizType: "GRADED",
  durationSeconds: 900,
  passingScorePercent: 70,
  maxAttempts: 2,
  requiredForCompletion: true,
  shuffleQuestions: false,
  shuffleChoices: false,
  reviewPolicy: "AFTER_SUBMISSION",
};

export function buildCreateQuizRequest(
  location: SelectedQuizLocation,
  values: QuizConfigurationValues,
): CreateQuizRequest {
  const { title, ...policy } = quizConfigurationSchema.parse(values);
  const base = {
    courseId: location.courseId,
    chapterId: location.chapterId,
    ...(location.revisionId ? { revisionId: location.revisionId } : {}),
    title,
    policy,
  };
  if (location.placement === "LESSON") {
    if (!location.lessonId) throw new Error("Chọn bài học trước khi tạo Quiz.");
    return { ...base, placement: "LESSON", lessonId: location.lessonId };
  }
  return { ...base, placement: "SECTION_END", lessonId: null };
}
