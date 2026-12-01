"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { courseService } from "@/services/course.service";
import { paths } from "@/route/paths";
import { ApiClientError } from "@/lib/api-client";

import { ImageUpload } from "@/components/shared/image-upload";
import { MultiValueInput } from "@/components/shared/multi-value-input";
import {
  audienceOptions,
  categorySuggestions,
  CourseFieldDropdown,
} from "./course-field-options";
import { uploadCourseImage } from "@/lib/cloudinary/course-image";
import type { Course, CourseLevel } from "@/lib/types";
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
    const lines = (name: string) => [
      ...new Set(
        String(form.get(name) ?? "")
          .split("\n")
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    ];
    const learningOutcomes = lines("learningOutcomes");
    const prerequisites = lines("prerequisites");
    const targetAudience = lines("targetAudience");
    if (
      [learningOutcomes, prerequisites, targetAudience].some(
        (values) =>
          values.length > 50 || values.some((value) => value.length > 500),
      )
    ) {
      setError("Mỗi mục tối đa 50 dòng, mỗi dòng tối đa 500 ký tự.");
      return;
    }
    const level = String(form.get("level") ?? "") as CourseLevel;
    const language = String(form.get("language") ?? "").trim();
    setError(null);
    setPending(true);
    try {
      const input = {
        title,
        description,
        descriptionFormat: "PLAIN_TEXT",
        ...(subtitle ? { subtitle } : {}),
        category,
        learningOutcomes,
        prerequisites,
        targetAudience,
        ...(level ? { level } : {}),
        ...(language ? { language } : {}),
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
            <input
              id="course-title"
              name="title"
              required
              maxLength={200}
              placeholder="Ví dụ: Lập trình web cơ bản với HTML và CSS"
            />
          </div>
          <div className="course-field">
            <label htmlFor="course-subtitle">Mô tả ngắn</label>
            <input
              id="course-subtitle"
              name="subtitle"
              maxLength={300}
              placeholder="Tóm tắt nội dung và kỹ năng chính của khóa học"
            />
          </div>
          <div className="course-field-wide course-cover-field">
            <ImageUpload
              value={thumbnail}
              onChange={(url, file) => {
                setThumbnail(url);
                setImageFile(file);
              }}
              disabled={pending}
            />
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
              placeholder="Giới thiệu nội dung, cách học và những kỹ năng học viên sẽ thực hành trong khóa học."
            />
          </div>
          <MultiValueInput
            name="category"
            label="Danh mục"
            suggestions={categorySuggestions}
            placeholder="Chọn hoặc nhập danh mục mới"
          />
          <CourseFieldDropdown kind="level" />
          <CourseFieldDropdown kind="language" />
          <div className="course-field course-field-wide">
            <MultiValueInput
              name="learningOutcomes"
              label="Mục tiêu học tập"
              serialization="lines"
              maxLength={500}
              placeholder="Ví dụ: Tự xây dựng một giao diện đăng nhập hoàn chỉnh"
            />
          </div>
          <div className="course-field">
            <MultiValueInput
              name="prerequisites"
              label="Yêu cầu đầu vào"
              serialization="lines"
              maxLength={500}
              placeholder="Ví dụ: Biết HTML và CSS cơ bản"
            />
          </div>
          <div className="course-field">
            <MultiValueInput
              name="targetAudience"
              label="Đối tượng học viên"
              serialization="lines"
              maxLength={500}
              options={audienceOptions}
              placeholder="Chọn đối tượng học viên"
            />
          </div>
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
          {pending ? "Đang tạo…" : "Tiếp tục: Tạo chương"}
        </button>
      </div>
    </form>
  );
}
