// Emovra Volunteers service worker: shows new-ticket alerts sent by the server,
// even when the site isn't open. Nothing is cached.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "Emovra Volunteers", body: "A student is waiting." };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    /* plain text push: keep the default */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/favicon.png",
      badge: "/favicon.png",
      tag: data.tag || "emovra-ticket",
      renotify: true,
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) if ("focus" in w) return w.focus();
      return self.clients.openWindow ? self.clients.openWindow(url) : undefined;
    })
  );
});
