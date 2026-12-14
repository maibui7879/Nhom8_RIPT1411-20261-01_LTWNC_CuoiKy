"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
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
  UserRound,
} from "lucide-react";
import { CourseCover } from "@/components/courses/course-cover";
import { CourseInstructor } from "@/components/courses/course-instructor";
import { categorySuggestions } from "@/components/courses/course-field-options";
import { Dropdown } from "@/components/shared/dropdown";
import { paths } from "@/route/paths";
import { useAuthStore } from "@/store/auth-store";
import { catalogPageHref, getCatalogQuery } from "../catalog-query";
import { CatalogSearch } from "./catalog-search";
import type { Course, CourseQuery, PageData } from "@/lib/types";
import "./catalog.css";
import "./catalog-course-grid.css";

function CatalogCategory({ category }: { category?: string }) {
  const [selectedCategory, setSelectedCategory] = useState(category ?? "");
  const categoryOptions = [
    { value: "", label: "Tất cả danh mục" },
    ...categorySuggestions.map((category) => ({
      value: category,
      label: category,
    })),
    ...(category && !categorySuggestions.includes(category)
      ? [{ value: category, label: category }]
      : []),
  ];
  return (
    <label className="catalog-toolbar-category">
      <span>Danh mục</span>
      <Dropdown
        id="course-category"
        name="category"
        value={selectedCategory}
        options={categoryOptions}
        ariaLabel="Chọn danh mục khóa học"
        onChange={setSelectedCategory}
      />
    </label>
  );
}

export function CatalogView({
  courses: loaded,
  recommendations = [],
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
  courseHref = paths.course,
}: {
  courses?: PageData<Course>;
  recommendations?: Course[];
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
  courseHref?: (courseId: string) => string;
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
  const recommendationTrack = useRef<HTMLUListElement>(null);
  const [recommendationScroll, setRecommendationScroll] = useState({
    previous: false,
    next: false,
  });
  useEffect(() => {
    const track = recommendationTrack.current;
    if (!track) return;
    function updateScroll() {
      if (!track) return;
      const previous = track.scrollLeft > 1;
      const next = track.scrollLeft < track.scrollWidth - track.clientWidth - 1;
      setRecommendationScroll((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    }
    const observer = new ResizeObserver(updateScroll);
    observer.observe(track);
    if (track.firstElementChild) observer.observe(track.firstElementChild);
    track.addEventListener("scroll", updateScroll, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateScroll);
    };
  }, [recommendations]);
  function scrollRecommendations(direction: -1 | 1) {
    const track = recommendationTrack.current;
    if (!track) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const cardWidth =
      track.firstElementChild?.getBoundingClientRect().width ?? 0;
    const step = cardWidth + gap || track.clientWidth;
    const distance = Math.max(1, Math.floor(track.clientWidth / step)) * step;
    track.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  const recommendationDrag = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });
  const filtered = Boolean(
    resultsQuery.search || resultsQuery.category || resultsQuery.level,
  );
  const emptyPage = courses.items.length === 0 && courses.total > 0;
  const start = courses.items.length
    ? (courses.page - 1) * courses.limit + 1
    : 0;
  const end = Math.min(courses.total, start + courses.items.length - 1);
  const dashboardGrid = basePath === paths.dashboard;
  const publicCatalog = basePath === paths.publicCourses;
  const guest = useAuthStore((state) => publicCatalog && !state.session);
  const cardGrid = dashboardGrid || publicCatalog;
  const prefetch = publicCatalog ? false : undefined;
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
      {recommendations.length > 0 && (
        <section
          className="catalog-recommendations"
          aria-labelledby="catalog-recommendations-title"
        >
          <div className="catalog-recommendations-heading">
            <div>
              <h2 id="catalog-recommendations-title">Gợi ý cho bạn</h2>
              <p>8 khóa học mới và phù hợp để bạn bắt đầu.</p>
            </div>
          </div>
          <div className="catalog-recommendations-viewport">
            <button
              type="button"
              className="catalog-recommendations-arrow is-previous"
              aria-label="Xem gợi ý trước"
              aria-controls="catalog-recommendation-track"
              hidden={!recommendationScroll.previous}
              disabled={!recommendationScroll.previous}
              onClick={() => scrollRecommendations(-1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <ul
              id="catalog-recommendation-track"
              className="catalog-recommendation-track"
              ref={recommendationTrack}
              onDragStart={(event) => event.preventDefault()}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0) return;
                const track = event.currentTarget;
                recommendationDrag.current = {
                  active: true,
                  startX: event.clientX,
                  scrollLeft: track.scrollLeft,
                };
              }}
              onPointerMove={(event) => {
                const drag = recommendationDrag.current;
                if (!drag.active || !event.isPrimary) return;
                const track = event.currentTarget;
                if (!track.hasPointerCapture(event.pointerId)) {
                  if (Math.abs(event.clientX - drag.startX) < 6) return;
                  track.setPointerCapture(event.pointerId);
                  track.classList.add("is-dragging");
                }
                event.currentTarget.scrollLeft =
                  drag.scrollLeft - (event.clientX - drag.startX);
              }}
              onPointerUp={(event) => {
                recommendationDrag.current.active = false;
                event.currentTarget.classList.remove("is-dragging");
              }}
              onPointerLeave={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId))
                  recommendationDrag.current.active = false;
              }}
              onPointerCancel={(event) => {
                recommendationDrag.current.active = false;
                event.currentTarget.classList.remove("is-dragging");
              }}
            >
              {recommendations.slice(0, 8).map((course) => (
                <li key={course.id}>
                  <article className="catalog-recommendation-card">
                    <Link href={courseHref(course.id)}>
                      <CourseCover
                        src={course.thumbnailUrl}
                        title={course.title}
                      />
                    </Link>
                    <span className="catalog-recommendation-copy">
                      <strong>
                        <Link href={courseHref(course.id)}>{course.title}</Link>
                      </strong>
                      <CourseInstructor instructorId={course.instructorId} />
                      <span>
                        {course.subtitle ||
                          course.description.replace(/<[^>]*>/g, " ")}
                      </span>
                    </span>
                  </article>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="catalog-recommendations-arrow is-next"
              aria-label="Xem gợi ý tiếp theo"
              aria-controls="catalog-recommendation-track"
              hidden={!recommendationScroll.next}
              disabled={!recommendationScroll.next}
              onClick={() => scrollRecommendations(1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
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
          id="course-catalog-search"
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
            <input
              id="course-search"
              name="search"
              type="search"
              defaultValue={query.search ?? ""}
              placeholder="Tìm tên hoặc nội dung khóa học"
              maxLength={200}
            />
          </div>
          <CatalogCategory category={query.category} />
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
            <ul
              className={
                cardGrid ? "catalog-course-grid" : "catalog-result-list"
              }
            >
              {courses.items.map((course) => {
                const categories = (
                  Array.isArray(course.category)
                    ? course.category
                    : course.category
                      ? [course.category]
                      : []
                )
                  .map((category) => category.trim())
                  .filter(Boolean);

                return (
                  <li
                    key={course.id}
                    className={
                      cardGrid ? "catalog-course-tile" : "catalog-result-item"
                    }
                  >
                    <article className="catalog-card">
                      <Link
                        className="course-card-cover-link"
                        prefetch={prefetch}
                        href={courseHref(course.id)}
                        aria-label={`${course.title} - Xem khóa học`}
                      >
                        <CourseCover
                          src={course.thumbnailUrl}
                          title={course.title}
                        />
                        {cardGrid && categories.length > 0 && (
                          <span className="course-card-category">
                            {categories.slice(0, 2).map((category) => (
                              <span key={category}>{category}</span>
                            ))}
                          </span>
                        )}
                      </Link>
                      <div className="catalog-course-copy">
                        <h3>
                          <Link
                            href={courseHref(course.id)}
                            prefetch={prefetch}
                          >
                            {course.title}
                          </Link>
                        </h3>
                        {!cardGrid &&
                          categories.map((category) => (
                            <span
                              className="course-card-category-inline"
                              key={category}
                            >
                              {category}
                            </span>
                          ))}
                        {!cardGrid && (
                          <CourseInstructor
                            instructorId={course.instructorId}
                          />
                        )}
                        <div className="catalog-course-meta">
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
                          {course.language && (
                            <span className="catalog-course-language">
                              <Globe2 size={13} aria-hidden="true" />
                              {(
                                {
                                  vi: "Tiếng Việt",
                                  en: "Tiếng Anh",
                                  "vi-VN": "Tiếng Việt",
                                  "en-US": "Tiếng Anh",
                                } as Record<string, string>
                              )[course.language] ?? course.language}
                            </span>
                          )}
                        </div>
                        <p>
                          {course.subtitle ||
                            course.description.replace(/<[^>]*>/g, " ")}
                        </p>
                        {!dashboardGrid && Boolean(course.tags?.length) && (
                          <div className="catalog-course-tags">
                            {course.tags?.slice(0, 3).map((tag) => (
                              <span key={tag}>{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="course-card-footer">
                        {guest ? (
                          <Link
                            className="course-instructor-link"
                            href={`${paths.login}?next=${encodeURIComponent(paths.userProfile(course.instructorId))}`}
                            prefetch={false}
                            aria-label={`Đăng nhập để xem giảng viên khóa ${course.title}`}
                          >
                            <UserRound size={16} aria-hidden="true" />
                            <span className="course-instructor-copy">
                              <span>Xem giảng viên</span>
                            </span>
                          </Link>
                        ) : (
                          cardGrid && (
                            <CourseInstructor
                              instructorId={course.instructorId}
                            />
                          )
                        )}
                        <Link
                          className="catalog-course-link"
                          prefetch={prefetch}
                          href={courseHref(course.id)}
                        >
                          Xem chi tiết{" "}
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </li>
                );
              })}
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
