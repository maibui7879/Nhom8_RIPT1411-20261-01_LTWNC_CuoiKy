"use client";

import { useId, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const groups = [
  {
    name: "learningOutcomes",
    label: "Học xong, học viên làm được gì?",
    title: "Mục tiêu học tập",
    action: "Thêm mục tiêu",
  },
  {
    name: "prerequisites",
    label: "Cần biết hoặc chuẩn bị gì trước khi học?",
    title: "Kiến thức đầu vào",
    action: "Thêm yêu cầu",
  },
  {
    name: "targetAudience",
    label: "Khóa học phù hợp với ai?",
    title: "Đối tượng học",
    action: "Thêm đối tượng",
  },
] as const;
type Name = (typeof groups)[number]["name"];
type Values = Partial<Record<Name, string[]>>;

export function CourseLearnerInfo({
  initialValues,
  onDirty,
}: {
  initialValues: Values;
  onDirty: () => void;
}) {
  const id = useId();
  const [preview, setPreview] = useState(false);
  const [values, setValues] = useState<Record<Name, string[]>>(
    () =>
      Object.fromEntries(
        groups.map(({ name }) => [
          name,
          initialValues[name]?.length ? initialValues[name] : [""],
        ]),
      ) as Record<Name, string[]>,
  );
  const [error, setError] = useState("");
  const inputs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  function change(name: Name, next: string[], focus?: number) {
    if (next.length > 50 || next.some((value) => value.length > 500)) {
      setError("Mỗi nhóm tối đa 50 mục, mỗi mục tối đa 500 ký tự.");
      return;
    }
    setError("");
    setValues((current) => ({ ...current, [name]: next }));
    onDirty();
    if (focus !== undefined)
      requestAnimationFrame(() => inputs.current[`${name}-${focus}`]?.focus());
  }
  return (
    <div className="learner-info-editor">
      <div className="learner-info-toolbar">
        <h2 className="settings-section-title">Thông tin dành cho học viên</h2>
        <button
          type="button"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
        >
          {preview ? "Tiếp tục chỉnh sửa" : "Xem trước"}
        </button>
      </div>
      {groups.map((group) => (
        <input
          key={group.name}
          type="hidden"
          name={group.name}
          value={values[group.name]
            .map((value) => value.trim())
            .filter(Boolean)
            .join("\n")}
        />
      ))}
      {preview ? (
        <div className="learner-info-preview">
          {groups.map((group) => {
            const items = values[group.name]
              .map((value) => value.trim())
              .filter(Boolean);
            return (
              <section key={group.name}>
                <h3>{group.title}</h3>
                {items.length ? (
                  <ul>
                    {items.map((value, index) => (
                      <li key={index}>{value}</li>
                    ))}
                  </ul>
                ) : (
                  <p>Chưa có thông tin.</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="learner-info-groups">
          {groups.map((group) => (
            <section key={group.name} aria-labelledby={`${id}-${group.name}`}>
              <h3 id={`${id}-${group.name}`}>{group.label}</h3>
              <div className="learner-info-rows">
                {values[group.name].map((value, index) => (
                  <div className="learner-info-row" key={index}>
                    <span aria-hidden="true">{index + 1}.</span>
                    <textarea
                      ref={(node) => {
                        inputs.current[`${group.name}-${index}`] = node;
                      }}
                      rows={1}
                      maxLength={500}
                      aria-label={`${group.title}, mục ${index + 1}`}
                      value={value}
                      onChange={(event) =>
                        change(
                          group.name,
                          values[group.name].map((row, rowIndex) =>
                            rowIndex === index ? event.target.value : row,
                          ),
                        )
                      }
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          if (!value.trim()) return;
                          const next = [...values[group.name]];
                          next.splice(index + 1, 0, "");
                          change(group.name, next, index + 1);
                        }
                      }}
                      onPaste={(event) => {
                        const pasted = event.clipboardData.getData("text");
                        if (!/[\r\n]/.test(pasted)) return;
                        event.preventDefault();
                        const field = event.currentTarget;
                        const merged =
                          value.slice(0, field.selectionStart) +
                          pasted +
                          value.slice(field.selectionEnd);
                        const parts = merged
                          .split(/\r?\n/)
                          .map((row) => row.trim())
                          .filter(Boolean);
                        const next = [...values[group.name]];
                        next.splice(index, 1, ...parts);
                        change(group.name, next.length ? next : [""]);
                      }}
                    />
                    <button
                      type="button"
                      className="learner-info-remove"
                      aria-label={`Xóa ${group.title.toLowerCase()}, mục ${index + 1}`}
                      onClick={() => {
                        const next = values[group.name].filter(
                          (_, rowIndex) => rowIndex !== index,
                        );
                        change(
                          group.name,
                          next.length ? next : [""],
                          Math.max(0, index - 1),
                        );
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="learner-info-add"
                disabled={values[group.name].length >= 50}
                onClick={() => {
                  const empty = values[group.name].findIndex(
                    (value) => !value.trim(),
                  );
                  if (empty >= 0)
                    inputs.current[`${group.name}-${empty}`]?.focus();
                  else
                    change(
                      group.name,
                      [...values[group.name], ""],
                      values[group.name].length,
                    );
                }}
              >
                <Plus size={16} />
                {group.action}
              </button>
            </section>
          ))}
        </div>
      )}
      {!preview && (
        <small>Enter để thêm mục. Dán nhiều dòng để tách thành từng mục.</small>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
