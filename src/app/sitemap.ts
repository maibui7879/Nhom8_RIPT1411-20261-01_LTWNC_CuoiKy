import type { MetadataRoute } from "next";
import { loadPublicCourses } from "@/features/courses/public-catalog.server";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = [];
  for (let page = 1; ; page++) {
    const result = await loadPublicCourses({ page, limit: 50 });
    courses.push(
      ...result.items.filter(({ status }) => status === "PUBLISHED"),
    );
    if (page * result.limit >= result.total) break;
  }

  const lastModified = courses.reduce<Date | undefined>((latest, course) => {
    const updatedAt = new Date(course.updatedAt);
    return !latest || updatedAt > latest ? updatedAt : latest;
  }, undefined);

  return [
    {
      url: new URL("/courses", siteUrl).toString(),
      ...(lastModified ? { lastModified } : {}),
    },
    ...courses.map((course) => ({
      url: new URL(`/courses/${course.id}`, siteUrl).toString(),
      lastModified: new Date(course.updatedAt),
    })),
  ];
}
