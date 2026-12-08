// Alamat lama Takar Pangan sudah ditutup. Service worker ini menggantikan yang lama: menghapus simpanan halaman lama,
// melepas dirinya, lalu memuat ulang tab yang terbuka supaya halaman penutupan (yang mengarahkan ke alamat baru) tampil.
// Harga yang belum terkirim (localStorage) tidak disentuh; halaman penutupan yang memindahkannya ke alamat baru.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
  })());
});
