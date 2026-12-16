import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { listUserClipboardItems } from "@/services/clipboard.service";
import { ClipboardWorkspace } from "./components/ClipboardWorkspace";

export const dynamic = "force-dynamic";

async function ClipboardContent({ userId }: { userId: string }) {
  const initialItems = await listUserClipboardItems(userId, 100);
  const workspaceKey =
    initialItems.map((item) => item.id).join("-") || "empty-clipboard";

  return <ClipboardWorkspace key={workspaceKey} initialItems={initialItems} />;
}

export default async function ClipboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto w-full max-w-6xl cursor-default px-4 py-6 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[260px] cursor-wait items-center justify-center rounded-2xl border border-edge bg-surface/60 p-6 text-xs sm:text-sm text-muted"
          >
            Cargando portapapeles...
          </div>
        }
      >
        <ClipboardContent userId={user.id} />
      </Suspense>
    </main>
  );
}