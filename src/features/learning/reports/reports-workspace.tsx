"use client";
import { useState, type FormEvent } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { reportsApi } from "./reports.api";
import { ReportError, ReportLoading } from "./report-states";
import { CourseReport } from "./course-report";
import "./reports.css";

interface WorkspaceProps {
  viewerId: string;
  initialCourseId?: string;
  now: string;
}

export function ReportsWorkspace(props: WorkspaceProps) {
  // Scoped to this authenticated page; no report cache shared between accounts.
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Workspace {...props} />
    </QueryClientProvider>
  );
}

function Workspace({ viewerId, initialCourseId, now }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialCourseId ?? "");
  const courses = useQuery({
    queryKey: ["learning-reports", viewerId, "courses", page, search],
    queryFn: ({ signal }) => reportsApi.courses(page, search, signal),
  });
  const inPage = courses.data?.items.find((course) => course.id === selectedId);
  const selected = useQuery({
    queryKey: ["learning-reports", viewerId, "course", selectedId],
    queryFn: ({ signal }) => reportsApi.course(selectedId, signal),
    enabled: !!selectedId && !inPage && !courses.isPending,
  });
  const course = selectedId
    ? (inPage ?? selected.data)
    : courses.data?.items[0];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(input.trim());
    setSelectedId("");
  };
  return (
    <div className="learning-reports">
      <header className="learning-reports-heading">
        <h1>Báo cáo học tập</h1>
      </header>
      <section
        className="learning-reports-picker"
        aria-label="Chọn khóa học báo cáo"
      >
        <form onSubmit={submit}>
          <label htmlFor="report-course-search">Tìm khóa học của bạn</label>
          <div>
            <input
              id="report-course-search"
              type="search"
              maxLength={200}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Tên khóa học…"
            />
            <button type="submit">
              <Search size={16} aria-hidden="true" />
              Tìm kiếm
            </button>
          </div>
        </form>
        <div className="learning-reports-course-select">
          <label htmlFor="report-course">Khóa học</label>
          <select
            id="report-course"
            value={course?.id ?? ""}
            onChange={(event) => setSelectedId(event.target.value)}
            disabled={!courses.data?.items.length && !course}
          >
            {!course && (
              <option value="">
                {courses.isPending ? "Đang tải khóa học…" : "Chọn khóa học"}
              </option>
            )}
            {course &&
              !courses.data?.items.some((row) => row.id === course.id) && (
                <option value={course.id}>{course.title}</option>
              )}
            {courses.data?.items.map((row) => (
              <option key={row.id} value={row.id}>
                {row.title}
              </option>
            ))}
          </select>
          {courses.data && courses.data.total > courses.data.limit && (
            <nav
              aria-label="Phân trang danh sách khóa học"
              className="learning-reports-pager"
            >
              <button
                type="button"
                aria-label="Trang khóa học trước"
                disabled={page <= 1 || courses.isFetching}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span>
                Trang {page}/
                {Math.max(
                  1,
                  Math.ceil(courses.data.total / courses.data.limit),
                )}
              </span>
              <button
                type="button"
                aria-label="Trang khóa học sau"
                disabled={
                  page * courses.data.limit >= courses.data.total ||
                  courses.isFetching
                }
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      </section>
      {courses.isPending && (
        <ReportLoading label="Đang tải danh sách khóa học…" />
      )}
      {courses.isError && (
        <ReportError
          error={courses.error}
          retry={() => void courses.refetch()}
        />
      )}
      {selectedId && !inPage && selected.isPending && (
        <ReportLoading label="Đang xác minh khóa học đã chọn…" />
      )}
      {selectedId && !inPage && selected.isError && (
        <ReportError
          error={selected.error}
          retry={() => void selected.refetch()}
        />
      )}
      {courses.data && !courses.data.items.length && !selectedId && (
        <div className="learning-reports-empty">
          <h2>
            {search
              ? "Không tìm thấy khóa học phù hợp"
              : "Bạn chưa có khóa học để xem báo cáo"}
          </h2>
          <p>
            {search
              ? "Thử tên khác hoặc bỏ từ khóa tìm kiếm."
              : "Báo cáo sẽ xuất hiện khi bạn có khóa học."}
          </p>
        </div>
      )}
      {course && (
        <CourseReport
          key={course.id}
          viewerId={viewerId}
          course={course}
          now={now}
        />
      )}
    </div>
  );
}
