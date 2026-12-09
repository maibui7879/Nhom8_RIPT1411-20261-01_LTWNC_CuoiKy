import { cacheLife } from "next/cache";
import { getCatalogQuery } from "@/features/courses/catalog-query";
import { PublicCatalogWorkspace } from "@/features/courses/catalog/catalog-workspace";
import { loadPublicCourses } from "@/features/courses/public-catalog.server";
import { paths } from "@/route/paths";

export async function PublicCourseCatalog() {
  "use cache";
  cacheLife({ revalidate: 300, expire: 3600 });
  const query = getCatalogQuery({});
  const courses = await loadPublicCourses(query);
  return (
    <PublicCatalogWorkspace
      initialData={courses}
      initialQuery={query}
      basePath={paths.publicCourses}
      headingLevel={1}
    />
  );
}
