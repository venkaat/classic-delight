"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bold,
  Calendar,
  Check,
  ExternalLink,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Pencil,
  Plus,
  Quote,
  Search,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import type { BlogPost } from "@/lib/blog";

const BLOG_CATEGORIES = [
  "Curtains",
  "Blinds",
  "Mosquito Nets",
  "Interior Design",
  "Tips & Guides",
  "General",
];

const COVER_PRESETS = [
  { label: "Curtains Banner", value: "/images/curtains.png" },
  { label: "Blinds Banner", value: "/images/blinds.png" },
  { label: "Mosquito Nets Banner", value: "/images/nets.png" },
  { label: "Hero Showcase", value: "/images/hero.webp" },
  { label: "Blackout Curtains", value: "/images/blackout-curtains/Urban Neutralizer.jpg" },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

interface BlogManagerProps {
  posts: BlogPost[];
  onPostsChange: (posts: BlogPost[]) => void;
  onNotify: (type: "success" | "error", message: string) => void;
  onAuthExpired: () => void;
  openCreateTrigger?: number;
}

export default function BlogManager({
  posts,
  onPostsChange,
  onNotify,
  onAuthExpired,
}: BlogManagerProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);

  const [mode, setMode] = useState<"list" | "editor">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Curtains");
  const [date, setDate] = useState(todayISO());
  const [coverImage, setCoverImage] = useState("/images/curtains.png");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");

  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(["All"]);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...posts]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((post) => {
        if (filterCategory !== "All" && post.category !== filterCategory) {
          return false;
        }
        if (!q) return true;
        return (
          post.title.toLowerCase().includes(q) ||
          post.excerpt.toLowerCase().includes(q) ||
          post.category.toLowerCase().includes(q) ||
          post.slug.toLowerCase().includes(q)
        );
      });
  }, [posts, searchQuery, filterCategory]);

  const resetEditor = () => {
    setEditingId(null);
    setSlugTouched(false);
    setTitle("");
    setSlug("");
    setCategory("Curtains");
    setDate(todayISO());
    setCoverImage("/images/curtains.png");
    setExcerpt("");
    setContent("");
    setIsPreviewMode(false);
  };

  const openCreate = () => {
    resetEditor();
    setMode("editor");
  };

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setSlugTouched(true);
    setTitle(post.title);
    setSlug(post.slug);
    setCategory(post.category);
    setDate(post.date);
    setCoverImage(post.coverImage || "/images/curtains.png");
    setExcerpt(post.excerpt);
    setContent(post.content);
    setIsPreviewMode(false);
    setMode("editor");
  };

  const uploadSingleImage = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (res.status === 401) {
      onAuthExpired();
      return null;
    }

    const data = await res.json();
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Image upload failed.");
    }
    return data.url as string;
  };

  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true);
    try {
      const url = await uploadSingleImage(file);
      if (url) {
        setCoverImage(url);
        onNotify("success", "Cover image uploaded.");
      }
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Cover upload failed.");
    } finally {
      setUploadingCover(false);
    }
  };

  const insertAtCursor = (snippet: string, wrapBefore?: string, wrapAfter?: string) => {
    const el = contentTextareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${snippet}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end);

    let replacement = snippet;
    if (wrapBefore !== undefined && wrapAfter !== undefined) {
      replacement = `${wrapBefore}${selected || "Text here"}${wrapAfter}`;
    }

    const updated = content.slice(0, start) + replacement + content.slice(end);
    setContent(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + replacement.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleInlineImageUpload = async (file: File) => {
    setUploadingInline(true);
    try {
      const url = await uploadSingleImage(file);
      if (url) {
        const alt = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Blog image";
        insertAtCursor(`\n<figure>\n  <img src="${url}" alt="${alt}" />\n  <figcaption>${alt}</figcaption>\n</figure>\n`);
        onNotify("success", "Image inserted into article.");
      }
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingInline(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!title.trim() || !excerpt.trim() || !content.trim()) {
      onNotify("error", "Please fill in title, excerpt, and article content.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slugify(slug || title),
        category,
        date,
        coverImage: coverImage.trim() || "/images/curtains.png",
        excerpt: excerpt.trim(),
        content: content.trim(),
      };

      const isEditing = editingId !== null;
      const res = await fetch(
        isEditing ? `/api/posts/${encodeURIComponent(editingId)}` : "/api/posts",
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (res.status === 401) {
        onAuthExpired();
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.post) {
        throw new Error(data?.error || "Failed to save blog post.");
      }

      if (isEditing) {
        onPostsChange(
          posts.map((p) => (p.id === editingId ? data.post : p))
        );
        onNotify("success", "Blog post updated successfully.");
      } else {
        onPostsChange([data.post, ...posts]);
        onNotify("success", "Blog post published successfully.");
      }

      setMode("list");
      resetEditor();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        onAuthExpired();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete blog post.");
      }

      onPostsChange(posts.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      onNotify("success", "Blog post deleted.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  if (mode === "editor") {
    const resolvedSlug = slugify(slug || title);

    return (
      <div className="space-y-6">
        {/* EDITOR HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMode("list");
                resetEditor();
              }}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition"
              aria-label="Back to posts"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-white text-xl sm:text-2xl font-bold tracking-tight">
                {editingId ? "Edit Blog Post" : "Create New Blog Post"}
              </h2>
              <p className="text-white/40 text-xs mt-0.5 font-mono">
                /blog/{resolvedSlug || "your-post-slug"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setIsPreviewMode(!isPreviewMode)}
              className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Eye className="w-4 h-4" />
              <span>{isPreviewMode ? "Back to Editor" : "Live Preview"}</span>
            </button>
          </div>
        </div>

        {isPreviewMode ? (
          <div className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 md:p-10 space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-white/40">
              <span className="bg-[#f26522]/15 border border-[#f26522]/30 text-[#f26522] px-3 py-1 rounded-full uppercase tracking-widest font-bold">
                {category}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {date}
              </span>
            </div>
            <h1 className="text-white text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
              {title || "Untitled Article"}
            </h1>
            {excerpt && (
              <p className="text-white/60 text-sm md:text-base leading-relaxed">
                {excerpt}
              </p>
            )}
            <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-white/10 bg-neutral-900">
              {coverImage ? (
                <Image
                  src={coverImage}
                  alt={title || "Cover preview"}
                  fill
                  unoptimized={coverImage.startsWith("/api/uploads/")}
                  className="object-cover"
                />
              ) : null}
            </div>
            <div
              className="text-white/80 text-base md:text-lg leading-relaxed space-y-6 [&>h2]:text-2xl [&>h2]:font-bold [&>h2]:text-white [&>h2]:mt-10 [&>h2]:mb-4 [&>h2]:border-b [&>h2]:border-white/10 [&>h2]:pb-2 [&>h3]:text-xl [&>h3]:font-bold [&>h3]:text-white [&>h3]:mt-8 [&>h3]:mb-3 [&>p]:mb-4 [&>p]:text-white/80 [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-6 [&>ul]:space-y-2 [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-6 [&>ol]:space-y-2 [&>li]:mb-1 [&>blockquote]:border-l-4 [&>blockquote]:border-[#f26522] [&>blockquote]:pl-5 [&>blockquote]:italic [&>blockquote]:text-white/70 [&>figure]:my-8 [&>figure>img]:w-full [&>figure>img]:rounded-2xl [&>figure>img]:border [&>figure>img]:border-white/10 [&>figure>figcaption]:text-xs [&>figure>figcaption]:text-white/40 [&>figure>figcaption]:mt-2 [&>figure>figcaption]:text-center [&_img]:rounded-2xl [&_img]:max-w-full [&_a]:text-[#f26522] [&_a]:underline [&_strong]:text-white [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{
                __html: content || "<p>No content written yet.</p>",
              }}
            />
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 md:p-8 space-y-6"
          >
            {/* TITLE & SLUG */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block">
                  Article Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugTouched) {
                      setSlug(slugify(nextTitle));
                    }
                  }}
                  placeholder="e.g. Modern Curtain Pleats Guide for Living Rooms"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#f26522]"
                  required
                />
              </div>

              <div>
                <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="modern-curtain-pleats-guide"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono outline-none focus:border-[#f26522]"
                />
              </div>
            </div>

            {/* CATEGORY & DATE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#f26522] cursor-pointer"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!BLOG_CATEGORIES.includes(category) && (
                    <option value={category}>{category}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block">
                  Publish Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#f26522]"
                />
              </div>
            </div>

            {/* COVER IMAGE */}
            <div className="space-y-3">
              <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold block">
                Cover Image
              </label>
              <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-start">
                <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-neutral-900 border border-white/10">
                  {coverImage ? (
                    <Image
                      src={coverImage}
                      alt="Cover preview"
                      fill
                      unoptimized={coverImage.startsWith("/api/uploads/")}
                      className="object-cover"
                    />
                  ) : null}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCoverUpload(file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={uploadingCover}
                      className="px-4 py-2.5 rounded-xl bg-[#f26522]/15 hover:bg-[#f26522]/25 border border-[#f26522]/30 text-[#f26522] text-xs font-bold flex items-center gap-2 transition disabled:opacity-50"
                    >
                      {uploadingCover ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>{uploadingCover ? "Uploading..." : "Upload Cover Image"}</span>
                    </button>

                    <select
                      value={COVER_PRESETS.some((p) => p.value === coverImage) ? coverImage : ""}
                      onChange={(e) => {
                        if (e.target.value) setCoverImage(e.target.value);
                      }}
                      className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#f26522] cursor-pointer"
                    >
                      <option value="">Or choose a preset...</option>
                      {COVER_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="/images/curtains.png or https://..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white/80 font-mono outline-none focus:border-[#f26522]"
                  />
                </div>
              </div>
            </div>

            {/* EXCERPT */}
            <div>
              <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block">
                Short Excerpt *
              </label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={2}
                placeholder="Write a 1–2 sentence summary shown on blog cards and search previews..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-[#f26522]"
                required
              />
            </div>

            {/* CONTENT EDITOR WITH TOOLBAR */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-white/50 text-[11px] uppercase tracking-wider font-semibold block">
                  Article Content (HTML) *
                </label>
                <span className="text-[11px] text-white/35">
                  Use toolbar buttons to format or insert images
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-2 rounded-t-xl bg-white/[0.04] border border-white/10 border-b-0">
                <ToolbarButton
                  title="Heading 2"
                  onClick={() => insertAtCursor("", "\n<h2>", "</h2>\n")}
                >
                  <Heading2 className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Heading 3"
                  onClick={() => insertAtCursor("", "\n<h3>", "</h3>\n")}
                >
                  <Heading3 className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Bold"
                  onClick={() => insertAtCursor("", "<strong>", "</strong>")}
                >
                  <Bold className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Italic"
                  onClick={() => insertAtCursor("", "<em>", "</em>")}
                >
                  <Italic className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Paragraph"
                  onClick={() => insertAtCursor("", "\n<p>", "</p>\n")}
                >
                  <span className="text-xs font-bold px-1">P</span>
                </ToolbarButton>
                <ToolbarButton
                  title="Bullet List"
                  onClick={() =>
                    insertAtCursor("\n<ul>\n  <li>Item one</li>\n  <li>Item two</li>\n</ul>\n")
                  }
                >
                  <List className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Numbered List"
                  onClick={() =>
                    insertAtCursor("\n<ol>\n  <li>Step one</li>\n  <li>Step two</li>\n</ol>\n")
                  }
                >
                  <ListOrdered className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Quote"
                  onClick={() => insertAtCursor("", "\n<blockquote>", "</blockquote>\n")}
                >
                  <Quote className="w-4 h-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Insert Link"
                  onClick={() => insertAtCursor("", '<a href="https://example.com" target="_blank" rel="noopener noreferrer">', "</a>")}
                >
                  <Link2 className="w-4 h-4" />
                </ToolbarButton>

                <div className="h-5 w-px bg-white/10 mx-1" />

                <input
                  ref={inlineImageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleInlineImageUpload(file);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => inlineImageInputRef.current?.click()}
                  disabled={uploadingInline}
                  className="px-2.5 py-1.5 rounded-lg bg-[#f26522]/15 hover:bg-[#f26522]/25 text-[#f26522] text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  {uploadingInline ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingInline ? "Uploading..." : "Insert Image"}</span>
                </button>
              </div>

              <textarea
                ref={contentTextareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={14}
                placeholder="<p>Write your article introduction here...</p>&#10;<h2>Main Heading</h2>&#10;<p>Share useful insights for homeowners in Chennai.</p>"
                className="w-full bg-white/5 border border-white/10 rounded-b-xl px-4 py-3 text-white text-sm font-mono outline-none focus:border-[#f26522] leading-relaxed"
                required
              />
            </div>

            {/* ACTIONS */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setMode("list");
                  resetEditor();
                }}
                className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#f26522] hover:bg-[#ff7b3d] disabled:opacity-60 text-white text-sm font-bold px-6 py-3 rounded-xl transition flex items-center gap-2 shadow-lg shadow-[#f26522]/20"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {saving
                    ? editingId
                      ? "Saving..."
                      : "Publishing..."
                    : editingId
                      ? "Save Changes"
                      : "Publish Post"}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <section className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-white text-xl font-bold tracking-tight">
              Blog Posts ({posts.length})
            </h2>
            <p className="text-white/50 text-xs sm:text-sm mt-1">
              Publish new guides, edit existing articles, and manage cover images.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="bg-[#f26522] hover:bg-[#ff7b3d] text-white text-sm font-bold px-5 py-3 rounded-xl flex items-center gap-2 transition shadow-lg shadow-[#f26522]/20 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>New Blog Post</span>
          </button>
        </div>

        {/* SEARCH & FILTER */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blog posts..."
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#f26522]"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f26522] cursor-pointer"
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>

        {/* POSTS LIST */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-white/10 rounded-2xl">
            <p className="text-white/40 text-sm mb-4">
              {posts.length === 0
                ? "No blog posts yet. Publish your first article!"
                : "No blog posts match your filter."}
            </p>
            {posts.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f26522] text-white text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Post</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => {
              const isConfirming = confirmDeleteId === post.id;
              const isDeleting = deletingId === post.id;

              return (
                <div
                  key={post.id}
                  className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row gap-4 hover:border-[#f26522]/30 transition"
                >
                  <div className="relative aspect-[16/10] md:w-44 md:shrink-0 rounded-xl overflow-hidden bg-neutral-900 border border-white/10">
                    <Image
                      src={post.coverImage || "/images/curtains.png"}
                      alt={post.title}
                      fill
                      unoptimized={(post.coverImage || "").startsWith("/api/uploads/")}
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="bg-[#f26522]/15 border border-[#f26522]/25 text-[#f26522] text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                          {post.category}
                        </span>
                        <span className="text-white/40 text-xs font-mono">
                          {post.date}
                        </span>
                      </div>
                      <h3 className="text-white text-base sm:text-lg font-bold leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-white/55 text-xs sm:text-sm line-clamp-2 mt-1">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Live</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(post)}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            disabled={isDeleting}
                            className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Confirm Delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-500/15 border border-white/10 hover:border-red-500/30 text-white/60 hover:text-red-400 text-xs font-semibold flex items-center gap-1.5 transition ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function ToolbarButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition"
    >
      {children}
    </button>
  );
}
