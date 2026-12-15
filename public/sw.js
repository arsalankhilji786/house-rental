self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = {};
  }

  const title = typeof message.title === "string" ? message.title : "House Rentals";
  const body = typeof message.body === "string" ? message.body : "You have a new update.";
  const url = typeof message.url === "string" ? message.url : "/dashboard";

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "/icon.svg",
    badge: "/icon.svg",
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
