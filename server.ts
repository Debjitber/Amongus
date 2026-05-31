import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route
  app.post("/api/chat", async (req, res) => {
    const { prompt, persona } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    
    // If no API key is provided, fallback to a procedural neural-style sentence generator
    if (!apiKey) {
      const subjects = ["The neural grid", "My optical sensor", "A phantom vector", "The silence", "Vector zero", "Blinking coordinates", "Ghost logic"];
      const verbs = ["vibrates with", "calculates", "rejects", "isolates", "swallows", "mirrors", "fragments"];
      const modifiers = ["non-euclidean", "cold", "recursive", "silent", "fractal", "inverted", "paramount"];
      const nouns = ["anomalies.", "dust.", "echoes.", "certainty.", "void mass.", "synthetic dread.", "absolute truths."];
      
      const s = subjects[Math.floor(Math.random() * subjects.length)];
      const v = verbs[Math.floor(Math.random() * verbs.length)];
      const m = modifiers[Math.floor(Math.random() * modifiers.length)];
      const n = nouns[Math.floor(Math.random() * nouns.length)];
      
      return res.json({ message: `[Simulated Neural Core] ${s} ${v} ${m} ${n}` });
    }
    
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are a bot in a social deduction game. Persona: ${persona}. Prompt: ${prompt}. Rules: Generate a novel, creative, and absolutely non-cliché response. Do not use common, overused phrases from similar games. The response must feel like it was created from a unique, surreal, neural perspective, almost as if you are observing the game from outside its boundaries. Keep it very short (less than 20 words).`,
      });
      res.json({ message: response.text });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to generate message" });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
