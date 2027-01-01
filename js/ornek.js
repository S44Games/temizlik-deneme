'use strict';
/* DENEME VERİSİ. Hepsi uydurma. Tarihler cihazın bugününe göre kurulur: bugün hep iş vardır. */
const ISLER_HAZIR = ['Süpürme', 'Silme', 'Asansör', 'Camlar', 'Kapılar', 'Korkuluk', 'Çöp'];
const IS_UZUN = { 'Süpürme': 'Merdivenler süpürüldü', 'Silme': 'Merdivenler silindi', 'Asansör': 'Asansör silindi', 'Camlar': 'Camlar silindi', 'Kapılar': 'Kapılar silindi', 'Korkuluk': 'Korkuluklar silindi', 'Çöp': 'Çöpler alındı' };
const DENEME_GIRIS = [
  { id: '1042-1', ad: 'Ayşe', alt: 'Çalışan', sifre: 'ayse1234' },
  { id: '1042-2', ad: 'Mehmet', alt: 'Çalışan', sifre: 'mehmet1234' },
  { id: '1042', ad: 'Örnek Temizlik', alt: 'Şirket sahibi', sifre: 'sahip1234' },
  { id: '1000', ad: 'Yönetim', alt: 'Firmaları açan', sifre: 'yonetim1234' }];

async function ornekVeri(ozetle) {
  const V = { ayar: [], firmalar: [], paketler: [], kullanicilar: [], siteler: [], isler: [], fotolar: [], alacaklar: [], tahsilatlar: [], eksikler: [], bildirimler: [], destek: [] };
  const B = bugun(), simdi = Date.now(), dk = simdiDk(), F = '1042', TEL = '0500 000 00 00';
  const gunOnce = (g, s) => { const d = gunOku(gunEkle(B, -g)); d.setHours(0, dkOku(s), 0, 0); return d.getTime(); };
  // bugünün saatleri "şimdi"ye göre; gece yarısına yakınsa sıkıştırılır ki gün taşmasın
  const g0 = Math.min(1, dk / 200), g1 = Math.min(1, (1435 - dk) / 200);
  const fark = n => Math.max(1, Math.round(dk + n * (n < 0 ? g0 : g1)));
  const an = n => { const d = new Date(); d.setHours(0, fark(n), 0, 0); return Math.min(d.getTime(), simdi); };
  const saat5 = n => { const t = fark(n); return dkYaz(Math.abs(n) * (n < 0 ? g0 : g1) < 6 ? t : Math.round(t / 5) * 5); };

  V.paketler.push({ id: 'kucuk', ad: 'Küçük', ucret: 300, site: 10, calisan: 3, sira: 1 }, { id: 'orta', ad: 'Orta', ucret: 600, site: 30, calisan: 10, sira: 2 }, { id: 'buyuk', ad: 'Büyük', ucret: 1000, site: 0, calisan: 0, sira: 3 });
  V.ayar.push({ id: 'genel', denemeGun: 14 }, { id: 'ornek', gun: B, degisti: false });

  const firma = (id, ad, paketId, ac, ek = {}) => V.firmalar.push({ id, ad, paketId, durum: 'acik', acilis: simdi - ac * 864e5, denemeBitis: null, unvan: ad, telefon: TEL, vergiDairesi: '', vergiNo: '', iban: '', logo: '', bildirimAyar: { geciken: true, biten: true, eksik: true, odeme: true, aksam: false }, sonCalisan: 0, ...ek });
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
  await Promise.all(DENEME_GIRIS.map(async g => { V.kullanicilar.find(k => k.id === g.id).sifre = await ozetle(g.sifre); }));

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
  // geçmiş iki hafta: yapılmış ve onaylanmış
  for (let g = 13; g > 0; g--) for (const s of [gunes, yildiz, cinar, lale, papatya]) for (const p of s.plan) if (haftaGun(gunEkle(B, -g)) === p.gun) s.bloklar.forEach((_, b) => {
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
  const ode = (a, tutar, yol, g) => V.tahsilatlar.push({ id: 't-' + a.id, firmaId: F, alacakId: a.id, tutar, yol, an: gunOnce(g, '11:20') });
  ode(borc(gunes, 12000, gunEkle(B, -2)), 12000, 'havale', 2); ode(borc(yildiz, 18500, gunEkle(B, 1)), 10000, 'havale', 1); borc(cinar, 3000, gunEkle(B, -3)); borc(lale, 2500, gunEkle(B, 6)); ode(borc(papatya, 9000, gunEkle(B, -1)), 9000, 'elden', 1);

  const bild = (id, tur, baslik, alt, t, yol) => V.bildirimler.push({ id, firmaId: F, aliciId: F, tur, baslik, alt, an: t, goruldu: false, yol });
  bild('b-biten-' + gb.id, 'biten', 'Güneş Sitesi, B Blok bitti', 'Ayşe, onayını bekliyor', gb.cikis, `#/is/${gb.id}`); bild('b-biten-' + cb.id, 'biten', 'Çınar Apartmanı bitti', 'Mehmet, onayını bekliyor', cb.cikis, `#/is/${cb.id}`);
  bild('b-eksik-e1', 'eksik', 'Sabun, çöp poşeti bitti', 'Güneş Sitesi, B Blok', gb.cikis, '#/eksikler'); bild('b-eksik-e2', 'eksik', 'Paspas bitti', 'Çınar Apartmanı', cb.cikis, '#/eksikler');

  const des = (firmaId, metin, t, durum, cevap) => V.destek.push({ id: firmaId, firmaId, durum, son: t, mesajlar: [{ kim: 'firma', metin, an: t }, ...(cevap ? [{ kim: 'yonetim', metin: cevap, an: t + 9e5 }] : [])] });
  des('1042', 'Kapı kodunu nasıl yazdırırım?', an(-25), 'yeni'); des('1045', 'Çalışanı başka güne nasıl alırım?', an(-60), 'yeni'); des('1043', 'Şifremi unuttum', gunOnce(2, '10:05'), 'cozuldu', 'Yeni kodunu telefonda söyledik.'); des('1046', 'Tekrar açmak istiyoruz', gunOnce(4, '15:30'), 'cozuldu', 'Görüştük, hazır olunca açacağız.');
  return V;
}
