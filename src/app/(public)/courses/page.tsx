import type { Metadata } from "next";
import { PublicCourseCatalog } from "@/components/courses/public-course-catalog";

export const ensureStatic = "navigation";

export const metadata: Metadata = {
  title: "Khám phá khóa học",
  description: "Danh mục các khóa học trực tuyến đã được xuất bản.",
  alternates: {
    canonical: "/courses",
  },
};

export default function PublicCoursesPage() {
  return (
    <main className="public-course-catalog">
      <PublicCourseCatalog />
    </main>
  );
}
