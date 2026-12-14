import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Globe2, Layers, LogIn } from "lucide-react";
import { CourseContent } from "@/components/courses/course-content";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseInstructor } from "@/components/courses/course-instructor";
import {
  loadPublicCourse,
  loadPublicCourses,
} from "@/features/courses/public-catalog.server";
import { ApiClientError } from "@/lib/api-client";
import { loginForCourse, paths } from "@/route/paths";

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const params: { courseId: string }[] = [];
  for (let page = 1; ; page++) {
    const courses = await loadPublicCourses({ page, limit: 50 });
    params.push(...courses.items.map(({ id }) => ({ courseId: id })));
    if (page * courses.limit >= courses.total) return params;
  }
}

async function getCourse(courseId: string) {
  try {
    const course = await loadPublicCourse(courseId);
    if (course.status !== "PUBLISHED") notFound();
    return course;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string }>;
}): Promise<Metadata> {
  const course = await getCourse((await params).courseId);
  return {
    title: course.title,
    description: course.subtitle || course.description.slice(0, 160),
    alternates: {
      canonical: `/courses/${course.id}`,
    },
    openGraph: {
      type: "website",
      title: course.title,
      description: course.subtitle || course.description.slice(0, 160),
      images: course.thumbnailUrl ? [course.thumbnailUrl] : undefined,
    },
  };
}

export default async function PublicCourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  return <PublicCourseDetail courseId={(await params).courseId} />;
}

async function PublicCourseDetail({ courseId }: { courseId: string }) {
  "use cache";
  cacheLife({ revalidate: 300, expire: 3600 });
  const course = await getCourse(courseId);
  const categories = course.category ?? [];

  return (
    <main className="course-overview course-detail-page public-course-detail">
      <Link href={paths.publicCourses} className="dashboard-text-link">
        ← Danh sách khóa học
      </Link>
      <div className="course-overview-grid">
        <div className="course-detail-main">
          <header className="course-overview-heading">
            {categories.length > 0 && (
              <div className="course-detail-categories">
                {categories.map((category) => (
                  <span key={category}>{category}</span>
                ))}
              </div>
            )}
            <h1>{course.title}</h1>
            {course.subtitle && <p>{course.subtitle}</p>}
            <CourseInstructor
              instructorId={course.instructorId}
              publicName={course.instructorDisplayName ?? null}
            />
            <div className="course-detail-meta">
              {course.language && (
                <span>
                  <Globe2 size={15} aria-hidden="true" />
                  {course.language}
                </span>
              )}
              {course.level && (
                <span>
                  <Layers size={15} aria-hidden="true" />
                  {course.level}
                </span>
              )}
            </div>
          </header>
          <section className="course-overview-section">
            <h2>Giới thiệu khóa học</h2>
            <CourseContent
              body={course.description}
              format={course.descriptionFormat}
            />
          </section>
          {course.learningOutcomes?.length ? (
            <section className="course-overview-section">
              <h2>Mục tiêu học tập</h2>
              <ul className="course-outcomes">
                {course.learningOutcomes.map((outcome) => (
                  <li key={outcome}>
                    <BookOpen size={16} aria-hidden="true" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <aside className="course-enrollment-card">
          <CourseCover src={course.thumbnailUrl} title={course.title} />
          <div className="course-enrollment-content">
            <h2>Tham gia khóa học</h2>
            <p>Đăng nhập để nhập học và bắt đầu học.</p>
            <Link href={loginForCourse(course.id)} className="course-action">
              <LogIn size={17} aria-hidden="true" />
              Đăng nhập để nhập học
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
