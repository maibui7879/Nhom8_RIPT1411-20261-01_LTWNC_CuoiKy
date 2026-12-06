"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CircleCheck } from "lucide-react";

type AlertOptions = {
  title?: string;
  message: string;
  details?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "warning" | "danger" | "success";
  hideCancel?: boolean;
};
type AlertService = {
  confirm: (options: AlertOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<boolean>;
};
const Context = createContext<AlertService | null>(null);

export function AlertModal({
  options,
  onResolve,
}: {
  options: AlertOptions;
  onResolve: (confirmed: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();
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
      className="app-alert-modal"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault();
        onResolve(false);
      }}
    >
      <div className="app-alert-content">
        {options.variant === "success" ? (
          <CircleCheck
            size={22}
            aria-hidden="true"
            className="app-alert-icon"
          />
        ) : (
          <AlertTriangle
            size={22}
            aria-hidden="true"
            className="app-alert-icon"
          />
        )}
        <h2 id={titleId}>{options.title ?? "Xác nhận thao tác"}</h2>
        <p id={messageId}>{options.message}</p>
        {options.details}
      </div>
      <div className="app-alert-actions">
        {!options.hideCancel && (
          <button type="button" autoFocus onClick={() => onResolve(false)}>
            {options.cancelLabel ?? "Hủy"}
          </button>
        )}
        <button
          type="button"
          autoFocus={options.hideCancel}
          className={options.variant === "danger" ? "is-danger" : "is-confirm"}
          onClick={() => onResolve(true)}
        >
          {options.confirmLabel ??
            (options.hideCancel ? "Đã hiểu" : "Xác nhận")}
        </button>
      </div>
    </dialog>
  );
}

export function AlertModalProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<AlertOptions | null>(null);
  const pending = useRef<((confirmed: boolean) => void) | null>(null);
  const confirm = useCallback((next: AlertOptions) => {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      pending.current = resolve;
      setOptions(next);
    });
  }, []);
  const alert = useCallback(
    (next: AlertOptions) => confirm({ ...next, hideCancel: true }),
    [confirm],
  );
  useEffect(
    () => () => {
      pending.current?.(false);
      pending.current = null;
    },
    [],
  );
  function resolve(confirmed: boolean) {
    const finish = pending.current;
    pending.current = null;
    setOptions(null);
    finish?.(confirmed);
  }
  return (
    <Context.Provider value={{ confirm, alert }}>
      {children}
      {options && <AlertModal options={options} onResolve={resolve} />}
    </Context.Provider>
  );
}

export function useAlertModal() {
  const service = useContext(Context);
  if (!service) throw new Error("useAlertModal requires AlertModalProvider");
  return service;
}
