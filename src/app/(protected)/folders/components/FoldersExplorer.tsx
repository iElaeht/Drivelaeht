"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatStorageSize } from "@/lib/format";
import {
  ToastAlert,
  type ToastData,
  type ToastVariant,
} from "@/components/ui/ToastAlert";
import { UploadConfirmModal } from "../files/UploadConfirmModal";
import { FileEditModal } from "../files/FileEditModal";
import { FoldersSection, type ExplorerViewMode } from "../folders/FoldersSection";
import { FILES_PER_PAGE, FilesSection } from "../files/FilesSection";
import type { FileSortDirection, FileSortField } from "../files/FilesFiltersBar";

export interface ExplorerFolder {
  id: string;
  name: string;
  parentId?: string | null;
  createdAt?: string;
}

export interface ExplorerFile {
  id: string;
  filename: string;
  size: number;
  mimeType: string;
  folderId?: string | null;
  deletedAt?: string | null;
  isStarred?: boolean;
  createdAt?: string;
}

function normalizeComparableFilename(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]/g, "_").toUpperCase();
}

export function FoldersExplorer({
  initialFolders,
  initialFiles,
}: {
  initialFolders: ExplorerFolder[];
  initialFiles: ExplorerFile[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [folders, setFolders] = useState<ExplorerFolder[]>(
    Array.isArray(initialFolders) ? initialFolders : []
  );
  const [files, setFiles] = useState<ExplorerFile[]>(
    Array.isArray(initialFiles) ? initialFiles : []
  );
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<(string | null)[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  // Filtros y ordenamiento exclusivos de archivos (cuando estamos dentro de una carpeta)
  const [fileSearchQuery, setFileSearchQuery] = useState<string>("");
  const [fileSortBy, setFileSortBy] = useState<FileSortField>("date");
  const [fileSortDirection, setFileSortDirection] =
    useState<FileSortDirection>("desc");

  // Vistas independientes: grid y vertical
  const [foldersViewMode, setFoldersViewMode] =
    useState<ExplorerViewMode>("grid");
  const [filesViewMode, setFilesViewMode] =
    useState<ExplorerViewMode>("vertical");

  // Paginación exclusiva para archivos (hasta 16 por página)
  const [filesPage, setFilesPage] = useState<number>(1);

  // Subida con confirmación previa
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [uploadingFile, setUploadingFile] = useState<boolean>(false);

  // Crear carpeta
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>("");
  const [creatingFolder, setCreatingFolder] = useState<boolean>(false);

  // Renombrar carpeta
  const [editingFolder, setEditingFolder] = useState<ExplorerFolder | null>(
    null
  );
  const [editFolderName, setEditFolderName] = useState<string>("");
  const [savingFolderEdit, setSavingFolderEdit] = useState<boolean>(false);

  // Editar archivo (modal separado)
  const [editingFile, setEditingFile] = useState<ExplorerFile | null>(null);
  const [savingFileEdit, setSavingFileEdit] = useState<boolean>(false);

  // Visor rápido de imagen
  const [previewFile, setPreviewFile] = useState<ExplorerFile | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);

  const isInsideFolder = Boolean(currentFolderId);

  const showToast = useCallback(
    ({
      variant = "info",
      title,
      message,
      durationMs = 10000,
    }: {
      variant?: ToastVariant;
      title?: string;
      message: string;
      durationMs?: number;
    }) => {
      setToast({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        variant,
        title,
        message,
        durationMs,
      });
    },
    []
  );

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const folderMap = useMemo(() => {
    const map = new Map<string, ExplorerFolder>();
    for (const folder of folders) {
      if (folder?.id) {
        map.set(folder.id, folder);
      }
    }
    return map;
  }, [folders]);

  const breadcrumbs = useMemo(() => {
    const chain: ExplorerFolder[] = [];
    let cursorId = currentFolderId;
    const seen = new Set<string>();

    while (cursorId && folderMap.has(cursorId) && !seen.has(cursorId)) {
      seen.add(cursorId);
      const node = folderMap.get(cursorId)!;
      chain.unshift(node);
      cursorId = node.parentId ?? null;
    }

    return chain;
  }, [currentFolderId, folderMap]);

  const targetFolderLabel = useMemo(() => {
    if (breadcrumbs.length === 0) return "Home (Raíz)";
    return `Home / ${breadcrumbs.map((b) => b.name).join(" / ")}`;
  }, [breadcrumbs]);

  const visibleFolders = useMemo(() => {
    return folders.filter(
      (folder) => (folder.parentId ?? null) === currentFolderId
    );
  }, [folders, currentFolderId]);

  const filteredAndSortedFiles = useMemo(() => {
    if (!currentFolderId) return [];

    const q = fileSearchQuery.trim().toLowerCase();

    const matched = files.filter((file) => {
      if (!file || file.deletedAt) return false;
      const matchesFolder = (file.folderId ?? null) === currentFolderId;
      const matchesQuery = q
        ? (file.filename || "").toLowerCase().includes(q)
        : true;
      return matchesFolder && matchesQuery;
    });

    const factor = fileSortDirection === "asc" ? 1 : -1;

    return [...matched].sort((a, b) => {
      const nameA = a.filename || "";
      const nameB = b.filename || "";

      if (fileSortBy === "name") {
        return (
          nameA.localeCompare(nameB, "es", {
            sensitivity: "base",
            numeric: true,
          }) * factor
        );
      }

      const timeA = a.createdAt ? Date.parse(a.createdAt) : 0;
      const timeB = b.createdAt ? Date.parse(b.createdAt) : 0;
      const safeA = Number.isFinite(timeA) ? timeA : 0;
      const safeB = Number.isFinite(timeB) ? timeB : 0;

      if (safeA === safeB) {
        return nameA.localeCompare(nameB, "es", { sensitivity: "base" });
      }
      return (safeA - safeB) * factor;
    });
  }, [files, currentFolderId, fileSearchQuery, fileSortBy, fileSortDirection]);

  const totalFilePages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredAndSortedFiles.length / FILES_PER_PAGE));
  }, [filteredAndSortedFiles.length]);

  const safeFilesPage = Math.min(filesPage, totalFilePages);

  const paginatedFiles = useMemo(() => {
    const start = (safeFilesPage - 1) * FILES_PER_PAGE;
    return filteredAndSortedFiles.slice(start, start + FILES_PER_PAGE);
  }, [filteredAndSortedFiles, safeFilesPage]);

  function navigateToFolder(targetFolderId: string | null) {
    if (targetFolderId === currentFolderId) return;
    setHistoryStack((prev) => [...prev, currentFolderId]);
    setCurrentFolderId(targetFolderId);
    setSelectedFolderId(null);
    setSelectedFileId(null);
    setFileSearchQuery("");
    setFilesPage(1);
  }

  function handleBackNavigation() {
    if (historyStack.length > 0) {
      const nextStack = [...historyStack];
      const previousId = nextStack.pop() ?? null;
      setHistoryStack(nextStack);
      setCurrentFolderId(previousId);
      setSelectedFolderId(null);
      setSelectedFileId(null);
      setFileSearchQuery("");
      setFilesPage(1);
      return;
    }

    if (currentFolderId !== null) {
      const current = folderMap.get(currentFolderId);
      setCurrentFolderId(current?.parentId ?? null);
      setSelectedFolderId(null);
      setSelectedFileId(null);
      setFileSearchQuery("");
      setFilesPage(1);
    }
  }

  function collectDescendantFolderIds(rootFolderId: string): Set<string> {
    const ids = new Set<string>([rootFolderId]);
    let added = true;

    while (added) {
      added = false;
      for (const f of folders) {
        if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
          ids.add(f.id);
          added = true;
        }
      }
    }

    return ids;
  }

  function handleTriggerUpload() {
    if (!currentFolderId || uploadingFile) return;
    fileInputRef.current?.click();
  }

  function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!picked) return;

    if (!currentFolderId) {
      showToast({
        variant: "warning",
        title: "Selecciona una carpeta",
        message: "Entra en una carpeta antes de subir archivos.",
      });
      return;
    }

    setPendingUploadFile(picked);
    setConfirmModalOpen(true);
  }

  async function handleConfirmUpload({
    file,
    filename,
  }: {
    file: File;
    filename: string;
  }) {
    if (!currentFolderId) {
      setConfirmModalOpen(false);
      setPendingUploadFile(null);
      showToast({
        variant: "warning",
        title: "Carpeta requerida",
        message: "No se puede subir un archivo directamente en Home.",
      });
      return;
    }

    if (uploadingFile) return;

    const normalizedCandidate = normalizeComparableFilename(filename);
    const hasLocalDuplicate = files.some(
      (item) =>
        !item.deletedAt &&
        (item.folderId ?? null) === currentFolderId &&
        normalizeComparableFilename(item.filename) === normalizedCandidate
    );

    if (hasLocalDuplicate) {
      setConfirmModalOpen(false);
      setPendingUploadFile(null);
      showToast({
        variant: "warning",
        title: "Archivo duplicado",
        message: `Ya existe un archivo con el nombre "${filename}" en esta carpeta.`,
      });
      return;
    }

    setUploadingFile(true);

    try {
      const namedFile =
        filename === file.name
          ? file
          : new File([file], filename, {
              type: file.type,
              lastModified: file.lastModified,
            });

      const formData = new FormData();
      formData.append("file", namedFile);
      formData.append("folderId", currentFolderId);

      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => ({}))) as {
        file?: ExplorerFile;
        error?: string;
      };

      if (!res.ok || !data.file) {
        const msg = data.error || `No se pudo subir "${filename}".`;
        const isDuplicateError =
          res.status === 409 || msg.toLowerCase().includes("ya existe");

        setConfirmModalOpen(false);
        setPendingUploadFile(null);
        showToast({
          variant: isDuplicateError ? "warning" : "error",
          title: isDuplicateError ? "Archivo duplicado" : "Error al subir",
          message: msg,
        });
        return;
      }

      setFiles((prev) => [data.file!, ...prev]);
      setConfirmModalOpen(false);
      setPendingUploadFile(null);
      setFilesPage(1);
      router.refresh();
      showToast({
        variant: "success",
        title: "Archivo subido",
        message: `"${data.file.filename}" se guardó correctamente.`,
      });
    } catch {
      setConfirmModalOpen(false);
      setPendingUploadFile(null);
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo conectar con el servidor al subir el archivo.",
      });
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed || creatingFolder) return;

    setCreatingFolder(true);

    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          parentId: currentFolderId,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        folder?: ExplorerFolder;
        error?: string;
      };

      if (!res.ok) {
        showToast({
          variant: res.status === 409 ? "warning" : "error",
          title: "No se pudo crear la carpeta",
          message: data.error || "Verifica el nombre de la carpeta.",
        });
        return;
      }

      if (data.folder) {
        setFolders((prev) => [data.folder!, ...prev]);
      }

      setNewFolderName("");
      setCreateModalOpen(false);
      router.refresh();
      showToast({
        variant: "success",
        title: "Carpeta creada",
        message: `La carpeta "${data.folder?.name ?? trimmed}" ya está disponible.`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo crear la carpeta por un problema de conexión.",
      });
    } finally {
      setCreatingFolder(false);
    }
  }

  function openRenameFolderModal(folder: ExplorerFolder) {
    setEditingFolder(folder);
    setEditFolderName(folder.name);
  }

  async function handleRenameFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!editingFolder || savingFolderEdit) return;
    const trimmed = editFolderName.trim();
    if (!trimmed) return;

    setSavingFolderEdit(true);
    const targetId = editingFolder.id;

    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(targetId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        folder?: ExplorerFolder;
        error?: string;
      };

      if (!res.ok) {
        showToast({
          variant: res.status === 409 ? "warning" : "error",
          title: "No se pudo renombrar",
          message: data.error || "No se pudo editar la carpeta.",
        });
        return;
      }

      const nextName = data.folder?.name ?? trimmed;
      setFolders((prev) =>
        prev.map((item) =>
          item.id === targetId ? { ...item, name: nextName } : item
        )
      );

      setEditingFolder(null);
      setEditFolderName("");
      router.refresh();
      showToast({
        variant: "success",
        title: "Carpeta actualizada",
        message: `Ahora se llama "${nextName}".`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo guardar el cambio de nombre de la carpeta.",
      });
    } finally {
      setSavingFolderEdit(false);
    }
  }

  async function handleDeleteFolder(folder: ExplorerFolder) {
    if (busyId === folder.id) return;

    setBusyId(folder.id);

    try {
      const res = await fetch(
        `/api/folders/${encodeURIComponent(folder.id)}?permanent=true`,
        { method: "DELETE" }
      );

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast({
          variant: "error",
          title: "Error al eliminar carpeta",
          message: data.error || "No se pudo eliminar la carpeta.",
        });
        return;
      }

      const idsToDelete = collectDescendantFolderIds(folder.id);
      setFolders((prev) => prev.filter((item) => !idsToDelete.has(item.id)));
      setFiles((prev) =>
        prev.filter((file) => !file.folderId || !idsToDelete.has(file.folderId))
      );

      if (currentFolderId && idsToDelete.has(currentFolderId)) {
        setCurrentFolderId(folder.parentId ?? null);
        setFilesPage(1);
      }
      if (selectedFolderId && idsToDelete.has(selectedFolderId)) {
        setSelectedFolderId(null);
      }

      router.refresh();
      showToast({
        variant: "info",
        title: "Carpeta eliminada",
        message: `Se eliminó "${folder.name}" y su contenido del storage.`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo eliminar la carpeta por un error de conexión.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmFileEdit({
    fileId,
    filename,
  }: {
    fileId: string;
    filename: string;
  }) {
    if (savingFileEdit) return;

    setSavingFileEdit(true);

    try {
      const res = await fetch(`/api/files/${encodeURIComponent(fileId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        file?: ExplorerFile;
        error?: string;
      };

      if (!res.ok) {
        const msg = data.error || "No se pudo editar el archivo.";
        const isDuplicate =
          res.status === 409 || msg.toLowerCase().includes("ya existe");
        showToast({
          variant: isDuplicate ? "warning" : "error",
          title: isDuplicate ? "Nombre duplicado" : "Error al editar",
          message: msg,
        });
        return;
      }

      const updatedName = data.file?.filename ?? filename;
      setFiles((prev) =>
        prev.map((item) =>
          item.id === fileId ? { ...item, filename: updatedName } : item
        )
      );

      setEditingFile(null);
      router.refresh();
      showToast({
        variant: "success",
        title: "Nombre actualizado",
        message: `El archivo ahora se muestra como "${updatedName}".`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo guardar el nuevo nombre del archivo.",
      });
    } finally {
      setSavingFileEdit(false);
    }
  }

  async function handleDeleteFile(file: ExplorerFile) {
    if (busyId === file.id) return;

    setBusyId(file.id);

    try {
      const res = await fetch(
        `/api/files/${encodeURIComponent(file.id)}?permanent=true`,
        { method: "DELETE" }
      );

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast({
          variant: "error",
          title: "Error al eliminar archivo",
          message: data.error || "No se pudo eliminar el archivo.",
        });
        return;
      }

      setFiles((prev) => prev.filter((item) => item.id !== file.id));
      if (selectedFileId === file.id) {
        setSelectedFileId(null);
      }
      if (previewFile?.id === file.id) {
        setPreviewFile(null);
      }

      router.refresh();
      showToast({
        variant: "info",
        title: "Archivo eliminado",
        message: `"${file.filename}" fue eliminado del storage.`,
      });
    } catch {
      showToast({
        variant: "error",
        title: "Error de red",
        message: "No se pudo eliminar el archivo por un error de conexión.",
      });
    } finally {
      setBusyId(null);
    }
  }

  const canGoBack = historyStack.length > 0 || currentFolderId !== null;
  const hasSearchQuery = Boolean(fileSearchQuery.trim());
  const createSubmitDisabled = creatingFolder || !newFolderName.trim();
  const editFolderSubmitDisabled = savingFolderEdit || !editFolderName.trim();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFilePicked}
        className="hidden"
      />

      {/* Encabezado */}
      <div className="flex flex-col gap-4 border-b border-edge pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Explorador de carpetas
          </p>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Carpetas y Archivos
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            {isInsideFolder
              ? "Administra los archivos y subcarpetas de esta ubicación."
              : "Entra en una carpeta para gestionar y subir archivos."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setNewFolderName("");
              setCreateModalOpen(true);
            }}
            onPointerEnter={() => setHoveredControl("new-folder")}
            onPointerLeave={() => setHoveredControl(null)}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-fg transition-all duration-150 ${
              hoveredControl === "new-folder"
                ? "-translate-y-0.5 bg-accent-hover shadow-md shadow-accent/20"
                : "hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-md hover:shadow-accent/20"
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
            <span>Nueva carpeta</span>
          </button>
        </div>
      </div>

      {/* Barra de navegación de carpetas */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-edge bg-surface/70 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleBackNavigation}
            disabled={!canGoBack}
            onPointerEnter={() => setHoveredControl("back-nav")}
            onPointerLeave={() => setHoveredControl(null)}
            title="Atrás"
            aria-label="Atrás"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-edge bg-app text-xs text-ink transition-all duration-150 ${
              !canGoBack
                ? "cursor-not-allowed opacity-35"
                : hoveredControl === "back-nav"
                  ? "-translate-y-0.5 cursor-pointer border-accent/40 bg-surface-hover"
                  : "cursor-pointer hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface-hover"
            }`}
          >
            ←
          </button>

          <nav
            aria-label="Ruta actual"
            className="flex flex-wrap items-center gap-1 text-xs min-w-0"
          >
            <button
              type="button"
              onClick={() => navigateToFolder(null)}
              onPointerEnter={() => setHoveredControl("crumb-home")}
              onPointerLeave={() => setHoveredControl(null)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium transition-all duration-150 ${
                currentFolderId === null
                  ? "bg-accent-soft text-accent font-semibold"
                  : hoveredControl === "crumb-home"
                    ? "bg-surface-hover text-ink"
                    : "text-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              Home
            </button>

            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              const isHovered = hoveredControl === `crumb-${crumb.id}`;
              return (
                <div key={crumb.id} className="flex items-center gap-1 min-w-0">
                  <span className="cursor-default select-none text-muted">
                    /
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateToFolder(crumb.id)}
                    onPointerEnter={() => setHoveredControl(`crumb-${crumb.id}`)}
                    onPointerLeave={() => setHoveredControl(null)}
                    className={`max-w-[150px] cursor-pointer truncate rounded-lg px-2.5 py-1 font-medium transition-all duration-150 ${
                      isLast
                        ? "bg-accent-soft text-accent font-semibold"
                        : isHovered
                          ? "bg-surface-hover text-ink"
                          : "text-muted hover:bg-surface-hover hover:text-ink"
                    }`}
                  >
                    {crumb.name}
                  </button>
                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Carpetas (Grid / Vertical, sin paginar) */}
      <FoldersSection
        folders={visibleFolders}
        viewMode={foldersViewMode}
        onChangeViewMode={setFoldersViewMode}
        selectedFolderId={selectedFolderId}
        busyId={busyId}
        hasSearchQuery={false}
        onSelectFolder={(folderId) => {
          setSelectedFolderId(folderId);
          setSelectedFileId(null);
        }}
        onOpenFolder={navigateToFolder}
        onEditFolder={openRenameFolderModal}
        onDeleteFolder={handleDeleteFolder}
      />

      {/* Archivos: solo visibles cuando estás dentro de una carpeta */}
      <FilesSection
        isInsideFolder={isInsideFolder}
        uploadingFile={uploadingFile}
        onTriggerUpload={handleTriggerUpload}
        files={paginatedFiles}
        totalFilesCount={filteredAndSortedFiles.length}
        currentPage={safeFilesPage}
        totalPages={totalFilePages}
        onPageChange={setFilesPage}
        sortBy={fileSortBy}
        sortDirection={fileSortDirection}
        searchQuery={fileSearchQuery}
        onSortByChange={(field) => {
          setFileSortBy(field);
          setFilesPage(1);
        }}
        onSortDirectionChange={(dir) => {
          setFileSortDirection(dir);
          setFilesPage(1);
        }}
        onSearchQueryChange={(q) => {
          setFileSearchQuery(q);
          setFilesPage(1);
        }}
        viewMode={filesViewMode}
        onChangeViewMode={setFilesViewMode}
        selectedFileId={selectedFileId}
        busyId={busyId}
        hasSearchQuery={hasSearchQuery}
        onSelectFile={(fileId) => {
          setSelectedFileId(fileId);
          setSelectedFolderId(null);
        }}
        onPreviewFile={setPreviewFile}
        onEditFile={setEditingFile}
        onDeleteFile={handleDeleteFile}
      />

      {/* Modal Confirmar Subida */}
      <UploadConfirmModal
        key={
          confirmModalOpen && pendingUploadFile
            ? `${pendingUploadFile.name}-${pendingUploadFile.size}-${pendingUploadFile.lastModified}`
            : "upload-modal-closed"
        }
        open={confirmModalOpen}
        initialFile={pendingUploadFile}
        targetFolderLabel={targetFolderLabel}
        submitting={uploadingFile}
        onClose={() => {
          if (uploadingFile) return;
          setConfirmModalOpen(false);
          setPendingUploadFile(null);
        }}
        onConfirm={handleConfirmUpload}
      />

      {/* Modal Editar Archivo */}
      <FileEditModal
        key={editingFile?.id ?? "file-edit-modal-closed"}
        file={editingFile}
        submitting={savingFileEdit}
        onClose={() => {
          if (savingFileEdit) return;
          setEditingFile(null);
        }}
        onConfirm={handleConfirmFileEdit}
      />

      {/* Modal Crear Carpeta */}
      {createModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crear nueva carpeta"
          onClick={() => {
            if (!creatingFolder) setCreateModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm cursor-default rounded-2xl border border-edge bg-surface p-5 text-ink shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <h3 className="text-sm font-bold text-ink">Nueva carpeta</h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                onPointerEnter={() => setHoveredControl("close-create")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-xs transition-colors ${
                  hoveredControl === "close-create"
                    ? "bg-surface-hover text-ink"
                    : "text-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-folder-name"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Nombre de la carpeta
                </label>
                <input
                  id="new-folder-name"
                  type="text"
                  maxLength={80}
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Ej. Imágenes, Documentos..."
                  autoFocus
                  className="w-full cursor-text rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  onPointerEnter={() => setHoveredControl("cancel-create")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`cursor-pointer rounded-xl border border-edge bg-app px-3.5 py-2 text-xs font-medium text-ink transition-colors ${
                    hoveredControl === "cancel-create"
                      ? "border-accent/40 bg-surface-hover"
                      : "hover:bg-surface-hover"
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createSubmitDisabled}
                  onPointerEnter={() => setHoveredControl("submit-create")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                    createSubmitDisabled
                      ? "cursor-not-allowed opacity-50"
                      : hoveredControl === "submit-create"
                        ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-sm"
                        : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover"
                  }`}
                >
                  {creatingFolder ? "Creando..." : "Crear"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Editar Carpeta */}
      {editingFolder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar carpeta"
          onClick={() => {
            if (!savingFolderEdit) setEditingFolder(null);
          }}
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm cursor-default rounded-2xl border border-edge bg-surface p-5 text-ink shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <h3 className="text-sm font-bold text-ink">Editar carpeta</h3>
              <button
                type="button"
                onClick={() => setEditingFolder(null)}
                onPointerEnter={() => setHoveredControl("close-edit-folder")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-xs transition-colors ${
                  hoveredControl === "close-edit-folder"
                    ? "bg-surface-hover text-ink"
                    : "text-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRenameFolder} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-folder-name"
                  className="cursor-pointer text-xs font-medium text-ink"
                >
                  Nuevo nombre
                </label>
                <input
                  id="edit-folder-name"
                  type="text"
                  maxLength={80}
                  value={editFolderName}
                  onChange={(e) => setEditFolderName(e.target.value)}
                  autoFocus
                  className="w-full cursor-text rounded-xl border border-edge bg-app px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFolder(null)}
                  onPointerEnter={() => setHoveredControl("cancel-edit-folder")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`cursor-pointer rounded-xl border border-edge bg-app px-3.5 py-2 text-xs font-medium text-ink transition-colors ${
                    hoveredControl === "cancel-edit-folder"
                      ? "border-accent/40 bg-surface-hover"
                      : "hover:bg-surface-hover"
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editFolderSubmitDisabled}
                  onPointerEnter={() => setHoveredControl("submit-edit-folder")}
                  onPointerLeave={() => setHoveredControl(null)}
                  className={`rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-fg transition-all duration-150 ${
                    editFolderSubmitDisabled
                      ? "cursor-not-allowed opacity-50"
                      : hoveredControl === "submit-edit-folder"
                        ? "-translate-y-0.5 cursor-pointer bg-accent-hover shadow-sm"
                        : "cursor-pointer hover:-translate-y-0.5 hover:bg-accent-hover"
                  }`}
                >
                  {savingFolderEdit ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Visor de imagen */}
      {previewFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewFile.filename}
          onClick={() => setPreviewFile(null)}
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl cursor-default overflow-hidden rounded-2xl border border-edge bg-surface text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-edge px-4 py-3">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-ink">
                  {previewFile.filename}
                </h3>
                <p className="font-mono text-[11px] text-muted">
                  {previewFile.mimeType} · {formatStorageSize(previewFile.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                onPointerEnter={() => setHoveredControl("close-preview")}
                onPointerLeave={() => setHoveredControl(null)}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs transition-colors ${
                  hoveredControl === "close-preview"
                    ? "bg-surface-hover text-ink"
                    : "text-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                ✕
              </button>
            </div>

            <div className="flex max-h-[70vh] items-center justify-center bg-app p-4">
              <img
                src={`/api/files/${encodeURIComponent(previewFile.id)}/download`}
                alt={previewFile.filename}
                className="max-h-[62vh] max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      <ToastAlert toast={toast} onDismiss={dismissToast} />
    </div>
  );
}