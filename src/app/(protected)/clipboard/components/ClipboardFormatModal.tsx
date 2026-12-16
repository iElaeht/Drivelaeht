"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  formatClipboardJson,
  transformClipboardText,
  type ClipboardCaseTransform,
  type ClipboardItem,
  type ClipboardItemType,
  type UpdateClipboardInput,
} from "../hooks/useClipboardItems";

const TYPE_OPTIONS: { value: ClipboardItemType; label: string }[] = [
  { value: "TEXT", label: "Texto" },
  { value: "CODE", label: "Código" },
  { value: "URL", label: "Enlace" },
  { value: "NOTE", label: "Nota" },
];

const CASE_TRANSFORMS: { mode: ClipboardCaseTransform; label: string }[] = [
  { mode: "uppercase", label: "MAYÚSCULAS" },
  { mode: "lowercase", label: "minúsculas" },
  { mode: "camelCase", label: "camelCase" },
  { mode: "snake_case", label: "snake_case" },
  { mode: "kebab-case", label: "kebab-case" },
  { mode: "trim_lines", label: "Limpiar líneas" },
];

export function ClipboardFormatModal({
  item,
  saving,
  onClose,
  onSave,
}: {
  item: ClipboardItem | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: UpdateClipboardInput) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [title, setTitle] = useState<string>(item?.title ?? "");
  const [content, setContent] = useState<string>(item?.content ?? "");
  const [type, setType] = useState<ClipboardItemType>(item?.type ?? "TEXT");
  const [tag, setTag] = useState<string>(item?.tag ?? "");
  const [isPinned, setIsPinned] = useState<boolean>(Boolean(item?.isPinned));
  const [notice, setNotice] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [item, saving, onClose]);

  if (!item) return null;

  const canSave = !saving && content.trim().length > 0;

  function handleApplyTransform(mode: ClipboardCaseTransform) {
    if (saving || !content.trim()) return;
    setContent((prev) => transformClipboardText(prev, mode));
    setNotice("Transformación aplicada.");
  }

  function handleFormatJson() {
    if (saving || !content.trim()) return;
    const result = formatClipboardJson(content);
    if (!result.ok) {
      setNotice("El contenido actual no es un JSON válido.");
      return;
    }
    setContent(result.formatted);
    setType("CODE");
    setNotice("JSON formateado.");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSave || !item) return;

    const result = await onSave({
      id: item.id,
      title: title.trim() || null,
      content,
      type,
      tag: tag.trim() || null,
      isPinned,
    });

    if (result.ok) {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar y formatear elemento"
      onClick={() => {
        if (!saving) onClose();
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px] ${
        saving ? "cursor-default" : "cursor-pointer"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl cursor-default overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-ink">
              Editar y formatear elemento
            </h3>
            <p className="truncate font-mono text-[11px] text-muted">
              Transforma el texto o ajusta sus metadatos antes de guardar
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            onPointerEnter={() => setHoveredControl("close-fmt")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-label="Cerrar modal de edición"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs transition-colors ${
              saving
                ? "cursor-not-allowed opacity-40 text-muted"
                : hoveredControl === "close-fmt"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer text-muted hover:bg-surface-hover hover:text-ink"
            }`}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="space-y-1.5">
            <span className="cursor-default select-none text-xs font-medium text-ink">
              Herramientas de formato rápido
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CASE_TRANSFORMS.map((tool) => {
                const hoverKey = `tool-${tool.mode}`;
                return (
                  <button
                    key={tool.mode}
                    type="button"
                    disabled={saving || !content.trim()}
                    onClick={() => handleApplyTransform(tool.mode)}
                    onPointerEnter={() => setHoveredControl(hoverKey)}
                    onPointerLeave={() => setHoveredControl(null)}
                    className={`rounded-lg border border-edge bg-app px-2.5 py-1 font-mono text-[11px] text-ink transition-colors ${
                      saving || !content.trim()
                        ? "cursor-not-allowed opacity-40"
                        : hoveredControl === hoverKey
                          ? "cursor-pointer border-accent/40 bg-surface-hover"
                          : "cursor-pointer hover:border-accent/40 hover:bg-surface-hover"
                    }`}
                  >
                    {tool.label}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={saving || !content.trim()}
                onClick={handleFormatJson}
                onPointerEnter={() => setHoveredControl("modal-json")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`rounded-lg border border-edge bg-app px-2.5 py-1 font-mono text-[11px] font-semibold text-accent transition-colors ${
                  saving || !content.trim()
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === "modal-json"
                      ? "cursor-pointer border-accent/50 bg-accent-soft"
                      : "cursor-pointer hover:border-accent/50 hover:bg-accent-soft"
                }`}
              >
                Formatear JSON
              </button>
            </div>
            {notice && (
              <p className="cursor-default text-[11px] text-accent">{notice}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label
                htmlFor="modal-clipboard-title"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Título
              </label>
              <input
                id="modal-clipboard-title"
                type="text"
                maxLength={120}
                disabled={saving}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título opcional"
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="modal-clipboard-type"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Tipo
              </label>
              <select
                id="modal-clipboard-type"
                disabled={saving}
                value={type}
                onChange={(e) => setType(e.target.value as ClipboardItemType)}
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                }`}
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="modal-clipboard-tag"
                className="cursor-pointer text-xs font-medium text-ink"
              >
                Etiqueta
              </label>
              <input
                id="modal-clipboard-tag"
                type="text"
                maxLength={40}
                disabled={saving}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Ej. Trabajo"
                className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                  saving ? "cursor-not-allowed opacity-50" : "cursor-text"
                }`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="modal-clipboard-content"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Contenido
            </label>
            <textarea
              id="modal-clipboard-content"
              rows={6}
              maxLength={32000}
              disabled={saving}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (notice) setNotice(null);
              }}
              className={`w-full rounded-xl border border-edge bg-app px-3.5 py-2.5 text-xs sm:text-sm text-ink focus:border-accent focus:outline-none transition-colors ${
                type === "CODE" ? "font-mono text-xs" : ""
              } ${saving ? "cursor-not-allowed opacity-50" : "cursor-text"}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => setIsPinned((prev) => !prev)}
              onPointerEnter={() => setHoveredControl("modal-pin")}
              onPointerLeave={() => setHoveredControl(null)}
              aria-pressed={isPinned}
              className={`inline-flex h-8 items-center rounded-xl border px-3 text-xs font-medium transition-colors ${
                saving
                  ? "cursor-not-allowed opacity-40 border-edge bg-app text-muted"
                  : isPinned
                    ? "cursor-pointer border-accent bg-accent-soft text-accent font-semibold"
                    : hoveredControl === "modal-pin"
                      ? "cursor-pointer border-accent/40 bg-surface-hover text-ink"
                      : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
              }`}
            >
              {isPinned ? "Elemento fijado" : "Fijar elemento"}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                onPointerEnter={() => setHoveredControl("modal-cancel")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`rounded-xl border border-edge bg-app px-4 py-2 text-xs font-medium text-ink transition-colors ${
                  saving
                    ? "cursor-not-allowed opacity-40"
                    : hoveredControl === "modal-cancel"
                      ? "cursor-pointer border-accent/40 bg-surface-hover"
                      : "cursor-pointer hover:bg-surface-hover"
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!canSave}
                onPointerEnter={() => setHoveredControl("modal-save")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                  !canSave
                    ? "cursor-not-allowed opacity-50"
                    : hoveredControl === "modal-save"
                      ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-sm"
                      : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover"
                }`}
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}