import { Suspense } from "react";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  Globe2,
  ChevronDown,
  Clock3,
  Layers,
  ListChecks,
  UsersRound,
} from "lucide-react";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import type { PublicUserProfile } from "@/lib/contracts/identity";
import { courseService } from "@/services/course.service";
import { learningServer } from "@/services/learning.server";
import { ApiClientError } from "@/lib/api-client";
import { EnrollButton } from "@/components/courses/enroll-button";
import { CourseInstructor } from "@/components/courses/course-instructor";
import { ContentTabs } from "@/components/shared/content-tabs";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseContent } from "@/components/courses/course-content";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import { paths } from "@/route";
import { requireUser } from "@/lib/require-user";
import Loading from "@/app/loading";

export const metadata = { title: "Thông tin khóa học" };
async function Overview({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const session = requireUser(paths.course(courseId));
  const details = courseService.getCourse(courseId).then(async (course) => {
    // A missing profile must not block access to the course. The client can retry.
    const profile = await serverApiRequest<ApiResponse<PublicUserProfile>>(
      "/api/v1/users/" + encodeURIComponent(course.instructorId) + "/profile",
      { signal: AbortSignal.timeout(1500) },
    )
      .then((r) => r.data)
      .catch((error) => {
        unstable_rethrow(error);
        return undefined;
      });
    return { course, profile };
  });
  const curriculum = learningServer
    .getCourseOutlineSummary(courseId)
    .catch((error) => {
      if (error instanceof ApiClientError && error.status === 403) return null;
      throw error;
    });
  const [user, { course, profile }, outline] = await Promise.all([
    session,
    details,
    curriculum,
  ]).catch(async (error) => {
    await session;
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  });
  if (course.status !== "PUBLISHED") notFound();
  const ownCourse = course.instructorId.toLowerCase() === user.id.toLowerCase();
  const staffEnrolled =
    user.role !== "STUDENT" && !ownCourse
      ? await learningServer
          .getCourseProgress(courseId)
          .then(() => true)
          .catch((error) => {
            if (error instanceof ApiClientError && error.status === 403)
              return false;
            throw error;
          })
      : false;
  const lessons = outline?.chapters.flatMap((chapter) => chapter.lessons) ?? [];
  const language = course.language
    ? ((
        {
          vi: "Tiếng Việt",
          en: "Tiếng Anh",
          "vi-VN": "Tiếng Việt",
          "en-US": "Tiếng Anh",
        } as Record<string, string>
      )[course.language] ?? course.language)
    : null;
  const level = course.level
    ? {
        BEGINNER: "Cơ bản",
        INTERMEDIATE: "Trung cấp",
        ADVANCED: "Nâng cao",
        ALL_LEVELS: "Mọi trình độ",
      }[course.level]
    : null;
  const information = (
    <div className="course-detail-information">
      <section className="course-overview-section">
        <h2>Giới thiệu khóa học</h2>
        <CourseContent
          body={course.description}
          format={course.descriptionFormat}
        />
      </section>
      {(!!course.prerequisites?.length || !!course.targetAudience?.length) && (
        <div className="course-entry-groups">
          {!!course.prerequisites?.length && (
            <section className="course-entry-requirements">
              <h2>
                <ListChecks size={19} strokeWidth={1.7} aria-hidden="true" />
                Yêu cầu đầu vào
              </h2>
              <ul>
                {course.prerequisites.map((text, index) => (
                  <li key={index}>
                    <ArrowRight size={14} aria-hidden="true" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!!course.targetAudience?.length && (
            <section className="course-entry-audience">
              <h2>
                <UsersRound size={19} strokeWidth={1.7} aria-hidden="true" />
                Đối tượng học
              </h2>
              <ul>
                {course.targetAudience.map((text, index) => (
                  <li key={index}>
                    <ArrowRight size={14} aria-hidden="true" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {outline && <CoursePatchNotices key={courseId} courseId={courseId} />}
    </div>
  );
  const tabs = [
    { label: "Giới thiệu", content: information },
    ...(course.learningOutcomes?.length
      ? [
          {
            label: "Mục tiêu học tập",
            content: (
              <section
                className="course-learning-outcomes"
                aria-label="Mục tiêu học tập"
              >
                <ul className="course-outcomes">
                  {course.learningOutcomes.map((text, index) => (
                    <li key={index}>
                      <span className="course-outcome-icon">
                        <Check size={16} strokeWidth={2} aria-hidden="true" />
                      </span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ),
          },
        ]
      : []),
    ...(outline
      ? [
          {
            label: "Giáo trình",
            content: (
              <section className="course-overview-section">
                <div className="course-curriculum-heading">
                  <h2>Nội dung khóa học</h2>
                  <span>
                    {outline.chapters.length} chương · {lessons.length} bài học
                  </span>
                </div>
                {!outline.chapters.length && (
                  <p>Chưa có chương trong giáo trình.</p>
                )}
                {outline.chapters.map((chapter, index) => (
                  <details
                    key={chapter.id}
                    className="course-outline-chapter"
                    open={index === 0}
                  >
                    <summary>
                      <span className="course-chapter-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="course-chapter-name">
                        {chapter.title}
                      </span>
                      <small>{chapter.lessons.length} bài học</small>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <ul>
                      {chapter.lessons.map((lesson) => (
                        <li key={lesson.id}>
                          <BookOpen size={15} aria-hidden="true" />
                          {lesson.title}
                        </li>
                      ))}
                    </ul>
                    {!chapter.lessons.length && (
                      <p className="course-total">Chưa có bài học.</p>
                    )}
                  </details>
                ))}
              </section>
            ),
          },
        ]
      : []),
  ];
  return (
    <article className="course-overview course-detail-page">
      <Link href={paths.courses} className="dashboard-text-link">
        ← Danh sách khóa học
      </Link>
      <div className="course-overview-grid">
        <div className="course-detail-main">
          <header className="course-overview-heading">
            {!!course.category?.length && (
              <div className="course-detail-categories">
                {course.category.map((category) => (
                  <span key={category}>{category}</span>
                ))}
              </div>
            )}
            <h1>{course.title}</h1>
            {course.subtitle && <p>{course.subtitle}</p>}
            <CourseInstructor
              instructorId={course.instructorId}
              initialProfile={profile}
            />
            <div className="course-detail-meta">
              {language && (
                <span>
                  <Globe2 size={15} aria-hidden="true" />
                  {language}
                </span>
              )}
              {level && (
                <span>
                  <Layers size={15} aria-hidden="true" />
                  {level}
                </span>
              )}
              {outline && (
                <span>
                  <BookOpen size={15} aria-hidden="true" />
                  {outline.chapters.length} chương · {lessons.length} bài học
                </span>
              )}
            </div>
          </header>
          <ContentTabs key={course.id} tabs={tabs} label="Thông tin khóa học" />
        </div>
        <aside className="course-enrollment-card">
          <CourseCover src={course.thumbnailUrl} title={course.title} />
          <div className="course-enrollment-content">
            <h2>
              {outline &&
              (user.role === "STUDENT" || staffEnrolled) &&
              !ownCourse
                ? "Bạn đã nhập học"
                : "Nhập học khóa học"}
            </h2>
            {outline &&
            (user.role === "STUDENT" || staffEnrolled) &&
            !ownCourse ? (
              <Link href={paths.learn(course.id)} className="course-action">
                Vào học
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <EnrollButton
                key={course.id}
                courseId={course.id}
                instructorId={course.instructorId}
              />
            )}
            <dl className="course-enrollment-facts">
              {level && (
                <div>
                  <dt>Trình độ</dt>
                  <dd>{level}</dd>
                </div>
              )}
              {language && (
                <div>
                  <dt>Ngôn ngữ</dt>
                  <dd>{language}</dd>
                </div>
              )}
              {outline && (
                <div>
                  <dt>Giáo trình</dt>
                  <dd>{lessons.length} bài học</dd>
                </div>
              )}
            </dl>
            <p className="course-updated">
              <Clock3 size={14} aria-hidden="true" />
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
