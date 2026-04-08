import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/generate-script", async (req, res) => {
  const { topic, audience, tone, duration, language } = req.body as {
    topic?: string;
    audience?: string;
    tone?: string;
    duration?: string;
    language?: string;
  };

  if (!topic) {
    res.status(400).json({ error: "topic is required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are an expert avatar script writer for corporate training videos. Write a polished, avatar-ready video script with the following specifications:
- Topic: ${topic}
- Target Audience: ${audience ?? "General"}
- Tone: ${tone ?? "Professional"}
- Duration: ${duration ?? "60s"}
- Language: ${language ?? "English"}

The script should be natural for a presenter to read aloud. Format it clearly with [INTRO], [MAIN POINTS], and [OUTRO] sections. Keep it within the duration limit. Make it engaging and clear.`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response" });
      return;
    }

    res.json({ script: block.text });
  } catch (err) {
    req.log.error({ err }, "Error generating script");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
