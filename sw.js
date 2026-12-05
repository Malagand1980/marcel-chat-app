const VERSION = "chat-v4";
const DATEIEN = ["./", "index.html", "manifest.webmanifest", "icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const k = r.clone(); caches.open(VERSION).then(c => c.put(e.request, k)); return r; })
      .catch(() => caches.match(e.request))
  );
});

/* ---------- Push-Benachrichtigungen ----------
   Geschickt von der Cloud Function "neueNachricht" (functions/index.js) über Firebase Cloud Messaging. */
self.addEventListener("push", e => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || j.notification || j; } catch (err) {}
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(fenster => {
    // Ist der Chat gerade offen und im Vordergrund, sieht man die Nachricht ja schon.
    if (fenster.some(f => f.focused && f.visibilityState === "visible")) return;
    return self.registration.showNotification(d.title || "Neue Nachricht", {
      body: d.body || "",
      tag: d.tag || "chat",
      renotify: true,
      icon: "icon.svg",
      data: { url: d.url || self.registration.scope }
    });
  }));
});

// Tippen auf die Benachrichtigung öffnet den Chat (oder holt ein offenes Fenster nach vorn).
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(liste => {
    const w = liste.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});
