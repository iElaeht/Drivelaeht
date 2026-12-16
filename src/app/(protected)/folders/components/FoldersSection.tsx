"use client";

import { useEffect, useState } from "react";
import type { ExplorerFolder } from "../components/FoldersExplorer";

export type ExplorerViewMode = "grid" | "vertical";

function ViewModeToggle({
  mode,
  onChange,
  labelPrefix,
  hoveredControl,
  onHoverChange,
}: {
  mode: ExplorerViewMode;
  onChange: (next: ExplorerViewMode) => void;
  labelPrefix: string;
  hoveredControl: string | null;
  onHoverChange: (id: string | null) => void;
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
        onPointerEnter={() => onHoverChange("folder-view-grid")}
        onPointerLeave={() => onHoverChange(null)}
        aria-pressed={mode === "grid"}
        title={`${labelPrefix} en cuadrícula`}
        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
          mode === "grid"
            ? "bg-accent-soft text-accent font-semibold"
            : hoveredControl === "folder-view-grid"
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
        <span>Grid</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("vertical")}
        onPointerEnter={() => onHoverChange("folder-view-vertical")}
        onPointerLeave={() => onHoverChange(null)}
        aria-pressed={mode === "vertical"}
        title={`${labelPrefix} en lista vertical`}
        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
          mode === "vertical"
            ? "bg-accent-soft text-accent font-semibold"
            : hoveredControl === "folder-view-vertical"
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
  hoveredControl,
  onHoverChange,
}: {
  folder: ExplorerFolder;
  isBusy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  stretch?: boolean;
  hoveredControl: string | null;
  onHoverChange: (id: string | null) => void;
}) {
  const displayName = folder.name?.trim() || "Carpeta sin nombre";
  const confirmKey = `folder-confirm-del-${folder.id}`;
  const cancelKey = `folder-cancel-del-${folder.id}`;

  return (
    <div
      role="group"
      aria-label={`Confirmar eliminación de carpeta ${displayName}`}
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
          aria-label={`Confirmar eliminar carpeta ${displayName}`}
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
          aria-label={`Cancelar eliminar carpeta ${displayName}`}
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
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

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
    <section className="cursor-default space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="cursor-default select-none text-xs font-semibold uppercase tracking-wider text-muted">
          Carpetas ({safeFolders.length})
        </h2>

        <ViewModeToggle
          mode={safeViewMode}
          onChange={onChangeViewMode}
          labelPrefix="carpetas"
          hoveredControl={hoveredControl}
          onHoverChange={setHoveredControl}
        />
      </div>

      {safeFolders.length === 0 ? (
        <div className="cursor-default rounded-2xl border border-dashed border-edge bg-surface/50 px-4 py-7 text-center">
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
            const isHovered = hoveredControl === `folder-card-${folder.id}`;
            const displayName = folder.name?.trim() || "Carpeta sin nombre";

            return (
              <div
                key={folder.id}
                onClick={() => onSelectFolder(folder.id)}
                onDoubleClick={() => onOpenFolder(folder.id)}
                onPointerEnter={() =>
                  setHoveredControl(`folder-card-${folder.id}`)
                }
                onPointerLeave={() => setHoveredControl(null)}
                className={`group flex min-h-[58px] cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 transition-all duration-150 ${
                  isConfirmingDelete
                    ? "border-rose-500/45 bg-surface"
                    : isSelected
                      ? "border-accent bg-accent-soft/40"
                      : isHovered
                        ? "-translate-y-0.5 border-accent/45 bg-surface-hover/60 shadow-xs"
                        : "border-edge bg-surface hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover/60"
                }`}
              >
                {isConfirmingDelete ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex w-full cursor-default items-center"
                  >
                    <InlineFolderDeleteConfirm
                      folder={folder}
                      isBusy={isBusy}
                      stretch
                      hoveredControl={hoveredControl}
                      onHoverChange={setHoveredControl}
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
                      onPointerEnter={() =>
                        setHoveredControl(`folder-open-${folder.id}`)
                      }
                      onPointerLeave={() =>
                        setHoveredControl(`folder-card-${folder.id}`)
                      }
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition-transform duration-150 ${
                          hoveredControl === `folder-open-${folder.id}` ||
                          isHovered
                            ? "scale-105"
                            : "group-hover:scale-105"
                        }`}
                      >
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
                        className={`truncate text-xs sm:text-sm font-medium transition-colors ${
                          hoveredControl === `folder-open-${folder.id}`
                            ? "text-accent"
                            : "text-ink group-hover:text-accent"
                        }`}
                      >
                        {displayName}
                      </span>
                    </button>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 cursor-default items-center gap-0.5"
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onEditFolder(folder)}
                        onPointerEnter={() =>
                          setHoveredControl(`folder-edit-${folder.id}`)
                        }
                        onPointerLeave={() => setHoveredControl(null)}
                        title="Editar carpeta"
                        aria-label={`Editar carpeta ${displayName}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          isBusy
                            ? "cursor-not-allowed opacity-40 text-muted"
                            : hoveredControl === `folder-edit-${folder.id}`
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
                        onClick={() => setConfirmingDeleteId(folder.id)}
                        onPointerEnter={() =>
                          setHoveredControl(`folder-del-${folder.id}`)
                        }
                        onPointerLeave={() => setHoveredControl(null)}
                        title="Eliminar carpeta"
                        aria-label={`Eliminar carpeta ${displayName}`}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          isBusy
                            ? "cursor-not-allowed opacity-40 text-muted"
                            : hoveredControl === `folder-del-${folder.id}`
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
              const isHovered = hoveredControl === `folder-row-${folder.id}`;
              const displayName = folder.name?.trim() || "Carpeta sin nombre";

              return (
                <li
                  key={folder.id}
                  onClick={() => onSelectFolder(folder.id)}
                  onDoubleClick={() => onOpenFolder(folder.id)}
                  onPointerEnter={() =>
                    setHoveredControl(`folder-row-${folder.id}`)
                  }
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`group flex min-h-[60px] cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors ${
                    isConfirmingDelete
                      ? "bg-rose-500/5"
                      : isSelected
                        ? "bg-accent-soft/35"
                        : isHovered
                          ? "bg-surface-hover/50"
                          : "hover:bg-surface-hover/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFolder(folder.id);
                    }}
                    onPointerEnter={() =>
                      setHoveredControl(`folder-row-open-${folder.id}`)
                    }
                    onPointerLeave={() =>
                      setHoveredControl(`folder-row-${folder.id}`)
                    }
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition-transform duration-150 ${
                        hoveredControl === `folder-row-open-${folder.id}` ||
                        isHovered
                          ? "scale-105"
                          : "group-hover:scale-105"
                      }`}
                    >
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
                      className={`truncate text-xs sm:text-sm font-medium transition-colors ${
                        hoveredControl === `folder-row-open-${folder.id}`
                          ? "text-accent"
                          : "text-ink group-hover:text-accent"
                      }`}
                    >
                      {displayName}
                    </span>
                  </button>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex shrink-0 cursor-default items-center gap-1"
                  >
                    {isConfirmingDelete ? (
                      <InlineFolderDeleteConfirm
                        folder={folder}
                        isBusy={isBusy}
                        hoveredControl={hoveredControl}
                        onHoverChange={setHoveredControl}
                        onConfirm={() => handleConfirmDelete(folder)}
                        onCancel={() => setConfirmingDeleteId(null)}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEditFolder(folder)}
                          onPointerEnter={() =>
                            setHoveredControl(`folder-row-edit-${folder.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Editar carpeta"
                          aria-label={`Editar carpeta ${displayName}`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isBusy
                              ? "cursor-not-allowed opacity-40 text-muted"
                              : hoveredControl === `folder-row-edit-${folder.id}`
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
                          onClick={() => setConfirmingDeleteId(folder.id)}
                          onPointerEnter={() =>
                            setHoveredControl(`folder-row-del-${folder.id}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          title="Eliminar carpeta"
                          aria-label={`Eliminar carpeta ${displayName}`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isBusy
                              ? "cursor-not-allowed opacity-40 text-muted"
                              : hoveredControl === `folder-row-del-${folder.id}`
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
    </section>
  );
}