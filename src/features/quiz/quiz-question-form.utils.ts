import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import { quizQuestionSchema } from "./quiz-question-schema";

export type QuestionFormData = Omit<CreateQuestionRequest, "explanation"> & {
  explanation: string;
};

export function newQuestionFormData(): QuestionFormData {
  return {
    type: "SINGLE_CHOICE",
    prompt: "",
    points: 1,
    choices: [
      { id: crypto.randomUUID(), text: "" },
      { id: crypto.randomUUID(), text: "" },
    ],
    correctChoiceIds: [],
    skillIds: [],
    explanation: "",
  };
}

export function questionToFormData(
  question: QuestionAuthoringDTO,
): QuestionFormData {
  if (!Array.isArray(question.correctChoiceIds))
    throw new Error(
      "API câu hỏi chưa trả correctChoiceIds. Không thể xác định đáp án đúng để chỉnh sửa.",
    );
  if (
    !Array.isArray(question.choices) ||
    !Array.isArray(question.skillIds) ||
    question.correctChoiceIds.some((id) => typeof id !== "string") ||
    question.skillIds.some((id) => typeof id !== "string") ||
    question.choices.some((choice) => typeof choice?.id !== "string")
  )
    throw new Error(
      "API chưa trả đầy đủ dữ liệu phương án, đáp án hoặc kỹ năng của câu hỏi.",
    );
  const payload: CreateQuestionRequest = {
    type: question.type,
    prompt: question.prompt,
    points: question.points,
    // PostgreSQL UUID arrays normalize casing; JSON choice IDs may retain it.
    choices: question.choices.map((choice) => ({
      id: choice.id.toLowerCase(),
      text: choice.text,
    })),
    correctChoiceIds: question.correctChoiceIds.map((id) => id.toLowerCase()),
    skillIds: question.skillIds.map((id) => id.toLowerCase()),
    explanation: question.explanation,
  };
  const parsed = quizQuestionSchema.safeParse(payload);
  if (!parsed.success)
    throw new Error(
      `Dữ liệu câu hỏi từ API không hợp lệ: ${parsed.error.issues[0].message}`,
    );
  return { ...payload, explanation: payload.explanation ?? "" };
}

export function cloneQuestionFormData(
  data: QuestionFormData,
): QuestionFormData {
  return {
    ...data,
    choices: data.choices.map((choice) => ({ ...choice })),
    correctChoiceIds: [...data.correctChoiceIds],
    skillIds: [...data.skillIds],
  };
}

function comparable(data: QuestionFormData) {
  return {
    type: data.type,
    prompt: data.prompt.trim(),
    choices: data.choices.map((choice) => ({
      id: choice.id.toLowerCase(),
      text: choice.text.trim(),
    })),
    points: Number.isFinite(data.points) ? data.points : null,
    correctChoiceIds: data.correctChoiceIds
      .map((id) => id.toLowerCase())
      .sort(),
    skillIds: data.skillIds.map((id) => id.toLowerCase()).sort(),
    explanation: data.explanation.trim() || null,
  };
}

export function questionFormsEqual(
  left: QuestionFormData,
  right: QuestionFormData,
): boolean {
  // Compare editable values, preserving choice order but treating ID sets as
  // unordered. Ignore object references, question versions and UI metadata.
  return JSON.stringify(comparable(left)) === JSON.stringify(comparable(right));
}

export function formDataToQuestion(
  data: QuestionFormData,
): CreateQuestionRequest {
  return {
    type: data.type,
    prompt: data.prompt.trim(),
    points: data.points,
    choices: data.choices.map((choice) => ({
      id: choice.id.toLowerCase(),
      text: choice.text.trim(),
    })),
    correctChoiceIds: data.correctChoiceIds.map((id) => id.toLowerCase()),
    skillIds: data.skillIds.map((id) => id.toLowerCase()),
    explanation: data.explanation.trim() || null,
  };
}
