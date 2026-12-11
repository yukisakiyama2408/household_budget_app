self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function receiveCsv(request) {
  const target = new URL("/transactions/import", self.location.origin);
  let result = "invalid";
  try {
    const form = await request.formData();
    const files = form.getAll("csv");
    const file = files[0];
    if (files.length === 1 && file instanceof File && /\.csv$/i.test(file.name) && file.size > 0) {
      result = "too-large";
      if (file.size <= 2 * 1024 * 1024) {
        const cache = await caches.open("shared-csv-v1");
        const entries = await cache.keys();
        const expiresBefore = Date.now() - 10 * 60 * 1000;
        await Promise.all(entries.map((entry) => {
          const timestamp = Number(new URL(entry.url).searchParams.get("shared")?.split("-")[0]);
          return timestamp < expiresBefore ? cache.delete(entry) : undefined;
        }));
        result = `${Date.now()}-${crypto.randomUUID()}`;
        const key = new URL(target);
        key.searchParams.set("shared", result);
        await cache.put(key, new Response(file));
      }
    }
  } catch {
    result = "unavailable";
  }
  target.searchParams.set("shared", result);
  return Response.redirect(target, 303);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "POST" || request.mode !== "navigate" ||
      url.origin !== self.location.origin || url.pathname !== "/transactions/import/share" ||
      request.headers.get("Sec-Fetch-Site") === "cross-site") return;

  event.respondWith(receiveCsv(request));
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon.png",
      badge: "/icon.png",
      data: data.url ? { url: data.url } : undefined,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const existing = list.find((c) => c.url.includes(url) && "focus" in c);
      if (existing) return existing.focus();
      return clients.openWindow(url);
    })
  );
});
