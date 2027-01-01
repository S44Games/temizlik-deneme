// İnternetsiz çalışma. Dosyalardan biri değişince SURUM da değişmeli, yoksa telefon eskisini gösterir.
const SURUM = 'temizlik-deneme-9';
const DOSYA = ['./', 'index.html', 'uygulama.css', 'manifest.webmanifest',
  'js/ortak.js', 'js/simge.js', 'js/karekod.js', 'js/ornek.js', 'js/veri.js', 'js/arayuz.js', 'js/kamera.js',
  'js/giris.js', 'js/calisan.js', 'js/sahip.js', 'js/yonetim.js', 'js/kayit.js', 'js/uyelik.js', 'js/ekip.js', 'js/para.js', 'js/yardim.js', 'js/basla.js', 'yazi/rubik.woff2',
  'simge/simge-180.png', 'simge/simge-192.png', 'simge/simge-512.png'];

self.addEventListener('install', o => o.waitUntil(
  caches.open(SURUM).then(k => k.addAll(DOSYA.map(d => new Request(d, { cache: 'reload' }))))));

self.addEventListener('activate', o => o.waitUntil((async () => {
  for (const ad of await caches.keys()) if (ad.startsWith('temizlik-deneme-') && ad !== SURUM) await caches.delete(ad);
  await self.clients.claim();
})()));

self.addEventListener('message', o => { if (o.data === 'gec') self.skipWaiting(); });

self.addEventListener('fetch', o => {
  const u = new URL(o.request.url);
  if (o.request.method !== 'GET' || u.origin !== location.origin) return;
  o.respondWith((async () => {
    const k = await caches.open(SURUM);
    const var_ = await k.match(o.request, { ignoreSearch: true }) || (o.request.mode === 'navigate' && await k.match('index.html'));
    return var_ || fetch(o.request);
  })());
});
