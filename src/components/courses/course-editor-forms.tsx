"use client";
import { useId, useState, type FormEvent } from "react";
import { Video, FileText, ClipboardCheck } from "lucide-react";
import type { Course, CreateCourseInput } from "@/lib/types";
import type { CreateLearningItemRequest } from "@/lib/contracts/course";
import type { LearningItem } from "@/features/courses/learning-types";
import { CourseUpload } from "./course-upload";
import { ImageUpload } from "@/components/shared/image-upload";
import { MultiValueInput } from "@/components/shared/multi-value-input";
import {
  categorySuggestions,
  CourseFieldDropdown,
} from "./course-field-options";
import { uploadCourseImage } from "@/lib/cloudinary/course-image";
import { CourseContent } from "./course-content";
import { CourseLearnerInfo } from "./course-learner-info";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}
function lines(form: FormData, key: string) {
  const values = [
    ...new Set(
      text(form, key)
        .split("\n")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];
  if (values.length > 50 || values.some((value) => value.length > 500))
    throw new Error("Mỗi mục tối đa 50 dòng, mỗi dòng tối đa 500 ký tự.");
  return values;
}

export function CourseSettingsForm({
  course,
  disabled,
  onSave,
  onDirty,
  onBusy,
}: {
  course: Course;
  disabled: boolean;
  onSave: (input: Partial<CreateCourseInput>) => Promise<void>;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const [thumbnail, setThumbnail] = useState(course.thumbnailUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onBusy(busy);
  };
  return (
    <form
      className="editor-form course-settings-form"
      onChange={onDirty}
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled || uploading) return;
        setError(null);
        const form = new FormData(event.currentTarget);
        try {
          if (!text(form, "title") || !text(form, "description"))
            throw new Error("Nhập tên và mô tả khóa học.");
          const category = JSON.parse(
            text(form, "category") || "[]",
          ) as string[];
          if (
            category.length > 50 ||
            category.some((value) => value.length > 100)
          )
            throw new Error(
              "Tối đa 50 danh mục, mỗi danh mục tối đa 100 ký tự.",
            );
          await onSave({
            title: text(form, "title"),
            description: text(form, "description"),
            ...(text(form, "level")
              ? { level: text(form, "level") as Course["level"] }
              : {}),
            descriptionFormat: text(form, "descriptionFormat") as
              "HTML" | "PLAIN_TEXT",
            thumbnailUrl: thumbnail.trim() || null,
            ...(text(form, "subtitle")
              ? { subtitle: text(form, "subtitle") }
              : {}),
            category,
            ...(text(form, "language")
              ? { language: text(form, "language") }
              : {}),
            learningOutcomes: lines(form, "learningOutcomes"),
            prerequisites: lines(form, "prerequisites"),
            targetAudience: lines(form, "targetAudience"),
          });
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Không lưu được thông tin.",
          );
        }
      }}
    >
      <fieldset disabled={disabled || uploading}>
        <legend className="settings-accessible-legend">
          Thông tin khóa học
        </legend>
        <h2 className="settings-section-title">Thông tin khóa học</h2>
        <div className="course-settings-fields">
          <label>
            Tên khóa học
            <input
              name="title"
              required
              maxLength={200}
              defaultValue={course.title}
              placeholder="Ví dụ: Lập trình web cơ bản với HTML và CSS"
            />
          </label>
          <label>
            Mô tả ngắn
            <input
              name="subtitle"
              maxLength={300}
              defaultValue={course.subtitle}
              placeholder="Tóm tắt nội dung và kỹ năng chính của khóa học"
            />
          </label>
          <div className="course-field-wide settings-description">
            <div className="settings-description-header">
              <label htmlFor="settings-description">Mô tả khóa học</label>
              <label className="settings-format">
                <span>Định dạng</span>
                <select
                  name="descriptionFormat"
                  defaultValue={course.descriptionFormat ?? "PLAIN_TEXT"}
                >
                  <option value="PLAIN_TEXT">Văn bản</option>
                  <option value="HTML">HTML</option>
                </select>
              </label>
            </div>
            <textarea
              id="settings-description"
              name="description"
              required
              rows={5}
              defaultValue={course.description}
              placeholder="Giới thiệu nội dung, cách học và kỹ năng học viên sẽ thực hành."
            />
          </div>
        </div>
      </fieldset>
      <fieldset disabled={disabled || uploading}>
        <legend className="settings-accessible-legend">
          Phân loại khóa học
        </legend>
        <h2 className="settings-section-title">Phân loại khóa học</h2>
        <div className="course-settings-metadata">
          <CourseFieldDropdown
            kind="level"
            defaultValue={course.level ?? ""}
            onChange={onDirty}
          />
          <CourseFieldDropdown
            kind="language"
            defaultValue={course.language}
            onChange={onDirty}
          />
        </div>
        <MultiValueInput
          name="category"
          label="Danh mục"
          suggestions={categorySuggestions}
          placeholder="Chọn hoặc nhập danh mục mới"
          defaultValue={course.category}
          onChange={onDirty}
        />
      </fieldset>
      <fieldset disabled={disabled}>
        <legend className="settings-accessible-legend">Ảnh bìa khóa học</legend>
        <h2 className="settings-section-title">Ảnh bìa khóa học</h2>
        <ImageUpload
          value={thumbnail}
          disabled={disabled}
          onBusy={setBusy}
          upload={(file, signal) => uploadCourseImage(course.id, file, signal)}
          onChange={(url) => {
            setThumbnail(url);
            onDirty();
          }}
        />
        <details className="course-cover-url">
          <summary>Dùng đường dẫn ảnh</summary>
          <label>
            URL ảnh bìa
            <input
              type="url"
              value={thumbnail}
              disabled={uploading}
              onChange={(event) => setThumbnail(event.target.value)}
            />
          </label>
        </details>
      </fieldset>
      <fieldset disabled={disabled || uploading}>
        <legend className="settings-accessible-legend">
          Thông tin dành cho học viên
        </legend>
        <CourseLearnerInfo initialValues={course} onDirty={onDirty} />
      </fieldset>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="course-action"
        disabled={disabled || uploading}
      >
        Lưu và tạo chương
      </button>
    </form>
  );
}

export function TitleForm({
  title,
  heading,
  disabled,
  onSave,
  onDirty,
}: {
  title: string;
  heading: string;
  disabled: boolean;
  onSave: (title: string) => Promise<void>;
  onDirty: () => void;
}) {
  return (
    <form
      className="editor-form"
      onChange={onDirty}
      onSubmit={(event) => {
        event.preventDefault();
        const value = text(new FormData(event.currentTarget), "title");
        if (value) void onSave(value);
      }}
    >
      <fieldset disabled={disabled}>
        <legend>{heading}</legend>
        <label>
          Tên
          <input name="title" defaultValue={title} required maxLength={200} />
        </label>
        <button type="submit" className="course-action">
          Lưu thay đổi
        </button>
      </fieldset>
    </form>
  );
}

export function AddTitle({
  kind,
  context,
  position,
  disabled,
  pending,
  onAdd,
  onCancel,
  onDirty,
}: {
  kind: "chapter" | "lesson";
  context: string;
  position: number;
  disabled: boolean;
  pending: boolean;
  onAdd: (title: string) => Promise<boolean>;
  onCancel: () => void;
  onDirty: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const chapter = kind === "chapter";
  const noun = chapter ? "chương" : "bài học";
  return (
    <form
      className="editor-form editor-create-outline"
      aria-label={`Thêm ${noun}`}
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled || pending) return;
        if (!title.trim()) {
          setError(`Nhập tên ${noun}.`);
          return;
        }
        setError(null);
        await onAdd(title.trim());
      }}
    >
      <fieldset disabled={disabled}>
        <legend>
          {chapter ? `Tạo chương ${position}` : `Thêm bài học ${position}`}
        </legend>
        <p className="editor-parent-context">
          <strong>{chapter ? "Khóa học" : "Thêm vào"}:</strong> {context}
        </p>
        <label htmlFor={id}>
          Tên {noun} <span aria-hidden="true">*</span>
        </label>
        <input
          id={id}
          name="title"
          autoFocus
          value={title}
          required
          maxLength={200}
          placeholder={
            chapter
              ? "Ví dụ: Làm quen với thiết kế giao diện"
              : "Ví dụ: Thiết lập công cụ và tạo dự án đầu tiên"
          }
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          aria-invalid={!!error}
          onChange={(event) => {
            setTitle(event.target.value);
            setError(null);
            onDirty();
          }}
        />
        <p id={`${id}-hint`} className="editor-create-hint">
          {chapter
            ? "Chương nhóm các bài học cùng chủ đề. Sau khi tạo chương, bạn sẽ thêm bài học vào chương này."
            : "Bài học chứa video, bài đọc hoặc quiz. Sau khi tạo bài, bạn sẽ thêm nội dung."}
        </p>
        {error && (
          <p id={`${id}-error`} className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="editor-form-footer">
          <button type="button" onClick={onCancel}>
            Hủy
          </button>
          <button type="submit" className="course-action">
            {pending
              ? "Đang tạo…"
              : chapter
                ? "Tạo chương và thêm bài"
                : "Tạo bài và thêm nội dung"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function LearningItemForm({
  courseId,
  revisionId,
  item,
  disabled,
  onSave,
  onDirty,
  onBusy,
  onCancel,
  onCreateQuiz,
  initialType = "VIDEO",
  quizMetadataOnly = false,
}: {
  courseId: string;
  revisionId?: string;
  item?: LearningItem;
  disabled: boolean;
  onSave: (input: CreateLearningItemRequest) => Promise<void>;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
  onCancel: () => void;
  onCreateQuiz?: () => void;
  initialType?: "VIDEO" | "READING";
  quizMetadataOnly?: boolean;
}) {
  const [type, setType] = useState<LearningItem["type"]>(
    item?.type ?? initialType,
  );
  const [videoUrl, setVideoUrl] = useState(
    item?.type === "VIDEO" ? item.videoUrl : "",
  );
  const [duration, setDuration] = useState(
    item?.type === "VIDEO" ? String(item.durationSeconds) : "",
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [body, setBody] = useState(item?.type === "READING" ? item.body : "");
  const [format, setFormat] = useState(
    item?.type === "READING" ? (item.bodyFormat ?? "PLAIN_TEXT") : "PLAIN_TEXT",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || uploading) return;
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const title = text(form, "title");
      if (!title) throw new Error("Nhập tên nội dung.");
      let payload: CreateLearningItemRequest;
      const common = {
        title,
        required: form.get("required") === "on",
      };
      if (type === "VIDEO") {
        const seconds = Number(duration);
        if (
          !/^https?:\/\//i.test(videoUrl) ||
          !Number.isInteger(seconds) ||
          seconds <= 0
        )
          throw new Error(
            "Tải video lên và chờ xác minh hoàn tất trước khi lưu.",
          );
        payload = {
          ...common,
          type: "VIDEO",
          videoUrl,
          durationSeconds: seconds,
          ...(item?.type === "VIDEO"
            ? { attachments: item.attachments ?? [] }
            : {}),
        };
      } else if (type === "READING") {
        if (!body.trim()) throw new Error("Nhập nội dung bài đọc.");
        payload = { ...common, type: "READING", body, bodyFormat: format };
      } else {
        if (item?.type !== "QUIZ")
          throw new Error(
            "Trình soạn quiz chưa được tích hợp cho bài học này.",
          );
        payload = {
          ...common,
          type: "QUIZ",
          quizId: item.quizId,
          assessmentVersion: item.assessmentVersion,
        };
      }
      const requestBytes = new TextEncoder().encode(
        JSON.stringify({
          ...payload,
          revisionId,
          ...(item ? { expectedVersion: item.version } : {}),
        }),
      ).byteLength;
      if (requestBytes > 2 * 1024 * 1024)
        throw new Error(
          "Nội dung vượt giới hạn 2 MiB cho một lần lưu. Hãy chia tài liệu thành nhiều bài đọc; ngắt trang không làm giảm dung lượng của bài.",
        );
      await onSave(payload);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không lưu được nội dung.",
      );
    }
  }
  return (
    <form
      className={`editor-form editor-content-form${type === "READING" ? " editor-reading-form" : ""}`}
      onChange={onDirty}
      onSubmit={submit}
    >
      <fieldset disabled={disabled || uploading}>
        <legend>
          {type === "READING"
            ? item
              ? "Chỉnh sửa bài đọc"
              : "Thêm bài đọc"
            : item
              ? "Chỉnh sửa nội dung"
              : "Thêm nội dung"}
        </legend>
        <label>
          {type === "READING" ? "Tên bài đọc" : "Tên nội dung"}
          <input
            name="title"
            required
            maxLength={200}
            defaultValue={item?.title}
          />
        </label>
        {!quizMetadataOnly && (
          <div
            className="editor-content-types"
            role="group"
            aria-label="Loại nội dung"
          >
            {(
              [
                ["VIDEO", "Video", Video],
                ["READING", "Bài đọc", FileText],
                ["QUIZ", "Quiz", ClipboardCheck],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                type="button"
                key={value}
                disabled={
                  value === "QUIZ" && item?.type !== "QUIZ" && !onCreateQuiz
                }
                title={
                  value === "QUIZ" && item?.type !== "QUIZ" && !onCreateQuiz
                    ? "Trình soạn quiz chưa được tích hợp."
                    : undefined
                }
                aria-pressed={type === value}
                onClick={() => {
                  if (value === "QUIZ" && !item && onCreateQuiz) {
                    onCreateQuiz();
                    return;
                  }
                  setType(value);
                  onDirty();
                }}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        )}
        {!onCreateQuiz && item?.type !== "QUIZ" && type !== "READING" && (
          <p className="editor-field-help">
            Thêm quiz sẽ khả dụng khi trình soạn quiz được tích hợp vào bài học.
          </p>
        )}
        <label className="editor-checkbox">
          <input
            name="required"
            type="checkbox"
            defaultChecked={item?.required ?? true}
          />
          Nội dung bắt buộc
        </label>
      </fieldset>
      {type === "VIDEO" && (
        <CourseUpload
          courseId={courseId}
          revisionId={revisionId}
          resourceType="video"
          disabled={disabled}
          onBusy={(busy) => {
            setUploading(busy);
            onBusy(busy);
          }}
          onUploaded={(asset) => {
            setVideoUrl(asset.url);
            setDuration(String(asset.duration ?? ""));
            onDirty();
          }}
        />
      )}
      <fieldset
        disabled={disabled || (uploading && type !== "READING")}
        aria-label="Chi tiết nội dung"
      >
        {type === "VIDEO" && (
          <div className="editor-video-preview">
            {videoUrl ? (
              <>
                <video
                  key={videoUrl}
                  src={videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label="Xem trước video bài học"
                />
                <p className="editor-field-help">
                  Thời lượng: {Math.floor(Number(duration) / 60)} phút{" "}
                  {Number(duration) % 60} giây
                </p>
              </>
            ) : (
              <p className="editor-field-help">Tải video lên để xem trước.</p>
            )}
          </div>
        )}
        {type === "READING" && (
          <div className="reading-composer">
            <div className="reading-composer-header">
              <h2>Nội dung bài đọc</h2>
              <div
                role="group"
                aria-label="Chế độ bài đọc"
                className="reading-view-switch"
              >
                <button
                  type="button"
                  aria-pressed={!preview}
                  onClick={() => setPreview(false)}
                >
                  Soạn thảo
                </button>
                <button
                  type="button"
                  aria-pressed={preview}
                  onClick={() => setPreview(true)}
                >
                  Xem trước
                </button>
              </div>
            </div>
            <div hidden={preview}>
              <RichTextEditor
                courseId={courseId}
                revisionId={revisionId}
                initialContent={body}
                initialFormat={format}
                disabled={disabled || uploading}
                onBusy={(busy) => {
                  setUploading(busy);
                  onBusy(busy);
                }}
                onChange={(html) => {
                  setBody(html);
                  setFormat("HTML");
                }}
                onDirty={onDirty}
              />
            </div>
            {preview && (
              <div className="editor-reading-preview">
                {!body.trim() ? (
                  <p className="editor-field-help">Chưa có nội dung bài đọc.</p>
                ) : (
                  <CourseContent
                    body={body}
                    format={format === "HTML" ? "HTML" : "MARKDOWN"}
                  />
                )}
              </div>
            )}
          </div>
        )}
        {type === "QUIZ" && !quizMetadataOnly && (
          <div className="editor-quiz-reference">
            <h3>{item?.title ?? "Quiz bài học"}</h3>
            <p className="editor-field-help">
              Quiz đã được gắn với bài học này. Bạn có thể đổi tên hiển thị và
              yêu cầu hoàn thành; nội dung câu hỏi được quản lý trong module
              Quiz.
            </p>
          </div>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <div className="editor-form-footer">
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={onCancel}
        >
          Quay lại bài học
        </button>
        <button
          type="submit"
          className="course-action"
          disabled={disabled || uploading}
        >
          {item
            ? "Lưu thay đổi"
            : type === "READING"
              ? "Thêm bài đọc"
              : "Thêm nội dung"}
        </button>
      </div>
    </form>
  );
}
