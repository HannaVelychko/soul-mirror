"use client";
import { useState, useRef, useEffect, useCallback } from "react";

const STORAGE_KEY = "soul-mirror-entries";
const INSIGHT_KEY = "soul-mirror-monthly-insight";
const REMINDER_KEY = "soul-mirror-reminder";

// ── Warm peach/beige palette ──────────────────────────────────────────────────
const BG_BASE = "#FBF3EC";
const BG_CARD = "#FFFFFF";
const TEXT_MAIN = "#4A3B33";
const TEXT_MUTED = "#A8968A";
const TEXT_FAINT = "#C9BBAF";
const BORDER = "#E8D9CC";
const ACCENT = "#E08A5B";

const EMOTIONS = {
  joy:         { ru: "радость",       color: "#E8A33D" },
  gratitude:   { ru: "благодарность", color: "#8FAE7A" },
  love:        { ru: "любовь",        color: "#E2879D" },
  peace:       { ru: "покой",         color: "#7FB3BE" },
  anxiety:     { ru: "тревога",       color: "#A68BC2" },
  sadness:     { ru: "грусть",        color: "#6E93B8" },
  anger:       { ru: "злость",        color: "#D46A4A" },
  loneliness:  { ru: "одиночество",   color: "#8489A8" },
  confusion:   { ru: "растерянность", color: "#B89968" },
  hope:        { ru: "надежда",       color: "#6FAE87" },
  numbness:    { ru: "онемение",      color: "#A39B94" },
  grief:       { ru: "горе",          color: "#6E7C99" },
  excitement:  { ru: "возбуждение",   color: "#E0913D" },
  frustration: { ru: "раздражение",   color: "#C77A56" },
  tenderness:  { ru: "нежность",      color: "#E2A0B4" },
  shame:       { ru: "стыд",          color: "#8D7695" },
  pride:       { ru: "гордость",      color: "#C99A2E" },
  wonder:      { ru: "удивление",     color: "#69A4B8" },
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
function loadInsight() {
  try {
    const raw = localStorage.getItem(INSIGHT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveInsight(data) {
  try { localStorage.setItem(INSIGHT_KEY, JSON.stringify(data)); } catch {}
}
function loadReminder() {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    return raw ? JSON.parse(raw) : { enabled: false, time: "20:00", lastShown: null };
  } catch { return { enabled: false, time: "20:00", lastShown: null }; }
}
function saveReminder(data) {
  try { localStorage.setItem(REMINDER_KEY, JSON.stringify(data)); } catch {}
}

function EmotionTag({ emotion }) {
  const cfg = EMOTIONS[emotion];
  if (!cfg) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px 3px 7px", borderRadius: 20,
      background: cfg.color + "18", border: `1px solid ${cfg.color}40`,
      fontSize: 12, color: cfg.color, fontWeight: 600,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color }} />
      {cfg.ru}
    </span>
  );
}

function Dots({ color }) {
  return (
    <div style={{ display: "flex", gap: 5, padding: "4px 0" }}>
      <style>{`@keyframes dp{0%,80%,100%{opacity:.2;transform:scale(.75)}40%{opacity:1;transform:scale(1)}}`}</style>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: "50%", background: color || ACCENT,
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
  const accent = top ? EMOTIONS[top]?.color : TEXT_FAINT;
  return (
    <div onClick={() => setOpen((o) => !o)} className="no-print" style={{
      cursor: "pointer", borderRadius: 16, marginBottom: 8, overflow: "hidden",
      border: `1px solid ${open ? accent + "50" : BORDER}`,
      background: open ? accent + "0d" : BG_CARD,
      boxShadow: open ? "0 2px 12px rgba(74,59,51,0.06)" : "0 1px 4px rgba(74,59,51,0.03)",
      transition: "all .25s",
    }}>
      <div style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
          <p style={{
            margin: 0, fontSize: 13.5, color: TEXT_MAIN, lineHeight: 1.55,
            display: "-webkit-box", WebkitBoxOrient: "vertical",
            WebkitLineClamp: open ? "unset" : 2, overflow: "hidden",
          }}>{entry.userText}</p>
          <span style={{ fontSize: 11, color: TEXT_MUTED, whiteSpace: "nowrap", paddingTop: 2 }}>{label} {time}</span>
        </div>
        {entry.emotions?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
            {entry.emotions.map((e) => <EmotionTag key={e} emotion={e} />)}
          </div>
        )}
      </div>
      {open && (
        <div style={{ borderTop: `1px solid ${accent}30`, padding: "12px 14px", background: accent + "08" }}>
          {entry.aiText
            ? <p style={{ margin: 0, fontSize: 13.5, color: "#7A5C4A", lineHeight: 1.75, fontStyle: "italic", whiteSpace: "pre-wrap" }}>{entry.aiText}</p>
            : entry.error
            ? <p style={{ margin: 0, fontSize: 13, color: "#C0503A" }}>⚠️ {entry.error}</p>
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
      <p style={{ fontSize: 11, color: TEXT_MUTED, margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>Неделя</p>
      <div style={{ display: "flex", gap: 5, alignItems: "flex-end", height: 64 }}>
        {bars.map(({ name, count, color }) => (
          <div key={name} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <div style={{
              width: "100%", borderRadius: 5, transition: "all .5s",
              height: count ? Math.max(8, (count / max) * 52) : 5,
              background: color || "#EDE0D5",
              boxShadow: color ? `0 2px 6px ${color}40` : "none",
            }} />
            <span style={{ fontSize: 10, color: TEXT_MUTED }}>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Week vs Last Week comparison ─────────────────────────────────────────────
function WeekComparison({ entries }) {
  const now = Date.now();
  const DAY = 86400000;
  const thisWeek = entries.filter((e) => now - e.ts < 7 * DAY);
  const lastWeek = entries.filter((e) => now - e.ts >= 7 * DAY && now - e.ts < 14 * DAY);

  const topThis = getTopEmotion(thisWeek);
  const topLast = getTopEmotion(lastWeek);
  const countDiff = thisWeek.length - lastWeek.length;

  if (thisWeek.length === 0 && lastWeek.length === 0) return null;

  return (
    <div style={{ background: BG_CARD, borderRadius: 16, padding: "16px 18px", marginBottom: 18, border: `1px solid ${BORDER}` }}>
      <p style={{ fontSize: 11, color: TEXT_MUTED, margin: "0 0 12px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>
        Эта неделя vs прошлая
      </p>
      <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, color: TEXT_FAINT }}>Прошлая</p>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 600, color: TEXT_MAIN }}>{lastWeek.length}</p>
          {topLast && <div style={{ marginTop: 4 }}><EmotionTag emotion={topLast} /></div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 18, color: TEXT_FAINT }}>→</div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: "0 0 4px", fontSize: 11, color: TEXT_FAINT }}>Сейчас</p>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 600, color: ACCENT }}>{thisWeek.length}</p>
          {topThis && <div style={{ marginTop: 4 }}><EmotionTag emotion={topThis} /></div>}
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 13, color: "#7A5C4A", lineHeight: 1.6 }}>
        {countDiff > 0 && `Ты писал на ${countDiff} записей больше, чем на прошлой неделе — больше внимания к себе.`}
        {countDiff < 0 && `На ${Math.abs(countDiff)} записей меньше, чем неделю назад.`}
        {countDiff === 0 && thisWeek.length > 0 && "Такая же частота записей, как на прошлой неделе."}
        {topThis && topLast && topThis !== topLast && (
          <> Фон сменился с <strong style={{ color: EMOTIONS[topLast]?.color }}>{EMOTIONS[topLast]?.ru}</strong> на <strong style={{ color: EMOTIONS[topThis]?.color }}>{EMOTIONS[topThis]?.ru}</strong>.</>
        )}
        {topThis && topLast && topThis === topLast && (
          <> Эмоциональный фон стабилен — по-прежнему <strong style={{ color: EMOTIONS[topThis]?.color }}>{EMOTIONS[topThis]?.ru}</strong>.</>
        )}
      </p>
    </div>
  );
}

// ── Monthly AI Insight ────────────────────────────────────────────────────────
function MonthlyInsight({ entries }) {
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setInsight(loadInsight());
  }, []);

  const currentMonth = new Date().toISOString().slice(0, 7); // "2026-07"
  const isFresh = insight?.month === currentMonth;

  const monthEntries = entries.filter((e) => now_minus_days(e.ts, 30));
  function now_minus_days(ts, days) { return Date.now() - ts < days * 86400000; }

  const generate = useCallback(async () => {
    if (monthEntries.length < 3) {
      setError("Нужно минимум 3 записи за последние 30 дней для анализа.");
      return;
    }
    setLoading(true);
    setError(null);

    const entriesText = [...monthEntries].reverse().map((e) => {
      const d = new Date(e.ts).toLocaleDateString("ru-RU");
      const emo = e.emotions?.map((em) => EMOTIONS[em]?.ru).join(", ") || "не определено";
      return `[${d}] Эмоции: ${emo}\nЗапись: ${e.userText}`;
    }).join("\n\n");

    try {
      const res = await fetch("/api/monthly-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entriesText }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        const newInsight = { month: currentMonth, text: data.text, generatedAt: Date.now() };
        setInsight(newInsight);
        saveInsight(newInsight);
      }
    } catch (e) {
      setError("Не удалось получить инсайт. Попробуй ещё раз.");
    }
    setLoading(false);
  }, [monthEntries, currentMonth]);

  return (
    <div style={{ background: BG_CARD, borderRadius: 16, padding: "16px 18px", marginBottom: 18, border: `1px solid ${BORDER}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <p style={{ fontSize: 11, color: TEXT_MUTED, margin: 0, textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>
          Инсайт месяца
        </p>
        {isFresh && <span style={{ fontSize: 10, color: TEXT_FAINT }}>обновлено {new Date(insight.generatedAt).toLocaleDateString("ru-RU")}</span>}
      </div>

      {isFresh ? (
        <>
          <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "#7A5C4A", lineHeight: 1.7 }}>{insight.text}</p>
          <button onClick={generate} disabled={loading} style={{
            background: "transparent", border: `1px solid ${BORDER}`, borderRadius: 10,
            padding: "6px 14px", fontSize: 12, color: TEXT_MUTED, cursor: loading ? "default" : "pointer",
          }}>
            {loading ? "Обновляю..." : "🔄 Обновить инсайт"}
          </button>
        </>
      ) : (
        <>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: TEXT_MUTED, lineHeight: 1.6 }}>
            Раз в месяц Soul Mirror анализирует все твои записи и находит более глубокие паттерны — то, что не видно в отдельных днях.
          </p>
          {error && <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "#C0503A" }}>{error}</p>}
          <button onClick={generate} disabled={loading} style={{
            background: loading ? "#EDE0D5" : `linear-gradient(135deg, ${ACCENT}, #D46A4A)`,
            border: "none", borderRadius: 10, padding: "8px 18px",
            fontSize: 13, fontWeight: 500, color: loading ? TEXT_FAINT : "#fff",
            cursor: loading ? "default" : "pointer",
          }}>
            {loading ? "Анализирую месяц..." : "✨ Получить инсайт месяца"}
          </button>
        </>
      )}
    </div>
  );
}

// ── PDF Export via native print ──────────────────────────────────────────────
function PrintableReport({ entries }) {
  const monthEntries = entries.filter((e) => Date.now() - e.ts < 30 * 86400000);
  const sorted = [...monthEntries].reverse();
  const dateRange = sorted.length
    ? `${new Date(sorted[0].ts).toLocaleDateString("ru-RU")} — ${new Date(sorted[sorted.length - 1].ts).toLocaleDateString("ru-RU")}`
    : "";

  return (
    <div id="print-report" style={{ display: "none" }}>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-report, #print-report * { visibility: visible; }
          #print-report {
            display: block !important;
            position: absolute; left: 0; top: 0; width: 100%;
            font-family: 'Georgia', serif; color: #4A3B33; padding: 20px;
          }
          .no-print { display: none !important; }
        }
      `}</style>
      <div style={{ textAlign: "center", marginBottom: 30, borderBottom: "2px solid #E8D9CC", paddingBottom: 16 }}>
        <h1 style={{ fontSize: 24, margin: "0 0 4px" }}>🪞 Soul Mirror</h1>
        <p style={{ fontSize: 13, color: "#A8968A", margin: 0 }}>Отчёт об эмоциональном дневнике</p>
        <p style={{ fontSize: 12, color: "#A8968A", margin: "4px 0 0" }}>{dateRange}</p>
      </div>
      {sorted.map((e) => (
        <div key={e.id} style={{ marginBottom: 24, pageBreakInside: "avoid" }}>
          <p style={{ fontSize: 11, color: "#A8968A", margin: "0 0 4px", fontWeight: "bold" }}>
            {new Date(e.ts).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}
            {" · "}
            {e.emotions?.map((em) => EMOTIONS[em]?.ru).join(", ")}
          </p>
          <p style={{ fontSize: 13, lineHeight: 1.6, margin: "0 0 8px" }}>{e.userText}</p>
          {e.aiText && (
            <p style={{ fontSize: 12.5, lineHeight: 1.6, margin: 0, fontStyle: "italic", color: "#7A5C4A", paddingLeft: 12, borderLeft: "2px solid #E8D9CC" }}>
              {e.aiText}
            </p>
          )}
        </div>
      ))}
      {sorted.length === 0 && <p>Нет записей за последние 30 дней.</p>}
    </div>
  );
}

function InsightsTab({ entries, onExport }) {
  const all = entries.flatMap((e) => e.emotions || []);
  const freq = all.reduce((a, e) => { a[e] = (a[e] || 0) + 1; return a; }, {});
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div>
      <WeekComparison entries={entries} />
      <MonthlyInsight entries={entries} />

      <button onClick={onExport} className="no-print" style={{
        width: "100%", background: BG_CARD, border: `1px solid ${BORDER}`, borderRadius: 14,
        padding: "12px 16px", fontSize: 13.5, fontWeight: 500, color: TEXT_MAIN,
        cursor: "pointer", marginBottom: 20, display: "flex", alignItems: "center",
        justifyContent: "center", gap: 8,
      }}>
        📄 Экспортировать отчёт (PDF)
      </button>

      {sorted.length > 0 ? (
        <>
          <WeekBar entries={entries} />
          <p style={{ fontSize: 11, color: TEXT_MUTED, margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>Паттерны</p>
          {sorted.map(([emotion, count]) => {
            const cfg = EMOTIONS[emotion];
            const pct = Math.round((count / all.length) * 100);
            return (
              <div key={emotion} style={{ background: BG_CARD, borderRadius: 12, padding: "11px 14px", marginBottom: 7, border: `1px solid ${BORDER}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7, alignItems: "center" }}>
                  <EmotionTag emotion={emotion} />
                  <span style={{ fontSize: 12, color: TEXT_MUTED }}>{count}× · {pct}%</span>
                </div>
                <div style={{ height: 4, background: "#F0E4D8", borderRadius: 2 }}>
                  <div style={{ height: "100%", width: `${pct}%`, borderRadius: 2, background: cfg?.color, transition: "width .7s" }} />
                </div>
              </div>
            );
          })}
        </>
      ) : (
        <div style={{ textAlign: "center", padding: "40px 20px" }}>
          <p style={{ margin: 0, fontSize: 14, color: TEXT_MUTED, lineHeight: 1.7 }}>Паттерны появятся<br />после нескольких записей.</p>
        </div>
      )}
    </div>
  );
}

// ── Reminder Settings Modal ──────────────────────────────────────────────────
function ReminderModal({ onClose }) {
  const [reminder, setReminder] = useState({ enabled: false, time: "20:00" });
  const [status, setStatus] = useState("");

  useEffect(() => {
    setReminder(loadReminder());
  }, []);

  const enable = useCallback(async () => {
    if (!("Notification" in window)) {
      setStatus("Уведомления не поддерживаются в этом браузере.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      setStatus("Нужно разрешить уведомления в настройках браузера.");
      return;
    }
    const updated = { ...reminder, enabled: true, lastShown: null };
    setReminder(updated);
    saveReminder(updated);
    setStatus("Готово! Напоминание включено.");
  }, [reminder]);

  const disable = useCallback(() => {
    const updated = { ...reminder, enabled: false };
    setReminder(updated);
    saveReminder(updated);
    setStatus("Напоминания выключены.");
  }, [reminder]);

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(74,59,51,0.35)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20,
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: BG_CARD, borderRadius: 20, padding: 24, maxWidth: 380, width: "100%",
        boxShadow: "0 20px 60px rgba(74,59,51,0.2)",
      }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 17, color: TEXT_MAIN }}>🔔 Вечернее напоминание</h3>
        <p style={{ margin: "0 0 16px", fontSize: 13, color: TEXT_MUTED, lineHeight: 1.6 }}>
          Soul Mirror мягко напомнит написать пару строк о дне.
        </p>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: TEXT_MUTED, display: "block", marginBottom: 6 }}>Время напоминания</label>
          <input
            type="time"
            value={reminder.time}
            onChange={(e) => {
              const updated = { ...reminder, time: e.target.value };
              setReminder(updated);
              saveReminder(updated);
            }}
            style={{
              width: "100%", padding: "8px 12px", borderRadius: 10, border: `1px solid ${BORDER}`,
              fontSize: 14, color: TEXT_MAIN, background: BG_BASE, boxSizing: "border-box",
            }}
          />
        </div>

        {status && <p style={{ fontSize: 12.5, color: ACCENT, marginBottom: 12 }}>{status}</p>}

        <p style={{ fontSize: 11.5, color: TEXT_FAINT, lineHeight: 1.6, marginBottom: 16 }}>
          ⚠️ Работает пока приложение открыто в фоне на телефоне. Для уведомлений при полностью закрытом приложении нужна дополнительная настройка — спроси меня об этом отдельно.
        </p>

        <div style={{ display: "flex", gap: 8 }}>
          {reminder.enabled ? (
            <button onClick={disable} style={{
              flex: 1, background: "#EDE0D5", border: "none", borderRadius: 10,
              padding: "10px 0", fontSize: 13.5, fontWeight: 500, color: TEXT_MAIN, cursor: "pointer",
            }}>Выключить</button>
          ) : (
            <button onClick={enable} style={{
              flex: 1, background: `linear-gradient(135deg, ${ACCENT}, #D46A4A)`, border: "none", borderRadius: 10,
              padding: "10px 0", fontSize: 13.5, fontWeight: 500, color: "#fff", cursor: "pointer",
            }}>Включить</button>
          )}
          <button onClick={onClose} style={{
            flex: 1, background: "transparent", border: `1px solid ${BORDER}`, borderRadius: 10,
            padding: "10px 0", fontSize: 13.5, color: TEXT_MUTED, cursor: "pointer",
          }}>Закрыть</button>
        </div>
      </div>
    </div>
  );
}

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
        background: listening ? "#D46A4A" : "#F0E0D2",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 18, transition: "all .2s", flexShrink: 0,
        boxShadow: listening ? "0 0 0 4px #D46A4A30" : "none",
        animation: listening ? "pulse-ring 1.5s ease-in-out infinite" : "none",
      }}
    >
      {listening ? "⏹" : "🎙"}
      <style>{`@keyframes pulse-ring{0%,100%{box-shadow:0 0 0 4px #D46A4A30}50%{box-shadow:0 0 0 8px #D46A4A15}}`}</style>
    </button>
  );
}

export default function SoulMirror() {
  const [entries, setEntries] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("journal");
  const [latestId, setLatestId] = useState(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const taRef = useRef(null);

  useEffect(() => {
    setEntries(loadEntries());
  }, []);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  // Reminder check loop — best-effort, works while app open in background
  useEffect(() => {
    const interval = setInterval(() => {
      const r = loadReminder();
      if (!r.enabled) return;
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const [h, m] = r.time.split(":").map(Number);
      const isTime = now.getHours() === h && now.getMinutes() === m;
      if (isTime && r.lastShown !== today) {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Soul Mirror 🪞", { body: "Как прошёл твой день? Пара строк — и станет легче." });
        }
        saveReminder({ ...r, lastShown: today });
      }
    }, 30000);
    return () => clearInterval(interval);
  }, []);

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

  const handleExport = useCallback(() => {
    window.print();
  }, []);

  const topEmotion = getTopEmotion(entries);
  const topColor = topEmotion ? EMOTIONS[topEmotion]?.color : ACCENT;

  return (
    <div style={{
      fontFamily: "'Inter', system-ui, sans-serif", minHeight: "100vh", color: TEXT_MAIN,
      background: `radial-gradient(ellipse at 25% 10%, ${topColor}12 0%, transparent 55%),
                   radial-gradient(ellipse at 80% 90%, ${topColor}0a 0%, transparent 50%), ${BG_BASE}`,
      transition: "background 2s",
    }}>
      <PrintableReport entries={entries} />

      <div className="no-print" style={{ maxWidth: 540, margin: "0 auto", padding: "28px 16px 120px" }}>

        <div style={{ textAlign: "center", marginBottom: 26, position: "relative" }}>
          <button onClick={() => setShowReminderModal(true)} style={{
            position: "absolute", right: 0, top: 0, background: "none", border: "none",
            fontSize: 20, cursor: "pointer", padding: 6, opacity: 0.6,
          }}>⚙️</button>
          <div style={{ fontSize: 40, marginBottom: 6 }}>🪞</div>
          <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 600, letterSpacing: -0.4, color: TEXT_MAIN }}>Soul Mirror</h1>
          <p style={{ margin: 0, fontSize: 13, color: TEXT_MUTED }}>Твоё внутреннее пространство</p>
        </div>

        <div style={{ display: "flex", gap: 3, marginBottom: 20, background: "#F0E2D4", borderRadius: 13, padding: 3 }}>
          {[["journal", "Дневник"], ["insights", "Паттерны"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{
              flex: 1, padding: "8px 0", border: "none", borderRadius: 10,
              cursor: "pointer", fontSize: 13.5, fontWeight: 500, transition: "all .2s",
              background: tab === id ? BG_CARD : "transparent",
              color: tab === id ? TEXT_MAIN : TEXT_MUTED,
              boxShadow: tab === id ? "0 1px 4px rgba(74,59,51,0.08)" : "none",
            }}>{label}</button>
          ))}
        </div>

        {tab === "journal" && (
          <>
            <div style={{ background: BG_CARD, border: `1px solid ${BORDER}`, borderRadius: 20, padding: "14px 16px", marginBottom: 18, boxShadow: "0 2px 10px rgba(74,59,51,0.04)" }}>
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                placeholder="Что сейчас происходит внутри?.."
                style={{
                  width: "100%", minHeight: 80, maxHeight: 200, background: "transparent",
                  border: "none", resize: "none", outline: "none", color: TEXT_MAIN,
                  fontSize: 15, lineHeight: 1.65, fontFamily: "inherit", boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 8 }}>
                <VoiceButton onResult={handleVoiceResult} disabled={loading} />
                <span style={{ fontSize: 11, color: TEXT_FAINT, flex: 1 }}>⌘ Enter</span>
                <button onClick={submit} disabled={!input.trim() || loading} style={{
                  padding: "8px 20px", borderRadius: 12, border: "none",
                  fontSize: 13.5, fontWeight: 500,
                  cursor: !input.trim() || loading ? "default" : "pointer",
                  opacity: !input.trim() && !loading ? 0.4 : 1,
                  background: !input.trim() || loading ? "#EDE0D5" : `linear-gradient(135deg, ${ACCENT}, #D46A4A)`,
                  color: !input.trim() || loading ? TEXT_FAINT : "#fff",
                  transition: "all .3s",
                }}>
                  {loading ? "Слушаю..." : "Отразить →"}
                </button>
              </div>
            </div>

            {loading && (
              <div style={{ background: topColor + "10", border: `1px solid ${topColor}30`, borderRadius: 16, padding: "14px 16px", marginBottom: 14 }}>
                <Dots color={topColor} />
              </div>
            )}

            {entries.length > 0 ? (
              <>
                <p style={{ fontSize: 11, color: TEXT_FAINT, margin: "0 0 10px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 600 }}>
                  Записи · {entries.length}
                </p>
                {entries.map((e) => <EntryCard key={e.id} entry={e} defaultOpen={e.id === latestId} />)}
              </>
            ) : !loading && (
              <div style={{ textAlign: "center", padding: "48px 20px" }}>
                <div style={{ fontSize: 32, marginBottom: 14, opacity: 0.4 }}>✦</div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: TEXT_MUTED }}>
                  Начни с любой мысли.<br />Не нужно быть точным — только честным.
                </p>
              </div>
            )}
          </>
        )}

        {tab === "insights" && <InsightsTab entries={entries} onExport={handleExport} />}
      </div>

      {showReminderModal && <ReminderModal onClose={() => setShowReminderModal(false)} />}
    </div>
  );
}
