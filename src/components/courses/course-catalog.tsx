import Link from "next/link";
import {
  BookOpen,
  ArrowUpRight,
  Search,
  Globe2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { CourseCover } from "./course-cover";
import { courseService } from "@/services/course.service";
import { paths } from "@/route/paths";
import {
  catalogPageHref,
  getCatalogQuery,
  type CatalogSearchParams,
} from "@/features/courses/catalog-query";
import type { Course, CourseQuery, PageData } from "@/lib/types";
import { ApiClientError } from "@/lib/api-client";

export function CatalogView({
  courses,
  query,
  basePath,
  headingLevel = 2,
  title = "Khám phá khóa học",
  showSearch = true,
}: {
  courses: PageData<Course>;
  query: CourseQuery;
  basePath: string;
  headingLevel?: 1 | 2;
  title?: string;
  showSearch?: boolean;
}) {
  const pages = Math.max(1, Math.ceil(courses.total / courses.limit));
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const filtered = Boolean(query.search || query.category || query.level);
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
      {showSearch && (
        <form
          key={JSON.stringify(query)}
          action={basePath}
          method="get"
          className="catalog-toolbar"
          role="search"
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
          <button type="submit">Tìm kiếm</button>
        </form>
      )}
      <div className="catalog-results-bar">
        <p className="catalog-result-count" role="status">
          {courses.total}{" "}
          {query.search ? `kết quả cho “${query.search}”` : "khóa học"}
        </p>
        {courses.items.length > 0 && (
          <span className="catalog-visible-range">
            Hiển thị {start}–{end}
          </span>
        )}
        {filtered && (
          <Link href={basePath} className="catalog-clear">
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
            <Link href={catalogPageHref(basePath, query, 1)}>Về trang đầu</Link>
          ) : (
            filtered && <Link href={basePath}>Xóa bộ lọc</Link>
          )}
        </div>
      ) : (
        <ul className="course-card-grid">
          {courses.items.map((course) => (
            <li key={course.id}>
              <Link className="catalog-card" href={paths.course(course.id)}>
                <div className="course-card-cover-link">
                  <CourseCover src={course.thumbnailUrl} title={course.title} />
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
                {(Boolean(course.learningOutcomes?.length) ||
                  Boolean(course.targetAudience?.length) ||
                  Boolean(course.prerequisites?.length)) && (
                  <div className="catalog-course-decision">
                    {Boolean(course.learningOutcomes?.length) && (
                      <div>
                        <h4>Bạn sẽ học được</h4>
                        <ul>
                          {course.learningOutcomes
                            ?.slice(0, 2)
                            .map((outcome, index) => (
                              <li key={index}>{outcome}</li>
                            ))}
                        </ul>
                        {(course.learningOutcomes?.length ?? 0) > 2 && (
                          <p className="catalog-more-outcomes">
                            +{course.learningOutcomes!.length - 2} mục tiêu khác
                          </p>
                        )}
                      </div>
                    )}
                    <dl>
                      {Boolean(course.targetAudience?.length) && (
                        <div>
                          <dt>Dành cho</dt>
                          <dd>{course.targetAudience!.join(" · ")}</dd>
                        </div>
                      )}
                      {Boolean(course.prerequisites?.length) && (
                        <div>
                          <dt>Cần biết trước</dt>
                          <dd>{course.prerequisites!.join(" · ")}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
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
                    Xem khóa học <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="catalog-pagination" aria-label="Phân trang khóa học">
          {courses.page > 1 ? (
            <Link href={catalogPageHref(basePath, query, courses.page - 1)}>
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
                      href={catalogPageHref(basePath, query, page)}
                      aria-label={`Trang ${page}`}
                    >
                      {page}
                    </Link>
                  )}
                </span>
              ))}
          </div>
          {courses.page < pages ? (
            <Link href={catalogPageHref(basePath, query, courses.page + 1)}>
              Trang sau <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}

export async function CourseCatalog({
  searchParams,
  basePath,
  headingLevel,
}: {
  searchParams: Promise<CatalogSearchParams>;
  basePath: string;
  headingLevel?: 1 | 2;
}) {
  const query = getCatalogQuery(await searchParams);
  let courses: PageData<Course>;
  try {
    courses = await courseService.listCourses(query);
  } catch (error) {
    if (!(error instanceof ApiClientError) || error.status < 500) throw error;
    const Heading = headingLevel === 1 ? "h1" : "h2";
    return (
      <section
        id="catalog"
        className="catalog-section"
        aria-labelledby="catalog-title"
      >
        <div className="catalog-heading">
          <Heading id="catalog-title">Khám phá khóa học</Heading>
        </div>
        <div className="catalog-empty" role="alert">
          <h3>Không tải được danh sách khóa học</h3>
          <p>
            Máy chủ đang phản hồi chậm hoặc tạm thời không kết nối được. Tìm
            kiếm của bạn vẫn được giữ trong địa chỉ trang.
          </p>
          <a href={catalogPageHref(basePath, query, query.page ?? 1)}>
            Thử tải lại
          </a>
        </div>
      </section>
    );
  }
  return (
    <CatalogView
      courses={courses}
      query={query}
      basePath={basePath}
      headingLevel={headingLevel}
    />
  );
}
