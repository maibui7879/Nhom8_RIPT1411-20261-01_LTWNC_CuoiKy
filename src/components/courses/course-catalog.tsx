import { courseService } from "@/services/course.service";
import {
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import { CatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import type { Course, PageData } from "@/lib/types";
import { ApiClientError } from "@/lib/api-client";

export { CatalogView } from "@/features/courses/catalog/catalog-view";

export async function CourseCatalog({
  searchParams,
  basePath,
  headingLevel,
}: {
  searchParams: Promise<CatalogSearchParams>;
  basePath: string;
  headingLevel?: 1 | 2;
}) {
  const query = getCatalogQuery(await searchParams);
  let courses: PageData<Course>;
  try {
    courses = await courseService.listCourses(query);
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    return (
      <CatalogWorkspace
        initialQuery={query}
        initialError
        basePath={basePath}
        headingLevel={headingLevel}
      />
    );
  }
  return (
    <CatalogWorkspace
      initialData={courses}
      initialQuery={query}
      basePath={basePath}
      headingLevel={headingLevel}
    />
  );
}
