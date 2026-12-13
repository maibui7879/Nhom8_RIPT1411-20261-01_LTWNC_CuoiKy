"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import type { ReportCourse } from "./reports.api";
import type { PageData } from "@/lib/types";
import { reportError } from "./reports.utils";

export function ReportCoursePicker({
  course,
  data,
  input,
  page,
  pending,
  error,
  onSearch,
  onPage,
  onSelect,
  retry,
}: {
  course?: ReportCourse;
  data?: PageData<ReportCourse>;
  input: string;
  page: number;
  pending: boolean;
  error: unknown;
  onSearch: (value: string) => void;
  onPage: (page: number) => void;
  onSelect: (course: ReportCourse) => void;
  retry: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key) || !open) return;
    const options = Array.from(
      root.current?.querySelectorAll<HTMLButtonElement>(
        '[role="option"]:not(:disabled)',
      ) ?? [],
    );
    if (!options.length) return;
    event.preventDefault();
    const current = options.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const next =
      current < 0
        ? event.key === "ArrowDown"
          ? 0
          : options.length - 1
        : (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
          options.length;
    options[next].focus();
  }
  return (
    <div
      ref={root}
      className="learning-reports-course-picker"
      onKeyDown={navigate}
    >
      <button
        ref={trigger}
        type="button"
        className="learning-reports-course-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Khóa học báo cáo: ${course?.title ?? "Chọn khóa học"}`}
        title={course?.title}
        onClick={() => setOpen(!open)}
      >
        <Search size={16} aria-hidden="true" />
        <span>
          {course?.title ?? (pending ? "Đang tải khóa học…" : "Chọn khóa học")}
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label="Chọn khóa học báo cáo"
          className="learning-reports-course-menu"
        >
          <label htmlFor={`${id}-search`} className="learning-reports-sr-only">
            Tìm khóa học của bạn
          </label>
          <input
            ref={search}
            id={`${id}-search`}
            type="search"
            maxLength={200}
            value={input}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Tìm tên khóa học…"
            autoComplete="off"
          />
          <div role="status" className="learning-reports-note">
            {pending
              ? "Đang tìm khóa học…"
              : error
                ? ""
                : `${data?.total ?? 0} khóa học đã được duyệt`}
          </div>
          {error ? (
            <div className="learning-reports-picker-error" role="alert">
              <p>{reportError(error)}</p>
              <button type="button" onClick={retry}>
                Thử lại
              </button>
            </div>
          ) : (
            <>
              <div
                role="listbox"
                aria-label="Khóa học"
                aria-busy={pending}
                className="learning-reports-course-options"
              >
                {data?.items
                  .filter((row) => row.status === "PUBLISHED")
                  .map((row) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={course?.id === row.id}
                      key={row.id}
                      disabled={pending}
                      onClick={() => {
                        onSelect(row);
                        close();
                      }}
                    >
                      <span>{row.title}</span>
                      {course?.id === row.id && (
                        <Check size={16} aria-hidden="true" />
                      )}
                    </button>
                  ))}
              </div>
              {!pending && data && !data.items.length && (
                <p className="learning-reports-note">
                  Không tìm thấy khóa học đã được duyệt phù hợp.
                </p>
              )}
              {data && data.total > data.limit && (
                <nav
                  aria-label="Phân trang danh sách khóa học"
                  className="learning-reports-pager"
                >
                  <button
                    type="button"
                    aria-label="Trang khóa học trước"
                    disabled={page <= 1 || pending}
                    onClick={() => onPage(page - 1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <span>
                    Trang {page}/
                    {Math.max(1, Math.ceil(data.total / data.limit))}
                  </span>
                  <button
                    type="button"
                    aria-label="Trang khóa học sau"
                    disabled={page * data.limit >= data.total || pending}
                    onClick={() => onPage(page + 1)}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
