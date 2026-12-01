import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Check, Globe2 } from "lucide-react";
import { courseService } from "@/services/course.service";
import { serverApiRequest } from "@/lib/server-api";
import { ApiClientError } from "@/lib/api-client";
import { EnrollButton } from "@/components/courses/enroll-button";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseContent } from "@/components/courses/course-content";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import { paths } from "@/route";
import { requireUser } from "@/lib/require-user";
import type { ApiResponse } from "@/lib/types";
import type { CourseOutline } from "@/features/courses/learning-types";
import Loading from "@/app/loading";

export const metadata = { title: "Thông tin khóa học" };
async function Overview({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser(paths.course(courseId));
  const course = await courseService.getCourse(courseId).catch((error) => {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  });
  if (course.status !== "PUBLISHED") notFound();
  const outline = await serverApiRequest<ApiResponse<CourseOutline>>(
    `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
  )
    .then((response) => response.data)
    .catch((error) => {
      if (error instanceof ApiClientError && error.status === 403) return null;
      throw error;
    });
  const lessons = outline?.chapters.flatMap((chapter) => chapter.lessons) ?? [];
  return (
    <article className="course-overview">
      <Link href={paths.courses} className="dashboard-text-link">
        ← Danh sách khóa học
      </Link>
      <div className="course-overview-grid">
        <div>
          <header className="course-overview-heading">
            {Boolean(course.category?.length) && (
              <span className="course-category">
                {Array.isArray(course.category)
                  ? course.category.join(" · ")
                  : course.category}
              </span>
            )}
            <h1>{course.title}</h1>
            {course.subtitle && <p>{course.subtitle}</p>}
            {course.language && (
              <span className="course-language">
                <Globe2 size={16} aria-hidden="true" />
                {course.language}
              </span>
            )}
          </header>
          <nav className="course-overview-nav" aria-label="Thông tin khóa học">
            <a href="#description">Giới thiệu</a>
            {Boolean(course.learningOutcomes?.length) && (
              <a href="#outcomes">Mục tiêu</a>
            )}
            {outline && <a href="#curriculum">Giáo trình</a>}
          </nav>
          <section id="description" className="course-overview-section">
            <h2>Giới thiệu khóa học</h2>
            <CourseContent
              body={course.description}
              format={course.descriptionFormat}
            />
          </section>
          {outline && <CoursePatchNotices key={courseId} courseId={courseId} />}
          {(
            [
              ["outcomes", "Bạn sẽ học được gì", course.learningOutcomes],
              ["requirements", "Kiến thức đầu vào", course.prerequisites],
              ["audience", "Khóa học dành cho ai", course.targetAudience],
            ] as const
          ).map(([id, title, items]) =>
            items?.length ? (
              <section key={id} id={id} className="course-overview-section">
                <h2>{title}</h2>
                <ul className="course-outcomes">
                  {items.map((text, index) => (
                    <li key={index}>
                      <Check size={17} aria-hidden="true" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          {outline && (
            <section id="curriculum" className="course-overview-section">
              <h2>Nội dung khóa học</h2>
              <p className="course-total">
                {outline.chapters.length} chương · {lessons.length} bài
              </p>
              {outline.chapters.map((chapter, index) => (
                <details key={chapter.id} className="course-outline-chapter">
                  <summary>
                    <span>
                      Chương {index + 1}: {chapter.title}
                    </span>
                    <span>{chapter.lessons.length} bài</span>
                  </summary>
                  <ul>
                    {chapter.lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <BookOpen size={15} aria-hidden="true" />
                        {lesson.title}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </section>
          )}
        </div>
        <aside className="course-enrollment-card">
          <CourseCover src={course.thumbnailUrl} title={course.title} />
          <div>
            <h2>
              {outline && user.role === "STUDENT"
                ? "Bạn đã ghi danh"
                : "Ghi danh khóa học"}
            </h2>
            {outline && user.role === "STUDENT" ? (
              <Link href={paths.learn(course.id)} className="course-action">
                Vào học
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <EnrollButton key={course.id} courseId={course.id} />
            )}
            <p className="course-total">
              Cập nhật{" "}
              {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(
                new Date(course.updatedAt),
              )}
            </p>
          </div>
        </aside>
      </div>
    </article>
  );
}
export default function CoursePage(props: {
  params: Promise<{ courseId: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <Overview {...props} />
    </Suspense>
  );
}
