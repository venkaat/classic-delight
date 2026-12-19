"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Maximize2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface GalleryItem {
  id: string;
  src: string;
  category: string;
  alt: string;
  createdAt?: string;
}

interface GalleryProps {
  initialItems?: GalleryItem[];
}

export default function Gallery({ initialItems }: GalleryProps) {
  const [fetchedItems, setFetchedItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(!initialItems);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showAll, setShowAll] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const items = initialItems ?? fetchedItems;

  useEffect(() => {
    if (initialItems) return;

    let cancelled = false;
    fetch("/api/gallery")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setFetchedItems(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialItems]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.category) unique.add(item.category);
    });
    return ["All", ...Array.from(unique)];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return items;
    return items.filter((item) => item.category === activeCategory);
  }, [items, activeCategory]);

  const visibleImages = showAll ? filteredItems : filteredItems.slice(0, 8);
  const selectedItem =
    selectedIndex !== null ? filteredItems[selectedIndex] ?? null : null;

  const openImage = (index: number) => {
    setSelectedIndex(index);
  };

  const nextImage = () => {
    if (filteredItems.length === 0 || selectedIndex === null) return;
    setSelectedIndex((selectedIndex + 1) % filteredItems.length);
  };

  const prevImage = () => {
    if (filteredItems.length === 0 || selectedIndex === null) return;
    setSelectedIndex(
      (selectedIndex - 1 + filteredItems.length) % filteredItems.length
    );
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <section className="relative py-24 bg-black overflow-hidden">
      {/* GLOW */}
      <div className="absolute left-0 top-0 w-[500px] h-[500px] bg-[#f26522]/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12 max-w-3xl mx-auto"
        >
          <p className="uppercase tracking-[5px] text-[#f26522] text-sm font-semibold mb-6">
            Our Installations
          </p>

          <h2 className="text-white text-5xl md:text-7xl leading-[0.92] font-semibold tracking-[-0.04em] mb-8">
            Crafted Spaces
            <br />
            &amp; Elegant Interiors
          </h2>

          <p className="text-white/60 text-lg leading-relaxed">
            Explore premium curtain, blinds and mosquito net
            installations designed for modern homes.
          </p>
        </motion.div>

        {/* CATEGORY FILTER PILLS (shown when multiple categories exist) */}
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat);
                    setShowAll(false);
                    setSelectedIndex(null);
                  }}
                  className={`px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all border ${
                    active
                      ? "bg-[#f26522] border-[#f26522] text-white shadow-lg shadow-[#f26522]/20"
                      : "bg-white/5 border-white/10 text-white/70 hover:text-white hover:border-[#f26522]/40"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* GALLERY GRID */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[32px] aspect-[4/5] bg-white/5 border border-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-20 bg-white/5 rounded-[32px] border border-white/10">
            <p className="text-white/50 text-base">
              No gallery images found in this category yet.
            </p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
          >
            <AnimatePresence mode="popLayout">
              {visibleImages.map((img, index) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.25) }}
                  key={img.id || img.src}
                  onClick={() => openImage(index)}
                  className="group relative overflow-hidden rounded-[32px] cursor-pointer aspect-[4/5] bg-white/5 border border-white/10"
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    quality={70}
                    unoptimized={img.src.startsWith("/api/uploads/")}
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover group-hover:scale-110 transition duration-700 ease-out"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
                    <div className="flex items-center gap-2 text-white/90 text-sm">
                      <Maximize2 size={16} className="text-[#f26522] shrink-0" />
                      <span className="truncate">View Project</span>
                    </div>
                  </div>

                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[32px]" />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* SHOW MORE */}
        {filteredItems.length > 8 && (
          <div className="flex justify-center mt-14">
            <button
              onClick={() => setShowAll(!showAll)}
              className="group relative overflow-hidden bg-white/5 border border-white/10 text-white px-10 py-4 rounded-2xl hover:border-[#f26522]/50 transition duration-500"
            >
              <span className="relative z-10 font-medium">
                {showAll ? "Show Less" : `View More (${filteredItems.length})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* LIGHTBOX */}
      <AnimatePresence>
        {selectedItem && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-12"
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIndex(null);
              }}
              aria-label="Close lightbox"
              className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors p-2.5 bg-white/10 rounded-full z-[10000]"
            >
              <X size={28} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                prevImage();
              }}
              aria-label="Previous image"
              className="absolute left-4 md:left-8 text-white/60 hover:text-[#f26522] transition-all p-3 bg-white/10 rounded-full z-[10000]"
            >
              <ChevronLeft size={36} />
            </button>

            <motion.div
              key={selectedItem.id || selectedItem.src}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full h-full max-w-6xl max-h-[80vh]"
            >
              <Image
                src={selectedItem.src}
                alt={selectedItem.alt}
                fill
                unoptimized={selectedItem.src.startsWith("/api/uploads/")}
                className="object-contain"
                priority
              />
              <div className="absolute -bottom-14 left-0 right-0 text-center px-4">
                <p className="text-white/80 text-xs sm:text-sm truncate">
                  {selectedItem.alt}
                </p>
                <p className="text-white/40 text-xs tracking-widest uppercase mt-1">
                  {selectedItem.category} &bull; {selectedIndex + 1} of {filteredItems.length}
                </p>
              </div>
            </motion.div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                nextImage();
              }}
              aria-label="Next image"
              className="absolute right-4 md:right-8 text-white/60 hover:text-[#f26522] transition-all p-3 bg-white/10 rounded-full z-[10000]"
            >
              <ChevronRight size={36} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
