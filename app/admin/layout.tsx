import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Dashboard | Classic Delight",
  description: "Manage gallery images and blog posts for Classic Delight.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
