// Pembersih untuk HP yang masih menyimpan aplikasi lama: buang cache lama lalu lepaskan diri. Halaman yang sedang
// terbuka sengaja tidak dimuat ulang dari sini, supaya isian yang sedang diketik dan pemindahan data ke alamat baru
// tidak terputus. Halaman penutupan sendiri yang mengalihkan ke alamat baru.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
  })());
});
