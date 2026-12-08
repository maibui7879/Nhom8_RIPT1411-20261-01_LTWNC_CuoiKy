"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { PanelLeftClose, X } from "lucide-react";
import "./course-editor-workspace.css";

const DEFAULT_WIDTH = 288;
const MIN_WIDTH = 220;
const MAX_WIDTH = 520;
const CONTENT_MIN_WIDTH = 360;
const HANDLE_WIDTH = 8;

export function CourseEditorWorkspace({
  open,
  onCollapse,
  mobileOpen,
  onMobileClose,
  sidebar,
  children,
}: {
  open: boolean;
  onCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [widthLimit, setWidthLimit] = useState(MAX_WIDTH);
  const [resizing, setResizing] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  const handle = useRef<HTMLDivElement>(null);
  const maxWidth = () =>
    Math.max(
      MIN_WIDTH,
      Math.min(
        MAX_WIDTH,
        (grid.current?.getBoundingClientRect().width ??
          MAX_WIDTH + CONTENT_MIN_WIDTH + HANDLE_WIDTH) -
          CONTENT_MIN_WIDTH -
          HANDLE_WIDTH,
      ),
    );
  const clamp = (value: number) =>
    Math.max(MIN_WIDTH, Math.min(maxWidth(), value));

  useEffect(() => {
    const element = grid.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(max-width: 767px)").matches
      )
        return;
      const maximum = Math.max(
        MIN_WIDTH,
        Math.min(
          MAX_WIDTH,
          entry.contentRect.width - CONTENT_MIN_WIDTH - HANDLE_WIDTH,
        ),
      );
      setWidth((current) => Math.min(current, maximum));
      setWidthLimit(maximum);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mobile =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 767px)")
        : null;
    function stopResize() {
      const active = drag.current;
      drag.current = null;
      if (active && handle.current?.hasPointerCapture(active.id))
        handle.current.releasePointerCapture(active.id);
      setResizing(false);
    }
    mobile?.addEventListener("change", stopResize);
    window.addEventListener("blur", stopResize);
    return () => {
      mobile?.removeEventListener("change", stopResize);
      window.removeEventListener("blur", stopResize);
    };
  }, []);

  function finish(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    drag.current = null;
    if (cancel) setWidth(clamp(active.width));
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    setResizing(false);
  }

  const style: CSSProperties & { "--editor-sidebar-width": string } = {
    "--editor-sidebar-width": `${width}px`,
  };
  return (
    <div
      ref={grid}
      style={style}
      className={`editor-grid editor-split-workspace${open ? "" : " is-sidebar-collapsed"}${resizing ? " is-resizing" : ""}`}
    >
      <aside
        id="editor-tree"
        className={`editor-tree ${mobileOpen ? "is-open" : ""}`}
        aria-label="Giáo trình khóa học"
      >
        <div className="editor-tree-heading">
          <span>Giáo trình</span>
          <button
            type="button"
            className="editor-tree-collapse"
            title="Ẩn giáo trình"
            aria-label="Ẩn giáo trình"
            onClick={onCollapse}
          >
            <PanelLeftClose size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="editor-tree-mobile-close"
            title="Đóng giáo trình"
            aria-label="Đóng giáo trình"
            onClick={onMobileClose}
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {sidebar}
      </aside>
      {mobileOpen && (
        <button
          type="button"
          className="editor-tree-overlay"
          aria-label="Đóng giáo trình"
          onClick={onMobileClose}
        />
      )}
      <div
        ref={handle}
        className="editor-sidebar-resizer"
        role="separator"
        tabIndex={open ? 0 : -1}
        aria-orientation="vertical"
        aria-controls="editor-tree"
        aria-label="Chiều rộng sidebar giáo trình"
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={widthLimit}
        aria-valuenow={Math.round(width)}
        aria-valuetext={`${Math.round(width)} pixel`}
        title="Kéo để đổi chiều rộng; dùng phím ←/→ hoặc nhấp đúp để đặt lại"
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary || !open || drag.current)
            return;
          event.preventDefault();
          event.currentTarget.focus();
          drag.current = { id: event.pointerId, x: event.clientX, width };
          event.currentTarget.setPointerCapture(event.pointerId);
          setResizing(true);
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (active?.id === event.pointerId)
            setWidth(clamp(active.width + event.clientX - active.x));
        }}
        onPointerUp={(event) => finish(event)}
        onPointerCancel={(event) => finish(event, true)}
        onLostPointerCapture={() => {
          drag.current = null;
          setResizing(false);
        }}
        onDoubleClick={() => setWidth(clamp(DEFAULT_WIDTH))}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 40 : 10;
          if (
            [
              "ArrowLeft",
              "ArrowRight",
              "Home",
              "End",
              "Enter",
              "Escape",
            ].includes(event.key)
          )
            event.preventDefault();
          if (event.key === "ArrowLeft") setWidth(clamp(width - step));
          if (event.key === "ArrowRight") setWidth(clamp(width + step));
          if (event.key === "Home") setWidth(MIN_WIDTH);
          if (event.key === "End") setWidth(maxWidth());
          if (event.key === "Enter") setWidth(clamp(DEFAULT_WIDTH));
          if (event.key === "Escape" && drag.current) {
            const active = drag.current;
            drag.current = null;
            setWidth(clamp(active.width));
            if (event.currentTarget.hasPointerCapture(active.id))
              event.currentTarget.releasePointerCapture(active.id);
            setResizing(false);
          }
        }}
      />
      {children}
    </div>
  );
}
