"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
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
} from "lucide-react";
import { discussionsApi } from "@/features/courses/moderation-api";
import type { DiscussionData } from "@/lib/contracts/course";
import { useAuthStore } from "@/store/auth-store";
import { ApiClientError } from "@/lib/api-client";
import { useAlertModal } from "@/components/modals/alert-modal";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { DiscussionAuthor } from "./discussion-author";
import { DiscussionTimestamps } from "./discussion-timestamps";

// The backend escapes angle brackets on write; render decoded text, never HTML.
function plain(body: string) {
  return body.replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
export function CourseDiscussions({
  courseId,
  lessonId,
  title = "Thảo luận khóa học",
  moderator = false,
  onSeek,
  videoDuration,
}: {
  courseId: string;
  lessonId?: string;
  title?: string;
  moderator?: boolean;
  onSeek?: (seconds: number) => void;
  videoDuration?: number;
}) {
  const user = useAuthStore((state) => state.session?.user);
  const alert = useAlertModal();
  const id = useId();
  const [rows, setRows] = useState<DiscussionData[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<DiscussionData | null>(null);
  const [editing, setEditing] = useState<DiscussionData | null>(null);
  const [notice, setNotice] = useState("");
  const drafts = useRef(new Map<string, string>());
  const busy = useRef(false);
  const compose = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const canModerate = moderator || user?.role === "ADMIN";
  useEffect(() => {
    if (reply || editing) compose.current?.focus();
  }, [reply, editing]);
  useEffect(() => {
    let active = true;
    discussionsApi
      .list(courseId, { page, limit: 20, ...(lessonId ? { lessonId } : {}) })
      .then(({ data }) => {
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
  }, [courseId, lessonId, page, reload]);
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
      editing ? `edit:${editing.id}` : reply ? `reply:${reply.id}` : "new",
    );
    setDraft(reply || editing ? (drafts.current.get("new") ?? "") : "");
    setReply(null);
    setEditing(null);
    trigger.current?.focus();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !user || loading) return;
    void mutate(
      () =>
        editing
          ? discussionsApi.update(editing.id, {
              body,
              expectedVersion: editing.version,
            })
          : discussionsApi.create(courseId, {
              body,
              ...((reply?.lessonId ?? lessonId)
                ? { lessonId: reply?.lessonId ?? lessonId }
                : {}),
              ...(reply ? { parentId: reply.parentId ?? reply.id } : {}),
            }),
      () => {
        setNotice(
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
      editing ? `edit:${editing.id}` : reply ? `reply:${reply.id}` : "new",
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
  const visible = sorted
    .filter((row) => !row.parentId || !byId.has(row.parentId))
    .flatMap((row) => [row, ...(children.get(row.id) ?? []).reverse()]);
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
      <label htmlFor={`${id}-body`}>
        {editing
          ? "Chỉnh sửa nội dung"
          : reply
            ? "Trả lời thảo luận"
            : lessonId
              ? "Đặt câu hỏi về bài học"
              : "Tạo thảo luận trong khóa học"}
      </label>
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
          {(reply || editing) && (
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
  return (
    <section className="course-discussions" aria-labelledby={`${id}-title`}>
      <header className="discussion-heading">
        <h2 id={`${id}-title`}>
          <MessageSquare size={19} aria-hidden="true" />
          {title}
        </h2>
        <button type="button" disabled={loading || pending} onClick={refresh}>
          <RefreshCw size={14} aria-hidden="true" />
          Tải lại
        </button>
      </header>
      {!inlineComposer && composer}
      <p className="discussion-notice" role="status">
        {notice}
      </p>
      {loading && <LoadingSpinner inline label="Đang tải thảo luận…" />}
      {!loading && !error && rows.length === 0 && (
        <p className="discussion-empty">
          Chưa có thảo luận{lessonId ? " cho bài học này" : " trong khóa học"}.
        </p>
      )}
      <div aria-busy={loading} className="discussion-list">
        {visible.map((row) => {
          const parent = row.parentId ? byId.get(row.parentId) : undefined;
          const mine = row.authorId === user?.id;
          return (
            <article
              key={row.id}
              className={`discussion-entry ${row.parentId ? "is-reply" : ""} ${mine ? "is-mine" : ""} ${reply?.id === row.id || editing?.id === row.id ? "is-active" : ""}`}
            >
              <div className="discussion-entry-heading">
                <DiscussionAuthor key={row.authorId} userId={row.authorId} />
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
                  {!lessonId && row.lessonId && (
                    <span className="discussion-context">
                      Thảo luận về bài học
                    </span>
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
                            if (editing?.id === row.id || reply?.id === row.id)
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
              {(reply?.id === row.id || editing?.id === row.id) && composer}
            </article>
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
    </section>
  );
}
