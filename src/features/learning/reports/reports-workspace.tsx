"use client";
import { useEffect, useState } from "react";
import {
  keepPreviousData,
  HydrationBoundary,
  type DehydratedState,
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import type { ReportCourse } from "./reports.api";
import { reportsApi } from "./reports.api";
import { ReportError, ReportLoading } from "./report-states";
import { CourseReport } from "./course-report";
import { ReportCoursePicker } from "./report-course-picker";
import { ReportRefresh } from "./report-refresh";
import "./reports.css";

interface WorkspaceProps {
  initialState?: DehydratedState;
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
      <HydrationBoundary state={props.initialState}>
        <Workspace {...props} />
      </HydrationBoundary>
    </QueryClientProvider>
  );
}

function Workspace({ viewerId, initialCourseId, now }: WorkspaceProps) {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialCourseId ?? "");
  const [choice, setChoice] = useState<ReportCourse | null>(null);
  useEffect(() => {
    if (input.trim() === search) return;
    const timer = window.setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [input, search]);
  const courses = useQuery({
    queryKey: [
      "learning-reports",
      viewerId,
      "courses",
      "PUBLISHED",
      page,
      search,
    ],
    queryFn: ({ signal }) => reportsApi.courses(page, search, signal),
    placeholderData: keepPreviousData,
  });
  const inPage = courses.data?.items.find((course) => course.id === selectedId);
  const selected = useQuery({
    queryKey: ["learning-reports", viewerId, "course", selectedId],
    queryFn: ({ signal }) => reportsApi.course(selectedId, signal),
    enabled: !!selectedId && !choice && !inPage && !courses.isPending,
  });
  const selectedCourse = selectedId
    ? (inPage ?? choice ?? selected.data)
    : (choice ?? courses.data?.items.find((row) => row.status === "PUBLISHED"));
  const course =
    selectedCourse?.status === "PUBLISHED" ? selectedCourse : undefined;
  // Browsing/searching the picker must not switch the report being read.
  function pinCourse() {
    if (course && !choice) {
      setChoice(course);
      setSelectedId(course.id);
    }
  }
  return (
    <div className="learning-reports">
      <header className="learning-reports-heading">
        <h1>Báo cáo học tập</h1>
        <ReportCoursePicker
          course={course}
          data={courses.data}
          input={input}
          page={page}
          pending={courses.isFetching || input.trim() !== search}
          error={courses.isError ? courses.error : null}
          onSearch={(value) => {
            pinCourse();
            setInput(value);
          }}
          onPage={(next) => {
            pinCourse();
            setPage(next);
          }}
          onSelect={(next) => {
            if (next.status !== "PUBLISHED") return;
            setChoice(next);
            setSelectedId(next.id);
          }}
          retry={() => void courses.refetch()}
        />
        <ReportRefresh viewerId={viewerId} disabled={courses.isPending} />
      </header>
      {courses.isPending && (
        <ReportLoading label="Đang tải danh sách khóa học…" />
      )}
      {courses.isError && !course && (
        <ReportError
          error={courses.error}
          retry={() => void courses.refetch()}
        />
      )}
      {selectedId && !choice && !inPage && selected.isPending && (
        <ReportLoading label="Đang xác minh khóa học đã chọn…" />
      )}
      {selectedId && !choice && !inPage && selected.isError && (
        <ReportError
          error={selected.error}
          retry={() => void selected.refetch()}
        />
      )}
      {selectedCourse && !course && (
        <div className="learning-reports-empty" role="status">
          <h2>Khóa học chưa được duyệt</h2>
          <p>
            Chỉ các khóa học đã được duyệt mới có báo cáo. Chọn khóa học khác
            trong danh sách.
          </p>
        </div>
      )}
      {courses.data && !courses.data.items.length && !selectedId && !course && (
        <div className="learning-reports-empty">
          <h2>
            {search
              ? "Không tìm thấy khóa học đã được duyệt phù hợp"
              : "Bạn chưa có khóa học đã được duyệt"}
          </h2>
          <p>
            {search
              ? "Thử tên khác hoặc bỏ từ khóa tìm kiếm."
              : "Báo cáo sẽ xuất hiện khi khóa học được admin duyệt."}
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
