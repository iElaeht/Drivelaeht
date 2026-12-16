"use client";

import { useState } from "react";
import type { ClipboardFilterType } from "../hooks/useClipboardItems";

const FILTER_OPTIONS: { value: ClipboardFilterType; label: string }[] = [
  { value: "ALL", label: "Todos" },
  { value: "TEXT", label: "Texto" },
  { value: "CODE", label: "Código" },
  { value: "URL", label: "Enlaces" },
  { value: "NOTE", label: "Notas" },
];

export function ClipboardToolbar({
  totalCount,
  filteredCount,
  pinnedCount,
  availableTags,
  searchQuery,
  typeFilter,
  tagFilter,
  onlyPinned,
  loading,
  clearingScope,
  onSearchQueryChange,
  onTypeFilterChange,
  onTagFilterChange,
  onOnlyPinnedChange,
  onRefresh,
  onClearRequest,
}: {
  totalCount: number;
  filteredCount: number;
  pinnedCount: number;
  availableTags: string[];
  searchQuery: string;
  typeFilter: ClipboardFilterType;
  tagFilter: string;
  onlyPinned: boolean;
  loading: boolean;
  clearingScope: "unpinned" | "all" | null;
  onSearchQueryChange: (q: string) => void;
  onTypeFilterChange: (type: ClipboardFilterType) => void;
  onTagFilterChange: (tag: string) => void;
  onOnlyPinnedChange: (next: boolean) => void;
  onRefresh: () => void;
  onClearRequest: (scope: "unpinned" | "all") => void;
}) {
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const unpinnedCount = Math.max(0, totalCount - pinnedCount);
  const isBusyClearing = clearingScope !== null;

  return (
    <section
      aria-label="Filtros y acciones del portapapeles"
      className="cursor-default space-y-3 rounded-2xl border border-edge bg-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="cursor-default select-none font-semibold uppercase tracking-wider">
            Historial ({filteredCount}
            {filteredCount !== totalCount ? ` de ${totalCount}` : ""})
          </span>
          {pinnedCount > 0 && (
            <span className="cursor-default select-none rounded-full border border-edge bg-app px-2.5 py-0.5 font-mono text-[11px] text-accent">
              {pinnedCount} {pinnedCount === 1 ? "fijado" : "fijados"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={loading || isBusyClearing}
            onClick={onRefresh}
            onPointerEnter={() => setHoveredControl("refresh")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border border-edge bg-app px-3 text-xs font-medium text-ink transition-all duration-150 ${
              loading || isBusyClearing
                ? "cursor-not-allowed opacity-50"
                : hoveredControl === "refresh"
                  ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                  : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
            }`}
          >
            <span>{loading ? "Actualizando..." : "Actualizar"}</span>
          </button>

          <button
            type="button"
            disabled={unpinnedCount === 0 || isBusyClearing}
            onClick={() => onClearRequest("unpinned")}
            onPointerEnter={() => setHoveredControl("clear-unpinned")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-8 items-center rounded-xl border border-edge bg-app px-3 text-xs font-medium transition-colors ${
              unpinnedCount === 0 || isBusyClearing
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "clear-unpinned"
                  ? "cursor-pointer border-rose-500/40 bg-rose-500/10 text-rose-400"
                  : "cursor-pointer text-ink hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
            }`}
          >
            {clearingScope === "unpinned"
              ? "Limpiando..."
              : "Limpiar no fijados"}
          </button>

          <button
            type="button"
            disabled={totalCount === 0 || isBusyClearing}
            onClick={() => onClearRequest("all")}
            onPointerEnter={() => setHoveredControl("clear-all")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-8 items-center rounded-xl border border-edge bg-app px-3 text-xs font-medium transition-colors ${
              totalCount === 0 || isBusyClearing
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "clear-all"
                  ? "cursor-pointer border-rose-500/50 bg-rose-500/15 text-rose-400"
                  : "cursor-pointer text-muted hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-400"
            }`}
          >
            {clearingScope === "all" ? "Vaciando..." : "Vaciar todo"}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Buscar por título, contenido o etiqueta..."
            aria-label="Buscar en el portapapeles"
            className="h-9 w-full cursor-text rounded-xl border border-edge bg-app pl-3.5 pr-8 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors"
          />
          {searchQuery.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onSearchQueryChange("")}
              onPointerEnter={() => setHoveredControl("clear-q")}
              onPointerLeave={() => setHoveredControl(null)}
              aria-label="Limpiar búsqueda"
              className={`absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-xs transition-colors ${
                hoveredControl === "clear-q"
                  ? "bg-surface-hover text-ink"
                  : "text-muted hover:text-ink"
              }`}
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filtrar por tipo"
            className="inline-flex flex-wrap items-center rounded-xl border border-edge bg-app p-0.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = typeFilter === opt.value;
              const hoverKey = `filter-${opt.value}`;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTypeFilterChange(opt.value)}
                  onPointerEnter={() => setHoveredControl(hoverKey)}
                  onPointerLeave={() => setHoveredControl(null)}
                  aria-pressed={active}
                  className={`inline-flex h-7 cursor-pointer items-center rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-accent-soft text-accent font-semibold"
                      : hoveredControl === hoverKey
                        ? "bg-surface-hover/70 text-ink"
                        : "text-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOnlyPinnedChange(!onlyPinned)}
            onPointerEnter={() => setHoveredControl("only-pinned")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={onlyPinned}
            className={`inline-flex h-8 cursor-pointer items-center rounded-xl border px-3 text-xs font-medium transition-colors ${
              onlyPinned
                ? "border-accent bg-accent-soft text-accent font-semibold"
                : hoveredControl === "only-pinned"
                  ? "border-accent/40 bg-surface-hover text-ink"
                  : "border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
            }`}
          >
            Solo fijados
          </button>

          {availableTags.length > 0 && (
            <select
              value={tagFilter}
              onChange={(e) => onTagFilterChange(e.target.value)}
              aria-label="Filtrar por etiqueta"
              className="h-8 cursor-pointer rounded-xl border border-edge bg-app px-2.5 text-xs text-ink focus:border-accent focus:outline-none transition-colors"
            >
              <option value="ALL">Todas las etiquetas</option>
              {availableTags.map((tagName) => (
                <option key={tagName} value={tagName}>
                  #{tagName}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </section>
  );
}