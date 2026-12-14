import { cache } from "react";
import { courseService } from "@/services/course.service";
import {
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import { CatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import type { PublicUserProfile } from "@/lib/contracts/identity";
import type { CourseQuery, ApiResponse } from "@/lib/types";
import { ApiClientError } from "@/lib/api-client";

export { CatalogView } from "@/features/courses/catalog/catalog-view";

export async function CourseCatalog({
  searchParams,
  basePath,
  headingLevel,
  courseHref,
}: {
  searchParams: Promise<CatalogSearchParams>;
  basePath: string;
  headingLevel?: 1 | 2;
  courseHref?: (courseId: string) => string;
}) {
  const params = await searchParams;
  const query = getCatalogQuery(params);
  const result = await loadCatalog(params);
  return (
    <CatalogWorkspace
      initialData={result?.courses}
      initialError={!result}
      initialQuery={query}
      basePath={basePath}
      headingLevel={headingLevel}
      courseHref={courseHref}
      initialRecommendations={result?.recommendations ?? []}
    />
  );
}

const loadCatalog = cache(async (params: CatalogSearchParams) => {
  const query = getCatalogQuery(params);
  try {
    const recommendationQuery: CourseQuery = {
      page: 1,
      limit: 8,
      sort: "createdAt",
      direction: "desc",
    };
    // The unfiltered first page is the first six of the same eight newest courses.
    const latest = courseService.listCourses(recommendationQuery);
    const limit = query.limit ?? 6;
    const shareFirstPage =
      query.page === 1 &&
      limit <= 8 &&
      !query.search &&
      !query.category &&
      !query.level &&
      (query.sort ?? "createdAt") === recommendationQuery.sort &&
      (query.direction ?? "desc") === recommendationQuery.direction;
    const [courses, recommendations] = await Promise.all([
      shareFirstPage
        ? latest.then((page) => ({
            ...page,
            limit,
            items: page.items.slice(0, limit),
          }))
        : courseService.listCourses(query),
      latest
        .then((page) => page.items)
        .catch((error) => {
          if (error instanceof ApiClientError && error.status >= 500) return [];
          throw error;
        }),
    ]);
    return { courses, recommendations };
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    return null;
  }
});

export function preloadCatalog(params: CatalogSearchParams) {
  // CourseCatalog reads the same promise (including errors) in this render.
  void loadCatalog(params).catch(() => {});
}

// Start profile requests while the session is being verified. Only the protected
// catalog uses these results. Missing profiles keep the client-side fallback.
export async function preloadCatalogProfiles(params: CatalogSearchParams) {
  const result = await loadCatalog(params);
  if (!result) return;
  const { serverApiRequest } = await import("@/lib/server-api");
  const ids = new Set(
    [...result.courses.items, ...result.recommendations].map(
      (c) => c.instructorId,
    ),
  );
  const signal = AbortSignal.timeout(1800);
  return Object.fromEntries(
    [...ids].slice(0, 4).map((id) => [
      id,
      serverApiRequest<ApiResponse<PublicUserProfile>>(
        "/api/v1/users/" + encodeURIComponent(id) + "/profile",
        { signal },
      )
        .then(({ data }) => (data.id === id ? data : null))
        .catch(() => null),
    ]),
  );
}
