/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UploadCloud, Check, X, ShieldAlert, Image as ImageIcon, Tag, DollarSign, ExternalLink, RefreshCw, Plus, Trash } from "lucide-react";
import { CollectionFolder, ProductPost, UserSession } from "../types";
import { dbService } from "../services/dbService";
import { compressImage } from "../services/imageCompressor";

interface AdminUploadModalProps {
  collections: CollectionFolder[];
  onClose: () => void;
  onPostCreated: (product: Omit<ProductPost, "id" | "likesCount" | "commentsCount" | "createdAt" | "authorId" | "authorEmail">) => Promise<void>;
  user: UserSession;
}

// Preset visual suggestions to make uploading luxurious items instantly rewarding in the mockup sandbox
const SAMPLE_PRESETS = [
  {
    title: "Lightweight Cotton Linen Chinos",
    imageUrl: "https://images.unsplash.com/photo-1479064555552-3ef4979f8908?q=80&w=600&auto=format&fit=crop",
    price: "$39.00",
    affiliateLink: "https://amazon.com",
    folderId: "summer-clothes"
  },
  {
    title: "Eco-Linen Pastel Bikini Set",
    imageUrl: "https://images.unsplash.com/photo-1506152983158-b4a74a01c721?q=80&w=600&auto=format&fit=crop",
    price: "$29.99",
    affiliateLink: "https://amazon.com",
    folderId: "summer-clothes"
  },
  {
    title: "Premium Fleece Oversized Hoodie",
    imageUrl: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=600&auto=format&fit=crop",
    price: "$55.00",
    affiliateLink: "https://amazon.com",
    folderId: "winter-clothing"
  },
  {
    title: "Rugged Mountain Fleece Windbreaker",
    imageUrl: "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=600&auto=format&fit=crop",
    price: "$89.99",
    affiliateLink: "https://amazon.com",
    folderId: "winter-clothing"
  },
  {
    title: "Aesthetic Leather Desk Mat",
    imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=600&auto=format&fit=crop",
    price: "$28.00",
    affiliateLink: "https://amazon.com",
    folderId: "tech-gear"
  }
];

const SAMPLE_BLOG_PRESETS = [
  {
    title: "10 Essential Pieces for a Neutral Capsule Wardrobe",
    imageUrl: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=600&auto=format&fit=crop",
    price: "4 min read",
    affiliateLink: "https://medium.com",
    folderId: "articles-blogs",
    description: "In this blog, we examine how a capsule wardrobe with exact earth-tone hues can eliminate daily style friction. Learn about our top selections for lightweight knitwear, vintage tailored trousers, and leather boots."
  },
  {
    title: "The Ultimate Guide to Wool Layering in Deep Winter",
    imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=600&auto=format&fit=crop",
    price: "6 min read",
    affiliateLink: "https://medium.com",
    folderId: "articles-blogs",
    description: "Avoid looking bulky while staying perfectly warm. We breakdown high-grade double face wool jackets, heat-tech bases, and merino scarves in monochromatic tones for active cold elements."
  }
];

const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 Bytes";
  const k = 1014; // Standard format divider
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

export default function AdminUploadModal({ collections, onClose, onPostCreated, user }: AdminUploadModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [additionalImages, setAdditionalImages] = useState<string[]>([]);
  const [newAdditionalUrl, setNewAdditionalUrl] = useState("");
  const [additionalImageError, setAdditionalImageError] = useState("");
  
  const [affiliateLink, setAffiliateLink] = useState("");
  const [affiliateLink2, setAffiliateLink2] = useState("");
  const [affiliateLink3, setAffiliateLink3] = useState("");
  const [price, setPrice] = useState("");
  const [folderId, setFolderId] = useState(collections[0]?.id || "");
  const [fontColor, setFontColor] = useState("white");
  const [fontStyle, setFontStyle] = useState("sans");
  const [imageRatio, setImageRatio] = useState("tall");
  const [imageFit, setImageFit] = useState<"cover" | "contain">("cover");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Client-Side Image Compression configuration and reactive metrics states
  const [compressPreset, setCompressPreset] = useState<"low" | "medium" | "high" | "retina" | "none">("medium");
  const [mainImageStats, setMainImageStats] = useState<{
    originalSize: number;
    compressedSize: number;
    reductionRatio: number;
    originalWidth: number;
    originalHeight: number;
    compressedWidth: number;
    compressedHeight: number;
    durationMs: number;
    name: string;
  } | null>(null);

  // Auto detect image aspect ratio and select it by default, while keeping it customizable
  const [detectedRatio, setDetectedRatio] = useState<string | null>(null);

  useEffect(() => {
    if (!imageUrl) return;
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w && h) {
        const ratioStr = (w / h).toFixed(3);
        setDetectedRatio(ratioStr);
        setImageRatio(ratioStr);
      }
    };
    img.src = imageUrl;
  }, [imageUrl]);

  const currentFolder = collections.find(c => c.id === folderId);
  const isBlogFolder = currentFolder?.type === "blog";

  const applyPreset = (preset: any) => {
    setTitle(preset.title);
    setImageUrl(preset.imageUrl || "");
    setAdditionalImages([]);
    setPrice(preset.price || "");
    setAffiliateLink(preset.affiliateLink || "");
    setDescription(preset.description || "");
    setAffiliateLink2("");
    setAffiliateLink3("");
    setFontColor("white");
    setFontStyle("sans");
    setImageRatio("tall");
    // Bind matching category folder if exists in list
    if (collections.some(c => c.id === preset.folderId)) {
      setFolderId(preset.folderId);
    }
  };

  const handleFileChange = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Unsupported file type. Please select an image file.");
      return;
    }
    // Limit file size to 10MB just to keep storage clean
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("File size represents a high capacity load. Please select an image smaller than 10MB.");
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage("");

      let fileToUpload = file;
      if (compressPreset !== "none") {
        try {
          const compResult = await compressImage(file, compressPreset);
          fileToUpload = compResult.compressedFile;
          setMainImageStats({
            originalSize: compResult.originalSize,
            compressedSize: compResult.compressedSize,
            reductionRatio: compResult.reductionRatio,
            originalWidth: compResult.originalWidth,
            originalHeight: compResult.originalHeight,
            compressedWidth: compResult.compressedWidth,
            compressedHeight: compResult.compressedHeight,
            durationMs: compResult.durationMs,
            name: file.name
          });
        } catch (compErr) {
          console.warn("Client-side pre-compression failed, uploading original:", compErr);
          setMainImageStats(null);
        }
      } else {
        setMainImageStats(null);
      }

      const uploadedUrl = await dbService.uploadImage(fileToUpload, "posts");
      setImageUrl(uploadedUrl);
    } catch (err) {
      console.error("Cover photo upload failed:", err);
      setErrorMessage("Failed to upload cover image directly to Firebase Storage.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.isAdmin) {
      setErrorMessage("UNAUTHORIZED: Only yashbhatt748@gmail.com is permitted to publish posts.");
      return;
    }

    if (!title.trim() || !description.trim() || !imageUrl.trim() || !affiliateLink.trim() || !folderId) {
      setErrorMessage("Please complete all required fields accompanied by a folder selection.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");
      await onPostCreated({
        title: title.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        additionalImages: additionalImages.filter(img => img.trim() !== ""),
        affiliateLink: affiliateLink.trim(),
        affiliateLink2: affiliateLink2.trim() || undefined,
        affiliateLink3: affiliateLink3.trim() || undefined,
        price: price.trim() || (isBlogFolder ? "Read Article" : "$0.00"),
        folderId: folderId,
        fontColor,
        fontStyle,
        imageRatio,
        imageFit,
        type: isBlogFolder ? "blog" : "affiliate"
      });
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to catalog product posting.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="admin-upload-backdrop" className="fixed inset-0 z-50 overflow-y-auto bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        id="admin-upload-container" 
        className="relative bg-white w-full max-w-2xl rounded-3xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300"
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
          <div className="flex items-center gap-2">
            <div className="p-1 text-white bg-gradient-to-tr from-brand-instagram-pink to-brand-instagram-orange rounded-lg shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold font-display text-zinc-900 leading-tight">
                {isBlogFolder ? "Publish New Blog Post 📝" : "Catalog New Product 🛍️"}
              </h1>
              <p className="text-[10px] text-zinc-500 font-mono tracking-wide uppercase">
                {isBlogFolder ? "Blog Publisher • admin sandbox" : "Admin Upload • securely gated"}
              </p>
            </div>
          </div>
          <button 
            id="btn-close-upload-modal"
            onClick={onClose} 
            className="p-1 px-2 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Core Editor Workspace */}
        <div className="p-6 md:p-8 max-h-[80vh] overflow-y-auto space-y-6">
          {/* Quick Mock Presets Tab */}
          <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
            <h4 className="text-[10px] font-bold text-zinc-400 font-mono uppercase tracking-wider mb-2 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-brand-instagram-pink inline-block animate-spin-slow" /> 
              Sandbox Helpers: Fill {isBlogFolder ? "Blog Article" : "Product Form"} instantly
            </h4>
            <div className="flex flex-wrap gap-2">
              {(isBlogFolder ? SAMPLE_BLOG_PRESETS : SAMPLE_PRESETS).map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1.5 bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-medium rounded-xl transition cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Tag className="w-3 h-3 text-zinc-400" />
                  {preset.title.split(" ").slice(0, 4).join(" ")}...
                </button>
              ))}
            </div>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 p-3.5 bg-red-50 border border-red-100 text-red-700 rounded-2xl text-xs font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handlePublish} className="space-y-4">
            {/* Title / Folder Picker Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  {isBlogFolder ? "Blog Article Title *" : "Product Title / Name *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isBlogFolder ? "e.g. 10 Essentials for Capsule Style" : "e.g. Classic Cozy Teddy Coat"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-200 rounded-2s text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Target folder (Category) *</label>
                <select
                  required
                  value={folderId}
                  onChange={(e) => setFolderId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-200 rounded-2s text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                >
                  <option value="" disabled>Select Folder</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Price & Image URL Picker Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={`block text-xs font-semibold mb-1.5 font-display ${isBlogFolder ? "text-zinc-650" : "text-brand-instagram-pink"}`}>
                  {isBlogFolder ? "Primary Reference / Blog URL *" : "Primary Buy Link / CTA *"}
                </label>
                <input
                  type="url"
                  required
                  placeholder={isBlogFolder ? "e.g. https://medium.com/my-article" : "e.g. https://amazon.com/item-ref"}
                  value={affiliateLink}
                  onChange={(e) => setAffiliateLink(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-200 rounded-2s text-xs focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-650 mb-1.5">
                  {isBlogFolder ? "Read Time / Custom Tag (e.g. '5 min read')" : "Product Cost Tag"}
                </label>
                <input
                  type="text"
                  placeholder={isBlogFolder ? "e.g. 5 min read" : "e.g. $42.00"}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-4 py-2.5 border border-zinc-200 rounded-2s text-xs focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                />
              </div>
            </div>

            {/* Optional Additional Buy Links */}
            {!isBlogFolder && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Alternative Buy Link 2 (Optional)</label>
                  <input
                    type="url"
                    placeholder="e.g. Retailer 2 or alternative shop"
                    value={affiliateLink2}
                    onChange={(e) => setAffiliateLink2(e.target.value)}
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/3b focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Alternative Buy Link 3 (Optional)</label>
                  <input
                    type="url"
                    placeholder="e.g. Retailer 3 or luxury boutique link"
                    value={affiliateLink3}
                    onChange={(e) => setAffiliateLink3(e.target.value)}
                    className="w-full px-3.5 py-2 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/3b focus:border-transparent bg-white shadow-xs text-zinc-950 font-semibold"
                  />
                </div>
              </div>
            )}

            {/* Primary Product Image & Drag/Drop Upload Studio */}
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Product Image Cover *</label>

              {/* Client-side Image Compression config & Statistics panel */}
              <div className="mb-3 bg-zinc-50 p-3 rounded-2xl border border-zinc-200/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="text-[11px] font-bold text-zinc-900 flex items-center gap-1">
                      <span className="p-0.5 px-1 bg-rose-50 rounded-md text-brand-instagram-pink text-[9px]">⚡</span>
                      Scale-down Image Optimizer Preset
                    </h5>
                    <p className="text-[9px] text-zinc-500">Compress resolution & size instantly before storage uploads</p>
                  </div>
                  
                  {/* Optimizer toggle presets */}
                  <div className="flex flex-wrap gap-1 bg-zinc-200/40 p-0.5 rounded-lg border border-zinc-200">
                    {(["low", "medium", "high", "none"] as const).map((prst) => (
                      <button
                        key={prst}
                        type="button"
                        onClick={() => setCompressPreset(prst)}
                        className={`px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider font-mono font-bold transition-all ${
                          compressPreset === prst 
                            ? "bg-rose-500 text-white shadow-xs" 
                            : "text-zinc-600 hover:text-zinc-950"
                        }`}
                      >
                        {prst === "none" ? "Raw" : prst === "low" ? "Web Lite" : prst === "medium" ? "Med" : "Heavy"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Optimization Statistics banner if an image was compressed */}
                {mainImageStats && (
                  <div className="bg-emerald-50/70 border border-emerald-200/50 p-2.5 rounded-xl space-y-1.5 animate-in slide-in-from-top-1 duration-300">
                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-850">
                      <span className="flex items-center gap-1 font-mono">
                        <Check className="w-3 h-3 text-emerald-600" />
                        Optimizer Saved {mainImageStats.reductionRatio.toFixed(1)}%!
                      </span>
                      <span className="font-mono text-zinc-500 text-[8px]">
                        {mainImageStats.durationMs}ms
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[9px] text-emerald-900/90 font-mono">
                      <div>
                        <span className="text-zinc-400 block uppercase text-[7px] font-bold tracking-wider">Before:</span>
                        <span className="font-bold">{formatBytes(mainImageStats.originalSize)}</span> <span className="text-[8px] text-zinc-400 font-sans">({mainImageStats.originalWidth}x{mainImageStats.originalHeight})</span>
                      </div>
                      <div>
                        <span className="text-zinc-400 block uppercase text-[7px] font-bold tracking-wider">After:</span>
                        <span className="font-bold text-emerald-700">{formatBytes(mainImageStats.compressedSize)}</span> <span className="text-[8px] text-zinc-400 font-sans">({mainImageStats.compressedWidth}x{mainImageStats.compressedHeight})</span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-zinc-400 block uppercase text-[7px] font-bold tracking-wider">Net Savings:</span>
                        <span className="font-bold">-{formatBytes(mainImageStats.originalSize - mainImageStats.compressedSize)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {imageUrl ? (
                /* Dynamic Preview State with Live Thumbnail & Clear Controls */
                <div className="relative border border-zinc-200 rounded-2xl bg-zinc-50 p-4 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in duration-300">
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-zinc-100 overflow-hidden border border-zinc-200/60 shrink-0 shadow-xs">
                    <img 
                      src={imageUrl} 
                      alt="Uploaded preview" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setMainImageStats(null);
                      }}
                      className="absolute top-1 right-1 p-1.5 bg-black/70 hover:bg-black text-white rounded-full transition shadow-xs cursor-pointer"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  
                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">Image Loaded Successfully!</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 font-mono">
                      Active lookup cover image. You may also modify the direct source string below if you want to swap it:
                    </p>
                  </div>
                </div>
              ) : (
                /* Dynamic Drag and Drop / Local File Upload Selector Panel */
                <label
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  htmlFor="file-upload-input-field"
                  className={`border-2 border-dashed rounded-3xl p-6 sm:p-8 text-center transition-all duration-300 relative flex flex-col items-center justify-center cursor-pointer ${
                    isDragging 
                      ? "border-brand-instagram-pink bg-brand-instagram-pink/5 scale-[1.01]" 
                      : "border-zinc-200 hover:border-zinc-400 bg-zinc-50/50 hover:bg-zinc-50"
                  }`}
                >
                  {isUploading ? (
                    <div className="flex flex-col items-center justify-center p-4">
                      <RefreshCw className="w-8 h-8 text-brand-instagram-pink animate-spin mb-2" />
                      <p className="text-xs font-bold text-zinc-900">Uploading to Firebase Storage...</p>
                    </div>
                  ) : (
                    <>
                      <input
                        id="file-upload-input-field"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileChange(e.target.files[0]);
                          }
                        }}
                        className="hidden"
                      />
                      
                      <div className="p-3 bg-white rounded-full shadow-xs text-brand-instagram-pink mb-3 group-hover:scale-110 transition-transform duration-300">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      
                      <div className="space-y-1 z-0">
                        <p className="text-xs sm:text-sm font-bold text-zinc-950">
                          Drag &amp; drop your device image here
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          or <span className="text-brand-instagram-pink font-semibold underline underline-offset-2">browse your files</span> to select
                        </p>
                        <p className="text-[9px] text-zinc-400 font-mono pt-1">
                          Supports JPEG, PNG, WEBP, GIF up to 10MB
                        </p>
                      </div>
                    </>
                  )}
                </label>
              )}

              {/* URL paste input - ALWAYS visible so focus is never broken during typing or pasting */}
              <div className="mt-3 bg-zinc-50/50 p-3 rounded-2xl border border-zinc-100 flex flex-col gap-1.5">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Or Paste / Edit Image Cover URL:</span>
                <div className="flex gap-2 w-full">
                  <input
                    type="url"
                    placeholder="e.g. https://images.unsplash.com/photo-..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-white shadow-xs text-zinc-950 font-semibold"
                  />
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setMainImageStats(null);
                      }}
                      className="px-3 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 hover:text-black rounded-xl text-xs font-bold transition flex items-center justify-center shrink-0 cursor-pointer"
                      title="Clear image URL"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Carousel Images Studio */}
            <div className="space-y-3 bg-zinc-50/75 p-5 rounded-3xl border border-zinc-200/60">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-800">Additional Carousel Images</h4>
                  <p className="text-[10px] text-zinc-500">Add multiple extra images for a swipeable product carousel / lookbook gallery</p>
                </div>
                <span className="px-2 py-0.5 bg-zinc-200 text-zinc-650 text-[9px] font-black uppercase tracking-wider rounded-md font-mono">
                  {additionalImages.length} ADDED
                </span>
              </div>

              {/* Added Image Thumbnails Collection with dynamic entry transitions */}
              {additionalImages.length > 0 && (
                <div className="flex flex-wrap gap-3 p-3 bg-white border border-zinc-100 rounded-2xl">
                  {additionalImages.map((img, idx) => (
                    <div key={idx} className="relative w-16 h-20 rounded-xl bg-zinc-100 overflow-hidden border border-zinc-200 shrink-0 group shadow-xs">
                      <img 
                        src={img} 
                        alt={`Additional ${idx + 1}`} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={() => setAdditionalImages(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                        title="Remove image"
                      >
                        <Trash className="w-4 h-4 text-rose-200 hover:text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Interactive add options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* File Upload Trigger */}
                <div className="relative border border-zinc-200 bg-white rounded-2xl p-3 text-center flex flex-col items-center justify-center cursor-pointer hover:border-zinc-300 transition hover:bg-zinc-50/40">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        if (file.size > 10 * 1024 * 1024) {
                          setAdditionalImageError("Additional file size must be smaller than 10MB");
                          return;
                        }
                        try {
                          setAdditionalImageError("Initializing optimizer...");
                          let fileToUpload = file;
                          
                          if (compressPreset !== "none") {
                            try {
                              setAdditionalImageError("Scaling & Compressing...");
                              const compResult = await compressImage(file, compressPreset);
                              fileToUpload = compResult.compressedFile;
                              const ratioSaved = compResult.reductionRatio.toFixed(0);
                              setAdditionalImageError(`Uploading compressed (${ratioSaved}% saved)...`);
                            } catch (compErr) {
                              console.warn("Compression missed on additional image:", compErr);
                            }
                          } else {
                            setAdditionalImageError("Uploading original image...");
                          }

                          const url = await dbService.uploadImage(fileToUpload, "posts");
                          setAdditionalImages(prev => [...prev, url]);
                          setAdditionalImageError("");
                        } catch (err) {
                          setAdditionalImageError("Failed to upload additional image.");
                        }
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex items-center gap-2 text-[11px] font-bold text-zinc-600">
                    <UploadCloud className="w-4 h-4 text-brand-instagram-pink" />
                    <span>Upload from device</span>
                  </div>
                </div>

                {/* Paste URL Input bar */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Paste secondary image link..."
                    value={newAdditionalUrl}
                    onChange={(e) => setNewAdditionalUrl(e.target.value)}
                    className="flex-1 px-3 py-2 border border-zinc-200 rounded-2xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-white shadow-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newAdditionalUrl.trim()) {
                          setAdditionalImages(prev => [...prev, newAdditionalUrl.trim()]);
                          setNewAdditionalUrl("");
                          setAdditionalImageError("");
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newAdditionalUrl.trim()) {
                        setAdditionalImages(prev => [...prev, newAdditionalUrl.trim()]);
                        setNewAdditionalUrl("");
                        setAdditionalImageError("");
                      }
                    }}
                    className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-2xl text-xs font-bold transition flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {additionalImageError && (
                <p className="text-[10px] text-red-500 font-semibold">{additionalImageError}</p>
              )}
            </div>

            {/* Custom Post-Level Aesthetics selectors */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
              <div>
                <label className="block text-[10px] font-bold text-zinc-550 uppercase tracking-wider mb-1.5">Font Color</label>
                <select
                  value={fontColor}
                  onChange={(e) => setFontColor(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink text-zinc-950 font-semibold"
                >
                  <option value="white">Standard (Onyx/White)</option>
                  <option value="rose">Neon Rose Red</option>
                  <option value="blue">Electric Sky Blue</option>
                  <option value="emerald">Mint Emerald Green</option>
                  <option value="amber">Warm Amber Gold</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-550 uppercase tracking-wider mb-1.5">Font Style</label>
                <select
                  value={fontStyle}
                  onChange={(e) => setFontStyle(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink text-zinc-950 font-semibold"
                >
                  <option value="sans">Modern Sans</option>
                  <option value="serif">Classy Serif</option>
                  <option value="mono">Tech Mono</option>
                  <option value="grotesk">Bold Grotesk</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-550 uppercase tracking-wider mb-1.5">{isBlogFolder ? "Aspect Ratio" : "Image Ratio"}</label>
                <select
                  value={imageRatio}
                  onChange={(e) => setImageRatio(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink font-mono text-zinc-950 font-semibold"
                >
                  <option value="auto">Auto-Fit (Pinterest Masonry)</option>
                  {detectedRatio && (
                    <option value={detectedRatio}>Auto ({detectedRatio})</option>
                  )}
                  <option value="square">1:1 Square</option>
                  <option value="portrait">4:5 Portrait</option>
                  <option value="tall">2:3 Tall</option>
                  <option value="wide">16:9 Wide</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-550 uppercase tracking-wider mb-1.5">Scale Mode</label>
                <select
                  value={imageFit}
                  onChange={(e) => setImageFit(e.target.value as "cover" | "contain")}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink font-mono text-zinc-950 font-semibold"
                >
                  <option value="cover">Crop to Fit (Cover)</option>
                  <option value="contain">Keep Full (Contain)</option>
                </select>
              </div>
            </div>

            {/* Dynamic Interactive Aspect Ratio Fine-Tuner */}
            <div className="bg-zinc-50 border border-zinc-150 p-3.5 rounded-2xl text-left">
              <div className="flex justify-between items-center text-[9px] font-black tracking-widest text-zinc-500 uppercase font-mono mb-2">
                <span>FINE-TUNE MULTI-PROPORTIONAL RATIO</span>
                <span className="text-brand-instagram-pink text-xs font-black">{Number(imageRatio) ? Number(imageRatio).toFixed(2) : imageRatio}</span>
              </div>
              <input
                type="range"
                min="0.40"
                max="2.50"
                step="0.05"
                value={Number(imageRatio) || 1.0}
                onChange={(e) => setImageRatio(e.target.value)}
                className="w-full h-1 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-brand-instagram-pink"
              />
              <p className="text-[8px] text-zinc-400 mt-1 font-sans">Slide left for tall Pinterest models, right for wide landscape cards. Instantly responsive!</p>
            </div>

            {/* Custom Description text box */}
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                {isBlogFolder ? "Article Body / Deep Writing Content *" : "Description / About Product *"}
              </label>
              <textarea
                required
                rows={isBlogFolder ? 10 : 4}
                placeholder={isBlogFolder ? "Draft your fashion article, trend details, outfit recipes, or styling guide here. Supports standard formatting paragraphs." : "Discuss the fit, fabric quality, styling recommendations, and why you curated this affiliate product."}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 border border-zinc-200 rounded-2s text-xs focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink focus:border-transparent bg-white resize-none shadow-xs text-zinc-950 font-semibold"
              />
            </div>

            {/* Bottom Form Actions */}
            <div className="flex gap-3 justify-end pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-black hover:bg-zinc-800 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md cursor-pointer"
              >
                {loading ? "Publishing..." : (isBlogFolder ? "Publish Blog Post" : "Publish to Shop")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
