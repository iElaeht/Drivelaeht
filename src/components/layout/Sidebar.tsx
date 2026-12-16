"use client";

import { useCallback, useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatStorageSize } from "@/lib/format";
import {
  SYSTEM_STORAGE_LIMIT_BYTES,
  calculateStorageUsagePercent,
} from "@/lib/storage-quota";
import { ProfileCard, type SidebarUser } from "@/components/profile/ProfileCard";

export const STORAGE_USAGE_UPDATED_EVENT = "drivelaeht:storage-updated";

interface NavItem {
  href: string;
  label: string;
  icon: "dashboard" | "folders" | "clipboard" | "contacts";
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: "dashboard",
  },
  {
    href: "/folders",
    label: "Archivos y Carpetas",
    icon: "folders",
  },
  {
    href: "/clipboard",
    label: "Portapapeles",
    icon: "clipboard",
  },
  {
    href: "/contacts",
    label: "Contactos",
    icon: "contacts",
  },
];

function NavIcon({
  icon,
  hovered = false,
}: {
  icon: NavItem["icon"];
  hovered?: boolean;
}) {
  const iconClass = `h-4 w-4 shrink-0 transition-transform duration-150 ${
    hovered ? "scale-110" : ""
  }`;

  switch (icon) {
    case "dashboard":
      return (
        <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "folders":
      return (
        <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      );
    case "clipboard":
      return (
        <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        </svg>
      );
    case "contacts":
      return (
        <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

function StorageQuotaWidget({
  usedBytes,
  limitBytes,
  collapsed = false,
  onNavigate,
}: {
  usedBytes: number;
  limitBytes: number;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const safeUsed = Number.isFinite(usedBytes) && usedBytes > 0 ? usedBytes : 0;
  const safeLimit =
    Number.isFinite(limitBytes) && limitBytes > 0
      ? limitBytes
      : SYSTEM_STORAGE_LIMIT_BYTES;

  const percent = calculateStorageUsagePercent(safeUsed, safeLimit);

  const barColorClass =
    percent >= 95
      ? "bg-rose-500"
      : percent >= 80
        ? "bg-accent-secondary"
        : "bg-accent";

  if (collapsed) {
    return (
      <Link
        href="/dashboard"
        onClick={onNavigate}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        title={`Almacenamiento: ${formatStorageSize(safeUsed)} de ${formatStorageSize(safeLimit)} (${percent}%)`}
        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-edge bg-app/70 px-2 py-2.5 transition-all duration-150 ${
          hovered
            ? "scale-[1.02] border-accent/50 bg-surface-hover/70 shadow-sm"
            : "hover:border-accent/40 hover:bg-surface-hover/60"
        }`}
      >
        <span className="font-mono text-[10px] font-semibold text-ink">
          {percent}%
        </span>
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Uso de almacenamiento del sistema"
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
        >
          <div
            style={{ width: `${percent}%` }}
            className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          />
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/dashboard"
      onClick={onNavigate}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`block cursor-pointer rounded-xl border border-edge bg-app/70 p-3 transition-all duration-150 ${
        hovered
          ? "border-accent/50 bg-surface-hover/70 shadow-sm"
          : "hover:border-accent/40 hover:bg-surface-hover/60"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-ink">
          Almacenamiento
        </span>
        <span
          className={`rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent transition-transform duration-150 ${
            hovered ? "scale-105" : ""
          }`}
        >
          {percent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Uso de almacenamiento del sistema"
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface"
      >
        <div
          style={{ width: `${percent}%` }}
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
        />
      </div>

      <p className="mt-2 truncate font-mono text-[10px] text-muted">
        {formatStorageSize(safeUsed)} de {formatStorageSize(safeLimit)}
      </p>
    </Link>
  );
}

export function Sidebar({
  user,
  initialSystemUsedBytes,
}: {
  user: SidebarUser;
  initialSystemUsedBytes?: number;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNavHref, setHoveredNavHref] = useState<string | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const [asideHovered, setAsideHovered] = useState(false);

  const fallbackBytes = Number(user.storageUsed ?? 0);
  const [systemUsedBytes, setSystemUsedBytes] = useState<number>(
    typeof initialSystemUsedBytes === "number" &&
      Number.isFinite(initialSystemUsedBytes) &&
      initialSystemUsedBytes >= 0
      ? initialSystemUsedBytes
      : Number.isFinite(fallbackBytes) && fallbackBytes >= 0
        ? fallbackBytes
        : 0
  );

  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/storage/usage", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as {
        usedBytes?: number;
      } | null;
      if (
        data &&
        typeof data.usedBytes === "number" &&
        Number.isFinite(data.usedBytes) &&
        data.usedBytes >= 0
      ) {
        setSystemUsedBytes(data.usedBytes);
      }
    } catch {
      // Silencioso para no interrumpir la navegación
    }
  }, []);

  useEffect(() => {
    void refreshUsage();

    function handleStorageUpdated() {
      void refreshUsage();
    }

    function handleWindowFocus() {
      void refreshUsage();
    }

    window.addEventListener(STORAGE_USAGE_UPDATED_EVENT, handleStorageUpdated);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.removeEventListener(
        STORAGE_USAGE_UPDATED_EVENT,
        handleStorageUpdated
      );
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [refreshUsage]);

  useEffect(() => {
    if (!mobileOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileOpen]);

  function handleDesktopAsideClick(event: MouseEvent<HTMLElement>) {
    if (!collapsed) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, button")) return;
    setCollapsed(false);
  }

  function renderNavList(isCollapsedView: boolean, closeDrawer?: () => void) {
    return (
      <nav className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isHovered = hoveredNavHref === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeDrawer}
              onPointerEnter={() => setHoveredNavHref(item.href)}
              onPointerLeave={() =>
                setHoveredNavHref((prev) => (prev === item.href ? null : prev))
              }
              title={isCollapsedView ? item.label : undefined}
              className={`flex cursor-pointer items-center ${
                isCollapsedView
                  ? "justify-center px-2 py-2.5"
                  : "gap-3 px-3 py-2.5"
              } rounded-xl text-xs font-medium transition-all duration-150 ${
                active
                  ? "bg-accent-soft font-semibold text-accent"
                  : isHovered
                    ? "bg-surface-hover text-ink"
                    : "text-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              <NavIcon icon={item.icon} hovered={isHovered && !active} />
              {!isCollapsedView && (
                <span
                  className={`truncate transition-transform duration-150 ${
                    isHovered && !active ? "translate-x-0.5" : ""
                  }`}
                >
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  const toggleArrow = (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setCollapsed((prev) => !prev);
      }}
      onPointerEnter={() => setHoveredControl("toggle")}
      onPointerLeave={() =>
        setHoveredControl((prev) => (prev === "toggle" ? null : prev))
      }
      aria-label={
        collapsed ? "Expandir barra lateral" : "Comprimir barra lateral"
      }
      title={collapsed ? "Expandir" : "Comprimir"}
      className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-all duration-150 ${
        hoveredControl === "toggle"
          ? "bg-surface-hover text-ink"
          : "hover:bg-surface-hover hover:text-ink"
      }`}
    >
      <svg
        className={`h-4 w-4 transition-transform duration-200 ${
          collapsed ? "rotate-180" : ""
        } ${hoveredControl === "toggle" ? "scale-105" : ""}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
    </button>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-edge bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link
          href="/dashboard"
          className="cursor-pointer text-sm font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:text-accent"
        >
          DriveElaeht
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          onPointerEnter={() => setHoveredControl("mobile-toggle")}
          onPointerLeave={() =>
            setHoveredControl((prev) => (prev === "mobile-toggle" ? null : prev))
          }
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-edge bg-app px-3 text-xs font-medium text-ink transition-all duration-150 ${
            hoveredControl === "mobile-toggle"
              ? "border-accent/50 bg-surface-hover"
              : "hover:bg-surface-hover"
          }`}
        >
          <span>{mobileOpen ? "Cerrar" : "Menú"}</span>
        </button>
      </header>

      <aside
        onClick={handleDesktopAsideClick}
        onPointerEnter={() => setAsideHovered(true)}
        onPointerLeave={() => setAsideHovered(false)}
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? "w-[5.5rem] cursor-pointer" : "w-64"
        }`}
      >
        <div
          className={`sticky top-0 flex h-screen flex-col justify-between border-r bg-surface p-3.5 transition-all duration-200 ${
            collapsed
              ? asideHovered
                ? "w-[5.5rem] border-accent/40"
                : "w-[5.5rem] border-edge"
              : "w-64 border-edge"
          }`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
              {collapsed ? (
                <div className="flex w-full items-center justify-center gap-1">
                  <span
                    className={`font-mono text-xs font-bold tracking-wider text-accent transition-transform duration-150 ${
                      asideHovered ? "scale-105" : ""
                    }`}
                  >
                    DL
                  </span>
                  {toggleArrow}
                </div>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    className="cursor-pointer truncate text-sm font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:text-accent"
                  >
                    DriveElaeht
                  </Link>
                  {toggleArrow}
                </>
              )}
            </div>

            {renderNavList(collapsed)}
          </div>

          <div className="flex flex-col gap-3.5 pt-4">
            <StorageQuotaWidget
              usedBytes={systemUsedBytes}
              limitBytes={SYSTEM_STORAGE_LIMIT_BYTES}
              collapsed={collapsed}
            />
            <ProfileCard user={user} collapsed={collapsed} />
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 cursor-pointer bg-black/50 backdrop-blur-[1px]"
          />

          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-edge bg-surface p-4 shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="cursor-pointer text-sm font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:text-accent"
                >
                  DriveElaeht
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  onPointerEnter={() => setHoveredControl("mobile-close")}
                  onPointerLeave={() =>
                    setHoveredControl((prev) =>
                      prev === "mobile-close" ? null : prev
                    )
                  }
                  aria-label="Cerrar menú lateral"
                  className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-xs text-muted transition-colors ${
                    hoveredControl === "mobile-close"
                      ? "bg-surface-hover text-ink"
                      : "hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  ✕
                </button>
              </div>

              {renderNavList(false, () => setMobileOpen(false))}
            </div>

            <div className="flex flex-col gap-3.5 pt-4">
              <StorageQuotaWidget
                usedBytes={systemUsedBytes}
                limitBytes={SYSTEM_STORAGE_LIMIT_BYTES}
                onNavigate={() => setMobileOpen(false)}
              />
              <ProfileCard user={user} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}