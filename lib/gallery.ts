import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
const galleryFilePath = path.join(dataDir, "gallery.json");
const uploadsDir = path.join(dataDir, "uploads");

export const GALLERY_CATEGORIES = [
  "Curtains",
  "Blinds",
  "Mosquito Nets",
  "Sheer Curtains",
  "Blackout Curtains",
  "Pleated Curtains",
  "Ripple Curtains",
  "Living Room",
  "Bedroom",
] as const;

export interface GalleryItem {
  id: string;
  src: string;
  category: string;
  alt: string;
  createdAt: string;
}

export function getUploadDir(): string {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  return uploadsDir;
}

export function isSafeUploadFilename(filename: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(webp|jpe?g|png|gif|avif)$/i.test(filename);
}

export function getUploadedFilePath(src: string): string | null {
  const prefix = "/api/uploads/";
  if (!src.startsWith(prefix)) {
    return null;
  }
  const filename = src.slice(prefix.length);
  if (!isSafeUploadFilename(filename)) {
    return null;
  }
  const resolved = path.resolve(uploadsDir, filename);
  const base = path.resolve(uploadsDir);
  if (!resolved.startsWith(base + path.sep)) {
    return null;
  }
  return resolved;
}

export function removeUploadedFileIfUnused(src: string): boolean {
  const filePath = getUploadedFilePath(src);
  if (!filePath || !fs.existsSync(filePath)) {
    return false;
  }
  try {
    fs.unlinkSync(filePath);
    return true;
  } catch (err) {
    console.error("Failed to remove uploaded file:", err);
    return false;
  }
}

export function getGalleryItems(): GalleryItem[] {
  if (!fs.existsSync(galleryFilePath)) {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(galleryFilePath, JSON.stringify([], null, 2), "utf8");
    return [];
  }

  try {
    const fileContent = fs.readFileSync(galleryFilePath, "utf8");
    const parsed = JSON.parse(fileContent);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to read gallery database:", err);
    return [];
  }
}

export function saveGalleryItems(items: GalleryItem[]): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(galleryFilePath, JSON.stringify(items, null, 2), "utf8");
}

export function isValidImageSrc(src: string): boolean {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
