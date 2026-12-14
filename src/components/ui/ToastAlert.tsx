"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type ToastVariant = "success" | "warning" | "error" | "info";

export interface ToastData {
  id: string;
  title?: string;
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
}

const DEFAULT_DURATION_MS = 10000;

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    iconWrap: string;
    bar: string;
    defaultTitle: string;
  }
> = {
  success: {
    container:
      "border-emerald-500/35 bg-surface text-ink shadow-2xl shadow-black/40",
    iconWrap: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    bar: "bg-emerald-400",
    defaultTitle: "Listo",
  },
  warning: {
    container:
      "border-amber-500/40 bg-surface text-ink shadow-2xl shadow-black/40",
    iconWrap: "bg-amber-500/15 text-amber-400 border-amber-500/25",
    bar: "bg-amber-400",
    defaultTitle: "Aviso",
  },
  error: {
    container:
      "border-rose-500/40 bg-surface text-ink shadow-2xl shadow-black/40",
    iconWrap: "bg-rose-500/15 text-rose-400 border-rose-500/25",
    bar: "bg-rose-400",
    defaultTitle: "Error",
  },
  info: {
    container:
      "border-accent/40 bg-surface text-ink shadow-2xl shadow-black/40",
    iconWrap: "bg-accent-soft text-accent border-accent/25",
    bar: "bg-accent",
    defaultTitle: "Información",
  },
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case "success":
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "warning":
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
          <path d="m10.29 3.86-8.3 14.38A2 2 0 0 0 3.72 21h16.56a2 2 0 0 0 1.73-2.76l-8.3-14.38a2 2 0 0 0-3.46 0Z" />
        </svg>
      );
    case "error":
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case "info":
    default:
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
  }
}

export function ToastAlert({
  toast,
  onDismiss,
}: {
  toast: ToastData | null;
  onDismiss: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const duration = toast?.durationMs ?? DEFAULT_DURATION_MS;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => {
      onDismiss();
    }, duration);

    return () => window.clearTimeout(timer);
  }, [toast, duration, onDismiss]);

  if (!mounted || !toast) return null;

  const variant: ToastVariant = toast.variant ?? "info";
  const styles = VARIANT_STYLES[variant];

  return createPortal(
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-5 right-5 z-[80] max-w-[calc(100vw-2.5rem)] sm:max-w-sm"
    >
      <div
        style={{
          animation:
            "toastSlideInTop 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
        }}
        className={`pointer-events-auto relative w-full overflow-hidden rounded-2xl border ${styles.container}`}
      >
        <div className="flex items-start gap-3 p-3.5">
          <span
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${styles.iconWrap}`}
          >
            <ToastIcon variant={variant} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-tight text-ink">
              {toast.title || styles.defaultTitle}
            </p>
            <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">
              {toast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar notificación"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs text-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            ✕
          </button>
        </div>

        {/* Barra de progreso en contratiempo de 10s (100% -> 0%) */}
        <div className="h-1 w-full overflow-hidden bg-app/80">
          <div
            style={{
              animation: `toastCountdown ${duration}ms linear forwards`,
            }}
            className={`h-full w-full ${styles.bar}`}
          />
        </div>
      </div>

      <style jsx>{`
        @keyframes toastSlideInTop {
          0% {
            opacity: 0;
            transform: translate3d(0, -14px, 0) scale(0.97);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }

        @keyframes toastCountdown {
          0% {
            width: 100%;
          }
          100% {
            width: 0%;
          }
        }
      `}</style>
    </div>,
    document.body
  );
}