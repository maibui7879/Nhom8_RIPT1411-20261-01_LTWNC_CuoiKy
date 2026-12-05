"use client";
import { useId, useState } from "react";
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
      <h3>Phân bố tiến độ bài học</h3>
      <p className="learning-reports-note">
        {reportNumber(data.enrolledCount)} học viên · tiến độ hiện tại toàn khóa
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
      <p className="learning-reports-note">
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
  const rows = lessonTrendBars(data, range);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(
    4,
    Math.ceil(Math.max(...rows.map((row) => row.count), 0) / 4) * 4,
  );
  const left = 45,
    top = 15,
    width = 640,
    height = 160;
  const step = width / Math.max(1, rows.length);
  const labelStep = Math.max(1, Math.ceil(rows.length / 6));
  return (
    <section
      className={
        embedded ? "learning-reports-activity-trend" : "learning-reports-panel"
      }
    >
      <h3>Bài học hoàn thành theo thời gian</h3>
      <p className="learning-reports-note">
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
              viewBox="0 0 710 220"
              role="img"
              aria-labelledby={`${id}-title ${id}-description`}
            >
              <title id={`${id}-title`}>Số bài hoàn thành theo thời gian</title>
              <desc id={`${id}-description`}>
                Tổng {total} lượt hoàn thành bài; bảng số liệu nằm ngay dưới
                biểu đồ.
              </desc>
              {[0, 1, 2, 3, 4].map((i) => {
                const y = top + height - (i * height) / 4;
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
                      {reportNumber((max * i) / 4)}
                    </text>
                  </g>
                );
              })}
              {rows.map((row, i) => {
                const h = (height * row.count) / max;
                return (
                  <g key={row.label}>
                    <rect
                      x={left + i * step + step * 0.18}
                      y={top + height - h}
                      width={step * 0.64}
                      height={h}
                      fill="#087e98"
                    >
                      <title>
                        {row.label}: {row.count} bài
                      </title>
                    </rect>
                    {(i % labelStep === 0 ||
                      (i === rows.length - 1 &&
                        rows.length % labelStep > 2)) && (
                      <text
                        x={left + i * step + step / 2}
                        y={top + height + 22}
                        textAnchor={
                          i === 0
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
