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
import type { AuthoringData } from "@/features/courses/authoring-types";
import type { CreateQuizRequest } from "@/lib/contracts/quiz";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { Toaster } from "@/components/shared/toast";
import { QuizCreate } from "./quiz-create";
import {
  buildCreateQuizRequest,
  quizConfigurationDefaults,
  quizConfigurationSchema,
} from "./quiz-configuration";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const viewerId = "11111111-1111-4111-8111-111111111111";
const courseId = "22222222-2222-4222-8222-222222222222";
const chapterId = "33333333-3333-4333-8333-333333333333";
const lessonId = "44444444-4444-4444-8444-444444444444";
const revisionId = "55555555-5555-4555-8555-555555555555";
const quizId = "66666666-6666-4666-8666-666666666666";
const now = "2026-12-06T00:00:00.000Z";
const originalShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal",
);
const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close",
);
const originalScrollIntoView = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);
const course = {
  id: courseId,
  instructorId: viewerId,
  title: "Khóa React",
  description: "",
  thumbnailUrl: null,
  status: "DRAFT",
  moderationStatus: "ACTIVE",
  version: 1,
  contentVersion: 1,
  createdAt: now,
  updatedAt: now,
} as const;
let authoring: AuthoringData;
let requests: CreateQuizRequest[];
let createResponse: (payload: CreateQuizRequest) => Promise<Response>;
let revisionRequests: number;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const success = async (payload: CreateQuizRequest) =>
  json(
    {
      data: {
        ...payload,
        id: quizId,
        instructorId: viewerId,
        status: "DRAFT",
        assessmentVersion: 1,
        version: 1,
      },
      meta: { requestId: "quiz-test" },
    },
    201,
  );

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  requests = [];
  revisionRequests = 0;
  createResponse = success;
  authoring = {
    course: { ...course },
    revision: null,
    outline: {
      courseId,
      revisionId,
      contentVersion: 1,
      chapters: [
        {
          id: chapterId,
          courseId,
          revisionId,
          title: "Chương React",
          order: 0,
          version: 1,
          endSectionQuiz: null,
          lessons: [
            {
              id: lessonId,
              courseId,
              revisionId,
              chapterId,
              title: "Bài JSX",
              order: 0,
              version: 1,
              items: [],
            },
          ],
        },
      ],
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost:3000");
      if (url.pathname === "/api/gateway/instructor/courses")
        return json({
          data: { items: [authoring.course], page: 1, limit: 20, total: 1 },
        });
      if (url.pathname === `/api/course-authoring/${courseId}`)
        return json(authoring);
      if (url.pathname === `/api/gateway/courses/${courseId}/revisions`) {
        revisionRequests++;
        authoring = {
          ...authoring,
          revision: {
            id: revisionId,
            courseId,
            baseContentVersion: 1,
            contentVersion: null,
            status: "DRAFT",
            createdBy: viewerId,
            createdAt: now,
            submittedAt: null,
            publishedAt: null,
            version: 1,
            updateType: "NORMAL",
            migrationPolicy: "KEEP_ENROLLED_VERSION",
          },
        };
        return json({ data: authoring.revision }, 201);
      }
      if (url.pathname === "/api/gateway/quizzes" && init?.method === "POST") {
        const payload = JSON.parse(String(init.body)) as CreateQuizRequest;
        requests.push(payload);
        return createResponse(payload);
      }
      throw new Error(
        `Unexpected request ${init?.method ?? "GET"} ${url.pathname}`,
      );
    }),
  );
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
});
afterEach(() => {
  if (originalScrollIntoView)
    Object.defineProperty(
      HTMLElement.prototype,
      "scrollIntoView",
      originalScrollIntoView,
    );
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const [key, descriptor] of [
    ["showModal", originalShowModal],
    ["close", originalClose],
  ] as const) {
    if (descriptor)
      Object.defineProperty(HTMLDialogElement.prototype, key, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, key);
  }
});

it("uses the preloaded course list and still searches the instructor catalog", async () => {
  const user = userEvent.setup();
  render(
    <AlertModalProvider>
      <QuizCreate
        viewerId={viewerId}
        initialCourses={{
          items: [{ id: courseId, title: "Khóa tải sẵn" }],
          total: 1,
        }}
      />
    </AlertModalProvider>,
  );
  const input = screen.getByRole("combobox", { name: "Khóa học" });
  await user.click(input);
  expect(
    screen.getByRole("option", { name: "Khóa tải sẵn" }),
  ).toBeInTheDocument();
  await user.type(input, "React");
  expect(
    await screen.findByRole("option", { name: "Khóa React" }),
  ).toBeInTheDocument();
});

function mount() {
  render(
    <AlertModalProvider>
      <QuizCreate viewerId={viewerId} />
      <Toaster />
    </AlertModalProvider>,
  );
  return userEvent.setup();
}
async function selectCourse(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox", { name: "Khóa học" }));
  await user.click(await screen.findByRole("option", { name: course.title }));
}
async function continueToConfiguration(
  user: ReturnType<typeof userEvent.setup>,
  lesson = false,
) {
  await user.selectOptions(
    await screen.findByRole("combobox", { name: "Chương" }),
    chapterId,
  );
  if (lesson) {
    await user.click(
      screen.getByRole("radio", { name: "Gắn với bài học cụ thể" }),
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Bài học" }),
      lessonId,
    );
  }
  await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
  await screen.findByRole("heading", { name: "Bước 2: Cấu hình Quiz" });
}
async function configure(user: ReturnType<typeof userEvent.setup>) {
  await selectCourse(user);
  await continueToConfiguration(user);
  await user.type(
    screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    "  Kiểm tra React  ",
  );
}
async function confirmCreation(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  const modal = await screen.findByRole("alertdialog");
  expect(requests).toHaveLength(0);
  await user.click(within(modal).getByRole("button", { name: "Tạo Quiz" }));
}

it("moves the stepper, keeps configuration and location across Back, and posts the complete policy once", async () => {
  const user = mount();
  await configure(user);
  expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent(
    "Cấu hình",
  );
  expect(screen.getByLabelText("Vị trí Quiz đã chọn")).toHaveTextContent(
    "Khóa React · Chương React · Cuối chương",
  );
  fireEvent.change(
    screen.getByRole("spinbutton", { name: "Thời lượng (phút)" }),
    { target: { value: "61" } },
  );
  fireEvent.change(screen.getByRole("spinbutton", { name: "Điểm đạt (%)" }), {
    target: { value: "72.5" },
  });
  await user.click(
    screen.getByRole("checkbox", { name: "Trộn thứ tự câu hỏi" }),
  );
  await user.click(screen.getByRole("button", { name: "Quay lại" }));
  expect(screen.getByRole("combobox", { name: "Chương" })).toHaveValue(
    chapterId,
  );
  await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
  expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
    "  Kiểm tra React  ",
  );
  expect(
    screen.getByRole("spinbutton", { name: "Thời lượng (phút)" }),
  ).toHaveValue(61);
  await confirmCreation(user);
  await screen.findByRole("button", { name: "Đã tạo Quiz" });
  expect(requests).toEqual([
    {
      courseId,
      chapterId,
      lessonId: null,
      placement: "SECTION_END",
      title: "Kiểm tra React",
      policy: {
        quizType: "GRADED",
        durationSeconds: 3660,
        passingScorePercent: 72.5,
        maxAttempts: 2,
        requiredForCompletion: true,
        shuffleQuestions: true,
        shuffleChoices: false,
        reviewPolicy: "AFTER_SUBMISSION",
      },
    },
  ]);
  expect(requests[0]).not.toHaveProperty("revisionId");
  expect(screen.getByLabelText("Thông báo")).toHaveTextContent("Đã tạo Quiz.");
  await user.click(screen.getByRole("button", { name: "Quay lại" }));
  expect(screen.getByRole("combobox", { name: "Chương" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
  expect(screen.getByRole("button", { name: "Đã tạo Quiz" })).toBeDisabled();
  expect(requests).toHaveLength(1);
});

it("cancels confirmation without posting and preserves the form", async () => {
  const user = mount();
  await configure(user);
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Hủy",
    }),
  );
  expect(requests).toHaveLength(0);
  expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
    "  Kiểm tra React  ",
  );
  expect(screen.getByRole("button", { name: "Tạo Quiz" })).toBeEnabled();
});

it("blocks invalid numbers and blank titles before opening confirmation", async () => {
  const user = mount();
  await selectCourse(user);
  await continueToConfiguration(user);
  fireEvent.change(screen.getByRole("textbox", { name: "Tiêu đề Quiz" }), {
    target: { value: "   " },
  });
  fireEvent.change(
    screen.getByRole("spinbutton", { name: "Thời lượng (phút)" }),
    { target: { value: "0" } },
  );
  fireEvent.change(screen.getByRole("spinbutton", { name: "Điểm đạt (%)" }), {
    target: { value: "101" },
  });
  fireEvent.change(
    screen.getByRole("spinbutton", { name: "Số lần làm tối đa" }),
    { target: { value: "0" } },
  );
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  expect(await screen.findAllByRole("alert")).toHaveLength(4);
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(requests).toHaveLength(0);
});

it("applies PRACTICE's completion rule and sends the selected lesson and review policy", async () => {
  const user = mount();
  await selectCourse(user);
  await continueToConfiguration(user, true);
  await user.type(
    screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    "Luyện JSX",
  );
  await user.click(screen.getByRole("combobox", { name: "Loại Quiz" }));
  await user.click(screen.getByRole("option", { name: "Luyện tập" }));
  expect(
    screen.getByRole("checkbox", { name: "Bắt buộc để hoàn thành khóa học" }),
  ).not.toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Bắt buộc để hoàn thành khóa học" }),
  ).toBeDisabled();
  await user.click(
    screen.getByRole("combobox", { name: "Xem lại đáp án và lời giải" }),
  );
  await user.click(screen.getByRole("option", { name: "Không cho xem lại" }));
  await confirmCreation(user);
  await screen.findByRole("button", { name: "Đã tạo Quiz" });
  expect(requests[0]).toMatchObject({
    placement: "LESSON",
    lessonId,
    policy: {
      quizType: "PRACTICE",
      requiredForCompletion: false,
      reviewPolicy: "NEVER",
    },
  });
});

it("disables repeat submission and Back while the create request is in flight", async () => {
  let resolve!: (response: Response) => void;
  createResponse = () =>
    new Promise<Response>((finish) => {
      resolve = finish;
    });
  const user = mount();
  await configure(user);
  await confirmCreation(user);
  await waitFor(() => expect(requests).toHaveLength(1));
  expect(screen.getByRole("button", { name: "Đang xử lý…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Quay lại" })).toBeDisabled();
  fireEvent.submit(
    screen.getByRole("textbox", { name: "Tiêu đề Quiz" }).closest("form")!,
  );
  resolve(await success(requests[0]));
  await screen.findByRole("button", { name: "Đã tạo Quiz" });
  expect(requests).toHaveLength(1);
});

it("shows a definite API rejection, retains input and permits a corrected retry", async () => {
  createResponse = async () =>
    json(
      {
        error: { code: "VALIDATION_ERROR", message: "Cấu hình không hợp lệ." },
      },
      400,
    );
  const user = mount();
  await configure(user);
  await confirmCreation(user);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cấu hình không hợp lệ.",
  );
  expect(screen.getByLabelText("Thông báo")).toHaveTextContent(
    "Cấu hình không hợp lệ.",
  );
  expect(screen.getByRole("button", { name: "Tạo Quiz" })).toBeEnabled();
  expect(screen.getByRole("textbox", { name: "Tiêu đề Quiz" })).toHaveValue(
    "  Kiểm tra React  ",
  );
  createResponse = success;
  await user.click(screen.getByRole("button", { name: "Tạo Quiz" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Tạo Quiz",
    }),
  );
  await screen.findByRole("button", { name: "Đã tạo Quiz" });
  expect(requests).toHaveLength(2);
});

it.each(["network", "server"])(
  "never resends after an uncertain %s outcome, including after Back",
  async (failure) => {
    createResponse = async () => {
      if (failure === "network") throw new TypeError("Failed to fetch");
      return json({ error: { message: "Gateway timeout" } }, 504);
    };
    const user = mount();
    await configure(user);
    await confirmCreation(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Đã chặn gửi lại để tránh tạo trùng",
    );
    expect(screen.getByRole("button", { name: "Tạo Quiz" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Quay lại" }));
    await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
    expect(screen.getByRole("button", { name: "Tạo Quiz" })).toBeDisabled();
    expect(requests).toHaveLength(1);
  },
);

it("creates a published course revision through the existing modal and passes its ID unchanged to quiz creation", async () => {
  authoring.course.status = "PUBLISHED";
  const user = mount();
  await selectCourse(user);
  await user.click(
    await screen.findByRole("button", { name: "Tạo bản sửa giáo trình" }),
  );
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Tạo bản sửa giáo trình",
    }),
  );
  await continueToConfiguration(user);
  expect(screen.getByLabelText("Vị trí Quiz đã chọn")).toHaveTextContent(
    "bản sửa giáo trình",
  );
  await user.type(
    screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    "Quiz revision",
  );
  await confirmCreation(user);
  await screen.findByRole("button", { name: "Đã tạo Quiz" });
  expect(requests[0].revisionId).toBe(revisionId);
  expect(revisionRequests).toBe(1);
});

it("keeps an IN_REVIEW revision blocked at step 1", async () => {
  authoring.course.status = "IN_REVIEW";
  const user = mount();
  await selectCourse(user);
  await screen.findByText(
    "Khóa học đang chờ duyệt. Bạn chưa thể thêm Quiz trong thời gian này.",
  );
  expect(screen.getByRole("button", { name: "Tiếp tục" })).toBeDisabled();
  expect(requests).toHaveLength(0);
});

it("validates policy boundaries and composes payloads without UI-only fields", () => {
  expect(
    quizConfigurationSchema.safeParse({
      ...quizConfigurationDefaults,
      title: "T",
      durationSeconds: 1,
      passingScorePercent: 0,
      maxAttempts: 1,
    }).success,
  ).toBe(true);
  expect(
    quizConfigurationSchema.safeParse({
      ...quizConfigurationDefaults,
      title: "T",
      passingScorePercent: 100,
    }).success,
  ).toBe(true);
  expect(
    quizConfigurationSchema.safeParse({
      ...quizConfigurationDefaults,
      title: "T",
      quizType: "PRACTICE",
    }).success,
  ).toBe(false);
  expect(
    quizConfigurationSchema.safeParse({
      ...quizConfigurationDefaults,
      title: "T".repeat(201),
    }).success,
  ).toBe(false);
  const payload = buildCreateQuizRequest(
    {
      courseId,
      courseTitle: "C",
      chapterId,
      chapterTitle: "Ch",
      lessonId: null,
      lessonTitle: null,
      revisionId: null,
      placement: "SECTION_END",
    },
    { ...quizConfigurationDefaults, title: "  T  " },
  );
  expect(payload.title).toBe("T");
  expect(payload).not.toHaveProperty("courseTitle");
  expect(payload).not.toHaveProperty("revisionId");
  expect(payload.policy).not.toHaveProperty("title");
});
