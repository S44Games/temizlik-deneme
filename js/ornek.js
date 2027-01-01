'use strict';
/* DENEME VERİSİ. Hepsi uydurma. Tarihler cihazın bugününe göre kurulur: bugün hep iş vardır. */
const ISLER_HAZIR = ['Süpürme', 'Silme', 'Asansör', 'Camlar', 'Kapılar', 'Korkuluk', 'Çöp'];
const IS_UZUN = { 'Süpürme': 'Merdivenler süpürüldü', 'Silme': 'Merdivenler silindi', 'Asansör': 'Asansör silindi', 'Camlar': 'Camlar silindi', 'Kapılar': 'Kapılar silindi', 'Korkuluk': 'Korkuluklar silindi', 'Çöp': 'Çöpler alındı' };
const DENEME_GIRIS = [
  { id: '1042-1', ad: 'Ayşe', alt: 'Çalışan', sifre: 'ayse1234' },
  { id: '1042-2', ad: 'Mehmet', alt: 'Çalışan', sifre: 'mehmet1234' },
  { id: '1042-3', ad: 'Zeynep', alt: 'Ekip başı' },
  { id: '1042-4', ad: 'Emre', alt: 'Ekipte' },
  { id: '1042', ad: 'Örnek Temizlik', alt: 'Şirket sahibi', sifre: 'sahip1234' },
  { id: '1000', ad: 'Yönetim', alt: 'Firmaları açan', sifre: 'yonetim1234' }];

/* GEÇMİŞ KAYITLAR (uydurma): ilk aydan bugüne ödemeler, anlaşmalar, faturalar, IBAN ve üyelik ödemeleri.
   Yeni kurulumda da eski sürümden geçişte de kullanılır. B: örneğin kurulduğu gün. */
function ornekGecmis(B) {
  const F = '1042', KIM = 'Örnek Temizlik', dn = donemi(B), g0 = haftaGun(B), basi = k => `${donemEkle(dn, -k)}-01`;
  const t = (gun, saat) => { const d = gunOku(gun); d.setHours(0, dkOku(saat), 0, 0); return d.getTime(); };
  const V = { alacaklar: [], tahsilatlar: [], anlasmalar: [], faturalar: [], belgeler: [], ibanlar: [], uyelik: [], firmalar: {} };
  const odeme = (id, a, tutar, yol, gun, saat, ek) => { const an = t(gun, saat), o = { id, firmaId: F, alacakId: a.id, tutar, yol, an, gun, kaydeden: KIM, faturaId: '', geri: null, gecmis: [{ an, kim: KIM, ne: 'Kaydedildi' }], ...ek }; V.tahsilatlar.push(o); return o; };
  const fatura = (siteId, donem, gun, tutar, odemeler) => { const f = { id: `ft-${siteId}-${donem}`, firmaId: F, siteId, no: '', gun, tutar, belgeId: 'bl-ornek-fatura', an: t(gun, '17:30'), kim: KIM, iptal: null }; V.faturalar.push(f); odemeler.forEach(o => { o.faturaId = f.id; o.gecmis.push({ an: f.an, kim: KIM, ne: 'Fatura bağlandı' }); }); return f; };
  V.belgeler.push({ id: 'bl-ornek-fatura', firmaId: F, cizim: 'fatura', ad: 'Örnek fatura', an: t(basi(3), '09:00') });
  for (const [siteId, fark, gunler, ilk, yol, eski, yeni] of [['gunes', -2, [0, 3], 3, 'havale', 12000, 12000], ['yildiz', 1, [0, 2, 4], 3, 'havale', 17000, 18500], ['cinar', -3, [0, 3], 3, 'havale', 3000, 3000], ['lale', 6, [0, 1, 5], 2, 'elden', 2500, 2500], ['papatya', -1, [0, 1, 4], 3, 'elden', 9000, 9000]]) {
    const gun = +gunEkle(B, fark).slice(8), anlasma = (n, bas, aylik, kagit) => { const id = `an-${siteId}-${n}`; V.anlasmalar.push({ id, firmaId: F, siteId, bas, gunler: gunler.map(x => (g0 + x) % 7).sort(), aylik, odemeGunu: gun, durum: 'gecerli', an: t(bas, '09:30'), kim: KIM, belgeler: kagit.map((_, i) => `bl-${id}-${i + 1}`) }); kagit.forEach((ad, i) => V.belgeler.push({ id: `bl-${id}-${i + 1}`, firmaId: F, cizim: 'kagit', ad, an: t(bas, '09:30') })); };
    anlasma(1, basi(ilk), eski, siteId === 'lale' ? [] : ['1. sayfa', '2. sayfa']); if (yeni !== eski) anlasma(2, basi(1), yeni, ['1. sayfa']);
    for (let k = ilk; k > 0; k--) {
      const donem = donemEkle(dn, -k), vade = vadeGunu(donem, gun), tutar = k > 1 ? eski : yeni, a = { id: `ay-${siteId}-${donem}`, firmaId: F, siteId, donem, tur: 'aylik', ad: '', tutar, vade, isId: '' }, id = `t-${a.id}`; V.alacaklar.push(a);
      if (siteId === 'yildiz' && k === 2) fatura(siteId, donem, vade, tutar, [odeme(id, a, 10000, yol, vade, '11:10'), odeme(id + '-2', a, tutar - 10000, 'elden', gunEkle(vade, +vade.slice(8) < 24 ? 4 : 0), '15:40')]);
      else { if (siteId === 'papatya' && k === 1) { const y = odeme(id + '-y', a, 900, yol, vade, '10:50'), g = { an: t(vade, '11:05'), kim: KIM, sebep: 'Tutar yanlış yazıldı' }; y.geri = g; y.gecmis.push({ an: g.an, kim: KIM, ne: 'Geri alındı', sebep: g.sebep }); } fatura(siteId, donem, vade, tutar, [odeme(id, a, tutar, yol, vade, '11:20')]); }
    }
  }
  V.faturalar.push({ id: `ft-gunes-${dn}`, firmaId: F, siteId: 'gunes', no: '', gun: B, tutar: 12000, belgeId: 'bl-ornek-fatura', an: t(B, '00:01'), kim: KIM, iptal: null });
  V.faturalar.sort((a, b) => a.an - b.an || a.id.localeCompare(b.id)).forEach((f, i) => { f.no = noYaz(i + 1); });
  V.ibanlar.push({ id: 'ib-1', firmaId: F, iban: 'TR11 1111 1111 1111 1111 1111 11', an: t(basi(3), '09:10'), kim: KIM }, { id: 'ib-2', firmaId: F, iban: 'TR00 0000 0000 0000 0000 0000 00', an: t(basi(1), '10:00'), kim: KIM });
  // firmaların yönetime ödediği üyelik: [firma, ayın günü, kaç ay önce başladı, kaç ay önce bitti, ücret, paket]
  let no = 0; const U = [['1042', 1, 3, 0, 600, 'Orta'], ['1043', 3, 2, 0, 300, 'Küçük'], ['1044', 2, 2, 0, 1000, 'Büyük'], ['1045', 2, 2, 0, 300, 'Küçük'], ['1046', 2, 1, 1, 600, 'Orta']];
  for (let k = 3; k >= 0; k--) for (const [firmaId, g, ilk, son, tutar, paket] of U.slice().sort((a, b) => a[1] - b[1])) if (k <= ilk && k >= son) { const donem = donemEkle(dn, -k), red = firmaId === '1045' && !k; V.uyelik.push({ id: `uy-${firmaId}-${donem}`, firmaId, donem, gun: k ? vadeGunu(donem, g) : `${donem}-${iki(Math.min(g, +B.slice(8)))}`, tutar, paket, yol: 'kart', durum: red ? 'cekilemedi' : 'alindi', faturaNo: red ? '' : noYaz(++no) }); }
  for (const [id, g, ilk, , ucret, paket] of U) V.firmalar[id] = { bas: vadeGunu(donemEkle(dn, -ilk), g), ucret, paket };
  return V;
}
/* Kayıt noları: firma içinde, eskiden yeniye sıralı */
const numarala = (T, son = 0) => { for (const x of T.filter(x => !x.no).sort((a, b) => a.an - b.an || a.id.localeCompare(b.id))) x.no = ++son; return son; };

/* ÖRNEK EKİP: üç kişi aynı binaya gider. bugunlu: bugünkü iş de kurulur (yeni kurulumda); geçişte bugünkü işi plan kendisi açar. */
function ornekEkip(B, bugunlu) {
  const F = '1042', TEL = '0500 000 00 00', simdi = Date.now(), Z = '1042-3', E = '1042-4', T = '1042-5', AD = { [Z]: 'Zeynep', [E]: 'Emre', [T]: 'Fatma' }, G = n => (haftaGun(B) + n) % 7;
  const V = { kullanicilar: [], siteler: [], ekipler: [], isler: [], mesailer: [], fotolar: [], anlasmalar: [] }, t = (gun, dk) => { const d = gunOku(gun); d.setHours(0, dk, 0, 0); return d.getTime(); };
  for (const [id, tutar] of [[Z, 15000], [E, 13000], [T, 12000]]) V.kullanicilar.push({ id, firmaId: F, rol: 'calisan', ad: AD[id], telefon: TEL, durum: 'acik', sifre: null, tekKod: null, katildi: simdi - 20 * 864e5, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: simdi - 20 * 864e5, ucret: { tur: 'aylik', tutar } });
  V.ekipler.push({ id: 'grup-a', firmaId: F, ad: 'A Ekibi', basi: Z, uyeler: [Z, E, T], durum: 'acik', acilis: simdi - 20 * 864e5 });
  const bas = gunEkle(B, -14), og = Math.min(28, +B.slice(8)), saat = bugunlu ? dkYaz(Math.min(1425, Math.round((simdiDk() + Math.min(20, Math.max(1, 1435 - simdiDk()))) / 5) * 5)) : '14:00';
  const s = { id: 'deniz', firmaId: F, ad: 'Deniz Plaza', bloklar: [{ id: 'b1', ad: '', kod: jeton(), sayi: kodUret() }], plan: [0, 2, 4].map(n => ({ gun: G(n), saat: n ? '09:00' : saat, calisanId: Z, ekipId: 'grup-a' })).sort((x, y) => x.gun - y.gun), blokDk: 105, isler: ['Giriş kapısı silindi', 'Merdivenler silindi', 'Asansör silindi', 'Camlar silindi', 'Çöpler alındı', 'Otopark süpürüldü'], kat: 6, aylik: 15000, odemeGunu: og, ilkDonem: sonrakiDonem(donemi(B)), durum: 'acik', bilgi: { yonetici: 'Plaza yöneticisi', yoneticiTel: TEL, adres: 'Örnek Cadde, No 5', sifre: '5060', anahtar: 'Güvenlikte', oda: 'Zemin kat, yangın kapısının yanı', not: '' }, calisanGorsun: true, acilis: t(bas, 540) };
  V.siteler.push(s); V.anlasmalar.push({ id: 'an-deniz-1', firmaId: F, siteId: 'deniz', bas, gunler: s.plan.map(p => p.gun), aylik: 15000, odemeGunu: og, durum: 'gecerli', an: t(bas, 570), kim: 'Örnek Temizlik', belgeler: [] });
  const is = (gun, sa, ek) => { const i = { id: `v-deniz-b1-${gun}`, firmaId: F, siteId: 'deniz', blokId: 'b1', tarih: gun, saat: sa, calisanId: Z, ekipId: 'grup-a', ekip: [Z, E, T], ekipAd: 'A Ekibi', durum: 'bekliyor', kaynak: 'plan', yapilacak: s.isler.map(ad => ({ ad, tamam: 0 })), giris: 0, cikis: 0, fotoIstek: null, eksikler: [], not: '', onay: '', tekrarNot: '', ekAd: '', ucret: 0, alacakta: false, yeni: false, ...ek }; V.isler.push(i); return i; };
  for (let g = 13; g > 0; g--) { const gun = gunEkle(B, -g), p = s.plan.find(x => x.gun === haftaGun(gun)); if (!p) continue; const b = 541 + g % 4, c = b + 132 + g % 9, gi = t(gun, b), ci = t(gun, c), i = is(gun, '09:00', { durum: 'bitti', giris: gi, cikis: ci, onay: 'onay', fotoIstek: { etiket: '2. kat', metin: '2. katın fotoğrafını çek' } });
    i.yapilacak.forEach((y, n) => { y.tamam = gi + (ci - gi) * (n + 1) / 8; y.kim = [Z, E, T][n % 3]; });
    [Z, E, T].forEach((k, n) => V.mesailer.push({ id: `m-deniz-${gun}-${n}`, firmaId: F, isId: i.id, siteId: 'deniz', calisanId: k, ad: AD[k], tarih: gun, giris: gi + n * 2 * 6e4, cikis: n === 1 && g % 5 === 0 ? ci - 20 * 6e4 : ci, ekleyen: '', duzeltme: [] }));
    [['kapi', 'Giriş kapısı'], ['merd', 'Merdiven'], ['asan', 'Asansör'], ['cam', '2. kat']].forEach(([cizim, etiket], n) => V.fotolar.push({ id: `f-${i.id}-${n}`, firmaId: F, isId: i.id, etiket, cizim, an: Math.round(gi + (ci - gi) * [.05, .4, .6, .85][n]), istek: n === 3 })); }
  if (bugunlu) is(B, saat);
  return V;
}
/* ÖRNEK GİDERLER, MAKBUZ VE FATURA */
function ornekHesap(B) {
  const F = '1042', KIM = 'Örnek Temizlik', dn = donemi(B), V = { giderler: [], makbuzlar: [], sonMakbuz: 2, sonFatura: 1 }, t = (gun, saat) => new Date(`${gun}T${saat}`).getTime();
  const g = (id, tur, tutar, gun, ek) => V.giderler.push({ id, firmaId: F, yon: 'gider', tur, tutar, gun, siteId: '', calisanId: '', not: '', belgeId: '', tekrar: false, kok: '', an: t(gun, '18:10'), kim: KIM, geri: null, gecmis: [{ an: t(gun, '18:10'), kim: KIM, ne: 'Kaydedildi' }], ...ek });
  // her ay tekrar edenler: ilk kayıt üç ay önce, sonrakiler ondan türer; bu ayınkini uygulama günü gelince yazar
  for (const [ad, tur, tutar, gun, not] of [['maas', 'Maaş', 21000, 5, 'Çalışan maaşları'], ['muh', 'Muhasebe', 1500, 10, 'Mali müşavir'], ['sgk', 'Sigorta', 6200, 20, 'Çalışan sigortaları']]) for (let k = 3; k > 0; k--) { const d = donemEkle(dn, -k), kok = `gd-${ad}`; g(k === 3 ? kok : `${kok}-${d}`, tur, tutar, vadeGunu(d, gun), k === 3 ? { tekrar: true, not } : { kok, not }); }
  for (let k = 3; k > 0; k--) { const d = donemEkle(dn, -k); g(`gd-malz-${d}`, 'Malzeme', [0, 2850, 3100, 2400][k], vadeGunu(d, 8), { not: 'Deterjan, çöp poşeti' }); g(`gd-yakit-${d}`, 'Yakıt', [0, 2200, 1950, 2050][k], vadeGunu(d, 15)); }
  g('gd-kira-geri', 'Kira', 400, vadeGunu(donemEkle(dn, -1), 3), { not: 'Depo', geri: { an: t(vadeGunu(donemEkle(dn, -1), 4), '10:00'), kim: KIM, sebep: 'Yanlış tutar' } });
  g('gd-ek-gelir', 'Eski makine satışı', 1200, vadeGunu(donemEkle(dn, -2), 12), { yon: 'gelir' });
  const m = (id, tur, no, kime, ne, gun, tutar, oran, ek) => V.makbuzlar.push({ id, firmaId: F, tur, no, siteId: '', kime, adres: '', vergiDairesi: '', vergiNo: '', ne, not: '', oran, ...kdvHesap(tutar, oran, true), gun, odemeId: '', resmiNo: '', an: t(gun, '16:00'), kim: KIM, iptal: null, gecmis: [{ an: t(gun, '16:00'), kim: KIM, ne: 'Yazıldı' }], ...ek });
  const o = donemEkle(dn, -1); m('mk-1', 'makbuz', 'M-0001', 'Lale Apartmanı', `${ayYil(o)} temizliği`, vadeGunu(o, 7), 2500, 0, { siteId: 'lale' }); m('mk-2', 'fatura', 'F-0001', 'Yıldız Residence', `${ayYil(o)} temizlik hizmeti`, vadeGunu(o, 9), 18500, 20, { siteId: 'yildiz', adres: 'Örnek Sokak, No 12' }); m('mk-3', 'makbuz', 'M-0002', 'Papatya Evleri', 'Halı yıkama', vadeGunu(o, 18), 900, 0, { siteId: 'papatya', iptal: { an: t(vadeGunu(o, 18), '17:00'), kim: KIM, sebep: 'Yanlış tutar' } });
  return V;
}

async function ornekVeri(ozetle) {
  const V = { ...Object.fromEntries(['anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik'].map(x => [x, []])), ekipler: [], mesailer: [], giderler: [], makbuzlar: [], davetler: [], ayar: [], firmalar: [], paketler: [], kullanicilar: [], siteler: [], isler: [], fotolar: [], alacaklar: [], tahsilatlar: [], eksikler: [], bildirimler: [], destek: [] };
  const B = bugun(), simdi = Date.now(), dk = simdiDk(), F = '1042', TEL = '0500 000 00 00';
  const gunOnce = (g, s) => { const d = gunOku(gunEkle(B, -g)); d.setHours(0, dkOku(s), 0, 0); return d.getTime(); };
  // bugünün saatleri "şimdi"ye göre; gece yarısına yakınsa sıkıştırılır ki gün taşmasın
  const g0 = Math.min(1, dk / 200), g1 = Math.min(1, (1435 - dk) / 200);
  const fark = n => Math.max(1, Math.round(dk + n * (n < 0 ? g0 : g1)));
  const an = n => { const d = new Date(); d.setHours(0, fark(n), 0, 0); return Math.min(d.getTime(), simdi); };
  const saat5 = n => { const t = fark(n); return dkYaz(Math.abs(n) * (n < 0 ? g0 : g1) < 6 ? t : Math.round(t / 5) * 5); };

  V.paketler.push({ id: 'kucuk', ad: 'Küçük', ucret: 300, site: 10, calisan: 3, sira: 1 }, { id: 'orta', ad: 'Orta', ucret: 600, site: 30, calisan: 10, sira: 2 }, { id: 'buyuk', ad: 'Büyük', ucret: 1000, site: 0, calisan: 0, sira: 3 });
  V.ayar.push({ id: 'genel', denemeGun: 14 }, { id: 'ornek', gun: B, degisti: false }, { id: 'sema', surum: 3 });

  const firma = (id, ad, paketId, ac, ek = {}) => V.firmalar.push({ id, ad, paketId, durum: 'acik', acilis: simdi - ac * 864e5, denemeBitis: null, unvan: ad, telefon: TEL, vergiDairesi: '', vergiNo: '', iban: '', logo: '', bildirimAyar: { geciken: true, biten: true, eksik: true, odeme: true, aksam: false }, sonCalisan: 0, sonKayit: 0, paketGecmis: [], ...ek });
  firma('1042', 'Örnek Temizlik', 'orta', 90, { vergiDairesi: 'Örnek', vergiNo: '000 000 0000', iban: 'TR00 0000 0000 0000 0000 0000 00', sonCalisan: 2 });
  firma('1043', 'Parlak Ev', 'kucuk', 70, { sonCalisan: 2 }); firma('1044', 'Mavi Tesis', 'buyuk', 60, { sonCalisan: 14 });
  firma('1045', 'Ada Temizlik', 'kucuk', 40, { sonCalisan: 1 }); firma('1046', 'Yeni Gün', 'orta', 30, { durum: 'kapali', sonCalisan: 5 });

  const kisi = (id, firmaId, rol, ad, ek = {}) => { const k = { id, firmaId, rol, ad, telefon: TEL, durum: 'acik', sifre: null, tekKod: null, surum: 1, hatali: 0, kilit: 0, bildirim: true, yok: null, acilis: simdi - 30 * 864e5, ...ek }; V.kullanicilar.push(k); return k; };
  kisi('1000', '*', 'yonetim', 'Yönetim'); kisi('1042', F, 'sahip', 'Örnek Temizlik'); kisi('1042-1', F, 'calisan', 'Ayşe'); kisi('1042-2', F, 'calisan', 'Mehmet');
  for (const [f, n, s] of [['1043', 2, 6], ['1044', 14, 38], ['1045', 1, 4], ['1046', 5, 11]]) {
    kisi(f, f, 'sahip', V.firmalar.find(x => x.id === f).ad);
    for (let i = 1; i <= n; i++) kisi(`${f}-${i}`, f, 'calisan', `Çalışan ${i}`);
    for (let i = 1; i <= s; i++) V.siteler.push({ id: `s${f}-${i}`, firmaId: f, ad: `Örnek Apartman ${i}`, bloklar: [{ id: 'b1', ad: '', kod: jeton(), sayi: kodUret() }], plan: [], blokDk: 60, isler: ISLER_HAZIR.slice(), kat: 4, aylik: 0, odemeGunu: 5, ilkDonem: donemi(B), durum: 'acik', bilgi: {}, calisanGorsun: false, acilis: simdi });
  }
  const eskiler = await ozetle(jeton(20)); V.kullanicilar.forEach(k => { if (!k.sifre) k.sifre = eskiler; });
  await Promise.all(DENEME_GIRIS.filter(g => g.sifre).map(async g => { V.kullanicilar.find(k => k.id === g.id).sifre = await ozetle(g.sifre); }));

  // haftalık düzen: 0 = bugünün günü, 1 = yarınki gün...
  const G = n => (haftaGun(B) + n) % 7, A = '1042-1', M = '1042-2';
  const site = (id, ad, bloklar, plan, aylik, vade, ek) => { const s = { id, firmaId: F, ad, bloklar: bloklar.map((b, i) => ({ id: `b${i + 1}`, ad: b, kod: jeton(), sayi: kodUret() })), plan: plan.map(([g, saat, calisanId]) => ({ gun: G(g), saat, calisanId })), blokDk: 70, isler: ISLER_HAZIR.slice(), kat: 4, aylik, odemeGunu: +vade.slice(8), ilkDonem: donemi(B), durum: 'acik', bilgi: { yonetici: 'Site yöneticisi', yoneticiTel: TEL, adres: 'Örnek Sokak, No 12', sifre: '', anahtar: '', oda: '', not: '', ...ek }, calisanGorsun: true, acilis: simdi - 60 * 864e5 }; V.siteler.push(s); return s; };
  const gunes = site('gunes', 'Güneş Sitesi', ['A Blok', 'B Blok', 'C Blok'], [[0, '08:00', A], [3, '08:00', A]], 12000, gunEkle(B, -2), { sifre: '2580', anahtar: 'Görevlide', oda: 'A Blok, zemin kat' });
  const yildiz = site('yildiz', 'Yıldız Residence', [''], [[0, '13:30', A], [2, '09:00', A], [4, '09:00', A]], 18500, gunEkle(B, 1), { sifre: '1470', anahtar: 'Güvenlikte', oda: 'Otopark katı' });
  const cinar = site('cinar', 'Çınar Apartmanı', [''], [[0, '08:30', M], [3, '08:30', M]], 3000, gunEkle(B, -3), { sifre: '3690', anahtar: 'Bizde, 2 numaralı', oda: 'Bodrum kat, sağdaki kapı', not: 'Pazartesi çöp 09.00’dan önce' });
  const lale = site('lale', 'Lale Apartmanı', [''], [[0, '10:00', M], [1, '09:00', A], [5, '10:00', M]], 2500, gunEkle(B, 6), { sifre: '4826', anahtar: 'Bizde, 5 numaralı' });
  const papatya = site('papatya', 'Papatya Evleri', [''], [[0, '13:00', M], [1, '13:00', M], [4, '13:00', M]], 9000, gunEkle(B, -1), { oda: 'Giriş katı' });

  const FC = [['kapi', 'Giriş kapısı'], ['merd', 'Merdiven'], ['asan', 'Asansör'], ['cam', '2. kat']];
  const isYaz = (s, b, tarih, saat, calisanId, ek = {}) => { const i = { id: `v-${s.id}-${s.bloklar[b].id}-${tarih}`, firmaId: F, siteId: s.id, blokId: s.bloklar[b].id, tarih, saat, calisanId, durum: 'bekliyor', kaynak: 'plan', yapilacak: s.isler.map(x => ({ ad: IS_UZUN[x] || x, tamam: 0 })), giris: 0, cikis: 0, fotoIstek: null, eksikler: [], not: '', onay: '', tekrarNot: '', ekAd: '', ucret: 0, alacakta: false, yeni: false, ...ek }; V.isler.push(i); return i; };
  const bitmis = (s, b, tarih, saat, calisanId, giris, cikis, onay, ek = {}) => {
    const i = isYaz(s, b, tarih, saat, calisanId, { durum: 'bitti', giris, cikis, onay, fotoIstek: { etiket: '2. kat', metin: '2. katın fotoğrafını çek' }, ...ek });
    i.yapilacak.forEach((y, n) => { y.tamam = giris + (cikis - giris) * (n + 1) / 8; });
    FC.forEach(([cizim, etiket], n) => V.fotolar.push({ id: `f-${i.id}-${n}`, firmaId: F, isId: i.id, etiket, cizim, an: Math.round(giris + (cikis - giris) * [.03, .5, .74, .88][n]), istek: n === 3 }));
    return i;
  };
  // geçmiş beş hafta: yapılmış ve onaylanmış
  for (let g = 34; g > 0; g--) for (const s of [gunes, yildiz, cinar, lale, papatya]) for (const p of s.plan) if (haftaGun(gunEkle(B, -g)) === p.gun) s.bloklar.forEach((_, b) => {
    const saat = dkYaz(dkOku(p.saat) + b * s.blokDk), gi = gunOnce(g, saat) + (1 + (g * 7 + b) % 6) * 6e4;
    bitmis(s, b, gunEkle(B, -g), saat, p.calisanId, gi, gi + (44 + (g * 11 + b * 5) % 19) * 6e4, 'onay');
  });
  // bugün: 3 bitti (1 onaylı, 2 onay bekliyor), 1 gecikti, 3 bekliyor
  bitmis(gunes, 0, B, saat5(-160), A, an(-158), an(-95), 'onay');
  const gb = bitmis(gunes, 1, B, saat5(-90), A, an(-88), an(-30), '', { eksikler: ['Sabun', 'Çöp poşeti'], not: 'Kapı zili çalışmıyor.' });
  isYaz(gunes, 2, B, saat5(10), A); isYaz(yildiz, 0, B, saat5(120), A);
  const cb = bitmis(cinar, 0, B, saat5(-130), M, an(-126), an(-80), '', { eksikler: ['Paspas'] });
  isYaz(lale, 0, B, saat5(-40), M); isYaz(papatya, 0, B, saat5(140), M);

  const eksik = (id, s, blokId, isId, calisanId, maddeler, t, durum) => V.eksikler.push({ id, firmaId: F, siteId: s.id, blokId, isId, calisanId, maddeler, foto: '', an: t, durum, gonderme: durum === 'gonderildi' ? t + 36e5 : 0 });
  eksik('e1', gunes, 'b2', gb.id, A, ['Sabun', 'Çöp poşeti'], gb.cikis, 'bekliyor'); eksik('e2', cinar, 'b1', cb.id, M, ['Paspas'], cb.cikis, 'bekliyor'); eksik('e3', papatya, 'b1', '', M, ['Cam suyu'], gunOnce(2, '14:10'), 'gonderildi');

  const borc = (s, tutar, vade) => { const a = { id: `ay-${s.id}-${donemi(B)}`, firmaId: F, siteId: s.id, donem: donemi(B), tur: 'aylik', ad: '', tutar, vade, isId: '' }; V.alacaklar.push(a); return a; };
  // bu ayın ödemeleri bu ayın içinde kalsın: "Alacaklar" ile "Ödeme geçmişi, Bu ay" aynı toplamı gösterir
  const ode = (a, tutar, yol, g) => { g = Math.min(g, +B.slice(8) - 1); const t = g ? gunOnce(g, '11:20') : an(-170); V.tahsilatlar.push({ id: 't-' + a.id, firmaId: F, alacakId: a.id, tutar, yol, an: t, gun: anGun(t), kaydeden: 'Örnek Temizlik', faturaId: '', geri: null, gecmis: [{ an: t, kim: 'Örnek Temizlik', ne: 'Kaydedildi' }] }); };
  ode(borc(gunes, 12000, gunEkle(B, -2)), 12000, 'havale', 2); ode(borc(yildiz, 18500, gunEkle(B, 1)), 10000, 'havale', 1); borc(cinar, 3000, gunEkle(B, -3)); borc(lale, 2500, gunEkle(B, 6)); ode(borc(papatya, 9000, gunEkle(B, -1)), 9000, 'elden', 1);

  const ge = ornekGecmis(B); for (const d of ['alacaklar', 'tahsilatlar', 'anlasmalar', 'faturalar', 'belgeler', 'ibanlar', 'uyelik']) V[d].push(...ge[d]);
  const go = V.tahsilatlar.find(x => x.id === `t-ay-gunes-${donemi(B)}`); go.faturaId = `ft-gunes-${donemi(B)}`; go.gecmis.push({ an: go.an, kim: 'Örnek Temizlik', ne: 'Fatura bağlandı' });
  for (const f of V.firmalar) { const u = ge.firmalar[f.id]; f.acilis = new Date(`${u.bas}T09:00`).getTime(); f.paketGecmis = [{ ad: u.paket, ucret: u.ucret, bas: u.bas }]; f.sonKayit = numarala(V.tahsilatlar.filter(x => x.firmaId === f.id)); }

  const eh = ornekEkip(B, true), he = ornekHesap(B); for (const d of ['kullanicilar', 'siteler', 'ekipler', 'isler', 'mesailer', 'fotolar', 'anlasmalar']) V[d].push(...eh[d]); V.giderler.push(...he.giderler); V.makbuzlar.push(...he.makbuzlar); Object.assign(V.firmalar[0], { sonCalisan: 5, sonMakbuz: he.sonMakbuz, sonFatura: he.sonFatura });
  V.kullanicilar.find(k => k.id === '1042-1').ucret = { tur: 'aylik', tutar: 12000 }; V.kullanicilar.find(k => k.id === '1042-2').ucret = { tur: 'gunluk', tutar: 500 };

  const bild = (id, tur, baslik, alt, t, yol) => V.bildirimler.push({ id, firmaId: F, aliciId: F, tur, baslik, alt, an: t, goruldu: false, yol });
  bild('b-biten-' + gb.id, 'biten', 'Güneş Sitesi, B Blok bitti', 'Ayşe, onayını bekliyor', gb.cikis, `#/is/${gb.id}`); bild('b-biten-' + cb.id, 'biten', 'Çınar Apartmanı bitti', 'Mehmet, onayını bekliyor', cb.cikis, `#/is/${cb.id}`);
  bild('b-eksik-e1', 'eksik', 'Sabun, çöp poşeti bitti', 'Güneş Sitesi, B Blok', gb.cikis, '#/eksikler'); bild('b-eksik-e2', 'eksik', 'Paspas bitti', 'Çınar Apartmanı', cb.cikis, '#/eksikler');

  const des = (firmaId, metin, t, durum, cevap) => V.destek.push({ id: firmaId, firmaId, durum, son: t, mesajlar: [{ kim: 'firma', metin, an: t }, ...(cevap ? [{ kim: 'yonetim', metin: cevap, an: t + 9e5 }] : [])] });
  des('1042', 'Kapı kodunu nasıl yazdırırım?', an(-25), 'yeni'); des('1045', 'Çalışanı başka güne nasıl alırım?', an(-60), 'yeni'); des('1043', 'Şifremi unuttum', gunOnce(2, '10:05'), 'cozuldu', 'Yeni kodunu telefonda söyledik.'); des('1046', 'Tekrar açmak istiyoruz', gunOnce(4, '15:30'), 'cozuldu', 'Görüştük, hazır olunca açacağız.');
  return V;
}
