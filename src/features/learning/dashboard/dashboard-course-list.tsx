"use client";

import { useEffect, useState } from "react";
import { courseService } from "@/services/course.service";
import { DashboardCourseCard } from "./dashboard-course-card";
import type { DashboardCourse } from "./dashboard.types";

type Details = { thumbnailUrl?: string | null; category?: string };

export function DashboardCourseList({
  courses,
}: {
  courses: DashboardCourse[];
}) {
  const [details, setDetails] = useState<Record<string, Details | null>>({});

  // Progress and real lesson links are already in the server HTML.
  useEffect(() => {
    let active = true;
    for (const {
      progress: { courseId },
    } of courses) {
      const save = (value: Details | null) => {
        if (active) setDetails((prev) => ({ ...prev, [courseId]: value }));
      };
      courseService.getCourse(courseId).then(
        (course) =>
          save({
            thumbnailUrl: course.thumbnailUrl,
            category: course.category?.join(" · "),
          }),
        () => save(null),
      );
    }
    return () => {
      active = false;
    };
  }, [courses]);

  return (
    <>
      <ul className="learning-dashboard-courseList">
        {courses.map((course) => (
          <li key={course.progress.courseId}>
            <DashboardCourseCard
              course={course}
              {...details[course.progress.courseId]}
            />
          </li>
        ))}
      </ul>
      {Object.values(details).includes(null) && (
        <p className="learning-dashboard-listNote">
          Một số ảnh hoặc danh mục khóa học chưa tải được. Tiến độ học tập vẫn
          được hiển thị.
        </p>
      )}
    </>
  );
}
