import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NavbarShell } from "@/components/layout/NavbarShell";

const CTA_LINK_CLASS =
  "inline-flex h-8 sm:h-9 shrink-0 cursor-pointer select-none items-center whitespace-nowrap rounded-lg bg-accent px-3 sm:px-4 text-xs sm:text-sm font-semibold text-accent-fg shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md hover:shadow-accent/20 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

async function SessionActions() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <Link href="/dashboard" className={CTA_LINK_CLASS}>
        Dashboard
      </Link>
    );
  }

  return (
    <Link href="/login" className={CTA_LINK_CLASS}>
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
            <span
              aria-busy="true"
              className="inline-flex h-8 sm:h-9 shrink-0 cursor-wait select-none items-center whitespace-nowrap rounded-lg border border-edge bg-app/60 px-3 text-xs text-muted animate-pulse"
            >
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