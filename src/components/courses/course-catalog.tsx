import { courseService } from "@/services/course.service";
import {
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import { CatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import type { Course, CourseQuery, PageData } from "@/lib/types";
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
  const query = getCatalogQuery(await searchParams);
  let courses: PageData<Course>;
  let recommendations: Course[] = [];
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
    courses = loadedCourses;
    recommendations = recommendationData.items;
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    return (
      <CatalogWorkspace
        initialQuery={query}
        initialError
        basePath={basePath}
        headingLevel={headingLevel}
        courseHref={courseHref}
        initialRecommendations={recommendations}
      />
    );
  }
  return (
    <CatalogWorkspace
      initialData={courses}
      initialQuery={query}
      basePath={basePath}
      headingLevel={headingLevel}
      courseHref={courseHref}
      initialRecommendations={recommendations}
    />
  );
}
