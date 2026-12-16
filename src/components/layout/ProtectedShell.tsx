"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { formatStorageSize } from "@/lib/format";
import {
  SYSTEM_STORAGE_LIMIT_BYTES,
  calculateStorageUsagePercent,
} from "@/lib/storage-quota";
import { Sidebar } from "@/components/layout/Sidebar";
import type { SidebarUser } from "@/components/profile/ProfileCard";

interface ProtectedShellProps {
  user: SidebarUser;
  systemUsedBytes: number;
  children: ReactNode;
}

export function ProtectedShell({
  user,
  systemUsedBytes,
  children,
}: ProtectedShellProps) {
  const percent = calculateStorageUsagePercent(
    systemUsedBytes,
    SYSTEM_STORAGE_LIMIT_BYTES
  );
  const isNearLimit = percent >= 85 && percent < 100;
  const isFull = percent >= 100;

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col lg:flex-row transition-colors duration-200">
      <Sidebar user={user} initialSystemUsedBytes={systemUsedBytes} />

      <main className="flex-1 min-w-0 flex flex-col">
        {(isNearLimit || isFull) && (
          <div
            role="status"
            className="border-b border-edge bg-surface px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-ink">
              {isFull ? (
                <>
                  <span className="font-semibold text-accent">
                    Almacenamiento lleno ({percent}%):
                  </span>{" "}
                  se alcanzó el límite global de{" "}
                  {formatStorageSize(SYSTEM_STORAGE_LIMIT_BYTES)}.
                </>
              ) : (
                <>
                  <span className="font-semibold text-accent">
                    Aviso de capacidad ({percent}%):
                  </span>{" "}
                  has usado {formatStorageSize(systemUsedBytes)} de{" "}
                  {formatStorageSize(SYSTEM_STORAGE_LIMIT_BYTES)}.
                </>
              )}
            </p>

            <Link
              href="/folders"
              className="font-mono text-[11px] font-semibold text-accent hover:underline"
            >
              Gestionar archivos →
            </Link>
          </div>
        )}

        <div className="flex-1 min-w-0">{children}</div>
      </main>
    </div>
  );
}