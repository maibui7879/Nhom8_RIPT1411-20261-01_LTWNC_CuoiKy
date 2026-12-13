import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/api-client", () => ({
  authenticatedApiRequest: vi.fn(),
  apiRequest: vi.fn(),
}));
vi.mock("@/lib/server-api", () => ({ serverApiRequest: vi.fn() }));

import { authenticatedApiRequest } from "@/lib/api-client";
import { serverApiRequest } from "@/lib/server-api";
import { learningService } from "@/services/learning.service";
import { learningServer } from "@/services/learning.server";

const courseId = "33333333-3333-4333-8333-333333333333";
const lessonId = "55555555-5555-4555-8555-555555555555";
const input = { completed: true as const, contentVersion: 7 };
const payload = { status: "COMPLETED" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(authenticatedApiRequest).mockResolvedValue({ data: payload });
  vi.mocked(serverApiRequest).mockResolvedValue({ data: payload });
});

it("passes the enrolled snapshot scope when the server reads a lesson", async () => {
  expect(await learningServer.getLessonProgress(lessonId, courseId, 7)).toEqual(
    payload,
  );
  expect(serverApiRequest).toHaveBeenCalledWith(
    `/api/v1/learning/lessons/${lessonId}/progress`,
    { query: { courseId, contentVersion: 7 } },
  );
});

it("passes the same scope when the client reads lesson progress", async () => {
  expect(
    await learningService.getLessonProgress(lessonId, courseId, 7),
  ).toEqual(payload);
  expect(authenticatedApiRequest).toHaveBeenCalledWith(
    `/api/v1/learning/lessons/${lessonId}/progress`,
    { query: { courseId, contentVersion: 7 } },
  );
});

it.each(["completeLesson", "completeItem"] as const)(
  "%s keeps the PUT body, abort signal and enrollment scope",
  async (method) => {
    const signal = new AbortController().signal;
    expect(
      await learningService[method](lessonId, input, signal, courseId),
    ).toEqual(payload);
    expect(authenticatedApiRequest).toHaveBeenCalledWith(
      `/api/v1/learning/${method === "completeLesson" ? "lessons" : "items"}/${lessonId}/completion`,
      {
        body: input,
        method: "PUT",
        signal,
        query: { courseId, contentVersion: 7 },
      },
    );
  },
);

it("keeps the old lesson GET callers compatible", async () => {
  await learningService.getLessonProgress(lessonId);
  expect(authenticatedApiRequest).toHaveBeenCalledWith(
    `/api/v1/learning/lessons/${lessonId}/progress`,
    {},
  );
});
