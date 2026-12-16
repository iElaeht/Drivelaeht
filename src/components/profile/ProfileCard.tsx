"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  applyAppTheme,
  getSavedAppTheme,
  THEME_OPTIONS,
  ThemeIcon,
  type ThemeId,
} from "@/components/shared/ThemeToggle";
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";

export type UserPresenceStatus =
  | "ONLINE"
  | "BUSY"
  | "AWAY"
  | "INVISIBLE"
  | "OFFLINE";

export interface SidebarUser {
  username: string;
  email: string;
  role?: string;
  status: UserPresenceStatus | string;
  statusText?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  createdAt?: string | Date | null;
  storageUsed: number;
  storageQuota?: number;
}

const STATUS_META: Record<
  UserPresenceStatus,
  { label: string; description: string; dotClass: string }
> = {
  ONLINE: {
    label: "En línea",
    description: "Disponible en Drivelaeht",
    dotClass: "bg-emerald-500",
  },
  BUSY: {
    label: "Ocupado",
    description: "No molestar",
    dotClass: "bg-rose-500",
  },
  AWAY: {
    label: "Ausente",
    description: "Inactivo temporalmente",
    dotClass: "bg-amber-400",
  },
  INVISIBLE: {
    label: "Invisible",
    description: "Apareces desconectado",
    dotClass: "bg-zinc-400",
  },
  OFFLINE: {
    label: "Desconectado",
    description: "Sin sesión activa",
    dotClass: "bg-zinc-500",
  },
};

const SELECTABLE_STATUSES: UserPresenceStatus[] = [
  "ONLINE",
  "BUSY",
  "AWAY",
  "INVISIBLE",
];

function normalizeStatus(raw: string): UserPresenceStatus {
  const upper = raw.toUpperCase() as UserPresenceStatus;
  return upper in STATUS_META ? upper : "ONLINE";
}

function parseInlineBioTokens(line: string, lineKey: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let tokenIdx = 0;

  while (cursor < line.length) {
    if (line.startsWith("**", cursor)) {
      const closeIdx = line.indexOf("**", cursor + 2);
      if (closeIdx > cursor + 2) {
        const inner = line.slice(cursor + 2, closeIdx);
        nodes.push(
          <strong key={`${lineKey}-b-${tokenIdx++}`} className="font-bold text-ink">
            {parseInlineBioTokens(inner, `${lineKey}-b${tokenIdx}`)}
          </strong>
        );
        cursor = closeIdx + 2;
        continue;
      }
    }

    if (line.startsWith("<u>", cursor)) {
      const closeIdx = line.indexOf("</u>", cursor + 3);
      if (closeIdx > cursor + 3) {
        const inner = line.slice(cursor + 3, closeIdx);
        nodes.push(
          <u
            key={`${lineKey}-u-${tokenIdx++}`}
            className="underline decoration-accent/80 underline-offset-2"
          >
            {parseInlineBioTokens(inner, `${lineKey}-u${tokenIdx}`)}
          </u>
        );
        cursor = closeIdx + 4;
        continue;
      }
    }

    if (line.startsWith("~~", cursor)) {
      const closeIdx = line.indexOf("~~", cursor + 2);
      if (closeIdx > cursor + 2) {
        const inner = line.slice(cursor + 2, closeIdx);
        nodes.push(
          <del key={`${lineKey}-s-${tokenIdx++}`} className="line-through text-muted">
            {parseInlineBioTokens(inner, `${lineKey}-s${tokenIdx}`)}
          </del>
        );
        cursor = closeIdx + 2;
        continue;
      }
    }

    if (line[cursor] === "`") {
      const closeIdx = line.indexOf("`", cursor + 1);
      if (closeIdx > cursor + 1) {
        const inner = line.slice(cursor + 1, closeIdx);
        nodes.push(
          <code
            key={`${lineKey}-c-${tokenIdx++}`}
            className="rounded border border-edge bg-surface px-1.5 py-0.5 font-mono text-[11px] text-accent"
          >
            {inner}
          </code>
        );
        cursor = closeIdx + 1;
        continue;
      }
    }

    if (line[cursor] === "_") {
      const closeIdx = line.indexOf("_", cursor + 1);
      if (closeIdx > cursor + 1) {
        const inner = line.slice(cursor + 1, closeIdx);
        nodes.push(
          <em key={`${lineKey}-i-${tokenIdx++}`} className="italic text-ink">
            {parseInlineBioTokens(inner, `${lineKey}-i${tokenIdx}`)}
          </em>
        );
        cursor = closeIdx + 1;
        continue;
      }
    }

    let nextSpecial = line.length;
    for (let i = cursor + 1; i < line.length; i++) {
      const ch = line[i];
      if (
        ch === "*" ||
        ch === "_" ||
        ch === "~" ||
        ch === "`" ||
        line.startsWith("<u>", i)
      ) {
        nextSpecial = i;
        break;
      }
    }

    nodes.push(
      <Fragment key={`${lineKey}-t-${tokenIdx++}`}>
        {line.slice(cursor, nextSpecial)}
      </Fragment>
    );
    cursor = nextSpecial;
  }

  return nodes;
}

function renderFormattedBio(text: string): ReactNode {
  const lines = text.split("\n");

  return lines.map((line, i) => {
    const isQuote = /^>\s?/.test(line);
    const cleanLine = isQuote ? line.replace(/^>\s?/, "") : line;

    const content = isQuote ? (
      <span className="inline-block w-full border-l-2 border-accent pl-2.5 italic text-ink/95">
        {parseInlineBioTokens(cleanLine, `q${i}`)}
      </span>
    ) : (
      parseInlineBioTokens(cleanLine, `l${i}`)
    );

    return (
      <Fragment key={`line-${i}`}>
        {content}
        {i < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

function SidebarDockAvatar({
  src,
  alt,
  active,
}: {
  src: string;
  alt: string;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frozenReady, setFrozenReady] = useState(false);

  const captureFirstFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onload = () => {
      try {
        const w = probe.naturalWidth || 96;
        const h = probe.naturalHeight || 96;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(probe, 0, 0, w, h);
        setFrozenReady(true);
      } catch {
        setFrozenReady(false);
      }
    };
    probe.onerror = () => {
      setFrozenReady(false);
    };
    probe.src = src;
  }, [src]);

  useEffect(() => {
    setFrozenReady(false);
    captureFirstFrame();
  }, [captureFirstFrame]);

  const showFrozen = frozenReady && !active;

  return (
    <span className="relative block h-full w-full">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`h-full w-full object-cover ${showFrozen ? "block" : "hidden"}`}
      />
      <img
        src={src}
        alt={alt}
        className={`h-full w-full object-cover ${showFrozen ? "hidden" : "block"}`}
      />
    </span>
  );
}

export function ProfileCard({
  user,
  collapsed = false,
  onNavigate,
}: {
  user: SidebarUser;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const closeSubmenuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [dockHovered, setDockHovered] = useState(false);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [activeSubmenu, setActiveSubmenu] = useState<"status" | "theme" | null>(
    null
  );
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [status, setStatus] = useState<UserPresenceStatus>(() =>
    normalizeStatus(user.status)
  );
  const [prevUserStatus, setPrevUserStatus] = useState(user.status);

  const [statusText, setStatusText] = useState<string>(user.statusText ?? "");
  const [draftStatusText, setDraftStatusText] = useState<string>(
    user.statusText ?? ""
  );
  const [prevUserStatusText, setPrevUserStatusText] = useState(
    user.statusText ?? ""
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<ThemeId>(() =>
    getSavedAppTheme()
  );
  const [loggingOut, setLoggingOut] = useState(false);

  if (user.status !== prevUserStatus) {
    setPrevUserStatus(user.status);
    setStatus(normalizeStatus(user.status));
  }

  const nextIncomingStatusText = user.statusText ?? "";
  if (nextIncomingStatusText !== prevUserStatusText) {
    setPrevUserStatusText(nextIncomingStatusText);
    setStatusText(nextIncomingStatusText);
    setDraftStatusText(nextIncomingStatusText);
  }

  useEffect(() => {
    function handleThemeSync(event: Event) {
      const custom = event as CustomEvent<ThemeId>;
      if (custom.detail) {
        setCurrentTheme(custom.detail);
      } else {
        setCurrentTheme(getSavedAppTheme());
      }
    }

    window.addEventListener("drivelaeht-theme-change", handleThemeSync);
    return () =>
      window.removeEventListener("drivelaeht-theme-change", handleThemeSync);
  }, []);

  useEffect(() => {
    if (!popoverOpen || statusModalOpen || editModalOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (
        target.closest('[data-status-modal="true"]') ||
        target.closest('[data-profile-submodal="true"]')
      ) {
        return;
      }
      if (containerRef.current && !containerRef.current.contains(target)) {
        setPopoverOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPopoverOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [popoverOpen, statusModalOpen, editModalOpen]);

  useEffect(() => {
    if (!statusModalOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    function handleModalEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setStatusModalOpen(false);
      }
    }

    document.addEventListener("keydown", handleModalEscape);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener("keydown", handleModalEscape);
    };
  }, [statusModalOpen]);

  useEffect(() => {
    return () => {
      if (closeSubmenuTimerRef.current) {
        clearTimeout(closeSubmenuTimerRef.current);
      }
    };
  }, []);

  function openSubmenu(menu: "status" | "theme") {
    if (closeSubmenuTimerRef.current) {
      clearTimeout(closeSubmenuTimerRef.current);
      closeSubmenuTimerRef.current = null;
    }
    setActiveSubmenu(menu);
  }

  function scheduleCloseSubmenu() {
    if (closeSubmenuTimerRef.current) {
      clearTimeout(closeSubmenuTimerRef.current);
    }
    closeSubmenuTimerRef.current = setTimeout(() => {
      setActiveSubmenu(null);
    }, 150);
  }

  function openStatusModal(initialValue = statusText) {
    setDraftStatusText(initialValue);
    setStatusModalOpen(true);
  }

  function openEditProfileModal() {
    setActiveSubmenu(null);
    setPopoverOpen(false);
    setEditModalOpen(true);
  }

  async function updatePresence(payload: {
    status?: UserPresenceStatus;
    statusText?: string | null;
  }) {
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          user?: { status?: string; statusText?: string | null };
        };
        if (data.user?.status) {
          setStatus(normalizeStatus(data.user.status));
        }
        if (data.user?.statusText !== undefined) {
          setStatusText(data.user.statusText ?? "");
          setDraftStatusText(data.user.statusText ?? "");
        }
        router.refresh();
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStatusSelect(nextStatus: UserPresenceStatus) {
    setStatus(nextStatus);
    setActiveSubmenu(null);
    await updatePresence({ status: nextStatus });
  }

  async function handleSaveStatusModal(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draftStatusText.trim() || null;
    await updatePresence({ statusText: cleaned });
    setStatusModalOpen(false);
  }

  async function handleClearStatusText() {
    await updatePresence({ statusText: null });
    setStatusModalOpen(false);
  }

  function handleSelectTheme(next: ThemeId) {
    applyAppTheme(next);
    setCurrentTheme(next);
    setActiveSubmenu(null);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setPopoverOpen(false);
      setStatusModalOpen(false);
      setEditModalOpen(false);
      onNavigate?.();
      router.push("/login");
      router.refresh();
    }
  }

  const initials = (user.username || user.email || "DL")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const statusMeta = STATUS_META[status];
  const activeThemeOption =
    THEME_OPTIONS.find((item) => item.id === currentTheme) ?? THEME_OPTIONS[1];

  const hasStatusText = statusText.trim().length > 0;
  const trimmedBio = (user.bio ?? "").trim();
  const hasBio = trimmedBio.length > 0;
  const firstBioLine = trimmedBio.split("\n")[0] ?? "";
  const isBioLimited = firstBioLine.length > 42 || trimmedBio.includes("\n");
  const limitedBioText = isBioLimited
    ? `${firstBioLine.slice(0, 42).trimEnd()}...`
    : trimmedBio;

  const renderDockAvatarWithBadge = (
    boxSize: string,
    dotSize: string,
    textSize: string
  ) => (
    <div className={`relative ${boxSize} shrink-0`}>
      <div
        className={`h-full w-full overflow-hidden rounded-full border border-edge bg-accent-soft flex items-center justify-center font-mono ${textSize} font-bold text-accent select-none transition-transform duration-150 ${
          dockHovered ? "scale-105" : ""
        }`}
      >
        {user.avatarUrl ? (
          <SidebarDockAvatar
            src={user.avatarUrl}
            alt={user.username}
            active={dockHovered}
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      <span
        title={statusMeta.label}
        className={`absolute bottom-0 right-0 ${dotSize} rounded-full border-2 border-surface ${statusMeta.dotClass}`}
      />
    </div>
  );

  return (
    <div ref={containerRef} className="relative border-t border-edge pt-2.5">
      {popoverOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setPopoverOpen(false)}
            className="fixed inset-0 z-40 cursor-pointer bg-black/30 backdrop-blur-[1px] sm:hidden"
          />

          <div
            role="dialog"
            aria-label="Tarjeta de perfil"
            className="fixed sm:absolute bottom-[4.5rem] sm:bottom-full left-3 right-3 sm:left-0 sm:right-auto z-50 sm:mb-2.5 w-auto sm:w-72 rounded-2xl border border-edge bg-surface text-ink shadow-2xl overflow-visible"
          >
            {/* Banner superior limpio sin lápiz flotante */}
            <div className="h-20 w-full overflow-hidden rounded-t-2xl border-b border-edge">
              <div
                style={
                  !user.bannerUrl && user.bannerColor
                    ? { backgroundColor: user.bannerColor }
                    : undefined
                }
                className={`h-full w-full ${
                  !user.bannerUrl && !user.bannerColor
                    ? "bg-gradient-to-r from-accent/40 via-accent-soft to-app"
                    : ""
                }`}
              >
                {user.bannerUrl && (
                  <img
                    src={user.bannerUrl}
                    alt={`Banner de ${user.username}`}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>

            <div className="px-3.5 pb-3.5">
              {/* Avatar más grande (80px) con hover interactivo para abrir Perfil Principal + burbuja separada del banner */}
              <div className="mb-3 flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={openEditProfileModal}
                  onPointerEnter={() => setHoveredRow("popover-avatar")}
                  onPointerLeave={() => setHoveredRow(null)}
                  title="Editar perfil principal"
                  aria-label="Editar perfil principal"
                  className="group relative -mt-10 h-20 w-20 shrink-0 cursor-pointer rounded-full border-4 border-surface bg-surface shadow-sm transition-transform duration-150 hover:scale-[1.03] focus:outline-none"
                >
                  <div className="h-full w-full overflow-hidden rounded-full bg-accent-soft flex items-center justify-center font-mono text-lg font-bold text-accent select-none">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.username}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>

                  {/* Overlay hover con tint de acento + icono editar */}
                  <span
                    className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-accent/75 text-accent-fg transition-opacity duration-150 ${
                      hoveredRow === "popover-avatar"
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </span>

                  <span
                    title={statusMeta.label}
                    className={`absolute bottom-0.5 right-0.5 z-10 h-4 w-4 rounded-full border-2 border-surface ${statusMeta.dotClass}`}
                  />
                </button>

                {/* Burbuja de estado con margen superior para no chocar con el banner */}
                <div className="min-w-0 flex-1 pt-2.5">
                  {!hasStatusText ? (
                    <button
                      type="button"
                      onClick={() => openStatusModal("")}
                      onPointerEnter={() => setHoveredRow("add-status")}
                      onPointerLeave={() => setHoveredRow(null)}
                      className={`w-full cursor-pointer rounded-2xl border border-edge bg-app px-3 py-1.5 text-left text-[11px] shadow-sm transition-all duration-150 ${
                        hoveredRow === "add-status"
                          ? "border-accent/60 bg-surface-hover text-ink"
                          : "text-muted hover:border-accent/50 hover:text-ink"
                      }`}
                    >
                      <span className="line-clamp-2">
                        + Añadir estado personalizado...
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-1.5 rounded-2xl border border-edge bg-app px-2.5 py-1.5 shadow-sm transition-colors hover:border-edge/90">
                      <span className="min-w-0 flex-1 line-clamp-2 text-[11px] font-medium text-ink">
                        {statusText}
                      </span>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openStatusModal(statusText)}
                          onPointerEnter={() => setHoveredRow("edit-status")}
                          onPointerLeave={() => setHoveredRow(null)}
                          title="Editar estado"
                          aria-label="Editar estado"
                          className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors ${
                            hoveredRow === "edit-status"
                              ? "bg-surface-hover text-ink"
                              : "hover:bg-surface-hover hover:text-ink"
                          }`}
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          onClick={handleClearStatusText}
                          disabled={savingProfile}
                          onPointerEnter={() => setHoveredRow("clear-status")}
                          onPointerLeave={() => setHoveredRow(null)}
                          title="Borrar estado"
                          aria-label="Borrar estado"
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-muted transition-colors ${
                            savingProfile
                              ? "cursor-not-allowed opacity-45"
                              : hoveredRow === "clear-status"
                                ? "cursor-pointer bg-rose-500/15 text-rose-500"
                                : "cursor-pointer hover:bg-rose-500/15 hover:text-rose-500"
                          }`}
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Identidad y biografía limitada */}
              <div className="space-y-2 rounded-xl border border-edge bg-app p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-ink">
                    {user.username}
                  </p>
                  {user.role && (
                    <span className="shrink-0 rounded-md border border-accent/30 bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold text-accent">
                      {user.role}
                    </span>
                  )}
                </div>

                {hasBio && (
                  <div className="border-t border-edge pt-2">
                    <p className="text-xs leading-relaxed text-ink/95">
                      {renderFormattedBio(limitedBioText)}
                    </p>
                    <button
                      type="button"
                      onClick={openEditProfileModal}
                      onPointerEnter={() => setHoveredRow("full-bio")}
                      onPointerLeave={() => setHoveredRow(null)}
                      className={`mt-1.5 inline-flex cursor-pointer items-center text-[11px] font-medium text-accent transition-all duration-150 ${
                        hoveredRow === "full-bio"
                          ? "translate-x-0.5 text-accent-hover underline"
                          : "hover:text-accent-hover hover:underline"
                      }`}
                    >
                      Ver Biografica Completa
                    </button>
                  </div>
                )}
              </div>

              {/* Acciones con flyouts laterales en hover */}
              <div className="mt-2.5 space-y-1 rounded-xl border border-edge bg-app p-1.5">
                <button
                  type="button"
                  onClick={openEditProfileModal}
                  onPointerEnter={() => setHoveredRow("edit-main")}
                  onPointerLeave={() => setHoveredRow(null)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink transition-all duration-150 ${
                    hoveredRow === "edit-main"
                      ? "translate-x-0.5 bg-surface-hover"
                      : "hover:bg-surface-hover"
                  }`}
                >
                  <svg
                    className="h-3.5 w-3.5 text-muted shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                  <span>Editar perfil principal</span>
                </button>

                {/* Submenú Estado activo */}
                <div
                  className="relative"
                  onMouseEnter={() => openSubmenu("status")}
                  onMouseLeave={scheduleCloseSubmenu}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSubmenu((prev) =>
                        prev === "status" ? null : "status"
                      )
                    }
                    onPointerEnter={() => setHoveredRow("submenu-status")}
                    onPointerLeave={() => setHoveredRow(null)}
                    aria-expanded={activeSubmenu === "status"}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-150 ${
                      activeSubmenu === "status" ||
                      hoveredRow === "submenu-status"
                        ? "bg-surface-hover text-ink"
                        : "text-ink hover:bg-surface-hover"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${statusMeta.dotClass}`}
                      />
                      <span>{statusMeta.label}</span>
                    </span>
                    <svg
                      className={`h-3.5 w-3.5 text-muted transition-transform duration-150 ${
                        activeSubmenu === "status"
                          ? "rotate-90 sm:rotate-0 sm:translate-x-0.5"
                          : hoveredRow === "submenu-status"
                            ? "sm:translate-x-0.5"
                            : ""
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>

                  {activeSubmenu === "status" && (
                    <div
                      onMouseEnter={() => openSubmenu("status")}
                      onMouseLeave={scheduleCloseSubmenu}
                      className="mt-1 sm:mt-0 sm:absolute sm:left-full sm:bottom-0 sm:pl-2 z-50 w-full sm:w-52"
                    >
                      <div className="rounded-xl border border-edge bg-surface p-1.5 shadow-xl space-y-0.5">
                        {SELECTABLE_STATUSES.map((st) => {
                          const info = STATUS_META[st];
                          const active = st === status;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleStatusSelect(st)}
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-150 hover:translate-x-0.5 ${
                                active
                                  ? "bg-accent-soft font-semibold text-accent"
                                  : "text-ink hover:bg-surface-hover"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${info.dotClass}`}
                                />
                                <span className="truncate">{info.label}</span>
                              </span>
                              {active && (
                                <span className="text-accent font-bold">✓</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Submenú Theme */}
                <div
                  className="relative"
                  onMouseEnter={() => openSubmenu("theme")}
                  onMouseLeave={scheduleCloseSubmenu}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSubmenu((prev) =>
                        prev === "theme" ? null : "theme"
                      )
                    }
                    onPointerEnter={() => setHoveredRow("submenu-theme")}
                    onPointerLeave={() => setHoveredRow(null)}
                    aria-expanded={activeSubmenu === "theme"}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all duration-150 ${
                      activeSubmenu === "theme" ||
                      hoveredRow === "submenu-theme"
                        ? "bg-surface-hover text-ink"
                        : "text-ink hover:bg-surface-hover"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ThemeIcon
                        id={activeThemeOption.id}
                        color={activeThemeOption.iconColor}
                      />
                      <span className="truncate">
                        Theme · {activeThemeOption.label}
                      </span>
                    </span>
                    <svg
                      className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150 ${
                        activeSubmenu === "theme"
                          ? "rotate-90 sm:rotate-0 sm:translate-x-0.5"
                          : hoveredRow === "submenu-theme"
                            ? "sm:translate-x-0.5"
                            : ""
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </button>

                  {activeSubmenu === "theme" && (
                    <div
                      onMouseEnter={() => openSubmenu("theme")}
                      onMouseLeave={scheduleCloseSubmenu}
                      className="mt-1 sm:mt-0 sm:absolute sm:left-full sm:bottom-0 sm:pl-2 z-50 w-full sm:w-52"
                    >
                      <div className="max-h-72 overflow-y-auto rounded-xl border border-edge bg-surface p-1.5 shadow-xl space-y-0.5">
                        {THEME_OPTIONS.map((opt) => {
                          const active = opt.id === currentTheme;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectTheme(opt.id)}
                              className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-150 hover:translate-x-0.5 ${
                                active
                                  ? "bg-accent-soft font-semibold text-accent"
                                  : "text-ink hover:bg-surface-hover"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <ThemeIcon
                                  id={opt.id}
                                  color={opt.iconColor}
                                />
                                <span className="truncate">{opt.label}</span>
                              </span>
                              {active && (
                                <span className="text-accent font-bold">✓</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-edge my-1" />

                {/* Cerrar sesión */}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  onPointerEnter={() => setHoveredRow("logout")}
                  onPointerLeave={() => setHoveredRow(null)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-all duration-150 ${
                    loggingOut
                      ? "cursor-not-allowed opacity-45"
                      : hoveredRow === "logout"
                        ? "translate-x-0.5 cursor-pointer bg-rose-500/15"
                        : "cursor-pointer hover:bg-rose-500/15"
                  }`}
                >
                  <svg
                    className="h-3.5 w-3.5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>
                    {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal "Perfil Principal" sincronizado con el estado activo */}
      <ProfileEditModal
        open={editModalOpen}
        user={{ ...user, status }}
        onClose={() => setEditModalOpen(false)}
      />

      {/* Modal "Establecer tu estado" */}
      {statusModalOpen && (
        <div
          data-status-modal="true"
          role="dialog"
          aria-modal="true"
          aria-labelledby="set-status-modal-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-edge bg-surface text-ink shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <h2
                id="set-status-modal-title"
                className="text-base font-bold tracking-tight text-ink"
              >
                Establecer tu estado
              </h2>
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => setStatusModalOpen(false)}
                aria-label="Cerrar modal"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors ${
                  savingProfile
                    ? "cursor-not-allowed opacity-45"
                    : "cursor-pointer hover:bg-surface-hover hover:text-ink"
                }`}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSaveStatusModal} className="p-5 space-y-5">
              <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border border-edge bg-app shadow-md">
                <div
                  style={
                    !user.bannerUrl && user.bannerColor
                      ? { backgroundColor: user.bannerColor }
                      : undefined
                  }
                  className={`h-16 w-full border-b border-edge ${
                    !user.bannerUrl && !user.bannerColor
                      ? "bg-gradient-to-r from-accent/40 via-accent-soft to-surface"
                      : ""
                  }`}
                >
                  {user.bannerUrl && (
                    <img
                      src={user.bannerUrl}
                      alt={user.username}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="px-3.5 pb-3.5">
                  <div className="mb-2 flex items-start gap-2.5">
                    <div className="relative -mt-7 h-14 w-14 shrink-0 rounded-full border-4 border-app bg-surface">
                      <div className="h-full w-full overflow-hidden rounded-full bg-accent-soft flex items-center justify-center font-mono text-sm font-bold text-accent select-none">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-app ${statusMeta.dotClass}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1 pt-2">
                      <div className="rounded-2xl border border-edge bg-surface px-3 py-1.5 text-[11px] shadow-sm">
                        <p className="line-clamp-2 break-words">
                          {draftStatusText.trim() ? (
                            <span className="font-medium text-ink">
                              {draftStatusText.trim()}
                            </span>
                          ) : (
                            <span className="italic text-muted">
                              ¿Qué estás haciendo?
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="truncate text-sm font-bold text-ink">
                    {user.username}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="custom-status-input"
                    className="text-xs font-semibold text-ink"
                  >
                    Estado
                  </label>
                  <span className="font-mono text-[10px] text-muted">
                    {draftStatusText.length}/80
                  </span>
                </div>
                <input
                  id="custom-status-input"
                  type="text"
                  maxLength={80}
                  disabled={savingProfile}
                  value={draftStatusText}
                  onChange={(e) => setDraftStatusText(e.target.value)}
                  placeholder="¿Qué estás haciendo?"
                  autoFocus
                  className="w-full rounded-xl border border-edge bg-app px-3.5 py-2.5 text-xs sm:text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {hasStatusText ? (
                  <button
                    type="button"
                    onClick={handleClearStatusText}
                    disabled={savingProfile}
                    className={`inline-flex items-center gap-1.5 rounded-xl border border-edge bg-app px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 transition-colors ${
                      savingProfile
                        ? "cursor-not-allowed opacity-45"
                        : "cursor-pointer hover:bg-rose-500/10"
                    }`}
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    </svg>
                    <span>Borrar</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-muted">
                    Visible en tu tarjeta de perfil
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => setStatusModalOpen(false)}
                    className={`rounded-xl border border-edge bg-app px-3.5 py-2 text-xs font-medium text-ink transition-colors ${
                      savingProfile
                        ? "cursor-not-allowed opacity-45"
                        : "cursor-pointer hover:bg-surface-hover"
                    }`}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-colors ${
                      savingProfile
                        ? "cursor-not-allowed opacity-45"
                        : "cursor-pointer hover:bg-accent-hover"
                    }`}
                  >
                    {savingProfile ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dock inferior estilo Discord */}
      {collapsed ? (
        <div
          onPointerEnter={() => setDockHovered(true)}
          onPointerLeave={() => setDockHovered(false)}
          onFocus={() => setDockHovered(true)}
          onBlur={() => setDockHovered(false)}
          className="flex flex-col items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setPopoverOpen((prev) => !prev)}
            title={`${user.username} · ${statusMeta.label}${
              statusText ? ` (${statusText})` : ""
            }`}
            className="cursor-pointer rounded-full p-0.5 transition-colors hover:bg-surface-hover"
          >
            {renderDockAvatarWithBadge("h-9 w-9", "h-2.5 w-2.5", "text-xs")}
          </button>

          <Link
            href="/settings"
            onClick={onNavigate}
            title="Configuración"
            aria-label="Configuración"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-all duration-150 hover:bg-surface-hover hover:text-ink"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </Link>
        </div>
      ) : (
        <div
          onPointerEnter={() => setDockHovered(true)}
          onPointerLeave={() => setDockHovered(false)}
          onFocus={() => setDockHovered(true)}
          onBlur={() => setDockHovered(false)}
          className="flex items-center justify-between gap-1.5 rounded-xl border border-edge bg-app p-1.5 transition-colors hover:border-edge/90"
        >
          <button
            type="button"
            onClick={() => setPopoverOpen((prev) => !prev)}
            aria-expanded={popoverOpen}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-surface-hover"
          >
            {renderDockAvatarWithBadge("h-8 w-8", "h-2.5 w-2.5", "text-xs")}

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold leading-tight text-ink">
                {user.username}
              </p>
              <p className="truncate text-[11px] leading-tight text-muted">
                {statusMeta.label}
              </p>
            </div>
          </button>

          <Link
            href="/settings"
            onClick={onNavigate}
            title="Configuración"
            aria-label="Configuración"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </Link>
        </div>
      )}
    </div>
  );
}