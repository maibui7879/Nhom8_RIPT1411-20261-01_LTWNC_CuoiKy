"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Dropdown } from "@/components/shared/dropdown";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { paths } from "@/route/paths";

const orders = [
  { value: "createdAt:desc", label: "Mới tạo nhất" },
  { value: "createdAt:asc", label: "Cũ nhất" },
  { value: "title:asc", label: "Tên A–Z" },
  { value: "title:desc", label: "Tên Z–A" },
] as const;

export function InstructorCourseFilters({
  search,
  order,
}: {
  search: string;
  order: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState({ value: search, source: search });
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composing = useRef(false);
  if (draft.source !== search) {
    setDraft({
      source: search,
      value: draft.value === draft.source ? search : draft.value,
    });
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function navigate(value: string, nextOrder: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const query = new URLSearchParams(params.toString());
    const term = value.trim();
    if (term) query.set("search", term);
    else query.delete("search");
    query.set("order", nextOrder);
    query.delete("page");
    if (
      (params.get("search") ?? "") === term &&
      order === nextOrder &&
      !params.has("page")
    )
      return;
    startTransition(() =>
      router.replace(`${paths.instructorCourses}?${query}`, { scroll: false }),
    );
  }
  function schedule(value: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(value, order), 350);
  }

  return (
    <form
      className="instructor-list-filters instructor-live-filters"
      role="search"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        navigate(draft.value, order);
      }}
    >
      <div className="course-list-search">
        <Search size={17} aria-hidden="true" />
        <label htmlFor="instructor-search" className="sr-only">
          Tìm khóa học của bạn
        </label>
        <input
          id="instructor-search"
          name="course-search"
          type="search"
          autoComplete="off"
          maxLength={200}
          value={draft.value}
          placeholder="Tìm tên hoặc nội dung khóa học"
          onChange={(event) => {
            const value = event.target.value;
            setDraft((previous) => ({ ...previous, value }));
            if (!composing.current) schedule(value);
          }}
          onCompositionStart={() => {
            composing.current = true;
            if (timer.current) clearTimeout(timer.current);
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            schedule(event.currentTarget.value);
          }}
        />
      </div>
      <div className="instructor-live-sort">
        <Dropdown
          value={order}
          options={orders}
          ariaLabel="Sắp xếp khóa học"
          onChange={(value) => navigate(draft.value, value)}
        />
      </div>
      {pending && (
        <div className="instructor-filter-loading">
          <LoadingSpinner inline label="Đang tải…" />
        </div>
      )}
    </form>
  );
}
