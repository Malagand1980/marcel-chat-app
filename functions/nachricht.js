// Baut aus einer neuen Chat-Nachricht den Text der Benachrichtigung.
const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

function kuerzen(text, max = 140) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

function benachrichtigung(m) {
  const title = (m && m.name) || "Neue Nachricht";
  let body;
  if (m && m.bild) body = "📷 Foto" + (m.text ? ": " + kuerzen(m.text, 120) : "");
  else if (m && m.audio) body = "🎤 Sprachnachricht" + (m.dauer ? " (" + mmss(m.dauer) + ")" : "");
  else body = kuerzen(m && m.text) || "Neue Nachricht";
  return { title, body };
}

module.exports = { benachrichtigung };
