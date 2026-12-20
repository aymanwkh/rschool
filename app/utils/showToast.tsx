import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Toast, ToastContainer } from "react-bootstrap";

export type ToastVariant = "success" | "danger" | "warning" | "info";

export interface ShowToastOptions {
  message: ReactNode;
  variant?: ToastVariant;
  delay?: number;
}

interface ToastItem extends Required<Pick<ShowToastOptions, "variant" | "delay">> {
  id: number;
  message: ReactNode;
}

let containerRoot: Root | null = null;
let addToastFn: ((item: ToastItem) => void) | null = null;
let nextToastId = 1;

function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  addToastFn = (item: ToastItem) => {
    setToasts((prev) => [...prev, item]);
  };

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContainer
      position="bottom-end"
      className="p-3 position-fixed"
      style={{ zIndex: 1090 }}
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          onClose={() => removeToast(toast.id)}
          delay={toast.delay}
          autohide
          className="shadow-sm border-0"
          bg={toast.variant}
        >
          <Toast.Body className="text-white">{toast.message}</Toast.Body>
        </Toast>
      ))}
    </ToastContainer>
  );
}

export function showToast({
  message,
  variant = "success",
  delay = 3500,
}: ShowToastOptions): void {
  if (typeof document === "undefined") return;

  if (!containerRoot) {
    const el = document.createElement("div");
    document.body.appendChild(el);
    containerRoot = createRoot(el);
    containerRoot.render(<ToastHost />);
  }

  const item: ToastItem = {
    id: nextToastId++,
    message,
    variant,
    delay,
  };

  // Defer one tick on initial mount so ToastHost registers addToastFn first
  if (addToastFn) {
    addToastFn(item);
  } else {
    setTimeout(() => addToastFn?.(item), 0);
  }
}
