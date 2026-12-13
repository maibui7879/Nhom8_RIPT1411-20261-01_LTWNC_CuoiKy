"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  GraduationCap,
  MessageSquare,
  Pencil,
  History,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { CourseContent, safeMediaUrl } from "./course-content";
import { CoursePatchNotices } from "./course-patch-notices";
import { CourseDiscussions } from "./course-discussions";
import { DetailDialog, DetailModal } from "@/components/modals/detail-modal";
import { useAlertModal } from "@/components/modals/alert-modal";
import { learningService } from "@/services/learning.service";
import { paths } from "@/route/paths";
import type {
  CourseProgress,
  LearningItem,
  LearningResume,
  LessonProgress,
} from "@/features/courses/learning-types";
import { ApiClientError } from "@/lib/api-client";
import type { SectionEndQuizRef } from "@/lib/contracts/course";

//dynamic import nằm ở đây
const QuizPlayer = dynamic(
  () =>
    import("@/features/quiz/quiz-player").then((module) => module.QuizPlayer),
  { loading: () => <p role="status">Đang mở Quiz…</p> },
);
//Một học viên đang xem video hoặc đọc bài chưa cần dùng giao diện làm Quiz. Nhóm tách phần đó thành gói JavaScript riêng để không bắt màn đọc bài tải toàn bộ mã Quiz ngay từ đầu

interface ChapterTree {
  id: string;
  title: string;
  locked: boolean;
  completed: boolean;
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
const completionStorageEvent = "lms:course-completion-storage";

function subscribeToCompletionStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(completionStorageEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(completionStorageEvent, onChange);
  };
}

export function CoursePlayer({
  courseId,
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
  /** Kept for compatibility with course pages that pass instructor context. */
  courseInstructorId?: string;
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
  const { alert } = useAlertModal();
  const certificateUnavailable = progress?.certificateEnabled === false;
  const quizEnrollment = progress?.enrolledAt
    ? { id: progress.enrollmentId, enrolledAt: progress.enrolledAt }
    : undefined;
  function showCertificateUnavailable() {
    void alert({
      title: "Khóa học này chưa cấp chứng chỉ",
      message: "Phiên bản khóa học bạn đang học chưa bật cấp chứng chỉ.",
      confirmLabel: "Đóng",
    });
  }
  const [menu, setMenu] = useState(false);
  const [chapterQuiz, setChapterQuiz] = useState<{
    quizId: string;
    assessmentVersion: number;
    chapterTitle: string;
  } | null>(null);
  const [discussionOpen, setDiscussionOpen] = useState(true);
  const [quizResult, setQuizResult] = useState<{
    itemId: string | null;
    ready: boolean;
  }>({ itemId: null, ready: false });
  const [completionDialogOpen, setCompletionDialogOpen] = useState(false);
  const [dismissedCompletionKey, setDismissedCompletionKey] = useState<
    string | null
  >(null);
  const discussionId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeMessage, setResumeMessage] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const queuedSeek = useRef<number | null>(null);
  const saving = useRef(false);
  const revision = useRef(resume?.revision ?? 0);
  const item = selected?.item;
  if (quizResult.itemId !== (item?.id ?? null)) {
    setQuizResult({ itemId: item?.id ?? null, ready: false });
  }
  const quizResultReady = quizResult.itemId === item?.id && quizResult.ready;
  const completedKey =
    !instructor && progress?.status === "COMPLETED"
      ? `lms:course-completed:${courseId}:${progress.contentVersion}`
      : null;
  const getCompletionSeenSnapshot = useCallback(() => {
    if (!completedKey) return false;
    try {
      return window.sessionStorage.getItem(completedKey) === "1";
    } catch {
      return false;
    }
  }, [completedKey]);
  const completionSeen = useSyncExternalStore(
    subscribeToCompletionStorage,
    getCompletionSeenSnapshot,
    () => false,
  );
  const showCompletionDialog =
    completionDialogOpen ||
    (completedKey !== null &&
      completedKey !== dismissedCompletionKey &&
      !completionSeen);
  const lesson = chapters
    .flatMap((chapter) => chapter.lessons)
    .find((entry) => entry.id === item?.lessonId);
  const requiredItems = lesson?.items.filter((entry) => entry.required) ?? [];
  const readyLessonId =
    !locked &&
    !instructor &&
    lessonProgress &&
    lessonProgress.lessonId === lesson?.id &&
    lessonProgress.contentVersion === progress?.contentVersion &&
    lessonProgress.status !== "COMPLETED" &&
    requiredItems.length > 0 &&
    requiredItems.every((entry) =>
      lessonProgress.items.some(
        (row) => row.learningItemId === entry.id && row.status === "COMPLETED",
      ),
    )
      ? lessonProgress.lessonId
      : null;
  const contentVersion = progress?.contentVersion;
  useEffect(() => {
    if (!readyLessonId || contentVersion == null) return;
    let active = true;
    void learningService
      .completeLesson(
        readyLessonId,
        {
          completed: true,
          contentVersion,
        },
        undefined,
        courseId,
      )
      .then(() => {
        if (active) router.refresh();
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Không thể cập nhật tiến độ bài học.",
          );
      });
    return () => {
      active = false;
    };
  }, [readyLessonId, contentVersion, router, courseId]);
  function openCompletionDialog(contentVersion: number) {
    const key = `lms:course-completed:${courseId}:${contentVersion}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
      window.dispatchEvent(new Event(completionStorageEvent));
    } catch {
      // Still show the completion dialog when browser storage is unavailable.
    }
    setCompletionDialogOpen(true);
  }
  function closeCompletionDialog() {
    setCompletionDialogOpen(false);
    if (completedKey) {
      setDismissedCompletionKey(completedKey);
      try {
        window.sessionStorage.setItem(completedKey, "1");
        window.dispatchEvent(new Event(completionStorageEvent));
      } catch {
        // The dialog remains dismissed only while this component is mounted.
      }
    }
  }
  async function handleQuizSubmitted() {
    try {
      const latest = await learningService.getCourseProgress(courseId);
      if (!instructor && latest.status === "COMPLETED") {
        openCompletionDialog(latest.contentVersion);
      }
    } catch {
      // The refresh below will reconcile the progress when the request recovers.
    } finally {
      router.refresh();
    }
  }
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
  const lessonItem =
    chapters
      .flatMap((chapter) => chapter.lessons)
      .find((lesson) => lesson.id === item?.lessonId)
      ?.items.find((entry) => entry.type !== "QUIZ") ??
    available.find((entry) => entry.type !== "QUIZ");
  async function complete(lesson = false) {
    if (!item || pending || instructor || !progress) return;
    setPending(true);
    setError(null);
    try {
      const body = {
        completed: true as const,
        contentVersion: progress.contentVersion,
      };
      if (lesson)
        await learningService.completeLesson(
          item.lessonId,
          body,
          undefined,
          courseId,
        );
      else
        await learningService.completeItem(item.id, body, undefined, courseId);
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
      {showCompletionDialog && (
        <DetailDialog
          id="course-completion-dialog"
          title="Bạn đã hoàn thành khóa học!"
          subtitle="Bạn đã đáp ứng đầy đủ các điều kiện tốt nghiệp của khóa học."
          onClose={closeCompletionDialog}
          dialogClassName="course-completion-dialog"
        >
          <div className="course-completion-dialog-content">
            <GraduationCap size={44} aria-hidden="true" />
            <p>
              {certificateUnavailable
                ? "Khóa học này chưa cấp chứng chỉ."
                : "Hãy đến trang chứng chỉ để yêu cầu cấp chứng chỉ cho khóa học này."}
            </p>
            <div className="course-completion-dialog-actions">
              <button
                type="button"
                className="instructor-secondary-action"
                onClick={closeCompletionDialog}
              >
                {certificateUnavailable ? "Đóng" : "Để sau"}
              </button>
              {!certificateUnavailable && (
                <button
                  type="button"
                  className="course-action"
                  onClick={() => router.push(paths.certificates(courseId))}
                >
                  Đi đến chứng chỉ
                </button>
              )}
            </div>
          </div>
        </DetailDialog>
      )}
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
          {chapterQuiz ? (
            <p title={`Chương / ${chapterQuiz.chapterTitle}`}>
              <BookOpen size={12} aria-hidden="true" />
              <span>Chương / {chapterQuiz.chapterTitle}</span>
            </p>
          ) : selected ? (
            <p title={`${selected.chapterTitle} / ${selected.lessonTitle}`}>
              <BookOpen size={12} aria-hidden="true" />
              <span>
                {selected.chapterTitle} / {selected.lessonTitle}
              </span>
            </p>
          ) : null}
        </div>
        {progress && !instructor && (
          <div className="course-header-progress">
            <div>
              <span>
                {progress.completedRequiredItems}/{progress.totalRequiredItems}{" "}
                nội dung bắt buộc
              </span>
              <strong>{Math.round(progress.progressPercent)}%</strong>
            </div>
            <progress
              aria-label="Tiến độ khóa học"
              value={progress.progressPercent}
              max={100}
            />
          </div>
        )}
        {!instructor && certificateUnavailable && (
          <button
            type="button"
            className="course-edit-link"
            onClick={showCertificateUnavailable}
          >
            <GraduationCap size={16} aria-hidden="true" />
            Chứng chỉ khóa học
          </button>
        )}
        {!instructor && !certificateUnavailable && (
          <Link
            className="course-edit-link"
            href={paths.certificates(courseId)}
          >
            <GraduationCap size={16} aria-hidden="true" />
            Chứng chỉ khóa học
          </Link>
        )}
        {instructor && (
          <div className="course-instructor-actions">
            <Link
              className="course-edit-link"
              href={paths.courseUpdates(courseId)}
            >
              <History size={16} aria-hidden="true" />
              Lịch sử bản cập nhật
            </Link>
            <Link
              className="course-edit-link"
              href={paths.editCourse(courseId)}
            >
              <Pencil size={16} aria-hidden="true" />
              Sửa khóa học
            </Link>
          </div>
        )}
        <button
          type="button"
          className="course-curriculum-toggle"
          aria-expanded={menu}
          aria-controls="learning-curriculum"
          onClick={() => setMenu(!menu)}
        >
          <List size={18} aria-hidden="true" />
          Giáo trình
        </button>
      </header>
      <div className="course-learning-grid">
        <aside
          id="learning-curriculum"
          className={`learning-curriculum ${menu ? "is-open" : ""}`}
        >
          <div className="learning-progress">
            <h2>Nội dung khóa học</h2>
          </div>
          {!instructor && (
            <>
              <CoursePatchNotices
                key={courseId}
                courseId={courseId}
                variant="sidebar"
              />
              <DetailModal
                title="Thảo luận khóa học"
                dialogClassName="discussion-modal"
                triggerClassName="learning-updates-trigger"
                trigger={
                  <>
                    <MessageSquare size={18} aria-hidden="true" />
                    <span>Thảo luận khóa học</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </>
                }
              >
                <CourseDiscussions
                  key={courseId}
                  courseId={courseId}
                  view={instructor ? "MANAGEMENT" : "LEARNING"}
                  title="Tất cả thảo luận"
                  chapters={chapters}
                />
              </DetailModal>
            </>
          )}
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
                  <span>
                    Chương {i + 1}: {chapter.title}
                  </span>
                </summary>
                {chapter.locked ? (
                  <p className="learning-locked-note">
                    Chương đang bị khóa theo điều kiện học tập của khóa học.
                  </p>
                ) : (
                  chapter.lessons.map((lesson) => (
                    <div key={lesson.id} className="learning-tree-lesson">
                      <h3>{lesson.title}</h3>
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
                                onClick={() => {
                                  setChapterQuiz(null);
                                  setMenu(false);
                                }}
                              >
                                <Icon size={16} aria-hidden="true" />
                                <span>{entry.title}</span>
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
                  <button
                    type="button"
                    className="learning-chapter-quiz-trigger"
                    aria-pressed={
                      chapterQuiz?.quizId === chapter.endSectionQuiz.quizId
                    }
                    onClick={() => {
                      setChapterQuiz({
                        quizId: chapter.endSectionQuiz!.quizId,
                        assessmentVersion:
                          chapter.endSectionQuiz!.assessmentVersion,
                        chapterTitle: chapter.title,
                      });
                      setMenu(false);
                    }}
                  >
                    <ClipboardCheck size={16} aria-hidden="true" />
                    <span>Quiz cuối chương</span>
                  </button>
                )}
              </details>
            ))}
          </nav>
        </aside>
        <main className="learning-main" id="learning-content">
          {chapterQuiz ? (
            <section
              className="learning-chapter-quiz-main"
              aria-label="Quiz cuối chương"
            >
              <QuizPlayer
                enrollment={quizEnrollment}
                key={`chapter-quiz:${chapterQuiz.quizId}:${chapterQuiz.assessmentVersion}`}
                quizId={chapterQuiz.quizId}
                assessmentVersion={chapterQuiz.assessmentVersion}
                lessonContext={`Chương · ${chapterQuiz.chapterTitle}`}
                required
                onSubmitted={() => void handleQuizSubmitted()}
                onReturnToLesson={() => setChapterQuiz(null)}
              />
            </section>
          ) : !selected ? (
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
              {(item!.type !== "QUIZ" || instructor || quizResultReady) && (
                <div className="learning-item-topbar">
                  <header className="learning-item-heading">
                    <p>
                      {selected.chapterTitle} / {selected.lessonTitle}
                    </p>
                    <h2>{item!.title}</h2>
                    <span>
                      {item!.required
                        ? "Nội dung bắt buộc"
                        : "Nội dung bổ sung"}
                    </span>
                  </header>
                  {(item!.type !== "QUIZ" || quizResultReady) && (
                    <div className="learning-viewer-toolbar">
                      <button
                        type="button"
                        className="learning-discussion-toggle"
                        aria-expanded={discussionOpen}
                        aria-controls={discussionId}
                        onClick={() => setDiscussionOpen((open) => !open)}
                      >
                        {discussionOpen ? (
                          <PanelRightClose size={16} aria-hidden="true" />
                        ) : (
                          <PanelRightOpen size={16} aria-hidden="true" />
                        )}
                        {discussionOpen ? "Đóng thảo luận" : "Mở thảo luận"}
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div
                className={`learning-viewer-grid ${item!.type === "VIDEO" ? "has-discussion has-video" : item!.type === "READING" ? "has-discussion has-reading" : quizResultReady ? "has-quiz has-discussion has-quiz-result" : "has-quiz"} ${(item!.type !== "QUIZ" || quizResultReady) && discussionOpen ? "" : "discussion-closed"}`}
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
                      enrollment={quizEnrollment}
                      key={item.id}
                      quizId={item.quizId}
                      assessmentVersion={item.assessmentVersion}
                      lessonContext={`${selected.chapterTitle} / ${selected.lessonTitle}`}
                      required={item.required}
                      onResult={() =>
                        setQuizResult({ itemId: item.id, ready: true })
                      }
                      onSubmitted={() => void handleQuizSubmitted()}
                      onReturnToLesson={
                        lessonItem
                          ? () => router.push(itemHref(lessonItem.id))
                          : undefined
                      }
                    />
                  ) : null}
                  {!instructor && item!.type !== "QUIZ" && (
                    <div className="learning-item-actions">
                      <button type="button" onClick={() => void savePosition()}>
                        Lưu vị trí học
                      </button>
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
                            : "Đánh dấu hoàn thành"}
                      </button>
                    </div>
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
                {(item!.type !== "QUIZ" || quizResultReady) && (
                  <div
                    id={discussionId}
                    className="learning-discussions-panel"
                    hidden={!discussionOpen}
                  >
                    <CourseDiscussions
                      key={item!.lessonId}
                      courseId={courseId}
                      view={instructor ? "MANAGEMENT" : "LEARNING"}
                      lessonId={item!.lessonId}
                      title="Hỏi đáp bài học"
                      chapters={chapters}
                      moderator={instructor}
                      onSeek={
                        item!.type === "VIDEO" && source ? seekVideo : undefined
                      }
                      videoDuration={
                        item!.type === "VIDEO" && item!.durationSeconds > 0
                          ? item!.durationSeconds
                          : undefined
                      }
                    />
                  </div>
                )}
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
