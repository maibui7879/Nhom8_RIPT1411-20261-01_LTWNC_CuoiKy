"use client";

import { useState } from "react";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import {
  cloneQuestionFormData,
  formDataToQuestion,
  newQuestionFormData,
  questionFormsEqual,
  questionToFormData,
  type QuestionFormData,
} from "./quiz-question-form.utils";
import { quizQuestionSchema } from "./quiz-question-schema";

export function useQuestionForm(
  initial?: QuestionAuthoringDTO,
  onDirty?: () => void,
) {
  const [state, setState] = useState(() => {
    const data = initial ? questionToFormData(initial) : newQuestionFormData();
    return {
      initialData: cloneQuestionFormData(data),
      formData: cloneQuestionFormData(data),
      error: null as string | null,
    };
  });
  const { initialData, formData, error } = state;
  const isDirty = !questionFormsEqual(initialData, formData);

  function reset(question?: QuestionAuthoringDTO) {
    const data = question
      ? questionToFormData(question)
      : newQuestionFormData();
    setState({
      initialData: cloneQuestionFormData(data),
      formData: cloneQuestionFormData(data),
      error: null,
    });
  }
  function update(patch: Partial<QuestionFormData>) {
    const next = { ...formData, ...patch };
    setState((current) => ({ ...current, formData: next, error: null }));
    if (!questionFormsEqual(initialData, next)) onDirty?.();
  }
  function changeType(type: CreateQuestionRequest["type"]) {
    if (type === formData.type) return;
    update({ type, correctChoiceIds: [] });
  }
  function setCorrect(id: string, checked: boolean) {
    if (formData.type === "SINGLE_CHOICE") {
      if (checked) update({ correctChoiceIds: [id] });
    } else
      update({
        correctChoiceIds: checked
          ? [...new Set([...formData.correctChoiceIds, id])]
          : formData.correctChoiceIds.filter((value) => value !== id),
      });
  }
  function addChoice() {
    update({
      choices: [...formData.choices, { id: crypto.randomUUID(), text: "" }],
    });
  }
  function removeChoice(id: string) {
    if (formData.choices.length <= 2) return;
    update({
      choices: formData.choices.filter((choice) => choice.id !== id),
      correctChoiceIds: formData.correctChoiceIds.filter(
        (value) => value !== id,
      ),
    });
  }
  function changeChoice(id: string, text: string) {
    update({
      choices: formData.choices.map((choice) =>
        choice.id === id ? { ...choice, text } : choice,
      ),
    });
  }
  function setSkill(id: string, checked: boolean) {
    update({
      skillIds: checked
        ? [...new Set([...formData.skillIds, id])]
        : formData.skillIds.filter((value) => value !== id),
    });
  }
  function validate(requireSkills = false): CreateQuestionRequest | null {
    const result = quizQuestionSchema.safeParse(formDataToQuestion(formData));
    if (!result.success) {
      setState((current) => ({
        ...current,
        error: result.error.issues[0].message,
      }));
      return null;
    }
    if (requireSkills && !formData.skillIds.length) {
      setState((current) => ({
        ...current,
        error: "Chọn kỹ năng được đánh giá.",
      }));
      return null;
    }
    setState((current) => ({ ...current, error: null }));
    return result.data;
  }
  return {
    initialData,
    formData,
    isDirty,
    error,
    reset,
    update,
    changeType,
    setCorrect,
    addChoice,
    removeChoice,
    changeChoice,
    setSkill,
    validate,
  };
}

export type QuestionFormState = ReturnType<typeof useQuestionForm>;
