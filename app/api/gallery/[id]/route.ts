import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getPosts } from "@/lib/blog";
import {
  getGalleryItems,
  removeUploadedFileIfUnused,
  saveGalleryItems,
} from "@/lib/gallery";

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const items = getGalleryItems();
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
    }

    const current = items[index];
    const nextCategory =
      typeof body?.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : current.category;
    const nextAlt =
      typeof body?.alt === "string" && body.alt.trim()
        ? body.alt.trim().slice(0, 240)
        : current.alt;

    const updatedItem = {
      ...current,
      category: nextCategory,
      alt: nextAlt,
    };

    items[index] = updatedItem;
    saveGalleryItems(items);

    revalidatePath("/");
    revalidatePath("/gallery");

    return NextResponse.json({ success: true, item: updatedItem });
  } catch (err) {
    console.error("Failed to update gallery item:", err);
    return NextResponse.json({ error: "Server error updating gallery item." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    const items = getGalleryItems();
    const target = items.find((item) => item.id === id);

    if (!target) {
      return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
    }

    const remaining = items.filter((item) => item.id !== id);
    saveGalleryItems(remaining);

    // Clean up uploaded file only when no gallery item or blog post references it
    if (target.src.startsWith("/api/uploads/")) {
      const stillInGallery = remaining.some((item) => item.src === target.src);
      const posts = getPosts();
      const stillInBlog = posts.some(
        (post) => post.coverImage === target.src || post.content.includes(target.src)
      );
      if (!stillInGallery && !stillInBlog) {
        removeUploadedFileIfUnused(target.src);
      }
    }

    revalidatePath("/");
    revalidatePath("/gallery");

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("Failed to delete gallery item:", err);
    return NextResponse.json({ error: "Server error deleting gallery item." }, { status: 500 });
  }
}
