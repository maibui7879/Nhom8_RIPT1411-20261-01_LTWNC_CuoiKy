import { ApiClientError } from "@/lib/api-client";
import {
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import { CatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import { loadPublicCourses } from "@/features/courses/public-catalog.server";
import type { Course, CourseQuery, PageData } from "@/lib/types";
import { paths } from "@/route/paths";

export async function PublicCourseCatalog({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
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
      loadPublicCourses(query),
      loadPublicCourses(recommendationQuery),
    ]);
    courses = loadedCourses;
    recommendations = recommendationData.items;
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    return (
      <CatalogWorkspace
        initialQuery={query}
        initialError
        basePath={paths.publicCourses}
        headingLevel={1}
        courseHref={paths.publicCourse}
      />
    );
  }

  return (
    <CatalogWorkspace
      initialData={courses}
      initialQuery={query}
      basePath={paths.publicCourses}
      headingLevel={1}
      courseHref={paths.publicCourse}
      initialRecommendations={recommendations}
    />
  );
}
