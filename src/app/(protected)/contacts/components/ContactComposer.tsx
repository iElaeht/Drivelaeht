"use client";

import { useState, type FormEvent } from "react";
import type { CreateContactInput } from "../hooks/useContacts";

export function ContactComposer({
  creating,
  onCreate,
}: {
  creating: boolean;
  onCreate: (input: CreateContactInput) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isFavorite, setIsFavorite] = useState<boolean>(false);

  const [showCompanyFields, setShowCompanyFields] = useState<boolean>(false);
  const [company, setCompany] = useState<string>("");
  const [companyPhone, setCompanyPhone] = useState<string>("");
  const [companyEmail, setCompanyEmail] = useState<string>("");

  const [helperNotice, setHelperNotice] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const hasCompanyData =
    company.trim().length > 0 ||
    companyPhone.trim().length > 0 ||
    companyEmail.trim().length > 0;

  const hasDraftData =
    name.trim().length > 0 ||
    phone.trim().length > 0 ||
    email.trim().length > 0 ||
    notes.trim().length > 0 ||
    isFavorite ||
    hasCompanyData;

  const canSubmit = !creating && name.trim().length > 0;

  function handleClearDraft() {
    if (creating || !hasDraftData) return;
    setName("");
    setPhone("");
    setEmail("");
    setNotes("");
    setIsFavorite(false);
    setCompany("");
    setCompanyPhone("");
    setCompanyEmail("");
    setShowCompanyFields(false);
    setHelperNotice("Formulario limpiado.");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    const result = await onCreate({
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
      setName("");
      setPhone("");
      setEmail("");
      setNotes("");
      setIsFavorite(false);
      setCompany("");
      setCompanyPhone("");
      setCompanyEmail("");
      setShowCompanyFields(false);
      setHelperNotice(null);
    }
  }

  return (
    <section
      aria-label="Nuevo contacto"
      className="cursor-default rounded-2xl border border-edge bg-surface p-4 sm:p-5 shadow-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="cursor-default select-none font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Nuevo contacto
            </span>
            {isFavorite && (
              <span className="cursor-default select-none rounded-full border border-accent/35 bg-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-medium text-accent">
                Favorito
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={creating}
              onClick={() => setShowCompanyFields((prev) => !prev)}
              onPointerEnter={() => setHoveredControl("toggle-company")}
              onPointerLeave={() => setHoveredControl(null)}
              aria-pressed={showCompanyFields || hasCompanyData}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-all duration-150 ${
                creating
                  ? "cursor-not-allowed opacity-40 border-edge bg-app text-muted"
                  : showCompanyFields || hasCompanyData
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-accent-soft text-accent font-semibold"
                    : hoveredControl === "toggle-company"
                      ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover text-ink"
                      : "cursor-pointer border-edge bg-app text-muted hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover hover:text-ink"
              }`}
            >
              <span>
                {showCompanyFields || hasCompanyData
                  ? "Ocultar empresa"
                  : "+ Contacto de empresa (opcional)"}
              </span>
            </button>

            <button
              type="button"
              disabled={creating || !hasDraftData}
              onClick={handleClearDraft}
              onPointerEnter={() => setHoveredControl("clear-draft")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium transition-all duration-150 ${
                creating || !hasDraftData
                  ? "cursor-not-allowed opacity-40 text-muted"
                  : hoveredControl === "clear-draft"
                    ? "-translate-y-0.5 cursor-pointer border-rose-500/40 bg-rose-500/10 text-rose-400"
                    : "cursor-pointer text-muted hover:-translate-y-0.5 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
              }`}
            >
              Limpiar borrador
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label
              htmlFor="contact-name"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Nombre completo *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              maxLength={120}
              disabled={creating}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (helperNotice) setHelperNotice(null);
              }}
              placeholder="Ej. Valeria Mendoza"
              className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                creating ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="contact-phone"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Teléfono (opcional)
            </label>
            <input
              id="contact-phone"
              type="tel"
              maxLength={40}
              disabled={creating}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ej. +51 987 654 321"
              className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                creating ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="contact-email"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Correo (opcional)
            </label>
            <input
              id="contact-email"
              type="email"
              maxLength={160}
              disabled={creating}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ej. valeria@correo.com"
              className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                creating ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>
        </div>

        {(showCompanyFields || hasCompanyData) && (
          <div className="space-y-3 rounded-xl border border-edge bg-app/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="cursor-default select-none font-mono text-[11px] font-medium text-accent">
                Datos de empresa (opcional)
              </span>
              <span className="cursor-default select-none text-[11px] text-muted">
                Útil para clientes, proveedores o referencias laborales
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="contact-company"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Empresa
                </label>
                <input
                  id="contact-company"
                  type="text"
                  maxLength={140}
                  disabled={creating}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ej. Estudio Norte SAC"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    creating ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="contact-company-phone"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Teléfono de empresa
                </label>
                <input
                  id="contact-company-phone"
                  type="tel"
                  maxLength={40}
                  disabled={creating}
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="Ej. (01) 412-8900"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    creating ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="contact-company-email"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Correo de empresa
                </label>
                <input
                  id="contact-company-email"
                  type="email"
                  maxLength={160}
                  disabled={creating}
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="Ej. contacto@estudionorte.pe"
                  className={`w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                    creating ? "cursor-not-allowed opacity-50" : "cursor-text"
                  }`}
                />
              </div>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="contact-notes"
            className="cursor-pointer text-xs font-medium text-ink"
          >
            Notas (opcional)
          </label>
          <textarea
            id="contact-notes"
            rows={2}
            maxLength={500}
            disabled={creating}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Horario de atención, área, detalle de coordinación..."
            className={`w-full rounded-xl border border-edge bg-app px-3.5 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
              creating ? "cursor-not-allowed opacity-50" : "cursor-text"
            }`}
          />

          {helperNotice && (
            <p className="cursor-default text-[11px] text-accent">
              {helperNotice}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={creating}
            onClick={() => setIsFavorite((prev) => !prev)}
            onPointerEnter={() => setHoveredControl("fav-toggle")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={isFavorite}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
              creating
                ? "cursor-not-allowed opacity-50 border-edge bg-app text-muted"
                : isFavorite
                  ? "cursor-pointer border-accent bg-accent-soft text-accent font-semibold"
                  : hoveredControl === "fav-toggle"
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
            <span>{isFavorite ? "Marcado como favorito" : "Marcar favorito"}</span>
          </button>

          <button
            type="submit"
            disabled={!canSubmit}
            onPointerEnter={() => setHoveredControl("save-contact")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold text-accent-fg transition-all duration-150 ${
              !canSubmit
                ? "cursor-not-allowed opacity-50"
                : hoveredControl === "save-contact"
                  ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-md shadow-accent/20"
                  : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md hover:shadow-accent/20"
            }`}
          >
            {creating ? "Guardando..." : "Guardar contacto"}
          </button>
        </div>
      </form>
    </section>
  );
}