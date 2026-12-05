// Cloud Function: Sobald jemand eine Nachricht schreibt, bekommen die Geräte
// der anderen Chat-Teilnehmer eine Push-Benachrichtigung (Firebase Cloud Messaging).
//
// Daten in Firestore:
//   nachrichten/<id>  die Chat-Nachrichten (uid, name, text | bild | audio, zeit)
//   geraete/<id>      Geräte mit Push-Token (uid, token, ua, updated), legt die App an
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { benachrichtigung } = require("./nachricht");

initializeApp();

// Die Region muss zum Standort der Firestore-Datenbank passen.
// Beim Veröffentlichen setzt GitHub Actions hier die Variable FUNCTION_REGION ein.
const REGION = "__FUNCTION_REGION__".startsWith("__") ? "europe-west1" : "__FUNCTION_REGION__";
const APP_URL = "https://malagand1980.github.io/marcel-chat-app/";
// Token, die nicht mehr gültig sind (App gelöscht, Benachrichtigungen abgeschaltet ...)
const TOT = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]);

exports.neueNachricht = onDocumentCreated({
  document: "nachrichten/{id}",
  region: REGION,
  memory: "256MiB",
  timeoutSeconds: 60,
}, async event => {
  const m = event.data && event.data.data();
  if (!m) return;
  const db = getFirestore();
  const snap = await db.collection("geraete").get();
  const geraete = snap.docs
    .map(d => ({ ref: d.ref, ...d.data() }))
    .filter(g => typeof g.token === "string" && g.token && g.uid !== m.uid);
  if (!geraete.length) return;

  const { title, body } = benachrichtigung(m);
  const res = await getMessaging().sendEach(geraete.map(g => ({
    token: g.token,
    // Nur "data": Die App (sw.js) zeigt die Benachrichtigung selbst an.
    data: { title, body, tag: "chat", url: APP_URL },
    webpush: { headers: { Urgency: "high", TTL: String(24 * 3600) } },
  })));

  const tot = [];
  res.responses.forEach((r, i) => {
    if (r.success) return;
    const code = r.error && r.error.code;
    logger.warn("Senden fehlgeschlagen", { code, geraet: geraete[i].ref.id });
    if (TOT.has(code)) tot.push(geraete[i].ref);
  });
  await Promise.all(tot.map(ref => ref.delete().catch(() => {})));
  logger.info("Benachrichtigung verschickt", { nachricht: event.params.id, geraete: geraete.length, fehler: res.failureCount });
});
