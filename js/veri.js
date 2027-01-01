'use strict';
/* VERİ KATMANI
   Sayfalar yalnız Veri.* işlevlerini çağırır; hepsi async. Gerçek sunucu gelince YALNIZ bu dosya değişir.
   Sunucu gibi davranır: her çağrıda kimin girdiğine bakar, kayıtları onun firmasına ve rolüne göre süzer,
   çalışana para bilgisi ve başka çalışanın işini hiç vermez. Hata() mesajı kullanıcıya gösterilir. */
const Veri = (() => {
  const AD = 'temizlik-deneme', KIRACI = ['kullanicilar', 'siteler', 'isler', 'fotolar', 'alacaklar', 'tahsilatlar', 'eksikler', 'bildirimler', 'destek', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik', 'ekipler', 'mesailer', 'giderler', 'makbuzlar', 'davetler'];
  const DEPO = ['ayar', 'firmalar', 'paketler', 'oturumlar', ...KIRACI];
  const GEC_DK = 15; // bu kadar dakika geçince "gecikti"

  /* ---------- depo ---------- */
  let vt;
  const soz = r => new Promise((c, k) => { r.onsuccess = () => c(r.result); r.onerror = () => k(r.error); });
  function ac() {
    return vt ||= new Promise((c, k) => {
      const r = indexedDB.open(AD, 3); // 2 → 3: ekip, süre, gider, makbuz; eski depolar ve içindekiler yerinde kalır
      r.onupgradeneeded = () => { for (const d of DEPO) if (!r.result.objectStoreNames.contains(d)) { const s = r.result.createObjectStore(d, { keyPath: 'id' }); if (KIRACI.includes(d)) s.createIndex('firma', 'firmaId'); if (d === 'isler') s.createIndex('tarih', ['firmaId', 'tarih']); if (d === 'fotolar' || d === 'mesailer') s.createIndex('is', 'isId'); } };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); vt = null; }; c(r.result); };
      r.onerror = () => k(r.error);
    }).catch(e => { vt = null; throw e; });
  }
  /* KESİN KURAL: bu depolardan hiçbir rol hiçbir kaydı silemez. Yanlış kayıt işaretlenir, değişen belgenin eskisi durur.
     Tek istisna giriş ekranındaki "Deneme verisini sıfırla". */
  const KALICI = ['firmalar', 'siteler', 'kullanicilar', 'alacaklar', 'tahsilatlar', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik', 'ekipler', 'mesailer', 'giderler', 'makbuzlar'];
  async function islem(depolar, kip, f, kur) {
    const isaretle = kip === 'readwrite' && !kur && depolar.some(d => KALICI.includes(d)); let isaretli = false; if (isaretle && !depolar.includes('ayar')) depolar = [...depolar, 'ayar'];
    const t = (await ac()).transaction(depolar, kip), s = d => t.objectStore(d);
    const bitti = new Promise((c, k) => { t.oncomplete = c; t.onabort = () => k(t.error?.name === 'QuotaExceededError' ? new Hata('Cihazda yer kalmadı. Biraz yer aç, tekrar dene.') : t.error || new Error('Kayıt tamamlanmadı')); });
    bitti.catch(() => { });
    const a = {
      al: (d, id) => soz(s(d).get(id)), hepsi: d => soz(s(d).getAll()), firma: (d, f2) => soz(s(d).index('firma').getAll(f2)),
      async koy(d, v) {
        // kişinin yazdığı kayıtla aynı işlemde işaretlenir: uygulama o an kapansa bile ertesi gün örnek veri bunun üstüne kurulmaz
        if (isaretle && !isaretli && KALICI.includes(d) && d !== 'firmalar' && d !== 'kullanicilar' && !(d === 'alacaklar' && v.tur !== 'elle' && !v.gecmis) && !(d === 'giderler' && v.kok)) { isaretli = true; const o = await soz(s('ayar').get('ornek')); if (o && !o.degisti) await soz(s('ayar').put({ ...o, degisti: true })); }
        return soz(s(d).put(v));
      },
      sil: (d, id) => { if (KALICI.includes(d)) throw new Hata('Bu kayıt silinemez.'); return soz(s(d).delete(id)); }, bosalt: d => { if (!kur) throw new Hata('Kayıtlar silinemez.'); return soz(s(d).clear()); },
      tarih: (f2, a1, a2) => soz(s('isler').index('tarih').getAll(IDBKeyRange.bound([f2, a1], [f2, a2]))), foto: id => soz(s('fotolar').index('is').getAll(id)), mesai: id => soz(s('mesailer').index('is').getAll(id)),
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
  const epDuz = s => String(s ?? '').trim().toLowerCase();
  async function kimlik(id) { return oku(['kullanicilar', 'firmalar'], async a => { const k = String(id).includes('@') ? (await a.hepsi('kullanicilar')).find(x => x.eposta && x.eposta === epDuz(id)) : await a.al('kullanicilar', idDuz(id)); return [k, k && await a.al('firmalar', k.firmaId)]; }); }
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
  /* Ekip işi: calisanId ekip başıdır, ekip herkesin kimliğidir. Tek kişilik işte ekip boştur. */
  const bende = (i, id) => i.calisanId === id || !!i.ekip?.includes(id), kisileri = i => i.ekip?.length ? i.ekip : [i.calisanId], planKim = p => p.ekipId || p.calisanId;
  const TEK = id => ({ calisanId: id, ekipId: '', ekip: null, ekipAd: '' }), ekipAtama = e => ({ calisanId: e.basi, ekipId: e.id, ekip: e.uyeler.slice(), ekipAd: e.ad });
  const atama = (p, E) => { const e = p.ekipId && E.get(p.ekipId); return e && e.durum === 'acik' && e.uyeler.length ? ekipAtama(e) : TEK(p.calisanId); };
  /* Süre: kapıdaki kodla girişten çıkışa. bina = içeride birinin olduğu süre, emek = herkesin süresinin toplamı */
  const mesaiDok = (i, M) => M.length ? M.slice().sort((x, y) => x.giris - y.giris) : i.giris ? [{ id: `is:${i.id}`, isId: i.id, siteId: i.siteId, calisanId: i.calisanId, ad: '', tarih: i.tarih, giris: i.giris, cikis: i.durum === 'suruyor' ? 0 : i.cikis, duzeltme: [], ekleyen: '' }] : [];
  function sureHesap(L) { const k = L.filter(m => m.cikis > m.giris); let bina = 0, son = 0; for (const m of k) { if (m.cikis <= son) continue; bina += m.cikis - Math.max(son, m.giris); son = m.cikis; } return { bina, emek: k.reduce((n, m) => n + m.cikis - m.giris, 0), acik: L.some(m => !m.cikis) }; }
  const icerdeMi = (i, M, id) => i.durum === 'suruyor' && (M.length ? M.some(m => m.calisanId === id && !m.cikis) : i.calisanId === id);
  const bitirirMi = (i, M, id) => icerdeMi(i, M, id) && (!i.ekip || i.calisanId === id || !icerdeMi(i, M, i.calisanId));
  const SUPHE = 10 * 36e5, supheli = m => m.cikis ? m.cikis - m.giris > SUPHE && !m.duzeltme.length : m.tarih < bugun();
  const grupla = (l, f) => { const g = new Map(); for (const x of l) { const k = f(x); if (g.has(k)) g.get(k).push(x); else g.set(k, [x]); } return g; };
  const siteBlok = (s, blokId) => { const b = s?.bloklar.find(x => x.id === blokId) || s?.eskiBloklar?.find(x => x.id === blokId); return { siteAd: s?.ad || 'Silinmiş yer', blokAd: b?.ad || '' }; };
  const gecMi = i => i.durum === 'bekliyor' && (i.tarih < bugun() || (i.tarih === bugun() && dkOku(i.saat) + GEC_DK < simdiDk()));
  /* plan saatinden bu yana kaç dakika geçti: -1 henüz saati gelmedi */
  const gecDk = i => i.durum !== 'bekliyor' || i.tarih > bugun() ? -1 : i.tarih < bugun() ? 1440 : Math.max(-1, simdiDk() - dkOku(i.saat));
  const bugunluk = i => i.tarih === bugun() || (i.tarih < bugun() && (i.durum === 'tekrar' || i.durum === 'suruyor'));
  function gorunum(i, S, K, sahip) {
    const s = S.get(i.siteId), { siteAd, blokAd } = siteBlok(s, i.blokId), k = K?.get(i.calisanId);
    const g = { id: i.id, siteId: i.siteId, blokId: i.blokId, tarih: i.tarih, saat: i.saat, durum: i.durum, calisanId: i.calisanId, calisanAd: i.ekipAd || k?.ad || '', ekipId: i.ekipId || '', ekip: i.ekip || null, yapilacak: i.yapilacak, giris: i.giris, cikis: i.cikis, fotoIstek: i.fotoIstek, eksikler: i.eksikler, not: i.not, onay: i.onay, tekrarNot: i.tekrarNot, tekrarGiris: i.tekrarGiris || 0, ekAd: i.ekAd, gidis: i.gidis || '', yeni: i.yeni, siteAd, blokAd, adres: s.bilgi?.adres || '', gec: gecMi(i), gecDk: gecDk(i) };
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
  /* aynı kapıda günde iki iş varsa saati şimdiye yakın olan */
  const yakinIs = l => l[0]?.durum === 'bekliyor' ? l.filter(i => i.durum === 'bekliyor').sort((x, y) => Math.abs(dkOku(x.saat) - simdiDk()) - Math.abs(dkOku(y.saat) - simdiDk()))[0] : l[0];
  const yeniIs = (F, s, blokId, tarih, saat, calisanId, ek) => ({ id: `v-${s.id}-${blokId}-${tarih}`, firmaId: F, siteId: s.id, blokId, tarih, saat, calisanId, durum: 'bekliyor', kaynak: 'plan', yapilacak: s.isler.map(x => ({ ad: IS_UZUN[x] || x, tamam: 0 })), giris: 0, cikis: 0, fotoIstek: null, eksikler: [], not: '', onay: '', tekrarNot: '', ekAd: '', ucret: 0, alacakta: false, yeni: false, ekipId: '', ekip: null, ekipAd: '', ...ek });
  /* günde ikinci, üçüncü gidiş: { id, saat, gunler, calisanId, ekipId?, bas, son ('' = hep sürer), an, kapali } */
  const ekGidisler = s => (s.ekGidis || []).filter(g => !g.kapali), gidisOlur = (g, t) => g.gunler.includes(haftaGun(t)) && t >= g.bas && (!g.son || t <= g.son);
  const planSatir = (s, i) => i.gidis ? ekGidisler(s).find(g => g.id === i.gidis && gidisOlur(g, i.tarih)) : s.plan.find(x => x.gun === haftaGun(i.tarih));
  const blokSaat = (s, p, i) => dkYaz(dkOku(p.saat) + i * (s.blokDk || 60));
  async function planla(F, son) {
    const an = `${F}|${bugun()}|${son}`; if (planHazir.has(an)) return;
    const [S, I, E] = await oku(['siteler', 'isler', 'ekipler'], async a => [await a.firma('siteler', F), await a.tarih(F, bugun(), son), esle(await a.firma('ekipler', F))]);
    const var_ = new Set(I.map(i => i.id)), yeni = [];
    for (const s of S) if (s.durum === 'acik' && s.plan.length) for (let t = bugun(); t <= son; t = gunEkle(t, 1)) for (const p of s.plan) if (p.gun === haftaGun(t)) s.bloklar.forEach((b, i) => {
      const saat = blokSaat(s, p, i), v = yeniIs(F, s, b.id, t, saat, p.calisanId, atama(p, E));
      if (!var_.has(v.id) && !(t === bugun() && dkOku(saat) <= simdiDk() && anGun(s.acilis) === t)) yeni.push(v);
    });
    for (const s of S) if (s.durum === 'acik') for (const g of ekGidisler(s)) for (let t = g.bas > bugun() ? g.bas : bugun(); t <= son && (!g.son || t <= g.son); t = gunEkle(t, 1)) if (gidisOlur(g, t)) s.bloklar.forEach((b, i) => {
      const saat = blokSaat(s, g, i), v = yeniIs(F, s, b.id, t, saat, g.calisanId, atama(g, E)); v.id += `-${g.id}`; v.gidis = g.id;
      if (!var_.has(v.id) && !(t === bugun() && dkOku(saat) <= simdiDk() && anGun(g.an) === t)) yeni.push(v);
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
    const [f, S, I, A, T, K, M, G] = await oku(['firmalar', 'siteler', 'isler', 'alacaklar', 'tahsilatlar', 'kullanicilar', 'mesailer', 'giderler'], async a => [await a.al('firmalar', F), esle(await a.firma('siteler', F)), await a.tarih(F, B, B), await a.firma('alacaklar', F), await a.firma('tahsilatlar', F), esle(await a.firma('kullanicilar', F)), (await a.firma('mesailer', F)).filter(supheli), await a.firma('giderler', F)]);
    const yA = [], yB = [], ids = new Set(A.map(x => x.id)), d = f.bildirimAyar;
    const bild = (id, tur, baslik, alt, an, yol) => yB.push({ id, firmaId: F, aliciId: F, tur, baslik, alt, an, goruldu: false, yol });
    for (const s of S.values()) if (s.durum === 'acik' && s.aylik > 0 && s.ilkDonem <= dn) { const id = `ay-${s.id}-${dn}`; if (!ids.has(id)) yA.push({ id, firmaId: F, siteId: s.id, donem: dn, tur: 'aylik', ad: '', tutar: s.aylik, vade: vadeGunu(dn, s.odemeGunu), isId: '' }); }
    if (d.geciken) for (const i of I) if (gecMi(i)) { const g = gorunum(i, S, K); bild(`b-gec-${i.id}-${i.saat}-${i.calisanId}`, 'geciken', `${g.ad} gecikti`, `${g.calisanAd} ${saatte(i.saat)} gelmeliydi`, new Date(`${B}T${i.saat}`).getTime() + GEC_DK * 6e4, `#/is/${i.id}`); }
    if (d.odeme) for (const a of [...A, ...yA]) if (a.vade <= B && !a.iptal) { const kalan = yuvar(a.tutar - gecerliler(T).filter(t => t.alacakId === a.id).reduce((x, t) => x + t.tutar, 0)), ge = gunFark(B, a.vade); if (kalan > 0) bild(`b-ode-${a.id}-${ge ? 'gec' : 'gun'}`, 'odeme', `${kisalt(S.get(a.siteId)?.ad || '')} ${ge ? 'ödemesi gecikti' : 'ödeme günü bugün'}`, `${ge ? `${ge} gün oldu, ` : ''}${para(kalan)} TL`, Math.min(simdi, new Date(`${B}T09:00`).getTime()), `#/odeme/${a.id}`); }
    if (d.aksam && simdiDk() >= 19 * 60) { const l = I.filter(gorunen), bi = l.filter(i => i.durum === 'bitti').length; if (l.length) bild(`b-aksam-${B}`, 'aksam', 'Bugünün özeti', `${l.length} işin ${bi} tanesi bitti`, new Date(`${B}T19:00`).getTime(), '#/bugun'); }
    if (d.geciken) for (const m of M) bild(`b-cikis-${m.id}`, 'saat', `${adinEk(m.ad || K.get(m.calisanId)?.ad || 'Çalışan')} çıkışı yazılmamış`, `${S.get(m.siteId)?.ad || ''}, ${gunAy(m.tarih)}`, simdi, `#/duzelt/${m.id}`);
    for (const s of S.values()) if (s.durum === 'acik') for (const g of ekGidisler(s)) if (g.son && g.son >= B && g.son <= gunEkle(B, 7)) bild(`b-gidis-${s.id}-${g.id}-${g.son}`, 'gidis', `${s.ad}, ${saatY(g.saat)} gidişi bitiyor`, `Son gün ${gunTam(g.son)}. Sürecekse tarihi uzat.`, simdi, `#/site/${s.id}/gidis/${g.id}`);
    const yG = [], gi = new Set(G.map(x => x.id)); for (const g of G) if (g.tekrar && !g.geri && !g.kok) for (let n = sonrakiDonem(donemi(g.gun)); n <= dn; n = sonrakiDonem(n)) { const gun = vadeGunu(n, +g.gun.slice(8)), id = `${g.id}-${n}`; if (gun <= B && !gi.has(id)) yG.push({ ...g, id, kok: g.id, gun, an: simdi, belgeId: '', tekrar: false, gecmis: [{ an: simdi, kim: 'Kendiliğinden', ne: 'Her ay tekrar eden gider yazıldı' }] }); }
    if (yA.length || yB.length || yG.length) await yaz(['alacaklar', 'bildirimler', 'giderler'], async a => { for (const x of yG) await a.yoksa('giderler', x); for (const x of yA) await a.yoksa('alacaklar', x); for (const x of yB) await a.yoksa('bildirimler', x); });
  }
  /* çalışana "yeni iş" haberi */
  async function isHaberi(a, F, S, calisanId, isler, baslik) {
    const B = bugun(), hep = isler.every(i => i.tarih === B);
    await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: calisanId, tur: 'yeniis', baslik: baslik || `${hep ? 'Bugün sana' : 'Sana'} ${isler.length} iş eklendi`, alt: isler.map(i => `${gorunum(i, S).kisa} ${hep ? '' : kucukGun(gunSoz(i.tarih)) + ' '}${saatY(i.saat)}`).join(', '), an: Date.now(), goruldu: false, yol: '' });
  }
  const herkeseHaber = async (a, F, S, i, isler, baslik) => { for (const c of kisileri(i)) await isHaberi(a, F, S, c, isler, baslik); };
  const aktifCalisan = async (a, F, id) => { const k = await a.al('kullanicilar', id); if (!k || k.firmaId !== F || k.rol !== 'calisan' || k.durum !== 'acik') throw new Hata('Çalışan seç.'); return k; };
  /* kim: çalışan ya da ekip kimliği ('grup-…') */
  const kimCoz = async (a, F, kim) => { if (!String(kim).startsWith('grup-')) return TEK((await aktifCalisan(a, F, kim)).id); const e = await a.al('ekipler', kim); if (!e || e.firmaId !== F || e.durum !== 'acik' || !e.uyeler.length) throw new Hata('Ekip seç.'); return ekipAtama(e); };
  const benim = (x, F) => { if (!x || x.firmaId !== F) throw new Hata('Kayıt bulunamadı.'); return x; };
  const kes = (s, n = 200) => String(s ?? '').trim().slice(0, n);
  const fotoUygun = v => { if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v)) throw new Hata('Fotoğraf alınamadı, tekrar dene.'); return v; };

  /* Eski sürümün verisini geçirir: hiçbir kayıt silinmez, yalnız eksik alan ve örnek geçmiş eklenir. Tek işlemde, ya hep ya hiç. */
  async function gecir() {
    if ((await oku(['ayar'], a => a.al('ayar', 'sema')))?.surum >= 3) return;
    await yaz(DEPO, async a => {
      const eskiSema = (await a.al('ayar', 'sema'))?.surum || 1; if (eskiSema >= 3) return; if (eskiSema >= 2) { await gecir3(a); return; }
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
      await gecir3(a);
    }, true);
  }
  /* 3. sürüm: örnek firmaya örnek ekip, giderler ve makbuzlar eklenir; kişinin yazdığı hiçbir şeye dokunulmaz */
  async function gecir3(a) {
    const f = await a.al('firmalar', '1042'), B = bugun();
    if (f && await a.al('siteler', 'gunes') && await a.al('siteler', 'yildiz')) {
      const ge = ornekHesap(B); for (const d of ['giderler', 'makbuzlar']) for (const x of ge[d]) await a.yoksa(d, x); f.sonMakbuz = ge.sonMakbuz; f.sonFatura = ge.sonFatura;
      if (f.sonCalisan === 2 && !await a.al('siteler', 'deniz')) { const e = ornekEkip(B, false); for (const d of ['kullanicilar', 'siteler', 'ekipler', 'isler', 'mesailer', 'fotolar', 'anlasmalar']) for (const x of e[d]) await a.yoksa(d, x); f.sonCalisan = 5; }
      await a.koy('firmalar', f);
    }
    await a.koy('ayar', { id: 'sema', surum: 3 });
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
    async denemeDurumu() { const [o, g] = await oku(['ayar'], async a => [await a.al('ayar', 'ornek'), await a.al('ayar', 'genel')]); return { eski: !!o && o.gun !== bugun(), gun: o?.gun, gun2: g?.denemeGun || 0 }; },
    async sifirla(sessiz) { const V = await ornekVeri(ozetle); await yaz(DEPO, async a => { for (const d of DEPO) { await a.bosalt(d); for (const x of V[d] || []) await a.koy(d, x); } }, true); oturum = null; dep(0).removeItem('oturum'); dep(1).removeItem('oturum'); if (!sessiz) haber(); },
    async ben() { const { k, f } = await yetki(); return { id: k.id, rol: k.rol, ad: k.ad, eposta: k.eposta || '', sifreli: !!k.sifre, paketsiz: k.rol === 'sahip' && !f.paketId, bitti: !!f?.iptal && f.iptal.bitis < bugun(), bildirim: k.bildirim, firmaAd: f?.unvan || f?.ad || '', firmaTel: f?.telefon || '', logo: f?.logo || '' }; },
    oturumVar: () => !!oturum,
    async giris(id, sifre, hatirla) {
      if (!idDuz(id) || !sifre) throw new Hata('E-postanı ya da ID’ni ve şifreni yaz.');
      const [k, f] = await kimlik(id);
      if (!k) { await ozetle(sifre); throw new Hata('E-posta, ID ya da şifre yanlış.'); }
      kilitli(k);
      if (k.tekKod && rakam(sifre).length === 6 && /^[\d\s]+$/.test(sifre) && await uyar(rakam(sifre), k.tekKod)) { acikMi(k, f); return 'ilk'; }
      if (!k.sifre || !await uyar(sifre, k.sifre)) { await yanlis(k); throw new Hata('E-posta, ID ya da şifre yanlış.'); }
      acikMi(k, f); return oturumAc(k, hatirla);
    },
    /* YALNIZ DENEME: tek dokunuşla giriş. Gerçek sürümde silinecek. */
    async denemeGiris(id, hatirla = false) { if (!DENEME_GIRIS.some(g => g.id === id)) throw new Hata('Kayıt bulunamadı.'); const [k, f] = await kimlik(id); if (!k) throw new Hata('Bu kişi bu cihazda yok. Deneme verisini sıfırlarsan gelir.'); acikMi(k, f); return oturumAc(k, hatirla); },
    /* YALNIZ DENEME: kapıda kâğıt olmadığı için kodun sayısını gösterir. */
    async denemeKapiSayisi(isId) { const { k, F } = await yetki('calisan'); return oku(['isler', 'siteler'], async a => { const i = benim(await a.al('isler', isId), F); if (!bende(i, k.id)) return ''; return (await a.al('siteler', i.siteId)).bloklar.find(b => b.id === i.blokId)?.sayi || ''; }); },
    async kodDogru(id, kod) { await kodBak(id, kod); },
    async ilkGiris(id, kod, sifre, hatirla) {
      sifreUygun(sifre); const k = await kodBak(id, kod), o = await ozetle(sifre);
      const g = await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); if (x.tekKod?.ozet !== k.tekKod.ozet) throw new Hata('Bu kod daha önce kullanıldı.'); x.sifre = o; x.tekKod = null; x.surum++; await a.koy('kullanicilar', x); return x; });
      await degisti(); return oturumAc(g, hatirla);
    },
    /* Firma kendisi üye olur; ID'yi yalnız uygulamanın içi kullanır */
    async uyeOl({ ad, eposta, sifre }) {
      ad = kes(ad, 80); eposta = epDuz(eposta); if (!ad) throw new Hata('Firmanın adını yaz.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(eposta) || eposta.length > 120) throw new Hata('E-posta adresini doğru yaz.'); sifreUygun(sifre); const o = await ozetle(sifre), t = Date.now();
      const k = await yaz(['firmalar', 'kullanicilar'], async a => {
        if ((await a.hepsi('kullanicilar')).some(x => x.eposta === eposta)) throw new Hata('Bu e-postayla üye olunmuş. “Zaten üyeyim”den gir.');
        const no = String(Math.max(1041, ...(await a.hepsi('firmalar')).map(f => +f.id)) + 1);
        await a.koy('firmalar', { id: no, ad, paketId: '', durum: 'acik', acilis: t, denemeBitis: null, unvan: ad, telefon: '', vergiDairesi: '', vergiNo: '', iban: '', logo: '', bildirimAyar: { geciken: true, biten: true, eksik: true, odeme: true, aksam: false }, sonCalisan: 0, sonKayit: 0, paketGecmis: [] });
        const y = { id: no, firmaId: no, rol: 'sahip', ad, eposta, telefon: '', durum: 'acik', sifre: o, tekKod: null, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: t }; await a.koy('kullanicilar', y); return y;
      });
      await degisti(); return oturumAc(k, true);
    },
    /* Çalışan daveti: tek kullanımlık bağlantı, 3 gün */
    async davetBak(j) { return oku(['davetler', 'kullanicilar', 'firmalar', 'ekipler'], async a => { const d = /^[a-z0-9]{20,40}$/.test(j) && await a.al('davetler', j); if (!d) return { durum: 'yok' }; const k = await a.al('kullanicilar', d.calisanId), f = await a.al('firmalar', d.firmaId); const durum = d.kullanildi ? 'kullanildi' : d.iptal || k?.durum !== 'acik' || f?.durum !== 'acik' ? 'iptal' : d.bitis < Date.now() ? 'gecti' : 'acik'; return { durum, tel: f?.telefon || '', ...(durum === 'acik' ? { ad: k.ad, firmaAd: f.unvan || f.ad, ekipAd: (await a.firma('ekipler', d.firmaId)).find(e => e.durum === 'acik' && e.uyeler.includes(k.id))?.ad || '' } : {}) }; }); },
    async davetKabul(j) {
      if ((await herkes.davetBak(j)).durum !== 'acik') throw new Hata('Bu davet artık geçerli değil. Firmandan yeni davet iste.'); if (oturum) await herkes.cikis();
      const k = await yaz(['davetler', 'kullanicilar'], async a => { const d = await a.al('davetler', j); if (!d || d.kullanildi || d.iptal) throw new Hata('Bu davet artık geçerli değil. Firmandan yeni davet iste.'); d.kullanildi = Date.now(); await a.koy('davetler', d); const x = await a.al('kullanicilar', d.calisanId); x.katildi = Date.now(); x.surum++; await a.koy('kullanicilar', x); return x; });
      await degisti(); return oturumAc(k, true);
    },
    async cikis() { const j = oturum; oturum = null; if (j) await yaz(['oturumlar'], a => a.sil('oturumlar', j)); dep(0).removeItem('oturum'); if (dep(1).getItem('oturum') === j) dep(1).removeItem('oturum'); },
    async sifreDegistir(eski, yeni) { const { k } = await yetki(); kilitli(k); sifreUygun(yeni); if (!await uyar(eski, k.sifre || await ozetle(jeton()))) { await yanlis(k); throw new Hata('Şimdiki şifren yanlış.'); } const o = await ozetle(yeni); await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); x.sifre = o; await a.koy('kullanicilar', x); }); await degisti(); },
    async bildirimAc(v) { const { k } = await yetki(); await yaz(['kullanicilar'], async a => { const x = await a.al('kullanicilar', k.id); x.bildirim = !!v; await a.koy('kullanicilar', x); }); await degisti(); }
  };

  /* ---------- çalışan ---------- */
  const isimiBul = async (a, F, k, id) => { const i = benim(await a.al('isler', id), F); if (!bende(i, k.id) || !gorunen(i)) throw new Hata('Bu iş artık sende değil.'); return i; };
  const icerdeSart = async (a, i, k) => { const M = await a.mesai(i.id); if (!icerdeMi(i, M, k.id)) throw new Hata('Önce kapıdaki kodu okut.'); return M; };
  const mesaiYeni = (F, i, k, giris, ek) => ({ id: 'm-' + jeton(), firmaId: F, isId: i.id, siteId: i.siteId, calisanId: k.id || '', ad: k.ad, tarih: anGun(giris), giris, cikis: 0, ekleyen: '', duzeltme: [], ...ek });
  const benimDurum = (g, i, M, id) => { const be = M.filter(m => m.calisanId === id); g.icerde = icerdeMi(i, M, id); g.ciktim = !g.icerde && i.durum === 'suruyor' && be.length > 0; return g; };
  const ekipAdlari = (i, K) => i.ekip ? i.ekip.map(x => ({ id: x, ad: K.get(x)?.ad || '', basi: x === i.calisanId })) : [];
  /* bir ayın özeti: gün, iş, saat. Para yoktur. */
  async function ayHesap(a, F, k, ay) {
    const M = (await a.firma('mesailer', F)).filter(m => m.calisanId === k.id && m.tarih.startsWith(ay)), var_ = new Set((await a.firma('mesailer', F)).map(m => m.isId)), S = esle(await a.firma('siteler', F));
    for (const i of await a.tarih(F, `${ay}-01`, `${ay}-31`)) if (i.calisanId === k.id && !var_.has(i.id) && i.durum === 'bitti') M.push(...mesaiDok(i, []));
    const t = l => ({ gun: new Set(l.map(m => m.tarih)).size, is: new Set(l.map(m => m.isId)).size, ms: l.reduce((n, m) => n + Math.max(0, m.cikis - m.giris), 0) }), son = vadeGunu(ay, 31), haftalar = [];
    for (let b = `${ay}-01`; b <= son;) { const s = [gunEkle(haftaBasi(b), 6), son].sort()[0]; haftalar.push({ bas: b, son: s, ...t(M.filter(m => m.tarih >= b && m.tarih <= s)) }); b = gunEkle(s, 1); }
    let yok = 0; const sinir = [son, bugun()].sort()[0]; for (let g = `${ay}-01`; g <= sinir; g = gunEkle(g, 1)) if ((k.yoklar || []).some(y => g >= y.bas && g <= y.son)) yok++;
    return { ay, ...t(M), haftalar: haftalar.filter(x => x.bas <= sinir), yok, duzeltme: M.filter(m => m.duzeltme.length).sort((x, y) => x.giris - y.giris).map(m => ({ id: m.id, tarih: m.tarih, siteAd: S.get(m.siteId)?.ad || '', giris: m.giris, cikis: m.cikis, son: m.duzeltme[m.duzeltme.length - 1] })) };
  }
  const yerlerden = s => { const l = [['Giriş kapısının fotoğrafını çek', 'Giriş kapısı'], ['Merdivenlerin fotoğrafını çek', 'Merdiven']]; if (s.isler.includes('Asansör')) l.push(['Asansörün fotoğrafını çek', 'Asansör']); for (let n = 1; n <= Math.min(30, s.kat || 0); n++) l.push([`${n}. katın fotoğrafını çek`, `${n}. kat`]); const [metin, etiket] = l[rastgele(l.length)]; return { metin, etiket }; };
  const calisan = {
    async bugunIslerim() {
      const { k, f, F } = await yetki('calisan'); await denetle(F); const B = bugun();
      return oku(['siteler', 'isler', 'bildirimler', 'mesailer', 'kullanicilar'], async a => {
        const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), I = []; for (const i of sirala((await a.firma('isler', F)).filter(i => bende(i, k.id) && gorunen(i) && bugunluk(i)))) { const g = benimDurum(gorunum(i, S), i, await a.mesai(i.id), k.id); g.kisiler = ekipAdlari(i, K); g.sureDk = S.get(i.siteId)?.blokDk || 60; if (!(g.ciktim && i.tarih < B)) I.push(g); }
        const b = k.bildirim ? (await a.firma('bildirimler', F)).filter(x => x.aliciId === k.id && !x.goruldu).sort((x, y) => x.an - y.an) : [];
        return { ad: k.ad, tel: f.telefon, tarih: B, isler: I, bildirimler: b, yok: yokMu(k, B) ? k.yok : null, ekipAd: I.find(g => g.ekipId)?.calisanAd || '' };
      });
    },
    async haftam(p) { const { k, F } = await yetki('calisan'); await planla(F, gunEkle(bugun(), 14)); return oku(['siteler', 'isler'], async a => { const S = esle(await a.firma('siteler', F)); return sirala((await a.tarih(F, p, gunEkle(p, 6))).filter(i => bende(i, k.id) && gorunen(i))).map(i => gorunum(i, S)); }); },
    async isim(id) {
      const { k, f, F } = await yetki('calisan');
      return oku(['siteler', 'isler', 'fotolar', 'mesailer', 'kullanicilar'], async a => {
        const i = await isimiBul(a, F, k, id), s = await a.al('siteler', i.siteId), M = await a.mesai(id), K = esle(await a.firma('kullanicilar', F)), g = benimDurum(gorunum(i, new Map([[s.id, s]])), i, M, k.id);
        g.basi = i.calisanId === k.id; g.bitirir = bitirirMi(i, M, k.id); g.ekipUye = ekipAdlari(i, K); g.sureDk = s.blokDk; g.sure = sureHesap(mesaiDok(i, M)); g.burada = mesaiDok(i, M).map(m => ({ id: m.id, calisanId: m.calisanId, ad: m.ad || K.get(m.calisanId)?.ad || '', giris: m.giris, cikis: m.cikis, elle: !!m.ekleyen, ben: m.calisanId === k.id }));
        g.yapilacak = i.yapilacak.map(y => ({ ...y, kimAd: y.kim ? K.get(y.kim)?.ad || '' : '', alanAd: y.alan ? K.get(y.alan)?.ad || '' : '' })); if (i.ekip && g.basi) g.eklenebilir = [...K.values()].filter(x => x.rol === 'calisan' && x.durum === 'acik' && !M.some(m => m.calisanId === x.id && !m.cikis)).map(x => ({ id: x.id, ad: x.ad }));
        g.fotolar = (await a.foto(id)).sort((x, y) => x.an - y.an); g.tel = f.telefon; g.bugunluk = bugunluk(i);
        g.bilgi = bugunluk(i) && i.durum !== 'bitti' && s.calisanGorsun ? { sifre: s.bilgi.sifre, anahtar: s.bilgi.anahtar, oda: s.bilgi.oda, not: s.bilgi.not } : null;
        return g;
      });
    },
    /* Kapı kodu: kare koddaki uzun kod ya da altındaki 6 rakam. Sonuç: girdi | surer | baska | yanlis | once | bitmis */
    async kapi(kod, beklenen, kabul) {
      const { k, F } = await yetki('calisan'); await planla(F, gunEkle(bugun(), 14)); kod = String(kod).trim(); const sayi = rakam(kod);
      const r = await yaz(['siteler', 'isler', 'mesailer'], async a => {
        let s, b; for (const x of await a.firma('siteler', F)) for (const y of x.bloklar) if (y.kod === kod || (sayi.length === 6 && /^[\d\s]+$/.test(kod) && y.sayi === sayi)) { s = x; b = y; }
        if (!s) return { durum: 'yanlis' };
        const I = (await a.firma('isler', F)).filter(i => bende(i, k.id) && gorunen(i) && bugunluk(i)), S = new Map([[s.id, s]]);
        const bu = sirala(I.filter(i => i.siteId === s.id && i.blokId === b.id)); if (!bu.length) return { durum: 'yanlis' };
        const i = bu.find(x => x.id === beklenen && x.durum !== 'bitti') || bu.find(x => x.durum === 'suruyor') || yakinIs(bu.filter(x => x.durum !== 'bitti'));
        if (!i) return { durum: 'bitmis', is: gorunum(bu[0], S) };
        const M = await a.mesai(i.id); if (icerdeMi(i, M, k.id)) return { durum: 'surer', is: gorunum(i, S) };
        for (const x of I) if (x.id !== i.id && icerdeMi(x, await a.mesai(x.id), k.id)) return { durum: 'once', is: gorunum(x, esle(await a.firma('siteler', F))) };
        if (!kabul && i.durum === 'bekliyor' && dkOku(i.saat) - simdiDk() > 120 && bu.some(x => x.id !== i.id && x.tarih === i.tarih && x.durum === 'bitti')) return { durum: 'erken', is: gorunum(i, S) }; // günün ikinci gidişi: yanlışlıkla erken başlamasın
        if (beklenen && i.id !== beklenen && !kabul) return { durum: 'baska', is: gorunum(i, S) };
        const t = Date.now();
        if (i.durum !== 'suruyor') { // ilk gelen işi başlatır, ekipten sonra gelenler yalnız kendi girişini yazar
          if (i.durum === 'tekrar') { i.tekrarGiris = t; if (!M.length) for (const m of mesaiDok(i, [])) await a.koy('mesailer', { ...m, id: 'm-' + jeton(), firmaId: F }); } else i.giris = t;
          i.durum = 'suruyor'; i.cikis = 0; i.yeni = false; i.fotoIstek = yerlerden(s); await a.koy('isler', i);
        }
        await a.koy('mesailer', mesaiYeni(F, i, k, t));
        return { durum: 'girdi', an: t, is: gorunum(i, S) };
      });
      if (r.durum === 'girdi') await degisti(); return r;
    },
    async isaretle(id, n, v) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'mesailer'], async a => { const i = await isimiBul(a, F, k, id), y = i.yapilacak[n]; await icerdeSart(a, i, k); if (y) { y.tamam = v ? Date.now() : 0; y.kim = v ? k.id : ''; y.alan = ''; } await a.koy('isler', i); }); await degisti(); },
    /* ekipte: "Ben yaparım" */
    async ustlen(id, n, v) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'mesailer'], async a => { const i = await isimiBul(a, F, k, id), y = i.yapilacak[n]; await icerdeSart(a, i, k); if (!y || y.tamam) throw new Hata('Bu iş yapıldı.'); if (v && y.alan && y.alan !== k.id) throw new Hata('Bunu ekipten biri aldı.'); y.alan = v ? k.id : ''; await a.koy('isler', i); }); await degisti(); },
    /* ekip başı işleri dağıtır: [{ n, kim }] */
    async dagit(id, liste) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'mesailer'], async a => { const i = await isimiBul(a, F, k, id), M = await icerdeSart(a, i, k); if (i.calisanId !== k.id) throw new Hata('İşi ekip başı dağıtır.'); for (const { n, kim } of liste) { const y = i.yapilacak[n]; if (!y || y.tamam) continue; if (kim && !M.some(m => m.calisanId === kim && !m.cikis)) throw new Hata('Bu kişi içeride değil.'); y.alan = kim || ''; } await a.koy('isler', i); }); await degisti(); },
    /* ekip başı, telefonu olmayanı içeri yazar */
    async kisiEkle(id, { calisanId, ad }) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'mesailer', 'kullanicilar'], async a => { const i = await isimiBul(a, F, k, id), M = await icerdeSart(a, i, k); if (!i.ekip || i.calisanId !== k.id) throw new Hata('Kişiyi ekip başı ekler.'); let x = { id: '', ad: kes(ad, 40) }; if (calisanId) { const c = await aktifCalisan(a, F, calisanId); x = { id: c.id, ad: c.ad }; } if (!x.ad) throw new Hata('Kişiyi seç ya da adını yaz.'); if (M.some(m => !m.cikis && (x.id ? m.calisanId === x.id : m.ad === x.ad))) throw new Hata('Bu kişi zaten içeride.'); await a.koy('mesailer', mesaiYeni(F, i, x, Date.now(), { ekleyen: k.ad })); }); await degisti(); },
    /* erken çıkan kendi çıkışını yazar; ekip başı telefonu olmayanınkini yazar */
    async ciktim(id, mesaiId) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'mesailer'], async a => { const i = await isimiBul(a, F, k, id), M = await icerdeSart(a, i, k), m = mesaiId ? M.find(x => x.id === mesaiId && x.ekleyen && i.calisanId === k.id) : M.find(x => x.calisanId === k.id && !x.cikis); if (!m || m.cikis) throw new Hata('Kayıt bulunamadı.'); if (!mesaiId && !M.some(x => x.id !== m.id && !x.cikis && x.calisanId && !x.ekleyen)) throw new Hata('Son çıkan sensin. “Bitirdik”e bas.'); m.cikis = Date.now(); await a.koy('mesailer', m); for (const y of i.yapilacak) if (y.alan && y.alan === m.calisanId && !y.tamam) y.alan = ''; await a.koy('isler', i); }); await degisti(); },
    async gelemiyorum(neden) { const { k, F } = await yetki('calisan'); neden = kes(neden, 120); await yaz(['kullanicilar', 'bildirimler'], async a => { const x = await a.al('kullanicilar', k.id), B = bugun(); x.yok = { bas: B, son: B, neden }; (x.yoklar ||= []).push({ bas: B, son: B, neden, kim: k.ad }); await a.koy('kullanicilar', x); await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: F, tur: 'gelemiyor', baslik: `${k.ad} bugün gelemiyor`, alt: neden || 'Sebep yazmadı', an: Date.now(), goruldu: false, yol: `#/gelemiyor/${k.id}` }); }); await degisti(); },
    async geliyorum() { const { k, F } = await yetki('calisan'); await yaz(['kullanicilar', 'bildirimler'], async a => { const x = await a.al('kullanicilar', k.id); yokBitir(x); await a.koy('kullanicilar', x); await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: F, tur: 'gelemiyor', baslik: `${k.ad} bugün geliyor`, alt: '“Gelemiyorum”dan vazgeçti', an: Date.now(), goruldu: false, yol: '#/ekip' }); }); await degisti(); },
    async ayim(ay) { const { k, F } = await yetki('calisan'); if (!/^\d{4}-\d\d$/.test(ay || '')) ay = donemi(bugun()); return oku(['mesailer', 'isler', 'siteler'], a => ayHesap(a, F, k, ay)); },
    async fotoEkle(id, { veri, etiket }) { const { k, F } = await yetki('calisan'); fotoUygun(veri); await yaz(['isler', 'fotolar', 'mesailer'], async a => { const i = await isimiBul(a, F, k, id); await icerdeSart(a, i, k); if ((await a.foto(id)).length >= 20) throw new Hata('Bir işe en çok 20 fotoğraf eklenir.'); etiket = kes(etiket, 40); await a.koy('fotolar', { id: 'f-' + jeton(), firmaId: F, isId: id, etiket, veri, an: Date.now(), istek: etiket === i.fotoIstek?.etiket, kim: k.ad }); }); await degisti(); },
    async fotoSil(id, fotoId) { const { k, F } = await yetki('calisan'); await yaz(['isler', 'fotolar'], async a => { const i = await isimiBul(a, F, k, id), f = benim(await a.al('fotolar', fotoId), F); if (i.durum !== 'suruyor' || f.isId !== id) throw new Hata('Bu fotoğraf artık silinemez.'); await a.sil('fotolar', fotoId); }); await degisti(); },
    async taslak(id, { eksikler, not }) { const { k, F } = await yetki('calisan'); await yaz(['isler'], async a => { const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') return; i.eksikler = eksikler.map(x => kes(x, 40)).slice(0, 20); i.not = kes(not, 500); await a.koy('isler', i); }); },
    async bitir(id, { eksikler, not }) {
      const { k, f, F } = await yetki('calisan'); eksikler = eksikler.map(x => kes(x, 40)).filter(Boolean).slice(0, 20);
      await yaz(['isler', 'siteler', 'eksikler', 'alacaklar', 'bildirimler', 'mesailer'], async a => {
        const i = await isimiBul(a, F, k, id); if (i.durum !== 'suruyor') throw new Hata('Bu iş zaten bitmiş.'); const M = await icerdeSart(a, i, k); if (!bitirirMi(i, M, k.id)) throw new Hata('İşi ekip başı bitirir. Çıkıyorsan “Ben çıktım”a bas.');
        const s = await a.al('siteler', i.siteId), t = Date.now(); if (M.length) for (const m of M) { if (!m.cikis) { m.cikis = t; await a.koy('mesailer', m); } } else await a.koy('mesailer', { ...mesaiYeni(F, i, k, i.tekrarGiris || i.giris), cikis: t }); for (const y of i.yapilacak) y.alan = ''; const g = gorunum(i, new Map([[s.id, s]]));
        i.durum = 'bitti'; i.cikis = t; i.onay = ''; i.eksikler = eksikler; i.not = kes(not, 500); await a.koy('isler', i);
        const bild = (bid, tur, baslik, alt, yol) => f.bildirimAyar[tur] && a.koy('bildirimler', { id: bid, firmaId: F, aliciId: F, tur, baslik, alt, an: t, goruldu: false, yol });
        await bild(`b-biten-${id}`, 'biten', `${g.ad} bitti`, `${i.ekipAd || k.ad}, onayını bekliyor`, `#/is/${id}`);
        if (eksikler.length) { const e = await a.al('eksikler', `e-${id}`); if (e?.durum !== 'gonderildi') { await a.koy('eksikler', { id: `e-${id}`, firmaId: F, siteId: s.id, blokId: i.blokId, isId: id, calisanId: k.id, maddeler: eksikler, foto: '', an: t, durum: 'bekliyor', gonderme: 0 }); await bild(`b-eksik-${id}`, 'eksik', `${listele(eksikler)} bitti`, g.ad, '#/eksikler'); } }
        if (i.kaynak === 'ek' && i.alacakta && i.ucret > 0) { const B = bugun(); let v = vadeGunu(donemi(B), s.odemeGunu || 1); if (v < B) v = vadeGunu(sonrakiDonem(donemi(B)), s.odemeGunu || 1); await a.yoksa('alacaklar', { id: `ek-${id}`, firmaId: F, siteId: s.id, donem: donemi(B), tur: 'ek', ad: i.ekAd, tutar: i.ucret, vade: v, isId: id }); }
      });
      await degisti();
    },
    async yerlerim() { const { k, F } = await yetki('calisan'); return oku(['siteler', 'isler'], async a => { const I = new Set((await a.tarih(F, gunEkle(bugun(), -14), gunEkle(bugun(), 14))).filter(i => bende(i, k.id) && gorunen(i)).map(i => i.siteId)); return (await a.firma('siteler', F)).filter(s => I.has(s.id) && s.durum === 'acik').map(s => ({ id: s.id, ad: s.ad })); }); },
    async eksiklerim() { const { k, F } = await yetki('calisan'); return oku(['eksikler', 'siteler'], async a => { const S = esle(await a.firma('siteler', F)); return (await a.firma('eksikler', F)).filter(e => e.calisanId === k.id).sort((x, y) => y.an - x.an).slice(0, 10).map(e => ({ id: e.id, maddeler: e.maddeler, an: e.an, durum: e.durum, yer: S.get(e.siteId)?.ad || 'Genel' })); }); },
    async eksikBildir({ siteId, maddeler, foto }) {
      const { k, f, F } = await yetki('calisan'); maddeler = maddeler.map(x => kes(x, 40)).filter(Boolean); if (!maddeler.length) throw new Hata('Ne bittiğini seç.'); if (foto) fotoUygun(foto);
      await yaz(['eksikler', 'siteler', 'bildirimler'], async a => { const s = siteId ? benim(await a.al('siteler', siteId), F) : null, id = 'e-' + jeton(), t = Date.now(); await a.koy('eksikler', { id, firmaId: F, siteId: s?.id || '', blokId: '', isId: '', calisanId: k.id, maddeler, foto: foto || '', an: t, durum: 'bekliyor', gonderme: 0 }); if (f.bildirimAyar.eksik) await a.koy('bildirimler', { id: 'b-' + id, firmaId: F, aliciId: F, tur: 'eksik', baslik: `${listele(maddeler)} bitti`, alt: `${s?.ad || 'Genel'}, ${k.ad}`, an: t, goruldu: false, yol: '#/eksikler' }); });
      await degisti();
    },
    async gordum() { const { k, F } = await yetki('calisan'); await yaz(['bildirimler', 'isler'], async a => { for (const b of await a.firma('bildirimler', F)) if (b.aliciId === k.id && !b.goruldu) await a.koy('bildirimler', { ...b, goruldu: true }); for (const i of await a.firma('isler', F)) if (bende(i, k.id) && i.yeni) await a.koy('isler', { ...i, yeni: false }); }); await degisti(); }
  };

  /* ---------- şirket sahibi ---------- */
  const borcDurum = (a, T, S) => { const t = T.filter(x => x.alacakId === a.id), alinan = yuvar(gecerliler(t).reduce((n, x) => n + x.tutar, 0)), s = S.get(a.siteId); return { ...a, siteAd: s?.ad || '', alinan, kalan: yuvar(a.tutar - alinan), gec: gunFark(bugun(), a.vade), odemeler: t.sort((x, y) => y.an - x.an), baslik: borcAd(a) }; };
  const calisanlar = async (a, F) => (await a.firma('kullanicilar', F)).filter(k => k.rol === 'calisan').sort((x, y) => x.acilis - y.acilis || x.id.localeCompare(y.id, 'tr', { numeric: true }));
  const yokMu = (k, t) => !!k.yok && t >= k.yok.bas && t <= k.yok.son;
  const siteGor = s => ({ id: s.id, ad: s.ad, bloklar: s.bloklar, plan: s.plan, blokDk: s.blokDk, isler: s.isler, kat: s.kat, aylik: s.aylik, odemeGunu: s.odemeGunu, durum: s.durum, bilgi: s.bilgi, calisanGorsun: s.calisanGorsun, ekGidis: ekGidisler(s) });
  async function paketSinir(a, f, ne) { const p = await a.al('paketler', f.paketId), sin = p?.[ne] || 0; if (!sin) return; const n = ne === 'site' ? (await a.firma('siteler', f.id)).filter(s => s.durum === 'acik').length : (await calisanlar(a, f.id)).filter(k => k.durum === 'acik').length; if (n >= sin) throw new Hata(`${p.ad} paket ${sin} ${ne === 'site' ? 'binaya' : 'çalışana'} kadar. Menü, Üyeliğim sayfasından paketini büyüt.`); }
  function yokBitir(k) { const B = bugun(), y = (k.yoklar || []).filter(x => x.bas <= B && x.son >= B).pop(); if (y) { if (y.bas === B) k.yoklar.splice(k.yoklar.indexOf(y), 1); else y.son = gunEkle(B, -1); } k.yok = null; }
  /* bekleyen işleri sitenin yeni planına uydurur; başlamış ve bitmişlere dokunmaz. Döner: işi değişen çalışanlar */
  async function isleriUydur(a, F, s, eski) {
    const haberli = new Set(), B = bugun(), E = esle(await a.firma('ekipler', F)), ekle = i => kisileri(i).forEach(c => haberli.add(c));
    for (const i of await a.tarih(F, B, '9999-12-31')) if (i.siteId === s.id && i.durum === 'bekliyor' && i.kaynak !== 'ek') {
      const p = planSatir(s, i), ep = planSatir(eski, i), n = s.bloklar.findIndex(b => b.id === i.blokId);
      if (n < 0 || (i.kaynak === 'plan' && (!i.elle || i.gidis) && !p)) { await a.sil('isler', i.id); ekle(i); continue; }
      if (i.kaynak === 'plan' && p) { if (ep && planKim(p) !== planKim(ep)) { ekle(i); Object.assign(i, atama(p, E)); ekle(i); i.yeni = i.tarih === B; } if (!ep || p.saat !== ep.saat || s.blokDk !== eski.blokDk) { if (i.saat !== blokSaat(s, p, n)) ekle(i); i.saat = blokSaat(s, p, n); } }
      i.yapilacak = s.isler.map(x => ({ ad: IS_UZUN[x] || x, tamam: 0 })); await a.koy('isler', i);
    }
    return haberli;
  }
  const planHaberi = async (a, F, haberli, ad) => { for (const c of haberli) await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: c, tur: 'plan', baslik: 'Takvimin değişti', alt: ad, an: Date.now(), goruldu: false, yol: '' }); };
  /* ekip değişince bekleyen işleri ve planı ona uydurur */
  async function ekipYay(a, F, e) {
    const acik = e.durum === 'acik' && e.uyeler.length > 0;
    for (const s of await a.firma('siteler', F)) { let d = false; for (const p of s.plan) if (p.ekipId === e.id) { if (e.basi) p.calisanId = e.basi; if (!acik) delete p.ekipId; d = true; } for (const p of s.ekGidis || []) if (p.ekipId === e.id) { if (e.basi) p.calisanId = e.basi; if (!acik) delete p.ekipId; d = true; } if (d) await a.koy('siteler', s); }
    for (const i of await a.tarih(F, bugun(), '9999-12-31')) if (i.ekipId === e.id && i.durum === 'bekliyor') { if (!acik) Object.assign(i, TEK(e.basi)); else if (!i.elle) Object.assign(i, ekipAtama(e)); else i.ekipAd = e.ad; await a.koy('isler', i); }
  }
  async function ekiptenCik(a, F, id) { for (const e of await a.firma('ekipler', F)) if (e.durum === 'acik' && e.uyeler.includes(id)) { e.uyeler = e.uyeler.filter(x => x !== id); if (e.basi === id) e.basi = e.uyeler[0] || id; if (!e.uyeler.length) e.durum = 'kapali'; await a.koy('ekipler', e); await ekipYay(a, F, e); } }
  /* ayrılan çalışanın üstünde kalan plan satırları ve tek seferlik işler */
  async function sahipsizler(a, F) {
    const K = esle(await a.firma('kullanicilar', F)), S = await a.firma('siteler', F), SM = esle(S), yok = id => { const k = K.get(id); return !k || k.durum !== 'acik'; }, l = [];
    for (const s of S) if (s.durum === 'acik') for (const p of s.plan) if (!p.ekipId && yok(p.calisanId)) l.push({ id: `p|${s.id}|${p.gun}`, siteId: s.id, gun: p.gun, saat: p.saat, ad: s.ad, eskiId: p.calisanId, eskiAd: K.get(p.calisanId)?.ad || '', bloklar: s.bloklar.length });
    for (const s of S) if (s.durum === 'acik') for (const g of ekGidisler(s)) if (!g.ekipId && yok(g.calisanId) && !(g.son && g.son < bugun())) l.push({ id: `e|${s.id}|${g.id}`, siteId: s.id, gidis: g.id, gun: g.gunler[0], gunler: g.gunler, saat: g.saat, ad: s.ad, eskiId: g.calisanId, eskiAd: K.get(g.calisanId)?.ad || '', bloklar: s.bloklar.length });
    for (const i of sirala((await a.firma('isler', F)).filter(i => (i.durum === 'tekrar' || (i.durum === 'bekliyor' && i.tarih >= bugun())) && !i.ekip && yok(i.calisanId)))) if (!l.some(p => p.siteId === i.siteId && (p.gidis || '') === (i.gidis || '') && (p.gunler || [p.gun]).includes(haftaGun(i.tarih)) && p.eskiId === i.calisanId && i.durum === 'bekliyor')) l.push({ id: `i|${i.id}`, isId: i.id, siteId: i.siteId, gun: haftaGun(i.tarih), tarih: i.tarih, saat: i.saat, ad: gorunum(i, SM).ad, eskiId: i.calisanId, eskiAd: K.get(i.calisanId)?.ad || '' });
    return l.sort((x, y) => x.gun - y.gun || x.saat.localeCompare(y.saat));
  }
  /* hesap: bir firmanın giren çıkan parası, p: 'YYYY-AA' ya da 'YYYY' */
  const GELIR_AD = 'Temizlik geliri';
  async function hareketler(a, F) {
    const S = esle(await a.firma('siteler', F)), A = esle(await a.firma('alacaklar', F)), K = esle(await a.firma('kullanicilar', F)), l = [];
    for (const t of gecerliler(await a.firma('tahsilatlar', F))) { const x = A.get(t.alacakId); l.push({ id: t.id, yon: 'gelir', tur: GELIR_AD, gun: t.gun, an: t.an, tutar: t.tutar, ad: S.get(x?.siteId)?.ad || 'Silinmiş yer', alt: borcAd(x), yol: `#/kayit/${t.id}` }); }
    for (const g of await a.firma('giderler', F)) if (!g.geri) l.push({ id: g.id, yon: g.yon, tur: g.tur, gun: g.gun, an: g.an, tutar: g.tutar, ad: g.tur, alt: [g.not, K.get(g.calisanId)?.ad, S.get(g.siteId)?.ad].filter(Boolean).join(', '), yol: `#/gider/${g.id}` });
    for (const u of await a.firma('uyelik', F)) if (u.durum === 'alindi') l.push({ id: u.id, yon: 'gider', tur: 'Uygulama üyeliği', gun: u.gun, an: new Date(`${u.gun}T09:00`).getTime(), tutar: u.tutar, ad: 'Uygulama üyeliği', alt: `${u.paket} paket`, yol: '#/uyelik' });
    return l.sort((x, y) => y.gun.localeCompare(x.gun) || y.an - x.an || y.id.localeCompare(x.id));
  }
  const topl = l => yuvar(l.reduce((n, x) => n + x.tutar, 0));
  const turTopla = l => [...grupla(l, x => x.tur)].map(([tur, x]) => ({ tur, tutar: topl(x), sayi: x.length })).sort((x, y) => y.tutar - x.tutar);
  const gunUygun = g => { if (!/^\d{4}-\d\d-\d\d$/.test(g) || gunYaz(gunOku(g)) !== g || g > bugun()) throw new Hata('Günü seç. Gelecek gün olamaz.'); };
  const davetYaz = async (a, F, k) => { for (const d of await a.firma('davetler', F)) if (d.calisanId === k.id && !d.kullanildi && !d.iptal) await a.koy('davetler', { ...d, iptal: Date.now() }); const id = jeton(24), t = Date.now(); await a.koy('davetler', { id, firmaId: F, calisanId: k.id, an: t, bitis: t + 3 * 864e5, kullanildi: 0, iptal: 0 }); return id; };
  const ucretDuz = u => { const tur = ['aylik', 'gunluk', 'saatlik'].includes(u?.tur) ? u.tur : 'aylik', tutar = +u?.tutar || 0; if (tutar < 0) throw new Hata('Ücret eksi olamaz.'); return { tur, tutar: yuvar(tutar) }; };
  const mesaiBul = async (a, F, id) => { if (!id.startsWith('is:')) return benim(await a.al('mesailer', id), F); const i = benim(await a.al('isler', id.slice(3)), F), m = mesaiDok(i, await a.mesai(i.id)).find(x => x.id === id); if (!m) throw new Hata('Kayıt bulunamadı.'); return { ...m, firmaId: F }; };
  const sahip = {
    async bugunku() {
      const { F } = await yetki('sahip'); await denetle(F);
      return oku(['siteler', 'isler', 'kullanicilar', 'fotolar', 'eksikler', 'alacaklar', 'tahsilatlar', 'bildirimler', 'mesailer', 'ekipler'], async a => {
        const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), hep = (await a.firma('isler', F)).filter(gorunen), I = sirala(hep.filter(bugunluk)).map(i => gorunum(i, S, K, true));
        const MS = await a.firma('mesailer', F), duzelt = MS.filter(supheli).map(m => ({ id: m.id, ad: m.ad || K.get(m.calisanId)?.ad || '', tarih: m.tarih, siteAd: S.get(m.siteId)?.ad || '' }));
        const ekipler = (await a.firma('ekipler', F)).filter(e => e.durum === 'acik').map(e => {
          let on = 0, kay = 0; const isler = I.filter(i => i.ekipId === e.id).map(i => {
            const p = dkOku(i.saat), dk = S.get(i.siteId)?.blokDk || 60, B2 = i.tarih === bugun(), dkOf = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); }; let durum, saat;
            if (i.durum === 'bitti') { on = dkOf(i.cikis); durum = 'bitti'; saat = dkYaz(on); } else if (i.durum === 'suruyor') { const g = B2 ? dkOf(i.giris) : p; on = Math.max(simdiDk(), g + dk); durum = 'suruyor'; saat = dkYaz(g); } else { const bas = Math.max(p, on, simdiDk() > p ? simdiDk() : 0); on = bas + dk; durum = 'bekliyor'; saat = dkYaz(bas); }
            if (B2) kay = Math.max(0, on - p - dk); return { id: i.id, ad: i.kisa, durum, saat };
          });
          return { id: e.id, ad: e.ad, kay, isler };
        }).filter(e => e.isler.length);
        const sahipsiz = (await sahipsizler(a, F)).length;
        const onay = []; for (const i of sirala(hep.filter(x => x.durum === 'bitti' && !x.onay))) onay.push({ ...gorunum(i, S, K, true), sure: sureHesap(mesaiDok(i, MS.filter(m => m.isId === i.id))), fotolar: (await a.foto(i.id)).sort((x, y) => x.an - y.an) });
        const T = await a.firma('tahsilatlar', F), A = (await a.firma('alacaklar', F)).filter(x => !x.iptal).map(x => borcDurum(x, T, S));
        return { isler: I, onay, ekipler, duzelt, sahipsiz, eksik: (await a.firma('eksikler', F)).filter(e => e.durum === 'bekliyor').length, kalan: yuvar(A.reduce((n, x) => n + Math.max(0, x.kalan), 0)), siteSayi: S.size, calisanSayi: [...K.values()].filter(k => k.rol === 'calisan').length, bildirim: (await a.firma('bildirimler', F)).filter(b => b.aliciId === F && !b.goruldu).length };
      });
    },
    async sayilar() { const { F } = await yetki('sahip'); return oku(['bildirimler', 'eksikler'], async a => ({ bildirim: (await a.firma('bildirimler', F)).filter(b => b.aliciId === F && !b.goruldu).length, eksik: (await a.firma('eksikler', F)).filter(e => e.durum === 'bekliyor').length })); },
    async hafta(p) { const { F } = await yetki('sahip'); const son = gunEkle(p, 6), sin = gunEkle(bugun(), 62); await planla(F, son < gunEkle(bugun(), 14) ? gunEkle(bugun(), 14) : son > sin ? sin : son); return oku(['siteler', 'isler', 'kullanicilar'], async a => { const S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), I = sirala((await a.tarih(F, p, son)).filter(gorunen)).map(i => gorunum(i, S, K, true)); return { isler: I, calisanlar: (await calisanlar(a, F)).filter(k => k.durum === 'acik' || I.some(i => bende(i, k.id))).map(k => ({ id: k.id, ad: k.ad })) }; }); },
    async is(id) { const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'kullanicilar', 'fotolar', 'mesailer'], async a => { const i = benim(await a.al('isler', id), F), S = esle(await a.firma('siteler', F)), K = esle(await a.firma('kullanicilar', F)), M = mesaiDok(i, await a.mesai(id)); return { ...gorunum(i, S, K, true), iptal: !gorunen(i), planDk: S.get(i.siteId)?.blokDk || 0, sure: sureHesap(M), uyeler: ekipAdlari(i, K), mesailer: M.map(m => ({ id: m.id, ad: m.ad || K.get(m.calisanId)?.ad || 'Çalışan', giris: m.giris, cikis: m.cikis, elle: m.ekleyen, duzeltme: m.duzeltme, supheli: supheli(m) })), yapilacak: i.yapilacak.map(y => ({ ...y, kimAd: i.ekip && y.kim ? K.get(y.kim)?.ad || '' : '' })), fotolar: (await a.foto(id)).sort((x, y) => x.an - y.an) }; }); },
    async onayla(id) { const { F } = await yetki('sahip'); await yaz(['isler', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum !== 'bitti') throw new Hata('İş henüz bitmedi.'); i.onay = 'onay'; await a.koy('isler', i); const b = await a.al('bildirimler', `b-biten-${id}`); if (b) await a.koy('bildirimler', { ...b, goruldu: true }); }); await degisti(); },
    async tekrarIste(id, not) { const { F } = await yetki('sahip'); await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum !== 'bitti') throw new Hata('İş henüz bitmedi.'); for (const c of i.ekip ? [] : [i.calisanId]) await aktifCalisan(a, F, c).catch(() => { throw new Hata('Bu çalışanın girişi kapalı. Başka bir güne yeniden ekleyebilirsin.'); }); i.durum = 'tekrar'; i.onay = ''; i.tekrarNot = kes(not, 300); await a.koy('isler', i); const g = gorunum(i, new Map([[i.siteId, await a.al('siteler', i.siteId)]])); for (const c of kisileri(i)) await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: c, tur: 'tekrar', baslik: 'Tekrar bakılacak iş var', alt: g.ad + (i.tekrarNot ? `: ${i.tekrarNot}` : ''), an: Date.now(), goruldu: false, yol: '' }); }); await degisti(); },
    async isVer(liste) {
      const { F } = await yetki('sahip'); if (!liste.length) throw new Hata('İş seç.');
      await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler', 'ekipler'], async a => {
        const S = esle(await a.firma('siteler', F)), yeni = {}, eski = {};
        for (const { isId, calisanId, saat, tarih, yerine } of liste) { const i = benim(await a.al('isler', isId), F); if (i.durum !== 'bekliyor' && i.durum !== 'tekrar') throw new Hata('Başlamış ya da bitmiş iş başkasına verilemez.'); let at;
          if (yerine && i.ekip?.includes(yerine)) { const ek = i.ekip.filter(x => x !== yerine); if (calisanId) { await aktifCalisan(a, F, calisanId); if (!ek.includes(calisanId)) ek.push(calisanId); } if (!ek.length) throw new Hata('Ekipte kimse kalmadı. Yerine birini seç.'); at = { calisanId: i.calisanId === yerine ? ek[0] : i.calisanId, ekipId: i.ekipId, ekipAd: i.ekipAd, ekip: ek }; } else at = await kimCoz(a, F, calisanId);
          const e0 = kisileri(i), y0 = kisileri(at); for (const c of e0) if (!y0.includes(c)) { (eski[c] ||= []).push({ ...i }); i.yeni = true; } for (const c of y0) if (!e0.includes(c)) { (yeni[c] ||= []).push(i); i.yeni = true; } if (i.saat !== saat || (tarih && i.tarih !== tarih)) i.yeni = true; Object.assign(i, at); i.saat = saat; if (tarih) i.tarih = tarih; i.elle = true; await a.koy('isler', i); }
        for (const c in yeni) await isHaberi(a, F, S, c, yeni[c]); for (const c in eski) await isHaberi(a, F, S, c, eski[c], `${eski[c].length} iş artık sende değil`);
      });
      await degisti();
    },
    async isSil(id) { const { F } = await yetki('sahip'); await yaz(['isler', 'siteler', 'bildirimler'], async a => { const i = benim(await a.al('isler', id), F); if (i.durum === 'bitti' || i.durum === 'suruyor') throw new Hata('Başlamış ya da bitmiş iş silinemez.'); const S = esle(await a.firma('siteler', F)); if (bugunluk(i)) await herkeseHaber(a, F, S, i, [{ ...i }], '1 iş artık sende değil'); i.durum = 'iptal'; await a.koy('isler', i); }); await degisti(); },
    async isEkle({ siteId, blokId, tarih, saat, calisanId, ekAd, ucret, alacakta }) {
      const { F } = await yetki('sahip'); if (tarih < bugun()) throw new Hata('Geçmiş güne iş eklenemez.');
      await yaz(['isler', 'siteler', 'kullanicilar', 'bildirimler', 'ekipler'], async a => { const s = benim(await a.al('siteler', siteId), F); if (!s.bloklar.some(b => b.id === blokId)) throw new Hata('Yer seç.'); const at = await kimCoz(a, F, calisanId); if (ekAd && ucret < 0) throw new Hata('Ücret eksi olamaz.'); ekAd = kes(ekAd, 60); const i = yeniIs(F, s, blokId, tarih, saat, calisanId, { ...at, id: 'x-' + jeton(), kaynak: ekAd ? 'ek' : 'elle', ekAd, ucret: ekAd ? ucret : 0, alacakta: !!(ekAd && alacakta), yeni: true }); if (ekAd) i.yapilacak = [{ ad: ekAd, tamam: 0 }]; await a.koy('isler', i); await herkeseHaber(a, F, new Map([[s.id, s]]), i, [i]); });
      await degisti();
    },

    async siteler() { const { F } = await yetki('sahip'); return oku(['siteler', 'kullanicilar', 'ekipler'], async a => { const K = esle([...await a.firma('kullanicilar', F), ...await a.firma('ekipler', F)]); return (await a.firma('siteler', F)).sort((x, y) => x.ad.localeCompare(y.ad, 'tr')).map(s => ({ ...siteGor(s), calisanAd: [...new Set(s.plan.map(p => K.get(planKim(p))?.ad))].filter(Boolean).join(', ') })); }); },
    async site(id) { const { F } = await yetki('sahip'); return oku(['siteler'], async a => siteGor(benim(await a.al('siteler', id), F))); },
    /* binaya kim ne zaman geldi, ne zaman çıktı: yeniden eskiye */
    async siteGiris(id, kac = 20) { const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'kullanicilar', 'mesailer'], async a => { const s = benim(await a.al('siteler', id), F), S = new Map([[id, s]]), K = esle(await a.firma('kullanicilar', F)), M = grupla((await a.firma('mesailer', F)).filter(m => m.siteId === id), m => m.isId), l = (await a.firma('isler', F)).filter(i => i.siteId === id && i.giris && gorunen(i)).sort((x, y) => y.giris - x.giris); return { ad: s.ad, toplam: l.length, liste: l.slice(0, kac).map(i => ({ ...gorunum(i, S, K, true), sure: sureHesap(mesaiDok(i, M.get(i.id) || [])) })) }; }); },
    async siteKaydet(v) {
      const { k: kim, f, F } = await yetki('sahip'); const ad = kes(v.ad, 60); if (!ad) throw new Hata('Binanın adını yaz.'); if (!v.bloklar.length) throw new Hata('En az bir blok olmalı.'); if (!v.isler.length) throw new Hata('En az bir iş ekle.'); if (!(v.aylik >= 0)) throw new Hata('Aylık ücret eksi olamaz.');
      const id = await yaz(['siteler', 'isler', 'alacaklar', 'tahsilatlar', 'kullanicilar', 'paketler', 'bildirimler', 'anlasmalar', 'ekipler'], async a => {
        const hep = await a.firma('siteler', F), eski = v.id ? benim(hep.find(s => s.id === v.id), F) : null; if (!eski) await paketSinir(a, f, 'site');
        if (hep.some(s => s.id !== v.id && s.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new Hata('Bu adda bir bina var.');
        const plan = []; for (const p of v.plan) { const at = await kimCoz(a, F, planKim(p)).catch(() => { throw new Hata('Her gün için çalışan ya da ekip seç.'); }); plan.push({ gun: p.gun, saat: p.saat, calisanId: at.calisanId, ...(at.ekipId ? { ekipId: at.ekipId } : {}), ...(p.yol ? { yol: p.yol } : {}) }); }
        const B = bugun(), dn = donemi(B), sayilar = new Set(hep.flatMap(s => s.bloklar.map(b => b.sayi))), sayi = () => { let n; do n = kodUret(); while (sayilar.has(n)); sayilar.add(n); return n; };
        const s = eski ? { ...eski } : { id: 's' + jeton(8), firmaId: F, durum: 'acik', bilgi: {}, calisanGorsun: true, acilis: Date.now(), ilkDonem: vadeGunu(dn, v.odemeGunu) < B ? sonrakiDonem(dn) : dn };
        if (eski && !(eski.aylik > 0) && v.aylik > 0) s.ilkDonem = vadeGunu(dn, v.odemeGunu) < B ? sonrakiDonem(dn) : dn;
        let no = Math.max(0, ...[...(s.bloklar || []), ...(s.eskiBloklar || [])].map(b => +b.id.slice(1) || 0));
        const bl = v.bloklar.map(b => { const e = eski?.bloklar.find(x => x.id === b.id); return e ? { ...e, ad: kes(b.ad, 30) } : { id: `b${++no}`, ad: kes(b.ad, 30), kod: jeton(), sayi: sayi() }; });
        s.eskiBloklar = [...(s.eskiBloklar || []), ...(eski?.bloklar.filter(b => !bl.some(x => x.id === b.id)) || [])];
        Object.assign(s, { ad, bloklar: bl, plan: plan.sort((x, y) => x.gun - y.gun), blokDk: v.blokDk, isler: [...new Set(v.isler.map(x => kes(x, 50)))], kat: v.kat, aylik: v.aylik, odemeGunu: v.odemeGunu });
        await a.koy('siteler', s); await surumYaz(a, F, s, kim.ad);
        if (eski) {
          await planHaberi(a, F, await isleriUydur(a, F, s, eski), ad);
          await buAyBorc(a, F, s, eski.odemeGunu !== s.odemeGunu, kim.ad);
        }
        return s.id;
      });
      await degisti(); await denetle(F); return id;
    },
    /* günde bir kez daha gidilecek saat; id boşsa yeni */
    async gidisKaydet(siteId, v) {
      const { F } = await yetki('sahip'), B = bugun(), gunler = [...new Set(v.gunler.map(Number))].filter(n => n >= 0 && n <= 6).sort(); if (!/^\d\d:\d\d$/.test(v.saat)) throw new Hata('Saati seç.'); if (!gunler.length) throw new Hata('En az bir gün seç.'); if (v.son && (!/^\d{4}-\d\d-\d\d$/.test(v.son) || isNaN(gunOku(v.son)))) throw new Hata('Bitiş tarihini seç.'); if (v.son && v.son < B) throw new Hata('Bitiş tarihi geçmiş bir gün olamaz.');
      await yaz(['siteler', 'isler', 'kullanicilar', 'ekipler', 'bildirimler'], async a => {
        const s = benim(await a.al('siteler', siteId), F), eski = structuredClone(s), at = await kimCoz(a, F, v.kim).catch(() => { throw new Hata('Kimin gideceğini seç.'); }), dk = s.blokDk || 60, top = dk * s.bloklar.length, bas = dkOku(v.saat); if (bas + top > 1439) throw new Hata('Bu saatte başlarsa gece yarısını geçer. Daha erken bir saat seç.');
        const cakis = x => bas < dkOku(x.saat) + top && dkOku(x.saat) < bas + top, b = s.plan.find(p => gunler.includes(p.gun) && cakis(p)) || ekGidisler(s).find(g => g.id !== v.id && g.gunler.some(n => gunler.includes(n)) && !(g.son && g.son < B) && cakis(g)); if (b) throw new Hata(`Saat ${saatY(b.saat)} gidişiyle çakışıyor. Başka bir saat seç.`);
        s.ekGidis ||= []; let g = v.id ? ekGidisler(s).find(x => x.id === v.id) : null; if (v.id && !g) throw new Hata('Kayıt bulunamadı.'); if (!g) s.ekGidis.push(g = { id: `e${s.ekGidis.length + 1}`, bas: B, kapali: 0 }); delete g.ekipId; Object.assign(g, { saat: v.saat, gunler, son: v.son || '', an: Date.now(), calisanId: at.calisanId, ...(at.ekipId ? { ekipId: at.ekipId } : {}) });
        await a.koy('siteler', s); const h2 = await isleriUydur(a, F, s, eski); if (!v.id) kisileri(at).forEach(c => h2.add(c)); await planHaberi(a, F, h2, `${s.ad}, ${saatY(v.saat)}`);
      });
      await degisti(); await denetle(F);
    },
    /* gidiş biter, kaydı durur; bekleyen işleri takvimden çıkar */
    async gidisBitir(siteId, id) { const { F } = await yetki('sahip'); await yaz(['siteler', 'isler', 'ekipler', 'bildirimler'], async a => { const s = benim(await a.al('siteler', siteId), F), eski = structuredClone(s), g = ekGidisler(s).find(x => x.id === id); if (!g) throw new Hata('Kayıt bulunamadı.'); g.kapali = Date.now(); await a.koy('siteler', s); await planHaberi(a, F, await isleriUydur(a, F, s, eski), s.ad); }); await degisti(); },
    async siteBilgi(id, v) { const { F } = await yetki('sahip'); await yaz(['siteler'], async a => { const s = benim(await a.al('siteler', id), F); const b = {}; for (const n of ['yonetici', 'yoneticiTel', 'adres', 'sifre', 'anahtar', 'oda', 'not']) b[n] = kes(v[n], n === 'not' ? 300 : n === 'adres' ? 200 : 120); b.yoneticiTel = b.yoneticiTel && telYaz(b.yoneticiTel); s.bilgi = b; await a.koy('siteler', s); }); await degisti(); },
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
      return oku(['siteler', 'isler', 'kullanicilar', 'ekipler', 'mesailer'], async a => { const E = (await a.firma('ekipler', F)).filter(e => e.durum === 'acik'), M = await a.firma('mesailer', F), S = esle(await a.firma('siteler', F)), I = sirala((await a.firma('isler', F)).filter(gorunen)).map(i => gorunum(i, S)); return (await calisanlar(a, F)).map(k => { const be = I.filter(i => bende(i, k.id)), bu = be.filter(bugunluk), ha = be.filter(i => i.tarih >= p && i.tarih <= gunEkle(p, 6)); return { id: k.id, ad: k.ad, telefon: k.telefon, durum: k.durum, ilk: !k.sifre && !k.katildi, yok: yokMu(k, B) ? k.yok : null, ekipAd: E.find(e => e.uyeler.includes(k.id))?.ad || '', ayrilis: k.ayrilis || '', simdi: bu.find(i => icerdeMi(i, M.filter(m => m.isId === i.id), k.id)), sirada: bu.find(i => i.durum === 'bekliyor' || i.durum === 'tekrar'), bugunSayi: bu.length, biten: ha.filter(i => i.durum === 'bitti').length, planlanan: ha.length }; }); });
    },
    async calisanlar() { const { F } = await yetki('sahip'); return oku(['kullanicilar'], async a => (await calisanlar(a, F)).filter(k => k.durum === 'acik').map(k => ({ id: k.id, ad: k.ad, yokBugun: yokMu(k, bugun()) }))); },
    /* seçim kutuları için: ekipler ve çalışanlar bir arada */
    async kimler() { const { F } = await yetki('sahip'); return oku(['kullanicilar', 'ekipler'], async a => [...(await a.firma('ekipler', F)).filter(e => e.durum === 'acik' && e.uyeler.length).map(e => ({ id: e.id, ad: e.ad, ekip: true })), ...(await calisanlar(a, F)).filter(k => k.durum === 'acik').map(k => ({ id: k.id, ad: k.ad, yokBugun: yokMu(k, bugun()) }))]); },
    async calisan(id) { const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'kullanicilar', 'ekipler', 'davetler'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); const S = esle(await a.firma('siteler', F)), p = haftaBasi(bugun()), e = (await a.firma('ekipler', F)).find(x => x.durum === 'acik' && x.uyeler.includes(id)), d = (await a.firma('davetler', F)).filter(x => x.calisanId === id && !x.iptal && !x.kullanildi).sort((x, y) => y.an - x.an)[0]; return { id, ad: k.ad, telefon: k.telefon, durum: k.durum, ayrilis: k.ayrilis || '', ilk: !k.sifre && !k.katildi, davet: d ? { id: d.id, bitis: d.bitis, gecti: d.bitis < Date.now() } : null, ekipId: e?.id || '', ekipAd: e?.ad || '', basi: e?.basi === id, ucret: k.ucret || { tur: 'aylik', tutar: 0 }, yok: k.yok && k.yok.son >= bugun() ? k.yok : null, isler: sirala((await a.tarih(F, p, gunEkle(p, 6))).filter(i => bende(i, id) && gorunen(i))).map(i => gorunum(i, S)) }; }); },
    async calisanEkle({ ad, telefon, ekipId, ucret }) {
      const { f, F } = await yetki('sahip'); ad = kes(ad, 40); if (!ad) throw new Hata('Adını yaz.'); ucret = ucretDuz(ucret);
      const r = await yaz(['kullanicilar', 'firmalar', 'paketler', 'davetler', 'ekipler', 'isler', 'siteler'], async a => {
        await paketSinir(a, f, 'calisan'); const g = await a.al('firmalar', F); g.sonCalisan++; await a.koy('firmalar', g);
        const k = { id: `${F}-${g.sonCalisan}`, firmaId: F, rol: 'calisan', ad, telefon: telefon ? telYaz(kes(telefon, 20)) : '', durum: 'acik', sifre: null, tekKod: null, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: Date.now(), ucret }; await a.koy('kullanicilar', k);
        let ekipAd = ''; if (ekipId) { const e = benim(await a.al('ekipler', ekipId), F); if (e.durum !== 'acik') throw new Hata('Ekip seç.'); e.uyeler.push(k.id); await a.koy('ekipler', e); await ekipYay(a, F, e); ekipAd = e.ad; }
        return { id: k.id, ad, ekipAd, davet: await davetYaz(a, F, k) };
      });
      await degisti(); return r;
    },
    async calisanYaz(id, { ad, telefon, ucret }) { const { F } = await yetki('sahip'); ad = kes(ad, 40); if (!ad) throw new Hata('Adını yaz.'); if (ucret) ucret = ucretDuz(ucret); await yaz(['kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); k.ad = ad; k.telefon = telefon ? telYaz(kes(telefon, 20)) : ''; if (ucret) k.ucret = ucret; await a.koy('kullanicilar', k); }); await degisti(); },
    /* yeni telefon: eskisindeki giriş hemen kapanır, yeni bağlantı verilir */
    async calisanDavet(id) { const { F } = await yetki('sahip'); const r = await yaz(['kullanicilar', 'davetler', 'ekipler'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan' || k.durum !== 'acik') throw new Hata('Kayıt bulunamadı.'); k.surum++; k.sifre = null; k.tekKod = null; k.katildi = 0; await a.koy('kullanicilar', k); return { id, ad: k.ad, telefon: k.telefon, ekipAd: (await a.firma('ekipler', F)).find(e => e.durum === 'acik' && e.uyeler.includes(id))?.ad || '', davet: await davetYaz(a, F, k) }; }); await degisti(); return r; },
    async davetIptal(id) { const { F } = await yetki('sahip'); await yaz(['davetler'], async a => { const d = benim(await a.al('davetler', id), F); if (d.kullanildi) throw new Hata('Bu davet kullanıldı.'); d.iptal = Date.now(); await a.koy('davetler', d); }); await degisti(); },
    /* işten ayrılma: giriş kapanır, kayıtlar kalır, işleri sahipsiz işlere düşer */
    async ayrilBilgi(id) { const { F } = await yetki('sahip'); await planla(F, gunEkle(bugun(), 14)); return oku(['kullanicilar', 'siteler', 'isler', 'ekipler'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); const I = (await a.firma('isler', F)).filter(i => bende(i, id) && gorunen(i)), e = (await a.firma('ekipler', F)).find(x => x.durum === 'acik' && x.uyeler.includes(id)), gitti = new Set(I.filter(i => i.tarih >= gunEkle(bugun(), -90)).map(i => i.siteId)); return { id, ad: k.ad, durum: k.durum, ekipAd: e?.ad || '', ekipKalan: e ? e.uyeler.length - 1 : 0, isSayi: I.filter(i => i.durum === 'bekliyor' && i.tarih >= bugun() && !i.ekip).length, sifreler: (await a.firma('siteler', F)).filter(s => s.durum === 'acik' && gitti.has(s.id) && s.calisanGorsun && (s.bilgi.sifre || s.bilgi.anahtar)).map(s => s.ad) }; }); },
    async calisanDurum(id, durum) {
      const { f, F } = await yetki('sahip');
      await yaz(['kullanicilar', 'paketler', 'ekipler', 'isler', 'siteler', 'davetler'], async a => {
        const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); if (durum === 'acik') { if (k.durum !== 'acik') await paketSinir(a, f, 'calisan'); k.durum = 'acik'; (k.ayrilislar ||= []).push({ cikis: k.ayrilis || '', donus: bugun() }); k.ayrilis = ''; await a.koy('kullanicilar', k); return; }
        k.durum = 'kapali'; k.surum++; k.ayrilis = bugun(); k.yok = null; await a.koy('kullanicilar', k); await ekiptenCik(a, F, id);
        for (const i of await a.tarih(F, bugun(), '9999-12-31')) if (i.ekip?.includes(id) && i.durum === 'bekliyor') { const ek = i.ekip.filter(x => x !== id); if (ek.length) Object.assign(i, { ekip: ek, calisanId: i.calisanId === id ? ek[0] : i.calisanId }); else Object.assign(i, TEK(id)); await a.koy('isler', i); }
        for (const d of await a.firma('davetler', F)) if (d.calisanId === id && !d.kullanildi && !d.iptal) await a.koy('davetler', { ...d, iptal: Date.now() });
      });
      await degisti();
    },
    async sahipsiz() {
      const { F } = await yetki('sahip'); await planla(F, gunEkle(bugun(), 14));
      return oku(['siteler', 'isler', 'kullanicilar', 'ekipler'], async a => {
        const liste = await sahipsizler(a, F), S = await a.firma('siteler', F), E = esle(await a.firma('ekipler', F)), plan = []; for (const s of S) if (s.durum === 'acik') for (const p of s.plan) for (const c of kisileri(atama(p, E))) plan.push({ c, gun: p.gun, bas: dkOku(p.saat), son: dkOku(p.saat) + s.bloklar.length * (s.blokDk || 60) }); for (const s of S) if (s.durum === 'acik') for (const g of ekGidisler(s)) for (const gun of g.gunler) for (const c of kisileri(atama(g, E))) plan.push({ c, gun, bas: dkOku(g.saat), son: dkOku(g.saat) + s.bloklar.length * (s.blokDk || 60) });
        const cak = kisi => liste.filter(l => plan.some(p => kisi.includes(p.c) && (l.gunler || [l.gun]).includes(p.gun) && dkOku(l.saat) < p.son && dkOku(l.saat) + (S.find(s => s.id === l.siteId)?.blokDk || 60) * (l.bloklar || 1) > p.bas)).length;
        return { liste, aday: [...(await calisanlar(a, F)).filter(k => k.durum === 'acik').map(k => ({ id: k.id, ad: k.ad, cakisma: cak([k.id]) })), ...[...E.values()].filter(e => e.durum === 'acik' && e.uyeler.length).map(e => ({ id: e.id, ad: e.ad, ekip: true, cakisma: cak(e.uyeler) }))].sort((x, y) => x.cakisma - y.cakisma || !!x.ekip - !!y.ekip) };
      });
    },
    async sahiplen(idler, kim) {
      const { F } = await yetki('sahip'); if (!idler.length) throw new Hata('İş seç.'); if (!kim) throw new Hata('Kime vereceğini seç.');
      await yaz(['siteler', 'isler', 'kullanicilar', 'ekipler', 'bildirimler'], async a => {
        const at = await kimCoz(a, F, kim), L = (await sahipsizler(a, F)).filter(l => idler.includes(l.id)), E = esle(await a.firma('ekipler', F)); if (!L.length) throw new Hata('Bu işler zaten verildi.');
        for (const l of L) if (l.isId) { const i = await a.al('isler', l.isId); Object.assign(i, at, { yeni: true }); await a.koy('isler', i); } else {
          const s = await a.al('siteler', l.siteId), p = l.gidis ? s.ekGidis.find(x => x.id === l.gidis) : s.plan.find(x => x.gun === l.gun); p.calisanId = at.calisanId; if (at.ekipId) p.ekipId = at.ekipId; else delete p.ekipId; await a.koy('siteler', s);
          for (const i of await a.tarih(F, bugun(), '9999-12-31')) if (i.siteId === l.siteId && i.calisanId === l.eskiId && !i.ekip && i.durum === 'bekliyor' && (i.gidis || '') === (l.gidis || '') && (l.gunler || [l.gun]).includes(haftaGun(i.tarih)) && i.kaynak === 'plan') { Object.assign(i, atama(p, E), { yeni: i.tarih === bugun() }); await a.koy('isler', i); }
        }
        for (const c of kisileri(at)) await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: c, tur: 'plan', baslik: `Sana ${L.length} iş verildi`, alt: [...new Set(L.map(l => l.ad))].join(', '), an: Date.now(), goruldu: false, yol: '' });
      });
      await degisti();
    },

    /* ---------- ekipler ---------- */
    async ekipler() { const { F } = await yetki('sahip'); return oku(['ekipler', 'kullanicilar', 'isler', 'siteler'], async a => { const K = esle(await a.firma('kullanicilar', F)), S = esle(await a.firma('siteler', F)), I = sirala((await a.firma('isler', F)).filter(i => i.ekipId && gorunen(i) && bugunluk(i))).map(i => gorunum(i, S)); return (await a.firma('ekipler', F)).filter(e => e.durum === 'acik').sort((x, y) => x.ad.localeCompare(y.ad, 'tr')).map(e => { const be = I.filter(i => i.ekipId === e.id); return { id: e.id, ad: e.ad, basi: e.basi, basiAd: K.get(e.basi)?.ad || '', uyeler: e.uyeler.map(x => ({ id: x, ad: K.get(x)?.ad || '', yok: yokMu(K.get(x) || {}, bugun()) })), simdi: be.find(i => i.durum === 'suruyor') || null, sirada: be.find(i => i.durum === 'bekliyor') || null, bugun: be.length }; }); }); },
    async ekipKaydet({ id, ad, basi, uyeler }) {
      const { F } = await yetki('sahip'); ad = kes(ad, 30); uyeler = [...new Set(uyeler)]; if (!ad) throw new Hata('Ekibin adını yaz.'); if (!uyeler.length) throw new Hata('Ekibe en az bir kişi seç.'); if (!uyeler.includes(basi)) throw new Hata('Ekip başını seç.');
      const r = await yaz(['ekipler', 'kullanicilar', 'isler', 'siteler'], async a => {
        const hep = await a.firma('ekipler', F); for (const u of uyeler) await aktifCalisan(a, F, u); if (hep.some(e => e.id !== id && e.durum === 'acik' && e.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new Hata('Bu adda bir ekip var.');
        for (const e of hep) if (e.id !== id && e.durum === 'acik' && e.uyeler.some(u => uyeler.includes(u))) { e.uyeler = e.uyeler.filter(u => !uyeler.includes(u)); if (!e.uyeler.length) throw new Hata(`${e.ad} boş kalıyor. Önce o ekibi kapat.`); if (!e.uyeler.includes(e.basi)) e.basi = e.uyeler[0]; await a.koy('ekipler', e); await ekipYay(a, F, e); }
        const e = id ? benim(hep.find(x => x.id === id), F) : { id: 'grup-' + jeton(8), firmaId: F, durum: 'acik', acilis: Date.now() }; Object.assign(e, { ad, basi, uyeler }); await a.koy('ekipler', e); await ekipYay(a, F, e); return e.id;
      });
      await degisti(); return r;
    },
    async ekipKapat(id) { const { F } = await yetki('sahip'); await yaz(['ekipler', 'isler', 'siteler'], async a => { const e = benim(await a.al('ekipler', id), F); e.durum = 'kapali'; await a.koy('ekipler', e); await ekipYay(a, F, e); }); await degisti(); },
    /* bir ekibin ya da çalışanın o günkü sırası: sitelerin haftalık planından gelir, oraya yazılır */
    async sira(kim, gun) { const { F } = await yetki('sahip'); return oku(['siteler', 'ekipler', 'kullanicilar'], async a => { const e = await a.al(kim.startsWith('grup-') ? 'ekipler' : 'kullanicilar', kim); benim(e, F); const S = (await a.firma('siteler', F)).filter(s => s.durum === 'acik'), dk = s => (s.blokDk || 60) * s.bloklar.length; return { ad: e.ad, ek: S.flatMap(s => ekGidisler(s).filter(g => g.gunler.includes(gun) && planKim(g) === kim && !(g.son && g.son < bugun())).map(g => ({ siteId: s.id, id: g.id, ad: s.ad, saat: g.saat }))).sort((x, y) => x.saat.localeCompare(y.saat)), liste: S.flatMap(s => s.plan.filter(p => p.gun === gun && planKim(p) === kim).map(p => ({ siteId: s.id, ad: s.ad, saat: p.saat, dk: dk(s), yol: p.yol || 0 }))).sort((x, y) => x.saat.localeCompare(y.saat)), bos: S.filter(s => !s.plan.some(p => p.gun === gun)).map(s => ({ siteId: s.id, ad: s.ad, dk: dk(s), yol: 20 })), gunler: [0, 1, 2, 3, 4, 5, 6].map(g => S.filter(s => s.plan.some(p => p.gun === g && planKim(p) === kim)).length) }; }); },
    async siraKaydet(kim, gun, liste) {
      const { k: yazan, F } = await yetki('sahip');
      await yaz(['siteler', 'isler', 'ekipler', 'kullanicilar', 'bildirimler', 'anlasmalar'], async a => {
        const at = await kimCoz(a, F, kim), haberli = new Set();
        for (const s of await a.firma('siteler', F)) {
          const l = liste.find(x => x.siteId === s.id), p = s.plan.find(x => x.gun === gun); if (!l && !(p && planKim(p) === kim)) continue; if (l && p && planKim(p) !== kim) throw new Hata(`${s.ad} o gün başkasında.`); if (l && p && p.saat === l.saat && (p.yol || 0) === (l.yol || 0)) continue;
          const eski = { ...s, plan: s.plan.map(x => ({ ...x })) }; s.plan = s.plan.filter(x => x.gun !== gun); if (l) s.plan.push({ gun, saat: l.saat, calisanId: at.calisanId, ...(at.ekipId ? { ekipId: at.ekipId } : {}), ...(l.yol ? { yol: l.yol } : {}) }); s.plan.sort((x, y) => x.gun - y.gun);
          await a.koy('siteler', s); await surumYaz(a, F, s, yazan.ad); for (const c of await isleriUydur(a, F, s, eski)) haberli.add(c);
        }
        await planHaberi(a, F, haberli, GUNLER[gun]);
      });
      await degisti(); await denetle(F);
    },

    /* ---------- süreler ---------- */
    async mesai(id) { const { F } = await yetki('sahip'); return oku(['mesailer', 'isler', 'siteler', 'kullanicilar'], async a => { const m = await mesaiBul(a, F, id), K = esle(await a.firma('kullanicilar', F)), i = benim(await a.al('isler', m.isId), F), s = await a.al('siteler', i.siteId), ad = x => x.ad || K.get(x.calisanId)?.ad || 'Çalışan', plan = m.giris + (s.blokDk || 60) * 6e4; return { id, isId: i.id, ad: ad(m), is: gorunum(i, new Map([[s.id, s]])).ad, tarih: m.tarih, giris: m.giris, cikis: m.cikis, elle: m.ekleyen, duzeltme: m.duzeltme, arkadas: (await a.mesai(i.id)).filter(x => x.id !== id && x.cikis > m.giris).map(x => ({ ad: ad(x), cikis: x.cikis })), plan: plan < Date.now() && anGun(plan) === m.tarih ? plan : 0 }; }); },
    async sureDuzelt(id, { giris, cikis, neden }) {
      const { k, F } = await yetki('sahip'); neden = kes(neden, 120); if (!neden) throw new Hata('Nedenini yaz.'); if (!(giris > 0 && cikis > giris)) throw new Hata('Çıkış, girişten sonra olmalı.'); if (cikis > Date.now()) throw new Hata('Çıkış saati daha gelmedi.'); if (cikis - giris > 18 * 36e5) throw new Hata('Bu süre çok uzun. Saatleri kontrol et.');
      await yaz(['mesailer', 'isler', 'bildirimler'], async a => {
        const m = await mesaiBul(a, F, id); if (m.giris === giris && m.cikis === cikis) throw new Hata('Bir şey değişmedi.'); const i = benim(await a.al('isler', m.isId), F); if (id.startsWith('is:')) m.id = 'm-' + jeton();
        m.duzeltme.push({ an: Date.now(), kim: k.ad, neden, girisE: m.giris, cikisE: m.cikis }); m.giris = giris; m.cikis = cikis; await a.koy('mesailer', m);
        const M = [...(await a.mesai(i.id)).filter(x => x.id !== m.id), m]; if (M.every(x => x.cikis)) { if (i.durum === 'suruyor') { i.durum = 'bitti'; i.onay = ''; } if (i.durum === 'bitti') { i.giris = Math.min(...M.map(x => x.giris)); i.cikis = Math.max(...M.map(x => x.cikis)); } await a.koy('isler', i); }
        for (const b of await a.firma('bildirimler', F)) if (b.id === `b-cikis-${id}` && !b.goruldu) await a.koy('bildirimler', { ...b, goruldu: true });
        if (m.calisanId) await a.koy('bildirimler', { id: 'b-' + jeton(), firmaId: F, aliciId: m.calisanId, tur: 'saat', baslik: `${gunAy(m.tarih)} saatin düzeltildi`, alt: `${anSaat(giris)} – ${anSaat(cikis)}, ${neden}`, an: Date.now(), goruldu: false, yol: '' });
      });
      await degisti();
    },
    async calisanAy(id, ay) { const { F } = await yetki('sahip'); return oku(['mesailer', 'isler', 'siteler', 'kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F); if (k.rol !== 'calisan') throw new Hata('Kayıt bulunamadı.'); const h = await ayHesap(a, F, k, ay), u = k.ucret || { tur: 'aylik', tutar: 0 }; return { ...h, id, ad: k.ad, telefon: k.telefon, ucret: u, hak: yuvar(u.tur === 'aylik' ? u.tutar : u.tur === 'gunluk' ? u.tutar * h.gun : u.tutar * h.ms / 36e5) }; }); },
    async sureler() {
      const { F } = await yetki('sahip'); return oku(['siteler', 'isler', 'mesailer'], async a => {
        const M = grupla(await a.firma('mesailer', F), m => m.isId), I = grupla((await a.firma('isler', F)).filter(i => i.durum === 'bitti' && i.kaynak !== 'ek'), i => i.siteId);
        return (await a.firma('siteler', F)).filter(s => s.durum === 'acik').sort((x, y) => x.ad.localeCompare(y.ad, 'tr')).map(s => { const l = (I.get(s.id) || []).sort((x, y) => y.giris - x.giris).slice(0, 8).map(i => sureHesap(mesaiDok(i, M.get(i.id) || []))).filter(x => x.bina > 0 && x.bina < SUPHE), ort = l.length ? l.reduce((n, x) => n + x.bina, 0) / l.length / 6e4 : 0, plan = s.blokDk || 60; return { id: s.id, ad: s.ad, blok: s.bloklar.length, sayi: l.length, plan, ort: Math.round(ort), emek: l.length ? Math.round(l.reduce((n, x) => n + x.emek, 0) / l.length / 6e4) : 0, oneri: l.length >= 3 && ort > plan * 1.15 ? Math.ceil(ort / 5) * 5 : 0 }; });
      });
    },
    async sureUzat(siteId, dk) { const { F } = await yetki('sahip'); if (!(dk >= 5 && dk <= 720)) throw new Hata('Süreyi yaz.'); await yaz(['siteler', 'isler', 'ekipler', 'bildirimler'], async a => { const s = benim(await a.al('siteler', siteId), F), eski = { ...s }; s.blokDk = dk; await a.koy('siteler', s); await planHaberi(a, F, await isleriUydur(a, F, s, eski), s.ad); }); await degisti(); },

    /* ---------- aylık bina raporu: para ve gider girmez ---------- */
    async rapor(siteId, ay) {
      const { f, F } = await yetki('sahip'); if (!/^\d{4}-\d\d$/.test(ay)) throw new Hata('Ayı seç.'); return oku(['siteler', 'isler', 'fotolar', 'mesailer', 'kullanicilar'], async a => {
        const s = benim(await a.al('siteler', siteId), F), S = new Map([[s.id, s]]), K = esle(await a.firma('kullanicilar', F)), I = sirala((await a.tarih(F, `${ay}-01`, `${ay}-31`)).filter(i => i.siteId === siteId && gorunen(i) && i.tarih <= bugun())), gunler = [], fotolar = [];
        for (const [tarih, l] of grupla(I, i => i.tarih)) { const b = l.filter(i => i.durum === 'bitti'); if (!b.length) continue; const M = []; for (const i of b) { M.push(...mesaiDok(i, await a.mesai(i.id))); const g = gorunum(i, S); for (const p of (await a.foto(i.id)).filter(p => p.etiket !== 'Eksik')) fotolar.push({ ...p, tarih, blokAd: g.blokAd }); } gunler.push({ tarih, yapilan: b.reduce((n, i) => n + i.yapilacak.filter(y => y.tamam).length, 0), isler: [...new Set(b.flatMap(i => i.yapilacak.filter(y => y.tamam).map(y => y.ad)))], giris: Math.min(...M.map(m => m.giris)), cikis: Math.max(...M.map(m => m.cikis)), kim: [...new Set(M.map(m => m.ad || K.get(m.calisanId)?.ad).filter(Boolean))], ek: b.filter(i => i.ekAd).map(i => i.ekAd) }); }
        const esit = grupla(fotolar, p => p.tarih), sec = []; for (let n = 0; sec.length < 12 && n < 12; n++) for (const l of esit.values()) if (l[n] && sec.length < 12) sec.push(l[(n + sec.length) % l.length] && !sec.includes(l[(n + sec.length) % l.length]) ? l[(n + sec.length) % l.length] : l[n]);
        return { siteAd: s.ad, tel: s.bilgi.yoneticiTel || '', firma: f.unvan || f.ad, firmaTel: f.telefon, logo: f.logo, ay, planlanan: new Set(I.map(i => i.tarih)).size, gunler, fotolar: [...new Set(sec)].sort((x, y) => x.an - y.an), fotoSayi: fotolar.length };
      });
    },

    /* ---------- gelir gider ---------- */
    async gelirGider(p) {
      const { F } = await yetki('sahip'); await denetle(F); if (!/^\d{4}(-\d\d)?$/.test(p || '')) p = donemi(bugun());
      return oku(['siteler', 'alacaklar', 'tahsilatlar', 'giderler', 'uyelik', 'kullanicilar'], async a => {
        const H = await hareketler(a, F), l = H.filter(x => x.gun.startsWith(p)), gelen = topl(l.filter(x => x.yon === 'gelir')), giden = topl(l.filter(x => x.yon === 'gider')), T = await a.firma('tahsilatlar', F), A = (await a.firma('alacaklar', F)).filter(x => !x.iptal).map(x => borcDurum(x, T, new Map())).filter(x => x.kalan > 0 && x.donem.startsWith(p)), ilk = H.length ? donemi(H[H.length - 1].gun) : donemi(bugun());
        const aylar = []; if (p.length === 4) for (let n = 1; n <= 12; n++) { const dn = `${p}-${iki(n)}`, x = l.filter(y => y.gun.startsWith(dn)); if (dn >= ilk && dn <= donemi(bugun())) aylar.push({ dn, gelen: topl(x.filter(y => y.yon === 'gelir')), giden: topl(x.filter(y => y.yon === 'gider')) }); }
        return { p, ilk, gelen, giden, kalan: yuvar(gelen - giden), gelirTur: turTopla(l.filter(x => x.yon === 'gelir')), giderTur: turTopla(l.filter(x => x.yon === 'gider')), liste: l, aylar, bekleyen: topl(A.map(x => ({ tutar: x.kalan }))), bekleyenSite: new Set(A.map(x => x.siteId)).size, geriler: (await a.firma('giderler', F)).filter(g => g.geri && g.gun.startsWith(p)).sort((x, y) => y.geri.an - x.geri.an) };
      });
    },
    async giderEkle({ yon, tur, tutar, gun, siteId, calisanId, not, belge, tekrar }) {
      const { k, F } = await yetki('sahip'); yon = yon === 'gelir' ? 'gelir' : 'gider'; tur = kes(tur, 40); if (!tur) throw new Hata('Ne için olduğunu seç.'); if (!(tutar > 0)) throw new Hata('Tutarı yaz. Sıfır ya da eksi olamaz.'); gunUygun(gun); if (belge) belgeUygun(belge);
      const id = 'gd-' + jeton(); await yaz(['giderler', 'belgeler', 'siteler', 'kullanicilar'], async a => { if (siteId) benim(await a.al('siteler', siteId), F); if (calisanId) benim(await a.al('kullanicilar', calisanId), F); const belgeId = belge ? 'bl-' + jeton() : ''; if (belge) await a.koy('belgeler', { id: belgeId, firmaId: F, veri: belge, ad: 'Fiş', an: Date.now() }); await a.koy('giderler', { id, firmaId: F, yon, tur, tutar: yuvar(tutar), gun, siteId: siteId || '', calisanId: calisanId || '', not: kes(not, 200), belgeId, tekrar: !!tekrar, kok: '', an: Date.now(), kim: k.ad, geri: null, gecmis: [satir(k.ad, 'Kaydedildi')] }); });
      await degisti(); await denetle(F); return id;
    },
    async gider(id) { const { F } = await yetki('sahip'); return oku(['giderler', 'belgeler', 'siteler', 'kullanicilar'], async a => { const g = benim(await a.al('giderler', id), F), kok = g.kok ? await a.al('giderler', g.kok) : g; return { ...g, siteAd: g.siteId ? (await a.al('siteler', g.siteId))?.ad || '' : '', calisanAd: g.calisanId ? (await a.al('kullanicilar', g.calisanId))?.ad || '' : '', belge: g.belgeId ? await a.al('belgeler', g.belgeId) : null, tekrarKok: kok.tekrar && !kok.geri ? kok.id : '' }; }); },
    async giderTurleri() { const { F } = await yetki('sahip'); return oku(['giderler'], async a => { const l = await a.firma('giderler', F); return { gider: [...new Set(l.filter(g => g.yon === 'gider').map(g => g.tur))], gelir: [...new Set(l.filter(g => g.yon === 'gelir').map(g => g.tur))] }; }); },
    async giderGeriAl(id, sebep) { const { k, F } = await yetki('sahip'); sebep = kes(sebep, 120); if (!sebep) throw new Hata('Sebebini yaz.'); await yaz(['giderler'], async a => { const g = benim(await a.al('giderler', id), F); if (g.geri) throw new Hata('Bu kayıt zaten geri alındı.'); g.geri = { an: Date.now(), kim: k.ad, sebep }; g.gecmis.push(satir(k.ad, 'Geri alındı', sebep)); await a.koy('giderler', g); }); await degisti(); },
    async giderTekrarDur(id) { const { k, F } = await yetki('sahip'); await yaz(['giderler'], async a => { const g = benim(await a.al('giderler', id), F); if (!g.tekrar) throw new Hata('Bu gider tekrar etmiyor.'); g.tekrar = false; g.gecmis.push(satir(k.ad, 'Her ay tekrarı durduruldu')); await a.koy('giderler', g); }); await degisti(); },

    /* ---------- makbuz ve fatura yazma: firmanın kendi kâğıdı; silinmez, iptal edilir ---------- */
    async makbuzlar() { const { F } = await yetki('sahip'); return oku(['makbuzlar'], async a => (await a.firma('makbuzlar', F)).sort((x, y) => y.gun.localeCompare(x.gun) || y.an - x.an)); },
    async makbuz(id) { const { f, F } = await yetki('sahip'); return oku(['makbuzlar', 'siteler'], async a => ({ ...benim(await a.al('makbuzlar', id), F), yoneticiTel: ((await a.al('siteler', (await a.al('makbuzlar', id)).siteId || '-'))?.bilgi || {}).yoneticiTel || '', firma: { unvan: f.unvan || f.ad, telefon: f.telefon, vergiDairesi: f.vergiDairesi, vergiNo: f.vergiNo, iban: f.iban, logo: f.logo } })); },
    async makbuzYaz({ tur, siteId, kime, adres, vergiDairesi, vergiNo, ne, tutar, gun, oran, dahil, odemeId, not }) {
      const { k, F } = await yetki('sahip'); tur = tur === 'fatura' ? 'fatura' : 'makbuz'; kime = kes(kime, 120); ne = kes(ne, 160); if (!kime) throw new Hata('Kime yazıldığını seç ya da yaz.'); if (!ne) throw new Hata('Ne için olduğunu yaz.'); if (!(tutar > 0)) throw new Hata('Tutarı yaz. Sıfır ya da eksi olamaz.'); gunUygun(gun); oran = tur === 'fatura' ? +oran : 0; if (tur === 'fatura' && !(oran > 0 && oran <= 50)) throw new Hata('KDV oranını seç.');
      const h2 = tur === 'fatura' ? kdvHesap(tutar, oran, dahil) : { matrah: yuvar(tutar), kdv: 0, toplam: yuvar(tutar) };
      const id = await yaz(['makbuzlar', 'firmalar', 'siteler', 'tahsilatlar'], async a => { if (siteId) benim(await a.al('siteler', siteId), F); if (odemeId && benim(await a.al('tahsilatlar', odemeId), F).geri) throw new Hata('Bu ödeme geri alındı.'); const f = await a.al('firmalar', F), al = tur === 'fatura' ? 'sonFatura' : 'sonMakbuz'; f[al] = (f[al] || 0) + 1; await a.koy('firmalar', f); const x = { id: 'mk-' + jeton(), firmaId: F, tur, no: `${tur === 'fatura' ? 'F' : 'M'}-${noYaz(f[al])}`, siteId: siteId || '', kime, adres: kes(adres, 200), vergiDairesi: kes(vergiDairesi, 60), vergiNo: kes(vergiNo, 20), ne, not: kes(not, 300), oran, ...h2, gun, odemeId: odemeId || '', resmiNo: '', an: Date.now(), kim: k.ad, iptal: null, gecmis: [satir(k.ad, 'Yazıldı')] }; await a.koy('makbuzlar', x); return x.id; });
      await degisti(); return id;
    },
    async makbuzIptal(id, sebep) { const { k, F } = await yetki('sahip'); sebep = kes(sebep, 120); if (!sebep) throw new Hata('Sebebini yaz.'); await yaz(['makbuzlar'], async a => { const x = benim(await a.al('makbuzlar', id), F); if (x.iptal) throw new Hata('Bu kâğıt zaten iptal.'); x.iptal = { an: Date.now(), kim: k.ad, sebep }; x.gecmis.push(satir(k.ad, 'İptal edildi', sebep)); await a.koy('makbuzlar', x); }); await degisti(); },
    /* resmî fatura kesilince numarası yazılır; sitenin faturaları arasına da girer */
    async resmiNoYaz(id, no) { const { k, F } = await yetki('sahip'); no = kes(no, 30); if (!no) throw new Hata('Fatura numarasını yaz.'); await yaz(['makbuzlar', 'faturalar', 'tahsilatlar', 'alacaklar', 'siteler'], async a => { const x = benim(await a.al('makbuzlar', id), F); if (x.tur !== 'fatura' || x.iptal) throw new Hata('Bu kâğıda numara yazılmaz.'); if (x.resmiNo) throw new Hata('Numarası zaten yazıldı.'); if ((await a.firma('faturalar', F)).some(y => !y.iptal && y.no.toLocaleLowerCase('tr') === no.toLocaleLowerCase('tr'))) throw new Hata('Bu numarayla bir fatura kayıtlı.'); x.resmiNo = no; x.gecmis.push(satir(k.ad, `Resmî fatura no yazıldı: ${no}`)); await a.koy('makbuzlar', x); if (x.siteId) { const ft = 'ft-' + jeton(); await a.koy('faturalar', { id: ft, firmaId: F, siteId: x.siteId, no, gun: x.gun, tutar: x.toplam, belgeId: '', an: Date.now(), kim: k.ad, iptal: null }); const t = x.odemeId && await a.al('tahsilatlar', x.odemeId); if (t && !t.faturaId && !t.geri) await bagla(a, F, k, t.id, ft); } }); await degisti(); },

    /* Gelemiyor: kalan işleri, yerine kim ve hangi saat önerisiyle döner */
    async gelemiyorOner(id, son) {
      const { F } = await yetki('sahip'); const B = bugun(); await planla(F, son > gunEkle(B, 14) ? son : gunEkle(B, 14));
      return oku(['siteler', 'isler', 'kullanicilar'], async a => {
        const S = esle(await a.firma('siteler', F)), C = await calisanlar(a, F), k = C.find(x => x.id === id); if (!k) throw new Hata('Kayıt bulunamadı.');
        const I = sirala((await a.tarih(F, B, son)).filter(gorunen)), dolu = {}, SURE = 60; for (const i of I) if (!bende(i, id) && i.durum !== 'bitti') for (const c of kisileri(i)) (dolu[`${c}|${i.tarih}`] ||= []).push(dkOku(i.saat));
        const aday = C.filter(x => x.id !== id && x.durum === 'acik');
        const isler = I.filter(i => bende(i, id) && (i.durum === 'bekliyor' || i.durum === 'tekrar')).map(i => {
          const kalan = i.ekip ? i.ekip.filter(x => x !== id).length : 0; if (kalan) return { ...gorunum(i, S), ekipte: kalan, onerKim: '', onerSaat: i.saat };
          const bas = Math.max(dkOku(i.saat), i.tarih === B ? Math.ceil((simdiDk() + 15) / 15) * 15 : 0); let iyi = null;
          for (const c of aday.filter(x => !yokMu(x, i.tarih))) { const d = dolu[`${c.id}|${i.tarih}`] || []; let t = bas; while (t < 1425 && d.some(x => Math.abs(x - t) < SURE)) t += 15; if (!iyi || t < iyi.t || (t === iyi.t && d.length < iyi.n)) iyi = { c: c.id, t, n: d.length }; }
          if (iyi) { iyi.t = Math.min(iyi.t, 1425); (dolu[`${iyi.c}|${i.tarih}`] ||= []).push(iyi.t); }
          return { ...gorunum(i, S), onerKim: iyi?.c || '', onerSaat: dkYaz(iyi ? iyi.t : Math.min(bas, 1425)) };
        });
        return { ad: k.ad, neden: yokMu(k, B) ? k.yok.neden || '' : '', isler, aday: aday.map(x => ({ id: x.id, ad: x.ad })) };
      });
    },
    async yokYaz(id, son) { const { k: kim, F } = await yetki('sahip'); await yaz(['kullanicilar'], async a => { const k = benim(await a.al('kullanicilar', id), F), neden = k.yok?.neden || ''; yokBitir(k); if (son) { k.yok = { bas: bugun(), son, neden }; (k.yoklar ||= []).push({ bas: bugun(), son, neden, kim: kim.ad }); } await a.koy('kullanicilar', k); }); await degisti(); },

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
    async uyelik() { const { f, F } = await yetki('sahip'); return oku(['uyelik', 'paketler', 'siteler', 'kullanicilar'], async a => ({ liste: uyelikSira(await a.firma('uyelik', F)), paket: (await a.al('paketler', f.paketId)) || null, gecmis: (f.paketGecmis || []).slice().reverse(), denemeBitis: f.denemeBitis, iptal: f.iptal || null, site: (await a.firma('siteler', F)).filter(s => s.durum === 'acik').length, calisan: (await calisanlar(a, F)).filter(k => k.durum === 'acik').length })); },
    async paketler() { const { f } = await yetki('sahip'); return oku(['paketler', 'ayar'], async a => ({ secili: f.paketId, denemeGun: (await a.al('ayar', 'genel')).denemeGun, liste: (await a.hepsi('paketler')).sort((x, y) => x.sira - y.sira) })); },
    /* ilk seçimde ücretsiz deneme başlar; sonra paket değişir, eski anlaşma kayıtta kalır */
    async paketSec(id) {
      const { F } = await yetki('sahip'); const r = await yaz(['firmalar', 'paketler', 'siteler', 'kullanicilar', 'ayar'], async a => {
        const f = await a.al('firmalar', F), p = await a.al('paketler', id); if (!p) throw new Hata('Paket seç.'); if (f.paketId === id) throw new Hata('Zaten bu paketi kullanıyorsun.');
        const sn = (await a.firma('siteler', F)).filter(s => s.durum === 'acik').length, cn = (await calisanlar(a, F)).filter(k => k.durum === 'acik').length; if (p.site && sn > p.site) throw new Hata(`${p.ad} paket ${p.site} binaya kadar, sende ${sn} bina var.`); if (p.calisan && cn > p.calisan) throw new Hata(`${p.ad} paket ${p.calisan} çalışana kadar, sende ${cn} çalışan var.`);
        const ilk = !f.paketId; f.paketId = id; paketIsle(f, p); if (ilk) { const g = (await a.al('ayar', 'genel')).denemeGun; f.denemeBitis = g ? gunEkle(bugun(), g) : null; } await a.koy('firmalar', f); return ilk ? 'basladi' : 'degisti';
      });
      await degisti(); return r;
    },
    async uyelikIptal() { const { F } = await yetki('sahip'); await yaz(['firmalar', 'uyelik'], async a => { const f = await a.al('firmalar', F); if (f.iptal) throw new Hata('Üyelik zaten iptal edildi.'); const B = bugun(), son = (await a.firma('uyelik', F)).filter(u => u.durum === 'alindi').map(u => u.gun).sort().pop(); let bitis = f.denemeBitis && f.denemeBitis >= B ? f.denemeBitis : B; if (son && bitis === B) { bitis = vadeGunu(sonrakiDonem(donemi(son)), +son.slice(8)); if (bitis < B) bitis = B; } f.iptal = { an: Date.now(), bitis }; await a.koy('firmalar', f); }); await degisti(); },
    async uyelikSurdur() { const { F } = await yetki('sahip'); await yaz(['firmalar'], async a => { const f = await a.al('firmalar', F); if (!f.iptal) throw new Hata('Üyelik zaten sürüyor.'); f.iptal = null; await a.koy('firmalar', f); }); await degisti(); },

    async destekim() { const { F } = await yetki('sahip'); return oku(['destek'], async a => (await a.al('destek', F))?.mesajlar || []); },
    async destekYaz(metin) { const { F } = await yetki('sahip'); metin = kes(metin, 1000); if (!metin) throw new Hata('Sorunu yaz.'); await yaz(['destek'], async a => { const d = await a.al('destek', F) || { id: F, firmaId: F, mesajlar: [] }; d.mesajlar.push({ kim: 'firma', metin, an: Date.now() }); d.durum = 'yeni'; d.son = Date.now(); await a.koy('destek', d); }); await degisti(); }
  };

  const uyelikSira = l => l.sort((x, y) => y.gun.localeCompare(x.gun) || y.faturaNo.localeCompare(x.faturaNo) || x.firmaId.localeCompare(y.firmaId));
  async function bagla(a, F, k, odemeId, faturaId) { const t = benim(await a.al('tahsilatlar', odemeId), F), al = await a.al('alacaklar', t.alacakId), x = benim(await a.al('faturalar', faturaId), F); if (t.geri) throw new Hata('Bu ödeme geri alındı.'); if (x.iptal) throw new Hata('Bu fatura iptal.'); if (x.siteId !== al?.siteId) throw new Hata('Fatura başka bir binaya ait.'); if (t.faturaId === faturaId) return; const e = t.faturaId && await a.al('faturalar', t.faturaId); t.faturaId = faturaId; t.gecmis.push(satir(k.ad, e ? `Fatura ${e.no} yerine ${x.no} bağlandı` : `Fatura ${x.no} bağlandı`)); await a.koy('tahsilatlar', t); }

  /* ---------- yönetim: şifreleri ve apartmanların ödediği parayı HİÇ almaz ---------- */
  const firmaGor = async (a, f, P) => ({ id: f.id, ad: f.ad, eposta: (await a.al('kullanicilar', f.id))?.eposta || '', durum: f.durum, telefon: f.telefon, acilis: f.acilis, biter: f.iptal?.bitis || '', paketId: f.paketId, paket: P.get(f.paketId)?.ad || '', ucret: P.get(f.paketId)?.ucret || 0, denemeBitis: f.denemeBitis, paketGecmis: (f.paketGecmis || []).slice().reverse(), site: (await a.firma('siteler', f.id)).filter(s => s.durum === 'acik').length, kisi: (await calisanlar(a, f.id)).filter(k => k.durum === 'acik').length, ilk: !(await a.al('kullanicilar', f.id))?.sifre });
  const YD = ['firmalar', 'paketler', 'siteler', 'kullanicilar', 'ayar'];
  const yonetim = {
    async firmalar() { await yetki('yonetim'); return oku(YD, async a => { const P = esle(await a.hepsi('paketler')), l = []; for (const f of (await a.hepsi('firmalar')).sort((x, y) => x.id - y.id)) l.push(await firmaGor(a, f, P)); return l; }); },
    async firma(id) { await yetki('yonetim'); return oku(YD, async a => { const f = await a.al('firmalar', id); if (!f) throw new Hata('Firma bulunamadı.'); return firmaGor(a, f, esle(await a.hepsi('paketler'))); }); },
    /* firmaların BİZE yaptığı üyelik ödemeleri; apartmanların ödediği para burada yoktur */
    async odemeler(firmaId) { await yetki('yonetim'); return oku(['uyelik', 'firmalar'], async a => { const F = (await a.hepsi('firmalar')).sort((x, y) => x.id - y.id), ad = new Map(F.map(f => [f.id, f.ad])); if (firmaId && !ad.has(firmaId)) throw new Hata('Firma bulunamadı.'); return { firmalar: F.map(f => ({ id: f.id, ad: f.ad })), liste: uyelikSira(firmaId ? await a.firma('uyelik', firmaId) : await a.hepsi('uyelik')).map(u => ({ ...u, ad: ad.get(u.firmaId) || '' })) }; }); },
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
