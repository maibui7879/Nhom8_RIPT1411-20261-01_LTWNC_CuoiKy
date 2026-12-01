"use client";
import { useId, useState } from "react";

export function MultiValueInput({
  name,
  label,
  defaultValue,
  onChange,
}: {
  name: string;
  label: string;
  defaultValue?: string | string[];
  onChange?: () => void;
}) {
  const id = useId();
  const [values, setValues] = useState<string[]>(
    Array.isArray(defaultValue)
      ? defaultValue
      : defaultValue
        ? [defaultValue]
        : [],
  );
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  function add() {
    const next = [
      ...new Set([
        ...values,
        ...draft
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      ]),
    ];
    if (next.length > 50 || next.some((v) => v.length > 100)) {
      setError("Tối đa 50 danh mục, mỗi danh mục tối đa 100 ký tự.");
      return;
    }
    setValues(next);
    onChange?.();
    setDraft("");
    setError("");
  }
  return (
    <div className="shared-multi-value">
      <label htmlFor={id}>{label}</label>
      <input
        type="hidden"
        name={name}
        value={JSON.stringify([
          ...new Set([
            ...values,
            ...draft
              .split(",")
              .map((v) => v.trim())
              .filter(Boolean),
          ]),
        ])}
      />
      <div className="shared-value-list">
        {values.map((value) => (
          <span key={value}>
            {value}
            <button
              type="button"
              aria-label={`Xóa ${value}`}
              onClick={() => {
                setValues(values.filter((v) => v !== value));
                onChange?.();
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="shared-value-entry">
        <input
          id={id}
          value={draft}
          placeholder="Nhập danh mục"
          aria-describedby={`${id}-hint`}
          onChange={(event) => {
            setDraft(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add();
            }
          }}
        />
        <button type="button" onClick={add} disabled={!draft.trim()}>
          Thêm
        </button>
      </div>
      <small id={`${id}-hint`}>Nhấn Enter hoặc Thêm để thêm danh mục.</small>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
    </div>
  );
}
