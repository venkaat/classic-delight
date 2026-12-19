"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Images,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Upload,
  X,
} from "lucide-react";
import type { BlogPost } from "@/lib/blog";
import type { GalleryItem } from "@/app/components/Gallery";
import GalleryManager from "./GalleryManager";
import BlogManager from "./BlogManager";

type TabKey = "overview" | "gallery" | "blog";

interface Toast {
  id: number;
  type: "success" | "error";
  message: string;
}

interface AdminDashboardClientProps {
  initialAuthenticated: boolean;
  initialTab: TabKey;
  initialGallery: GalleryItem[];
  initialPosts: BlogPost[];
}

export default function AdminDashboardClient({
  initialAuthenticated,
  initialTab,
  initialGallery,
  initialPosts,
}: AdminDashboardClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(initialGallery);
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);

  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const notify = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [galleryRes, postsRes] = await Promise.all([
        fetch("/api/gallery"),
        fetch("/api/posts"),
      ]);
      if (galleryRes.ok) {
        const gData = await galleryRes.json();
        if (Array.isArray(gData)) setGalleryItems(gData);
      }
      if (postsRes.ok) {
        const pData = await postsRes.json();
        if (Array.isArray(pData)) setPosts(pData);
      }
    } catch {
      notify("error", "Could not refresh dashboard data.");
    } finally {
      setLoadingData(false);
    }
  }, [notify]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode || loggingIn) return;
    setLoggingIn(true);
    setLoginError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const data = await res.json();
      if (!res.ok) {
        setLoginError(data?.error || "Invalid passcode.");
        return;
      }

      setAuthenticated(true);
      setPasscode("");
      await loadDashboardData();
      notify("success", "Signed in to Classic Delight Admin.");
    } catch {
      setLoginError("Network error while signing in. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Clear local state regardless
    }
    setAuthenticated(false);
    setGalleryItems([]);
    setPosts([]);
    setPasscode("");
  };

  const handleAuthExpired = useCallback(() => {
    setAuthenticated(false);
    setLoginError("Your session expired. Please sign in again.");
    notify("error", "Session expired. Please sign in again.");
  }, [notify]);

  const stats = useMemo(() => {
    const galleryCategories = new Set(galleryItems.map((i) => i.category)).size;
    const uploadedCount = galleryItems.filter((i) =>
      i.src.startsWith("/api/uploads/")
    ).length;
    const blogCategories = new Set(posts.map((p) => p.category)).size;
    return { galleryCategories, uploadedCount, blogCategories };
  }, [galleryItems, posts]);

  if (!authenticated) {
    return (
      <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute -top-24 right-0 w-[500px] h-[500px] bg-[#f26522]/15 blur-[160px] rounded-full pointer-events-none" />
        <div className="absolute -bottom-24 left-0 w-[400px] h-[400px] bg-[#f26522]/10 blur-[140px] rounded-full pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-neutral-950 border border-white/10 rounded-[32px] p-8 md:p-10 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-8">
            <Link href="/" className="mb-5">
              <div className="bg-white rounded-2xl px-4 py-2 shadow-sm">
                <Image
                  src="/logo.png"
                  alt="Classic Delight"
                  width={140}
                  height={56}
                  className="object-contain h-9 w-auto"
                  priority
                />
              </div>
            </Link>
            <div className="w-12 h-12 rounded-2xl bg-[#f26522]/15 border border-[#f26522]/30 flex items-center justify-center text-[#f26522] mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Admin Dashboard
            </h1>
            <p className="text-white/50 text-xs sm:text-sm mt-2">
              Sign in to upload gallery photos and manage blog posts.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="admin-passcode"
                className="text-white/50 text-[11px] uppercase tracking-wider font-semibold mb-2 block"
              >
                Admin Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPasscode ? "text" : "password"}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin passcode"
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-4 pr-11 py-3 text-white text-sm outline-none focus:border-[#f26522] focus:ring-1 focus:ring-[#f26522]/30 transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition"
                >
                  {showPasscode ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="bg-red-500/10 border border-red-500/25 text-red-400 text-xs px-4 py-3 rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-[#f26522] hover:bg-[#ff7b3d] disabled:opacity-60 text-white text-sm font-extrabold py-3.5 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-[#f26522]/20"
            >
              {loggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In to Dashboard</span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs text-white/40 hover:text-white/80 transition"
            >
              &larr; Back to Classic Delight website
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      key: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: "gallery",
      label: "Gallery",
      icon: <Images className="w-4 h-4" />,
      badge: galleryItems.length,
    },
    {
      key: "blog",
      label: "Blog Posts",
      icon: <FileText className="w-4 h-4" />,
      badge: posts.length,
    },
  ];

  const pageHeading: Record<TabKey, { title: string; subtitle: string }> = {
    overview: {
      title: "Dashboard Overview",
      subtitle: "Quick snapshot of your gallery showcase and blog articles.",
    },
    gallery: {
      title: "Gallery Management",
      subtitle: "Upload new installation photos, organize categories, and manage captions.",
    },
    blog: {
      title: "Blog Management",
      subtitle: "Write, edit, preview, and publish articles for Classic Delight.",
    },
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col lg:flex-row">
      {/* TOAST */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[100] max-w-sm px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-center gap-3 text-sm font-medium ${
            toast.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-300"
              : "bg-red-950/90 border-red-500/30 text-red-300"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-current/60 hover:text-current"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-neutral-950 border-r border-white/10 p-5 sticky top-0 h-screen">
        <div className="mb-8">
          <Link href="/" className="inline-block bg-white rounded-xl px-3 py-1.5">
            <Image
              src="/logo.png"
              alt="Classic Delight"
              width={130}
              height={50}
              className="object-contain h-8 w-auto"
              priority
            />
          </Link>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#f26522] font-bold mt-3">
            Content Admin
          </p>
        </div>

        <nav className="space-y-1.5 flex-1">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-[#f26522] text-white shadow-lg shadow-[#f26522]/20"
                    : "text-white/65 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                      active ? "bg-black/25 text-white" : "bg-white/10 text-white/60"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/10 space-y-1.5">
          <Link
            href="/gallery"
            target="_blank"
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/5 transition"
          >
            <span>View Live Gallery</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/blog"
            target="_blank"
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/5 transition"
          >
            <span>View Live Blog</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition mt-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <header className="lg:hidden sticky top-0 z-40 bg-neutral-950/95 backdrop-blur-md border-b border-white/10 px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-white rounded-lg px-2 py-1">
              <Image
                src="/logo.png"
                alt="Classic Delight"
                width={96}
                height={40}
                className="object-contain h-6 w-auto"
              />
            </div>
            <span className="text-[10px] uppercase tracking-widest text-[#f26522] font-bold">
              Admin
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-white/5 text-red-400 text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <nav className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                  active
                    ? "bg-[#f26522] text-white"
                    : "bg-white/5 text-white/70"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="text-[10px] opacity-75">({item.badge})</span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto space-y-8">
        {/* PAGE HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h1 className="text-white text-2xl sm:text-4xl font-extrabold tracking-tight">
              {pageHeading[activeTab].title}
            </h1>
            <p className="text-white/50 text-xs sm:text-sm mt-1.5">
              {pageHeading[activeTab].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== "gallery" && (
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5 text-[#f26522]" />
                <span>Upload Images</span>
              </button>
            )}
            {activeTab !== "blog" && (
              <button
                type="button"
                onClick={() => setActiveTab("blog")}
                className="px-4 py-2 rounded-xl bg-[#f26522] hover:bg-[#ff7b3d] text-white text-xs font-bold flex items-center gap-1.5 transition shadow-lg shadow-[#f26522]/20"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Blog Post</span>
              </button>
            )}
          </div>
        </div>

        {loadingData ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-white/50">
            <Loader2 className="w-6 h-6 animate-spin text-[#f26522]" />
            <p className="text-white/50 text-sm">Loading dashboard...</p>
          </div>
        ) : activeTab === "overview" ? (
          <div className="space-y-8">
            {/* STATS GRID */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Gallery Images"
                value={galleryItems.length}
                sub={`${stats.galleryCategories} ${stats.galleryCategories === 1 ? "category" : "categories"}`}
                icon={<Images className="w-5 h-5 text-[#f26522]" />}
              />
              <StatCard
                label="Uploaded Photos"
                value={stats.uploadedCount}
                sub="Added via admin"
                icon={<Upload className="w-5 h-5 text-[#f26522]" />}
              />
              <StatCard
                label="Blog Posts"
                value={posts.length}
                sub={`${stats.blogCategories} ${stats.blogCategories === 1 ? "topic" : "topics"}`}
                icon={<FileText className="w-5 h-5 text-[#f26522]" />}
              />
              <StatCard
                label="Quick Access"
                value="Live"
                sub="Syncs immediately"
                icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
              />
            </div>

            {/* RECENT GALLERY */}
            <section className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-white text-lg font-bold">Latest Gallery Photos</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("gallery")}
                  className="text-xs font-bold text-[#f26522] hover:underline"
                >
                  Manage All &rarr;
                </button>
              </div>
              {galleryItems.length === 0 ? (
                <p className="text-white/40 text-sm py-6 text-center">
                  No gallery photos yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {galleryItems.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10"
                    >
                      <Image
                        src={item.src}
                        alt={item.alt}
                        fill
                        unoptimized={item.src.startsWith("/api/uploads/")}
                        sizes="(max-width: 640px) 50vw, 16vw"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* RECENT BLOG POSTS */}
            <section className="bg-neutral-950 border border-white/10 rounded-[28px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-white text-lg font-bold">Recent Blog Posts</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("blog")}
                  className="text-xs font-bold text-[#f26522] hover:underline"
                >
                  Manage All &rarr;
                </button>
              </div>
              {posts.length === 0 ? (
                <p className="text-white/40 text-sm py-6 text-center">
                  No blog posts yet.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {posts.slice(0, 5).map((post) => (
                    <div
                      key={post.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-4"
                    >
                      <div className="relative w-16 h-12 rounded-xl overflow-hidden bg-neutral-900 border border-white/10 shrink-0">
                        <Image
                          src={post.coverImage || "/images/curtains.png"}
                          alt={post.title}
                          fill
                          unoptimized={(post.coverImage || "").startsWith("/api/uploads/")}
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-semibold truncate">
                          {post.title}
                        </p>
                        <p className="text-white/40 text-xs font-mono mt-0.5">
                          {post.category} &bull; {post.date}
                        </p>
                      </div>
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        className="text-xs text-white/50 hover:text-[#f26522] transition shrink-0"
                        aria-label={`View ${post.title}`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : activeTab === "gallery" ? (
          <GalleryManager
            items={galleryItems}
            onItemsChange={setGalleryItems}
            onNotify={notify}
            onAuthExpired={handleAuthExpired}
          />
        ) : (
          <BlogManager
            posts={posts}
            onPostsChange={setPosts}
            onNotify={notify}
            onAuthExpired={handleAuthExpired}
          />
        )}
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: number | string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-neutral-950 border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <span className="text-white/50 text-xs font-semibold uppercase tracking-wider">
          {label}
        </span>
        {icon}
      </div>
      <div>
        <div className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight">
          {value}
        </div>
        <p className="text-white/40 text-xs mt-1">{sub}</p>
      </div>
    </div>
  );
}
