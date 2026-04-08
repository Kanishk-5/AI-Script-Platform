import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/analyze-emotions", async (req, res) => {
  const { script } = req.body as { script?: string };

  if (!script) {
    res.status(400).json({ error: "script is required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `Analyze the emotional tone of each sentence in this script. Return ONLY a valid JSON array, no extra text, no markdown, no explanation.

Format: [{ "sentence": "...", "emotion": "confident|calm|excited|urgent|neutral", "pause": true|false, "emphasis": ["word1", "word2"] }]

Emotion guide:
- confident: assertive, authoritative statements
- calm: informational, explanatory content
- excited: enthusiastic, positive highlights
- urgent: important warnings, calls to action
- neutral: transitions, filler content

Script:
${script}`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response" });
      return;
    }

    let parsed: unknown;
    try {
      const text = block.text.trim();
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      parsed = JSON.parse(text.substring(start, end + 1));
    } catch {
      req.log.error({ text: block.text }, "Failed to parse emotions JSON");
      res.status(500).json({ error: "Failed to parse emotion analysis" });
      return;
    }

    res.json({ emotions: parsed });
  } catch (err) {
    req.log.error({ err }, "Error analyzing emotions");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
