"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  List,
  LockKeyhole,
  PlayCircle,
  ClipboardCheck,
  Pencil,
  PanelRightOpen,
  X,
} from "lucide-react";
import { CourseContent, safeMediaUrl } from "./course-content";
import { CoursePatchNotices } from "./course-patch-notices";
import { CourseDiscussions } from "./course-discussions";
import { DetailModal } from "@/components/modals/detail-modal";
import { learningService } from "@/services/learning.service";
import { paths } from "@/route/paths";
import type {
  ChapterAccessReason,
  CourseProgress,
  LearningItem,
  LearningResume,
  LessonProgress,
} from "@/features/courses/learning-types";
import { ApiClientError } from "@/lib/api-client";
import type { SectionEndQuizRef } from "@/lib/contracts/course";

const QuizPlayer = dynamic(
  () =>
    import("@/features/quiz/quiz-player").then((module) => module.QuizPlayer),
  { loading: () => <p role="status">Đang mở Quiz…</p> },
);

interface ChapterTree {
  id: string;
  title: string;
  locked: boolean;
  completed: boolean;
  lockReason?: ChapterAccessReason | null;
  endSectionQuiz?: SectionEndQuizRef | null;
  lessons: {
    id: string;
    title: string;
    items: {
      id: string;
      title: string;
      type: LearningItem["type"];
      required: boolean;
    }[];
  }[];
}
const icons = { VIDEO: PlayCircle, READING: FileText, QUIZ: ClipboardCheck };

export function CoursePlayer({
  courseId,
  courseInstructorId,
  title,
  chapters,
  progress,
  selected,
  lessonProgress,
  resume,
  locked,
  instructor = false,
}: {
  courseId: string;
  courseInstructorId: string;
  title: string;
  chapters: ChapterTree[];
  progress: CourseProgress | null;
  selected: {
    item: LearningItem;
    lessonTitle: string;
    chapterTitle: string;
  } | null;
  lessonProgress: LessonProgress | null;
  resume: LearningResume | null;
  locked: boolean;
  instructor?: boolean;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const curriculum = useRef<HTMLElement>(null);
  const curriculumTrigger = useRef<HTMLButtonElement>(null);
  const curriculumTitle = useId();
  useEffect(() => {
    if (!menu) return;
    const panel = curriculum.current;
    const trigger = curriculumTrigger.current;
    const media = window.matchMedia("(max-width: 767px)");
    if (!panel || !media.matches) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background = [
      document.querySelector(".course-learning-header"),
      document.getElementById("learning-content"),
    ].filter((node): node is HTMLElement => node instanceof HTMLElement);
    const previousInert = background.map((node) => node.inert);
    background.forEach((node) => {
      node.inert = true;
    });
    panel
      .querySelector<HTMLButtonElement>(".learning-curriculum-close")
      ?.focus();
    const close = () => setMenu(false);
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key !== "Tab") return;
      const elements = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), summary, [tabindex="0"]',
        ),
      ).filter((node) => node.getClientRects().length > 0);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    panel.addEventListener("keydown", keydown);
    media.addEventListener("change", close);
    return () => {
      document.body.style.overflow = previousOverflow;
      background.forEach((node, index) => {
        node.inert = previousInert[index];
      });
      panel.removeEventListener("keydown", keydown);
      media.removeEventListener("change", close);
      trigger?.focus();
    };
  }, [menu]);
  const [discussionOpen, setDiscussionOpen] = useState(true);
  const discussionId = useId();
  const discussionTrigger = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeMessage, setResumeMessage] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const queuedSeek = useRef<number | null>(null);
  const saving = useRef(false);
  const revision = useRef(resume?.revision ?? 0);
  const item = selected?.item;
  const itemHref = (itemId: string) =>
    instructor
      ? paths.manageCourse(courseId, itemId)
      : paths.learn(courseId, itemId);
  const done = lessonProgress?.items.some(
    (row) => row.learningItemId === item?.id && row.status === "COMPLETED",
  );
  const available = chapters
    .filter((chapter) => !chapter.locked)
    .flatMap((chapter) => chapter.lessons.flatMap((lesson) => lesson.items));
  const index = available.findIndex((entry) => entry.id === item?.id);
  const currentLesson = chapters
    .flatMap((chapter) => chapter.lessons)
    .find((lesson) => lesson.id === item?.lessonId);
  const requiredItems =
    currentLesson?.items.filter((entry) => entry.required) ?? [];
  const missingItems = requiredItems.filter(
    (entry) =>
      !lessonProgress?.items.some(
        (row) => row.learningItemId === entry.id && row.status === "COMPLETED",
      ),
  );
  const singleVideo =
    currentLesson?.items.filter((entry) => entry.type === "VIDEO").length === 1;
  const lockMessages: Record<ChapterAccessReason, string> = {
    ENROLLMENT_REQUIRED: "Bạn cần nhập học để học chương này.",
    COURSE_NOT_PUBLISHED: "Khóa học chưa được xuất bản.",
    PREVIOUS_CHAPTER_NOT_COMPLETED:
      "Hoàn thành các bài học và điều kiện kiểm tra của chương trước để mở chương này.",
    PREREQUISITE_NOT_COMPLETED:
      "Bạn chưa hoàn thành điều kiện tiên quyết của chương này.",
  };
  async function complete(lesson = false) {
    if (!item || pending || instructor || !progress) return;
    setPending(true);
    setError(null);
    try {
      const body = {
        completed: true as const,
        contentVersion: progress.contentVersion,
      };
      if (lesson) await learningService.completeLesson(item.lessonId, body);
      else await learningService.completeItem(item.id, body);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError && cause.status === 409
          ? "Nội dung hoặc tiến độ đã thay đổi. Tải lại trang để cập nhật."
          : cause instanceof Error
            ? cause.message
            : "Không thể lưu tiến độ.",
      );
    } finally {
      setPending(false);
    }
  }
  async function savePosition() {
    if (!item || saving.current || instructor || !progress) return;
    saving.current = true;
    setResumeMessage(null);
    try {
      const saved = await learningService.saveResume(courseId, {
        lessonId: item.lessonId,
        learningItemId: item.id,
        contentVersion: progress.contentVersion,
        positionSeconds:
          item.type === "VIDEO"
            ? Math.min(
                item.durationSeconds,
                Math.max(0, Math.floor(video.current?.currentTime ?? 0)),
              )
            : null,
        expectedRevision: revision.current,
      });
      revision.current = saved.revision;
      setResumeMessage("Đã lưu vị trí học.");
    } catch (cause) {
      setResumeMessage(
        cause instanceof ApiClientError && cause.status === 409
          ? "Vị trí học đã thay đổi ở phiên khác. Tải lại trang trước khi lưu tiếp."
          : "Chưa lưu được vị trí học. Bạn có thể thử lại.",
      );
    } finally {
      saving.current = false;
    }
  }
  const source =
    item?.type === "VIDEO" ? safeMediaUrl(item.videoUrl) : undefined;
  function seekVideo(seconds: number) {
    const player = video.current;
    if (!player || !Number.isFinite(seconds) || seconds < 0) return;
    setError(null);
    if (player.readyState === 0) queuedSeek.current = seconds;
    else {
      if (Number.isFinite(player.duration) && seconds > player.duration) {
        setError("Mốc thời gian vượt quá thời lượng video đang xem.");
        return;
      }
      player.currentTime = seconds;
    }
    void player
      .play()
      .catch(() =>
        setError("Chưa phát được video. Bấm Play để tiếp tục tại mốc đã chọn."),
      );
  }
  return (
    <div className="course-learning-shell">
      <header className="course-learning-header">
        <Link
          className="course-learning-back"
          href={instructor ? paths.instructorCourses : paths.course(courseId)}
          aria-label={instructor ? "Khóa học của tôi" : "Thông tin khóa học"}
          title={instructor ? "Khóa học của tôi" : "Thông tin khóa học"}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </Link>
        <div className="course-learning-heading">
          <h1 title={title}>{title}</h1>
          {selected && (
            <p title={`${selected.chapterTitle} / ${selected.lessonTitle}`}>
              <BookOpen size={12} aria-hidden="true" />
              <span>
                {selected.chapterTitle} / {selected.lessonTitle}
              </span>
            </p>
          )}
        </div>
        {progress && !instructor && (
          <div className="course-header-progress">
            <div>
              <span>
                {progress.completedRequiredItems}/{progress.totalRequiredItems}{" "}
                nội dung bắt buộc
              </span>
              <strong>{progress.progressPercent}%</strong>
            </div>
            <progress
              aria-label="Tiến độ khóa học"
              value={progress.progressPercent}
              max={100}
            />
          </div>
        )}
        {instructor && (
          <Link className="course-edit-link" href={paths.editCourse(courseId)}>
            <Pencil size={16} aria-hidden="true" />
            Sửa khóa học
          </Link>
        )}
        <button
          type="button"
          className="course-curriculum-toggle"
          ref={curriculumTrigger}
          aria-haspopup="dialog"
          aria-expanded={menu}
          aria-controls="learning-curriculum"
          onClick={() => setMenu(!menu)}
        >
          <List size={18} aria-hidden="true" />
          Giáo trình
        </button>
      </header>
      <div className="course-learning-grid">
        {menu && (
          <button
            type="button"
            className="learning-curriculum-backdrop"
            aria-label="Đóng giáo trình"
            tabIndex={-1}
            onClick={() => setMenu(false)}
          />
        )}
        <aside
          ref={curriculum}
          role={menu ? "dialog" : undefined}
          aria-modal={menu ? true : undefined}
          aria-labelledby={curriculumTitle}
          id="learning-curriculum"
          className={`learning-curriculum ${menu ? "is-open" : ""}`}
        >
          <div className="learning-progress">
            <h2 id={curriculumTitle}>Nội dung khóa học</h2>
            <button
              type="button"
              className="learning-curriculum-close"
              aria-label="Đóng giáo trình"
              onClick={() => setMenu(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <CoursePatchNotices
            key={courseId}
            courseId={courseId}
            variant="sidebar"
          />
          <nav aria-label="Giáo trình khóa học">
            {chapters.map((chapter, i) => (
              <details
                key={chapter.id}
                open={
                  chapter.lessons.some((lesson) =>
                    lesson.items.some((entry) => entry.id === item?.id),
                  ) || undefined
                }
              >
                <summary>
                  {chapter.locked ? (
                    <LockKeyhole size={16} aria-hidden="true" />
                  ) : chapter.completed ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <BookOpen size={16} aria-hidden="true" />
                  )}
                  <span
                    className="learning-sidebar-title"
                    title={chapter.title}
                  >
                    <small className="learning-chapter-number">
                      Chương {i + 1}
                    </small>
                    {chapter.title.replace(
                      /^\s*Chương\s+\d+\s*[:.\-–]?\s*/i,
                      "",
                    )}
                  </span>
                  <ChevronRight
                    className="learning-chapter-chevron"
                    size={14}
                    aria-hidden="true"
                  />
                </summary>
                {chapter.locked ? (
                  <p className="learning-locked-note">
                    {chapter.lockReason
                      ? lockMessages[chapter.lockReason]
                      : "Chương chưa đủ điều kiện mở. Kiểm tra tiến độ học tập của khóa học."}
                  </p>
                ) : (
                  chapter.lessons.map((lesson) => (
                    <div key={lesson.id} className="learning-tree-lesson">
                      <h3 title={lesson.title}>
                        <span className="learning-sidebar-title">
                          {lesson.title}
                        </span>
                      </h3>
                      <ul>
                        {lesson.items.map((entry) => {
                          const Icon = icons[entry.type];
                          return (
                            <li key={entry.id}>
                              <Link
                                href={itemHref(entry.id)}
                                aria-current={
                                  entry.id === item?.id ? "page" : undefined
                                }
                                onClick={() => setMenu(false)}
                              >
                                <Icon size={16} aria-hidden="true" />
                                <span
                                  className="learning-sidebar-title"
                                  title={entry.title}
                                >
                                  {entry.title}
                                </span>
                                {lessonProgress?.items.some(
                                  (row) =>
                                    row.learningItemId === entry.id &&
                                    row.status === "COMPLETED",
                                ) && (
                                  <CheckCircle2
                                    size={15}
                                    aria-label="Đã hoàn thành"
                                  />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )}
                {!instructor && !chapter.locked && chapter.endSectionQuiz && (
                  <DetailModal
                    title="Quiz cuối chương"
                    dialogClassName="quiz-player-modal"
                    triggerClassName="course-action"
                    trigger={
                      <>
                        <ClipboardCheck size={16} aria-hidden="true" /> Quiz
                        cuối chương
                      </>
                    }
                  >
                    <QuizPlayer
                      quizId={chapter.endSectionQuiz.quizId}
                      assessmentVersion={
                        chapter.endSectionQuiz.assessmentVersion
                      }
                      onSubmitted={() => router.refresh()}
                    />
                  </DetailModal>
                )}
              </details>
            ))}
          </nav>
        </aside>
        <main className="learning-main" id="learning-content">
          {!selected ? (
            <div className="page-status">
              <h2>
                {locked ? "Nội dung chưa được mở" : "Chưa có nội dung để học"}
              </h2>
              <p>
                {locked
                  ? "Kiểm tra các điều kiện mở chương trong giáo trình."
                  : "Giảng viên chưa cung cấp nội dung có thể truy cập."}
              </p>
            </div>
          ) : (
            <>
              <div className="learning-item-topbar">
                <header className="learning-item-heading">
                  <p>
                    {selected.chapterTitle} / {selected.lessonTitle}
                  </p>
                  <h2>{item!.title}</h2>
                  <span>
                    {item!.required ? "Nội dung bắt buộc" : "Nội dung bổ sung"}
                  </span>
                </header>
                {!discussionOpen && (
                  <div className="learning-viewer-toolbar">
                    <button
                      ref={discussionTrigger}
                      type="button"
                      className="learning-discussion-toggle"
                      aria-expanded={discussionOpen}
                      aria-controls={discussionId}
                      onClick={() => setDiscussionOpen((open) => !open)}
                    >
                      <PanelRightOpen size={16} aria-hidden="true" />
                      Mở hỏi đáp
                    </button>
                  </div>
                )}
              </div>
              <div
                className={`learning-viewer-grid ${item!.type === "VIDEO" ? "has-video has-discussion" : item!.type === "READING" ? "has-reading has-discussion" : ""} ${discussionOpen ? "" : "discussion-closed"}`}
              >
                <div className="learning-viewer-content">
                  {item!.type === "VIDEO" ? (
                    <section
                      className="learning-video-section"
                      aria-label="Video bài học"
                    >
                      {source ? (
                        <video
                          key={item!.id}
                          ref={video}
                          controls
                          playsInline
                          preload="metadata"
                          src={source}
                          onLoadedMetadata={() => {
                            if (video.current && queuedSeek.current !== null) {
                              video.current.currentTime = Math.min(
                                queuedSeek.current,
                                video.current.duration || queuedSeek.current,
                              );
                              queuedSeek.current = null;
                              return;
                            }
                            if (
                              video.current &&
                              resume?.learningItemId === item!.id &&
                              resume.positionSeconds
                            )
                              video.current.currentTime = Math.min(
                                resume.positionSeconds,
                                video.current.duration ||
                                  resume.positionSeconds,
                              );
                          }}
                          onPause={() => void savePosition()}
                          onError={() =>
                            setError(
                              "Không phát được video từ URL này. Kiểm tra kết nối hoặc mở video trực tiếp.",
                            )
                          }
                        />
                      ) : (
                        <p role="alert">URL video không hợp lệ.</p>
                      )}
                      {source && (
                        <a
                          href={source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dashboard-text-link"
                        >
                          Mở video trực tiếp ↗
                        </a>
                      )}
                      {Boolean(item!.attachments?.length) && (
                        <div className="learning-attachments">
                          <h3>Tài liệu đính kèm</h3>
                          <ul>
                            {item!.attachments?.map((file, i) =>
                              safeMediaUrl(file.fileUrl) ? (
                                <li key={i}>
                                  <a
                                    href={safeMediaUrl(file.fileUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    {file.fileName} ↗
                                  </a>
                                </li>
                              ) : null,
                            )}
                          </ul>
                        </div>
                      )}
                    </section>
                  ) : item!.type === "READING" ? (
                    <section className="learning-reading">
                      <CourseContent
                        body={item!.body}
                        format={
                          item!.bodyFormat === "HTML" ? "HTML" : "MARKDOWN"
                        }
                      />
                    </section>
                  ) : instructor ? (
                    <section className="learning-quiz-notice">
                      <ClipboardCheck size={28} aria-hidden="true" />
                      <h3>Bài kiểm tra</h3>
                      <p>
                        Mở Quiz bằng tài khoản học viên đã ghi danh để làm bài.
                      </p>
                    </section>
                  ) : item?.type === "QUIZ" ? (
                    <QuizPlayer
                      key={item.id}
                      quizId={item.quizId}
                      assessmentVersion={item.assessmentVersion}
                      onSubmitted={() => router.refresh()}
                    />
                  ) : null}
                  {!instructor && (
                    <section
                      className="learning-completion"
                      aria-label="Tiến độ bài học"
                    >
                      <p role="status">
                        {lessonProgress?.status === "COMPLETED"
                          ? "Đã hoàn thành bài học"
                          : missingItems.length
                            ? `Còn ${missingItems.length}/${requiredItems.length} nội dung bắt buộc chưa hoàn thành trong bài học.`
                            : "Các nội dung bắt buộc đã hoàn thành. Xác nhận hoàn thành bài học để cập nhật tiến độ."}
                      </p>
                      {missingItems.length > 0 &&
                        missingItems[0].id !== item!.id && (
                          <Link href={itemHref(missingItems[0].id)}>
                            Đến nội dung chưa hoàn thành:{" "}
                            {missingItems[0].title}
                          </Link>
                        )}
                      <div className="learning-item-actions">
                        <button
                          type="button"
                          onClick={() => void savePosition()}
                        >
                          Lưu vị trí học
                        </button>
                        {item!.type !== "QUIZ" && (
                          <button
                            className="course-action"
                            type="button"
                            disabled={pending || done}
                            onClick={() => void complete()}
                          >
                            {done
                              ? "Đã hoàn thành nội dung"
                              : pending
                                ? "Đang lưu…"
                                : "Hoàn thành nội dung này"}
                          </button>
                        )}
                        {lessonProgress?.status !== "COMPLETED" && (
                          <button
                            type="button"
                            disabled={pending || missingItems.length > 0}
                            onClick={() => void complete(true)}
                          >
                            Xác nhận hoàn thành bài học
                          </button>
                        )}
                        {index >= 0 && index < available.length - 1 && (
                          <Link
                            className="learning-next-action"
                            href={itemHref(available[index + 1].id)}
                          >
                            Nội dung tiếp{" "}
                            <ChevronRight size={17} aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </section>
                  )}
                  {resumeMessage && (
                    <p role="status" className="learning-save-message">
                      {resumeMessage}
                    </p>
                  )}
                  {error && (
                    <div role="alert" className="auth-error">
                      <p>{error}</p>
                      <button type="button" onClick={() => router.refresh()}>
                        Tải lại dữ liệu
                      </button>
                    </div>
                  )}
                </div>
                <div
                  id={discussionId}
                  className="learning-discussions-panel"
                  hidden={!discussionOpen}
                >
                  <CourseDiscussions
                    key={item!.lessonId}
                    onClose={() => {
                      setDiscussionOpen(false);
                      requestAnimationFrame(() =>
                        discussionTrigger.current?.focus(),
                      );
                    }}
                    courseId={courseId}
                    courseInstructorId={courseInstructorId}
                    view={instructor ? "MANAGEMENT" : "LEARNING"}
                    lessonId={item!.lessonId}
                    title="Hỏi đáp bài học"
                    chapters={chapters}
                    moderator={instructor}
                    onSeek={
                      item!.type === "VIDEO" && source && singleVideo
                        ? seekVideo
                        : undefined
                    }
                    videoDuration={
                      item!.type === "VIDEO" && item!.durationSeconds > 0
                        ? item!.durationSeconds
                        : undefined
                    }
                  />
                </div>
              </div>
              <nav
                className="learning-item-pagination"
                aria-label="Chuyển nội dung"
              >
                {index > 0 ? (
                  <Link href={itemHref(available[index - 1].id)}>
                    <ChevronLeft size={17} aria-hidden="true" />
                    Nội dung trước
                  </Link>
                ) : (
                  <span />
                )}
                {index >= 0 && index < available.length - 1 ? (
                  <Link href={itemHref(available[index + 1].id)}>
                    Nội dung tiếp
                    <ChevronRight size={17} aria-hidden="true" />
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
