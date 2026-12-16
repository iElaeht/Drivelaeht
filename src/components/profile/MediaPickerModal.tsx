"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from "react";

const ALLOWED_MIMES = new Set([
  "image/gif",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);

const ALLOWED_EXTENSIONS = [
  ".gif",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".svg",
];

const STATIC_IMAGE_ACCEPT =
  ".png,.jpg,.jpeg,.webp,.avif,.svg,image/png,image/jpeg,image/webp,image/avif,image/svg+xml";

const GIF_ONLY_ACCEPT = ".gif,image/gif";

const ALL_MEDIA_ACCEPT = `${GIF_ONLY_ACCEPT},${STATIC_IMAGE_ACCEPT}`;

const BLOCKED_VIDEO_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".webm",
  ".avi",
  ".mkv",
  ".m4v",
]);

const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12 MB
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function isGifFile(file: File | null): boolean {
  if (!file) return false;
  return (
    file.type.toLowerCase() === "image/gif" ||
    file.name.toLowerCase().endsWith(".gif")
  );
}

function isVideoFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  const dotIndex = lowerName.lastIndexOf(".");
  const ext = dotIndex >= 0 ? lowerName.slice(dotIndex) : "";
  return (
    file.type.toLowerCase().startsWith("video/") ||
    BLOCKED_VIDEO_EXTENSIONS.has(ext)
  );
}

function isAllowedImageFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  const validMime = ALLOWED_MIMES.has(mime);
  const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  return validMime || validExt;
}

function resolveOutputFormat(file: File): { mime: string; ext: string } {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (mime === "image/png" || name.endsWith(".png")) {
    return { mime: "image/png", ext: ".png" };
  }
  if (
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg")
  ) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  if (mime === "image/webp" || name.endsWith(".webp")) {
    return { mime: "image/webp", ext: ".webp" };
  }
  if (mime === "image/avif" || name.endsWith(".avif")) {
    return { mime: "image/avif", ext: ".avif" };
  }

  return { mime: "image/webp", ext: ".webp" };
}

function MediaPickerModalContent({
  target,
  preferredKind = null,
  currentUrl,
  username,
  onClose,
  onApplyDraft,
}: {
  target: "avatar" | "banner";
  preferredKind?: "image" | "gif" | null;
  currentUrl?: string | null;
  username: string;
  onClose: () => void;
  onApplyDraft: (file: File | null) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoOpenedRef = useRef<boolean>(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const sourceUrlRef = useRef<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 1,
    h: 1,
  });

  const [zoom, setZoom] = useState<number>(MIN_ZOOM);
  const [offset, setOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [dragging, setDragging] = useState<boolean>(false);
  const [keepGifAnimated, setKeepGifAnimated] = useState<boolean>(true);

  const [hoveredAction, setHoveredAction] = useState<
    "cancel" | "apply" | "remove" | "reset" | "change" | "close" | null
  >(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  sourceUrlRef.current = sourceUrl;

  const targetLabel = target === "avatar" ? "avatar" : "banner";
  const acceptAttr =
    preferredKind === "gif"
      ? GIF_ONLY_ACCEPT
      : preferredKind === "image"
        ? STATIC_IMAGE_ACCEPT
        : ALL_MEDIA_ACCEPT;

  const stageWidth = 300;
  const stageHeight = target === "avatar" ? 300 : 280;
  const cropWidth = target === "avatar" ? 228 : 284;
  const cropHeight = target === "avatar" ? 228 : 86;

  function revokeBlobUrl(url: string | null) {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }

  useEffect(() => {
    return () => {
      revokeBlobUrl(sourceUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (!preferredKind || autoOpenedRef.current || sourceUrl) return;
    autoOpenedRef.current = true;
    const timer = window.setTimeout(() => {
      fileInputRef.current?.click();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [preferredKind, sourceUrl]);

  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, submitting]);

  const selectedIsGif = isGifFile(selectedFile);
  const preserveOriginalGif = Boolean(selectedIsGif && keepGifAnimated);

  const cancelDisabled = submitting;
  const applyDisabled = !selectedFile || submitting;
  const removeDisabled = submitting;
  const resetDisabled = submitting;
  const changeDisabled = submitting;

  const baseScale = Math.max(
    cropWidth / Math.max(1, naturalSize.w),
    cropHeight / Math.max(1, naturalSize.h)
  );
  const effectiveScale = baseScale * zoom;
  const renderedWidth = naturalSize.w * effectiveScale;
  const renderedHeight = naturalSize.h * effectiveScale;

  function clampOffset(nextX: number, nextY: number, z = zoom) {
    const scale = baseScale * z;
    const rw = naturalSize.w * scale;
    const rh = naturalSize.h * scale;
    const maxX = Math.max(0, (rw - cropWidth) / 2);
    const maxY = Math.max(0, (rh - cropHeight) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (isVideoFile(file)) {
      e.target.value = "";
      setError(
        "No se permiten videos (MP4, WebM, MOV). Usa un GIF animado o imagen permitida (PNG, JPG, WebP, AVIF)."
      );
      return;
    }

    if (preferredKind === "gif" && !isGifFile(file)) {
      e.target.value = "";
      setError("Selecciona un archivo GIF animado (.gif) válido.");
      return;
    }

    if (!isAllowedImageFile(file)) {
      e.target.value = "";
      setError("Formato no permitido. Usa GIF, PNG, JPG, JPEG, WebP o AVIF.");
      return;
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      e.target.value = "";
      setError("El archivo debe pesar entre 1 byte y 12 MB.");
      return;
    }

    revokeBlobUrl(sourceUrl);
    const blobUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setSourceUrl(blobUrl);
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
    setKeepGifAnimated(true);
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!sourceUrl || submitting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    };
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const rawX = e.clientX - dragStartRef.current.x;
    const rawY = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(rawX, rawY));
  }

  function handlePointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  }

  function handleZoomChange(nextZoom: number) {
    const safeZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
    setZoom(safeZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, safeZoom));
  }

  function handleResetCrop() {
    setZoom(MIN_ZOOM);
    setOffset({ x: 0, y: 0 });
  }

  async function buildOutputFile(): Promise<File | null> {
    if (!selectedFile) return null;

    if (preserveOriginalGif) {
      return selectedFile;
    }

    const img = imgRef.current;
    if (!img) return selectedFile;

    const outWidth = target === "avatar" ? 512 : 1200;
    const outHeight = target === "avatar" ? 512 : 360;

    const canvas = document.createElement("canvas");
    canvas.width = outWidth;
    canvas.height = outHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return selectedFile;

    const ratio = outWidth / cropWidth;
    const drawW = renderedWidth * ratio;
    const drawH = renderedHeight * ratio;
    const drawX = (outWidth - drawW) / 2 + offset.x * ratio;
    const drawY = (outHeight - drawH) / 2 + offset.y * ratio;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const { mime: outputMime, ext: outputExt } = resolveOutputFormat(selectedFile);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, 0.92)
    );

    if (!blob) return selectedFile;

    const baseName =
      selectedFile.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") ||
      target;

    return new File([blob], `${baseName}-cropped${outputExt}`, {
      type: outputMime,
    });
  }

  function handleApply() {
    if (applyDisabled || !selectedFile) return;
    setSubmitting(true);
    setError(null);

    void (async () => {
      try {
        const stagedFile = await buildOutputFile();
        onApplyDraft(stagedFile ?? selectedFile);
        setSubmitting(false);
        onClose();
      } catch {
        setError("No se pudo preparar la imagen.");
        setSubmitting(false);
      }
    })();
  }

  function handleRemoveExisting() {
    if (removeDisabled) return;
    onApplyDraft(null);
    onClose();
  }

  const modalTitle = sourceUrl
    ? preferredKind === "gif"
      ? `Editar GIF de ${targetLabel}`
      : `Editar ${targetLabel}`
    : preferredKind === "gif"
      ? `Subir GIF de ${targetLabel}`
      : `Seleccionar ${targetLabel}`;

  const topDimHeight = Math.max(0, (stageHeight - cropHeight) / 2);

  return (
    <div
      data-profile-submodal="true"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-edge bg-surface text-ink shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-edge px-5 py-4">
          <h2 className="text-base font-bold tracking-tight text-ink">
            {modalTitle}
          </h2>
          <button
            type="button"
            disabled={cancelDisabled}
            onClick={onClose}
            onPointerEnter={() => setHoveredAction("close")}
            onPointerLeave={() => setHoveredAction(null)}
            aria-label="Cerrar"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors ${
              cancelDisabled
                ? "cursor-not-allowed opacity-45"
                : hoveredAction === "close"
                  ? "cursor-pointer bg-surface-hover text-ink"
                  : "cursor-pointer hover:bg-surface-hover hover:text-ink"
            }`}
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!sourceUrl ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-edge bg-app p-5 text-center transition-colors hover:border-accent hover:bg-surface-hover ${
                  submitting ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                }`}
              >
                <svg
                  className="h-6 w-6 text-accent"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
                <span className="text-xs font-semibold text-ink">
                  {preferredKind === "gif" ? "Subir archivo GIF" : "Subir imagen"}
                </span>
                <span className="text-[10px] text-muted">
                  {preferredKind === "gif"
                    ? "Solo .GIF animado · Máx. 12 MB"
                    : "PNG, JPG, WebP, AVIF, GIF · Máx. 12 MB"}
                </span>
              </button>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-edge bg-app p-4">
                {target === "avatar" ? (
                  <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-edge bg-accent-soft flex items-center justify-center font-mono text-lg font-bold text-accent">
                    {currentUrl ? (
                      <img
                        src={currentUrl}
                        alt={`Avatar de ${username}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {(username || "DL").trim().slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="h-20 w-full overflow-hidden rounded-xl border border-edge bg-accent-soft flex items-center justify-center text-xs text-muted">
                    {currentUrl ? (
                      <img
                        src={currentUrl}
                        alt={`Banner de ${username}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>Sin imagen de banner</span>
                    )}
                  </div>
                )}
                <span className="mt-2 font-mono text-[10px] text-muted">
                  Vista actual
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  style={{ width: stageWidth, height: stageHeight }}
                  className={`relative overflow-hidden rounded-xl bg-black/90 select-none touch-none ${
                    submitting
                      ? "cursor-not-allowed"
                      : dragging
                        ? "cursor-grabbing"
                        : "cursor-grab"
                  }`}
                >
                  <img
                    ref={imgRef}
                    src={sourceUrl}
                    alt="Vista previa de edición"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      setNaturalSize({
                        w: img.naturalWidth || 1,
                        h: img.naturalHeight || 1,
                      });
                    }}
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "50%",
                      width: `${renderedWidth}px`,
                      height: `${renderedHeight}px`,
                      maxWidth: "none",
                      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                    }}
                  />

                  {target === "banner" && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col">
                      <div
                        style={{ height: `${topDimHeight}px` }}
                        className="w-full bg-black/65"
                      />
                      <div
                        style={{ height: `${cropHeight}px` }}
                        className="w-full border-y-2 border-white/95"
                      />
                      <div className="flex-1 w-full bg-black/65" />
                    </div>
                  )}

                  {target === "avatar" && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div
                        style={{ width: cropWidth, height: cropHeight }}
                        className="rounded-full border-2 border-white/95 shadow-[0_0_0_9999px_rgba(0,0,0,0.65)]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 px-1">
                <svg
                  className="h-4 w-4 shrink-0 text-muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>

                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.02}
                  disabled={submitting}
                  value={zoom}
                  aria-label="Zoom"
                  onChange={(e) => handleZoomChange(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-edge accent-accent disabled:cursor-not-allowed disabled:opacity-45"
                />

                <svg
                  className="h-5 w-5 shrink-0 text-muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
              </div>

              {selectedIsGif && (
                <div className="flex items-center justify-between rounded-xl border border-edge bg-app px-3.5 py-2.5">
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-semibold text-ink">
                      Animación GIF
                    </p>
                    <p className="text-[11px] text-muted">
                      {preserveOriginalGif
                        ? "Conserva animación original (.gif)"
                        : "Exporta recorte estático"}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={keepGifAnimated}
                    disabled={submitting}
                    onClick={() => setKeepGifAnimated((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors duration-200 ${
                      submitting ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                    } ${keepGifAnimated ? "bg-accent" : "bg-surface-hover"}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                        keepGifAnimated ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between px-1 text-xs">
                <button
                  type="button"
                  disabled={resetDisabled}
                  onClick={handleResetCrop}
                  onPointerEnter={() => setHoveredAction("reset")}
                  onPointerLeave={() => setHoveredAction(null)}
                  className={`font-medium transition-colors ${
                    resetDisabled
                      ? "cursor-not-allowed text-muted opacity-45"
                      : hoveredAction === "reset"
                        ? "cursor-pointer text-ink underline"
                        : "cursor-pointer text-muted hover:text-ink"
                  }`}
                >
                  Reiniciar
                </button>
                <button
                  type="button"
                  disabled={changeDisabled}
                  onClick={() => fileInputRef.current?.click()}
                  onPointerEnter={() => setHoveredAction("change")}
                  onPointerLeave={() => setHoveredAction(null)}
                  className={`font-medium transition-colors ${
                    changeDisabled
                      ? "cursor-not-allowed text-muted opacity-45"
                      : hoveredAction === "change"
                        ? "cursor-pointer text-accent underline"
                        : "cursor-pointer text-accent hover:underline"
                  }`}
                >
                  Cambiar archivo
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept={acceptAttr}
            onChange={handleFileSelect}
            className="hidden"
          />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {currentUrl && !sourceUrl ? (
              <button
                type="button"
                onClick={handleRemoveExisting}
                disabled={removeDisabled}
                onPointerEnter={() => setHoveredAction("remove")}
                onPointerLeave={() => setHoveredAction(null)}
                className={`rounded-xl border border-edge bg-app px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 transition-colors ${
                  removeDisabled
                    ? "cursor-not-allowed opacity-45"
                    : hoveredAction === "remove"
                      ? "cursor-pointer border-rose-500/40 bg-rose-500/15"
                      : "cursor-pointer hover:bg-rose-500/10"
                }`}
              >
                Eliminar {targetLabel}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cancelDisabled}
                onClick={onClose}
                onPointerEnter={() => setHoveredAction("cancel")}
                onPointerLeave={() => setHoveredAction(null)}
                className={`rounded-xl border border-edge bg-app px-3.5 py-2 text-xs font-medium text-ink transition-colors ${
                  cancelDisabled
                    ? "cursor-not-allowed opacity-45"
                    : hoveredAction === "cancel"
                      ? "cursor-pointer border-accent/50 bg-surface-hover"
                      : "cursor-pointer hover:bg-surface-hover"
                }`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={applyDisabled}
                onPointerEnter={() => setHoveredAction("apply")}
                onPointerLeave={() => setHoveredAction(null)}
                className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-colors ${
                  applyDisabled
                    ? "cursor-not-allowed opacity-45"
                    : hoveredAction === "apply"
                      ? "cursor-pointer bg-accent-hover ring-2 ring-accent/35"
                      : "cursor-pointer hover:bg-accent-hover"
                }`}
              >
                {submitting ? "Aplicando..." : "Aplicar"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MediaPickerModal({
  open,
  target,
  preferredKind = null,
  currentUrl,
  username,
  onClose,
  onApplyDraft,
}: {
  open: boolean;
  target: "avatar" | "banner";
  preferredKind?: "image" | "gif" | null;
  currentUrl?: string | null;
  username: string;
  onClose: () => void;
  onApplyDraft: (file: File | null) => void;
}) {
  if (!open) return null;

  return (
    <MediaPickerModalContent
      key={`${target}|${preferredKind ?? "all"}|${currentUrl ?? ""}`}
      target={target}
      preferredKind={preferredKind}
      currentUrl={currentUrl}
      username={username}
      onClose={onClose}
      onApplyDraft={onApplyDraft}
    />
  );
}