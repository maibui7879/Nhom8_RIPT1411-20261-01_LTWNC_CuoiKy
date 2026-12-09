"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export function DetailDialog({
  id,
  title,
  subtitle,
  children,
  onClose,
  closeLabel = "Đóng chi tiết",
  dialogClassName,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  dialogClassName?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      id={id}
      className={`app-detail-modal ${dialogClassName ?? ""}`}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={subtitle ? `${id}-subtitle` : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="app-detail-modal-header">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {subtitle && <p id={`${id}-subtitle`}>{subtitle}</p>}
        </div>
        <button
          type="button"
          className="app-detail-modal-close"
          aria-label={closeLabel}
          onClick={onClose}
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="app-detail-modal-body">{children}</div>
    </dialog>
  );
}

export function DetailModal({
  title,
  subtitle,
  trigger,
  children,
  triggerClassName,
  onOpen,
  dialogClassName,
  onClose,
}: {
  title: string;
  subtitle?: string;
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  triggerClassName?: string;
  onOpen?: () => void;
  dialogClassName?: string;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  function close() {
    setOpen(false);
    onClose?.();
  }
  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen(true);
          onOpen?.();
        }}
      >
        {trigger}
      </button>
      {open && (
        <DetailDialog
          id={id}
          title={title}
          subtitle={subtitle}
          onClose={close}
          dialogClassName={dialogClassName}
        >
          {typeof children === "function" ? children(close) : children}
        </DetailDialog>
      )}
    </>
  );
}
