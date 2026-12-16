"use client";

import { useEffect, useRef, useState } from "react";
import { formatStorageSize } from "@/lib/format";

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

function isImageFile(file: File | null): boolean {
  if (!file) return false;
  if (file.type && file.type.toLowerCase().startsWith("image/")) {
    return true;
  }
  return /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(file.name);
}

export function UploadConfirmModal({
  open,
  initialFile,
  targetFolderLabel,
  submitting,
  onClose,
  onConfirm,
}: {
  open: boolean;
  initialFile: File | null;
  targetFolderLabel: string;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (payload: { file: File; filename: string }) => Promise<void> | void;
}) {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const initialParts = initialFile
    ? splitFilenameAndExtension(initialFile.name)
    : { baseName: "", extension: "" };

  const [selectedFile, setSelectedFile] = useState<File | null>(initialFile);
  const [baseName, setBaseName] = useState<string>(initialParts.baseName);
  const [extension, setExtension] = useState<string>(initialParts.extension);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const triedFallbackRef = useRef(false);

  useEffect(() => {
    if (!open || !selectedFile || !isImageFile(selectedFile)) {
      setPreviewSrc(null);
      return;
    }

    triedFallbackRef.current = false;
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewSrc(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [open, selectedFile]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open || !selectedFile) return null;

  const showImagePreview = isImageFile(selectedFile);
  const confirmDisabled = submitting || !baseName.trim();

  function handlePreviewError() {
    if (!selectedFile || triedFallbackRef.current) return;
    triedFallbackRef.current = true;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewSrc(reader.result);
      }
    };
    reader.readAsDataURL(selectedFile);
  }

  function handleReplaceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const nextFile = e.target.files?.[0];
    e.target.value = "";
    if (!nextFile) return;

    const parts = splitFilenameAndExtension(nextFile.name);
    setSelectedFile(nextFile);
    setBaseName(parts.baseName);
    setExtension(parts.extension);
  }

  function buildFinalFilename(): string {
    const cleanedBase = baseName.trim();
    const fallbackBase =
      splitFilenameAndExtension(selectedFile!.name).baseName || "archivo";
    const finalBase = cleanedBase || fallbackBase;

    const normalizedFinalBase =
      extension && finalBase.toLowerCase().endsWith(extension.toLowerCase())
        ? finalBase.slice(0, finalBase.length - extension.length)
        : finalBase;

    return `${normalizedFinalBase || fallbackBase}${extension}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile || submitting) return;
    await onConfirm({ file: selectedFile, filename: buildFinalFilename() });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirmar subida de archivo"
      className="fixed inset-0 z-50 flex cursor-default items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg cursor-default overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-ink">Confirmar subida</h3>
            <p className="truncate font-mono text-[11px] text-muted">
              Destino: {targetFolderLabel}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            onPointerEnter={() => setHoveredControl("close")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-label="Cerrar modal de confirmación"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs transition-colors ${
              submitting
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "close"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer text-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="flex cursor-default items-center justify-center overflow-hidden rounded-xl border border-edge bg-app p-3 min-h-[190px] max-h-[280px]">
            {showImagePreview && previewSrc ? (
              <img
                src={previewSrc}
                alt={buildFinalFilename()}
                onError={handlePreviewError}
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
                  {selectedFile.type || "Archivo"}
                </p>
                <p className="font-mono text-[11px] text-muted">
                  {formatStorageSize(selectedFile.size)}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-edge/80 bg-app/70 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink">
                {selectedFile.name}
              </p>
              <p className="font-mono text-[11px] text-muted">
                {selectedFile.type || "archivo"} ·{" "}
                {formatStorageSize(selectedFile.size)}
              </p>
            </div>

            <input
              ref={replaceInputRef}
              type="file"
              onChange={handleReplaceFile}
              className="hidden"
            />

            <button
              type="button"
              disabled={submitting}
              onClick={() => replaceInputRef.current?.click()}
              onPointerEnter={() => setHoveredControl("replace")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`shrink-0 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-all duration-150 ${
                submitting
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "replace"
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
              }`}
            >
              Cambiar archivo
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="upload-confirm-filename"
                className="cursor-pointer text-xs font-semibold text-ink"
              >
                Nombre del archivo
              </label>
              {extension && (
                <span className="cursor-default select-none font-mono text-[11px] text-muted">
                  Formato: <strong className="text-ink">{extension}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center overflow-hidden rounded-xl border border-edge bg-app transition-colors focus-within:border-accent">
              <input
                id="upload-confirm-filename"
                type="text"
                maxLength={140}
                disabled={submitting}
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="Nombre del archivo"
                className={`min-w-0 flex-1 bg-transparent px-3.5 py-2 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none ${
                  submitting ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
              {extension && (
                <span className="cursor-default select-none border-l border-edge bg-surface/60 px-3 py-2 font-mono text-xs text-muted">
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
              onPointerEnter={() => setHoveredControl("cancel")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl border border-edge bg-app px-4 py-2 text-xs font-medium text-ink transition-colors ${
                submitting
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "cancel"
                    ? "cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:bg-surface-hover"
              }`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={confirmDisabled}
              onPointerEnter={() => setHoveredControl("confirm")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                confirmDisabled
                  ? "cursor-not-allowed opacity-50"
                  : hoveredControl === "confirm"
                    ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-sm"
                    : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover"
              }`}
            >
              {submitting ? "Guardando..." : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}