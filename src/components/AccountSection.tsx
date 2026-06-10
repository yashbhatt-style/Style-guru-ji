/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  User, Mail, Shield, CheckCircle2, Heart, MessageSquare, LogOut, 
  Sparkles, ExternalLink, RefreshCw, Layers, Award
} from "lucide-react";
import { UserSession, ProductPost, CommentEngagement, LikeEngagement, LoginHistoryEntry } from "../types";
import { SiteConfig } from "./SiteCustomizer";

interface AccountSectionProps {
  user: UserSession;
  posts: ProductPost[];
  siteConfig: SiteConfig;
  isDarkTheme: boolean;
  onLogout: () => void;
  onSelectProduct: (id: string | null) => void;
  onSelectFolder: (id: string | null) => void;
  setCurrentTab: (tab: "home" | "about" | "privacy" | "contact" | "account") => void;
}

export default function AccountSection({
  user,
  posts,
  siteConfig,
  isDarkTheme,
  onLogout,
  onSelectProduct,
  onSelectFolder,
  setCurrentTab
}: AccountSectionProps) {
  const [likesCount, setLikesCount] = useState(0);
  const [commentsList, setCommentsList] = useState<CommentEngagement[]>([]);
  const [likedPosts, setLikedPosts] = useState<ProductPost[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([]);

  useEffect(() => {
    // Determine provider type
    const isGoogle = user.uid.startsWith("google");
    
    // Read local simulation state for likes & comments
    try {
      const cachedLikesRaw = localStorage.getItem("affiliate_likes");
      const cachedCommentsRaw = localStorage.getItem("affiliate_comments");
      const cachedHistoryRaw = localStorage.getItem("login_history");
      
      if (cachedLikesRaw) {
        const likes: LikeEngagement[] = JSON.parse(cachedLikesRaw);
        const userLikes = likes.filter(l => l.userId === user.uid);
        setLikesCount(userLikes.length);
        
        // Map liked posts
        const likedIds = new Set(userLikes.map(l => l.postId));
        const matchedPosts = posts.filter(p => likedIds.has(p.id));
        setLikedPosts(matchedPosts);
      }
      
      if (cachedCommentsRaw) {
        const comments: CommentEngagement[] = JSON.parse(cachedCommentsRaw);
        const userComments = comments.filter(c => c.userId === user.uid);
        setCommentsList(userComments);
      }

      if (cachedHistoryRaw) {
        const history: LoginHistoryEntry[] = JSON.parse(cachedHistoryRaw);
        setLoginHistory(history);
      }
    } catch (e) {
      console.error("Failed to parse user activity metrics or history:", e);
    }
  }, [user.uid, posts]);

  const cardStyle = isDarkTheme 
    ? "bg-zinc-900/65 border border-zinc-800 text-white" 
    : "bg-white border border-zinc-150 text-zinc-900 shadow-xs";

  const accentTextClass = {
    rose: "text-rose-400",
    blue: "text-sky-400",
    emerald: "text-emerald-400",
    amber: "text-amber-500"
  }[siteConfig.accentColor] || "text-rose-405";

  const accentBgClass = {
    rose: "bg-rose-500/10 text-rose-450",
    blue: "bg-sky-500/10 text-sky-450",
    emerald: "bg-emerald-500/10 text-emerald-450",
    amber: "bg-amber-500/10 text-amber-500"
  }[siteConfig.accentColor] || "bg-rose-500/10";

  const accentBadgeClass = {
    rose: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    blue: "bg-sky-500/10 text-sky-400 border border-sky-500/20",
    emerald: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-500 border border-amber-500/20"
  }[siteConfig.accentColor] || "bg-rose-500/10 text-rose-400";

  const accentBgGradient = {
    rose: "from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700",
    blue: "from-sky-400 to-blue-500 hover:from-sky-500 hover:to-blue-600",
    emerald: "from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600",
    amber: "from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600"
  }[siteConfig.accentColor] || "from-rose-500 to-pink-600";

  // Identifiers for Google vs Email login
  const isGoogleAccount = user.uid.startsWith("google") || (user.email && user.email.includes("google"));
  const isFakeDemoAccount = !user.uid;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 text-left">
      
      {/* Title Header */}
      <div className="border-b border-zinc-800 pb-4">
        <h1 className={`text-2xl font-black font-display tracking-tight ${isDarkTheme ? "text-white" : "text-zinc-950"}`}>
          My Customer Account
        </h1>
        <p className={`text-xs ${isDarkTheme ? "text-zinc-400" : "text-zinc-500"}`}>
          Manage your registered connection status, view curate engagement saves, and lookbook interactions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column - Connection Info Summary */}
        <div className="md:col-span-5 space-y-6">
          <div className={`${cardStyle} rounded-3xl p-6 relative overflow-hidden transition-all duration-300`}>
            {/* Visual background ambient glow design */}
            <div className={`absolute top-0 right-0 w-24 h-24 rounded-full filter blur-xl opacity-20 bg-gradient-to-tr ${accentBgGradient}`} />
            
            <div className="flex flex-col items-center text-center space-y-4">
              {/* Profile Avatar Identity */}
              <div className={`w-16 h-16 rounded-full bg-gradient-to-tr ${accentBgGradient} p-[3px] shadow-xs shrink-0 flex items-center justify-center`}>
                <div className={`w-full h-full rounded-full flex items-center justify-center font-display font-black text-lg border-2 uppercase ${
                  isDarkTheme ? "bg-zinc-950 text-white border-zinc-950" : "bg-white text-zinc-950 border-white"
                }`}>
                  {user.displayName ? user.displayName.substring(0, 2) : "C"}
                </div>
              </div>

              <div className="space-y-1">
                <h3 className={`text-base font-black font-display ${isDarkTheme ? "text-white" : "text-zinc-900"}`}>
                  {user.displayName || "Lovely Follower"}
                </h3>
                <span className={`inline-block px-2 py-0.5 text-[8px] font-mono tracking-widest uppercase rounded-md font-extrabold ${accentBadgeClass}`}>
                  {user.isAdmin ? "👑 Catalog Admin" : "🛍️ Verified Customer"}
                </span>
              </div>

              {/* Verified Badge Details */}
              <div className="pt-4 w-full border-t border-zinc-100/10 dark:border-zinc-800/60 font-mono text-[11px] space-y-2.5 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Account Type:</span>
                  <strong className="text-zinc-200 flex items-center gap-1">
                    {isGoogleAccount ? (
                      <>
                        <svg className="w-3 h-3 text-red-400 fill-current inline" viewBox="0 0 24 24">
                          <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.242 4.114-3.411 0-6.19-2.78-6.19-6.19s2.78-6.19 6.19-6.19c1.483 0 2.825.524 3.886 1.39l3.053-3.053C18.795 2.502 15.7 1 12 1 5.925 1 1 5.925 1 12s4.925 11 11 11c6.333 0 10.5-4.453 10.5-10.715 0-.712-.073-1.424-.188-2H12.24z"/>
                        </svg>
                        <span>Google Linked</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-3 h-3 text-zinc-400" />
                        <span>Email Linked</span>
                      </>
                    )}
                  </strong>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Registered Email:</span>
                  <span className="text-zinc-100 font-sans truncate max-w-[150px]" title={user.email || "No Email"}>
                    {user.email || "Not linked"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Status Verification:</span>
                  <span className="text-emerald-500 font-sans flex items-center gap-1 text-[10px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Real-Time ID</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Unique ID:</span>
                  <code className="text-zinc-400 bg-zinc-950 p-1 px-1.5 rounded-sm text-[9px] max-w-[120px] truncate" title={user.uid}>
                    {user.uid}
                  </code>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 w-full">
                <button
                  onClick={onLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white px-4 rounded-xl text-xs font-bold transition-all duration-300 shadow-xs cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout / Switch Account</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - User Activity Ledger & Favorites */}
        <div className="md:col-span-7 space-y-6">
          
          {/* Quick Metrics Header */}
          <div className="grid grid-cols-2 gap-4">
            <div className={`${cardStyle} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`p-2 rounded-xl ${accentBgClass}`}>
                <Heart className="w-5 h-5 fill-current" />
              </div>
              <div className="text-left font-mono">
                <span className="text-[10px] block uppercase text-zinc-400 tracking-wider">Saved Likes</span>
                <strong className={`text-base font-extrabold ${isDarkTheme ? "text-white" : "text-zinc-950"}`}>{likesCount} Items</strong>
              </div>
            </div>

            <div className={`${cardStyle} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`p-2 rounded-xl bg-indigo-500/10 text-indigo-400`}>
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="text-left font-mono">
                <span className="text-[10px] block uppercase text-zinc-400 tracking-wider">Comments Left</span>
                <strong className={`text-base font-extrabold ${isDarkTheme ? "text-white" : "text-zinc-950"}`}>{commentsList.length} reviews</strong>
              </div>
            </div>
          </div>

          {/* Favorites List section */}
          <div className={`${cardStyle} rounded-3xl p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-zinc-805 border-zinc-800 pb-3">
              <div className="flex items-center gap-1.5 font-display font-black text-xs uppercase tracking-wider text-rose-500">
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span>SAVED ARCHIVES WISHLIST</span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono font-bold">LOCKED IN SESSION</span>
            </div>

            {likedPosts.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                  You haven't liked any outfit curations yet. Return to the Feed catalog and click the love icon on products that fit your style!
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentTab("home")}
                  className={`text-xs font-extrabold hover:underline ${accentTextClass}`}
                >
                  Explore Feed &rarr;
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                {likedPosts.map((post) => (
                  <div 
                    key={post.id} 
                    onClick={() => {
                      onSelectProduct(post.id);
                      onSelectFolder(post.folderId);
                      setCurrentTab("home");
                    }}
                    className="flex gap-2.5 p-2 rounded-xl bg-zinc-950/40 hover:bg-zinc-950 border border-zinc-850 hover:border-zinc-700 cursor-pointer transition duration-200 group text-left align-middle"
                  >
                    <img 
                      src={post.imageUrl} 
                      alt={post.title} 
                      className="w-10 h-10 object-cover rounded-lg shrink-0 border border-zinc-800"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 flex-1 flex flex-col justify-center">
                      <h4 className="text-[11px] font-bold text-zinc-200 truncate group-hover:text-white">
                        {post.title}
                      </h4>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[10px] font-mono text-emerald-400 font-bold">{post.price}</span>
                        <span className={`text-[8px] font-mono ${accentTextClass} flex items-center gap-0.5 font-bold`}>
                          <span>View Deal</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Comments/Review activity card */}
          <div className={`${cardStyle} rounded-3xl p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-zinc-805 border-zinc-800 pb-3">
              <div className="flex items-center gap-1.5 font-display font-black text-xs uppercase tracking-wider text-indigo-400">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>MY ASKED QUESTIONS & REVIEWS</span>
              </div>
            </div>

            {commentsList.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-zinc-400">
                  No public questions or feedback submitted under outfits yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {commentsList.map((comm) => {
                  const matchingPost = posts.find(p => p.id === comm.postId);
                  return (
                    <div 
                      key={comm.id}
                      onClick={() => {
                        if (matchingPost) {
                          onSelectProduct(comm.postId);
                          onSelectFolder(matchingPost.folderId);
                          setCurrentTab("home");
                        }
                      }}
                      className="p-3 rounded-xl bg-zinc-950/40 hover:bg-zinc-950/80 border border-zinc-850 hover:border-zinc-700 transition cursor-pointer text-left space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[9px] font-mono">
                        <span className={`font-bold ${accentTextClass}`}>
                          Under: {matchingPost ? matchingPost.title : "Outfit"}
                        </span>
                        <span className="text-zinc-500">
                          {new Date(comm.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 font-medium italic line-clamp-2">
                        "{comm.text}"
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Core Sign-In History logs showing date & times */}
          <div className={`${cardStyle} rounded-3xl p-6 space-y-4`}>
            <div className="flex items-center justify-between border-b border-zinc-805 border-zinc-800 pb-3">
              <div className="flex items-center gap-1.5 font-display font-black text-xs uppercase tracking-wider text-amber-500">
                <Shield className="w-4 h-4 text-rose-500" />
                <span>My Authenticated Sign-In History</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                SECURE
              </span>
            </div>

            {loginHistory.length === 0 ? (
              <div className="py-8 text-center text-zinc-400">
                <p className="text-xs">No local sign-in history parsed on this system yet.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {loginHistory.map((entry, idx) => (
                  <div 
                    key={idx}
                    className="p-3 rounded-xl bg-zinc-950/20 dark:bg-zinc-950/40 border border-zinc-150 dark:border-zinc-850 hover:border-zinc-300 dark:hover:border-zinc-700 transition text-left space-y-2"
                  >
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-zinc-500">
                        Method: <strong className="text-zinc-700 dark:text-zinc-300">{entry.method} Entry</strong>
                      </span>
                      <strong className="text-rose-500">
                        {new Date(entry.timestamp).toLocaleString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </strong>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-850 dark:text-zinc-200 truncate">
                          {entry.displayName || "Unknown User"}
                        </p>
                        <span className="text-[10px] text-zinc-450 dark:text-zinc-400 block truncate font-mono">
                          {entry.email || "No Email"}
                        </span>
                      </div>
                      <span className={`text-[8.5px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        entry.email === "yashbhatt748@gmail.com"
                          ? "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700"
                      }`}>
                        {entry.email === "yashbhatt748@gmail.com" ? "OWNER" : "VISITOR"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
