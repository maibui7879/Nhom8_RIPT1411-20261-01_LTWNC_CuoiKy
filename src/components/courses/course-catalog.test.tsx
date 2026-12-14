import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CatalogView } from "./course-catalog";
import type { Course } from "@/lib/types";
afterEach(cleanup);
const course: Course = {
  id: "c1",
  instructorId: "i1",
  title: "Course title",
  description: "Course description",
  thumbnailUrl: null,
  status: "PUBLISHED",
  moderationStatus: "ACTIVE",
  version: 1,
  contentVersion: 1,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};
it("keeps the public course accessible and routes guests to login for the instructor profile", () => {
  render(
    <CatalogView
      courses={{ items: [course], total: 1, page: 1, limit: 6 }}
      query={{}}
      basePath="/courses"
      courseHref={(id) => `/courses/${id}`}
    />,
  );
  expect(
    screen.getByRole("link", { name: /Đăng nhập để xem giảng viên/ }),
  ).toHaveAttribute("href", "/login?next=%2Fdashboard%2Fusers%2Fi1");
  expect(screen.getByRole("link", { name: /Xem chi tiết/ })).toHaveAttribute(
    "href",
    "/courses/c1",
  );
  expect(screen.queryByText(/Đang tải thông tin/)).not.toBeInTheDocument();
});

it("renders real data without invented ratings, price or duration", () => {
  render(
    <CatalogView
      courses={{ items: [course], total: 1, page: 1, limit: 6 }}
      query={{}}
      basePath="/dashboard"
    />,
  );
  expect(
    screen.getByRole("heading", { name: course.title }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^Course title\s/ })).toHaveAttribute(
    "href",
    "/dashboard/courses/c1",
  );
  expect(screen.getByText(course.description)).toBeInTheDocument();
  expect(
    screen.queryByText(/rating|đánh giá|giờ|miễn phí/i),
  ).not.toBeInTheDocument();
});

it("renders horizontal card categories below the title, not over the cover", () => {
  const horizontalCourse = {
    ...course,
    category: ["Mobile", "React Native"],
  };
  render(
    <CatalogView
      courses={{ items: [horizontalCourse], total: 1, page: 1, limit: 6 }}
      query={{}}
      basePath="/dashboard/courses"
    />,
  );

  const category = screen.getByText("Mobile");
  expect(category).toHaveClass("course-card-category-inline");
  expect(
    screen.getByRole("link", { name: "Course title - Xem khóa học" }),
  ).not.toContainElement(category);
});

it("offers filter recovery when no matching courses exist", () => {
  render(
    <CatalogView
      courses={{ items: [], total: 0, page: 1, limit: 6 }}
      query={{ level: "ADVANCED" }}
      basePath="/dashboard"
    />,
  );
  expect(
    screen.getByRole("heading", { name: "Không tìm thấy khóa học" }),
  ).toBeInTheDocument();
  const clearLinks = screen.getAllByRole("link", { name: "Xóa bộ lọc" });
  expect(clearLinks).toHaveLength(2);
  for (const link of clearLinks) {
    expect(link).toHaveAttribute("href", "/dashboard");
  }
});
it("keeps filters in search submissions and page links", () => {
  render(
    <CatalogView
      courses={{ items: [], total: 12, page: 1, limit: 6 }}
      query={{
        search: "React",
        category: "Web",
        level: "BEGINNER",
        sort: "title",
        direction: "asc",
      }}
      basePath="/dashboard"
    />,
  );
  expect(screen.getByRole("search")).toHaveAttribute("action", "/dashboard");
  expect(screen.getByRole("searchbox")).toHaveValue("React");
  const href = screen
    .getByRole("link", { name: /Trang sau/ })
    .getAttribute("href")!;
  expect(new URL(href, "http://local.test").searchParams.get("level")).toBe(
    "BEGINNER",
  );
});

it("resets the submitted category when navigation clears the filters", () => {
  const view = (query: { category?: string }) => (
    <CatalogView
      courses={{ items: [], total: 0, page: 1, limit: 6 }}
      query={query}
      basePath="/dashboard/courses"
    />
  );
  const { rerender } = render(view({ category: "Lập trình" }));
  const category = () =>
    new FormData(screen.getByRole("search") as HTMLFormElement).get("category");
  expect(category()).toBe("Lập trình");
  rerender(view({}));
  expect(category()).toBe("");
});
