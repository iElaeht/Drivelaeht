"use client";

import { useState } from "react";
import {
  useClipboardItems,
  type ClipboardItem,
} from "../hooks/useClipboardItems";
import { ClipboardComposer } from "./ClipboardComposer";
import { ClipboardDeleteConfirm } from "./ClipboardDeleteConfirm";
import { ClipboardFormatModal } from "./ClipboardFormatModal";
import { ClipboardItemCard } from "./ClipboardItemCard";
import { ClipboardItemRow } from "./ClipboardItemRow";
import { ClipboardToolbar } from "./ClipboardToolbar";

type ClipboardViewMode = "grid" | "vertical";

export function ClipboardWorkspace({
  initialItems = [],
}: {
  initialItems?: ClipboardItem[];
}) {
  const {
    items,
    filteredItems,
    availableTags,
    pinnedCount,
    loading,
    creating,
    updatingId,
    deletingId,
    clearingScope,
    error,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    tagFilter,
    setTagFilter,
    onlyPinned,
    setOnlyPinned,
    refreshItems,
    createItem,
    updateItem,
    togglePin,
    deleteItem,
    clearItems,
  } = useClipboardItems(initialItems);

  const [viewMode, setViewMode] = useState<ClipboardViewMode>("grid");
  const [editingItem, setEditingItem] = useState<ClipboardItem | null>(null);
  const [clearScopeModal, setClearScopeModal] = useState<
    "unpinned" | "all" | null
  >(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const unpinnedCount = Math.max(0, items.length - pinnedCount);
  const affectedClearCount =
    clearScopeModal === "all" ? items.length : unpinnedCount;

  return (
    <div className="cursor-default space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-ink">
            Portapapeles
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Guarda, formatea, fija y copia fragmentos, enlaces y notas rápidas.
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo de visualización del portapapeles"
          className="inline-flex items-center rounded-xl border border-edge bg-surface p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            onPointerEnter={() => setHoveredControl("ws-view-grid")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={viewMode === "grid"}
            className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
              viewMode === "grid"
                ? "bg-accent-soft text-accent font-semibold"
                : hoveredControl === "ws-view-grid"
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
            <span>Cuadrícula</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("vertical")}
            onPointerEnter={() => setHoveredControl("ws-view-vertical")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={viewMode === "vertical"}
            className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
              viewMode === "vertical"
                ? "bg-accent-soft text-accent font-semibold"
                : hoveredControl === "ws-view-vertical"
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
            <span>Lista</span>
          </button>
        </div>
      </div>

      <ClipboardComposer creating={creating} onCreate={createItem} />

      <ClipboardToolbar
        totalCount={items.length}
        filteredCount={filteredItems.length}
        pinnedCount={pinnedCount}
        availableTags={availableTags}
        searchQuery={searchQuery}
        typeFilter={typeFilter}
        tagFilter={tagFilter}
        onlyPinned={onlyPinned}
        loading={loading}
        clearingScope={clearingScope}
        onSearchQueryChange={setSearchQuery}
        onTypeFilterChange={setTypeFilter}
        onTagFilterChange={setTagFilter}
        onOnlyPinnedChange={setOnlyPinned}
        onRefresh={() => {
          void refreshItems(100);
        }}
        onClearRequest={(scope) => setClearScopeModal(scope)}
      />

      {error && (
        <div
          role="alert"
          className="cursor-default rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="cursor-default rounded-2xl border border-dashed border-edge bg-surface/50 px-4 py-10 text-center">
          <p className="text-xs sm:text-sm font-medium text-ink">
            {items.length === 0
              ? "Tu portapapeles está vacío"
              : "No hay elementos que coincidan con los filtros"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {items.length === 0
              ? "Usa el compositor de arriba para guardar texto, código, enlaces o notas."
              : "Prueba limpiar la búsqueda o cambiar el filtro de tipo o etiqueta."}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <ClipboardItemCard
              key={item.id}
              item={item}
              updating={updatingId === item.id}
              deleting={deletingId === item.id}
              onTogglePin={togglePin}
              onEditFormat={(target) => setEditingItem(target)}
              onDelete={deleteItem}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
          <ul className="divide-y divide-edge">
            {filteredItems.map((item) => (
              <ClipboardItemRow
                key={item.id}
                item={item}
                updating={updatingId === item.id}
                deleting={deletingId === item.id}
                onTogglePin={togglePin}
                onEditFormat={(target) => setEditingItem(target)}
                onDelete={deleteItem}
              />
            ))}
          </ul>
        </div>
      )}

      <ClipboardFormatModal
        key={editingItem?.id ?? "closed"}
        item={editingItem}
        saving={editingItem ? updatingId === editingItem.id : false}
        onClose={() => setEditingItem(null)}
        onSave={updateItem}
      />

      <ClipboardDeleteConfirm
        scope={clearScopeModal}
        affectedCount={affectedClearCount}
        submitting={clearingScope !== null}
        onClose={() => setClearScopeModal(null)}
        onConfirm={clearItems}
      />
    </div>
  );
}