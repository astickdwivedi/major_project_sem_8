import express from "express";

const app = express();
app.use(express.json());

// API Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// YouTube metadata proxy
app.get("/api/yt-metadata", async (req, res) => {
  const videoUrl = req.query.url as string;
  if (!videoUrl) {
    return res.status(400).json({ error: "Missing URL" });
  }
  try {
    const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(videoUrl)}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch metadata" });
  }
});

export default app;
