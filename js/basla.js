'use strict';
(async () => {
  try {
    if (!self.indexedDB) throw new Hata('Bu tarayıcı bilgileri saklayamıyor. Gizli pencerede açtıysan normal pencerede aç.');
    await Veri.baslat(); Veri.dinle(tazele); await ciz();
    setInterval(tazele, 20000); document.addEventListener('visibilitychange', tazele);
    const ag = () => { document.documentElement.classList.toggle('agyok', !navigator.onLine); tazele(); }; addEventListener('online', ag); addEventListener('offline', ag);
    navigator.storage?.persist?.().catch(() => { });
  } catch (e) { if (!(e instanceof Hata)) console.error(e); kok.innerHTML = h`<p class="bekle">${e instanceof Hata ? e.message : 'Uygulama açılamadı. Sayfayı yenile. Gizli pencerede açtıysan normal pencerede aç.'}</p>`.s; }
  // internetsiz çalışma
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) try {
    const vardi = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('sw.js');
    const sor2 = w => pencere(h`<div class="ic2"><h2>Yeni sürüm hazır</h2><p>Yazdıkların kaydolduysa şimdi yenile.</p>${dug('Yenile', 'y', { c: 'kisa' })}${dug('Sonra', 'kapat', { c: 'bos kisa' })}</div>`, { y: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); w.postMessage('gec'); } });
    if (r.waiting && vardi) sor2(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) sor2(w); }); });
  } catch (e) { console.warn('İnternetsiz çalışma kurulamadı', e.message); }
})();
