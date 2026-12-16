"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { MediaPickerModal } from "@/components/profile/MediaPickerModal";
import type {
  SidebarUser,
  UserPresenceStatus,
} from "@/components/profile/ProfileCard";

type MediaDraft =
  | { mode: "keep" }
  | { mode: "set"; file: File; previewUrl: string }
  | { mode: "remove" };

type ExtendedUser = SidebarUser & {
  createdAt?: string | Date | null;
};

type MediaKindChoice = "image" | "gif";

interface SideMenuPosition {
  top: number;
  left: number;
  width: number;
}

const STATUS_MAP: Record<
  UserPresenceStatus,
  { label: string; color: string }
> = {
  ONLINE: { label: "En línea", color: "#10b981" },
  BUSY: { label: "Ocupado", color: "#f43f5e" },
  AWAY: { label: "Ausente", color: "#f59e0b" },
  INVISIBLE: { label: "Invisible", color: "#71717a" },
  OFFLINE: { label: "Desconectado", color: "#71717a" },
};

const CARTEL_MINIMAL_SWATCHES = ["#7c3aed", "#daffb6", "#38bdf8", "#f472b6"];
const SIDE_MENU_WIDTH = 216;
const SIDE_MENU_GAP = 10;

function normalizePresenceStatus(
  raw: string | null | undefined
): UserPresenceStatus {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "BUSY" || value === "DND" || value === "OCUPADO") {
    return "BUSY";
  }
  if (value === "AWAY" || value === "IDLE" || value === "AUSENTE") {
    return "AWAY";
  }
  if (value === "INVISIBLE") {
    return "INVISIBLE";
  }
  if (value === "OFFLINE" || value === "DESCONECTADO") {
    return "OFFLINE";
  }
  return "ONLINE";
}

function stripCacheBust(url: string | null | undefined): string | null {
  if (!url) return null;
  const clean = url.split("?")[0]?.trim() || "";
  return clean || null;
}

function formatMemberSince(createdAt: string | Date | null | undefined): string {
  if (!createdAt) return "No disponible";
  const parsed = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return "No disponible";

  return new Intl.DateTimeFormat("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
    .format(parsed)
    .replace(/\./g, "");
}

function parseInlineTokens(line: string, lineKey: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let tokenIdx = 0;

  while (cursor < line.length) {
    if (line.startsWith("**", cursor)) {
      const closeIdx = line.indexOf("**", cursor + 2);
      if (closeIdx > cursor + 2) {
        const inner = line.slice(cursor + 2, closeIdx);
        nodes.push(
          <strong key={`${lineKey}-b-${tokenIdx++}`} className="font-bold text-ink">
            {parseInlineTokens(inner, `${lineKey}-b${tokenIdx}`)}
          </strong>
        );
        cursor = closeIdx + 2;
        continue;
      }
    }

    if (line.startsWith("<u>", cursor)) {
      const closeIdx = line.indexOf("</u>", cursor + 3);
      if (closeIdx > cursor + 3) {
        const inner = line.slice(cursor + 3, closeIdx);
        nodes.push(
          <u
            key={`${lineKey}-u-${tokenIdx++}`}
            className="underline decoration-accent/80 underline-offset-2"
          >
            {parseInlineTokens(inner, `${lineKey}-u${tokenIdx}`)}
          </u>
        );
        cursor = closeIdx + 4;
        continue;
      }
    }

    if (line.startsWith("~~", cursor)) {
      const closeIdx = line.indexOf("~~", cursor + 2);
      if (closeIdx > cursor + 2) {
        const inner = line.slice(cursor + 2, closeIdx);
        nodes.push(
          <del key={`${lineKey}-s-${tokenIdx++}`} className="line-through text-muted">
            {parseInlineTokens(inner, `${lineKey}-s${tokenIdx}`)}
          </del>
        );
        cursor = closeIdx + 2;
        continue;
      }
    }

    if (line[cursor] === "`") {
      const closeIdx = line.indexOf("`", cursor + 1);
      if (closeIdx > cursor + 1) {
        const inner = line.slice(cursor + 1, closeIdx);
        nodes.push(
          <code
            key={`${lineKey}-c-${tokenIdx++}`}
            className="rounded border border-edge bg-surface px-1.5 py-0.5 font-mono text-[11px] text-accent"
          >
            {inner}
          </code>
        );
        cursor = closeIdx + 1;
        continue;
      }
    }

    if (line[cursor] === "_") {
      const closeIdx = line.indexOf("_", cursor + 1);
      if (closeIdx > cursor + 1) {
        const inner = line.slice(cursor + 1, closeIdx);
        nodes.push(
          <em key={`${lineKey}-i-${tokenIdx++}`} className="italic text-ink">
            {parseInlineTokens(inner, `${lineKey}-i${tokenIdx}`)}
          </em>
        );
        cursor = closeIdx + 1;
        continue;
      }
    }

    let nextSpecial = line.length;
    for (let i = cursor + 1; i < line.length; i++) {
      const ch = line[i];
      if (
        ch === "*" ||
        ch === "_" ||
        ch === "~" ||
        ch === "`" ||
        line.startsWith("<u>", i)
      ) {
        nextSpecial = i;
        break;
      }
    }

    nodes.push(
      <Fragment key={`${lineKey}-t-${tokenIdx++}`}>
        {line.slice(cursor, nextSpecial)}
      </Fragment>
    );
    cursor = nextSpecial;
  }

  return nodes;
}

function renderFormattedBio(text: string): ReactNode {
  const lines = text.split("\n");

  return lines.map((line, i) => {
    const isQuote = /^>\s?/.test(line);
    const cleanLine = isQuote ? line.replace(/^>\s?/, "") : line;

    const content = isQuote ? (
      <span className="inline-block w-full border-l-2 border-accent pl-2.5 italic text-ink/95">
        {parseInlineTokens(cleanLine, `q${i}`)}
      </span>
    ) : (
      parseInlineTokens(cleanLine, `l${i}`)
    );

    return (
      <Fragment key={`line-${i}`}>
        {content}
        {i < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

function computeSideMenuPosition(rect: DOMRect): SideMenuPosition {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const menuWidth = Math.min(SIDE_MENU_WIDTH, vw - 24);
  const estimatedHeight = 164;

  const canPlaceRight = rect.right + SIDE_MENU_GAP + menuWidth <= vw - 12;
  const canPlaceLeft = rect.left - SIDE_MENU_GAP - menuWidth >= 12;

  let left: number;
  if (canPlaceRight) {
    left = rect.right + SIDE_MENU_GAP;
  } else if (canPlaceLeft) {
    left = rect.left - SIDE_MENU_GAP - menuWidth;
  } else {
    left = Math.max(12, Math.min(vw - menuWidth - 12, rect.right - menuWidth));
  }

  const top = Math.max(12, Math.min(vh - estimatedHeight - 12, rect.top));

  return { top, left, width: menuWidth };
}

function ProfileEditModalContent({
  user,
  initialMediaTarget = null,
  onClose,
}: {
  user: ExtendedUser;
  initialMediaTarget?: "avatar" | "banner" | null;
  onClose: () => void;
}) {
  const router = useRouter();

  const initialBio = user.bio ?? "";
  const initialBannerColor = user.bannerColor ?? "";
  const initialAvatarUrl = stripCacheBust(user.avatarUrl);
  const initialBannerUrl = stripCacheBust(user.bannerUrl);
  const memberSinceText = useMemo(
    () => formatMemberSince(user.createdAt),
    [user.createdAt]
  );

  const currentStatus = normalizePresenceStatus(user.status);
  const activeStatus = STATUS_MAP[currentStatus];

  const [bio, setBio] = useState(initialBio);
  const [editingBio, setEditingBio] = useState(false);
  const bioTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const bannerBoxRef = useRef<HTMLDivElement | null>(null);
  const avatarBoxRef = useRef<HTMLDivElement | null>(null);

  const [bannerColor, setBannerColor] = useState(initialBannerColor);

  const [avatarDraft, setAvatarDraft] = useState<MediaDraft>({ mode: "keep" });
  const [bannerDraft, setBannerDraft] = useState<MediaDraft>({ mode: "keep" });

  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const [mediaMenu, setMediaMenu] = useState<{
    target: "avatar" | "banner";
    pos: SideMenuPosition;
  } | null>(null);

  const [previewMedia, setPreviewMedia] = useState<{
    title: string;
    url: string;
    isAvatar: boolean;
  } | null>(null);

  const [mediaPickerState, setMediaPickerState] = useState<{
    target: "avatar" | "banner";
    kind: MediaKindChoice;
  } | null>(
    initialMediaTarget ? { target: initialMediaTarget, kind: "image" } : null
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [unsavedAlertRequested, setUnsavedAlertRequested] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const draftsRef = useRef<{ avatar: MediaDraft; banner: MediaDraft }>({
    avatar: { mode: "keep" },
    banner: { mode: "keep" },
  });
  draftsRef.current = { avatar: avatarDraft, banner: bannerDraft };

  function revokeDraftUrl(draft: MediaDraft) {
    if (draft.mode === "set" && draft.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(draft.previewUrl);
    }
  }

  useEffect(() => {
    return () => {
      revokeDraftUrl(draftsRef.current.avatar);
      revokeDraftUrl(draftsRef.current.banner);
    };
  }, []);

  useEffect(() => {
    if (editingBio) {
      const scroller = scrollBodyRef.current;
      const savedScrollTop = scroller?.scrollTop ?? 0;
      const textarea = bioTextareaRef.current;
      textarea?.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (scroller) scroller.scrollTop = savedScrollTop;
      });
    }
  }, [editingBio]);

  const updateActiveMenuPosition = useCallback(() => {
    setMediaMenu((prev) => {
      if (!prev) return null;
      const anchor =
        prev.target === "banner" ? bannerBoxRef.current : avatarBoxRef.current;
      if (!anchor) return null;
      return {
        target: prev.target,
        pos: computeSideMenuPosition(anchor.getBoundingClientRect()),
      };
    });
  }, []);

  useEffect(() => {
    if (!mediaMenu) return;

    function handleResize() {
      updateActiveMenuPosition();
    }

    function handleScroll() {
      setMediaMenu(null);
    }

    window.addEventListener("resize", handleResize);
    const scroller = scrollBodyRef.current;
    scroller?.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("resize", handleResize);
      scroller?.removeEventListener("scroll", handleScroll);
    };
  }, [mediaMenu, updateActiveMenuPosition]);

  const displayedAvatarUrl = useMemo(() => {
    if (avatarDraft.mode === "set") return avatarDraft.previewUrl;
    if (avatarDraft.mode === "remove") return null;
    return user.avatarUrl ?? null;
  }, [avatarDraft, user.avatarUrl]);

  const displayedBannerUrl = useMemo(() => {
    if (bannerDraft.mode === "set") return bannerDraft.previewUrl;
    if (bannerDraft.mode === "remove") return null;
    return user.bannerUrl ?? null;
  }, [bannerDraft, user.bannerUrl]);

  const hasDirtyChanges = useMemo(() => {
    const bioChanged = bio !== initialBio;
    const colorChanged = bannerColor.trim() !== initialBannerColor.trim();
    const avatarChanged = avatarDraft.mode !== "keep";
    const bannerChanged = bannerDraft.mode !== "keep";
    return bioChanged || colorChanged || avatarChanged || bannerChanged;
  }, [
    bio,
    bannerColor,
    avatarDraft.mode,
    bannerDraft.mode,
    initialBio,
    initialBannerColor,
  ]);

  const showUnsavedBar = hasDirtyChanges;
  const showSaveShake = unsavedAlertRequested && hasDirtyChanges;

  function triggerSaveWarning() {
    setUnsavedAlertRequested(true);
    setShakeKey((prev) => prev + 1);
  }

  function closeBioEditorWithoutSaving() {
    setEditingBio(false);
  }

  function handleRequestClose() {
    if (saving) return;
    if (hasDirtyChanges) {
      triggerSaveWarning();
      return;
    }
    onClose();
  }

  function handleResetDrafts() {
    if (saving) return;
    revokeDraftUrl(avatarDraft);
    revokeDraftUrl(bannerDraft);
    setAvatarDraft({ mode: "keep" });
    setBannerDraft({ mode: "keep" });
    setBio(initialBio);
    setEditingBio(false);
    setBannerColor(initialBannerColor);
    setUnsavedAlertRequested(false);
    setError(null);
  }

  function preserveScrollAndFocus(
    textarea: HTMLTextAreaElement,
    selStart: number,
    selEnd: number,
    prevBodyScroll: number,
    prevTextareaScroll: number
  ) {
    const scroller = scrollBodyRef.current;
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(selStart, selEnd);
    textarea.scrollTop = prevTextareaScroll;
    if (scroller) scroller.scrollTop = prevBodyScroll;

    requestAnimationFrame(() => {
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(selStart, selEnd);
      textarea.scrollTop = prevTextareaScroll;
      if (scroller) scroller.scrollTop = prevBodyScroll;
    });
  }

  function wrapSelectionWithMarkers(openMarker: string, closeMarker: string) {
    const textarea = bioTextareaRef.current;
    const scroller = scrollBodyRef.current;
    const prevBodyScroll = scroller?.scrollTop ?? 0;

    if (!textarea) {
      setBio((prev) => `${prev}${openMarker}${closeMarker}`.slice(0, 200));
      return;
    }

    const prevTextareaScroll = textarea.scrollTop;
    const start = textarea.selectionStart ?? bio.length;
    const end = textarea.selectionEnd ?? bio.length;
    const selected = bio.slice(start, end);
    const wrapped = `${openMarker}${selected}${closeMarker}`;
    const nextValue = `${bio.slice(0, start)}${wrapped}${bio.slice(end)}`;

    if (nextValue.length > 200) return;

    setBio(nextValue);

    const nextStart = selected.length > 0 ? start : start + openMarker.length;
    const nextEnd =
      selected.length > 0 ? start + wrapped.length : start + openMarker.length;

    preserveScrollAndFocus(
      textarea,
      nextStart,
      nextEnd,
      prevBodyScroll,
      prevTextareaScroll
    );
  }

  function applyQuotePrefix() {
    const textarea = bioTextareaRef.current;
    const scroller = scrollBodyRef.current;
    const prevBodyScroll = scroller?.scrollTop ?? 0;

    if (!textarea) {
      setBio((prev) => `> ${prev}`.slice(0, 200));
      return;
    }

    const prevTextareaScroll = textarea.scrollTop;
    const start = textarea.selectionStart ?? bio.length;
    const lineStart = bio.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const linePrefix = bio.slice(lineStart, lineStart + 2);
    if (linePrefix === "> ") return;

    const nextValue = `${bio.slice(0, lineStart)}> ${bio.slice(lineStart)}`;
    if (nextValue.length > 200) return;

    setBio(nextValue);

    const nextPos = start + 2;
    preserveScrollAndFocus(
      textarea,
      nextPos,
      nextPos,
      prevBodyScroll,
      prevTextareaScroll
    );
  }

  function handleBioKeyDown(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      wrapSelectionWithMarkers("**", "**");
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      wrapSelectionWithMarkers("_", "_");
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
      e.preventDefault();
      wrapSelectionWithMarkers("<u>", "</u>");
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "x") {
      e.preventDefault();
      wrapSelectionWithMarkers("~~", "~~");
    }
  }

  function handleMediaSlotClick(target: "avatar" | "banner") {
    const anchor =
      target === "banner" ? bannerBoxRef.current : avatarBoxRef.current;

    setMediaMenu((prev) => {
      if (prev?.target === target) return null;
      if (!anchor) return null;
      return {
        target,
        pos: computeSideMenuPosition(anchor.getBoundingClientRect()),
      };
    });
  }

  function handleRemoveFromMenu(target: "avatar" | "banner") {
    setMediaMenu(null);
    if (target === "banner") {
      revokeDraftUrl(bannerDraft);
      setBannerDraft(initialBannerUrl ? { mode: "remove" } : { mode: "keep" });
    } else {
      revokeDraftUrl(avatarDraft);
      setAvatarDraft(initialAvatarUrl ? { mode: "remove" } : { mode: "keep" });
    }
  }

  useEffect(() => {
    if (mediaPickerState || previewMedia) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (editingBio) {
          closeBioEditorWithoutSaving();
          return;
        }
        if (mediaMenu) {
          setMediaMenu(null);
          return;
        }
        if (saving) return;
        if (hasDirtyChanges) {
          setUnsavedAlertRequested(true);
          setShakeKey((prev) => prev + 1);
          return;
        }
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  });

  async function applyMediaDraft(
    target: "avatar" | "banner",
    draft: MediaDraft
  ): Promise<void> {
    if (draft.mode === "keep") return;

    if (draft.mode === "remove") {
      const res = await fetch("/api/auth/profile/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: target }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          data.error ||
            `No se pudo eliminar el ${target === "avatar" ? "avatar" : "banner"}.`
        );
      }
      return;
    }

    const formData = new FormData();
    formData.append("type", target);
    formData.append("file", draft.file);

    const res = await fetch("/api/auth/profile/media", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        data.error ||
          `No se pudo guardar el ${target === "avatar" ? "avatar" : "banner"}.`
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);

    try {
      await applyMediaDraft("avatar", avatarDraft);
      await applyMediaDraft("banner", bannerDraft);

      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio: bio.trim() || null,
          bannerColor: bannerColor.trim() || null,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el perfil.");
        setSaving(false);
        return;
      }

      revokeDraftUrl(avatarDraft);
      revokeDraftUrl(bannerDraft);
      setEditingBio(false);
      setUnsavedAlertRequested(false);
      setSaving(false);
      router.refresh();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error de conexión al guardar el perfil."
      );
      setSaving(false);
    }
  }

  const initials = (user.username || user.email || "DL")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const validHexBanner = /^#[0-9a-fA-F]{6}$/.test(bannerColor.trim())
    ? bannerColor.trim()
    : "#7c3aed";

  const hasCurrentBanner = Boolean(displayedBannerUrl);
  const hasCurrentAvatar = Boolean(displayedAvatarUrl);

  return (
    <>
      <style>{`
        @keyframes profileSaveShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-4px); }
          40% { transform: translateX(4px); }
          60% { transform: translateX(-3px); }
          80% { transform: translateX(3px); }
        }
        .profile-save-shake {
          animation: profileSaveShake 0.34s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }
      `}</style>

      <div
        data-profile-submodal="true"
        role="dialog"
        aria-modal="true"
        aria-label="Perfil Principal"
        onClick={() => {
          if (editingBio) {
            closeBioEditorWithoutSaving();
          }
          if (mediaMenu) {
            setMediaMenu(null);
            return;
          }
          handleRequestClose();
        }}
        className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex w-full max-w-xl flex-col gap-3"
        >
          {/* Modal principal independiente */}
          <div
            onClick={() => {
              if (editingBio) {
                closeBioEditorWithoutSaving();
              }
              if (mediaMenu) setMediaMenu(null);
            }}
            className="flex max-h-[82vh] w-full flex-col overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div>
                <h2 className="text-base font-bold tracking-tight text-ink">
                  Perfil Principal
                </h2>
                <p className="text-xs text-muted">
                  Personaliza tu cartel, avatar, estado y biografía
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleRequestClose}
                onPointerEnter={() => setHoveredControl("modal-close")}
                onPointerLeave={() => setHoveredControl(null)}
                aria-label="Cerrar modal"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors ${
                  saving
                    ? "cursor-not-allowed opacity-45"
                    : hoveredControl === "modal-close"
                      ? "cursor-pointer bg-surface-hover text-ink"
                      : "cursor-pointer hover:bg-surface-hover hover:text-ink"
                }`}
              >
                ✕
              </button>
            </div>

            <form
              id="profile-edit-form"
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
          <div
            ref={scrollBodyRef}
            className="flex flex-1 flex-col overflow-y-auto"
          >
            <div className="space-y-4 p-5">
                {/* Tarjeta visual */}
                <div className="rounded-2xl border border-edge bg-app">
                  {/* Cartel / Banner */}
                  <div
                    ref={bannerBoxRef}
                    className="relative h-28 w-full rounded-t-2xl border-b border-edge"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMediaSlotClick("banner");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          handleMediaSlotClick("banner");
                        }
                      }}
                      onPointerEnter={() => setHoveredControl("banner-slot")}
                      onPointerLeave={() => setHoveredControl(null)}
                      aria-label={
                        hasCurrentBanner ? "Opciones de banner" : "Subir banner"
                      }
                      className="group relative h-full w-full cursor-pointer overflow-hidden rounded-t-2xl focus:outline-none"
                    >
                      <div
                        style={
                          !displayedBannerUrl && bannerColor
                            ? { backgroundColor: bannerColor }
                            : undefined
                        }
                        className={`h-full w-full transition-transform duration-200 ${
                          hoveredControl === "banner-slot" ? "scale-[1.01]" : ""
                        } ${
                          !displayedBannerUrl && !bannerColor
                            ? "bg-gradient-to-r from-accent/40 via-accent-soft to-surface"
                            : ""
                        }`}
                      >
                        {displayedBannerUrl && (
                          <img
                            src={displayedBannerUrl}
                            alt={`Cartel de ${user.username}`}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div
                        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/55 transition-opacity duration-200 ${
                          hoveredControl === "banner-slot"
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                        }`}
                      >
                        <svg
                          className="h-5 w-5 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          {hasCurrentBanner ? (
                            <>
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </>
                          ) : (
                            <>
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <polyline points="17 8 12 3 7 8" />
                              <line x1="12" y1="3" x2="12" y2="15" />
                            </>
                          )}
                        </svg>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                          {hasCurrentBanner ? "Opciones" : "Subir banner"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4">
                    <div className="-mt-12 flex items-end justify-between gap-3">
                      <div
                        ref={avatarBoxRef}
                        className="relative h-24 w-24 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMediaSlotClick("avatar");
                          }}
                          onPointerEnter={() => setHoveredControl("avatar-slot")}
                          onPointerLeave={() => setHoveredControl(null)}
                          aria-label={
                            hasCurrentAvatar ? "Opciones de avatar" : "Subir avatar"
                          }
                          className={`group relative h-24 w-24 cursor-pointer overflow-hidden rounded-full border-4 border-app bg-surface text-left transition-transform duration-150 focus:outline-none ${
                            hoveredControl === "avatar-slot" ? "scale-[1.03]" : ""
                          }`}
                        >
                          <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-accent-soft font-mono text-xl font-bold text-accent">
                            {displayedAvatarUrl ? (
                              <img
                                src={displayedAvatarUrl}
                                alt={user.username}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>{initials}</span>
                            )}
                          </div>

                          <div
                            className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-full bg-black/60 transition-opacity duration-200 ${
                              hoveredControl === "avatar-slot"
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                            }`}
                          >
                            <svg
                              className="h-4 w-4 text-white"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              {hasCurrentAvatar ? (
                                <>
                                  <path d="M12 20h9" />
                                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </>
                              ) : (
                                <>
                                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                  <polyline points="17 8 12 3 7 8" />
                                  <line x1="12" y1="3" x2="12" y2="15" />
                                </>
                              )}
                            </svg>
                            <span className="font-mono text-[9px] font-semibold uppercase tracking-wide text-white">
                              {hasCurrentAvatar ? "Opciones" : "Subir"}
                            </span>
                          </div>
                        </button>

                        <span
                          title={activeStatus.label}
                          style={{ backgroundColor: activeStatus.color }}
                          className="pointer-events-none bottom-1 right-1 z-10 h-5 w-5 rounded-full border-4 border-app shadow-sm absolute"
                        />
                      </div>

                      <div className="flex flex-col items-end gap-1 pt-12 text-right">
                        <span className="text-sm font-bold text-ink">
                          {user.username || user.email}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted">
                          <span
                            style={{ backgroundColor: activeStatus.color }}
                            className="h-2 w-2 rounded-full"
                          />
                          {activeStatus.label}
                        </span>
                      </div>
                    </div>

                    {/* Información editable con barra de formato */}
                    <div className="mt-4 space-y-3 border-t border-edge pt-3.5">
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!editingBio) setEditingBio(true);
                        }}
                        onPointerEnter={() => setHoveredControl("bio-box")}
                        onPointerLeave={() => setHoveredControl(null)}
                        className={`group relative rounded-xl transition-colors ${
                          editingBio
                            ? "py-0.5"
                            : hoveredControl === "bio-box"
                              ? "-mx-2 cursor-pointer bg-surface-hover/70 px-2 py-1.5"
                              : "-mx-2 cursor-pointer px-2 py-1.5 hover:bg-surface-hover/70"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            Información
                          </p>

                          {!editingBio ? (
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-medium text-muted transition-opacity ${
                                hoveredControl === "bio-box"
                                  ? "opacity-100"
                                  : "opacity-0 group-hover:opacity-100"
                              }`}
                            >
                              <svg
                                className="h-3 w-3"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                              </svg>
                              Editar
                            </span>
                          ) : (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 rounded-lg border border-edge bg-surface p-0.5"
                            >
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  wrapSelectionWithMarkers("**", "**")
                                }
                                title="Negrita (Ctrl+B)"
                                aria-label="Negrita"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs font-extrabold text-ink transition-colors hover:bg-surface-hover"
                              >
                                B
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => wrapSelectionWithMarkers("_", "_")}
                                title="Cursiva (Ctrl+I)"
                                aria-label="Cursiva"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-serif text-xs italic text-ink transition-colors hover:bg-surface-hover"
                              >
                                I
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  wrapSelectionWithMarkers("<u>", "</u>")
                                }
                                title="Subrayado (Ctrl+U)"
                                aria-label="Subrayado"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs underline text-ink transition-colors hover:bg-surface-hover"
                              >
                                U
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  wrapSelectionWithMarkers("~~", "~~")
                                }
                                title="Tachado (Ctrl+Shift+X)"
                                aria-label="Tachado"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs line-through text-ink transition-colors hover:bg-surface-hover"
                              >
                                S
                              </button>

                              <span className="mx-0.5 h-3.5 w-px bg-edge" />

                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={applyQuotePrefix}
                                title="Cita / Comillas"
                                aria-label="Cita o comillas"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-xs font-bold text-ink transition-colors hover:bg-surface-hover"
                              >
                                “”
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() =>
                                  wrapSelectionWithMarkers("`", "`")
                                }
                                title="Código"
                                aria-label="Código"
                                className="inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-[10px] font-semibold text-ink transition-colors hover:bg-surface-hover"
                              >
                                &lt;/&gt;
                              </button>

                              <span className="px-1.5 font-mono text-[10px] text-muted">
                                {bio.length}/200
                              </span>
                            </div>
                          )}
                        </div>

                        {!editingBio ? (
                          <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-ink/90">
                            {bio.trim() ? (
                              renderFormattedBio(bio)
                            ) : (
                              <span className="italic text-muted">
                                Pasa el cursor o haz clic para añadir
                                información...
                              </span>
                            )}
                          </p>
                        ) : (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1.5"
                          >
                            <textarea
                              ref={bioTextareaRef}
                              rows={3}
                              maxLength={200}
                              value={bio}
                              onChange={(e) => setBio(e.target.value)}
                              onKeyDown={handleBioKeyDown}
                              placeholder="Escribe tu información o selecciona texto para aplicar formato..."
                              className="w-full resize-none rounded-xl border border-accent bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                          Miembro desde
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-ink/90">
                          {memberSinceText}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Color de cartel minimalista */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge bg-app px-3.5 py-2.5">
                  <label
                    htmlFor="profile-cartel-color"
                    className="cursor-pointer text-xs font-semibold text-ink"
                  >
                    Color de cartel
                  </label>

                  <div className="flex items-center gap-2">
                    <div className="hidden sm:flex items-center gap-1.5 mr-1">
                      {CARTEL_MINIMAL_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setBannerColor(swatch)}
                          onPointerEnter={() =>
                            setHoveredControl(`swatch-${swatch}`)
                          }
                          onPointerLeave={() => setHoveredControl(null)}
                          aria-label={`Color ${swatch}`}
                          style={{ backgroundColor: swatch }}
                          className={`h-3.5 w-3.5 cursor-pointer rounded-full border transition-transform duration-150 ${
                            hoveredControl === `swatch-${swatch}`
                              ? "scale-115"
                              : "hover:scale-110"
                          } ${
                            bannerColor.toLowerCase() === swatch.toLowerCase()
                              ? "border-white ring-2 ring-accent"
                              : "border-edge"
                          }`}
                        />
                      ))}
                    </div>

                    <input
                      type="color"
                      aria-label="Selector de color de cartel"
                      value={validHexBanner}
                      onChange={(e) => setBannerColor(e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded-lg border border-edge bg-surface p-0.5 transition-transform duration-150 hover:scale-105"
                    />

                    <input
                      id="profile-cartel-color"
                      type="text"
                      placeholder="#7c3aed"
                      value={bannerColor}
                      onChange={(e) => setBannerColor(e.target.value)}
                      className="w-24 rounded-lg border border-edge bg-surface px-2.5 py-1 font-mono text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                    />

                    {bannerColor && (
                      <button
                        type="button"
                        onClick={() => setBannerColor("")}
                        className="cursor-pointer text-[11px] text-muted transition-colors hover:text-ink hover:underline"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
              </div>
              </div>
            </form>
          </div>

          {/* Barra flotante separada de cambios sin guardar */}
          {showUnsavedBar && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge bg-surface px-5 py-3 shadow-2xl">
              <span className="text-xs font-medium text-ink">
                ¡No olvides guardar tus cambios!
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResetDrafts}
                  onPointerEnter={() => setHoveredControl("draft-reset")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`rounded-xl border border-edge bg-app px-3.5 py-1.5 text-xs font-medium text-ink transition-colors ${
                    saving
                      ? "cursor-not-allowed opacity-45"
                      : hoveredControl === "draft-reset"
                        ? "cursor-pointer bg-surface-hover"
                        : "cursor-pointer hover:bg-surface-hover"
                  }`}
                >
                  Reiniciar
                </button>
                <button
                  key={shakeKey}
                  type="submit"
                  form="profile-edit-form"
                  disabled={saving}
                  onPointerEnter={() => setHoveredControl("draft-save")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`rounded-xl bg-accent px-4 py-1.5 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                    saving
                      ? "cursor-not-allowed opacity-45"
                      : hoveredControl === "draft-save"
                        ? "cursor-pointer bg-accent-hover shadow-sm"
                        : "cursor-pointer hover:bg-accent-hover"
                  } ${
                    showSaveShake
                      ? "profile-save-shake border-2 border-rose-500 ring-2 ring-rose-500/40"
                      : "border border-transparent"
                  }`}
                >
                  {saving ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Menú lateral unificado para Banner o Avatar (fuera de contenedores con overflow) */}
      {mediaMenu && (
        <div
          data-profile-submodal="true"
          role="menu"
          aria-label={
            mediaMenu.target === "banner"
              ? "Opciones de banner"
              : "Opciones de avatar"
          }
          onClick={(e) => e.stopPropagation()}
          style={{
            top: `${mediaMenu.pos.top}px`,
            left: `${mediaMenu.pos.left}px`,
            width: `${mediaMenu.pos.width}px`,
          }}
          className="fixed z-[75] rounded-xl border border-edge bg-surface p-1 shadow-2xl"
        >
          {mediaMenu.target === "banner" ? (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMediaMenu(null);
                  setMediaPickerState({ target: "banner", kind: "image" });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover"
              >
                <span>
                  {hasCurrentBanner ? "Editar Banner" : "Subir Banner"}
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMediaMenu(null);
                  setMediaPickerState({ target: "banner", kind: "gif" });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover"
              >
                <span>Subir Gif Banner</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!hasCurrentBanner}
                onClick={() => handleRemoveFromMenu("banner")}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 transition-all duration-150 hover:translate-x-0.5 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0"
              >
                <span>Eliminar Banner</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!displayedBannerUrl}
                onClick={() => {
                  if (!displayedBannerUrl) return;
                  setMediaMenu(null);
                  setPreviewMedia({
                    title: "Vista previa del banner",
                    url: displayedBannerUrl,
                    isAvatar: false,
                  });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0"
              >
                <span>Ver Vista Previa</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMediaMenu(null);
                  setMediaPickerState({ target: "avatar", kind: "image" });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover"
              >
                <span>
                  {hasCurrentAvatar ? "Editar Avatar" : "Subir Avatar"}
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMediaMenu(null);
                  setMediaPickerState({ target: "avatar", kind: "gif" });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover"
              >
                <span>Subir Gif Avatar</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!hasCurrentAvatar}
                onClick={() => handleRemoveFromMenu("avatar")}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 transition-all duration-150 hover:translate-x-0.5 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0"
              >
                <span>Eliminar Avatar</span>
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={!displayedAvatarUrl}
                onClick={() => {
                  if (!displayedAvatarUrl) return;
                  setMediaMenu(null);
                  setPreviewMedia({
                    title: "Vista previa del avatar",
                    url: displayedAvatarUrl,
                    isAvatar: true,
                  });
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-all duration-150 hover:translate-x-0.5 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-x-0"
              >
                <span>Ver Vista Previa</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Modal limpio para "Ver Vista Previa" */}
      {previewMedia && (
        <div
          data-profile-submodal="true"
          role="dialog"
          aria-modal="true"
          aria-label={previewMedia.title}
          onClick={() => setPreviewMedia(null)}
          className="fixed inset-0 z-[80] flex cursor-pointer items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg cursor-default overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-edge px-4 py-3">
              <h3 className="text-sm font-bold text-ink">
                {previewMedia.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                aria-label="Cerrar vista previa"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center justify-center bg-app p-6">
              {previewMedia.isAvatar ? (
                <img
                  src={previewMedia.url}
                  alt={previewMedia.title}
                  className="h-56 w-56 rounded-full border-4 border-edge object-cover shadow-lg"
                />
              ) : (
                <img
                  src={previewMedia.url}
                  alt={previewMedia.title}
                  className="max-h-72 w-full rounded-xl border border-edge object-cover shadow-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={mediaPickerState !== null}
        target={mediaPickerState?.target ?? "avatar"}
        preferredKind={mediaPickerState?.kind ?? null}
        currentUrl={
          (mediaPickerState?.target ?? "avatar") === "banner"
            ? displayedBannerUrl
            : displayedAvatarUrl
        }
        username={user.username}
        onClose={() => setMediaPickerState(null)}
        onApplyDraft={(nextFile) => {
          const activeTarget = mediaPickerState?.target ?? "avatar";
          if (activeTarget === "banner") {
            revokeDraftUrl(bannerDraft);
            if (!nextFile) {
              setBannerDraft(
                initialBannerUrl ? { mode: "remove" } : { mode: "keep" }
              );
            } else {
              setBannerDraft({
                mode: "set",
                file: nextFile,
                previewUrl: URL.createObjectURL(nextFile),
              });
            }
          } else {
            revokeDraftUrl(avatarDraft);
            if (!nextFile) {
              setAvatarDraft(
                initialAvatarUrl ? { mode: "remove" } : { mode: "keep" }
              );
            } else {
              setAvatarDraft({
                mode: "set",
                file: nextFile,
                previewUrl: URL.createObjectURL(nextFile),
              });
            }
          }
        }}
      />
    </>
  );
}

export function ProfileEditModal({
  open,
  user,
  initialMediaTarget = null,
  onClose,
}: {
  open: boolean;
  user: ExtendedUser;
  initialMediaTarget?: "avatar" | "banner" | null;
  onClose: () => void;
}) {
  if (!open) return null;

  const instanceKey = `${user.email}|${user.status}|${user.bio ?? ""}|${user.bannerColor ?? ""}|${user.avatarUrl ?? ""}|${user.bannerUrl ?? ""}|${String(user.createdAt ?? "")}|${initialMediaTarget ?? ""}`;

  return (
    <ProfileEditModalContent
      key={instanceKey}
      user={user}
      initialMediaTarget={initialMediaTarget}
      onClose={onClose}
    />
  );
}