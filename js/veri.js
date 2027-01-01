'use strict';
/* VERİ KATMANI
   Sayfalar yalnız Veri.* işlevlerini çağırır; hepsi async. Gerçek sunucu gelince YALNIZ bu dosya değişir.
   Sunucu gibi davranır: her çağrıda kimin girdiğine bakar, kayıtları onun firmasına ve rolüne göre süzer,
   çalışana para bilgisi ve başka çalışanın işini hiç vermez. Hata() mesajı kullanıcıya gösterilir. */
const Veri = (() => {
  const AD = 'temizlik-deneme', KIRACI = ['kullanicilar', 'siteler', 'isler', 'fotolar', 'alacaklar', 'tahsilatlar', 'eksikler', 'bildirimler', 'destek', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik'];
  const DEPO = ['ayar', 'firmalar', 'paketler', 'oturumlar', ...KIRACI];
  const GEC_DK = 15; // bu kadar dakika geçince "gecikti"

  /* ---------- depo ---------- */
  let vt;
  const soz = r => new Promise((c, k) => { r.onsuccess = () => c(r.result); r.onerror = () => k(r.error); });
  function ac() {
    return vt ||= new Promise((c, k) => {
      const r = indexedDB.open(AD, 2); // 1 → 2: kayıt bölümü; eski depolar ve içindekiler yerinde kalır
      r.onupgradeneeded = () => { for (const d of DEPO) if (!r.result.objectStoreNames.contains(d)) { const s = r.result.createObjectStore(d, { keyPath: 'id' }); if (KIRACI.includes(d)) s.createIndex('firma', 'firmaId'); if (d === 'isler') s.createIndex('tarih', ['firmaId', 'tarih']); if (d === 'fotolar') s.createIndex('is', 'isId'); } };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); vt = null; }; c(r.result); };
      r.onerror = () => k(r.error);
    }).catch(e => { vt = null; throw e; });
  }
  /* KESİN KURAL: bu depolardan hiçbir rol hiçbir kaydı silemez. Yanlış kayıt işaretlenir, değişen belgenin eskisi durur.
     Tek istisna giriş ekranındaki "Deneme verisini sıfırla". */
  const KALICI = ['firmalar', 'siteler', 'kullanicilar', 'alacaklar', 'tahsilatlar', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik'];
  async function islem(depolar, kip, f, kur) {
    const isaretle = kip === 'readwrite' && !kur && depolar.some(d => KALICI.includes(d)); let isaretli = false; if (isaretle && !depolar.includes('ayar')) depolar = [...depolar, 'ayar'];
    const t = (await ac()).transaction(depolar, kip), s = d => t.objectStore(d);
    const bitti = new Promise((c, k) => { t.oncomplete = c; t.onabort = () => k(t.error?.name === 'QuotaExceededError' ? new Hata('Cihazda yer kalmadı. Biraz yer aç, tekrar dene.') : t.error || new Error('Kayıt tamamlanmadı')); });
    bitti.catch(() => { });
    const a = {
      al: (d, id) => soz(s(d).get(id)), hepsi: d => soz(s(d).getAll()), firma: (d, f2) => soz(s(d).index('firma').getAll(f2)),
      async koy(d, v) {
        // kişinin yazdığı kayıtla aynı işlemde işaretlenir: uygulama o an kapansa bile ertesi gün örnek veri bunun üstüne kurulmaz
        if (isaretle && !isaretli && KALICI.includes(d) && d !== 'firmalar' && d !== 'kullanicilar' && !(d === 'alacaklar' && v.tur !== 'elle' && !v.gecmis)) { isaretli = true; const o = await soz(s('ayar').get('ornek')); if (o && !o.degisti) await soz(s('ayar').put({ ...o, degisti: true })); }
        return soz(s(d).put(v));
      },
      sil: (d, id) => { if (KALICI.includes(d)) throw new Hata('Bu kayıt silinemez.'); return soz(s(d).delete(id)); }, bosalt: d => { if (!kur) throw new Hata('Kayıtlar silinemez.'); return soz(s(d).clear()); },
      tarih: (f2, a1, a2) => soz(s('isler').index('tarih').getAll(IDBKeyRange.bound([f2, a1], [f2, a2]))), foto: id => soz(s('fotolar').index('is').getAll(id)),
      async yoksa(d, v) { if (await a.al(d, v.id)) return false; await a.koy(d, v); return true; }
    };
    let r; try { r = await f(a); } catch (e) { try { t.abort(); } catch { /* bitmiş */ } throw e; }
    await bitti; return r;
  }
  const oku = (depolar, f) => islem(depolar, 'readonly', f), yaz = (depolar, f, kur) => islem(depolar, 'readwrite', f, kur); // kur: örnek veriyi kuran ya da geçiren işlem

  /* ---------- haberleşme (aynı cihazdaki öbür sekmeler) ---------- */
  const kanal = 'BroadcastChannel' in self ? new BroadcastChannel('temizlik-deneme') : null;
  let dinleyen = () => { };
  if (kanal) kanal.onmessage = () => { planHazir.clear(); dinleyen(); };
  const haber = () => { planHazir.clear(); kanal?.postMessage(1); };
  async function degisti() { await yaz(['ayar'], async a => { const o = await a.al('ayar', 'ornek'); if (o && !o.degisti) await a.koy('ayar', { ...o, degisti: true }); }); haber(); }

  /* ---------- şifre ---------- */
  const TUR = 310000, b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), coz64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function pbkdf2(metin, tuz, tur) {
    if (!self.crypto?.subtle) throw new Hata('Şifre için güvenli (https) adres gerekir.');
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(metin.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: tur }, k, 256));
  }
  async function ozetle(metin) { const tuz = crypto.getRandomValues(new Uint8Array(16)); return { tuz: b64(tuz), tur: TUR, ozet: await pbkdf2(metin, tuz, TUR) }; }
  async function uyar(metin, o) { const c = await pbkdf2(metin, coz64(o.tuz), o.tur); let f = 0; for (let i = 0; i < c.length; i++) f |= c.charCodeAt(i) ^ o.ozet.charCodeAt(i); return f === 0; }

  /* ---------- oturum ---------- */
  const dep = k => { try { const d = k ? localStorage : sessionStorage; d.getItem('x'); return d; } catch { return { getItem: () => null, setItem() { }, removeItem() { } }; } };
  let oturum = null;
  const idDuz = id => String(id).trim().replace(/[\s./_–—]+/g, '-').replace(/^-|-$/g, '');
  const KAPALI_KISI = 'Girişin kapalı. Şirket sahibiyle görüş.', KAPALI_FIRMA = 'Firmanın girişi kapalı. Yönetimle görüş.';
  function acikMi(k, f) { if (k.rol !== 'yonetim' && (!f || f.durum !== 'acik')) throw new OturumHatasi(KAPALI_FIRMA); if (k.durum !== 'acik') throw new OturumHatasi(KAPALI_KISI); }
  async function yetki(...roller) {
    if (!oturum) throw new OturumHatasi('');
    const [o, k, f] = await oku(['oturumlar', 'kullanicilar', 'firmalar'], async a => { const o2 = await a.al('oturumlar', oturum), k2 = o2 && await a.al('kullanicilar', o2.kim); return [o2, k2, k2 && await a.al('firmalar', k2.firmaId)]; });
    if (!o || !k || o.surum !== k.surum) throw new OturumHatasi('Yeniden giriş yapman gerekiyor.');
    acikMi(k, f);
    if (roller.length && !roller.includes(k.rol)) throw new Hata('Bu sayfa sana açık değil.');
    return { k, f, F: k.firmaId };
  }
  async function oturumAc(k, hatirla) {
    oturum = jeton(24);
    await yaz(['oturumlar', 'kullanicilar'], async a => { await a.koy('oturumlar', { id: oturum, kim: k.id, surum: k.surum, an: Date.now() }); const g = await a.al('kullanicilar', k.id); g.hatali = 0; g.kilit = 0; await a.koy('kullanicilar', g); });
    dep(0).setItem('oturum', oturum); if (hatirla) dep(1).setItem('oturum', oturum); else dep(1).removeItem('oturum');
    return k.rol;
  }
  async function kimlik(id) { return oku(['kullanicilar', 'firmalar'], async a => { const k = await a.al('kullanicilar', idDuz(id)); return [k, k && await a.al('firmalar', k.firmaId)]; }); }
  async function yanlis(k) { await yaz(['kullanicilar'], async a => { const g = await a.al('kullanicilar', k.id); g.hatali++; if (g.hatali >= 5) { g.hatali = 0; g.kilit = Date.now() + 6e4; } await a.koy('kullanicilar', g); }); }
  const kilitli = k => { if (k.kilit > Date.now()) throw new Hata('Çok kez yanlış yazıldı. Bir dakika sonra dene.'); };
  const sifreUygun = s => { if (String(s).length < 6) throw new Hata('Şifre en az 6 harf ya da sayı olsun.'); };
  async function kodBak(id, kod) {
    const [k, f] = await kimlik(id);
    if (!k) { await ozetle(kod); throw new Hata('ID ya da kod yanlış.'); }
    kilitli(k);
    if (!k.tekKod || !await uyar(rakam(kod), k.tekKod)) { await yanlis(k); throw new Hata('ID ya da kod yanlış.'); }
    acikMi(k, f); return k;
  }
  async function yeniKod(a, k, o) { k.sifre = null; k.tekKod = o; k.surum++; k.hatali = 0; k.kilit = 0; await a.koy('kullanicilar', k); }

  /* ---------- görünüm ---------- */
  const siteBlok = (s, blokId) => { const b = s?.bloklar.find(x => x.id === blokId) || s?.eskiBloklar?.find(x => x.id === blokId); return { siteAd: s?.ad || 'Silinmiş yer', blokAd: b?.ad || '' }; };
  const gecMi = i => i.durum === 'bekliyor' && (i.tarih < bugun() || (i.tarih === bugun() && dkOku(i.saat) + GEC_DK < simdiDk()));
  const bugunluk = i => i.tarih === bugun() || (i.tarih < bugun() && (i.durum === 'tekrar' || i.durum === 'suruyor'));
  function gorunum(i, S, K, sahip) {
    const s = S.get(i.siteId), { siteAd, blokAd } = siteBlok(s, i.blokId), k = K?.get(i.calisanId);
    const g = { id: i.id, siteId: i.siteId, blokId: i.blokId, tarih: i.tarih, saat: i.saat, durum: i.durum, calisanId: i.calisanId, calisanAd: k?.ad || '', yapilacak: i.yapilacak, giris: i.giris, cikis: i.cikis, fotoIstek: i.fotoIstek, eksikler: i.eksikler, not: i.not, onay: i.onay, tekrarNot: i.tekrarNot, tekrarGiris: i.tekrarGiris || 0, ekAd: i.ekAd, yeni: i.yeni, siteAd, blokAd, gec: gecMi(i) };
    g.ad = siteAd + (blokAd ? `, ${blokAd}` : ''); const ks = kisalt(siteAd); g.kisa = ks + (blokAd ? ` ${blokAd.replace(/ Blok$/, '')}` : '');
    if (sahip) Object.assign(g, { calisanTel: k?.telefon || '', ucret: i.ucret, alacakta: i.alacakta, kaynak: i.kaynak });
    return g;
  }
  const esle = l => new Map(l.map(x => [x.id, x]));
  const sirala = l => l.sort((a, b) => a.tarih.localeCompare(b.tarih) || a.saat.localeCompare(b.saat) || a.id.localeCompare(b.id));
  const gorunen = i => i.durum !== 'iptal';

  const gecerliler = T => T.filter(t => !t.geri);
  const borcAd = a => !a ? 'Ödeme' : a.tur === 'aylik' ? `${ayAdi(a.donem)} temizliği` : a.ad;
  const odemeGor = (t, A, S, Ft) => { const a = A.get(t.alacakId), s = S.get(a?.siteId); return { id: t.id, no: t.no, alacakId: t.alacakId, siteId: a?.siteId || '', siteAd: s?.ad || 'Silinmiş yer', baslik: borcAd(a), donem: a?.donem || donemi(t.gun), tutar: t.tutar, kismi: !!a && t.tutar < a.tutar, gun: t.gun, yol: t.yol, an: t.an, kaydeden: t.kaydeden, faturaId: t.faturaId, faturaNo: Ft.get(t.faturaId)?.no || '', geri: t.geri }; };
  const odemeSira = l => l.sort((x, y) => y.gun.localeCompare(x.gun) || y.no - x.no);
  /* anlaşma sürümleri: yeniden eskiye; her birinin bitişi sonrakinin başlangıcı */
  const surumler = (l, siteId) => { const s = l.filter(x => x.siteId === siteId && x.durum === 'gecerli').sort((x, y) => x.bas.localeCompare(y.bas) || x.an - y.an); return s.map((x, n) => ({ ...x, son: s[n + 1]?.bas || '' })).reverse(); };
  const planGunleri = s => [...new Set(s.plan.map(p => p.gun))].sort();
  const belgeUygun = v => { if (/^data:application\/pdf;base64,JVBERi[A-Za-z0-9+/=]+$/.test(v)) { if (v.length > 84e5) throw new Hata('PDF çok büyük. 6 MB’tan küçük olsun.'); return v; } return fotoUygun(v); };
  const satir = (kim, ne, sebep) => ({ an: Date.now(), kim, ne, ...(sebep ? { sebep } : {}) });
  /* site değerleri değiştiyse yeni sürüm yazar, eskisine dokunmaz */
  async function surumYaz(a, F, s, kim, bas = bugun()) { const e = surumler(await a.firma('anlasmalar', F), s.id)[0], gunler = planGunleri(s); if (e && e.aylik === s.aylik && e.odemeGunu === s.odemeGunu && e.gunler.join() === gunler.join()) return false; await a.koy('anlasmalar', { id: 'an-' + jeton(), firmaId: F, siteId: s.id, bas: e && e.bas > bas ? e.bas : bas, gunler, aylik: s.aylik, odemeGunu: s.odemeGunu, durum: 'gecerli', an: Date.now(), kim, belgeler: [] }); return true; }
  /* bu ayın borcu, üstüne ödeme yazılmadıysa yeni ücrete uyar */
  async function buAyBorc(a, F, s, gunDegisti, kim) { const dn = donemi(bugun()), b = await a.al('alacaklar', `ay-${s.id}-${dn}`); if (!b || !(s.aylik > 0) || (b.tutar === s.aylik && !gunDegisti)) return true; if (gecerliler(await a.firma('tahsilatlar', F)).some(t => t.alacakId === b.id)) return b.tutar === s.aylik; (b.gecmis ||= []).push({ ...satir(kim, 'Değişti'), tutar: b.tutar, vade: b.vade }); b.tutar = s.aylik; if (gunDegisti) b.vade = vadeGunu(dn, s.odemeGunu); await a.koy('alacaklar', b); return true; }

  /* ---------- plan ve günlük denetim (sunucuda zamanlayıcının yapacağı iş) ---------- */
  const planHazir = new Set();
  const yeniIs = (F, s, blokId, tarih, saat, calisanId, ek) => ({ id: `v-${s.id}-${blokId}-${tarih}`, firmaId: F, siteId: s.id, blokId, tarih, saat, calisanId, durum: 'bekliyor', kaynak: 'plan', yapilacak: s.isler.map(x => ({ ad: IS_UZUN[x] || x, tamam: 0 })), giris: 0, cikis: 0, fotoIstek: null, eksikler: [], not: '', onay: '', tekrarNot: '', ekAd: '', ucret: 0, alacakta: false, yeni: false, ...ek });
  const blokSaat = (s, p, i) => dkYaz(dkOku(p.saat) + i * (s.blokDk || 60));
  async function planla(F, son) {
    const an = `${F}|${bugun()}|${son}`; if (planHazir.has(an)) return;
    const [S, I] = await oku(['siteler', 'isler'], async a => [await a.firma('siteler', F), await a.tarih(F, bugun(), son)]);
    const var_ = new Set(I.map(i => i.id)), yeni = [];
    for (const s of S) if (s.durum === 'acik' && s.plan.length) for (let t = bugun(); t <= son; t = gunEkle(t, 1)) for (const p of s.plan) if (p.gun === haftaGun(t)) s.bloklar.forEach((b, i) => {
      const saat = blokSaat(s, p, i), v = yeniIs(F, s, b.id, t, saat, p.calisanId);
      if (!var_.has(v.id) && !(t === bugun() && dkOku(saat) <= simdiDk() && anGun(s.acilis) === t)) yeni.push(v);
    });
    if (yeni.length) await yaz(['isler'], async a => { for (const v of yeni) await a.yoksa('isler', v); });
    planHazir.add(an);
  }
  /* günü gelen anlaşma değişikliğini siteye işler */
  async function anlasmaIsle(F) {
    const B = bugun(); if (!(await oku(['anlasmalar'], a => a.firma('anlasmalar', F))).some(x => x.durum === 'bekliyor' && x.bas <= B)) return;
    await yaz(['anlasmalar', 'siteler'], async a => { for (const x of (await a.firma('anlasmalar', F)).filter(y => y.durum === 'bekliyor' && y.bas <= B)) { const s = await a.al('siteler', x.siteId); x.durum = 'gecerli'; x.gunler = planGunleri(s); s.aylik = x.aylik; s.odemeGunu = x.odemeGunu; await a.koy('anlasmalar', x); await a.koy('siteler', s); } }); haber();
  }
  async function denetle(F) {
    await anlasmaIsle(F);
    await planla(F, gunEkle(bugun(), 14));
    const B = bugun(), dn = donemi(B), simdi = Date.now();
    const [f, S, I, A, T, K] = await oku(['firmalar', 'siteler', 'isler', 'alacaklar', 'tahsilatlar', 'kullanicilar'], async a => [await a.al('firmalar', F), esle(await a.firma('siteler', F)), await a.tarih(F, B, B), await a.firma('alacaklar', F), await a.firma('tahsilatlar', F), esle(await a.firma('kullanicilar', F))]);
    const yA = [], yB = [], ids = new Set(A.map(x => x.id)), d = f.bildirimAyar;
    const bild = (id, tur, baslik, alt, an, yol) => yB.push({ id, firmaId: F, aliciId: F, tur, baslik, alt, an, goruldu: false, yol });
    for (const s of S.values()) if (s.durum === 'acik' && s.aylik > 0 && s.ilkDonem <= dn) { const id = `ay-${s.id}-${dn}`; if (!ids.has(id)) yA.push({ id, firmaId: F, siteId: s.id, donem: dn, tur: 'aylik', ad: '', tutar: s.aylik, vade: vadeGunu(dn, s.odemeGunu), isId: '' }); }
    if (d.geciken) for (const i of I) if (gecMi(i)) { const g = gorunum(i, S, K); bild(`b-gec-${i.id}-${i.saat}-${i.calisanId}`, 'geciken', `${g.ad} gecikti`, `${g.calisanAd} ${saatte(i.saat)} gelmeliydi`, new Date(`${B}T${i.saat}`).getTime() + GEC_DK * 6e4, `#/is/${i.id}`); }
    if (d.odeme) for (const a of [...A, ...yA]) if (a.vade <= B && !a.iptal) { const kalan = yuvar(a.tutar - gecerliler(T).filter(t => t.alacakId === a.id).reduce((x, t) => x + t.tutar, 0)), ge = gunFark(B, a.vade); if (kalan > 0) bild(`b-ode-${a.id}-${ge ? 'gec' : 'gun'}`, 'odeme', `${kisalt(S.get(a.siteId)?.ad || '')} ${ge ? 'ödemesi gecikti' : 'ödeme günü bugün'}`, `${ge ? `${ge} gün oldu, ` : ''}${para(kalan)} TL`, Math.min(simdi, new Date(`${B}T09:00`).getTime()), `#/odeme/${a.id}`); }
    if (d.aksam && simdiDk() >= 19 * 60) { const l = I.filter(gorunen), bi = l.filter(i => i.durum === 'bitti').length; if (l.length) bild(`b-aksam-${B}`, 'aksam', 'Bugünün özeti', `${l.length} işin ${bi} tanesi bitti`, new Date(`${B}T19:00`).getTime(), '#/bugun'); }
    if (yA.length || yB.length) await yaz(['alacaklar', 'bildirimler'], async a => { for (const x of yA) await a.yoksa('alacaklar', x); for (const x of yB) await a.yoksa('bildirimler', x); });
  }
  /* çalışana "yeni iş" haberi */
  async function isHaberi(a, F, S, calisanId, isler, baslik) {
    const B = bugun(), hep = isler.every(i => i.tarih === B);
    await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: calisanId, tur: 'yeniis', baslik: baslik || `${hep ? 'Bugün sana' : 'Sana'} ${isler.length} iş eklendi`, alt: isler.map(i => `${gorunum(i, S).kisa} ${hep ? '' : kucukGun(gunSoz(i.tarih)) + ' '}${saatY(i.saat)}`).join(', '), an: Date.now(), goruldu: false, yol: '' });
  }
  const aktifCalisan = async (a, F, id) => { const k = await a.al('kullanicilar', id); if (!k || k.firmaId !== F || k.rol !== 'calisan' || k.durum !== 'acik') throw new Hata('Çalışan seç.'); return k; };
  const benim = (x, F) => { if (!x || x.firmaId !== F) throw new Hata('Kayıt bulunamadı.'); return x; };
  const kes = (s, n = 200) => String(s ?? '').trim().slice(0, n);
  const fotoUygun = v => { if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v)) throw new Hata('Fotoğraf alınamadı, tekrar dene.'); return v; };

  /* Eski sürümün verisini geçirir: hiçbir kayıt silinmez, yalnız eksik alan ve örnek geçmiş eklenir. Tek işlemde, ya hep ya hiç. */
  async function gecir() {
    if ((await oku(['ayar'], a => a.al('ayar', 'sema')))?.surum >= 2) return;
    await yaz(DEPO, async a => {
      if ((await a.al('ayar', 'sema'))?.surum >= 2) return;
      const ge = ornekGecmis((await a.al('ayar', 'ornek')).gun), B = bugun(), simdi = Date.now(), firmalar = await a.hepsi('firmalar');
      if (firmalar.some(f => f.id === '1042') && await a.al('siteler', 'gunes')) for (const d of ['alacaklar', 'tahsilatlar', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik']) for (const x of ge[d]) await a.yoksa(d, x);
      for (const f of firmalar) {
        const T = await a.firma('tahsilatlar', f.id), A = await a.firma('anlasmalar', f.id), u = ge.firmalar[f.id], p = await a.al('paketler', f.paketId);
        for (const t of T) { t.gun ||= anGun(t.an); t.kaydeden ||= f.ad; t.faturaId ||= ''; t.geri ||= null; t.gecmis ||= [{ an: t.an, kim: f.ad, ne: 'Kaydedildi' }]; const ft = t.id.startsWith('t-ay-gunes-') && !t.faturaId && await a.al('faturalar', t.id.replace('t-ay', 'ft')); if (ft) { t.faturaId = ft.id; t.gecmis.push({ an: ft.an, kim: f.ad, ne: 'Fatura bağlandı' }); } }
        f.sonKayit = numarala(T, Math.max(0, ...T.map(t => t.no || 0))); for (const t of T) await a.koy('tahsilatlar', t);
        for (const s of await a.firma('siteler', f.id)) if (s.aylik > 0 || s.plan.length) await surumYaz(a, f.id, s, f.ad, A.some(x => x.siteId === s.id) ? B : anGun(s.acilis || simdi));
        const son = (await a.firma('ibanlar', f.id)).sort((x, y) => y.an - x.an)[0]; if ((son?.iban || '') !== (f.iban || '')) await a.koy('ibanlar', { id: 'ib-' + jeton(), firmaId: f.id, iban: f.iban || '', an: simdi, kim: f.ad });
        if (u) f.acilis = Math.min(f.acilis, new Date(`${u.bas}T09:00`).getTime()); f.paketGecmis = u ? [{ ad: u.paket, ucret: u.ucret, bas: u.bas }] : []; paketIsle(f, p); await a.koy('firmalar', f);
      }
      await a.koy('ayar', { id: 'sema', surum: 2 });
    }, true);
  }
  /* üyelik anlaşması: paket ya da ücret değişince yeni satır, eskisi kalır */
  const paketIsle = (f, p) => { const l = f.paketGecmis ||= [], e = l[l.length - 1]; if (p && (!e || e.ad !== p.ad || e.ucret !== p.ucret)) l.push({ ad: p.ad, ucret: p.ucret, bas: l.length ? bugun() : anGun(f.acilis) }); };

  /* ---------- herkes ---------- */
  const herkes = {
    dinle(f) { dinleyen = f; },
    async baslat() {
      oturum = dep(0).getItem('oturum') || dep(1).getItem('oturum');
      const o = await oku(['ayar'], a => a.al('ayar', 'ornek'));
      if (!o || (!o.degisti && o.gun !== bugun())) await herkes.sifirla(true); else await gecir();
    },
    async denemeDurumu() { const o = await oku(['ayar'], a => a.al('ayar', 'ornek')); return { eski: !!o && o.gun !== bugun(), gun: o?.gun }; },
    async sifirla(sessiz) { const V = await ornekVeri(ozetle); await yaz(DEPO, async a => { for (const d of DEPO) { await a.bosalt(d); for (const x of V[d] || []) await a.koy(d, x); } }, true); oturum = null; dep(0).removeItem('oturum'); dep(1).removeItem('oturum'); if (!sessiz) haber(); },
    async ben() { const { k, f } = await yetki(); return { id: k.id, rol: k.rol, ad: k.ad, bildirim: k.bildirim, firmaAd: f?.unvan || f?.ad || '', firmaTel: f?.telefon || '', logo: f?.logo || '' }; },
    oturumVar: () => !!oturum,
    async giris(id, sifre, hatirla) {
      if (!idDuz(id) || !sifre) throw new Hata('ID ve şifreni yaz.');
      const [k, f] = await kimlik(id);
      if (!k) { await ozetle(sifre); throw new Hata('ID ya da şifre yanlış.'); }
      kilitli(k);
      if (k.tekKod && rakam(sifre).length === 6 && /^[\d\s]+$/.test(sifre) && await uyar(rakam(sifre), k.tekKod)) { acikMi(k, f); return 'ilk'; }
      if (!k.sifre || !await uyar(sifre, k.sifre)) { await yanlis(k); throw new Hata('ID ya da şifre yanlış.'); }
      acikMi(k, f); return oturumAc(k, hatirla);
    },
    /* YALNIZ DENEME: tek dokunuşla giriş. Gerçek sürümde silinecek. */
    async denemeGiris(id, hatirla = false) { if (!DENEME_GIRIS.some(g => g.id === id)) throw new Hata('Kayıt bulunamadı.'); const [k, f] = await kimlik(id); acikMi(k, f); return oturumAc(k, hatirla); },
    /* YALNIZ DENEME: kapıda kâğıt olmadığı için kodun sayısını gösterir. */
    async denemeKapiSayisi(isId) { const { k, F } = await yetki('calisan'); return oku(['isler', 'siteler'], async a => { const i = benim(await a.al('isler', isId), F); if (i.calisanId !== k.id) return ''; return (await a.al('siteler', i.siteId)).bloklar.find(b => b.id === i.blokId)?.sayi || ''; }); },
    async kodDogru(id, kod) { await kodBak(id, kod); },
    async ilkGiris(id, kod, sifre, hatirla) {
      sifreUygun(sifre); const k = await kodBak(id, kod), o = await ozetle(sifre);
      const g = await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); if (x.tekKod?.ozet !== k.tekKod.ozet) throw new Hata('Bu kod daha önce kullanıldı.'); x.sifre = o; x.tekKod = null; x.surum++; await a.koy('kullanicilar', x); return x; });
      await degisti(); return oturumAc(g, hatirla);
    },
    async cikis() { const j = oturum; oturum = null; if (j) await yaz(['oturumlar'], a => a.sil('oturumlar', j)); dep(0).removeItem('oturum'); if (dep(1).getItem('oturum') === j) dep(1).removeItem('oturum'); },
    async sifreDegistir(eski, yeni) { const { k } = await yetki(); kilitli(k); sifreUygun(yeni); if (!await uyar(eski, k.sifre || await ozetle(jeton()))) { await yanlis(k); throw new Hata('Şimdiki şifren yanlış.'); } const o = await ozetle(yeni); await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); x.sifre = o; await a.koy('kullanicilar', x); }); await degisti(); },
    async bildirimAc(v) { const { k } = await yetki(); await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); x.bildirim = !!v; await a.koy('kullanicilar', x); }); await degisti(); }
  };

  /* ---------- çalışan ---------- */
  const isimiBul = async (a, F, k, id) => { const i = benim(await a.al('isler', id), F); if (i.calisanId !== k.id || !gorunen(i)) throw new Hata('Bu iş artık sende değil.'); return i; };
  const yerlerden = s => { const l = [['Giriş kapısının fotoğrafını çek', 'Giriş kapısı'], ['Merdivenlerin fotoğrafını çek', 'Merdiven']]; if (s.isler.includes('Asansör')) l.push(['Asansörün fotoğrafını çek', 'Asansör']); for (let n = 1; n <= Math.min(30, s.kat || 0); n++) l.push([`${n}. katın fotoğrafını çek`, `${n}. kat`]); const [metin, etiket] = l[rastgele(l.length)]; return { metin, etiket }; };
  const calisan = {
    async bugunIslerim() {
      const { k, f, F } = await yetki('calisan'); await denetle(F); const B = bugun();
      return oku(['siteler', 'isler', 'bildirimler'], async a => {
        const S = esle(await a.firma('siteler', F)), I = (await a.firma('isler', F)).filter(i => i.calisanId === k.id && gorunen(i) && bugunluk(i));
        const b = k.bildirim ? (await a.firma('bildirimler', F)).filter(x => x.aliciId === k.id && !x.goruldu).sort((x, y) => x.an - y.an) : [];
        return { ad: k.ad, tel: f.telefon, tarih: B, isler: sirala(I).map(i => gorunum(i, S)), bildirimler: b };
      });
    },
    async haftam(p) { const { k, F } = await yetki('calisan'); await planla(F, gunEkle(bugun(), 14)); return oku(['siteler', 'isler'], async a => { const S = esle(await a.firma('siteler', F)); return sirala((await a.tarih(F, p, gunEkle(p, 6))).filter(i => i.calisanId === k.id && gorunen(i))).map(i => gorunum(i, S)); }); },
    async isim(id) {
      const { k, f, F } = await yetki('calisan');
      return oku(['siteler', 'isler', 'fotolar'], async a => {
        const i = await isimiBul(a, F, k, id), s = await a.al('siteler', i.siteId), g = gorunum(i, new Map([[s.id, s]]));
        g.fotolar = (await a.foto(id)).sort((x, y) => x.an - y.an); g.tel = f.telefon; g.bugunluk = bugunluk(i); g.adres = s.bilgi.adres || '';
        g.bilgi = bugunluk(i) && i.durum !== 'bitti' && s.calisanGorsun ? { sifre: s.bilgi.sifre, anahtar: s.bilgi.anahtar, oda: s.bilgi.oda, not: s.bilgi.not } : null;
        return g;
      });
    },
    /* Kapı kodu: kare koddaki uzun kod ya da altındaki 6 rakam. Sonuç: girdi | surer | baska | yanlis | once | bitmis */
    async kapi(kod, beklenen, kabul) {
      const { k, F } = await yetki('calisan'); await planla(F, gunEkle(bugun(), 14)); kod = String(kod).trim(); const sayi = rakam(kod);
      const r = await yaz(['siteler', 'isler'], async a => {
        let s, b; for (const x of await a.firma('siteler', F)) for (const y of x.bloklar) if (y.kod === kod || (sayi.length === 6 && /^[\d\s]+$/.test(kod) && y.sayi === sayi)) { s = x; b = y; }
        if (!s) return { durum: 'yanlis' };
        const I = (await a.firma('isler', F)).filter(i => i.calisanId === k.id && gorunen(i) && bugunluk(i)), S = new Map([[s.id, s]]);
        const bu = sirala(I.filter(i => i.siteId === s.id && i.blokId === b.id)); if (!bu.length) return { durum: 'yanlis' };
        const i = bu.find(x => x.id === beklenen && x.durum !== 'bitti') || bu.find(x => x.durum === 'suruyor') || bu.find(x => x.durum !== 'bitti');
        if (!i) return { durum: 'bitmis', is: gorunum(bu[0], S) };
        if (i.durum === 'suruyor') return { durum: 'surer', is: gorunum(i, S) };
        const acik = I.find(x => x.durum === 'suruyor'); if (acik) return { durum: 'once', is: gorunum(acik, esle(await a.firma('siteler', F))) };
        if (beklenen && i.id !== beklenen && !kabul) return { durum: 'baska', is: gorunum(i, S) };
        const t = Date.now(); if (i.durum === 'tekrar') i.tekrarGiris = t; else i.giris = t;
        i.durum = 'suruyor'; i.cikis = 0; i.yeni = false; i.fotoIstek = yerlerden(s); await a.koy('isler', i);
        return { durum: 'girdi', an: t, is: gorunum(i, S) };
      });
      if (r.durum === 'girdi') await degisti(); return r;
    },
    async isaretle(id, n, v) { const { k, F } = await yetki('calisan'); await yaz(['isler'], async a => { const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') throw new Hata('Önce kapıdaki kodu okut.'); if (i.yapilacak[n]) i.yapilacak[n].tamam = v ? Date.now() : 0; await a.koy('isler', i); }); await degisti(); },
    async fotoEkle(id, { veri, etiket }) { const { k, F } = await yetki('calisan'); fotoUygun(veri); await yaz(['isler', 'fotolar'], async a => { const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') throw new Hata('Önce kapıdaki kodu okut.'); if ((await a.foto(id)).length >= 20) throw new Hata('Bir işe en çok 20 fotoğraf eklenir.'); etiket = kes(etiket, 40); await a.koy('fotolar', { id: 'f-' + jeton(), firmaId: F, isId: id, etiket, veri, an: Date.now(), istek: etiket === i.fotoIstek?.etiket }); }); await degisti(); },
    async fotoSil(id, fotoId) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'fotolar'], async a => { const i = await isimiBul(a, F, k, id), f = benim(await a.al('fotolar', fotoId), F); if (i.durum !== 'suruyor' || f.isId !== id) throw new Hata('Bu fotoğraf artık silinemez.'); await a.sil('fotolar', fotoId); }); await degisti(); },
    async taslak(id, { eksikler, not }) { const { k, F } = await yetki('calisan'); await yaz(['isler'], async a => { const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') return; i.eksikler = eksikler.map(x => kes(x, 40)).slice(0, 20); i.not = kes(not, 500); await a.koy('isler', i); }); },
    async bitir(id, { eksikler, not }) {
      const { k, f, F } = await yetki('calisan'); eksikler = eksikler.map(x => kes(x, 40)).filter(Boolean).slice(0, 20);
      await yaz(['isler', 'siteler', 'eksikler', 'alacaklar', 'bildirimler'], async a => {
        const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') throw new Hata('Bu iş zaten bitmiş.');
        const s = await a.al('siteler', i.siteId), t = Date.now(), g = gorunum(i, new Map([[s.id, s]]));
        i.durum = 'bitti'; i.cikis = t; i.onay = ''; i.eksikler = eksikler; i.not = kes(not, 500); await a.koy('isler', i);
        const bild = (bid, tur, baslik, alt, yol) => f.bildirimAyar[tur] && a.koy('bildirimler', { id: bid, firmaId: F, aliciId: F, tur, baslik, alt, an: t, goruldu: false, yol });
        await bild(`b-biten-${id}`, 'biten', `${g.ad} bitti`, `${k.ad}, onayını bekliyor`, `#/is/${id}`);
        if (eksikler.length) { const e = await a.al('eksikler', `e-${id}`); if (e?.durum !== 'gonderildi') { await a.koy('eksikler', { id: `e-${id}`, firmaId: F, siteId: s.id, blokId: i.blokId, isId: id, calisanId: k.id, maddeler: eksikler, foto: '', an: t, durum: 'bekliyor', gonderme: 0 }); await bild(`b-eksik-${id}`, 'eksik', `${listele(eksikler)} bitti`, g.ad, '#/eksikler'); } }
        if (i.kaynak === 'ek' && i.alacakta && i.ucret > 0) { const B = bugun(); let v = vadeGunu(donemi(B), s.odemeGunu || 1); if (v < B) v = vadeGunu(sonrakiDonem(donemi(B)), s.odemeGunu || 1); await a.yoksa('alacaklar', { id: `ek-${id}`, firmaId: F, siteId: s.id, donem: donemi(B), tur: 'ek', ad: i.ekAd, tutar: i.ucret, vade: v, isId: id }); }
      });
      await degisti();
    },
    async yerlerim() { const { k, F } = await yetki('calisan'); return oku(['siteler', 'isler'], async a => { const I = new Set((await a.tarih(F, gunEkle(bugun(), -14), gunEkle(bugun(), 14))).filter(i => i.calisanId === k.id && gorunen(i)).map(i => i.siteId)); return (await a.firma('siteler', F)).filter(s => I.has(s.id) && s.durum === 'acik').map(s => ({ id: s.id, ad: s.ad })); }); },
    async eksiklerim() { const { k, F } = await yetki('calisan'); return oku(['eksikler', 'siteler'], async a => { const S = esle(await a.firma('siteler', F)); return (await a.firma('eksikler', F)).filter(e => e.calisanId === k.id).sort((x, y) => y.an - x.an).slice(0, 10).map(e => ({ id: e.id, maddeler: e.maddeler, an: e.an, durum: e.durum, yer: S.get(e.siteId)?.ad || 'Genel' })); }); },
    async eksikBildir({ siteId, maddeler, foto }) {
      const { k, f, F } = await yetki('calisan'); maddeler = maddeler.map(x => kes(x, 40)).filter(Boolean); if (!maddeler.length) throw new Hata('Ne bittiğini seç.'); if (foto) fotoUygun(foto);
      await yaz(['eksikler', 'siteler', 'bildirimler'], async a => { const s = siteId ? benim(await a.al('siteler', siteId), F) : null, id = 'e-' + jeton(), t = Date.now(); await a.koy('eksikler', { id, firmaId: F, siteId: s?.id || '', blokId: '', isId: '', calisanId: k.id, maddeler, foto: foto || '', an: t, durum: 'bekliyor', gonderme: 0 }); if (f.bildirimAyar.eksik) await a.koy('bildirimler', { id: 'b-' + id, firmaId: F, aliciId: F, tur: 'eksik', baslik: `${listele(maddeler)} bitti`, alt: `${s?.ad || 'Genel'}, ${k.ad}`, an: t, goruldu: false, yol: '#/eksikler' }); });
      await degisti();
    },
    async gordum() { const { k, F } = await yetki('calisan'); await yaz(['bildirimler', 'isler'], async a => { for (const b of await a.firma('bildirimler', F)) if (b.aliciId === k.id && !b.goruldu) await a.koy('bildirimler', { ...b, goruldu: true }); for (const i of await a.firma('isler', F)) if (i.calisanId === k.id && i.yeni) await a.koy('isler', { ...i, yeni: false }); }); await degisti(); }
  };

  /* ---------- şirket sahibi ---------- */
  const borcDurum = (a, T, S) => { const t = T.filter(x => x.alacakId === a.id), alinan = yuvar(gecerliler(t).reduce((n, x) => n + x.tutar, 0)), s = S.get(a.siteId); return { ...a, siteAd: s?.ad || '', alinan, kalan: yuvar(a.tutar - alinan), gec: gunFark(bugun(), a.vade), odemeler: t.sort((x, y) => y.an - x.an), baslik: borcAd(a) }; };
  const calisanlar = async (a, F) => (await a.firma('kullanicilar', F)).filter(k => k.rol === 'calisan').sort((x, y) => x.acilis - y.acilis || x.id.localeCompare(y.id, 'tr', { numeric: true }));
  const yokMu = (k, t) => !!k.yok && t >= k.yok.bas && t <= k.yok.son;
  const siteGor = s => ({ id: s.id, ad: s.ad, bloklar: s.bloklar, plan: s.plan, blokDk: s.blokDk, isler: s.isler, kat: s.kat, aylik: s.aylik, odemeGunu: s.odemeGunu, durum: s.durum, bilgi: s.bilgi, calisanGorsun: s.calisanGorsun });
  async function paketSinir(a, f, ne) { const p = await a.al('paketler', f.paketId), sin = p?.[ne] || 0; if (!sin) return; const n = ne === 'site' ? (await a.firma('siteler', f.id)).filter(s => s.durum === 'acik').length : (await calisanlar(a, f.id)).filter(k => k.durum === 'acik').length; if (n >= sin) throw new Hata(`${p.ad} paket ${sin} ${ne === 'site' ? 'siteye' : 'çalışana'} kadar. Yönetimle görüş.`); }
  const sahip = {
    async bugunku() {
      const { F } = await yetki('sahip'); await denetle(F);
      return oku(['siteler', 'isler', 'kullanicilar', 'fotolar', 'eksikler', 'alacaklar', 'tahsilatlar', 'bildirimler'], async a => {
        const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), hep = (await a.firma('isler', F)).filter(gorunen), I = sirala(hep.filter(bugunluk)).map(i => gorunum(i, S, K, true));
        const onay = []; for (const i of sirala(hep.filter(x => x.durum === 'bitti' && !x.onay))) onay.push({ ...gorunum(i, S, K, true), fotolar: (await a.foto(i.id)).sort((x, y) => x.an - y.an) });
        const T = await a.firma('tahsilatlar', F), A = (await a.firma('alacaklar', F)).filter(x => !x.iptal).map(x => borcDurum(x, T, S));
        return { isler: I, onay, eksik: (await a.firma('eksikler', F)).filter(e => e.durum === 'bekliyor').length, kalan: yuvar(A.reduce((n, x) => n + Math.max(0, x.kalan), 0)), siteSayi: S.size, calisanSayi: [...K.values()].filter(k => k.rol === 'calisan').length, bildirim: (await a.firma('bildirimler', F)).filter(b => b.aliciId === F && !b.goruldu).length };
      });
    },
    async sayilar() { const { F } = await yetki('sahip'); return oku(['bildirimler', 'eksikler'], async a => ({ bildirim: (await a.firma('bildirimler', F)).filter(b => b.aliciId === F && !b.goruldu).length, eksik: (await a.firma('eksikler', F)).filter(e => e.durum === 'bekliyor').length })); },
    async hafta(p) { const { F } = await yetki('sahip'); const son = gunEkle(p, 6), sin = gunEkle(bugun(), 62); await planla(F, son < gunEkle(bugun(), 14) ? gunEkle(bugun(), 14) : son > sin ? sin : son); return oku(['siteler', 'isler', 'kullanicilar'], async a => { const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), I = sirala((await a.tarih(F, p, son)).filter(gorunen)).map(i => gorunum(i, S, K, true)); return { isler: I, calisanlar: (await calisanlar(a, F)).filter(k => k.durum === 'acik' || I.some(i => i.calisanId === k.id)).map(k => ({ id: k.id, ad: k.ad })) }; }); },
    async is(id) { const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'kullanicilar', 'fotolar'], async a => { const i = benim(await a.al('isler', id), F), S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)); return { ...gorunum(i, S, K, true), iptal: !gorunen(i), fotolar: (await a.foto(id)).sort((x, y) => x.an - y.an) }; }); },
    async onayla(id) { const { F } = await yetki('sahip'); await yaz(['isler', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum !== 'bitti') throw new Hata('İş henüz bitmedi.'); i.onay = 'onay'; await a.koy('isler', i); const b = await a.al('bildirimler', `b-biten-${id}`); if (b) await a.koy('bildirimler', { ...b, goruldu: true }); }); await degisti(); },
    async tekrarIste(id, not) { const { F } = await yetki('sahip'); await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum !== 'bitti') throw new Hata('İş henüz bitmedi.'); await aktifCalisan(a, F, i.calisanId).catch(() => { throw new Hata('Bu çalışanın girişi kapalı. Yeni ziyaret ekleyebilirsin.'); }); i.durum = 'tekrar'; i.onay = ''; i.tekrarNot = kes(not, 300); await a.koy('isler', i); const g = gorunum(i, new Map([[i.siteId, await a.al('siteler', i.siteId)]])); await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: i.calisanId, tur: 'tekrar', baslik: 'Tekrar bakılacak iş var', alt: g.ad + (i.tekrarNot ? `: ${i.tekrarNot}` : ''), an: Date.now(), goruldu: false, yol: '' }); }); await degisti(); },
    async isVer(liste) {
      const { F } = await yetki('sahip'); if (!liste.length) throw new Hata('İş seç.');
      await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler'], async a => {
        const S = esle(await a.firma('siteler', F)), yeni = {}, eski = {};
        for (const { isId, calisanId, saat, tarih } of liste) { const i = benim(await a.al('isler', isId), F); if (i.durum !== 'bekliyor' && i.durum !== 'tekrar') throw new Hata('Başlamış ya da bitmiş iş başkasına verilemez.'); await aktifCalisan(a, F, calisanId); if (i.calisanId !== calisanId) { (eski[i.calisanId] ||= []).push({ ...i }); (yeni[calisanId] ||= []).push(i); i.yeni = true; } else if (i.saat !== saat || (tarih && i.tarih !== tarih)) i.yeni = true; i.calisanId = calisanId; i.saat = saat; if (tarih) i.tarih = tarih; i.elle = true; await a.koy('isler', i); }
        for (const c in yeni) await isHaberi(a, F, S, c, yeni[c]); for (const c in eski) await isHaberi(a, F, S, c, eski[c], `${eski[c].length} iş artık sende değil`);
      });
      await degisti();
    },
    async isSil(id) { const { F } = await yetki('sahip'); await yaz(['isler', 'siteler', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum === 'bitti' || i.durum === 'suruyor') throw new Hata('Başlamış ya da bitmiş iş silinemez.'); const S = esle(await a.firma('siteler', F)); if (bugunluk(i)) await isHaberi(a, F, S, i.calisanId, [{ ...i }], '1 iş artık sende değil'); i.durum = 'iptal'; await a.koy('isler', i); }); await degisti(); },
    async isEkle({ siteId, blokId, tarih, saat, calisanId, ekAd, ucret, alacakta }) {
      const { F } = await yetki('sahip'); if (tarih < bugun()) throw new Hata('Geçmiş güne iş eklenemez.');
      await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler'], async a => { const s = benim(await a.al('siteler', siteId), F); if (!s.bloklar.some(b => b.id === blokId)) throw new Hata('Yer seç.'); await aktifCalisan(a, F, calisanId); ekAd = kes(ekAd, 60); const i = yeniIs(F, s, blokId, tarih, saat, calisanId, { id: 'x-' + jeton(), kaynak: ekAd ? 'ek' : 'elle', ekAd, ucret: ekAd ? ucret : 0, alacakta: !!(ekAd && alacakta), yeni: true }); if (ekAd) i.yapilacak = [{ ad: ekAd, tamam: 0 }]; await a.koy('isler', i); await isHaberi(a, F, new Map([[s.id, s]]), calisanId, [i]); });
      await degisti();
    },

    async siteler() { const { F } = await yetki('sahip'); return oku(['siteler', 'kullanicilar'], async a => { const K = esle(await a.firma('kullanicilar', F)); return (await a.firma('siteler', F)).sort((x, y) => x.ad.localeCompare(y.ad, 'tr')).map(s => ({ ...siteGor(s), calisanAd: [...new Set(s.plan.map(p => K.get(p.calisanId)?.ad))].filter(Boolean).join(', ') })); }); },
    async site(id) { const { F } = await yetki('sahip'); return oku(['siteler'], async a => siteGor(benim(await a.al('siteler', id), F))); },
    async siteKaydet(v) {
      const { k: kim, f, F } = await yetki('sahip'); const ad = kes(v.ad, 60); if (!ad) throw new Hata('Site adını yaz.'); if (!v.bloklar.length) throw new Hata('En az bir blok olmalı.'); if (!v.isler.length) throw new Hata('En az bir iş ekle.');
      const id = await yaz(['siteler', 'isler', 'alacaklar', 'tahsilatlar', 'kullanicilar', 'paketler', 'bildirimler', 'anlasmalar'], async a => {
        const hep = await a.firma('siteler', F), eski = v.id ? benim(hep.find(s => s.id === v.id), F) : null; if (!eski) await paketSinir(a, f, 'site');
        if (hep.some(s => s.id !== v.id && s.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new Hata('Bu adda bir site var.');
        for (const p of v.plan) await aktifCalisan(a, F, p.calisanId).catch(() => { throw new Hata('Her gün için çalışan seç.'); });
        const B = bugun(), dn = donemi(B), sayilar = new Set(hep.flatMap(s => s.bloklar.map(b => b.sayi))), sayi = () => { let n; do n = kodUret(); while (sayilar.has(n)); sayilar.add(n); return n; };
        const s = eski ? { ...eski } : { id: 's' + jeton(8), firmaId: F, durum: 'acik', bilgi: {}, calisanGorsun: true, acilis: Date.now(), ilkDonem: vadeGunu(dn, v.odemeGunu) < B ? sonrakiDonem(dn) : dn };
        if (eski && !(eski.aylik > 0) && v.aylik > 0) s.ilkDonem = vadeGunu(dn, v.odemeGunu) < B ? sonrakiDonem(dn) : dn;
        let no = Math.max(0, ...[...(s.bloklar || []), ...(s.eskiBloklar || [])].map(b => +b.id.slice(1) || 0));
        const bl = v.bloklar.map(b => { const e = eski?.bloklar.find(x => x.id === b.id); return e ? { ...e, ad: kes(b.ad, 30) } : { id: `b${++no}`, ad: kes(b.ad, 30), kod: jeton(), sayi: sayi() }; });
        s.eskiBloklar = [...(s.eskiBloklar || []), ...(eski?.bloklar.filter(b => !bl.some(x => x.id === b.id)) || [])];
        Object.assign(s, { ad, bloklar: bl, plan: v.plan.map(p => ({ gun: p.gun, saat: p.saat, calisanId: p.calisanId })).sort((x, y) => x.gun - y.gun), blokDk: v.blokDk, isler: [...new Set(v.isler.map(x => kes(x, 50)))], kat: v.kat, aylik: v.aylik, odemeGunu: v.odemeGunu });
        await a.koy('siteler', s); await surumYaz(a, F, s, kim.ad);
        if (eski) { // bekleyen işleri yeni plana uydur; başlamış ve bitmişlere dokunma
          const haberli = new Set();
          for (const i of await a.tarih(F, B, '9999-12-31')) if (i.siteId === s.id && i.durum === 'bekliyor' && i.kaynak !== 'ek') {
            const g = haftaGun(i.tarih), p = s.plan.find(x => x.gun === g), ep = eski.plan.find(x => x.gun === g), n = bl.findIndex(b => b.id === i.blokId);
            if (n < 0 || (i.kaynak === 'plan' && !i.elle && !p)) { await a.sil('isler', i.id); haberli.add(i.calisanId); continue; }
            if (i.kaynak === 'plan' && p) { if (ep && p.calisanId !== ep.calisanId) { haberli.add(i.calisanId).add(p.calisanId); i.calisanId = p.calisanId; i.yeni = i.tarih === B; } if (!ep || p.saat !== ep.saat || s.blokDk !== eski.blokDk) { if (i.saat !== blokSaat(s, p, n)) haberli.add(i.calisanId); i.saat = blokSaat(s, p, n); } }
            i.yapilacak = s.isler.map(x => ({ ad: IS_UZUN[x] || x, tamam: 0 })); await a.koy('isler', i);
          }
          for (const c of haberli) await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: c, tur: 'plan', baslik: 'Haftalık planın değişti', alt: ad, an: Date.now(), goruldu: false, yol: '' });
          await buAyBorc(a, F, s, eski.odemeGunu !== s.odemeGunu, kim.ad);
        }
        return s.id;
      });
      await degisti(); await denetle(F); return id;
    },
    async siteBilgi(id, v) { const { F } = await yetki('sahip'); await yaz(['siteler'], async a => { const s = benim(await a.al('siteler', id), F); const b = {}; for (const n of ['yonetici', 'yoneticiTel', 'adres', 'sifre', 'anahtar', 'oda', 'not']) b[n] = kes(v[n], n === 'not' ? 300 : 120); b.yoneticiTel = b.yoneticiTel && telYaz(b.yoneticiTel); s.bilgi = b; await a.koy('siteler', s); }); await degisti(); },
    async siteGorsun(id, v) { const { F } = await yetki('sahip'); await yaz(['siteler'], async a => { const s = benim(await a.al('siteler', id), F); s.calisanGorsun = !!v; await a.koy('siteler', s); }); await degisti(); },
    async siteDurum(id, durum) { const { f, F } = await yetki('sahip'); await yaz(['siteler', 'isler', 'paketler'], async a => { const s = benim(await a.al('siteler', id), F); if (durum === 'acik' && s.durum !== 'acik') await paketSinir(a, f, 'site'); s.durum = durum === 'acik' ? 'acik' : 'kapali'; await a.koy('siteler', s); if (s.durum === 'kapali') for (const i of await a.tarih(F, bugun(), '9999-12-31')) if (i.siteId === id && i.durum === 'bekliyor') await a.sil('isler', i.id); }); await degisti(); },

    async alacaklar() { const { F } = await yetki('sahip'); await denetle(F); const dn = donemi(bugun()); return oku(['siteler', 'alacaklar', 'tahsilatlar'], async a => { const S = esle(await a.firma('siteler', F)), T = await a.firma('tahsilatlar', F), l = (await a.firma('alacaklar', F)).filter(x => !x.iptal).map(x => borcDurum(x, T, S)).filter(x => x.kalan > 0 || x.donem === dn).sort((x, y) => (y.kalan > 0) - (x.kalan > 0) || x.vade.localeCompare(y.vade) || x.siteAd.localeCompare(y.siteAd, 'tr')); return { liste: l, toplam: yuvar(l.reduce((n, x) => n + x.tutar, 0)), alinan: yuvar(l.reduce((n, x) => n + x.alinan, 0)), kalan: yuvar(l.reduce((n, x) => n + Math.max(0, x.kalan), 0)) }; }); },
    async alacak(id) { const { f, F } = await yetki('sahip'); return oku(['siteler', 'alacaklar', 'tahsilatlar'], async a => { const x = benim(await a.al('alacaklar', id), F), s = await a.al('siteler', x.siteId); return { ...borcDurum(x, await a.firma('tahsilatlar', F), new Map([[s.id, s]])), yoneticiTel: s.bilgi.yoneticiTel || '', iban: f.iban, unvan: f.unvan || f.ad }; }); },
    async odemeYaz(id, { tutar, yol, gun = bugun() }) { const { k, F } = await yetki('sahip'); if (!['elden', 'havale'].includes(yol)) throw new Hata('Nasıl ödendiğini seç.'); if (!(tutar > 0)) throw new Hata('Ne kadar ödendiğini yaz.'); if (!/^\d{4}-\d\d-\d\d$/.test(gun) || gun > bugun()) throw new Hata('Ödendiği günü seç.'); const no = await yaz(['alacaklar', 'tahsilatlar', 'firmalar'], async a => { const x = benim(await a.al('alacaklar', id), F), kalan = yuvar(x.tutar - gecerliler(await a.firma('tahsilatlar', F)).filter(t => t.alacakId === id).reduce((n, t) => n + t.tutar, 0)); if (x.iptal) throw new Hata('Bu borç geri alındı.'); if (kalan <= 0) throw new Hata('Bu borç zaten ödendi.'); if (tutar > kalan) throw new Hata(`Kalan ${para(kalan)} TL. Daha fazla yazılamaz.`); const g = await a.al('firmalar', F); g.sonKayit = (g.sonKayit || 0) + 1; await a.koy('firmalar', g); await a.koy('tahsilatlar', { id: 't-' + jeton(), no: g.sonKayit, firmaId: F, alacakId: id, tutar: yuvar(tutar), yol, gun, an: Date.now(), kaydeden: k.ad, faturaId: '', geri: null, gecmis: [satir(k.ad, 'Kaydedildi')] }); return g.sonKayit; }); await degisti(); return no; },
    /* ödeme silinmez: sebebiyle geri alınır, kaydı durur, toplamdan düşer */
    async odemeGeriAl(id, sebep) { const { k, F } = await yetki('sahip'); sebep = kes(sebep, 120); if (!sebep) throw new Hata('Sebebini yaz.'); await yaz(['tahsilatlar'], async a => { const t = benim(await a.al('tahsilatlar', id), F); if (t.geri) throw new Hata('Bu ödeme zaten geri alındı.'); t.geri = { an: Date.now(), kim: k.ad, sebep }; t.gecmis.push(satir(k.ad, 'Geri alındı', sebep)); await a.koy('tahsilatlar', t); }); await degisti(); },
    async borcEkle({ siteId, ad, tutar, vade }) { const { F } = await yetki('sahip'); ad = kes(ad, 60); if (!ad) throw new Hata('Ne için olduğunu yaz.'); if (!(tutar > 0)) throw new Hata('Tutarı yaz.'); await yaz(['alacaklar', 'siteler'], async a => { benim(await a.al('siteler', siteId), F); await a.koy('alacaklar', { id: 'el-' + jeton(), firmaId: F, siteId, donem: donemi(bugun()), tur: 'elle', ad, tutar, vade, isId: '' }); }); await degisti(); },
    /* borç da silinmez: sebebiyle geri alınır, sitenin kayıtlarında durur */
    async borcGeriAl(id, sebep) { sebep = kes(sebep, 120); if (!sebep) throw new Hata('Sebebini yaz.'); const { k, F } = await yetki('sahip'); await yaz(['alacaklar', 'tahsilatlar'], async a => { const x = benim(await a.al('alacaklar', id), F); if (x.tur === 'aylik') throw new Hata('Aylık borç geri alınamaz.'); if (x.iptal) throw new Hata('Bu borç zaten geri alındı.'); if (gecerliler(await a.firma('tahsilatlar', F)).some(t => t.alacakId === id)) throw new Hata('Önce yazılan ödemeyi geri al.'); x.iptal = { an: Date.now(), kim: k.ad, sebep }; await a.koy('alacaklar', x); }); await degisti(); },

    async ekip() {
      const { F } = await yetki('sahip'); await denetle(F); const B = bugun(), p = haftaBasi(B);
      return oku(['siteler', 'isler', 'kullanicilar'], async a => { const S = esle(await a.firma('siteler', F)), I = sirala((await a.firma('isler', F)).filter(gorunen)).map(i => gorunum(i, S)); return (await calisanlar(a, F)).map(k => { const be = I.filter(i => i.calisanId === k.id), bu = be.filter(bugunluk), ha = be.filter(i => i.tarih >= p && i.tarih <= gunEkle(p, 6)); return { id: k.id, ad: k.ad, telefon: k.telefon, durum: k.durum, ilk: !k.sifre, yok: yokMu(k, B) ? k.yok : null, simdi: bu.find(i => i.durum === 'suruyor'), sirada: bu.find(i => i.durum === 'bekliyor' || i.durum === 'tekrar'), bugunSayi: bu.length, biten: ha.filter(i => i.durum === 'bitti').length, planlanan: ha.length }; }); });
    },
    async calisanlar() { const { F } = await yetki('sahip'); return oku(['kullanicilar'], async a => (await calisanlar(a, F)).filter(k => k.durum === 'acik').map(k => ({ id: k.id, ad: k.ad, yokBugun: yokMu(k, bugun()) }))); },
    async calisan(id) { const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); const S = esle(await a.firma('siteler', F)), p = haftaBasi(bugun()); return { id, ad: k.ad, telefon: k.telefon, durum: k.durum, ilk: !k.sifre, yok: k.yok && k.yok.son >= bugun() ? k.yok : null, isler: sirala((await a.tarih(F, p, gunEkle(p, 6))).filter(i => i.calisanId === id && gorunen(i))).map(i => gorunum(i, S)) }; }); },
    async calisanEkle({ ad, telefon }) { const { f, F } = await yetki('sahip'); ad = kes(ad, 40); if (!ad) throw new Hata('Adını yaz.'); const kod = kodUret(), o = await ozetle(kod); const id = await yaz(['kullanicilar', 'firmalar', 'paketler'], async a => { await paketSinir(a, f, 'calisan'); const g = await a.al('firmalar', F); g.sonCalisan++; await a.koy('firmalar', g); const k = { id: `${F}-${g.sonCalisan}`, firmaId: F, rol: 'calisan', ad, telefon: telefon ? telYaz(kes(telefon, 20)) : '', durum: 'acik', sifre: null, tekKod: o, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: Date.now() }; await a.koy('kullanicilar', k); return k.id; }); await degisti(); return { id, kod, ad }; },
    async calisanYaz(id, { ad, telefon }) { const { F } = await yetki('sahip'); ad = kes(ad, 40); if (!ad) throw new Hata('Adını yaz.'); await yaz(['kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); k.ad = ad; k.telefon = telefon ? telYaz(kes(telefon, 20)) : ''; await a.koy('kullanicilar', k); }); await degisti(); },
    async calisanKod(id) { const { F } = await yetki('sahip'); const kod = kodUret(), o = await ozetle(kod); const ad = await yaz(['kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); await yeniKod(a, k, o); return k.ad; }); await degisti(); return { id, kod, ad }; },
    async calisanDurum(id, durum) { const { f, F } = await yetki('sahip'); await yaz(['kullanicilar', 'paketler'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); if (durum === 'acik' && k.durum !== 'acik') await paketSinir(a, f, 'calisan'); k.durum = durum === 'acik' ? 'acik' : 'kapali'; if (k.durum !== 'acik') k.surum++; await a.koy('kullanicilar', k); }); await degisti(); },
    /* Gelemiyor: kalan işleri, yerine kim ve hangi saat önerisiyle döner */
    async gelemiyorOner(id, son) {
      const { F } = await yetki('sahip'); const B = bugun(); await planla(F, son > gunEkle(B, 14) ? son : gunEkle(B, 14));
      return oku(['siteler', 'isler', 'kullanicilar'], async a => {
        const S = esle(await a.firma('siteler', F)), C = await calisanlar(a, F), k = C.find(x => x.id === id); if (!k) throw new Hata('Kayıt bulunamadı.');
        const I = sirala((await a.tarih(F, B, son)).filter(gorunen)), dolu = {}, SURE = 60; for (const i of I) if (i.calisanId !== id && i.durum !== 'bitti') (dolu[`${i.calisanId}|${i.tarih}`] ||= []).push(dkOku(i.saat));
        const aday = C.filter(x => x.id !== id && x.durum === 'acik');
        const isler = I.filter(i => i.calisanId === id && (i.durum === 'bekliyor' || i.durum === 'tekrar')).map(i => {
          const bas = Math.max(dkOku(i.saat), i.tarih === B ? Math.ceil((simdiDk() + 15) / 15) * 15 : 0); let iyi = null;
          for (const c of aday.filter(x => !yokMu(x, i.tarih))) { const d = dolu[`${c.id}|${i.tarih}`] || []; let t = bas; while (t < 1425 && d.some(x => Math.abs(x - t) < SURE)) t += 15; if (!iyi || t < iyi.t || (t === iyi.t && d.length < iyi.n)) iyi = { c: c.id, t, n: d.length }; }
          if (iyi) { iyi.t = Math.min(iyi.t, 1425); (dolu[`${iyi.c}|${i.tarih}`] ||= []).push(iyi.t); }
          return { ...gorunum(i, S), onerKim: iyi?.c || '', onerSaat: dkYaz(iyi ? iyi.t : Math.min(bas, 1425)) };
        });
        return { ad: k.ad, isler, aday: aday.map(x => ({ id: x.id, ad: x.ad })) };
      });
    },
    async yokYaz(id, son) { const { F } = await yetki('sahip'); await yaz(['kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); k.yok = son ? { bas: bugun(), son } : null; await a.koy('kullanicilar', k); }); await degisti(); },

    async eksikler() { const { F } = await yetki('sahip'); return oku(['siteler', 'eksikler', 'kullanicilar'], async a => { const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)); return (await a.firma('eksikler', F)).sort((x, y) => (x.durum !== 'bekliyor') - (y.durum !== 'bekliyor') || y.an - x.an).map(e => { const { siteAd, blokAd } = siteBlok(S.get(e.siteId), e.blokId); return { ...e, yer: e.siteId ? siteAd + (blokAd ? `, ${blokAd}` : '') : 'Genel', calisanAd: K.get(e.calisanId)?.ad || '' }; }); }); },
    async eksikGonderildi(id, v) { const { F } = await yetki('sahip'); await yaz(['eksikler'], async a => { const e = benim(await a.al('eksikler', id), F); e.durum = v ? 'gonderildi' : 'bekliyor'; e.gonderme = v ? Date.now() : 0; await a.koy('eksikler', e); }); await degisti(); },
    async bildirimler() { const { f, F } = await yetki('sahip'); await denetle(F); return oku(['bildirimler'], async a => ({ ayar: f.bildirimAyar, liste: (await a.firma('bildirimler', F)).filter(b => b.aliciId === F).sort((x, y) => y.an - x.an).slice(0, 40) })); },
    async bildirimGoruldu() { const { F } = await yetki('sahip'); const n = await yaz(['bildirimler'], async a => { let s = 0; for (const b of await a.firma('bildirimler', F)) if (b.aliciId === F && !b.goruldu) { await a.koy('bildirimler', { ...b, goruldu: true }); s++; } return s; }); if (n) haber(); },
    async bildirimAyar(tur, v) { const { F } = await yetki('sahip'); await yaz(['firmalar'], async a => { const f = await a.al('firmalar', F); if (!(tur in f.bildirimAyar)) throw new Hata('Kayıt bulunamadı.'); f.bildirimAyar[tur] = !!v; await a.koy('firmalar', f); }); await degisti(); },
    async profil() { const { f } = await yetki('sahip'); return { unvan: f.unvan, telefon: f.telefon, vergiDairesi: f.vergiDairesi, vergiNo: f.vergiNo, iban: f.iban, logo: f.logo }; },
    async profilKaydet(v) { const { k, F } = await yetki('sahip'); const unvan = kes(v.unvan, 120); if (!unvan) throw new Hata('Firma unvanını yaz.'); if (v.logo) fotoUygun(v.logo); await yaz(['firmalar', 'ibanlar'], async a => { const f = await a.al('firmalar', F); if (kes(v.iban, 40) !== f.iban) await a.koy('ibanlar', { id: 'ib-' + jeton(), firmaId: F, iban: kes(v.iban, 40), an: Date.now(), kim: k.ad }); Object.assign(f, { unvan, telefon: v.telefon ? telYaz(kes(v.telefon, 20)) : '', vergiDairesi: kes(v.vergiDairesi, 60), vergiNo: kes(v.vergiNo, 20), iban: kes(v.iban, 40), logo: v.logo || '' }); await a.koy('firmalar', f); }); await degisti(); },

    /* ---------- kayıtlar: ödeme geçmişi, anlaşma, IBAN, fatura ---------- */
    async odemeler(siteId) { const { F } = await yetki('sahip'); return oku(['siteler', 'alacaklar', 'tahsilatlar', 'faturalar'], async a => { const S = esle(await a.firma('siteler', F)), A = esle(await a.firma('alacaklar', F)), Ft = esle(await a.firma('faturalar', F)); return odemeSira((await a.firma('tahsilatlar', F)).map(t => odemeGor(t, A, S, Ft)).filter(t => !siteId || t.siteId === siteId)); }); },
    async odemeKaydi(id) { const { f, F } = await yetki('sahip'); return oku(['siteler', 'alacaklar', 'tahsilatlar', 'faturalar'], async a => { const t = benim(await a.al('tahsilatlar', id), F), S = esle(await a.firma('siteler', F)), A = esle(await a.firma('alacaklar', F)), Ft = await a.firma('faturalar', F), o = odemeGor(t, A, S, esle(Ft)); return { ...o, unvan: f.unvan || f.ad, gecmis: t.gecmis, faturalar: Ft.filter(x => x.siteId === o.siteId && !x.iptal).sort((x, y) => y.gun.localeCompare(x.gun) || y.an - x.an).map(x => ({ id: x.id, no: x.no, gun: x.gun, tutar: x.tutar })) }; }); },
    async siteKayit(id) {
      await denetle((await yetki('sahip')).F); const odemeler = await sahip.odemeler(id), { F } = await yetki('sahip');
      return oku(['siteler', 'anlasmalar', 'faturalar', 'ibanlar', 'alacaklar'], async a => { const s = benim(await a.al('siteler', id), F), A = await a.firma('anlasmalar', F), g = odemeler.filter(o => !o.geri), ib = (await a.firma('ibanlar', F)).sort((x, y) => y.an - x.an)[0]; return { id, ad: s.ad, kapali: s.durum !== 'acik', iptaller: (await a.firma('alacaklar', F)).filter(x => x.siteId === id && x.iptal).map(x => ({ id: x.id, ad: borcAd(x), tutar: x.tutar, geri: x.iptal })).sort((x, y) => y.geri.an - x.geri.an), odemeler, toplam: yuvar(g.reduce((n, o) => n + o.tutar, 0)), sayi: g.length, anlasma: surumler(A, id)[0] || null, bekleyen: A.find(x => x.siteId === id && x.durum === 'bekliyor') || null, iban: ib?.iban ? { iban: ib.iban, gun: anGun(ib.an) } : null, fatura: (await a.firma('faturalar', F)).filter(x => x.siteId === id && !x.iptal).length }; });
    },
    async anlasma(siteId) { await denetle((await yetki('sahip')).F); const { F } = await yetki('sahip'); return oku(['siteler', 'anlasmalar', 'belgeler'], async a => { const s = benim(await a.al('siteler', siteId), F), A = await a.firma('anlasmalar', F), l = surumler(A, siteId); for (const x of l) x.belgeler = (await Promise.all(x.belgeler.map(b => a.al('belgeler', b)))).filter(Boolean); return { siteAd: s.ad, aylik: s.aylik, odemeGunu: s.odemeGunu, simdiki: l[0] || null, eskiler: l.slice(1), bekleyen: A.find(x => x.siteId === siteId && x.durum === 'bekliyor') || null, vazgecilen: A.filter(x => x.siteId === siteId && x.durum === 'vazgecildi').sort((x, y) => y.an - x.an) }; }); },
    /* ay: 'YYYY-AA', değişikliğin geçerli olduğu ilk ay */
    async anlasmaKaydet(siteId, { aylik, odemeGunu, ay }) {
      const { k, F } = await yetki('sahip'), dn = donemi(bugun()); if (!(aylik > 0)) throw new Hata('Aylık ücreti yaz.'); if (!(odemeGunu >= 1 && odemeGunu <= 31)) throw new Hata('Ödeme gününü seç.'); if (!/^\d{4}-\d\d$/.test(ay) || ay < dn) throw new Hata('Geçmiş ay seçilemez.');
      const r = await yaz(['siteler', 'anlasmalar', 'alacaklar', 'tahsilatlar'], async a => {
        const s = benim(await a.al('siteler', siteId), F); if (s.aylik === aylik && s.odemeGunu === odemeGunu) throw new Hata('Bir şey değişmedi.');
        for (const x of await a.firma('anlasmalar', F)) if (x.siteId === siteId && x.durum === 'bekliyor') { x.durum = 'vazgecildi'; await a.koy('anlasmalar', x); }
        if (ay > dn) { await a.koy('anlasmalar', { id: 'an-' + jeton(), firmaId: F, siteId, bas: `${ay}-01`, gunler: planGunleri(s), aylik, odemeGunu, durum: 'bekliyor', an: Date.now(), kim: k.ad, belgeler: [] }); return 'sonra'; }
        const g = s.odemeGunu !== odemeGunu; if (!(s.aylik > 0)) s.ilkDonem = vadeGunu(dn, odemeGunu) < bugun() ? sonrakiDonem(dn) : dn; s.aylik = aylik; s.odemeGunu = odemeGunu; await a.koy('siteler', s); await surumYaz(a, F, s, k.ad, `${dn}-01`); return await buAyBorc(a, F, s, g, k.ad) ? 'simdi' : 'odenmis';
      });
      await degisti(); await denetle(F); return r;
    },
    async anlasmaVazgec(id) { const { F } = await yetki('sahip'); await yaz(['anlasmalar'], async a => { const x = benim(await a.al('anlasmalar', id), F); if (x.durum !== 'bekliyor') throw new Hata('Bu değişiklik artık geçerli.'); x.durum = 'vazgecildi'; await a.koy('anlasmalar', x); }); await degisti(); },
    async kagitEkle(anlasmaId, veri) { const { F } = await yetki('sahip'); belgeUygun(veri); await yaz(['anlasmalar', 'belgeler'], async a => { const x = benim(await a.al('anlasmalar', anlasmaId), F); if ((await a.firma('belgeler', F)).filter(b => x.belgeler.includes(b.id) && !b.eski).length >= 12) throw new Hata('En çok 12 sayfa eklenir.'); const B = (await a.firma('belgeler', F)).filter(b => x.belgeler.includes(b.id) && !b.eski), id = 'bl-' + jeton(); await a.koy('belgeler', { id, firmaId: F, veri, ad: `${B.length + 1}. sayfa`, an: Date.now() }); x.belgeler.push(id); await a.koy('anlasmalar', x); }); await degisti(); },
    /* yanlış ya da eski sayfanın yerine yenisi konur, eskisi "eski" diye durur */
    async kagitDegistir(anlasmaId, belgeId, veri) { const { k, F } = await yetki('sahip'); belgeUygun(veri); await yaz(['anlasmalar', 'belgeler'], async a => { const x = benim(await a.al('anlasmalar', anlasmaId), F), b = benim(await a.al('belgeler', belgeId), F); if (!x.belgeler.includes(belgeId) || b.eski) throw new Hata('Kayıt bulunamadı.'); const id = 'bl-' + jeton(); await a.koy('belgeler', { id, firmaId: F, veri, ad: b.ad, an: Date.now() }); b.eski = { an: Date.now(), kim: k.ad }; await a.koy('belgeler', b); x.belgeler.splice(x.belgeler.indexOf(belgeId), 0, id); await a.koy('anlasmalar', x); }); await degisti(); },
    async ibanlar() { const { F } = await yetki('sahip'); return oku(['ibanlar'], async a => { const l = (await a.firma('ibanlar', F)).sort((x, y) => x.an - y.an); return l.map((x, n) => ({ id: x.id, iban: x.iban, kim: x.kim, bas: anGun(x.an), an: x.an, son: l[n + 1] ? anGun(l[n + 1].an) : '' })).reverse(); }); },
    async faturalar(siteId) { const { F } = await yetki('sahip'); return oku(['siteler', 'faturalar', 'tahsilatlar'], async a => { const s = benim(await a.al('siteler', siteId), F), T = gecerliler(await a.firma('tahsilatlar', F)); return { siteAd: s.ad, liste: (await a.firma('faturalar', F)).filter(x => x.siteId === siteId).sort((x, y) => y.gun.localeCompare(x.gun) || y.an - x.an).map(x => ({ id: x.id, no: x.no, gun: x.gun, tutar: x.tutar, kim: x.kim, iptal: x.iptal, belge: !!x.belgeId, odemeler: T.filter(t => t.faturaId === x.id).map(t => t.no) })) }; }); },
    async fatura(id) { const { F } = await yetki('sahip'); return oku(['siteler', 'faturalar', 'tahsilatlar', 'alacaklar', 'belgeler'], async a => { const x = benim(await a.al('faturalar', id), F), S = esle(await a.firma('siteler', F)), A = esle(await a.firma('alacaklar', F)), b = x.belgeId && await a.al('belgeler', x.belgeId); return { ...x, siteAd: S.get(x.siteId)?.ad || '', belge: b || null, eskiBelgeler: (await a.firma('belgeler', F)).filter(y => y.faturaId === id && y.eski).sort((y, z) => z.eski.an - y.eski.an), odemeler: odemeSira((await a.firma('tahsilatlar', F)).filter(t => t.faturaId === id).map(t => odemeGor(t, A, S, new Map([[id, x]])))) }; }); },
    async faturaEkle({ siteId, no, gun, tutar, belge, odemeId }) {
      const { k, F } = await yetki('sahip'); no = kes(no, 30); if (!no) throw new Hata('Fatura numarasını yaz.'); if (!/^\d{4}-\d\d-\d\d$/.test(gun) || gun > bugun()) throw new Hata('Fatura gününü seç.'); if (!(tutar > 0)) throw new Hata('Tutarı yaz.'); if (belge) belgeUygun(belge);
      const id = await yaz(['siteler', 'faturalar', 'belgeler', 'tahsilatlar', 'alacaklar'], async a => {
        benim(await a.al('siteler', siteId), F); if ((await a.firma('faturalar', F)).some(x => !x.iptal && x.no.toLocaleLowerCase('tr') === no.toLocaleLowerCase('tr'))) throw new Hata('Bu numarayla bir fatura kayıtlı.');
        const id2 = 'ft-' + jeton(), belgeId = belge ? 'bl-' + jeton() : ''; if (belge) await a.koy('belgeler', { id: belgeId, firmaId: F, veri: belge, ad: `Fatura ${no}`, an: Date.now() });
        await a.koy('faturalar', { id: id2, firmaId: F, siteId, no, gun, tutar: yuvar(tutar), belgeId, an: Date.now(), kim: k.ad, iptal: null });
        if (odemeId) await bagla(a, F, k, odemeId, id2); return id2;
      });
      await degisti(); return id;
    },
    async faturaBagla(odemeId, faturaId) { const { k, F } = await yetki('sahip'); await yaz(['tahsilatlar', 'faturalar', 'alacaklar'], a => bagla(a, F, k, odemeId, faturaId)); await degisti(); },
    /* dosya değişirse eskisi kayıtta ve görünür kalır */
    async faturaBelge(id, belge) { const { k, F } = await yetki('sahip'); belgeUygun(belge); await yaz(['faturalar', 'belgeler'], async a => { const x = benim(await a.al('faturalar', id), F); if (x.iptal) throw new Hata('Bu fatura iptal.'); if (x.belgeId) { const e = await a.al('belgeler', x.belgeId); await a.koy('belgeler', { ...e, id: e.id === 'bl-ornek-fatura' ? 'bl-' + jeton() : e.id, eski: { an: Date.now(), kim: k.ad }, faturaId: id }); } x.belgeId = 'bl-' + jeton(); await a.koy('belgeler', { id: x.belgeId, firmaId: F, veri: belge, ad: `Fatura ${x.no}`, an: Date.now() }); await a.koy('faturalar', x); }); await degisti(); },
    /* fatura kaydı da silinmez */
    async faturaIptal(id, sebep) { const { k, F } = await yetki('sahip'); sebep = kes(sebep, 120); if (!sebep) throw new Hata('Sebebini yaz.'); await yaz(['faturalar', 'tahsilatlar'], async a => { const x = benim(await a.al('faturalar', id), F); if (x.iptal) throw new Hata('Bu fatura zaten iptal.'); x.iptal = { an: Date.now(), kim: k.ad, sebep }; await a.koy('faturalar', x); for (const t of await a.firma('tahsilatlar', F)) if (t.faturaId === id) { t.faturaId = ''; t.gecmis.push(satir(k.ad, `Fatura ${x.no} iptal edildi`, sebep)); await a.koy('tahsilatlar', t); } }); await degisti(); },
    async uyelik() { const { f, F } = await yetki('sahip'); return oku(['uyelik', 'paketler'], async a => ({ liste: uyelikSira(await a.firma('uyelik', F)), paket: (await a.al('paketler', f.paketId)) || null, gecmis: (f.paketGecmis || []).slice().reverse(), denemeBitis: f.denemeBitis })); },

    async destekim() { const { F } = await yetki('sahip'); return oku(['destek'], async a => (await a.al('destek', F))?.mesajlar || []); },
    async destekYaz(metin) { const { F } = await yetki('sahip'); metin = kes(metin, 1000); if (!metin) throw new Hata('Sorunu yaz.'); await yaz(['destek'], async a => { const d = await a.al('destek', F) || { id: F, firmaId: F, mesajlar: [] }; d.mesajlar.push({ kim: 'firma', metin, an: Date.now() }); d.durum = 'yeni'; d.son = Date.now(); await a.koy('destek', d); }); await degisti(); }
  };

  const uyelikSira = l => l.sort((x, y) => y.gun.localeCompare(x.gun) || y.faturaNo.localeCompare(x.faturaNo) || x.firmaId.localeCompare(y.firmaId));
  async function bagla(a, F, k, odemeId, faturaId) { const t = benim(await a.al('tahsilatlar', odemeId), F), al = await a.al('alacaklar', t.alacakId), x = benim(await a.al('faturalar', faturaId), F); if (t.geri) throw new Hata('Bu ödeme geri alındı.'); if (x.iptal) throw new Hata('Bu fatura iptal.'); if (x.siteId !== al?.siteId) throw new Hata('Fatura başka bir siteye ait.'); if (t.faturaId === faturaId) return; const e = t.faturaId && await a.al('faturalar', t.faturaId); t.faturaId = faturaId; t.gecmis.push(satir(k.ad, e ? `Fatura ${e.no} yerine ${x.no} bağlandı` : `Fatura ${x.no} bağlandı`)); await a.koy('tahsilatlar', t); }

  /* ---------- yönetim: şifreleri ve apartmanların ödediği parayı HİÇ almaz ---------- */
  const firmaGor = async (a, f, P) => ({ id: f.id, ad: f.ad, durum: f.durum, telefon: f.telefon, acilis: f.acilis, paketId: f.paketId, paket: P.get(f.paketId)?.ad || '', ucret: P.get(f.paketId)?.ucret || 0, denemeBitis: f.denemeBitis, paketGecmis: (f.paketGecmis || []).slice().reverse(), site: (await a.firma('siteler', f.id)).filter(s => s.durum === 'acik').length, kisi: (await calisanlar(a, f.id)).filter(k => k.durum === 'acik').length, ilk: !(await a.al('kullanicilar', f.id))?.sifre });
  const YD = ['firmalar', 'paketler', 'siteler', 'kullanicilar', 'ayar'];
  const yonetim = {
    async firmalar() { await yetki('yonetim'); return oku(YD, async a => { const P = esle(await a.hepsi('paketler')), l = []; for (const f of (await a.hepsi('firmalar')).sort((x, y) => x.id - y.id)) l.push(await firmaGor(a, f, P)); return l; }); },
    async firma(id) { await yetki('yonetim'); return oku(YD, async a => { const f = await a.al('firmalar', id); if (!f) throw new Hata('Firma bulunamadı.'); return firmaGor(a, f, esle(await a.hepsi('paketler'))); }); },
    /* firmaların BİZE yaptığı üyelik ödemeleri; apartmanların ödediği para burada yoktur */
    async odemeler(firmaId) { await yetki('yonetim'); return oku(['uyelik', 'firmalar'], async a => { const F = (await a.hepsi('firmalar')).sort((x, y) => x.id - y.id), ad = new Map(F.map(f => [f.id, f.ad])); if (firmaId && !ad.has(firmaId)) throw new Hata('Firma bulunamadı.'); return { firmalar: F.map(f => ({ id: f.id, ad: f.ad })), liste: uyelikSira(firmaId ? await a.firma('uyelik', firmaId) : await a.hepsi('uyelik')).map(u => ({ ...u, ad: ad.get(u.firmaId) || '' })) }; }); },
    async firmaAc({ ad, telefon, paketId }) { await yetki('yonetim'); ad = kes(ad, 80); if (!ad) throw new Hata('Firma adını yaz.'); const kod = kodUret(), o = await ozetle(kod); const id = await yaz([...YD, 'destek'], async a => { if (!await a.al('paketler', paketId)) throw new Hata('Paket seç.'); const hep = await a.hepsi('firmalar'); if (hep.some(f => f.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new Hata('Bu adda bir firma var.'); const no = String(Math.max(1041, ...hep.map(f => +f.id)) + 1), t = Date.now(), gun = (await a.al('ayar', 'genel')).denemeGun; telefon = telefon ? telYaz(kes(telefon, 20)) : ''; await a.koy('firmalar', { id: no, ad, paketId, durum: 'acik', acilis: t, denemeBitis: gun ? gunEkle(bugun(), gun) : null, unvan: ad, telefon, vergiDairesi: '', vergiNo: '', iban: '', logo: '', bildirimAyar: { geciken: true, biten: true, eksik: true, odeme: true, aksam: false }, sonCalisan: 0, sonKayit: 0, paketGecmis: [(({ ad: pa, ucret }) => ({ ad: pa, ucret, bas: bugun() }))(await a.al('paketler', paketId))] }); await a.koy('kullanicilar', { id: no, firmaId: no, rol: 'sahip', ad, telefon, durum: 'acik', sifre: null, tekKod: o, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: t }); return no; }); await degisti(); return { id, kod, ad }; },
    async firmaKod(id) { await yetki('yonetim'); const kod = kodUret(), o = await ozetle(kod); const ad = await yaz(['kullanicilar'], async a => { const k = await a.al('kullanicilar', id); if (k?.rol !== 'sahip') throw new Hata('Firma bulunamadı.'); await yeniKod(a, k, o); return k.ad; }); await degisti(); return { id, kod, ad }; },
    async firmaDurum(id, durum) { await yetki('yonetim'); await yaz(['firmalar'], async a => { const f = await a.al('firmalar', id); if (!f) throw new Hata('Firma bulunamadı.'); f.durum = durum === 'acik' ? 'acik' : 'kapali'; await a.koy('firmalar', f); }); await degisti(); },
    async firmaPaket(id, paketId) { await yetki('yonetim'); await yaz(['firmalar', 'paketler'], async a => { const f = await a.al('firmalar', id); if (!f || !await a.al('paketler', paketId)) throw new Hata('Paket seç.'); f.paketId = paketId; paketIsle(f, await a.al('paketler', paketId)); await a.koy('firmalar', f); }); await degisti(); },
    async paketler() { await yetki('yonetim'); return oku(['paketler', 'firmalar', 'ayar'], async a => { const F = await a.hepsi('firmalar'); return { denemeGun: (await a.al('ayar', 'genel')).denemeGun, liste: (await a.hepsi('paketler')).sort((x, y) => x.sira - y.sira).map(p => ({ ...p, firma: F.filter(f => f.paketId === p.id).length })) }; }); },
    async paketKaydet({ id, ad, ucret, site, calisan: cs }) { await yetki('yonetim'); ad = kes(ad, 30); if (!ad) throw new Hata('Paket adını yaz.'); if (!(ucret >= 0)) throw new Hata('Ücreti yaz.'); await yaz(['paketler', 'firmalar'], async a => { const hep = await a.hepsi('paketler'), e = hep.find(p => p.id === id); if (hep.some(p => p.id !== id && p.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new Hata('Bu adda bir paket var.'); const p = { id: e?.id || 'p' + jeton(6), sira: e?.sira || Math.max(0, ...hep.map(x => x.sira)) + 1, ad, ucret, site: Math.floor(site) || 0, calisan: Math.floor(cs) || 0 }; await a.koy('paketler', p); if (e) for (const f of await a.hepsi('firmalar')) if (f.paketId === p.id) { paketIsle(f, p); await a.koy('firmalar', f); } }); await degisti(); },
    async denemeGunYaz(n) { await yetki('yonetim'); if (!(n >= 0 && n <= 365)) throw new Hata('0 ile 365 arası bir sayı yaz.'); await yaz(['ayar'], a => a.koy('ayar', { id: 'genel', denemeGun: Math.floor(n) })); await degisti(); },
    async destekler() { await yetki('yonetim'); return oku(['destek', 'firmalar', 'paketler'], async a => { const F = esle(await a.hepsi('firmalar')), P = esle(await a.hepsi('paketler')); return (await a.hepsi('destek')).sort((x, y) => (x.durum !== 'yeni') - (y.durum !== 'yeni') || y.son - x.son).map(d => { const f = F.get(d.firmaId); return { ...d, ad: f?.ad || '', telefon: f?.telefon || '', paket: P.get(f?.paketId)?.ad || '' }; }); }); },
    async destekSayi() { await yetki('yonetim'); return oku(['destek'], async a => (await a.hepsi('destek')).filter(d => d.durum === 'yeni').length); },
    async destekCevap(id, metin) { await yetki('yonetim'); metin = kes(metin, 1000); if (!metin) throw new Hata('Cevabını yaz.'); await yaz(['destek'], async a => { const d = await a.al('destek', id); if (!d) throw new Hata('Kayıt bulunamadı.'); d.mesajlar.push({ kim: 'yonetim', metin, an: Date.now() }); d.durum = 'cozuldu'; await a.koy('destek', d); }); await degisti(); },
    async destekDurum(id, durum) { await yetki('yonetim'); await yaz(['destek'], async a => { const d = await a.al('destek', id); if (!d) throw new Hata('Kayıt bulunamadı.'); d.durum = durum === 'yeni' ? 'yeni' : 'cozuldu'; await a.koy('destek', d); }); await degisti(); }
  };
  return { ...herkes, calisan, sahip, yonetim };
})();
