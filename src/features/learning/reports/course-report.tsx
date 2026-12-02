"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import type { Course } from "@/lib/types";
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
  course: Course;
  now: string;
}) {
  const [range, setRange] = useState(() => dateRangeFor(30, now));
  const client = useQueryClient();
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
  const weak = useQuery({
    queryKey: [...key, "weak-skills"],
    queryFn: ({ signal }) =>
      learningService.getInstructorWeakSkills(course.id, reportSignal(signal)),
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
  const quizRefs = (analytics.data?.quizScores ?? []).map(
    ({ quizId, assessmentVersion }) => ({ quizId, assessmentVersion }),
  );
  const quizNames = useQuery({
    queryKey: [...key, "quiz-names", quizRefs],
    queryFn: ({ signal }) => reportsApi.quizNames(course.id, quizRefs, signal),
    enabled: quizRefs.length > 0,
  });
  const fetching =
    statistics.isFetching || weak.isFetching || analytics.isFetching;
  const refresh = () => {
    void client.invalidateQueries({ queryKey: key });
  };
  return (
    <div className="learning-reports-body">
      <header className="learning-reports-course-heading">
        <h2>{course.title}</h2>
        <button type="button" onClick={refresh} disabled={fetching}>
          <RefreshCw size={15} aria-hidden="true" />
          {fetching ? "Đang cập nhật…" : "Làm mới báo cáo"}
        </button>
      </header>
      <ReportFilters range={range} onChange={setRange} now={now} />
      {statistics.isPending ? (
        <ReportLoading />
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
            <h3>Học viên trong báo cáo</h3>
            <strong>
              {reportNumber(statistics.data.enrolledCount)}{" "}
              <small>học viên</small>
            </strong>
            <p>Toàn bộ học viên được ghi nhận trong khóa học.</p>
          </article>
          <article>
            <h3>Tỷ lệ hoàn thành khóa</h3>
            <strong>
              {reportPercent(statistics.data.completionRatePercent)}
            </strong>
            <p>
              {reportNumber(statistics.data.completedCount)} học viên đủ điều
              kiện hoàn thành
            </p>
            <p>
              Tiến độ bài học trung bình:{" "}
              <b>{reportPercent(statistics.data.averageProgressPercent)}</b>
            </p>
          </article>
        </section>
      )}
      {analytics.isPending ? (
        <ReportLoading label="Đang tổng hợp biểu đồ học tập…" />
      ) : analytics.isError ? (
        <ReportError
          error={analytics.error}
          retry={() => void analytics.refetch()}
        />
      ) : (
        <>
          <div className="learning-reports-chart-grid">
            <LessonTrend data={analytics.data} range={range} />
            <ProgressDistribution data={analytics.data} />
          </div>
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
      <LearnerTable
        viewerId={viewerId}
        courseId={course.id}
        courseTitle={course.title}
      />
    </div>
  );
}
