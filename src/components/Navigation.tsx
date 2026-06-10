/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  Search, Sparkles, FileText, Info, User, UserCheck, Crown, Compass, ShoppingBag, Star, Paintbrush, HelpCircle, Mail
} from "lucide-react";
import { motion } from "motion/react";
import { UserSession } from "../types";
import { SiteConfig } from "./SiteCustomizer";

interface NavigationProps {
  user: UserSession;
  onChangeUserRole: (isAdmin: boolean) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenUpload: (() => void) | null; // Null if not admin
  currentTab: "home" | "about" | "privacy" | "contact" | "account";
  onTabChange: (tab: "home" | "about" | "privacy" | "contact" | "account") => void;
  siteConfig: SiteConfig;
  onOpenCustomizer: () => void;
  socialHandles?: {
    instagram: string;
    pinterest: string;
    facebook: string;
    twitter: string;
    linkedin: string;
  };
}

export default function Navigation({
  user,
  onChangeUserRole,
  searchQuery,
  onSearchChange,
  onOpenUpload,
  currentTab,
  onTabChange,
  siteConfig,
  onOpenCustomizer,
  socialHandles = {
    instagram: "yashbhatt",
    pinterest: "yashbhatt",
    facebook: "yashbhatt",
    twitter: "yashbhatt",
    linkedin: "yashbhatt"
  }
}: NavigationProps) {
  
  const [isVisible, setIsVisible] = React.useState(true);
  const lastScrollY = React.useRef(0);

  React.useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Keep visible near the top of the page (within 40px)
      if (currentScrollY <= 40) {
        setIsVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }
      
      // Determine direction of scroll
      const isScrollingDown = currentScrollY > lastScrollY.current;
      
      // Set visibility (only trigger update on true state change)
      if (isScrollingDown) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Dynamic logo rendering based on configuration
  const getLogoIcon = () => {
    switch (siteConfig.siteLogo) {
      case "crown": return <Crown className="w-5.5 h-5.5 text-white" />;
      case "compass": return <Compass className="w-5.5 h-5.5 text-white animate-spin-slow" />;
      case "bag": return <ShoppingBag className="w-5.5 h-5.5 text-white" />;
      case "sparkles": return <Sparkles className="w-5.5 h-5.5 text-white" />;
      case "star": return <Star className="w-5.5 h-5.5 text-white" />;
      default: return <Crown className="w-5.5 h-5.5 text-white" />;
    }
  };

  // Accent color mapping helpers
  const accentText = {
    rose: "text-rose-500",
    blue: "text-sky-400",
    emerald: "text-emerald-400",
    amber: "text-amber-500"
  }[siteConfig.accentColor] || "text-rose-500";

  const accentBgGradient = {
    rose: "from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700",
    blue: "from-sky-400 to-blue-500 hover:from-sky-500 hover:to-blue-600",
    emerald: "from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600",
    amber: "from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600"
  }[siteConfig.accentColor] || "from-rose-500 to-pink-600";

  const accentBorderFocus = {
    rose: "focus:border-rose-500 focus:ring-rose-500/10",
    blue: "focus:border-sky-400 focus:ring-sky-400/10",
    emerald: "focus:border-emerald-400 focus:ring-emerald-400/10",
    amber: "focus:border-amber-400 focus:ring-amber-400/10"
  }[siteConfig.accentColor] || "focus:border-rose-500";

  // Background and border theme classes mapping
  const isDark = siteConfig.themeBg !== "light";
  const bgStyle = {
    black: "bg-black/95 border-b border-zinc-900",
    "dark-gray": "bg-zinc-900/95 border-b border-zinc-800",
    light: "bg-white/95 border-b border-zinc-100"
  }[siteConfig.themeBg] || "bg-white/95 border-b border-zinc-100";

  const textStyle = isDark ? "text-white" : "text-zinc-950";
  const descTextStyle = isDark ? "text-zinc-400" : "text-zinc-500";
  const searchBgClass = isDark ? "bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500" : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder-zinc-400";
  const tabButtonActiveStyle = isDark ? "bg-zinc-800 text-white" : "bg-zinc-900 text-white";
  const tabButtonInactiveStyle = isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800/50" : "text-zinc-600 hover:text-black hover:bg-zinc-50";

  return (
    <motion.header 
      variants={{
        visible: { y: 0, opacity: 1 },
        hidden: { y: "-100%", opacity: 0 }
      }}
      animate={isVisible ? "visible" : "hidden"}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`sticky top-0 z-40 backdrop-blur-md px-4 py-3 sm:py-4 ${bgStyle} transition-all duration-300`}
    >
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Logo and Platform Name */}
        <div className="flex items-center justify-between">
          <div 
            onClick={() => onTabChange("home")}
            className="flex items-center gap-2 cursor-pointer group"
          >
            {/* Elegant Dynamic Gradient Icon */}
            <div className={`p-2 bg-gradient-to-tr ${accentBgGradient} text-white rounded-2xl group-hover:scale-105 transition-transform duration-300 shadow-sm shrink-0`}>
              {getLogoIcon()}
            </div>
            <div>
              <span className={`text-base font-black font-display tracking-tight block leading-tight ${textStyle}`}>
                {siteConfig.siteName}
              </span>
              <span className="text-[9px] text-zinc-400 font-mono tracking-widest block uppercase font-bold leading-none">
                Affiliate Lookbook
              </span>
            </div>
          </div>

          {/* Quick Customizer Control + Mobile Stats */}
          <div className="flex items-center gap-2 md:hidden">
            {user.isAdmin && (
              <button
                onClick={onOpenCustomizer}
                className={`p-2 rounded-xl border transition ${isDark ? "bg-zinc-900 border-zinc-805 text-amber-400 hover:text-amber-300" : "bg-amber-50 border-amber-200 text-amber-600 hover:text-amber-750"}`}
                title="Open Customizer"
              >
                <Paintbrush className="w-4.5 h-4.5" />
              </button>
            )}
            <button
              onClick={() => onTabChange("about")}
              className={`p-2 rounded-xl transition ${currentTab === "about" ? "bg-zinc-800 text-white" : "text-zinc-500"}`}
              title="About Curations"
            >
              <Info className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Dynamic Search Box for quick product filtering */}
        {currentTab === "home" && (
          <div className="flex-1 max-w-md mx-auto w-full relative">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-zinc-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              id="search-input-box"
              type="text"
              placeholder="Search items by name, category, pricing or tags..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 ${accentBorderFocus} transition ${searchBgClass}`}
            />
          </div>
        )}

        {/* Global Nav & Role Settings Switcher */}
        <div className="flex flex-wrap items-center justify-end gap-3 md:gap-4">
          
          {/* Static Tabs Links */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-bold font-display">
            <button
              onClick={() => onTabChange("home")}
              className={`px-3 py-2 rounded-xl transition cursor-pointer ${currentTab === "home" ? tabButtonActiveStyle : tabButtonInactiveStyle}`}
            >
              Feed Catalog
            </button>
            <button
              onClick={() => onTabChange("about")}
              className={`px-3 py-2 rounded-xl transition cursor-pointer ${currentTab === "about" ? tabButtonActiveStyle : tabButtonInactiveStyle}`}
            >
              About Me
            </button>
            <button
              onClick={() => onTabChange("privacy")}
              className={`px-3 py-2 rounded-xl transition cursor-pointer ${currentTab === "privacy" ? tabButtonActiveStyle : tabButtonInactiveStyle}`}
            >
              Privacy Policies
            </button>
            <button
              onClick={() => onTabChange("account")}
              className={`px-3 py-2 rounded-xl transition cursor-pointer ${currentTab === "account" ? tabButtonActiveStyle : tabButtonInactiveStyle} flex items-center gap-1.5`}
            >
              <User className="w-3.5 h-3.5" />
              <span>My Account</span>
            </button>
          </nav>

          {/* REAL TIME BRAND STUDIO TRIGGER */}
          {user.isAdmin && (
            <button
              onClick={onOpenCustomizer}
              className={`hidden md:flex items-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                isDark 
                  ? "border-zinc-800 bg-zinc-900/50 hover:bg-zinc-805 text-zinc-200" 
                  : "border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-700"
              }`}
              title="Open Site Customization Studio"
            >
              <Paintbrush className={`w-3.5 h-3.5 ${accentText}`} />
              <span>Customize Website</span>
            </button>
          )}

          {/* Trigger Upload button for admin */}
          {user.isAdmin && onOpenUpload && (
            <button
              onClick={onOpenUpload}
              className={`px-3.5 py-2 bg-gradient-to-r ${accentBgGradient} text-white rounded-xl text-xs font-extrabold transition duration-300 shadow-sm cursor-pointer shrink-0`}
            >
              + Upload Post
            </button>
          )}

          {/* Follow Social Platform Links */}
          <div className="flex items-center gap-1.5 border-l border-zinc-200 dark:border-zinc-800 pl-3 ml-1 shrink-0">
            {/* Instagram */}
            {socialHandles.instagram && (
              <a 
                href={`https://instagram.com/${socialHandles.instagram.replace(/^@/, "")}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                title={`Follow on Instagram (@${socialHandles.instagram})`}
              >
                <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
            )}
            
            {/* Pinterest */}
            {socialHandles.pinterest && (
              <a 
                href={`https://pinterest.com/${socialHandles.pinterest}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                title={`Follow on Pinterest (@${socialHandles.pinterest})`}
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.08 3.16 9.4 7.63 11.16-.1-.95-.2-2.4.04-3.44.22-.94 1.4-5.95 1.4-5.95s-.36-.72-.36-1.78c0-1.66.96-2.9 2.12-2.9 1 0 1.48.75 1.48 1.65 0 1-.64 2.5-.97 3.9-.28 1.18.59 2.14 1.75 2.14 2.1 0 3.72-2.22 3.72-5.43 0-2.84-2.04-4.82-4.94-4.82-3.37 0-5.35 2.53-5.35 5.14 0 1.02.4 2.11.89 2.7 1 .12 1.11.3 1.02.66-.08.3-.26.96-.3 1.1-.05.18-.17.22-.38.12-1.42-.66-2.31-2.73-2.31-4.4 0-3.58 2.6-6.87 7.5-6.87 3.94 0 7 2.8 7 6.55 0 3.92-2.47 7.07-5.9 7.07-1.15 0-2.23-.6-2.6-1.3l-.71 2.7c-.26 1-1 2.24-1.5 3.05C10.74 23.88 11.37 24 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0z"/>
                </svg>
              </a>
            )}

            {/* Facebook */}
            {socialHandles.facebook && (
              <a 
                href={`https://facebook.com/${socialHandles.facebook}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                title={`Follow on Facebook (${socialHandles.facebook})`}
              >
                <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                </svg>
              </a>
            )}

            {/* Twitter/X */}
            {socialHandles.twitter && (
              <a 
                href={`https://x.com/${socialHandles.twitter}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                title={`Follow on X (Twitter)`}
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
            )}

            {/* LinkedIn */}
            {socialHandles.linkedin && (
              <a 
                href={`https://linkedin.com/in/${socialHandles.linkedin}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className={`p-1.5 rounded-lg hover:bg-zinc-105 dark:hover:bg-zinc-800 transition ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
                title={`Follow on LinkedIn`}
              >
                <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
            )}
          </div>

        </div>
      </div>

      {/* Floating Category Navigation Bar (for small/mobile layouts) */}
      <div className={`md:hidden flex items-center justify-center gap-4 mt-2.5 pt-2 border-t text-[10px] font-extrabold tracking-wider ${isDark ? "border-zinc-800/60" : "border-zinc-100/60"}`}>
        <button onClick={() => onTabChange("home")} className={`${currentTab === "home" ? accentText : "text-zinc-400"}`}>HOME</button>
        <button onClick={() => onTabChange("about")} className={`${currentTab === "about" ? accentText : "text-zinc-400"}`}>ABOUT</button>
        <button onClick={() => onTabChange("privacy")} className={`${currentTab === "privacy" ? accentText : "text-zinc-400"}`}>PRIVACY</button>
        <button onClick={() => onTabChange("account")} className={`${currentTab === "account" ? accentText : "text-zinc-400"}`}>ACCOUNT</button>
      </div>
    </motion.header>
  );
}
