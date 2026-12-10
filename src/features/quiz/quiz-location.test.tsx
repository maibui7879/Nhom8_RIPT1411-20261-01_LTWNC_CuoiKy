import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import type {
  ChapterOutline,
  CourseOutlineData,
  LessonOutline,
} from "@/lib/contracts/course";
import type { QuizData } from "@/lib/contracts/quiz";
import { QuizEdit } from "./quiz-edit";
import { resolveQuizPosition } from "./quiz-location";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const courseId = "68832ab6-1adc-44ff-b1d0-6504071ad39f";
const originalChapterId = "299d6512-d181-4286-910f-8d24fdc0fac6";
const clonedChapterId = "cc287b72-36c2-4711-a131-2578b070fd05";
const originalLessonId = "6a85e83f-5593-421b-ba7a-4ca236d2dd59";
const clonedLessonId = "c99fab58-448f-4ba0-a2ed-d7d2ff37a1aa";
const revisionId = "2b44464b-25bc-48a4-a850-c08e6f192bc1";
const ownerId = "11111111-1111-4111-8111-111111111111";

function quiz(): QuizData {
  return {
    id: "63007054-181a-4665-b5dd-2814ff115e04",
    courseId,
    chapterId: originalChapterId,
    placement: "SECTION_END",
    lessonId: null,
    instructorId: ownerId,
    title: "Kiểu dữ liệu đặc biệt",
    status: "DRAFT",
    assessmentVersion: 1,
    version: 2,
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
}

function chapter(id = clonedChapterId): ChapterOutline {
  return {
    id,
    courseId,
    revisionId,
    title: "SDAXF",
    order: 1,
    version: 1,
    endSectionQuiz: {
      quizId: quiz().id,
      assessmentVersion: 1,
      passingScorePercent: 70,
    },
    lessons: [],
  };
}

function lesson(parentId = clonedChapterId): LessonOutline {
  return {
    id: clonedLessonId,
    courseId,
    revisionId,
    chapterId: parentId,
    title: "Bài học kế thừa",
    order: 1,
    version: 1,
    items: [
      {
        id: "77777777-7777-4777-8777-777777777777",
        courseId,
        lessonId: clonedLessonId,
        revisionId,
        title: "Quiz trong bài",
        type: "QUIZ",
        quizId: quiz().id,
        assessmentVersion: 1,
        required: true,
        order: 1,
        version: 1,
        contentVersion: 10,
      },
    ],
  };
}

function outline(chapters = [chapter()]): CourseOutlineData {
  return { courseId, revisionId, contentVersion: 10, chapters };
}

describe("resolveQuizPosition", () => {
  it("keeps an original section-end position, including an unattached draft", () => {
    const original = chapter(originalChapterId);
    original.endSectionQuiz = null;
    expect(resolveQuizPosition(quiz(), outline([original]))).toEqual({
      chapter: original,
      lesson: null,
      inherited: false,
    });
  });

  it("keeps an original lesson position", () => {
    const original = chapter(originalChapterId);
    const originalLesson = {
      ...lesson(originalChapterId),
      id: originalLessonId,
    };
    original.lessons = [originalLesson];
    const input: QuizData = {
      ...quiz(),
      placement: "LESSON",
      lessonId: originalLessonId,
    };
    expect(resolveQuizPosition(input, outline([original]))).toMatchObject({
      chapter: original,
      lesson: originalLesson,
      inherited: false,
    });
  });

  it("resolves the reported v9-to-v10 section reference without mutating IDs", () => {
    const input = quiz();
    const current = outline();
    const before = structuredClone({ input, current });
    expect(resolveQuizPosition(input, current)).toMatchObject({
      chapter: { id: clonedChapterId, title: "SDAXF" },
      lesson: null,
      inherited: true,
    });
    expect({ input, current }).toEqual(before);
  });

  it("resolves a lesson Quiz after both chapter and lesson IDs change", () => {
    const current = chapter();
    current.lessons = [lesson()];
    const input: QuizData = {
      ...quiz(),
      placement: "LESSON",
      lessonId: originalLessonId,
    };
    expect(resolveQuizPosition(input, outline([current]))).toMatchObject({
      chapter: { id: clonedChapterId },
      lesson: { id: clonedLessonId },
      inherited: true,
    });
  });

  it("does not match another assessment version", () => {
    const current = chapter();
    current.endSectionQuiz!.assessmentVersion = 2;
    expect(resolveQuizPosition(quiz(), outline([current]))).toBeNull();
  });

  it("does not match another Quiz", () => {
    const current = chapter();
    current.endSectionQuiz!.quizId = ownerId;
    expect(resolveQuizPosition(quiz(), outline([current]))).toBeNull();
  });

  it("does not use a lesson reference for a section-end Quiz", () => {
    const current = chapter();
    current.endSectionQuiz = null;
    current.lessons = [lesson()];
    expect(resolveQuizPosition(quiz(), outline([current]))).toBeNull();
  });

  it("rejects an outline belonging to another course", () => {
    expect(
      resolveQuizPosition(quiz(), { ...outline(), courseId: ownerId }),
    ).toBeNull();
  });

  it("does not invent a position when the chapter and reference are gone", () => {
    const current = chapter();
    current.endSectionQuiz = null;
    expect(resolveQuizPosition(quiz(), outline([current]))).toBeNull();
  });

  it("does not select one of multiple matching section-end references", () => {
    expect(
      resolveQuizPosition(quiz(), outline([chapter(), chapter(ownerId)])),
    ).toBeNull();
  });

  it("does not select one of multiple matching lesson positions", () => {
    const current = chapter();
    current.lessons = [lesson(), { ...lesson(), id: ownerId }];
    const input: QuizData = {
      ...quiz(),
      placement: "LESSON",
      lessonId: originalLessonId,
    };
    expect(resolveQuizPosition(input, outline([current]))).toBeNull();
  });

  it("counts repeated items in one lesson as one display position", () => {
    const current = chapter();
    const target = lesson();
    target.items.push({ ...target.items[0], id: ownerId });
    current.lessons = [target];
    const input: QuizData = {
      ...quiz(),
      placement: "LESSON",
      lessonId: originalLessonId,
    };
    expect(resolveQuizPosition(input, outline([current]))?.inherited).toBe(
      true,
    );
  });
});

describe("QuizEdit revision display and edit permissions", () => {
  let currentOutline: CourseOutlineData;
  let courseStatus: "DRAFT" | "PUBLISHED";
  let currentQuiz: QuizData;
  let workingRevision: { id: string; status: "REJECTED" } | null;
  let requests: Array<{ path: string; method: string }>;

  beforeEach(() => {
    currentOutline = outline();
    courseStatus = "PUBLISHED";
    currentQuiz = quiz();
    workingRevision = { id: ownerId, status: "REJECTED" };
    requests = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = new URL(String(input), "http://localhost");
        const path = url.pathname;
        requests.push({ path, method: init?.method ?? "GET" });
        let body: unknown;
        if (path === `/api/gateway/quizzes/${currentQuiz.id}`)
          body = { data: currentQuiz };
        else if (path === `/api/course-authoring/${courseId}`)
          body = {
            course: {
              id: courseId,
              instructorId: ownerId,
              title: "TypeScript cơ bản",
              status: courseStatus,
              contentVersion: 10,
            },
            revision: workingRevision,
            outline: currentOutline,
          };
        else if (path === `/api/gateway/courses/${courseId}/outline`)
          body = { data: currentOutline };
        else if (path === `/api/gateway/quizzes/${currentQuiz.id}/questions`)
          body = { data: { items: [], page: 1, limit: 100, total: 0 } };
        else if (path === `/api/gateway/learning/courses/${courseId}/skills`)
          body = { data: { skills: [] } };
        else throw new Error(`Unexpected request: ${path}`);
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function openQuiz() {
    render(
      <AlertModalProvider>
        <QuizEdit quizId={currentQuiz.id} viewerId={ownerId} />
      </AlertModalProvider>,
    );
  }

  it("shows SDAXF from the published snapshot and keeps edits disabled", async () => {
    openQuiz();
    expect(await screen.findByText(/SDAXF/)).toBeVisible();
    expect(screen.getByText(/giáo trình v10/)).toBeVisible();
    expect(
      screen.queryByText(/Chưa xác định được vị trí/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).toBeDisabled();
    expect(requests).toContainEqual({
      path: `/api/gateway/courses/${courseId}/outline`,
      method: "GET",
    });
    expect(requests.every(({ method }) => method === "GET")).toBe(true);
  });

  it("never grants edits just because a draft outline contains an inherited reference", async () => {
    courseStatus = "DRAFT";
    workingRevision = null;
    openQuiz();
    await screen.findByText(/SDAXF/);
    expect(
      screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).toBeDisabled();
  });

  it("preserves editing for an original draft position", async () => {
    courseStatus = "DRAFT";
    workingRevision = null;
    currentOutline = outline([chapter(originalChapterId)]);
    openQuiz();
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
      ).toBeEnabled(),
    );
    expect(screen.queryByText(/giữ lại từ phiên bản/)).not.toBeInTheDocument();
  });

  it("keeps a truly missing position unresolved and read-only", async () => {
    currentOutline.chapters[0].endSectionQuiz = null;
    openQuiz();
    await screen.findByText(/Chưa xác định được vị trí/);
    expect(
      screen.getByRole("textbox", { name: "Tiêu đề Quiz" }),
    ).toBeDisabled();
  });

  it("does not accept an inherited reference with another assessment version", async () => {
    currentOutline.chapters[0].endSectionQuiz!.assessmentVersion = 2;
    openQuiz();
    await screen.findByText(/Chưa xác định được vị trí/);
    expect(
      screen.getByRole("button", { name: "Hoàn tất tạo Quiz" }),
    ).toBeDisabled();
  });

  it("does not grant access to a Quiz belonging to another instructor", async () => {
    currentQuiz.instructorId = clonedChapterId;
    openQuiz();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Bạn không có quyền chỉnh sửa Quiz này.",
    );
    expect(
      requests.some(({ path }) => path.startsWith("/api/course-authoring/")),
    ).toBe(false);
  });
});
