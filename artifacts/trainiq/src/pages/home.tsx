import { useState, useRef, useCallback } from "react";
import {
  Sparkles, BookOpen, ClipboardCheck, Mic, FileText,
  CheckCircle, XCircle, Loader2, ChevronRight
} from "lucide-react";

const BASE = import.meta.env.BASE_URL;

function getApiBase() {
  return `${BASE.replace(/\/$/, "")}/api/trainiq`;
}

async function streamSSE(
  url: string,
  body: object,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (e: string) => void,
) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok || !res.body) {
    onError("Request failed");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const data = JSON.parse(line.slice(6)) as { content?: string; done?: boolean; error?: string };
          if (data.done) onDone();
          else if (data.error) onError(data.error);
          else if (data.content) onChunk(data.content);
        } catch { /* skip */ }
      }
    }
  }
}

/* ─────────────────────────────────────────
   FEATURE 1 — Live Script Generator
───────────────────────────────────────── */
function ScriptGenerator() {
  const [topic, setTopic] = useState("");
  const [role, setRole] = useState("All Staff");
  const [script, setScript] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setScript(""); setError(""); setStreaming(true);
    try {
      await streamSSE(
        `${getApiBase()}/generate-script`,
        { topic, role },
        (c) => setScript((p) => p + c),
        () => setStreaming(false),
        (e) => { setError(e); setStreaming(false); },
      );
    } catch (e) { setError(String(e)); setStreaming(false); }
  };

  return (
    <section className="feature-card">
      <FeatureHeader icon={<Sparkles className="w-5 h-5" />} num="01" color="primary"
        title="Live Script Generator" sub="Stream a 2-minute training script tailored by role" />

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          data-testid="input-script-topic"
          className="input flex-1"
          placeholder='Topic, e.g. "Fire Safety", "Data Privacy"'
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          disabled={streaming}
        />
        <select
          data-testid="select-role"
          className="input sm:w-44"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          disabled={streaming}
        >
          {["All Staff", "HR", "Sales", "Engineering"].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <button data-testid="button-generate-script" onClick={handleGenerate}
        disabled={streaming || !topic.trim()} className="btn btn-primary w-full">
        {streaming ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><Sparkles className="w-4 h-4" /> Generate Script</>}
      </button>

      {error && <ErrorBox msg={error} />}
      {(script || streaming) && (
        <div data-testid="output-script" className="stream-box">
          {script}{streaming && <span className="cursor-blink" />}
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   FEATURE 2 — Instant Quiz Generator
───────────────────────────────────────── */
interface QuizQuestion { question: string; options: string[]; answer: string; }

function QuizGenerator() {
  const [transcript, setTranscript] = useState("");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [nextRec, setNextRec] = useState<{ recommendation: string } | null>(null);
  const [loadingNext, setLoadingNext] = useState(false);

  const handleGenerate = async () => {
    if (!transcript.trim()) return;
    setQuestions([]); setSelected({}); setSubmitted(false);
    setNextRec(null); setError(""); setLoading(true);
    // derive a topic from the first ~60 chars
    setTopic(transcript.trim().substring(0, 60).split(" ").slice(0, 6).join(" "));
    try {
      const res = await fetch(`${getApiBase()}/generate-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await res.json() as { questions?: QuizQuestion[]; error?: string };
      if (data.error) throw new Error(data.error);
      setQuestions(data.questions ?? []);
    } catch (e) { setError(String(e)); } finally { setLoading(false); }
  };

  const score = questions.reduce((acc, q, i) => acc + (selected[i] === q.answer ? 1 : 0), 0);

  const handleSubmit = async () => {
    setSubmitted(true);
    setLoadingNext(true);
    try {
      const res = await fetch(`${getApiBase()}/next-topic`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, score, total: questions.length }),
      });
      const data = await res.json() as { recommendation: string; error?: string };
      if (data.error) throw new Error(data.error);
      setNextRec(data);
    } catch { /* silently skip */ } finally { setLoadingNext(false); }
  };

  return (
    <section className="feature-card">
      <FeatureHeader icon={<BookOpen className="w-5 h-5" />} num="02" color="emerald"
        title="Instant Quiz Generator" sub="Paste a transcript to create an interactive quiz" />

      <textarea data-testid="input-transcript"
        className="input h-28 resize-none"
        placeholder="Paste your training transcript here…"
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        disabled={loading}
      />

      <button data-testid="button-generate-quiz" onClick={handleGenerate}
        disabled={loading || !transcript.trim()} className="btn btn-emerald w-full">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><BookOpen className="w-4 h-4" /> Generate Quiz</>}
      </button>

      {error && <ErrorBox msg={error} />}

      {questions.length > 0 && (
        <div className="flex flex-col gap-3">
          {questions.map((q, i) => (
            <div key={i} data-testid={`quiz-question-${i}`} className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-2">
              <p className="text-sm font-medium">{i + 1}. {q.question}</p>
              <div className="flex flex-col gap-1.5">
                {q.options.map((opt) => {
                  const letter = opt.charAt(0);
                  const isSel = selected[i] === letter;
                  const isCorrect = letter === q.answer;
                  let cls = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm cursor-pointer border transition-colors ";
                  if (!submitted) cls += isSel ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-muted";
                  else if (isCorrect) cls += "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400";
                  else if (isSel) cls += "border-destructive bg-destructive/10 text-destructive";
                  else cls += "border-border bg-background text-muted-foreground";
                  return (
                    <label key={opt} className={cls}>
                      <input type="radio" name={`q-${i}`} value={letter}
                        checked={isSel}
                        onChange={() => { if (!submitted) setSelected((p) => ({ ...p, [i]: letter })); }}
                        className="sr-only" />
                      {submitted && isCorrect && <CheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-500" />}
                      {submitted && isSel && !isCorrect && <XCircle className="w-4 h-4 flex-shrink-0 text-destructive" />}
                      {opt}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          {!submitted ? (
            <button data-testid="button-submit-quiz" onClick={handleSubmit}
              disabled={Object.keys(selected).length < questions.length}
              className="btn btn-primary">Submit Quiz</button>
          ) : (
            <>
              <div data-testid="quiz-result"
                className="rounded-xl bg-primary/10 border border-primary/20 p-4 text-center">
                <p className="text-xl font-bold text-primary">{score}/{questions.length} Correct</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {score === questions.length ? "Perfect score!" : score >= questions.length / 2 ? "Good effort!" : "Keep studying!"}
                </p>
              </div>

              {loadingNext && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Getting your next learning step…
                </div>
              )}
              {nextRec && (
                <div data-testid="next-topic-card"
                  className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
                  <ChevronRight className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Next Learning Step</p>
                    <p className="text-sm text-foreground">{nextRec.recommendation}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   FEATURE 3 — NLP Response Grader
───────────────────────────────────────── */
function ResponseGrader() {
  const [scenario, setScenario] = useState("Your colleague is violating data privacy rules. What do you do?");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    score: number; grade: string; feedback: string; missing: string; suggestion: string;
  } | null>(null);

  const handleGrade = async () => {
    if (!answer.trim()) return;
    setResult(null); setError(""); setLoading(true);
    try {
      const res = await fetch(`${getApiBase()}/grade-response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, answer }),
      });
      const data = await res.json() as typeof result & { error?: string };
      if (data?.error) throw new Error(data.error);
      setResult(data);
    } catch (e) { setError(String(e)); } finally { setLoading(false); }
  };

  const gradeStyle: Record<string, string> = {
    Excellent: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400",
    Good: "text-primary bg-primary/10 border-primary/20",
    Satisfactory: "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400",
    Fair: "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400",
    Poor: "text-destructive bg-destructive/10 border-destructive/20",
  };

  return (
    <section className="feature-card">
      <FeatureHeader icon={<ClipboardCheck className="w-5 h-5" />} num="03" color="amber"
        title="Live NLP Response Grader" sub="Get AI feedback on your scenario answers" />

      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3">
        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">Scenario (editable)</p>
        <textarea
          data-testid="input-scenario"
          className="w-full bg-transparent text-sm text-foreground resize-none focus:outline-none"
          rows={2}
          value={scenario}
          onChange={(e) => setScenario(e.target.value)}
        />
      </div>

      <textarea data-testid="input-answer"
        className="input h-28 resize-none"
        placeholder="Type your response here…"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={loading}
      />

      <button data-testid="button-grade-answer" onClick={handleGrade}
        disabled={loading || !answer.trim()} className="btn btn-amber w-full">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Grading…</> : <><ClipboardCheck className="w-4 h-4" /> Grade My Answer</>}
      </button>

      {error && <ErrorBox msg={error} />}

      {result && (
        <div data-testid="grading-result" className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className={`text-sm font-semibold px-3 py-1 rounded-full border ${gradeStyle[result.grade] ?? gradeStyle["Fair"]}`}>
              {result.grade}
            </span>
            <span className="text-sm font-bold text-foreground">{result.score}/10</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
            <div data-testid="score-bar" className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${(result.score / 10) * 100}%`,
                background: result.score >= 7 ? "hsl(142 72% 42%)" : result.score >= 4 ? "hsl(38 96% 50%)" : "hsl(0 84% 60%)",
              }} />
          </div>
          {[
            { label: "Feedback", key: "feedback" as const, testId: "text-feedback" },
            { label: "Missing Points", key: "missing" as const, testId: "text-missing" },
            { label: "Suggestion", key: "suggestion" as const, testId: "text-suggestion" },
          ].map(({ label, key, testId }) => (
            <div key={key} className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
              <p data-testid={testId} className="text-sm text-foreground">{result[key]}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   FEATURE 4 — Emotion-Aware Avatar Trainer
───────────────────────────────────────── */
type Emotion = "neutral" | "happy" | "serious" | "concerned";

const EMOTION_WORDS: Record<Emotion, string[]> = {
  happy: ["welcome", "great", "excellent", "congratulations", "fantastic", "wonderful", "amazing", "perfect", "good"],
  serious: ["important", "critical", "must", "required", "serious", "mandatory", "essential", "compliance", "policy"],
  concerned: ["careful", "danger", "warning", "risk", "avoid", "prevent", "threat", "violation", "consequence"],
  neutral: [],
};

function detectEmotion(word: string): Emotion | null {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  for (const [emotion, words] of Object.entries(EMOTION_WORDS) as [Emotion, string[]][]) {
    if (emotion !== "neutral" && words.includes(w)) return emotion;
  }
  return null;
}

const EMOTION_BG: Record<Emotion, string> = {
  happy: "#e8f5e9",
  serious: "#e3f2fd",
  concerned: "#fff3e0",
  neutral: "#f3f4f6",
};

const EMOTION_LABEL: Record<Emotion, string> = {
  happy: "😊 Happy",
  serious: "🧐 Serious",
  concerned: "😟 Concerned",
  neutral: "😐 Neutral",
};

function AvatarFace({ emotion }: { emotion: Emotion }) {
  const eyeStyle: React.CSSProperties = {
    transition: "all 0.4s ease",
    ...(emotion === "happy" ? { transform: "scaleY(0.5)", borderRadius: "50%", marginTop: "2px" } : {}),
    ...(emotion === "concerned" ? { transform: "scaleY(1.2)" } : {}),
  };

  const browStyle = (side: "left" | "right"): React.CSSProperties => ({
    position: "absolute",
    width: 14,
    height: 3,
    borderRadius: 2,
    background: "#555",
    top: 20,
    transition: "all 0.4s ease",
    ...(side === "left" ? { left: 18 } : { right: 18 }),
    ...(emotion === "concerned" && side === "left" ? { transform: "rotate(10deg)", top: 18 } : {}),
    ...(emotion === "concerned" && side === "right" ? { transform: "rotate(-10deg)", top: 18 } : {}),
    ...(emotion === "serious" ? { transform: "scaleY(1.4)" } : {}),
  });

  const mouthStyle: React.CSSProperties = {
    width: 28,
    height: 12,
    border: "3px solid #555",
    borderRadius: "0 0 20px 20px",
    borderTop: "none",
    transition: "all 0.4s ease",
    ...(emotion === "happy" ? { borderRadius: "0 0 28px 28px", width: 32 } : {}),
    ...(emotion === "serious" ? { borderRadius: 0, height: 3, border: "3px solid #555" } : {}),
    ...(emotion === "concerned" ? { borderRadius: "20px 20px 0 0", borderBottom: "none", borderTop: "3px solid #555" } : {}),
  };

  return (
    <div style={{
      width: 80, height: 80,
      borderRadius: "50%",
      background: EMOTION_BG[emotion],
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "background 0.4s ease",
      border: "2px solid rgba(0,0,0,0.08)",
      flexShrink: 0,
    }}>
      {/* Eyebrows */}
      <div style={browStyle("left")} />
      <div style={browStyle("right")} />
      {/* Eyes */}
      <div style={{ display: "flex", gap: 12, position: "absolute", top: 28 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{
            width: 10, height: 10,
            borderRadius: "50%",
            background: "#444",
            ...eyeStyle,
          }} />
        ))}
      </div>
      {/* Mouth */}
      <div style={{ position: "absolute", bottom: 18, ...mouthStyle }} />
    </div>
  );
}

function AvatarSpeak() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<"Professional" | "Empathetic" | "Energetic">("Professional");
  const [speech, setSpeech] = useState("");
  const [emotion, setEmotion] = useState<Emotion>("neutral");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const wordBufferRef = useRef("");

  const processWord = useCallback((text: string) => {
    wordBufferRef.current += text;
    const words = wordBufferRef.current.split(/\s+/);
    if (words.length > 1) {
      wordBufferRef.current = words.pop() ?? "";
      for (const w of words) {
        const e = detectEmotion(w);
        if (e) setEmotion(e);
      }
    }
  }, []);

  const handleSpeak = async () => {
    if (!topic.trim()) return;
    setSpeech(""); setError(""); setEmotion("neutral");
    wordBufferRef.current = ""; setStreaming(true);
    try {
      await streamSSE(
        `${getApiBase()}/avatar-speak`,
        { topic, tone },
        (c) => { setSpeech((p) => p + c); processWord(c); },
        () => setStreaming(false),
        (e) => { setError(e); setStreaming(false); },
      );
    } catch (e) { setError(String(e)); setStreaming(false); }
  };

  return (
    <section className="feature-card">
      <FeatureHeader icon={<Mic className="w-5 h-5" />} num="04" color="violet"
        title="Emotion-Aware Avatar Trainer" sub="AI avatar with live facial expression detection" />

      <div className="flex flex-col sm:flex-row gap-2">
        <input data-testid="input-avatar-topic"
          className="input flex-1"
          placeholder="Topic for the avatar to speak about…"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={streaming}
        />
        <select data-testid="select-tone"
          className="input sm:w-40"
          value={tone}
          onChange={(e) => setTone(e.target.value as typeof tone)}
          disabled={streaming}
        >
          <option value="Professional">Professional</option>
          <option value="Empathetic">Empathetic</option>
          <option value="Energetic">Energetic</option>
        </select>
      </div>

      <button data-testid="button-avatar-speak" onClick={handleSpeak}
        disabled={streaming || !topic.trim()} className="btn btn-violet w-full">
        {streaming ? <><Loader2 className="w-4 h-4 animate-spin" /> Speaking…</> : <><Mic className="w-4 h-4" /> Avatar Speak</>}
      </button>

      {error && <ErrorBox msg={error} />}

      {(speech || streaming) && (
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-1.5">
            <AvatarFace emotion={emotion} />
            <span className="text-xs text-muted-foreground">{EMOTION_LABEL[emotion]}</span>
          </div>
          <div data-testid="avatar-speech-bubble"
            className="relative flex-1 rounded-2xl rounded-tl-none bg-muted/60 border border-border px-4 py-3 text-sm text-foreground leading-relaxed min-h-[60px]">
            {speech}
            {streaming && <span className="cursor-blink" />}
          </div>
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   FEATURE 5 — Policy Update Rewriter
───────────────────────────────────────── */
function PolicyRewriter() {
  const [oldPolicy, setOldPolicy] = useState("");
  const [newPolicy, setNewPolicy] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [script, setScript] = useState("");

  const handleRewrite = async () => {
    if (!oldPolicy.trim() || !newPolicy.trim()) return;
    setScript(""); setError(""); setLoading(true);
    try {
      const res = await fetch(`${getApiBase()}/rewrite-policy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPolicy, newPolicy }),
      });
      const data = await res.json() as { script?: string; error?: string };
      if (data.error) throw new Error(data.error);
      setScript(data.script ?? "");
    } catch (e) { setError(String(e)); } finally { setLoading(false); }
  };

  return (
    <section className="feature-card">
      <FeatureHeader icon={<FileText className="w-5 h-5" />} num="05" color="rose"
        title="Policy Update Rewriter" sub="Compare old vs. new policy and generate a training update" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Old Policy</label>
          <textarea data-testid="input-old-policy"
            className="input h-32 resize-none w-full"
            placeholder="Paste the old policy text…"
            value={oldPolicy}
            onChange={(e) => setOldPolicy(e.target.value)}
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">New Policy</label>
          <textarea data-testid="input-new-policy"
            className="input h-32 resize-none w-full"
            placeholder="Paste the new policy text…"
            value={newPolicy}
            onChange={(e) => setNewPolicy(e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <button data-testid="button-rewrite-policy" onClick={handleRewrite}
        disabled={loading || !oldPolicy.trim() || !newPolicy.trim()} className="btn btn-rose w-full">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Rewriting…</> : <><FileText className="w-4 h-4" /> Rewrite Training Script</>}
      </button>

      {error && <ErrorBox msg={error} />}

      {script && (
        <div data-testid="rewritten-script" className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-2">Updated Training Script</p>
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{script}</p>
        </div>
      )}
    </section>
  );
}

/* ─────────────────────────────────────────
   Shared sub-components
───────────────────────────────────────── */
function FeatureHeader({
  icon, num, color, title, sub
}: {
  icon: React.ReactNode;
  num: string;
  color: "primary" | "emerald" | "amber" | "violet" | "rose";
  title: string;
  sub: string;
}) {
  const colorMap: Record<typeof color, string> = {
    primary: "bg-primary/10 text-primary",
    emerald: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-500",
    violet: "bg-violet-100 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400",
    rose: "bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
  };
  return (
    <div className="flex items-start gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorMap[color]}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">{num}</span>
          <h2 className="text-base font-semibold text-foreground truncate">{title}</h2>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3 border border-destructive/20">
      {msg}
    </div>
  );
}

/* ─────────────────────────────────────────
   PAGE
───────────────────────────────────────── */
export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="bg-[#0f1c3f] text-white">
        <div className="max-w-5xl mx-auto px-4 py-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-xs mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Colossyan Case Study · Powered by Claude AI
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">TrainIQ — AI-Powered Corporate Training</h1>
          <p className="text-blue-200 text-sm sm:text-base max-w-2xl mx-auto mb-6">
            Real-time AI features that improve on traditional platforms — from static scripts to live streaming,
            from fixed avatars to emotion-aware trainers.
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            {[
              "Static Scripts → AI Generated",
              "Fixed Avatar → Emotion-Aware",
              "No Quiz → Auto Quiz",
              "No Grading → NLP Grader",
              "Manual Policy → AI Rewriter",
            ].map((item) => (
              <span key={item} className="bg-white/10 rounded-full px-3 py-1">{item}</span>
            ))}
          </div>
        </div>
      </header>

      {/* Features */}
      <main className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-5">
        <ScriptGenerator />
        <QuizGenerator />
        <ResponseGrader />
        <AvatarSpeak />
        <PolicyRewriter />

        <footer className="text-center text-xs text-muted-foreground pt-4 border-t border-border pb-8">
          TrainIQ — AI Corporate Training Platform — Built with Claude AI for the Colossyan Case Study
        </footer>
      </main>
    </div>
  );
}
