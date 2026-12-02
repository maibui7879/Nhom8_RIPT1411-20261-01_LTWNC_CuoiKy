import { readFileSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import type { LearnerProgressSummary } from "@/lib/contracts/reporting";
import type { PageData } from "@/lib/types";
import { learningService } from "@/services/learning.service";
import { exportLearnerProgress } from "../reports-export";

vi.mock("@/services/learning.service", () => ({
  learningService: { getInstructorLearners: vi.fn() },
}));
vi.mock("../reports.api", () => ({ reportSignal: (s: AbortSignal) => s }));
const capture = process.env.REPORTS_CAPTURE_PATH;
it.skipIf(!capture)(
  "exports captured live API pages using the production CSV function",
  async () => {
    const pages = JSON.parse(
      readFileSync(capture!, "utf8").replace(/^\ufeff/, ""),
    ) as PageData<LearnerProgressSummary>[];
    const get = vi.mocked(learningService.getInstructorLearners);
    get.mockImplementation(async (_id, query) => pages[(query?.page ?? 1) - 1]);
    let blob: Blob | undefined;
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return "blob:captured-api-csv";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    try {
      const count = await exportLearnerProgress(
        "4addd740-be6c-460a-896b-b3c37c62d83a",
        "Learning reports test - 2026-12-01",
        new AbortController().signal,
        vi.fn(),
      );
      expect(count).toBe(105);
      expect(get.mock.calls.map((c) => c[1])).toEqual([
        { page: 1, limit: 100 },
        { page: 2, limit: 100 },
      ]);
      expect(click).toHaveBeenCalledOnce();
      const bytes = await new Promise<ArrayBuffer>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.readAsArrayBuffer(blob!);
      });
      expect(Array.from(new Uint8Array(bytes).slice(0, 3))).toEqual([
        239, 187, 191,
      ]);
      if (process.env.REPORTS_CSV_OUTPUT)
        writeFileSync(process.env.REPORTS_CSV_OUTPUT, new Uint8Array(bytes));
    } finally {
      click.mockRestore();
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  },
);
