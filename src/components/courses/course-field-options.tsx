"use client";

import { useState } from "react";
import { Dropdown } from "@/components/shared/dropdown";

export const audienceOptions = [
  "Tiểu học",
  "THCS",
  "THPT",
  "Đại học",
  "Sau đại học",
  "Tất cả mọi người",
].map((value) => ({ value, label: value }));
export const categorySuggestions = [
  "Lập trình",
  "Công nghệ thông tin",
  "Khoa học dữ liệu",
  "Trí tuệ nhân tạo",
  "Thiết kế",
  "Ngoại ngữ",
  "Toán học",
  "Khoa học tự nhiên",
  "Khoa học xã hội",
  "Kinh doanh",
  "Marketing",
  "Tài chính",
  "Kỹ năng mềm",
  "Âm nhạc",
  "Nghệ thuật",
];
const levels = [
  { value: "BEGINNER", label: "Cơ bản" },
  { value: "INTERMEDIATE", label: "Trung cấp" },
  { value: "ADVANCED", label: "Nâng cao" },
  { value: "ALL_LEVELS", label: "Mọi cấp độ" },
];
const languages = [
  { value: "vi", label: "Tiếng Việt" },
  { value: "en", label: "Tiếng Anh" },
  { value: "ja", label: "Tiếng Nhật" },
  { value: "ko", label: "Tiếng Hàn" },
  { value: "zh", label: "Tiếng Trung" },
  { value: "fr", label: "Tiếng Pháp" },
  { value: "de", label: "Tiếng Đức" },
];
export function CourseFieldDropdown({
  kind,
  defaultValue = "",
  onChange,
}: {
  kind: "level" | "language";
  defaultValue?: string;
  onChange?: () => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const choices = kind === "level" ? levels : languages;
  const options =
    defaultValue && !choices.some((entry) => entry.value === defaultValue)
      ? [...choices, { value: defaultValue, label: defaultValue }]
      : choices;
  return (
    <div className="course-field">
      <label htmlFor={`course-${kind}`}>
        {kind === "level" ? "Cấp độ" : "Ngôn ngữ giảng dạy"}
      </label>
      <Dropdown
        id={`course-${kind}`}
        name={kind}
        value={value}
        options={options}
        placeholder={kind === "level" ? "Chọn cấp độ" : "Chọn ngôn ngữ"}
        onChange={(next) => {
          setValue(next);
          onChange?.();
        }}
      />
    </div>
  );
}
