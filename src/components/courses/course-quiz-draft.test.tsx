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
import type { AuthoringData } from "@/features/courses/authoring-types";
import type {
  CreateQuizRequest,
  QuizData,
  QuestionAuthoringDTO,
  CreateQuestionRequest,
} from "@/lib/contracts/quiz";
import type {
  CreateLearningItemRequest,
  UpdateChapterRequest,
} from "@/lib/contracts/course";
import { CourseEditor } from "./course-editor";
import { quizConfigurationDefaults } from "@/features/quiz/quiz-configuration";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const owner = "11111111-1111-4111-8111-111111111111";
const courseId = "22222222-2222-4222-8222-222222222222";
const chapterId = "33333333-3333-4333-8333-333333333333";
const lessonId = "44444444-4444-4444-8444-444444444444";
const revisionId = "55555555-5555-4555-8555-555555555555";
const quizId = "66666666-6666-4666-8666-666666666666";
const itemId = "77777777-7777-4777-8777-777777777777";
const now = "2026-12-06T00:00:00.000Z";
let data: AuthoringData;
let quiz: QuizData | null;
let posts: CreateQuizRequest[];
let items: CreateLearningItemRequest[];
let chapters: UpdateChapterRequest[];
let linkFailure: "none" | "reject" | "commit-then-disconnect";
let questions: QuestionAuthoringDTO[];
let questionWrites: Array<{ method: string; body: Record<string, unknown> }>;
let publishRequests: Array<{ expectedVersion: number }>;
const showModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal",
);
const scrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);
const closeDialog = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close",
);
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  questions = [];
  questionWrites = [];
  publishRequests = [];
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  sessionStorage.clear();
  quiz = null;
  posts = [];
  items = [];
  chapters = [];
  linkFailure = "none";
  data = {
    course: {
      id: courseId,
      instructorId: owner,
      title: "Khóa React",
      description: "Nội dung",
      thumbnailUrl: null,
      status: "DRAFT",
      moderationStatus: "ACTIVE",
      version: 1,
      contentVersion: 1,
      createdAt: now,
      updatedAt: now,
    },
    revision: null,
    outline: {
      courseId,
      revisionId: courseId,
      contentVersion: 1,
      chapters: [
        {
          id: chapterId,
          courseId,
          revisionId: courseId,
          title: "Chương React",
          order: 1,
          version: 1,
          endSectionQuiz: null,
          lessons: [
            {
              id: lessonId,
              chapterId,
              courseId,
              revisionId: courseId,
              title: "Bài JSX",
              order: 1,
              version: 1,
              items: [],
            },
          ],
        },
      ],
    },
  };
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
        publishRequests.push(JSON.parse(String(init?.body)));
        quiz = { ...quiz!, status: "PUBLISHED", version: quiz!.version + 1 };
        return json({ data: quiz });
      }
      if (url.pathname === `/api/course-authoring/${courseId}`)
        return json(data);
      if (url.pathname === "/api/gateway/quizzes" && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as CreateQuizRequest;
        posts.push(body);
        quiz = {
          ...body,
          id: quizId,
          instructorId: owner,
          status: "DRAFT",
          version: 1,
          assessmentVersion: 1,
        };
        return json({ data: quiz }, 201);
      }
      if (
        url.pathname === `/api/gateway/quizzes/${quizId}` &&
        init?.method === "PATCH"
      ) {
        const body = JSON.parse(String(init.body));
        quiz = {
          ...quiz!,
          title: body.title,
          policy: body.policy,
          version: quiz!.version + 1,
        };
        return json({ data: quiz });
      }
      if (url.pathname === `/api/gateway/learning/courses/${courseId}/skills`)
        return json({ data: { skills: [] } });
      if (url.pathname === `/api/gateway/quizzes/${quizId}/questions`) {
        if (init?.method === "POST") {
          const body = JSON.parse(String(init.body)) as CreateQuestionRequest;
          questionWrites.push({ method: "POST", body: { ...body } });
          const saved = {
            ...body,
            id: "88888888-8888-4888-8888-888888888888",
            version: 1,
          };
          questions.push(saved);
          return json({ data: saved }, 201);
        }
        return json({
          data: {
            items: questions,
            page: 1,
            limit: 100,
            total: questions.length,
          },
        });
      }
      if (url.pathname.startsWith("/api/gateway/questions/")) {
        const body = JSON.parse(String(init?.body));
        questionWrites.push({ method: init!.method!, body });
        if (init?.method === "DELETE") {
          questions = [];
          return new Response(null, { status: 204 });
        }
        const { expectedVersion, ...values } = body;
        const saved = {
          ...values,
          id: questions[0].id,
          version: expectedVersion + 1,
        } as QuestionAuthoringDTO;
        questions = [saved];
        return json({ data: saved });
      }
      if (url.pathname === `/api/gateway/quizzes/${quizId}`)
        return json({ data: quiz });
      if (
        url.pathname === `/api/gateway/learning-items/${itemId}` &&
        init?.method === "PATCH"
      ) {
        const body = JSON.parse(String(init.body));
        const current = data.outline.chapters[0].lessons[0].items[0];
        data.outline.chapters[0].lessons[0].items[0] = {
          ...current,
          ...body,
          version: current.version + 1,
        };
        data.course.version++;
        return json({ data: data.outline.chapters[0].lessons[0].items[0] });
      }
      if (url.pathname === `/api/gateway/lessons/${lessonId}/items`) {
        if (linkFailure === "reject")
          return json({ error: { message: "Không lưu được nội dung." } }, 400);
        const body = JSON.parse(
          String(init?.body),
        ) as CreateLearningItemRequest;
        items.push(body);
        data.outline.chapters[0].lessons[0].items.push({
          ...body,
          id: itemId,
          courseId,
          lessonId,
          revisionId: data.revision?.id ?? courseId,
          order: 1,
          version: 1,
          contentVersion: 2,
        });
        data.course.version++;
        if (linkFailure === "commit-then-disconnect")
          throw new TypeError("Failed to fetch");
        return json(
          { data: data.outline.chapters[0].lessons[0].items[0] },
          201,
        );
      }
      if (
        url.pathname === `/api/gateway/chapters/${chapterId}` &&
        init?.method === "PATCH"
      ) {
        const body = JSON.parse(String(init.body)) as UpdateChapterRequest;
        chapters.push(body);
        data.outline.chapters[0].endSectionQuiz = body.endSectionQuiz ?? null;
        data.outline.chapters[0].version++;
        data.course.version++;
        return json({ data: data.outline.chapters[0] });
      }
      throw new Error(
        `Unexpected request ${init?.method ?? "GET"} ${url.pathname}`,
      );
    }),
  );
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  if (scrollIntoView)
    Object.defineProperty(
      HTMLElement.prototype,
      "scrollIntoView",
      scrollIntoView,
    );
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  for (const [key, descriptor] of [
    ["showModal", showModal],
    ["close", closeDialog],
  ] as const) {
    if (descriptor)
      Object.defineProperty(HTMLDialogElement.prototype, key, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, key);
  }
});
function mount() {
  const view = render(
    <AlertModalProvider>
      <CourseEditor initial={structuredClone(data)} />
    </AlertModalProvider>,
  );
  return { ...view, user: userEvent.setup() };
}
function existingQuiz(placement: "LESSON" | "SECTION_END") {
  const { title, ...policy } = quizConfigurationDefaults;
  quiz = {
    id: quizId,
    title: title || "Quiz đã lưu",
    instructorId: owner,
    courseId,
    chapterId,
    ...(placement === "LESSON"
      ? { placement, lessonId }
      : { placement, lessonId: null }),
    status: "DRAFT",
    version: 2,
    assessmentVersion: 1,
    policy,
  };
  if (placement === "SECTION_END")
    data.outline.chapters[0].endSectionQuiz = {
      quizId,
      assessmentVersion: 1,
      passingScorePercent: policy.passingScorePercent,
    };
  else
    data.outline.chapters[0].lessons[0].items.push({
      id: itemId,
      type: "QUIZ",
      courseId,
      lessonId,
      revisionId: courseId,
      title: "Tên riêng trong bài học",
      required: false,
      quizId,
      assessmentVersion: 1,
      version: 3,
      order: 1,
      contentVersion: 1,
    });
}

it.each(["LESSON", "SECTION_END"] as const)(
  "opens an existing %s directly in exactly one shared two-tab editor",
  async (placement) => {
    existingQuiz(placement);
    const { user } = mount();
    const tree = document.getElementById("editor-tree")!;
    const name =
      placement === "LESSON"
        ? /Tên riêng trong bài học.*Quiz/
        : /Quiz đã lưu.*Quiz cuối chương/;
    await user.click(await within(tree).findByRole("button", { name }));
    expect(
      await screen.findByRole("tab", { name: "Cấu hình Quiz" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("tablist", { name: "Chỉnh sửa Quiz" }),
    ).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
      "Quiz đã lưu",
    );
    if (placement === "LESSON")
      expect(
        screen
          .getByRole("textbox", { name: "Tên nội dung" })
          .closest("details"),
      ).not.toHaveAttribute("open");
    else
      expect(
        screen.queryByRole("textbox", { name: "Tên nội dung" }),
      ).not.toBeInTheDocument();
    await user.click(await screen.findByRole("tab", { name: "Câu hỏi (0)" }));
    expect(screen.getByRole("button", { name: "Thêm câu hỏi" })).toBeEnabled();
    await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
    expect(screen.getByRole("button", { name: "Lưu cấu hình" })).toBeEnabled();
    expect(posts).toHaveLength(0);
    expect(items).toHaveLength(0);
    expect(chapters).toHaveLength(0);
    if (placement === "SECTION_END") {
      const trigger = within(tree).getByLabelText("Tùy chọn Quiz Quiz đã lưu");
      await user.click(trigger);
      const action = await screen.findByRole("button", {
        name: "Chỉnh sửa Quiz",
      });
      expect(action.parentElement).toHaveClass("curriculum-text-menu");
      expect(action.parentElement!.parentElement).toBe(document.body);
      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: "Chỉnh sửa Quiz" }),
        ).not.toBeInTheDocument(),
      );
      await user.click(trigger);
      await user.click(
        await screen.findByRole("button", { name: "Chỉnh sửa Quiz" }),
      );
      expect(
        screen.getAllByRole("tablist", { name: "Chỉnh sửa Quiz" }),
      ).toHaveLength(1);
    }
  },
);

it.each([
  ["LESSON", false],
  ["SECTION_END", false],
  ["LESSON", true],
  ["SECTION_END", true],
] as const)(
  "publishes %s in Course (revision: %s), synchronizes sidebar and preserves the assessment version",
  async (placement, inRevision) => {
    existingQuiz(placement);
    if (inRevision) {
      data.course.status = "PUBLISHED";
      data.revision = {
        id: revisionId,
        courseId,
        baseContentVersion: 1,
        contentVersion: null,
        status: "DRAFT",
        createdBy: owner,
        createdAt: now,
        submittedAt: null,
        publishedAt: null,
        version: 1,
        updateType: "NORMAL",
        migrationPolicy: "KEEP_ENROLLED_VERSION",
      };
      data.outline.revisionId = revisionId;
      data.outline.chapters[0].revisionId = revisionId;
      data.outline.chapters[0].lessons[0].revisionId = revisionId;
      quiz!.revisionId = revisionId;
    }
    if (placement === "SECTION_END") quiz!.policy.passingScorePercent = 80;
    const a = "99999999-9999-4999-8999-999999999999";
    const b = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    questions = [
      {
        id: "88888888-8888-4888-8888-888888888888",
        type: "SINGLE_CHOICE",
        prompt: "Câu đã lưu?",
        choices: [
          { id: a, text: "Đúng" },
          { id: b, text: "Sai" },
        ],
        points: 5,
        correctChoiceIds: [a],
        skillIds: [],
        explanation: null,
        version: 1,
      },
    ];
    const { user } = mount();
    const tree = document.getElementById("editor-tree")!;
    await user.click(
      await within(tree).findByRole("button", {
        name:
          placement === "LESSON"
            ? /Tên riêng trong bài học.*Quiz/
            : /Quiz đã lưu.*Quiz cuối chương/,
      }),
    );
    const publish = await screen.findByRole("button", {
      name: "Hoàn tất tạo Quiz",
    });
    await waitFor(() => expect(publish).toBeEnabled());
    await user.click(publish);
    const modal = await screen.findByRole("alertdialog");
    expect(modal).toHaveTextContent("Tổng điểm5");
    if (placement === "SECTION_END")
      expect(modal).toHaveTextContent(
        "Điểm đạt của Quiz cuối chương sẽ được đồng bộ",
      );
    await user.click(
      within(modal).getByRole("button", { name: "Xác nhận hoàn tất" }),
    );
    await waitFor(() =>
      expect(publishRequests).toEqual([{ expectedVersion: 2 }]),
    );
    const row = await within(tree).findByRole("button", {
      name:
        placement === "LESSON"
          ? /Tên riêng trong bài học.*Đã xuất bản/
          : /Quiz đã lưu.*Quiz cuối chương.*Đã xuất bản/,
    });
    expect(row).toBeInTheDocument();
    expect(quiz!.assessmentVersion).toBe(1);
    expect(
      screen.queryByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lưu cấu hình" })).toBeDisabled();
    await user.click(screen.getByRole("tab", { name: "Câu hỏi (1)" }));
    expect(screen.getByRole("button", { name: "Thêm câu hỏi" })).toBeDisabled();
    expect(data.course.status).toBe(inRevision ? "PUBLISHED" : "DRAFT");
    expect(data.revision?.status ?? "DRAFT").toBe("DRAFT");
    if (placement === "SECTION_END") {
      expect(chapters).toHaveLength(1);
      expect(chapters[0]).toMatchObject({
        expectedVersion: 1,
        endSectionQuiz: {
          quizId,
          assessmentVersion: 1,
          passingScorePercent: 80,
        },
      });
      if (inRevision) expect(chapters[0].revisionId).toBe(revisionId);
    } else {
      expect(chapters).toHaveLength(0);
      expect(data.outline.chapters[0].lessons[0].items[0].required).toBe(false);
    }
    expect(posts).toHaveLength(0);
    expect(items).toHaveLength(0);
  },
);

it("saves Learning Item metadata independently and preserves an unsaved question while doing so", async () => {
  existingQuiz("LESSON");
  const { user } = mount();
  await user.click(
    within(document.getElementById("editor-tree")!).getByRole("button", {
      name: /Tên riêng trong bài học.*Quiz/,
    }),
  );
  await user.click(await screen.findByRole("tab", { name: "Câu hỏi (0)" }));
  await user.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
  fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
    target: { value: "Chưa lưu câu này" },
  });
  await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
  await user.click(screen.getByText("Thông tin nội dung trong bài học"));
  expect(screen.getByRole("textbox", { name: "Tên nội dung" })).toHaveValue(
    "Tên riêng trong bài học",
  );
  expect(
    screen.getByRole("checkbox", { name: "Nội dung bắt buộc" }),
  ).not.toBeChecked();
  fireEvent.change(screen.getByRole("textbox", { name: "Tên nội dung" }), {
    target: { value: "Tên hiển thị mới" },
  });
  await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() =>
    expect(data.outline.chapters[0].lessons[0].items[0].title).toBe(
      "Tên hiển thị mới",
    ),
  );
  expect(quiz!.title).toBe("Quiz đã lưu");
  expect(quiz!.policy.requiredForCompletion).toBe(true);
  expect(data.outline.chapters[0].lessons[0].items[0].required).toBe(false);
  await user.click(screen.getByRole("tab", { name: "Câu hỏi (0)" }));
  expect(screen.getByLabelText("Nội dung câu hỏi")).toHaveValue(
    "Chưa lưu câu này",
  );
  await user.click(
    within(document.getElementById("editor-tree")!).getByRole("button", {
      name: "Thông tin khóa học",
    }),
  );
  expect(await screen.findByRole("alertdialog")).toHaveTextContent(
    "Bạn chưa hoàn thành Quiz",
  );
});
async function openLessonQuiz(user: ReturnType<typeof userEvent.setup>) {
  const tree = document.getElementById("editor-tree")!;
  await user.click(within(tree).getByRole("button", { name: "Thêm nội dung" }));
  await user.click(screen.getByRole("button", { name: "Quiz" }));
  await screen.findByRole("heading", { name: "Cấu hình Quiz" });
}
async function create(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    "Quiz JSX",
  );
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  const modal = await screen.findByRole("alertdialog");
  expect(posts).toHaveLength(0);
  await user.click(within(modal).getByRole("button", { name: "Tạo Quiz" }));
}

it("opens the shared configuration from Lesson's Quiz tab and creates exactly one draft learning item", async () => {
  const { user } = mount();
  await openLessonQuiz(user);
  expect(
    screen.queryByRole("combobox", { name: "Khóa học" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "Vị trí trong giáo trình" }),
  ).toHaveTextContent(/Chương React\s*\/\s*Bài JSX/);
  await create(user);
  await screen.findByRole("tab", { name: "Cấu hình Quiz" });
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({
    courseId,
    chapterId,
    lessonId,
    placement: "LESSON",
  });
  expect(posts[0]).not.toHaveProperty("revisionId");
  expect(items).toEqual([
    {
      type: "QUIZ",
      title: "Quiz JSX",
      quizId,
      assessmentVersion: 1,
      required: true,
    },
  ]);
  expect(chapters).toHaveLength(0);
  expect(document.getElementById("editor-tree")).toHaveTextContent("Quiz JSX");
});

it("opens Chapter's button and saves endSectionQuiz without creating a learning item", async () => {
  const first = mount();
  const { user } = first;
  await user.click(screen.getByRole("button", { name: "Thêm bài kiểm tra" }));
  await screen.findByRole("heading", { name: "Cấu hình Quiz" });
  await create(user);
  await screen.findByRole("tab", { name: "Cấu hình Quiz" });
  expect(posts[0]).toMatchObject({ placement: "SECTION_END", lessonId: null });
  expect(chapters).toEqual([
    {
      title: "Chương React",
      expectedVersion: 1,
      endSectionQuiz: { quizId, assessmentVersion: 1, passingScorePercent: 70 },
    },
  ]);
  expect(items).toHaveLength(0);
  expect(
    screen.queryByRole("button", { name: "Tạo Quiz" }),
  ).not.toBeInTheDocument();
  expect(posts).toHaveLength(1);
  const tree = document.getElementById("editor-tree")!;
  const quizRow = await within(tree).findByRole("button", {
    name: /Quiz JSX.*Quiz cuối chương/,
  });
  expect(quizRow).toHaveTextContent("Bản nháp");
  expect(tree).toHaveTextContent("1 bài kiểm tra cuối chương");
  expect(
    within(tree).queryByRole("button", { name: "Thêm bài kiểm tra" }),
  ).not.toBeInTheDocument();
  expect(
    within(tree).getByRole("button", { name: "Thêm bài học" }),
  ).toBeInTheDocument();
  await user.click(quizRow);
  await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
  expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
    "Quiz JSX",
  );

  // Simulate a fresh page without the in-memory recovery or session marker.
  first.unmount();
  sessionStorage.clear();
  const reloaded = mount();
  const reloadedTree = document.getElementById("editor-tree")!;
  await reloaded.user.click(
    await within(reloadedTree).findByRole("button", {
      name: /Quiz JSX.*Quiz cuối chương/,
    }),
  );
  await screen.findByRole("tab", { name: "Cấu hình Quiz" });
  expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
    "Quiz JSX",
  );
  expect(screen.getByRole("spinbutton", { name: "Điểm đạt (%)" })).toHaveValue(
    70,
  );
  expect(
    screen.getByRole("spinbutton", { name: "Thời lượng (phút)" }),
  ).toHaveValue(15);
  expect(posts).toHaveLength(1);
  expect(chapters).toHaveLength(1);
});

it("retains the created Quiz after attachment rejection, including reopening the editor", async () => {
  linkFailure = "reject";
  const first = mount();
  await openLessonQuiz(first.user);
  await create(first.user);
  await screen.findByRole("button", { name: "Thử gắn lại Quiz" });
  expect(posts).toHaveLength(1);
  first.unmount();
  const { user } = mount();
  await openLessonQuiz(user);
  await screen.findByRole("button", { name: "Thử gắn lại Quiz" });
  linkFailure = "none";
  await user.click(screen.getByRole("button", { name: "Thử gắn lại Quiz" }));
  await screen.findByRole("tab", { name: "Cấu hình Quiz" });
  expect(posts).toHaveLength(1);
  expect(items).toHaveLength(1);
});

it("checks a committed attachment after network loss instead of posting another learning item", async () => {
  linkFailure = "commit-then-disconnect";
  const { user } = mount();
  await openLessonQuiz(user);
  await create(user);
  await screen.findByRole("button", { name: "Kiểm tra liên kết" });
  await user.click(screen.getByRole("button", { name: "Kiểm tra liên kết" }));
  await screen.findByRole("tab", { name: "Cấu hình Quiz" });
  expect(posts).toHaveLength(1);
  expect(items).toHaveLength(1);
});

it.each(["LESSON", "SECTION_END"] as const)(
  "keeps the active revision in Quiz and %s attachment payloads",
  async (placement) => {
    data.course.status = "PUBLISHED";
    data.revision = {
      id: revisionId,
      courseId,
      baseContentVersion: 1,
      contentVersion: null,
      status: "REJECTED",
      createdBy: owner,
      createdAt: now,
      submittedAt: null,
      publishedAt: null,
      version: 1,
      updateType: "NORMAL",
      migrationPolicy: "KEEP_ENROLLED_VERSION",
    };
    data.outline.revisionId = revisionId;
    data.outline.chapters[0].revisionId = revisionId;
    data.outline.chapters[0].lessons[0].revisionId = revisionId;
    const { user } = mount();
    if (placement === "LESSON") await openLessonQuiz(user);
    else {
      await user.click(
        screen.getByRole("button", { name: "Thêm bài kiểm tra" }),
      );
      await screen.findByRole("heading", { name: "Cấu hình Quiz" });
    }
    await create(user);
    await waitFor(() => expect(items.length + chapters.length).toBe(1));
    expect(posts[0].revisionId).toBe(revisionId);
    expect((items[0] ?? chapters[0]).revisionId).toBe(revisionId);
  },
);

it("keeps creating blocked when Course is in review", async () => {
  data.course.status = "IN_REVIEW";
  const { user } = mount();
  await user.click(screen.getByRole("button", { name: "Thêm bài kiểm tra" }));
  await screen.findByRole("heading", { name: "Cấu hình Quiz" });
  expect(screen.getByRole("button", { name: "Tạo Quiz" })).toBeDisabled();
  expect(posts).toHaveLength(0);
});

it("keeps the Video upload and Reading editor reachable from the content tabs", async () => {
  const { user } = mount();
  const tree = document.getElementById("editor-tree")!;
  await user.click(within(tree).getByRole("button", { name: "Thêm nội dung" }));
  expect(screen.getByLabelText("Tải video")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Quiz" }));
  await screen.findByRole("heading", { name: "Cấu hình Quiz" });
  await user.click(screen.getByRole("button", { name: "Bài đọc" }));
  expect(
    await screen.findByRole("button", { name: "Thêm bài đọc" }),
  ).toBeInTheDocument();
  expect(posts).toHaveLength(0);
});

it("validates before posting and leaves a canceled confirmation without a Quiz or reference", async () => {
  const { user } = mount();
  await openLessonQuiz(user);
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Nhập tiêu đề Quiz",
  );
  fireEvent.change(screen.getByRole("textbox", { name: /^Tiêu đề Quiz/ }), {
    target: { value: "Quiz JSX" },
  });
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hủy",
    }),
  );
  expect(posts).toHaveLength(0);
  expect(items).toHaveLength(0);
  expect(chapters).toHaveLength(0);
});

it.each(["LESSON", "SECTION_END"] as const)(
  "edits policy and question CRUD in Course at %s, reopens persisted answers and respects read-only status",
  async (placement) => {
    const first = mount();
    const { user } = first;
    if (placement === "LESSON") await openLessonQuiz(user);
    else {
      await user.click(
        screen.getByRole("button", { name: "Thêm bài kiểm tra" }),
      );
      await screen.findByRole("heading", { name: "Cấu hình Quiz" });
    }
    await create(user);
    await screen.findByRole("tab", { name: "Câu hỏi (0)" });
    await user.click(screen.getByRole("tab", { name: "Cấu hình Quiz" }));
    const duration = screen.getByRole("spinbutton", {
      name: "Thời lượng (phút)",
    });
    fireEvent.change(duration, { target: { value: "20" } });
    await user.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Lưu cấu hình",
      }),
    );
    await waitFor(() => expect(quiz!.policy.durationSeconds).toBe(1200));
    await user.click(screen.getByRole("tab", { name: "Câu hỏi (0)" }));
    await user.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
    fireEvent.change(screen.getByLabelText("Nội dung câu hỏi"), {
      target: { value: "JSX là gì?" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 1"), {
      target: { value: "Cú pháp giao diện" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung lựa chọn 2"), {
      target: { value: "Cơ sở dữ liệu" },
    });
    await user.click(
      screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
    );
    await user.click(screen.getByRole("button", { name: "Lưu câu hỏi" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Lưu câu hỏi",
      }),
    );
    await screen.findByRole("tab", { name: "Câu hỏi (1)" });
    expect(questionWrites[0].method).toBe("POST");
    fireEvent.change(screen.getByLabelText("Giải thích đáp án"), {
      target: { value: "JSX dùng để mô tả giao diện." },
    });
    await user.click(
      within(document.getElementById("editor-tree")!).getByRole("button", {
        name: "Thông tin khóa học",
      }),
    );
    const discard = await screen.findByRole("alertdialog");
    expect(discard).toHaveTextContent("Bạn chưa hoàn thành Quiz");
    await user.click(
      within(discard).getByRole("button", { name: "Tiếp tục làm Quiz" }),
    );
    expect(screen.getByLabelText("Giải thích đáp án")).toHaveValue(
      "JSX dùng để mô tả giao diện.",
    );
    await user.click(screen.getByRole("button", { name: "Lưu câu hỏi" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Lưu câu hỏi",
      }),
    );
    await waitFor(() => expect(questions[0].version).toBe(2));
    expect(questionWrites[1]).toMatchObject({
      method: "PATCH",
      body: { expectedVersion: 1 },
    });
    first.unmount();
    sessionStorage.clear();
    const fresh = mount();
    const tree = document.getElementById("editor-tree")!;
    await fresh.user.click(
      await within(tree).findByRole("button", {
        name:
          placement === "LESSON"
            ? /^Quiz JSX\s*Quiz/
            : /Quiz JSX.*Quiz cuối chương/,
      }),
    );
    await fresh.user.click(
      await screen.findByRole("tab", { name: "Câu hỏi (1)" }),
    );
    await fresh.user.click(screen.getByRole("button", { name: "Câu 1" }));
    expect(
      screen.getByRole("radio", { name: "Lựa chọn 1 là đáp án đúng" }),
    ).toBeChecked();
    expect(screen.getByLabelText("Giải thích đáp án")).toHaveValue(
      "JSX dùng để mô tả giao diện.",
    );
    await fresh.user.click(
      screen.getByRole("button", { name: "Xóa câu hỏi 1" }),
    );
    await fresh.user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Xóa câu hỏi",
      }),
    );
    await screen.findByRole("tab", { name: "Câu hỏi (0)" });
    expect(questionWrites[2]).toEqual({
      method: "DELETE",
      body: { expectedVersion: 2 },
    });
    expect(posts).toHaveLength(1);
    expect(items.length + chapters.length).toBe(1);
    fresh.unmount();
    data.course.status = "IN_REVIEW";
    const locked = mount();
    await locked.user.click(
      await within(document.getElementById("editor-tree")!).findByRole(
        "button",
        {
          name:
            placement === "LESSON"
              ? /^Quiz JSX\s*Quiz/
              : /Quiz JSX.*Quiz cuối chương/,
        },
      ),
    );
    await locked.user.click(
      await screen.findByRole("tab", { name: "Câu hỏi (0)" }),
    );
    expect(screen.getByRole("button", { name: "Thêm câu hỏi" })).toBeDisabled();
  },
  15_000,
);
