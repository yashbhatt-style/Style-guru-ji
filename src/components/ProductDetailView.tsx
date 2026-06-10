/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, ShoppingCart, Share2, Copy, Check, 
  ExternalLink, Calendar, Heart, MessageCircle, Send, Trash2,
  BookOpen, ChevronLeft, ChevronRight
} from "lucide-react";
import { ProductPost, CommentEngagement, UserSession } from "../types";
import { dbService } from "../services/dbService";
import { motion, AnimatePresence } from "motion/react";
import ProgressiveImage from "./ProgressiveImage";

interface ProductDetailViewProps {
  post: ProductPost;
  allPosts: ProductPost[];
  user: UserSession;
  onBack: () => void;
  onSelectProduct: (postId: string) => void;
  onPostUpdated: () => void;
  isDarkTheme: boolean;
  accentBadgeClass: string;
  accentTextClass: string;
  accentBgGradient: string;
}

export default function ProductDetailView({
  post,
  allPosts,
  user,
  onBack,
  onSelectProduct,
  onPostUpdated,
  isDarkTheme,
  accentBadgeClass,
  accentTextClass,
  accentBgGradient
}: ProductDetailViewProps) {
  const isBlog = post.type === "blog" || post.price?.toLowerCase().includes("read") || post.price?.toLowerCase().includes("min");
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [isLikeAnimating, setIsLikeAnimating] = useState(false);
  const [comments, setComments] = useState<CommentEngagement[]>([]);
  const [newCommentText, setNewCommentText] = useState("");
  const [loadingComment, setLoadingComment] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Multiple images carousel state
  const images = [post.imageUrl, ...(post.additionalImages || [])].filter(Boolean);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Reset active image index when product changes
  useEffect(() => {
    setActiveImageIdx(0);
  }, [post.id]);

  // Sync state initially
  useEffect(() => {
    let active = true;
    const fetchLikeState = async () => {
      try {
        if (!user.uid) return;
        const liked = await dbService.isLikedByMe(post.id, user.uid);
        if (active) setIsLiked(liked);
      } catch (e) {
        console.error("Failed fetching like states", e);
      }
    };

    const fetchComments = async () => {
      try {
        const list = await dbService.getComments(post.id);
        if (active) setComments(list);
      } catch (e) {
        console.error("Failed fetching comments list", e);
      }
    };

    fetchLikeState();
    fetchComments();

    return () => {
      active = false;
    };
  }, [post.id, user.uid]);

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
      setErrorMessage("");
      const added = await dbService.addComment(post.id, user, newCommentText.trim());
      setComments(prev => [...prev, added]);
      setNewCommentText("");
      onPostUpdated();
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to submit comment");
    } finally {
      setLoadingComment(false);
    }
  };

  const handleCopyLink = () => {
    const pUrl = `${window.location.origin}/?product=${post.id}`;
    navigator.clipboard.writeText(pUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const triggerShare = (platform: "twitter" | "whatsapp" | "linkedin") => {
    const text = `Take a look at this curated item: ${post.title} for ${post.price}!`;
    const shareUrl = `${window.location.origin}/?product=${post.id}`;
    const links = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
      whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(text + " " + shareUrl)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`
    };
    window.open(links[platform], "_blank");
  };

  // Find up to 4 similar products in the same folder, excluding the current product, to show as a 2x2 grid rows of 2
  const similarProducts = allPosts
    .filter(p => p.folderId === post.folderId && p.id !== post.id)
    .slice(0, 4);

  // Generate fallback buy link anchors with reliable domains
  const generatedLink2 = post.affiliateLink2 || `https://www.amazon.com/s?k=${encodeURIComponent(post.title)}`;
  const generatedLink3 = post.affiliateLink3 || `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(post.title)}`;

  const cardBg = isDarkTheme 
    ? "bg-zinc-900/40 border border-zinc-800 text-white" 
    : "bg-white border border-zinc-100 text-zinc-900";

  return (
    <div id="product-detail-view-container" className="space-y-6 max-w-4xl mx-auto">
      
      {/* Back navigation header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer hover:scale-102 ${
            isDarkTheme 
              ? "bg-zinc-900 hover:bg-zinc-850 text-zinc-300 hover:text-white" 
              : "bg-white hover:bg-zinc-100 text-zinc-700 hover:text-zinc-900 shadow-xs border border-zinc-150"
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Collection</span>
        </button>
        <span className="text-zinc-500 text-[10px] uppercase font-mono tracking-wider">
          {isBlog ? "EDITORIAL ARTICLE MODULE" : "LOOKBOOK INSPECTION MODULE"}
        </span>
      </div>

      {/* Main product detail grid card */}
      <div className={`${cardBg} rounded-[32px] overflow-hidden shadow-sm flex flex-col md:flex-row gap-6 md:gap-8 p-6 md:p-8 relative`}>
        
        {/* Product Image on Left (Top on Mobile) */}
        <div className="w-full md:w-1/2 flex flex-col space-y-4">
          <div className="relative aspect-[2/3] w-full rounded-[24px] overflow-hidden bg-zinc-950 border border-zinc-200/10 shadow-lg group">
            {/* The Active Image */}
            <AnimatePresence mode="wait">
              <ProgressiveImage 
                key={activeImageIdx}
                src={images[activeImageIdx]} 
                alt={`${post.title} - Image ${activeImageIdx + 1}`} 
                containerClassName="absolute inset-0 bg-transparent flex items-center justify-center w-full h-full"
                className={`w-full h-full object-center ${
                  post.imageFit === "contain" ? "object-contain p-4" : "object-cover"
                }`}
              />
            </AnimatePresence>
            
            {/* Overlay Navigation Buttons */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx(prev => (prev === 0 ? images.length - 1 : prev - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition hover:scale-110 flex items-center justify-center focus:outline-none z-10 cursor-pointer"
                  title="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx(prev => (prev === images.length - 1 ? 0 : prev + 1))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition hover:scale-110 flex items-center justify-center focus:outline-none z-10 cursor-pointer"
                  title="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Superimposed Floating Double Tap Heart Indicator & Share Icon */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              <motion.button
                onClick={triggerLike}
                animate={isLikeAnimating ? { scale: [1, 1.4, 0.85, 1.15, 1] } : { scale: 1 }}
                className="p-3 bg-black/60 hover:bg-black/80 backdrop-blur-md rounded-full shadow-md text-white transition hover:scale-105"
                title="Like product"
              >
                <Heart 
                  className={`w-5 h-5 ${isLiked ? "fill-rose-500 text-rose-500" : "text-white hover:text-rose-400"}`} 
                />
              </motion.button>
              
              <div className="relative">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="p-3 bg-black/60 hover:bg-black/80 backdrop-blur-md rounded-full shadow-md text-white transition hover:scale-105 flex items-center justify-center focus:outline-none"
                  title="Share product link"
                >
                  <Share2 className="w-5 h-5 text-white" />
                </button>
                <AnimatePresence>
                  {copiedLink && (
                    <motion.span 
                      initial={{ opacity: 0, y: 5, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -5, scale: 0.95 }}
                      className="absolute top-12 right-0 px-2 py-0.5 bg-zinc-900 text-white text-[9px] font-bold font-mono rounded-md whitespace-nowrap shadow-md border border-zinc-800 z-50"
                    >
                      COPIED!
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Counter Bar */}
            {images.length > 1 && (
              <div className="absolute bottom-4 right-4 px-2.5 py-1 bg-black/60 backdrop-blur-md text-white rounded-full text-[10px] font-black font-mono tracking-widest z-10">
                {activeImageIdx + 1} / {images.length}
              </div>
            )}
          </div>

          {/* Sliding pagination indicator dots (Instagram style) */}
          {images.length > 1 && (
            <div className="flex justify-center items-center gap-1.5 py-0.5">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeImageIdx 
                      ? "bg-rose-500 w-3" 
                      : "bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-500"
                  }`}
                  title={`Go to image ${idx + 1}`}
                />
              ))}
            </div>
          )}

          {/* Underneath thumbnail navigation tray for easy clicking */}
          {images.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative w-12 h-16 rounded-xl overflow-hidden shrink-0 transition-all duration-300 border bg-zinc-900 ${
                    idx === activeImageIdx 
                      ? "ring-2 ring-rose-500 border-transparent opacity-100 scale-102"
                      : "border-zinc-200 dark:border-zinc-800 opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Verification Badge */}
          <div className="flex items-center gap-2 py-1 px-3 bg-zinc-100 dark:bg-zinc-950/60 rounded-xl justify-between">
            <span className="text-[10px] text-zinc-400 uppercase font-mono">
              {isBlog ? "Author verified reference" : "Curator verified link"}
            </span>
            <span className={`text-[10px] font-black uppercase tracking-wider font-display ${isBlog ? "text-emerald-500" : "text-rose-450 dark:text-rose-400"}`}>
              {isBlog ? "Editorial Read" : "100% Genuine"}
            </span>
          </div>
        </div>

        {/* Product Info Description + CTAs on Right */}
        <div className="w-full md:w-1/2 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            
            {/* Price Tag */}
            <div className={`inline-block text-2xl font-black font-display tracking-tight leading-none px-4 py-2 rounded-2xl border ${
              isBlog
                ? "bg-emerald-500/5 text-emerald-600 border-emerald-500/10 dark:text-emerald-400"
                : "bg-rose-500/5 text-rose-500 border-rose-500/10"
            }`}>
              {post.price || (isBlog ? "Read Article" : "$0.00")}
            </div>

            {/* Name */}
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black font-display tracking-tight leading-tight text-zinc-900 dark:text-zinc-100">
                {post.title}
              </h1>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-zinc-500 font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>{isBlog ? "Published on " : "Added to Wardrobe catalog on "}{new Date(post.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold font-mono tracking-widest text-zinc-400 dark:text-zinc-500 uppercase">
                {isBlog ? "Article Content & Outline:" : "Description & Thoughts:"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-650 dark:text-zinc-300 leading-relaxed font-sans font-medium whitespace-pre-wrap">
                {post.description}
              </p>
            </div>

            {/* Price Buy Links - 2 or 3 buy links */}
            <div className="space-y-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <h3 className="text-xs font-bold font-mono tracking-widest text-zinc-400 dark:text-zinc-500 uppercase mb-3">
                {isBlog ? "📚 Reader Reference Link:" : `📦 Check Stores & Prices (${post.price}):`}
              </h3>
              
              {/* Primary Outlet */}
              <a
                href={post.affiliateLink || "https://medium.com"}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between w-full p-3.5 text-white font-bold text-xs rounded-xl shadow-xs transition hover:scale-[1.01] ${
                  isBlog
                    ? "bg-zinc-900 hover:bg-zinc-850 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    : "bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  {isBlog ? <BookOpen className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                  <span>{isBlog ? "Open Reference Publication Website" : "Buy from Featured Retailer (Primary)"}</span>
                </span>
                <span className="flex items-center gap-1 font-mono text-[10px] opacity-90 uppercase">
                  <span>{isBlog ? "Open Link" : "Go to Shop"}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>

              {/* Secondary Options */}
              {!isBlog && (
                <>
                  <a
                    href={generatedLink2}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full p-3 bg-zinc-100 dark:bg-zinc-950/80 hover:bg-zinc-200 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-semibold text-xs rounded-xl transition hover:scale-[1.01]"
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Alternative Offer on Amazon</span>
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[9px] text-zinc-400 uppercase">
                      <span>Search store</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>

                  <a
                    href={generatedLink3}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full p-3 bg-zinc-100 dark:bg-zinc-950/80 hover:bg-zinc-200 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-semibold text-xs rounded-xl transition hover:scale-[1.01]"
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Alternative Deals on eBay</span>
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[9px] text-zinc-400 uppercase">
                      <span>Search store</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                </>
              )}
            </div>

            {/* Share options */}
            <div className="space-y-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <h3 className="text-xs font-bold font-mono tracking-widest text-zinc-400 dark:text-zinc-500 uppercase">
                {isBlog ? "Share this blog post:" : "Share this product:"}
              </h3>
              <div className="flex flex-wrap gap-2 pt-1">
                
                {/* 1. Copy Link */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3.5 py-1.5 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-805 dark:text-zinc-200 rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? "Copied!" : "Copy Link"}</span>
                </button>

                {/* 2. Whatsapp */}
                <button
                  type="button"
                  onClick={() => triggerShare("whatsapp")}
                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>

                {/* 3. Twitter */}
                <button
                  type="button"
                  onClick={() => triggerShare("twitter")}
                  className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>X / Twitter</span>
                </button>

                {/* 4. LinkedIn */}
                <button
                  type="button"
                  onClick={() => triggerShare("linkedin")}
                  className="px-3.5 py-1.5 bg-blue-750 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </button>

              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Suggested similar products block */}
      <div className={`${cardBg} rounded-[32px] p-6 sm:p-8 space-y-4`}>
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
          <h2 className="text-base font-bold font-display uppercase tracking-wider text-rose-500 font-mono">Suggested similar products</h2>
          <span className="text-[10px] text-zinc-400 font-mono">INSIDE SAME FOLDER</span>
        </div>

        {similarProducts.length === 0 ? (
          <p className="text-xs text-zinc-400 py-4 text-center">No other curated products inside this folder bubble yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 pt-1">
            {similarProducts.map((p) => {
              const isPAuto = !p.imageRatio || p.imageRatio === "auto";
              const pRatioStyle = isPAuto ? {} : (() => {
                const ratioSpec = p.imageRatio || "auto";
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

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectProduct(p.id)}
                  className="group cursor-pointer bg-zinc-50 dark:bg-zinc-950 p-3 sm:p-4 rounded-2xl border border-zinc-200 dark:border-zinc-850 hover:border-rose-450 dark:hover:border-rose-500 transition-all duration-300 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    {/* Media container following precise aspect-ratios */}
                    <div 
                      style={pRatioStyle}
                      className={`w-full rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 relative flex items-center justify-center ${isPAuto ? "aspect-square" : ""}`}
                    >
                      <ProgressiveImage
                        src={p.imageUrl}
                        alt={p.title}
                        containerClassName="absolute inset-0 bg-zinc-200 dark:bg-zinc-900"
                        className={`w-full ${isPAuto ? "h-auto" : "h-full"} group-hover:scale-105 transition-all duration-500 ${
                          p.imageFit === "contain" ? "object-contain p-2" : "object-cover"
                        }`}
                      />

                      {/* Multiple images indicator */}
                      {p.additionalImages && p.additionalImages.length > 0 && (
                        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs p-1 px-1.5 rounded-md text-white text-[8px] font-bold font-mono tracking-wider">
                          1/{p.additionalImages.length + 1}
                        </div>
                      )}
                    </div>
                    {/* Text header below cover with title & price */}
                    <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100 mt-2.5 group-hover:text-rose-500 transition-colors line-clamp-1">
                      {p.title}
                    </h4>
                    <span className="text-[11px] font-mono text-zinc-500 font-bold mt-1 block">{p.price || "$0.00"}</span>
                  </div>
                  <div className="flex items-center justify-end mt-2.5 pt-2 border-t border-zinc-150/40 dark:border-zinc-850/60">
                    <span className="text-[10px] font-bold text-rose-500 group-hover:underline flex items-center gap-1">
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Item Comments & Reviews Gated section */}
      <div className={`${cardBg} rounded-[32px] p-6 sm:p-8 space-y-4`}>
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2.5">
          <h2 className="text-base font-bold font-display uppercase tracking-wider text-rose-500 font-mono flex items-center gap-1.5">
            <MessageCircle className="w-5 h-5 text-rose-500" />
            <span>Public Comments &amp; Reviews ({comments.length})</span>
          </h2>
          <span className="text-[10px] text-zinc-400 font-mono">Verified Followers</span>
        </div>

        {errorMessage && (
          <div className="p-2 bg-red-100/50 text-red-600 text-xs rounded-xl font-bold">{errorMessage}</div>
        )}

        {/* Display Comments list */}
        <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
          {comments.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">No reviews submitted yet. Be the first to express your styling opinion!</p>
          ) : (
            comments.map((comm) => (
              <div key={comm.id} className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-850 rounded-2xl flex flex-col space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-zinc-850 dark:text-zinc-100">{comm.userName}</span>
                  <span className="text-[9px] text-zinc-400 font-mono">
                    {new Date(comm.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-normal font-sans font-medium">{comm.text}</p>
              </div>
            ))
          )}
        </div>

        {/* Post Comment Input */}
        {user.uid ? (
          <form onSubmit={submitComment} className="flex gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 pt-3">
            <input
              type="text"
              required
              disabled={loadingComment}
              placeholder="Post a curated product review..."
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              className="flex-1 px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white dark:bg-zinc-950 font-medium text-zinc-850 dark:text-white"
            />
            <button
              type="submit"
              disabled={loadingComment}
              className="px-4 py-2 bg-black hover:bg-zinc-800 dark:bg-rose-500 dark:hover:bg-rose-600 font-bold text-white text-xs rounded-xl flex items-center gap-1 shadow-md transition-all cursor-pointer hover:scale-103"
            >
              {loadingComment ? "Sending..." : "Comment"}
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <p className="text-[10px] text-zinc-400 text-center font-mono py-1.5 bg-zinc-50 dark:bg-zinc-950 rounded-lg">
            Connect an active account to leave public reviews on curations.
          </p>
        )}
      </div>

    </div>
  );
}
