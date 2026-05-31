import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import axios from "axios";

const API = "http://localhost:8000";

// ── Utility ──────────────────────────────────────────────────
const ScoreBar = ({ score, max = 100, color = "#6366f1" }) => (
  <div style={{ background: "#1e293b", borderRadius: 8, height: 8, overflow: "hidden" }}>
    <div style={{
      width: `${(score / max) * 100}%`,
      height: "100%",
      background: color,
      borderRadius: 8,
      transition: "width 1s ease",
    }} />
  </div>
);

const Tag = ({ text, color = "#6366f1" }) => (
  <span style={{
    background: `${color}22`,
    color: color,
    border: `1px solid ${color}44`,
    borderRadius: 20,
    padding: "4px 12px",
    fontSize: 13,
    fontFamily: "monospace",
    display: "inline-block",
    margin: "3px",
  }}>{text}</span>
);

const Card = ({ title, children, accent = "#6366f1" }) => (
  <div style={{
    background: "#0f172a",
    border: `1px solid #1e293b`,
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    borderLeft: `3px solid ${accent}`,
  }}>
    <h3 style={{ color: accent, fontSize: 12, letterSpacing: "0.1em", marginBottom: 16, fontFamily: "monospace" }}>
      {title}
    </h3>
    {children}
  </div>
);

// ── Platform Score Card ───────────────────────────────────────
const PlatformCard = ({ platform, score, reason }) => {
  const colors = {
    Instagram: "#e1306c",
    Twitter: "#1da1f2",
    LinkedIn: "#0077b5",
    TikTok: "#69c9d0",
  };
  const color = colors[platform] || "#6366f1";
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{platform}</span>
        <span style={{ color, fontWeight: 700 }}>{score}/10</span>
      </div>
      <ScoreBar score={score} max={10} color={color} />
      <p style={{ color: "#64748b", fontSize: 12, marginTop: 6 }}>{reason}</p>
    </div>
  );
};

// ── Caption Card ──────────────────────────────────────────────
const CaptionCard = ({ type, text }) => {
  const [copied, setCopied] = useState(false);
  const icons = { professional: "💼", casual: "😊", witty: "😄" };
  const colors = { professional: "#6366f1", casual: "#10b981", witty: "#f59e0b" };

  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      background: "#1e293b",
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      border: `1px solid ${colors[type]}33`,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ color: colors[type], fontSize: 13, fontWeight: 600 }}>
          {icons[type]} {type.charAt(0).toUpperCase() + type.slice(1)}
        </span>
        <button onClick={copy} style={{
          background: copied ? "#10b981" : "#334155",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          padding: "4px 10px",
          fontSize: 11,
          cursor: "pointer",
        }}>
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>
      <p style={{ color: "#e2e8f0", fontSize: 14, lineHeight: 1.6, margin: 0 }}>{text}</p>
    </div>
  );
};

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [image, setImage]     = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const onDrop = useCallback((files) => {
    const file = files[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    maxFiles: 1,
  });

  const analyze = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", image);
      const { data } = await axios.post(`${API}/analyze`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(data);
    } catch (e) {
      setError(e.response?.data?.detail || "Analysis failed. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const sentimentColor = result?.sentiment === "positive" ? "#10b981"
    : result?.sentiment === "negative" ? "#ef4444" : "#f59e0b";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#020817",
      color: "#e2e8f0",
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Header */}
      <div style={{
        borderBottom: "1px solid #1e293b",
        padding: "20px 40px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: "#0a0f1e",
      }}>
        <span style={{ fontSize: 28 }}>📱</span>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#f8fafc" }}>
            Social Media Analyzer
          </h1>
          <p style={{ margin: 0, fontSize: 12, color: "#64748b", fontFamily: "monospace" }}>
            Powered by Groq Vision · LLaMA 3.2 11B
          </p>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {["Day 5", "Multimodal", "FastAPI + React"].map(tag => (
            <Tag key={tag} text={tag} color="#6366f1" />
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: result ? "1fr 1fr" : "1fr", gap: 24 }}>

          {/* Left — Upload */}
          <div>
            {/* Dropzone */}
            <div {...getRootProps()} style={{
              border: `2px dashed ${isDragActive ? "#6366f1" : "#334155"}`,
              borderRadius: 16,
              padding: 40,
              textAlign: "center",
              cursor: "pointer",
              background: isDragActive ? "#6366f111" : "#0f172a",
              transition: "all 0.2s",
              marginBottom: 16,
            }}>
              <input {...getInputProps()} />
              {preview ? (
                <img src={preview} alt="preview" style={{
                  maxWidth: "100%",
                  maxHeight: 350,
                  borderRadius: 12,
                  objectFit: "contain",
                }} />
              ) : (
                <>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>🖼️</div>
                  <p style={{ color: "#94a3b8", margin: 0, fontSize: 16 }}>
                    {isDragActive ? "Drop it here!" : "Drag & drop an image or click to upload"}
                  </p>
                  <p style={{ color: "#475569", fontSize: 12, marginTop: 8 }}>
                    JPG, PNG, WEBP up to 10MB
                  </p>
                </>
              )}
            </div>

            {/* Analyze button */}
            {image && (
              <button onClick={analyze} disabled={loading} style={{
                width: "100%",
                padding: "16px",
                background: loading ? "#334155" : "linear-gradient(135deg, #6366f1, #8b5cf6)",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s",
              }}>
                {loading ? "⏳ Analyzing with Groq Vision..." : "🔍 Analyze for Social Media"}
              </button>
            )}

            {error && (
              <div style={{
                background: "#ef444422",
                border: "1px solid #ef4444",
                borderRadius: 12,
                padding: 16,
                marginTop: 16,
                color: "#ef4444",
              }}>
                ❌ {error}
              </div>
            )}

            {/* Engagement score */}
            {result && (
              <Card title="📊 ENGAGEMENT PREDICTION" accent="#f59e0b" >
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
                  <div style={{
                    width: 80, height: 80,
                    borderRadius: "50%",
                    background: `conic-gradient(#f59e0b ${result.engagement_score}%, #1e293b 0)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <div style={{
                      width: 60, height: 60,
                      borderRadius: "50%",
                      background: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      fontWeight: 700,
                      color: "#f59e0b",
                    }}>
                      {result.engagement_score}
                    </div>
                  </div>
                  <div>
                    <p style={{ color: "#94a3b8", margin: "0 0 4px 0", fontSize: 12 }}>Predicted Score</p>
                    <ScoreBar score={result.engagement_score} color="#f59e0b" />
                    <p style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}>
                      ⏰ Best time: {result.best_time_to_post}
                    </p>
                  </div>
                </div>
                <ul style={{ color: "#94a3b8", fontSize: 13, paddingLeft: 20, margin: 0 }}>
                  {result.engagement_tips.map((tip, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{tip}</li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          {/* Right — Results */}
          {result && (
            <div style={{ overflowY: "auto", maxHeight: "90vh" }}>

              {/* Scene + Sentiment */}
              <Card title="🔍 IMAGE ANALYSIS" accent="#6366f1">
                <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
                  {result.scene_description}
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                  <Tag text={`Mood: ${result.mood}`} color="#8b5cf6" />
                  <Tag text={`Sentiment: ${result.sentiment}`} color={sentimentColor} />
                  <Tag text={`Score: ${result.sentiment_score > 0 ? "+" : ""}${result.sentiment_score}`} color={sentimentColor} />
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {result.emotions.map(e => <Tag key={e} text={e} color="#06b6d4" />)}
                </div>
                <div style={{ marginTop: 12 }}>
                  <p style={{ color: "#475569", fontSize: 11, marginBottom: 6, fontFamily: "monospace" }}>DOMINANT COLORS</p>
                  <div style={{ display: "flex", gap: 6 }}>
                    {result.dominant_colors.map(c => (
                      <Tag key={c} text={c} color="#94a3b8" />
                    ))}
                  </div>
                </div>
              </Card>

              {/* Captions */}
              <Card title="✍️ GENERATED CAPTIONS" accent="#10b981">
                {Object.entries(result.captions).map(([type, text]) => (
                  <CaptionCard key={type} type={type} text={text} />
                ))}
              </Card>

              {/* Hashtags */}
              <Card title="# HASHTAGS" accent="#f59e0b">
                <div style={{ marginBottom: 12 }}>
                  <p style={{ color: "#475569", fontSize: 11, fontFamily: "monospace", marginBottom: 8 }}>
                    RECOMMENDED TAGS
                  </p>
                  <div>
                    {result.hashtags.tags.map(tag => (
                      <Tag key={tag} text={tag} color="#f59e0b" />
                    ))}
                  </div>
                </div>
                <div>
                  <p style={{ color: "#475569", fontSize: 11, fontFamily: "monospace", marginBottom: 8 }}>
                    TRENDING NOW
                  </p>
                  <div>
                    {result.trending_hashtags.map(tag => (
                      <Tag key={tag} text={tag} color="#ef4444" />
                    ))}
                  </div>
                </div>
              </Card>

              {/* Platforms */}
              <Card title="📱 PLATFORM FIT" accent="#e1306c">
                {result.platforms
                  .sort((a, b) => b.score - a.score)
                  .map(p => (
                    <PlatformCard key={p.platform} {...p} />
                  ))}
              </Card>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}