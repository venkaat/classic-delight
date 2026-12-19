import Header from "../components/Header";
import Gallery from "../components/Gallery";
import Footer from "../components/Footer";
import FloatingCTA from "../components/FloatingCTA";
import { getGalleryItems } from "@/lib/gallery";

export const dynamic = "force-dynamic";

export default function GalleryPage() {
  const galleryItems = getGalleryItems();

  return (
    <main className="min-h-screen bg-[#f8f6f2] text-[#2e2e2e]">
      <Header />
      <Gallery initialItems={galleryItems} />
      <FloatingCTA />
      <Footer />
    </main>
  );
}
