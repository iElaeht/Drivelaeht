"use client";

import { useEffect, useRef, useState } from "react";
import type { ClipboardItem } from "../hooks/useClipboardItems";

const TYPE_BADGE_MAP: Record<ClipboardItem["type"], string> = {
  TEXT: "Texto",
  CODE: "Código",
  URL: "Enlace",
  NOTE: "Nota",
};

export function ClipboardItemCard({
  item,
  updating,
  deleting,
  onTogglePin,
  onEditFormat,
  onDelete,
}: {
  item: ClipboardItem;
  updating: boolean;
  deleting: boolean;
  onTogglePin: (item: ClipboardItem) => Promise<unknown> | void;
  onEditFormat: (item: ClipboardItem) => void;
  onDelete: (id: string) => Promise<unknown> | void;
}) {
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const isBusy = updating || deleting;
  const isHovered = hoveredControl === `card-${item.id}`;
  const heading = item.title?.trim() || TYPE_BADGE_MAP[item.type] || "Elemento";

  async function handleCopy() {
    if (isBusy) return;
    try {
      await navigator.clipboard.writeText(item.content);
      setCopied(true);
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  }

  async function handleConfirmDelete() {
    if (isBusy) return;
    await onDelete(item.id);
    setConfirmingDelete(false);
  }

  return (
    <article
      onPointerEnter={() => setHoveredControl(`card-${item.id}`)}
      onPointerLeave={() => setHoveredControl(null)}
      className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150 ${
        confirmingDelete
          ? "border-rose-500/45 bg-surface"
          : item.isPinned
            ? "border-accent/50 bg-surface shadow-xs"
            : isHovered
              ? "-translate-y-0.5 border-accent/40 bg-surface-hover/50 shadow-sm"
              : "border-edge bg-surface hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover/50"
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="cursor-default select-none rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent">
                {TYPE_BADGE_MAP[item.type] ?? item.type}
              </span>
              {item.isPinned && (
                <span className="cursor-default select-none rounded-md border border-accent/35 bg-app px-2 py-0.5 font-mono text-[10px] font-medium text-accent">
                  Fijado
                </span>
              )}
              {item.tag && (
                <span className="cursor-default select-none rounded-md border border-edge bg-app px-2 py-0.5 font-mono text-[10px] text-muted">
                  #{item.tag}
                </span>
              )}
            </div>

            <h3
              title={heading}
              className="truncate text-xs sm:text-sm font-semibold text-ink"
            >
              {heading}
            </h3>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onTogglePin(item)}
            onPointerEnter={() => setHoveredControl(`pin-${item.id}`)}
            onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
            title={item.isPinned ? "Desfijar elemento" : "Fijar elemento"}
            aria-label={
              item.isPinned ? `Desfijar ${heading}` : `Fijar ${heading}`
            }
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isBusy
                ? "cursor-not-allowed opacity-40 border-edge bg-app text-muted"
                : item.isPinned
                  ? "cursor-pointer border-accent/40 bg-accent-soft text-accent"
                  : hoveredControl === `pin-${item.id}`
                    ? "cursor-pointer border-accent/40 bg-app text-ink"
                    : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill={item.isPinned ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M12 17v5" />
              <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
            </svg>
          </button>
        </div>

        <pre
          onClick={handleCopy}
          onPointerEnter={() => setHoveredControl(`copy-area-${item.id}`)}
          onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
          title="Clic para copiar contenido"
          className={`max-h-36 overflow-auto rounded-xl border border-edge bg-app p-3 text-xs leading-relaxed text-ink whitespace-pre-wrap break-words transition-colors ${
            item.type === "CODE" ? "font-mono" : "font-sans"
          } ${
            isBusy
              ? "cursor-not-allowed opacity-60"
              : hoveredControl === `copy-area-${item.id}`
                ? "cursor-pointer border-accent/40"
                : "cursor-pointer hover:border-accent/40"
          }`}
        >
          {item.content}
        </pre>
      </div>

      <div className="mt-3 flex min-h-[32px] items-center justify-between gap-2 pt-1">
        {confirmingDelete ? (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="cursor-default select-none text-[11px] font-medium text-rose-400">
              ¿Eliminar este ítem?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleConfirmDelete}
                onPointerEnter={() => setHoveredControl(`del-ok-${item.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
                className={`inline-flex h-7 items-center rounded-lg bg-rose-500 px-2.5 text-[11px] font-semibold text-white transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === `del-ok-${item.id}`
                      ? "cursor-pointer bg-rose-600"
                      : "cursor-pointer hover:bg-rose-600"
                }`}
              >
                {deleting ? "Borrando..." : "Sí, borrar"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmingDelete(false)}
                onPointerEnter={() => setHoveredControl(`del-no-${item.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
                className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2 text-[11px] font-medium text-muted transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === `del-no-${item.id}`
                      ? "cursor-pointer bg-surface-hover text-ink"
                      : "cursor-pointer hover:bg-surface-hover hover:text-ink"
                }`}
              >
                No
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleCopy}
              onPointerEnter={() => setHoveredControl(`copy-btn-${item.id}`)}
              onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all duration-150 ${
                isBusy
                  ? "cursor-not-allowed opacity-50 bg-accent-soft text-accent"
                  : copied
                    ? "cursor-pointer bg-emerald-500/15 text-emerald-300"
                    : hoveredControl === `copy-btn-${item.id}`
                      ? "-translate-y-0.5 cursor-pointer bg-accent text-accent-fg shadow-xs"
                      : "cursor-pointer bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg"
              }`}
            >
              <span>{copied ? "Copiado" : "Copiar"}</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onEditFormat(item)}
                onPointerEnter={() => setHoveredControl(`fmt-btn-${item.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
                title="Editar o transformar formato"
                aria-label={`Editar o formatear ${heading}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40 text-muted"
                    : hoveredControl === `fmt-btn-${item.id}`
                      ? "cursor-pointer bg-app text-ink"
                      : "cursor-pointer text-muted hover:bg-app hover:text-ink"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmingDelete(true)}
                onPointerEnter={() => setHoveredControl(`del-btn-${item.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${item.id}`)}
                title="Eliminar elemento"
                aria-label={`Eliminar ${heading}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40 text-muted"
                    : hoveredControl === `del-btn-${item.id}`
                      ? "cursor-pointer bg-rose-500/15 text-rose-500"
                      : "cursor-pointer text-muted hover:bg-rose-500/15 hover:text-rose-500"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}