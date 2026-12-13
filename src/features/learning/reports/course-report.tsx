"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ReportCourse } from "./reports.api";
import { learningService } from "@/services/learning.service";
import { reportSignal, reportsApi } from "./reports.api";
import {
  analyticsDateQuery,
  dateRangeFor,
  reportNumber,
  reportPercent,
} from "./reports.utils";
import { ReportError, ReportLoading } from "./report-states";
import { ReportFilters } from "./report-filters";
import { ProgressDistribution, LessonTrend, QuizScores } from "./report-charts";
import { WeakSkills } from "./weak-skills";
import { LearnerTable } from "./learner-table";

export function CourseReport({
  viewerId,
  course,
  now,
}: {
  viewerId: string;
  course: ReportCourse;
  now: string;
}) {
  const [range, setRange] = useState(() => dateRangeFor(30, now));
  const key = ["learning-reports", viewerId, course.id];
  const statistics = useQuery({
    queryKey: [...key, "statistics"],
    queryFn: ({ signal }) =>
      learningService.getInstructorStatistics(
        course.id,
        undefined,
        reportSignal(signal),
      ),
  });
  const analytics = useQuery({
    queryKey: [...key, "analytics", range],
    queryFn: ({ signal }) =>
      learningService.getInstructorAnalytics(
        course.id,
        analyticsDateQuery(range),
        reportSignal(signal),
      ),
  });
  // Leave bandwidth for the first learner page. Start the lower sections
  // shortly before they become visible, including on keyboard navigation.
  const secondary = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    if (nearby) return;
    const target = secondary.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNearby(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [nearby]);
  const weak = useQuery({
    enabled: nearby && !analytics.isPending,
    queryKey: [...key, "weak-skills"],
    queryFn: ({ signal }) =>
      learningService.getInstructorWeakSkills(course.id, reportSignal(signal)),
  });
  const quizRefs = (analytics.data?.quizScores ?? []).map(
    ({ quizId, assessmentVersion }) => ({ quizId, assessmentVersion }),
  );
  const quizNames = useQuery({
    queryKey: [...key, "quiz-names", quizRefs],
    queryFn: ({ signal }) => reportsApi.quizNames(course.id, quizRefs, signal),
    enabled: nearby && quizRefs.length > 0,
  });
  return (
    <div className="learning-reports-body">
      <h2 className="learning-reports-sr-only">
        Báo cáo khóa học {course.title}
      </h2>
      {statistics.isPending ? (
        <div className="learning-reports-statistics-placeholder">
          <ReportLoading />
        </div>
      ) : statistics.isError ? (
        <ReportError
          error={statistics.error}
          retry={() => void statistics.refetch()}
        />
      ) : (
        <section
          className="learning-reports-statistics"
          aria-label="Tổng quan toàn khóa"
        >
          <article>
            <h3>Học viên</h3>
            <strong>{reportNumber(statistics.data.enrolledCount)}</strong>
          </article>
          <article>
            <h3>Đã hoàn thành</h3>
            <div className="learning-reports-stat-value">
              <strong>{reportNumber(statistics.data.completedCount)}</strong>
              <span>
                {reportPercent(statistics.data.completionRatePercent)} học viên
              </span>
            </div>
          </article>
          <article>
            <h3>Tiến độ bài học trung bình</h3>
            <div className="learning-reports-stat-value">
              <strong>
                {reportPercent(statistics.data.averageProgressPercent)}
              </strong>
              {statistics.data.averageProgressPercent !== null && (
                <progress
                  value={statistics.data.averageProgressPercent}
                  max={100}
                  aria-label="Tiến độ bài học trung bình"
                />
              )}
            </div>
          </article>
        </section>
      )}
      <section className="learning-reports-panel learning-reports-activity">
        <header className="learning-reports-section-heading">
          <h3>Hoạt động học tập</h3>
          <ReportFilters range={range} onChange={setRange} now={now} />
        </header>
        <p className="learning-reports-sr-only">
          Ngày UTC · Khoảng ngày áp dụng cho biểu đồ; tiến độ và danh sách học
          viên tính toàn khóa.
        </p>
        {analytics.isPending ? (
          <ReportLoading label="Đang tổng hợp biểu đồ học tập…" />
        ) : analytics.isError ? (
          <ReportError
            error={analytics.error}
            retry={() => void analytics.refetch()}
          />
        ) : (
          <div className="learning-reports-chart-grid">
            <LessonTrend data={analytics.data} range={range} embedded />
            <ProgressDistribution data={analytics.data} embedded />
          </div>
        )}
      </section>
      <LearnerTable
        viewerId={viewerId}
        courseId={course.id}
        courseTitle={course.title}
        expectedCount={statistics.data?.enrolledCount}
      />
      <div ref={secondary} className="grid gap-4">
        {nearby && analytics.data && !analytics.isError && (
          <>
            <QuizScores
              key={`${course.id}:${range.from}:${range.to}`}
              data={analytics.data}
              quizNames={quizNames.data}
            />
            {quizNames.isError && (
              <ReportError
                error={quizNames.error}
                retry={() => void quizNames.refetch()}
              />
            )}
          </>
        )}
        <section className="learning-reports-panel">
          <h3>Kỹ năng cần cải thiện</h3>
          <p className="learning-reports-note">
            Tính trên học viên có đủ bằng chứng đánh giá; thiếu bằng chứng không
            được tính là kỹ năng yếu.
          </p>
          {weak.isPending ? (
            <ReportLoading />
          ) : weak.isError ? (
            <ReportError error={weak.error} retry={() => void weak.refetch()} />
          ) : (
            <WeakSkills data={weak.data} />
          )}
        </section>
      </div>
    </div>
  );
}
