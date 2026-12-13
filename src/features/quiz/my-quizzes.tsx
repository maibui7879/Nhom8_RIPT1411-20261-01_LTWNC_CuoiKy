"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { AlertTriangle, ClipboardCheck, RefreshCw, Search } from "lucide-react";
import { CourseBreadcrumb } from "@/components/shared/course-breadcrumb";
import { DetailModal } from "@/components/modals/detail-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import {
  loadMyQuizzes,
  type QuizCard,
  type MyQuizData,
} from "./my-quizzes-data";
import { paths } from "@/route/paths";
import "./quiz-management.css";

const QuizPlayer = dynamic(
  () => import("./quiz-player").then((module) => module.QuizPlayer),
  {
    loading: () => <LoadingSpinner label="Đang mở Quiz…" />,
  },
);

const statusLabels = {
  NOT_STARTED: "Chưa làm",
  IN_PROGRESS: "Đang làm",
  PASSED: "Đạt yêu cầu",
  FAILED: "Chưa đạt",
  EXPIRED: "Hết giờ",
  PENDING: "Chờ kết quả",
  LOCKED: "Chưa mở",
};
type QuizStatus = keyof typeof statusLabels;

function quizStatus(row: QuizCard): QuizStatus {
  const attempt = row.bestAttempt ?? row.activeAttempt ?? row.latestAttempt;
  if (!attempt) return row.locked ? "LOCKED" : "NOT_STARTED";
  if (attempt.attemptStatus === "IN_PROGRESS") return "IN_PROGRESS";
  if (attempt.gradingStatus === "GRADED")
    return attempt.passed ? "PASSED" : "FAILED";
  return attempt.attemptStatus === "EXPIRED" ? "EXPIRED" : "PENDING";
}

export function MyQuizzes({ initial }: { initial: MyQuizData | null }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<QuizStatus | "">("");

  function reload() {
    setLoading(true);
    setError(null);
    setRefresh((value) => value + 1);
  }

  useEffect(() => {
    if (initial && !refresh) return;
    let active = true;
    loadMyQuizzes()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((cause) => {
        if (active) {
          setData(null);
          setError(
            cause instanceof Error
              ? cause.message
              : "Không tải được bài kiểm tra.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh, initial]);

  const results =
    data?.rows.filter(
      (row) =>
        (!courseId || row.course.id === courseId) &&
        (!status || quizStatus(row) === status) &&
        row.quiz.title
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi")),
    ) ?? [];

  return (
    <main className="quiz-management my-quizzes-page">
      <header className="quiz-management-heading">
        <h1>Bài kiểm tra của tôi</h1>
        <button
          type="button"
          className="instructor-secondary-action"
          disabled={loading}
          onClick={reload}
        >
          <RefreshCw size={16} aria-hidden="true" /> Làm mới
        </button>
      </header>
      <section
        className="quiz-list-panel"
        aria-label="Bài kiểm tra trong khóa đã tham gia"
        aria-busy={loading}
      >
        <div className="my-quizzes-filters">
          <label className="quiz-field my-quizzes-search">
            <span className="sr-only">Tìm kiếm bài kiểm tra</span>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Tìm kiếm bài kiểm tra…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="quiz-field">
            <span className="sr-only">Lọc theo khóa học</span>
            <select
              value={courseId}
              disabled={loading}
              onChange={(event) => setCourseId(event.target.value)}
            >
              <option value="">Tất cả khóa học</option>
              {data?.courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>
          <label className="quiz-field">
            <span className="sr-only">Lọc theo trạng thái Quiz</span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as QuizStatus | "")
              }
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {loading ? (
          <LoadingSpinner label="Đang tải Quiz từ các khóa đã tham gia…" />
        ) : error ? (
          <p className="quiz-form-error" role="alert">
            {error}
          </p>
        ) : (
          <>
            {!!data?.warnings.length && (
              <div className="quiz-revision-notice" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <ul>
                  {data.warnings.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            )}
            {results.length === 0 ? (
              <p role="status">
                {data?.rows.length
                  ? "Không tìm thấy bài kiểm tra phù hợp."
                  : data?.warnings.length
                    ? "Chưa tải được bài kiểm tra. Kiểm tra thông báo phía trên và thử làm mới."
                    : "Chưa có bài kiểm tra trong các khóa đã tham gia."}
              </p>
            ) : (
              <ul className="my-quizzes-list">
                {results.map((row) => {
                  const state = quizStatus(row);
                  const best = row.bestAttempt;
                  const displayAttempt = best ?? row.latestAttempt;
                  const actions = row.activeAttempt
                    ? [
                        { label: "Tiếp tục làm", attempt: row.activeAttempt },
                        ...(best
                          ? [{ label: "Xem kết quả", attempt: best }]
                          : []),
                      ]
                    : [
                        {
                          label: displayAttempt ? "Xem kết quả" : "Làm bài",
                          attempt: displayAttempt,
                        },
                      ];
                  const learningHref = row.lesson?.href ?? row.chapter.href;
                  return (
                    <li key={`${row.course.id}:${row.quiz.id}`}>
                      <article
                        className={`my-quiz-card is-${state.toLowerCase()}`}
                      >
                        <header>
                          <h2>
                            <ClipboardCheck size={20} aria-hidden="true" />
                            {row.quiz.title}
                          </h2>
                          <span className="my-quiz-status">
                            {statusLabels[state]}
                          </span>
                        </header>
                        <CourseBreadcrumb
                          course={{
                            title: row.course.title,
                            href: paths.course(row.course.id),
                          }}
                          chapter={row.chapter}
                          lesson={row.lesson}
                        />
                        {row.locked &&
                          (!displayAttempt || row.activeAttempt) && (
                            <p className="my-quiz-locked">
                              Chương chưa được mở theo tiến độ học tập.
                            </p>
                          )}
                        <footer>
                          <p>
                            Điểm cao nhất:{" "}
                            <strong>
                              {best &&
                              best.score !== null &&
                              best.maxScore !== null
                                ? `${best.score.toLocaleString("vi-VN")} / ${best.maxScore.toLocaleString("vi-VN")}`
                                : "—"}
                            </strong>
                          </p>
                          <div className="my-quiz-actions">
                            {actions.map((action, index) =>
                              row.locked &&
                              (!action.attempt ||
                                action.attempt.attemptStatus ===
                                  "IN_PROGRESS") ? (
                                <button
                                  key={action.label}
                                  type="button"
                                  className="course-action"
                                  disabled
                                >
                                  Chưa mở
                                </button>
                              ) : (
                                <DetailModal
                                  key={action.label}
                                  title={row.quiz.title}
                                  dialogClassName="quiz-player-modal"
                                  triggerClassName={
                                    index === 0
                                      ? "course-action"
                                      : "instructor-secondary-action"
                                  }
                                  trigger={action.label}
                                  onClose={reload}
                                >
                                  {(close) => (
                                    <QuizPlayer
                                      quizId={row.quiz.id}
                                      assessmentVersion={row.assessmentVersion}
                                      initialAttemptId={
                                        action.attempt?.attemptId
                                      }
                                      onReturnToLesson={() => {
                                        close();
                                        router.push(learningHref);
                                      }}
                                    />
                                  )}
                                </DetailModal>
                              ),
                            )}
                          </div>
                        </footer>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>
    </main>
  );
}
