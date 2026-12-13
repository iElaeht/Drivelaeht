import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import {
  ensureUserProfileMediaDir,
  sanitizeFileName,
  type ProfileMediaKind,
} from "@/lib/storage";

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  ".gif": "image/gif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

function parseMediaKind(raw: string): ProfileMediaKind | null {
  const normalized = raw.toLowerCase();
  if (normalized === "avatar" || normalized === "banner") {
    return normalized;
  }
  return null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ type: string; filename: string }> }
) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { type, filename } = await context.params;
  const mediaType = parseMediaKind(type);
  if (!mediaType) {
    return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
  }

  let decodedFilename: string;
  try {
    decodedFilename = decodeURIComponent(filename);
  } catch {
    return NextResponse.json(
      { error: "Nombre de archivo inválido" },
      { status: 400 }
    );
  }

  const safeName = sanitizeFileName(decodedFilename);
  if (!safeName || safeName !== decodedFilename) {
    return NextResponse.json(
      { error: "Nombre de archivo inválido" },
      { status: 400 }
    );
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType = EXT_TO_CONTENT_TYPE[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Formato no soportado" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { email: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const mediaDir = ensureUserProfileMediaDir(user.email, mediaType);
  const fullPath = path.resolve(mediaDir, safeName);

  if (!fullPath.startsWith(mediaDir + path.sep)) {
    return NextResponse.json({ error: "Ruta inválida" }, { status: 400 });
  }

  try {
    const fileBuffer = await readFile(fullPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });
  }
}