import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import type { Course } from "@/lib/types";
import type { PublicUserProfile } from "@/features/users/types";
import { paths } from "@/route/paths";
import { CourseCover } from "./course-cover";
import { CourseInstructor } from "./course-instructor";

const levelLabels: Record<string, string> = {
  BEGINNER: "Cơ bản",
  INTERMEDIATE: "Trung cấp",
  ADVANCED: "Nâng cao",
  ALL_LEVELS: "Mọi trình độ",
};

export function CourseHorizontalCard({
  course,
  instructor,
}: {
  course: Course;
  instructor?: PublicUserProfile;
}) {
  const description = (course.subtitle || course.description)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const rawCategory: unknown = course.category;
  const categoryTags = (
    Array.isArray(rawCategory)
      ? rawCategory
      : typeof rawCategory === "string"
        ? rawCategory.split(/\s*[·,]\s*/)
        : []
  )
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
  const category = categoryTags?.join(" · ");

  return (
    <article className="course-horizontal-card">
      <Link
        href={paths.course(course.id)}
        className="course-horizontal-card-cover"
        aria-label={`Xem khóa học ${course.title}`}
      >
        <CourseCover src={course.thumbnailUrl} title={course.title} />
      </Link>
      <div className="course-horizontal-card-body">
        <div className="course-horizontal-card-meta">
          {category && (
            <span>
              <Layers size={13} aria-hidden="true" />
              {category}
            </span>
          )}
          {course.level && (
            <span>{levelLabels[course.level] ?? course.level}</span>
          )}
        </div>
        <h3>
          <Link href={paths.course(course.id)}>{course.title}</Link>
        </h3>
        <CourseInstructor
          instructorId={course.instructorId}
          initialProfile={instructor}
        />
        <p>{description}</p>
      </div>
      <div className="course-horizontal-card-action">
        <Link href={paths.course(course.id)}>
          Xem khóa học <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
