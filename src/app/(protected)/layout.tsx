import { Suspense } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { Sidebar } from "@/components/layout/Sidebar";

async function ProtectedShell({ children }: { children: React.ReactNode }) {
  const sessionUser = await getCurrentUser();

  if (!sessionUser) {
    redirect("/login");
  }

  const profile = await prisma.user.findUnique({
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
  });

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col lg:flex-row transition-colors duration-200">
      <Sidebar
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
      />

      <main className="flex-1 min-w-0">{children}</main>
    </div>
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
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}