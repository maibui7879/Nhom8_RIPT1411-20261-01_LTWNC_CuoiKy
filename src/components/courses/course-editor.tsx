"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAlertModal } from "@/components/modals/alert-modal";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, List, PanelLeft } from "lucide-react";
import { CourseEditorWorkspace } from "./course-editor-workspace";
import { ApiClientError } from "@/lib/api-client";
import {
  authoringErrorMessage,
  authoringValidationIssues,
} from "@/features/courses/authoring-error";
import { paths } from "@/route/paths";
import { toast } from "@/components/shared/toast";
import { CourseCompletionForm } from "./course-completion-form";
import {
  checkCourseQuizzes,
  reviewReadinessAlert,
} from "@/features/courses/review-readiness";
import { CourseQuizDraft, type CourseQuizRecovery } from "./course-quiz-draft";
import { QuizEdit } from "@/features/quiz/quiz-edit";
import {
  CourseCurriculumTree,
  type CurriculumSelection,
} from "./course-curriculum-tree";
import {
  loadAuthoring,
  createCourseRevision,
  authoringApi,
  type AuthoringData,
  type AuthoringMutationResult,
  type ContentOrderTarget,
} from "@/features/courses/authoring-api";
import type { QuizData } from "@/lib/contracts/quiz";
import {
  AddTitle,
  CourseSettingsForm,
  LearningItemForm,
  TitleForm,
} from "./course-editor-forms";

type Selection = CurriculumSelection;
const labels = {
  DRAFT: "Bản nháp",
  REJECTED: "Cần chỉnh sửa",
  IN_REVIEW: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
};
export function CourseEditor({
  initial,
  initialSelection,
  initialQuizTab,
}: {
  initial: AuthoringData;
  initialSelection?: Selection;
  initialQuizTab?: string;
}) {
  const router = useRouter();
  const { confirm, alert } = useAlertModal();
  const [data, setData] = useState(initial);
  const [focusQuizQuestions, setFocusQuizQuestions] = useState(
    initialQuizTab === "questions",
  );
  const defaultSelection: Selection =
    initialSelection ??
    (initial.outline.chapters.length === 0 &&
    ["DRAFT", "REJECTED"].includes(
      initial.revision?.status ?? initial.course.status,
    )
      ? { type: "new-chapter" }
      : { type: "course" });
  const [selection, setSelection] = useState<Selection>(defaultSelection);
  const [dirty, setDirty] = useState(false);
  const [quizDirty, setQuizDirty] = useState(false);
  const [quizStatus, setQuizStatus] = useState<Pick<
    QuizData,
    "id" | "status"
  > | null>(null);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<ApiClientError | null>(null);
  const [menu, setMenu] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarToggle = useRef<HTMLButtonElement>(null);
  const mobileSidebarToggle = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const [quizRecovery] = useState<CourseQuizRecovery>(() => new Map());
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
  const selectedQuizId =
    selection.type === "item" && item?.type === "QUIZ"
      ? item.quizId
      : selection.type === "chapter-quiz"
        ? contextChapter?.endSectionQuiz?.quizId
        : undefined;
  const creatingQuiz =
    !selectedQuizId &&
    (selection.type === "lesson-quiz" || selection.type === "chapter-quiz");
  const unfinishedQuiz =
    editable &&
    ((quizStatus?.status === "DRAFT" &&
      (creatingQuiz || quizStatus.id === selectedQuizId)) ||
      (creatingQuiz && dirty));
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("editor", selection.type);
    if ("id" in selection) params.set("editorId", selection.id);
    else params.delete("editorId");
    if ("contentType" in selection && selection.contentType) {
      params.set("contentType", selection.contentType);
    } else {
      params.delete("contentType");
    }
    if (focusQuizQuestions) params.set("quizTab", "questions");
    else params.delete("quizTab");
    // Selection is already local. A router navigation would reload the entire outline.
    const search = "?" + params.toString();
    if (window.location.search !== search)
      window.history.replaceState(null, "", search + window.location.hash);
  }, [focusQuizQuestions, selection]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty || quizDirty || uploading) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, quizDirty, uploading]);
  async function leave(leavingQuiz = true) {
    if (uploading || pending) return false;
    if (leavingQuiz && unfinishedQuiz)
      return confirm({
        title: "Bạn chưa hoàn thành Quiz",
        message:
          dirty || quizDirty
            ? "Phần đã lưu vẫn được giữ lại. Các thay đổi chưa lưu sẽ mất nếu bạn rời Quiz."
            : "Quiz đã lưu sẽ vẫn là bản nháp. Bạn có thể quay lại hoàn tất trước khi gửi duyệt.",
        confirmLabel: "Bỏ dở",
        cancelLabel: "Tiếp tục làm Quiz",
        variant: "warning",
      });
    return (
      !(dirty || quizDirty) ||
      confirm({
        title: "Bỏ thay đổi chưa lưu?",
        message: "Các thay đổi chưa lưu sẽ bị mất nếu bạn tiếp tục.",
        confirmLabel: "Bỏ thay đổi",
        variant: "warning",
      })
    );
  }
  async function select(next: Selection) {
    if (
      next.type === selection.type &&
      (!("id" in next) ||
        (next.id === selectedId &&
          "id" in selection &&
          next.contentType === selection.contentType))
    )
      return;
    if (!(await leave())) return;
    setSelection(next);
    setQuizStatus(null);
    setFocusQuizQuestions(false);
    setDirty(false);
    setQuizDirty(false);
    setMenu(false);
    setError(null);
  }
  async function reload() {
    if (!(await leave(false))) return;
    setPending(true);
    try {
      setData(await loadAuthoring(course.id, revision?.id));
      setStale(false);
      setDirty(false);
      setError(null);

      toast.info("Đã tải lại dữ liệu.");
    } catch (cause) {
      setErrorInfo(cause instanceof ApiClientError ? cause : null);
      setError(
        cause instanceof Error ? cause.message : "Không tải được dữ liệu.",
      );
    } finally {
      setPending(false);
    }
  }
  async function mutate(
    action: () => Promise<AuthoringMutationResult>,
    options: {
      event?:
        | "create-chapter"
        | "create-lesson"
        | "create-item"
        | "delete"
        | "reorder"
        | "submit-review";
      entity?: string;
      next?: Selection;
    } = {},
  ) {
    if (disabled || busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);

    let committed = false;
    try {
      const response = await action();
      committed = true;
      if (options.event === "submit-review") {
        setDirty(false);
        setStale(true);
        toast.success(
          revision
            ? "Đã gửi bản cập nhật chờ duyệt."
            : "Đã gửi khóa học chờ duyệt.",
        );
        router.replace(
          revision
            ? paths.editCourse(course.id, revision.id)
            : `${paths.instructorCourses}?status=IN_REVIEW`,
        );
        router.refresh();
        return true;
      }
      const updated = await loadAuthoring(course.id, revision?.id);
      setData(updated);
      setDirty(false);
      if (options.next) setSelection(options.next);
      else if (response?.data && "id" in response.data) {
        if (options.event === "create-chapter") {
          setSelection({ type: "new-lesson", id: response.data.id });
        } else if (options.event === "create-lesson") {
          setSelection({ type: "new-item", id: response.data.id });
        } else if (options.event === "create-item") {
          setSelection({ type: "item", id: response.data.id });
        }
      }
      setMenu(false);
      const entity = options.entity ?? "thay đổi";
      const notice =
        options.event === "delete"
          ? `Đã xóa ${entity}.`
          : options.event?.startsWith("create-")
            ? `Đã thêm ${entity}.`
            : options.event === "reorder"
              ? "Đã cập nhật thứ tự."
              : `Đã lưu ${entity}.`;

      toast.success(notice);
      return true;
    } catch (cause) {
      if (options.event === "submit-review") {
        const warning = reviewReadinessAlert(cause);
        if (warning) {
          await alert(warning);
          return false;
        }
      }
      setErrorInfo(cause instanceof ApiClientError ? cause : null);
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
            : authoringErrorMessage(cause),
      );
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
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
      !(await leave()) ||
      !(await confirm({
        title: "Xóa nội dung?",
        message: "Mục đã xóa không thể khôi phục từ giao diện.",
        confirmLabel: "Xóa",
        variant: "danger",
      }))
    )
      return;
    setDirty(false);
    const body = { expectedVersion: version, revisionId: revision?.id };
    await mutate(
      () =>
        kind === "chapters"
          ? authoringApi.deleteChapter(id, body)
          : kind === "lessons"
            ? authoringApi.deleteLesson(id, body)
            : authoringApi.deleteItem(id, body),
      {
        event: "delete",
        entity:
          kind === "chapters"
            ? "chương"
            : kind === "lessons"
              ? "bài học"
              : "nội dung",
        next: { type: "course" },
      },
    );
  }
  async function move(
    target: ContentOrderTarget,
    siblings: { id: string }[],
    index: number,
    destination: number,
  ) {
    if (!(await leave(false))) return;
    const ids = siblings.map((row) => row.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(destination, 0, moved);
    setDirty(false);
    const body = {
      orderedIds: ids,
      expectedVersion: editVersion,
      revisionId: revision?.id,
    };
    await mutate(
      () =>
        target.kind === "chapters"
          ? authoringApi.reorderChapters(target.parentId, body)
          : target.kind === "lessons"
            ? authoringApi.reorderLessons(target.parentId, body)
            : authoringApi.reorderItems(target.parentId, body),
      { event: "reorder" },
    );
  }
  function ordering(
    target: ContentOrderTarget,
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
          onClick={() => void move(target, siblings, index, index - 1)}
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          disabled={disabled || index === siblings.length - 1}
          aria-label={`Đưa ${title} xuống`}
          onClick={() => void move(target, siblings, index, index + 1)}
        >
          <ArrowDown size={14} />
        </button>
      </span>
    );
  }
  async function createRevision() {
    if (!(await leave()) || busy.current || stale) return;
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
      setErrorInfo(cause instanceof ApiClientError ? cause : null);
      setStale(true);
      setError(
        committed
          ? "Đã tạo bản sửa nhưng chưa tải được giáo trình. Tải lại dữ liệu trước khi tiếp tục."
          : authoringErrorMessage(cause),
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <div className="course-editor">
      <header className="editor-header">
        <button
          className="editor-sidebar-toggle"
          ref={sidebarToggle}
          type="button"
          onClick={() => setSidebarCollapsed((current) => !current)}
          aria-expanded={!sidebarCollapsed}
          aria-controls="editor-tree"
          title={sidebarCollapsed ? "Hiện giáo trình" : "Ẩn giáo trình"}
        >
          <PanelLeft size={18} aria-hidden="true" />
          Giáo trình
        </button>
        <button
          className="course-curriculum-toggle"
          ref={mobileSidebarToggle}
          type="button"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="editor-tree"
        >
          <List size={18} aria-hidden="true" />
          Giáo trình
        </button>
        <Link
          href={paths.manageCourse(course.id)}
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            void leave().then((allowed) => {
              if (allowed) router.push(paths.manageCourse(course.id));
            });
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
              ? "Đang xử lý…"
              : dirty || quizDirty
                ? "Chưa lưu"
                : null}
        </span>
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
      <CourseEditorWorkspace
        open={!sidebarCollapsed}
        onCollapse={() => {
          setSidebarCollapsed(true);
          sidebarToggle.current?.focus();
        }}
        mobileOpen={menu}
        onMobileClose={() => {
          setMenu(false);
          mobileSidebarToggle.current?.focus();
        }}
        sidebar={
          <CourseCurriculumTree
            quizzes={data.quizzes}
            chapters={chapters}
            courseId={course.id}
            selection={selection}
            disabled={disabled}
            navigationBusy={pending || uploading}
            onSelect={select}
            onDelete={(kind, itemId, version) =>
              void remove(kind, itemId, version)
            }
            renderOrder={ordering}
            onMove={move}
          />
        }
      >
        <main className="editor-main">
          {revision ? (
            <div className="editor-readonly editor-version-notice">
              <p>
                <strong>Đang xem:</strong>{" "}
                {revision.contentVersion
                  ? `Phiên bản v${revision.contentVersion}`
                  : `Bản cập nhật từ v${revision.baseContentVersion}`}
                {" · "}
                {labels[revision.status]}
                {revision.submittedAt && (
                  <>
                    {" · Đã gửi "}
                    <time dateTime={revision.submittedAt}>
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "medium",
                        timeZone: "Asia/Ho_Chi_Minh",
                      }).format(new Date(revision.submittedAt))}
                    </time>
                  </>
                )}
              </p>
              {course.status === "PUBLISHED" &&
                revision.contentVersion !== course.contentVersion && (
                  <Link
                    className="dashboard-text-link"
                    href={paths.manageCourse(course.id)}
                  >
                    Xem bản đã xuất bản (v{course.contentVersion})
                  </Link>
                )}
            </div>
          ) : !editable ? (
            <p className="editor-readonly editor-version-notice">
              {course.status === "PUBLISHED"
                ? `Đang xem bản đã xuất bản v${course.contentVersion}. Tạo bản sửa để chỉnh nội dung và gửi duyệt lại.`
                : "Khóa học đang chờ duyệt. Nội dung hiện ở chế độ chỉ xem."}
            </p>
          ) : null}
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
              {(item ||
                selection.type === "new-item" ||
                selection.type === "new-lesson") && (
                <>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page">
                    {selection.type === "new-lesson"
                      ? "Thêm bài học"
                      : (item?.title ?? "Thêm nội dung")}
                  </span>
                </>
              )}
            </nav>
          )}
          {error && (
            <div className="editor-error" role="alert">
              <p>{error}</p>
              {errorInfo && (
                <details>
                  <summary>Chi tiết lỗi</summary>
                  <p>
                    HTTP {errorInfo.status} ·{" "}
                    {errorInfo.code ?? "UNKNOWN_ERROR"}
                  </p>
                  {errorInfo.requestId && (
                    <p>Mã yêu cầu: {errorInfo.requestId}</p>
                  )}
                  {authoringValidationIssues(errorInfo).map((issue, index) => (
                    <p key={index}>{issue}</p>
                  ))}
                </details>
              )}
              {(stale || !errorInfo) && (
                <button
                  type="button"
                  disabled={pending || uploading}
                  onClick={() => void reload()}
                >
                  Tải lại dữ liệu
                </button>
              )}
            </div>
          )}
          {selectedQuizId && contextChapter && (
            <QuizEdit
              key={selectedQuizId}
              quizId={selectedQuizId}
              viewerId={course.instructorId}
              courseLocation={{
                courseId: course.id,
                courseTitle: course.title,
                chapterId: contextChapter.id,
                chapterTitle: contextChapter.title,
                lessonId:
                  selection.type === "item"
                    ? (contextLesson?.id ?? null)
                    : null,
                lessonTitle:
                  selection.type === "item"
                    ? (contextLesson?.title ?? null)
                    : null,
                placement: selection.type === "item" ? "LESSON" : "SECTION_END",
                revisionId: revision?.id ?? null,
              }}
              disabled={!editable || pending || stale}
              onDirtyChange={setQuizDirty}
              onBusyChange={setUploading}
              onStatusChange={setQuizStatus}
              externalDirty={dirty}
              onPublished={setData}
              initialTabId={focusQuizQuestions ? "questions" : undefined}
              onBack={() =>
                void select({
                  type: selection.type === "item" ? "lesson" : "chapter",
                  id:
                    selection.type === "item"
                      ? contextLesson!.id
                      : contextChapter.id,
                })
              }
              configurationExtra={
                item?.type === "QUIZ" && selection.type === "item" ? (
                  <details className="course-quiz-item-settings">
                    <summary>Thông tin nội dung trong bài học</summary>
                    <LearningItemForm
                      key={`${item.id}:${item.version}`}
                      quizMetadataOnly
                      courseId={course.id}
                      revisionId={revision?.id}
                      item={item}
                      disabled={disabled}
                      onDirty={() => setDirty(true)}
                      onBusy={setUploading}
                      onCancel={() =>
                        void select({ type: "lesson", id: item.lessonId })
                      }
                      onSave={async (body) => {
                        await mutate(
                          () =>
                            authoringApi.updateItem(item.id, {
                              ...body,
                              expectedVersion: item.version,
                              revisionId: revision?.id,
                            }),
                          { entity: "nội dung" },
                        );
                      }}
                    />
                  </details>
                ) : undefined
              }
            />
          )}
          {!selectedQuizId &&
            (selection.type === "chapter-quiz" ||
              selection.type === "lesson-quiz") &&
            contextChapter && (
              <CourseQuizDraft
                key={`${revision?.id ?? course.id}:${selection.type}:${selectedId}`}
                location={{
                  courseId: course.id,
                  courseTitle: course.title,
                  chapterId: contextChapter.id,
                  chapterTitle: contextChapter.title,
                  placement:
                    selection.type === "lesson-quiz" ? "LESSON" : "SECTION_END",
                  lessonId:
                    selection.type === "lesson-quiz"
                      ? (contextLesson?.id ?? null)
                      : null,
                  lessonTitle:
                    selection.type === "lesson-quiz"
                      ? (contextLesson?.title ?? null)
                      : null,
                  revisionId: revision?.id ?? null,
                }}
                instructorId={course.instructorId}
                linkedQuizId={
                  selection.type === "chapter-quiz"
                    ? contextChapter.endSectionQuiz?.quizId
                    : undefined
                }
                recovery={quizRecovery}
                disabled={!editable || pending || stale}
                onBusy={setUploading}
                onDirty={() => setDirty(true)}
                onDirtyChange={setDirty}
                onStatusChange={setQuizStatus}
                onBack={() =>
                  void select({
                    type:
                      selection.type === "lesson-quiz" ? "lesson" : "chapter",
                    id: selectedId,
                  })
                }
                onContentType={
                  selection.type === "lesson-quiz"
                    ? (contentType) =>
                        void select({
                          type: "new-item",
                          id: selectedId,
                          contentType,
                        })
                    : undefined
                }
                onLinked={({ authoring, itemId }) => {
                  setData(authoring);
                  setFocusQuizQuestions(true);
                  setDirty(false);
                  setStale(false);
                  if (itemId) setSelection({ type: "item", id: itemId });
                }}
              />
            )}
          <div
            key={`${revision?.id ?? course.id}:${selection.type}:${selectedId}:${"contentType" in selection ? (selection.contentType ?? "") : ""}:${editVersion}`}
          >
            {(selection.type === "completion" ||
              selection.type === "chapter-policy" ||
              selection.type === "review") && (
              <CourseCompletionForm
                courseId={course.id}
                revisionId={revision?.id}
                version={editVersion}
                chapters={chapters}
                initialChapterId={
                  selection.type === "chapter-policy" ? selection.id : undefined
                }
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onSave={(body) =>
                  mutate(
                    () =>
                      authoringApi.updateCompletionPolicy(
                        course.id,
                        body,
                        revision?.id,
                      ),
                    { entity: "điều kiện hoàn thành và chứng chỉ" },
                  )
                }
              />
            )}
            {selection.type === "new-chapter" && (
              <AddTitle
                kind="chapter"
                context={course.title}
                position={chapters.length + 1}
                disabled={disabled}
                pending={pending}
                onDirty={() => setDirty(true)}
                onCancel={() => select({ type: "course" })}
                onAdd={(title) =>
                  mutate(
                    () =>
                      authoringApi.createChapter(course.id, {
                        title,
                        revisionId: revision?.id,
                      }),
                    { event: "create-chapter", entity: "chương" },
                  )
                }
              />
            )}
            {selection.type === "new-lesson" && chapter && (
              <AddTitle
                kind="lesson"
                context={`${course.title} / Chương ${chapters.indexOf(chapter) + 1}: ${chapter.title}`}
                position={chapter.lessons.length + 1}
                disabled={disabled}
                pending={pending}
                onDirty={() => setDirty(true)}
                onCancel={() => select({ type: "chapter", id: chapter.id })}
                onAdd={(title) =>
                  mutate(
                    () =>
                      authoringApi.createLesson(chapter.id, {
                        title,
                        revisionId: revision?.id,
                      }),
                    { event: "create-lesson", entity: "bài học" },
                  )
                }
              />
            )}
            {selection.type === "course" && (
              <CourseSettingsForm
                course={course}
                disabled={
                  disabled || !!revision || course.status === "PUBLISHED"
                }
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  const saved = await mutate(
                    () =>
                      authoringApi.updateCourse(course.id, {
                        ...body,
                        expectedVersion: course.version,
                      }),
                    { entity: "thông tin khóa học" },
                  );
                  if (saved) setSelection({ type: "new-chapter" });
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
                  await mutate(
                    () =>
                      authoringApi.updateChapter(chapter.id, {
                        title,
                        expectedVersion: chapter.version,
                        revisionId: revision?.id,
                      }),
                    { entity: "chương" },
                  );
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
                  await mutate(
                    () =>
                      authoringApi.updateLesson(lesson.id, {
                        title,
                        expectedVersion: lesson.version,
                        revisionId: revision?.id,
                      }),
                    { entity: "bài học" },
                  );
                }}
              />
            )}
            {selection.type === "item" && item && item.type !== "QUIZ" && (
              <LearningItemForm
                courseId={course.id}
                revisionId={revision?.id}
                item={item}
                onCancel={() => select({ type: "lesson", id: item.lessonId })}
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  await mutate(
                    () =>
                      authoringApi.updateItem(item.id, {
                        ...body,
                        expectedVersion: item.version,
                        revisionId: revision?.id,
                      }),
                    { entity: "nội dung" },
                  );
                }}
              />
            )}
            {selection.type === "new-item" && lesson && (
              <LearningItemForm
                courseId={course.id}
                revisionId={revision?.id}
                initialType={selection.contentType}
                onCreateQuiz={() =>
                  void select({ type: "lesson-quiz", id: lesson.id })
                }
                onCancel={() => select({ type: "lesson", id: lesson.id })}
                disabled={disabled}
                onDirty={() => setDirty(true)}
                onBusy={setUploading}
                onSave={async (body) => {
                  await mutate(
                    () =>
                      authoringApi.createItem(lesson.id, {
                        ...body,
                        revisionId: revision?.id,
                      }),
                    { event: "create-item", entity: "nội dung bài học" },
                  );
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
                  disabled={disabled || dirty}
                  onClick={() =>
                    void mutate(
                      async () => {
                        await authoringApi.checkReviewReadiness(
                          course.id,
                          revision?.id,
                        );
                        await checkCourseQuizzes(outline);
                        return revision
                          ? authoringApi.submitRevisionReview(revision.id, {
                              expectedVersion: editVersion,
                            })
                          : authoringApi.submitCourseReview(course.id, {
                              expectedVersion: editVersion,
                            });
                      },
                      { event: "submit-review" },
                    )
                  }
                >
                  Xác nhận gửi duyệt
                </button>
              </section>
            )}
          </div>
        </main>
      </CourseEditorWorkspace>
    </div>
  );
}
