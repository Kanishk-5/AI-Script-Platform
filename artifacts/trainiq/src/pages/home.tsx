import { useState, useRef } from "react";
import { Sparkles, BookOpen, ClipboardCheck, Mic, CheckCircle, XCircle, Loader2 } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

function getApiBase() {
  const base = BASE.replace(/\/$/, "");
  return `${base}/api/trainiq`;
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
          const data = JSON.parse(line.slice(6));
          if (data.done) {
            onDone();
          } else if (data.error) {
            onError(data.error);
          } else if (data.content) {
            onChunk(data.content);
          }
        } catch {
          // skip malformed
        }
      }
    }
  }
}

/* ========== FEATURE 1: Script Generator ========== */
function ScriptGenerator() {
  const [topic, setTopic] = useState("");
  const [script, setScript] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setScript("");
    setError("");
    setStreaming(true);

    try {
      await streamSSE(
        `${getApiBase()}/generate-script`,
        { topic },
        (chunk) => setScript((p) => p + chunk),
        () => setStreaming(false),
        (e) => { setError(e); setStreaming(false); },
      );
    } catch (e) {
      setError(String(e));
      setStreaming(false);
    }
  };

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Live Script Generator</h2>
          <p className="text-sm text-muted-foreground">Generate a 2-minute training script in real time</p>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          data-testid="input-script-topic"
          className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder='e.g. "Fire Safety", "Data Privacy"'
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          disabled={streaming}
        />
        <button
          data-testid="button-generate-script"
          onClick={handleGenerate}
          disabled={streaming || !topic.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {streaming ? "Generating…" : "Generate Script"}
        </button>
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</div>
      )}

      {(script || streaming) && (
        <div
          data-testid="output-script"
          className="min-h-[160px] rounded-xl bg-muted/50 border border-border p-4 text-sm text-foreground whitespace-pre-wrap leading-relaxed font-mono"
        >
          {script}
          {streaming && <span className="cursor-blink" />}
        </div>
      )}
    </div>
  );
}

/* ========== FEATURE 2: Quiz Generator ========== */
interface QuizQuestion {
  question: string;
  options: string[];
  answer: string;
}

function QuizGenerator() {
  const [transcript, setTranscript] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleGenerate = async () => {
    if (!transcript.trim()) return;
    setQuestions([]);
    setSelected({});
    setSubmitted(false);
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${getApiBase()}/generate-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await res.json() as { questions?: QuizQuestion[]; error?: string };
      if (data.error) throw new Error(data.error);
      setQuestions(data.questions ?? []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const score = questions.reduce((acc, q, i) => {
    return acc + (selected[i] === q.answer ? 1 : 0);
  }, 0);

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-chart-2/15 flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-chart-2" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Instant Quiz Generator</h2>
          <p className="text-sm text-muted-foreground">Paste a training transcript to create an interactive quiz</p>
        </div>
      </div>

      <textarea
        data-testid="input-transcript"
        className="w-full h-28 rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        placeholder="Paste your training video transcript here…"
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        disabled={loading}
      />

      <button
        data-testid="button-generate-quiz"
        onClick={handleGenerate}
        disabled={loading || !transcript.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-chart-2 text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity w-full"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
        {loading ? "Generating Quiz…" : "Generate Quiz"}
      </button>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</div>
      )}

      {questions.length > 0 && (
        <div className="flex flex-col gap-4">
          {questions.map((q, i) => (
            <div key={i} data-testid={`quiz-question-${i}`} className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-2">
              <p className="text-sm font-medium text-foreground">{i + 1}. {q.question}</p>
              <div className="flex flex-col gap-1.5">
                {q.options.map((opt) => {
                  const letter = opt.charAt(0);
                  const isSelected = selected[i] === letter;
                  const isCorrect = letter === q.answer;
                  let optClass = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm cursor-pointer border transition-colors ";

                  if (!submitted) {
                    optClass += isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted";
                  } else {
                    if (isCorrect) optClass += "border-chart-2 bg-chart-2/10 text-chart-2";
                    else if (isSelected) optClass += "border-destructive bg-destructive/10 text-destructive";
                    else optClass += "border-border bg-background text-muted-foreground";
                  }

                  return (
                    <label key={opt} className={optClass}>
                      <input
                        type="radio"
                        name={`q-${i}`}
                        value={letter}
                        checked={isSelected}
                        onChange={() => {
                          if (!submitted) setSelected((p) => ({ ...p, [i]: letter }));
                        }}
                        className="sr-only"
                      />
                      {submitted && isCorrect && <CheckCircle className="w-4 h-4 text-chart-2 flex-shrink-0" />}
                      {submitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />}
                      {opt}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          {!submitted ? (
            <button
              data-testid="button-submit-quiz"
              onClick={() => setSubmitted(true)}
              disabled={Object.keys(selected).length < questions.length}
              className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              Submit Quiz
            </button>
          ) : (
            <div data-testid="quiz-result" className="rounded-xl bg-primary/10 border border-primary/20 p-4 text-center">
              <p className="text-lg font-bold text-primary">{score}/{questions.length} Correct</p>
              <p className="text-sm text-muted-foreground mt-1">
                {score === questions.length ? "Perfect score!" : score >= questions.length / 2 ? "Good effort!" : "Keep studying!"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ========== FEATURE 3: NLP Response Grader ========== */
function ResponseGrader() {
  const DEFAULT_SCENARIO = "Your colleague is violating data privacy rules. What do you do?";
  const [scenario] = useState(DEFAULT_SCENARIO);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    score: number;
    grade: string;
    feedback: string;
    missing: string;
    suggestion: string;
  } | null>(null);

  const handleGrade = async () => {
    if (!answer.trim()) return;
    setResult(null);
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${getApiBase()}/grade-response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, answer }),
      });
      const data = await res.json() as typeof result & { error?: string };
      if (data?.error) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const gradeColors: Record<string, string> = {
    Excellent: "text-chart-2 bg-chart-2/10 border-chart-2/20",
    Good: "text-primary bg-primary/10 border-primary/20",
    Fair: "text-chart-3 bg-chart-3/10 border-chart-3/20",
    Poor: "text-destructive bg-destructive/10 border-destructive/20",
  };

  const scorePercent = result ? (result.score / 10) * 100 : 0;

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-chart-3/15 flex items-center justify-center">
          <ClipboardCheck className="w-5 h-5 text-chart-3" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Live NLP Response Grader</h2>
          <p className="text-sm text-muted-foreground">Get AI-powered feedback on your training answers</p>
        </div>
      </div>

      <div className="rounded-xl bg-accent/50 border border-accent-border p-4">
        <p className="text-xs font-semibold text-accent-foreground uppercase tracking-wider mb-1">Scenario</p>
        <p data-testid="text-scenario" className="text-sm text-foreground">{scenario}</p>
      </div>

      <textarea
        data-testid="input-answer"
        className="w-full h-28 rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        placeholder="Type your response here…"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={loading}
      />

      <button
        data-testid="button-grade-answer"
        onClick={handleGrade}
        disabled={loading || !answer.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-chart-3 text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity w-full"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
        {loading ? "Grading…" : "Grade My Answer"}
      </button>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</div>
      )}

      {result && (
        <div data-testid="grading-result" className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className={`text-sm font-semibold px-3 py-1 rounded-full border ${gradeColors[result.grade] ?? gradeColors["Fair"]}`}>
              {result.grade}
            </span>
            <span className="text-sm text-muted-foreground">{result.score}/10</span>
          </div>

          <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
            <div
              data-testid="score-bar"
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${scorePercent}%`,
                background: scorePercent >= 70
                  ? "hsl(var(--chart-2))"
                  : scorePercent >= 40
                  ? "hsl(var(--primary))"
                  : "hsl(var(--destructive))",
              }}
            />
          </div>

          <div className="grid gap-2">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Feedback</p>
              <p data-testid="text-feedback" className="text-sm text-foreground">{result.feedback}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Missing Points</p>
              <p data-testid="text-missing" className="text-sm text-foreground">{result.missing}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Suggestion</p>
              <p data-testid="text-suggestion" className="text-sm text-foreground">{result.suggestion}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========== FEATURE 4: Streaming Avatar Script ========== */
function AvatarSpeak() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState<"Professional" | "Empathetic" | "Energetic">("Professional");
  const [speech, setSpeech] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  const handleSpeak = async () => {
    if (!topic.trim()) return;
    setSpeech("");
    setError("");
    setStreaming(true);

    try {
      await streamSSE(
        `${getApiBase()}/avatar-speak`,
        { topic, tone },
        (chunk) => setSpeech((p) => p + chunk),
        () => setStreaming(false),
        (e) => { setError(e); setStreaming(false); },
      );
    } catch (e) {
      setError(String(e));
      setStreaming(false);
    }
  };

  const toneColors = {
    Professional: "bg-primary text-primary-foreground",
    Empathetic: "bg-chart-4 text-white",
    Energetic: "bg-chart-3 text-white",
  };

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-chart-4/15 flex items-center justify-center">
          <Mic className="w-5 h-5 text-chart-4" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Streaming Avatar Script</h2>
          <p className="text-sm text-muted-foreground">Your AI trainer speaks directly to new employees</p>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          data-testid="input-avatar-topic"
          className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Topic for the avatar to speak about…"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={streaming}
        />
        <select
          data-testid="select-tone"
          value={tone}
          onChange={(e) => setTone(e.target.value as typeof tone)}
          disabled={streaming}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="Professional">Professional</option>
          <option value="Empathetic">Empathetic</option>
          <option value="Energetic">Energetic</option>
        </select>
      </div>

      <button
        data-testid="button-avatar-speak"
        onClick={handleSpeak}
        disabled={streaming || !topic.trim()}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-chart-4 text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity w-full"
      >
        {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
        {streaming ? "Avatar is speaking…" : "Avatar Speak"}
      </button>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">{error}</div>
      )}

      {(speech || streaming) && (
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${toneColors[tone]}`}>
            AI
          </div>
          <div
            data-testid="avatar-speech-bubble"
            className="relative flex-1 rounded-2xl rounded-tl-none bg-muted/60 border border-border px-4 py-3 text-sm text-foreground leading-relaxed"
          >
            {speech}
            {streaming && <span className="cursor-blink" />}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========== MAIN PAGE ========== */
export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">TrainIQ</h1>
            <p className="text-xs text-muted-foreground">AI-Powered Corporate Training Platform</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
              Colossyan Case Study
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-6">
        <div className="text-center mb-2">
          <h2 className="text-2xl font-bold text-foreground">4 Real-Time AI Training Features</h2>
          <p className="text-muted-foreground mt-1 text-sm">Powered by Claude AI — generate scripts, quizzes, grade responses, and more</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ScriptGenerator />
          <QuizGenerator />
          <ResponseGrader />
          <AvatarSpeak />
        </div>

        <footer className="text-center text-xs text-muted-foreground pt-4 border-t border-border">
          TrainIQ &mdash; AI Corporate Training Platform &mdash; Built with Claude AI
        </footer>
      </main>
    </div>
  );
}
