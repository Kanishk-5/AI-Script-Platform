import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/rewrite-policy", async (req, res) => {
  const { oldPolicy, newPolicy } = req.body as {
    oldPolicy?: string;
    newPolicy?: string;
  };

  if (!oldPolicy || !newPolicy) {
    res.status(400).json({ error: "oldPolicy and newPolicy are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `You are a corporate training content specialist. Compare these two policy versions and write a short updated training script (under 150 words) that explains what changed and why it matters to employees. Old policy: '${oldPolicy}'. New policy: '${newPolicy}'. Be clear and professional.`,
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
    req.log.error({ err }, "Error rewriting policy");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
