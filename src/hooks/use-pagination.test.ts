import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { usePagination } from "./use-pagination";

describe("usePagination", () => {
  it("returns a typed slice and advances between pages", () => {
    const items = ["a", "b", "c", "d", "e"];
    const { result } = renderHook(() => usePagination(items, 2));

    expect(result.current.pageItems).toEqual(["a", "b"]);
    expect(result.current.pageCount).toBe(3);

    act(() => result.current.nextPage());
    expect(result.current.page).toBe(2);
    expect(result.current.pageItems).toEqual(["c", "d"]);
  });

  it("does not advance beyond the last page", () => {
    const { result } = renderHook(() => usePagination([1, 2, 3], 2));

    act(() => result.current.goToPage(3));
    expect(result.current.page).toBe(2);
    expect(result.current.pageItems).toEqual([3]);

    act(() => result.current.nextPage());
    expect(result.current.page).toBe(2);
  });

  it("clamps the current page when filtering reduces the items", () => {
    const { result, rerender } = renderHook(
      ({ items }) => usePagination(items, 2),
      { initialProps: { items: [1, 2, 3, 4, 5] } },
    );

    act(() => result.current.goToPage(3));
    rerender({ items: [1] });

    expect(result.current.page).toBe(1);
    expect(result.current.pageItems).toEqual([1]);
  });

  it("resets to the first page", () => {
    const { result } = renderHook(() => usePagination([1, 2, 3, 4], 2));

    act(() => result.current.goToPage(2));
    act(() => result.current.reset());

    expect(result.current.page).toBe(1);
    expect(result.current.pageItems).toEqual([1, 2]);
  });
});
