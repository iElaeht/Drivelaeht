import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { SYSTEM_STORAGE_LIMIT_BYTES } from "@/lib/storage-quota";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const aggregate = await prisma.user.aggregate({
      _sum: {
        storageUsed: true,
      },
    });

    const rawSum = aggregate._sum.storageUsed;
    const numericSum = typeof rawSum === "bigint" ? Number(rawSum) : Number(rawSum ?? 0);
    const usedBytes = Number.isFinite(numericSum) && numericSum > 0 ? numericSum : 0;

    return NextResponse.json(
      {
        usedBytes,
        limitBytes: SYSTEM_STORAGE_LIMIT_BYTES,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to read storage usage" },
      { status: 500 }
    );
  }
}