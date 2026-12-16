import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { listUserContacts } from "@/services/contact.service";
import { ContactsWorkspace } from "./components/ContactsWorkspace";

export const dynamic = "force-dynamic";

async function ContactsContent({ userId }: { userId: string }) {
  const initialContacts = await listUserContacts(userId);
  const workspaceKey =
    initialContacts.map((contact) => contact.id).join("-") || "empty-contacts";

  return (
    <ContactsWorkspace key={workspaceKey} initialContacts={initialContacts} />
  );
}

export default async function ContactsPage() {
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
            Cargando contactos...
          </div>
        }
      >
        <ContactsContent userId={user.id} />
      </Suspense>
    </main>
  );
}