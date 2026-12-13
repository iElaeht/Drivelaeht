import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{3,24}$/, "Formato de usuario no válido"),
  excludeEmail: z.string().trim().email().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      username: searchParams.get("username") ?? "",
      excludeEmail: searchParams.get("excludeEmail") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { available: false, reason: "invalid_format" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        username: { equals: parsed.data.username, mode: "insensitive" },
        ...(parsed.data.excludeEmail
          ? {
              email: {
                not: parsed.data.excludeEmail.toLowerCase(),
              },
            }
          : {}),
      },
      select: { id: true },
    });

    return NextResponse.json(
      { available: !existing },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/auth/check-username]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}