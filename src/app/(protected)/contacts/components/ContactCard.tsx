"use client";

import { useEffect, useRef, useState } from "react";
import type { ContactItem } from "../hooks/useContacts";

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function buildCopySummary(contact: ContactItem): string {
  const lines: string[] = [contact.name];
  if (contact.phone) lines.push(`Tel: ${contact.phone}`);
  if (contact.email) lines.push(`Correo: ${contact.email}`);
  if (contact.company) {
    const companyParts = [contact.company];
    if (contact.companyPhone) companyParts.push(`Tel: ${contact.companyPhone}`);
    if (contact.companyEmail) companyParts.push(`Correo: ${contact.companyEmail}`);
    lines.push(`Empresa: ${companyParts.join(" · ")}`);
  }
  if (contact.notes) lines.push(`Notas: ${contact.notes}`);
  return lines.join("\n");
}

export function ContactCard({
  contact,
  updating,
  deleting,
  onToggleFavorite,
  onEdit,
  onDelete,
}: {
  contact: ContactItem;
  updating: boolean;
  deleting: boolean;
  onToggleFavorite: (contact: ContactItem) => Promise<unknown> | void;
  onEdit: (contact: ContactItem) => void;
  onDelete: (id: string) => Promise<unknown> | void;
}) {
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const isBusy = updating || deleting;
  const isCardHovered = hoveredControl === `card-${contact.id}`;
  const hasCompanyBlock = Boolean(
    contact.company || contact.companyPhone || contact.companyEmail
  );

  async function handleCopy() {
    if (isBusy) return;
    try {
      await navigator.clipboard.writeText(buildCopySummary(contact));
      setCopied(true);
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  }

  async function handleConfirmDelete() {
    if (isBusy) return;
    await onDelete(contact.id);
    setConfirmingDelete(false);
  }

  return (
    <article
      onPointerEnter={() => setHoveredControl(`card-${contact.id}`)}
      onPointerLeave={() => setHoveredControl(null)}
      className={`group flex flex-col justify-between gap-3.5 rounded-2xl border p-4 transition-all duration-150 ${
        confirmingDelete
          ? "border-rose-500/40 bg-rose-500/5"
          : contact.isFavorite
            ? isCardHovered
              ? "-translate-y-0.5 border-accent/60 bg-surface shadow-md shadow-accent/10"
              : "border-accent/45 bg-surface/95 shadow-sm shadow-accent/5"
            : isCardHovered
              ? "-translate-y-0.5 border-accent/40 bg-surface shadow-md"
              : "border-edge bg-surface hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div
              aria-hidden="true"
              className={`flex h-10 w-10 shrink-0 cursor-default select-none items-center justify-center rounded-xl border font-mono text-xs font-bold ${
                contact.isFavorite
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-edge bg-app text-ink"
              }`}
            >
              {getInitials(contact.name)}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="truncate text-sm font-bold text-ink">
                  {contact.name}
                </h3>
                {contact.isFavorite && (
                  <span className="cursor-default select-none rounded-md border border-accent/35 bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                    Favorito
                  </span>
                )}
              </div>
              {contact.company && (
                <p className="truncate text-xs font-medium text-muted">
                  {contact.company}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onToggleFavorite(contact)}
            onPointerEnter={() => setHoveredControl(`card-fav-${contact.id}`)}
            onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
            title={
              contact.isFavorite ? "Quitar de favoritos" : "Marcar favorito"
            }
            aria-label={
              contact.isFavorite
                ? `Quitar ${contact.name} de favoritos`
                : `Marcar ${contact.name} como favorito`
            }
            aria-pressed={contact.isFavorite}
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isBusy
                ? "cursor-not-allowed opacity-40 border-edge bg-app text-muted"
                : contact.isFavorite
                  ? "cursor-pointer border-accent/40 bg-accent-soft text-accent"
                  : hoveredControl === `card-fav-${contact.id}`
                    ? "cursor-pointer border-accent/40 bg-app text-ink"
                    : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill={contact.isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        </div>

        <div className="space-y-1 text-xs">
          {contact.phone && (
            <p className="truncate font-mono text-[11px] text-ink">
              <span className="cursor-default select-none text-muted">Tel: </span>
              <span>{contact.phone}</span>
            </p>
          )}
          {contact.email && (
            <p className="truncate text-ink">
              <span className="cursor-default select-none text-muted">
                Correo:{" "}
              </span>
              <span>{contact.email}</span>
            </p>
          )}
          {!contact.phone && !contact.email && (
            <p className="cursor-default italic text-[11px] text-muted">
              Sin teléfono ni correo directo
            </p>
          )}
        </div>

        {hasCompanyBlock && (
          <div className="space-y-1 rounded-xl border border-edge/80 bg-app/70 px-3 py-2 text-[11px]">
            <p className="cursor-default select-none font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
              Empresa
            </p>
            {contact.company && (
              <p className="truncate font-medium text-ink">{contact.company}</p>
            )}
            {contact.companyPhone && (
              <p className="truncate font-mono text-muted">
                Tel: <span className="text-ink">{contact.companyPhone}</span>
              </p>
            )}
            {contact.companyEmail && (
              <p className="truncate text-muted">
                Correo: <span className="text-ink">{contact.companyEmail}</span>
              </p>
            )}
          </div>
        )}

        {contact.notes && (
          <p className="line-clamp-2 cursor-default text-xs text-muted">
            {contact.notes}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-edge/70 pt-3">
        {confirmingDelete ? (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="cursor-default select-none text-xs font-medium text-rose-400">
              ¿Eliminar contacto?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleConfirmDelete}
                onPointerEnter={() => setHoveredControl(`card-del-ok-${contact.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
                className={`inline-flex h-7 items-center rounded-lg bg-rose-500 px-2.5 text-xs font-semibold text-white transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === `card-del-ok-${contact.id}`
                      ? "cursor-pointer bg-rose-600"
                      : "cursor-pointer hover:bg-rose-600"
                }`}
              >
                {deleting ? "Borrando..." : "Sí, eliminar"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmingDelete(false)}
                onPointerEnter={() => setHoveredControl(`card-del-no-${contact.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
                className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 text-xs font-medium text-muted transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === `card-del-no-${contact.id}`
                      ? "cursor-pointer bg-surface-hover text-ink"
                      : "cursor-pointer hover:bg-surface-hover hover:text-ink"
                }`}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleCopy}
              onPointerEnter={() => setHoveredControl(`card-copy-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
              className={`inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-semibold transition-all duration-150 ${
                isBusy
                  ? "cursor-not-allowed opacity-50 bg-accent-soft text-accent"
                  : copied
                    ? "cursor-pointer bg-emerald-500/15 text-emerald-300"
                    : hoveredControl === `card-copy-${contact.id}`
                      ? "-translate-y-0.5 cursor-pointer bg-accent text-accent-fg"
                      : "cursor-pointer bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg"
              }`}
            >
              {copied ? "Copiado" : "Copiar datos"}
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onEdit(contact)}
                onPointerEnter={() => setHoveredControl(`card-edit-${contact.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
                title="Editar contacto"
                aria-label={`Editar ${contact.name}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40 text-muted"
                    : hoveredControl === `card-edit-${contact.id}`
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
                onClick={() => setConfirmingDelete(true)}
                onPointerEnter={() => setHoveredControl(`card-del-${contact.id}`)}
                onPointerLeave={() => setHoveredControl(`card-${contact.id}`)}
                title="Eliminar contacto"
                aria-label={`Eliminar ${contact.name}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  isBusy
                    ? "cursor-not-allowed opacity-40 text-muted"
                    : hoveredControl === `card-del-${contact.id}`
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
    </article>
  );
}