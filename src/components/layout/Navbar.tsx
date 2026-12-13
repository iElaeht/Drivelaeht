import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { NavbarShell } from "@/components/layout/NavbarShell";

async function SessionActions() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <Link
        href="/dashboard"
        className="inline-flex h-8 sm:h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-accent px-3 sm:px-4 text-xs sm:text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
      >
        Dashboard
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex h-8 sm:h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-accent px-3 sm:px-4 text-xs sm:text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
    >
      Iniciar sesión
    </Link>
  );
}

export function Navbar() {
  return (
    <NavbarShell
      themeToggle={<ThemeToggle />}
      sessionActions={
        <Suspense
          fallback={
            <span className="inline-flex h-8 sm:h-9 shrink-0 items-center whitespace-nowrap rounded-lg border border-edge px-3 text-xs text-muted">
              Cargando...
            </span>
          }
        >
          <SessionActions />
        </Suspense>
      }
    />
  );
}