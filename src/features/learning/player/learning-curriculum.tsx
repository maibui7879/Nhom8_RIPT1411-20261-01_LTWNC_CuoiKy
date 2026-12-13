"use client";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LockKeyhole,
  PlayCircle,
  Search,
  X,
} from "lucide-react";
import { paths } from "@/route/paths";
import type {
  ItemProgressData,
  LessonProgressData,
} from "@/lib/contracts/learning";
import type { LearningPlayerData } from "./player.types";
import { filterCurriculum, chapterLockMessages } from "./player.utils";
import { formatPercent } from "../shared/learning-display";

const icons = { VIDEO: PlayCircle, READING: FileText, QUIZ: ClipboardCheck };

export function LearningCurriculum({
  data,
  open,
  onClose,
  busy,
  lessonProgress,
  itemProgress,
  prepareNavigation,
}: {
  data: LearningPlayerData;
  open: boolean;
  onClose: () => void;
  busy: boolean;
  lessonProgress: LessonProgressData | null;
  itemProgress: ItemProgressData | null;
  prepareNavigation: () => boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const chapters = useMemo(
    () => filterCurriculum(data.chapters, query),
    [data.chapters, query],
  );
  const selectedId = data.selected?.item.id;
  const name = data.user.displayName || data.user.email;
  const completed = new Set(
    lessonProgress?.items
      .filter((item) => item.status === "COMPLETED")
      .map((item) => item.learningItemId),
  );
  if (itemProgress?.status === "COMPLETED")
    completed.add(itemProgress.learningItemId);
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (busy || !prepareNavigation()) event.preventDefault();
    else onClose();
  };
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);
  return (
    <aside
      id="learning-curriculum"
      ref={panel}
      role={open ? "dialog" : undefined}
      aria-modal={open || undefined}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
        if (event.key === "Tab") {
          const targets = Array.from(
            panel.current?.querySelectorAll<HTMLElement>(
              "a[href], button:not(:disabled), input, summary",
            ) ?? [],
          ).filter((element) => element.getClientRects().length > 0);
          const first = targets[0];
          const last = targets.at(-1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
      }}
      className={`learning-player-curriculum ${open ? "is-open" : ""}`}
      aria-label="Giáo trình khóa học"
    >
      <div className="learning-player-brand-row">
        <Link
          href={paths.dashboard}
          className="learning-player-brand"
          onClick={navigate}
          prefetch={false}
        >
          <GraduationCap size={26} aria-hidden="true" />
          Lumina<span>LMS</span>
        </Link>
        <button
          type="button"
          className="learning-player-close"
          aria-label="Đóng giáo trình"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="learning-player-course-progress">
        <div>
          <span>Tiến độ theo bài</span>
          <strong>{formatPercent(data.progress.lessonProgressPercent)}</strong>
        </div>
        <progress
          aria-label="Tiến độ bài học của khóa"
          max={100}
          value={data.progress.lessonProgressPercent}
        />
        <p>
          {data.progress.completedRequiredLessons}/
          {data.progress.totalRequiredLessons} bài bắt buộc đã hoàn thành
        </p>
      </div>
      <div className="learning-player-curriculum-heading">
        <h2>Nội dung khóa học</h2>
        <span>{data.chapters.length} chương</span>
      </div>
      <label className="learning-player-search">
        <Search size={16} aria-hidden="true" />
        <span className="sr-only">Tìm bài trong giáo trình</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm bài học…"
        />
      </label>
      <nav
        className="learning-player-chapter-list"
        aria-label="Chương và bài học"
      >
        {!chapters.length && (
          <p className="learning-player-note">
            Không tìm thấy bài học phù hợp.
          </p>
        )}
        {chapters.map((chapter) => {
          const locked = !chapter.access || chapter.access.status === "LOCKED";
          const activeChapter =
            data.selected?.chapterId === chapter.id ||
            data.blockedChapter?.id === chapter.id;
          const ChapterIcon = locked
            ? LockKeyhole
            : chapter.access?.status === "COMPLETED"
              ? CheckCircle2
              : BookOpen;
          return (
            <details
              key={`${chapter.id}:${query}`}
              open={activeChapter || !!query || undefined}
              className={activeChapter ? "is-active" : undefined}
            >
              <summary>
                <ChapterIcon size={17} aria-hidden="true" />
                <div>
                  <strong>{chapter.title}</strong>
                  <span>
                    {chapter.access
                      ? `${chapter.access.completedLessons}/${chapter.access.totalLessons} bài hoàn thành`
                      : "Chưa có quyền truy cập"}
                  </span>
                </div>
                <ChevronDown size={15} aria-hidden="true" />
              </summary>
              {locked ? (
                <p className="learning-player-locked-note">
                  {chapter.access?.reason
                    ? chapterLockMessages[chapter.access.reason]
                    : "Chương này chưa được mở."}
                </p>
              ) : (
                chapter.lessons.map((lesson) => (
                  <div className="learning-player-tree-lesson" key={lesson.id}>
                    <h3>{lesson.title}</h3>
                    <ul>
                      {lesson.items.map((entry) => {
                        const Icon = completed.has(entry.id)
                          ? CheckCircle2
                          : icons[entry.type];
                        return (
                          <li key={entry.id}>
                            <Link
                              href={paths.learn(data.courseId, entry.id)}
                              prefetch={false}
                              aria-current={
                                entry.id === selectedId ? "page" : undefined
                              }
                              aria-disabled={busy || undefined}
                              onClick={(event) => {
                                if (entry.id === selectedId) onClose();
                                else navigate(event);
                              }}
                            >
                              <Icon size={18} aria-hidden="true" />
                              <span>
                                {entry.title}
                                <small>
                                  {completed.has(entry.id)
                                    ? "Đã hoàn thành"
                                    : entry.type === "VIDEO"
                                      ? "Video"
                                      : entry.type === "QUIZ"
                                        ? "Bài kiểm tra"
                                        : "Bài đọc"}
                                  {entry.required
                                    ? " · Bắt buộc"
                                    : " · Bổ sung"}
                                </small>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </details>
          );
        })}
      </nav>
      <Link
        href={paths.profile}
        className="learning-player-account"
        onClick={navigate}
        prefetch={false}
      >
        <span aria-hidden="true">{name.charAt(0).toLocaleUpperCase("vi")}</span>
        <div>
          <strong>{name}</strong>
          <small>Học viên</small>
        </div>
      </Link>
    </aside>
  );
}
