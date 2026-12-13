import { beforeEach, expect, it, vi } from "vitest";
import { authenticatedApiRequest } from "@/lib/api-client";
import { reportsApi } from "../reports.api";

vi.mock("@/lib/api-client", () => ({ authenticatedApiRequest: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

it.each([
  [1, ""],
  [2, ""],
  [1, "React"],
  [2, "React"],
] as const)(
  "INS-03 requests only published courses on page %s with search %s",
  async (page, search) => {
    const data = { items: [], page, limit: 20, total: 0 };
    vi.mocked(authenticatedApiRequest).mockResolvedValue({ data });
    const controller = new AbortController();
    expect(await reportsApi.courses(page, search, controller.signal)).toBe(
      data,
    );
    expect(authenticatedApiRequest).toHaveBeenCalledExactlyOnceWith(
      "/api/v1/instructor/courses",
      {
        query: {
          page,
          limit: 20,
          status: "PUBLISHED",
          search: search || undefined,
          sort: "title",
          direction: "asc",
        },
        signal: expect.any(AbortSignal),
      },
    );
  },
);

it("INS-03 propagates list failures instead of supplying an unfiltered fallback", async () => {
  const error = new Error("Course service unavailable");
  vi.mocked(authenticatedApiRequest).mockRejectedValue(error);
  await expect(
    reportsApi.courses(1, "", new AbortController().signal),
  ).rejects.toBe(error);
  expect(authenticatedApiRequest).toHaveBeenCalledOnce();
});

it("INS-03 delivers each matching name before the slowest response", async () => {
  const request = vi.mocked(authenticatedApiRequest);
  let finish!: () => void;
  const wait = new Promise<void>((resolve) => {
    finish = resolve;
  });
  request
    .mockResolvedValueOnce({ data: { id: "a", displayName: "An" } })
    .mockImplementationOnce(async () => {
      await wait;
      return { data: { id: "b", displayName: "Bình" } };
    })
    .mockResolvedValueOnce({ data: { id: "wrong" } });
  const notify = vi.fn();
  const result = reportsApi.profiles(
    ["a", "b", "c"],
    new AbortController().signal,
    notify,
  );
  await vi.waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
  expect(notify).toHaveBeenCalledWith({ id: "a", displayName: "An" });
  finish();
  expect(Object.keys(await result)).toEqual(["a", "b"]);
  expect(notify).toHaveBeenCalledTimes(2);
});
