"use client";

import { useState } from "react";
import type { ContactSortOption } from "@/services/contact.service";

const SORT_OPTIONS: { value: ContactSortOption; label: string }[] = [
  { value: "name_asc", label: "Nombre (A–Z)" },
  { value: "name_desc", label: "Nombre (Z–A)" },
  { value: "recent", label: "Más recientes" },
  { value: "company", label: "Por empresa" },
];

export function ContactToolbar({
  totalCount,
  filteredCount,
  favoriteCount,
  availableCompanies,
  searchQuery,
  onlyFavorites,
  companyFilter,
  sortBy,
  loading,
  onSearchQueryChange,
  onOnlyFavoritesChange,
  onCompanyFilterChange,
  onSortByChange,
  onRefresh,
}: {
  totalCount: number;
  filteredCount: number;
  favoriteCount: number;
  availableCompanies: string[];
  searchQuery: string;
  onlyFavorites: boolean;
  companyFilter: string;
  sortBy: ContactSortOption;
  loading: boolean;
  onSearchQueryChange: (value: string) => void;
  onOnlyFavoritesChange: (value: boolean) => void;
  onCompanyFilterChange: (value: string) => void;
  onSortByChange: (value: ContactSortOption) => void;
  onRefresh: () => void;
}) {
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    onlyFavorites ||
    companyFilter !== "ALL" ||
    sortBy !== "name_asc";

  function handleResetFilters() {
    onSearchQueryChange("");
    onOnlyFavoritesChange(false);
    onCompanyFilterChange("ALL");
    onSortByChange("name_asc");
  }

  return (
    <section
      aria-label="Filtros y ordenamiento de contactos"
      className="cursor-default space-y-3 rounded-2xl border border-edge bg-surface p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="cursor-default select-none font-mono text-xs font-semibold uppercase tracking-wider text-muted">
            DIRECTORIO ({filteredCount}
            {filteredCount !== totalCount ? ` / ${totalCount}` : ""})
          </span>

          {favoriteCount > 0 && (
            <span className="cursor-default select-none rounded-full border border-accent/30 bg-accent-soft/70 px-2.5 py-0.5 font-mono text-[10px] font-medium text-accent">
              {favoriteCount} {favoriteCount === 1 ? "favorito" : "favoritos"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasActiveFilters && (
            <button
              type="button"
              disabled={loading}
              onClick={handleResetFilters}
              onPointerEnter={() => setHoveredControl("reset-filters")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium transition-all duration-150 ${
                loading
                  ? "cursor-not-allowed opacity-40 text-muted"
                  : hoveredControl === "reset-filters"
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover text-ink"
                    : "cursor-pointer text-muted hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover hover:text-ink"
              }`}
            >
              Limpiar filtros
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            onPointerEnter={() => setHoveredControl("refresh-contacts")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium text-ink transition-all duration-150 ${
              loading
                ? "cursor-not-allowed opacity-50"
                : hoveredControl === "refresh-contacts"
                  ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                  : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
            }`}
          >
            <span>{loading ? "Actualizando..." : "Actualizar"}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Buscar por nombre, teléfono, correo, empresa o notas..."
            aria-label="Buscar contactos"
            className="w-full cursor-text rounded-xl border border-edge bg-app px-3.5 py-2 pr-8 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchQueryChange("")}
              onPointerEnter={() => setHoveredControl("clear-search")}
              onPointerLeave={() => setHoveredControl(null)}
              aria-label="Limpiar búsqueda"
              title="Limpiar búsqueda"
              className={`absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-[11px] transition-colors ${
                hoveredControl === "clear-search"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer text-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOnlyFavoritesChange(!onlyFavorites)}
            onPointerEnter={() => setHoveredControl("filter-favs")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={onlyFavorites}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              onlyFavorites
                ? "cursor-pointer border-accent bg-accent-soft text-accent font-semibold"
                : hoveredControl === "filter-favs"
                  ? "cursor-pointer border-accent/40 bg-surface-hover text-ink"
                  : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill={onlyFavorites ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span>Solo favoritos</span>
          </button>

          <select
            value={companyFilter}
            onChange={(e) => onCompanyFilterChange(e.target.value)}
            aria-label="Filtrar por empresa"
            className="h-8 cursor-pointer rounded-lg border border-edge bg-app px-2.5 text-xs text-ink focus:border-accent focus:outline-none transition-colors"
          >
            <option value="ALL">Todas las empresas</option>
            <option value="__NONE__">Sin empresa</option>
            {availableCompanies.map((comp) => (
              <option key={comp} value={comp}>
                {comp}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              onSortByChange(e.target.value as ContactSortOption)
            }
            aria-label="Ordenar contactos"
            className="h-8 cursor-pointer rounded-lg border border-edge bg-app px-2.5 text-xs text-ink focus:border-accent focus:outline-none transition-colors"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}