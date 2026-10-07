"use client";

import { useState, useRef, useEffect } from "react";
import { 
  UploadCloud, 
  Sparkles, 
  RefreshCw, 
  Download, 
  Image as ImageIcon, 
  X, 
  Check, 
  Palette,
  Eye,
  Maximize2,
  Sliders,
  Move
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import FloatingCTA from "../components/FloatingCTA";

const CURTAIN_TYPES = [
  "Pleated Curtains",
  "Eyelet / Grommet Curtains",
  "Ripple Fold Curtains",
  "Linen Sheer Curtains",
  "Blackout Drapes",
  "Roman Blinds",
  "Roller Blinds",
  "Wooden Venetian Blinds",
];

const COLOR_PALETTE = [
  { name: "Warm Beige", hex: "#D8C9B5" },
  { name: "Royal Navy Blue", hex: "#1F305E" },
  { name: "Emerald Green", hex: "#046307" },
  { name: "Charcoal Grey", hex: "#3A3A3A" },
  { name: "Alabaster White", hex: "#F5F5F0" },
  { name: "Creamy Ivory", hex: "#FFFDF6" },
  { name: "Terracotta Rust", hex: "#C17F5F" },
  { name: "Dusty Rose", hex: "#C08A8A" },
  { name: "Champagne Gold", hex: "#D4AF37" },
  { name: "Soft Caramel", hex: "#C68B59" },
  { name: "Sage Mist", hex: "#8F9779" },
  { name: "Teal Ocean", hex: "#1B4D4F" },
];

const DEMO_ROOM = "/images/visualizer/demo-room.png";

export default function VisualizerPage() {
  const [uploadedImage, setUploadedImage] = useState<string>(DEMO_ROOM);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [curtainType, setCurtainType] = useState<string>("Pleated Curtains");
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_PALETTE[0].name);
  const [selectedColorHex, setSelectedColorHex] = useState<string>(COLOR_PALETTE[0].hex);
  const [customColor, setCustomColor] = useState<string>("#D8C9B5");
  const [customText, setCustomText] = useState<string>("");

  // Normalized window box: x, y, width, height (0 to 1)
  const [windowBox, setWindowBox] = useState({ x: 0.22, y: 0.08, width: 0.56, height: 0.76 });

  const [loading, setLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [isComparingOriginal, setIsComparingOriginal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // Load demo room blob on initial load if needed
  useEffect(() => {
    fetch(DEMO_ROOM)
      .then((res) => res.blob())
      .then((blob) => {
        const file = new File([blob], "demo-room.png", { type: "image/png" });
        setUploadedFile(file);
      })
      .catch(() => {});
  }, []);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedImage(url);
    setUploadedFile(file);
    setGeneratedImage("");
    setError("");
  };

  const handleColorSelect = (color: { name: string; hex: string }) => {
    setSelectedColor(color.name);
    setSelectedColorHex(color.hex);
    setCustomColor(color.hex);
  };

  const handleCustomColorChange = (hex: string) => {
    setCustomColor(hex);
    setSelectedColorHex(hex);
    setSelectedColor("Custom Shade (" + hex.toUpperCase() + ")");
  };

  const handleInpaintWithAI = async () => {
    setLoading(true);
    setError("");
    setGeneratedImage("");

    try {
      const formData = new FormData();
      if (uploadedFile) {
        formData.append("image", uploadedFile);
      }
      formData.append("curtainType", curtainType);
      formData.append("colorName", selectedColor);
      formData.append("colorHex", selectedColorHex);
      formData.append("windowBox", JSON.stringify(windowBox));
      formData.append(
        "prompt",
        `${curtainType} in ${selectedColor} (${selectedColorHex})${
          customText ? `, ${customText}` : ""
        }`
      );

      const response = await fetch("/api/img2img", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to generate inpainting. Please try again.");
      }

      const blob = await response.blob();
      const imageUrl = URL.createObjectURL(blob);
      setGeneratedImage(imageUrl);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during AI inpainting.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-black min-h-screen text-neutral-100 selection:bg-amber-500/30">
      <Header />

      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        
        {/* Title Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Mask-Based Window Inpainting Studio
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-amber-100 bg-clip-text text-transparent mb-3">
            AI Window Inpainter
          </h1>
          <p className="text-neutral-400 text-sm md:text-base">
            Upload your room photo, select a curtain style and color. AI inpaints <strong>only the window area</strong> while preserving 100% of your walls, furniture, and surroundings.
          </p>
        </div>

        {/* Studio Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Controls Panel (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* 1. Upload Room Photo */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-3xl p-5 shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  1. Room Photo
                </label>
                {uploadedImage !== DEMO_ROOM && (
                  <button
                    onClick={() => {
                      setUploadedImage(DEMO_ROOM);
                      fetch(DEMO_ROOM)
                        .then((r) => r.blob())
                        .then((b) => setUploadedFile(new File([b], "demo-room.png", { type: "image/png" })));
                    }}
                    className="text-xs text-neutral-400 hover:text-amber-400 transition-colors"
                  >
                    Reset to Demo Room
                  </button>
                )}
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold py-3 px-4 rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                >
                  <UploadCloud className="w-4 h-4 text-amber-400" />
                  {uploadedImage === DEMO_ROOM ? "Upload Your Room Photo" : "Change Room Photo"}
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>

            {/* 2. Select Curtain Type */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-3xl p-5 shadow-xl backdrop-blur-xl">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2 mb-3">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                2. Choose Curtain / Blind Type
              </label>

              <div className="grid grid-cols-2 gap-2 mb-3">
                {CURTAIN_TYPES.map((type) => {
                  const isSelected = curtainType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setCurtainType(type)}
                      className={`text-left p-2.5 rounded-xl border text-xs font-medium transition-all duration-200 flex items-center justify-between ${
                        isSelected
                          ? "bg-amber-500/10 border-amber-500 text-amber-300 shadow-sm"
                          : "bg-neutral-950/70 border-neutral-800 text-neutral-300 hover:bg-neutral-800/60"
                      }`}
                    >
                      <span>{type}</span>
                      {isSelected && <Check className="w-3 h-3 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Extra specifications */}
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Optional notes (e.g. floor-to-ceiling, sheer backing, golden eyelets)..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* 3. Choose Color Palette */}
            <div className="bg-neutral-900/80 border border-neutral-800 rounded-3xl p-5 shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  3. Select Curtain Color
                </label>
                <span className="text-[11px] font-semibold text-neutral-300 bg-neutral-950 px-2 py-0.5 rounded-md border border-neutral-800">
                  {selectedColor}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2 mb-3">
                {COLOR_PALETTE.map((color) => {
                  const isSelected = selectedColorHex.toLowerCase() === color.hex.toLowerCase();
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => handleColorSelect(color)}
                      title={color.name}
                      className={`h-9 rounded-xl border transition-all duration-200 relative flex items-center justify-center ${
                        isSelected
                          ? "scale-110 border-white shadow-[0_0_12px_rgba(245,158,11,0.5)] z-10"
                          : "border-neutral-700 hover:scale-105 opacity-85 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    >
                      {isSelected && (
                        <Check className={`w-3.5 h-3.5 ${
                          color.hex === "#F5F5F0" || color.hex === "#FFFDF6" ? "text-black" : "text-white"
                        }`} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Custom Color Selector */}
              <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between">
                <span className="text-xs text-neutral-400">Custom Color Picker:</span>
                <div className="flex items-center gap-2">
                  <label className="w-7 h-7 rounded-lg border border-neutral-700 cursor-pointer overflow-hidden relative block shadow-sm">
                    <div className="w-full h-full" style={{ backgroundColor: customColor }} />
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => handleCustomColorChange(e.target.value)}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs font-mono text-amber-400 font-semibold">
                    {customColor.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-2xl">
                {error}
              </div>
            )}

            {/* Generate Action Button */}
            <button
              onClick={handleInpaintWithAI}
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-neutral-950 font-bold py-4 px-6 rounded-2xl shadow-xl shadow-amber-500/10 hover:shadow-amber-500/20 disabled:opacity-50 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Inpainting Curtains onto Window...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Inpaint Curtains onto Window
                </>
              )}
            </button>

          </div>

          {/* RIGHT: Inpainting Stage & Output (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Top Toolbar */}
            <div className="flex items-center justify-between bg-neutral-900/80 border border-neutral-800 p-3.5 rounded-2xl backdrop-blur-xl">
              <div className="flex items-center gap-2">
                {generatedImage && (
                  <button
                    onClick={() => setIsComparingOriginal(!isComparingOriginal)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                      isComparingOriginal
                        ? "bg-amber-500 text-neutral-950 border-amber-500 font-bold"
                        : "bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-700"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isComparingOriginal ? "Showing Original Room" : "Compare Before / After"}
                  </button>
                )}
                <span className="text-xs text-neutral-400 font-medium hidden sm:inline">
                  {generatedImage ? "✨ Window Inpainted with AI" : "🎯 Target Window Region"}
                </span>
              </div>

              {generatedImage && (
                <a
                  href={generatedImage}
                  download={`classic-delight-${curtainType.toLowerCase().replace(/\s+/g, "-")}.png`}
                  className="px-3.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all border border-neutral-700 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" /> Download HD
                </a>
              )}
            </div>

            {/* Interactive Canvas / Image Display */}
            <div
              ref={imageContainerRef}
              className="relative w-full aspect-video rounded-3xl overflow-hidden bg-neutral-950 border border-neutral-800/90 shadow-2xl"
            >
              {/* Display Image (Generated Result or Original Room) */}
              <img
                src={
                  generatedImage && !isComparingOriginal
                    ? generatedImage
                    : uploadedImage
                }
                alt="Room Canvas"
                className="w-full h-full object-cover"
              />

              {/* Window Target Box Guide (Shown when not generated or when positioning) */}
              {!generatedImage && (
                <div
                  style={{
                    position: "absolute",
                    left: `${windowBox.x * 100}%`,
                    top: `${windowBox.y * 100}%`,
                    width: `${windowBox.width * 100}%`,
                    height: `${windowBox.height * 100}%`,
                  }}
                  className="border-2 border-dashed border-amber-400 bg-amber-500/15 rounded-xl pointer-events-none transition-all flex flex-col items-center justify-between p-2 shadow-[0_0_20px_rgba(245,158,11,0.3)] animate-pulse"
                >
                  <span className="bg-amber-500 text-neutral-950 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider shadow">
                    Window Inpainting Target
                  </span>
                  <span className="text-[10px] text-amber-200 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-md font-medium">
                    {curtainType} · {selectedColor}
                  </span>
                </div>
              )}

              {/* Loading Spinner Overlay */}
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm z-30">
                  <div className="flex flex-col items-center gap-3 bg-neutral-900/90 p-6 rounded-2xl border border-neutral-800 shadow-2xl text-center">
                    <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
                    <div>
                      <h4 className="text-sm font-bold text-neutral-200">
                        Inpainting {curtainType}...
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1">
                        Preserving walls & furniture, styling window only...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Status Floating Pill */}
              <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-md border border-white/10 px-3 py-1 rounded-xl text-[11px] font-semibold text-neutral-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                {generatedImage ? "Transformation Complete (100% Surroundings Preserved)" : "Ready to Inpaint"}
              </div>
            </div>

            {/* Explanation Note */}
            <div className="bg-neutral-900/50 border border-neutral-800/80 rounded-2xl p-4 text-xs text-neutral-400 flex items-center justify-between">
              <span>
                🔒 <strong>Approach A Active:</strong> The AI inpainting pipeline modifies only the window region. All room furnishings, walls, and lighting remain 100% untouched.
              </span>
            </div>

          </div>

        </div>

      </div>

      <Footer />
      <FloatingCTA />
    </main>
  );
}