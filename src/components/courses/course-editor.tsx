"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, List, Trash2 } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import { paths } from "@/route/paths";
import { toast } from "@/components/shared/toast";
import {
  loadAuthoring,
  createCourseRevision,
  mutateCourseContent,
  type AuthoringData,
  type AuthoringMutationBody,
} from "@/features/courses/authoring-api";
import {
  AddTitle,
  CourseSettingsForm,
  LearningItemForm,
  TitleForm,
} from "./course-editor-forms";

type Selection =
  | { type: "course" | "review" }
  | { type: "chapter" | "lesson" | "item" | "new-item"; id: string };
const labels = {
  DRAFT: "Bản nháp",
  REJECTED: "Cần chỉnh sửa",
  IN_REVIEW: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
};
export function CourseEditor({ initial }: { initial: AuthoringData }) {
  const [data, setData] = useState(initial);
  const [selection, setSelection] = useState<Selection>({ type: "course" });
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const busy = useRef(false);
  const { course, outline, revision } = data;
  const status = revision?.status ?? course.status;
  const editable = ["DRAFT", "REJECTED"].includes(status);
  const editVersion = revision?.version ?? course.version;
  const disabled = !editable || pending || uploading || stale;
  const chapters = outline.chapters;
  const lessons = chapters.flatMap((chapter) => chapter.lessons);
  const items = lessons.flatMap((lesson) => lesson.items);
  const selectedId = "id" in selection ? selection.id : "";
  const chapter = chapters.find((row) => row.id === selectedId);
  const lesson = lessons.find((row) => row.id === selectedId);
  const item = items.find((row) => row.id === selectedId);
  const contextLesson =
    lesson ?? lessons.find((row) => row.id === item?.lessonId);
  const contextChapter =
    chapter ??
    chapters.find((row) =>
      row.lessons.some((entry) => entry.id === contextLesson?.id),
    );
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty || uploading) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, uploading]);
  function leave() {
    return (
      !uploading &&
      !pending &&
      (!dirty ||
        window.confirm("Bạn có thay đổi chưa lưu. Bỏ thay đổi để tiếp tục?"))
    );
  }
  function select(next: Selection) {
    if (!leave()) return;
    setSelection(next);
    setDirty(false);
    setMenu(false);
    setError(null);
  }
  async function reload() {
    if (!leave()) return;
    setPending(true);
    try {
      setData(await loadAuthoring(course.id, revision?.id));
      setStale(false);
      setDirty(false);
      setError(null);

      toast.info("Đã tải lại dữ liệu.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không tải được dữ liệu.",
      );
    } finally {
      setPending(false);
    }
  }
  async function mutate(
    path: string,
    method: "POST" | "PATCH" | "PUT" | "DELETE",
    body: AuthoringMutationBody,
    next?: Selection,
  ) {
    if (disabled || busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);

    let committed = false;
    try {
      const contentPath =
        /^(chapters|lessons|learning-items)\//.test(path) ||
        /^courses\/[^/]+\/chapters(?:\/|$)/.test(path);
      await mutateCourseContent(
        path,
        method,
        revision && contentPath ? { ...body, revisionId: revision.id } : body,
      );
      committed = true;
      const updated = await loadAuthoring(course.id, revision?.id);
      setData(updated);
      setDirty(false);
      if (next) setSelection(next);
      const entity = /learning-items|\/items(?:\/|$)/.test(path)
        ? "nội dung bài học"
        : /lessons/.test(path)
          ? "bài học"
          : /chapters/.test(path)
            ? "chương"
            : "thông tin khóa học";
      const notice = path.endsWith("/submit-review")
        ? "Đã gửi khóa học chờ duyệt."
        : method === "DELETE"
          ? `Đã xóa ${entity}.`
          : method === "POST"
            ? `Đã thêm ${entity}.`
            : path.endsWith("/order")
              ? "Đã cập nhật thứ tự."
              : `Đã lưu ${entity}.`;

      toast.success(notice);
      return true;
    } catch (cause) {
      if (
        committed ||
        (cause instanceof ApiClientError && cause.status === 409)
      )
        setStale(true);
      setError(
        committed
          ? "Thao tác đã được lưu nhưng chưa tải được dữ liệu mới. Tải lại trước khi sửa tiếp."
          : cause instanceof ApiClientError && cause.status === 409
            ? "Dữ liệu đã thay đổi hoặc trạng thái không cho phép thao tác. Nội dung đang nhập được giữ lại; tải lại dữ liệu trước khi sửa tiếp."
            : cause instanceof Error
              ? cause.message
              : "Không thể lưu thay đổi.",
      );
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  async function add(path: string, title: string) {
    if (!leave()) return false;
    setDirty(false);
    return mutate(path, "POST", { title });
  }
  async function remove(
    kind: "chapters" | "lessons" | "learning-items",
    id: string,
    version: number,
  ) {
    if (
      (kind === "chapters" &&
        chapters.find((row) => row.id === id)?.lessons.length) ||
      (kind === "lessons" && lessons.find((row) => row.id === id)?.items.length)
    ) {
      setError("Hãy xóa nội dung con trước khi xóa chương hoặc bài.");
      return;
    }
    if (
      !leave() ||
      !window.confirm(
        "Xóa mục này? Mục đã xóa không thể khôi phục từ giao diện.",
      )
    )
      return;
    setDirty(false);
    await mutate(
      `${kind}/${id}`,
      "DELETE",
      { expectedVersion: version },
      { type: "course" },
    );
  }
  async function move(
    path: string,
    siblings: { id: string }[],
    index: number,
    delta: number,
  ) {
    if (!leave()) return;
    const ids = siblings.map((row) => row.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    setDirty(false);
    await mutate(path, "PUT", {
      orderedIds: ids,
      expectedVersion: editVersion,
    });
  }
  function ordering(
    path: string,
    siblings: { id: string }[],
    index: number,
    title: string,
  ) {
    return (
      <span className="editor-order-actions">
        <button
          type="button"
          disabled={disabled || index === 0}
          aria-label={`Đưa ${title} lên`}
          onClick={() => void move(path, siblings, index, -1)}
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          disabled={disabled || index === siblings.length - 1}
          aria-label={`Đưa ${title} xuống`}
          onClick={() => void move(path, siblings, index, 1)}
        >
          <ArrowDown size={14} />
        </button>
      </span>
    );
  }
  const id = encodeURIComponent(course.id);
  async function createRevision() {
    if (!leave() || busy.current || stale) return;
    busy.current = true;
    setPending(true);
    setError(null);
    let committed = false;
    try {
      const { data: created } = await createCourseRevision(course.id, {
        baseContentVersion: course.contentVersion,
        updateType: "NORMAL",
        migrationPolicy: "KEEP_ENROLLED_VERSION",
      });
      committed = true;
      setData(await loadAuthoring(course.id, created.id));
      setSelection({ type: "review" });
      setDirty(false);

      toast.success("Đã tạo bản sửa giáo trình.");
    } catch (cause) {
      setStale(true);
      setError(
        committed
          ? "Đã tạo bản sửa nhưng chưa tải được giáo trình. Tải lại dữ liệu trước khi tiếp tục."
          : cause instanceof Error
            ? cause.message
            : "Không tạo được bản sửa.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <div className="course-editor">
      <header className="editor-header">
        <Link
          href={paths.instructorCourses}
          onClick={(event) => {
            if (!leave()) event.preventDefault();
          }}
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Quản lý khóa học
        </Link>
        <h1>{course.title}</h1>
        <span
          className={`dashboard-course-status status-${status.toLowerCase()}`}
        >
          {revision ? `Bản sửa · ${labels[status]}` : labels[status]}
        </span>
        <span className="editor-save-state" role="status">
          {pending
            ? "Đang lưu…"
            : uploading
              ? "Đang upload…"
              : dirty
                ? "Chưa lưu"
                : null}
        </span>
        <button
          className="course-curriculum-toggle"
          type="button"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="editor-tree"
        >
          <List size={18} />
          Giáo trình
        </button>
        {editable && (
          <button
            type="button"
            className="course-action"
            disabled={pending || uploading || stale}
            onClick={() => select({ type: "review" })}
          >
            Gửi duyệt
          </button>
        )}
        {course.status === "PUBLISHED" &&
          (!revision || revision.status === "PUBLISHED") && (
            <button
              type="button"
              className="course-action"
              disabled={pending || uploading || stale}
              onClick={() => void createRevision()}
            >
              Tạo bản sửa giáo trình
            </button>
          )}
      </header>
      {(revision || !editable) && (
        <p className="editor-readonly" role="status">
          {revision
            ? `Bạn đang xem bản sửa giáo trình${status === "IN_REVIEW" ? " đang chờ duyệt, chỉ có thể xem" : status === "REJECTED" ? " bị từ chối, có thể chỉnh sửa và gửi lại" : status === "PUBLISHED" ? " đã được xuất bản, chỉ có thể xem" : ""}. Thông tin tổng quan chưa hỗ trợ chỉnh sửa qua bản sửa.`
            : course.status === "PUBLISHED"
              ? "Đang xem giáo trình đã xuất bản. Tạo bản sửa để chỉnh nội dung và gửi duyệt lại."
              : "Khóa học đang chờ duyệt. Nội dung hiện ở chế độ chỉ xem."}
        </p>
      )}
      <div className="editor-grid">
        <aside
          id="editor-tree"
          className={`editor-tree ${menu ? "is-open" : ""}`}
        >
          <button
            type="button"
            className={selection.type === "course" ? "is-active" : ""}
            onClick={() => select({ type: "course" })}
          >
            Thông tin khóa học
          </button>
          <h2>Giáo trình</h2>
          {chapters.map((row, index) => (
            <details key={row.id} open>
              <summary>{row.title}</summary>
              <div className="editor-tree-actions">
                <button
                  type="button"
                  onClick={() => select({ type: "chapter", id: row.id })}
                >
                  Sửa chương
                </button>
                {ordering(
                  `courses/${id}/chapters/order`,
                  chapters,
                  index,
                  row.title,
                )}
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Xóa chương ${row.title}`}
                  onClick={() => void remove("chapters", row.id, row.version)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {row.lessons.map((entry, lessonIndex) => (
                <div key={entry.id} className="editor-tree-lesson">
                  <div className="editor-lesson-row">
                    <button
                      type="button"
                      className={selectedId === entry.id ? "is-active" : ""}
                      onClick={() => select({ type: "lesson", id: entry.id })}
                    >
                      {entry.title}
                    </button>
                    {ordering(
                      `chapters/${row.id}/lessons/order`,
                      row.lessons,
                      lessonIndex,
                      entry.title,
                    )}
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={`Xóa bài ${entry.title}`}
                      onClick={() =>
                        void remove("lessons", entry.id, entry.version)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <ul>
                    {entry.items.map((content, itemIndex) => (
                      <li key={content.id}>
                        <button
                          type="button"
                          className={
                            selectedId === content.id ? "is-active" : ""
                          }
                          onClick={() =>
                            select({ type: "item", id: content.id })
                          }
                        >
                          {content.title}
                        </button>
                        {ordering(
                          `lessons/${entry.id}/items/order`,
                          entry.items,
                          itemIndex,
                          content.title,
                        )}
                        <button
                          type="button"
                          disabled={disabled}
                          aria-label={`Xóa nội dung ${content.title}`}
                          onClick={() =>
                            void remove(
                              "learning-items",
                              content.id,
                              content.version,
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    className="editor-add-button"
                    type="button"
                    disabled={disabled}
                    onClick={() => select({ type: "new-item", id: entry.id })}
                  >
                    + Thêm nội dung
                  </button>
                </div>
              ))}
              <AddTitle
                label="Thêm bài"
                disabled={disabled}
                onAdd={(title) => add(`chapters/${row.id}/lessons`, title)}
              />
            </details>
          ))}
          <AddTitle
            label="Thêm chương"
            disabled={disabled}
            onAdd={(title) => add(`courses/${id}/chapters`, title)}
          />
        </aside>
        <main className="editor-main">
          {contextChapter && (
            <nav
              className="editor-context"
              aria-label="Vị trí trong giáo trình"
            >
              <button
                type="button"
                onClick={() =>
                  select({ type: "chapter", id: contextChapter.id })
                }
              >
                {contextChapter.title}
              </button>
              {contextLesson && (
                <>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() =>
                      select({ type: "lesson", id: contextLesson.id })
                    }
                  >
                    {contextLesson.title}
                  </button>
                </>
              )}
              {(item || selection.type === "new-item") && (
                <>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page">
                    {item?.title ?? "Thêm nội dung"}
                  </span>
                </>
              )}
            </nav>
          )}
          {error && (
            <div className="editor-error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                disabled={pending || uploading}
                onClick={() => void reload()}
              >
                Tải lại dữ liệu
              </button>
            </div>
          )}
          <div
            key={`${revision?.id ?? course.id}:${selection.type}:${selectedId}:${editVersion}`}
          >
            {selection.type === "course" && (
              <CourseSettingsForm
                course={course}
                disabled={
                  disabled || !!revision || course.status === "PUBLISHED"
                }
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  await mutate(`courses/${id}`, "PATCH", {
                    ...body,
                    expectedVersion: course.version,
                  });
                }}
              />
            )}
            {selection.type === "chapter" && chapter && (
              <TitleForm
                title={chapter.title}
                heading="Thông tin chương"
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onSave={async (title) => {
                  await mutate(`chapters/${chapter.id}`, "PATCH", {
                    title,
                    expectedVersion: chapter.version,
                  });
                }}
              />
            )}
            {selection.type === "lesson" && lesson && (
              <TitleForm
                title={lesson.title}
                heading="Thông tin bài học"
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onSave={async (title) => {
                  await mutate(`lessons/${lesson.id}`, "PATCH", {
                    title,
                    expectedVersion: lesson.version,
                  });
                }}
              />
            )}
            {selection.type === "item" && item && (
              <LearningItemForm
                courseId={course.id}
                revisionId={revision?.id}
                item={item}
                onCancel={() => select({ type: "lesson", id: item.lessonId })}
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  await mutate(`learning-items/${item.id}`, "PATCH", {
                    ...body,
                    expectedVersion: item.version,
                  });
                }}
              />
            )}
            {selection.type === "new-item" && lesson && (
              <LearningItemForm
                courseId={course.id}
                revisionId={revision?.id}
                onCancel={() => select({ type: "lesson", id: lesson.id })}
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  await mutate(`lessons/${lesson.id}/items`, "POST", body, {
                    type: "lesson",
                    id: lesson.id,
                  });
                }}
              />
            )}
            {selection.type === "review" && (
              <section className="editor-review">
                <h2>Kiểm tra trước khi gửi duyệt</h2>
                <dl>
                  <div>
                    <dt>Khóa học</dt>
                    <dd>{course.title}</dd>
                  </div>
                  <div>
                    <dt>Giáo trình</dt>
                    <dd>
                      {chapters.length} chương · {lessons.length} bài ·{" "}
                      {items.length} nội dung
                    </dd>
                  </div>
                </dl>
                <p>
                  {revision
                    ? "Sau khi gửi, bản sửa chuyển sang chờ duyệt và tạm khóa chỉnh sửa. Bản đang xuất bản tiếp tục phục vụ học viên."
                    : "Sau khi gửi, khóa học chuyển sang chờ duyệt và tạm khóa chỉnh sửa."}
                </p>
                {revision && (
                  <p>
                    Thông báo cập nhật được tạo khi bản sửa được duyệt. Hiện
                    thông báo chỉ ghi nhận phiên bản mới, chưa hỗ trợ nhập mô tả
                    thay đổi.
                  </p>
                )}
                <ol>
                  {chapters.map((row) => (
                    <li key={row.id}>
                      <strong>{row.title}</strong>
                      <ul>
                        {row.lessons.map((entry) => (
                          <li key={entry.id}>
                            {entry.title} · {entry.items.length} nội dung
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="course-action"
                  disabled={disabled}
                  onClick={() =>
                    void mutate(
                      revision
                        ? `course-revisions/${encodeURIComponent(revision.id)}/submit-review`
                        : `courses/${id}/submit-review`,
                      "POST",
                      { expectedVersion: editVersion },
                      { type: "course" },
                    )
                  }
                >
                  Xác nhận gửi duyệt
                </button>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
