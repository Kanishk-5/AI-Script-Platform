import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/review", async (req, res) => {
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
          content: `You are an expert corporate training content reviewer. Evaluate this script and return ONLY valid JSON, no extra text:

{
  "clarity_score": 85,
  "engagement_score": 72,
  "readability_score": 90,
  "suggestions": [
    "Specific improvement suggestion 1",
    "Specific improvement suggestion 2",
    "Specific improvement suggestion 3"
  ]
}

Scoring guide (0-100):
- clarity_score: How clear and unambiguous the message is
- engagement_score: How engaging and interesting the content is for the audience
- readability_score: How easy it is to read aloud naturally

Script to review:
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
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      parsed = JSON.parse(text.substring(start, end + 1));
    } catch {
      req.log.error({ text: block.text }, "Failed to parse review JSON");
      res.status(500).json({ error: "Failed to parse review response" });
      return;
    }

    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error reviewing script");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
