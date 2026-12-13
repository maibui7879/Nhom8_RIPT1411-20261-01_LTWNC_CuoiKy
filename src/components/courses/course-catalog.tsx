import { cache } from "react";
import { courseService } from "@/services/course.service";
import {
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import { CatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import type { CourseQuery } from "@/lib/types";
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
    const [loadedCourses, recommendationData] = await Promise.all([
      courseService.listCourses(query),
      courseService.listCourses(recommendationQuery),
    ]);
    return {
      courses: loadedCourses,
      recommendations: recommendationData.items,
    };
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    return null;
  }
});

export function preloadCatalog(params: CatalogSearchParams) {
  // CourseCatalog reads the same promise (including errors) in this render.
  void loadCatalog(params).catch(() => {});
}
