/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Heart, ShoppingBag, Grid, RefreshCw, Layers, ShieldAlert, Sparkles, CheckCircle, ArrowRight, BookOpen, Clock, Settings, Pencil, ArrowLeft
} from "lucide-react";
import { CollectionFolder, ProductPost, UserSession } from "./types";
import { dbService, checkFirestoreReady } from "./services/dbService";
import Navigation from "./components/Navigation";
import FolderGrid from "./components/FolderGrid";
import PostCard from "./components/PostCard";
import AdminUploadModal from "./components/AdminUploadModal";
import ProductDetailView from "./components/ProductDetailView";
import StaticPages from "./components/StaticPages";
import ConnectModal from "./components/ConnectModal";
import { motion, AnimatePresence } from "motion/react";
import SiteCustomizer, { SiteConfig } from "./components/SiteCustomizer";
import AccountSection from "./components/AccountSection";
import AIAssistant from "./components/AIAssistant";

// Pre-defined Simulation Identity accounts
const ADMIN_SESSION: UserSession = {
  uid: "admin-uid-yashbhatt",
  email: "yashbhatt748@gmail.com",
  displayName: "Yash Bhatt",
  emailVerified: true,
  isAdmin: true
};

export default function App() {
  // Load site brand customizer state from cache
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    const cached = localStorage.getItem("site_config");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (err) {}
    }
    // Default config values requested by the client (Pitch Black with elegant Rose Red font colors)
    return {
      siteName: "yashbhatt_hub",
      siteLogo: "crown",
      themeBg: "black",
      accentColor: "rose",
      animationStyle: "slide"
    };
  });

  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Load session from localStorage, or default to empty visitor session to trigger the ConnectModal
  const [user, setUser] = useState<UserSession>(() => {
    const cached = localStorage.getItem("connected_user_session");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (err) {
        // Fallback
      }
    }
    // New visitor lands as un-onboarded guest (triggers ConnectModal immediately)
    return {
      uid: "",
      email: null,
      displayName: null,
      emailVerified: false,
      isAdmin: false
    };
  });

  const [collections, setCollections] = useState<CollectionFolder[]>([]);
  const [posts, setPosts] = useState<ProductPost[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<"home" | "about" | "privacy" | "contact" | "account">("home");
  const [isCloudConnected, setIsCloudConnected] = useState(false);

  // Automatic Device layout handles columns organically depending on device viewport height and width
  const selectedLayoutId = "auto";

  // Folder selection screen responsive and fluid layout classes (Instagram Explore bento grid)
  const folderLayoutGridClass = "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 auto-rows-[160px] sm:auto-rows-[210px] md:auto-rows-[240px] lg:auto-rows-[260px] grid-flow-dense w-full mx-auto pb-4";

  // Feed selection screen responsive and fluid layout classes (Pinterest-style columns layout)
  const postLayoutGridClass = "columns-2 sm:columns-2 md:columns-2 lg:columns-3 xl:columns-4 gap-3 md:gap-4 space-y-3 md:space-y-4 w-full";

  // Container style adjustments for direct, seamless fluid rendering
  const mainDeviceWrapperStyle = "w-full max-w-6xl mx-auto transition-all duration-300";

  // URL sync handler for deep link lookbook sharing and popstate synchronization
  useEffect(() => {
    const syncStateFromURL = () => {
      const params = new URLSearchParams(window.location.search);
      const prodId = params.get("product");
      const foldId = params.get("folder");
      const tabId = params.get("tab") as any;
      
      setSelectedPostId(prodId);
      setActiveFolderId(foldId);
      setCurrentTab(tabId || "home");
    };

    // Run initially
    syncStateFromURL();

    window.addEventListener("popstate", syncStateFromURL);
    return () => {
      window.removeEventListener("popstate", syncStateFromURL);
    };
  }, []);

  const handleTabChange = (tab: "home" | "about" | "privacy" | "contact" | "account") => {
    setCurrentTab(tab);
    if (tab !== "home") {
      setSelectedPostId(null);
      setActiveFolderId(null);
    }
    const params = new URLSearchParams(window.location.search);
    if (tab && tab !== "home") {
      params.set("tab", tab);
    } else {
      params.delete("tab");
    }
    params.delete("product");
    params.delete("folder");
    const newPath = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.pushState(null, "", newPath);
  };

  const handleSelectProduct = (postId: string | null) => {
    setSelectedPostId(postId);
    const params = new URLSearchParams(window.location.search);
    if (postId) {
      params.set("product", postId);
    } else {
      params.delete("product");
    }
    const newPath = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.pushState(null, "", newPath);
  };

  const handleSelectFolder = (folderId: string | null) => {
    setActiveFolderId(folderId);
    setSelectedPostId(null);
    const params = new URLSearchParams(window.location.search);
    if (folderId) {
      params.set("folder", folderId);
    } else {
      params.delete("folder");
    }
    params.delete("product");
    const newPath = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
    window.history.pushState(null, "", newPath);
  };

  // Profile customization states
  const [profileName, setProfileName] = useState(() => localStorage.getItem("profile_name") || "Yash Bhatt");
  const [profileUsername, setProfileUsername] = useState(() => localStorage.getItem("profile_username") || "yashbhatt_hub");
  const [profileBio, setProfileBio] = useState(() => localStorage.getItem("profile_bio") || "I Curate High-Performance Tech setups, Clean Summer Wear, and Cozy Winter Hoodies. Followers can like and ask questions underneath each post. Tap \"Shop Deal\" to redeem active affiliate coupons dynamically!");
  const [instagramHandle, setInstagramHandle] = useState(() => localStorage.getItem("instagram_handle") || "yashbhatt");
  const [pinterestHandle, setPinterestHandle] = useState(() => localStorage.getItem("pinterest_handle") || "yashbhatt");
  const [facebookHandle, setFacebookHandle] = useState(() => localStorage.getItem("facebook_handle") || "yashbhatt");
  const [twitterHandle, setTwitterHandle] = useState(() => localStorage.getItem("twitter_handle") || "yashbhatt");
  const [linkedinHandle, setLinkedinHandle] = useState(() => localStorage.getItem("linkedin_handle") || "yashbhatt");
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("profile_name", profileName.trim());
    localStorage.setItem("profile_username", profileUsername.trim());
    localStorage.setItem("profile_bio", profileBio.trim());
    localStorage.setItem("instagram_handle", instagramHandle.trim());
    localStorage.setItem("pinterest_handle", pinterestHandle.trim());
    localStorage.setItem("facebook_handle", facebookHandle.trim());
    localStorage.setItem("twitter_handle", twitterHandle.trim());
    localStorage.setItem("linkedin_handle", linkedinHandle.trim());
    setIsEditingProfile(false);
  };

  // Sync data on startup and when user switches or after write
  const fetchCatalogData = async () => {
    try {
      setLoading(true);
      const colsResponse = await dbService.getCollections();
      const posResponse = await dbService.getPosts();
      setCollections(colsResponse);
      setPosts(posResponse);
    } catch (e) {
      console.error("Database query sync interrupted:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalogData();
    // Verify check for real Firestore
    const verifyCloud = async () => {
      const ready = await checkFirestoreReady();
      setIsCloudConnected(ready);
    };
    verifyCloud();
  }, []);

  const handleCreateFolder = async (
    name: string, 
    description: string, 
    imageUrl?: string, 
    fontColor?: string, 
    fontStyle?: string, 
    imageRatio?: string,
    type?: "affiliate" | "blog",
    imageFit?: "cover" | "contain"
  ) => {
    await dbService.createCollection(name, description, user, imageUrl, fontColor, fontStyle, imageRatio, type, imageFit);
    await fetchCatalogData();
  };

  const handleUpdateFolder = async (
    id: string, 
    name: string, 
    description: string, 
    imageUrl?: string, 
    fontColor?: string, 
    fontStyle?: string, 
    imageRatio?: string,
    type?: "affiliate" | "blog",
    imageFit?: "cover" | "contain"
  ) => {
    await dbService.updateCollection(id, name, description, user, imageUrl, fontColor, fontStyle, imageRatio, type, imageFit);
    await fetchCatalogData();
  };

  const handleDeleteFolder = async (id: string) => {
    await dbService.deleteCollection(id, user);
    await fetchCatalogData();
  };

  const handleCreatePost = async (postData: Omit<ProductPost, "id" | "likesCount" | "commentsCount" | "createdAt" | "authorId" | "authorEmail">) => {
    await dbService.createPost(postData, user);
    await fetchCatalogData();
  };

  const handleConnectUser = (session: UserSession) => {
    setUser(session);
    localStorage.setItem("connected_user_session", JSON.stringify(session));
  };

  const handleChangeUserRole = (isAdmin: boolean) => {
    if (isAdmin) {
      setUser(ADMIN_SESSION);
    } else {
      // Attempt to load their custom follower identity, else prompt connection
      const cached = localStorage.getItem("connected_user_session");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          // If the cached session is not an admin, keep it. If it was, reset to visitor connect state
          if (!parsed.isAdmin) {
            setUser(parsed);
            return;
          }
        } catch {
          // Ignored
        }
      }
      setUser({
        uid: "",
        email: null,
        displayName: null,
        emailVerified: false,
        isAdmin: false
      });
    }
  };

  const handleResetSimulator = () => {
    dbService.resetToDefaults();
    fetchCatalogData();
  };

  // Advanced search & filter pipeline satisfying strict customer specifications
  const filteredPosts = posts.filter(post => {
    const query = searchQuery.toLowerCase().trim();
    
    // 1. Tag/Folder strict categorization filter
    const matchesFolder = activeFolderId ? (post.folderId === activeFolderId) : true;
    if (!matchesFolder) return false;

    if (!query) return true;

    // 2. Keyword check (title, description, price, matching folder name)
    const matchingFolder = collections.find(c => c.id === post.folderId);
    const folderName = matchingFolder ? matchingFolder.name.toLowerCase() : "";
    
    return (
      post.title.toLowerCase().includes(query) ||
      post.description.toLowerCase().includes(query) ||
      post.price.toLowerCase().includes(query) ||
      folderName.includes(query)
    );
  });

  // Adaptive palette mappings based on site config
  const isDarkTheme = siteConfig.themeBg !== "light";

  const appBgStyle = {
    black: "bg-black text-rose-50 min-h-screen",
    "dark-gray": "bg-zinc-950 text-sky-50 min-h-screen",
    light: "bg-[#fbfbfb] text-zinc-900 min-h-screen"
  }[siteConfig.themeBg] || "bg-black text-white min-h-screen";

  const cardStyle = isDarkTheme 
    ? "bg-zinc-900/60 border border-zinc-800/85 hover:border-zinc-700 text-white" 
    : "bg-white border border-zinc-100 hover:border-zinc-200 text-zinc-900";

  const headingTextStyle = isDarkTheme ? "text-white font-black" : "text-zinc-950 font-black";
  const mutedTextStyle = isDarkTheme ? "text-zinc-400" : "text-zinc-500 font-medium";

  const accentTextClass = {
    rose: "text-rose-450 text-rose-400 hover:text-rose-300",
    blue: "text-sky-425 text-sky-400 hover:text-sky-300",
    emerald: "text-emerald-425 text-emerald-400 hover:text-emerald-300",
    amber: "text-amber-450 text-amber-450 hover:text-amber-350"
  }[siteConfig.accentColor] || "text-rose-450";

  const accentBadgeClass = {
    rose: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    blue: "bg-sky-500/10 text-sky-400 border border-sky-500/20",
    emerald: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-500 border border-amber-500/20"
  }[siteConfig.accentColor] || "bg-rose-500/10 text-rose-400 border border-rose-500/20";

  const accentBgGradient = {
    rose: "from-rose-500 to-pink-650 hover:from-rose-600 hover:to-pink-700",
    blue: "from-sky-400 to-blue-550 hover:from-sky-500 hover:to-blue-600",
    emerald: "from-emerald-400 to-teal-550 hover:from-emerald-500 hover:to-teal-600",
    amber: "from-amber-400 to-orange-550 hover:from-amber-500 hover:to-orange-600"
  }[siteConfig.accentColor] || "from-rose-500 to-pink-650";

  // Define custom site page animations dynamically matching siteConfig parameters
  const pageAnimations = (() => {
    const style = siteConfig.animationStyle || "slide";
    if (style === "none") {
      return {
        initial: {},
        animate: {},
        exit: {}
      };
    }
    if (style === "zoom") {
      return {
        initial: { opacity: 0, scale: 0.96 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.96 },
        transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
      };
    }
    if (style === "fade") {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.3 }
      };
    }
    // Default: "slide"
    return {
      initial: { opacity: 0, y: 15 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -15 },
      transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
    };
  })();

  return (
    <div id="main-catalog-hub-container" className={`${appBgStyle} flex flex-col font-sans transition-all duration-300`}>
      
      {/* 1. Global Interactive Navigation Suite */}
      <Navigation
        user={user}
        onChangeUserRole={handleChangeUserRole}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenUpload={user.isAdmin ? () => setIsUploadOpen(true) : null}
        currentTab={currentTab}
        onTabChange={handleTabChange}
        siteConfig={siteConfig}
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        socialHandles={{
          instagram: instagramHandle,
          pinterest: pinterestHandle,
          facebook: facebookHandle,
          twitter: twitterHandle,
          linkedin: linkedinHandle
        }}
      />

      {/* 2. Top Banner Status Notification */}
      {user.isAdmin && (
      <div className={`${isDarkTheme ? "bg-zinc-950/80 text-zinc-300 border-b border-zinc-900" : "bg-zinc-900 text-zinc-100"} px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 shadow-inner transition-colors duration-300`}>
        <div className="flex items-center gap-1.5 font-medium flex-wrap">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Currently Browsing as: <strong className="text-white font-semibold font-display">{user.displayName || "Unconnected Visitor"}</strong> ({user.email || "No Email linked"})</span>
          <span className={`px-2 py-0.5 ml-1.5 text-[9px] rounded-md uppercase tracking-wider font-extrabold ${user.isAdmin ? "bg-rose-500 text-white" : "bg-zinc-700 text-zinc-300"}`}>
            {user.isAdmin ? "Catalog Admin" : "Follower"}
          </span>
          {user.uid && (
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("connected_user_session");
                setUser({
                  uid: "",
                  email: null,
                  displayName: null,
                  emailVerified: false,
                  isAdmin: false
                });
              }}
              className="ml-2 px-2.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 hover:text-white text-zinc-400 text-[10px] font-mono rounded-lg cursor-pointer transition border border-zinc-700/80"
              title="Connect a different email or google account"
            >
              Change Account
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {/* Cloud vs Offline Status indicator */}
          <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline">
            Status: {isCloudConnected ? "☁️ Live Firebase Active" : "📦 Test Simulator Cache"}
          </span>
          <button 
            onClick={handleResetSimulator} 
            className="p-1 px-2.5 bg-zinc-805 hover:bg-zinc-800 text-white hover:text-zinc-50 rounded-md text-[9px] font-mono transition cursor-pointer flex items-center gap-1"
            title="Reload default outfits and products inside Local Database"
          >
            <RefreshCw className="w-3 h-3 text-amber-505 text-amber-500" />
            <span>Reset Shop Data</span>
          </button>
        </div>
      </div>
      )}

      {/* 3. Primary Catalog Grid Workspace with adaptive device layout and responsive columns */}
      <main className="flex-1 w-full mx-auto px-4 py-6 transition-all duration-300 max-w-6xl">
        
        <div className={mainDeviceWrapperStyle}>

        {/* Render Static Folder Sections if selected */}
        <AnimatePresence mode="wait">
          {currentTab === "account" ? (
            <motion.div {...pageAnimations} key="account">
              <AccountSection
                user={user}
                posts={posts}
                siteConfig={siteConfig}
                isDarkTheme={isDarkTheme}
                onLogout={() => {
                  localStorage.removeItem("connected_user_session");
                  setUser({
                    uid: "",
                    email: null,
                    displayName: null,
                    emailVerified: false,
                    isAdmin: false
                  });
                  handleTabChange("home");
                }}
                onSelectProduct={handleSelectProduct}
                onSelectFolder={handleSelectFolder}
                setCurrentTab={handleTabChange}
              />
            </motion.div>
          ) : currentTab !== "home" ? (
            <motion.div {...pageAnimations} key={currentTab}>
              <StaticPages 
                initialSection={currentTab === "about" ? "about" : currentTab === "privacy" ? "privacy" : "contact"}
                onBack={() => handleTabChange("home")} 
              />
            </motion.div>
          ) : (
            /* Main Interactive 3-Page Flow */
            selectedPostId !== null && posts.find(p => p.id === selectedPostId) ? (
              /* Page 3: Product Detail View */
              <motion.div {...pageAnimations} key={`product-${selectedPostId}`}>
                <ProductDetailView
                  post={posts.find(p => p.id === selectedPostId)!}
                  allPosts={posts}
                  user={user}
                  onBack={() => handleSelectProduct(null)}
                  onSelectProduct={handleSelectProduct}
                  onPostUpdated={fetchCatalogData}
                  isDarkTheme={isDarkTheme}
                  accentBadgeClass={accentBadgeClass}
                  accentTextClass={accentTextClass}
                  accentBgGradient={accentBgGradient}
                />
              </motion.div>
            ) : activeFolderId === null ? (
              /* Page 1: Only Folder Selection */
              <motion.div {...pageAnimations} key="folders" className="space-y-8">
              
              {/* Creator Welcome Jumbotron */}
              {user.isAdmin && (isEditingProfile ? (
                <form 
                  onSubmit={handleSaveProfile}
                  className={`${cardStyle} rounded-3xl p-6 md:p-8 shadow-xs space-y-4 text-left border-rose-500/50 max-w-2xl mx-auto`}
                >
                  <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
                    <Pencil className={`w-5 h-5 ${accentTextClass}`} />
                    <h3 className="text-sm font-extrabold font-display">Modify Creator Profile</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Creator Display Name *</label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-805 border-zinc-805 border-zinc-800 rounded-xl text-xs sm:text-sm focus:outline-none text-white border-zinc-700/60"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Social handle / Username *</label>
                      <input
                        type="text"
                        required
                        value={profileUsername}
                        onChange={(e) => setProfileUsername(e.target.value)}
                        className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-805 border-zinc-800 rounded-xl text-xs sm:text-sm focus:outline-none text-white border-zinc-700/60"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Biography / Details Summary *</label>
                    <textarea
                      required
                      rows={3}
                      value={profileBio}
                      onChange={(e) => setProfileBio(e.target.value)}
                      className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-805 border-zinc-800 rounded-xl text-xs sm:text-sm focus:outline-none text-white resize-none border-zinc-700/60"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-zinc-800 pt-3">
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Instagram Handle</label>
                      <input
                        type="text"
                        placeholder="@username"
                        value={instagramHandle}
                        onChange={(e) => setInstagramHandle(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:outline-none text-white border-zinc-700/60 font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Pinterest Handle</label>
                      <input
                        type="text"
                        placeholder="username"
                        value={pinterestHandle}
                        onChange={(e) => setPinterestHandle(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:outline-none text-white border-zinc-700/60 font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Facebook Handle</label>
                      <input
                        type="text"
                        placeholder="username"
                        value={facebookHandle}
                        onChange={(e) => setFacebookHandle(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:outline-none text-white border-zinc-700/60 font-semibold font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">Twitter/X Handle</label>
                      <input
                        type="text"
                        placeholder="username"
                        value={twitterHandle}
                        onChange={(e) => setTwitterHandle(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:outline-none text-white border-zinc-700/60 font-semibold font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-wider mb-1 font-mono text-zinc-400">LinkedIn Handle</label>
                      <input
                        type="text"
                        placeholder="username"
                        value={linkedinHandle}
                        onChange={(e) => setLinkedinHandle(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs focus:outline-none text-white border-zinc-700/60 font-semibold font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-2 border-t border-zinc-850 border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 font-bold text-zinc-300 text-xs rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className={`px-4 py-2 bg-gradient-to-r ${accentBgGradient} text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer`}
                    >
                      Save Profile
                    </button>
                  </div>
                </form>
              ) : (
                <div className={`${cardStyle} rounded-[32px] p-6 md:p-8 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-5 relative group transition-colors duration-300 max-w-2xl mx-auto`}>
                  {user.isAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(true)}
                      className={`absolute top-4 sm:top-5 right-4 sm:right-5 p-1.5 sm:p-2 rounded-2xl border transition hover:scale-105 cursor-pointer flex items-center gap-1 text-[10px] sm:text-xs font-bold px-2.5 sm:px-4 ${
                        isDarkTheme
                          ? "bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-850 hover:text-white"
                          : "bg-zinc-50 border-zinc-150 text-zinc-550 hover:bg-zinc-100 hover:text-black"
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Profile Details</span>
                    </button>
                  )}

                  <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr ${accentBgGradient} p-[3px] shadow-sm shrink-0`}>
                    <div className={`w-full h-full rounded-full flex items-center justify-center font-display font-black text-xl sm:text-2xl border-4 uppercase ${
                      isDarkTheme ? "bg-zinc-950 text-white border-zinc-950" : "bg-white text-zinc-950 border-white"
                    }`}>
                      {profileName.trim() ? profileName.slice(0, 2) : "YB"}
                    </div>
                  </div>
                  
                  <div className="text-center sm:text-left space-y-2 mt-2 sm:mt-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h1 className={`text-lg sm:text-xl font-extrabold font-display tracking-tight ${headingTextStyle}`}>{profileUsername}</h1>
                      <span className={`inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-full ${accentBadgeClass}`}>
                        ✓ Verified Curator Hub
                      </span>
                    </div>
                    
                    <p className={`text-xs sm:text-sm leading-relaxed max-w-lg font-sans ${mutedTextStyle}`}>
                      {profileBio}
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      {instagramHandle && (
                        <a 
                          href={`https://instagram.com/${instagramHandle.replace(/^@/, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-1 rounded-lg bg-zinc-800/40 border border-zinc-700/30 hover:border-rose-500/50 hover:bg-zinc-800 transition text-rose-400 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse shrink-0" />
                          Instagram
                        </a>
                      )}
                      {pinterestHandle && (
                        <a 
                          href={`https://pinterest.com/${pinterestHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-1 rounded-lg bg-zinc-800/40 border border-zinc-700/30 hover:border-rose-500/50 hover:bg-zinc-800 transition text-rose-400 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse shrink-0" />
                          Pinterest
                        </a>
                      )}
                      {facebookHandle && (
                        <a 
                          href={`https://facebook.com/${facebookHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-1 rounded-lg bg-zinc-800/40 border border-zinc-700/30 hover:border-rose-500/50 hover:bg-zinc-800 transition text-rose-400 cursor-pointer"
                        >
                          <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse shrink-0" />
                          Facebook
                        </a>
                      )}
                    </div>

                    <div className={`flex items-center justify-center sm:justify-start gap-4 text-xs font-semibold pt-1 font-display ${isDarkTheme ? "text-zinc-400" : "text-zinc-600"}`}>
                      <div><span className={`font-bold ${isDarkTheme ? "text-white" : "text-zinc-950"}`}>{posts.length}</span> curations</div>
                      <div><span className={`font-bold ${isDarkTheme ? "text-white" : "text-zinc-950"}`}>{collections.length}</span> style folders</div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Centered Collection Selector Header */}
              <div className="text-center max-w-sm mx-auto space-y-1.5 pt-4">
                <span className="text-[10px] uppercase font-mono font-black tracking-widest text-rose-500">STYLE ARCHIVES</span>
                <h2 className={`text-xl sm:text-2xl font-black font-display tracking-tight ${isDarkTheme ? "text-white" : "text-zinc-900"}`}>
                  Explore Curated Lookbooks
                </h2>
                <p className="text-xs text-zinc-400 dark:text-zinc-500 font-sans leading-relaxed">
                  Pick any styled collection below to browse affiliate outfit formulas and live merchant deals.
                </p>
              </div>

              {/* Centered List of Folders with adaptive grids */}
              <div className="w-full">
                <FolderGrid
                  collections={collections}
                  activeFolderId={activeFolderId}
                  onSelectFolder={handleSelectFolder}
                  user={user}
                  onCreateFolder={handleCreateFolder}
                  onUpdateFolder={handleUpdateFolder}
                  onDeleteFolder={handleDeleteFolder}
                  layoutGridClass={folderLayoutGridClass}
                />
              </div>

            </motion.div>
          ) : (
            /* Page 2: Selected Folder Contents Feed */
            <motion.div {...pageAnimations} key={`folder-${activeFolderId}`} className="space-y-6">
              
              {/* Back to folders navigation button */}
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800/10 dark:border-zinc-800">
                <button
                  onClick={() => handleSelectFolder(null)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer hover:scale-[1.01] ${
                    isDarkTheme 
                      ? "bg-zinc-900 hover:bg-zinc-850 text-zinc-300 hover:text-white" 
                      : "bg-white hover:bg-zinc-100 text-zinc-750 hover:text-zinc-900 shadow-xs border border-zinc-150"
                  }`}
                >
                  <ArrowLeft className="w-4 h-4 text-rose-500" />
                  <span>← Back to Style Folders</span>
                </button>
                <div className="text-xs font-mono text-zinc-550 dark:text-zinc-400">
                  Inside Section: <strong className="text-rose-500 font-display">{collections.find(c => c.id === activeFolderId)?.name || "Folder"}</strong>
                </div>
              </div>

              {/* Column Splitting layout logic */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column (Vertical Category Folders navigator) */}
            <div className="hidden lg:hidden">
              
              {/* Vertical Categories list */}
              <div className={`${cardStyle} rounded-3xl p-5 sm:p-6 shadow-xs transition-colors duration-300`}>
                <h3 className={`text-[10px] font-black font-mono uppercase tracking-widest mb-4 ${isDarkTheme ? "text-zinc-400" : "text-zinc-455 text-zinc-400"}`}>
                  📁 Style Folders (Select to Filter)
                </h3>
                <FolderGrid
                  collections={collections}
                  activeFolderId={activeFolderId}
                  onSelectFolder={setActiveFolderId}
                  user={user}
                  onCreateFolder={handleCreateFolder}
                  onUpdateFolder={handleUpdateFolder}
                  onDeleteFolder={handleDeleteFolder}
                  layoutGridClass="grid grid-cols-1 gap-4 w-full"
                />
              </div>

              {/* Affiliate Disclosure Box */}
              <div className={`${cardStyle} rounded-3xl p-6 shadow-xs space-y-4 hidden lg:block transition-colors duration-300`}>
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-xl shrink-0 ${accentBadgeClass}`}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className={`text-sm font-bold font-display leading-tight ${headingTextStyle}`}>Affiliate Transparency</h3>
                </div>
                <p className={`text-xs leading-relaxed font-sans block ${mutedTextStyle}`}>
                  This catalog utilizes custom referral affiliate links. When you click <strong>"Shop Deal"</strong> to make a purchase, the merchant credits a tiny percentage of the sale to our curator at zero additional cost to you. This support fuels our lookbook testing and research!
                </p>
                <div className="pt-2 border-t border-zinc-700/60 text-[10px] text-zinc-500 font-mono">
                  • Zero Tracking Ads • Safe Merchant Redirection
                </div>
              </div>

              {/* Security Shield box */}
              <div className="bg-zinc-950 text-white rounded-3xl p-6 shadow-md border border-zinc-900 space-y-4 hidden lg:block">
                <div className="flex items-center gap-2 text-amber-500">
                  <Layers className="w-5 h-5 shrink-0" />
                  <h3 className="text-sm font-bold font-display leading-tight">Access Control (ABAC Check)</h3>
                </div>
                <div className="text-xs text-zinc-300 leading-relaxed space-y-2">
                  <p>
                    Our application features complete protection rules:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-zinc-400">
                    <li>Only <strong>yashbhatt748@gmail.com</strong> can create categories and publish review cards.</li>
                    <li>Followers can read catalog items, like, and leave public reviews.</li>
                  </ul>
                  <p className="text-[10px] text-zinc-500 font-mono pt-1">
                    Toggle your role at the top bar to test rules instantly.
                  </p>
                </div>
              </div>

              {/* Developer / Sandbox instructions box */}
              <div className={`${isDarkTheme ? "bg-zinc-900/10 border border-zinc-900 text-zinc-400" : "bg-zinc-100/60 border border-zinc-200 text-zinc-550"} rounded-3xl p-6 text-xs space-y-2 hidden lg:block`}>
                <h4 className={`font-bold font-mono uppercase tracking-wider text-[10px] ${isDarkTheme ? "text-zinc-300" : "text-zinc-700"}`}>Database Synchronization</h4>
                <p>Curated and customizable styling parameters (such as folder colors and style types) are saved instantly in your local DB and loaded for every guest session.</p>
              </div>

            </div>

            {/* Right Column (Hero Welcome + Instagram feeds + Products lists) */}
            <div className="lg:col-span-12 w-full space-y-6">
              
              {/* Active Lookbook Details header indicator */}
              <div className={`${cardStyle} rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 transition-all duration-300`}>
                <div className="space-y-1.5 text-left w-full">
                  <span className="text-[10px] font-black tracking-widest font-mono text-rose-500 uppercase">ACTIVE LOCKER ARCHIVES</span>
                  <h2 className={`text-xl sm:text-2xl font-black font-display tracking-tight ${isDarkTheme ? "text-white" : "text-zinc-900"}`}>
                    {collections.find(c => c.id === activeFolderId)?.name || "Style Folder"}
                  </h2>
                  <p className={`text-xs max-w-3xl font-sans ${mutedTextStyle} leading-relaxed`}>
                    {collections.find(c => c.id === activeFolderId)?.description || "Find highly curated and matching outfits. Direct access link with affiliate vouchers."}
                  </p>
                </div>
                
                {/* Stats card */}
                <div className="flex items-center gap-4 shrink-0 bg-zinc-50 dark:bg-zinc-950 p-3 rounded-2xl border border-zinc-150 dark:border-zinc-900 text-xs text-left w-full sm:w-auto font-mono">
                  <div>
                    <span className="block text-[8px] font-sans font-bold text-zinc-400 uppercase tracking-widest">ITEMS COUNT</span>
                    <strong className="text-xs font-display font-black text-rose-500">{filteredPosts.length} Item(s)</strong>
                  </div>
                </div>
              </div>

              {/* Feed Grid header */}
              <div className={`flex items-center justify-between pb-1 border-b transition-colors duration-300 ${isDarkTheme ? "border-zinc-800" : "border-zinc-100"}`}>
                <h2 className={`text-sm font-black font-display tracking-wider uppercase flex items-center gap-1.5 ${mutedTextStyle}`}>
                  <Grid className={`w-4 h-4 ${accentTextClass}`} /> 
                  {searchQuery ? "Search Results" : activeFolderId ? "Folder Catalog Feed" : "All Curated Looks"}
                </h2>
                <span className="text-xs text-zinc-400 font-medium font-mono">{filteredPosts.length} Item(s) listed</span>
              </div>

              {/* Core Instagram Feed list */}
              {loading ? (
                <div className={postLayoutGridClass}>
                  {[1, 2, 3, 4].map((i) => (
                    <div 
                      key={i}
                      className={`break-inside-avoid p-4 rounded-[28px] animate-pulse space-y-4 ${cardStyle} transition duration-300`}
                    >
                      {/* Image Placeholder */}
                      <div className={`w-full rounded-2xl bg-zinc-200 dark:bg-zinc-800 ${
                        i % 2 === 0 ? "h-64 sm:h-80" : "h-48 sm:h-64"
                      }`} />
                      
                      <div className="space-y-2 text-left">
                        {/* Folder / Category badge placeholder */}
                        <div className="h-3.5 bg-zinc-200 dark:bg-zinc-800 rounded-md w-1/4" />
                        
                        {/* Title placeholder */}
                        <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded-md w-3/4" />
                        
                        {/* Description paragraphs placeholder */}
                        <div className="space-y-1 pt-1.5">
                          <div className="h-3 bg-zinc-200 dark:bg-[#1a1a1a] rounded-md w-full" />
                          <div className="h-3 bg-zinc-200 dark:bg-[#1a1a1a] rounded-md w-5/6" />
                        </div>
                      </div>

                      {/* Bottom interactive action triggers placeholder */}
                      <div className="flex justify-between items-center pt-3 border-t border-zinc-100 dark:border-zinc-850">
                        <div className="h-4 bg-zinc-200 dark:bg-zinc-850 rounded-md w-1/5" />
                        <div className="h-8 bg-zinc-200 dark:bg-zinc-800 rounded-xl w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className={`text-center py-16 rounded-3xl p-8 space-y-4 ${cardStyle}`}>
                  <ShoppingBag className="w-12 h-12 text-zinc-400 mx-auto" />
                  <h3 className="text-base font-bold">No matching items found</h3>
                  <p className={`text-xs max-w-sm mx-auto ${mutedTextStyle}`}>
                    Try clearing your search query or select another folder bubble on top to find items quickly.
                  </p>
                  {(searchQuery || activeFolderId) && (
                    <button
                      onClick={() => { setSearchQuery(""); setActiveFolderId(null); }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                /* Grid container adjusted dynamically for different device layouts & grid viewports */
                <div className={postLayoutGridClass}>
                  {filteredPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      user={user}
                      onPostUpdated={fetchCatalogData}
                      onSelectProduct={handleSelectProduct}
                      viewMode="grid"
                      isDarkTheme={isDarkTheme}
                    />
                  ))}
                </div>
              )}

            </div>

          </div>

        </motion.div>
        )
      )}
      </AnimatePresence>

        </div>
      </main>

      {/* 4. Global Floating Creator Upload Form (strictly permitted for Admin) */}
      {isUploadOpen && user.isAdmin && (
        <AdminUploadModal
          collections={collections}
          onClose={() => setIsUploadOpen(false)}
          onPostCreated={handleCreatePost}
          user={user}
        />
      )}

      {/* 5. Footer */}
      <footer className={`py-6 mt-12 text-center text-xs font-sans border-t transition-colors duration-300 ${isDarkTheme ? "bg-zinc-950 border-zinc-900 text-zinc-500" : "bg-white border-zinc-100 text-zinc-400"}`}>
        <div className="max-w-6xl mx-auto px-4 space-y-2">
          <p>© 2026 {siteConfig.siteName} Affiliate Curations hub. All rights reserved.</p>
          <div className="flex items-center justify-center gap-4 text-[10px] font-bold tracking-wider">
            <button onClick={() => handleTabChange("about")} className={`uppercase transition ${isDarkTheme ? "text-zinc-400 hover:text-white" : "text-zinc-500 hover:text-black"}`}>ABOUT CREATOR</button>
            <span className="text-zinc-600">•</span>
            <button onClick={() => handleTabChange("privacy")} className={`uppercase transition ${isDarkTheme ? "text-zinc-400 hover:text-white" : "text-zinc-500 hover:text-black"}`}>PRIVACY AGREEMENTS</button>
            <span className="text-zinc-600">•</span>
            <button onClick={() => handleTabChange("contact")} className={`uppercase transition ${isDarkTheme ? "text-zinc-400 hover:text-white" : "text-zinc-500 hover:text-black"}`}>SUPPORT & CONNECT</button>
          </div>
        </div>
      </footer>

      {/* Brand Studio Customizer workspace */}
      <SiteCustomizer
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        config={siteConfig}
        onSave={(cfg) => {
          setSiteConfig(cfg);
          localStorage.setItem("site_config", JSON.stringify(cfg));
          // Auto align profileUsername as requested if it matches defaults
          if (profileUsername === "yashbhatt_hub" || profileUsername === "yashbhatt_curates") {
            setProfileUsername(cfg.siteName);
            localStorage.setItem("profile_username", cfg.siteName);
          }
        }}
      />

      <ConnectModal
        isOpen={!user.uid}
        onConnect={handleConnectUser}
      />

      <AIAssistant user={user} collections={collections} posts={posts} />

    </div>
  );
}
