import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/localize", async (req, res) => {
  const { script, targetLanguage, region } = req.body as {
    script?: string;
    targetLanguage?: string;
    region?: string;
  };

  if (!script || !targetLanguage) {
    res.status(400).json({ error: "script and targetLanguage are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are a cultural localization expert for corporate training content. Adapt this script to ${targetLanguage}${region ? ` for the ${region} region` : ""}. Do NOT just translate — culturally adapt it: use region-appropriate examples, idioms, formality level, and business context.

Return ONLY the adapted script text, no additional commentary.

Original script:
${script}`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response" });
      return;
    }

    res.json({ localized: block.text });
  } catch (err) {
    req.log.error({ err }, "Error localizing script");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
