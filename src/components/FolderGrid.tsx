/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { FolderPlus, FolderOpen, Check, Sparkles, Folder, Image as ImageIcon, X, Compass, Pencil, Trash2 } from "lucide-react";
import { CollectionFolder, UserSession } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { dbService } from "../services/dbService";
import ProgressiveImage from "./ProgressiveImage";

interface FolderGridProps {
  collections: CollectionFolder[];
  activeFolderId: string | null;
  onSelectFolder: (id: string | null) => void;
  user: UserSession;
  onCreateFolder: (name: string, description: string, imageUrl?: string, fontColor?: string, fontStyle?: string, imageRatio?: string, type?: "affiliate" | "blog", imageFit?: "cover" | "contain") => Promise<void>;
  onUpdateFolder?: (id: string, name: string, description: string, imageUrl?: string, fontColor?: string, fontStyle?: string, imageRatio?: string, type?: "affiliate" | "blog", imageFit?: "cover" | "contain") => Promise<void>;
  onDeleteFolder?: (id: string) => Promise<void>;
  layoutGridClass?: string;
}

// Beautiful stock aesthetic photo presets for fast folder creation
const PRESET_FOLDER_COVERS = [
  { name: "Sun Style", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=600&auto=format&fit=crop" },
  { name: "Winter Layers", url: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=600&auto=format&fit=crop" },
  { name: "Desk Mat", url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=600&auto=format&fit=crop" },
  { name: "Bags & Tech", url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop" }
];

export default function FolderGrid({ 
  collections, 
  activeFolderId, 
  onSelectFolder, 
  user,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
  layoutGridClass
}: FolderGridProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [newFolderImage, setNewFolderImage] = useState("");
  const [newFolderFontColor, setNewFolderFontColor] = useState("white");
  const [newFolderFontStyle, setNewFolderFontStyle] = useState("sans");
  const [newFolderImageRatio, setNewFolderImageRatio] = useState("wide");
  const [newFolderImageFit, setNewFolderImageFit] = useState<"cover" | "contain">("cover");
  const [newFolderType, setNewFolderType] = useState<"affiliate" | "blog">("affiliate");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [folderUploading, setFolderUploading] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Edit fields state
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editFontColor, setEditFontColor] = useState("white");
  const [editFontStyle, setEditFontStyle] = useState("sans");
  const [editImageRatio, setEditImageRatio] = useState("wide");
  const [editFolderImageFit, setEditFolderImageFit] = useState<"cover" | "contain">("cover");
  const [editFolderType, setEditFolderType] = useState<"affiliate" | "blog">("affiliate");
  const [isDraggingEdit, setIsDraggingEdit] = useState(false);

  // Convert folder cover ratios to styles
  const getFolderImageStyle = (ratio: string | undefined) => {
    if (!ratio) return { className: "aspect-[16/9]", style: {} };
    const presets: Record<string, string> = {
      square: "aspect-square",
      portrait: "aspect-[4/5]",
      tall: "aspect-[2/3]",
      wide: "aspect-[16/9]"
    };
    if (presets[ratio]) {
      return { className: presets[ratio], style: {} };
    }
    return { className: "", style: { aspectRatio: ratio } };
  };

  // Convert folder cover ratios to CSS Bento Grid spans (Instagram Explore bento look)
  const getFolderGridSpan = (ratio: string | undefined): string => {
    if (!ratio) {
      return "col-span-1 row-span-1";
    }
    if (ratio === "wide") {
      return "col-span-2 row-span-1";
    }
    if (ratio === "square") {
      return "col-span-1 row-span-1";
    }
    if (ratio === "portrait") {
      return "col-span-1 row-span-2";
    }
    if (ratio === "tall") {
      return "col-span-1 row-span-2";
    }
    if (ratio === "auto") {
      return "col-span-1 row-span-1";
    }
    
    // Parse custom numeric ratios detected automatically
    const numeric = parseFloat(ratio);
    if (!isNaN(numeric)) {
      if (numeric >= 1.35) {
        return "col-span-2 row-span-1";
      } else if (numeric <= 0.85) {
        return "col-span-1 row-span-2";
      }
    }
    return "col-span-1 row-span-1";
  };

  // Auto detect cover image ratio for new folders
  const [detectedCreateRatio, setDetectedCreateRatio] = useState<string | null>(null);

  useEffect(() => {
    if (!newFolderImage) return;
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w && h) {
        const ratioStr = (w / h).toFixed(3);
        setDetectedCreateRatio(ratioStr);
        setNewFolderImageRatio(ratioStr);
      }
    };
    img.src = newFolderImage;
  }, [newFolderImage]);

  // Auto detect cover image ratio for edited folders
  const [detectedEditRatio, setDetectedEditRatio] = useState<string | null>(null);

  useEffect(() => {
    if (!editImage) return;
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w && h) {
        const ratioStr = (w / h).toFixed(3);
        setDetectedEditRatio(ratioStr);
        
        const originalFolder = collections.find(c => c.id === editingFolderId);
        if (!originalFolder || editImage !== originalFolder.imageUrl || !originalFolder.imageRatio) {
          setEditImageRatio(ratioStr);
        }
      }
    };
    img.src = editImage;
  }, [editImage, editingFolderId, collections]);

  const handleFileChange = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setFeedback("Unsupported file type. Please select an image file.");
      return;
    }
    // Set 10MB limit limit
    if (file.size > 10 * 1024 * 1024) {
      setFeedback("File represents high size. Please select an image smaller than 10MB.");
      return;
    }

    try {
      setFolderUploading(true);
      setFeedback("");
      const url = await dbService.uploadImage(file, "collections");
      setNewFolderImage(url);
    } catch (err) {
      console.error("Folder image upload failed:", err);
      setFeedback("Failed to upload folder image.");
    } finally {
      setFolderUploading(false);
    }
  };

  const handleEditFileChange = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setFeedback("Unsupported file type. Please select an image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFeedback("File represents high size. Please select an image smaller than 10MB.");
      return;
    }

    try {
      setFolderUploading(true);
      setFeedback("");
      const url = await dbService.uploadImage(file, "collections");
      setEditImage(url);
    } catch (err) {
      console.error("Folder edit image upload failed:", err);
      setFeedback("Failed to upload updated folder image.");
    } finally {
      setFolderUploading(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      setLoading(true);
      setFeedback("");
      await onCreateFolder(
        newFolderName.trim(), 
        newFolderDesc.trim(), 
        newFolderImage.trim() || undefined,
        newFolderFontColor,
        newFolderFontStyle,
        newFolderImageRatio,
        newFolderType,
        newFolderImageFit
      );
      setNewFolderName("");
      setNewFolderDesc("");
      setNewFolderImage("");
      setNewFolderFontColor("white");
      setNewFolderFontStyle("sans");
      setNewFolderImageRatio("wide");
      setNewFolderImageFit("cover");
      setNewFolderType("affiliate");
      setIsCreating(false);
      setFeedback("Category folder created successfully!");
      setTimeout(() => setFeedback(""), 3000);
    } catch (err: any) {
      setFeedback(err.message || "Failed to create folder");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="folders-vertical-workspace" className="w-full space-y-6">
      
      {/* Responsive layout density grid for mobile, tablet, laptop, and desktop views */}
      <div className={layoutGridClass || "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 auto-rows-[160px] sm:auto-rows-[210px] md:auto-rows-[240px] lg:auto-rows-[260px] grid-flow-dense w-full mx-auto"}>
        
        {/* ALL ITEMS CARD (SQUARE) */}
        <div 
          id="item-folder-card-all"
          onClick={() => onSelectFolder(null)}
          className={`col-span-2 row-span-1 sm:row-span-2 h-full w-full rounded-[32px] overflow-hidden relative group cursor-pointer transition-all duration-500 shadow-md transform hover:-translate-y-1 ${
            activeFolderId === null
              ? "ring-4 ring-rose-500 ring-offset-4"
              : "border border-zinc-200/60 hover:shadow-lg"
          }`}
        >
          {/* Default ambient workspace background fallback */}
          <div className="absolute inset-0 bg-zinc-900">
            <img 
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=600&auto=format&fit=crop"
              alt="All Curated Items"
              className="w-full h-full object-cover opacity-70 group-hover:opacity-85 group-hover:scale-105 transition-all duration-700"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Core Contrast Gradient For Readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex flex-col justify-end p-6 sm:p-8" />

          {/* Selection state icon indicator (Top Rail) */}
          <div className="absolute top-5 right-5 z-10 font-sans">
            {activeFolderId === null ? (
              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[10px] uppercase font-black tracking-widest rounded-full shadow-md animate-pulse">
                <Check className="w-3.5 h-3.5" />
                Selected
              </span>
            ) : (
              <span className="p-2.5 bg-black/40 text-white/90 backdrop-blur-md rounded-full shadow-sm hover:bg-black/60 transition flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </span>
            )}
          </div>

          {/* Text Info footer absolute layer */}
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 z-10 text-white space-y-2 text-left">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-rose-500/25 text-white rounded-xl backdrop-blur-md shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black tracking-wider uppercase text-rose-400 font-mono">
                Featured Universal
              </span>
            </div>
            
            <div>
              <h4 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white leading-tight">All Curated Items</h4>
              <p className="text-xs text-zinc-300 font-sans mt-1 line-clamp-2">
                Browse through the complete lookbook spanning technology, cozy apparel, active outdoor styles, and retro elements.
              </p>
            </div>
          </div>
        </div>

        {/* CUSTOM FOLDERS CARDS (SQUARE STACKED) */}
        {collections.map((coll) => {
          const isSelected = activeFolderId === coll.id;
          // Use default aesthetic images if imageUrl is missing from database schema
          const fallbackImg = coll.id === "summer-clothes" 
            ? "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=600&auto=format&fit=crop"
            : coll.id === "winter-clothing"
            ? "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=600&auto=format&fit=crop"
            : coll.id === "tech-gear"
            ? "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=600&auto=format&fit=crop"
            : "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=600&auto=format&fit=crop";

          const coverSource = coll.imageUrl || fallbackImg;

          // Compute custom fonts and typography colors chosen by the administrator
          const fontStyleClass = {
            sans: "font-sans",
            serif: "font-serif",
            mono: "font-mono font-bold tracking-tight",
            grotesk: "font-display uppercase italic tracking-tighter"
          }[coll.fontStyle || "sans"] || "font-sans";

          const fontColorClass = {
            white: "text-white",
            rose: "text-rose-400",
            blue: "text-sky-300",
            emerald: "text-emerald-300",
            amber: "text-amber-300"
          }[coll.fontColor || "white"] || "text-white";

          const ratioInfo = getFolderImageStyle(coll.imageRatio);
          const spanClass = getFolderGridSpan(coll.imageRatio);

          return (
            <div 
              key={coll.id}
              id={`item-folder-card-${coll.id}`}
              onClick={() => onSelectFolder(coll.id)}
              className={`${spanClass} h-full w-full rounded-[32px] overflow-hidden relative group cursor-pointer transition-all duration-500 shadow-md transform hover:-translate-y-1 ${
                isSelected
                  ? "ring-4 ring-rose-500 ring-offset-4"
                  : "border border-zinc-200/60 hover:shadow-lg"
              }`}
            >
              <ProgressiveImage
                src={coverSource}
                alt={coll.name}
                containerClassName="absolute inset-0 bg-zinc-900 flex items-center justify-center"
                className={`w-full h-full opacity-75 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700 ${
                  coll.imageFit === "contain" ? "object-contain p-4" : "object-cover"
                }`}
              />

              {/* Core contrast scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex flex-col justify-end" />

              {/* Selection Status Tag & Admin Operations overlay */}
              <div className="absolute top-5 right-5 z-20 flex items-center gap-1.5 font-sans">
                {user.isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(coll.id);
                        setEditName(coll.name);
                        setEditDesc(coll.description);
                        setEditImage(coll.imageUrl || "");
                        setEditFontColor(coll.fontColor || "white");
                        setEditFontStyle(coll.fontStyle || "sans");
                        setEditImageRatio(coll.imageRatio || "wide");
                        setEditFolderImageFit(coll.imageFit || "cover");
                        setEditFolderType(coll.type || "affiliate");
                        setIsCreating(false);
                      }}
                      className="p-2.5 bg-black/60 hover:bg-black text-white/95 backdrop-blur-md rounded-full shadow-xs transition hover:scale-[1.08] cursor-pointer flex items-center justify-center"
                      title="Edit Folder Details"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (window.confirm(`Are you absolutely sure you want to completely delete "${coll.name}" folder and all its items? This action cannot be undone.`)) {
                          try {
                            setLoading(true);
                            if (onDeleteFolder) {
                              await onDeleteFolder(coll.id);
                              setFeedback("Folder deleted successfully!");
                              if (activeFolderId === coll.id) {
                                onSelectFolder(null);
                              }
                              setTimeout(() => setFeedback(""), 3000);
                            }
                          } catch (err: any) {
                            setFeedback(err.message || "Failed to delete folder.");
                          } finally {
                            setLoading(false);
                          }
                        }
                      }}
                      className="p-2.5 bg-red-650/80 hover:bg-red-750 text-white backdrop-blur-md rounded-full shadow-xs transition hover:scale-[1.08] cursor-pointer flex items-center justify-center"
                      title="Delete Folder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {isSelected ? (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white text-[10px] uppercase font-black tracking-widest rounded-full shadow-md animate-pulse">
                    <Check className="w-3.5 h-3.5" />
                    Selected
                  </span>
                ) : (
                  <span className="p-2.5 bg-black/40 text-white/90 backdrop-blur-md rounded-full shadow-sm hover:bg-black/60 transition flex items-center justify-center">
                    <Folder className="w-4 h-4" />
                  </span>
                )}
              </div>

              {/* Text Info Content overlay */}
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 z-10 text-white space-y-2 text-left">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-rose-500/25 text-white rounded-xl backdrop-blur-md shrink-0">
                    <FolderOpen className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-black tracking-wider uppercase text-rose-400 font-mono">
                    {coll.type === "blog" ? "📝 Articles" : "🛍️ Affiliate"}
                  </span>
                </div>
                
                <div>
                  <h4 className={`text-2xl sm:text-3xl font-black tracking-tight leading-tight mb-1 line-clamp-1 ${fontStyleClass} ${fontColorClass}`}>
                    {coll.name}
                  </h4>
                  <p className="text-[11px] text-zinc-300 font-sans leading-normal line-clamp-1">
                    {coll.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* PLUS CREATE FOLDER OPTION SCREEN (SQUARE BOX FOR ADMIN TRIGGER) */}
        {user.isAdmin && (
          <div 
            id="item-folder-card-create-trigger"
            onClick={() => setIsCreating(!isCreating)}
            className={`col-span-1 row-span-1 h-full w-full rounded-[32px] overflow-hidden relative group cursor-pointer transition-all duration-300 shadow-sm flex flex-col items-center justify-center p-6 bg-zinc-50 border-2 border-dashed border-zinc-200 hover:border-rose-500 hover:bg-rose-500/5 leading-normal text-center transform ${
              isCreating ? "scale-95 border-rose-500 bg-zinc-100" : ""
            }`}
          >
            <div className="p-4 bg-white rounded-full text-rose-500 shadow-xs group-hover:scale-110 transition-transform duration-300">
              <FolderPlus className="w-8 h-8" />
            </div>
            
            <div className="mt-4 space-y-1">
              <h4 className="text-sm font-bold text-zinc-900 group-hover:text-rose-500 transition-colors">Create Custom Folder</h4>
              <p className="text-[11px] text-zinc-500 max-w-[160px] mx-auto line-clamp-2">
                Establish new section, set custom style ratio, and attach items.
              </p>
            </div>
          </div>
        )}

      </div>

      {/* Slide-Open Folder Editor / Creator Forms with cover uploads */}
      <AnimatePresence mode="wait">
        {editingFolderId && user.isAdmin && (
          <motion.div
            id="folder-edition-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden bg-white border border-zinc-150 rounded-3xl p-6 shadow-sm w-full max-w-sm mx-auto"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-rose-500" />
                <h2 className="text-xs font-black uppercase tracking-wider text-zinc-950 font-display">Edit Folder Style DETAILS</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingFolderId(null)}
                className="text-zinc-400 hover:text-zinc-600 transition p-1"
                title="Close Edit Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

             <form 
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editName.trim()) return;
                try {
                  setLoading(true);
                  if (onUpdateFolder) {
                    await onUpdateFolder(editingFolderId, editName.trim(), editDesc.trim(), editImage.trim() || undefined, editFontColor, editFontStyle, editImageRatio, editFolderType, editFolderImageFit);
                    setEditingFolderId(null);
                    setFeedback("Catalog folder modified successfully!");
                    setTimeout(() => setFeedback(""), 3000);
                  }
                } catch (err: any) {
                  setFeedback(err.message || "Failed to update folder details.");
                } finally {
                  setLoading(false);
                }
              }} 
              className="space-y-4"
            >
              {/* Name */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Folder Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vintage Apparel"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none text-zinc-950 font-semibold"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Description / Notes *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="What items are inside?"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none resize-none text-zinc-950 font-semibold"
                />
              </div>

              {/* Folder Classification / Purpose */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Folder Classification / Purpose *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditFolderType("affiliate")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition flex flex-col items-center justify-center p-2.5 cursor-pointer ${
                      editFolderType === "affiliate"
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-xs"
                        : "bg-white border-zinc-200 text-zinc-650 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-sm">🛍️</span>
                    <span className="mt-1">Affiliate Closet</span>
                    <span className="text-[9px] font-medium text-zinc-400 font-sans mt-0.5">Products with pricing & links</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditFolderType("blog")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition flex flex-col items-center justify-center p-2.5 cursor-pointer ${
                      editFolderType === "blog"
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-xs"
                        : "bg-white border-zinc-200 text-zinc-650 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-sm">📝</span>
                    <span className="mt-1">Blog Articles</span>
                    <span className="text-[9px] font-medium text-zinc-400 font-sans mt-0.5">Articles, tutorials & tips</span>
                  </button>
                </div>
              </div>

              {/* Typography Style dropdown */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Font Color Override</label>
                  <select
                    value={editFontColor}
                    onChange={(e) => setEditFontColor(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-805 text-zinc-800 font-bold"
                  >
                    <option value="white">Pure White</option>
                    <option value="rose">Neon Rose Red</option>
                    <option value="blue">Electric Sky Blue</option>
                    <option value="emerald">Mint Emerald Green</option>
                    <option value="amber">Warm Amber Gold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Font Family Style</label>
                  <select
                    value={editFontStyle}
                    onChange={(e) => setEditFontStyle(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-850 text-zinc-800 font-bold"
                  >
                    <option value="sans">Clean Sans</option>
                    <option value="serif">Classy Serif</option>
                    <option value="mono">Tech Mono</option>
                    <option value="grotesk">Bold Grotesk</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Cover Ratio</label>
                  <select
                    value={editImageRatio}
                    onChange={(e) => setEditImageRatio(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-850 text-zinc-800 font-bold font-mono"
                  >
                    <option value="auto">Auto-Fit (Pinterest Masonry)</option>
                    {detectedEditRatio && (
                      <option value={detectedEditRatio}>Auto ({detectedEditRatio})</option>
                    )}
                    <option value="square">1:1 Square</option>
                    <option value="portrait">4:5 Portrait</option>
                    <option value="tall">2:3 Tall</option>
                    <option value="wide">16:9 Wide</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Scale Mode</label>
                  <select
                    value={editFolderImageFit}
                    onChange={(e) => setEditFolderImageFit(e.target.value as "cover" | "contain")}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-800 font-bold font-mono"
                  >
                    <option value="cover">Crop (Cover)</option>
                    <option value="contain">Fit (Contain)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Range Aspect Ratio Slider */}
              <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-2.5">
                <div className="flex justify-between items-center text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono mb-1">
                  <span>Customise Cover Aspect Ratio Slider</span>
                  <span className="text-rose-500 font-extrabold">{Number(editImageRatio) ? Number(editImageRatio).toFixed(2) : editImageRatio}</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.05"
                  value={Number(editImageRatio) || 1.0}
                  onChange={(e) => setEditImageRatio(e.target.value)}
                  className="w-full h-1 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-rose-500"
                />
              </div>

              {/* Folder Image Cover upload layout */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Folder Cover Layout *</label>
                
                {editImage ? (
                  /* Loaded state */
                  <div className="relative border border-zinc-200 rounded-2xl bg-zinc-50 p-3 flex items-center gap-3">
                    <img 
                      src={editImage} 
                      alt="Cover Preview" 
                      className="w-16 h-16 object-cover rounded-xl border border-zinc-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="block text-[9px] font-bold text-emerald-600 uppercase tracking-wider">Image Loaded</span>
                      <button
                        type="button"
                        onClick={() => setEditImage("")}
                        className="text-[10px] text-zinc-400 hover:text-red-500 font-bold underline cursor-pointer mt-1 flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> Remove Cover
                      </button>
                    </div>
                  </div>
                ) : folderUploading ? (
                  /* Uploading state */
                  <div className="border-2 border-dashed border-rose-300 bg-rose-50/10 rounded-2xl p-4 text-center flex flex-col items-center justify-center min-h-[90px]">
                    <span className="w-5 h-5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mb-1"></span>
                    <p className="text-[10px] font-bold text-rose-600 font-mono">Uploading &amp; Compressing...</p>
                  </div>
                ) : (
                  /* Uploader container drag and drop */
                  <div className="relative">
                    <input
                      id="folder-edit-file-field"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                           handleEditFileChange(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <label
                      onDragEnter={(e) => {
                        e.preventDefault(); e.stopPropagation();
                        if (e.type === "dragenter" || e.type === "dragover") setIsDraggingEdit(true);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault(); e.stopPropagation();
                        if (e.type === "dragenter" || e.type === "dragover") setIsDraggingEdit(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault(); e.stopPropagation();
                        if (e.type === "dragleave") setIsDraggingEdit(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault(); e.stopPropagation();
                        setIsDraggingEdit(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          handleEditFileChange(e.dataTransfer.files[0]);
                        }
                      }}
                      htmlFor="folder-edit-file-field"
                      className={`border-2 border-dashed rounded-2xl p-4 text-center transition cursor-pointer relative flex flex-col items-center justify-center ${
                        isDraggingEdit 
                          ? "border-rose-500 bg-rose-500/5" 
                          : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50"
                      }`}
                    >
                      <ImageIcon className="w-5 h-5 mx-auto text-zinc-400 mb-1" />
                      <p className="text-[10px] font-bold text-zinc-850">Drag thumbnail here or browse</p>
                      <p className="text-[8px] text-zinc-400 font-mono">JPEG/PNG formats</p>
                    </label>
                  </div>
                )}

                {/* Preset suggestions - ALWAYS visible for quick selector flexibility */}
                <div className="mt-2 space-y-1">
                  <p className="text-[8px] font-black text-zinc-400 uppercase tracking-widest block font-mono">Choose Cover Preset Theme:</p>
                  <div className="flex flex-wrap gap-1">
                    {PRESET_FOLDER_COVERS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setEditImage(preset.url)}
                        className={`px-2 py-1 transition rounded-md text-[8px] font-semibold cursor-pointer ${
                          editImage === preset.url
                            ? "bg-rose-500 text-white"
                            : "bg-zinc-100 hover:bg-zinc-200 text-zinc-650"
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual direct link / URL input - ALWAYS visible so focus is never lost */}
                <div className="mt-2 flex flex-col gap-1">
                  <span className="text-[8px] font-bold text-zinc-400 uppercase font-mono tracking-wider">Or Paste / Edit Direct Cover Link:</span>
                  <div className="flex gap-1.5 w-full">
                    <input
                      type="url"
                      placeholder="Or paste direct image cover URL..."
                      value={editImage}
                      onChange={(e) => setEditImage(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white shadow-xs text-zinc-950 font-semibold"
                    />
                    {editImage && (
                      <button
                        type="button"
                        onClick={() => setEditImage("")}
                        className="px-2 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 hover:text-black rounded-lg text-xs font-bold transition flex items-center justify-center shrink-0 cursor-pointer"
                        title="Clear link"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions footer */}
              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setEditingFolderId(null)}
                  className="px-3.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 rounded-xl text-[10px] font-bold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !editName.trim()}
                  className="px-4 py-1.5 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {isCreating && user.isAdmin && (
          <motion.div
            id="folder-creation-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden bg-white border border-zinc-150 rounded-3xl p-6 shadow-sm w-full max-w-sm mx-auto"
          >
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-zinc-100">
              <FolderPlus className="w-4 h-4 text-rose-500" />
              <h2 className="text-xs font-black uppercase tracking-wider text-zinc-950 font-display">New Brand Folder</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Folder Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Minimalist Accessories"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-rose-500 text-zinc-950 font-semibold"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Description / Notes *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Describe your styling logic"
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 resize-none text-zinc-950 font-semibold"
                />
              </div>

              {/* Folder Classification / Purpose */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Folder Classification / Purpose *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFolderType("affiliate")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition flex flex-col items-center justify-center p-2.5 cursor-pointer ${
                      newFolderType === "affiliate"
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-xs"
                        : "bg-white border-zinc-200 text-zinc-650 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-sm">🛍️</span>
                    <span className="mt-1">Affiliate Closet</span>
                    <span className="text-[9px] font-medium text-zinc-400 font-sans mt-0.5">Products with pricing & links</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewFolderType("blog")}
                    className={`px-3 py-2 text-xs font-bold rounded-xl border transition flex flex-col items-center justify-center p-2.5 cursor-pointer ${
                      newFolderType === "blog"
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-xs"
                        : "bg-white border-zinc-200 text-zinc-650 hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-sm">📝</span>
                    <span className="mt-1">Blog Articles</span>
                    <span className="text-[9px] font-medium text-zinc-400 font-sans mt-0.5">Articles, tutorials & tips</span>
                  </button>
                </div>
              </div>

              {/* Typography Freedom selects */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Font Color</label>
                  <select
                    value={newFolderFontColor}
                    onChange={(e) => setNewFolderFontColor(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-800 font-bold"
                  >
                    <option value="white">Pure White</option>
                    <option value="rose">Rose Red</option>
                    <option value="blue">Sky Blue</option>
                    <option value="emerald">Mint Green</option>
                    <option value="amber">Amber Gold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Font Style</label>
                  <select
                    value={newFolderFontStyle}
                    onChange={(e) => setNewFolderFontStyle(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-800 font-bold"
                  >
                    <option value="sans">Clean Sans</option>
                    <option value="serif">Classy Serif</option>
                    <option value="mono">Tech Mono</option>
                    <option value="grotesk">Bold Grotesk</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Cover Ratio</label>
                  <select
                    value={newFolderImageRatio}
                    onChange={(e) => setNewFolderImageRatio(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-800 font-bold font-mono"
                  >
                    <option value="auto">Auto-Fit (Pinterest Masonry)</option>
                    {detectedCreateRatio && (
                      <option value={detectedCreateRatio}>Auto ({detectedCreateRatio})</option>
                    )}
                    <option value="square">1:1 Square</option>
                    <option value="portrait">4:5 Portrait</option>
                    <option value="tall">2:3 Tall</option>
                    <option value="wide">16:9 Wide</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[8px] font-extrabold text-zinc-500 uppercase tracking-wider mb-1">Scale Mode</label>
                  <select
                    value={newFolderImageFit}
                    onChange={(e) => setNewFolderImageFit(e.target.value as "cover" | "contain")}
                    className="w-full px-1.5 py-1.5 border border-zinc-200 rounded-lg text-[10px] bg-zinc-50 focus:outline-none text-zinc-800 font-bold font-mono"
                  >
                    <option value="cover">Crop (Cover)</option>
                    <option value="contain">Fit (Contain)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Range Aspect Ratio Slider */}
              <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-2.5">
                <div className="flex justify-between items-center text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono mb-1">
                  <span>Customise Cover Aspect Ratio Slider</span>
                  <span className="text-rose-500 font-extrabold">{Number(newFolderImageRatio) ? Number(newFolderImageRatio).toFixed(2) : newFolderImageRatio}</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.05"
                  value={Number(newFolderImageRatio) || 1.0}
                  onChange={(e) => setNewFolderImageRatio(e.target.value)}
                  className="w-full h-1 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-rose-500"
                />
              </div>

              {/* Folder Image Cover upload layout */}
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Folder Cover Layout *</label>
                
                {newFolderImage ? (
                  /* Loaded state */
                  <div className="relative border border-zinc-200 rounded-2xl bg-zinc-50 p-3 flex items-center gap-3">
                    <img 
                      src={newFolderImage} 
                      alt="Cover Preview" 
                      className="w-16 h-16 object-cover rounded-xl border border-zinc-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="block text-[9px] font-bold text-emerald-600 uppercase tracking-wider">Image Loaded</span>
                      <button
                        type="button"
                        onClick={() => setNewFolderImage("")}
                        className="text-[10px] text-zinc-400 hover:text-red-500 font-bold underline cursor-pointer mt-1 flex items-center gap-0.5"
                      >
                        <X className="w-3.5 h-3.5" /> Remove Cover
                      </button>
                    </div>
                  </div>
                ) : folderUploading ? (
                  /* Uploading state */
                  <div className="border-2 border-dashed border-rose-300 bg-rose-50/10 rounded-2xl p-4 text-center flex flex-col items-center justify-center min-h-[90px]">
                    <span className="w-5 h-5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin mb-1"></span>
                    <p className="text-[10px] font-bold text-rose-600 font-mono">Uploading &amp; Compressing...</p>
                  </div>
                ) : (
                  /* Uploader container drag and drop */
                  <div className="relative">
                    <input
                      id="folder-file-field"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <label
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      htmlFor="folder-file-field"
                      className={`border-2 border-dashed rounded-2xl p-4 text-center transition cursor-pointer relative flex flex-col items-center justify-center ${
                        isDragging 
                          ? "border-rose-500 bg-rose-500/5" 
                          : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50"
                      }`}
                    >
                      <ImageIcon className="w-5 h-5 mx-auto text-zinc-400 mb-1" />
                      <p className="text-[10px] font-bold text-zinc-850">Drag thumbnail here or browse</p>
                      <p className="text-[8px] text-zinc-400 font-mono">JPEG/PNG formats</p>
                    </label>
                  </div>
                )}

                {/* Preset suggest - ALWAYS visible for quick selectors */}
                <div className="mt-2 space-y-1">
                  <p className="text-[8px] font-black text-zinc-400 uppercase tracking-widest block font-mono">Choose Quick Theme Preset Cover:</p>
                  <div className="flex flex-wrap gap-1">
                    {PRESET_FOLDER_COVERS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => setNewFolderImage(preset.url)}
                        className={`px-2 py-1 transition rounded-md text-[8px] font-semibold cursor-pointer ${
                          newFolderImage === preset.url
                            ? "bg-rose-500 text-white"
                            : "bg-zinc-100 hover:bg-zinc-200 text-zinc-650"
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual paste / URL input - ALWAYS visible so focus is never lost */}
                <div className="mt-2 flex flex-col gap-1">
                  <span className="text-[8px] font-bold text-zinc-400 uppercase font-mono tracking-wider">Or Paste / Edit Direct Cover Link:</span>
                  <div className="flex gap-1.5 w-full">
                    <input
                      type="url"
                      placeholder="Or paste direct image cover URL..."
                      value={newFolderImage}
                      onChange={(e) => setNewFolderImage(e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white shadow-xs text-zinc-950 font-semibold"
                    />
                    {newFolderImage && (
                      <button
                        type="button"
                        onClick={() => setNewFolderImage("")}
                        className="px-2 py-1 bg-zinc-200 hover:bg-zinc-350 text-zinc-700 hover:text-black rounded-lg text-xs font-bold transition flex items-center justify-center shrink-0 cursor-pointer"
                        title="Clear link"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions footer */}
              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 rounded-xl text-[10px] font-bold text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !newFolderName.trim()}
                  className="px-4 py-1.5 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  {loading ? "Creating..." : "Create Folder"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success/Error Feed Alerts */}
      {feedback && (
        <div id="folder-feedback-toast" className={`w-full max-w-sm mx-auto text-center py-2 px-4 rounded-xl text-xs font-semibold shadow-xs ${feedback.includes("successful") || feedback.includes("successfully") ? "bg-emerald-50 text-emerald-600 border border-emerald-100 animate-bounce" : "bg-red-50 text-red-600 border border-red-100"}`}>
          {feedback}
        </div>
      )}
    </div>
  );
}
