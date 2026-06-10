/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Mail, ArrowRight, Sparkles, LogIn, CheckCircle2, ShieldCheck, Heart } from "lucide-react";
import { UserSession, LoginHistoryEntry } from "../types";
import { motion } from "motion/react";
import { isRealFirebase, auth, signInWithPopup, GoogleAuthProvider } from "../firebase";

interface ConnectModalProps {
  isOpen: boolean;
  onConnect: (session: UserSession) => void;
}

// Protected Admin Email for permission checks
const ADMIN_EMAIL = "yashbhatt748@gmail.com";

export default function ConnectModal({ isOpen, onConnect }: ConnectModalProps) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleName, setGoogleName] = useState("");
  const [password, setPassword] = useState("");
  const [showGoogleInput, setShowGoogleInput] = useState(false);
  const [showGoogleAccountChooser, setShowGoogleAccountChooser] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Global Admin Interceptor / Password prompt states
  const [showAdminPasswordPrompt, setShowAdminPasswordPrompt] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [pendingSession, setPendingSession] = useState<UserSession | null>(null);
  const [pendingMethod, setPendingMethod] = useState<"Google" | "Email" | "Guest">("Email");

  if (!isOpen) return null;

  // Logs the successful login securely to localStorage
  const saveToLoginHistory = (session: UserSession, method: "Google" | "Email" | "Guest") => {
    try {
      const existingRaw = localStorage.getItem("login_history");
      const history: LoginHistoryEntry[] = existingRaw ? JSON.parse(existingRaw) : [];
      
      const newEntry: LoginHistoryEntry = {
        email: session.email || "No email",
        displayName: session.displayName || "Anonymous Visitor",
        timestamp: new Date().toISOString(),
        method: method
      };
      
      history.unshift(newEntry); // Newest log on top
      localStorage.setItem("login_history", JSON.stringify(history));
    } catch (e) {
      console.error("Failed to save to login history:", e);
    }
  };

  // Centralized login gateway interceptor
  const handleConnectAttempt = (session: UserSession, method: "Google" | "Email" | "Guest", inputPwd?: string) => {
    const isTryingAdmin = session.email?.trim().toLowerCase() === ADMIN_EMAIL;
    
    if (isTryingAdmin) {
      const passwordToCheck = inputPwd !== undefined ? inputPwd : password;
      if (passwordToCheck !== "y@shbh@tt748") {
        setError("Invalid Password! Please enter the correct password for yashbhatt748@gmail.com");
        setPendingSession(session);
        setPendingMethod(method);
        setShowAdminPasswordPrompt(true);
        setSuccess(false);
        return;
      }
      
      // Verification succeeded
      session.isAdmin = true;
    }

    setSuccess(true);
    setTimeout(() => {
      saveToLoginHistory(session, method);
      onConnect(session);
      
      // Clear values
      setEmail("");
      setName("");
      setGoogleEmail("");
      setGoogleName("");
      setPassword("");
      setAdminPasswordInput("");
      setShowAdminPasswordPrompt(false);
      setPendingSession(null);
    }, 1000);
  };

  // Handles standard Email link connection
  const handleEmailConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !name.trim()) {
      setError("Please fill out both your name and email address.");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    const inputEmail = email.trim().toLowerCase();
    const isAdmin = inputEmail === ADMIN_EMAIL;
    
    // Require password if they type the admin email
    if (isAdmin && password !== "y@shbh@tt748") {
      setError("Admin account requires verification. Please enter the correct password.");
      setPendingSession({
        uid: "admin-uid-yashbhatt",
        email: inputEmail,
        displayName: name.trim(),
        emailVerified: true,
        isAdmin: true
      });
      setPendingMethod("Email");
      setShowAdminPasswordPrompt(true);
      return;
    }

    const session: UserSession = {
      uid: isAdmin ? "admin-uid-yashbhatt" : `user-${Date.now()}`,
      email: inputEmail,
      displayName: name.trim(),
      emailVerified: true,
      isAdmin: isAdmin
    };

    handleConnectAttempt(session, "Email");
  };

  // Handles safe Google Connection
  const handleGoogleConnect = () => {
    setIsGoogleLoading(true);
    setError("");

    if (isRealFirebase && auth) {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      signInWithPopup(auth, provider)
        .then((result: any) => {
          const userObj = result.user;
          const userEmail = userObj.email?.toLowerCase().trim() || "";
          
          // Require Gmail account to sign in when selecting Google section
          const isGmail = userEmail.endsWith("@gmail.com") || userEmail.endsWith("@googlemail.com");
          if (!isGmail) {
            setError("Google connection requires a valid Gmail address (@gmail.com).");
            setIsGoogleLoading(false);
            return;
          }

          const isAdmin = userEmail === ADMIN_EMAIL;
          const session: UserSession = {
            uid: userObj.uid,
            email: userEmail,
            displayName: userObj.displayName || "Google User",
            emailVerified: userObj.emailVerified || true,
            isAdmin: isAdmin
          };

          setIsGoogleLoading(false);
          handleConnectAttempt(session, "Google");
        })
        .catch((err: any) => {
          console.warn("Google popup connection cancelled or blocked: ", err);
          setError("Google connection closed. Please try again or log in with Guest entry.");
          setIsGoogleLoading(false);
        });
    } else {
      setTimeout(() => {
        setIsGoogleLoading(false);
        setShowGoogleAccountChooser(true);
      }, 600);
    }
  };

  // Choose a custom, non-admin mock account 
  const handleChooseDeviceAccount = (choiceEmail: string, choiceName: string) => {
    setError("");
    const isAdmin = choiceEmail.toLowerCase() === ADMIN_EMAIL;
    const session: UserSession = {
      uid: `google-${btoa(choiceEmail).replace(/=/g, "").substring(0, 15)}`,
      email: choiceEmail,
      displayName: choiceName,
      emailVerified: true,
      isAdmin: isAdmin
    };
    handleConnectAttempt(session, "Google");
  };

  const handleGoogleSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const emailLower = googleEmail.trim().toLowerCase();

    if (!emailLower) {
      setError("Please enter your Google account Gmail address.");
      return;
    }

    if (!emailLower.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    // Require Gmail check inside Google login form
    const isGmail = emailLower.endsWith("@gmail.com") || emailLower.endsWith("@googlemail.com");
    if (!isGmail) {
      setError("To connect via Google, please authorize using an active @gmail.com account.");
      return;
    }

    const isAdmin = emailLower === ADMIN_EMAIL;
    
    // Require password if they specify the admin email
    if (isAdmin && password !== "y@shbh@tt748") {
      setError("Admin account requires verification. Please enter the correct password.");
      setPendingSession({
        uid: "admin-uid-yashbhatt",
        email: emailLower,
        displayName: googleName.trim() || "Yash Bhatt",
        emailVerified: true,
        isAdmin: true
      });
      setPendingMethod("Google");
      setShowAdminPasswordPrompt(true);
      return;
    }

    const inferredName = googleName.trim() || emailLower.split("@")[0].split(/[._-]+/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" ");
    const session: UserSession = {
      uid: `google-${btoa(emailLower).replace(/=/g, "").substring(0, 15)}`,
      email: emailLower,
      displayName: inferredName,
      emailVerified: true,
      isAdmin: isAdmin
    };

    handleConnectAttempt(session, "Google");
  };

  const handleGuestConnect = () => {
    const session: UserSession = {
      uid: `guest-${Date.now()}`,
      email: "guest.visitor@curator.network",
      displayName: "Guest Visitor",
      emailVerified: true,
      isAdmin: false
    };
    handleConnectAttempt(session, "Guest");
  };

  // Dedicated Overlay Prompt for Admin password verification
  if (showAdminPasswordPrompt && pendingSession) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-[32px] p-6 text-center space-y-4 shadow-2xl relative"
        >
          <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/15 flex items-center justify-center border border-rose-550/20 text-rose-500">
            <ShieldCheck className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Owner Credentials Required</h3>
            <p className="text-[11px] text-zinc-400 mt-1 max-w-xs mx-auto font-sans leading-relaxed">
              Account <strong className="text-rose-450 text-rose-425">{pendingSession.email}</strong> is flagged as Catalog Administrator. Please provide your secure passcode.
            </p>
          </div>
          
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleConnectAttempt(pendingSession, pendingMethod, adminPasswordInput);
            }}
            className="space-y-4 text-left"
          >
            <div>
              <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">Verify Password *</label>
              <input
                type="password"
                autoFocus
                required
                placeholder="Enter admin passcode"
                value={adminPasswordInput}
                onChange={(e) => {
                  setAdminPasswordInput(e.target.value);
                  setError("");
                }}
                className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-rose-500 font-bold"
              />
            </div>

            {error && (
              <p className="text-[10px] text-red-400 bg-red-950/20 p-2.5 rounded-xl border border-red-900/30 font-medium">
                ⚠️ {error}
              </p>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowAdminPasswordPrompt(false);
                  setPendingSession(null);
                  setAdminPasswordInput("");
                  setError("");
                }}
                className="flex-1 py-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-xs font-bold text-zinc-400 border border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 rounded-xl text-xs font-bold text-white shadow-md shadow-rose-500/20 cursor-pointer"
              >
                Verify Passcode
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md overflow-hidden bg-white rounded-[32px] border border-zinc-100 shadow-2xl relative"
      >
        {/* Aesthetic Banner */}
        <div className="h-24 bg-gradient-to-tr from-brand-instagram-pink via-brand-instagram-orange to-amber-400 relative flex items-center justify-center">
          <div className="absolute inset-0 bg-black/10" />
          <div className="z-10 text-center text-white space-y-1">
            <div className="mx-auto p-2 bg-white/20 backdrop-blur-md rounded-2xl w-11 h-11 flex items-center justify-center">
              <Heart className="w-6 h-6 text-white fill-white" />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 text-center space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold font-display text-zinc-950 tracking-tight">
              Connect Your Account
            </h2>
            <p className="text-xs text-zinc-500 leading-normal max-w-xs mx-auto">
              Welcome to Lookbook Curator! Connect your account to enable saving lookbooks, liking trends, or writing reviews.
            </p>
          </div>

          {error && (
            <p className="text-xs text-red-500 font-semibold bg-red-50 p-2 rounded-xl">
              ⚠️ {error}
            </p>
          )}

          {success ? (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="py-6 flex flex-col items-center justify-center space-y-2 text-emerald-600"
            >
              <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-bounce" />
              <p className="text-xs font-bold font-display">Account Verified! Logging in...</p>
            </motion.div>
          ) : showGoogleAccountChooser ? (
            /* Mock selector in dev environment without leaking or auto-selecting the admin credentials */
            <div className="space-y-4 text-left animate-in fade-in duration-300">
              <div className="flex flex-col items-center text-center pb-2 border-b border-zinc-100">
                <svg className="w-8 h-8 mb-1" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                <h3 className="text-sm font-extrabold font-display text-zinc-950">Choose simulated Google Account</h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">Gmail accounts only for Google logins</p>
              </div>

              <div className="space-y-2 mt-2">
                {/* Safe public guest explorer profile */}
                <button
                  type="button"
                  onClick={() => handleChooseDeviceAccount("guest.curator@gmail.com", "Guest Explorer")}
                  className="w-full text-left p-3 flex items-center gap-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/60 rounded-2xl transition duration-200 cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center font-bold text-xs text-zinc-750 shrink-0 uppercase tracking-wide">
                    GE
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-semibold text-zinc-900 truncate block leading-tight">Guest Explorer</span>
                    <span className="text-[9.5px] text-zinc-500 truncate block font-mono">guest.curator@gmail.com</span>
                  </div>
                </button>

                {/* Secure Custom Selection Input */}
                <button
                  type="button"
                  onClick={() => {
                    setShowGoogleAccountChooser(false);
                    setShowGoogleInput(true);
                  }}
                  className="w-full text-left p-3 flex items-center justify-between hover:bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl transition duration-200 cursor-pointer text-zinc-600 hover:text-zinc-900 animate-pulse"
                >
                  <span className="text-xs font-bold font-display flex items-center gap-2">
                    🔑 Authenticate custom Gmail Account
                  </span>
                  <span className="text-xs text-zinc-400">&rarr;</span>
                </button>
              </div>

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowGoogleAccountChooser(false)}
                  className="text-[10px] font-bold text-zinc-500 hover:text-zinc-800"
                >
                  Cancel selection
                </button>
                <span className="text-[9px] font-bold text-zinc-400 font-sans uppercase tracking-wider">Secure Sandbox Entry</span>
              </div>
            </div>
          ) : showGoogleInput ? (
            <div className="space-y-4 text-left animate-in fade-in duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-zinc-100">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                <h3 className="text-sm font-extrabold font-display text-zinc-950">Enter Your Google Account</h3>
              </div>

              <form onSubmit={handleGoogleSubmission} className="space-y-3">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Gmail Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. yourname@gmail.com"
                    value={googleEmail}
                    onChange={(e) => {
                      setGoogleEmail(e.target.value);
                      setError("");
                    }}
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white text-zinc-950 font-medium placeholder-zinc-400"
                  />
                </div>

                {googleEmail.trim().toLowerCase() === ADMIN_EMAIL && (
                  <div className="animate-in slide-in-from-top-1 duration-200">
                    <label className="block text-[9px] font-bold text-rose-500 uppercase tracking-wider mb-1 font-mono">Password Required *</label>
                    <input
                      type="password"
                      required
                      placeholder="Enter admin passcode"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2.5 border border-rose-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white text-zinc-950 font-bold placeholder-zinc-400"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Your Display Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Alex Winters"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white text-zinc-950 font-medium placeholder-zinc-400"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGoogleInput(false);
                      setShowGoogleAccountChooser(true);
                      setError("");
                    }}
                    className="flex-1 py-3 border border-zinc-200 hover:bg-zinc-50 rounded-2xl text-xs font-bold text-zinc-650 transition cursor-pointer text-center"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-zinc-950 hover:bg-zinc-900 text-white rounded-2xl text-xs font-bold transition duration-200 cursor-pointer text-center"
                  >
                    Connect Gmail
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Google Button */}
              <button
                type="button"
                onClick={handleGoogleConnect}
                disabled={isGoogleLoading}
                className="w-full flex items-center justify-center gap-3 py-3 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 hover:border-zinc-300 rounded-2xl text-xs font-bold text-zinc-800 transition duration-200 cursor-pointer"
              >
                {isGoogleLoading ? (
                  <span className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-800 rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                  </svg>
                )}
                <span>Continue with Google Account</span>
              </button>

              {/* Separator line */}
              <div className="relative my-4 flex items-center justify-center">
                <div className="absolute inset-x-0 border-t border-zinc-100" />
                <span className="relative px-3 block text-[10px] font-black text-zinc-400 uppercase bg-white tracking-widest">
                  or email address
                </span>
              </div>

              {/* Email Fields Form */}
              <form onSubmit={handleEmailConnect} className="space-y-3 text-left">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink bg-white text-zinc-950 font-bold placeholder-zinc-400"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. john@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-instagram-pink bg-white text-zinc-950 font-bold placeholder-zinc-400"
                  />
                </div>

                {email.trim().toLowerCase() === ADMIN_EMAIL && (
                  <div className="animate-in slide-in-from-top-1 duration-200">
                    <label className="block text-[9px] font-bold text-rose-500 uppercase tracking-wider mb-1 font-mono">Password Required *</label>
                    <input
                      type="password"
                      required
                      placeholder="Enter admin passcode"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2.5 border border-rose-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white text-zinc-950 font-bold placeholder-zinc-400"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 py-3 mt-2 bg-zinc-950 hover:bg-zinc-900 text-white rounded-2xl text-xs font-bold transition duration-200 cursor-pointer shadow-sm"
                >
                  <span>Link Email &amp; Enter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Quick direct entry Guest access divider */}
              <div className="relative my-4 flex items-center justify-center">
                <div className="absolute inset-x-0 border-t border-zinc-150" />
                <span className="relative px-3 block text-[9px] font-black text-zinc-400 uppercase bg-white tracking-widest">
                  or quick access
                </span>
              </div>

              {/* Browse as Guest button */}
              <button
                type="button"
                onClick={handleGuestConnect}
                className="w-full h-[46px] flex items-center justify-center gap-1.5 py-3 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-2xl text-xs font-extrabold transition duration-200 cursor-pointer shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-rose-500 fill-rose-500/10" />
                <span>Browse as Guest (Direct Entry)</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
