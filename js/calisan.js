'use strict';
/* ÇALIŞAN SAYFALARI. Para bilgisi yoktur. */
const C = Veri.calisan;
const isEt = i => i.durum === 'bitti' ? ['Bitti', 'ok'] : i.durum === 'suruyor' ? ['Şu an', 'mavi'] : i.durum === 'tekrar' ? ['Tekrar bak', 'sari'] : i.yeni ? ['Yeni', 'mavi'] : i.gec ? ['Gecikti', 'kir'] : ['Bekliyor', 'gri'];
const agYok = () => !navigator.onLine && h`<div class="sat kart sarik ysari" role="status">${ic('kopuk', 28)}<div><div class="ad">İnternet yok, devam et</div><div style="font-size:14.5px">Hepsi telefonda saklanıyor</div></div></div>`;
const kanitYeri = i => [i.fotoIstek?.etiket, 'Giriş kapısı', 'Merdiven', 'Asansör', 'Cam', 'Kat arası'].filter((x, n, l) => x && l.indexOf(x) === n);

SAYFA.calisan.bugun = async () => {
  const v = await C.bugunIslerim(), B = v.isler, bit = B.filter(i => i.durum === 'bitti').length, sr = B.find(i => i.durum === 'suruyor') || B.find(i => i.durum === 'bekliyor' || i.durum === 'tekrar');
  const sa = new Date().getHours(), selam = sa < 5 ? 'İyi geceler' : sa < 12 ? 'Günaydın' : sa < 18 ? 'İyi günler' : 'İyi akşamlar';
  const kart = i => {
    const [a, c] = isEt(i), alt = i.durum === 'bitti' ? `${anSaat(i.giris)} – ${anSaat(i.cikis)}` : `${i.tarih !== v.tarih ? `${gunAy(i.tarih)}, ` : 'Saat '}${saatY(i.saat)}${i.ekAd ? `, ${i.ekAd}` : ''}`;
    if (i !== sr) return h`<a class="kart sat ${i.yeni && 'yenik'}" href="#/${i.durum === 'bitti' ? 'bitti' : 'is'}/${i.id}"><div><div class="ad">${i.ad}</div><div class="alt rak">${alt}</div></div>${et(a, c)}</a>`;
    return h`<div class="kart sirada"><a href="#/is/${i.id}" class="sol"><div class="sat"><span class="alt yana" style="font-weight:700">${i.durum === 'suruyor' ? 'Şu an buradasın' : 'Sıradaki'}</span>${a !== 'Bekliyor' && a !== 'Şu an' && et(a, c)}</div><div class="ad bb">${i.ad}</div><div class="alt b rak">${i.durum === 'suruyor' ? `Giriş ${anSaat(i.giris)}` : alt}, ${i.yapilacak.length} iş</div>${i.durum === 'tekrar' && i.tekrarNot && h`<div class="ad ysari" style="margin-top:6px">${i.tekrarNot}</div>`}</a><div style="margin-top:15px">${i.durum === 'suruyor' ? dugY('Devam et', `#/is/${i.id}`, { ic: 'ok' }) : dugY('Geldim, kodu okut', `#/kod/${i.id}`, { ic: 'qr' })}</div></div>`;
  };
  return {
    baslik: 'Bugün', nav: 'bugun', canli: true,
    html: h`${ust({ ad: `${selam} ${v.ad}`, alt: gunUzun(v.tarih), sag: h`${yuv('ayar', 'Ayarlar', '#/ayarlar')}${ara(v.tel)}` })}<div class="govde">${agYok()}
${v.bildirimler.length > 0 && h`<div class="kart mavik"><div class="cizgili">${v.bildirimler.slice(-4).map(b => h`<div class="sat" style="padding:4px 0 9px"><span class="ymavi">${ic('zil', 28)}</span><div><div class="ad">${b.baslik}</div><div class="alt rak">${b.alt}</div></div></div>`)}</div>${dug('Gördüm', 'gordum', { c: 'kisa mav' })}</div>`}
${B.length ? h`<div><div class="sat" style="margin-bottom:7px"><span class="alt b">Bugün ${B.length} iş</span><span class="sag bas yok">${bit} bitti</span></div><div class="cub"><i style="width:${Math.round(bit / B.length * 100)}%"></i></div></div><div class="liste" style="gap:11px">${B.map(kart)}</div>${bit === B.length && h`<div class="orta ad yok">Bugünkü işlerin bitti, eline sağlık.</div>`}` : bosluk('Bugün işin yok.', dugY('Haftama bak', '#/haftam', { c: 'bos kisa' }))}</div>`,
    eylem: { gordum: async () => { await C.gordum(); ciz(true); } }
  };
};

/* ---------- kapı kodu ---------- */
async function kapiSonuc(r, beklenen, kod) {
  const i = r.is;
  if (r.durum === 'girdi') { haber(`Hoş geldin ${ben.ad}. Girişin ${saatte(anSaat(r.an))} yazıldı.`); git(`#/is/${i.id}`); return true; }
  if (r.durum === 'surer') { git(`#/is/${i.id}`); return true; }
  if (r.durum === 'bitmis') { await pencere(h`<div class="ic2"><h2>Bu iş bitti</h2><p>${i.ad} bugün bitirildi.</p>${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`); return false; }
  if (r.durum === 'once') { if (await sor('Önce bu işi bitir', `${i.ad} hâlâ açık.`, 'O işe git')) { git(`#/is/${i.id}`); return true; } return false; }
  if (r.durum === 'baska') { if (await sor('Başka kapıdasın', `Bu kod ${i.ad} için. O da bugünkü işin. Onu başlatayım mı?`, 'Evet, buradayım')) return kapiSonuc(await C.kapi(kod, beklenen, true), beklenen, kod); return false; }
  await pencere(h`<div class="ic2"><div class="daire kir" style="margin-top:6px">${ic('uyari', 46)}</div><h2 class="orta">Burada işin yok</h2><p class="orta">Bu kod bugünkü işlerinden birine ait değil. İş başlamadı.</p>${ben.firmaTel && h`<a class="dug bos kisa" href="${araY(ben.firmaTel)}">${ic('tel', 22)}Ofisi ara</a>`}${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`); return false;
}
/* #kapi=... adresiyle gelindi (telefonun kendi kamerası) */
async function kapiGeldi(kod) {
  kod = /^[a-z0-9]{6,40}$/i.test(kod) ? kod : '-'; ben = Veri.oturumVar() ? await Veri.ben().catch(() => null) : null;
  if (!ben) { kapiBekler.koy(kod); degistir('#/giris'); return; }
  history.replaceState(null, '', ANA[ben.rol]); await ciz();
  if (ben.rol !== 'calisan') { await pencere(h`<div class="ic2"><h2>Kapı kodu</h2><p>Bu kod çalışanlar içindir. Çalışan okutunca girişi yazılır.</p>${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`); return; }
  try { await kapiSonuc(await C.kapi(kod), '', kod); } catch (e) { hataGoster(e); }
}
SAYFA.calisan.kod = async id => {
  const i = await C.isim(id); if (i.durum === 'suruyor') return SAYFA.calisan.is(id); if (i.durum === 'bitti') return SAYFA.calisan.bitti(id); if (!i.bugunluk) throw new Hata('Bu iş bugün değil.');
  const okur = await Kamera.okurVar(), sayi = await Veri.denemeKapiSayisi(id), kurulu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const form = h`<form data-g="yaz" style="display:grid;gap:11px">${alan('Kodun altındaki sayı', 'sayi', '', { mod: 'numeric', en: 9, c: 'kodal rak', ip: '000 000' })}${dug('Geldim', '', { tur: 'submit', ic: 'ok' })}<p class="alt orta" style="${okur && 'color:#c9d8dd'}">Deneme: bu kapının sayısı <b class="rak" id="denemeSayi">${kodYaz(sayi)}</b></p></form>`;
  const eylem = { async yaz(_, v) { if (rakam(v.sayi).length !== 6) throw new Hata('6 rakamın hepsini yaz.'); await kapiSonuc(await C.kapi(rakam(v.sayi), id), id, rakam(v.sayi)); }, el: () => { document.getElementById('elle').hidden = false; document.getElementById('elDug').hidden = true; document.querySelector('[name=sayi]').focus(); } };
  const duz = h`${ust({ ad: 'Kapı kodu', alt: i.ad, geri: '#/bugun', sag: ara(i.tel) })}<div class="govde"><div class="kart vur sat"><span class="yuv">${ic('qr', 26)}</span><div><div class="ad">Kapıdaki kâğıda bak</div><div class="alt">Altında yazan 6 rakamı yaz${kurulu ? '.' : ', ya da telefonun kamerasıyla kodu okut.'}</div></div></div>${form}</div>`;
  if (!okur) return { baslik: 'Kapı kodu', html: duz, eylem };
  let birak = null, gitti = false;
  return {
    baslik: 'Kapı kodu', eylem, birak: () => { gitti = true; birak?.(); },
    html: h`<div class="kam"><video autoplay playsinline muted></video>${ust({ ad: 'Kodu okut', alt: '', geri: '#/bugun' })}<div class="cer">${['top:0;left:0;border-width:6px 0 0 6px;border-radius:18px 0 0 0', 'top:0;right:0;border-width:6px 6px 0 0;border-radius:0 18px 0 0', 'bottom:0;left:0;border-width:0 0 6px 6px;border-radius:0 0 0 18px', 'bottom:0;right:0;border-width:0 6px 6px 0;border-radius:0 0 18px 0'].map(s => h`<i style="${s}"></i>`)}</div><div class="orta ad b" style="padding:0 18px 14px">${i.ad}<br>Kodu karenin içine getir</div><div class="alts"><button class="yazi orta" style="color:#fff" id="elDug" data-e="el">Okumuyor mu? Sayıyı yaz</button><div id="elle" hidden>${form}</div></div></div>`,
    async hazir(k) { let mes = false; try { birak = await Kamera.kodAra(k.querySelector('video'), async m => { if (mes || gitti) return; const kod = kapiKodu(m); mes = true; try { await kapiSonuc(kod ? await C.kapi(kod, id) : { durum: 'yanlis' }, id, kod); } finally { mes = false; } }); if (gitti) birak(); } catch { if (!gitti) k.querySelector('main').innerHTML = cev(duz); } }
  };
};

/* ---------- iş listesi ---------- */
const bilgiKart = b => { const l = [['sifre', 'kilit', 'Kapı şifresi'], ['anahtar', 'anah', 'Anahtar'], ['oda', 'oda', 'Malzeme odası'], ['not', 'not', 'Not']].filter(([n]) => b?.[n]); return l.length > 0 && h`<div class="kart" style="padding:3px 14px"><div class="cizgili">${l.map(([n, i, a]) => h`<div class="sat"><span class="yana">${ic(i, 23)}</span><div><div class="alt">${a}</div><div class="ad" style="font-size:16px">${n === 'sifre' ? h`<span class="gizli">••••</span>` : b[n]}</div></div>${n === 'sifre' && h`<button class="mini sag" data-e="goster">Göster</button>`}</div>`)}</div></div>`; };
const gosterici = b => el => { const g = el.closest('.sat').querySelector('.gizli'), v = g.textContent === '••••'; g.textContent = v ? b.sifre : '••••'; el.textContent = v ? 'Gizle' : 'Göster'; };
SAYFA.calisan.is = async id => {
  const i = await C.isim(id); if (i.durum === 'bitti') return SAYFA.calisan.bitti(id);
  const sur = i.durum === 'suruyor', ad = i.blokAd || i.siteAd, n = i.yapilacak.filter(y => y.tamam).length, t = i.yapilacak.length;
  const bas = ust({ ad, alt: `${i.blokAd ? i.siteAd + ', ' : ''}${sur ? `giriş ${anSaat(i.giris)}` : `${kucukGun(gunSoz(i.tarih))} ${saatY(i.saat)}`}`, geri: '#/bugun', sag: ara(i.tel) });
  if (!sur) return {
    baslik: i.ad, eylem: { goster: i.bilgi && gosterici(i.bilgi) },
    html: h`${bas}<div class="govde">${i.durum === 'tekrar' && h`<div class="kart sarik"><div class="bas ysari">Tekrar bakılacak</div><div class="ad" style="font-weight:500">${i.tekrarNot || 'Şirket sahibi bu işe tekrar bakmanı istedi.'}</div></div>`}${i.adres && h`<div class="kart sat"><span class="yana">${ic('bina', 23)}</span><div><div class="alt">Adres</div><div class="ad" style="font-size:16px">${i.adres}</div></div></div>`}${bilgiKart(i.bilgi)}<div class="kart"><div class="bas" style="margin-bottom:6px">${i.ekAd ? 'Ek iş' : 'İş listesi'}</div>${i.yapilacak.map(y => h`<div class="ad" style="font-weight:500;padding:4px 0">${y.ad}</div>`)}</div>${i.bugunluk ? h`<div class="dip">${dugY('Geldim, kodu okut', `#/kod/${i.id}`, { ic: 'qr' })}</div>` : h`<p class="alt b orta">Bu iş ${gunUzun(i.tarih)} günü.</p>`}</div>`
  };
  return {
    baslik: i.ad, eylem: {
      goster: i.bilgi && gosterici(i.bilgi),
      async isaret(el) { const no = +el.dataset.id, v = el.getAttribute('aria-checked') !== 'true'; await C.isaretle(id, no, v); el.setAttribute('aria-checked', v); const s = kok.querySelectorAll('.isk[aria-checked=true]').length; document.getElementById('ilerle').style.width = `${s / t * 100}%`; document.getElementById('sayac').textContent = `${s} / ${t}`; }
    },
    html: h`${bas}<div class="govde sik">${agYok()}${i.tekrarNot && h`<div class="kart sarik"><div class="bas ysari">Tekrar bakılacak</div><div class="ad" style="font-weight:500">${i.tekrarNot}</div></div>`}<div class="sat"><div class="cub"><i id="ilerle" style="width:${n / t * 100}%"></i></div><span class="bas yok" id="sayac">${n} / ${t}</span></div>${i.yapilacak.map((y, x) => h`<button class="isk" role="checkbox" aria-checked="${y.tamam ? 'true' : 'false'}" data-e="isaret" data-id="${x}"><i>${ic('ok', 26)}</i><span>${y.ad}</span></button>`)}${bilgiKart(i.bilgi)}<div class="dip">${dugY('Fotoğrafa geç', `#/son/${id}`, { ic: 'cam' })}</div></div>`
  };
};

/* ---------- son adım ---------- */
const EKSIK = ['Sabun', 'Deterjan', 'Paspas', 'Çöp poşeti', 'Eldiven'];
SAYFA.calisan.son = async id => {
  const i = await C.isim(id); if (i.durum !== 'suruyor') return i.durum === 'bitti' ? SAYFA.calisan.bitti(id) : SAYFA.calisan.is(id);
  const ist = i.fotolar.some(f => f.etiket === i.fotoIstek.etiket && f.an >= (i.tekrarGiris || 0)), sec = [...new Set([...EKSIK, ...i.eksikler])];
  const sakla = () => { const v = topla(kok); return C.taslak(id, { eksikler: v.eksikler, not: v.not }); };
  const cek = async istekle => { await sakla(); const r = await Kamera.cek({ istek: istekle ? i.fotoIstek.metin : '', etiketler: kanitYeri(i), secili: istekle ? i.fotoIstek.etiket : 'Giriş kapısı' }); if (r) { await C.fotoEkle(id, r); haber('Fotoğraf saklandı'); } ciz(true); };
  return {
    baslik: 'Son adım',
    html: h`${ust({ ad: 'Son adım', alt: i.ad, geri: `#/is/${id}`, sag: ara(i.tel) })}<div class="govde">${agYok()}
<button class="sat kart ${ist ? '' : 'yenik'}" style="background:var(--${ist ? 'okv' : 'maviz'});padding:12px" data-e="istek"><span class="yuv" style="background:var(--${ist ? 'ok' : 'mavi'});color:var(--ust)">${ic(ist ? 'ok' : 'cam', 25)}</span><div><div class="ad">${i.fotoIstek.metin}</div><div class="alt">${ist ? 'Çekildi' : 'Bu yer her gün değişir'}</div></div></button>
<div class="fotolar">${i.fotolar.map(f => fotoKutu(f))}<button class="fotocek" data-e="cek">${ic('cam', 32)}Fotoğraf çek</button></div><p class="alt">İnsanları çekme.</p>
<div><div class="bas bol">Eksik var mı?</div>${cipler('eksikler', sec.map(x => [x, x]), i.eksikler, { c: 'sarili', yaz: 'Ne eksik?', ad: 'Eksik malzeme', d: 'sakla' })}</div>
${alan('Sorun ya da not', 'not', i.not, { cok: 1, en: 500, ip: 'Örnek: 2. katta lamba yanmıyor' })}
<div class="dip">${dug('Bitirdim', 'bitir', { c: 'yes', ic: 'ok' })}</div></div>`,
    hazir: k => k.querySelector('[name=not]').addEventListener('change', () => sakla().catch(hataGoster)),
    eylem: {
      istek: () => cek(true), cek: () => cek(false), sakla,
      foto: async el => { const f = i.fotolar.find(x => x.id === el.dataset.id); const r = await pencere(h`<div class="ic2"><div class="cer">${fotoIc(f)}</div><div class="ad">${f.etiket} ${anSaat(f.an)}</div>${dug('Kapat', 'kapat', { c: 'kisa' })}${dug('Bu fotoğrafı sil', 'sil', { c: 'bos kisa', ic: 'cop' })}</div>`, { sil: () => 'sil' }, 'buyukfoto'); if (r === 'sil') { await sakla(); await C.fotoSil(id, f.id); ciz(true); } },
      async bitir(_, v) {
        const k = i.yapilacak.filter(y => !y.tamam).length, e = [k && `${k} iş işaretlenmedi.`, !ist && 'İstenen fotoğraf çekilmedi.'].filter(Boolean);
        if (e.length && !await sor('Yine de bitsin mi?', e.join(' '), 'Evet, bitir')) return;
        await C.bitir(id, { eksikler: v.eksikler, not: v.not }); biten = id; git(`#/bitti/${id}`);
      }
    }
  };
};
let biten = '';
SAYFA.calisan.bitti = async id => {
  const i = await C.isim(id); if (i.durum !== 'bitti') return SAYFA.calisan.is(id);
  const yeni = biten === id; biten = ''; const sat = (a, b, tam = true) => h`<div class="sat"><span class="${tam ? 'yok' : 'ysari'}">${ic(tam ? 'ok' : 'uyari', 26)}</span><span class="ad">${a}</span><span class="sag alt b rak">${b}</span></div>`;
  return {
    baslik: 'Bitti', eylem: { foto: el => buyut(i.fotolar.find(f => f.id === el.dataset.id)) },
    html: h`${ust({ ad: i.blokAd || i.siteAd, alt: i.blokAd ? i.siteAd : '', geri: '#/bugun' })}<div class="govde"><div class="orta" style="padding:16px 0 4px"><div class="daire">${ic('ok', 50)}</div><div class="ad bb" style="font-weight:700">${yeni ? 'Kaydedildi, eline sağlık' : 'Bu iş bitti'}</div><div class="alt b">Şirket sahibi onaylayacak</div></div><div class="cizgili">${sat('Giriş', anSaat(i.giris))}${sat('Çıkış', anSaat(i.cikis))}${sat('Yapılan iş', `${i.yapilacak.filter(y => y.tamam).length} / ${i.yapilacak.length}`, i.yapilacak.every(y => y.tamam))}${sat('Fotoğraf', i.fotolar.length || 'Yok', i.fotolar.length > 0)}</div>${i.eksikler.length > 0 && h`<div class="kart sarik"><div class="bas ysari">Eksik</div><div>${listele(i.eksikler)}</div></div>`}${i.not && h`<div class="kart"><div class="bas">Notun</div><div>${i.not}</div></div>`}${i.fotolar.length > 0 && h`<div class="fotolar">${i.fotolar.map(f => fotoKutu(f))}</div>`}<div class="dip">${dugY(yeni ? 'Sıradaki iş' : 'Bugünkü işlerim', '#/bugun')}</div></div>`
  };
};

/* ---------- haftam, eksik bildir, yardım ---------- */
const gunGrup = l => { const g = []; for (const i of l) { const s = g[g.length - 1]; if (s && s.siteId === i.siteId && i.blokAd && !i.ekAd && !s.ekAd) s.bl.push(i.blokAd.replace(/ Blok$/, '')); else g.push({ siteId: i.siteId, ekAd: i.ekAd, saat: i.saat, ad: i.siteAd, kisa: kisalt(i.siteAd), bl: i.blokAd ? [i.blokAd.replace(/ Blok$/, '')] : [] }); } return g.map(x => ({ saat: x.saat, ad: (x.bl.length ? `${x.bl.length > 1 ? x.kisa : x.ad} ${x.bl.join(', ')}` : x.ad) + (x.ekAd ? `, ${x.ekAd}` : '') })); };
const sonGun = (p, l) => haftaGun(bugun()) === 6 && haftaBasi(bugun()) === p || l.some(i => i.tarih === gunEkle(p, 6)) ? 6 : 5;
SAYFA.calisan.haftam = async g => {
  const son = g === 'sonraki', p = gunEkle(haftaBasi(bugun()), son ? 7 : 0), l = await C.haftam(p), sg = sonGun(p, l);
  return {
    baslik: 'Haftam', nav: 'haftam', canli: true,
    html: h`${ust({ ad: 'Haftam', alt: haftaYaz(p, sg), sag: ara(ben.firmaTel) })}<div class="govde"><div class="hafta">${Array.from({ length: sg + 1 }, (_, n) => { const t = gunEkle(p, n), x = gunGrup(l.filter(i => i.tarih === t)); return h`<div><div class="gunkut ${t === bugun() && 'sec'}"><b>${+t.slice(8)}</b><span>${GUNK[n]}</span></div><div>${x.length ? x.map(y => h`<div class="hsat"><span class="rak">${saatY(y.saat)}</span><b>${y.ad}</b></div>`) : h`<div class="alt b" style="padding-top:11px">İş yok</div>`}</div></div>`; })}</div><p class="alt b">Planı şirket sahibi yapar.</p>${dugY(son ? 'Bu hafta' : 'Gelecek hafta', son ? '#/haftam' : '#/haftam/sonraki', { c: 'bos kisa' })}</div>`
  };
};
SAYFA.calisan.eksik = async () => {
  const [Y, E] = [await C.yerlerim(), await C.eksiklerim()]; let foto = '';
  return {
    baslik: 'Eksik bildir', nav: 'eksik',
    html: h`${ust({ ad: 'Eksik bildir', sag: ara(ben.firmaTel) })}<div class="govde"><div><div class="bas bol">Nerede?</div>${cipler('yer', [...Y.map(s => [s.id, s.ad]), ['', 'Genel']], Y.length ? null : '', { tek: 1, ad: 'Nerede' })}</div><div><div class="bas bol">Ne bitti?</div>${cipler('ne', [...EKSIK, 'Cam suyu'].map(x => [x, x]), [], { yaz: 'Ne bitti?', ad: 'Ne bitti' })}</div><div id="efoto">${dug('Fotoğraf ekle', 'foto', { c: 'bos kisa', ic: 'cam' })}</div>
${E.length > 0 && h`<div><div class="bas bol">Önceki istekler</div><div class="liste">${E.map(e => h`<div class="kart sat"><div><div class="ad">${listele(e.maddeler)}</div><div class="alt rak">${e.yer}, ${kucukGun(anSoz(e.an))}</div></div>${e.durum === 'gonderildi' ? et('Gönderildi', 'ok') : et('Bekliyor', 'sari')}</div>`)}</div></div>`}<div class="dip">${dug('Bildir', 'bildir', { ic: 'yolla' })}</div></div>`,
    eylem: {
      async foto() { const r = await Kamera.cek({ istek: '', etiketler: ['Eksik'], secili: 'Eksik' }); if (r) { foto = r.veri; document.getElementById('efoto').innerHTML = h`<div class="sat"><div class="foto" style="width:130px;height:92px">${fotoIc({ veri: foto })}</div>${mini('Değiştir', 'foto')}</div>`.s; } },
      async bildir(_, v) { if (!kok.querySelector('[data-ad=yer] [aria-pressed=true]')) throw new Hata('Nerede olduğunu seç.'); await C.eksikBildir({ siteId: v.yer, maddeler: v.ne, foto }); haber('Kaydedildi. Şirket sahibi listesinde görür.'); ciz(); }
    }
  };
};
SAYFA.calisan.yardim = async () => ({
  baslik: 'Yardım', html: h`${ust({ ad: 'Yardım', geri: '#/ayarlar' })}<div class="govde"><div class="kart"><div class="cizgili">${[['qr', 'Kapıdaki kodu okut', 'Girişin yazılır, iş açılır.'], ['ok', 'Yaptıkça işaretle', 'İnternet olmasa da çalışır.'], ['cam', 'Fotoğraf çek', 'İstenen yeri çek. İnsanları çekme.'], ['kutu', 'Eksik varsa seç', 'Sorun varsa not yaz.'], ['saat', 'Bitirdim’e bas', 'Çıkışın yazılır.']].map(([i, a, b]) => h`<div class="sat"><span class="yuv kc">${ic(i, 23)}</span><div><div class="ad">${a}</div><div class="alt">${b}</div></div></div>`)}</div></div>${ben.firmaTel && h`<div class="dip"><a class="dug" href="${araY(ben.firmaTel)}">${ic('tel', 25)}Ofisi ara</a></div>`}</div>`
});
