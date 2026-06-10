/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Info, ShieldAlert, Mail, BookOpen, Clock, Globe, ArrowLeft, Heart, Anchor, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface StaticPagesProps {
  onBack: () => void;
  initialSection?: "about" | "privacy" | "contact";
}

export default function StaticPages({ onBack, initialSection = "about" }: StaticPagesProps) {
  const [activeTab, setActiveTab] = useState<"about" | "privacy" | "contact">(initialSection);

  return (
    <div id="static-folder-workspace" className="max-w-4xl mx-auto px-4 py-6 md:py-10">
      {/* Upper Navigation Header */}
      <button 
        id="btn-back-to-home"
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-zinc-600 hover:text-black font-medium transition cursor-pointer text-sm"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Product Grid
      </button>

      {/* Styled Interactive Folder Tabs */}
      <div id="static-tabs" className="grid grid-cols-3 gap-1 md:gap-3 bg-zinc-100 p-1 rounded-2xl mb-8">
        <button
          id="tab-btn-about"
          onClick={() => setActiveTab("about")}
          className={`flex items-center justify-center gap-2 py-3 px-1 md:px-4 rounded-xl text-xs md:text-sm font-medium transition-all duration-300 cursor-pointer ${
            activeTab === "about"
              ? "bg-white text-black shadow-sm font-semibold scale-102"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Info className="w-4 h-4 shrink-0" />
          <span>About Us</span>
        </button>
        <button
          id="tab-btn-privacy"
          onClick={() => setActiveTab("privacy")}
          className={`flex items-center justify-center gap-2 py-3 px-1 md:px-4 rounded-xl text-xs md:text-sm font-medium transition-all duration-300 cursor-pointer ${
            activeTab === "privacy"
              ? "bg-white text-black shadow-sm font-semibold scale-102"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Privacy Policy</span>
        </button>
        <button
          id="tab-btn-contact"
          onClick={() => setActiveTab("contact")}
          className={`flex items-center justify-center gap-2 py-3 px-1 md:px-4 rounded-xl text-xs md:text-sm font-medium transition-all duration-300 cursor-pointer ${
            activeTab === "contact"
              ? "bg-white text-black shadow-sm font-semibold scale-102"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span>Contact Info</span>
        </button>
      </div>

      {/* Animated Folder Content Box */}
      <div className="bg-white border border-zinc-100 rounded-3xl p-6 md:p-10 shadow-sm min-h-[400px]">
        <AnimatePresence mode="wait">
          {activeTab === "about" && (
            <motion.div
              key="about-info"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-tr from-brand-instagram-pink to-brand-instagram-orange text-white rounded-2xl shadow-sm">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-display font-bold text-zinc-900 tracking-tight">About Our Catalog</h1>
                  <p className="text-sm text-zinc-500 font-mono">EST. 2026 • VERIFIED HUB</p>
                </div>
              </div>

              <div className="prose text-zinc-600 space-y-4 leading-relaxed">
                <p className="text-lg text-zinc-700 leading-normal">
                  Welcome to my premium curated shopping hub! As an active affiliate marketer, my goal is to simplify your shopping decisions by sorting top-tier, highly-rated items into clear, accessible collections.
                </p>
                <p>
                  This space acts as an interactive digital lookbook. I personally research, buy, test, and filter the absolute best outfits, accessories, and products available online. Unlike messy websites packed with banner ads, this layout matches the clean aesthetics of social feeds to give you visual inspiration.
                </p>

                <h3 className="text-lg font-bold text-zinc-800 pt-4 flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-brand-instagram-pink" /> How This Catalog Works for You:
                </h3>
                <ul className="list-disc pl-5 space-y-2 text-sm text-zinc-600">
                  <li><strong>Admin Curated:</strong> Only the absolute finest items are handpicked and posted with reliable pricing and custom product descriptors.</li>
                  <li><strong>Follower Reviews:</strong> Every follower on our platform can easily favorite (Like) posts and submit public reviews or questions (Comments) to share feedback.</li>
                  <li><strong>Direct Affiliate Access:</strong> Every item card features a verified buy link that connects you directly to official merchants safely.</li>
                </ul>

                <blockquote className="border-l-4 border-brand-instagram-pink bg-zinc-50 p-4 rounded-r-2xl italic text-sm text-zinc-700 my-6">
                  "I believe style shouldn't require page scrolling. I assemble seasonal looks, tech, and everyday essentials into simple folders so you can shop safely and efficiently."
                </blockquote>

                <div className="flex items-center gap-2 text-zinc-400 text-xs pt-4">
                  <Heart className="w-4 h-4 fill-brand-instagram-pink text-brand-instagram-pink" />
                  <span>Proudly curated for followers worldwide. Thank you for your support!</span>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "privacy" && (
            <motion.div
              key="privacy-info"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-500 text-white rounded-2xl shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-display font-bold text-zinc-900 tracking-tight">Privacy Policy</h1>
                  <p className="text-sm text-zinc-500 font-mono">LAST UPDATED: JUNE 2026</p>
                </div>
              </div>

              <div className="text-zinc-600 space-y-4 text-sm leading-relaxed">
                <p className="text-base text-zinc-700">
                  Your privacy is a fundamental cornerstone of our relationship. This document details how we handle account authentication and transparency with shopping links.
                </p>

                <div className="border border-zinc-100 p-5 rounded-2xl space-y-3">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" /> 1. Firebase Authentication & Profiles
                  </h3>
                  <p>
                    When you sign in using our Google Authentication channel, your public profile information (such as your display name, e-mail hash, and avatar URL) is processed strictly to authenticates your Likes and Comments. We never harvest, lease, or resell your credentials.
                  </p>
                </div>

                <div className="border border-zinc-100 p-5 rounded-2xl space-y-3">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" /> 2. Affiliate Disclaimer & Cookies
                  </h3>
                  <p>
                    When clicking on product checkout buttons, you will navigate directly to external merchant platforms (such as Amazon or partner storefronts) via tracked referral links. These merchants may establish tracking cookies to log sales and reward catalog creators.
                  </p>
                </div>

                <div className="border border-zinc-100 p-5 rounded-2xl space-y-3">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" /> 3. Data Ownership & Retention
                  </h3>
                  <p>
                    Any comments left on product posts are stored securely in cloud-hosted databases. You retain full capability to delete comments at any point, removing them instantly from public registers.
                  </p>
                </div>

                <div className="text-xs text-zinc-400 pt-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>Subject to standard regional regulations. Content modified to assure maximal client transparency.</span>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "contact" && (
            <motion.div
              key="contact-info"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500 text-white rounded-2xl shadow-sm">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-display font-bold text-zinc-900 tracking-tight">Contact Information</h1>
                  <p className="text-sm text-zinc-500 font-mono">SUPPORT & COMMERCIAL ENQUIRIES</p>
                </div>
              </div>

              <div className="text-zinc-600 space-y-6">
                <p className="text-base text-zinc-700 leading-normal">
                  Got a brand sponsorship idea, questions about a listed outfit, or custom business requests? Get in touch directly using our official channels.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-zinc-100 p-5 rounded-2xl bg-zinc-50">
                    <h4 className="font-bold text-zinc-800 text-sm mb-1 uppercase tracking-wider font-mono">Direct Admin Email</h4>
                    <a href="mailto:yashbhatt748@gmail.com" className="text-brand-instagram-pink font-semibold hover:underline block text-base md:text-lg">
                      yashbhatt748@gmail.com
                    </a>
                    <p className="text-xs text-zinc-400 mt-2">Guaranteed response within 24 working hours for affiliate inquiries.</p>
                  </div>

                  <div className="border border-zinc-100 p-5 rounded-2xl bg-zinc-50">
                    <h4 className="font-bold text-zinc-800 text-sm mb-1 uppercase tracking-wider font-mono">Shopping Support</h4>
                    <p className="text-base text-zinc-900 font-semibold">InstaCatalog Office</p>
                    <p className="text-xs text-zinc-400 mt-2">Need advice on fit or fabric sizing? Post a comment under any look, and I'll answer right on the feed!</p>
                  </div>
                </div>

                {/* Simulated Inquiry Form */}
                <form onSubmit={(e) => { e.preventDefault(); alert("Inquiry submitted successfully! We will get in touch shortly."); }} className="border border-zinc-100 p-6 rounded-3xl space-y-4">
                  <h3 className="font-bold text-zinc-800 text-base">Send a Direct Message</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">Your Name</label>
                      <input type="text" required placeholder="John Doe" className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">Your Email</label>
                      <input type="email" required placeholder="john@domain.com" className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">Inquiry Topic</label>
                    <select className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink">
                      <option>Sizing & Fit Advice</option>
                      <option>Missing/Broken Referral Link</option>
                      <option>Brand Collaboration Request</option>
                      <option>Other Feedback</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">Message</label>
                    <textarea rows={3} required placeholder="Write your comments or questions here..." className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink transition-all resize-none" />
                  </div>

                  <button type="submit" className="w-full md:w-auto px-6 py-2.5 bg-black hover:bg-zinc-800 text-white font-medium rounded-xl text-sm transition cursor-pointer">
                    Submit Message
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
