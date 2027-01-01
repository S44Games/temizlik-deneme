'use strict';
/* Fotoğraf çekme ve kare kod okuma. Kamera açılamazsa telefonun kendi kamerası (dosya seçme) kullanılır. */
const Kamera = (() => {
  const kapat = a => a?.getTracks().forEach(t => t.stop());
  const ac = () => navigator.mediaDevices?.getUserMedia ? navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }) : Promise.reject(new Error('yok'));
  function kucult(kaynak, w, he, en = 1280, tur = 'image/jpeg') {
    const o = Math.min(1, en / Math.max(w, he)), c = document.createElement('canvas'); c.width = Math.round(w * o); c.height = Math.round(he * o);
    const x = c.getContext('2d'); if (tur === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(kaynak, 0, 0, c.width, c.height); return c.toDataURL(tur, .8);
  }
  async function dosyadan(dosya, en, tur) { const u = URL.createObjectURL(dosya); try { const r = new Image(); r.src = u; await r.decode(); return kucult(r, r.naturalWidth, r.naturalHeight, en, tur); } catch { throw new Hata('Bu resim açılamadı.'); } finally { URL.revokeObjectURL(u); } }
  const dosyaSec = (kamera, tur = 'image/*') => new Promise(coz => { const i = document.createElement('input'); i.type = 'file'; i.accept = tur; if (kamera) i.setAttribute('capture', 'environment'); i.hidden = true; document.body.append(i); i.onchange = () => { coz(i.files[0] || null); i.remove(); }; i.oncancel = () => { coz(null); i.remove(); }; i.click(); });

  /* cek({ istek, etiketler }) → { veri, etiket } ya da null */
  async function cek({ istek, etiketler, secili }) {
    let akis = null; try { akis = await ac(); } catch { /* izin yok ya da kamera yok */ }
    if (!akis) return pencere(h`<div class="ic2"><h2>Fotoğraf çek</h2>${istek && h`<p class="bas ymavi">${istek}</p>`}<div><div class="etk">Neresi?</div>${cipler('etiket', etiketler.map(x => [x, x]), secili, { tek: 1, ad: 'Neresi' })}</div><p class="alt b">İnsanları çekme.</p>${dug('Kamerayı aç', 'ac', { ic: 'cam' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { async ac(_, v) { const d = await dosyaSec(true); if (!d) return undefined; return { veri: await dosyadan(d), etiket: v.etiket || 'Fotoğraf' }; } });
    return new Promise(coz => {
      const k = document.createElement('dialog'); k.className = 'kam'; k.style.cssText = 'width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border-radius:0;padding:0';
      k.innerHTML = h`<video autoplay playsinline muted></video><div class="ust gerili"><button class="geri" data-e="kapat">${ic('carpi', 25)}Kapat</button><div class="basl"><h1 tabindex="-1">${istek || 'Fotoğraf çek'}</h1><small style="color:#fff">İnsanları çekme</small></div></div><div class="alts">${cipler('etiket', etiketler.map(x => [x, x]), secili, { tek: 1, ad: 'Neresi' })}<button class="cekd" data-e="bas" aria-label="Çek"></button></div>`.s;
      document.body.append(k); const v = k.querySelector('video'); v.srcObject = akis;
      k.kapat = r => { k.sonuc = r; k.close(); };
      k.eylem = { kapat: () => k.kapat(null), bas: (_, t) => { if (!v.videoWidth) throw new Hata('Kamera daha açılmadı, biraz bekle.'); return { veri: kucult(v, v.videoWidth, v.videoHeight), etiket: t.etiket || 'Fotoğraf' }; } };
      k.addEventListener('close', () => { haberiKurtar(k); kapat(akis); k.remove(); coz(k.sonuc || null); }); k.showModal();
    });
  }
  const okurVar = async () => { try { return 'BarcodeDetector' in self && !!navigator.mediaDevices?.getUserMedia && (await BarcodeDetector.getSupportedFormats()).includes('qr_code'); } catch { return false; } };
  /* video içinde kare kodu arar; bulunca bulundu(metin). Döner: bırakma işlevi. Kamera açılamazsa hata atar. */
  async function kodAra(video, bulundu) {
    const akis = await ac(), d = new BarcodeDetector({ formats: ['qr_code'] }); let sur = true, son = '', sonAn = 0; video.srcObject = akis;
    (async () => { while (sur) { try { if (video.readyState >= 2) for (const k of await d.detect(video)) if (k.rawValue && (k.rawValue !== son || Date.now() - sonAn > 4000)) { son = k.rawValue; sonAn = Date.now(); await bulundu(k.rawValue); break; } } catch (e) { if (e instanceof Hata) hataGoster(e); } await new Promise(r => setTimeout(r, 250)); } })();
    return () => { sur = false; kapat(akis); };
  }
  return { cek, dosyaSec, dosyadan, okurVar, kodAra };
})();
/* Okunan metinden kapı kodunu ayıklar */
const kapiKodu = m => { const e = /#kapi=([a-z0-9]{6,40})$/i.exec(m); return e ? e[1] : /^[a-z0-9]{12}$/.test(m) ? m : ''; };
