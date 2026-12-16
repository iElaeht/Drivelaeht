"use client";

import { useEffect, useRef, useState } from "react";

export type FileSortField = "date" | "name";
export type FileSortDirection = "asc" | "desc";

export interface FileFilterState {
  sortBy: FileSortField;
  sortDirection: FileSortDirection;
  searchQuery: string;
}

export function FilesFiltersBar({
  sortBy,
  sortDirection,
  searchQuery,
  onSortByChange,
  onSortDirectionChange,
  onSearchQueryChange,
}: {
  sortBy: FileSortField;
  sortDirection: FileSortDirection;
  searchQuery: string;
  onSortByChange: (field: FileSortField) => void;
  onSortDirectionChange: (direction: FileSortDirection) => void;
  onSearchQueryChange: (query: string) => void;
}) {
  const safeSortBy: FileSortField = sortBy === "name" ? "name" : "date";
  const safeSortDirection: FileSortDirection =
    sortDirection === "asc" ? "asc" : "desc";
  const safeQuery = typeof searchQuery === "string" ? searchQuery : "";

  const [manualSearchExpanded, setManualSearchExpanded] = useState<boolean>(false);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const isSearchExpanded = manualSearchExpanded || Boolean(safeQuery.trim());
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isSearchExpanded) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isSearchExpanded]);

  function handleToggleSearch() {
    if (isSearchExpanded && safeQuery.trim() === "") {
      setManualSearchExpanded(false);
      return;
    }
    setManualSearchExpanded(true);
  }

  function handleClearSearch() {
    onSearchQueryChange("");
    setManualSearchExpanded(false);
  }

  function handleToggleDirection() {
    onSortDirectionChange(safeSortDirection === "asc" ? "desc" : "asc");
  }

  return (
    <div className="flex cursor-default flex-wrap items-center justify-end gap-1.5 sm:gap-2">
      {/* Selector de campo: Fecha / Nombre */}
      <div
        role="group"
        aria-label="Ordenar archivos por"
        className="inline-flex items-center rounded-xl border border-edge bg-app p-0.5"
      >
        <button
          type="button"
          onClick={() => onSortByChange("date")}
          onPointerEnter={() => setHoveredControl("sort-date")}
          onPointerLeave={() => setHoveredControl(null)}
          aria-pressed={safeSortBy === "date"}
          className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
            safeSortBy === "date"
              ? "bg-accent-soft text-accent font-semibold"
              : hoveredControl === "sort-date"
                ? "bg-surface-hover/70 text-ink"
                : "text-muted hover:text-ink"
          }`}
        >
          <svg
            className="h-3.5 w-3.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>Fecha</span>
        </button>

        <button
          type="button"
          onClick={() => onSortByChange("name")}
          onPointerEnter={() => setHoveredControl("sort-name")}
          onPointerLeave={() => setHoveredControl(null)}
          aria-pressed={safeSortBy === "name"}
          className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
            safeSortBy === "name"
              ? "bg-accent-soft text-accent font-semibold"
              : hoveredControl === "sort-name"
                ? "bg-surface-hover/70 text-ink"
                : "text-muted hover:text-ink"
          }`}
        >
          <svg
            className="h-3.5 w-3.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M4 6h16" />
            <path d="M4 12h11" />
            <path d="M4 18h7" />
          </svg>
          <span>Nombre</span>
        </button>
      </div>

      {/* Dirección Asc / Desc */}
      <button
        type="button"
        onClick={handleToggleDirection}
        onPointerEnter={() => setHoveredControl("sort-dir")}
        onPointerLeave={() => setHoveredControl(null)}
        title={
          safeSortDirection === "asc"
            ? "Orden ascendente (clic para descendente)"
            : "Orden descendente (clic para ascendente)"
        }
        aria-label={`Dirección de orden: ${
          safeSortDirection === "asc" ? "ascendente" : "descendente"
        }`}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-edge bg-app px-2.5 text-[11px] font-medium text-ink transition-all duration-150 ${
          hoveredControl === "sort-dir"
            ? "-translate-y-0.5 border-accent/40 bg-surface-hover"
            : "hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
        }`}
      >
        {safeSortDirection === "asc" ? (
          <svg
            className="h-3.5 w-3.5 text-accent shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="m12 19-7-7h14l-7 7Z" />
            <path d="M12 5v7" />
          </svg>
        ) : (
          <svg
            className="h-3.5 w-3.5 text-accent shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="m12 5 7 7H5l7-7Z" />
            <path d="M12 19v-7" />
          </svg>
        )}
        <span className="font-mono uppercase">
          {safeSortDirection === "asc" ? "Asc" : "Desc"}
        </span>
      </button>

      {/* Lupa expandible para búsqueda por nombre */}
      <div
        className={`flex items-center overflow-hidden rounded-xl border transition-all duration-200 ${
          isSearchExpanded
            ? "w-44 sm:w-56 border-accent bg-app px-2"
            : hoveredControl === "search-toggle"
              ? "w-8 border-accent/50 bg-surface-hover/60"
              : "w-8 border-edge bg-app hover:border-accent/40"
        } h-8`}
      >
        <button
          type="button"
          onClick={handleToggleSearch}
          onPointerEnter={() => setHoveredControl("search-toggle")}
          onPointerLeave={() => setHoveredControl(null)}
          title="Buscar archivo por nombre"
          aria-label="Buscar archivo por nombre"
          aria-expanded={isSearchExpanded}
          className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
            hoveredControl === "search-toggle"
              ? "text-ink"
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
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </button>

        {isSearchExpanded && (
          <>
            <input
              ref={inputRef}
              type="search"
              value={safeQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && safeQuery.trim() === "") {
                  setManualSearchExpanded(false);
                }
              }}
              placeholder="Buscar por nombre..."
              aria-label="Buscar archivo por nombre"
              className="h-7 min-w-0 flex-1 cursor-text bg-transparent px-1.5 text-xs text-ink placeholder:text-muted focus:outline-none"
            />

            <button
              type="button"
              onClick={handleClearSearch}
              onPointerEnter={() => setHoveredControl("search-clear")}
              onPointerLeave={() => setHoveredControl(null)}
              title="Limpiar búsqueda"
              aria-label="Limpiar búsqueda"
              className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[11px] transition-colors ${
                hoveredControl === "search-clear"
                  ? "bg-surface-hover text-ink"
                  : "text-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              ✕
            </button>
          </>
        )}
      </div>
    </div>
  );
}