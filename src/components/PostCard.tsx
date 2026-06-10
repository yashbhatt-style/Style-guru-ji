/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Heart, MessageCircle, ShoppingBag, Trash2, Send, Share2, AlertCircle, ShoppingCart, Calendar, CheckCircle, ShieldCheck, ExternalLink, Pencil, BookOpen, Bookmark, Plus, Trash, UploadCloud
} from "lucide-react";
import { ProductPost, CommentEngagement, UserSession, CollectionFolder } from "../types";
import { dbService } from "../services/dbService";
import { motion, AnimatePresence } from "motion/react";
import ProgressiveImage from "./ProgressiveImage";

interface PostCardProps {
  key?: string | number;
  post: ProductPost;
  user: UserSession;
  onPostUpdated: () => void; // Trigger catalog re-fetch
  onSelectProduct?: (postId: string) => void;
  viewMode?: "feed" | "grid";
  isDarkTheme?: boolean;
}

export default function PostCard({ post, user, onPostUpdated, onSelectProduct, viewMode = "feed", isDarkTheme }: PostCardProps) {
  const isBlog = post.type === "blog" || post.price?.toLowerCase().includes("read") || post.price?.toLowerCase().includes("min");
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentEngagement[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [loadingComment, setLoadingComment] = useState(false);
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);
  const [isLikeAnimating, setIsLikeAnimating] = useState(false);
  const [lastTap, setLastTap] = useState(0);

  // Edit fields state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editDesc, setEditDesc] = useState(post.description);
  const [editImgUrl, setEditImgUrl] = useState(post.imageUrl);
  const [editPrice, setEditPrice] = useState(post.price);
  const [editLink, setEditLink] = useState(post.affiliateLink);
  const [editFolderId, setEditFolderId] = useState(post.folderId);
  const [editImageRatio, setEditImageRatio] = useState(post.imageRatio || "square");
  const [editImageFit, setEditImageFit] = useState<"cover" | "contain">(post.imageFit || "cover");
  const [editAdditionalImages, setEditAdditionalImages] = useState<string[]>(post.additionalImages || []);
  const [editNewAdditionalUrl, setEditNewAdditionalUrl] = useState("");
  const [editAdditionalError, setEditAdditionalError] = useState("");
  const [allFolders, setAllFolders] = useState<CollectionFolder[]>([]);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const shareUrl = `${window.location.origin}/?product=${post.id}`;
    
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: post.description || `Check out this curated deal: ${post.title}`,
        url: shareUrl
      }).catch(() => {
        copyToClipboard(shareUrl);
      });
    } else {
      copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
      console.error("Failed to copy text: ", err);
    });
  };

  // Auto detect image aspect ratio during editing
  const [detectedEditRatio, setDetectedEditRatio] = useState<string | null>(null);

  useEffect(() => {
    if (!editImgUrl) return;
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w && h) {
        const ratioStr = (w / h).toFixed(3);
        setDetectedEditRatio(ratioStr);
        if (editImgUrl !== post.imageUrl || !post.imageRatio) {
          setEditImageRatio(ratioStr);
        }
      }
    };
    img.src = editImgUrl;
  }, [editImgUrl, post.imageUrl, post.imageRatio]);

  // Compute fluid layout rules for both presets and numeric inputs
  const isAutoRatio = !post.imageRatio || post.imageRatio === "auto";

  const computedRatioStyle = (() => {
    const ratioSpec = post.imageRatio || "auto";
    if (ratioSpec === "auto") {
      return {};
    }
    const presets: Record<string, string> = {
      square: "1/1",
      portrait: "4/5",
      tall: "2/3",
      wide: "16/9"
    };
    if (presets[ratioSpec]) {
      return { aspectRatio: presets[ratioSpec] };
    }
    return { aspectRatio: ratioSpec };
  })();

  const fontStyleClass = {
    sans: "font-sans",
    serif: "font-serif",
    mono: "font-mono font-bold tracking-tight",
    grotesk: "font-display uppercase italic tracking-tighter"
  }[post.fontStyle || "sans"] || "font-sans";

  const fontColorClass = {
    white: "text-zinc-900 dark:text-zinc-100",
    rose: "text-rose-600 dark:text-rose-400",
    blue: "text-blue-600 dark:text-sky-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-500"
  }[post.fontColor || "white"] || "text-zinc-900";

  const ratioClass = "aspect-[2/3]";

  // Sync state initially
  useEffect(() => {
    let active = true;
    const fetchLikeState = async () => {
      const liked = await dbService.isLikedByMe(post.id, user.uid);
      if (active) {
        setIsLiked(liked);
        setLikesCount(post.likesCount);
      }
    };
    fetchLikeState();
    return () => { active = false; };
  }, [post.id, user.uid, post.likesCount]);

  // Load foldermaps when editing starts
  useEffect(() => {
    if (isEditing) {
      dbService.getCollections()
        .then(list => setAllFolders(list))
        .catch(err => console.error("Failed to load catalog folders:", err));
    }
  }, [isEditing]);

  // Fetch comments when comments section opens
  const fetchComments = async () => {
    try {
      const list = await dbService.getComments(post.id);
      setComments(list);
    } catch (e) {
      console.error("Failed to load comments", e);
    }
  };

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments, post.id]);

  // Double tap to like mechanism (Instagram native feel) with single tap details handler
  const [tapTimer, setTapTimer] = useState<any>(null);

  const handleImageTap = async () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTap < DOUBLE_TAP_DELAY) {
      if (tapTimer) {
        clearTimeout(tapTimer);
        setTapTimer(null);
      }
      if (!isLiked) {
        await triggerLike();
      }
      setDoubleTapHeart(true);
      setTimeout(() => setDoubleTapHeart(false), 900);
    } else {
      const timer = setTimeout(() => {
        if (onSelectProduct) {
          onSelectProduct(post.id);
        }
      }, DOUBLE_TAP_DELAY);
      setTapTimer(timer);
    }
    setLastTap(now);
  };

  const triggerLike = async () => {
    try {
      setIsLikeAnimating(true);
      const status = await dbService.toggleLike(post.id, user);
      setIsLiked(status);
      setLikesCount(prev => status ? prev + 1 : Math.max(0, prev - 1));
      onPostUpdated();
      setTimeout(() => setIsLikeAnimating(false), 500);
    } catch (e) {
      console.error("Like interaction blocked:", e);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      setLoadingComment(true);
      const added = await dbService.addComment(post.id, user, newCommentText.trim());
      setComments(prev => [...prev, added]);
      setNewCommentText("");
      onPostUpdated(); // Reload count on card
    } catch (err) {
      console.error("Comment submit failed", err);
    } finally {
      setLoadingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await dbService.deleteComment(post.id, commentId, user);
      setComments(prev => prev.filter(c => c.id !== commentId));
      onPostUpdated(); // Reload count on card
    } catch (err) {
      console.error("Failed to delete comment", err);
    }
  };

  const handleDeletePost = async () => {
    if (window.confirm(`Are you absolutely sure you want to completely delete "${post.title}" product post? This cannot be undone.`)) {
      try {
        await dbService.deletePost(post.id, user);
        onPostUpdated();
      } catch (err: any) {
        alert(err.message || "Failed to delete post");
      }
    }
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editLink.trim()) return;
    try {
      setSubmittingEdit(true);
      await dbService.updatePost(
        post.id,
        {
          title: editTitle.trim(),
          description: editDesc.trim(),
          imageUrl: editImgUrl.trim(),
          additionalImages: editAdditionalImages.filter(img => img.trim() !== ""),
          affiliateLink: editLink.trim(),
          price: editPrice.trim(),
          folderId: editFolderId,
          imageRatio: editImageRatio,
          imageFit: editImageFit,
          type: isBlog ? "blog" : "affiliate"
        },
        user
      );
      setIsEditing(false);
      onPostUpdated();
    } catch (err: any) {
      alert(err.message || "Failed to update product details");
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Humanize timestamps elegantly
  const formatDate = (isoStr: string) => {
    const d = new Date(isoStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  if (isEditing) {
    return (
      <div 
        id={`post-card-edit-${post.id}`} 
        className="bg-white border-2 border-brand-instagram-pink rounded-[32px] overflow-hidden shadow-md max-w-lg mx-auto p-6 space-y-4 text-left"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-100">
          <Pencil className="w-5 h-5 text-brand-instagram-pink" />
          <h3 className="text-sm font-extrabold font-display text-zinc-950">
            {isBlog ? "Modify Blog Post Article 📝" : "Modify Curated Look 🛍️"}
          </h3>
        </div>

        <form onSubmit={handleUpdatePost} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              {isBlog ? "Blog Article Title *" : "Product Title *"}
            </label>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 text-black font-semibold"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              {isBlog ? "Article Body / Content Outline" : "Review Description"}
            </label>
            <textarea
              rows={isBlog ? 8 : 4}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 text-black font-semibold resize-none"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {/* Price */}
            <div>
              <label className="block text-[8px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
                {isBlog ? "Read Time Tag" : "Price Tag"}
              </label>
              <input
                type="text"
                placeholder={isBlog ? "e.g. 5 min read" : "e.g. $45.00"}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full px-2.5 py-2 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 font-bold text-black"
              />
            </div>

            {/* Folder Selection */}
            <div>
              <label className="block text-[8px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Folder</label>
              <select
                value={editFolderId}
                onChange={(e) => setEditFolderId(e.target.value)}
                className="w-full h-[36px] px-1.5 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 font-bold text-black"
              >
                {allFolders.map(folder => (
                  <option key={folder.id} value={folder.id}>{folder.name}</option>
                ))}
              </select>
            </div>

            {/* Image Aspect ratio selection dropdown */}
            <div>
              <label className="block text-[8px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">aspect ratio</label>
              <select
                value={editImageRatio}
                onChange={(e) => setEditImageRatio(e.target.value)}
                className="w-full h-[36px] px-1.5 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 font-mono font-bold text-black"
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

            {/* Image Fit selection dropdown */}
            <div>
              <label className="block text-[8px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">scale mode</label>
              <select
                value={editImageFit}
                onChange={(e) => setEditImageFit(e.target.value as "cover" | "contain")}
                className="w-full h-[36px] px-1.5 border border-zinc-200 rounded-xl text-[10px] focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 font-mono font-bold text-black"
              >
                <option value="cover">Crop (Cover)</option>
                <option value="contain">Fit (Contain)</option>
              </select>
            </div>
          </div>

          {/* Range Slider for tuning the edit image aspect ratio */}
          <div className="bg-zinc-50 border border-zinc-150 rounded-xl p-2.5">
            <div className="flex justify-between items-center text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-mono mb-1">
              <span>Fine-tune Aspect Ratio Width/Height</span>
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

          {/* Image URL */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Image Cover Asset Link *</label>
            <input
              type="url"
              required
              value={editImgUrl}
              onChange={(e) => setEditImgUrl(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 text-black font-semibold"
            />
          </div>

          {/* Edit Additional Images list */}
          <div className="bg-zinc-50 border border-zinc-150 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center font-sans">
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
                Additional Carousel Images ({editAdditionalImages.length})
              </label>
            </div>

            {editAdditionalImages.length > 0 && (
              <div className="flex flex-wrap gap-2 p-2 bg-white border border-zinc-200/60 rounded-xl">
                {editAdditionalImages.map((img, idx) => (
                  <div key={idx} className="relative w-12 h-16 rounded-lg bg-zinc-50 overflow-hidden border border-zinc-200 shrink-0 group">
                    <img src={img} alt={`Additional ${idx}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setEditAdditionalImages(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                    >
                      <Trash className="w-3.5 h-3.5 text-rose-200" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Paste extra image link..."
                value={editNewAdditionalUrl}
                onChange={(e) => setEditNewAdditionalUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-zinc-200 rounded-lg text-xs bg-white text-black font-normal"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (editNewAdditionalUrl.trim()) {
                      setEditAdditionalImages(prev => [...prev, editNewAdditionalUrl.trim()]);
                      setEditNewAdditionalUrl("");
                    }
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (editNewAdditionalUrl.trim()) {
                    setEditAdditionalImages(prev => [...prev, editNewAdditionalUrl.trim()]);
                    setEditNewAdditionalUrl("");
                  }
                }}
                className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition flex items-center shrink-0 cursor-pointer justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Optional Device Upload for Additional Edit Images */}
            <div className="relative border border-dashed border-zinc-200 bg-white rounded-lg py-1.5 px-3 text-center flex flex-col items-center justify-center cursor-pointer hover:border-zinc-350 transition">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    if (file.size > 10 * 1024 * 1024) {
                      setEditAdditionalError("File must be < 10MB");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      if (event.target?.result) {
                        setEditAdditionalImages(prev => [...prev, event.target!.result as string]);
                        setEditAdditionalError("");
                      }
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-550 justify-center">
                <UploadCloud className="w-3.5 h-3.5 text-brand-instagram-pink" />
                <span>Upload device photo</span>
              </div>
            </div>

            {editAdditionalError && (
              <p className="text-[9px] text-red-500 font-bold">{editAdditionalError}</p>
            )}
          </div>

          {/* Affiliate Link */}
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              {isBlog ? "Primary Reference / Blog Link *" : "Affiliate Destination Link *"}
            </label>
            <input
              type="url"
              required
              value={editLink}
              onChange={(e) => setEditLink(e.target.value)}
              className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 text-black font-semibold"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 font-bold text-zinc-700 text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingEdit || !editTitle.trim() || !editLink.trim()}
              className="px-4 py-2 bg-gradient-to-r from-brand-instagram-pink to-brand-instagram-orange hover:from-brand-instagram-pink text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              {submittingEdit ? "Updating..." : "Save Edits"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (viewMode === "grid") {
    // Pinterest styled ultra-clean borderless masonry card
    return (
      <div 
        id={`post-card-grid-${post.id}`} 
        className="break-inside-avoid inline-block w-full mb-6 group text-left relative focus-within:ring-2 focus-within:ring-rose-500 rounded-[28px] overflow-hidden bg-transparent"
      >
        {/* Rounded Image Frame Cover with custom fluid aspect ratio */}
        <div 
          onClick={handleImageTap}
          style={computedRatioStyle}
          className={`relative w-full rounded-[24px] sm:rounded-[28px] overflow-hidden cursor-pointer select-none bg-zinc-100 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-850/80 shadow-xs ${isAutoRatio ? "" : "aspect-square"}`}
        >
          <ProgressiveImage
            src={post.imageUrl}
            alt={post.title}
            containerClassName="absolute inset-0 bg-zinc-100 dark:bg-zinc-900"
            className={`w-full ${isAutoRatio ? "h-auto" : "h-full"} group-hover:scale-[1.03] duration-500 transition-all ${
              post.imageFit === "contain" 
                ? "object-contain bg-zinc-950 p-2" 
                : "object-cover"
            }`}
          />

          {/* Floating Hover actions resembling Pinterest overlay */}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4 pointer-events-none">
            <div className="flex justify-between items-center w-full">
              {/* Category banner badge */}
              <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-tight rounded-lg shadow-sm border font-mono pointer-events-auto ${
                isBlog
                  ? "bg-emerald-500 text-white border-emerald-400"
                  : "bg-rose-500 text-white border-rose-400"
              }`}>
                {isBlog ? "Article" : "Curated Look"}
              </span>

              {/* Quick Admin tools */}
              {user.isAdmin && (
                <div className="flex items-center gap-1.5 pointer-events-auto bg-black/60 backdrop-blur-md p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditing(true);
                    }}
                    className="p-1.5 text-zinc-300 hover:text-white transition"
                    title="Edit Item"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePost();
                    }}
                    className="p-1.5 text-zinc-300 hover:text-rose-400 transition"
                    title="Delete Item"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom active hover overlay button mimicking Pinterest Save button */}
            <div className="flex items-center justify-between w-full pointer-events-auto">
              <span className="text-[9px] font-bold text-white bg-black/50 backdrop-blur-xs px-2 py-1 rounded-md">
                ⚡ View Details
              </span>
              <a
                href={post.affiliateLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={`px-3 py-1.5 rounded-full text-[10px] font-black shadow-lg flex items-center gap-1 cursor-pointer transition hover:scale-105 ${
                  isBlog 
                    ? "bg-white text-zinc-950 hover:bg-zinc-100" 
                    : "bg-rose-500 hover:bg-rose-600 text-white"
                }`}
              >
                <span>{isBlog ? "Read" : "Shop"}</span>
                {isBlog ? <BookOpen className="w-3 h-3" /> : <ExternalLink className="w-3 h-3" />}
              </a>
            </div>
          </div>

          {/* Price overlay (always visible on mobile viewports where hover states are inactive) */}
          {!isBlog && post.price && (
            <span className="absolute bottom-2 left-2 px-2.5 py-1 bg-black/50 backdrop-blur-xs text-white text-[10px] font-bold rounded-lg sm:hidden tracking-tight font-mono">
              {post.price}
            </span>
          )}

          {/* Absolute Actions top right bar */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            {/* Direct Link Share icon */}
            <div className="relative">
              <button
                id={`share-grid-btn-${post.id}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyLink();
                }}
                className={`p-1.5 rounded-full backdrop-blur-md shadow-md active:scale-95 transition-all focus:outline-none ${
                  isDarkTheme ? "bg-zinc-950/70 text-zinc-300 hover:bg-zinc-900" : "bg-white/85 text-zinc-650 hover:bg-zinc-100"
                }`}
                title="Share product link"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <AnimatePresence>
                {copied && (
                  <motion.span 
                    initial={{ opacity: 0, y: 5, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    className="absolute top-8 right-0 px-1.5 py-0.5 bg-zinc-900 text-white text-[8px] font-bold font-mono rounded-md whitespace-nowrap shadow-md border border-zinc-800 z-50"
                  >
                    COPIED
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            {/* Wislist Absolute Heart button (Always Visible) */}
            <button
              id={`like-grid-btn-${post.id}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerLike();
              }}
              className={`p-1.5 rounded-full backdrop-blur-md shadow-md active:scale-90 transition-all ${
                isDarkTheme ? "bg-zinc-950/70 text-zinc-300 hover:bg-zinc-900" : "bg-white/85 text-zinc-650 hover:bg-zinc-100"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 transition-colors ${isLiked ? "fill-rose-500 text-rose-500" : ""}`} />
            </button>
          </div>

          {/* Double Tap Heart Visual Effect */}
          <AnimatePresence>
            {doubleTapHeart && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0.5, 1.2, 1], opacity: [0, 0.9, 0] }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0 m-auto w-10 h-10 flex items-center justify-center text-white pointer-events-none"
              >
                <Heart className="w-8 h-8 fill-white drop-shadow-lg text-white" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Caption text info fully matching standard Pinterest typography pairs below the card */}
        <div className="pt-2.5 px-2 pb-1 space-y-1">
          {/* Creator tag line & Administration control buttons */}
          <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-mono">
            <span>Yash Curates • {isBlog ? "Article" : post.price || "Shop"}</span>
            {user.isAdmin && (
              <div className="flex sm:hidden items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(true);
                  }}
                  className="text-zinc-500 hover:text-rose-500 p-0.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePost();
                  }}
                  className="text-zinc-500 hover:text-red-500 p-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Title */}
          <h3 
            onClick={() => onSelectProduct?.(post.id)}
            className={`text-xs sm:text-sm font-bold leading-snug line-clamp-2 hover:text-rose-500 transition-colors cursor-pointer ${fontStyleClass} ${fontColorClass}`}
          >
            {post.title}
          </h3>

          <p className="text-[11px] text-zinc-450 dark:text-zinc-400 line-clamp-2 leading-relaxed font-sans">
            {post.description}
          </p>

          <div className="flex items-center gap-2 pt-1 pb-1">
            <span className="text-[9px] font-mono shrink-0 px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              {isBlog ? "📝 Article" : "🛍️ Shop"}
            </span>
            <button 
              onClick={() => onSelectProduct?.(post.id)}
              className="text-[9px] font-black text-rose-500 hover:underline hover:text-rose-600 transition"
            >
              Learn More &rarr;
            </button>
            <button 
              onClick={handleCopyLink}
              className="ml-auto text-[9px] font-bold text-zinc-400 hover:text-rose-500 flex items-center gap-1 transition pr-1"
              title="Share deep link"
            >
              <Share2 className="w-3 h-3" />
              <span>{copied ? "Copied!" : "Share"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      id={`post-card-${post.id}`} 
      className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-xs hover:shadow-sm transition-all duration-300 max-w-lg mx-auto"
    >
      {/* 1. Header Detail */}
      <div className="flex items-center justify-between p-4 px-5">
        <div className="flex items-center gap-2.5">
          {/* Avatar Ring resembling Creator Badge */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-brand-instagram-pink to-brand-instagram-orange p-[2px]">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center font-bold text-xs text-brand-instagram-pink font-display">
              YB
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-zinc-900 font-display">yashbhatt_curates</span>
              <ShieldCheck className="w-3.5 h-3.5 text-brand-instagram-pink fill-brand-instagram-pink/10" />
            </div>
            <span className="text-[9px] text-zinc-400 font-mono">Verified Curator</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.isAdmin && (
            <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200 p-1 rounded-xl">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditing(true);
                }}
                className="p-1 px-1.5 text-zinc-500 hover:text-brand-instagram-pink rounded-md hover:bg-white transition"
                title="Edit Post"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeletePost();
                }}
                className="p-1 px-1.5 text-zinc-400 hover:text-red-500 rounded-md hover:bg-white transition"
                title="Delete Post"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Catalog Folder indicator on post corner */}
          <span className={`px-2.5 py-1 border text-[10px] font-bold rounded-lg ${
            isBlog 
              ? "bg-emerald-50 border-emerald-100 text-emerald-700"
              : "bg-zinc-50 border-zinc-100 text-zinc-500"
          }`}>
            {post.price || (isBlog ? "Article" : "Hot Pick")}
          </span>
        </div>
      </div>

      {/* 2. Primary Media Section (supports Tap to Like) */}
      <div 
        onClick={handleImageTap}
        style={computedRatioStyle}
        className={`relative bg-zinc-50 overflow-hidden select-none cursor-pointer group ${isAutoRatio ? "" : "aspect-square"}`}
      >
        <ProgressiveImage
          src={post.imageUrl}
          alt={post.title}
          containerClassName="absolute inset-0 bg-zinc-50"
          className={`w-full ${isAutoRatio ? "h-auto" : "h-full"} group-hover:scale-101 transition-all duration-500 ${
            post.imageFit === "contain" 
              ? "object-contain bg-zinc-950 p-2" 
              : "object-cover"
          }`}
        />

        {/* Superimposed Huge Heart Indicator on Double-tap */}
        <AnimatePresence>
          {doubleTapHeart && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0.5, 1.2, 1], opacity: [0, 0.9, 0] }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="absolute inset-0 m-auto w-24 h-24 flex items-center justify-center text-white"
            >
              <Heart className="w-20 h-20 fill-white drop-shadow-lg text-white" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Double-tap helpful tip banner overlay */}
        <div className="absolute bottom-3 left-3 bg-white/75 backdrop-blur-xs text-[9px] text-zinc-800 font-medium px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
          ⚡ Double tap to like
        </div>
      </div>

      {/* 3. Action Rows (Instagram Icons + Shopping CTA) */}
      <div className="p-4 px-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-zinc-700">
            {/* Reactive Interactive Heart */}
            <motion.button 
              id={`like-btn-${post.id}`}
              onClick={(e) => {
                e.stopPropagation();
                triggerLike();
              }} 
              animate={isLikeAnimating ? { scale: [1, 1.4, 0.85, 1.15, 1] } : { scale: 1 }}
              transition={{ duration: 0.4 }}
              className="hover:scale-110 active:scale-95 transition-transform duration-200 cursor-pointer origin-center focus:outline-none"
            >
              <Heart 
                className={`w-6 h-6 transition-colors ${
                  isLiked 
                    ? "fill-rose-500 text-rose-500" 
                    : "hover:text-rose-600 text-zinc-700"
                }`} 
              />
            </motion.button>

            {/* Comment Drawer Trigger */}
            <button 
              id={`comment-trigger-${post.id}`}
              onClick={() => setShowComments(!showComments)} 
              className="hover:scale-110 active:scale-95 text-zinc-700 hover:text-black transition-transform duration-200 cursor-pointer flex items-center gap-1"
            >
              <MessageCircle className="w-6 h-6" />
            </button>

            {/* Direct Share Item deep copy button with dynamic tooltip toast popup */}
            <div className="relative flex items-center">
              <button 
                id={`share-action-${post.id}`}
                onClick={handleCopyLink} 
                className="hover:scale-110 active:scale-95 text-zinc-700 hover:text-black transition-transform duration-200 cursor-pointer flex items-center gap-1 focus:outline-none"
                title="Share look link"
              >
                <Share2 className="w-6 h-6" />
              </button>
              <AnimatePresence>
                {copied && (
                  <motion.span 
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    className="absolute bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-zinc-900 text-white text-[9px] font-bold font-mono rounded-md whitespace-nowrap shadow-md border border-zinc-800 z-50"
                  >
                    COPIED!
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSelectProduct && (
              <button
                type="button"
                onClick={() => onSelectProduct(post.id)}
                className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-semibold transition cursor-pointer hover:scale-105"
              >
                {isBlog ? "Read Article" : "Inspect Outfit"}
              </button>
            )}

            {/* Direct Affiliate Outward Trigger */}
            <a
              id={`buy-now-link-${post.id}`}
              href={post.affiliateLink}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer scale-102 hover:scale-105 ${
                isBlog 
                  ? "bg-zinc-900 hover:bg-zinc-805"
                  : "bg-gradient-to-r from-brand-instagram-pink to-brand-instagram-orange hover:from-brand-instagram-pink/90"
              }`}
            >
              {isBlog ? <BookOpen className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
              <span>{isBlog ? "Open Link" : "Shop Deal"}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* 4. Captions and Descriptors */}
        <div>
          {/* Reaction counts */}
          <div className="text-[11px] font-bold text-zinc-900 font-display mb-1.5">
            {likesCount} {likesCount === 1 ? "like" : "likes"} • {post.commentsCount} {post.commentsCount === 1 ? "comment" : "comments"}
          </div>

          {/* Caption body */}
          <div className="text-xs sm:text-sm text-zinc-700 leading-relaxed font-sans">
            <span className="font-bold text-zinc-950 font-display mr-1.5">yashbhatt_curates</span>
            <span 
              onClick={() => onSelectProduct?.(post.id)}
              className={`font-semibold block mt-0.5 mb-1.5 transition-colors ${fontStyleClass} ${fontColorClass} ${onSelectProduct ? 'hover:opacity-85 cursor-pointer underline decoration-dotted' : ''}`}
            >
              {post.title}
            </span>
            <p className="text-zinc-650 text-xs sm:text-sm">{post.description}</p>
          </div>

          <div className="text-[9px] text-zinc-400 font-mono mt-3.5 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>Curated on {formatDate(post.createdAt)}</span>
          </div>
        </div>

        {/* 5. Animated Comment Drawer (Sleek and self-contained) */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              id={`comment-drawer-${post.id}`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden border-t border-zinc-100 pt-3.5 mt-3 space-y-3"
            >
              <div className="max-h-56 overflow-y-auto space-y-2.5 pr-2 hide-scrollbar">
                {comments.length === 0 ? (
                  <p className="text-zinc-400 italic text-[11px] text-center py-4">No reviews yet. Be the first follower to leave a comment!</p>
                ) : (
                  comments.map((comment) => (
                    <div 
                      key={comment.id} 
                      className="group flex items-start justify-between bg-zinc-50 p-2.5 rounded-2xl border border-zinc-100/50"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-zinc-900 font-display">{comment.userName}</span>
                          {comment.userEmail === "yashbhatt748@gmail.com" && (
                            <span className="px-1.5 py-0.5 bg-brand-instagram-pink/10 text-brand-instagram-pink rounded-md text-[8px] font-bold">Curator</span>
                          )}
                          <span className="text-[8px] text-zinc-400 font-mono">• {formatDate(comment.createdAt)}</span>
                        </div>
                        <p className="text-xs text-zinc-650 leading-relaxed">{comment.text}</p>
                      </div>

                      {/* Delete buttons with secure check (their own or they are admin) */}
                      {(comment.userId === user.uid || user.isAdmin) && (
                        <button
                          id={`delete-comment-btn-${comment.id}`}
                          onClick={() => handleDeleteComment(comment.id)}
                          className="p-1 text-zinc-300 hover:text-red-500 rounded-md transition cursor-pointer"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Submit Review Box */}
              <form onSubmit={submitComment} className="flex gap-2 pt-2 border-t border-zinc-100/60">
                <input
                  type="text"
                  required
                  placeholder="Ask a question or leave a review..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="flex-1 px-3 py-2 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-brand-instagram-pink bg-zinc-50 text-black font-semibold placeholder-zinc-400"
                />
                <button
                  type="submit"
                  disabled={loadingComment || !newCommentText.trim()}
                  className="p-2.5 bg-black hover:bg-zinc-800 disabled:opacity-50 text-white rounded-xl transition cursor-pointer flex items-center justify-center shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
