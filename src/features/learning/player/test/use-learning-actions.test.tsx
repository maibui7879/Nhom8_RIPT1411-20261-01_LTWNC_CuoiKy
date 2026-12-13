import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { ApiClientError } from "@/lib/api-client";
import { useLearningActions } from "../use-learning-actions";
import { playerFixture, resume } from "../../shared/test/learning.fixture";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/services/learning.service", () => ({
  learningService: {
    saveResume: vi.fn(),
    completeItem: vi.fn(),
    completeLesson: vi.fn(),
  },
}));
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("Learning mutations", () => {
  it("saves the first reading checkpoint with revision 0, then uses the server revision", async () => {
    vi.mocked(learningService.saveResume)
      .mockResolvedValueOnce({ ...resume, revision: 1 })
      .mockResolvedValueOnce({ ...resume, revision: 2 });
    const { result } = renderHook(() => useLearningActions(playerFixture()));
    await act(() => result.current.savePosition());
    await act(() => result.current.savePosition());
    expect(learningService.saveResume).toHaveBeenNthCalledWith(
      1,
      "course-1",
      expect.objectContaining({
        expectedRevision: 0,
        positionSeconds: null,
        learningItemId: "item-1",
        contentVersion: 1,
      }),
      expect.any(AbortSignal),
    );
    expect(learningService.saveResume).toHaveBeenNthCalledWith(
      2,
      "course-1",
      expect.objectContaining({ expectedRevision: 1 }),
      expect.any(AbortSignal),
    );
  });
  it("stops further saves after a checkpoint conflict", async () => {
    vi.mocked(learningService.saveResume).mockRejectedValueOnce(
      new ApiClientError(
        "conflict",
        409,
        "REVISION_CONFLICT",
        undefined,
        undefined,
        undefined,
      ),
    );
    const { result } = renderHook(() => useLearningActions(playerFixture()));
    await act(() => result.current.savePosition());
    await act(() => result.current.savePosition());
    expect(result.current.resumeConflict).toBe(true);
    expect(result.current.error).toMatch(/tránh ghi đè/);
    expect(learningService.saveResume).toHaveBeenCalledTimes(1);
  });
  it("suppresses double-clicks while saving and aborts a request on unmount", async () => {
    vi.mocked(learningService.saveResume).mockImplementation(
      () => new Promise(() => {}),
    );
    const { result, unmount } = renderHook(() =>
      useLearningActions(playerFixture()),
    );
    act(() => {
      void result.current.savePosition();
      void result.current.savePosition();
    });
    expect(learningService.saveResume).toHaveBeenCalledTimes(1);
    const signal = vi.mocked(learningService.saveResume).mock.calls[0][2];
    unmount();
    expect(signal?.aborted).toBe(true);
  });
  it("prevents a video's late pause event from saving after navigation starts", async () => {
    const { result } = renderHook(() => useLearningActions(playerFixture()));
    expect(result.current.prepareNavigation()).toBe(true);
    await act(() => result.current.savePosition());
    expect(learningService.saveResume).not.toHaveBeenCalled();
  });
  it("sends a versioned item completion then refreshes official progress", async () => {
    vi.mocked(learningService.completeItem).mockResolvedValue({
      learningItemId: "item-1",
      contentVersion: 1,
      status: "COMPLETED",
      completedAt: "2026-12-01T00:00:00Z",
      invalidatedAt: null,
      invalidationReason: null,
    });
    const { result } = renderHook(() => useLearningActions(playerFixture()));
    await act(() => result.current.complete("item"));
    expect(learningService.completeItem).toHaveBeenCalledWith(
      "item-1",
      { completed: true, contentVersion: 1 },
      expect.any(AbortSignal),
      "course-1",
    );
    expect(result.current.itemProgress?.status).toBe("COMPLETED");
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it("keeps the lesson incomplete when the backend rejects prerequisites", async () => {
    vi.mocked(learningService.completeLesson).mockRejectedValue(
      new ApiClientError(
        "missing",
        409,
        "COURSE_REQUIREMENTS_NOT_MET",
        undefined,
        undefined,
        undefined,
      ),
    );
    const { result } = renderHook(() => useLearningActions(playerFixture()));
    await act(() => result.current.complete("lesson"));
    expect(result.current.lessonProgress?.status).toBe("IN_PROGRESS");
    expect(result.current.error).toMatch(/nội dung bắt buộc/);
    expect(refresh).not.toHaveBeenCalled();
  });
  it("does not offer manual quiz item completion even if called directly", async () => {
    const data = playerFixture();
    data.selected!.item = {
      ...data.selected!.item,
      type: "QUIZ",
      quizId: "quiz-1",
      assessmentVersion: 1,
    };
    const { result } = renderHook(() => useLearningActions(data));
    await act(() => result.current.complete("item"));
    expect(learningService.completeItem).not.toHaveBeenCalled();
  });
  it("does not overwrite a video checkpoint before media metadata loads", async () => {
    const data = playerFixture();
    data.selected!.item = {
      ...data.selected!.item,
      type: "VIDEO",
      videoUrl: "https://media.example.test/video.mp4",
      durationSeconds: 300,
    };
    const { result } = renderHook(() => useLearningActions(data));
    await act(() => result.current.savePosition());
    expect(learningService.saveResume).not.toHaveBeenCalled();
    expect(result.current.error).toMatch(/Video chưa tải/);
  });
});
