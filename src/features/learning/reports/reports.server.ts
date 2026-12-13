import type { LearningReportOverviewData } from "@/lib/contracts/learning";
import "server-only";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/api-client";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";
import { publishedCoursesQuery } from "./reports.api";
import { analyticsDateQuery, dateRangeFor } from "./reports.utils";

// Keep only successful report data, never a request, token or QueryClient.
const lifetime = 30_000;
const snapshots = new Map<string, { data: unknown; saved: number }>();

function remember(key: string, data: unknown) {
  if (snapshots.size >= 120) {
    const oldest = snapshots.keys().next().value;
    if (oldest) snapshots.delete(oldest);
  }
  const entry = { data, saved: Date.now() };
  snapshots.set(key, entry);
  setTimeout(() => {
    if (snapshots.get(key) === entry) snapshots.delete(key);
  }, lifetime).unref?.();
}

export function prefetchReportOverview(id: string, now: string) {
  // Backend verifies JWT, ownership and approval. Await requireUser before rendering.
  return serverApiRequest<ApiResponse<LearningReportOverviewData>>(
    "/api/v1/learning/courses/" + encodeURIComponent(id) + "/report-overview",
    {
      query: analyticsDateQuery(dateRangeFor(30, now)),
      signal: AbortSignal.timeout(25000),
    },
  ).then(
    (r) => ({ data: r.data }),
    (error: unknown) => ({ error }),
  );
}

export function prefetchPublishedCourses() {
  return serverApiRequest<ApiResponse<PageData<Course>>>(
    "/api/v1/instructor/courses",
    { query: publishedCoursesQuery(1, ""), signal: AbortSignal.timeout(8000) },
  ).then(
    (response) => ({ data: response.data }),
    (error: unknown) => ({ error }),
  );
}

// Always verify the instructor's current courses before hydrating report data.
export async function prepareReports(
  viewerId: string,
  selected: string | undefined,
  now: string,
  prefetched?: ReturnType<typeof prefetchReportOverview>,
  courses = prefetchPublishedCourses(),
) {
  const client = new QueryClient();
  const range = dateRangeFor(30, now);
  const overview = (id: string) => prefetchReportOverview(id, now);
  // The overview endpoint independently checks owner and publication state.
  const early = prefetched ?? (selected ? overview(selected) : undefined);
  const root = ["learning-reports", viewerId];
  const listKey = [...root, "courses", "PUBLISHED", 1, ""];
  await client.prefetchQuery({
    queryKey: listKey,
    queryFn: async () => {
      const result = await courses;
      if ("error" in result) throw result.error;
      return result.data;
    },
  });
  const list = client.getQueryData<PageData<Course>>(listKey);
  // Deep links outside the first page still go through the workspace's owner check.
  const course = list?.items.find(
    (row) => row.status === "PUBLISHED" && (!selected || row.id === selected),
  );
  if (course) {
    const base = [...root, course.id];
    const path = "/api/v1/learning/courses/" + encodeURIComponent(course.id);
    const bundle = early ?? overview(course.id);
    const load = async (
      name: "analytics" | "statistics" | "learners",
      query?: Record<string, string | number>,
    ) => {
      const result = await bundle;
      if ("data" in result && result.data) return result.data[name];
      // Allow the FE to run against the old deployment until the endpoint is released.
      if (
        "error" in result &&
        result.error instanceof ApiClientError &&
        result.error.status === 404
      )
        return (
          await serverApiRequest<ApiResponse<unknown>>(path + "/" + name, {
            query,
            signal: AbortSignal.timeout(25000),
          })
        ).data;
      throw "error" in result
        ? result.error
        : new Error("Invalid report overview");
    };
    const owned = course.instructorId === viewerId;
    const preload = (
      name: "analytics" | "statistics" | "learners",
      suffix: unknown[],
      query?: Record<string, string | number>,
    ) => {
      const queryKey = [...base, name, ...suffix];
      const key = JSON.stringify([
        queryKey,
        course.contentVersion,
        course.version,
      ]);
      const entry = owned && snapshots.get(key);
      if (entry && Date.now() - entry.saved < lifetime) {
        // Preserve the original timestamp so hydration cannot extend freshness.
        client.setQueryData(queryKey, entry.data, { updatedAt: entry.saved });
        return;
      }
      return client.prefetchQuery({
        queryKey,
        queryFn: async () => {
          const data = await load(name, query);
          if (owned && data != null) remember(key, data);
          return data;
        },
      });
    };
    // Use one settled snapshot for SSR and hydration. Pending queries can
    // finish between renders and replace the loading markup on the client.
    await Promise.all([
      preload("analytics", [range], analyticsDateQuery(range)),
      preload("learners", [1], { page: 1, limit: 20 }),
      preload("statistics", []),
    ]);
  }
  // Keep full metadata for ownership/version checks above, then send only
  // the fields used by the picker. Preserve the original freshness timestamp.
  if (list) {
    client.setQueryData(
      listKey,
      {
        ...list,
        items: list.items.map(({ id, title, status }) => ({
          id,
          title,
          status,
        })),
      },
      { updatedAt: client.getQueryState(listKey)?.dataUpdatedAt },
    );
  }
  return dehydrate(client);
}
