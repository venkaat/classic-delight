import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  GalleryItem,
  getGalleryItems,
  isValidImageSrc,
  saveGalleryItems,
} from "@/lib/gallery";

export async function GET() {
  try {
    const items = getGalleryItems();
    return NextResponse.json(items);
  } catch {
    return NextResponse.json({ error: "Failed to load gallery items" }, { status: 500 });
  }
}

interface IncomingItem {
  src?: unknown;
  category?: unknown;
  alt?: unknown;
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawItems: IncomingItem[] = Array.isArray(body?.items)
      ? body.items
      : [body];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "No gallery items provided." }, { status: 400 });
    }

    const now = Date.now();
    const created: GalleryItem[] = [];

    for (let i = 0; i < rawItems.length; i++) {
      const entry = rawItems[i];
      const src = typeof entry?.src === "string" ? entry.src.trim() : "";
      const category =
        typeof entry?.category === "string" && entry.category.trim()
          ? entry.category.trim()
          : "Curtains";
      const alt =
        typeof entry?.alt === "string" && entry.alt.trim()
          ? entry.alt.trim()
          : `${category} installation by Classic Delight`;

      if (!src || !isValidImageSrc(src)) {
        return NextResponse.json(
          { error: "Invalid or missing image source URL." },
          { status: 400 }
        );
      }

      created.push({
        id: `img-${now}-${crypto.randomBytes(4).toString("hex")}`,
        src,
        category: category.slice(0, 60),
        alt: alt.slice(0, 240),
        createdAt: new Date(now + (rawItems.length - i)).toISOString(),
      });
    }

    const existing = getGalleryItems();
    const updated = [...created, ...existing];
    saveGalleryItems(updated);

    revalidatePath("/");
    revalidatePath("/gallery");

    return NextResponse.json({
      success: true,
      item: created[0],
      items: created,
    });
  } catch (err) {
    console.error("Failed to create gallery item(s):", err);
    return NextResponse.json({ error: "Server error adding gallery items." }, { status: 500 });
  }
}
