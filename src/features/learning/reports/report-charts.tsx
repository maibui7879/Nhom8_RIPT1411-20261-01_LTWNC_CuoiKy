"use client";
import { useEffect, useId, useRef, useState } from "react";
import type {
  LearningAnalyticsData,
  LearningPercentBand,
} from "@/lib/contracts/learning";
import {
  lessonTrendBars,
  reportDay,
  reportNumber,
  reportPercent,
  shortId,
  type ReportDateRange,
} from "./reports.utils";
import { reportQuizKey } from "./reports.api";

function BandChart({
  bands,
  label,
}: {
  bands: LearningPercentBand[];
  label: string;
}) {
  const max = Math.max(1, ...bands.map((band) => band.count));
  return (
    <ul className="learning-reports-bands" aria-label={label}>
      {bands.map((band) => {
        const title = `${band.fromPercent}–${band.toPercent === 100 ? "100" : `<${band.toPercent}`}%`;
        return (
          <li key={`${band.fromPercent}:${band.toPercent}`}>
            <span>{title}</span>
            <progress
              value={band.count}
              max={max}
              aria-label={`${title}: ${band.count}`}
            />
            <strong>{reportNumber(band.count)}</strong>
          </li>
        );
      })}
    </ul>
  );
}

export function ProgressDistribution({
  data,
  embedded = false,
}: {
  data: LearningAnalyticsData;
  embedded?: boolean;
}) {
  return (
    <section
      className={
        embedded
          ? "learning-reports-activity-distribution"
          : "learning-reports-panel"
      }
    >
      <h3>{embedded ? "Phân bố tiến độ" : "Phân bố tiến độ bài học"}</h3>
      <p className="learning-reports-note">
        {embedded
          ? "Toàn khóa"
          : `${reportNumber(data.enrolledCount)} học viên · tiến độ hiện tại toàn khóa`}
      </p>
      {data.enrolledCount ? (
        <BandChart
          bands={data.lessonProgressDistribution}
          label="Số học viên theo phần trăm bài hoàn thành"
        />
      ) : (
        <p className="learning-reports-empty-inline">
          Chưa có học viên để thống kê tiến độ.
        </p>
      )}
      <p
        className={
          embedded ? "learning-reports-sr-only" : "learning-reports-note"
        }
      >
        100% bài học chưa đồng nghĩa đủ điều kiện hoàn thành khóa.
      </p>
    </section>
  );
}

export function LessonTrend({
  data,
  range,
  embedded = false,
}: {
  data: LearningAnalyticsData;
  range: ReportDateRange;
  embedded?: boolean;
}) {
  const id = useId();
  const container = useRef<HTMLElement>(null);
  const [chartWidth, setChartWidth] = useState(640);
  useEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) {
        setChartWidth(Math.max(260, Math.round(entry.contentRect.width)));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const rows = lessonTrendBars(data, range);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const peak = Math.max(0, ...rows.map((row) => row.count));
  const roughStep = Math.max(1, peak / 6);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const tickStep =
    ([1, 2, 5, 10].find((step) => step * magnitude >= roughStep) ?? 10) *
    magnitude;
  const intervals = Math.max(2, Math.floor(peak / tickStep) + 1);
  const max = intervals * tickStep;
  const chartHeight = embedded ? 184 : 220;
  const left = 34,
    top = 8,
    width = chartWidth - left - 12,
    height = chartHeight - top - 30;
  const xAt = (index: number) =>
    left + (rows.length > 1 ? (index * width) / (rows.length - 1) : width / 2);
  const yAt = (count: number) => top + height - (height * count) / max;
  const points = rows
    .map((row, index) => `${xAt(index)},${yAt(row.count)}`)
    .join(" ");
  const grouped = rows.some((row) => row.label.includes("–"));
  const labelCount = Math.min(
    5,
    rows.length,
    Math.max(2, Math.floor(width / (grouped ? 110 : 70)) + 1),
  );
  const labelIndexes = new Set(
    Array.from({ length: labelCount }, (_, index) =>
      labelCount > 1
        ? Math.round((index * (rows.length - 1)) / (labelCount - 1))
        : 0,
    ),
  );
  return (
    <section
      ref={container}
      className={
        embedded ? "learning-reports-activity-trend" : "learning-reports-panel"
      }
    >
      {embedded ? (
        <p className="learning-reports-axis-caption">Lượt hoàn thành</p>
      ) : (
        <h3>Bài học hoàn thành theo thời gian</h3>
      )}
      <p
        className={
          embedded ? "learning-reports-sr-only" : "learning-reports-note"
        }
      >
        {reportNumber(total)} lượt hoàn thành bài trong khoảng đã chọn · ngày
        UTC
        {rows.some((row) => row.label.includes("–"))
          ? " · gộp theo nhóm 7 ngày"
          : ""}
      </p>
      {!total ? (
        <p className="learning-reports-empty-inline">
          Chưa có bài hoàn thành trong khoảng này.
        </p>
      ) : (
        <>
          <div className="learning-reports-chart-scroll">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Số bài hoàn thành theo thời gian"
              aria-describedby={`${id}-description`}
            >
              <desc id={`${id}-description`}>
                Tổng {total} lượt hoàn thành bài; bảng số liệu nằm ngay dưới
                biểu đồ.
              </desc>
              {Array.from({ length: intervals + 1 }, (_, i) => {
                const y = top + height - (i * height) / intervals;
                return (
                  <g key={i}>
                    <line
                      x1={left}
                      x2={left + width}
                      y1={y}
                      y2={y}
                      stroke="#e6edf1"
                    />
                    <text x={left - 8} y={y + 4} textAnchor="end">
                      {reportNumber(tickStep * i)}
                    </text>
                  </g>
                );
              })}
              {rows.length > 1 && (
                <polyline
                  points={points}
                  fill="none"
                  stroke="#178f92"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {rows.map((row, i) => {
                return (
                  <g key={row.label}>
                    <circle
                      cx={xAt(i)}
                      cy={yAt(row.count)}
                      r={2.5}
                      fill="#178f92"
                    >
                      <title>
                        {row.label}: {row.count} bài
                      </title>
                    </circle>
                    {labelIndexes.has(i) && (
                      <text
                        x={xAt(i)}
                        y={top + height + 22}
                        textAnchor={
                          rows.length === 1
                            ? "middle"
                            : i === 0
                              ? "start"
                              : i === rows.length - 1
                                ? "end"
                                : "middle"
                        }
                      >
                        {row.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
          <details className="learning-reports-data">
            <summary>Xem bảng số liệu biểu đồ</summary>
            <div className="learning-reports-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ngày / khoảng ngày UTC</th>
                    <th className="numeric">Bài hoàn thành</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td>{row.label}</td>
                      <td className="numeric">{reportNumber(row.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

export function QuizScores({
  data,
  quizNames = {},
}: {
  data: LearningAnalyticsData;
  quizNames?: Record<string, string>;
}) {
  const selectId = useId();
  const [selection, setSelection] = useState("");
  const series =
    data.quizScores.find(
      (row) => `${row.quizId}:${row.assessmentVersion}` === selection,
    ) ?? data.quizScores[0];
  return (
    <section className="learning-reports-panel">
      <div className="learning-reports-section-heading">
        <h3>Kết quả quiz đã đồng bộ</h3>
        {series && (
          <label htmlFor={selectId}>
            Quiz / phiên bản
            <select
              id={selectId}
              value={`${series.quizId}:${series.assessmentVersion}`}
              onChange={(event) => setSelection(event.target.value)}
            >
              {data.quizScores.map((quiz) => (
                <option
                  value={`${quiz.quizId}:${quiz.assessmentVersion}`}
                  key={`${quiz.quizId}:${quiz.assessmentVersion}`}
                >
                  {quizNames[reportQuizKey(quiz)] ??
                    `Quiz ${shortId(quiz.quizId)}`}{" "}
                  · v{quiz.assessmentVersion}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!series ? (
        <p className="learning-reports-empty-inline">
          Chưa có lượt quiz được chấm và đồng bộ trong khoảng đã chọn.
        </p>
      ) : (
        <>
          <p className="learning-reports-note">
            {reportNumber(series.gradedAttempts)} lượt được chấm · thống kê tất
            cả lượt hợp lệ của phiên bản này, không phải điểm mastery.
          </p>
          <div className="learning-reports-quiz-grid">
            <div>
              <h4>Phân bố điểm các lượt làm</h4>
              <BandChart
                bands={series.scoreDistribution}
                label="Số lượt làm theo khoảng điểm"
              />
            </div>
            <div className="learning-reports-table-scroll">
              <table>
                <caption>Điểm trung bình các lượt theo ngày UTC</caption>
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th className="numeric">Lượt chấm</th>
                    <th className="numeric">Điểm TB</th>
                  </tr>
                </thead>
                <tbody>
                  {series.trend.map((row) => (
                    <tr key={row.day}>
                      <td title={row.day}>{reportDay(row.day)}</td>
                      <td className="numeric">
                        {reportNumber(row.gradedAttempts)}
                      </td>
                      <td className="numeric">
                        {reportPercent(row.averageScorePercent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
