import type { Metadata } from "next";
import Header from "./components/Header";
import Hero from "./components/Hero";
import TrustBar from "./components/TrustBar";
import PremiumServices from "./components/PremiumServices";
import RoomVisualizer from "./components/RoomVisualizer";
import Gallery from "./components/Gallery";
import ProcessSection from "./components/ProcessSection";
import HomeTestimonials from "./components/HomeTestimonials";
import HomeCTA from "./components/HomeCTA";
import Footer from "./components/Footer";
import FloatingCTA from "./components/FloatingCTA";
import AICurtainRecommendation from "./components/AICurtainRecommendation";
import { getGalleryItems } from "@/lib/gallery";

export const dynamic = "force-dynamic";


export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  title: "Curtains, Blinds & Mosquito Nets in Chennai | Classic Delight",
  description:
    "Premium curtains, blinds, zebra blinds, wooden blinds and mosquito nets in Chennai. Custom window solutions with professional installation across Virugambakkam, Anna Nagar, KK Nagar and all Chennai areas.",
  keywords: [
    "Curtains Chennai",
    "Blinds Chennai",
    "Mosquito Nets Chennai",
    "Zebra Blinds Chennai",
    "Curtain Shop Virugambakkam",
    "Custom Curtains Chennai",
  ],
};

export default function Home() {
  const galleryItems = getGalleryItems();

  return (
    <main className="min-h-screen bg-black text-white selection:bg-[#f26522]/30 overflow-hidden">
      <Header />
      <Hero />
      <AICurtainRecommendation />
      <TrustBar />
      <PremiumServices />
      <Gallery initialItems={galleryItems} />
      <ProcessSection />
      <HomeTestimonials />
     
      <Footer />
      <FloatingCTA />
    </main>
  );
}
