import { describe, expect, it } from "vitest";
import {
  analyticsDateQuery,
  dateRangeFor,
  lessonTrendBars,
  reportPercent,
  validateReportRange,
} from "../reports.utils";
import { analytics } from "./reports.fixture";

describe("INS-09 date range and charts", () => {
  it("uses seven UTC calendar days inclusive and an exclusive upper API boundary", () => {
    const range = dateRangeFor(7, "2026-12-01T23:59:59.000Z");
    expect(range).toEqual({ from: "2026-11-25", to: "2026-12-01" });
    expect(analyticsDateQuery(range)).toEqual({
      fromAt: "2026-11-25T00:00:00.000Z",
      toAt: "2026-12-02T00:00:00.000Z",
    });
  });
  it.each(["", "2026-02-30", "2026-13-01", "30/11/2026"])(
    "rejects invalid date %s",
    (from) =>
      expect(validateReportRange({ from, to: "2026-12-01" })).toBeTruthy(),
  );
  it("allows same-day and leap dates, rejects reversed and overlong ranges", () => {
    expect(
      validateReportRange({ from: "2024-02-29", to: "2024-02-29" }),
    ).toBeNull();
    expect(
      validateReportRange({ from: "2026-12-02", to: "2026-12-01" }),
    ).toContain("kết thúc");
    expect(
      validateReportRange({ from: "2024-01-01", to: "2024-12-31" }),
    ).toBeNull();
    expect(
      validateReportRange({ from: "2024-01-01", to: "2025-01-01" }),
    ).toContain("366");
  });
  it("fills missing dates with zero and excludes dates outside selected range", () => {
    const rows = lessonTrendBars(analytics(), {
      from: "2026-11-25",
      to: "2026-11-28",
    });
    expect(rows).toEqual([
      { label: "25/11", count: 16 },
      { label: "26/11", count: 0 },
      { label: "27/11", count: 20 },
      { label: "28/11", count: 0 },
    ]);
    expect(
      lessonTrendBars(analytics(), { from: "2026-11-26", to: "2026-11-26" }),
    ).toEqual([{ label: "26/11", count: 0 }]);
  });
  it("groups a long range without losing any completions or partial final group", () => {
    const rows = lessonTrendBars(analytics(), {
      from: "2026-09-01",
      to: "2026-12-01",
    });
    expect(rows).toHaveLength(13 + 1);
    expect(rows.reduce((sum, r) => sum + r.count, 0)).toBe(36);
    expect(rows.at(-1)?.label).toBe("01/12–01/12");
  });
  it("distinguishes null from true zero and uses Vietnamese decimals", () => {
    expect(reportPercent(null)).toBe("—");
    expect(reportPercent(0)).toBe("0%");
    expect(reportPercent(430 / 11)).toBe("39,1%");
  });
});
