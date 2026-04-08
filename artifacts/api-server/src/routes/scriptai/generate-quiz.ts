import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/generate-quiz", async (req, res) => {
  const { scriptOrTopic, numQuestions = 5, difficulty = "Medium", questionType = "Multiple Choice" } =
    req.body as {
      scriptOrTopic?: string;
      numQuestions?: number;
      difficulty?: string;
      questionType?: string;
    };

  if (!scriptOrTopic) {
    res.status(400).json({ error: "scriptOrTopic is required" });
    return;
  }

  const isTrueFalse = questionType === "True or False";
  const isMixed = questionType === "Mixed";

  const optionInstruction = isTrueFalse
    ? `"options": ["True", "False"], "answer": "True" or "False"`
    : `"options": ["A) ...", "B) ...", "C) ...", "D) ..."], "answer": "A", "B", "C", or "D"`;

  const typeInstruction = isMixed
    ? `Mix of Multiple Choice (options A-D) and True/False questions. For True/False: options are ["True","False"] and answer is "True" or "False". For Multiple Choice: options are ["A) ...","B) ...","C) ...","D) ..."] and answer is "A","B","C", or "D".`
    : isTrueFalse
    ? `All True/False questions. Options must always be ["True","False"] exactly. Answer must be "True" or "False".`
    : `All Multiple Choice questions. Options must always be exactly 4 items: ["A) ...","B) ...","C) ...","D) ..."]. Answer must be "A", "B", "C", or "D".`;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are an expert corporate training quiz designer. Generate exactly ${numQuestions} ${difficulty} difficulty quiz questions from the content below.

${typeInstruction}

Return ONLY a valid JSON array, no markdown, no extra text, no explanation outside the JSON.

Format:
[
  {
    "question": "Question text here?",
    "options": [${isTrueFalse ? '"True", "False"' : '"A) option1", "B) option2", "C) option3", "D) option4"'}],
    "answer": "${isTrueFalse ? "True" : "A"}",
    "explanation": "Brief explanation of why this is correct."
  }
]

Content to quiz on:
${scriptOrTopic}`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response" });
      return;
    }

    let questions: unknown;
    try {
      const text = block.text.trim();
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      if (start === -1 || end === -1) throw new Error("No JSON array found");
      questions = JSON.parse(text.substring(start, end + 1));
    } catch (parseErr) {
      req.log.error({ text: block.text, parseErr }, "Failed to parse quiz JSON");
      res.status(500).json({ error: "Failed to parse quiz response" });
      return;
    }

    res.json({ questions });
  } catch (err) {
    req.log.error({ err }, "Error generating quiz");
    res.status(500).json({ error: String(err) });
  }
});

export default router;
