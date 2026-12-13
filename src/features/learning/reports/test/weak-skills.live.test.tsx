import { readFileSync } from "node:fs";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import type { LearningWeakSkillsData } from "@/lib/contracts/learning";
import { WeakSkills } from "../weak-skills";

const capture = process.env.REPORTS_WEAK_CAPTURE_PATH;
afterEach(cleanup);

const currentCapture = process.env.REPORTS_INS13_WEAK_CAPTURE_PATH;
it.skipIf(!currentCapture)(
  "INS-07 uses assessed learners as denominator on the 105 learner course",
  () => {
    const data = JSON.parse(
      readFileSync(currentCapture!, "utf8"),
    ) as LearningWeakSkillsData;
    expect(data.enrolledCount).toBe(105);
    render(<WeakSkills data={data} />);
    const row = screen
      .getByRole("rowheader", { name: "Đọc hiểu dữ liệu tiếng Việt" })
      .closest("tr")!;
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["10", "8", "80%"]);
  },
);

it.skipIf(!capture)(
  "INS-07 displays actual captured API learner counts and rates for all three skills",
  () => {
    const data = JSON.parse(
      readFileSync(capture!, "utf8").replace(/^\ufeff/, ""),
    ) as LearningWeakSkillsData;
    expect(data.enrolledCount).toBe(105);
    render(<WeakSkills data={data} />);
    const table = screen.getByRole("table", {
      name: "Tỷ lệ kỹ năng yếu theo bằng chứng đánh giá",
    });
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    for (const [name, counts] of [
      ["Đọc hiểu", ["80", "20", "25%"]],
      ["Vận dụng kiến thức", ["60", "30", "50%"]],
      ["Phân tích tình huống", ["40", "10", "25%"]],
    ] as const) {
      const row = screen.getByRole("rowheader", { name }).closest("tr")!;
      expect(
        within(row)
          .getAllByRole("cell")
          .map((cell) => cell.textContent),
      ).toEqual(counts);
    }
    expect(
      screen.queryByText(/Chưa ghi nhận kỹ năng yếu/),
    ).not.toBeInTheDocument();
    expect(within(table).queryByText("105")).not.toBeInTheDocument();
  },
);
