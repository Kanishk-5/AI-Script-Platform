import { useState, useRef, useCallback } from "react";

const API = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/scriptai`;

/* ─── Types ──────────────────────────────────────────────────────────────── */
type NavItem = "script" | "quiz" | "emotions" | "localize" | "review";

interface QuizQuestion {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface EmotionEntry {
  sentence: string;
  emotion: "confident" | "calm" | "excited" | "urgent" | "neutral";
  pause: boolean;
  emphasis: string[];
}

interface ReviewResult {
  clarity_score: number;
  engagement_score: number;
  readability_score: number;
  suggestions: string[];
}

/* ─── Sidebar Nav definition ──────────────────────────────────────────────── */
const NAV: { id: NavItem; icon: string; label: string; sub: string }[] = [
  { id: "script",   icon: "✦",  label: "Script Generator", sub: "AI-powered script writing"  },
  { id: "quiz",     icon: "⬡",  label: "Quiz Generator",   sub: "Auto-generate assessments"  },
  { id: "emotions", icon: "◈",  label: "Emotion Tagger",   sub: "Analyze & annotate tone"    },
  { id: "localize", icon: "⊕",  label: "Localization",     sub: "Cultural adaptation"         },
  { id: "review",   icon: "◉",  label: "AI Review",        sub: "Quality scoring"             },
];

/* ─── Spinner ─────────────────────────────────────────────────────────────── */
function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

/* ─── Score Ring ──────────────────────────────────────────────────────────── */
function ScoreRing({ score, label }: { score: number; label: string }) {
  const cls =
    score >= 80 ? "sai-score-good" : score >= 60 ? "sai-score-mid" : "sai-score-low";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`sai-score-ring ${cls}`}>{score}</div>
      <span className="text-xs text-muted-foreground text-center leading-tight">{label}</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   SCRIPT GENERATOR
═══════════════════════════════════════════════════════════════════════════ */
function ScriptGenerator({ onUseForQuiz }: { onUseForQuiz: (script: string) => void }) {
  const [topic, setTopic]       = useState("");
  const [audience, setAudience] = useState("General employees");
  const [tone, setTone]         = useState("Professional");
  const [duration, setDuration] = useState("60s");
  const [language, setLanguage] = useState("English");
  const [script, setScript]     = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function generate() {
    if (!topic.trim()) return;
    setLoading(true);
    setScript("");
    setError("");
    try {
      const res = await fetch(`${API}/generate-script`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), audience, tone, duration, language }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setScript(data.script ?? "");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sai-card">
      <div className="sai-card-header">
        <div className="sai-icon sai-icon-purple">✦</div>
        <div>
          <h2 className="font-semibold text-base text-foreground">Script Generator</h2>
          <p className="text-xs text-muted-foreground">Generate polished avatar-ready training scripts</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <label className="sai-label">Training topic</label>
          <input
            className="sai-input"
            placeholder="e.g. Cybersecurity best practices for remote workers"
            value={topic}
            onChange={e => setTopic(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Target audience</label>
          <select className="sai-select" value={audience} onChange={e => setAudience(e.target.value)}>
            <option>General employees</option>
            <option>Managers</option>
            <option>Executive leadership</option>
            <option>New hires / Onboarding</option>
            <option>Sales team</option>
            <option>Technical staff</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Tone</label>
          <select className="sai-select" value={tone} onChange={e => setTone(e.target.value)}>
            <option>Professional</option>
            <option>Conversational</option>
            <option>Inspirational</option>
            <option>Urgent</option>
            <option>Friendly</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Duration</label>
          <select className="sai-select" value={duration} onChange={e => setDuration(e.target.value)}>
            <option value="30s">30 seconds</option>
            <option value="60s">1 minute</option>
            <option value="90s">90 seconds</option>
            <option value="2min">2 minutes</option>
            <option value="3min">3 minutes</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Language</label>
          <select className="sai-select" value={language} onChange={e => setLanguage(e.target.value)}>
            <option>English</option><option>Spanish</option><option>French</option>
            <option>German</option><option>Japanese</option><option>Mandarin</option>
            <option>Portuguese</option>
          </select>
        </div>
      </div>

      <button className="sai-btn sai-btn-purple self-start" onClick={generate} disabled={loading || !topic.trim()}>
        {loading ? <><Spinner /> Generating…</> : <><span>✦</span> Generate Script</>}
      </button>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {script && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <label className="sai-label">Generated script</label>
            <div className="flex gap-2">
              <button
                className="sai-btn sai-btn-ghost text-xs px-3 py-1.5"
                onClick={() => navigator.clipboard.writeText(script)}
              >
                Copy
              </button>
              <button
                className="sai-btn sai-btn-purple text-xs px-3 py-1.5"
                style={{ fontSize: "0.75rem" }}
                onClick={() => onUseForQuiz(script)}
              >
                ⬡ Generate Quiz
              </button>
            </div>
          </div>
          <div className="sai-output">{script}</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   QUIZ GENERATOR
═══════════════════════════════════════════════════════════════════════════ */
type QuizPhase = "input" | "active" | "score";

function QuizGenerator({ prefillScript }: { prefillScript: string }) {
  /* ── Form state ── */
  const [scriptOrTopic, setScriptOrTopic] = useState(prefillScript);
  const [numQuestions, setNumQuestions]   = useState<5 | 10 | 15>(5);
  const [difficulty, setDifficulty]       = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [questionType, setQuestionType]   = useState<"Multiple Choice" | "True or False" | "Mixed">(
    "Multiple Choice"
  );

  /* ── Quiz state ── */
  const [phase, setPhase]     = useState<QuizPhase>("input");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [current, setCurrent]   = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers]   = useState<(string | null)[]>([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  /* Keep prefill synced if parent changes it */
  const prevPrefill = useRef(prefillScript);
  if (prefillScript !== prevPrefill.current) {
    prevPrefill.current = prefillScript;
    setScriptOrTopic(prefillScript);
    setPhase("input");
    setQuestions([]);
    setCurrent(0);
    setSelected(null);
    setAnswers([]);
  }

  async function generate() {
    if (!scriptOrTopic.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/generate-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptOrTopic: scriptOrTopic.trim(),
          numQuestions,
          difficulty,
          questionType,
        }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      const qs: QuizQuestion[] = data.questions ?? [];
      if (!qs.length) throw new Error("No questions returned");
      setQuestions(qs);
      setAnswers(new Array(qs.length).fill(null));
      setCurrent(0);
      setSelected(null);
      setPhase("active");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(opt: string) {
    if (selected !== null) return; // already answered
    setSelected(opt);
    const updated = [...answers];
    updated[current] = opt;
    setAnswers(updated);
  }

  function nextQuestion() {
    if (current + 1 >= questions.length) {
      setPhase("score");
    } else {
      setCurrent(c => c + 1);
      setSelected(answers[current + 1]);
    }
  }

  function prevQuestion() {
    if (current > 0) {
      setCurrent(c => c - 1);
      setSelected(answers[current - 1]);
    }
  }

  function retry() {
    setPhase("active");
    setCurrent(0);
    setSelected(null);
    setAnswers(new Array(questions.length).fill(null));
  }

  function retryFresh() {
    setPhase("input");
    setQuestions([]);
    setCurrent(0);
    setSelected(null);
    setAnswers([]);
  }

  function exportQuiz() {
    const lines: string[] = [];
    lines.push("SCRIPTAI QUIZ EXPORT");
    lines.push("=".repeat(60));
    lines.push("");
    questions.forEach((q, i) => {
      lines.push(`Q${i + 1}: ${q.question}`);
      q.options.forEach(o => lines.push(`  ${o}`));
      lines.push(`Answer: ${q.answer}`);
      lines.push(`Explanation: ${q.explanation}`);
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = "scriptai-quiz.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  const correctCount = answers.filter((a, i) => {
    const q = questions[i];
    if (!q || !a) return false;
    const answerLetter = q.answer.replace(/[^A-Za-z]/, "").toUpperCase();
    if (q.options.includes("True") && q.options.includes("False")) {
      return a === q.answer;
    }
    const optLetter = a.replace(/[^A-Za-z]/, "").toUpperCase();
    return optLetter === answerLetter;
  }).length;

  function isCorrectAnswer(opt: string, q: QuizQuestion): boolean {
    if (q.options.includes("True") && q.options.includes("False")) {
      return opt === q.answer;
    }
    const ansLetter = q.answer.replace(/[^A-Za-z]/, "").toUpperCase();
    const optLetter = opt.replace(/[^A-Za-z]/, "").toUpperCase();
    return optLetter === ansLetter;
  }

  /* ── Input Phase ── */
  if (phase === "input") {
    return (
      <div className="sai-card">
        <div className="sai-card-header">
          <div className="sai-icon sai-icon-purple">⬡</div>
          <div>
            <h2 className="font-semibold text-base text-foreground">Quiz Generator</h2>
            <p className="text-xs text-muted-foreground">Auto-generate assessments from any script or topic</p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Script or topic</label>
          <textarea
            className="sai-textarea"
            style={{ minHeight: 140 }}
            placeholder="Paste a training script, or describe a topic (e.g. 'GDPR compliance basics for employees')…"
            value={scriptOrTopic}
            onChange={e => setScriptOrTopic(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="sai-label">Questions</label>
            <select
              className="sai-select"
              value={numQuestions}
              onChange={e => setNumQuestions(Number(e.target.value) as 5 | 10 | 15)}
            >
              <option value={5}>5 questions</option>
              <option value={10}>10 questions</option>
              <option value={15}>15 questions</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="sai-label">Difficulty</label>
            <select
              className="sai-select"
              value={difficulty}
              onChange={e => setDifficulty(e.target.value as "Easy" | "Medium" | "Hard")}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="sai-label">Question type</label>
            <select
              className="sai-select"
              value={questionType}
              onChange={e =>
                setQuestionType(e.target.value as "Multiple Choice" | "True or False" | "Mixed")
              }
            >
              <option>Multiple Choice</option>
              <option>True or False</option>
              <option>Mixed</option>
            </select>
          </div>
        </div>

        <button
          className="sai-btn sai-btn-purple self-start"
          onClick={generate}
          disabled={loading || !scriptOrTopic.trim()}
        >
          {loading ? <><Spinner /> Generating Quiz…</> : <><span>⬡</span> Generate Quiz</>}
        </button>

        {error && <p className="text-sm text-rose-400">{error}</p>}
      </div>
    );
  }

  /* ── Active Quiz Phase ── */
  if (phase === "active") {
    const q        = questions[current];
    const answered = selected !== null;
    const progress = ((current + 1) / questions.length) * 100;

    return (
      <div className="sai-card gap-5">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="sai-icon sai-icon-purple" style={{ width: "2rem", height: "2rem", fontSize: "0.9rem" }}>⬡</div>
            <div>
              <h2 className="font-semibold text-base text-foreground">Quiz</h2>
              <p className="text-xs text-muted-foreground">{difficulty} · {questionType}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="sai-btn sai-btn-ghost text-xs px-3 py-1.5" onClick={exportQuiz}>
              ↓ Export .txt
            </button>
            <button className="sai-btn sai-btn-ghost text-xs px-3 py-1.5" onClick={retryFresh}>
              ← New Quiz
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Question {current + 1} of {questions.length}
            </span>
            <span className="text-xs font-semibold" style={{ color: "hsl(270 80% 70%)" }}>
              {answers.filter(Boolean).length} answered
            </span>
          </div>
          <div
            className="h-2 rounded-full overflow-hidden"
            style={{ background: "hsl(250 14% 12%)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, hsl(270 80% 55%), hsl(265 70% 65%))",
              }}
            />
          </div>
          {/* Dot indicators */}
          <div className="flex gap-1 flex-wrap mt-0.5">
            {questions.map((_, i) => {
              const ans = answers[i];
              const done = ans !== null;
              const correct = done && isCorrectAnswer(ans!, questions[i]);
              return (
                <button
                  key={i}
                  onClick={() => { setCurrent(i); setSelected(answers[i]); }}
                  className="w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center transition-all"
                  style={{
                    background: i === current
                      ? "rgba(139,92,246,0.4)"
                      : done
                      ? correct
                        ? "rgba(34,197,94,0.25)"
                        : "rgba(244,63,94,0.25)"
                      : "hsl(250 14% 12%)",
                    border: i === current
                      ? "1px solid rgba(139,92,246,0.6)"
                      : done
                      ? correct
                        ? "1px solid rgba(34,197,94,0.4)"
                        : "1px solid rgba(244,63,94,0.4)"
                      : "1px solid hsl(250 14% 18%)",
                    color: i === current
                      ? "hsl(270 80% 78%)"
                      : done
                      ? correct ? "hsl(142 70% 65%)" : "hsl(348 80% 70%)"
                      : "hsl(240 12% 42%)",
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question card */}
        <div
          className="rounded-xl p-5 flex flex-col gap-4"
          style={{
            background: "hsl(250 18% 6%)",
            border: "1px solid hsl(250 14% 12%)",
          }}
        >
          <p className="text-base font-medium text-foreground leading-relaxed">{q.question}</p>

          {/* Options */}
          <div className="flex flex-col gap-2">
            {q.options.map((opt, oi) => {
              const isTF    = q.options.includes("True") && q.options.includes("False");
              const correct = isCorrectAnswer(opt, q);
              const chosen  = selected === opt;
              const reveal  = answered;

              let borderColor = "hsl(250 12% 18%)";
              let bg          = "hsl(250 16% 7%)";
              let textColor   = "hsl(240 15% 80%)";

              if (reveal && correct) {
                bg          = "rgba(34,197,94,0.12)";
                borderColor = "rgba(34,197,94,0.45)";
                textColor   = "hsl(142 65% 65%)";
              } else if (reveal && chosen && !correct) {
                bg          = "rgba(244,63,94,0.12)";
                borderColor = "rgba(244,63,94,0.45)";
                textColor   = "hsl(348 75% 68%)";
              } else if (!reveal && chosen) {
                bg          = "rgba(139,92,246,0.12)";
                borderColor = "rgba(139,92,246,0.45)";
                textColor   = "hsl(270 80% 76%)";
              }

              const prefix = isTF ? "" : `${String.fromCharCode(65 + oi)}. `;
              const label  = isTF ? opt : opt.replace(/^[A-D]\)\s*/, "");

              return (
                <button
                  key={oi}
                  onClick={() => selectAnswer(opt)}
                  disabled={answered}
                  className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-left transition-all duration-150"
                  style={{
                    background: bg,
                    border: `1px solid ${borderColor}`,
                    color: textColor,
                    cursor: answered ? "default" : "pointer",
                  }}
                >
                  {!isTF && (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{
                        background: reveal && correct
                          ? "rgba(34,197,94,0.2)"
                          : reveal && chosen && !correct
                          ? "rgba(244,63,94,0.2)"
                          : "hsl(250 14% 12%)",
                        color: textColor,
                      }}
                    >
                      {String.fromCharCode(65 + oi)}
                    </span>
                  )}
                  <span>{prefix}{label}</span>
                  {reveal && correct && <span className="ml-auto text-emerald-400">✓</span>}
                  {reveal && chosen && !correct && <span className="ml-auto text-rose-400">✗</span>}
                </button>
              );
            })}
          </div>

          {/* Explanation */}
          {answered && (
            <div
              className="rounded-lg px-4 py-3 text-sm leading-relaxed"
              style={{
                background: "rgba(139,92,246,0.08)",
                border: "1px solid rgba(139,92,246,0.18)",
                color: "hsl(270 60% 78%)",
              }}
            >
              <span className="font-semibold text-[hsl(270,80%,72%)]">Explanation: </span>
              {q.explanation}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            className="sai-btn sai-btn-ghost"
            onClick={prevQuestion}
            disabled={current === 0}
          >
            ← Previous
          </button>

          {answered ? (
            current + 1 < questions.length ? (
              <button className="sai-btn sai-btn-purple" onClick={nextQuestion}>
                Next Question →
              </button>
            ) : (
              <button className="sai-btn sai-btn-purple" onClick={() => setPhase("score")}>
                See Results 🎉
              </button>
            )
          ) : (
            <span className="text-xs text-muted-foreground italic">Select an answer to continue</span>
          )}
        </div>
      </div>
    );
  }

  /* ── Score Phase ── */
  const pct     = Math.round((correctCount / questions.length) * 100);
  const grade   = pct >= 80 ? "Excellent!" : pct >= 60 ? "Good effort!" : "Keep practicing!";
  const gradeColor =
    pct >= 80 ? "hsl(142 65% 60%)" : pct >= 60 ? "hsl(44 90% 62%)" : "hsl(348 80% 65%)";

  return (
    <div className="sai-card gap-6">
      <div className="sai-card-header">
        <div className="sai-icon sai-icon-purple">⬡</div>
        <div>
          <h2 className="font-semibold text-base text-foreground">Quiz Complete</h2>
          <p className="text-xs text-muted-foreground">{difficulty} · {questionType} · {questions.length} questions</p>
        </div>
      </div>

      {/* Score banner */}
      <div
        className="rounded-2xl p-6 flex flex-col items-center gap-3 text-center"
        style={{
          background: "linear-gradient(135deg, rgba(139,92,246,0.10), rgba(168,85,247,0.06))",
          border: "1px solid rgba(139,92,246,0.2)",
        }}
      >
        <div
          className="text-5xl font-black tracking-tight"
          style={{ color: gradeColor }}
        >
          {correctCount}/{questions.length}
        </div>
        <div className="text-lg font-semibold text-foreground">{grade}</div>
        <div className="text-sm text-muted-foreground">
          You scored <strong style={{ color: gradeColor }}>{pct}%</strong> on this {difficulty.toLowerCase()} quiz.
        </div>

        {/* Mini progress arc */}
        <div className="w-full max-w-xs">
          <div
            className="h-2 rounded-full overflow-hidden"
            style={{ background: "hsl(250 14% 12%)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${pct}%`,
                background:
                  pct >= 80
                    ? "linear-gradient(90deg, hsl(142 65% 45%), hsl(142 65% 58%))"
                    : pct >= 60
                    ? "linear-gradient(90deg, hsl(44 90% 48%), hsl(44 90% 62%))"
                    : "linear-gradient(90deg, hsl(348 75% 50%), hsl(348 75% 62%))",
              }}
            />
          </div>
        </div>
      </div>

      {/* Per-question breakdown */}
      <div className="flex flex-col gap-2">
        <label className="sai-label">Question breakdown</label>
        <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto pr-1">
          {questions.map((q, i) => {
            const userAns = answers[i];
            const correct = userAns !== null && isCorrectAnswer(userAns, q);
            return (
              <div
                key={i}
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm"
                style={{
                  background: correct ? "rgba(34,197,94,0.07)" : "rgba(244,63,94,0.07)",
                  border: correct
                    ? "1px solid rgba(34,197,94,0.2)"
                    : "1px solid rgba(244,63,94,0.2)",
                }}
              >
                <span
                  className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5"
                  style={{
                    background: correct ? "rgba(34,197,94,0.2)" : "rgba(244,63,94,0.2)",
                    color: correct ? "hsl(142 65% 65%)" : "hsl(348 80% 68%)",
                  }}
                >
                  {correct ? "✓" : "✗"}
                </span>
                <span
                  className="leading-snug"
                  style={{ color: correct ? "hsl(240 15% 82%)" : "hsl(240 12% 60%)" }}
                >
                  {q.question}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button className="sai-btn sai-btn-purple" onClick={retry}>
          ↺ Retry Same Quiz
        </button>
        <button className="sai-btn sai-btn-ghost" onClick={retryFresh}>
          ⬡ New Quiz
        </button>
        <button className="sai-btn sai-btn-ghost" onClick={exportQuiz}>
          ↓ Export .txt
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   EMOTION TAGGER
═══════════════════════════════════════════════════════════════════════════ */
function EmotionTagger() {
  const [script, setScript]     = useState("");
  const [emotions, setEmotions] = useState<EmotionEntry[]>([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const EMOTION_ICONS: Record<string, string> = {
    confident: "⬡", calm: "○", excited: "★", urgent: "▲", neutral: "—",
  };

  async function analyze() {
    if (!script.trim()) return;
    setLoading(true);
    setEmotions([]);
    setError("");
    try {
      const res = await fetch(`${API}/analyze-emotions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: script.trim() }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setEmotions(data.emotions ?? []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sai-card">
      <div className="sai-card-header">
        <div className="sai-icon sai-icon-cyan">◈</div>
        <div>
          <h2 className="font-semibold text-base text-foreground">Emotion Tagger</h2>
          <p className="text-xs text-muted-foreground">AI analyzes every sentence for delivery cues</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="sai-label">Paste your script</label>
        <textarea
          className="sai-textarea"
          style={{ minHeight: 140 }}
          placeholder="Paste your training script here…"
          value={script}
          onChange={e => setScript(e.target.value)}
        />
      </div>
      <button className="sai-btn sai-btn-cyan self-start" onClick={analyze} disabled={loading || !script.trim()}>
        {loading ? <><Spinner /> Analyzing…</> : <><span>◈</span> Analyze Emotions</>}
      </button>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {emotions.length > 0 && (
        <div className="flex flex-col gap-2">
          <label className="sai-label">{emotions.length} sentences analyzed</label>
          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
            {emotions.map((e, i) => (
              <div key={i} className="rounded-lg border border-[hsl(250_14%_13%)] bg-[hsl(250_18%_6%)] p-3 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <span className={`sai-badge sai-badge-${e.emotion} flex-shrink-0 mt-0.5`}>
                    {EMOTION_ICONS[e.emotion] ?? "○"} {e.emotion}
                  </span>
                  {e.pause && <span className="sai-badge sai-badge-neutral flex-shrink-0 mt-0.5">⏸ pause</span>}
                </div>
                <p className="text-sm text-foreground leading-relaxed">
                  {e.sentence.split(" ").map((word, wi) => (
                    <span key={wi}>
                      {e.emphasis?.includes(word)
                        ? <strong className="text-[hsl(270_80%_72%)]">{word}</strong>
                        : word}{" "}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   LOCALIZATION
═══════════════════════════════════════════════════════════════════════════ */
function LocalizationPanel() {
  const [script, setScript]               = useState("");
  const [targetLanguage, setTargetLanguage] = useState("Spanish");
  const [region, setRegion]               = useState("Latin America");
  const [localized, setLocalized]         = useState("");
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState("");

  const REGIONS: Record<string, string[]> = {
    Spanish: ["Latin America", "Spain", "Mexico"],
    French: ["France", "Canada", "Belgium"],
    German: ["Germany", "Austria", "Switzerland"],
    Japanese: ["Japan"],
    Mandarin: ["Mainland China", "Taiwan", "Singapore"],
    Portuguese: ["Brazil", "Portugal"],
    Arabic: ["Gulf Region", "Levant", "North Africa"],
    Hindi: ["India"],
    Korean: ["South Korea"],
    Italian: ["Italy"],
  };

  async function localize() {
    if (!script.trim()) return;
    setLoading(true);
    setLocalized("");
    setError("");
    try {
      const res = await fetch(`${API}/localize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: script.trim(), targetLanguage, region }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setLocalized(data.localized ?? "");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  const regions = REGIONS[targetLanguage] ?? [];

  return (
    <div className="sai-card">
      <div className="sai-card-header">
        <div className="sai-icon sai-icon-rose">⊕</div>
        <div>
          <h2 className="font-semibold text-base text-foreground">Localization</h2>
          <p className="text-xs text-muted-foreground">Cultural adaptation beyond translation</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="sai-label">Original script</label>
        <textarea
          className="sai-textarea"
          style={{ minHeight: 120 }}
          placeholder="Paste the script you want to culturally adapt…"
          value={script}
          onChange={e => setScript(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Target language</label>
          <select
            className="sai-select"
            value={targetLanguage}
            onChange={e => {
              setTargetLanguage(e.target.value);
              setRegion(REGIONS[e.target.value]?.[0] ?? "");
            }}
          >
            {Object.keys(REGIONS).map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Region / Market</label>
          <select className="sai-select" value={region} onChange={e => setRegion(e.target.value)} disabled={!regions.length}>
            {regions.map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <button className="sai-btn sai-btn-rose self-start" onClick={localize} disabled={loading || !script.trim()}>
        {loading ? <><Spinner /> Adapting…</> : <><span>⊕</span> Localize & Adapt</>}
      </button>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {localized && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="sai-label">Adapted for {region} — {targetLanguage}</label>
            <button className="sai-btn sai-btn-ghost text-xs px-3 py-1.5" onClick={() => navigator.clipboard.writeText(localized)}>Copy</button>
          </div>
          <div className="sai-output">{localized}</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   AI REVIEW
═══════════════════════════════════════════════════════════════════════════ */
function AIReview() {
  const [script, setScript]   = useState("");
  const [result, setResult]   = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  async function review() {
    if (!script.trim()) return;
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const res = await fetch(`${API}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: script.trim() }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      setResult(await res.json());
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sai-card">
      <div className="sai-card-header">
        <div className="sai-icon sai-icon-amber">◉</div>
        <div>
          <h2 className="font-semibold text-base text-foreground">AI Review</h2>
          <p className="text-xs text-muted-foreground">Quality scoring & improvement suggestions</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="sai-label">Script to review</label>
        <textarea
          className="sai-textarea"
          style={{ minHeight: 140 }}
          placeholder="Paste your script to receive clarity, engagement, and readability scores…"
          value={script}
          onChange={e => setScript(e.target.value)}
        />
      </div>
      <button className="sai-btn sai-btn-amber self-start" onClick={review} disabled={loading || !script.trim()}>
        {loading ? <><Spinner /> Reviewing…</> : <><span>◉</span> Review Script</>}
      </button>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {result && (
        <div className="flex flex-col gap-4">
          <label className="sai-label">Quality scores</label>
          <div className="flex gap-6 flex-wrap">
            <ScoreRing score={result.clarity_score}     label="Clarity"      />
            <ScoreRing score={result.engagement_score}  label="Engagement"   />
            <ScoreRing score={result.readability_score} label="Readability"  />
          </div>
          {result.suggestions?.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="sai-label">Suggestions</label>
              <ul className="flex flex-col gap-2">
                {result.suggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground/85 leading-relaxed">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.2)] flex items-center justify-center text-[10px] text-[hsl(270,80%,72%)] font-semibold mt-0.5">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   AVATAR PREVIEW
═══════════════════════════════════════════════════════════════════════════ */
function AvatarPreview({ activeFeature }: { activeFeature: NavItem }) {
  const AVATARS: Record<NavItem, { face: string; name: string; role: string; emotion: string }> = {
    script:   { face: "🧑‍💼", name: "Alex",    role: "Corporate Trainer",  emotion: "Professional" },
    quiz:     { face: "🎓",  name: "Jordan",  role: "Assessment Lead",    emotion: "Engaged"       },
    emotions: { face: "🎭",  name: "Maya",    role: "L&D Specialist",    emotion: "Expressive"    },
    localize: { face: "🌍",  name: "Ravi",    role: "Global Enablement",  emotion: "Cultural"      },
    review:   { face: "🔬",  name: "Dr. Lee", role: "Content Analyst",    emotion: "Analytical"    },
  };
  const av = AVATARS[activeFeature];

  return (
    <div className="rounded-2xl border flex flex-col overflow-hidden" style={{ background: "hsl(250 16% 7%)", borderColor: "hsl(265 20% 14%)" }}>
      <div className="sai-avatar-preview">
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(139,92,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.04) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, rgba(139,92,246,0.1) 0%, transparent 70%)" }} />
        <div className="sai-avatar-stage">
          <div className="sai-avatar-head" style={{ animation: "sai-pulse-glow 3s ease-in-out infinite" }}>{av.face}</div>
          <div className="sai-avatar-label">{av.emotion}</div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">{av.name}</p>
            <p className="text-xs text-muted-foreground">{av.role}</p>
          </div>
        </div>
      </div>
      <div className="px-4 py-3 flex items-center justify-between border-t" style={{ borderColor: "hsl(265 15% 13%)" }}>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500" style={{ boxShadow: "0 0 6px rgba(52,211,153,0.6)" }} />
          <span className="text-xs text-muted-foreground">Avatar ready</span>
        </div>
        <span className="sai-badge sai-badge-purple">Colossyan AI</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   ROOT PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function Home() {
  const [active, setActive]           = useState<NavItem>("script");
  const [quizPrefill, setQuizPrefill] = useState("");

  const handleUseForQuiz = useCallback((script: string) => {
    setQuizPrefill(script);
    setActive("quiz");
  }, []);

  const PANELS: Record<NavItem, JSX.Element> = {
    script:   <ScriptGenerator onUseForQuiz={handleUseForQuiz} />,
    quiz:     <QuizGenerator   prefillScript={quizPrefill}     />,
    emotions: <EmotionTagger   />,
    localize: <LocalizationPanel />,
    review:   <AIReview        />,
  };

  return (
    <div className="min-h-screen flex" style={{ background: "hsl(250 18% 5%)" }}>

      {/* ── Sidebar ── */}
      <aside className="w-64 flex-shrink-0 flex flex-col border-r" style={{ background: "hsl(250 20% 4%)", borderColor: "hsl(250 15% 11%)" }}>
        {/* Logo */}
        <div className="px-5 py-5 border-b" style={{ borderColor: "hsl(250 15% 11%)" }}>
          <div className="flex items-center gap-2.5 mb-0.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(265 70% 48%))", boxShadow: "0 2px 10px rgba(139,92,246,0.4)" }}>
              S
            </div>
            <span className="font-bold text-sm text-foreground tracking-tight">ScriptAI</span>
          </div>
          <p className="text-xs pl-9" style={{ color: "hsl(240 12% 42%)" }}>by Colossyan</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          <p className="sai-label px-2 mb-2">Features</p>
          {NAV.map(item => (
            <button
              key={item.id}
              className={`sai-sidebar-item w-full text-left ${active === item.id ? "active" : ""}`}
              onClick={() => setActive(item.id)}
            >
              <span className="text-base w-5 text-center">{item.icon}</span>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium leading-tight">{item.label}</span>
                <span className="text-xs leading-tight" style={{ color: "hsl(240 12% 42%)" }}>{item.sub}</span>
              </div>
            </button>
          ))}
        </nav>

        {/* Footer callout */}
        <div className="px-4 py-4 border-t" style={{ borderColor: "hsl(250 15% 11%)" }}>
          <div className="rounded-xl p-3 text-xs" style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.15)" }}>
            <p className="font-semibold text-[hsl(270,80%,72%)] mb-1">AI-Powered</p>
            <p style={{ color: "hsl(240 12% 50%)", lineHeight: 1.5 }}>
              Powered by Claude AI via Colossyan's training intelligence platform.
            </p>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="px-8 py-4 border-b flex items-center justify-between flex-shrink-0" style={{ background: "hsl(250 18% 5%)", borderColor: "hsl(250 15% 11%)" }}>
          <div>
            <h1 className="text-lg font-semibold text-foreground">{NAV.find(n => n.id === active)?.label}</h1>
            <p className="text-xs text-muted-foreground">{NAV.find(n => n.id === active)?.sub}</p>
          </div>
          <span className="sai-badge sai-badge-purple" style={{ fontSize: "0.68rem" }}>Claude AI</span>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
            <div>{PANELS[active]}</div>
            <div className="flex flex-col gap-4">
              <AvatarPreview activeFeature={active} />
              <div className="sai-card gap-3">
                <p className="sai-label">Platform stats</p>
                {[
                  { label: "Scripts generated",  value: "12.4k", color: "hsl(270 80% 70%)" },
                  { label: "Languages supported", value: "23",    color: "hsl(196 80% 60%)" },
                  { label: "Avg. quality score",  value: "87%",   color: "hsl(142 70% 55%)" },
                ].map(stat => (
                  <div key={stat.label} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                    <span className="text-sm font-semibold" style={{ color: stat.color }}>{stat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
