"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";

interface NavbarShellProps {
  themeToggle: ReactNode;
  sessionActions: ReactNode;
}

export function NavbarShell({ themeToggle, sessionActions }: NavbarShellProps) {
  const [docked, setDocked] = useState(true);
  const [brandHovered, setBrandHovered] = useState(false);
  const [shellHovered, setShellHovered] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setDocked(window.scrollY <= 24);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky z-40 w-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        docked
          ? "top-0 px-0 pt-0"
          : "top-2 sm:top-3 px-2.5 sm:px-6 pt-1"
      }`}
    >
      <div
        onPointerEnter={() => setShellHovered(true)}
        onPointerLeave={() => setShellHovered(false)}
        className={`mx-auto flex max-w-5xl items-center justify-between gap-4 sm:gap-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          docked
            ? "rounded-none border-b border-edge bg-app/90 px-3.5 sm:px-6 py-3 sm:py-4 backdrop-blur-md"
            : shellHovered
              ? "rounded-2xl border border-accent/35 bg-surface/95 px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-xl backdrop-blur-md"
              : "rounded-2xl border border-edge bg-surface/90 px-3.5 sm:px-5 py-2.5 sm:py-3 shadow-lg backdrop-blur-md"
        }`}
      >
        <Link
          href="/"
          onPointerEnter={() => setBrandHovered(true)}
          onPointerLeave={() => setBrandHovered(false)}
          className="group flex min-w-0 shrink-0 cursor-pointer select-none items-center gap-2.5 sm:gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div
            className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs sm:text-sm font-bold text-accent transition-all duration-200 ${
              brandHovered
                ? "scale-105 border-accent bg-accent/15 shadow-xs"
                : "border-accent/35 bg-accent-soft group-hover:scale-105 group-hover:border-accent"
            }`}
          >
            DL
          </div>
          <span
            className={`truncate text-sm sm:text-lg font-semibold tracking-tight transition-colors duration-150 ${
              brandHovered ? "text-accent" : "text-ink group-hover:text-accent"
            }`}
          >
            Drivelaeht
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
          {themeToggle}
          {sessionActions}
        </nav>
      </div>
    </header>
  );
}