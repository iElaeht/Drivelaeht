import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { formatStorageSize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard — Drivelaeht",
  description:
    "Panel estadístico y resumen de almacenamiento, carpetas, archivos, portapapeles y contactos en Drivelaeht.",
};

interface StatCardItem {
  label: string;
  value: string;
  helper: string;
  href: string;
  accent?: boolean;
}

async function DashboardOverviewContent() {
  const sessionUser = await getCurrentUser();

  if (!sessionUser) {
    redirect("/login");
  }

  const [
    dbUser,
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
  const storageUsedBytes = Number(
    dbUser?.storageUsed ?? sessionUser.storageUsed ?? 0
  );
  const quotaBytes = 5 * 1024 * 1024 * 1024;
  const usagePercent = Math.min(
    100,
    Math.round((Math.max(0, storageUsedBytes) / quotaBytes) * 100)
  );

  const stats: StatCardItem[] = [
    {
      label: "Espacio utilizado",
      value: formatStorageSize(storageUsedBytes),
      helper: `${usagePercent}% de ${formatStorageSize(quotaBytes)}`,
      href: "/settings",
      accent: true,
    },
    {
      label: "Archivos activos",
      value: String(activeFilesCount),
      helper: `${starredFilesCount} destacados · ${trashedFilesCount} en papelera`,
      href: "/dashboard",
    },
    {
      label: "Carpetas",
      value: String(totalFolders),
      helper: "Estructura activa por cuenta",
      href: "/dashboard",
    },
    {
      label: "Portapapeles y Contactos",
      value: String(clipboardCount + contactsCount),
      helper: `${clipboardCount} clips · ${contactsCount} contactos`,
      href: "/clipboard",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-edge pb-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Resumen general
          </p>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Hola, {username}
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Vista estadística de tu espacio privado en Drivelaeht.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/clipboard"
            className="inline-flex h-9 items-center rounded-xl border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover"
          >
            Portapapeles
          </Link>
          <Link
            href="/contacts"
            className="inline-flex h-9 items-center rounded-xl border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover"
          >
            Contactos
          </Link>
          <Link
            href="/settings"
            className="inline-flex h-9 items-center rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            Ajustes y cuenta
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
              <span className="text-xs font-medium text-muted">
                {item.label}
              </span>
              {item.accent && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                  {usagePercent}%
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
                  style={{ width: `${usagePercent}%` }}
                  className="h-full rounded-full bg-accent transition-all duration-300"
                />
              </div>
            )}
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-2xl border border-edge bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Archivos recientes
              </h2>
              <p className="text-xs text-muted">
                Últimos elementos activos en tu cuenta
              </p>
            </div>
            <span className="font-mono text-xs text-muted">
              {recentFiles.length} mostrados
            </span>
          </div>

          {recentFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-edge bg-app/50 px-4 py-8 text-center">
              <p className="text-xs font-medium text-ink">
                Sin archivos subidos todavía
              </p>
              <p className="mt-1 text-xs text-muted">
                Los archivos que subas aparecerán aquí con su tamaño y tipo.
              </p>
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
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Carpetas y actividad
              </h2>
              <p className="text-xs text-muted">
                Organización de carpetas y clips recientes
              </p>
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
                <li
                  key={folder.id}
                  className="flex items-center justify-between rounded-xl border border-edge bg-app/60 px-3.5 py-2.5"
                >
                  <span className="truncate text-xs sm:text-sm font-medium text-ink">
                    {folder.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted">
                    Carpeta
                  </span>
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
              className="rounded-xl border border-edge bg-app/60 p-3 transition-colors hover:bg-surface-hover"
            >
              <p className="font-mono text-sm font-semibold text-ink">
                {clipboardCount}
              </p>
              <p className="text-xs text-muted">Elementos en portapapeles</p>
            </Link>

            <Link
              href="/contacts"
              className="rounded-xl border border-edge bg-app/60 p-3 transition-colors hover:bg-surface-hover"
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