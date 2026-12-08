"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export type DropdownOption<T extends string = string> = {
  value: T;
  label: string;
  disabled?: boolean;
};

export function Dropdown<T extends string>({
  id,
  name,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Chọn một mục",
  ariaLabel,
  describedBy,
}: {
  id?: string;
  name?: string;
  value: T;
  options: readonly DropdownOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  describedBy?: string;
}) {
  const generatedId = useId();
  const listId = `${generatedId}-list`;
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const search = useRef({ text: "", time: 0 });
  const selected = options.findIndex((option) => option.value === value);
  const expanded = open && !disabled;
  useEffect(() => {
    if (!expanded) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded]);
  useEffect(() => {
    if (expanded)
      document
        .getElementById(`${listId}-${highlighted}`)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [expanded, highlighted, listId]);
  function show(last = false) {
    const first = options.findIndex((option) => !option.disabled);
    const initial =
      selected >= 0 && !options[selected].disabled ? selected : first;
    setHighlighted(
      last ? options.findLastIndex((option) => !option.disabled) : initial,
    );
    setOpen(true);
  }
  function choose(index: number) {
    if (disabled || !options[index] || options[index].disabled) return;
    onChange(options[index].value);
    setOpen(false);
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!expanded) {
        show(event.key === "End" || event.key === "ArrowUp");
        return;
      }
      const enabled = options
        .map((option, index) => (option.disabled ? -1 : index))
        .filter((index) => index >= 0);
      if (!enabled.length) return;
      const position = enabled.indexOf(highlighted);
      setHighlighted(
        event.key === "Home"
          ? enabled[0]
          : event.key === "End"
            ? enabled.at(-1)!
            : enabled[
                (position +
                  (event.key === "ArrowUp" ? -1 : 1) +
                  enabled.length) %
                  enabled.length
              ],
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (expanded) choose(highlighted);
      else show();
    } else if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const now = Date.now();
      search.current = {
        text:
          now - search.current.time < 700
            ? search.current.text + event.key
            : event.key,
        time: now,
      };
      const match = options.findIndex(
        (option) =>
          !option.disabled &&
          option.label
            .toLocaleLowerCase("vi")
            .startsWith(search.current.text.toLocaleLowerCase("vi")),
      );
      if (match >= 0) {
        event.preventDefault();
        setOpen(true);
        setHighlighted(match);
      }
    }
  }
  return (
    <div
      className="app-dropdown"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
    >
      {name && (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      )}
      <button
        id={id ?? generatedId}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        aria-expanded={expanded}
        aria-haspopup="listbox"
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={
          expanded && highlighted >= 0 ? `${listId}-${highlighted}` : undefined
        }
        className="app-dropdown-trigger"
        disabled={disabled}
        onKeyDown={keyDown}
        onClick={() => (expanded ? setOpen(false) : show())}
      >
        <span>{options[selected]?.label ?? placeholder}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel ?? "Các lựa chọn"}
          className="app-dropdown-options"
        >
          {options.map((option, index) => (
            <li
              id={`${listId}-${index}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              className={highlighted === index ? "is-highlighted" : ""}
              onPointerMove={() => {
                if (!option.disabled) setHighlighted(index);
              }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={16} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
