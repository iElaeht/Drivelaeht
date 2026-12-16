"use client";

import { useEffect, useState } from "react";

export function ClipboardDeleteConfirm({
  scope,
  affectedCount,
  submitting,
  onClose,
  onConfirm,
}: {
  scope: "unpinned" | "all" | null;
  affectedCount: number;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (scope: "unpinned" | "all") => Promise<unknown> | void;
}) {
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  useEffect(() => {
    if (!scope) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [scope, submitting, onClose]);

  if (!scope) return null;

  const isAll = scope === "all";
  const title = isAll
    ? "Vaciar todo el portapapeles"
    : "Limpiar elementos no fijados";
  const description = isAll
    ? `Se eliminarán permanentemente ${affectedCount} ${
        affectedCount === 1 ? "elemento" : "elementos"
      } (incluidos los fijados).`
    : `Se eliminarán ${affectedCount} ${
        affectedCount === 1 ? "elemento no fijado" : "elementos no fijados"
      } y se conservarán los fijados.`;

  async function handleConfirmClick() {
    if (submitting || !scope) return;
    await onConfirm(scope);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (!submitting) onClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] ${
        submitting ? "cursor-default" : "cursor-pointer"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md cursor-default overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
          <h3 className="text-sm font-bold text-ink">{title}</h3>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            onPointerEnter={() => setHoveredControl("close-del-modal")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-label="Cerrar confirmación"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs transition-colors ${
              submitting
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "close-del-modal"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer text-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="cursor-default text-xs sm:text-sm text-muted">
            {description}
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              onPointerEnter={() => setHoveredControl("cancel-del-modal")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl border border-edge bg-app px-4 py-2 text-xs font-medium text-ink transition-colors ${
                submitting
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "cancel-del-modal"
                    ? "cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:bg-surface-hover"
              }`}
            >
              Cancelar
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmClick}
              onPointerEnter={() => setHoveredControl("confirm-del-modal")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition-all duration-150 ${
                submitting
                  ? "cursor-not-allowed opacity-50"
                  : hoveredControl === "confirm-del-modal"
                    ? "-translate-y-0.5 cursor-pointer bg-rose-600 shadow-sm"
                    : "cursor-pointer hover:-translate-y-0.5 hover:bg-rose-600"
              }`}
            >
              {submitting ? "Eliminando..." : "Confirmar eliminación"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}