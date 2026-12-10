import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { Toaster } from "@/components/shared/toast";
import type {
  CreateQuestionRequest,
  QuestionAuthoringDTO,
  QuizData,
} from "@/lib/contracts/quiz";
import { QuizEdit } from "./quiz-edit";
import { QuizManagement } from "./quiz-management";
import { quizQuestionSchema } from "./quiz-question-schema";
import capturedResponse from "./fixtures/instructor-questions.response.json";
import {
  cloneQuestionFormData,
  formDataToQuestion,
  questionFormsEqual,
  questionToFormData,
} from "./quiz-question-form.utils";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const owner = "11111111-1111-4111-8111-111111111111";
const courseId = "22222222-2222-4222-8222-222222222222";
const chapterId = "33333333-3333-4333-8333-333333333333";
const lessonId = "44444444-4444-4444-8444-444444444444";
const quizId = "55555555-5555-4555-8555-555555555555";
const questionId = "66666666-6666-4666-8666-666666666666";
const choiceA = "77777777-7777-4777-8777-777777777777";
const choiceB = "88888888-8888-4888-8888-888888888888";
let quiz: QuizData;
let questions: QuestionAuthoringDTO[];
let posts: CreateQuestionRequest[];
let patches: Array<CreateQuestionRequest & { expectedVersion: number }>;
let deletes: Array<{ expectedVersion: number }>;
let failure: "none" | "400" | "409" | "disconnect";
let publishes: Array<{ expectedVersion: number }>;
let publishFailure: "none" | "422" | "disconnect";
const modalDescriptors = ["showModal", "close"].map(
  (key) =>
    [
      key,
      Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, key),
    ] as const,
);
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  posts = [];
  patches = [];
  deletes = [];
  failure = "none";
  publishes = [];
  publishFailure = "none";
  quiz = {
    id: quizId,
    instructorId: owner,
    courseId,
    chapterId,
    placement: "LESSON",
    lessonId,
    title: "Quiz React",
    status: "DRAFT",
    assessmentVersion: 1,
    version: 1,
    policy: {
      quizType: "GRADED",
      durationSeconds: 900,
      passingScorePercent: 70,
      maxAttempts: 2,
      requiredForCompletion: true,
      shuffleQuestions: false,
      shuffleChoices: false,
      reviewPolicy: "AFTER_SUBMISSION",
    },
  };
  questions = [
    {
      id: questionId,
      type: "SINGLE_CHOICE",
      prompt: "React là gì?",
      choices: [
        { id: choiceA, text: "Thư viện giao diện" },
        { id: choiceB, text: "Cơ sở dữ liệu" },
      ],
      points: 1,
      correctChoiceIds: [choiceA],
      skillIds: [],
      explanation: null,
      version: 3,
    },
  ];
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost:3000");
      if (url.pathname === `/api/gateway/quizzes/${quizId}/publish`) {
        publishes.push(JSON.parse(String(init?.body)));
        if (publishFailure === "422")
          return json(
            {
              error: {
                code: "INVALID_QUIZ_POLICY",
                message: "Backend từ chối xuất bản Quiz.",
              },
            },
            422,
          );
        quiz = { ...quiz, status: "PUBLISHED", version: quiz.version + 1 };
        if (publishFailure === "disconnect")
          throw new TypeError("Failed to fetch");
        return json({ data: quiz });
      }
      if (url.pathname === `/api/gateway/quizzes/${quizId}`)
        return json({ data: quiz });
      if (url.pathname === `/api/course-authoring/${courseId}`)
        return json({
          course: {
            id: courseId,
            instructorId: owner,
            title: "Khóa React",
            status: "DRAFT",
          },
          revision: null,
          outline: {
            courseId,
            chapters: [
              {
                id: chapterId,
                title: "Chương 1",
                lessons: [
                  {
                    id: lessonId,
                    title: "Bài 1",
                    items: [{ type: "QUIZ", quizId, assessmentVersion: 1 }],
                  },
                ],
              },
            ],
          },
        });
      if (url.pathname === `/api/gateway/learning/courses/${courseId}/skills`)
        return json({ data: { skills: [] } });
      if (url.pathname === `/api/gateway/quizzes/${quizId}/questions`) {
        if (init?.method === "POST") {
          const body = JSON.parse(String(init.body)) as CreateQuestionRequest;
          posts.push(body);
          if (failure === "400")
            return json(
              {
                error: {
                  code: "VALIDATION_ERROR",
                  message: "Cấu hình câu hỏi không hợp lệ.",
                },
              },
              400,
            );
          const saved = { ...body, id: questionId, version: 1 };
          questions.push(saved);
          if (failure === "disconnect") throw new TypeError("Failed to fetch");
          return json({ data: saved }, 201);
        }
        return json({
          data: {
            items: structuredClone(questions),
            page: 1,
            limit: 100,
            total: questions.length,
          },
        });
      }
      if (url.pathname.startsWith("/api/gateway/questions/")) {
        const targetId = decodeURIComponent(url.pathname.split("/").at(-1)!);
        if (init?.method === "PATCH") {
          const body = JSON.parse(
            String(init.body),
          ) as (typeof patches)[number];
          patches.push(body);
          if (failure === "409")
            return json(
              {
                error: {
                  code: "VERSION_CONFLICT",
                  message: "Question version has changed",
                },
              },
              409,
            );
          const { expectedVersion, ...values } = body;
          const saved = {
            ...values,
            id: targetId,
            version: expectedVersion + 1,
          };
          questions = questions.map((row) =>
            row.id === targetId ? saved : row,
          );
          return json({ data: saved });
        }
        if (init?.method === "DELETE") {
          deletes.push(JSON.parse(String(init.body)));
          questions = questions.filter((row) => row.id !== targetId);
          return new Response(null, { status: 204 });
        }
      }
      throw new Error(`Unexpected ${init?.method ?? "GET"} ${url.pathname}`);
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  for (const [key, descriptor] of modalDescriptors) {
    if (descriptor)
      Object.defineProperty(HTMLDialogElement.prototype, key, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, key);
  }
});
function mount() {
  render(
    <AlertModalProvider>
      <QuizEdit quizId={quizId} viewerId={owner} />
      <Toaster />
    </AlertModalProvider>,
  );
  return userEvent.setup();
}
async function openQuestions(
  user: ReturnType<typeof userEvent.setup>,
  count: number,
) {
  await user.click(
    await screen.findByRole("tab", { name: `Câu hỏi (${count})` }),
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", {
        name: count ? "Thêm câu hỏi mới" : "Thêm câu hỏi",
      }),
    ).toBeEnabled(),
  );
}
async function startNew(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: "Câu hỏi mới?" },
  });
  fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 1"), {
    target: { value: "Đáp án A" },
  });
  fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 2"), {
    target: { value: "Đáp án B" },
  });
  await user.click(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  );
}
async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Lưu câu hỏi" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Lưu câu hỏi",
    }),
  );
}

it("keeps an opened question clean and preserves its correct answer on a no-op type event", async () => {
  const user = mount();
  await openQuestions(user, 1);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("combobox", { name: "Loại câu hỏi" }));
  await user.click(screen.getByRole("option", { name: "Một đáp án đúng" }));
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Thêm câu hỏi mới" }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});

function useCapturedQuestions() {
  questions = structuredClone(
    capturedResponse.data.items,
  ) as QuestionAuthoringDTO[];
}

it("replays the supplied API response: C is checked for question 1, A for question 2, and switching stays clean", async () => {
  useCapturedQuestions();
  const user = mount();
  await openQuestions(user, 2);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 3 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).not.toBeChecked();
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Câu 2/ }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Lựa chọn 2 là đáp án đúng" }),
  ).not.toBeChecked();
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
    capturedResponse.data.items[0].prompt,
  );
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 3 là đáp án đúng" }),
  ).toBeChecked();
});

it("only confirms genuine edits and clears dirty when the original content is restored", async () => {
  useCapturedQuestions();
  const user = mount();
  await openQuestions(user, 2);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  const original = capturedResponse.data.items[0].prompt;
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: `${original} sửa` },
  });
  expect(screen.getByText("Chưa lưu", { exact: true })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Câu 2/ }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hủy",
    }),
  );
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
    `${original} sửa`,
  );
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: original },
  });
  await user.click(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  );
  await user.click(
    screen.getByRole("radio", { name: "Lựa chọn 3 là đáp án đúng" }),
  );
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Câu 2/ }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Điểm câu hỏi"), {
    target: { value: "11" },
  });
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Bỏ thay đổi",
    }),
  );
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 3 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
});

it("resets initialData after saving and restores correct answers after a fresh page load", async () => {
  useCapturedQuestions();
  const user = mount();
  await openQuestions(user, 2);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  fireEvent.change(screen.getByLabelText("Giải thích đáp án"), {
    target: { value: "Giải thích đã cập nhật" },
  });
  await save(user);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeEnabled(),
  );
  expect(patches[0].expectedVersion).toBe(1);
  expect(patches[0].correctChoiceIds).toEqual(
    capturedResponse.data.items[0].correctChoiceIds,
  );
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Câu 2/ }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  cleanup();
  const reloaded = mount();
  await openQuestions(reloaded, 2);
  await reloaded.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(screen.getByLabelText("Giải thích đáp án")).toHaveValue(
    "Giải thích đã cập nhật",
  );
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 3 là đáp án đúng" }),
  ).toBeChecked();
  await reloaded.click(screen.getByRole("button", { name: /^Câu 2/ }));
  expect(
    screen.getByRole("checkbox", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).toBeChecked();
  expect(
    screen.queryByText("Chưa lưu", { exact: true }),
  ).not.toBeInTheDocument();
});

it("reports missing answer metadata instead of inventing an unchecked answer set", async () => {
  useCapturedQuestions();
  delete (questions[0] as Partial<QuestionAuthoringDTO>).correctChoiceIds;
  const user = mount();
  await openQuestions(user, 2);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "API câu hỏi chưa trả correctChoiceIds",
  );
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(posts).toHaveLength(0);
  expect(patches).toHaveLength(0);
});

it("compares form values independently of object references and answer order", () => {
  useCapturedQuestions();
  const initial = questionToFormData(questions[1]);
  const copy = cloneQuestionFormData(initial);
  expect(copy).not.toBe(initial);
  expect(copy.choices[0]).not.toBe(initial.choices[0]);
  expect(questionFormsEqual(initial, copy)).toBe(true);
  copy.prompt = "Đã sửa";
  expect(questionFormsEqual(initial, copy)).toBe(false);
  expect(initial.prompt).toBe(questions[1].prompt);
  const multi = {
    ...initial,
    correctChoiceIds: initial.choices.slice(0, 2).map((choice) => choice.id),
  };
  expect(
    questionFormsEqual(multi, {
      ...multi,
      correctChoiceIds: [...multi.correctChoiceIds].reverse(),
    }),
  ).toBe(true);
  expect(
    formDataToQuestion(questionToFormData(questions[0])).correctChoiceIds,
  ).toEqual(capturedResponse.data.items[0].correctChoiceIds);
});

it("updates an existing question with its version and preserves unsaved input across tabs", async () => {
  const user = mount();
  await openQuestions(user, 1);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: "React có tác dụng gì?" },
  });
  fireEvent.change(screen.getByLabelText("Điểm câu hỏi"), {
    target: { value: "2.5" },
  });
  await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
  await user.click(screen.getByRole("tab", { name: "Câu hỏi (1)" }));
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
    "React có tác dụng gì?",
  );
  await save(user);
  await waitFor(() =>
    expect(screen.getByLabelText("Thông báo")).toHaveTextContent(
      "Đã cập nhật câu hỏi.",
    ),
  );
  expect(patches[0]).toMatchObject({
    expectedVersion: 3,
    points: 2.5,
    correctChoiceIds: [choiceA],
  });
  expect(questions[0].version).toBe(4);
  expect(quiz.version).toBe(1);
  expect(screen.getByRole("tab", { name: "Câu hỏi (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

it("creates a multiple-choice question, adds/removes choices and updates count without reloading", async () => {
  questions = [];
  const user = mount();
  await openQuestions(user, 0);
  await startNew(user);
  await user.click(screen.getByRole("combobox", { name: "Loại câu hỏi" }));
  await user.click(screen.getByRole("option", { name: "Nhiều đáp án đúng" }));
  await user.click(screen.getByRole("button", { name: "+ Thêm lựa chọn" }));
  fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 3"), {
    target: { value: "Đáp án C" },
  });
  await user.click(
    screen.getByRole("checkbox", { name: "Lựa chọn 1 là đáp án đúng" }),
  );
  await user.click(
    screen.getByRole("checkbox", { name: "Lựa chọn 3 là đáp án đúng" }),
  );
  await user.click(screen.getByRole("button", { name: "Xóa lựa chọn 2" }));
  await save(user);
  await screen.findByRole("tab", { name: "Câu hỏi (1)" });
  await waitFor(() =>
    expect(screen.getByLabelText("Thông báo")).toHaveTextContent(
      "Đã thêm câu hỏi.",
    ),
  );
  expect(posts[0].choices.map((choice) => choice.text)).toEqual([
    "Đáp án A",
    "Đáp án C",
  ]);
  expect(posts[0].correctChoiceIds).toEqual(
    posts[0].choices.map((choice) => choice.id),
  );
  expect(posts[0].skillIds).toEqual([]);
  expect(posts[0]).not.toHaveProperty("expectedVersion");
  expect(screen.getByRole("button", { name: /^Câu 1/ })).toHaveTextContent(
    "01",
  );
});

it("blocks invalid input before confirming and supports canceling confirmation", async () => {
  questions = [];
  const user = mount();
  await openQuestions(user, 0);
  await user.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
  await user.click(screen.getByRole("button", { name: "Lưu câu hỏi" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Nhập nội dung câu hỏi.",
  );
  expect(posts).toHaveLength(0);
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: "Câu hỏi?" },
  });
  fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 1"), {
    target: { value: "A" },
  });
  fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 2"), {
    target: { value: "B" },
  });
  await user.click(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  );
  await user.click(screen.getByRole("button", { name: "Lưu câu hỏi" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hủy",
    }),
  );
  expect(posts).toHaveLength(0);
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue("Câu hỏi?");
});

it("deletes through confirmation with expectedVersion and updates the question count", async () => {
  const user = mount();
  await openQuestions(user, 1);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  await user.click(screen.getByRole("button", { name: "Xóa câu hỏi 1" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hủy",
    }),
  );
  expect(deletes).toHaveLength(0);
  await user.click(screen.getByRole("button", { name: "Xóa câu hỏi 1" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Xóa câu hỏi",
    }),
  );
  await screen.findByRole("tab", { name: "Câu hỏi (0)" });
  expect(deletes).toEqual([{ expectedVersion: 3 }]);
  expect(await screen.findByText("Quiz chưa có câu hỏi")).toBeInTheDocument();
});

it("keeps question content and answers when POST is rejected", async () => {
  questions = [];
  failure = "400";
  const user = mount();
  await openQuestions(user, 0);
  await startNew(user);
  await save(user);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cấu hình câu hỏi không hợp lệ.",
  );
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue("Câu hỏi mới?");
  expect(
    screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
  ).toBeChecked();
  expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeEnabled();
});

it("blocks stale updates and only replaces dirty input after explicit reload confirmation", async () => {
  failure = "409";
  const user = mount();
  await openQuestions(user, 1);
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: "Nội dung chưa lưu" },
  });
  await save(user);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Câu hỏi hoặc Quiz đã thay đổi",
  );
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
    "Nội dung chưa lưu",
  );
  expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeDisabled();
  questions[0] = { ...questions[0], prompt: "Bản mới trên server", version: 4 };
  await user.click(screen.getByRole("button", { name: "Tải lại danh sách" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Tải lại",
    }),
  );
  await waitFor(() =>
    expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
      "Bản mới trên server",
    ),
  );
  expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeEnabled();
});

it("reconciles an uncertain create without sending a second POST", async () => {
  questions = [];
  failure = "disconnect";
  const user = mount();
  await openQuestions(user, 0);
  await startNew(user);
  await save(user);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Chưa xác định được kết quả thao tác",
  );
  expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Tải lại danh sách" }));
  await screen.findByRole("tab", { name: "Câu hỏi (1)" });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeEnabled(),
  );
  expect(posts).toHaveLength(1);
});

it("keeps published Quiz questions read-only", async () => {
  quiz.status = "PUBLISHED";
  const user = mount();
  await user.click(await screen.findByRole("tab", { name: "Câu hỏi (1)" }));
  await user.click(screen.getByRole("button", { name: /^Câu 1/ }));
  expect(
    screen.getByRole("button", { name: "Thêm câu hỏi mới" }),
  ).toBeDisabled();
  expect(screen.getByRole("button", { name: "Lưu câu hỏi" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Xóa câu hỏi 1" })).toBeDisabled();
  expect(posts).toHaveLength(0);
});

it("publishes through the shared editor with a complete saved-policy summary and locks editing", async () => {
  const user = mount();
  const button = await screen.findByRole("button", {
    name: "Hoàn tất tạo Quiz",
  });
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  let modal = await screen.findByRole("alertdialog");
  for (const text of [
    "Quiz React",
    "Tổng điểm",
    "15 phút",
    "70%",
    "Số lần làm tối đa",
    "Trộn câu hỏi",
    "Trộn đáp án",
    "Sau khi nộp bài",
    "không thể sửa",
  ])
    expect(modal).toHaveTextContent(text);
  await user.click(within(modal).getByRole("button", { name: "Hủy" }));
  expect(publishes).toHaveLength(0);
  await user.click(button);
  modal = await screen.findByRole("alertdialog");
  await user.click(
    within(modal).getByRole("button", { name: "Xác nhận hoàn tất" }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).not.toBeInTheDocument(),
  );
  expect(publishes).toEqual([{ expectedVersion: 1 }]);
  expect(quiz.assessmentVersion).toBe(1);
  expect(screen.getByText("Đã hoàn tất")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Lưu cấu hình" })).toBeDisabled();
  await user.click(screen.getByRole("tab", { name: "Câu hỏi (1)" }));
  expect(
    screen.getByRole("button", { name: "Thêm câu hỏi mới" }),
  ).toBeDisabled();
  cleanup();
  const transport = globalThis.fetch;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost:3000");
      if (url.pathname === "/api/gateway/quizzes/mine")
        return json({
          data: {
            items: [{ ...quiz, questionCount: questions.length }],
            page: 1,
            limit: 20,
            total: 1,
          },
        });
      if (url.pathname === "/api/gateway/instructor/courses")
        return json({ data: { items: [], page: 1, limit: 20, total: 0 } });
      return transport(input, init);
    }),
  );
  render(
    <AlertModalProvider>
      <QuizManagement />
    </AlertModalProvider>,
  );
  expect(await screen.findByRole("link", { name: "Xem Quiz" })).toHaveAttribute(
    "href",
    `/dashboard/instructor/quizzes/${quizId}/edit`,
  );
  expect(screen.getByText("Đã hoàn tất")).toBeInTheDocument();
});

it.each(["empty", "invalid-answer", "dirty-config", "dirty-question"] as const)(
  "blocks publication of %s with a specific reason",
  async (kind) => {
    if (kind === "empty") questions = [];
    if (kind === "invalid-answer") questions[0].correctChoiceIds = [];
    const user = mount();
    await screen.findByRole("tab", { name: `Câu hỏi (${questions.length})` });
    if (kind === "dirty-config")
      fireEvent.change(screen.getByRole("textbox", { name: "Tiêu đề Quiz" }), {
        target: { value: "Chưa lưu" },
      });
    if (kind === "dirty-question") {
      await openQuestions(user, 1);
      await user.click(screen.getByRole("button", { name: "Câu 1" }));
      fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
        target: { value: "Chưa lưu" },
      });
    }
    expect(
      screen.getByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).toHaveAccessibleDescription(
      expect.stringContaining(
        kind === "empty"
          ? "ít nhất một câu hỏi"
          : kind === "invalid-answer"
            ? "Câu 1"
            : "Lưu cấu hình",
      ),
    );
    expect(publishes).toHaveLength(0);
  },
);

it("prevents duplicate publish requests while pending", async () => {
  const transport = globalThis.fetch;
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      if (String(input).includes("/publish")) await hold;
      return transport(input, init);
    }),
  );
  const user = mount();
  const button = await screen.findByRole("button", {
    name: "Hoàn tất tạo Quiz",
  });
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Xác nhận hoàn tất",
    }),
  );
  expect(button).toBeDisabled();
  await user.click(button);
  release();
  await waitFor(() => expect(publishes).toHaveLength(1));
});

it.each(["missing-reference", "stale-version", "wrong-assessment"] as const)(
  "blocks publish preflight for %s without changing Course references",
  async (mode) => {
    const user = mount();
    const button = await screen.findByRole("button", {
      name: "Hoàn tất tạo Quiz",
    });
    await waitFor(() => expect(button).toBeEnabled());
    if (mode === "stale-version") quiz.version++;
    else {
      const transport = globalThis.fetch;
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: string | URL, init?: RequestInit) => {
          const response = await transport(input, init);
          if (String(input).includes("/api/course-authoring/")) {
            const data = await response.json();
            data.outline.chapters[0].lessons[0].items =
              mode === "missing-reference"
                ? []
                : [{ type: "QUIZ", quizId, assessmentVersion: 999 }];
            return json(data);
          }
          return response;
        }),
      );
    }
    await user.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      mode === "stale-version"
        ? "Quiz đã thay đổi"
        : "Giáo trình chưa liên kết đúng Quiz và phiên bản",
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(publishes).toHaveLength(0);
  },
);

it("keeps published state after a refresh failure and retries only synchronization", async () => {
  const transport = globalThis.fetch;
  let failRefresh = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      if (
        failRefresh &&
        publishes.length &&
        String(input).includes("/api/course-authoring/")
      )
        return json({}, 503);
      return transport(input, init);
    }),
  );
  const user = mount();
  const button = await screen.findByRole("button", {
    name: "Hoàn tất tạo Quiz",
  });
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Xác nhận hoàn tất",
    }),
  );
  expect(
    await screen.findByText(/Quiz đã hoàn tất nhưng chưa đồng bộ/),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Hoàn tất tạo Quiz" }),
  ).not.toBeInTheDocument();
  failRefresh = false;
  await user.click(screen.getByRole("button", { name: "Đồng bộ lại" }));
  await waitFor(() =>
    expect(
      screen.queryByText(/Quiz đã hoàn tất nhưng chưa đồng bộ/),
    ).not.toBeInTheDocument(),
  );
  expect(publishes).toHaveLength(1);
});

it.each(["422", "disconnect"] as const)(
  "reports publish %s and never automatically sends it again",
  async (mode) => {
    publishFailure = mode;
    const user = mount();
    const button = await screen.findByRole("button", {
      name: "Hoàn tất tạo Quiz",
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Xác nhận hoàn tất",
      }),
    );
    await waitFor(() => expect(publishes).toHaveLength(1));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      mode === "422" ? "Backend từ chối" : "Failed to fetch",
    );
    if (mode === "disconnect") {
      expect(button).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Tải lại Quiz" }));
      await screen.findByText("Đã hoàn tất");
      expect(publishes).toHaveLength(1);
    }
  },
);

it("keeps an inherited original Quiz read-only inside a different Course revision", async () => {
  render(
    <AlertModalProvider>
      <QuizEdit
        quizId={quizId}
        viewerId={owner}
        courseLocation={{
          courseId,
          courseTitle: "Khóa React",
          chapterId,
          chapterTitle: "Chương 1",
          lessonId,
          lessonTitle: "Bài 1",
          placement: "LESSON",
          revisionId: "99999999-9999-4999-8999-999999999999",
        }}
      />
    </AlertModalProvider>,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByRole("tab", { name: "Câu hỏi (1)" }));
  expect(
    screen.getByRole("button", { name: "Thêm câu hỏi mới" }),
  ).toBeDisabled();
  await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
  expect(screen.getByRole("button", { name: "Lưu cấu hình" })).toBeDisabled();
});

it("renders management cards and forwards search, course filter and pagination to the API", async () => {
  const transport = globalThis.fetch;
  const requests: URL[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost:3000");
      if (url.pathname === "/api/gateway/instructor/courses")
        return json({
          data: {
            items: [{ id: courseId, title: "Khóa React" }],
            page: 1,
            limit: 20,
            total: 1,
          },
        });
      if (url.pathname === "/api/gateway/quizzes/mine") {
        requests.push(url);
        const empty = url.searchParams.get("search") === "Không có";
        return json({
          data: {
            items: empty ? [] : [{ ...quiz, questionCount: 2 }],
            page: Number(url.searchParams.get("page") ?? 1),
            limit: 20,
            total: empty ? 0 : 45,
          },
        });
      }
      return transport(input, init);
    }),
  );
  render(
    <AlertModalProvider>
      <QuizManagement />
    </AlertModalProvider>,
  );
  const user = userEvent.setup();
  expect(
    await screen.findByRole("heading", { name: "Quiz React" }),
  ).toBeInTheDocument();
  expect(screen.getByText("2 câu hỏi")).toBeInTheDocument();
  expect(screen.getByText("15 phút")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Chỉnh sửa Quiz" })).toHaveAttribute(
    "href",
    `/dashboard/instructor/quizzes/${quizId}/edit`,
  );
  fireEvent.change(screen.getByRole("searchbox", { name: "Tìm kiếm Quiz" }), {
    target: { value: "React" },
  });
  await user.click(screen.getByRole("button", { name: "Tìm kiếm" }));
  await waitFor(() =>
    expect(requests.at(-1)!.searchParams.get("search")).toBe("React"),
  );
  await user.click(screen.getByRole("combobox", { name: "Khóa học" }));
  fireEvent.click(await screen.findByRole("option", { name: "Khóa React" }));
  await waitFor(() =>
    expect(requests.at(-1)!.searchParams.get("courseId")).toBe(courseId),
  );
  await user.click(await screen.findByRole("button", { name: "Sau" }));
  await waitFor(() =>
    expect(requests.at(-1)!.searchParams.get("page")).toBe("2"),
  );
  fireEvent.change(screen.getByRole("searchbox", { name: "Tìm kiếm Quiz" }), {
    target: { value: "Không có" },
  });
  await user.click(screen.getByRole("button", { name: "Tìm kiếm" }));
  expect(
    await screen.findByText("Không tìm thấy Quiz phù hợp."),
  ).toBeInTheDocument();
  expect(requests.at(-1)!.searchParams.get("page")).toBe("1");
});

it("validates answer relations and follows backend bounds without arbitrary UI caps", () => {
  const body: CreateQuestionRequest = {
    type: "SINGLE_CHOICE",
    prompt: "Q",
    choices: [
      { id: choiceA, text: "A" },
      { id: choiceB, text: "B" },
    ],
    correctChoiceIds: [choiceA],
    points: 0.001,
    skillIds: [],
    explanation: null,
  };
  expect(quizQuestionSchema.safeParse(body).success).toBe(true);
  expect(
    quizQuestionSchema.safeParse({
      ...body,
      points: 1001,
      prompt: "Q".repeat(10001),
    }).success,
  ).toBe(true);
  for (const patch of [
    { prompt: "  " },
    { choices: [body.choices[0]] },
    { choices: [body.choices[0], body.choices[0]] },
    { points: 0 },
    { correctChoiceIds: [] },
    { correctChoiceIds: [questionId] },
    { correctChoiceIds: [choiceA, choiceB] },
  ])
    expect(quizQuestionSchema.safeParse({ ...body, ...patch }).success).toBe(
      false,
    );
  expect(
    quizQuestionSchema.safeParse({
      ...body,
      type: "MULTIPLE_CHOICE",
      correctChoiceIds: [choiceA, choiceB],
    }).success,
  ).toBe(true);
});
