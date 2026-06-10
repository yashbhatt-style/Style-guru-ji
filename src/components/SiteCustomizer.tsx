/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  X, Settings, Star, Crown, Compass, ShoppingBag, Sparkles, Paintbrush, Bold, Layout, CheckCircle
} from "lucide-react";

export interface SiteConfig {
  siteName: string;
  siteLogo: "crown" | "compass" | "bag" | "sparkles" | "star";
  themeBg: "black" | "dark-gray" | "light";
  accentColor: "rose" | "blue" | "emerald" | "amber";
  animationStyle?: "fade" | "slide" | "zoom" | "none";
}

interface SiteCustomizerProps {
  isOpen: boolean;
  onClose: () => void;
  config: SiteConfig;
  onSave: (newConfig: SiteConfig) => void;
}

export default function SiteCustomizer({ isOpen, onClose, config, onSave }: SiteCustomizerProps) {
  const [siteName, setSiteName] = useState(config.siteName);
  const [siteLogo, setSiteLogo] = useState(config.siteLogo);
  const [themeBg, setThemeBg] = useState(config.themeBg);
  const [accentColor, setAccentColor] = useState(config.accentColor);
  const [animationStyle, setAnimationStyle] = useState<"fade" | "slide" | "zoom" | "none">(config.animationStyle || "slide");
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      siteName: siteName.trim() || "yashbhatt_hub",
      siteLogo,
      themeBg,
      accentColor,
      animationStyle
    });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl text-white">
        
        {/* Header decoration */}
        <div className="px-6 py-5 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-rose-500 animate-spin-slow" />
            <div>
              <h3 className="text-sm font-black font-display uppercase tracking-wider text-zinc-100">
                Customizer Workspace
              </h3>
              <p className="text-[10px] text-zinc-400 font-mono">
                Tweak logo, titles, backgrounds &amp; brand fonts
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-800 rounded-xl transition text-zinc-400 hover:text-white"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          
          {/* Saved notification */}
          {saved && (
            <div className="flex items-center gap-2 p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-400 rounded-2xl text-xs font-bold font-display">
              <CheckCircle className="w-4 h-4 text-emerald-400 animate-bounce" />
              <span>Theme customization applied successfully! Rendering changes...</span>
            </div>
          )}

          {/* Title customization */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-black text-zinc-400 font-mono uppercase tracking-wider">
              1. Brand Website Name (e.g. yashbhatt_hub)
            </label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="yashbhatt_hub"
              className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-rose-500 transition"
              required
            />
          </div>

          {/* Logo Customizer */}
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-zinc-400 font-mono uppercase tracking-wider">
              2. Change Website Logo / Emblem Symbol
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { key: "crown", icon: Crown, label: "Royal Crown" },
                { key: "compass", icon: Compass, label: "Compass" },
                { key: "bag", icon: ShoppingBag, label: "Luxury Bag" },
                { key: "sparkles", icon: Sparkles, label: "Sparkles" },
                { key: "star", icon: Star, label: "Star Card" },
              ].map((logoItem) => {
                const IconComp = logoItem.icon;
                const isSelected = siteLogo === logoItem.key;
                return (
                  <button
                    key={logoItem.key}
                    type="button"
                    onClick={() => setSiteLogo(logoItem.key as any)}
                    className={`p-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                      isSelected 
                        ? "border-rose-500 bg-rose-500/10 text-rose-400" 
                        : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-white"
                    }`}
                    title={logoItem.label}
                  >
                    <IconComp className="w-5 h-5" />
                    <span className="text-[8px] font-bold font-mono tracking-tighter truncate w-full text-center">
                      {logoItem.key}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Colors */}
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-zinc-400 font-mono uppercase tracking-wider">
              3. App Theme Background Style
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "black", label: "Onyx Pitch Black", style: "bg-black border-zinc-800" },
                { key: "dark-gray", label: "Space Slate Gray", style: "bg-zinc-900 border-zinc-700" },
                { key: "light", label: "Studio Clean Light", style: "bg-zinc-100 border-zinc-300 text-zinc-800" }
              ].map((bgItem) => {
                const isSelected = themeBg === bgItem.key;
                return (
                  <button
                    key={bgItem.key}
                    type="button"
                    onClick={() => setThemeBg(bgItem.key as any)}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between h-20 transition cursor-pointer overflow-hidden ${
                      isSelected
                        ? "border-rose-500 ring-2 ring-rose-500/30"
                        : "border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className={`w-3 h-3 rounded-full ${bgItem.style}`} />
                    <div className="space-y-0.5">
                      <span className="block text-[9px] font-black uppercase tracking-wider font-mono">
                        {bgItem.key}
                      </span>
                      <span className="block text-[9px] text-zinc-400 font-medium">
                        {bgItem.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Fonts Colors */}
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-zinc-400 font-mono uppercase tracking-wider">
              4. Accent Color Font &amp; Highlights Highlight Color
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: "rose", label: "Rose Red", bgClass: "bg-rose-500", textClass: "text-rose-400" },
                { key: "blue", label: "Electric Blue", bgClass: "bg-sky-400", textClass: "text-sky-400" },
                { key: "emerald", label: "Volt Emerald", bgClass: "bg-emerald-500", textClass: "text-emerald-400" },
                { key: "amber", label: "Retro Amber", bgClass: "bg-amber-500", textClass: "text-amber-400" }
              ].map((accentItem) => {
                const isSelected = accentColor === accentItem.key;
                return (
                  <button
                    key={accentItem.key}
                    type="button"
                    onClick={() => setAccentColor(accentItem.key as any)}
                    className={`p-2.5 rounded-2xl border flex items-center gap-2 transition cursor-pointer text-left ${
                      isSelected
                        ? "border-rose-500 bg-rose-500/10"
                        : "border-zinc-800 bg-zinc-900/30 hover:border-zinc-700"
                    }`}
                  >
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${accentItem.bgClass}`} />
                    <span className={`text-[10px] font-black font-mono tracking-tight truncate ${isSelected ? accentItem.textClass : "text-zinc-400"}`}>
                      {accentItem.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Animation Customizer */}
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-zinc-400 font-mono uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-500 animate-pulse shrink-0" />
              5. Site Page Animation Effects & Flow Speed
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { key: "slide", label: "Smooth Slide", desc: "Upward layout slide" },
                { key: "fade", label: "Soft Fade", desc: "Classic crossfade opacity" },
                { key: "zoom", label: "Elastic Zoom", desc: "Elastic depth scaling" },
                { key: "none", label: "Instant Snap", desc: "No animations" }
              ].map((animItem) => {
                const isSelected = animationStyle === animItem.key;
                return (
                  <button
                    key={animItem.key}
                    type="button"
                    onClick={() => setAnimationStyle(animItem.key as any)}
                    className={`p-2 rounded-xl border flex flex-col justify-between h-16 text-left transition cursor-pointer ${
                      isSelected
                        ? "border-rose-500 bg-rose-500/10 text-rose-400"
                        : "border-zinc-800 bg-zinc-900/30 text-zinc-400 hover:border-zinc-700 hover:text-white"
                    }`}
                  >
                    <span className="block text-[9px] font-black uppercase tracking-wider font-mono">
                      {animItem.key}
                    </span>
                    <span className="block text-[8px] leading-tight text-zinc-500 font-bold">
                      {animItem.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Description text */}
          <div className="p-3.5 bg-zinc-900 border border-zinc-850 rounded-2xl text-[10px] text-zinc-400 space-y-1">
            <p className="font-extrabold uppercase text-rose-400 font-mono">🎨 Sandbox Autonomy Guaranteed</p>
            <p>You can instantly swap backgrounds, choose your signature accent highlights, and specify elegant transition animations (Zoom, Slide, or Fade). Try it!</p>
          </div>

          {/* Modal Footer */}
          <div className="flex gap-2.5 justify-end pt-4 border-t border-zinc-800 bg-zinc-950">
            <button
              type="button"
              onClick={onClose}
              className="px-4.5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-300 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-xs font-black rounded-xl text-white shadow-md shadow-rose-900/20 active:scale-95 transition cursor-pointer"
            >
              Apply Theme changes
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
