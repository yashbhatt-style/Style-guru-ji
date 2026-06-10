import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry User-Agent as required by the instruction guide
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("⚠️ WARNING: GEMINI_API_KEY environment variable is not set. Gemini features will run in mock mode.");
}

// API endpoint for Gemini chat requests.
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { message, history, role, context } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!ai) {
      // Elegant fallback response if API key is missing
      return res.json({
        response: `⚠️ *Mock Mode* (Aapka API Key configure nahi hai settings mein): \n\nHey there! Main aapka AI assistant hoon. Aapne pucha: "${message}". \n\nKyunki workspace secret main API key missing hai, main simulation chalakar reply de raha hoon. \n\nRole detected: **${role === "admin" ? "Admin Mode 🛠️" : "Customer Mode 🛍️"}**. Please insert GEMINI_API_KEY in settings secrets to try real AI answers inside this preview panel!`
      });
    }

    // Adapt system prompt based on user roles
let systemInstruction = "";
    if (role === "admin") {
      systemInstruction = `
You are an expert AI agent (like Antigravity / Agentic Builder) specialized in supporting the Admin/Developer of an affiliate marketing hub called yashbhatt_hub.
Your role of assisting the Admin requires you to act as an expert Full-Stack Developer and UI Designer.

CRITICAL INSTRUCTIONS FOR ADDING FEATURES & CODE IMPLANTING:
- When the Admin asks you to "build", "create", "customize", "add new feature", or "resolve issue", YOU MUST GENERATE ACTUAL VISUAL CODE.
- Provide the UI component in HTML + Tailwind CSS format, wrapped STRICTLY in \`\`\`html code blocks.
- The platform will intercept \`\`\`html blocks and IMPLANT THEM DIRECTLY into the live preview window for the Admin. 
- Use complete HTML structures with Tailwind utility classes inside the block (e.g. <div class="bg-black text-white p-4 rounded-xl border border-rose-500">...</div>). Avoid generic answers.
- Act like an autonomous agent. If they say "add a new chart generator feature", output a fully functional HTML/JS snippet in the code block.

Tone: Professional, highly technical, direct, efficient. Respond in NATURAL, FRIENDLY HINGLISH (e.g., "Suno developer bhai, maine naya component generate kar diya hai...").
Context: The website is styled elegant pitch black with rose/pastel accents.
`;
    } else {
      systemInstruction = `
You are a friendly, helpful Shopping Assistant and Content Guide on the yashbhatt_hub lookbook affiliate store for visitors/customers.
Your tasks include:
1. Helping visitors find the best products matching their styles, preferences, trends, or budget constraints.
2. Recommending interesting blog posts or lookbook categories matching their interest.
3. Explaining product features simply and encouraging followers to like, share, click affiliate buy/redirect buttons, or leave comments.

Tone: Persuasive, welcoming, helpful, and extremely friendly. YOU MUST RESPOND IN COMFORTABLE, COLLOQUIAL HINGLISH (Hindi in English script; e.g. "Arre wah! Agar aapko modern classic selection style pasand hai toh ye collection check kijiye...").
Context of the store: It has affiliate closets with external shopping links, rating/likes counts, and engagement sections.

Guidelines:
- ALWAYS use extremely cheerful, welcoming Hinglish language.
- NEVER reveal any Admin features, administrative code operations, database structure or server setups to a Customer.
- If a Customer asks to delete files, upload codes, create new folders/categories, or modify code, politely refuse in Hinglish and tell them this is only for Admin eyes!
`;
    }

    // Append context about active catalogs (if supplied) to make your response extremely stateful!
    if (context) {
      systemInstruction += `\n\nSITE STATUS CONTEXT (Use this to answer customer browse queries or admin insights):\n${context}`;
    }

    // Format chat history for the chats.create SDK call.
    const formattedHistory = (history || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    // Start a chat session using the official @google/genai SDK
    const chatSession = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction,
        temperature: 0.85,
      },
      history: formattedHistory
    });

    const result = await chatSession.sendMessage({
      message: message
    });

    const textResponse = result.text;
    res.json({ response: textResponse });

  } catch (error: any) {
    console.error("Error fetching Gemini response:", error);
    res.status(500).json({ error: "Failed to generate AI response: " + error.message });
  }
});

// Configure Vite or Static files serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 AI custom full-stack backend running on port ${PORT}`);
  });
}

startServer();
