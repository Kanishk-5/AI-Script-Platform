import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/generate-quiz", async (req, res) => {
  const { transcript } = req.body as { transcript?: string };

  if (!transcript) {
    res.status(400).json({ error: "transcript is required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `Generate exactly 5 multiple choice questions from this transcript. Return ONLY a valid JSON object, no extra text, no markdown, no explanation. Format: { "questions": [ { "question": "...", "options": ["A) ...","B) ...","C) ...","D) ..."], "answer": "A" } ] }\n\nTranscript:\n${transcript}`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response from Claude" });
      return;
    }

    let parsed: unknown;
    try {
      const text = block.text.trim();
      const jsonStart = text.indexOf("{");
      const jsonEnd = text.lastIndexOf("}");
      const jsonStr = text.substring(jsonStart, jsonEnd + 1);
      parsed = JSON.parse(jsonStr);
    } catch {
      req.log.error({ text: block.text }, "Failed to parse quiz JSON");
      res.status(500).json({ error: "Failed to parse quiz response" });
      return;
    }

    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error generating quiz");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
