"use client";
import { useId, useState } from "react";
import { Dropdown } from "./dropdown";

export function MultiValueInput({
  name,
  label,
  defaultValue,
  onChange,
  placeholder = "Nhập danh mục",
  maxLength = 100,
  serialization = "json",
  options,
  suggestions,
}: {
  name: string;
  label: string;
  defaultValue?: string | string[];
  onChange?: () => void;
  placeholder?: string;
  maxLength?: number;
  serialization?: "json" | "lines";
  options?: { value: string; label: string }[];
  suggestions?: string[];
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
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const normalize = (value: string) => value.trim().toLocaleLowerCase("vi");
  const matches =
    suggestions?.filter(
      (value) =>
        !values.some((selected) => normalize(selected) === normalize(value)) &&
        normalize(value).includes(normalize(draft)),
    ) ?? [];
  const expanded = open && matches.length > 0;
  function choose(value: string) {
    setDraft(value);
    setOpen(false);
    setHighlighted(-1);
    onChange?.();
  }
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
    if (next.length > 50 || next.some((v) => v.length > maxLength)) {
      setError(`Tối đa 50 mục, mỗi mục tối đa ${maxLength} ký tự.`);
      return;
    }
    setValues(next);
    setOpen(false);
    setHighlighted(-1);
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
        value={(serialization === "json"
          ? JSON.stringify
          : (items: string[]) => items.join("\n"))([
          ...new Set([
            ...values,
            ...draft
              .split(",")
              .map((v) => v.trim())
              .filter(Boolean),
          ]),
        ])}
      />
      {values.length > 0 && (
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
      )}
      <div className="shared-value-entry">
        {options ? (
          <Dropdown
            id={id}
            value={draft}
            options={options.filter((option) => !values.includes(option.value))}
            placeholder={placeholder}
            onChange={setDraft}
            ariaLabel={label}
          />
        ) : (
          <div className="shared-suggestion-input">
            <input
              id={id}
              value={draft}
              placeholder={placeholder}
              maxLength={maxLength}
              aria-describedby={`${id}-hint`}
              role={suggestions ? "combobox" : undefined}
              aria-autocomplete={suggestions ? "list" : undefined}
              aria-expanded={suggestions ? expanded : undefined}
              aria-controls={expanded ? `${id}-suggestions` : undefined}
              aria-activedescendant={
                expanded && highlighted >= 0
                  ? `${id}-option-${highlighted}`
                  : undefined
              }
              autoComplete={suggestions ? "off" : undefined}
              onFocus={() => setOpen(true)}
              onBlur={() => {
                setOpen(false);
                setHighlighted(-1);
              }}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
                setOpen(true);
                setHighlighted(-1);
                onChange?.();
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (
                  suggestions &&
                  (event.key === "ArrowDown" || event.key === "ArrowUp")
                ) {
                  event.preventDefault();
                  setOpen(true);
                  if (matches.length)
                    setHighlighted((previous) =>
                      event.key === "ArrowDown"
                        ? (previous + 1) % matches.length
                        : previous <= 0
                          ? matches.length - 1
                          : previous - 1,
                    );
                  return;
                }
                if (event.key === "Escape" && open) {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                  return;
                }
                if (
                  event.key === "Enter" &&
                  expanded &&
                  highlighted >= 0 &&
                  matches[highlighted]
                ) {
                  event.preventDefault();
                  choose(matches[highlighted]);
                  return;
                }
                if (
                  !event.nativeEvent.isComposing &&
                  (event.key === "Enter" || event.key === ",")
                ) {
                  event.preventDefault();
                  add();
                }
              }}
            />
            {expanded && (
              <ul
                id={`${id}-suggestions`}
                className="shared-suggestion-options"
                role="listbox"
                aria-label={label}
              >
                {matches.map((value, index) => (
                  <li
                    key={value}
                    id={`${id}-option-${index}`}
                    role="option"
                    aria-selected={highlighted === index}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(value)}
                    onPointerMove={() => setHighlighted(index)}
                  >
                    {value}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <button type="button" onClick={add} disabled={!draft.trim()}>
          Thêm
        </button>
      </div>
      <small id={`${id}-hint`}>
        {options
          ? "Chọn một mục rồi bấm Thêm."
          : "Nhấn Enter hoặc Thêm để thêm mục."}
      </small>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
    </div>
  );
}
