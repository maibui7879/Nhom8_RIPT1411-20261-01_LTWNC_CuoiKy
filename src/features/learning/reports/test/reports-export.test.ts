import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { exportLearnerProgress } from "../reports-export";
import { courseId, learner } from "./reports.fixture";
vi.mock("@/services/learning.service", () => ({
  learningService: { getInstructorLearners: vi.fn() },
}));
vi.mock("../reports.api", () => ({ reportSignal: (s: AbortSignal) => s }));
const get = vi.mocked(learningService.getInstructorLearners);
let created: Blob[];
let click: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  created = [];
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL(blob: Blob) {
        created.push(blob);
        return "blob:test";
      }
      static revokeObjectURL = vi.fn();
    },
  );
  click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const page = (n: number, total = 105) => ({
  page: n,
  limit: 100,
  total,
  items: Array.from(
    { length: Math.max(0, Math.min(100, total - (n - 1) * 100)) },
    (_, i) => learner((n - 1) * 100 + i + 1),
  ),
});
function blobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsText(blob);
  });
}
describe("INS-03 multi-page CSV", () => {
  it("exports all 105 unique rows across 100+5, preserves Vietnamese and escapes quotes/newlines", async () => {
    get.mockResolvedValueOnce(page(1)).mockResolvedValueOnce(page(2));
    const progress = vi.fn();
    expect(
      await exportLearnerProgress(
        courseId,
        'Khóa "Việt", học\nthử',
        new AbortController().signal,
        progress,
      ),
    ).toBe(105);
    expect(get.mock.calls.map((c) => c[1])).toEqual([
      { page: 1, limit: 100 },
      { page: 2, limit: 100 },
    ]);
    expect(progress.mock.calls).toEqual([
      [100, 105],
      [105, 105],
    ]);
    expect(created).toHaveLength(1);
    expect(click).toHaveBeenCalledOnce();
    const bytes = await new Promise<ArrayBuffer>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as ArrayBuffer);
      r.readAsArrayBuffer(created[0]);
    });
    expect(Array.from(new Uint8Array(bytes).slice(0, 3))).toEqual([
      239, 187, 191,
    ]);
    const csv = await blobText(created[0]);
    expect(csv).toContain('"Khóa ""Việt"", học\nthử"');
    expect(csv).toContain('"learner-105"');
    expect(csv.match(/"learner-\d+"/g)).toHaveLength(105);
    expect(csv).toContain('"Đang học"');
  });
  it.each(["=SUM(A1)", " +formula", "-test", "@function", "\tcommand"])(
    "neutralizes spreadsheet formulas %j",
    async (title) => {
      get.mockResolvedValue(page(1, 1));
      await exportLearnerProgress(
        courseId,
        title,
        new AbortController().signal,
        vi.fn(),
      );
      expect(await blobText(created[0])).toContain(`"'${title}"`);
    },
  );
  it.each([
    "duplicate",
    "wrong-course",
    "changed-total",
    "wrong-page",
    "wrong-limit",
    "short-page",
    "missing-page",
  ])("does not download partial or inconsistent data: %s", async (kind) => {
    const p1 = page(1),
      p2 = page(2);
    if (kind === "duplicate") p2.items[0] = p1.items[0];
    if (kind === "wrong-course") p2.items[0].progress.courseId = "other-course";
    if (kind === "changed-total") p2.total = 106;
    if (kind === "wrong-page") p2.page = 1;
    if (kind === "wrong-limit") p2.limit = 20;
    if (kind === "short-page") p1.items.pop();
    if (kind === "missing-page") p2.items = [];
    get.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2);
    await expect(
      exportLearnerProgress(
        courseId,
        "Khóa",
        new AbortController().signal,
        vi.fn(),
      ),
    ).rejects.toThrow();
    expect(created).toHaveLength(0);
    expect(click).not.toHaveBeenCalled();
  });
  it("cancels between pages without creating a file", async () => {
    const controller = new AbortController();
    get.mockResolvedValueOnce(page(1));
    await expect(
      exportLearnerProgress(courseId, "Khóa", controller.signal, () =>
        controller.abort(),
      ),
    ).rejects.toThrow();
    expect(get).toHaveBeenCalledOnce();
    expect(created).toHaveLength(0);
  });
  it("propagates an API failure on a later page without downloading page one", async () => {
    get
      .mockResolvedValueOnce(page(1))
      .mockRejectedValueOnce(new Error("API failure"));
    await expect(
      exportLearnerProgress(
        courseId,
        "Khóa",
        new AbortController().signal,
        vi.fn(),
      ),
    ).rejects.toThrow("API failure");
    expect(created).toHaveLength(0);
  });
  it("exports zero rows with headers and stops after the first page", async () => {
    get.mockResolvedValue(page(1, 0));
    expect(
      await exportLearnerProgress(
        courseId,
        "Khóa",
        new AbortController().signal,
        vi.fn(),
      ),
    ).toBe(0);
    expect(get).toHaveBeenCalledOnce();
  });
});
