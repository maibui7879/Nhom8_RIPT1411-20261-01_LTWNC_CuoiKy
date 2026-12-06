"use client";

import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  MessageSquare,
  Pin,
  PinOff,
  Pencil,
  Trash2,
  Clock3,
  RefreshCw,
  Reply,
  Send,
  Plus,
  ChevronUp,
  Maximize2,
  X,
} from "lucide-react";
import { discussionsApi } from "@/features/courses/moderation-api";
import type { DiscussionData } from "@/lib/contracts/course";
import { useAuthStore } from "@/store/auth-store";
import { ApiClientError } from "@/lib/api-client";
import { useAlertModal } from "@/components/modals/alert-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { toast } from "@/components/shared/toast";
import { DiscussionAuthor } from "./discussion-author";
import { DiscussionTimestamps } from "./discussion-timestamps";

// The backend escapes angle brackets on write; render decoded text, never HTML.
function plain(body: string) {
  return body.replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
type DiscussionChapter = {
  id: string;
  title: string;
  lessons: { id: string; title: string }[];
};
const emptyChapters: DiscussionChapter[] = [];
export function CourseDiscussions({
  courseId,
  courseInstructorId,
  lessonId,
  title = "Thảo luận khóa học",
  moderator = false,
  view = "LEARNING",
  onSeek,
  videoDuration,
  onClose,
  chapters = emptyChapters,
}: {
  courseId: string;
  courseInstructorId?: string;
  lessonId?: string;
  title?: string;
  moderator?: boolean;
  view?: "LEARNING" | "MANAGEMENT";
  onSeek?: (seconds: number) => void;
  videoDuration?: number;
  onClose?: () => void;
  chapters?: DiscussionChapter[];
}) {
  const user = useAuthStore((state) => state.session?.user);
  const alert = useAlertModal();
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const expandedDialog = useRef<HTMLDialogElement>(null);
  const expandTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const element = expandedDialog.current;
    const overflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = overflow;
    };
  }, [expanded]);
  function closeExpanded() {
    setExpanded(false);
    requestAnimationFrame(() => expandTrigger.current?.focus());
  }
  const [rows, setRows] = useState<DiscussionData[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [postLesson, setPostLesson] = useState(lessonId ?? "");
  const [reply, setReply] = useState<DiscussionData | null>(null);
  const [editing, setEditing] = useState<DiscussionData | null>(null);
  const [notice, setNotice] = useState("");
  const drafts = useRef(new Map<string, string>());
  const busy = useRef(false);
  const confirming = useRef(false);
  const compose = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const canModerate = moderator || user?.role === "ADMIN";
  const [chapterFilter, setChapterFilter] = useState("");
  const [lessonFilter, setLessonFilter] = useState("");
  const scopeLesson = lessonId || lessonFilter;
  const lessonContexts = useMemo(
    () =>
      new Map(
        chapters.flatMap((chapter, ci) =>
          chapter.lessons.map(
            (lesson, li) =>
              [
                lesson.id,
                {
                  chapterId: chapter.id,
                  chapter: `Chương ${ci + 1}: ${chapter.title}`,
                  lesson: `Bài ${ci + 1}.${li + 1}: ${lesson.title}`,
                  order: ci * 10000 + li,
                },
              ] as const,
          ),
        ),
      ),
    [chapters],
  );
  const filterLessons = chapters
    .filter((chapter) => !chapterFilter || chapter.id === chapterFilter)
    .flatMap((chapter) => chapter.lessons);
  function changeScope(chapter: string, lesson: string) {
    if (editing || reply) {
      drafts.current.set(
        editing ? `edit:${editing.id}` : `reply:${reply!.id}`,
        draft,
      );
      setDraft(drafts.current.get(`new:${postLesson}`) ?? "");
    }
    setChapterFilter(chapter);
    setLessonFilter(lesson);
    setReply(null);
    setEditing(null);
    setRows([]);
    setTotal(0);
    setPage(1);
    setLoading(true);
    setError(null);
    setNotice("");
  }
  useEffect(() => {
    if (reply || editing || composerOpen) compose.current?.focus();
  }, [reply, editing, composerOpen]);
  useEffect(() => {
    let active = true;
    const scopes: (string | undefined)[] = scopeLesson
      ? [scopeLesson]
      : chapterFilter
        ? (chapters
            .find((chapter) => chapter.id === chapterFilter)
            ?.lessons.map((lesson) => lesson.id) ?? [])
        : [undefined];
    const load = async () => {
      const results: Awaited<ReturnType<typeof discussionsApi.list>>[] = [];
      let index = 0;
      await Promise.all(
        Array.from({ length: Math.min(4, scopes.length) }, async () => {
          while (index < scopes.length && active) {
            const scopedLessonId = scopes[index++];
            results.push(
              await discussionsApi.list(courseId, {
                view,
                page,
                limit: 20,
                ...(scopedLessonId ? { lessonId: scopedLessonId } : {}),
              }),
            );
          }
        }),
      );
      return {
        items: results.flatMap(({ data }) => data.items),
        total: results.reduce((sum, { data }) => sum + data.total, 0),
      };
    };
    load()
      .then((data) => {
        if (!active) return;
        setRows((previous) =>
          page === 1
            ? data.items
            : [
                ...new Map(
                  [...previous, ...data.items].map((item) => [item.id, item]),
                ).values(),
              ],
        );
        setTotal(data.total);
        setError(null);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Không tải được thảo luận.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, scopeLesson, chapterFilter, chapters, page, reload, view]);
  function refresh() {
    setLoading(true);
    setPage(1);
    setReload((value) => value + 1);
  }
  async function mutate(
    action: () => Promise<unknown>,
    onSuccess?: () => void,
  ) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
      onSuccess?.();
      refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError && cause.status === 409
          ? "Thảo luận đã thay đổi. Tải lại danh sách trước khi lưu tiếp."
          : cause instanceof Error
            ? cause.message
            : "Không lưu được thảo luận.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  function resetComposer() {
    drafts.current.delete(
      editing
        ? `edit:${editing.id}`
        : reply
          ? `reply:${reply.id}`
          : `new:${postLesson}`,
    );
    setDraft(
      reply || editing ? (drafts.current.get(`new:${postLesson}`) ?? "") : "",
    );
    setReply(null);
    setEditing(null);
    setComposerOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    const targetLessonId = reply ? reply.lessonId : postLesson;
    if (!body || !user || loading || busy.current || confirming.current) return;
    if (editing) {
      confirming.current = true;
      try {
        const confirmed = await alert.confirm({
          title: "Lưu thay đổi thảo luận?",
          message: "Nội dung đã chỉnh sửa sẽ thay thế nội dung hiện tại.",
          confirmLabel: "Lưu thay đổi",
          cancelLabel: "Tiếp tục sửa",
        });
        if (!confirmed) return;
      } finally {
        confirming.current = false;
      }
    }
    void mutate(
      () =>
        editing
          ? discussionsApi.update(editing.id, {
              body,
              expectedVersion: editing.version,
            })
          : discussionsApi.create(courseId, {
              view,
              body,
              ...(targetLessonId ? { lessonId: targetLessonId } : {}),
              ...(reply ? { parentId: reply.parentId ?? reply.id } : {}),
            }),
      () => {
        if (!editing && !reply && !lessonId) {
          changeScope(
            lessonContexts.get(postLesson)?.chapterId ?? "",
            postLesson,
          );
        }
        toast.success(
          editing
            ? "Đã lưu thay đổi."
            : reply
              ? "Đã gửi trả lời."
              : "Đã gửi thảo luận.",
        );
        resetComposer();
      },
    );
  }
  function respond(row: DiscussionData, edit = false) {
    drafts.current.set(
      editing
        ? `edit:${editing.id}`
        : reply
          ? `reply:${reply.id}`
          : `new:${postLesson}`,
      draft,
    );
    setEditing(edit ? row : null);
    setReply(edit ? null : row);
    setDraft(
      drafts.current.get(`${edit ? "edit" : "reply"}:${row.id}`) ??
        (edit ? plain(row.body) : ""),
    );
    setNotice("");
  }
  const sorted = [...rows].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  const children = new Map<string, DiscussionData[]>();
  for (const row of sorted) {
    if (row.parentId && byId.has(row.parentId)) {
      const replies = children.get(row.parentId) ?? [];
      replies.push(row);
      children.set(row.parentId, replies);
    }
  }
  // Pagination includes replies: keep orphan replies visible until their root loads.
  const ordered = sorted
    .filter((row) => !row.parentId || !byId.has(row.parentId))
    .flatMap((row) => [row, ...(children.get(row.id) ?? []).reverse()]);
  const rowScope = (row: DiscussionData) =>
    row.lessonId ??
    (row.parentId ? byId.get(row.parentId)?.lessonId : undefined) ??
    "";
  const groups = new Map<string, DiscussionData[]>();
  for (const row of ordered) {
    const scope = rowScope(row);
    const group = groups.get(scope) ?? [];
    group.push(row);
    groups.set(scope, group);
  }
  const visible = [...groups]
    .sort(
      ([a], [b]) =>
        (lessonContexts.get(a)?.order ?? (a ? Number.MAX_SAFE_INTEGER : -1)) -
        (lessonContexts.get(b)?.order ?? (b ? Number.MAX_SAFE_INTEGER : -1)),
    )
    .flatMap(([, items]) => items);
  const contextLabel = (scope: string) => {
    const context = lessonContexts.get(scope);
    return context
      ? `${context.chapter} / ${context.lesson}`
      : scope
        ? "Bài học không còn trong giáo trình hiện tại"
        : "Thảo luận chung của khóa học";
  };
  const activeRow = editing ?? reply;
  const inlineComposer = activeRow && byId.has(activeRow.id);
  const feedback = error && (
    <div id={`${id}-error`} role="alert" className="auth-error">
      <p>{error}</p>
      <button type="button" onClick={refresh} disabled={loading || pending}>
        Tải lại danh sách
      </button>
    </div>
  );
  const composer = (
    <form className="discussion-compose" onSubmit={submit}>
      <label
        htmlFor={`${id}-body`}
        className={lessonId && !reply && !editing ? "sr-only" : undefined}
      >
        {editing
          ? "Chỉnh sửa nội dung"
          : reply
            ? "Trả lời thảo luận"
            : postLesson
              ? "Đặt câu hỏi về bài học"
              : "Tạo thảo luận trong khóa học"}
      </label>
      {!reply && !editing && !lessonId ? (
        <label className="discussion-post-target" htmlFor={`${id}-post-target`}>
          Đăng tại
          <select
            id={`${id}-post-target`}
            value={postLesson}
            disabled={pending}
            onChange={(event) => {
              drafts.current.set(`new:${postLesson}`, draft);
              setPostLesson(event.target.value);
              setDraft(drafts.current.get(`new:${event.target.value}`) ?? "");
            }}
          >
            <option value="">Thảo luận chung của khóa học</option>
            {chapters.map((chapter, ci) => (
              <optgroup
                key={chapter.id}
                label={`Chương ${ci + 1}: ${chapter.title}`}
              >
                {chapter.lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lessonContexts.get(lesson.id)?.lesson}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      ) : !lessonId ? (
        <p className="discussion-compose-context">
          {contextLabel(
            reply || editing ? rowScope((reply ?? editing)!) : postLesson,
          )}
        </p>
      ) : null}
      {lessonId && reply && (
        <blockquote className="lesson-reply-preview">
          {plain(reply.body).slice(0, 140)}
        </blockquote>
      )}
      <textarea
        id={`${id}-body`}
        ref={compose}
        value={draft}
        rows={2}
        maxLength={10000}
        required
        aria-describedby={error ? `${id}-error` : undefined}
        placeholder={
          reply ? "Nhập câu trả lời…" : "Nhập câu hỏi hoặc nội dung trao đổi…"
        }
        disabled={pending || !user}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (
            (event.ctrlKey || event.metaKey) &&
            event.key === "Enter" &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      {feedback}
      <div className="discussion-compose-footer">
        <span className="discussion-shortcut">Ctrl / ⌘ + Enter để gửi</span>
        <div className="discussion-compose-buttons">
          {(reply || editing || composerOpen) && (
            <button type="button" disabled={pending} onClick={resetComposer}>
              Hủy
            </button>
          )}
          <button
            className="course-action"
            type="submit"
            disabled={pending || loading || !draft.trim() || !user}
          >
            <Send size={14} aria-hidden="true" />
            {pending
              ? "Đang lưu…"
              : editing
                ? "Lưu thay đổi"
                : reply
                  ? "Gửi trả lời"
                  : "Gửi thảo luận"}
          </button>
        </div>
      </div>
    </form>
  );
  const content = (
    <section
      className={`course-discussions ${lessonId ? "is-lesson-discussion" : ""}`}
      aria-labelledby={`${id}-title`}
    >
      <header className="discussion-heading">
        <h2 id={`${id}-title`}>
          <MessageSquare size={19} aria-hidden="true" />
          {title}
        </h2>
        <div className="discussion-toolbar-actions">
          {onClose && !expanded && (
            <button
              type="button"
              aria-label="Đóng hỏi đáp"
              title="Đóng hỏi đáp"
              onClick={onClose}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
          {lessonId && !expanded && (
            <button
              ref={expandTrigger}
              type="button"
              aria-label="Mở rộng thảo luận bài học"
              title="Mở rộng thảo luận"
              aria-haspopup="dialog"
              onClick={() => setExpanded(true)}
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          )}
          {!lessonId && (
            <button
              type="button"
              disabled={pending || !user || !!reply || !!editing}
              aria-expanded={composerOpen}
              aria-controls={composerOpen ? `${id}-new-composer` : undefined}
              onClick={(event) => {
                trigger.current = event.currentTarget;
                setComposerOpen((open) => !open);
                setNotice("");
              }}
            >
              {composerOpen ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <Plus size={15} aria-hidden="true" />
              )}
              {composerOpen ? "Thu gọn" : "Thảo luận mới"}
            </button>
          )}
          <button
            type="button"
            title="Tải lại"
            disabled={loading || pending}
            onClick={refresh}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span className={lessonId ? "sr-only" : undefined}>Tải lại</span>
          </button>
          {expanded && (
            <button
              type="button"
              aria-label="Đóng thảo luận mở rộng"
              onClick={closeExpanded}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>
      {!lessonId && chapters.length > 0 && (
        <div className="discussion-filters">
          <label htmlFor={`${id}-chapter`}>
            Lọc theo chương
            <select
              id={`${id}-chapter`}
              value={chapterFilter}
              disabled={pending}
              onChange={(event) => changeScope(event.target.value, "")}
            >
              <option value="">Tất cả chương</option>
              {chapters.map((chapter, index) => (
                <option key={chapter.id} value={chapter.id}>
                  Chương {index + 1}: {chapter.title}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={`${id}-lesson`}>
            Lọc theo bài học
            <select
              id={`${id}-lesson`}
              value={lessonFilter}
              disabled={pending}
              onChange={(event) =>
                changeScope(chapterFilter, event.target.value)
              }
            >
              <option value="">Tất cả bài học</option>
              {filterLessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lessonContexts.get(lesson.id)?.lesson}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!lessonId && !inlineComposer && (composerOpen || activeRow) && (
        <div id={`${id}-new-composer`}>{composer}</div>
      )}
      {!lessonId && !inlineComposer && !composerOpen && !activeRow && feedback}
      <div className={lessonId ? "lesson-discussion-scroll" : undefined}>
        <p className="discussion-notice" role="status">
          {notice}
        </p>
        {loading && <LoadingSpinner inline label="Đang tải thảo luận…" />}
        {!loading && !error && rows.length === 0 && (
          <p className="discussion-empty">
            Chưa có thảo luận{lessonId ? " cho bài học này" : " trong khóa học"}
            .
          </p>
        )}
        <div aria-busy={loading} className="discussion-list">
          {visible.map((row, index) => {
            const parent = row.parentId ? byId.get(row.parentId) : undefined;
            const mine = row.authorId === user?.id;
            return (
              <Fragment key={row.id}>
                {!lessonId &&
                  (index === 0 ||
                    rowScope(visible[index - 1]) !== rowScope(row)) && (
                    <header className="discussion-group-heading">
                      <h3>{contextLabel(rowScope(row))}</h3>
                    </header>
                  )}
                <article
                  key={row.id}
                  className={`discussion-entry ${row.parentId ? "is-reply" : ""} ${parent ? "is-thread-reply" : ""} ${parent && visible[index + 1]?.parentId !== row.parentId ? "is-last-reply" : ""} ${children.get(row.id)?.length ? "has-replies" : ""} ${mine ? "is-mine" : ""} ${reply?.id === row.id || editing?.id === row.id ? "is-active" : ""}`}
                >
                  <div className="discussion-entry-heading">
                    <DiscussionAuthor
                      key={row.authorId}
                      userId={row.authorId}
                      courseInstructorId={courseInstructorId}
                    />
                    <time dateTime={row.createdAt}>
                      <Clock3 size={12} aria-hidden="true" />
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(new Date(row.createdAt))}
                    </time>
                  </div>
                  {editing?.id !== row.id && (
                    <div className="discussion-bubble">
                      {row.pinned && (
                        <span className="discussion-pin">
                          <Pin size={14} aria-hidden="true" />
                          Đã ghim
                        </span>
                      )}
                      {row.parentId && !parent && (
                        <blockquote>Phản hồi một thảo luận trước đó</blockquote>
                      )}
                      <p className="discussion-body">
                        <DiscussionTimestamps
                          body={plain(row.body)}
                          onSeek={onSeek}
                          duration={videoDuration}
                        />
                      </p>
                    </div>
                  )}
                  <div className="discussion-actions">
                    <button
                      type="button"
                      disabled={pending}
                      aria-expanded={reply?.id === row.id}
                      onClick={(event) => {
                        trigger.current = event.currentTarget;
                        respond(row);
                      }}
                    >
                      <Reply size={14} aria-hidden="true" />
                      Trả lời
                    </button>
                    {(mine || user?.role === "ADMIN") && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={(event) => {
                          trigger.current = event.currentTarget;
                          respond(row, true);
                        }}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Sửa
                      </button>
                    )}
                    {(mine || canModerate) && (
                      <button
                        type="button"
                        className="discussion-delete"
                        disabled={pending}
                        onClick={async () => {
                          if (
                            await alert.confirm({
                              title: "Xóa thảo luận?",
                              message: row.parentId
                                ? "Phản hồi này sẽ bị xóa."
                                : "Thảo luận và các phản hồi bên dưới sẽ bị xóa.",
                              confirmLabel: "Xóa",
                              variant: "danger",
                            })
                          )
                            void mutate(
                              () =>
                                discussionsApi.remove(row.id, {
                                  expectedVersion: row.version,
                                }),
                              () => {
                                toast.success("Đã xóa thảo luận.");
                                if (
                                  editing?.id === row.id ||
                                  reply?.id === row.id
                                )
                                  resetComposer();
                              },
                            );
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Xóa
                      </button>
                    )}
                    {canModerate && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          void mutate(() =>
                            discussionsApi.pin(row.id, {
                              pinned: !row.pinned,
                              expectedVersion: row.version,
                            }),
                          )
                        }
                      >
                        {row.pinned ? (
                          <PinOff size={14} aria-hidden="true" />
                        ) : (
                          <Pin size={14} aria-hidden="true" />
                        )}
                        {row.pinned ? "Bỏ ghim" : "Ghim"}
                      </button>
                    )}
                  </div>
                  {!lessonId &&
                    (reply?.id === row.id || editing?.id === row.id) &&
                    composer}
                </article>
              </Fragment>
            );
          })}
        </div>
        {rows.length < total && (
          <button
            type="button"
            disabled={loading || pending}
            onClick={() => {
              setLoading(true);
              setPage(page + 1);
            }}
          >
            Xem thêm thảo luận
          </button>
        )}
      </div>
      {lessonId && <div className="lesson-discussion-composer">{composer}</div>}
    </section>
  );
  return expanded ? (
    <dialog
      ref={expandedDialog}
      className="app-detail-modal lesson-discussion-modal"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        closeExpanded();
      }}
    >
      {content}
    </dialog>
  ) : (
    content
  );
}
