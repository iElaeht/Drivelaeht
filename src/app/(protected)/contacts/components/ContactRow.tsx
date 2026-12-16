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

function buildRowSummary(contact: ContactItem): string {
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

export function ContactRow({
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
  const isRowHovered = hoveredControl === `row-${contact.id}`;
  const companySummary = [
    contact.company,
    contact.companyPhone ? `Tel: ${contact.companyPhone}` : null,
    contact.companyEmail,
  ]
    .filter(Boolean)
    .join(" · ");

  async function handleCopy() {
    if (isBusy) return;
    try {
      await navigator.clipboard.writeText(buildRowSummary(contact));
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
    <li
      onPointerEnter={() => setHoveredControl(`row-${contact.id}`)}
      onPointerLeave={() => setHoveredControl(null)}
      className={`flex flex-col gap-2.5 px-4 py-3 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
        confirmingDelete
          ? "bg-rose-500/5"
          : contact.isFavorite
            ? isRowHovered
              ? "bg-accent-soft/25"
              : "bg-accent-soft/15"
            : isRowHovered
              ? "bg-surface-hover/50"
              : "hover:bg-surface-hover/50"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <div
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 cursor-default select-none items-center justify-center rounded-xl border font-mono text-xs font-bold ${
            contact.isFavorite
              ? "border-accent/40 bg-accent-soft text-accent"
              : "border-edge bg-app text-ink"
          }`}
        >
          {getInitials(contact.name)}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-xs sm:text-sm font-bold text-ink">
              {contact.name}
            </span>

            {contact.isFavorite && (
              <span className="cursor-default select-none rounded-md border border-accent/35 bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                Favorito
              </span>
            )}

            {contact.phone && (
              <span className="truncate font-mono text-[11px] text-muted">
                · {contact.phone}
              </span>
            )}

            {contact.email && (
              <span className="truncate text-[11px] text-muted">
                · {contact.email}
              </span>
            )}
          </div>

          {companySummary && (
            <p className="truncate text-[11px] text-accent">
              <span className="cursor-default select-none font-mono font-semibold">
                Empresa:{" "}
              </span>
              <span className="text-ink/90">{companySummary}</span>
            </p>
          )}

          {contact.notes && (
            <p className="line-clamp-1 cursor-default text-[11px] text-muted">
              {contact.notes}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1.5">
        {confirmingDelete ? (
          <>
            <span className="mr-1 cursor-default select-none text-[11px] font-medium text-rose-400">
              ¿Eliminar?
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleConfirmDelete}
              onPointerEnter={() => setHoveredControl(`row-del-ok-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              className={`inline-flex h-7 items-center rounded-lg bg-rose-500 px-2.5 text-[11px] font-semibold text-white transition-colors ${
                isBusy
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === `row-del-ok-${contact.id}`
                    ? "cursor-pointer bg-rose-600"
                    : "cursor-pointer hover:bg-rose-600"
              }`}
            >
              {deleting ? "Borrando..." : "Sí"}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmingDelete(false)}
              onPointerEnter={() => setHoveredControl(`row-del-no-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium text-muted transition-colors ${
                isBusy
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === `row-del-no-${contact.id}`
                    ? "cursor-pointer bg-surface-hover text-ink"
                    : "cursor-pointer hover:bg-surface-hover hover:text-ink"
              }`}
            >
              No
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleFavorite(contact)}
              onPointerEnter={() => setHoveredControl(`row-fav-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              title={
                contact.isFavorite ? "Quitar de favoritos" : "Marcar favorito"
              }
              aria-label={
                contact.isFavorite
                  ? `Quitar ${contact.name} de favoritos`
                  : `Marcar ${contact.name} como favorito`
              }
              aria-pressed={contact.isFavorite}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                isBusy
                  ? "cursor-not-allowed opacity-40 border-edge bg-app text-muted"
                  : contact.isFavorite
                    ? "cursor-pointer border-accent/40 bg-accent-soft text-accent"
                    : hoveredControl === `row-fav-${contact.id}`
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

            <button
              type="button"
              disabled={isBusy}
              onClick={handleCopy}
              onPointerEnter={() => setHoveredControl(`row-copy-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold transition-all duration-150 ${
                isBusy
                  ? "cursor-not-allowed opacity-50 bg-accent-soft text-accent"
                  : copied
                    ? "cursor-pointer bg-emerald-500/15 text-emerald-300"
                    : hoveredControl === `row-copy-${contact.id}`
                      ? "-translate-y-0.5 cursor-pointer bg-accent text-accent-fg"
                      : "cursor-pointer bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg"
              }`}
            >
              {copied ? "Copiado" : "Copiar"}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEdit(contact)}
              onPointerEnter={() => setHoveredControl(`row-edit-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              title="Editar contacto"
              aria-label={`Editar ${contact.name}`}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                isBusy
                  ? "cursor-not-allowed opacity-40 text-muted"
                  : hoveredControl === `row-edit-${contact.id}`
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
              onPointerEnter={() => setHoveredControl(`row-del-${contact.id}`)}
              onPointerLeave={() => setHoveredControl(`row-${contact.id}`)}
              title="Eliminar contacto"
              aria-label={`Eliminar ${contact.name}`}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                isBusy
                  ? "cursor-not-allowed opacity-40 text-muted"
                  : hoveredControl === `row-del-${contact.id}`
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
}