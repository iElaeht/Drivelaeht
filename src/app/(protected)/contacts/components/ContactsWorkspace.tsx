"use client";

import { useState } from "react";
import { useContacts, type ContactItem } from "../hooks/useContacts";
import { ContactCard } from "./ContactCard";
import { ContactComposer } from "./ContactComposer";
import { ContactEditModal } from "./ContactEditModal";
import { ContactRow } from "./ContactRow";
import { ContactToolbar } from "./ContactToolbar";

type ContactsViewMode = "grid" | "vertical";

export function ContactsWorkspace({
  initialContacts = [],
}: {
  initialContacts?: ContactItem[];
}) {
  const {
    contacts,
    filteredContacts,
    availableCompanies,
    favoriteCount,
    loading,
    creating,
    updatingId,
    deletingId,
    error,
    searchQuery,
    setSearchQuery,
    onlyFavorites,
    setOnlyFavorites,
    companyFilter,
    setCompanyFilter,
    sortBy,
    setSortBy,
    refreshContacts,
    createContact,
    updateContact,
    toggleFavorite,
    deleteContact,
  } = useContacts(initialContacts);

  const [viewMode, setViewMode] = useState<ContactsViewMode>("grid");
  const [editingContact, setEditingContact] = useState<ContactItem | null>(
    null
  );
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  return (
    <div className="cursor-default space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-ink">
            Contactos
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Organiza tus contactos personales y de empresa, destaca favoritos y
            copia datos al instante.
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo de visualización de contactos"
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

      <ContactComposer creating={creating} onCreate={createContact} />

      <ContactToolbar
        totalCount={contacts.length}
        filteredCount={filteredContacts.length}
        favoriteCount={favoriteCount}
        availableCompanies={availableCompanies}
        searchQuery={searchQuery}
        onlyFavorites={onlyFavorites}
        companyFilter={companyFilter}
        sortBy={sortBy}
        loading={loading}
        onSearchQueryChange={setSearchQuery}
        onOnlyFavoritesChange={setOnlyFavorites}
        onCompanyFilterChange={setCompanyFilter}
        onSortByChange={setSortBy}
        onRefresh={() => {
          void refreshContacts();
        }}
      />

      {error && (
        <div
          role="alert"
          className="cursor-default rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {filteredContacts.length === 0 ? (
        <div className="cursor-default rounded-2xl border border-dashed border-edge bg-surface/50 px-4 py-10 text-center">
          <p className="text-xs sm:text-sm font-medium text-ink">
            {contacts.length === 0
              ? "Aún no tienes contactos guardados"
              : "No hay contactos que coincidan con los filtros"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {contacts.length === 0
              ? "Usa el formulario de arriba para registrar un contacto personal o de empresa."
              : "Prueba limpiar la búsqueda o cambiar el filtro de favoritos o empresa."}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredContacts.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              updating={updatingId === contact.id}
              deleting={deletingId === contact.id}
              onToggleFavorite={toggleFavorite}
              onEdit={(target) => setEditingContact(target)}
              onDelete={deleteContact}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-edge bg-surface">
          <ul className="divide-y divide-edge">
            {filteredContacts.map((contact) => (
              <ContactRow
                key={contact.id}
                contact={contact}
                updating={updatingId === contact.id}
                deleting={deletingId === contact.id}
                onToggleFavorite={toggleFavorite}
                onEdit={(target) => setEditingContact(target)}
                onDelete={deleteContact}
              />
            ))}
          </ul>
        </div>
      )}

      <ContactEditModal
        key={editingContact?.id ?? "closed"}
        contact={editingContact}
        saving={editingContact ? updatingId === editingContact.id : false}
        onClose={() => setEditingContact(null)}
        onSave={updateContact}
      />
    </div>
  );
}