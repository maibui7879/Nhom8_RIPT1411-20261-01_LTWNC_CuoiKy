import { describe, expect, it } from "vitest";
import {
  resolveLearningSelection,
  orderedContent,
  filterCurriculum,
  playbackPosition,
  learningErrorMessage,
} from "../player.utils";
import {
  outlineFixture,
  accessFixture,
  playerFixture,
  resume,
} from "../../shared/test/learning.fixture";

describe("Learning selection and access", () => {
  it("restores a valid checkpoint from the student's version", () => {
    expect(
      resolveLearningSelection(outlineFixture(), accessFixture(), resume)
        .selected?.item.id,
    ).toBe("item-1");
  });
  it("blocks a direct URL to a locked chapter instead of silently opening another lesson", () => {
    expect(
      resolveLearningSelection(
        outlineFixture(),
        accessFixture(),
        null,
        "item-2",
      ),
    ).toMatchObject({
      selected: null,
      blockedChapterId: "chapter-2",
      missingRequestedItem: false,
    });
  });
  it("ignores a stale checkpoint and starts with the first accessible item", () => {
    expect(
      resolveLearningSelection(outlineFixture(), accessFixture(), {
        ...resume,
        contentVersion: 2,
        learningItemId: "item-2",
      }).selected?.item.id,
    ).toBe("item-1");
  });
  it("marks unknown requested items as missing", () => {
    expect(
      resolveLearningSelection(
        outlineFixture(),
        accessFixture(),
        null,
        "bad-id",
      ).missingRequestedItem,
    ).toBe(true);
  });
  it("uses the server's order instead of array order", () => {
    const outline = outlineFixture();
    outline.chapters.reverse();
    expect(orderedContent(outline).map(({ item }) => item.id)).toEqual([
      "item-1",
      "item-2",
    ]);
  });
  it("fails closed if chapter access is missing", () => {
    expect(
      resolveLearningSelection(
        outlineFixture(),
        { ...accessFixture(), chapters: [] },
        null,
      ).selected,
    ).toBeNull();
  });
});
describe("Learning display and inputs", () => {
  it("finds Vietnamese titles without requiring accent marks", () => {
    expect(
      filterCurriculum(playerFixture().chapters, "bien va kieu")[0].lessons[0]
        .items,
    ).toHaveLength(1);
    expect(filterCurriculum(playerFixture().chapters, "không tồn tại")).toEqual(
      [],
    );
  });
  it.each([
    [125.9, 300, 125],
    [-1, 300, 0],
    [999, 300, 300],
    [NaN, 300, 0],
    [5, Infinity, 0],
  ])("bounds video position %s against %s", (value, duration, expected) => {
    expect(playbackPosition(value, duration)).toBe(expected);
  });
  it("explains course version and missing requirements errors", () => {
    expect(learningErrorMessage({ code: "CONTENT_VERSION_MISMATCH" })).toMatch(
      /Giáo trình đã thay đổi/,
    );
    expect(
      learningErrorMessage({ code: "COURSE_REQUIREMENTS_NOT_MET" }),
    ).toMatch(/nội dung bắt buộc/);
  });
});
