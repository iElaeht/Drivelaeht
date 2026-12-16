"use client";

import { useEffect, useRef, useState } from "react";

export type ThemeId =
  | "light"
  | "paper"
  | "dark"
  | "capuccino"
  | "rose-pine"
  | "catppuccin"
  | "nord"
  | "tokyo-night"
  | "dracula"
  | "gruvbox";

export interface ThemeOption {
  id: ThemeId;
  label: string;
  description: string;
  iconColor: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "light",
    label: "Light",
    description: "Claro y limpio para entornos luminosos",
    iconColor: "#10b981",
  },
  {
    id: "paper",
    label: "Paper",
    description: "Claro cálido tipo papel para lectura cómoda",
    iconColor: "#0d9488",
  },
  {
    id: "dark",
    label: "Dark",
    description: "Oscuro neutro de alto contraste",
    iconColor: "#10b981",
  },
  {
    id: "capuccino",
    label: "Capuccino",
    description: "Tonos cálidos café y crema",
    iconColor: "#d4a373",
  },
  {
    id: "rose-pine",
    label: "Rosé Pine",
    description: "Púrpura profundo con acentos rosados",
    iconColor: "#ebbcba",
  },
  {
    id: "catppuccin",
    label: "Catppuccin",
    description: "Mocha suave con acentos lavanda",
    iconColor: "#cba6f7",
  },
  {
    id: "nord",
    label: "Nord",
    description: "Paleta ártica azul-grisácea serena",
    iconColor: "#88c0d0",
  },
  {
    id: "tokyo-night",
    label: "Tokyo Night",
    description: "Azul noche profundo con acentos índigo y cian",
    iconColor: "#7aa2f7",
  },
  {
    id: "dracula",
    label: "Dracula",
    description: "Oscuro clásico con púrpura y rosa vibrante",
    iconColor: "#bd93f9",
  },
  {
    id: "gruvbox",
    label: "Gruvbox",
    description: "Oscuro cálido retro con ámbar y verde aqua",
    iconColor: "#fabd2f",
  },
];

function isLightTheme(theme: ThemeId): boolean {
  return theme === "light" || theme === "paper";
}

export function ThemeIcon({
  id,
  color,
  hovered = false,
}: {
  id: ThemeId;
  color: string;
  hovered?: boolean;
}) {
  const iconClass = `h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
    hovered ? "scale-115" : ""
  }`;

  switch (id) {
    case "light":
    case "paper":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "dark":
    case "tokyo-night":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      );
    case "capuccino":
    case "gruvbox":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <path d="M6 2v2M10 2v2M14 2v2" />
        </svg>
      );
    case "rose-pine":
    case "dracula":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 7.5V9m-4.5 3a4.5 4.5 0 1 0 4.5 4.5M7.5 12H9m7.5 0a4.5 4.5 0 1 1-4.5 4.5m4.5-4.5H15m-3 4.5V15" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    case "catppuccin":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z" />
          <path d="M8 14v.5M16 14v.5M11.25 16.25h1.5L12 17l-.75-.75Z" />
        </svg>
      );
    case "nord":
      return (
        <svg
          className={iconClass}
          style={{ color }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M12 2v20" />
          <path d="m4.93 4.93 14.14 14.14" />
          <path d="M2 12h20" />
          <path d="m19.07 4.93-14.14 14.14" />
        </svg>
      );
  }
}

export function applyAppTheme(next: ThemeId) {
  document.documentElement.setAttribute("data-theme", next);
  document.documentElement.classList.toggle("dark", !isLightTheme(next));
  localStorage.setItem("drivelaeht-theme", next);
  window.dispatchEvent(
    new CustomEvent("drivelaeht-theme-change", { detail: next })
  );
}

export function getSavedAppTheme(): ThemeId {
  if (typeof window === "undefined") return "dark";
  const saved = localStorage.getItem("drivelaeht-theme") as ThemeId | null;
  const valid = THEME_OPTIONS.some((item) => item.id === saved);
  return valid && saved ? saved : "dark";
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeId | null>(null);
  const [open, setOpen] = useState(false);
  const [triggerHovered, setTriggerHovered] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<ThemeId | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initial = getSavedAppTheme();
    document.documentElement.setAttribute("data-theme", initial);
    document.documentElement.classList.toggle("dark", !isLightTheme(initial));
    setTheme(initial);

    function handleThemeSync(event: Event) {
      const custom = event as CustomEvent<ThemeId>;
      if (custom.detail) setTheme(custom.detail);
    }

    window.addEventListener("drivelaeht-theme-change", handleThemeSync);
    return () =>
      window.removeEventListener("drivelaeht-theme-change", handleThemeSync);
  }, []);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function selectTheme(next: ThemeId) {
    applyAppTheme(next);
    setTheme(next);
    setOpen(false);
  }

  const current = THEME_OPTIONS.find((item) => item.id === theme);

  if (!current) {
    return (
      <div
        aria-hidden="true"
        className="h-8 w-10 sm:h-9 sm:w-28 shrink-0 animate-pulse rounded-lg border border-edge bg-surface"
      />
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onPointerEnter={() => setTriggerHovered(true)}
        onPointerLeave={() => setTriggerHovered(false)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Tema actual: ${current.label}`}
        className={`inline-flex h-8 sm:h-9 shrink-0 cursor-pointer select-none items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg border bg-surface px-2.5 sm:px-3 text-xs font-medium text-ink transition-all duration-150 ${
          open || triggerHovered
            ? "border-accent/45 bg-surface-hover shadow-xs"
            : "border-edge hover:border-accent/40 hover:bg-surface-hover"
        }`}
      >
        <ThemeIcon
          id={current.id}
          color={current.iconColor}
          hovered={triggerHovered || open}
        />
        <span className="hidden sm:inline">{current.label}</span>
        <svg
          className={`h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted transition-transform duration-150 ${
            open ? "rotate-180" : triggerHovered ? "translate-y-0.5" : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="fixed sm:absolute top-[3.6rem] sm:top-full left-3.5 right-3.5 sm:left-auto sm:right-0 z-50 sm:mt-2.5 w-auto sm:w-52 max-h-72 overflow-y-auto rounded-xl border border-edge bg-surface p-1.5 shadow-xl space-y-0.5"
        >
          {THEME_OPTIONS.map((option) => {
            const active = option.id === theme;
            const isHovered = hoveredOption === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => selectTheme(option.id)}
                onPointerEnter={() => setHoveredOption(option.id)}
                onPointerLeave={() =>
                  setHoveredOption((prev) => (prev === option.id ? null : prev))
                }
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 sm:px-2.5 sm:py-2 text-left text-xs transition-all duration-150 ${
                  active
                    ? "bg-accent-soft font-semibold text-accent"
                    : isHovered
                      ? "translate-x-0.5 bg-surface-hover text-ink"
                      : "text-ink hover:translate-x-0.5 hover:bg-surface-hover"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ThemeIcon
                    id={option.id}
                    color={option.iconColor}
                    hovered={isHovered || active}
                  />
                  <span className="truncate">{option.label}</span>
                </span>
                {active && (
                  <svg
                    className="h-3.5 w-3.5 shrink-0 text-accent"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}