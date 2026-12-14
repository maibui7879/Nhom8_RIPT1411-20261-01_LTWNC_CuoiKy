"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { quizService } from "@/services/quiz.service";
import { courseService } from "@/services/course.service";
import type { Course, PageData } from "@/lib/types";
import { useDebounce } from "@/hooks/use-debounce";

export type QuizListSeed = {
  quizzes?: Awaited<ReturnType<typeof quizService.listMine>>;
  courses?: PageData<Course>;
};

export function useInstructorQuizzes(initial: QuizListSeed = {}) {
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState({ search: "", courseId: "", page: 1 });
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseSearch, setCourseSearch] = useState("");
  const [coursePage, setCoursePage] = useState(1);
  const debouncedCourseSearch = useDebounce(courseSearch, 250);
  const courses = useQuery({
    initialData:
      !debouncedCourseSearch && coursePage === 1 ? initial.courses : undefined,
    queryKey: ["quiz-filter-courses", debouncedCourseSearch, coursePage],
    queryFn: () =>
      courseService.listInstructorCourses({
        search: debouncedCourseSearch.trim() || undefined,
        page: coursePage,
        limit: 20,
        sort: "title",
        direction: "asc",
      }),
  });
  const quizzes = useQuery({
    queryKey: ["instructor-quizzes", query],
    initialData:
      !query.search && !query.courseId && query.page === 1
        ? initial.quizzes
        : undefined,
    staleTime: 30_000,
    queryFn: ({ signal }) =>
      quizService.listMine(
        {
          search: query.search || undefined,
          courseId: query.courseId || undefined,
          includeLocations: true,
          page: query.page,
          limit: 20,
        },
        signal,
      ),
  });
  function chooseCourse(id: string) {
    const course = courses.data?.items.find((item) => item.id === id) ?? null;
    setSelectedCourse(course);
    setQuery((current) => ({
      ...current,
      courseId: course?.id ?? "",
      page: 1,
    }));
  }
  return {
    searchInput,
    setSearchInput,
    query,
    quizzes,
    courses,
    selectedCourse,
    courseSearch,
    coursePage,
    coursesLoading:
      courses.isFetching || courseSearch !== debouncedCourseSearch,
    search: () =>
      setQuery((current) => ({
        ...current,
        search: searchInput.trim(),
        page: 1,
      })),
    chooseCourse,
    clearCourse: () => {
      setSelectedCourse(null);
      setQuery((current) => ({ ...current, courseId: "", page: 1 }));
    },
    searchCourses: (value: string) => {
      setCourseSearch(value);
      setCoursePage(1);
    },
    setCoursePage,
    setPage: (page: number) => setQuery((current) => ({ ...current, page })),
  };
}
