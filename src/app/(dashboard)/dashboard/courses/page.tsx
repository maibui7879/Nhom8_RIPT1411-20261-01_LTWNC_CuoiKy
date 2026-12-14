import { Suspense } from "react";
import {
  CourseCatalog,
  preloadCatalogProfiles,
} from "@/components/courses/course-catalog";
import { InstructorProfiles } from "@/components/courses/course-instructor";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import type { CatalogSearchParams } from "@/features/courses/catalog-query";
import Loading from "@/app/loading";

export const metadata = { title: "Danh sách khóa học" };

async function Courses({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const [, profiles] = await Promise.all([
    requireUser(paths.courses),
    preloadCatalogProfiles(params),
  ]);
  return (
    <div className="dashboard-page">
      <InstructorProfiles value={profiles}>
        <CourseCatalog
          searchParams={searchParams}
          basePath={paths.courses}
          headingLevel={1}
        />
      </InstructorProfiles>
    </div>
  );
}

export default function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Courses searchParams={searchParams} />
    </Suspense>
  );
}
