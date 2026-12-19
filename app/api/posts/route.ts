import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  BlogPost,
  generateSlug,
  getPosts,
  getSortedPosts,
  sanitizePostHtml,
  savePosts,
} from "@/lib/blog";
import { isValidImageSrc } from "@/lib/gallery";

export async function GET() {
  try {
    return NextResponse.json(getSortedPosts());
  } catch {
    return NextResponse.json({ error: "Failed to load posts" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in to publish posts." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const excerpt = typeof body?.excerpt === "string" ? body.excerpt.trim() : "";
    const rawContent = typeof body?.content === "string" ? body.content.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const coverImageRaw =
      typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
    const rawSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
    const rawDate = typeof body?.date === "string" ? body.date.trim() : "";

    if (!title || !excerpt || !rawContent || !category) {
      return NextResponse.json(
        { error: "Missing required fields: title, excerpt, content, or category." },
        { status: 400 }
      );
    }

    const coverImage =
      coverImageRaw && isValidImageSrc(coverImageRaw)
        ? coverImageRaw
        : "/images/curtains.png";

    const slug = generateSlug(rawSlug || title);
    if (!slug) {
      return NextResponse.json(
        { error: "Could not generate a valid URL slug from the title." },
        { status: 400 }
      );
    }

    const posts = getPosts();
    if (posts.some((p) => p.slug === slug)) {
      return NextResponse.json(
        { error: "A post with this slug already exists. Please choose a different title or slug." },
        { status: 400 }
      );
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().split("T")[0];

    const newPost: BlogPost = {
      id: Date.now().toString(),
      title: title.slice(0, 180),
      slug,
      excerpt: excerpt.slice(0, 400),
      content: sanitizePostHtml(rawContent),
      coverImage,
      date,
      category: category.slice(0, 60),
    };

    posts.push(newPost);
    savePosts(posts);

    revalidatePath("/blog");
    revalidatePath(`/blog/${newPost.slug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, post: newPost });
  } catch (e) {
    console.error("Error writing new blog post:", e);
    return NextResponse.json({ error: "Server error creating post" }, { status: 500 });
  }
}
