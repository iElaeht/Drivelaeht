"use client";

import { useCallback, useMemo, useState } from "react";

export type ClipboardItemType = "TEXT" | "URL" | "CODE" | "NOTE";
export type ClipboardFilterType = "ALL" | ClipboardItemType;
export type ClipboardCaseTransform =
  | "uppercase"
  | "lowercase"
  | "camelCase"
  | "snake_case"
  | "kebab-case"
  | "trim_lines";

export interface ClipboardItem {
  id: string;
  title: string | null;
  content: string;
  type: ClipboardItemType;
  tag: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClipboardInput {
  title?: string | null;
  content: string;
  type: ClipboardItemType;
  tag?: string | null;
  isPinned?: boolean;
}

export interface UpdateClipboardInput {
  id: string;
  title?: string | null;
  content?: string;
  type?: ClipboardItemType;
  tag?: string | null;
  isPinned?: boolean;
}

export function transformClipboardText(
  raw: string,
  mode: ClipboardCaseTransform
): string {
  if (mode === "trim_lines") {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
      .join("\n")
      .trim();
  }

  if (mode === "uppercase") {
    return raw.toUpperCase();
  }

  if (mode === "lowercase") {
    return raw.toLowerCase();
  }

  const words = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return raw;

  if (mode === "camelCase") {
    return words
      .map((word, index) => {
        const lower = word.toLowerCase();
        if (index === 0) return lower;
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join("");
  }

  if (mode === "snake_case") {
    return words.map((word) => word.toLowerCase()).join("_");
  }

  return words.map((word) => word.toLowerCase()).join("-");
}

export function formatClipboardJson(raw: string): {
  ok: boolean;
  formatted: string;
} {
  try {
    const parsed = JSON.parse(raw);
    return {
      ok: true,
      formatted: JSON.stringify(parsed, null, 2),
    };
  } catch {
    return {
      ok: false,
      formatted: raw,
    };
  }
}

export function useClipboardItems(initialItems: ClipboardItem[] = []) {
  const [items, setItems] = useState<ClipboardItem[]>(
    Array.isArray(initialItems) ? initialItems : []
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingScope, setClearingScope] = useState<
    "unpinned" | "all" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<ClipboardFilterType>("ALL");
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [onlyPinned, setOnlyPinned] = useState<boolean>(false);

  const refreshItems = useCallback(async (limit = 100) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/clipboard?limit=${encodeURIComponent(String(limit))}`,
        { cache: "no-store" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        items?: ClipboardItem[];
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "No se pudieron cargar los elementos.");
        return null;
      }

      const nextItems = Array.isArray(data.items) ? data.items : [];
      setItems(nextItems);
      return nextItems;
    } catch {
      setError("Error de red al cargar el portapapeles.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const createItem = useCallback(async (input: CreateClipboardInput) => {
    setCreating(true);
    setError(null);

    try {
      const res = await fetch("/api/clipboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = (await res.json().catch(() => ({}))) as {
        item?: ClipboardItem;
        error?: string;
      };

      if (!res.ok || !data.item) {
        const msg = data.error || "No se pudo guardar el elemento.";
        setError(msg);
        return { ok: false as const, error: msg };
      }

      setItems((prev) => [data.item!, ...prev]);
      return { ok: true as const, item: data.item };
    } catch {
      const msg = "Error de red al guardar en el portapapeles.";
      setError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setCreating(false);
    }
  }, []);

  const updateItem = useCallback(async (payload: UpdateClipboardInput) => {
    setUpdatingId(payload.id);
    setError(null);

    try {
      const res = await fetch("/api/clipboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        item?: ClipboardItem;
        error?: string;
      };

      if (!res.ok || !data.item) {
        const msg = data.error || "No se pudo actualizar el elemento.";
        setError(msg);
        return { ok: false as const, error: msg };
      }

      setItems((prev) =>
        prev.map((current) => (current.id === payload.id ? data.item! : current))
      );
      return { ok: true as const, item: data.item };
    } catch {
      const msg = "Error de red al actualizar el elemento.";
      setError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setUpdatingId(null);
    }
  }, []);

  const togglePin = useCallback(
    async (item: ClipboardItem) => {
      return updateItem({
        id: item.id,
        isPinned: !item.isPinned,
      });
    },
    [updateItem]
  );

  const deleteItem = useCallback(async (id: string) => {
    setDeletingId(id);
    setError(null);

    try {
      const res = await fetch(
        `/api/clipboard?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        const msg = data.error || "No se pudo eliminar el elemento.";
        setError(msg);
        return { ok: false as const, error: msg };
      }

      setItems((prev) => prev.filter((item) => item.id !== id));
      return { ok: true as const };
    } catch {
      const msg = "Error de red al eliminar el elemento.";
      setError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setDeletingId(null);
    }
  }, []);

  const clearItems = useCallback(async (scope: "unpinned" | "all") => {
    setClearingScope(scope);
    setError(null);

    try {
      const res = await fetch(
        `/api/clipboard?scope=${encodeURIComponent(scope)}`,
        { method: "DELETE" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        deletedCount?: number;
      };

      if (!res.ok) {
        const msg = data.error || "No se pudo limpiar el portapapeles.";
        setError(msg);
        return { ok: false as const, error: msg };
      }

      if (scope === "all") {
        setItems([]);
      } else {
        setItems((prev) => prev.filter((item) => item.isPinned));
      }

      return { ok: true as const, deletedCount: data.deletedCount ?? 0 };
    } catch {
      const msg = "Error de red al limpiar el portapapeles.";
      setError(msg);
      return { ok: false as const, error: msg };
    } finally {
      setClearingScope(null);
    }
  }, []);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.tag && item.tag.trim()) {
        set.add(item.tag.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = items.filter((item) => {
      if (onlyPinned && !item.isPinned) return false;
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      if (tagFilter !== "ALL" && (item.tag || "").trim() !== tagFilter) {
        return false;
      }

      if (!q) return true;
      const haystack = `${item.title || ""} ${item.content} ${item.tag || ""}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...matched].sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      const timeA = Date.parse(a.createdAt) || 0;
      const timeB = Date.parse(b.createdAt) || 0;
      return timeB - timeA;
    });
  }, [items, onlyPinned, typeFilter, tagFilter, searchQuery]);

  const pinnedCount = useMemo(
    () => items.filter((item) => item.isPinned).length,
    [items]
  );

  return {
    items,
    filteredItems,
    availableTags,
    pinnedCount,
    loading,
    creating,
    updatingId,
    deletingId,
    clearingScope,
    error,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    tagFilter,
    setTagFilter,
    onlyPinned,
    setOnlyPinned,
    refreshItems,
    createItem,
    updateItem,
    togglePin,
    deleteItem,
    clearItems,
  };
}