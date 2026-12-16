"use client";

import { useState } from "react";
import { formatStorageSize } from "@/lib/format";
import type { ExplorerFile } from "../components/FoldersExplorer";
import type { ExplorerViewMode } from "../folders/FoldersSection";
import { ExplorerPagination } from "../components/ExplorerPagination";
import {
  FilesFiltersBar,
  type FileSortDirection,
  type FileSortField,
} from "./FilesFiltersBar";

export const FILES_PER_PAGE = 16;

function isImageMime(mimeType?: string | null): boolean {
  if (typeof mimeType !== "string") return false;
  return mimeType.trim().toLowerCase().startsWith("image/");
}

function getSafeDownloadUrl(fileId?: string | null): string | null {
  if (typeof fileId !== "string") return null;
  const trimmed = fileId.trim();
  if (!trimmed) return null;
  return `/api/files/${encodeURIComponent(trimmed)}/download`;
}

function getSafeFileSize(size: unknown): number {
  const numeric = typeof size === "number" ? size : Number(size);
  if (!Number.isFinite(numeric) || numeric < 0) return 0;
  return numeric;
}

function FileViewModeToggle({
  mode,
  onChange,
  hoveredControl,
  onHoverChange,
}: {
  mode: ExplorerViewMode;
  onChange: (next: ExplorerViewMode) => void;
  hoveredControl: string | null;
  onHoverChange: (id: string | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Vista de archivos"
      className="inline-flex items-center gap-0.5 rounded-xl border border-edge bg-app p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange("grid")}
        onPointerEnter={() => onHoverChange("view-grid")}
        onPointerLeave={() => onHoverChange(null)}
        aria-pressed={mode === "grid"}
        aria-label="Archivos en cuadrícula"
        title="Archivos en cuadrícula"
        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
          mode === "grid"
            ? "bg-accent-soft text-accent"
            : hoveredControl === "view-grid"
              ? "bg-surface-hover/70 text-ink"
              : "text-muted hover:text-ink"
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
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => onChange("vertical")}
        onPointerEnter={() => onHoverChange("view-vertical")}
        onPointerLeave={() => onHoverChange(null)}
        aria-pressed={mode === "vertical"}
        aria-label="Archivos en lista vertical"
        title="Archivos en lista vertical"
        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
          mode === "vertical"
            ? "bg-accent-soft text-accent"
            : hoveredControl === "view-vertical"
              ? "bg-surface-hover/70 text-ink"
              : "text-muted hover:text-ink"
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
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <circle cx="4" cy="6" r="1.2" fill="currentColor" />
          <circle cx="4" cy="12" r="1.2" fill="currentColor" />
          <circle cx="4" cy="18" r="1.2" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}

function InlineDeleteConfirm({
  file,
  isBusy,
  onConfirm,
  onCancel,
  stretch = false,
  hoveredControl,
  onHoverChange,
}: {
  file: ExplorerFile;
  isBusy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  stretch?: boolean;
  hoveredControl: string | null;
  onHoverChange: (id: string | null) => void;
}) {
  const displayName = file.filename?.trim() || "Archivo sin nombre";
  const confirmKey = `confirm-del-${file.id}`;
  const cancelKey = `cancel-del-${file.id}`;

  return (
    <div
      role="group"
      aria-label={`Confirmar eliminación de ${displayName}`}
      className={`flex cursor-default items-center gap-2.5 px-1 ${
        stretch ? "w-full justify-between" : "justify-end"
      }`}
    >
      <span className="select-none whitespace-nowrap text-[11px] font-medium tracking-tight text-rose-400">
        ¿Desea confirmar?
      </span>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={onConfirm}
          onPointerEnter={() => onHoverChange(confirmKey)}
          onPointerLeave={() => onHoverChange(null)}
          title="Confirmar eliminación"
          aria-label={`Confirmar eliminar ${displayName}`}
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500 text-white transition-all duration-150 disabled:pointer-events-none ${
            isBusy
              ? "cursor-not-allowed opacity-40"
              : hoveredControl === confirmKey
                ? "-translate-y-0.5 cursor-pointer bg-rose-600 shadow-xs"
                : "cursor-pointer hover:-translate-y-0.5 hover:bg-rose-600"
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onCancel}
          onPointerEnter={() => onHoverChange(cancelKey)}
          onPointerLeave={() => onHoverChange(null)}
          title="Cancelar eliminación"
          aria-label={`Cancelar eliminar ${displayName}`}
          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none ${
            isBusy
              ? "cursor-not-allowed opacity-40 text-muted"
              : hoveredControl === cancelKey
                ? "cursor-pointer bg-app text-ink"
                : "cursor-pointer text-muted hover:bg-app hover:text-ink"
          }`}
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function FilesSection({
  isInsideFolder,
  uploadingFile,
  onTriggerUpload,
  files,
  totalFilesCount,
  currentPage,
  totalPages,
  onPageChange,
  sortBy,
  sortDirection,
  searchQuery,
  onSortByChange,
  onSortDirectionChange,
  onSearchQueryChange,
  viewMode,
  onChangeViewMode,
  selectedFileId,
  busyId,
  hasSearchQuery,
  onSelectFile,
  onPreviewFile,
  onEditFile,
  onDeleteFile,
}: {
  isInsideFolder: boolean;
  uploadingFile: boolean;
  onTriggerUpload: () => void;
  files: ExplorerFile[];
  totalFilesCount: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  sortBy: FileSortField;
  sortDirection: FileSortDirection;
  searchQuery: string;
  onSortByChange: (field: FileSortField) => void;
  onSortDirectionChange: (direction: FileSortDirection) => void;
  onSearchQueryChange: (query: string) => void;
  viewMode: ExplorerViewMode;
  onChangeViewMode: (next: ExplorerViewMode) => void;
  selectedFileId: string | null;
  busyId: string | null;
  hasSearchQuery: boolean;
  onSelectFile: (fileId: string) => void;
  onPreviewFile: (file: ExplorerFile) => void;
  onEditFile: (file: ExplorerFile) => void;
  onDeleteFile: (file: ExplorerFile) => void;
}) {
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  );
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  // En Home (raíz) no se muestran archivos
  if (!isInsideFolder) return null;

  const safeFiles = Array.isArray(files) ? files : [];
  const safeTotalCount = Math.max(
    safeFiles.length,
    Math.floor(Number(totalFilesCount) || 0)
  );
  const safeViewMode: ExplorerViewMode =
    viewMode === "grid" || viewMode === "vertical" ? viewMode : "vertical";

  function handleViewModeChange(next: ExplorerViewMode) {
    setConfirmingDeleteId(null);
    onChangeViewMode(next);
  }

  function handlePageChange(page: number) {
    setConfirmingDeleteId(null);
    onPageChange(page);
  }

  function handleConfirmDelete(file: ExplorerFile) {
    if (!file?.id) return;
    if (busyId && busyId === file.id) return;
    onDeleteFile(file);
  }

  return (
    <section className="cursor-default space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="cursor-default select-none text-xs font-semibold uppercase tracking-wider text-muted">
          Archivos ({safeTotalCount})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTriggerUpload}
            disabled={uploadingFile}
            onPointerEnter={() => setHoveredControl("upload-file")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg transition-all duration-150 ${
              uploadingFile
                ? "cursor-not-allowed opacity-50"
                : hoveredControl === "upload-file"
                  ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-sm shadow-accent/20"
                  : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-sm hover:shadow-accent/20"
            }`}
          >
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>{uploadingFile ? "Subiendo..." : "Subir archivo"}</span>
          </button>

          <FilesFiltersBar
            sortBy={sortBy}
            sortDirection={sortDirection}
            searchQuery={searchQuery}
            onSortByChange={(field) => {
              setConfirmingDeleteId(null);
              onSortByChange(field);
            }}
            onSortDirectionChange={(dir) => {
              setConfirmingDeleteId(null);
              onSortDirectionChange(dir);
            }}
            onSearchQueryChange={(q) => {
              setConfirmingDeleteId(null);
              onSearchQueryChange(q);
            }}
          />

          <FileViewModeToggle
            mode={safeViewMode}
            onChange={handleViewModeChange}
            hoveredControl={hoveredControl}
            onHoverChange={setHoveredControl}
          />
        </div>
      </div>

      {safeFiles.length === 0 ? (
        <div className="cursor-default rounded-2xl border border-dashed border-edge bg-surface/50 px-4 py-7 text-center">
          <p className="text-xs sm:text-sm font-medium text-ink">
            {hasSearchQuery
              ? "No se encontraron archivos"
              : "No hay archivos en esta carpeta"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Usa el botón &ldquo;Subir archivo&rdquo; para agregar contenido aquí.
          </p>
        </div>
      ) : safeViewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {safeFiles.map((file) => {
            if (!file?.id) return null;

            const isSelected = selectedFileId === file.id;
            const isBusy = Boolean(busyId && busyId === file.id);
            const isConfirmingDelete = confirmingDeleteId === file.id;
            const isHovered = hoveredControl === `card-${file.id}`;
            const isImage = isImageMime(file.mimeType);
            const fileUrl = getSafeDownloadUrl(file.id);
            const displayName = file.filename?.trim() || "Archivo sin nombre";
            const displayMime =
              file.mimeType?.trim() || "application/octet-stream";
            const formattedSize = formatStorageSize(getSafeFileSize(file.size));

            return (
              <div
                key={file.id}
                onClick={() => onSelectFile(file.id)}
                onPointerEnter={() => setHoveredControl(`card-${file.id}`)}
                onPointerLeave={() => setHoveredControl(null)}
                className={`group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-150 ${
                  isConfirmingDelete
                    ? "border-rose-500/45 bg-surface"
                    : isSelected
                      ? "border-accent bg-accent-soft/35"
                      : isHovered
                        ? "-translate-y-0.5 border-accent/45 bg-surface-hover/50 shadow-sm"
                        : "border-edge bg-surface hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover/50"
                }`}
              >
                <div>
                  {isImage && fileUrl ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewFile(file);
                      }}
                      onPointerEnter={() =>
                        setHoveredControl(`thumb-${file.id}`)
                      }
                      onPointerLeave={() =>
                        setHoveredControl(`card-${file.id}`)
                      }
                      title="Previsualizar imagen"
                      className="block h-36 w-full cursor-pointer overflow-hidden border-b border-edge bg-app"
                    >
                      <img
                        src={fileUrl}
                        alt={displayName}
                        loading="lazy"
                        className={`h-full w-full object-cover transition-transform duration-200 ${
                          hoveredControl === `thumb-${file.id}` || isHovered
                            ? "scale-[1.03]"
                            : "group-hover:scale-[1.02]"
                        }`}
                      />
                    </button>
                  ) : (
                    <div className="flex h-36 w-full cursor-pointer items-center justify-center border-b border-edge bg-app text-muted">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-edge bg-surface text-accent transition-transform duration-150 group-hover:scale-105">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </span>
                    </div>
                  )}

                  <div className="p-3.5 pb-2">
                    <p
                      title={displayName}
                      className="truncate text-xs sm:text-sm font-medium text-ink"
                    >
                      {displayName}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                      {displayMime} · {formattedSize}
                    </p>
                  </div>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex min-h-[40px] w-full cursor-default items-center justify-end gap-1 px-3 pb-3 pt-1"
                >
                  {isConfirmingDelete ? (
                    <InlineDeleteConfirm
                      file={file}
                      isBusy={isBusy}
                      stretch
                      hoveredControl={hoveredControl}
                      onHoverChange={setHoveredControl}
                      onConfirm={() => handleConfirmDelete(file)}
                      onCancel={() => setConfirmingDeleteId(null)}
                    />
                  ) : (
                    <>
                      {isImage && fileUrl && (
                        <button
                          type="button"
                          onClick={() => onPreviewFile(file)}
                          onPointerEnter={() =>
                            setHoveredControl(`view-${file.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Previsualizar imagen"
                          aria-label={`Previsualizar ${displayName}`}
                          className={`inline-flex h-7 cursor-pointer items-center justify-center rounded-lg px-2 text-[11px] font-medium text-accent transition-colors ${
                            hoveredControl === `view-${file.id}`
                              ? "bg-accent-soft"
                              : "hover:bg-accent-soft"
                          }`}
                        >
                          Ver
                        </button>
                      )}

                      {fileUrl && (
                        <a
                          href={fileUrl}
                          download={displayName}
                          onPointerEnter={() =>
                            setHoveredControl(`dl-${file.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Descargar archivo"
                          aria-label={`Descargar ${displayName}`}
                          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                            hoveredControl === `dl-${file.id}`
                              ? "bg-app text-ink"
                              : "text-muted hover:bg-app hover:text-ink"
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
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onEditFile(file)}
                        onPointerEnter={() =>
                          setHoveredControl(`edit-${file.id}`)
                        }
                        onPointerLeave={() => setHoveredControl(null)}
                        title="Editar nombre de archivo"
                        aria-label={`Editar ${displayName}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          isBusy
                            ? "cursor-not-allowed opacity-40 text-muted"
                            : hoveredControl === `edit-${file.id}`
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
                        onClick={() => setConfirmingDeleteId(file.id)}
                        onPointerEnter={() =>
                          setHoveredControl(`del-${file.id}`)
                        }
                        onPointerLeave={() => setHoveredControl(null)}
                        title="Eliminar archivo"
                        aria-label={`Eliminar ${displayName}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          isBusy
                            ? "cursor-not-allowed opacity-40 text-muted"
                            : hoveredControl === `del-${file.id}`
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
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
          <ul className="divide-y divide-edge">
            {safeFiles.map((file) => {
              if (!file?.id) return null;

              const isSelected = selectedFileId === file.id;
              const isBusy = Boolean(busyId && busyId === file.id);
              const isConfirmingDelete = confirmingDeleteId === file.id;
              const isHovered = hoveredControl === `row-${file.id}`;
              const isImage = isImageMime(file.mimeType);
              const fileUrl = getSafeDownloadUrl(file.id);
              const displayName = file.filename?.trim() || "Archivo sin nombre";
              const displayMime =
                file.mimeType?.trim() || "application/octet-stream";
              const formattedSize = formatStorageSize(getSafeFileSize(file.size));

              return (
                <li
                  key={file.id}
                  onClick={() => onSelectFile(file.id)}
                  onPointerEnter={() => setHoveredControl(`row-${file.id}`)}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors ${
                    isConfirmingDelete
                      ? "bg-rose-500/5"
                      : isSelected
                        ? "bg-accent-soft/35"
                        : isHovered
                          ? "bg-surface-hover/50"
                          : "hover:bg-surface-hover/50"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {isImage && fileUrl ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreviewFile(file);
                        }}
                        onPointerEnter={() =>
                          setHoveredControl(`row-thumb-${file.id}`)
                        }
                        onPointerLeave={() =>
                          setHoveredControl(`row-${file.id}`)
                        }
                        title="Ver imagen"
                        className="h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-edge bg-app"
                      >
                        <img
                          src={fileUrl}
                          alt={displayName}
                          loading="lazy"
                          className={`h-full w-full object-cover transition-transform duration-150 ${
                            hoveredControl === `row-thumb-${file.id}`
                              ? "scale-105"
                              : ""
                          }`}
                        />
                      </button>
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-edge bg-app text-muted">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <p
                        title={displayName}
                        className="truncate text-xs sm:text-sm font-medium text-ink"
                      >
                        {displayName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted">
                        {displayMime} · {formattedSize}
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex shrink-0 cursor-default items-center gap-1"
                  >
                    {isConfirmingDelete ? (
                      <InlineDeleteConfirm
                        file={file}
                        isBusy={isBusy}
                        hoveredControl={hoveredControl}
                        onHoverChange={setHoveredControl}
                        onConfirm={() => handleConfirmDelete(file)}
                        onCancel={() => setConfirmingDeleteId(null)}
                      />
                    ) : (
                      <>
                        {isImage && fileUrl && (
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            onPointerEnter={() =>
                              setHoveredControl(`row-view-${file.id}`)
                            }
                            onPointerLeave={() => setHoveredControl(null)}
                            title="Previsualizar imagen"
                            aria-label={`Previsualizar ${displayName}`}
                            className={`inline-flex h-7 cursor-pointer items-center justify-center rounded-lg px-2 text-[11px] font-medium text-accent transition-colors ${
                              hoveredControl === `row-view-${file.id}`
                                ? "bg-accent-soft"
                                : "hover:bg-accent-soft"
                            }`}
                          >
                            Ver
                          </button>
                        )}

                        {fileUrl && (
                          <a
                            href={fileUrl}
                            download={displayName}
                            onPointerEnter={() =>
                              setHoveredControl(`row-dl-${file.id}`)
                            }
                            onPointerLeave={() => setHoveredControl(null)}
                            title="Descargar archivo"
                            aria-label={`Descargar ${displayName}`}
                            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                              hoveredControl === `row-dl-${file.id}`
                                ? "bg-app text-ink"
                                : "text-muted hover:bg-app hover:text-ink"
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
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="7 10 12 15 17 10" />
                              <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                          </a>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEditFile(file)}
                          onPointerEnter={() =>
                            setHoveredControl(`row-edit-${file.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Editar nombre de archivo"
                          aria-label={`Editar ${displayName}`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isBusy
                              ? "cursor-not-allowed opacity-40 text-muted"
                              : hoveredControl === `row-edit-${file.id}`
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
                          onClick={() => setConfirmingDeleteId(file.id)}
                          onPointerEnter={() =>
                            setHoveredControl(`row-del-${file.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Eliminar archivo"
                          aria-label={`Eliminar ${displayName}`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isBusy
                              ? "cursor-not-allowed opacity-40 text-muted"
                              : hoveredControl === `row-del-${file.id}`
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
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ExplorerPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={safeTotalCount}
        pageSize={FILES_PER_PAGE}
        onPageChange={handlePageChange}
        itemLabel="archivos"
      />
    </section>
  );
}