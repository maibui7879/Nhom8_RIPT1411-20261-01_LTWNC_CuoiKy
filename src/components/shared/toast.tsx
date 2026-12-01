"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { CheckCircle2, Info, CircleAlert, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastItem = {
  id: string;
  message: string;
  kind: ToastKind;
  duration: number;
};
const useToasts = create<{
  items: ToastItem[];
  add: (item: ToastItem) => void;
  dismiss: (id: string) => void;
}>((set) => ({
  items: [],
  add: (item) => set((state) => ({ items: [...state.items.slice(-2), item] })),
  dismiss: (id) =>
    set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
}));
function show(kind: ToastKind, message: string, duration = 4000) {
  const id = crypto.randomUUID();
  useToasts.getState().add({ id, kind, message, duration });
  return id;
}
export const toast = {
  success: (message: string, duration?: number) =>
    show("success", message, duration),
  error: (message: string, duration?: number) =>
    show("error", message, duration),
  info: (message: string, duration?: number) => show("info", message, duration),
  dismiss: (id: string) => useToasts.getState().dismiss(id),
};

function Toast({ item }: { item: ToastItem }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (hovered || focused) return;
    const timer = window.setTimeout(
      () => toast.dismiss(item.id),
      item.duration,
    );
    return () => window.clearTimeout(timer);
  }, [item.id, item.duration, hovered, focused]);
  const Icon =
    item.kind === "success"
      ? CheckCircle2
      : item.kind === "error"
        ? CircleAlert
        : Info;
  return (
    <div
      className={`app-toast app-toast-${item.kind}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <Icon size={20} aria-hidden="true" />
      <p>{item.message}</p>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => toast.dismiss(item.id)}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function Toaster() {
  const items = useToasts((state) => state.items);
  return (
    <div
      className="app-toaster"
      role="status"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Thông báo"
    >
      {items.map((item) => (
        <Toast key={item.id} item={item} />
      ))}
    </div>
  );
}
