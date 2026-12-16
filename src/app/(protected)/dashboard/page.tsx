import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { formatStorageSize } from "@/lib/format";
import {
  calculateStorageUsagePercent,
  getSystemStorageLimitBytes,
} from "@/lib/storage-quota";

export const metadata: Metadata = {
  title: "Dashboard — Drivelaeht",
  description:
    "Panel estadístico y resumen de almacenamiento, carpetas, archivos, portapapeles y contactos en Drivelaeht.",
};

type MetricIconName = "storage" | "files" | "folders" | "hub";
type QuickRouteIconName = "folders" | "clipboard" | "contacts" | "settings";

interface StatCardItem {
  label: string;
  value: string;
  helper: string;
  href: string;
  icon: MetricIconName;
  accent?: boolean;
  percent?: number;
}

interface QuickAccessItem {
  href: string;
  title: string;
  description: string;
  badge: string;
  icon: QuickRouteIconName;
}

function MetricIcon({ name }: { name: MetricIconName }) {
  switch (name) {
    case "storage":
      return (
        <svg
          className="h-4 w-4 text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
          <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
        </svg>
      );
    case "files":
      return (
        <svg
          className="h-4 w-4 text-muted transition-colors group-hover:text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
    case "folders":
      return (
        <svg
          className="h-4 w-4 text-muted transition-colors group-hover:text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      );
    case "hub":
      return (
        <svg
          className="h-4 w-4 text-muted transition-colors group-hover:text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        </svg>
      );
  }
}

function QuickRouteIcon({ name }: { name: QuickRouteIconName }) {
  switch (name) {
    case "folders":
      return (
        <svg
          className="h-4 w-4 text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      );
    case "clipboard":
      return (
        <svg
          className="h-4 w-4 text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        </svg>
      );
    case "contacts":
      return (
        <svg
          className="h-4 w-4 text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "settings":
      return (
        <svg
          className="h-4 w-4 text-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

async function DashboardOverviewContent() {
  const sessionUser = await getCurrentUser();

  if (!sessionUser) {
    redirect("/login");
  }

  const [
    dbUser,
    storageAggregate,
    totalFolders,
    activeFilesCount,
    starredFilesCount,
    trashedFilesCount,
    clipboardCount,
    contactsCount,
    recentFiles,
    recentFolders,
    recentClips,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        username: true,
        email: true,
        status: true,
        storageUsed: true,
        avatarUrl: true,
      },
    }),
    prisma.user.aggregate({
      _sum: {
        storageUsed: true,
      },
    }),
    prisma.folder.count({
      where: { userId: sessionUser.id, deletedAt: null },
    }),
    prisma.file.count({
      where: { userId: sessionUser.id, deletedAt: null },
    }),
    prisma.file.count({
      where: { userId: sessionUser.id, deletedAt: null, isStarred: true },
    }),
    prisma.file.count({
      where: { userId: sessionUser.id, deletedAt: { not: null } },
    }),
    prisma.clipboard.count({
      where: { userId: sessionUser.id },
    }),
    prisma.contact.count({
      where: { userId: sessionUser.id },
    }),
    prisma.file.findMany({
      where: { userId: sessionUser.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        filename: true,
        size: true,
        mimeType: true,
        isStarred: true,
      },
    }),
    prisma.folder.findMany({
      where: { userId: sessionUser.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.clipboard.findMany({
      where: { userId: sessionUser.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        content: true,
        type: true,
      },
    }),
  ]);

  const username = dbUser?.username ?? sessionUser.username;
  const rawSystemUsed = storageAggregate._sum.storageUsed;
  const systemUsedNumeric =
    typeof rawSystemUsed === "bigint"
      ? Number(rawSystemUsed)
      : Number(rawSystemUsed ?? 0);
  const fallbackUserBytes = Number(
    dbUser?.storageUsed ?? sessionUser.storageUsed ?? 0
  );
  const storageUsedBytes =
    Number.isFinite(systemUsedNumeric) && systemUsedNumeric > 0
      ? systemUsedNumeric
      : Number.isFinite(fallbackUserBytes) && fallbackUserBytes > 0
        ? fallbackUserBytes
        : 0;

  const quotaBytes = getSystemStorageLimitBytes();
  const usagePercent = calculateStorageUsagePercent(storageUsedBytes, quotaBytes);

  const stats: StatCardItem[] = [
    {
      label: "Espacio utilizado",
      value: formatStorageSize(storageUsedBytes),
      helper: `${usagePercent}% de ${formatStorageSize(quotaBytes)}`,
      href: "/folders",
      icon: "storage",
      accent: true,
      percent: usagePercent,
    },
    {
      label: "Archivos activos",
      value: String(activeFilesCount),
      helper: `${starredFilesCount} destacados · ${trashedFilesCount} en papelera`,
      href: "/folders",
      icon: "files",
    },
    {
      label: "Carpetas",
      value: String(totalFolders),
      helper: "Estructura activa por cuenta",
      href: "/folders",
      icon: "folders",
    },
    {
      label: "Portapapeles y Contactos",
      value: String(clipboardCount + contactsCount),
      helper: `${clipboardCount} clips · ${contactsCount} contactos`,
      href: "/clipboard",
      icon: "hub",
    },
  ];

  const quickRoutes: QuickAccessItem[] = [
    {
      href: "/folders",
      title: "Archivos y Carpetas",
      description: "Explora carpetas, sube archivos y administra tu storage.",
      badge: `${activeFilesCount} archivos`,
      icon: "folders",
    },
    {
      href: "/clipboard",
      title: "Portapapeles",
      description: "Revisa y copia tus notas, enlaces y fragmentos guardados.",
      badge: `${clipboardCount} clips`,
      icon: "clipboard",
    },
    {
      href: "/contacts",
      title: "Contactos",
      description: "Accede a tu libreta de contactos rápida en un clic.",
      badge: `${contactsCount} contactos`,
      icon: "contacts",
    },
    {
      href: "/settings",
      title: "Ajustes y cuenta",
      description: "Configura tu perfil, apariencia y sesiones activas.",
      badge: "/settings",
      icon: "settings",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-edge pb-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Resumen general
          </p>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-edge bg-surface text-accent">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
              </svg>
            </span>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
              Dashboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted">
            Hola, {username} — vista estadística de tu espacio privado en
            Drivelaeht.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/folders"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:bg-surface-hover"
          >
            <svg
              className="h-3.5 w-3.5 text-accent"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
            </svg>
            <span>Carpetas</span>
          </Link>
          <Link
            href="/clipboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:bg-surface-hover"
          >
            <svg
              className="h-3.5 w-3.5 text-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="8" y="2" width="8" height="4" rx="1" />
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            </svg>
            <span>Portapapeles</span>
          </Link>
          <Link
            href="/contacts"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:bg-surface-hover"
          >
            <svg
              className="h-3.5 w-3.5 text-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
            <span>Contactos</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Ajustes y cuenta</span>
          </Link>
        </div>
      </div>

      <section
        aria-label="Métricas principales"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group rounded-2xl border border-edge bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface-hover/60 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted">
                <MetricIcon name={item.icon} />
                <span>{item.label}</span>
              </span>
              {item.accent && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                  {item.percent ?? 0}%
                </span>
              )}
            </div>

            <div className="space-y-1">
              <p className="font-mono text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                {item.value}
              </p>
              <p className="text-xs text-muted truncate">{item.helper}</p>
            </div>

            {item.accent && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-app">
                <div
                  style={{ width: `${item.percent ?? 0}%` }}
                  className="h-full rounded-full bg-accent transition-all duration-300"
                />
              </div>
            )}
          </Link>
        ))}
      </section>

      <section aria-label="Accesos rápidos" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Accesos rápidos
          </h2>
          <span className="font-mono text-[11px] text-muted">
            Navegación directa
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="group rounded-2xl border border-edge bg-surface p-4 transition-colors hover:border-accent/40 hover:bg-surface-hover/60 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge bg-app">
                  <QuickRouteIcon name={route.icon} />
                </span>
                <span className="rounded-full border border-edge bg-app px-2.5 py-0.5 font-mono text-[10px] text-muted transition-colors group-hover:border-accent/30 group-hover:text-ink">
                  {route.badge}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                    {route.title}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                  >
                    →
                  </span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  {route.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-edge bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge bg-app text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Archivos recientes
                </h2>
                <p className="text-xs text-muted">
                  Últimos elementos activos en tu cuenta
                </p>
              </div>
            </div>

            <Link
              href="/folders"
              className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
            >
              <span>Ver en /folders</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {recentFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-edge bg-app/50 px-4 py-8 text-center">
              <p className="text-xs font-medium text-ink">
                Sin archivos subidos todavía
              </p>
              <p className="mt-1 text-xs text-muted">
                Los archivos que subas aparecerán aquí con su tamaño y tipo.
              </p>
              <Link
                href="/folders"
                className="mt-3 inline-flex h-8 items-center rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg hover:bg-accent-hover"
              >
                Ir a Carpetas
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-edge">
              {recentFiles.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs sm:text-sm font-medium text-ink">
                      {file.filename}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted">
                      {file.mimeType || "archivo"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {file.isStarred && (
                      <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent">
                        Destacado
                      </span>
                    )}
                    <span className="font-mono text-xs text-muted">
                      {formatStorageSize(file.size)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-edge bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge bg-app text-accent">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Carpetas y actividad
                </h2>
                <p className="text-xs text-muted">
                  Organización de carpetas y clips recientes
                </p>
              </div>
            </div>
            <Link
              href="/settings"
              className="text-xs font-medium text-accent hover:underline"
            >
              Sesiones
            </Link>
          </div>

          {recentFolders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-edge bg-app/50 px-4 py-5 text-center">
              <p className="text-xs font-medium text-ink">
                Sin carpetas creadas todavía
              </p>
              <p className="mt-1 text-xs text-muted">
                Organiza tus fotos, documentos o respaldos por carpeta.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {recentFolders.map((folder) => (
                <li key={folder.id}>
                  <Link
                    href="/folders"
                    className="flex items-center justify-between rounded-xl border border-edge bg-app/60 px-3.5 py-2.5 transition-colors hover:border-accent/40 hover:bg-surface-hover"
                  >
                    <span className="truncate text-xs sm:text-sm font-medium text-ink">
                      {folder.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      Carpeta →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {recentClips.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Últimos clips
              </p>
              <div className="space-y-1.5">
                {recentClips.map((clip) => (
                  <Link
                    key={clip.id}
                    href="/clipboard"
                    className="flex items-center justify-between gap-2 rounded-xl border border-edge bg-app/60 px-3 py-2 text-xs transition-colors hover:bg-surface-hover"
                  >
                    <span className="truncate text-ink">{clip.content}</span>
                    <span className="shrink-0 font-mono text-[10px] text-accent">
                      {clip.type}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Link
              href="/clipboard"
              className="rounded-xl border border-edge bg-app/60 p-3 transition-colors hover:border-accent/40 hover:bg-surface-hover"
            >
              <p className="font-mono text-sm font-semibold text-ink">
                {clipboardCount}
              </p>
              <p className="text-xs text-muted">Elementos en portapapeles</p>
            </Link>

            <Link
              href="/contacts"
              className="rounded-xl border border-edge bg-app/60 p-3 transition-colors hover:border-accent/40 hover:bg-surface-hover"
            >
              <p className="font-mono text-sm font-semibold text-ink">
                {contactsCount}
              </p>
              <p className="text-xs text-muted">Contactos guardados</p>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
          Cargando panel estadístico...
        </div>
      }
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}