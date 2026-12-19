import crypto from "crypto";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getUploadDir } from "@/lib/gallery";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per image
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

function sanitizeBaseName(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "upload";
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const incomingFiles: File[] = [];

    const single = formData.get("file");
    if (single instanceof File) {
      incomingFiles.push(single);
    }
    const multiple = formData.getAll("files");
    for (const entry of multiple) {
      if (entry instanceof File) {
        incomingFiles.push(entry);
      }
    }

    if (incomingFiles.length === 0) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const uploadsDir = getUploadDir();
    const uploaded: Array<{ url: string; filename: string; originalName: string; size: number }> = [];

    for (const file of incomingFiles) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported file type "${file.type || "unknown"}" for "${file.name}". Allowed: JPG, PNG, WebP, GIF, AVIF.` },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: `File "${file.name}" must be between 1 byte and 10 MB.` },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const inputBuffer = Buffer.from(arrayBuffer);
      const baseName = sanitizeBaseName(file.name);
      const shortId = crypto.randomBytes(6).toString("hex");
      const timestamp = Date.now();

      let outputBuffer: Buffer;
      let extension = "webp";

      try {
        if (file.type === "image/gif") {
          // Validate via sharp metadata without flattening potential animations
          await sharp(inputBuffer, { animated: true }).metadata();
          outputBuffer = inputBuffer;
          extension = "gif";
        } else {
          outputBuffer = await sharp(inputBuffer)
            .rotate()
            .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
          extension = "webp";
        }
      } catch {
        return NextResponse.json(
          { error: `File "${file.name}" is not a valid image.` },
          { status: 400 }
        );
      }

      const filename = `${timestamp}-${baseName}-${shortId}.${extension}`;
      const destination = path.join(uploadsDir, filename);
      fs.writeFileSync(destination, outputBuffer);

      uploaded.push({
        url: `/api/uploads/${filename}`,
        filename,
        originalName: file.name,
        size: outputBuffer.length,
      });
    }

    return NextResponse.json({
      success: true,
      url: uploaded[0].url,
      files: uploaded,
    });
  } catch (err) {
    console.error("Image upload failed:", err);
    return NextResponse.json({ error: "Server error while uploading image." }, { status: 500 });
  }
}
