export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const { cleanupExpiredUnverifiedUsers } = await import(
      "@/services/auth.service"
    );
    const { reconcileUserStorageDirs } = await import("@/lib/storage");

    await cleanupExpiredUnverifiedUsers();

    const activeUsers = await prisma.user.findMany({
      select: { email: true },
    });

    const removed = reconcileUserStorageDirs(
      activeUsers.map((user) => user.email)
    );

    if (removed.length > 0) {
      console.info("[STORAGE_RECONCILED]", { removedFolders: removed });
    }
  } catch (error) {
    console.error("[INSTRUMENTATION_STARTUP_ERROR]", error);
  }
}