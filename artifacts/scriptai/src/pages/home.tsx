import { useState, useRef } from "react";

const API = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/scriptai`;

/* ─── Types ──────────────────────────────────────────────────────────────── */
type NavItem = "script" | "emotions" | "localize" | "review";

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

/* ─── Sidebar Nav ─────────────────────────────────────────────────────────── */
const NAV: { id: NavItem; icon: string; label: string; sub: string }[] = [
  { id: "script",   icon: "✦", label: "Script Generator", sub: "AI-powered script writing" },
  { id: "emotions", icon: "◈", label: "Emotion Tagger",   sub: "Analyze & annotate tone" },
  { id: "localize", icon: "⊕", label: "Localization",     sub: "Cultural adaptation" },
  { id: "review",   icon: "◉", label: "AI Review",        sub: "Quality scoring" },
];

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

/* ─── Script Generator ────────────────────────────────────────────────────── */
function ScriptGenerator() {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("General employees");
  const [tone, setTone] = useState("Professional");
  const [duration, setDuration] = useState("60s");
  const [language, setLanguage] = useState("English");
  const [script, setScript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const outputRef = useRef<HTMLDivElement>(null);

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
            <option>English</option>
            <option>Spanish</option>
            <option>French</option>
            <option>German</option>
            <option>Japanese</option>
            <option>Mandarin</option>
            <option>Portuguese</option>
          </select>
        </div>
      </div>

      <button
        className="sai-btn sai-btn-purple self-start"
        onClick={generate}
        disabled={loading || !topic.trim()}
      >
        {loading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generating…
          </>
        ) : (
          <><span>✦</span> Generate Script</>
        )}
      </button>

      {error && (
        <p className="text-sm text-rose-400">{error}</p>
      )}

      {script && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="sai-label">Generated script</label>
            <button
              className="sai-btn sai-btn-ghost text-xs px-3 py-1.5"
              onClick={() => navigator.clipboard.writeText(script)}
            >
              Copy
            </button>
          </div>
          <div ref={outputRef} className="sai-output">
            {script}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Emotion Tagger ──────────────────────────────────────────────────────── */
function EmotionTagger() {
  const [script, setScript] = useState("");
  const [emotions, setEmotions] = useState<EmotionEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const EMOTION_ICONS: Record<string, string> = {
    confident: "⬡",
    calm:      "○",
    excited:   "★",
    urgent:    "▲",
    neutral:   "—",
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
          placeholder="Paste your training script here to analyze emotional tone and pacing…"
          value={script}
          onChange={e => setScript(e.target.value)}
        />
      </div>

      <button
        className="sai-btn sai-btn-cyan self-start"
        onClick={analyze}
        disabled={loading || !script.trim()}
      >
        {loading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Analyzing…
          </>
        ) : (
          <><span>◈</span> Analyze Emotions</>
        )}
      </button>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {emotions.length > 0 && (
        <div className="flex flex-col gap-2">
          <label className="sai-label">{emotions.length} sentences analyzed</label>
          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
            {emotions.map((e, i) => (
              <div
                key={i}
                className="rounded-lg border border-[hsl(250_14%_13%)] bg-[hsl(250_18%_6%)] p-3 flex flex-col gap-2"
              >
                <div className="flex items-start gap-2">
                  <span className={`sai-badge sai-badge-${e.emotion} flex-shrink-0 mt-0.5`}>
                    {EMOTION_ICONS[e.emotion] ?? "○"} {e.emotion}
                  </span>
                  {e.pause && (
                    <span className="sai-badge sai-badge-neutral flex-shrink-0 mt-0.5">⏸ pause</span>
                  )}
                </div>
                <p className="text-sm text-foreground leading-relaxed">
                  {e.sentence.split(" ").map((word, wi) => (
                    <span key={wi}>
                      {e.emphasis?.includes(word) ? (
                        <strong className="text-[hsl(270_80%_72%)]">{word}</strong>
                      ) : word}{" "}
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

/* ─── Localization ────────────────────────────────────────────────────────── */
function LocalizationPanel() {
  const [script, setScript] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("Spanish");
  const [region, setRegion] = useState("Latin America");
  const [localized, setLocalized] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const regions = REGIONS[targetLanguage] ?? [];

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
          placeholder="Paste the English script you want to culturally adapt…"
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
              const r = REGIONS[e.target.value];
              setRegion(r?.[0] ?? "");
            }}
          >
            {Object.keys(REGIONS).map(l => <option key={l}>{l}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="sai-label">Region / Market</label>
          <select
            className="sai-select"
            value={region}
            onChange={e => setRegion(e.target.value)}
            disabled={regions.length === 0}
          >
            {regions.map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
      </div>

      <button
        className="sai-btn sai-btn-rose self-start"
        onClick={localize}
        disabled={loading || !script.trim()}
      >
        {loading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Adapting…
          </>
        ) : (
          <><span>⊕</span> Localize & Adapt</>
        )}
      </button>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {localized && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="sai-label">Adapted for {region} — {targetLanguage}</label>
            <button
              className="sai-btn sai-btn-ghost text-xs px-3 py-1.5"
              onClick={() => navigator.clipboard.writeText(localized)}
            >
              Copy
            </button>
          </div>
          <div className="sai-output">{localized}</div>
        </div>
      )}
    </div>
  );
}

/* ─── AI Review ───────────────────────────────────────────────────────────── */
function AIReview() {
  const [script, setScript] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      const data = await res.json();
      setResult(data);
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
          placeholder="Paste your script here to receive clarity, engagement, and readability scores with actionable feedback…"
          value={script}
          onChange={e => setScript(e.target.value)}
        />
      </div>

      <button
        className="sai-btn sai-btn-amber self-start"
        onClick={review}
        disabled={loading || !script.trim()}
      >
        {loading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Reviewing…
          </>
        ) : (
          <><span>◉</span> Review Script</>
        )}
      </button>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {result && (
        <div className="flex flex-col gap-4">
          <label className="sai-label">Quality scores</label>
          <div className="flex gap-6 flex-wrap">
            <ScoreRing score={result.clarity_score}     label="Clarity" />
            <ScoreRing score={result.engagement_score}  label="Engagement" />
            <ScoreRing score={result.readability_score} label="Readability" />
          </div>

          {result.suggestions?.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="sai-label">Suggestions</label>
              <ul className="flex flex-col gap-2">
                {result.suggestions.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-foreground/85 leading-relaxed"
                  >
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

/* ─── Avatar Preview (visual demo, no extra API) ──────────────────────────── */
function AvatarPreview({ activeFeature }: { activeFeature: NavItem }) {
  const AVATARS: Record<NavItem, { face: string; name: string; role: string; emotion: string }> = {
    script:   { face: "🧑‍💼", name: "Alex",    role: "Corporate Trainer",  emotion: "Professional" },
    emotions: { face: "🎭", name: "Maya",    role: "L&D Specialist",    emotion: "Expressive"    },
    localize: { face: "🌍", name: "Ravi",    role: "Global Enablement",  emotion: "Cultural"      },
    review:   { face: "🔬", name: "Dr. Lee", role: "Content Analyst",    emotion: "Analytical"    },
  };

  const av = AVATARS[activeFeature];

  return (
    <div
      className="rounded-2xl border flex flex-col overflow-hidden"
      style={{
        background: "hsl(250 16% 7%)",
        borderColor: "hsl(265 20% 14%)",
      }}
    >
      {/* Preview viewport */}
      <div className="sai-avatar-preview">
        {/* background grid */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(139,92,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,0.04) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* radial glow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(139,92,246,0.1) 0%, transparent 70%)",
          }}
        />
        <div className="sai-avatar-stage">
          <div
            className="sai-avatar-head"
            style={{ animation: "sai-pulse-glow 3s ease-in-out infinite" }}
          >
            {av.face}
          </div>
          <div className="sai-avatar-label">{av.emotion}</div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">{av.name}</p>
            <p className="text-xs text-muted-foreground">{av.role}</p>
          </div>
        </div>
      </div>

      {/* Info strip */}
      <div
        className="px-4 py-3 flex items-center justify-between border-t"
        style={{ borderColor: "hsl(265 15% 13%)" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full bg-emerald-500"
            style={{ boxShadow: "0 0 6px rgba(52,211,153,0.6)" }}
          />
          <span className="text-xs text-muted-foreground">Avatar ready</span>
        </div>
        <span className="sai-badge sai-badge-purple">Colossyan AI</span>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────────────────── */
export default function Home() {
  const [active, setActive] = useState<NavItem>("script");

  const PANELS: Record<NavItem, JSX.Element> = {
    script:   <ScriptGenerator />,
    emotions: <EmotionTagger />,
    localize: <LocalizationPanel />,
    review:   <AIReview />,
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "hsl(250 18% 5%)" }}
    >
      {/* ── Sidebar ── */}
      <aside
        className="w-64 flex-shrink-0 flex flex-col border-r"
        style={{
          background: "hsl(250 20% 4%)",
          borderColor: "hsl(250 15% 11%)",
        }}
      >
        {/* Logo */}
        <div
          className="px-5 py-5 border-b"
          style={{ borderColor: "hsl(250 15% 11%)" }}
        >
          <div className="flex items-center gap-2.5 mb-0.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold"
              style={{
                background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(265 70% 48%))",
                boxShadow: "0 2px 10px rgba(139,92,246,0.4)",
              }}
            >
              S
            </div>
            <span className="font-bold text-sm text-foreground tracking-tight">ScriptAI</span>
          </div>
          <p
            className="text-xs pl-9"
            style={{ color: "hsl(240 12% 42%)" }}
          >
            by Colossyan
          </p>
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
                <span
                  className="text-xs leading-tight"
                  style={{ color: "hsl(240 12% 42%)" }}
                >
                  {item.sub}
                </span>
              </div>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div
          className="px-4 py-4 border-t"
          style={{ borderColor: "hsl(250 15% 11%)" }}
        >
          <div
            className="rounded-xl p-3 text-xs"
            style={{
              background: "rgba(139,92,246,0.08)",
              border: "1px solid rgba(139,92,246,0.15)",
            }}
          >
            <p className="font-semibold text-[hsl(270,80%,72%)] mb-1">AI-Powered</p>
            <p style={{ color: "hsl(240 12% 50%)", lineHeight: 1.5 }}>
              Powered by Claude AI via Colossyan's training intelligence platform.
            </p>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header
          className="px-8 py-4 border-b flex items-center justify-between flex-shrink-0"
          style={{
            background: "hsl(250 18% 5%)",
            borderColor: "hsl(250 15% 11%)",
          }}
        >
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {NAV.find(n => n.id === active)?.label}
            </h1>
            <p className="text-xs text-muted-foreground">
              {NAV.find(n => n.id === active)?.sub}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="sai-badge sai-badge-purple"
              style={{ fontSize: "0.68rem" }}
            >
              Claude AI
            </span>
          </div>
        </header>

        {/* Content area: left = feature panel, right = avatar */}
        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">
            {/* Feature panel */}
            <div>{PANELS[active]}</div>

            {/* Avatar sidebar */}
            <div className="flex flex-col gap-4">
              <AvatarPreview activeFeature={active} />

              {/* Quick stats */}
              <div className="sai-card gap-3">
                <p className="sai-label">Platform stats</p>
                {[
                  { label: "Scripts generated",  value: "12.4k", color: "hsl(270 80% 70%)" },
                  { label: "Languages supported", value: "23",    color: "hsl(196 80% 60%)" },
                  { label: "Avg. quality score",  value: "87%",   color: "hsl(142 70% 55%)" },
                ].map(stat => (
                  <div key={stat.label} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                    <span className="text-sm font-semibold" style={{ color: stat.color }}>
                      {stat.value}
                    </span>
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
