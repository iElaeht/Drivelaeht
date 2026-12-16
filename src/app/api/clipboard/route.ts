import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { createClipboardSchema } from "@/lib/validators";
import {
  createClipboardItem,
  deleteClipboardItem,
  listUserClipboardItems,
} from "@/services/clipboard.service";

const MAX_BODY_BYTES = 65_536; // 64 KB
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

const updateClipboardSchema = z
  .object({
    id: z.string().trim().regex(ID_REGEX, "Invalid item id"),
    title: z.string().trim().max(120).nullable().optional(),
    content: z.string().min(1).max(32_000).optional(),
    type: z.enum(["TEXT", "URL", "CODE", "NOTE"]).optional(),
    tag: z.string().trim().max(40).nullable().optional(),
    isPinned: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.content !== undefined ||
      data.type !== undefined ||
      data.tag !== undefined ||
      data.isPinned !== undefined,
    { message: "At least one updatable field is required" }
  );

function jsonResponse(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

function getClientMeta(req: NextRequest) {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 512) || null;
  return { ipAddress, userAgent };
}

function parseSafeLimit(raw: string | null): number {
  if (!raw) return DEFAULT_LIMIT;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_LIMIT;
  return Math.min(parsed, MAX_LIMIT);
}

async function readSafeJsonBody(
  req: NextRequest
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: jsonResponse(
        { error: "Content-Type must be application/json" },
        415
      ),
    };
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return {
      ok: false,
      response: jsonResponse({ error: "Payload too large" }, 413),
    };
  }

  try {
    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return {
        ok: false,
        response: jsonResponse({ error: "Payload too large" }, 413),
      };
    }

    if (!rawText.trim()) {
      return {
        ok: false,
        response: jsonResponse({ error: "Empty JSON body" }, 400),
      };
    }

    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      response: jsonResponse({ error: "Malformed JSON body" }, 400),
    };
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const { searchParams } = new URL(req.url);
    const limit = parseSafeLimit(searchParams.get("limit"));
    const items = await listUserClipboardItems(user.id, limit);

    return jsonResponse({ items }, 200);
  } catch (error) {
    console.error("[clipboard.GET]", error);
    return jsonResponse({ error: "Failed to load clipboard items" }, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const bodyResult = await readSafeJsonBody(req);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = createClipboardSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonResponse(
        {
          error: "Invalid clipboard payload",
          details: parsed.error.flatten().fieldErrors,
        },
        400
      );
    }

    const item = await createClipboardItem(
      user.id,
      parsed.data,
      getClientMeta(req)
    );

    return jsonResponse({ item }, 201);
  } catch (error) {
    console.error("[clipboard.POST]", error);
    const isKnownValidation =
      error instanceof Error &&
      (error.message.includes("vacío") ||
        error.message.includes("límite") ||
        error.message.includes("inválido"));

    return jsonResponse(
      {
        error: isKnownValidation
          ? error.message
          : "Failed to save clipboard item",
      },
      isKnownValidation ? 400 : 500
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const bodyResult = await readSafeJsonBody(req);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = updateClipboardSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return jsonResponse(
        {
          error: "Invalid update payload",
          details: parsed.error.flatten().fieldErrors,
        },
        400
      );
    }

    const { id, ...updates } = parsed.data;
    const clipboardService = await import("@/services/clipboard.service");

    if (typeof clipboardService.updateClipboardItem !== "function") {
      return jsonResponse(
        { error: "Update operation not enabled in service yet" },
        501
      );
    }

    const updated = await clipboardService.updateClipboardItem(
      user.id,
      id,
      updates,
      getClientMeta(req)
    );

    if (!updated) {
      return jsonResponse({ error: "Item not found" }, 404);
    }

    return jsonResponse({ item: updated }, 200);
  } catch (error) {
    console.error("[clipboard.PATCH]", error);
    return jsonResponse({ error: "Failed to update clipboard item" }, 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    const scope = searchParams.get("scope")?.trim();

    if (scope === "unpinned" || scope === "all") {
      const clipboardService = await import("@/services/clipboard.service");
      if (typeof clipboardService.clearUserClipboardItems !== "function") {
        return jsonResponse(
          { error: "Bulk clear operation not enabled in service yet" },
          501
        );
      }

      const deletedCount = await clipboardService.clearUserClipboardItems(
        user.id,
        scope,
        getClientMeta(req)
      );

      return jsonResponse(
        {
          message: "Clipboard cleared",
          deletedCount,
        },
        200
      );
    }

    if (!id) {
      return jsonResponse({ error: "id or valid scope is required" }, 400);
    }

    if (!ID_REGEX.test(id)) {
      return jsonResponse({ error: "Invalid id format" }, 400);
    }

    const deleted = await deleteClipboardItem(user.id, id, getClientMeta(req));
    if (!deleted) {
      return jsonResponse({ error: "Item not found" }, 404);
    }

    return jsonResponse({ message: "Clipboard item deleted" }, 200);
  } catch (error) {
    console.error("[clipboard.DELETE]", error);
    return jsonResponse({ error: "Failed to delete clipboard item" }, 500);
  }
}