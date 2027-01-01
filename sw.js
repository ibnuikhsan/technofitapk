// Membuat aplikasi bisa diinstal dan tetap terbuka saat internet mati.
// Yang disimpan hanya tampilan. Stok, harga, pesanan, dan berkas pribadi selalu diambil langsung dari database.
const SIMPANAN = 'technofit-3';
const TAMPILAN = ['./', 'konfig.js', 'manifest.webmanifest', 'css/style.css', 'font/jakarta.woff2', 'img/ikon.svg',
  'js/app.js', 'js/inti.js', 'js/toko.js', 'js/dasbor.js', 'js/laporan.js', 'js/gerak.js', 'js/tema.js', 'js/tema-awal.js', 'js/supabase.js'];

self.addEventListener('install', ev => ev.waitUntil(
  caches.open(SIMPANAN).then(c => c.addAll(TAMPILAN.map(a => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', ev => ev.waitUntil(
  caches.keys().then(nama => Promise.all(nama.filter(n => n.startsWith('technofit-') && n !== SIMPANAN).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', ev => {
  const { request } = ev;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const simpan = async jawab => { if (jawab.ok) await (await caches.open(SIMPANAN)).put(request.mode === 'navigate' ? './' : request, jawab); };
  // Gambar dan font jarang berubah: pakai simpanan dulu. Selebihnya: ambil yang terbaru dulu, simpanan hanya cadangan.
  const tetap = /\/(img|font)\//.test(request.url);
  ev.respondWith((async () => {
    const ada = await caches.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
    if (tetap && ada) return ada;
    try {
      const jawab = await fetch(request.mode === 'navigate' ? request : new Request(request, { cache: 'no-cache' }));
      ev.waitUntil(simpan(jawab.clone()));
      return jawab;
    } catch (x) { if (ada) return ada; throw x; }
  })());
});
