"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { courseService } from "@/services/course.service";
import { paths } from "@/route/paths";
import { ApiClientError } from "@/lib/api-client";

import { ImageUpload } from "@/components/shared/image-upload";
import { MultiValueInput } from "@/components/shared/multi-value-input";
import { uploadCourseImage } from "@/lib/cloudinary/course-image";
import type { Course } from "@/lib/types";
import { toast } from "@/components/shared/toast";

export function CourseForm() {
  const router = useRouter();
  const [thumbnail, setThumbnail] = useState("");
  const [imageFile, setImageFile] = useState<File>();
  const created = useRef<Course | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (!title || !description) {
      setError("Nhập tên và mô tả khóa học.");
      return;
    }
    const subtitle = String(form.get("subtitle") ?? "").trim();
    const category = JSON.parse(
      String(form.get("category") ?? "[]"),
    ) as string[];
    if (category.length > 50 || category.some((value) => value.length > 100)) {
      setError("Tối đa 50 danh mục, mỗi danh mục tối đa 100 ký tự.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const input = {
        title,
        description,
        descriptionFormat: "PLAIN_TEXT",
        ...(subtitle ? { subtitle } : {}),
        category,
      } as const;
      const course = created.current
        ? await courseService.updateCourse(created.current.id, {
            ...input,
            expectedVersion: created.current.version,
          })
        : await courseService.createCourse(input);
      created.current = course;
      if (imageFile) {
        const thumbnailUrl = await uploadCourseImage(
          course.id,
          imageFile,
          AbortSignal.timeout(120000),
        );
        created.current = await courseService.updateCourse(course.id, {
          thumbnailUrl,
          expectedVersion: course.version,
        });
      }
      toast.success("Đã tạo khóa học.");
      router.replace(paths.editCourse(course.id));
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof ApiClientError && failure.status === 403
          ? "Tài khoản chưa có quyền tạo khóa học. Kiểm tra trạng thái giảng viên."
          : failure instanceof Error
            ? failure.message
            : "Không thể tạo khóa học. Vui lòng thử lại.",
      );
      setPending(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="course-form course-create-form"
      aria-label="Thông tin khóa học"
    >
      <fieldset disabled={pending}>
        <legend>Thông tin khóa học</legend>
        <div className="course-create-fields">
          <div className="course-field">
            <label htmlFor="course-title">
              Tên khóa học <span aria-hidden="true">*</span>
            </label>
            <input id="course-title" name="title" required maxLength={200} />
          </div>
          <div className="course-field">
            <label htmlFor="course-subtitle">Mô tả ngắn</label>
            <input id="course-subtitle" name="subtitle" maxLength={300} />
          </div>
          <div className="course-field course-field-wide">
            <label htmlFor="course-description">
              Mô tả khóa học <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="course-description"
              name="description"
              required
              rows={7}
            />
          </div>
          <MultiValueInput name="category" label="Danh mục" />
          <ImageUpload
            value={thumbnail}
            onChange={(url, file) => {
              setThumbnail(url);
              setImageFile(file);
            }}
            disabled={pending}
          />
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <div className="course-form-actions">
        <Link href={paths.instructorCourses}>Hủy</Link>
        <button type="submit" disabled={pending} className="course-action">
          {pending ? "Đang tạo…" : "Tạo và soạn nội dung"}
        </button>
      </div>
    </form>
  );
}
