"use client";

import { useState, type FormEvent } from "react";
import {
  formatClipboardJson,
  transformClipboardText,
  type ClipboardItemType,
  type CreateClipboardInput,
} from "../hooks/useClipboardItems";

const TYPE_OPTIONS: { value: ClipboardItemType; label: string }[] = [
  { value: "TEXT", label: "Texto" },
  { value: "CODE", label: "Código" },
  { value: "URL", label: "Enlace" },
  { value: "NOTE", label: "Nota" },
];

const QUICK_TAGS = ["Trabajo", "Código", "Enlaces", "Comandos"] as const;

interface DynamicPlaceholders {
  title: string;
  content: string;
}

function getDynamicPlaceholders(
  type: ClipboardItemType,
  activeTag: string
): DynamicPlaceholders {
  const normalizedTag = activeTag.trim().toLowerCase();

  if (normalizedTag === "comandos") {
    return {
      title: "Ej. Sincronizar schema y cliente",
      content: "npx prisma db push && npx prisma generate",
    };
  }

  if (type === "CODE") {
    return {
      title: "Ej. Helper de formato o consulta",
      content:
        "export function normalizeLabel(value: string) {\n  return value.trim().toLowerCase();\n}",
    };
  }

  if (type === "URL") {
    return {
      title: "Ej. Repo, documentación o recurso",
      content: "https://ejemplo.com/documentacion-o-recurso",
    };
  }

  if (type === "NOTE") {
    return {
      title: "Ej. Pendiente de revisión",
      content:
        "Recordar validar permisos y probar el flujo en móvil antes de cerrar la tarea.",
    };
  }

  return {
    title: "Ej. Respuesta rápida o frase base",
    content:
      "Escribe o pega aquí un texto listo para copiar y reutilizar en un clic.",
  };
}

export function ClipboardComposer({
  creating,
  onCreate,
}: {
  creating: boolean;
  onCreate: (input: CreateClipboardInput) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [type, setType] = useState<ClipboardItemType>("TEXT");
  const [tag, setTag] = useState<string>("");
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [readingClipboard, setReadingClipboard] = useState<boolean>(false);
  const [helperNotice, setHelperNotice] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const hasDraftData =
    title.trim().length > 0 ||
    content.trim().length > 0 ||
    tag.trim().length > 0 ||
    isPinned;
  const canSubmit = !creating && content.trim().length > 0;
  const charCount = content.length;
  const lineCount = content ? content.split("\n").length : 0;
  const placeholders = getDynamicPlaceholders(type, tag);

  function detectTypeFromValue(value: string): ClipboardItemType {
    const trimmed = value.trim();
    if (/^https?:\/\/\S+$/i.test(trimmed)) {
      return "URL";
    }
    if (
      trimmed.startsWith("{") ||
      trimmed.startsWith("[") ||
      /\b(const|let|var|function|import|export|SELECT|FROM|INSERT|UPDATE|DELETE|class)\b/.test(
        trimmed
      )
    ) {
      return "CODE";
    }
    return "TEXT";
  }

  async function handlePasteFromSystem() {
    if (creating || readingClipboard) return;
    setReadingClipboard(true);
    setHelperNotice(null);

    try {
      if (!navigator.clipboard?.readText) {
        setHelperNotice("Tu navegador no permite leer el portapapeles aquí.");
        return;
      }

      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setHelperNotice("El portapapeles del sistema está vacío.");
        return;
      }

      setContent(text);
      if (!title.trim()) {
        setType(detectTypeFromValue(text));
      }
      setHelperNotice("Contenido pegado desde el portapapeles.");
    } catch {
      setHelperNotice("Permiso denegado o no disponible para leer el portapapeles.");
    } finally {
      setReadingClipboard(false);
    }
  }

  function handleFormatJson() {
    if (!content.trim()) return;
    const result = formatClipboardJson(content);
    if (!result.ok) {
      setHelperNotice("El texto actual no es un JSON válido.");
      return;
    }
    setContent(result.formatted);
    setType("CODE");
    setHelperNotice("JSON formateado.");
  }

  function handleCleanLines() {
    if (!content.trim()) return;
    setContent(transformClipboardText(content, "trim_lines"));
    setHelperNotice("Espacios y líneas vacías limpiadas.");
  }

  function handleClearDraft() {
    if (creating || !hasDraftData) return;
    setTitle("");
    setContent("");
    setType("TEXT");
    setTag("");
    setIsPinned(false);
    setHelperNotice("Espacio de trabajo limpiado.");
  }

  function handleQuickTagSelect(preset: (typeof QUICK_TAGS)[number]) {
    const isSelected = tag.trim().toLowerCase() === preset.toLowerCase();
    if (isSelected) {
      setTag("");
      return;
    }

    setTag(preset);
    if (preset === "Código" || preset === "Comandos") {
      setType("CODE");
    } else if (preset === "Enlaces") {
      setType("URL");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    const result = await onCreate({
      title: title.trim() || null,
      content,
      type,
      tag: tag.trim() || null,
      isPinned,
    });

    if (result.ok) {
      setTitle("");
      setContent("");
      setTag("");
      setIsPinned(false);
      setHelperNotice(null);
    }
  }

  return (
    <section
      aria-label="Nuevo elemento en portapapeles"
      className="cursor-default rounded-2xl border border-edge bg-surface p-4 sm:p-5 shadow-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_OPTIONS.map((option) => {
              const active = type === option.value;
              const hoverKey = `type-${option.value}`;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={creating}
                  onClick={() => setType(option.value)}
                  onPointerEnter={() => setHoveredControl(hoverKey)}
                  onPointerLeave={() => setHoveredControl(null)}
                  aria-pressed={active}
                  className={`inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    creating
                      ? "cursor-not-allowed opacity-50"
                      : active
                        ? "cursor-pointer bg-accent-soft text-accent font-semibold"
                        : hoveredControl === hoverKey
                          ? "cursor-pointer bg-surface-hover text-ink"
                          : "cursor-pointer text-muted hover:text-ink"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={creating || readingClipboard}
              onClick={handlePasteFromSystem}
              onPointerEnter={() => setHoveredControl("paste-sys")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium text-ink transition-all duration-150 ${
                creating || readingClipboard
                  ? "cursor-not-allowed opacity-50"
                  : hoveredControl === "paste-sys"
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
              }`}
            >
              <span>
                {readingClipboard ? "Leyendo..." : "Pegar del sistema"}
              </span>
            </button>

            <button
              type="button"
              disabled={creating || !content.trim()}
              onClick={handleFormatJson}
              onPointerEnter={() => setHoveredControl("fmt-json")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 font-mono text-[11px] font-medium text-ink transition-all duration-150 ${
                creating || !content.trim()
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "fmt-json"
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
              }`}
            >
              JSON
            </button>

            <button
              type="button"
              disabled={creating || !content.trim()}
              onClick={handleCleanLines}
              onPointerEnter={() => setHoveredControl("clean-lines")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`inline-flex h-7 items-center rounded-lg border border-edge bg-app px-2.5 text-[11px] font-medium text-ink transition-all duration-150 ${
                creating || !content.trim()
                  ? "cursor-not-allowed opacity-40"
                  : hoveredControl === "clean-lines"
                    ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                    : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
              }`}
            >
              Limpiar líneas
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
              Limpiar todo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="clipboard-title"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Título (opcional)
            </label>
            <input
              id="clipboard-title"
              type="text"
              maxLength={120}
              disabled={creating}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={placeholders.title}
              className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                creating ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="clipboard-tag"
              className="cursor-pointer text-xs font-medium text-ink"
            >
              Etiqueta (opcional)
            </label>
            <input
              id="clipboard-tag"
              type="text"
              maxLength={40}
              disabled={creating}
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Ej. Trabajo, Código, Enlaces..."
              className={`w-full rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
                creating ? "cursor-not-allowed opacity-50" : "cursor-text"
              }`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="cursor-default select-none font-mono text-[11px] text-muted">
            Etiquetas rápidas:
          </span>
          {QUICK_TAGS.map((preset) => {
            const isSelected = tag.trim().toLowerCase() === preset.toLowerCase();
            const hoverKey = `preset-${preset}`;
            return (
              <button
                key={preset}
                type="button"
                disabled={creating}
                onClick={() => handleQuickTagSelect(preset)}
                onPointerEnter={() => setHoveredControl(hoverKey)}
                onPointerLeave={() => setHoveredControl(null)}
                className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  creating
                    ? "cursor-not-allowed opacity-50"
                    : isSelected
                      ? "cursor-pointer border-accent bg-accent-soft text-accent"
                      : hoveredControl === hoverKey
                        ? "cursor-pointer border-accent/40 bg-surface-hover text-ink"
                        : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="clipboard-content"
            className="cursor-pointer text-xs font-medium text-ink"
          >
            Contenido
          </label>
          <textarea
            id="clipboard-content"
            rows={4}
            maxLength={32000}
            disabled={creating}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (helperNotice) setHelperNotice(null);
            }}
            placeholder={placeholders.content}
            className={`w-full rounded-xl border border-edge bg-app px-3.5 py-2.5 text-xs sm:text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none transition-colors ${
              type === "CODE" ? "font-mono text-xs" : ""
            } ${creating ? "cursor-not-allowed opacity-50" : "cursor-text"}`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
            <span className="cursor-default select-none font-mono">
              {lineCount} {lineCount === 1 ? "línea" : "líneas"} · {charCount}{" "}
              caracteres
            </span>
            {helperNotice && (
              <span className="cursor-default text-accent">{helperNotice}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={creating}
            onClick={() => setIsPinned((prev) => !prev)}
            onPointerEnter={() => setHoveredControl("pin-toggle")}
            onPointerLeave={() => setHoveredControl(null)}
            aria-pressed={isPinned}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
              creating
                ? "cursor-not-allowed opacity-50 border-edge bg-app text-muted"
                : isPinned
                  ? "cursor-pointer border-accent bg-accent-soft text-accent font-semibold"
                  : hoveredControl === "pin-toggle"
                    ? "cursor-pointer border-accent/40 bg-surface-hover text-ink"
                    : "cursor-pointer border-edge bg-app text-muted hover:border-accent/40 hover:text-ink"
            }`}
          >
            <span>{isPinned ? "Fijado al guardar" : "Fijar ítem"}</span>
          </button>

          <button
            type="submit"
            disabled={!canSubmit}
            onPointerEnter={() => setHoveredControl("save-item")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold text-accent-fg transition-all duration-150 ${
              !canSubmit
                ? "cursor-not-allowed opacity-50"
                : hoveredControl === "save-item"
                  ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-md shadow-accent/20"
                  : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md hover:shadow-accent/20"
            }`}
          >
            {creating ? "Guardando..." : "Guardar en portapapeles"}
          </button>
        </div>
      </form>
    </section>
  );
}