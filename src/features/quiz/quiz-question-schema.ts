import { z } from "zod";

const uuid = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "ID không hợp lệ.",
  );

// Mirrors CreateQuestionRequest plus parseContract/service answer-ID checks.
// The backend has no maximum choice count, text length or positive point cap.
export const quizQuestionSchema = z
  .object({
    type: z.enum(["SINGLE_CHOICE", "MULTIPLE_CHOICE"]),
    prompt: z.string().trim().min(1, "Nhập nội dung câu hỏi."),
    choices: z
      .array(
        z.object({
          id: uuid,
          text: z.string().trim().min(1, "Nhập nội dung cho mọi phương án."),
        }),
      )
      .min(2, "Cần ít nhất hai phương án trả lời."),
    points: z
      .number({ error: "Nhập điểm câu hỏi hợp lệ." })
      .positive("Điểm câu hỏi phải lớn hơn 0."),
    correctChoiceIds: z.array(uuid).min(1, "Chọn ít nhất một đáp án đúng."),
    skillIds: z.array(uuid),
    explanation: z.string().nullable(),
  })
  .superRefine((value, context) => {
    const ids = value.choices.map((choice) => choice.id);
    if (new Set(ids.map((id) => id.toLowerCase())).size !== ids.length)
      context.addIssue({
        code: "custom",
        path: ["choices"],
        message: "ID phương án không được trùng nhau.",
      });
    if (
      new Set(value.correctChoiceIds).size !== value.correctChoiceIds.length ||
      value.correctChoiceIds.some((id) => !ids.includes(id))
    )
      context.addIssue({
        code: "custom",
        path: ["correctChoiceIds"],
        message:
          "Đáp án đúng phải thuộc các phương án hiện tại và không bị trùng.",
      });
    if (value.type === "SINGLE_CHOICE" && value.correctChoiceIds.length !== 1)
      context.addIssue({
        code: "custom",
        path: ["correctChoiceIds"],
        message: "Câu hỏi một đáp án phải có đúng một đáp án đúng.",
      });
    if (new Set(value.skillIds).size !== value.skillIds.length)
      context.addIssue({
        code: "custom",
        path: ["skillIds"],
        message: "Kỹ năng không được trùng nhau.",
      });
  });
