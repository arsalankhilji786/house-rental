const CACHE_NAME = "basjao-v1";
const PRECACHE = ["/", "/explore"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && event.request.url.startsWith(self.location.origin)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = {};
  }

  const title = typeof message.title === "string" ? message.title : "Basjao";
  const body = typeof message.body === "string" ? message.body : "You have a new update.";
  const url = typeof message.url === "string" ? message.url : "/dashboard";

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "/basjao-social-icon.jpg",
    badge: "/basjao-social-icon.jpg",
    data: { url },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requestedUrl = typeof event.notification.data?.url === "string"
    ? event.notification.data.url
    : "/dashboard";
  const target = new URL(requestedUrl, self.location.origin);
  if (target.origin !== self.location.origin) target.href = new URL("/dashboard", self.location.origin).href;

  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
    return existing ? existing.navigate(target.href).then(() => existing.focus()) : clients.openWindow(target.href);
  }));
});
