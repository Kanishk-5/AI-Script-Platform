import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/grade-response", async (req, res) => {
  const { scenario, answer } = req.body as {
    scenario?: string;
    answer?: string;
  };

  if (!scenario || !answer) {
    res.status(400).json({ error: "scenario and answer are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are a strict but fair corporate training assessor. Evaluate the learner's answer to the following scenario. Return ONLY valid JSON, no extra text: { "score": 7, "grade": "Good", "feedback": "...", "missing": "...", "suggestion": "..." }\n\nScenario: ${scenario}\n\nLearner's Answer: ${answer}`,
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
      req.log.error({ text: block.text }, "Failed to parse grade JSON");
      res.status(500).json({ error: "Failed to parse grade response" });
      return;
    }

    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Error grading response");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
