'use strict';
/* KAYITLAR: ödeme geçmişi, site kayıtları, anlaşma, IBAN, fatura, üyelik ödemeleri. Hiçbir kayıt silinmez. */
const YOL = { elden: 'elden', havale: 'havale', kart: 'kart' };
const gg = s => s.split('-').reverse().join('.'); // dosya ve baskıda 01.10.2026
const toplamAl = l => yuvar(l.reduce((n, o) => n + o.tutar, 0));

/* ---------- dışa alma ---------- */
async function indir(ad, icerik, tur) {
  const d = new File([icerik], ad, { type: tur });
  // ana ekrandan açılan iPhone uygulamasında indirme yoktur, paylaşma açılır
  if (navigator.standalone && navigator.canShare?.({ files: [d] })) { try { await navigator.share({ files: [d] }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; }
  const u = URL.createObjectURL(d), l = document.createElement('a'); l.href = u; l.download = ad; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const dosyaAdi = b => `${b.replace(/[çğıöşüÇĞİÖŞÜâ]/g, k => 'cgiosuCGIOSUa'['çğıöşüÇĞİÖŞÜâ'.indexOf(k)]).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}_${bugun()}.csv`;
/* v: { baslik, alt, kolon, satir, son } – sayı olan hücre para sayılır */
const excelIndir = async v => { if (!v.satir.length) throw new Hata('Listede kayıt yok.'); await indir(dosyaAdi(`${v.baslik} ${v.alt || ''}`), csvYap([v.kolon, ...v.satir]), 'text/csv'); haber('Excel dosyası hazır'); };
const yazdirKagit = v => kagitBas(h`<h1>${v.baslik}</h1><p>${v.alt && h`${v.alt}<br>`}${ben.rol === 'yonetim' ? 'Yönetim' : ben.firmaAd}, ${gg(bugun())}</p><table>${v.kolon && h`<thead><tr>${v.kolon.map(x => h`<th>${x}</th>`)}</tr></thead>`}<tbody>${v.satir.map(s => h`<tr>${s.map(x => h`<td class="${typeof x === 'number' && 'say'}">${typeof x === 'number' ? para(x) : x}</td>`)}</tr>`)}</tbody></table>${v.son && h`<p class="son">${v.son}</p>`}`);
function kagitBas(icerik) {
  document.getElementById('kagitlar')?.remove(); const k = document.createElement('div'); k.id = 'kagitlar'; k.innerHTML = cev(icerik); document.body.append(k); document.body.classList.add('kagitta');
  addEventListener('afterprint', () => { document.body.classList.remove('kagitta'); k.remove(); }, { once: true }); print();
}
const yazdirListe = v => { if (!v.satir.length) throw new Hata('Listede kayıt yok.'); yazdirKagit(v); };
const DISA = h`<button type="button" class="mini bilde" data-e="excel">${ic('indir', 17)}Excel indir</button><button type="button" class="mini bilde" data-e="yazdir">${ic('yaz', 17)}Yazdır</button><button type="button" class="yuv telde" data-e="disa" aria-label="İndir ya da yazdır">${ic('indir', 24)}</button>`;
/* ver(): o an ekrandaki süzgece göre listenin tamamı */
const disaEylem = ver => ({ excel: () => excelIndir(ver()), yazdir: () => { yazdirListe(ver()); }, async disa() { const s = await pencere(h`<div class="ic2"><h2>Listeyi al</h2>${dug('Excel indir', 'x', { c: 'kisa', ic: 'indir' })}${dug('Yazdır', 'y', { c: 'bos kisa', ic: 'yaz' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { x: () => 'x', y: () => 'y' }); if (s === 'x') await excelIndir(ver()); else if (s === 'y') yazdirListe(ver()); } });
const ODEME_KOLON = ['Kayıt no', 'Gün', 'Site', 'Ne için', 'Dönem', 'Alınan (TL)', 'Geri alınan (TL)', 'Nasıl', 'Kaydeden', 'Fatura no', 'Durum', 'Sebep'];
const odemeHucre = o => [noYaz(o.no), gg(o.gun), o.siteAd, o.baslik, ayYil(o.donem), o.geri ? 0 : o.tutar, o.geri ? o.tutar : 0, YOL[o.yol], o.kaydeden, o.faturaNo, o.geri ? 'Geri alındı' : 'Alındı', o.geri?.sebep || ''];
const odemeListesi = (baslik, alt, l) => { const g = l.filter(o => !o.geri); return { baslik, alt, kolon: ODEME_KOLON, satir: l.map(odemeHucre), son: `Toplam ${para(toplamAl(g))} TL, ${g.length} ödeme` }; };

/* ---------- ortak parçalar ---------- */
const satirlar = l => h`<div class="kart" style="padding:3px 14px"><div class="cizgili">${l.filter(Boolean).map(([a, b]) => h`<div class="sat"><span class="alt b">${a}</span><span class="sag ad rak deger">${b}</span></div>`)}</div></div>`;
const bagY = (i, ad, alt, yol) => h`<a class="bag" href="${yol}">${ic(i, 25)}<span>${ad}${alt && h`<span class="alt sol rak" style="font-weight:400">${alt}</span>`}</span><span class="ok2">${ic('ileri')}</span></a>`;
const koyuKart = (ust2, tutar, alt) => h`<div class="kart borc"><div style="font-size:15px;opacity:.85">${ust2}</div><div class="buyuk rak">${para(tutar)} TL</div><div class="rak" style="font-size:15.5px;margin-top:4px">${alt}</div></div>`;
const tutarYaz = (o, c = '') => h`<span class="ad rak ${c} ${o.geri && 'cizik'}">${para(o.tutar)} TL</span>`;
const odemeAlt = o => `${gunYil(o.gun)}, ${YOL[o.yol]}${o.kismi ? ', kısmi' : ''}`;
const odemeSatir = (o, siteli) => h`<a class="sat satl" href="#/kayit/${o.id}"><div><div class="ad">${siteli ? o.siteAd : o.baslik}</div><div class="alt rak">${odemeAlt(o)}</div></div><span class="sag">${tutarYaz(o)}<span class="alt sol rak ${o.geri ? 'ykir' : o.faturaNo && !siteli && 'yana'}">${o.geri ? 'Geri alındı' : o.faturaNo && !siteli ? `Fatura ${o.faturaNo}` : `Kayıt ${noYaz(o.no)}`}</span></span></a>`;
const gecmisListe = l => h`<div><div class="bas">Kayıt geçmişi</div><div class="cizgili">${l.map(x => h`<div class="sat" style="padding:9px 0"><div><div class="ad" style="font-size:16px">${x.ne}</div><div class="alt rak">${x.kim}, ${gunTam(anGun(x.an))} ${anSaat(x.an)}</div>${x.sebep && h`<div class="alt">Sebep: ${x.sebep}</div>`}</div></div>`)}</div></div>`;
/* hazır sebeplerden biri ya da kendi yazdığı */
const sebepSor = (baslik, metin, hazir, evet) => pencere(h`<form data-g="tamam"><h2>${baslik}</h2><p>${metin}</p>${cipler('hazir', hazir.map(x => [x, x]), '', { tek: 1, ad: 'Sebep' })}${alan('Ya da sebebini yaz', 'v', '', { en: 120 })}${dug(evet, '', { c: 'kirm kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: (_, v) => { const s = v.v.trim() || v.hazir; if (!s) throw new Hata('Sebebini seç ya da yaz.'); return s; } });
const odemeGeriAl = async o => { const s = await sebepSor('Ödeme geri alınsın mı?', `${para(o.tutar)} TL yeniden borca yazılır. Kayıt silinmez, “Geri alındı” diye durur.`, ['Yanlış tutar', 'Yanlış site', 'Para gelmedi'], 'Geri al'); if (!s) return false; await Z.odemeGeriAl(o.id, s); haber('Geri alındı'); return true; };

/* fotoğraf ya da PDF */
const pdfMi = b => (b.veri || '').startsWith('data:application/pdf');
const belgeAd = b => b.eski ? `${b.ad}, ${gunTam(anGun(b.eski.an))} gününe kadar` : b.ad;
const eskiBelgeler = l => l.length > 0 && h`<div><div class="bas bol">Eski belgeler</div><div class="minis">${l.map(b => mini(belgeAd(b), 'belge', { id: b.id, ic: 'not', c: 'uzun' }))}</div></div>`;
const belgeKutu = b => pdfMi(b) ? h`<button type="button" class="foto belge" data-e="belge" data-id="${b.id}" aria-label="${b.ad}, PDF aç">${ic('not', 40)}<span>${b.ad}, PDF</span></button>` : h`<button type="button" class="foto belge" data-e="belge" data-id="${b.id}" aria-label="${b.ad} büyüt">${fotoIc(b)}<span>${b.ad}</span></button>`;
function belgeAc(b) {
  if (!pdfMi(b)) return buyut({ ...b, etiket: belgeAd(b) });
  const h2 = atob(b.veri.split(',')[1]), d = new Uint8Array(h2.length); for (let i = 0; i < d.length; i++) d[i] = h2.charCodeAt(i);
  const u = URL.createObjectURL(new Blob([d], { type: 'application/pdf' })), l = document.createElement('a'); l.href = u; l.target = '_blank'; l.rel = 'noopener'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
/* seçilen dosyanın içeriği ya da null */
async function belgeAl(pdf = true) {
  const t = await pencere(h`<div class="ic2"><h2>${pdf ? 'Fotoğraf ya da PDF' : 'Kâğıdın fotoğrafı'}</h2>${dug('Fotoğraf çek', 'k', { c: 'kisa', ic: 'cam' })}${dug(pdf ? 'Dosya seç' : 'Fotoğraf seç', 'd', { c: 'bos kisa', ic: 'not' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { k: async () => await Kamera.dosyaSec(true) || undefined, d: async () => await Kamera.dosyaSec(false, pdf ? 'image/*,application/pdf' : 'image/*') || undefined });
  if (!t) return null;
  if (t.type !== 'application/pdf' && !/\.pdf$/i.test(t.name)) return Kamera.dosyadan(t, 1600);
  if (!pdf) throw new Hata('Fotoğraf seç.'); if (t.size > 6 * 1024 * 1024) throw new Hata('PDF çok büyük. 6 MB’tan küçük olsun.');
  const v = await new Promise((c, r) => { const o = new FileReader(); o.onload = () => c(o.result); o.onerror = () => r(new Hata('Dosya okunamadı.')); o.readAsDataURL(t); }), veri = 'data:application/pdf;base64,' + v.split(',')[1];
  if (!veri.includes('base64,JVBERi')) throw new Hata('Bu dosya PDF değil.'); return veri;
}

/* ---------- şirket sahibi: ödeme geçmişi ---------- */
const GS = { firma: '', s: 'hep', ara: '', kac: 30 };
SAYFA.sahip.gecmis = async () => {
  if (GS.firma !== ben.id) Object.assign(GS, { firma: ben.id, s: 'hep', ara: '', kac: 30 });
  const L = await Z.odemeler(), yillar = [...new Set(L.map(o => o.gun.slice(0, 4)))], AY = donemi(bugun());
  const kucuk = s => s.toLocaleLowerCase('tr'), aranan = new Map(L.map(o => [o, kucuk([o.siteAd, o.baslik, para(o.tutar), String(o.tutar).replace('.', ','), o.faturaNo, noYaz(o.no), gunTam(o.gun), YOL[o.yol], o.geri ? 'geri alındı' : ''].join('|'))]));
  const suz = () => { const k = kucuk(GS.ara.trim()).split(/\s+/).filter(x => x && x !== 'tl'); return L.filter(o => (GS.s === 'hep' || o.gun.startsWith(GS.s === 'ay' ? AY : GS.s)) && k.every(x => aranan.get(o).includes(x))); };
  const govde = () => {
    const l = suz(), g = l.filter(o => !o.geri), n = l.slice(0, GS.kac); if (!l.length) return bosluk(L.length ? 'Böyle bir ödeme yok.' : 'Henüz ödeme yazılmadı.');
    return h`<div class="kart sat vur"><div><div class="alt b">Toplam</div><div class="alt rak">${g.length} ödeme</div></div><span class="sag ad bb rak" id="toplam">${para(toplamAl(g))} TL</span></div>
<div class="kart bilde" style="padding:2px 6px"><table><thead><tr><th>Kayıt</th><th>Gün</th><th>Site</th><th>Ne için</th><th>Nasıl</th><th style="text-align:right">Tutar</th><th>Fatura</th><th></th></tr></thead><tbody>${n.map(o => h`<tr><td class="rak">${noYaz(o.no)}</td><td class="rak">${gunYil(o.gun)}</td><td class="ad">${o.siteAd}</td><td>${o.baslik}</td><td>${YOL[o.yol]}${o.kismi && ', kısmi'}</td><td style="text-align:right;white-space:nowrap">${tutarYaz(o)}${o.geri && h`<div class="alt ykir">Geri alındı</div>`}</td><td class="rak">${o.faturaNo || '–'}</td><td style="text-align:right">${miniY('Aç', `#/kayit/${o.id}`)}</td></tr>`)}</tbody></table></div>
<div class="cizgili telde">${n.map(o => odemeSatir(o, true))}</div>${l.length > n.length && dug('Daha eskiler', 'eski', { c: 'bos kisa' })}`;
  };
  const yenile = () => { document.getElementById('gecmis').innerHTML = cev(govde()); };
  const ver = () => odemeListesi('Ödeme geçmişi', [GS.s === 'hep' ? 'Bütün siteler' : GS.s === 'ay' ? ayYil(AY) : GS.s, GS.ara.trim()].filter(Boolean).join(', '), suz());
  return {
    baslik: 'Ödeme geçmişi', nav: 'gecmis', canli: true,
    html: h`${ust({ ad: 'Ödeme geçmişi', alt: 'Bütün siteler', geri: '#/alacak', sag: DISA })}<div class="govde">${cipler('suz', [['hep', 'Hepsi'], ['ay', 'Bu ay'], ...yillar.map(y => [y, y])], GS.s, { tek: 1, d: 'suz', ad: 'Hangi ödemeler' })}<input class="alan arama" type="search" name="ara" data-i="ara" value="${GS.ara}" maxlength="60" placeholder="Site, tutar ya da fatura no" aria-label="Ara" autocomplete="off"><div id="gecmis" class="govdeic">${govde()}</div></div>`,
    eylem: { ...disaEylem(ver), suz(_, v) { GS.s = v.suz || 'hep'; GS.kac = 30; yenile(); }, ara(el) { GS.ara = el.value; GS.kac = 30; yenile(); }, eski() { GS.kac += 30; yenile(); } }
  };
};

/* ---------- ödeme kaydı ---------- */
SAYFA.sahip.kayit = async id => {
  const o = await Z.odemeKaydi(id), L = [['Kayıt no', noYaz(o.no)], ['Site', o.siteAd], ['Ne için', o.baslik === `${ayAdi(o.donem)} temizliği` ? `${ayYil(o.donem)} temizliği` : o.baslik], ['Tutar', `${para(o.tutar)} TL`], ['Gün', gunTam(o.gun)], ['Nasıl', o.yol === 'elden' ? 'Elden' : 'Havale'], ['Kaydeden', o.kaydeden]];
  return {
    baslik: `Kayıt ${noYaz(o.no)}`, nav: 'gecmis',
    html: h`${ust({ ad: 'Ödeme kaydı', alt: `Kayıt ${noYaz(o.no)}`, geri: o.siteId ? `#/kayitlar/${o.siteId}` : '#/gecmis', sag: yuvD('yaz', 'Yazdır', 'yazdir') })}<div class="govde dar">${o.geri && h`<div class="kart kirk"><div class="bas ykir">Geri alındı</div><div>${o.geri.sebep}</div><div class="alt">Bu para toplamda sayılmaz.</div></div>`}${satirlar(L)}
${o.faturaId ? h`<div>${bagY('fatura', `Fatura ${o.faturaNo}`, 'Bağlı fatura', `#/fatura/${o.faturaId}`)}</div>` : !o.geri && h`<div class="minis">${miniY('Fatura ekle', `#/faturaekle/${o.siteId}/${id}`, { ic: 'arti' })}${o.faturalar.length > 0 && mini('Kayıtlı fatura bağla', 'bagla', { ic: 'fatura' })}</div>`}${!o.geri && o.siteId && h`<div class="minis">${miniY('Makbuz yaz', `#/makbuzyaz/makbuz/${o.siteId}/${id}`, { ic: 'yaz' })}${miniY('Vergili fatura yaz', `#/makbuzyaz/fatura/${o.siteId}/${id}`, { ic: 'yaz' })}</div>`}${gecmisListe(o.gecmis)}${!o.geri && h`<div class="dip">${dug('Geri al', 'geriAl', { c: 'bos kisa', ic: 'geri' })}</div>`}</div>`,
    eylem: {
      async geriAl() { if (await odemeGeriAl(o)) ciz(); },
      async bagla() { const f = await pencere(h`<div class="ic2"><h2>Hangi fatura?</h2><div>${o.faturalar.slice(0, 24).map(x => h`<button class="bag" data-e="s" data-id="${x.id}"><span>Fatura ${x.no}<span class="alt sol" style="font-weight:400">${gunTam(x.gun)}</span></span><span class="ok2 rak">${para(x.tutar)} TL</span></button>`)}</div>${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { s: el => el.dataset.id }); if (!f) return; await Z.faturaBagla(id, f); haber('Fatura bağlandı'); ciz(); },
      yazdir() { yazdirKagit({ baslik: 'Ödeme kaydı', alt: o.unvan, satir: [...L, ['Fatura no', o.faturaNo || 'Yok'], ['Durum', o.geri ? `Geri alındı: ${o.geri.sebep}` : 'Alındı']], son: 'Bu kâğıt fatura yerine geçmez.' }); }
    }
  };
};

/* ---------- bir sitenin kayıtları ---------- */
const hepsiAcik = new Set();
SAYFA.sahip.kayitlar = async id => {
  const k = await Z.siteKayit(id), acik = hepsiAcik.has(id), l = acik ? k.odemeler : k.odemeler.slice(0, 5), a = k.anlasma;
  return {
    baslik: `${k.ad} kayıtları`, nav: 'siteler', canli: true,
    html: h`${ust({ ad: k.ad, alt: k.kapali ? 'Kayıtlar, site kapalı' : 'Kayıtlar', geri: `#/site/${id}`, sag: DISA })}<div class="govde"><div class="ikisut"><div class="govdeic">${koyuKart('Bugüne kadar alınan', k.toplam, `${k.sayi} ödeme`)}<div>${bagY('not', 'Anlaşma', k.bekleyen ? `${ayYil(donemi(k.bekleyen.bas))} başında değişecek` : a ? `${gunTam(a.bas)}, aylık ${para(a.aylik)} TL` : 'Yazılmadı', `#/anlasma/${id}`)}${bagY('banka', 'IBAN', k.iban ? `${k.iban.iban.slice(0, 4)} … ${k.iban.iban.slice(-5)}, ${gunTam(k.iban.gun)}` : 'Yazılmadı', `#/ibanlar/${id}`)}${bagY('fatura', 'Faturalar', k.fatura ? `${k.fatura} fatura` : 'Henüz yok', `#/faturalar/${id}`)}</div></div>
<div><h2 class="bas">Ödemeler</h2>${l.length ? h`<div class="cizgili">${l.map(o => odemeSatir(o))}</div>${!acik && k.odemeler.length > l.length && dug('İlk ödemeye kadar hepsi', 'hepsi', { c: 'bos kisa' })}` : bosluk('Henüz ödeme yazılmadı.')}${k.iptaller.length > 0 && h`<h2 class="bas" style="margin-top:14px">Geri alınan borçlar</h2><div class="cizgili">${k.iptaller.map(x => h`<a class="sat satl" href="#/odeme/${x.id}"><div><div class="ad">${x.ad}</div><div class="alt rak">${gunYil(anGun(x.geri.an))}, ${x.geri.sebep}</div></div><span class="sag">${tutarYaz(x)}<span class="alt sol ykir">Geri alındı</span></span></a>`)}</div>`}</div></div></div>`,
    eylem: { ...disaEylem(() => odemeListesi('Ödemeler', k.ad, k.odemeler)), hepsi() { hepsiAcik.add(id); ciz(true); } }
  };
};

/* ---------- anlaşma ---------- */
const gunListe = g => g.length ? g.map(n => GUNLER[n]).join(', ') : 'Gün seçilmedi';
const aralik = x => x.son ? x.son === x.bas ? gunTam(x.bas) : `${gunTam(x.bas)} – ${gunTam(gunEkle(x.son, -1))}` : gunTam(x.bas);
SAYFA.sahip.anlasma = async id => {
  const v = await Z.anlasma(id), a = v.simdiki, hep = [a, ...v.eskiler].filter(Boolean), simdi = a ? a.belgeler.filter(b => !b.eski) : [], once = a ? a.belgeler.filter(b => b.eski) : [], B = new Map(hep.flatMap(x => x.belgeler).map(b => [b.id, b])), dn = donemi(bugun());
  const degis = () => pencere(h`<form data-g="tamam"><h2>Anlaşmayı değiştir</h2>${alan('Aylık ücret (TL)', 'aylik', v.aylik ? para(v.aylik) : '', { mod: 'decimal', en: 12, c: 'rak' })}${secim('Ödeme günü', 'gun', Array.from({ length: 31 }, (_, n) => [n + 1, `Ayın ${n + 1}. günü`]), v.odemeGunu)}${secim('Hangi aydan başlasın?', 'ay', Array.from({ length: 13 }, (_, n) => [donemEkle(dn, n), n ? ayYil(donemEkle(dn, n)) : `Bu ay (${ayAdi(dn)})`]), dn)}<p class="alt">Şimdiki anlaşma silinmez, eskilerin yanına geçer.</p>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: async (_, x) => await Z.anlasmaKaydet(id, { aylik: paraOku(x.aylik), odemeGunu: +x.gun, ay: x.ay }) });
  return {
    baslik: 'Anlaşma', nav: 'siteler',
    html: h`${ust({ ad: 'Anlaşma', alt: v.siteAd, geri: `#/kayitlar/${id}` })}<div class="govde dar">${v.bekleyen && h`<div class="kart sarik"><div class="bas ysari">${ayYil(donemi(v.bekleyen.bas))} başında değişecek</div><div class="rak">Aylık ${para(v.bekleyen.aylik)} TL, ayın ${v.bekleyen.odemeGunu}. günü</div><div style="margin-top:9px">${mini('Değişiklikten vazgeç', 'vazgec')}</div></div>`}
${a ? h`${satirlar([['Başlangıç', gunTam(a.bas)], ['Ne sıklıkla', gunListe(a.gunler)], ['Aylık ücret', a.aylik ? `${para(a.aylik)} TL` : 'Yazılmadı'], ['Ödeme günü', `Ayın ${a.odemeGunu}. günü`], ['Yazan', a.kim]])}<div><div class="bas bol">İmzalı kâğıt${simdi.length > 0 && `, ${simdi.length} sayfa`}</div><div class="fotolar">${simdi.map(belgeKutu)}<button type="button" class="fotocek" data-e="kagit">${ic('cam', 30)}<span>Sayfa ekle</span></button></div></div>${eskiBelgeler(once)}` : bosluk('Henüz anlaşma yazılmadı.')}
${v.eskiler.length > 0 && h`<div><div class="bas">Eski anlaşmalar</div><div class="cizgili">${v.eskiler.map(x => h`<div style="padding:10px 0"><div class="ad rak" style="font-size:16px">${aralik(x)}</div><div class="alt rak">Aylık ${para(x.aylik)} TL, ayın ${x.odemeGunu}. günü, ${gunListe(x.gunler)}</div>${x.belgeler.length > 0 && h`<div class="minis" style="margin-top:7px">${x.belgeler.map(b => mini(belgeAd(b), 'belge', { id: b.id, ic: 'not', c: 'uzun' }))}</div>`}</div>`)}</div></div>`}
${v.vazgecilen.length > 0 && h`<div><div class="bas">Vazgeçilen değişiklikler</div>${v.vazgecilen.map(x => h`<div class="alt rak" style="padding:6px 0">${ayYil(donemi(x.bas))} için aylık ${para(x.aylik)} TL, ayın ${x.odemeGunu}. günü</div>`)}</div>`}
<p class="alt">Günleri site sayfasından değiştirirsin. Buradaki yazı, imzalı sözleşmenin yerine geçmez.</p><div class="dip">${dug('Anlaşmayı değiştir', 'degis', { c: 'kisa', ic: 'kalem' })}</div></div>`,
    eylem: {
      async degis() { const r = await degis(); if (!r) return; haber(r === 'sonra' ? 'Kaydedildi. Ayı gelince geçerli olur.' : r === 'odenmis' ? 'Kaydedildi. Bu ay ödeme yazıldığı için bu ayın borcu değişmedi.' : 'Kaydedildi'); ciz(); },
      async vazgec() { if (await sor('Değişiklikten vazgeçilsin mi?', 'Şimdiki anlaşma sürer.', 'Vazgeç')) { await Z.anlasmaVazgec(v.bekleyen.id); ciz(); } },
      async kagit() { const d = await belgeAl(); if (!d) return; await Z.kagitEkle(a.id, d); haber('Eklendi'); ciz(); },
      async belge(el) {
        const b = B.get(el.dataset.id); if (!simdi.includes(b)) return void belgeAc(b);
        const s = await pencere(h`<div class="ic2"><h2>${b.ad}</h2>${dug('Aç', 'a', { c: 'kisa' })}${dug('Yenisiyle değiştir', 's', { c: 'bos kisa', ic: 'cam' })}<p class="alt">Eski sayfa da kayıtta kalır.</p>${dug('Kapat', 'kapat', { c: 'bos kisa' })}</div>`, { a: () => 'a', s: () => 's' });
        if (s === 'a') belgeAc(b); else if (s === 's') { const d = await belgeAl(); if (!d) return; await Z.kagitDegistir(a.id, b.id, d); haber('Değişti, eskisi duruyor'); ciz(); }
      }
    }
  };
};

/* ---------- IBAN geçmişi ---------- */
SAYFA.sahip.ibanlar = async site => {
  const L = await Z.ibanlar(), s = L[0], geri = site ? `#/kayitlar/${site}` : '#/profil';
  return {
    baslik: 'IBAN geçmişi', nav: site ? 'siteler' : 'profil',
    html: h`${ust({ ad: 'IBAN geçmişi', alt: ben.firmaAd, geri })}<div class="govde dar">${s?.iban ? h`<div class="kart vur"><div class="alt b">Şimdiki IBAN</div><div class="ad b rak iban">${s.iban}</div><div class="alt">${gunTam(s.bas)} gününden beri, ${s.kim} yazdı</div></div>` : bosluk('IBAN yazılmadı.')}
${L.length > 1 && h`<div><div class="bas">Öncekiler</div><div class="cizgili">${L.slice(1).map(x => h`<div style="padding:10px 0"><div class="ad rak iban" style="font-size:16px">${x.iban || 'IBAN yoktu'}</div><div class="alt">${aralik(x)}, ${x.kim} yazdı</div></div>`)}</div></div>`}<div class="dip">${dugY(s?.iban ? 'IBAN’ı değiştir' : 'IBAN yaz', '#/profil', { c: 'bos kisa', ic: 'kalem' })}</div></div>`
  };
};

/* ---------- faturalar ---------- */
SAYFA.sahip.faturalar = async id => {
  const v = await Z.faturalar(id), L = v.liste, g = L.filter(x => !x.iptal);
  const ver = () => ({ baslik: 'Faturalar', alt: v.siteAd, kolon: ['Fatura no', 'Gün', 'Site', 'Tutar (TL)', 'Ödeme kaydı', 'Durum', 'Sebep'], satir: L.map(x => [x.no, gg(x.gun), v.siteAd, x.tutar, x.odemeler.map(noYaz).join(', '), x.iptal ? 'İptal' : 'Geçerli', x.iptal?.sebep || '']), son: `Toplam ${para(toplamAl(g))} TL, ${g.length} fatura` });
  return {
    baslik: 'Faturalar', nav: 'siteler', canli: true, eylem: disaEylem(ver),
    html: h`${ust({ ad: 'Faturalar', alt: v.siteAd, geri: `#/kayitlar/${id}`, sag: L.length > 0 && DISA })}<div class="govde dar">${L.length ? h`<div class="kart sat vur"><div><div class="alt b">Toplam</div><div class="alt">${g.length} fatura</div></div><span class="sag ad bb rak">${para(toplamAl(g))} TL</span></div><div class="cizgili">${L.map(x => h`<a class="sat satl" href="#/fatura/${x.id}"><div><div class="ad">Fatura ${x.no}</div><div class="alt rak">${gunYil(x.gun)}${!x.belge && ', dosyası yok'}</div></div><span class="sag">${tutarYaz({ tutar: x.tutar, geri: x.iptal })}<span class="alt sol ${x.iptal ? 'ykir' : x.odemeler.length && 'yok'}">${x.iptal ? 'İptal' : x.odemeler.length ? 'Ödendi' : 'Ödemesi yok'}</span></span></a>`)}</div>` : bosluk('Kendi kestiğin faturaların numarasını ve fotoğrafını burada saklarsın.')}<div class="dip">${dugY('Fatura ekle', `#/faturaekle/${id}`, { c: 'kisa', ic: 'arti' })}</div></div>`
  };
};
SAYFA.sahip.faturaekle = async (site, odemeId = '') => {
  const s = await Z.site(site), O = (await Z.odemeler(site)).filter(o => !o.geri && !o.faturaId), ilk = O.find(o => o.id === odemeId); let belge = null;
  const kutu = () => belge ? h`${belge.startsWith('data:application/pdf') ? h`<div class="foto belge">${ic('not', 40)}<span>PDF seçildi</span></div>` : h`<div class="foto belge">${fotoIc({ veri: belge })}</div>`}<button type="button" class="mini" data-e="dosya" style="justify-self:start">Değiştir</button>` : h`<button type="button" class="fotocek" data-e="dosya">${ic('cam', 30)}<span>Fotoğraf ya da PDF</span></button>`;
  return {
    baslik: 'Fatura ekle', nav: 'siteler',
    html: h`${ust({ ad: 'Fatura ekle', alt: s.ad, geri: ilk ? `#/kayit/${ilk.id}` : `#/faturalar/${site}` })}<form class="govde dar" data-g="ekle" novalidate><p class="alt b">Faturayı sen kesersin, burada kopyası saklanır.</p>${alan('Fatura no', 'no', '', { en: 30, c: 'rak', ham: 1 })}<div class="iki kirilir">${alan('Günü', 'gun', ilk?.gun || bugun(), { tur: 'date', max: bugun() })}${alan('Tutar (TL)', 'tutar', ilk ? para(ilk.tutar) : s.aylik ? para(s.aylik) : '', { mod: 'decimal', en: 12, c: 'rak' })}</div>${O.length > 0 && secim('Hangi ödemenin?', 'odeme', O.slice(0, 40).map(o => [o.id, `${o.baslik}, ${para(o.tutar)} TL`]), ilk?.id || '', { bos: 'Şimdilik bağlama' })}<div id="dosya" style="display:grid;gap:8px">${kutu()}</div><div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
    eylem: {
      async dosya() { const d = await belgeAl(); if (d) { belge = d; document.getElementById('dosya').innerHTML = cev(kutu()); } },
      async ekle(_, v) { await Z.faturaEkle({ siteId: site, no: v.no, gun: v.gun, tutar: paraOku(v.tutar), belge, odemeId: v.odeme || '' }); haber('Fatura kaydedildi'); git(ilk ? `#/kayit/${ilk.id}` : `#/faturalar/${site}`); }
    }
  };
};
SAYFA.sahip.fatura = async id => {
  const f = await Z.fatura(id);
  return {
    baslik: `Fatura ${f.no}`, nav: 'siteler',
    html: h`${ust({ ad: `Fatura ${f.no}`, alt: f.siteAd, geri: `#/faturalar/${f.siteId}` })}<div class="govde dar">${f.iptal && h`<div class="kart kirk"><div class="bas ykir">İptal edildi</div><div>${f.iptal.sebep}</div><div class="alt">${f.iptal.kim}, ${gunTam(anGun(f.iptal.an))}</div></div>`}${satirlar([['Gün', gunTam(f.gun)], ['Tutar', `${para(f.tutar)} TL`], ['Kaydeden', f.kim]])}${f.belge ? h`<div class="tekbelge">${belgeKutu(f.belge)}</div>${!f.iptal && mini('Belgeyi değiştir', 'dosya', { ic: 'cam' })}` : !f.iptal && h`<button type="button" class="fotocek" data-e="dosya">${ic('cam', 30)}<span>Fotoğraf ya da PDF ekle</span></button>`}${eskiBelgeler(f.eskiBelgeler)}
${!f.iptal && h`<div><div class="bas">Ödemesi</div>${f.odemeler.length ? h`<div class="cizgili">${f.odemeler.map(o => h`<a class="sat satl" href="#/kayit/${o.id}"><div><div class="ad">${o.baslik}</div><div class="alt rak">${odemeAlt(o)}</div></div><span class="sag">${tutarYaz(o)}<span class="alt sol rak">Kayıt ${noYaz(o.no)}</span></span></a>`)}</div>` : h`<p class="alt b" style="padding:8px 0">Bağlı ödeme yok.</p>`}</div><div class="dip">${dug('Yanlış fatura, iptal et', 'iptal', { c: 'bos kisa' })}</div>`}</div>`,
    eylem: {
      belge: el => { belgeAc([f.belge, ...f.eskiBelgeler].find(b => b?.id === el.dataset.id)); }, async dosya() { const d = await belgeAl(); if (!d) return; await Z.faturaBelge(id, d); haber(f.belge ? 'Değişti, eskisi duruyor' : 'Eklendi'); ciz(); },
      async iptal() { const s = await sebepSor('Fatura kaydı iptal edilsin mi?', 'Kayıt silinmez, “İptal” diye durur. Ödemeden ayrılır.', ['Yanlış numara', 'Yanlış tutar', 'Yanlış site'], 'İptal et'); if (!s) return; await Z.faturaIptal(id, s); haber('İptal edildi'); ciz(); }
    }
  };
};

/* ---------- üyelik ödemeleri: firmanın yönetime ödediği ---------- */
const uyelikEt = u => u.durum === 'alindi' ? ['Alındı', 'ok'] : ['Çekilemedi', 'kir'];
const uyelikFatura = (u, ad) => pencere(h`<div class="ic2"><h2>Fatura ${u.faturaNo}</h2>${satirlar([['Firma', ad], ['Ne için', `${ayYil(u.donem)} üyeliği`], ['Paket', u.paket], ['Gün', gunTam(u.gun)], ['Tutar', `${para(u.tutar)} TL`]])}<p class="alt b">Örnek kayıt. Gerçek fatura değildir.</p>${dug('Yazdır', 'y', { c: 'kisa', ic: 'yaz' })}${dug('Kapat', 'kapat', { c: 'bos kisa' })}</div>`, { y: () => 'y' }).then(s => { if (s === 'y') yazdirKagit({ baslik: `Örnek kayıt, fatura ${u.faturaNo}`, alt: ad, satir: [['Ne için', `${ayYil(u.donem)} üyeliği`], ['Paket', u.paket], ['Gün', gg(u.gun)], ['Tutar', `${para(u.tutar)} TL`]], son: 'Örnek kayıttır, gerçek fatura değildir.' }); });
const uyelikSatir = u => h`<${ham(u.faturaNo ? 'button type="button" data-e="fatura"' : 'div')} ${u.faturaNo && h`data-id="${u.id}"`} class="sat satl"><div><div class="ad">${ayYil(u.donem)}</div><div class="alt rak">${gunAy(u.gun)}, kart</div></div><span class="sag">${tutarYaz(u)}<span class="alt sol rak ${u.faturaNo ? 'yana' : 'ykir'}">${u.faturaNo ? `Fatura ${u.faturaNo}` : 'Çekilemedi'}</span></span></${ham(u.faturaNo ? 'button' : 'div')}>`;
const uyelikDisa = (baslik, alt, l, firmali) => { const g = l.filter(u => u.durum === 'alindi'); return { baslik, alt: [alt, 'örnek kayıt'].filter(Boolean).join(', '), kolon: [...(firmali ? ['Firma', 'ID'] : []), 'Gün', 'Ne için', 'Paket', 'Tutar (TL)', 'Durum', 'Fatura no'], satir: l.map(u => [...(firmali ? [u.ad, u.firmaId] : []), gg(u.gun), `${ayYil(u.donem)} üyeliği`, u.paket, u.tutar, uyelikEt(u)[0], u.faturaNo]), son: `Alınan ${para(toplamAl(g))} TL, ${g.length} ödeme` }; };
const paketSatir = l => l.map((p, n) => h`<div class="sat" style="padding:10px 0"><div><div class="ad" style="font-size:16px">${p.ad} paket${!n && l.length > 1 && ', şimdiki'}</div><div class="alt rak">${gunTam(p.bas)} gününden beri</div></div><span class="sag ad rak">${para(p.ucret)} TL</span></div>`);
SAYFA.sahip.uyelikodeme = async () => {
  const v = await Z.uyelik(), L = v.liste, g = L.filter(u => u.durum === 'alindi');
  return {
    baslik: 'Üyelik ödemelerim', nav: 'uyelik',
    html: h`${ust({ ad: 'Üyelik ödemelerim', alt: ben.firmaAd, geri: '#/uyelik', sag: L.length > 0 && DISA })}<div class="govde dar">${L.length ? h`${koyuKart(denBeri(L[L.length - 1].donem), toplamAl(g), `${g.length} ödeme`)}<div class="sat"><h2 class="bas">Ödemeler</h2>${et('Örnek kayıt', 'gri')}</div><div class="cizgili">${L.map(uyelikSatir)}</div>` : bosluk(v.denemeBitis >= bugun() ? `Ücretsiz deneme ${gunAy(v.denemeBitis)} gününe kadar.` : 'Henüz ödeme yok.')}
<div><h2 class="bas">Üyelik anlaşması</h2><div class="cizgili">${paketSatir(v.gecmis.length ? v.gecmis : v.paket ? [{ ...v.paket, bas: bugun() }] : [])}</div></div></div>`,
    eylem: { ...disaEylem(() => uyelikDisa('Üyelik ödemelerim', ben.firmaAd, L)), fatura: el => { uyelikFatura(L.find(u => u.id === el.dataset.id), ben.firmaAd); } }
  };
};

/* ---------- yönetim: firmalardan alınan üyelik ödemeleri ---------- */
SAYFA.yonetim.odemeler = async (secili = '') => {
  const v = await Y.odemeler(), T = v.liste, f = v.firmalar.find(x => x.id === secili), L = f ? T.filter(u => u.firmaId === f.id) : T, g = L.filter(u => u.durum === 'alindi'), dn = donemi(bugun()), red = L.filter(u => u.durum !== 'alindi'), bu = g.filter(u => u.donem === dn);
  const A = f && await Y.firma(f.id), kart = (a, b, c, alt) => h`<div class="kart"><span>${a}</span><b class="${c}">${b}</b><span class="alt">${alt}</span></div>`;
  const yan = f ? h`<div class="kart" style="padding:15px 16px"><h2 class="ad b">${f.ad}</h2><div class="alt rak">${g.length ? `İlk ödeme ${gunTam(g[g.length - 1].gun)}` : 'Henüz ödeme yok'}</div><div class="sat" style="margin:10px 0 4px"><span class="alt b">${g.length} ödeme</span><span class="sag ad b rak">${para(toplamAl(g))} TL</span></div><div class="cizgili">${paketSatir(A.paketGecmis)}</div><div class="minis" style="margin-top:8px">${miniY('Firmayı aç', `#/firma/${f.id}`)}${miniY('Bütün firmalar', '#/odemeler')}</div></div>`
    : h`<div class="kart" style="padding:5px 16px"><div class="cizgili">${v.firmalar.map(x => { const k = T.filter(u => u.firmaId === x.id && u.durum === 'alindi'); return h`<a class="sat satl" href="#/odemeler/${x.id}"><div><div class="ad" style="font-size:16px">${x.ad}</div><div class="alt">${k.length} ödeme</div></div><span class="sag ad rak" style="font-size:16px">${para(toplamAl(k))} TL</span></a>`; })}</div></div>`;
  return {
    baslik: 'Ödemeler', nav: 'odemeler', canli: true,
    html: h`${ust({ ad: 'Ödemeler', alt: 'Firmaların bize ödediği üyelik', sag: DISA })}<div class="govde"><div class="ozet rak">${kart('Bu ay', `${para(toplamAl(bu))} TL`, 'yok', `${bu.length} ödeme`)}${kart('İlk günden beri', `${para(toplamAl(g))} TL`, '', `${g.length} ödeme`)}${kart('Fatura', g.length, '', 'kesilen')}${kart('Çekilemeyen', red.length, red.length ? 'ykir' : '', red.length ? `${para(toplamAl(red))} TL` : 'yok')}</div>
<div class="sat" style="flex-wrap:wrap"><div style="flex:1;min-width:200px;max-width:330px">${secim('', 'firma', v.firmalar.map(x => [x.id, x.ad]), f?.id || '', { bos: 'Bütün firmalar', d: 'sec', ad: 'Firma' })}</div>${et('Örnek kayıt', 'gri')}</div>
<div class="ikisut genis-sol"><div>${L.length ? h`<div class="kart bilde" style="padding:2px 6px"><table><thead><tr><th>Gün</th><th>Firma ve ID</th><th>Ne için</th><th style="text-align:right">Tutar</th><th>Durum</th><th></th></tr></thead><tbody>${L.map(u => h`<tr><td class="rak" style="white-space:nowrap">${gunYil(u.gun)}</td><td><div class="ad">${u.ad}</div><div class="alt">ID ${u.firmaId}</div></td><td>${ayYil(u.donem)} üyeliği<div class="alt">${u.paket} paket</div></td><td class="rak bas" style="white-space:nowrap;text-align:right">${para(u.tutar)} TL</td><td>${et(...uyelikEt(u))}</td><td style="text-align:right">${u.faturaNo && mini(`Fatura ${u.faturaNo}`, 'fatura', { id: u.id })}</td></tr>`)}</tbody></table></div>
<div class="cizgili telde">${L.map(u => h`<div class="sat" style="padding:9px 0"><div><div class="ad">${u.ad}</div><div class="alt rak">${gunYil(u.gun)}, ${u.paket}</div></div><span class="sag"><span class="ad rak sol">${para(u.tutar)} TL</span>${u.faturaNo ? h`<button type="button" class="alt yana rak fatd" data-e="fatura" data-id="${u.id}">Fatura ${u.faturaNo}</button>` : h`<span class="alt ykir">Çekilemedi</span>`}</span></div>`)}</div>` : bosluk('Bu firmanın ödemesi yok.')}</div><div>${yan}</div></div></div>`,
    eylem: { ...disaEylem(() => uyelikDisa('Ödemeler', f?.ad || 'Bütün firmalar', L, true)), sec: el => { git(el.value ? `#/odemeler/${el.value}` : '#/odemeler'); }, fatura: el => { const u = T.find(x => x.id === el.dataset.id); uyelikFatura(u, u.ad); } }
  };
};
