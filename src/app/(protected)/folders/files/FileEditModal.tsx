"use client";

import { useEffect, useState } from "react";
import { formatStorageSize } from "@/lib/format";
import type { ExplorerFile } from "../components/FoldersExplorer";

function splitFilenameAndExtension(fullName: string): {
  baseName: string;
  extension: string;
} {
  const lastDot = fullName.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === fullName.length - 1) {
    return { baseName: fullName, extension: "" };
  }
  return {
    baseName: fullName.slice(0, lastDot),
    extension: fullName.slice(lastDot),
  };
}

function isImageMime(mimeType: string): boolean {
  return mimeType.toLowerCase().startsWith("image/");
}

export function FileEditModal({
  file,
  submitting,
  onClose,
  onConfirm,
}: {
  file: ExplorerFile | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (payload: { fileId: string; filename: string }) => Promise<void> | void;
}) {
  const initialParts = file
    ? splitFilenameAndExtension(file.filename)
    : { baseName: "", extension: "" };

  const [baseName, setBaseName] = useState(initialParts.baseName);
  const [extension] = useState(initialParts.extension);

  useEffect(() => {
    if (!file) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [file, submitting, onClose]);

  if (!file) return null;

  const isImage = isImageMime(file.mimeType);
  const previewUrl = `/api/files/${encodeURIComponent(file.id)}/download`;

  function buildFinalFilename(): string {
    const fallbackBase =
      splitFilenameAndExtension(file!.filename).baseName || "archivo";
    const cleanedBase = baseName.trim() || fallbackBase;

    const normalizedBase =
      extension && cleanedBase.toLowerCase().endsWith(extension.toLowerCase())
        ? cleanedBase.slice(0, cleanedBase.length - extension.length)
        : cleanedBase;

    return `${normalizedBase || fallbackBase}${extension}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || submitting) return;
    await onConfirm({
      fileId: file.id,
      filename: buildFinalFilename(),
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar archivo"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-ink">Editar archivo</h3>
            <p className="truncate font-mono text-[11px] text-muted">
              {file.mimeType} · {formatStorageSize(file.size)}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Cerrar modal de edición"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs text-muted transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="flex items-center justify-center overflow-hidden rounded-xl border border-edge bg-app p-3 min-h-[190px] max-h-[280px]">
            {isImage ? (
              <img
                src={previewUrl}
                alt={buildFinalFilename()}
                className="max-h-[245px] max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 py-4 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-edge bg-surface text-accent">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </span>
                <p className="text-xs font-medium text-ink">
                  {file.mimeType || "Archivo"}
                </p>
                <p className="font-mono text-[11px] text-muted">
                  {formatStorageSize(file.size)}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="edit-file-base-name"
                className="text-xs font-semibold text-ink"
              >
                Nombre del archivo
              </label>
              {extension && (
                <span className="font-mono text-[11px] text-muted">
                  Formato: <strong className="text-ink">{extension}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center overflow-hidden rounded-xl border border-edge bg-app focus-within:border-accent">
              <input
                id="edit-file-base-name"
                type="text"
                maxLength={140}
                disabled={submitting}
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="Nombre del archivo"
                autoFocus
                className="min-w-0 flex-1 bg-transparent px-3.5 py-2 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none disabled:opacity-50"
              />
              {extension && (
                <span className="select-none border-l border-edge bg-surface/60 px-3 py-2 font-mono text-xs text-muted">
                  {extension}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-edge bg-app px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-hover disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !baseName.trim()}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {submitting ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}