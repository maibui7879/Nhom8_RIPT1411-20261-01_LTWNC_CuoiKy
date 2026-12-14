import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ClipboardCheck,
  Ellipsis,
  FileText,
  GripVertical,
  BookOpen,
  Plus,
  Settings2,
  Trash2,
  Video,
} from "lucide-react";
import type { ChapterOutline } from "@/features/courses/learning-types";
import type { ContentOrderTarget } from "@/features/courses/authoring-api";
import type { EditorQuiz } from "@/features/courses/authoring-types";
import { useChapterQuizzes } from "@/features/courses/use-chapter-quizzes";

export type CurriculumSelection =
  | { type: "course" | "review" | "new-chapter" | "completion" }
  | {
      type:
        | "chapter"
        | "lesson"
        | "item"
        | "new-item"
        | "new-lesson"
        | "chapter-policy"
        | "chapter-quiz"
        | "lesson-quiz";
      id: string;
      contentType?: "VIDEO" | "READING";
    };

function Tools({
  title,
  children,
  textActions = false,
}: {
  title: string;
  children: ReactNode;
  textActions?: boolean;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
  } | null>(null);
  function close() {
    root.current?.removeAttribute("open");
    setPosition(null);
  }
  useEffect(() => {
    if (!position) return;
    function outside(event: PointerEvent) {
      if (
        !root.current?.contains(event.target as Node) &&
        !panel.current?.contains(event.target as Node)
      )
        close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        root.current?.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [position]);
  return (
    <details
      className="curriculum-tools"
      ref={root}
      onToggle={(event) => {
        if (!textActions) return;
        if (!event.currentTarget.open) {
          setPosition(null);
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        setPosition({
          left: Math.max(
            8,
            Math.min(rect.right - 220, window.innerWidth - 228),
          ),
          top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 120)),
        });
      }}
    >
      <summary aria-label={`Tùy chọn ${title}`} title={`Tùy chọn ${title}`}>
        <Ellipsis size={18} aria-hidden="true" />
      </summary>
      {textActions ? (
        position &&
        createPortal(
          <div
            className="curriculum-tools-panel curriculum-text-menu"
            ref={panel}
            style={position}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("button")) close();
            }}
          >
            {children}
          </div>,
          document.body,
        )
      ) : (
        <div className="curriculum-tools-panel">{children}</div>
      )}
    </details>
  );
}

export function CourseCurriculumTree({
  chapters,
  courseId,
  quizzes,
  selection,
  disabled,
  navigationBusy,
  onSelect,
  onDelete,
  renderOrder,
  onMove,
}: {
  chapters: ChapterOutline[];
  courseId: string;
  quizzes?: EditorQuiz[];
  selection: CurriculumSelection;
  disabled: boolean;
  navigationBusy: boolean;
  onSelect: (selection: CurriculumSelection) => void;
  onDelete: (
    kind: "chapters" | "lessons" | "learning-items",
    id: string,
    version: number,
  ) => void;
  onMove: (
    target: ContentOrderTarget,
    siblings: { id: string }[],
    from: number,
    to: number,
  ) => void;
  renderOrder: (
    target: ContentOrderTarget,
    siblings: { id: string }[],
    index: number,
    title: string,
  ) => ReactNode;
}) {
  const [expanded, setExpanded] = useState(true);
  const dragged = useRef<{ id: string; parentId: string } | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  function dragRow(
    target: ContentOrderTarget,
    siblings: { id: string }[],
    index: number,
  ) {
    const id = siblings[index].id;
    const canDrop = () =>
      !disabled &&
      dragged.current?.parentId === target.parentId &&
      dragged.current.id !== id;
    function clear() {
      dragged.current = null;
      setDropId(null);
    }
    return {
      draggable: !disabled && siblings.length > 1,
      "data-drop-target": dropId === id || undefined,
      onDragStart(event: DragEvent<HTMLElement>) {
        dragged.current = { id, parentId: target.parentId };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
      },
      onDragOver(event: DragEvent<HTMLElement>) {
        if (!canDrop()) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDropId(id);
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDropId(null);
      },
      onDrop(event: DragEvent<HTMLElement>) {
        if (!canDrop()) return;
        event.preventDefault();
        const from = siblings.findIndex(
          (row) => row.id === dragged.current?.id,
        );
        clear();
        if (from !== -1) onMove(target, siblings, from, index);
      },
      onDragEnd: clear,
    };
  }
  const curriculumId = useId();
  const chapterQuizzes = useChapterQuizzes(courseId, chapters, quizzes);
  const inCurriculum = !["course", "completion", "review"].includes(
    selection.type,
  );
  const active = (type: CurriculumSelection["type"], id?: string) =>
    selection.type === type &&
    (!id || ("id" in selection && selection.id === id));
  function deleteButton(
    kind: "chapters" | "lessons" | "learning-items",
    row: { id: string; title: string; version: number },
  ) {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={`Xóa ${row.title}`}
        title={`Xóa ${row.title}`}
        onClick={() => onDelete(kind, row.id, row.version)}
      >
        <Trash2 size={15} aria-hidden="true" />
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        className={`curriculum-settings ${active("course") ? "is-active" : ""}`}
        aria-current={active("course") ? "page" : undefined}
        onClick={() => onSelect({ type: "course" })}
      >
        <Settings2 size={17} aria-hidden="true" />
        Thông tin khóa học
      </button>
      <button
        type="button"
        className={`curriculum-settings ${active("completion") ? "is-active" : ""}`}
        aria-current={active("completion") ? "page" : undefined}
        onClick={() => onSelect({ type: "completion" })}
      >
        <ClipboardCheck size={17} aria-hidden="true" />
        Điều kiện hoàn thành & chứng chỉ
      </button>
      <button
        type="button"
        className={`curriculum-settings curriculum-section-toggle ${inCurriculum ? "is-active" : ""}`}
        aria-expanded={expanded}
        aria-controls={curriculumId}
        onClick={() => setExpanded(!expanded)}
      >
        <BookOpen size={17} aria-hidden="true" />
        <span>Giáo trình</span>
        <small>{chapters.length} chương</small>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        id={curriculumId}
        hidden={!expanded}
        className="curriculum-section-content"
      >
        {chapters.map((chapter, chapterIndex) => (
          <div className="curriculum-chapter-card" key={chapter.id}>
            <div className="curriculum-chapter-options">
              <Tools title={`chương ${chapter.title}`}>
                <button
                  type="button"
                  className="curriculum-rename"
                  disabled={navigationBusy}
                  onClick={(event) => {
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                    onSelect({ type: "chapter", id: chapter.id });
                  }}
                >
                  Sửa tên chương
                </button>
                {renderOrder(
                  { kind: "chapters", parentId: courseId },
                  chapters,
                  chapterIndex,
                  chapter.title,
                )}
                {deleteButton("chapters", chapter)}
              </Tools>
            </div>
            <details className="curriculum-chapter" open>
              <summary
                {...dragRow(
                  { kind: "chapters", parentId: courseId },
                  chapters,
                  chapterIndex,
                )}
              >
                <ChevronDown
                  className="curriculum-chevron"
                  size={16}
                  aria-hidden="true"
                />
                <span>
                  <span className="curriculum-kicker">
                    Chương {chapterIndex + 1}
                  </span>
                  <strong>{chapter.title}</strong>
                  <span className="curriculum-count">
                    {chapter.lessons.length} bài học
                    {chapter.endSectionQuiz && " · 1 bài kiểm tra cuối chương"}
                  </span>
                </span>
              </summary>
              <ol className="curriculum-lessons">
                {chapter.lessons.map((lesson, lessonIndex) => (
                  <li key={lesson.id} className="curriculum-lesson">
                    <div
                      className="curriculum-row"
                      {...dragRow(
                        { kind: "lessons", parentId: chapter.id },
                        chapter.lessons,
                        lessonIndex,
                      )}
                    >
                      <button
                        type="button"
                        className={`curriculum-node ${active("lesson", lesson.id) ? "is-active" : ""}`}
                        aria-current={
                          active("lesson", lesson.id) ? "page" : undefined
                        }
                        onClick={() =>
                          onSelect({ type: "lesson", id: lesson.id })
                        }
                      >
                        <span className="curriculum-kicker">
                          Bài {chapterIndex + 1}.{lessonIndex + 1}
                        </span>
                        <strong
                          className="curriculum-title-clamp"
                          title={lesson.title}
                        >
                          {lesson.title}
                        </strong>
                        <span className="curriculum-count">
                          {lesson.items.length} nội dung
                        </span>
                      </button>
                      <Tools title={`bài ${lesson.title}`}>
                        {renderOrder(
                          { kind: "lessons", parentId: chapter.id },
                          chapter.lessons,
                          lessonIndex,
                          lesson.title,
                        )}
                        {deleteButton("lessons", lesson)}
                      </Tools>
                    </div>
                    <ul className="curriculum-items">
                      {lesson.items.map((item, itemIndex) => {
                        const Icon =
                          item.type === "VIDEO"
                            ? Video
                            : item.type === "READING"
                              ? FileText
                              : ClipboardCheck;
                        return (
                          <li
                            key={item.id}
                            className="curriculum-row"
                            {...dragRow(
                              { kind: "items", parentId: lesson.id },
                              lesson.items,
                              itemIndex,
                            )}
                          >
                            <button
                              type="button"
                              className={`curriculum-item ${active("item", item.id) ? "is-active" : ""}`}
                              aria-current={
                                active("item", item.id) ? "page" : undefined
                              }
                              onClick={() =>
                                onSelect({ type: "item", id: item.id })
                              }
                            >
                              {!disabled && lesson.items.length > 1 && (
                                <GripVertical size={14} aria-hidden="true">
                                  <title>Kéo để sắp xếp nội dung</title>
                                </GripVertical>
                              )}
                              <Icon size={16} aria-hidden="true" />
                              <span>
                                <span
                                  className="curriculum-title-clamp"
                                  title={item.title}
                                >
                                  {item.title}
                                </span>
                                <small>
                                  {item.type === "VIDEO"
                                    ? "Video"
                                    : item.type === "READING"
                                      ? "Bài đọc"
                                      : `Quiz${chapterQuizzes.entries[item.quizId]?.quiz ? ` · ${{ DRAFT: "Bản nháp", PUBLISHED: "Đã xuất bản", ARCHIVED: "Đã lưu trữ" }[chapterQuizzes.entries[item.quizId].quiz!.status]}` : ""}`}
                                </small>
                              </span>
                            </button>
                            <Tools title={`nội dung ${item.title}`}>
                              {renderOrder(
                                { kind: "items", parentId: lesson.id },
                                lesson.items,
                                itemIndex,
                                item.title,
                              )}
                              {deleteButton("learning-items", item)}
                            </Tools>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      type="button"
                      className={`curriculum-add curriculum-add-item ${active("new-item", lesson.id) ? "is-active" : ""}`}
                      disabled={disabled}
                      onClick={() =>
                        onSelect({ type: "new-item", id: lesson.id })
                      }
                    >
                      <Plus size={14} aria-hidden="true" />
                      Thêm nội dung
                    </button>
                  </li>
                ))}
              </ol>
              {chapter.endSectionQuiz &&
                (() => {
                  const entry =
                    chapterQuizzes.entries[chapter.endSectionQuiz.quizId];
                  const quiz = entry?.quiz;
                  const title = quiz?.title ?? "Quiz cuối chương";
                  const status = quiz
                    ? {
                        DRAFT: "Bản nháp",
                        PUBLISHED: "Đã xuất bản",
                        ARCHIVED: "Đã lưu trữ",
                      }[quiz.status]
                    : (entry?.error ?? "Đang tải thông tin…");
                  return (
                    <div
                      className={`curriculum-row curriculum-chapter-quiz ${active("chapter-quiz", chapter.id) ? "is-active" : ""}`}
                    >
                      <button
                        type="button"
                        className={`curriculum-item ${active("chapter-quiz", chapter.id) ? "is-active" : ""}`}
                        aria-current={
                          active("chapter-quiz", chapter.id)
                            ? "page"
                            : undefined
                        }
                        disabled={navigationBusy}
                        onClick={() =>
                          onSelect({ type: "chapter-quiz", id: chapter.id })
                        }
                      >
                        <ClipboardCheck size={16} aria-hidden="true" />
                        <span>
                          <span>{title}</span>
                          <small>Quiz cuối chương · {status}</small>
                        </span>
                      </button>
                      <Tools title={`Quiz ${title}`} textActions>
                        <button
                          type="button"
                          disabled={navigationBusy}
                          onClick={(event) => {
                            event.currentTarget
                              .closest("details")
                              ?.removeAttribute("open");
                            onSelect({ type: "chapter-quiz", id: chapter.id });
                          }}
                        >
                          {!disabled && quiz?.status === "DRAFT"
                            ? "Chỉnh sửa Quiz"
                            : "Xem Quiz"}
                        </button>
                        {entry?.error && (
                          <button
                            type="button"
                            disabled={navigationBusy}
                            onClick={() => chapterQuizzes.retry()}
                          >
                            Tải lại thông tin Quiz
                          </button>
                        )}
                      </Tools>
                    </div>
                  );
                })()}
              <div
                className={`curriculum-chapter-footer ${chapter.endSectionQuiz ? "has-chapter-quiz" : ""}`}
              >
                <button
                  type="button"
                  className={`curriculum-add ${active("new-lesson", chapter.id) ? "is-active" : ""}`}
                  disabled={disabled}
                  onClick={() =>
                    onSelect({ type: "new-lesson", id: chapter.id })
                  }
                >
                  <Plus size={16} aria-hidden="true" />
                  Thêm bài học
                </button>
                {!chapter.endSectionQuiz && (
                  <button
                    type="button"
                    className={`curriculum-add ${active("chapter-quiz", chapter.id) ? "is-active" : ""}`}
                    disabled={navigationBusy}
                    onClick={() =>
                      onSelect({ type: "chapter-quiz", id: chapter.id })
                    }
                    title="Cấu hình Quiz của chương"
                  >
                    <ClipboardCheck size={16} aria-hidden="true" />
                    Thêm bài kiểm tra
                  </button>
                )}
              </div>
            </details>
          </div>
        ))}
        <button
          type="button"
          className={`curriculum-add curriculum-add-chapter ${active("new-chapter") ? "is-active" : ""}`}
          disabled={disabled}
          onClick={() => onSelect({ type: "new-chapter" })}
        >
          <Plus size={18} aria-hidden="true" />
          Thêm chương
        </button>
      </div>
    </>
  );
}
