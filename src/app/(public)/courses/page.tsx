import type { Metadata } from "next";
import { PublicCourseCatalog } from "@/components/courses/public-course-catalog";

export const metadata: Metadata = {
  title: "Khám phá khóa học",
  description: "Danh mục các khóa học trực tuyến đã được xuất bản.",
};

export default function PublicCoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="public-course-catalog">
      <PublicCourseCatalog searchParams={searchParams} />
    </main>
  );
}
