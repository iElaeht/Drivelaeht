"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ProfileCard, type SidebarUser } from "@/components/profile/ProfileCard";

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

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  switch (icon) {
    case "dashboard":
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "folders":
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      );
    case "clipboard":
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        </svg>
      );
    case "contacts":
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 2 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

export function Sidebar({ user }: { user: SidebarUser }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeDrawer}
              title={isCollapsedView ? item.label : undefined}
              className={`flex items-center ${
                isCollapsedView
                  ? "justify-center px-2 py-2.5"
                  : "gap-3 px-3 py-2.5"
              } rounded-xl text-xs font-medium transition-colors ${
                active
                  ? "bg-accent-soft font-semibold text-accent"
                  : "text-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              <NavIcon icon={item.icon} />
              {!isCollapsedView && (
                <span className="truncate">{item.label}</span>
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
      aria-label={
        collapsed ? "Expandir barra lateral" : "Comprimir barra lateral"
      }
      title={collapsed ? "Expandir" : "Comprimir"}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-ink"
    >
      <svg
        className={`h-4 w-4 transition-transform duration-200 ${
          collapsed ? "rotate-180" : ""
        }`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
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
          className="text-sm font-bold uppercase tracking-[0.14em] text-ink"
        >
          DriveElaeht
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-edge bg-app px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-hover"
        >
          <span>{mobileOpen ? "Cerrar" : "Menú"}</span>
        </button>
      </header>

      <aside
        onClick={handleDesktopAsideClick}
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? "w-[5.5rem] cursor-pointer" : "w-64"
        }`}
      >
        <div
          className={`sticky top-0 flex h-screen flex-col justify-between border-r border-edge bg-surface p-3.5 transition-all duration-200 ${
            collapsed ? "w-[5.5rem]" : "w-64"
          }`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
              {collapsed ? (
                <div className="flex w-full items-center justify-center gap-1">
                  <span className="font-mono text-xs font-bold tracking-wider text-accent">
                    DL
                  </span>
                  {toggleArrow}
                </div>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    className="truncate text-sm font-bold uppercase tracking-[0.14em] text-ink"
                  >
                    DriveElaeht
                  </Link>
                  {toggleArrow}
                </>
              )}
            </div>

            {renderNavList(collapsed)}
          </div>

          <ProfileCard user={user} collapsed={collapsed} />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
          />

          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-edge bg-surface p-4 shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-bold uppercase tracking-[0.14em] text-ink"
                >
                  DriveElaeht
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs text-muted hover:text-ink"
                >
                  ✕
                </button>
              </div>

              {renderNavList(false, () => setMobileOpen(false))}
            </div>

            <ProfileCard user={user} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}