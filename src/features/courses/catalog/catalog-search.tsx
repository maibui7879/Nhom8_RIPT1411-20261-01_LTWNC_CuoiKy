"use client";

import { useEffect, useRef } from "react";
import {
  ChartNoAxesColumnIncreasing,
  ListFilter,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { categorySuggestions } from "@/components/courses/course-field-options";
import type { CourseQuery } from "@/lib/types";
import { catalogPageHref, getCatalogQuery } from "../catalog-query";
import "./catalog-search.css";

const quickCategories = categorySuggestions.filter((name) =>
  ["Lập trình", "Thiết kế", "Khoa học dữ liệu"].includes(name),
);

export function CatalogSearch({
  query,
  basePath,
  pending,
  onNavigate,
}: {
  query: CourseQuery;
  basePath: string;
  pending: boolean;
  onNavigate?: (href: string) => void;
}) {
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.closest("input, textarea, select")))
      )
        return;
      event.preventDefault();
      search.current?.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const categories =
    query.category && !quickCategories.includes(query.category)
      ? [...quickCategories, query.category]
      : quickCategories;
  const availableCategories =
    query.category && !categorySuggestions.includes(query.category)
      ? [...categorySuggestions, query.category]
      : categorySuggestions;

  return (
    <form
      className="catalog-compact-search"
      id="course-catalog-search"
      action={basePath}
      method="get"
      role="search"
      onSubmit={
        onNavigate
          ? (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const categoryInput = String(
                form.get("categoryInput") ?? "",
              ).trim();
              const next = getCatalogQuery({
                ...Object.fromEntries(
                  ["search", "level", "category", "order"].map((name) => [
                    name,
                    String(form.get(name) ?? ""),
                  ]),
                ),
                category: categoryInput || String(form.get("category") ?? ""),
              });
              onNavigate(catalogPageHref(basePath, next, 1));
            }
          : undefined
      }
    >
      <div className="catalog-compact-search-line">
        <Search size={20} aria-hidden="true" />
        <label className="sr-only" htmlFor="course-search">
          Tìm khóa học
        </label>
        <input
          ref={search}
          id="course-search"
          type="search"
          name="search"
          defaultValue={query.search ?? ""}
          placeholder="Tìm kiếm theo tên hoặc nội dung khóa học…"
          maxLength={200}
          aria-keyshortcuts="/"
        />
        <kbd aria-hidden="true">/</kbd>
        <button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? (
            <RefreshCw
              size={16}
              className="catalog-pending-icon"
              aria-hidden="true"
            />
          ) : (
            <SlidersHorizontal size={16} aria-hidden="true" />
          )}
          {pending ? "Đang tìm…" : "Tìm lọc"}
        </button>
      </div>
      <label className="catalog-category-input">
        <span>Danh mục</span>
        <input
          name="categoryInput"
          list="catalog-category-options"
          defaultValue={query.category ?? ""}
          placeholder="Nhập hoặc chọn danh mục"
          maxLength={100}
          onChange={(event) => {
            event.currentTarget.form
              ?.querySelectorAll<HTMLInputElement>('input[name="category"]')
              .forEach((radio) => {
                radio.checked = false;
              });
          }}
        />
        <datalist id="catalog-category-options">
          {availableCategories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </label>
      <fieldset className="catalog-compact-categories">
        <legend className="sr-only">Chuyên ngành</legend>
        {["", ...categories].map((category) => (
          <label key={category}>
            <input
              type="radio"
              name="category"
              value={category}
              defaultChecked={(query.category ?? "") === category}
              onChange={(event) => {
                const input =
                  event.currentTarget.form?.elements.namedItem("categoryInput");
                if (input instanceof HTMLInputElement) input.value = "";
                event.currentTarget.form?.requestSubmit();
              }}
              className="sr-only"
            />
            <span>{category || "Tất cả chuyên ngành"}</span>
          </label>
        ))}
      </fieldset>
      <div className="catalog-compact-filters">
        <label>
          <ListFilter size={16} aria-hidden="true" />
          <span>Sắp xếp:</span>
          <select
            name="order"
            aria-label="Sắp xếp khóa học"
            defaultValue={`${query.sort ?? "createdAt"}:${query.direction ?? "desc"}`}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          >
            <option value="createdAt:desc">Mới nhất</option>
            <option value="createdAt:asc">Cũ nhất</option>
            <option value="title:asc">Tên A–Z</option>
            <option value="title:desc">Tên Z–A</option>
          </select>
        </label>
        <label>
          <ChartNoAxesColumnIncreasing size={16} aria-hidden="true" />
          <span>Cấp độ:</span>
          <select
            name="level"
            aria-label="Cấp độ khóa học"
            defaultValue={query.level ?? ""}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          >
            <option value="">Tất cả cấp độ</option>
            <option value="BEGINNER">Cơ bản</option>
            <option value="INTERMEDIATE">Trung cấp</option>
            <option value="ADVANCED">Nâng cao</option>
            <option value="ALL_LEVELS">Dành cho mọi cấp độ</option>
          </select>
        </label>
      </div>
    </form>
  );
}
