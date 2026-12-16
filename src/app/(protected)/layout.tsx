import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { ProtectedShell } from "@/components/layout/ProtectedShell";

async function ProtectedLayoutLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionUser = await getCurrentUser();

  if (!sessionUser) {
    redirect("/login");
  }

  const [profile, storageAggregate] = await Promise.all([
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        username: true,
        email: true,
        role: true,
        status: true,
        statusText: true,
        bio: true,
        avatarUrl: true,
        bannerUrl: true,
        bannerColor: true,
        storageUsed: true,
        storageQuota: true,
        createdAt: true,
      },
    }),
    prisma.user.aggregate({
      _sum: {
        storageUsed: true,
      },
    }),
  ]);

  if (!profile) {
    redirect("/login");
  }

  const rawSum = storageAggregate._sum.storageUsed;
  const numericSum =
    typeof rawSum === "bigint" ? Number(rawSum) : Number(rawSum ?? 0);
  const fallbackUserBytes = Number(profile.storageUsed ?? 0);
  const systemUsedBytes =
    Number.isFinite(numericSum) && numericSum > 0
      ? numericSum
      : Number.isFinite(fallbackUserBytes) && fallbackUserBytes > 0
        ? fallbackUserBytes
        : 0;

  return (
    <ProtectedShell
      user={{
        username: profile.username,
        email: profile.email,
        role: profile.role,
        status: profile.status,
        statusText: profile.statusText,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        bannerUrl: profile.bannerUrl,
        bannerColor: profile.bannerColor,
        storageUsed: profile.storageUsed,
        storageQuota: profile.storageQuota,
        createdAt: profile.createdAt.toISOString(),
      }}
      systemUsedBytes={systemUsedBytes}
    >
      {children}
    </ProtectedShell>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-app text-muted flex items-center justify-center text-sm">
          Cargando espacio...
        </div>
      }
    >
      <ProtectedLayoutLoader>{children}</ProtectedLayoutLoader>
    </Suspense>
  );
}