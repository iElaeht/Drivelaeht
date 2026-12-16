import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/auth.service";

export type ClipboardItemType = "TEXT" | "URL" | "CODE" | "NOTE";

export interface ClipboardItemDTO {
  id: string;
  title: string | null;
  content: string;
  type: ClipboardItemType;
  tag: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function normalizeOptionalLabel(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function mapClipboardRecord(record: {
  id: string;
  title: string | null;
  content: string;
  type: string;
  tag: string | null;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}): ClipboardItemDTO {
  return {
    id: record.id,
    title: record.title,
    content: record.content,
    type: record.type as ClipboardItemType,
    tag: record.tag,
    isPinned: Boolean(record.isPinned),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listUserClipboardItems(
  userId: string,
  limit = 50
): Promise<ClipboardItemDTO[]> {
  const safeLimit = Math.min(Math.max(Math.floor(limit) || 50, 1), 200);

  const items = await prisma.clipboard.findMany({
    where: { userId },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    take: safeLimit,
  });

  return items.map(mapClipboardRecord);
}

export async function createClipboardItem(
  userId: string,
  input: {
    title?: string | null;
    content: string;
    type?: ClipboardItemType;
    tag?: string | null;
    isPinned?: boolean;
  },
  meta: RequestMeta = {}
): Promise<ClipboardItemDTO> {
  if (!input.content || input.content.trim().length === 0) {
    throw new Error("El contenido del portapapeles no puede estar vacío");
  }

  const created = await prisma.clipboard.create({
    data: {
      userId,
      title: normalizeOptionalLabel(input.title),
      content: input.content,
      type: input.type ?? "TEXT",
      tag: normalizeOptionalLabel(input.tag),
      isPinned: Boolean(input.isPinned),
    },
  });

  await logActivity(userId, "CLIPBOARD_CREATE", meta);

  return mapClipboardRecord(created);
}

export async function updateClipboardItem(
  userId: string,
  itemId: string,
  updates: {
    title?: string | null;
    content?: string;
    type?: ClipboardItemType;
    tag?: string | null;
    isPinned?: boolean;
  },
  meta: RequestMeta = {}
): Promise<ClipboardItemDTO | null> {
  const existing = await prisma.clipboard.findFirst({
    where: { id: itemId, userId },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  if (updates.content !== undefined && updates.content.trim().length === 0) {
    throw new Error("El contenido del portapapeles no puede estar vacío");
  }

  const updated = await prisma.clipboard.update({
    where: { id: existing.id },
    data: {
      ...(updates.title !== undefined
        ? { title: normalizeOptionalLabel(updates.title) }
        : {}),
      ...(updates.content !== undefined ? { content: updates.content } : {}),
      ...(updates.type !== undefined ? { type: updates.type } : {}),
      ...(updates.tag !== undefined
        ? { tag: normalizeOptionalLabel(updates.tag) }
        : {}),
      ...(updates.isPinned !== undefined
        ? { isPinned: Boolean(updates.isPinned) }
        : {}),
    },
  });

  await logActivity(userId, "CLIPBOARD_UPDATE", meta);

  return mapClipboardRecord(updated);
}

export async function deleteClipboardItem(
  userId: string,
  itemId: string,
  meta: RequestMeta = {}
): Promise<boolean> {
  const result = await prisma.clipboard.deleteMany({
    where: {
      id: itemId,
      userId,
    },
  });

  if (result.count > 0) {
    await logActivity(userId, "CLIPBOARD_DELETE", meta);
    return true;
  }

  return false;
}

export async function clearUserClipboardItems(
  userId: string,
  scope: "unpinned" | "all",
  meta: RequestMeta = {}
): Promise<number> {
  const result = await prisma.clipboard.deleteMany({
    where: {
      userId,
      ...(scope === "unpinned" ? { isPinned: false } : {}),
    },
  });

  if (result.count > 0) {
    await logActivity(
      userId,
      scope === "all" ? "CLIPBOARD_CLEAR_ALL" : "CLIPBOARD_CLEAR_UNPINNED",
      meta
    );
  }

  return result.count;
}