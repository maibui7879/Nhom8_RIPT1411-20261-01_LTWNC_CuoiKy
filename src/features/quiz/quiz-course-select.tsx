"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Course } from "@/lib/types";

export type QuizCourseOption = Pick<Course, "id" | "title">;
type QuizCourseSelectProps = {
  courses: QuizCourseOption[];
  selectedCourse: QuizCourseOption | null;
  search: string;
  page: number;
  total: number;
  loading: boolean;
  error: string | null;
  disabled: boolean;
  onSearch: (value: string) => void;
  onPage: (page: number) => void;
  onSelect: (id: string) => void;
  onRetry: () => void;
};

export function QuizCourseSelect({
  courses,
  selectedCourse,
  search,
  page,
  total,
  loading,
  error,
  disabled,
  onSearch,
  onPage,
  onSelect,
  onRetry,
}: QuizCourseSelectProps) {
  const id = useId();
  const listId = `${id}-options`;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const expanded = open && !disabled;
  const options = loading || error ? [] : courses;
  const activeIndex = options.findIndex((course) => course.id === activeId);

  useEffect(() => {
    if (!expanded) return;
    function closeOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [expanded]);

  useEffect(() => {
    if (expanded && activeIndex >= 0)
      document
        .getElementById(`${listId}-${activeIndex}`)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [expanded, activeIndex, listId]);

  function selectCourse(course: QuizCourseOption) {
    if (disabled || loading || error) return;
    onSelect(course.id);
    setOpen(false);
    setActiveId(null);
    input.current?.focus();
  }

  return (
    <div
      className="quiz-course-select quiz-field"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
    >
      <label htmlFor={id}>Khóa học</label>
      <div className="quiz-course-select-control">
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={
            expanded && activeIndex >= 0
              ? `${listId}-${activeIndex}`
              : undefined
          }
          autoComplete="off"
          placeholder="Tìm và chọn khóa học"
          maxLength={200}
          disabled={disabled}
          value={expanded ? search : (selectedCourse?.title ?? "")}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setOpen(true);
            setActiveId(null);
            onSearch(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape" && expanded) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              if (!options.length) return;
              const next =
                !expanded || activeIndex < 0
                  ? event.key === "ArrowDown"
                    ? 0
                    : options.length - 1
                  : (activeIndex +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      options.length) %
                    options.length;
              setActiveId(options[next].id);
            } else if (event.key === "Enter" && expanded) {
              event.preventDefault();
              if (activeIndex >= 0) selectCourse(options[activeIndex]);
            }
          }}
        />
        <ChevronDown size={18} aria-hidden="true" />
      </div>
      {expanded && (
        <div className="quiz-course-select-popup">
          <ul
            id={listId}
            role="listbox"
            aria-label="Khóa học"
            aria-busy={loading}
            className="quiz-course-select-options"
          >
            {options.map((course, index) => (
              <li
                id={`${listId}-${index}`}
                key={course.id}
                role="option"
                aria-selected={selectedCourse?.id === course.id}
                className={activeId === course.id ? "is-highlighted" : ""}
                onPointerMove={() => setActiveId(course.id)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectCourse(course)}
              >
                <span>{course.title}</span>
                {selectedCourse?.id === course.id && (
                  <Check size={16} aria-hidden="true" />
                )}
              </li>
            ))}
          </ul>
          {loading && <p role="status">Đang tìm khóa học…</p>}
          {!loading && !error && courses.length === 0 && (
            <p role="status">
              {search
                ? "Không tìm thấy khóa học phù hợp."
                : "Bạn chưa có khóa học để tạo quiz."}
            </p>
          )}
          {error && (
            <p role="alert">
              {error}{" "}
              <button type="button" onClick={onRetry}>
                Thử lại
              </button>
            </p>
          )}
          {total > 20 && (
            <div className="quiz-course-pages">
              <button
                type="button"
                disabled={page === 1 || loading}
                onClick={() => {
                  setActiveId(null);
                  onPage(page - 1);
                }}
              >
                Trước
              </button>
              <span>
                Trang {page} / {Math.ceil(total / 20)}
              </span>
              <button
                type="button"
                disabled={page * 20 >= total || loading}
                onClick={() => {
                  setActiveId(null);
                  onPage(page + 1);
                }}
              >
                Sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
