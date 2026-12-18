import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import emailRoutes from "./routes/emails.js";
import authRoutes from "./routes/auth.js" ;

const app = express();
app.set("trust proxy", 1);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));

// Protect your Groq quota
app.use("/api/auth", rateLimit({ windowMs: 15 * 60_000, max: 30 }), authRoutes);

app.use("/api/emails/generate", rateLimit({ windowMs: 60_000, max: 15 }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/emails", emailRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
