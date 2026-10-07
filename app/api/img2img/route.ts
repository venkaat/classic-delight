import { NextResponse } from "next/server";
import sharp from "sharp";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const image = formData.get("image") as File | null;
    const prompt = (formData.get("prompt") as string) || "Luxury pleated curtains in warm beige";
    const curtainType = (formData.get("curtainType") as string) || "Pleated Curtains";
    const colorName = (formData.get("colorName") as string) || "Warm Beige";
    const colorHex = (formData.get("colorHex") as string) || "#D8C9B5";
    const windowBoxJson = formData.get("windowBox") as string | null;

    let originalBuffer: Buffer | null = null;
    let windowBox: { x: number; y: number; width: number; height: number } | null = null;

    if (image && typeof image === "object" && typeof image.arrayBuffer === "function") {
      const arrayBuffer = await image.arrayBuffer();
      originalBuffer = Buffer.from(arrayBuffer);
    }

    if (windowBoxJson) {
      try {
        windowBox = JSON.parse(windowBoxJson);
      } catch (e) {
        console.warn("Invalid windowBox JSON:", windowBoxJson);
      }
    }

    // Prompt for generating high-resolution realistic curtain texture/drapes
    const curtainPrompt = `${curtainType} in ${colorName} (${colorHex}), realistic fabric draping, elegant pleats and folds, photorealistic texture, indoor architectural lighting, 8k resolution masterwork, clean window styling.`;

    let generatedCurtainBuffer: Buffer | null = null;

    // 1. Try Azure FLUX.2-flex
    const azureEndpoints = [
      process.env.AZURE_FLUX_ENDPOINT,
      "https://vvvvkt-6244-resource.services.ai.azure.com/providers/blackforestlabs/v1/flux-2-flex?api-version=preview",
      "https://roster.azure-api.net/vvvvkt-6244-resource",
    ].filter(Boolean) as string[];

    const azureKey = process.env.AZURE_FLUX_API_KEY;

    if (azureKey) {
      for (const endpointUrl of azureEndpoints) {
        try {
          console.log(`Calling Azure FLUX.2-flex at: ${endpointUrl}`);
          const azureRes = await fetch(endpointUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "api-key": azureKey,
              "Ocp-Apim-Subscription-Key": azureKey,
            },
            body: JSON.stringify({
              prompt: curtainPrompt,
              model: "FLUX.2-flex",
              width: 1024,
              height: 1024,
              n: 1,
            }),
          });

          if (azureRes.ok) {
            const data = await azureRes.json();
            const b64 = data.data?.[0]?.b64_json || data.images?.[0]?.b64_json;
            if (b64) {
              generatedCurtainBuffer = Buffer.from(b64, "base64");
              console.log("Successfully generated curtain with FLUX.2-flex!");
              break;
            }
          }
        } catch (err: any) {
          console.warn(`Azure FLUX request failed:`, err.message || err);
        }
      }
    }

    // 2. High-Performance Fallback
    if (!generatedCurtainBuffer) {
      try {
        console.log("Using High-Performance AI Fallback for curtain generation...");
        const seed = Math.floor(Math.random() * 1000000);
        const polUrl = `https://image.pollinations.ai/p/${encodeURIComponent(curtainPrompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
        const polRes = await fetch(polUrl);
        if (polRes.ok) {
          const ab = await polRes.arrayBuffer();
          generatedCurtainBuffer = Buffer.from(ab);
        }
      } catch (err) {
        console.error("AI Fallback failed:", err);
      }
    }

    if (!generatedCurtainBuffer) {
      return NextResponse.json(
        { error: "AI curtain generation failed. Please try again." },
        { status: 500 }
      );
    }

    // 3. Mask-Based Window Inpainting & Composite
    // If an original room image is provided, composite the generated curtains strictly into the window box
    if (originalBuffer) {
      try {
        const origMetadata = await sharp(originalBuffer).metadata();
        const origWidth = origMetadata.width || 1200;
        const origHeight = origMetadata.height || 800;

        // Calculate window coordinates in pixels
        const boxNorm = windowBox || { x: 0.22, y: 0.08, width: 0.56, height: 0.76 };
        const winX = Math.max(0, Math.round(boxNorm.x * origWidth));
        const winY = Math.max(0, Math.round(boxNorm.y * origHeight));
        const winW = Math.min(origWidth - winX, Math.round(boxNorm.width * origWidth));
        const winH = Math.min(origHeight - winY, Math.round(boxNorm.height * origHeight));

        if (winW > 10 && winH > 10) {
          console.log(`Inpainting into window box: x=${winX}, y=${winY}, w=${winW}, h=${winH}`);

          // Resize generated curtain to fit the window opening
          const resizedCurtain = await sharp(generatedCurtainBuffer)
            .resize(winW, winH, { fit: "cover" })
            .png()
            .toBuffer();

          // Composite the curtain strictly onto the original room photo
          const inpaintComposite = await sharp(originalBuffer)
            .composite([
              {
                input: resizedCurtain,
                top: winY,
                left: winX,
                blend: "over",
              },
            ])
            .png()
            .toBuffer();

          return new Response(new Uint8Array(inpaintComposite), {
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        }
      } catch (inpaintErr: any) {
        console.error("Inpainting composite error:", inpaintErr);
      }
    }

    // Fallback: return generated curtain directly if no original image or inpainting error
    return new Response(new Uint8Array(generatedCurtainBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error: any) {
    console.error("SERVER ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}