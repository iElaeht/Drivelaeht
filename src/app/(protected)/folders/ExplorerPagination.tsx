"use client";

import { useMemo, useState } from "react";

export function ExplorerPagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "archivos",
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const safeTotalItems = Math.max(0, Math.floor(Number(totalItems) || 0));
  const safePageSize = Math.max(1, Math.floor(Number(pageSize) || 16));
  const safeTotalPages = Math.max(
    1,
    Math.min(
      500,
      Math.max(
        Math.ceil(safeTotalItems / safePageSize),
        Math.floor(Number(totalPages) || 1)
      )
    )
  );
  const safeCurrentPage = Math.min(
    safeTotalPages,
    Math.max(1, Math.floor(Number(currentPage) || 1))
  );

  const startItem = (safeCurrentPage - 1) * safePageSize + 1;
  const endItem = Math.min(safeTotalItems, safeCurrentPage * safePageSize);

  const pageNumbers = useMemo(
    () => Array.from({ length: safeTotalPages }, (_, idx) => idx + 1),
    [safeTotalPages]
  );

  if (safeTotalItems < 1) return null;

  function handleSelectPage(targetPage: number) {
    const clamped = Math.min(safeTotalPages, Math.max(1, targetPage));
    if (clamped !== safeCurrentPage) {
      onPageChange(clamped);
    }
  }

  const prevDisabled = safeCurrentPage <= 1;
  const nextDisabled = safeCurrentPage >= safeTotalPages;

  return (
    <div className="mt-6 grid cursor-default grid-cols-[auto_1fr_auto] lg:grid-cols-3 items-center gap-2 sm:gap-3 rounded-2xl border border-edge bg-surface/80 px-3.5 sm:px-4 py-3">
      {/* Izquierda: Página n de n sin fondo */}
      <div className="flex items-center justify-start">
        <span className="cursor-default select-none font-mono text-[11px] text-muted whitespace-nowrap">
          Página{" "}
          <strong className="font-semibold text-ink">{safeCurrentPage}</strong>{" "}
          de{" "}
          <strong className="font-semibold text-ink">{safeTotalPages}</strong>
        </span>
      </div>

      {/* Centro: Mobile/Tablet "< N >" centrado; Desktop "< Anterior | N | Siguiente >" */}
      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={prevDisabled}
          onClick={() => handleSelectPage(safeCurrentPage - 1)}
          onPointerEnter={() => setHoveredControl("prev")}
          onPointerLeave={() => setHoveredControl(null)}
          aria-label="Página anterior"
          className={`group inline-flex h-8 w-8 lg:w-auto items-center justify-center gap-1 rounded-xl border border-edge bg-app lg:px-3 text-xs font-medium text-ink transition-all duration-150 disabled:pointer-events-none ${
            prevDisabled
              ? "cursor-not-allowed opacity-40"
              : hoveredControl === "prev"
                ? "-translate-y-0.5 cursor-pointer border-accent/50 bg-surface-hover shadow-xs"
                : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
          }`}
        >
          <svg
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
              !prevDisabled && hoveredControl === "prev"
                ? "-translate-x-0.5"
                : "group-hover:-translate-x-0.5"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          <span className="hidden lg:inline">Anterior</span>
        </button>

        {/* Mobile y tablet: solo número de página actual N */}
        <span
          aria-current="page"
          className="inline-flex lg:hidden h-8 min-w-[2rem] cursor-default select-none items-center justify-center rounded-xl bg-accent px-2.5 font-mono text-xs font-bold text-accent-fg shadow-sm"
        >
          {safeCurrentPage}
        </span>

        {/* Escritorio (lg+): lista completa de páginas */}
        <div className="hidden lg:flex flex-wrap items-center justify-center gap-1">
          {pageNumbers.map((page) => {
            const isActive = page === safeCurrentPage;
            const isHovered = hoveredControl === `page-${page}`;
            return (
              <button
                key={page}
                type="button"
                onClick={() => handleSelectPage(page)}
                onPointerEnter={() => setHoveredControl(`page-${page}`)}
                onPointerLeave={() => setHoveredControl(null)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex h-8 min-w-[2rem] cursor-pointer items-center justify-center rounded-xl px-2 font-mono text-xs transition-all duration-150 ${
                  isActive
                    ? "bg-accent text-accent-fg font-bold shadow-sm"
                    : isHovered
                      ? "-translate-y-0.5 border border-accent/50 bg-surface-hover text-ink shadow-xs"
                      : "border border-edge bg-app text-muted hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover hover:text-ink"
                }`}
              >
                {page}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={nextDisabled}
          onClick={() => handleSelectPage(safeCurrentPage + 1)}
          onPointerEnter={() => setHoveredControl("next")}
          onPointerLeave={() => setHoveredControl(null)}
          aria-label="Página siguiente"
          className={`group inline-flex h-8 w-8 lg:w-auto items-center justify-center gap-1 rounded-xl border border-edge bg-app lg:px-3 text-xs font-medium text-ink transition-all duration-150 disabled:pointer-events-none ${
            nextDisabled
              ? "cursor-not-allowed opacity-40"
              : hoveredControl === "next"
                ? "-translate-y-0.5 cursor-pointer border-accent/50 bg-surface-hover shadow-xs"
                : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
          }`}
        >
          <span className="hidden lg:inline">Siguiente</span>
          <svg
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
              !nextDisabled && hoveredControl === "next"
                ? "translate-x-0.5"
                : "group-hover:translate-x-0.5"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Derecha: Espaciador invisible en mobile/tablet para centrar "< N >"; rango en lg+ */}
      <div className="flex items-center justify-end">
        <span
          aria-hidden="true"
          className="font-mono text-[11px] opacity-0 pointer-events-none select-none whitespace-nowrap lg:hidden"
        >
          Página {safeCurrentPage} de {safeTotalPages}
        </span>

        <p className="hidden lg:block cursor-default select-none font-mono text-[11px] text-muted whitespace-nowrap">
          Mostrando <strong className="text-ink">{startItem}</strong>–
          <strong className="text-ink">{endItem}</strong> de{" "}
          <strong className="text-ink">{safeTotalItems}</strong> {itemLabel}
        </p>
      </div>
    </div>
  );
}