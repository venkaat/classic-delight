import { isAdminAuthenticated } from "@/lib/auth";
import { getSortedPosts } from "@/lib/blog";
import { getGalleryItems } from "@/lib/gallery";
import AdminDashboardClient from "./components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ tab }, authenticated] = await Promise.all([
    searchParams,
    isAdminAuthenticated(),
  ]);

  const initialTab =
    tab === "gallery" || tab === "blog" || tab === "overview"
      ? tab
      : "overview";

  const initialGallery = authenticated ? getGalleryItems() : [];
  const initialPosts = authenticated ? getSortedPosts() : [];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialTab={initialTab}
      initialGallery={initialGallery}
      initialPosts={initialPosts}
    />
  );
}
