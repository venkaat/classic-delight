import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  generateSlug,
  getPosts,
  sanitizePostHtml,
  savePosts,
} from "@/lib/blog";
import {
  getGalleryItems,
  isValidImageSrc,
  removeUploadedFileIfUnused,
} from "@/lib/gallery";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const posts = getPosts();
  const post = posts.find((p) => p.id === id || p.slug === id);
  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }
  return NextResponse.json(post);
}

export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const posts = getPosts();
    const index = posts.findIndex((p) => p.id === id);

    if (index === -1) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    const current = posts[index];
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 180)
        : current.title;
    const excerpt =
      typeof body?.excerpt === "string" && body.excerpt.trim()
        ? body.excerpt.trim().slice(0, 400)
        : current.excerpt;
    const rawContent =
      typeof body?.content === "string" && body.content.trim()
        ? body.content.trim()
        : current.content;
    const category =
      typeof body?.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : current.category;
    const rawSlug =
      typeof body?.slug === "string" && body.slug.trim()
        ? body.slug.trim()
        : current.slug;
    const slug = generateSlug(rawSlug || title);
    const rawDate = typeof body?.date === "string" ? body.date.trim() : "";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : current.date;
    const coverImageRaw =
      typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const coverImage =
      coverImageRaw && isValidImageSrc(coverImageRaw)
        ? coverImageRaw
        : current.coverImage;

    if (!slug) {
      return NextResponse.json(
        { error: "Invalid URL slug." },
        { status: 400 }
      );
    }

    if (posts.some((p, i) => i !== index && p.slug === slug)) {
      return NextResponse.json(
        { error: "Another post already uses this slug." },
        { status: 400 }
      );
    }

    const updatedPost = {
      ...current,
      title,
      slug,
      excerpt,
      content: sanitizePostHtml(rawContent),
      category,
      coverImage,
      date,
    };

    posts[index] = updatedPost;
    savePosts(posts);

    revalidatePath("/blog");
    revalidatePath(`/blog/${current.slug}`);
    revalidatePath(`/blog/${updatedPost.slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, post: updatedPost });
  } catch (err) {
    console.error("Failed to update blog post:", err);
    return NextResponse.json({ error: "Server error updating post." }, { status: 500 });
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
    const posts = getPosts();
    const target = posts.find((p) => p.id === id);

    if (!target) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    const remaining = posts.filter((p) => p.id !== id);
    savePosts(remaining);

    // Delete cover image from uploads only if nothing else uses it
    if (target.coverImage.startsWith("/api/uploads/")) {
      const stillInPosts = remaining.some(
        (p) => p.coverImage === target.coverImage || p.content.includes(target.coverImage)
      );
      const galleryItems = getGalleryItems();
      const stillInGallery = galleryItems.some((item) => item.src === target.coverImage);
      if (!stillInPosts && !stillInGallery) {
        removeUploadedFileIfUnused(target.coverImage);
      }
    }

    revalidatePath("/blog");
    revalidatePath(`/blog/${target.slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("Failed to delete blog post:", err);
    return NextResponse.json({ error: "Server error deleting post." }, { status: 500 });
  }
}
