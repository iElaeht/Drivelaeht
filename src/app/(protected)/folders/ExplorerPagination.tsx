"use client";

import { useMemo } from "react";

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

  return (
    <div className="mt-6 grid grid-cols-[auto_1fr_auto] lg:grid-cols-3 items-center gap-2 sm:gap-3 rounded-2xl border border-edge bg-surface/80 px-3.5 sm:px-4 py-3">
      {/* Izquierda: Página n de n sin fondo */}
      <div className="flex items-center justify-start">
        <span className="font-mono text-[11px] text-muted whitespace-nowrap">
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
          disabled={safeCurrentPage <= 1}
          onClick={() => handleSelectPage(safeCurrentPage - 1)}
          aria-label="Página anterior"
          className="inline-flex h-8 w-8 lg:w-auto items-center justify-center gap-1 rounded-xl border border-edge bg-app lg:px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40"
        >
          <svg
            className="h-3.5 w-3.5 shrink-0"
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
          className="inline-flex lg:hidden h-8 min-w-[2rem] items-center justify-center rounded-xl bg-accent px-2.5 font-mono text-xs font-bold text-accent-fg shadow-sm"
        >
          {safeCurrentPage}
        </span>

        {/* Escritorio (lg+): lista completa de páginas */}
        <div className="hidden lg:flex flex-wrap items-center justify-center gap-1">
          {pageNumbers.map((page) => {
            const isActive = page === safeCurrentPage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => handleSelectPage(page)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl px-2 font-mono text-xs transition-colors ${
                  isActive
                    ? "bg-accent text-accent-fg font-bold shadow-sm"
                    : "border border-edge bg-app text-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                {page}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={safeCurrentPage >= safeTotalPages}
          onClick={() => handleSelectPage(safeCurrentPage + 1)}
          aria-label="Página siguiente"
          className="inline-flex h-8 w-8 lg:w-auto items-center justify-center gap-1 rounded-xl border border-edge bg-app lg:px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40"
        >
          <span className="hidden lg:inline">Siguiente</span>
          <svg
            className="h-3.5 w-3.5 shrink-0"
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

        <p className="hidden lg:block font-mono text-[11px] text-muted whitespace-nowrap">
          Mostrando <strong className="text-ink">{startItem}</strong>–
          <strong className="text-ink">{endItem}</strong> de{" "}
          <strong className="text-ink">{safeTotalItems}</strong> {itemLabel}
        </p>
      </div>
    </div>
  );
}