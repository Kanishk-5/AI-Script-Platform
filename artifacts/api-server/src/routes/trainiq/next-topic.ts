import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/next-topic", async (req, res) => {
  const { topic, score, total } = req.body as {
    topic?: string;
    score?: number;
    total?: number;
  };

  if (!topic || score === undefined || total === undefined) {
    res.status(400).json({ error: "topic, score, and total are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 256,
      messages: [
        {
          role: "user",
          content: `A learner just scored ${score} out of ${total} on a quiz about "${topic}". Based on their score, recommend one specific next learning topic to study. Return ONLY valid JSON, no extra text: { "recommendation": "Based on your score, we recommend studying: [Next Topic]", "nextTopic": "[Short topic name]" }`,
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
      const jsonStart = text.indexOf("{");
      const jsonEnd = text.lastIndexOf("}");
      parsed = JSON.parse(text.substring(jsonStart, jsonEnd + 1));
    } catch {
      res.status(500).json({ error: "Failed to parse response" });
      return;
    }

    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error getting next topic");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
