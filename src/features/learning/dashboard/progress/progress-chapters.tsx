"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { LearningDashboardCourse } from "@/lib/contracts/learning";
import { readProgressChapters } from "./progress-data";
import { ProgressChapterList } from "./progress-detail";
import { paths } from "@/route/paths";

export function ProgressChapters({
  viewerId,
  course,
  onRefresh,
}: {
  viewerId: string;
  course: LearningDashboardCourse;
  onRefresh: () => Promise<void>;
}) {
  const query = useQuery({
    enabled: !course.chapterAccess,
    queryKey: [
      "personal-progress",
      viewerId,
      "chapters",
      course.courseId,
      course.enrollmentId,
      course.contentVersion,
      course.updatedAt,
    ],
    queryFn: ({ signal }) => readProgressChapters(course.courseId, signal),
  });
  const access = course.chapterAccess ?? query.data;
  if (!access && query.isPending)
    return (
      <section
        className="personal-progress-chapters"
        role="status"
        aria-busy="true"
      >
        <h3>Tiến độ chương</h3>
        <p>
          <RefreshCw
            size={15}
            aria-hidden="true"
            className="personal-progress-spinning"
          />{" "}
          Đang tải tiến độ từng chương…
        </p>
      </section>
    );
  if (!access || (!course.chapterAccess && query.isError))
    return (
      <section className="personal-progress-chapters" role="alert">
        <h3>Chưa tải được tiến độ chương</h3>
        {query.error instanceof ApiClientError &&
        [401, 403].includes(query.error.status) ? (
          <Link href={`/login?next=${encodeURIComponent(paths.progress)}`}>
            Đăng nhập lại để tiếp tục
          </Link>
        ) : (
          <>
            <p>Tiến độ tổng quan vẫn được hiển thị. Vui lòng thử lại.</p>
            <button type="button" onClick={() => void query.refetch()}>
              Thử lại tiến độ chương
            </button>
          </>
        )}
      </section>
    );
  if (
    access.courseId !== course.courseId ||
    access.contentVersion !== course.contentVersion ||
    access.chapters.some(
      (chapter) => chapter.contentVersion !== course.contentVersion,
    )
  ) {
    return (
      <section className="personal-progress-chapters" role="status">
        <h3>Tiến độ chương</h3>
        <p>
          Phiên bản nhập học đã thay đổi. Làm mới để xem tiến độ cùng phiên bản.
        </p>
        <button type="button" onClick={() => void onRefresh()}>
          Làm mới dữ liệu khóa học
        </button>
      </section>
    );
  }
  return (
    <div aria-busy={query.isFetching}>
      {query.isFetching && (
        <p role="status" className="personal-progress-feedback">
          Đang cập nhật tiến độ chương…
        </p>
      )}
      <ProgressChapterList access={access} />
    </div>
  );
}
