"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "@/components/shared/toast";
import type { LearningDashboardData } from "@/lib/contracts/learning";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { ProgressCourses } from "./progress-courses";
import { ProgressDetail } from "./progress-detail";
import { ProgressChapters } from "./progress-chapters";
import { progressHref, readProgressQuery } from "./progress-query";
import { readProgressDashboard } from "./progress-data";
import "./progress.css";

type Props = { viewerId: string; initialData: LearningDashboardData };

export function ProgressWorkspace(props: Props) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 60_000,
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

function Workspace({ viewerId, initialData }: Props) {
  const search = useSearchParams();
  const query = readProgressQuery(
    Object.fromEntries(
      ["q", "status", "courseId"].map((key) => {
        const values = search.getAll(key);
        return [key, values.length > 1 ? values : values[0]];
      }),
    ),
  );
  const client = useQueryClient();
  const dashboard = useQuery({
    queryKey: ["personal-progress", viewerId, "dashboard"],
    queryFn: ({ signal }) => readProgressDashboard(viewerId, signal),
    initialData,
    refetchOnMount: false,
  });
  const data = dashboard.data;
  const courses = data.courses
    .filter(
      (course) =>
        (query.status === "ALL" || course.status === query.status) &&
        course.title
          .toLocaleLowerCase("vi-VN")
          .includes(query.q.toLocaleLowerCase("vi-VN")),
    )
    .sort(
      (a, b) =>
        Number(a.status === "COMPLETED") - Number(b.status === "COMPLETED"),
    );
  const selected =
    courses.find((course) => course.courseId === query.courseId) ??
    (query.courseId ? undefined : courses[0]);
  const completed = data.courses.filter(
    (course) => course.status === "COMPLETED",
  ).length;
  const needsReview = data.courses.filter(
    (course) => course.status === "OUTDATED" || course.status === "RESET",
  ).length;
  const rejected =
    dashboard.error instanceof ApiClientError &&
    [401, 403].includes(dashboard.error.status);

  function navigate(next: Parameters<typeof progressHref>[0]) {
    window.history.pushState(null, "", progressHref(next));
    if (next.courseId)
      requestAnimationFrame(() =>
        document
          .getElementById("course-progress")
          ?.scrollIntoView({ block: "start" }),
      );
  }
  async function refresh() {
    const result = await dashboard.refetch();
    if (!result.isSuccess) {
      toast.error("Chưa cập nhật được tiến độ. Dữ liệu đã tải vẫn được giữ.");
      return;
    }
    try {
      await client.refetchQueries(
        {
          queryKey: ["personal-progress", viewerId, "chapters"],
          type: "active",
        },
        { throwOnError: true },
      );
      toast.success("Đã làm mới tiến độ học tập.");
    } catch {
      toast.error(
        "Tiến độ đã cập nhật, nhưng chưa tải lại được thông tin chương.",
      );
    }
  }
  return (
    <div className="personal-progress">
      <header className="personal-progress-heading">
        <div>
          <Link href={paths.dashboard}>Về tổng quan</Link>
          <h1>Tiến độ học tập</h1>
        </div>
        <button
          type="button"
          className="learning-dashboard-refresh"
          onClick={() => void refresh()}
          disabled={dashboard.isFetching}
          aria-label={
            dashboard.isFetching ? "Đang cập nhật tiến độ" : "Làm mới tiến độ"
          }
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
            className={
              dashboard.isFetching ? "personal-progress-spinning" : undefined
            }
          />
          {dashboard.isFetching ? "Đang cập nhật…" : "Làm mới tiến độ"}
        </button>
      </header>
      {dashboard.isFetching && (
        <p role="status" className="personal-progress-feedback">
          Đang cập nhật dữ liệu. Bạn vẫn có thể tìm và lọc các khóa đã tải.
        </p>
      )}
      {dashboard.isError && (
        <section role="alert" className="personal-progress-feedback">
          {rejected ? (
            <>
              Phiên đăng nhập không còn hợp lệ.{" "}
              <Link href={`/login?next=${encodeURIComponent(paths.progress)}`}>
                Đăng nhập lại
              </Link>
            </>
          ) : (
            "Chưa cập nhật được tiến độ. Dữ liệu lần tải trước vẫn được giữ; vui lòng thử lại."
          )}
        </section>
      )}
      {!rejected && (
        <>
          <dl
            className="personal-progress-summary"
            aria-label="Tóm tắt tiến độ cá nhân"
          >
            <div>
              <dt>Khóa đã nhập học</dt>
              <dd>{data.courses.length}</dd>
            </div>
            <div>
              <dt>Đã hoàn thành</dt>
              <dd>{completed}</dd>
            </div>
            <div>
              <dt>Cần học lại</dt>
              <dd>{needsReview}</dd>
            </div>
          </dl>
          {!data.courses.length ? (
            <section className="personal-progress-empty">
              <h2>Bạn chưa nhập học khóa học nào</h2>
              <p>Tiến độ sẽ xuất hiện sau khi bạn nhập học và bắt đầu học.</p>
              <Link href={paths.courses}>Khám phá khóa học</Link>
            </section>
          ) : (
            <div className="personal-progress-columns">
              <ProgressCourses
                courses={courses}
                selectedId={selected?.courseId}
                query={query}
                onNavigate={navigate}
              />
              <div className="personal-progress-selected">
                {selected ? (
                  <>
                    <ProgressDetail course={selected} />
                    <ProgressChapters
                      viewerId={viewerId}
                      course={selected}
                      onRefresh={refresh}
                    />
                  </>
                ) : (
                  <section className="personal-progress-empty">
                    <h2>
                      {query.courseId
                        ? "Khóa học không có trong danh sách tiến độ đang xem"
                        : "Chưa có khóa học phù hợp"}
                    </h2>
                    <p>
                      Chọn một khóa trong danh sách hoặc đổi bộ lọc để xem tiến
                      độ.
                    </p>
                  </section>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
