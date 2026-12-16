"use client";

import { useCallback, useMemo, useState } from "react";
import type { ContactSortOption } from "@/services/contact.service";

export interface ContactItem {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  companyPhone: string | null;
  companyEmail: string | null;
  notes: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContactInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  company?: string | null;
  companyPhone?: string | null;
  companyEmail?: string | null;
  notes?: string | null;
  isFavorite?: boolean;
}

export interface UpdateContactInput {
  id: string;
  name?: string;
  phone?: string | null;
  email?: string | null;
  company?: string | null;
  companyPhone?: string | null;
  companyEmail?: string | null;
  notes?: string | null;
  isFavorite?: boolean;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

function compareContacts(
  a: ContactItem,
  b: ContactItem,
  sortBy: ContactSortOption
): number {
  if (a.isFavorite !== b.isFavorite) {
    return a.isFavorite ? -1 : 1;
  }

  if (sortBy === "name_desc") {
    return b.name.localeCompare(a.name, "es", { sensitivity: "base" });
  }

  if (sortBy === "recent") {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }

  if (sortBy === "company") {
    const compA = a.company?.trim() || "";
    const compB = b.company?.trim() || "";
    if (!compA && compB) return 1;
    if (compA && !compB) return -1;
    const byCompany = compA.localeCompare(compB, "es", {
      sensitivity: "base",
    });
    if (byCompany !== 0) return byCompany;
  }

  return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
}

export function useContacts(initialContacts: ContactItem[] = []) {
  const [contacts, setContacts] = useState<ContactItem[]>(() =>
    Array.isArray(initialContacts) ? initialContacts : []
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [companyFilter, setCompanyFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<ContactSortOption>("name_asc");

  const availableCompanies = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of contacts) {
      const trimmed = c.company?.trim();
      if (trimmed) {
        const key = trimmed.toLowerCase();
        if (!map.has(key)) {
          map.set(key, trimmed);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.localeCompare(b, "es", { sensitivity: "base" })
    );
  }, [contacts]);

  const favoriteCount = useMemo(
    () => contacts.filter((c) => c.isFavorite).length,
    [contacts]
  );

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = contacts.filter((contact) => {
      if (onlyFavorites && !contact.isFavorite) {
        return false;
      }

      if (companyFilter !== "ALL") {
        if (companyFilter === "__NONE__") {
          if (contact.company && contact.company.trim().length > 0) {
            return false;
          }
        } else if (
          (contact.company?.trim().toLowerCase() || "") !==
          companyFilter.toLowerCase()
        ) {
          return false;
        }
      }

      if (!q) return true;

      const haystacks = [
        contact.name,
        contact.phone ?? "",
        contact.email ?? "",
        contact.company ?? "",
        contact.companyPhone ?? "",
        contact.companyEmail ?? "",
        contact.notes ?? "",
      ];

      return haystacks.some((field) => field.toLowerCase().includes(q));
    });

    return [...list].sort((a, b) => compareContacts(a, b, sortBy));
  }, [contacts, searchQuery, onlyFavorites, companyFilter, sortBy]);

  const refreshContacts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/contacts", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        contacts?: ContactItem[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "No se pudieron cargar los contactos.");
      }

      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar contactos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const createContact = useCallback(
    async (input: CreateContactInput): Promise<ActionResult> => {
      setCreating(true);
      setError(null);

      try {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });

        const data = (await res.json().catch(() => ({}))) as {
          contact?: ContactItem;
          error?: string;
        };

        if (!res.ok || !data.contact) {
          const message = data.error || "No se pudo crear el contacto.";
          setError(message);
          return { ok: false, error: message };
        }

        const created = data.contact;
        setContacts((prev) => [created, ...prev]);
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Error al crear el contacto.";
        setError(message);
        return { ok: false, error: message };
      } finally {
        setCreating(false);
      }
    },
    []
  );

  const updateContact = useCallback(
    async (input: UpdateContactInput): Promise<ActionResult> => {
      setUpdatingId(input.id);
      setError(null);

      try {
        const res = await fetch("/api/contacts", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });

        const data = (await res.json().catch(() => ({}))) as {
          contact?: ContactItem;
          error?: string;
        };

        if (!res.ok || !data.contact) {
          const message = data.error || "No se pudo actualizar el contacto.";
          setError(message);
          return { ok: false, error: message };
        }

        const updated = data.contact;
        setContacts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Error al actualizar el contacto.";
        setError(message);
        return { ok: false, error: message };
      } finally {
        setUpdatingId(null);
      }
    },
    []
  );

  const toggleFavorite = useCallback(
    async (contact: ContactItem): Promise<ActionResult> => {
      return updateContact({
        id: contact.id,
        isFavorite: !contact.isFavorite,
      });
    },
    [updateContact]
  );

  const deleteContact = useCallback(
    async (id: string): Promise<ActionResult> => {
      setDeletingId(id);
      setError(null);

      try {
        const res = await fetch(
          `/api/contacts?id=${encodeURIComponent(id)}`,
          { method: "DELETE" }
        );

        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };

        if (!res.ok) {
          const message = data.error || "No se pudo eliminar el contacto.";
          setError(message);
          return { ok: false, error: message };
        }

        setContacts((prev) => prev.filter((item) => item.id !== id));
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Error al eliminar el contacto.";
        setError(message);
        return { ok: false, error: message };
      } finally {
        setDeletingId(null);
      }
    },
    []
  );

  return {
    contacts,
    filteredContacts,
    availableCompanies,
    favoriteCount,
    loading,
    creating,
    updatingId,
    deletingId,
    error,
    searchQuery,
    setSearchQuery,
    onlyFavorites,
    setOnlyFavorites,
    companyFilter,
    setCompanyFilter,
    sortBy,
    setSortBy,
    refreshContacts,
    createContact,
    updateContact,
    toggleFavorite,
    deleteContact,
  };
}