"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  ArrowUpRight,
  Search,
  Globe2,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseInstructor } from "@/components/courses/course-instructor";
import { paths } from "@/route/paths";
import { catalogPageHref, getCatalogQuery } from "../catalog-query";
import { CatalogSearch } from "./catalog-search";
import type { Course, CourseQuery, PageData } from "@/lib/types";
import "./catalog.css";

export function CatalogView({
  courses: loaded,
  query,
  resultsQuery = query,
  basePath,
  headingLevel = 2,
  title = "Khám phá khóa học",
  showSearch = true,
  pending = false,
  error = false,
  onNavigate,
  onRetry,
}: {
  courses?: PageData<Course>;
  query: CourseQuery;
  resultsQuery?: CourseQuery;
  basePath: string;
  headingLevel?: 1 | 2;
  title?: string;
  showSearch?: boolean;
  pending?: boolean;
  error?: boolean;
  onNavigate?: (href: string) => void;
  onRetry?: () => void;
}) {
  const courses = loaded ?? {
    items: [],
    total: 0,
    page: query.page ?? 1,
    limit: 6,
  };
  function localLink(event: MouseEvent<HTMLAnchorElement>) {
    if (
      !onNavigate ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    onNavigate(event.currentTarget.getAttribute("href")!);
  }
  const pages = Math.max(1, Math.ceil(courses.total / courses.limit));
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const filtered = Boolean(
    resultsQuery.search || resultsQuery.category || resultsQuery.level,
  );
  const emptyPage = courses.items.length === 0 && courses.total > 0;
  const start = courses.items.length
    ? (courses.page - 1) * courses.limit + 1
    : 0;
  const end = Math.min(courses.total, start + courses.items.length - 1);
  return (
    <section
      id="catalog"
      className="catalog-section"
      aria-labelledby="catalog-title"
    >
      <div className="catalog-heading">
        <div>
          <Heading id="catalog-title">{title}</Heading>
        </div>
      </div>
      {showSearch && basePath === paths.dashboard ? (
        <CatalogSearch
          key={JSON.stringify(query)}
          query={query}
          basePath={basePath}
          pending={pending}
          onNavigate={onNavigate}
        />
      ) : showSearch ? (
        <form
          key={JSON.stringify(query)}
          action={basePath}
          method="get"
          className="catalog-toolbar"
          role="search"
          onSubmit={
            onNavigate
              ? (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const next = getCatalogQuery(
                    Object.fromEntries(
                      ["search", "level", "category", "order"].map((name) => [
                        name,
                        String(form.get(name) ?? ""),
                      ]),
                    ),
                  );
                  onNavigate(catalogPageHref(basePath, next, 1));
                }
              : undefined
          }
        >
          <div className="catalog-search-field">
            <label htmlFor="course-search" className="sr-only">
              Tìm khóa học
            </label>
            <Search size={17} aria-hidden="true" />
            {query.level && (
              <input type="hidden" name="level" value={query.level} />
            )}
            {query.category && (
              <input type="hidden" name="category" value={query.category} />
            )}
            <input
              id="course-search"
              name="search"
              type="search"
              defaultValue={query.search ?? ""}
              placeholder="Tìm tên hoặc nội dung khóa học"
              maxLength={200}
            />
          </div>
          <label className="catalog-toolbar-field">
            Sắp xếp
            <select
              name="order"
              defaultValue={`${query.sort ?? "createdAt"}:${query.direction ?? "desc"}`}
            >
              <option value="createdAt:desc">Mới nhất</option>
              <option value="createdAt:asc">Cũ nhất</option>
              <option value="title:asc">Tên A–Z</option>
              <option value="title:desc">Tên Z–A</option>
            </select>
          </label>
          <button type="submit" disabled={pending} aria-busy={pending}>
            {pending && (
              <RefreshCw
                size={15}
                className="catalog-pending-icon"
                aria-hidden="true"
              />
            )}
            {pending ? "Đang tìm…" : "Tìm kiếm"}
          </button>
        </form>
      ) : null}
      {pending && (
        <p className="catalog-feedback" role="status">
          <RefreshCw
            size={15}
            className="catalog-pending-icon"
            aria-hidden="true"
          />
          Đang cập nhật danh sách khóa học…
        </p>
      )}
      {error && (
        <div className="catalog-empty" role="alert">
          <h3>Không tải được danh sách khóa học</h3>
          <p>
            {loaded
              ? "Chưa lấy được kết quả mới. Danh sách trước vẫn được giữ; vui lòng thử lại."
              : "Máy chủ đang phản hồi chậm hoặc tạm thời không kết nối được. Vui lòng thử lại."}
          </p>
          <button
            type="button"
            className="catalog-retry"
            onClick={onRetry}
            disabled={pending}
          >
            <RefreshCw size={15} aria-hidden="true" /> Thử tải lại
          </button>
        </div>
      )}
      {loaded && (
        <div className="catalog-results" aria-busy={pending}>
          <div className="catalog-results-bar">
            <p className="catalog-result-count" role="status">
              {courses.total}{" "}
              {resultsQuery.search
                ? `kết quả cho “${resultsQuery.search}”`
                : "khóa học"}
            </p>
            {courses.items.length > 0 && (
              <span className="catalog-visible-range">
                Hiển thị {start}–{end}
              </span>
            )}
            {filtered && (
              <Link
                href={basePath}
                className="catalog-clear"
                onClick={localLink}
                prefetch={false}
              >
                <X size={14} aria-hidden="true" />
                Xóa bộ lọc
              </Link>
            )}
          </div>
          {courses.items.length === 0 ? (
            <div className="catalog-empty">
              <BookOpen size={28} aria-hidden="true" />
              <h3>
                {emptyPage
                  ? "Trang này không có khóa học"
                  : filtered
                    ? "Không tìm thấy khóa học"
                    : "Chưa có khóa học được xuất bản"}
              </h3>
              <p>
                {emptyPage
                  ? "Chọn trang đầu để tiếp tục xem kết quả."
                  : filtered
                    ? "Thử từ khóa khác hoặc xóa tìm kiếm để xem tất cả khóa học."
                    : "Các khóa học sẽ xuất hiện tại đây sau khi được xuất bản."}
              </p>
              {emptyPage ? (
                <Link
                  href={catalogPageHref(basePath, resultsQuery, 1)}
                  onClick={localLink}
                  prefetch={false}
                >
                  Về trang đầu
                </Link>
              ) : (
                filtered && (
                  <Link href={basePath} onClick={localLink} prefetch={false}>
                    Xóa bộ lọc
                  </Link>
                )
              )}
            </div>
          ) : (
            <ul className="course-card-grid">
              {courses.items.map((course) => (
                <li key={course.id}>
                  <Link className="catalog-card" href={paths.course(course.id)}>
                    <div className="course-card-cover-link">
                      <CourseCover
                        src={course.thumbnailUrl}
                        title={course.title}
                      />
                      {Boolean(course.category?.length) && (
                        <span className="course-card-category">
                          {Array.isArray(course.category)
                            ? course.category.join(" · ")
                            : course.category}
                        </span>
                      )}
                    </div>
                    <div className="catalog-course-copy">
                      <h3>{course.title}</h3>
                      <CourseInstructor instructorId={course.instructorId} />
                      {course.level && (
                        <span className="catalog-course-level">
                          {
                            {
                              BEGINNER: "Cơ bản",
                              INTERMEDIATE: "Trung cấp",
                              ADVANCED: "Nâng cao",
                              ALL_LEVELS: "Mọi trình độ",
                            }[course.level]
                          }
                        </span>
                      )}
                      <p>
                        {course.subtitle ||
                          course.description.replace(/<[^>]*>/g, " ")}
                      </p>
                      {Boolean(course.tags?.length) && (
                        <div className="catalog-course-tags">
                          {course.tags?.slice(0, 3).map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="course-card-footer">
                      {course.language && (
                        <span>
                          <>
                            <Globe2 size={13} aria-hidden="true" />
                            {(
                              {
                                vi: "Tiếng Việt",
                                en: "Tiếng Anh",
                                "vi-VN": "Tiếng Việt",
                                "en-US": "Tiếng Anh",
                              } as Record<string, string>
                            )[course.language] ?? course.language}
                          </>
                        </span>
                      )}
                      <span className="catalog-course-link">
                        Xem khóa học{" "}
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav
              className="catalog-pagination"
              aria-label="Phân trang khóa học"
            >
              {courses.page > 1 ? (
                <Link
                  href={catalogPageHref(
                    basePath,
                    resultsQuery,
                    courses.page - 1,
                  )}
                  onClick={localLink}
                  prefetch={false}
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Trang trước
                </Link>
              ) : (
                <span />
              )}
              <div className="catalog-page-numbers">
                {Array.from(
                  new Set([
                    1,
                    Math.max(1, courses.page - 1),
                    courses.page,
                    Math.min(pages, courses.page + 1),
                    pages,
                  ]),
                )
                  .filter((page) => page <= pages)
                  .sort((a, b) => a - b)
                  .map((page, index, values) => (
                    <span key={page}>
                      {index > 0 && page - values[index - 1] > 1 && (
                        <span className="catalog-page-gap">…</span>
                      )}
                      {page === courses.page ? (
                        <span aria-current="page">{page}</span>
                      ) : (
                        <Link
                          href={catalogPageHref(basePath, resultsQuery, page)}
                          aria-label={`Trang ${page}`}
                          onClick={localLink}
                          prefetch={false}
                        >
                          {page}
                        </Link>
                      )}
                    </span>
                  ))}
              </div>
              {courses.page < pages ? (
                <Link
                  href={catalogPageHref(
                    basePath,
                    resultsQuery,
                    courses.page + 1,
                  )}
                  onClick={localLink}
                  prefetch={false}
                >
                  Trang sau <ChevronRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
