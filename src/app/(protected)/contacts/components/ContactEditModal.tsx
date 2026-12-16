"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ContactItem, UpdateContactInput } from "../hooks/useContacts";

export function ContactEditModal({
  contact,
  saving,
  onClose,
  onSave,
}: {
  contact: ContactItem | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: UpdateContactInput) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState<string>(() => contact?.name ?? "");
  const [phone, setPhone] = useState<string>(() => contact?.phone ?? "");
  const [email, setEmail] = useState<string>(() => contact?.email ?? "");
  const [company, setCompany] = useState<string>(() => contact?.company ?? "");
  const [companyPhone, setCompanyPhone] = useState<string>(
    () => contact?.companyPhone ?? ""
  );
  const [companyEmail, setCompanyEmail] = useState<string>(
    () => contact?.companyEmail ?? ""
  );
  const [notes, setNotes] = useState<string>(() => contact?.notes ?? "");
  const [isFavorite, setIsFavorite] = useState<boolean>(
    () => contact?.isFavorite ?? false
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  useEffect(() => {
    if (!contact) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [contact, saving, onClose]);

  if (!contact) return null;

  const currentContact = contact;
  const canSubmit = !saving && name.trim().length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setFormError(null);
    const result = await onSave({
      id: currentContact.id,
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      company: company.trim() || null,
      companyPhone: companyPhone.trim() || null,
      companyEmail: companyEmail.trim() || null,
      notes: notes.trim() || null,
      isFavorite,
    });

    if (result.ok) {
      onClose();
    } else {
      setFormError(result.error || "No se pudo guardar el contacto.");
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Editar contacto ${currentContact.name}`}
      onClick={() => {
        if (!saving) onClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] ${
        saving ? "cursor-default" : "cursor-pointer"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl cursor-default overflow-y-auto rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-ink">
              Editar contacto
            </h3>
            <p className="truncate font-mono text-[11px] text-muted">
              {currentContact.name}
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            onPointerEnter={() => setHoveredControl("close-edit-modal")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-label="Cerrar modal de edición"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs transition-colors ${
              saving
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "close-edit-modal"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer text-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="edit-contact-name"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Nombre completo *
              </label>
              <input
                id="edit-contact-name"
                type="text"
                required
                maxLength={120}
                disabled={saving}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Valeria Mendoza"
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-contact-phone"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Teléfono
              </label>
              <input
                id="edit-contact-phone"
                type="tel"
                maxLength={40}
                disabled={saving}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. +51 987 654 321"
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-contact-email"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Correo
              </label>
              <input
                id="edit-contact-email"
                type="email"
                maxLength={160}
                disabled={saving}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ej. valeria@correo.com"
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-edge bg-app/70 p-3.5">
            <span className="block cursor-default select-none font-mono text-[11px] font-medium text-accent">
              Datos de empresa (opcional)
            </span>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="edit-contact-company"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Empresa
                </label>
                <input
                  id="edit-contact-company"
                  type="text"
                  maxLength={140}
                  disabled={saving}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ej. Estudio Norte SAC"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-contact-company-phone"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Tel. empresa
                </label>
                <input
                  id="edit-contact-company-phone"
                  type="tel"
                  maxLength={40}
                  disabled={saving}
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="Ej. (01) 412-8900"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-contact-company-email"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Correo empresa
                </label>
                <input
                  id="edit-contact-company-email"
                  type="email"
                  maxLength={160}
                  disabled={saving}
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="Ej. contacto@empresa.pe"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="edit-contact-notes"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Notas
            </label>
            <textarea
              id="edit-contact-notes"
              rows={3}
              maxLength={500}
              disabled={saving}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas o referencias adicionales..."
              className={`w-full rounded-xl border border-edge bg-app px-3.5 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                saving ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => setIsFavorite((prev) => !prev)}
              onPointerEnter={() => setHoveredControl("edit-fav-toggle")}
              onPointerLeave={() => setHoveredControl(null)}
              aria-pressed={isFavorite}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                saving
                  ? "cursor-not-allowed opacity-50 border-edge bg-app text-muted"
                  : isFavorite
                    ? "cursor-pointer border-accent bg-accent-soft text-accent font-semibold"
                    : hoveredControl === "edit-fav-toggle"
                      ? "cursor-pointer border-accent/40 bg-surface-hover text-ink"
                      : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
              }`}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill={isFavorite ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>{isFavorite ? "Favorito" : "Marcar favorito"}</span>
            </button>
          </div>

          {formError && (
            <p
              role="alert"
              className="cursor-default rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-edge pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              onPointerEnter={() => setHoveredControl("cancel-edit-modal")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl border border-edge bg-app px-4 py-2 text-xs font-medium text-ink transition-colors ${
                saving
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "cancel-edit-modal"
                    ? "cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:bg-surface-hover"
              }`}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              onPointerEnter={() => setHoveredControl("save-edit-modal")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                !canSubmit
                  ? "cursor-not-allowed opacity-50"
                  : hoveredControl === "save-edit-modal"
                    ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-md shadow-accent/20"
                    : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md hover:shadow-accent/20"
              }`}
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}