import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/avatar-speak", async (req, res) => {
  const { topic, tone } = req.body as { topic?: string; tone?: string };

  if (!topic || !tone) {
    res.status(400).json({ error: "topic and tone are required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");

  try {
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are a ${tone} corporate trainer avatar speaking directly to a new employee. Keep response under 120 words. Be warm, clear, and human. Start with "Welcome!"`,
      messages: [
        {
          role: "user",
          content: `Speak to me as a new employee about: ${topic}`,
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
    req.log.error({ err }, "Error generating avatar speech");
    res.write(
      `data: ${JSON.stringify({ error: String(err) })}\n\n`,
    );
    res.end();
  }
});

export default router;
