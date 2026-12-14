"use client";

import { useEffect, useState } from "react";
import type { ExplorerFolder } from "../components/FoldersExplorer";

export type ExplorerViewMode = "grid" | "vertical";

function ViewModeToggle({
  mode,
  onChange,
  labelPrefix,
}: {
  mode: ExplorerViewMode;
  onChange: (next: ExplorerViewMode) => void;
  labelPrefix: string;
}) {
  return (
    <div
      role="group"
      aria-label={`Vista de ${labelPrefix}`}
      className="inline-flex items-center rounded-xl border border-edge bg-app p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-pressed={mode === "grid"}
        title={`${labelPrefix} en cuadrícula`}
        className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
          mode === "grid"
            ? "bg-accent-soft text-accent font-semibold"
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
        <span>Grid</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("vertical")}
        aria-pressed={mode === "vertical"}
        title={`${labelPrefix} en lista vertical`}
        className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
          mode === "vertical"
            ? "bg-accent-soft text-accent font-semibold"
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
        <span>Vertical</span>
      </button>
    </div>
  );
}

function InlineFolderDeleteConfirm({
  folder,
  isBusy,
  onConfirm,
  onCancel,
  stretch = false,
}: {
  folder: ExplorerFolder;
  isBusy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  stretch?: boolean;
}) {
  const displayName = folder.name?.trim() || "Carpeta sin nombre";

  return (
    <div
      role="group"
      aria-label={`Confirmar eliminación de carpeta ${displayName}`}
      className={`flex items-center gap-2.5 px-1 ${
        stretch ? "w-full justify-between" : "justify-end"
      }`}
    >
      <span className="whitespace-nowrap text-[11px] font-medium tracking-tight text-rose-400">
        ¿Desea confirmar?
      </span>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={onConfirm}
          title="Confirmar eliminación"
          aria-label={`Confirmar eliminar carpeta ${displayName}`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-500 text-white transition-colors hover:bg-rose-600 disabled:pointer-events-none disabled:opacity-40"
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
          title="Cancelar eliminación"
          aria-label={`Cancelar eliminar carpeta ${displayName}`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-app hover:text-ink disabled:pointer-events-none disabled:opacity-40"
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

export function FoldersSection({
  folders,
  viewMode,
  onChangeViewMode,
  selectedFolderId,
  busyId,
  hasSearchQuery,
  onSelectFolder,
  onOpenFolder,
  onEditFolder,
  onDeleteFolder,
}: {
  folders: ExplorerFolder[];
  viewMode: ExplorerViewMode;
  onChangeViewMode: (next: ExplorerViewMode) => void;
  selectedFolderId: string | null;
  busyId: string | null;
  hasSearchQuery: boolean;
  onSelectFolder: (folderId: string) => void;
  onOpenFolder: (folderId: string) => void;
  onEditFolder: (folder: ExplorerFolder) => void;
  onDeleteFolder: (folder: ExplorerFolder) => void;
}) {
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  );

  const safeFolders = Array.isArray(folders) ? folders : [];
  const safeViewMode: ExplorerViewMode =
    viewMode === "grid" || viewMode === "vertical" ? viewMode : "grid";

  useEffect(() => {
    setConfirmingDeleteId(null);
  }, [safeViewMode, safeFolders.length]);

  function handleConfirmDelete(folder: ExplorerFolder) {
    if (!folder?.id) return;
    if (busyId && busyId === folder.id) return;
    onDeleteFolder(folder);
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
          Carpetas ({safeFolders.length})
        </h2>

        <ViewModeToggle
          mode={safeViewMode}
          onChange={onChangeViewMode}
          labelPrefix="carpetas"
        />
      </div>

      {safeFolders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-edge bg-surface/50 px-4 py-7 text-center">
          <p className="text-xs sm:text-sm font-medium text-ink">
            {hasSearchQuery
              ? "No se encontraron carpetas"
              : "No hay subcarpetas aquí"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Crea una carpeta para organizar tus archivos.
          </p>
        </div>
      ) : safeViewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {safeFolders.map((folder) => {
            if (!folder?.id) return null;

            const isSelected = selectedFolderId === folder.id;
            const isBusy = Boolean(busyId && busyId === folder.id);
            const isConfirmingDelete = confirmingDeleteId === folder.id;
            const displayName = folder.name?.trim() || "Carpeta sin nombre";

            return (
              <div
                key={folder.id}
                onClick={() => onSelectFolder(folder.id)}
                onDoubleClick={() => onOpenFolder(folder.id)}
                className={`group flex min-h-[58px] items-center justify-between gap-2 rounded-2xl border p-3 transition-colors cursor-pointer ${
                  isConfirmingDelete
                    ? "border-rose-500/45 bg-surface"
                    : isSelected
                      ? "border-accent bg-accent-soft/40"
                      : "border-edge bg-surface hover:border-accent/40 hover:bg-surface-hover/60"
                }`}
              >
                {isConfirmingDelete ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex w-full items-center"
                  >
                    <InlineFolderDeleteConfirm
                      folder={folder}
                      isBusy={isBusy}
                      stretch
                      onConfirm={() => handleConfirmDelete(folder)}
                      onCancel={() => setConfirmingDeleteId(null)}
                    />
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenFolder(folder.id);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                        </svg>
                      </span>
                      <span
                        title={displayName}
                        className="truncate text-xs sm:text-sm font-medium text-ink group-hover:text-accent transition-colors"
                      >
                        {displayName}
                      </span>
                    </button>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 items-center gap-0.5"
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onEditFolder(folder)}
                        title="Editar carpeta"
                        aria-label={`Editar carpeta ${displayName}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-app hover:text-ink disabled:opacity-40"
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
                        onClick={() => setConfirmingDeleteId(folder.id)}
                        title="Eliminar carpeta"
                        aria-label={`Eliminar carpeta ${displayName}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-40"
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
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
          <ul className="divide-y divide-edge">
            {safeFolders.map((folder) => {
              if (!folder?.id) return null;

              const isSelected = selectedFolderId === folder.id;
              const isBusy = Boolean(busyId && busyId === folder.id);
              const isConfirmingDelete = confirmingDeleteId === folder.id;
              const displayName = folder.name?.trim() || "Carpeta sin nombre";

              return (
                <li
                  key={folder.id}
                  onClick={() => onSelectFolder(folder.id)}
                  onDoubleClick={() => onOpenFolder(folder.id)}
                  className={`group flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 transition-colors cursor-pointer ${
                    isConfirmingDelete
                      ? "bg-rose-500/5"
                      : isSelected
                        ? "bg-accent-soft/35"
                        : "hover:bg-surface-hover/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFolder(folder.id);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                      </svg>
                    </span>
                    <span
                      title={displayName}
                      className="truncate text-xs sm:text-sm font-medium text-ink group-hover:text-accent transition-colors"
                    >
                      {displayName}
                    </span>
                  </button>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex shrink-0 items-center gap-1"
                  >
                    {isConfirmingDelete ? (
                      <InlineFolderDeleteConfirm
                        folder={folder}
                        isBusy={isBusy}
                        onConfirm={() => handleConfirmDelete(folder)}
                        onCancel={() => setConfirmingDeleteId(null)}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEditFolder(folder)}
                          title="Editar carpeta"
                          aria-label={`Editar carpeta ${displayName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-app hover:text-ink disabled:opacity-40"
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
                          onClick={() => setConfirmingDeleteId(folder.id)}
                          title="Eliminar carpeta"
                          aria-label={`Eliminar carpeta ${displayName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-40"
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
    </section>
  );
}