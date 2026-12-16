import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import {
  FoldersExplorer,
  type ExplorerFolder,
  type ExplorerFile,
} from "./components/FoldersExplorer";

export const metadata: Metadata = {
  title: "Archivos y Carpetas — Drivelaeht",
  description:
    "Explora, crea, edita y organiza tus carpetas y archivos privados en Drivelaeht.",
};

async function FoldersPageContent() {
  const sessionUser = await getCurrentUser();

  if (!sessionUser) {
    redirect("/login");
  }

  const [rawFolders, rawFiles] = await Promise.all([
    prisma.folder.findMany({
      where: { userId: sessionUser.id, deletedAt: null },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        parentId: true,
        createdAt: true,
      },
    }),
    prisma.file.findMany({
      where: { userId: sessionUser.id, deletedAt: null },
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        filename: true,
        size: true,
        mimeType: true,
        folderId: true,
        isStarred: true,
        createdAt: true,
      },
    }),
  ]);

  const folders: ExplorerFolder[] = rawFolders.map((f) => ({
    id: f.id,
    name: f.name,
    parentId: f.parentId ?? null,
    createdAt: f.createdAt ? new Date(f.createdAt).toISOString() : undefined,
  }));

  const files: ExplorerFile[] = rawFiles.map((file) => ({
    id: file.id,
    filename: file.filename,
    size: Number(file.size ?? 0),
    mimeType: file.mimeType ?? "archivo",
    folderId: file.folderId ?? null,
    isStarred: Boolean(file.isStarred),
    createdAt: file.createdAt ? new Date(file.createdAt).toISOString() : undefined,
  }));

  return (
    <div className="cursor-default">
      <FoldersExplorer initialFolders={folders} initialFiles={files} />
    </div>
  );
}

export default function FoldersPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          className="mx-auto max-w-6xl cursor-wait px-4 py-8 text-xs sm:text-sm text-muted"
        >
          Cargando archivos y carpetas...
        </div>
      }
    >
      <FoldersPageContent />
    </Suspense>
  );
}