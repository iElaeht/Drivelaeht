import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

const ALLOWED_STATUSES = new Set([
  "ONLINE",
  "BUSY",
  "AWAY",
  "INVISIBLE",
  "OFFLINE",
]);

export async function PATCH(request: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: {
    status?: string;
    statusText?: string | null;
    bio?: string | null;
    bannerColor?: string | null;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const data: {
    status?: "ONLINE" | "BUSY" | "AWAY" | "INVISIBLE" | "OFFLINE";
    statusText?: string | null;
    bio?: string | null;
    bannerColor?: string | null;
  } = {};

  if (typeof body.status === "string") {
    const normalized = body.status.toUpperCase();
    if (!ALLOWED_STATUSES.has(normalized)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }
    data.status = normalized as typeof data.status;
  }

  if (body.statusText !== undefined) {
    const trimmed =
      typeof body.statusText === "string" ? body.statusText.trim() : "";
    if (trimmed.length > 80) {
      return NextResponse.json(
        { error: "El estado personalizado no puede superar 80 caracteres" },
        { status: 400 }
      );
    }
    data.statusText = trimmed.length > 0 ? trimmed : null;
  }

  if (body.bio !== undefined) {
    const trimmedBio = typeof body.bio === "string" ? body.bio.trim() : "";
    if (trimmedBio.length > 200) {
      return NextResponse.json(
        { error: "La biografía no puede superar 200 caracteres" },
        { status: 400 }
      );
    }
    data.bio = trimmedBio.length > 0 ? trimmedBio : null;
  }

  if (body.bannerColor !== undefined) {
    if (body.bannerColor === null || body.bannerColor === "") {
      data.bannerColor = null;
    } else if (/^#[0-9a-fA-F]{6}$/.test(body.bannerColor.trim())) {
      data.bannerColor = body.bannerColor.trim();
    } else {
      return NextResponse.json(
        { error: "Color de banner inválido (usa formato #RRGGBB)" },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: sessionUser.id },
    data,
    select: {
      id: true,
      username: true,
      email: true,
      avatarUrl: true,
      bannerUrl: true,
      bannerColor: true,
      status: true,
      statusText: true,
      bio: true,
    },
  });

  return NextResponse.json({ user: updated });
}