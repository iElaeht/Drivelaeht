import { NextResponse } from "next/server";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import {
  deleteUserProfileMediaByUrl,
  ensureUserProfileMediaDir,
  type ProfileMediaKind,
} from "@/lib/storage";

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/gif": ".gif",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
};

const BLOCKED_VIDEO_EXTS = new Set([
  ".mp4",
  ".mov",
  ".webm",
  ".avi",
  ".mkv",
  ".m4v",
]);

const MAX_BYTES = 12 * 1024 * 1024; // 12 MB (ideal para GIFs de perfil y banner)

function parseMediaKind(raw: unknown): ProfileMediaKind | null {
  const normalized = String(raw ?? "").toLowerCase();
  if (normalized === "avatar" || normalized === "banner") {
    return normalized;
  }
  return null;
}

function buildMediaApiUrl(
  mediaType: ProfileMediaKind,
  filename: string
): string {
  return `/api/auth/profile/media/${mediaType}/${encodeURIComponent(filename)}`;
}

export async function POST(request: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Formulario inválido" }, { status: 400 });
  }

  const mediaType = parseMediaKind(formData.get("type"));
  if (!mediaType) {
    return NextResponse.json(
      { error: "Tipo de destino inválido (avatar o banner)" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No se recibió ningún archivo" },
      { status: 400 }
    );
  }

  const lowerName = file.name.toLowerCase();
  const extFromName = path.extname(lowerName);
  const mime = file.type.toLowerCase();

  if (mime.startsWith("video/") || BLOCKED_VIDEO_EXTS.has(extFromName)) {
    return NextResponse.json(
      {
        error:
          "No se permiten videos (MP4, WebM, MOV). Sube un GIF animado o imagen (PNG, JPG, WebP, AVIF).",
      },
      { status: 400 }
    );
  }

  const resolvedExt =
    ALLOWED_MIME_TO_EXT[mime] ??
    (Object.values(ALLOWED_MIME_TO_EXT).includes(extFromName)
      ? extFromName
      : null);

  if (!resolvedExt) {
    return NextResponse.json(
      { error: "Formato no permitido. Usa GIF, PNG, JPG, WebP o AVIF." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "El archivo debe pesar menos de 12 MB." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { email: true, avatarUrl: true, bannerUrl: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const targetDir = ensureUserProfileMediaDir(existing.email, mediaType);
  const uniqueName = `${mediaType}-${crypto.randomBytes(6).toString("hex")}${resolvedExt}`;
  const filePath = path.join(targetDir, uniqueName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const publicUrl = buildMediaApiUrl(mediaType, uniqueName);
  const previousUrl =
    mediaType === "avatar" ? existing.avatarUrl : existing.bannerUrl;

  await prisma.user.update({
    where: { id: sessionUser.id },
    data:
      mediaType === "avatar"
        ? { avatarUrl: publicUrl }
        : { bannerUrl: publicUrl },
  });

  deleteUserProfileMediaByUrl(existing.email, mediaType, previousUrl);

  return NextResponse.json({ url: publicUrl });
}

export async function DELETE(request: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: { type?: string };
  try {
    body = (await request.json()) as { type?: string };
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const mediaType = parseMediaKind(body.type);
  if (!mediaType) {
    return NextResponse.json(
      { error: "Tipo inválido (avatar o banner)" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { email: true, avatarUrl: true, bannerUrl: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  const previousUrl =
    mediaType === "avatar" ? existing.avatarUrl : existing.bannerUrl;

  await prisma.user.update({
    where: { id: sessionUser.id },
    data:
      mediaType === "avatar" ? { avatarUrl: null } : { bannerUrl: null },
  });

  deleteUserProfileMediaByUrl(existing.email, mediaType, previousUrl);

  return NextResponse.json({ ok: true });
}