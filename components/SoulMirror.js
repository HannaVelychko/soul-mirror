"use client";
import { useState, useRef, useEffect, useCallback } from "react";

const STORAGE_KEY = "soul-mirror-entries";

const EMOTIONS = {
  joy:         { ru: "радость",       color: "#F5C842" },
  gratitude:   { ru: "благодарность", color: "#A8D5A2" },
  love:        { ru: "любовь",        color: "#F4A0B5" },
  peace:       { ru: "покой",         color: "#9DD5E0" },
  anxiety:     { ru: "тревога",       color: "#C4A4D4" },
  sadness:     { ru: "грусть",        color: "#6B9BC4" },
  anger:       { ru: "злость",        color: "#E07050" },
  loneliness:  { ru: "одиночество",   color: "#8890B8" },
  confusion:   { ru: "растерянность", color: "#C0B080" },
  hope:        { ru: "надежда",       color: "#80C8A0" },
  numbness:    { ru: "онемение",      color: "#909090" },
  grief:       { ru: "горе",          color: "#7080A0" },
  excitement:  { ru: "возбуждение",   color: "#F0A040" },
  frustration: { ru: "раздражение",   color: "#D08060" },
  tenderness:  { ru: "нежность",      color: "#F0C0D0" },
  shame:       { ru: "стыд",          color: "#9080A0" },
  pride:       { ru: "гордость",      color: "#D4AF37" },
  wonder:      { ru: "удивление",     color: "#80C0D4" },
};

function parseResponse(raw) {
  if (!raw) return { text: "", emotions: [] };
  const lines = raw.trim().split("\n");
  let emotions = [];
  let endIdx = lines.length;
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i].trim();
    if (l.startsWith("TAGS:")) {
      emotions = l.replace("TAGS:", "").split(",")
        .map((s) => s.trim().toLowerCase()).filter((e) => EMOTIONS[e]);
      endIdx = i;
      break;
    }
  }
  return { text: lines.slice(0, endIdx).join("\n").trim(), emotions };
}

function getTopEmotion(entries) {
  const all = entries.flatMap((e) => e.emotions || []);
  if (!all.length) return null;
  const freq = {};
  all.forEach((e) => { freq[e] = (freq[e] || 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0];
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveEntries(entries) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch {}
}

function EmotionTag({ emotion }) {
  const cfg = EMOTIONS[emotion];
  if (!cfg) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px 3px 7px", borderRadius: 20,
      background: cfg.color + "22", border: `1px solid ${cfg.color}44`,
      fontSize: 12, color: cfg.color, fontWeight: 500,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color }} />
      {cfg.ru}
    </span>
  );
}

function Dots({ color }) {
  return (
    <div style={{ display: "flex", gap: 5, padding: "4px 0" }}>
      <style>{`@keyframes dp{0%,80%,100%{opacity:.15;transform:scale(.75)}40%{opacity:1;transform:scale(1)}}`}</style>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: "50%", background: color || "#9B7FD4",
          animation: `dp 1.4s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  );
}

function EntryCard({ entry, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const d = new Date(entry.ts);
  const label = d.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const top = entry.emotions?.[0];
  const accent = top ? EMOTIONS[top]?.color : "#555";
  return (
    <div onClick={() => setOpen((o) => !o)} style={{
      cursor: "pointer", borderRadius: 16, marginBottom: 8, overflow: "hidden",
      border: `1px solid ${open ? accent + "44" : "#ffffff0d"}`,
      background: open ? accent + "0a" : "#ffffff06", transition: "all .25s",
    }}>
      <div style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
          <p style={{
            margin: 0, fontSize: 13.5, color: "#ccc", lineHeight: 1.55,
            display: "-webkit-box", WebkitBoxOrient: "vertical",
            WebkitLineClamp: open ? "unset" : 2, overflow: "hidden",
          }}>{entry.userText}</p>
          <span style={{ fontSize: 11, color: "#555", whiteSpace: "nowrap", paddingTop: 2 }}>{label} {time}</span>
        </div>
        {entry.emotions?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
            {entry.emotions.map((e) => <EmotionTag key={e} emotion={e} />)}
          </div>
        )}
      </div>
      {open && (
        <div style={{ borderTop: `1px solid ${accent}22`, padding: "12px 14px", background: accent + "08" }}>
          {entry.aiText
            ? <p style={{ margin: 0, fontSize: 13.5, color: "#b0a0d0", lineHeight: 1.75, fontStyle: "italic", whiteSpace: "pre-wrap" }}>{entry.aiText}</p>
            : entry.error
            ? <p style={{ margin: 0, fontSize: 13, color: "#E07050" }}>⚠️ {entry.error}</p>
            : null}
        </div>
      )}
    </div>
  );
}

function WeekBar({ entries }) {
  const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const now = Date.now();
  const bars = DAYS.map((name, i) => {
    const m = entries.filter((e) => (new Date(e.ts).getDay() + 6) % 7 === i && now - e.ts < 7 * 86400000);
    const top = getTopEmotion(m);
    return { name, count: m.length, color: top ? EMOTIONS[top]?.color : null };
  });
  const max = Math.max(...bars.map((b) => b.count), 1);
  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{ fontSize: 11, color: "#555", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>Неделя</p>
      <div style={{ display: "flex", gap: 5, alignItems: "flex-end", height: 64 }}>
        {bars.map(({ name, count, color }) => (
          <div key={name} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <div style={{
              width: "100%", borderRadius: 5, transition: "all .5s",
              height: count ? Math.max(8, (count / max) * 52) : 5,
              background: color || "#1e1e2a",
              boxShadow: color ? `0 0 8px ${color}60` : "none",
            }} />
            <span style={{ fontSize: 10, color: "#555" }}>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function InsightsTab({ entries }) {
  const all = entries.flatMap((e) => e.emotions || []);
  const freq = all.reduce((a, e) => { a[e] = (a[e] || 0) + 1; return a; }, {});
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!sorted.length) return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <p style={{ margin: 0, fontSize: 14, color: "#555", lineHeight: 1.7 }}>Паттерны появятся<br />после нескольких записей.</p>
    </div>
  );
  return (
    <div>
      <WeekBar entries={entries} />
      <p style={{ fontSize: 11, color: "#555", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>Паттерны</p>
      {sorted.map(([emotion, count]) => {
        const cfg = EMOTIONS[emotion];
        const pct = Math.round((count / all.length) * 100);
        return (
          <div key={emotion} style={{ background: "#ffffff06", borderRadius: 12, padding: "11px 14px", marginBottom: 7 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7, alignItems: "center" }}>
              <EmotionTag emotion={emotion} />
              <span style={{ fontSize: 12, color: "#555" }}>{count}× · {pct}%</span>
            </div>
            <div style={{ height: 4, background: "#ffffff08", borderRadius: 2 }}>
              <div style={{ height: "100%", width: `${pct}%`, borderRadius: 2, background: cfg?.color, transition: "width .7s" }} />
            </div>
          </div>
        );
      })}
      <div style={{ marginTop: 16, background: "#ffffff06", borderRadius: 14, padding: "14px 16px", borderLeft: `2px solid ${EMOTIONS[sorted[0][0]]?.color}` }}>
        <p style={{ margin: 0, fontSize: 13.5, color: "#a090c0", lineHeight: 1.65 }}>
          Чаще всего ты переживаешь{" "}
          <strong style={{ color: EMOTIONS[sorted[0][0]]?.color }}>{EMOTIONS[sorted[0][0]]?.ru}</strong>
          {sorted[1] && <> и <strong style={{ color: EMOTIONS[sorted[1][0]]?.color }}>{EMOTIONS[sorted[1][0]]?.ru}</strong></>}.
        </p>
      </div>
    </div>
  );
}

// ── Voice Button ─────────────────────────────────────────────────────────────
function VoiceButton({ onResult, disabled }) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const toggle = useCallback(() => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Голосовой ввод не поддерживается в этом браузере. Используй Chrome или Safari.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "ru-RU";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      onResult(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  }, [listening, onResult]);

  return (
    <button
      onClick={toggle}
      disabled={disabled}
      title={listening ? "Остановить запись" : "Голосовой ввод"}
      style={{
        width: 40, height: 40, borderRadius: "50%", border: "none",
        cursor: disabled ? "default" : "pointer",
        background: listening ? "#E07050" : "#ffffff10",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 18, transition: "all .2s", flexShrink: 0,
        boxShadow: listening ? "0 0 0 4px #E0705040" : "none",
        animation: listening ? "pulse-ring 1.5s ease-in-out infinite" : "none",
      }}
    >
      {listening ? "⏹" : "🎙"}
      <style>{`@keyframes pulse-ring{0%,100%{box-shadow:0 0 0 4px #E0705040}50%{box-shadow:0 0 0 8px #E0705020}}`}</style>
    </button>
  );
}

// ── MAIN ─────────────────────────────────────────────────────────────────────
export default function SoulMirror() {
  const [entries, setEntries] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("journal");
  const [latestId, setLatestId] = useState(null);
  const taRef = useRef(null);

  // Load from localStorage on mount
  useEffect(() => {
    setEntries(loadEntries());
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setLoading(true);

    const currentEntries = loadEntries();
    const history = [...currentEntries].reverse().slice(0, 6).flatMap((e) => [
      { role: "user", content: e.userText },
      { role: "assistant", content: e.rawAI || e.aiText || "..." },
    ]);

    const id = Date.now();
    let newEntry = { id, ts: id, userText: text, aiText: "", rawAI: "", emotions: [], error: null };

    try {
      const res = await fetch("/api/mirror", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, { role: "user", content: text }] }),
      });
      const data = await res.json();
      if (data.error) {
        newEntry.error = data.error;
      } else {
        const { text: aiText, emotions } = parseResponse(data.text);
        newEntry = { ...newEntry, aiText, rawAI: data.text, emotions };
      }
    } catch (e) {
      newEntry.error = "Нет соединения";
    }

    const updated = [newEntry, ...currentEntries];
    setEntries(updated);
    saveEntries(updated);
    setLatestId(id);
    setLoading(false);
  }, [input, loading]);

  const onKey = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); submit(); }
  };

  const handleVoiceResult = useCallback((text) => {
    setInput((prev) => prev ? prev + " " + text : text);
  }, []);

  const topEmotion = getTopEmotion(entries);
  const topColor = topEmotion ? EMOTIONS[topEmotion]?.color : "#7060A0";

  return (
    <div style={{
      fontFamily: "'Inter', system-ui, sans-serif", minHeight: "100vh", color: "#e0dcea",
      background: `radial-gradient(ellipse at 25% 15%, ${topColor}18 0%, transparent 55%),
                   radial-gradient(ellipse at 75% 85%, ${topColor}0c 0%, transparent 50%), #0c0c14`,
      transition: "background 2s",
    }}>
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "28px 16px 120px" }}>

        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <div style={{ fontSize: 40, marginBottom: 6 }}>🪞</div>
          <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 600, letterSpacing: -0.4, color: "#eee" }}>Soul Mirror</h1>
          <p style={{ margin: 0, fontSize: 13, color: "#555" }}>Твоё внутреннее пространство</p>
        </div>

        <div style={{ display: "flex", gap: 3, marginBottom: 20, background: "#ffffff07", borderRadius: 13, padding: 3 }}>
          {[["journal", "Дневник"], ["insights", "Паттерны"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{
              flex: 1, padding: "8px 0", border: "none", borderRadius: 10,
              cursor: "pointer", fontSize: 13.5, fontWeight: 500, transition: "all .2s",
              background: tab === id ? "#ffffff14" : "transparent",
              color: tab === id ? "#ddd" : "#555",
            }}>{label}</button>
          ))}
        </div>

        {tab === "journal" && (
          <>
            <div style={{ background: "#ffffff09", border: "1px solid #ffffff10", borderRadius: 20, padding: "14px 16px", marginBottom: 18 }}>
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder="Что сейчас происходит внутри?.."
                style={{
                  width: "100%", minHeight: 80, maxHeight: 200, background: "transparent",
                  border: "none", resize: "none", outline: "none", color: "#e0dcea",
                  fontSize: 15, lineHeight: 1.65, fontFamily: "inherit", boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 8 }}>
                <VoiceButton onResult={handleVoiceResult} disabled={loading} />
                <span style={{ fontSize: 11, color: "#333", flex: 1 }}>⌘ Enter</span>
                <button onClick={submit} disabled={!input.trim() || loading} style={{
                  padding: "8px 20px", borderRadius: 12, border: "none",
                  fontSize: 13.5, fontWeight: 500,
                  cursor: !input.trim() || loading ? "default" : "pointer",
                  opacity: !input.trim() && !loading ? 0.35 : 1,
                  background: !input.trim() || loading ? "#1e1e2e" : `linear-gradient(135deg, ${topColor}, #5070C8)`,
                  color: !input.trim() || loading ? "#555" : "#fff",
                  transition: "all .3s",
                }}>
                  {loading ? "Слушаю..." : "Отразить →"}
                </button>
              </div>
            </div>

            {loading && (
              <div style={{ background: topColor + "0d", border: `1px solid ${topColor}22`, borderRadius: 16, padding: "14px 16px", marginBottom: 14 }}>
                <Dots color={topColor} />
              </div>
            )}

            {entries.length > 0 ? (
              <>
                <p style={{ fontSize: 11, color: "#444", margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>
                  Записи · {entries.length}
                </p>
                {entries.map((e) => <EntryCard key={e.id} entry={e} defaultOpen={e.id === latestId} />)}
              </>
            ) : !loading && (
              <div style={{ textAlign: "center", padding: "48px 20px" }}>
                <div style={{ fontSize: 32, marginBottom: 14, opacity: 0.3 }}>✦</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: "#555" }}>
                  Начни с любой мысли.<br />Не нужно быть точным — только честным.
                </p>
              </div>
            )}
          </>
        )}

        {tab === "insights" && <InsightsTab entries={entries} />}
      </div>
    </div>
  );
}
