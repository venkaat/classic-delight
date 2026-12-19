"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { GalleryItem } from "@/app/components/Gallery";

const CATEGORIES = [
  "Curtains",
  "Blinds",
  "Mosquito Nets",
  "Sheer Curtains",
  "Blackout Curtains",
  "Pleated Curtains",
  "Ripple Curtains",
  "Living Room",
  "Bedroom",
];

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const PAGE_SIZE = 24;

interface StagedFile {
  id: string;
  file: File;
  previewUrl: string;
  alt: string;
  category: string;
}

interface GalleryManagerProps {
  items: GalleryItem[];
  onItemsChange: (items: GalleryItem[]) => void;
  onNotify: (type: "success" | "error", message: string) => void;
  onAuthExpired: () => void;
}

function filenameToAlt(filename: string, category: string): string {
  const cleaned = filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return `${category} installation by Classic Delight`;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export default function GalleryManager({
  items,
  onItemsChange,
  onNotify,
  onAuthExpired,
}: GalleryManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [defaultCategory, setDefaultCategory] = useState("Curtains");
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);

  const [filterCategory, setFilterCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [editCategory, setEditCategory] = useState("Curtains");
  const [editAlt, setEditAlt] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(["All"]);
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterCategory !== "All" && item.category !== filterCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.alt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.src.toLowerCase().includes(q)
      );
    });
  }, [items, filterCategory, searchQuery]);

  const visibleItems = filteredItems.slice(0, visibleCount);

  const addFiles = (fileList: FileList | File[]) => {
    const next: StagedFile[] = [];
    const errors: string[] = [];

    Array.from(fileList).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" is not a supported image type.`);
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        errors.push(`"${file.name}" exceeds the 10 MB limit.`);
        return;
      }
      next.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        alt: filenameToAlt(file.name, defaultCategory),
        category: defaultCategory,
      });
    });

    if (errors.length > 0) {
      onNotify("error", errors[0]);
    }
    if (next.length > 0) {
      setStaged((prev) => [...prev, ...next]);
    }
  };

  const removeStaged = (id: string) => {
    setStaged((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  };

  const clearStaged = () => {
    staged.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    setStaged([]);
  };

  const handleApplyBatchCategory = (cat: string) => {
    setDefaultCategory(cat);
    setStaged((prev) => prev.map((s) => ({ ...s, category: cat })));
  };

  const handleUploadAll = async () => {
    if (staged.length === 0 || uploading) return;
    setUploading(true);
    setUploadProgress({ done: 0, total: staged.length });

    try {
      const createdPayload: Array<{ src: string; category: string; alt: string }> = [];

      for (let i = 0; i < staged.length; i++) {
        const entry = staged[i];
        const formData = new FormData();
        formData.append("file", entry.file);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (uploadRes.status === 401) {
          onAuthExpired();
          return;
        }

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok || !uploadData?.url) {
          throw new Error(uploadData?.error || `Failed to upload "${entry.file.name}".`);
        }

        createdPayload.push({
          src: uploadData.url,
          category: entry.category || defaultCategory,
          alt: entry.alt.trim() || `${entry.category || defaultCategory} installation by Classic Delight`,
        });

        setUploadProgress({ done: i + 1, total: staged.length });
      }

      const saveRes = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: createdPayload }),
      });

      if (saveRes.status === 401) {
        onAuthExpired();
        return;
      }

      const saveData = await saveRes.json();
      if (!saveRes.ok || !Array.isArray(saveData?.items)) {
        throw new Error(saveData?.error || "Failed to save uploaded images to gallery.");
      }

      onItemsChange([...saveData.items, ...items]);
      clearStaged();
      onNotify(
        "success",
        `Uploaded ${saveData.items.length} ${saveData.items.length === 1 ? "image" : "images"} to the gallery.`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed.";
      onNotify("error", message);
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const openEditModal = (item: GalleryItem) => {
    setEditingItem(item);
    setEditCategory(item.category);
    setEditAlt(item.alt);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || savingEdit) return;
    setSavingEdit(true);

    try {
      const res = await fetch(`/api/gallery/${encodeURIComponent(editingItem.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: editCategory,
          alt: editAlt.trim(),
        }),
      });

      if (res.status === 401) {
        onAuthExpired();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.item) {
        throw new Error(data?.error || "Failed to update image details.");
      }

      onItemsChange(items.map((item) => (item.id === editingItem.id ? data.item : item)));
      setEditingItem(null);
      onNotify("success", "Image details updated.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);

    try {
      const res = await fetch(`/api/gallery/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        onAuthExpired();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete image.");
      }

      onItemsChange(items.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      onNotify("success", "Image removed from gallery.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* UPLOAD CARD */}
      <section className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-white text-xl font-bold tracking-tight">
              Upload Gallery Images
            </h2>
            <p className="text-white/50 text-xs sm:text-sm mt-1">
              Drag &amp; drop one or multiple photos. Images are auto-optimized to WebP and published instantly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="batch-category" className="text-[11px] uppercase tracking-wider text-white/50 font-semibold whitespace-nowrap">
              Category
            </label>
            <select
              id="batch-category"
              value={defaultCategory}
              onChange={(e) => handleApplyBatchCategory(e.target.value)}
              className="bg-[#0d0d0d] border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#f26522] cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DROPZONE */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              addFiles(e.dataTransfer.files);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 md:p-10 text-center cursor-pointer transition-all ${
            isDragging
              ? "border-[#f26522] bg-[#f26522]/10"
              : "border-white/15 hover:border-[#f26522]/60 bg-white/[0.02]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                addFiles(e.target.files);
              }
              e.target.value = "";
            }}
          />
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#f26522]/15 border border-[#f26522]/30 flex items-center justify-center text-[#f26522] mb-4">
            <ImagePlus className="w-6 h-6" />
          </div>
          <p className="text-white text-sm sm:text-base font-semibold">
            Drop images here, or click to browse
          </p>
          <p className="text-white/40 text-xs mt-1.5">
            Supports JPG, PNG, WebP, GIF, AVIF &bull; Max 10 MB each
          </p>
        </div>

        {/* STAGED QUEUE */}
        {staged.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">
                Ready to upload ({staged.length})
              </p>
              <button
                type="button"
                onClick={clearStaged}
                disabled={uploading}
                className="text-xs text-white/50 hover:text-red-400 transition disabled:opacity-40"
              >
                Clear all
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {staged.map((entry) => (
                <div
                  key={entry.id}
                  className="flex gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/10"
                >
                  <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-neutral-900 shrink-0 border border-white/10">
                    <img
                      src={entry.previewUrl}
                      alt={entry.alt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-white/50 text-[11px] truncate">
                        {entry.file.name} ({(entry.file.size / 1024).toFixed(0)} KB)
                      </p>
                      <button
                        type="button"
                        onClick={() => removeStaged(entry.id)}
                        disabled={uploading}
                        aria-label="Remove staged image"
                        className="text-white/40 hover:text-red-400 transition shrink-0 disabled:opacity-40"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={entry.alt}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((s) =>
                            s.id === entry.id ? { ...s, alt: e.target.value } : s
                          )
                        )
                      }
                      placeholder="Image caption / alt text"
                      className="w-full bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#f26522]"
                    />
                    <select
                      value={entry.category}
                      onChange={(e) =>
                        setStaged((prev) =>
                          prev.map((s) =>
                            s.id === entry.id ? { ...s, category: e.target.value } : s
                          )
                        )
                      }
                      className="w-full bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#f26522] cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleUploadAll}
                disabled={uploading}
                className="bg-[#f26522] hover:bg-[#ff7b3d] disabled:opacity-60 text-white text-sm font-bold px-6 py-3 rounded-xl transition flex items-center gap-2 shadow-lg shadow-[#f26522]/20"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      Uploading {uploadProgress?.done ?? 0}/{uploadProgress?.total ?? staged.length}...
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>
                      Upload {staged.length} {staged.length === 1 ? "Image" : "Images"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* EXISTING GALLERY LIST */}
      <section className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-white text-xl font-bold tracking-tight">
              Manage Gallery ({filteredItems.length})
            </h2>
            <p className="text-white/50 text-xs sm:text-sm mt-1">
              Edit captions, switch categories, or remove photos from your live gallery.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search captions or files..."
                className="w-full sm:w-64 bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white placeholder:text-white/30 outline-none focus:border-[#f26522]"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-[#f26522] cursor-pointer"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? `All Categories (${items.length})` : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-white/10 rounded-2xl">
            <p className="text-white/40 text-sm">No gallery images match your search.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {visibleItems.map((item) => {
                const isConfirming = confirmDeleteId === item.id;
                const isDeleting = deletingId === item.id;
                const isUploaded = item.src.startsWith("/api/uploads/");

                return (
                  <div
                    key={item.id}
                    className="group bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden flex flex-col hover:border-[#f26522]/40 transition"
                  >
                    <div className="relative aspect-[4/5] bg-neutral-900 overflow-hidden">
                      <Image
                        src={item.src}
                        alt={item.alt}
                        fill
                        unoptimized={isUploaded}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="bg-black/75 backdrop-blur-md border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                          {item.category}
                        </span>
                        {isUploaded && (
                          <span className="bg-[#f26522]/90 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                            New
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 flex flex-col flex-1 justify-between gap-3">
                      <p className="text-white/70 text-xs line-clamp-2 leading-relaxed">
                        {item.alt}
                      </p>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={isDeleting}
                            className="flex-1 bg-red-500/90 hover:bg-red-500 text-white text-[11px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="flex-1 bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold py-1.5 rounded-lg"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-[11px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1 transition"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label="Delete image"
                            className="px-2.5 py-1.5 bg-white/5 hover:bg-red-500/15 border border-white/10 hover:border-red-500/30 text-white/60 hover:text-red-400 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredItems.length > visibleCount && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#f26522]/40 text-white text-sm font-semibold transition"
                >
                  Load More ({filteredItems.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* EDIT MODAL */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-neutral-950 border border-white/15 rounded-[28px] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-white text-lg font-bold">Edit Image Details</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-neutral-900 border border-white/10">
              <Image
                src={editingItem.src}
                alt={editAlt}
                fill
                unoptimized={editingItem.src.startsWith("/api/uploads/")}
                className="object-contain"
              />
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-white/50 font-semibold mb-1.5 block">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f26522] cursor-pointer"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!CATEGORIES.includes(editCategory) && (
                    <option value={editCategory}>{editCategory}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-white/50 font-semibold mb-1.5 block">
                  Caption / Alt Text
                </label>
                <textarea
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  rows={3}
                  required
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f26522]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-[#f26522] hover:bg-[#ff7b3d] disabled:opacity-50 text-white text-sm font-bold flex items-center gap-2 transition"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
