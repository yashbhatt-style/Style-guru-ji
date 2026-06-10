import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, X, Send, User, ShieldCheck, HelpCircle, Bot, Zap, ArrowRight, Mic } from "lucide-react";
import { UserSession, CollectionFolder, ProductPost } from "../types";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}

interface AIAssistantProps {
  user: UserSession;
  collections: CollectionFolder[];
  posts: ProductPost[];
}

export default function AIAssistant({ user, collections, posts }: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<"admin" | "customer">("customer");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const recognitionRef = useRef<any>(null);

  // Initialize Web Speech API for voice assistant
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = "hi-IN"; // Hinglish/Hindi base

        recognitionRef.current.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }
          setVoiceText(finalTranscript || interimTranscript);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech reco error:", event.error);
          setIsRecording(false);
        };

        recognitionRef.current.onend = () => {
          setIsRecording(false);
          // If we have text when recording ends, send it
          if (voiceText.trim() && isVoiceMode) {
            handleVoiceCommand(voiceText.trim());
          }
        };
      }
    }
  }, [isVoiceMode, voiceText]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setVoiceText("");
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const handleVoiceCommand = async (text: string) => {
    setLoading(true);
    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text + " (Please reply in short 1-2 sentence colloquial hinglish for voice.)",
          role: activeRole,
          history: [],
          context: getContextSummary()
        })
      });
      const data = await response.json();
      if (data.response) {
        const speechMsg = new SpeechSynthesisUtterance(data.response.replace(/[\*\_\[\]`]/g, ""));
        speechMsg.lang = "hi-IN";
        window.speechSynthesis.speak(speechMsg);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Touch and hold logic
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldTriggeredRef = useRef(false);

  const startPress = (e: React.PointerEvent) => {
    isHoldTriggeredRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      isHoldTriggeredRef.current = true;
      setIsVoiceMode(true);
      setIsOpen(true);
    }, 400); // 400ms hold triggers voice
  };

  const endPress = (e: React.PointerEvent) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!isHoldTriggeredRef.current) {
      // Short pointer tap triggers only standard text chat
      setIsVoiceMode(false);
      setIsOpen(true);
    }
    isHoldTriggeredRef.current = false;
  };

  // Sync role initially with the actual user session
  useEffect(() => {
    if (user && user.isAdmin) {
      setActiveRole("admin");
    } else {
      setActiveRole("customer");
    }
  }, [user]);

  // Set initial welcome prompt whenever activeRole changes
  useEffect(() => {
    const welcomeMessages: Record<"admin" | "customer", string> = {
      admin: `🙏 Namaste Admin Sahab! (Yash Bhatt Hub Control Center) 🛠️\n\nMain aapka developer, SEO, aur copywriting assistant hoon. Boliyega, aaj website ko decorate karne mein ya posts likhne mein kya madad chahiye?\n\n💡 *Main ye kar sakta hoon:*\n- SEO Friendly Titles aur Descriptions generate karna\n- New folders/categories ke ideas dena\n- Code optimization aur debugging karna\n\nBoliye, kaise help karu aaj?`,
      customer: `👋 Hello Friend! Welcome to yashbhatt_hub shopping zone! 🛍️✨\n\nMain aapka personal fashion stylist aur shopping assistant assistant hoon. Main aapki help kar sakta hoon looks explore karne mein aur discounts check karne mein!\n\n💡 *Main ye kar sakta hoon:*\n- Best deals/products recommend karna\n- Apke fashion tastes ke matching blogs dhoondhna\n- Likes, comments aur product collections inspect karna\n\nBataiye na, aaj kis tarah ki styling find kar rahe hain aap?`
    };

    setMessages([
      {
        id: "sys-welcome",
        role: "model",
        content: welcomeMessages[activeRole],
        timestamp: new Date()
      }
    ]);
  }, [activeRole]);

  // Scroll to bottom helper
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Extract catalog summaries to inject into system prompt as contextual grounding
  const getContextSummary = () => {
    const foldersText = collections.map(c => `[Folder: "${c.name}", Type: ${c.type || "affiliate"}]`).join(", ");
    const productsText = posts.slice(0, 10).map(p => `[Item: "${p.title}", Price: ${p.price}]`).join(", ");
    return `Available Categories: ${foldersText || "None yet"}. Trending products listed: ${productsText || "None yet"}.`;
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputVal.trim();
    if (!textToSend || loading) return;

    if (!customText) {
      setInputVal("");
    }

    // Add user message
    const userMsg: ChatMessage = {
      id: "msg-" + Date.now() + "-user",
      role: "user",
      content: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          role: activeRole,
          history: messages.slice(1).map(m => ({ role: m.role, content: m.content })),
          context: getContextSummary()
        })
      });

      const data = await response.json();

      if (response.ok && data.response) {
        setMessages(prev => [
          ...prev,
          {
            id: "msg-" + Date.now() + "-model",
            role: "model",
            content: data.response,
            timestamp: new Date()
          }
        ]);
      } else {
        throw new Error(data.error || "Kuch issue aaya, try again!");
      }
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: "msg-" + Date.now() + "-err",
          role: "model",
          content: `⚠️ Sorry yard, backend calling failure. ${err.message || "Network request block ho gaya."}\n\nAgar aap settings menu me jaake original 'GEMINI_API_KEY' set karenge to main real responses de paunga!`,
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Quick prompt suggestions depending on role
  const adminPrompts = [
    "Suggest high-converting lookbook categories in Hinglish",
    "Write an SEO title + desc clip for an Affiliate Dress",
    "Suggest folder cover setup styles for modern vibes",
    "Review react-example image preloading code"
  ];

  const customerPrompts = [
    "Find high quality outfits on a budget",
    "Tell me fashion tips & guide links on this site",
    "Explain how to comment or like a look",
    "Tell me who built yashbhatt_hub"
  ];

  const activePrompts = activeRole === "admin" ? adminPrompts : customerPrompts;

  // Render message content with code block support for Admin Generation
  const renderMessageContent = (content: string, role: string) => {
    // If it's the model responding to admin with a code block, we can parse it
    if (activeRole === "admin" && role === "model" && content.includes("```")) {
      const parts = content.split(/(```[\s\S]*?```)/g);
      return parts.map((part, idx) => {
        if (part.startsWith("```")) {
          const codeMatch = part.match(/```(\w+)?\n([\s\S]*?)```/);
          if (codeMatch) {
            const [, lang, code] = codeMatch;
            const isWeb = lang === "html" || lang === "css" || lang === "javascript" || lang === "react";
            return (
              <div key={idx} className="mt-2 mb-2 rounded-lg overflow-hidden border border-zinc-700 bg-zinc-950">
                <div className="bg-zinc-800 px-2 py-1 flex justify-between items-center">
                  <span className="text-[10px] font-mono text-zinc-400">{lang || "code"} generated</span>
                  {isWeb && (
                    <span className="text-[9px] bg-rose-500/20 text-rose-400 px-1.5 py-0.5 rounded-xs tracking-widest uppercase">
                      Implanted Live
                    </span>
                  )}
                </div>
                {isWeb ? (
                  <div className="p-2 bg-white text-black min-h-[100px] overflow-auto">
                    {/* Safe Sandbox for generated components */}
                    <iframe
                      sandbox="allow-scripts"
                      srcDoc={`
                        <html>
                          <head>
                            <script src="https://cdn.tailwindcss.com"></script>
                            <style>body { margin: 0; font-family: sans-serif; }</style>
                          </head>
                          <body>${lang === 'html' ? code : `<script>${code}</script>`}</body>
                        </html>
                      `}
                      className="w-full h-full min-h-[150px] border-none"
                    />
                  </div>
                ) : (
                  <pre className="p-2 text-[10px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap">
                    {code}
                  </pre>
                )}
              </div>
            );
          }
        }
        return <span key={idx}>{part}</span>;
      });
    }
    return content;
  };

  return (
    <>
      {/* Floating Sparkle Action Badge */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          id="ai-assistant-toggle"
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className="bg-rose-500 hover:bg-rose-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center relative group overflow-hidden border border-rose-400 touch-none select-none"
          title="Tap for Text Chat, Hold for Voice Assistant"
        >
          {/* Sparkles ripple */}
          <div className="absolute inset-0 bg-gradient-to-tr from-rose-500 to-rose-400 animate-pulse group-hover:scale-105 transition-all duration-300" />
          <Sparkles className="w-5 h-5 relative z-10 animate-bounce" />
          <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-out text-xs font-bold font-mono tracking-wider text-white pl-0 group-hover:pl-2 relative z-10 whitespace-nowrap uppercase">
            AI Assistant
          </span>
        </motion.button>
      </div>

      {/* Slide-out Panel Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black z-40 backdrop-blur-xs cursor-pointer"
            />

            {/* Sliding Bottom Sheet Container */}
            <motion.div
              id="ai-helper-drawer"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 250 }}
              className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-4xl h-[25vh] min-h-[220px] bg-zinc-950 border-t border-x border-zinc-800 shadow-[0_-15px_40px_rgba(0,0,0,0.6)] z-50 flex flex-col font-sans rounded-t-3xl overflow-hidden"
            >
              {/* Thin Interactive Header */}
              <div className="px-4 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between shrink-0 h-10 select-none">
                <div className="flex items-center space-x-2">
                  <div className="p-1 rounded-md bg-gradient-to-tr from-rose-500 to-rose-400 text-white leading-none">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-black font-display text-white tracking-tight">yashbhatt_AI Duo</span>
                  <span className="text-[8px] uppercase tracking-widest font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1 py-0.5 rounded-xs">Hinglish</span>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-[9px] text-zinc-500 font-mono hidden sm:inline">1/4 Compact Assistant</span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Core 1/4 Area Container Panels */}
              {isVoiceMode ? (
                /* Voice Assist Mode (Fits beautifully in 1/4 Height) */
                <div className="flex-1 min-h-0 flex flex-row items-center justify-between p-4 bg-zinc-950 divide-x divide-zinc-800/85">
                  {/* Left Column: Pulse waves and the speaking Mic button */}
                  <div className="flex-1 flex flex-col items-center justify-center space-y-2 py-2">
                    <div className="relative">
                      {isRecording && (
                        <motion.div
                          animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                          transition={{ repeat: Infinity, duration: 1.2 }}
                          className="absolute inset-0 bg-rose-500 rounded-full"
                        />
                      )}
                      <button
                        onClick={toggleRecording}
                        className={`relative z-10 p-4 rounded-full ${isRecording ? 'bg-rose-600' : 'bg-zinc-800'} text-white shadow-xl transition border border-rose-500/30 cursor-pointer`}
                      >
                        <Mic className={`w-5 h-5 ${isRecording ? 'animate-pulse text-white' : 'text-rose-400'}`} />
                      </button>
                    </div>
                    <span className="text-[9px] font-black tracking-widest font-mono uppercase text-zinc-400 animate-pulse">
                      {isRecording ? "Listening Live..." : "Tap Mic to Speak"}
                    </span>
                  </div>

                  {/* Right Column: Transcription feed in 1/4 screen height */}
                  <div className="flex-[1.5] pl-4 flex flex-col justify-center space-y-1.5 text-left h-full">
                    <span className="text-[8px] font-bold font-mono uppercase text-zinc-500 tracking-wider">Real-time Transcription translation</span>
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-2.5 h-[100px] overflow-y-auto">
                      <p className="text-xs font-semibold font-sans text-zinc-200 leading-relaxed">
                        {voiceText || "Hold logo on main page to prompt voice directly. Tap mic to start speaking Hindustani/English."}
                      </p>
                    </div>
                    {loading && (
                      <div className="flex items-center space-x-1 text-rose-400">
                        <Zap className="w-3 h-3 animate-spin" />
                        <span className="text-[9px] uppercase tracking-widest font-mono">Generative voice reply loading...</span>
                      </div>
                    )}
                    <button
                      onClick={() => setIsVoiceMode(false)}
                      className="text-[9px] font-semibold text-rose-400 hover:text-white underline underline-offset-2 self-start mt-1 cursor-pointer"
                    >
                      ← Switch to typed chat panel
                    </button>
                  </div>
                </div>
              ) : (
                /* Text Chat Mode (Fits beautifully in 1/4 Split Height) */
                <div className="flex-1 min-h-0 flex flex-row overflow-hidden divide-x divide-zinc-800">
                  {/* Left Part: Chat History Scroll + Sticky Text Input */}
                  <div className="flex-1 min-w-0 flex flex-col p-3 bg-zinc-950">
                    {/* Messages container list */}
                    <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-2.5 scrollbar-thin scrollbar-thumb-zinc-800/80 pr-1">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            msg.role === "user" ? "items-end" : "items-start"
                          }`}
                        >
                          <div className="flex items-center space-x-1 mb-0.5 font-mono text-[8.5px] text-zinc-500 font-semibold uppercase tracking-widest">
                            {msg.role === "user" ? "You" : "Assistant"}
                          </div>
                          <div
                            className={`p-2.5 max-w-[85%] rounded-xl text-xs leading-relaxed whitespace-pre-wrap text-left ${
                              msg.role === "user"
                                ? "bg-rose-500 text-white rounded-tr-none"
                                : "bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-tl-none"
                            }`}
                          >
                            {renderMessageContent(msg.content, msg.role)}
                          </div>
                        </div>
                      ))}
                      {loading && (
                        <div className="flex items-center space-x-1.5 animate-pulse text-left py-1">
                          <Zap className="w-3 h-3 text-rose-400 animate-spin" />
                          <span className="text-[10px] text-zinc-500 font-mono">Writing answer...</span>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Input Box Form directly visible on all screen sizes */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                      }}
                      className="flex items-center space-x-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 px-2 shrink-0"
                    >
                      <input
                        type="text"
                        value={inputVal}
                        onChange={(e) => setInputVal(e.target.value)}
                        placeholder={activeRole === "admin" ? "Ask Admin help (Suggest titles, reviews...)" : "Ask styling suggestions of outfits..."}
                        className="flex-1 bg-transparent text-white placeholder-zinc-500 text-[11px] py-1.5 px-1 focus:outline-none"
                        disabled={loading}
                      />
                      <button
                        type="submit"
                        disabled={!inputVal.trim() || loading}
                        className="p-1 px-3 bg-rose-500 hover:bg-rose-600 disabled:bg-zinc-800 text-white disabled:text-zinc-500 text-[10px] font-black transition rounded-lg cursor-pointer"
                      >
                        Send
                      </button>
                    </form>
                  </div>

                  {/* Right Part: Only on Desktop - Customizer Persona Controls and prompt suggestions */}
                  <div className="w-80 shrink-0 hidden md:flex flex-col justify-between p-3 bg-zinc-950 space-y-2 select-none">
                    <div className="space-y-1">
                      <span className="text-[8px] font-bold font-mono uppercase text-zinc-500 tracking-wider block">Active Persona Simulator</span>
                      <div className="grid grid-cols-2 gap-1 bg-zinc-900/60 p-0.5 rounded-lg border border-zinc-800">
                        <button
                          onClick={() => setActiveRole("customer")}
                          type="button"
                          className={`py-1 text-[10px] font-bold rounded transition cursor-pointer ${
                            activeRole === "customer" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          Customer
                        </button>
                        <button
                          onClick={() => {
                            setActiveRole("admin");
                          }}
                          type="button"
                          className={`py-1 text-[10px] font-bold rounded transition cursor-pointer ${
                            activeRole === "admin" ? "bg-rose-600 text-white" : "text-zinc-500 hover:text-rose-450"
                          }`}
                        >
                          Admin Hub
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[8px] font-bold font-mono uppercase text-rose-400 block mb-1">Fast Hinglish Hooks:</span>
                      <div className="grid grid-cols-1 gap-1 max-h-[70px] overflow-y-auto pr-1">
                        {activePrompts.map((p, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSendMessage(p)}
                            disabled={loading}
                            type="button"
                            className="text-[9.5px] text-zinc-300 bg-zinc-900 hover:bg-rose-500/10 hover:text-rose-400 transition font-medium border border-zinc-800/80 rounded-lg p-1.5 text-left truncate cursor-pointer disabled:opacity-50"
                            title={p}
                          >
                            • {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    <span className="text-[8px] text-zinc-500 text-center font-mono tracking-wide block">
                      Click logo once to chat • Hold to speak
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
