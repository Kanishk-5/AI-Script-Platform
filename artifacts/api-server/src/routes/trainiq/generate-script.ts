import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/generate-script", async (req, res) => {
  const { topic, role } = req.body as { topic?: string; role?: string };

  if (!topic) {
    res.status(400).json({ error: "topic is required" });
    return;
  }

  const targetRole = role ?? "All Staff";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  try {
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are a professional corporate training script writer. Write a clear, engaging 2-minute training video script tailored for the ${targetRole} team with: an intro, 3 key learning points, and a summary. Use second-person tone.`,
      messages: [
        {
          role: "user",
          content: `Write a corporate training script about: ${topic}`,
        },
      ],
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        res.write(`data: ${JSON.stringify({ content: event.delta.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Error generating script");
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    res.end();
  }
});

export default router;
