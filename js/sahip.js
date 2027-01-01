'use strict';
/* ŞİRKET SAHİBİ SAYFALARI */
const Z = Veri.sahip;
const isDurum = i => i.durum === 'bitti' ? (i.onay ? ['Bitti', 'ok'] : ['Onay bekliyor', 'sari']) : i.durum === 'suruyor' ? ['Şu an orada', 'mavi'] : i.durum === 'tekrar' ? ['Tekrar bakılacak', 'sari'] : i.gec ? [i.tarih < bugun() ? 'Yapılmadı' : 'Gecikti', 'kir'] : ['Bekliyor', 'gri'];
const isAlt = i => `${i.calisanAd}, ${i.durum === 'bitti' ? `${anSaat(i.giris)} – ${anSaat(i.cikis)}` : i.durum === 'suruyor' ? `${saatte(anSaat(i.giris))} girdi` : saatY(i.saat)}${i.ekAd ? `, ${i.ekAd}` : ''}`;
const isSatir = i => { const [a, c] = isDurum(i); return h`<a class="kart sat" href="#/is/${i.id}"><div><div class="ad">${i.ad}</div><div class="alt rak">${i.tarih !== bugun() ? `${gunAy(i.tarih)}, ` : ''}${isAlt(i)}</div></div>${et(a, c)}</a>`; };
const ekleMenu = () => pencere(h`<div class="ic2"><h2>Ne eklensin?</h2>${[['takvim', 'Ziyaret', '#/ziyaret'], ['arti', 'Tek seferlik ek iş', '#/ekis'], ['bina', 'Bina', '#/site/yeni'], ['ekip', 'Çalışan', '#/yenicalisan']].map(([i, a, y]) => h`<a class="bag" style="padding:10px 2px" href="${y}">${ic(i, 25)}${a}<span class="ok2">${ic('ileri')}</span></a>`)}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`);
const onayKart = i => h`<div><a class="foto sol" href="#/is/${i.id}" aria-label="${i.ad} işini incele">${i.fotolar[0] ? h`${fotoIc(i.fotolar[0])}<span>${i.fotolar.length} fotoğraf</span>` : h`<span>Fotoğraf yok</span>`}</a><div class="ad" style="margin-top:8px;">${i.ad}</div><div class="sat" style="margin-top:2px"><span class="alt">${i.calisanAd}, ${sureYaz(i.sure.bina || i.cikis - i.giris)}</span><a class="mini dolu sag" href="#/is/${i.id}">İncele</a></div></div>`;
const onayBol = l => l.length > 0 && h`<section class="kart" style="padding:16px 18px"><h2 class="basb" style="margin-bottom:12px">Onay bekleyen işler</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px">${l.slice(0, 6).map(onayKart)}</div></section>`;
const eksikSat = e => h`<div class="sat"><div>${e.foto && h`<button class="foto" style="width:96px;height:66px;margin-bottom:6px" data-e="efoto" data-id="${e.id}" aria-label="Fotoğrafı büyüt">${fotoIc({ veri: e.foto })}</button>`}<div class="ad">${listele(e.maddeler)}</div><div class="alt rak">${e.yer} – ${e.calisanAd}, ${kucukGun(gunSoz(anGun(e.an)))}</div></div><span class="sag">${e.durum === 'gonderildi' ? h`<button class="et ok" style="min-height:36px" data-e="geriAl" data-id="${e.id}" aria-label="Gönderildi, geri al">Gönderildi</button>` : mini('Gönderdim', 'gonderdim', { id: e.id })}</span></div>`;
const eksikEylem = E => ({ gonderdim: async el => { await Z.eksikGonderildi(el.dataset.id, true); ciz(true); }, geriAl: async el => { if (await sor('Geri alınsın mı?', 'Yeniden “bekliyor” olur.', 'Geri al')) { await Z.eksikGonderildi(el.dataset.id, false); ciz(true); } }, efoto: el => { const e = E.find(x => x.id === el.dataset.id); return buyut({ veri: e.foto, etiket: listele(e.maddeler), an: e.an }); } });

/* ekiplerin günü: bitti, başladı, tahmini */
const ekipGunu = l => l.length > 0 && h`<section class="liste">${l.map(e => h`<div class="kart"><div class="sat"><div class="ad">${e.ad}</div>${e.kay >= 5 ? et(`${e.kay} dk geride`, e.kay >= 30 ? 'kir' : 'sari') : et('Zamanında', 'ok')}</div><div class="adimlar">${e.isler.map(i => h`<a href="#/is/${i.id}" class="${i.durum}"><i></i><b>${i.ad}</b><span class="alt rak">${i.durum === 'bitti' ? 'Bitti' : i.durum === 'suruyor' ? 'Başladı' : 'Tahmini'} ${saatY(i.saat)}</span></a>`)}</div></div>`)}</section>`;
const uyariSat = (i, ad, alt, yol, dugme) => h`<div class="kart sarik"><div class="sat"><span class="ysari">${ic(i, 32)}</span><div><div class="ad">${ad}</div><div class="alt">${alt}</div></div></div><a class="dug kisa bos" style="margin-top:13px" href="${yol}">${dugme}</a></div>`;
/* ---------- ana sayfa ve bugünkü işler ---------- */
/* günün bütün işleri: ayrı sayfa, bilgisayarda ana sayfanın sağında */
const gunIci = v => {
  const B = v.isler, n = f => B.filter(f).length, gec = B.filter(i => i.gec), sirali = [...B.filter(i => i.durum === 'suruyor'), ...B.filter(i => i.durum === 'tekrar'), ...B.filter(i => i.durum === 'bitti').reverse(), ...B.filter(i => i.durum === 'bekliyor' && !i.gec)];
  return h`${B.length ? h`<div class="sayilar rak">${[[n(i => i.durum === 'bitti'), 'Bitti', 'ok'], [n(i => i.durum === 'suruyor'), 'Şu an', 'mavi'], [n(i => (i.durum === 'bekliyor' || i.durum === 'tekrar') && !i.gec), 'Bekliyor', 'gri'], [gec.length, 'Gecikti', 'kir']].map(([a, b, c]) => h`<div class="${c}"><b>${a}</b><span>${b}</span></div>`)}</div>
${gec.length > 0 && h`<div class="liste">${gec.map(i => h`<div class="kart kirk"><a href="#/is/${i.id}" class="sat"><span class="ykir">${ic('uyari', 32)}</span><div><div class="ad">${i.ad}</div><div class="alt">${i.calisanAd} ${saatte(i.saat)} gelmeliydi</div></div></a>${i.calisanTel && h`<a class="dug kisa tur" style="margin-top:13px" href="${araY(i.calisanTel)}">${ic('tel', 25)}${adiEk(i.calisanAd)} ara</a>`}</div>`)}</div>`}${onayBol(v.onay)}
<div class="liste">${sirali.map(isSatir)}</div>` : bosluk('Bugün iş yok.', dugY('Haftalık plana bak', '#/plan', { c: 'bos kisa', ic: 'takvim' }))}${v.duzelt.slice(0, 3).map(m => uyariSat('saat', `${adinEk(m.ad)} çıkışı yazılmamış`, `${gunUzun(m.tarih)}, ${m.siteAd}`, `#/duzelt/${m.id}`, 'Düzelt'))}${v.sahipsiz > 0 && uyariSat('ekip', `${v.sahipsiz} iş sahipsiz`, 'Ayrılan çalışandan kaldı', '#/sahipsiz', 'Birine ver')}${v.ekipler.length > 0 && h`<h2 class="bas" style="margin-top:4px">Ekipler nerede?</h2>`}${ekipGunu(v.ekipler)}`;
};
SAYFA.sahip.isler = async () => {
  const v = await Z.bugunku();
  return { baslik: 'Bugünkü işler', nav: 'bugun', canli: true, eylem: { ekle: () => { ekleMenu(); } }, html: h`${ust({ ad: 'Bugünkü işler', alt: `${gunUzun(bugun())}, ${anSaat(Date.now())}`, geri: '#/bugun', sag: yuvD('arti', 'Ekle', 'ekle') })}<div class="govde">${gunIci(v)}</div>` };
};
/* en önemli tek uyarı büyük kartta, gerisi sayı olarak */
const uyarilar = v => [
  ...v.isler.filter(i => i.gec).map(i => h`<div class="m">${i.calisanAd}, ${yereEk(i.ad)} gitmedi.</div>${i.calisanTel ? h`<a class="dug tur" href="${araY(i.calisanTel)}">${ic('tel', 30)}<span>${adiEk(i.calisanAd)} ara</span></a>` : dugY('İşe bak', `#/is/${i.id}`, { c: 'tur', ic: 'liste' })}`),
  ...(v.sahipsiz > 0 ? [h`<div class="m">${v.sahipsiz} işe gidecek kimse yok.</div>${dugY('Birine ver', '#/sahipsiz', { c: 'tur', ic: 'ekip' })}`] : []),
  ...v.duzelt.slice(0, 3).map(m => h`<div class="m">${adinEk(m.ad)} çıkış saati yazılmamış.</div><div class="alt">${gunUzun(m.tarih)}, ${m.siteAd}</div>${dugY('Saati yaz', `#/duzelt/${m.id}`, { c: 'tur', ic: 'saat' })}`)
];
SAYFA.sahip.bugun = async () => {
  const v = await Z.bugunku(), B = v.isler, bit = B.filter(i => i.durum === 'bitti').length, kal = B.length - bit, U = uyarilar(v), para2 = (await Z.gelirGider()).kalan;
  const ilk = !v.calisanSayi ? ['Önce çalışanını ekle.', 'Çalışan ekle', '#/yenicalisan'] : !v.siteSayi ? ['Şimdi ilk binanı ekle.', 'Bina ekle', '#/site/yeni'] : null;
  const kutular = h`${U.length > 0 ? h`<section class="uyarik"><div class="e">${ic('uyari', 25)}Dikkat</div>${U[0]}${U.length > 1 && h`<a class="yazi" href="#/isler">${U.length - 1} uyarı daha var</a>`}</section>` : ilk ? h`<section class="uyarik iyi"><div class="e">${ic('arti', 25)}Başlayalım</div><div class="m">${ilk[0]}</div>${dugY(ilk[1], ilk[2], { ic: 'arti' })}</section>` : v.onay.length > 0 ? h`<section class="uyarik iyi"><div class="e">${ic('ok', 25)}Onayını bekliyor</div><div class="m">${v.onay.length} iş bitti, fotoğraflarına bak.</div>${dugY('Bak ve onayla', '#/isler', { ic: 'cam' })}</section>` : h`<section class="uyarik iyi"><div class="e">${ic('ok', 25)}Her şey yolunda</div><div class="m" style="margin-bottom:0">Bekleyen bir sorun yok.</div></section>`}
<div class="kutular">${ktu('c1', 'liste', 'İşler', !B.length ? 'Bugün iş yok' : kal ? `${kal} iş kaldı` : 'Hepsi bitti', '#/isler')}${ktu('c2', 'cuz', 'Alacaklarım', v.kalan > 0 ? `${para(v.kalan)} TL` : 'Alacak yok', '#/alacak')}${ktu('c3', 'ekip', 'Çalışanlarım', v.calisanSayi ? `${v.calisanSayi} kişi` : 'Henüz yok', '#/ekip')}${ktu('c4', 'grafik', 'Gelir gider', `${para(para2)} TL kaldı`, '#/hesap')}</div>${ktuEn('c5', 'hepsi', 'Diğer işler', 'Binalar, plan, makbuz, ayarlar', '#/menu')}`;
  return {
    baslik: 'Ana sayfa', nav: 'bugun', canli: true, eylem: { ekle: () => { ekleMenu(); } },
    html: h`${hero({ ad: selam(), gun: gunUzun(bugun()), n: bit, t: B.length, sag: v.bildirim > 0 && yuv('zil', 'Haber', '#/bildirim', v.bildirim) })}<div class="govde"><div class="ikisut"><div class="govdeic">${kutular}</div><div class="govdeic bilde" style="padding-top:64px"><div class="sat"><h2 class="basb">Bugünkü işler</h2><span class="sag">${yuvD('arti', 'Ekle', 'ekle')}</span></div>${gunIci(v)}</div></div></div>`
  };
};

/* ---------- haftalık plan ---------- */
SAYFA.sahip.plan = async bas => {
  const bu = haftaBasi(bugun()), p = /^\d{4}-\d\d-\d\d$/.test(bas || '') ? haftaBasi(bas) : bu, v = await Z.hafta(p), g = await Z.bugunku(), E = await Z.eksikler(), sg = sonGun(p, v.isler), gun = Array.from({ length: sg + 1 }, (_, n) => gunEkle(p, n)), B = g.isler;
  const pk = i => h`<a class="pk ${isDurum(i)[1]}" href="#/is/${i.id}"><span class="rak">${saatY(i.saat)}${i.durum === 'bitti' && !i.onay ? ' • onay' : ''}</span><b>${i.kisa}${i.ekAd && `, ${i.ekAd}`}</b></a>`;
  return {
    baslik: 'Haftalık plan', nav: 'plan', canli: true, eylem: { ekle: () => { ekleMenu(); }, ...eksikEylem(E) },
    html: h`${ust({ ad: 'Haftalık plan', geri: '#/menu', sag: yuvD('arti', 'Ekle', 'ekle') })}<div class="govde">${gecis(`${haftaYaz(p, sg)} ${gunOku(gunEkle(p, sg)).getFullYear()}`, `#/plan/${gunEkle(p, -7)}`, `#/plan/${gunEkle(p, 7)}`, 'hafta')}
<div class="ozet rak bilde"><div class="kart"><span>Bugünkü işler</span><b>${B.filter(i => i.durum === 'bitti').length} / ${B.length} bitti</b></div><div class="kart"><span>Geciken</span><b class="${B.some(i => i.gec) && 'ykir'}">${B.filter(i => i.gec).length}</b></div><div class="kart"><span>Bekleyen onay</span><b>${g.onay.length}</b></div><div class="kart"><span>Kalan alacak</span><b>${para(g.kalan)} TL</b></div></div>
${v.calisanlar.length ? h`<div class="kart plan bilde" style="padding:0;overflow:hidden"><table><thead><tr><th style="width:104px">Çalışan</th>${gun.map((t, n) => h`<th class="${t === bugun() && 'bug'}">${GUNLER[n]} ${+t.slice(8)}</th>`)}</tr></thead><tbody>${v.calisanlar.map(c => h`<tr><td class="bas" style="padding:12px 8px 10px 14px">${c.ad}</td>${gun.map(t => h`<td class="${t === bugun() && 'bug'}">${v.isler.filter(i => (i.ekip || [i.calisanId]).includes(c.id) && i.tarih === t).map(pk)}</td>`)}</tr>`)}</tbody></table></div>
<div class="hafta telde">${gun.map((t, n) => { const l = v.isler.filter(i => i.tarih === t); return h`<div><div class="gunkut ${t === bugun() && 'sec'}"><b>${+t.slice(8)}</b><span>${GUNK[n]}</span></div><div>${l.length ? l.map(i => h`<a class="hsat" style="min-height:40px" href="#/is/${i.id}"><span class="rak">${saatY(i.saat)}</span><b>${i.kisa}${i.ekAd && `, ${i.ekAd}`}</b><span class="alt ${i.durum === 'bitti' ? 'yok' : i.gec ? 'ykir' : i.durum === 'suruyor' ? 'ymavi' : ''}">${i.calisanAd}</span></a>`) : h`<div class="alt b" style="padding-top:11px">İş yok</div>`}</div></div>`; })}</div>` : bosluk('Önce çalışan ekle.', dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa', ic: 'arti' }))}
${p !== bu && dugY('Bu haftaya dön', '#/plan', { c: 'bos kisa telde' })}
<div class="ikisut bilde"><section class="kart" style="padding:16px 18px"><div class="sat"><h2 class="basb">Eksik malzemeler</h2><a class="sag yana" style="font-weight:600" href="#/eksikler">Hepsi</a></div><div class="cizgili">${E.length ? E.slice(0, 4).map(eksikSat) : h`<p class="alt b">Eksik yok.</p>`}</div></section>${g.onay.length ? onayBol(g.onay.slice(0, 2)) : h`<section class="kart" style="padding:16px 18px"><h2 class="basb">Onay bekleyen işler</h2><p class="alt b" style="padding:11px 0">Onay bekleyen iş yok.</p></section>`}</div></div>`
  };
};

/* ---------- iş: inceleme, başkasına verme ---------- */
const sureBol = i => {
  if (!i.mesailer.length) return ''; const s = i.sure, dk = Math.round(s.bina / 6e4), f = dk - i.planDk, bitti = i.durum === 'bitti';
  return h`<div>${bitti && s.bina > 0 && h`<div class="sayilar rak" style="margin-bottom:6px"><div class="gri"><b>${sureYaz(s.bina)}</b><span>Bina sürdü</span></div>${i.mesailer.length > 1 && h`<div class="gri"><b>${sureYaz(s.emek)}</b><span>Toplam emek</span></div>`}</div>`}<div class="kart cz"><div class="cizgili">${i.mesailer.map(m => h`<div class="sat">${avatar(m.ad)}<div><div class="ad">${m.ad}</div><div class="alt rak">${anSaat(m.giris)} – ${m.cikis ? `${anSaat(m.cikis)}, ${sureYaz(m.cikis - m.giris)}` : m.supheli ? 'çıkışı yok' : 'içeride'}${m.elle ? `, ${m.elle} yazdı` : ''}${m.duzeltme.length ? ', elle düzeltildi' : ''}</div></div>${(m.cikis || m.supheli) && miniY('Düzelt', `#/duzelt/${m.id}`, { c: 'sag' })}</div>`)}</div></div>${bitti && !i.ekAd && i.planDk > 0 && s.bina > 0 && h`<p class="alt b rak" style="margin-top:7px">Plan ${dkSoz(i.planDk)}, ${f > 4 ? `${dkSoz(f)} uzun sürdü` : f < -4 ? `${dkSoz(-f)} erken bitti` : 'zamanında bitti'}.</p>`}</div>`;
};
SAYFA.sahip.is = async id => {
  const i = await Z.is(id); if (i.iptal) throw new Hata('Bu iş silinmiş.');
  const [a, c] = isDurum(i), n = i.yapilacak.filter(y => y.tamam).length, t = i.yapilacak.length, bitti = i.durum === 'bitti', geri = i.tarih === bugun() ? '#/isler' : `#/plan/${i.tarih}`, ist = i.fotoIstek && i.fotolar.some(f => f.etiket === i.fotoIstek.etiket);
  const liste = h`<div class="cizgili">${i.yapilacak.map(y => h`<div class="sat" style="padding:9px 0"><span class="${y.tamam ? 'yok' : 'ykir'}">${ic(y.tamam ? 'ok' : 'carpi', 22)}</span><span class="ad" style="font-weight:500">${y.ad}</span>${y.tamam > 0 && h`<span class="sag alt rak">${y.kimAd && `${y.kimAd}, `}${anSaat(y.tamam)}</span>`}</div>`)}</div>`;
  const govde = bitti || i.durum === 'suruyor' ? h`${i.fotolar.length ? h`<div class="fotolar">${i.fotolar.map(f => fotoKutu(f))}</div>` : h`<div class="kart alt b">Fotoğraf ${bitti ? 'yok' : 'henüz yok'}.</div>`}
${bitti && !ist && h`<div class="kart sarik ysari"><div class="bas">İstenen fotoğraf çekilmedi</div><div>${i.fotoIstek?.metin}</div></div>`}
<details class="kart"><summary class="sat" style="list-style:none;cursor:pointer"><span class="${n === t ? 'yok' : 'ysari'}">${ic(n === t ? 'ok' : 'uyari', 28)}</span><span class="ad">${n === t ? (t === 1 ? 'İş yapıldı' : `${t} işin hepsi yapıldı`) : `${t} işin ${n} tanesi yapıldı`}</span><span class="sag alt yana" style="font-weight:600">Listeyi gör</span></summary>${liste}</details>` : h`<div class="kart"><div class="bas">${i.ekAd ? 'Ek iş' : 'İş listesi'}</div>${i.yapilacak.map(y => h`<div style="padding:4px 0">${y.ad}</div>`)}</div>`;
  return {
    baslik: i.ad, nav: 'bugun', canli: i.durum === 'suruyor',
    html: h`${ust({ ad: i.ad, alt: `${i.calisanAd}, ${i.tarih !== bugun() ? `${gunAy(i.tarih)}, ` : ''}${bitti ? `${anSaat(i.giris)} – ${anSaat(i.cikis)} (${sureYaz(i.cikis - i.giris)})` : isAlt(i).slice(i.calisanAd.length + 2)}`, geri, sag: i.calisanTel && ara(i.calisanTel, i.calisanAd) })}<div class="govde dar"><div class="sat"><span class="et ${c}">${i.onay ? 'Onaylandı' : a}</span>${i.ekAd && h`<span class="et gri">Ek iş${i.ucret > 0 && `, ${para(i.ucret)} TL`}</span>`}</div>
${i.tekrarNot && h`<div class="kart sarik"><div class="bas ysari">${bitti ? 'Tekrar bakılması istenmişti' : 'Tekrar bakılacak'}</div><div>${i.tekrarNot}</div></div>`}${govde}
${sureBol(i)}
${i.eksikler.length > 0 && h`<div class="kart sarik"><div class="bas ysari" style="margin-bottom:4px">Eksik</div><div class="ad" style="font-weight:500">${listele(i.eksikler)}</div></div>`}${i.not && h`<div class="kart"><div class="bas" style="margin-bottom:4px">${adinEk(i.calisanAd)} notu</div><div class="ad" style="font-weight:500;white-space:pre-wrap">${i.not}</div></div>`}
${bitti && !i.onay && h`<div class="dip">${dug('Onayla', 'onayla', { c: 'yes', ic: 'ok' })}${dug('Tekrar bakılsın', 'tekrar', { c: 'bos kisa' })}</div>`}${bitti && i.onay && dug('Tekrar bakılsın', 'tekrar', { c: 'bos kisa' })}
${!bitti && i.durum !== 'suruyor' && i.uyeler.length > 0 && h`<div class="kart sat"><span class="avlar">${i.uyeler.slice(0, 5).map(k => avatar(k.ad))}</span><div><div class="ad">${i.uyeler.map(k => k.ad).join(', ')}</div><div class="alt">Ekip başı ${i.uyeler.find(k => k.basi)?.ad}</div></div></div>`}${(i.durum === 'bekliyor' || i.durum === 'tekrar') && i.tarih >= bugun() && h`<div class="dip">${i.uyeler.length > 0 && dug('Ekipten birini değiştir', 'uye', { c: 'bos kisa', ic: 'ekip' })}${dug('Başkasına ver ya da saatini değiştir', 'ver', { c: 'kisa', ic: 'degis' })}${i.durum === 'bekliyor' && dug('Bu işi iptal et', 'sil', { c: 'bos kisa', ic: 'carpi' })}</div>`}${i.durum === 'bekliyor' && i.tarih < bugun() && h`<p class="alt b">Bu iş yapılmadı. Yeniden yapılacaksa ziyaret ekle.</p>${dugY('Ziyaret ekle', `#/ziyaret/${i.siteId}`, { c: 'bos kisa', ic: 'arti' })}`}</div>`,
    eylem: {
      foto: el => buyut(i.fotolar.find(f => f.id === el.dataset.id)),
      async onayla() { await Z.onayla(id); haber('Onaylandı'); git(geri); },
      async tekrar() { const v = await yazSor('Neye tekrar bakılsın?', '', { cok: 1, en: 300, ip: 'Örnek: Asansör aynası silinmemiş', evet: 'Tekrar bakılsın' }); if (v === undefined) return; await Z.tekrarIste(id, v); haber(`${i.calisanAd} listesinde görecek`); ciz(); },
      async ver() {
        const C2 = await Z.kimler(), simdi = i.ekipId || i.calisanId; const r = await pencere(h`<form data-g="tamam"><h2>${i.ad}</h2>${secim('Kim', 'kim', C2.map(x => [x.id, x.ad + (x.yokBugun && i.tarih === bugun() ? ' (bugün yok)' : '')]), simdi, { bos: C2.some(x => x.id === simdi) ? '' : 'Seç' })}<div class="iki">${gunSec('Gün', 'gun', i.tarih)}${saatSec('Saat', 'saat', i.saat)}</div>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: async (_, v) => { await Z.isVer([{ isId: id, calisanId: v.kim, saat: v.saat, tarih: v.gun }]); return v; } });
        if (r) { haber(r.kim === simdi ? 'Kaydedildi' : `İş ${adaEk(C2.find(x => x.id === r.kim).ad)} verildi`); ciz(); }
      },
      async uye() {
        const C2 = (await Z.calisanlar()).filter(x => !i.uyeler.some(u => u.id === x.id)); const r = await pencere(h`<form data-g="tamam"><h2>Yalnız bu iş için</h2>${secim('Kim gelmiyor?', 'giden', i.uyeler.map(u => [u.id, u.ad]), '', { bos: 'Seç' })}${secim('Yerine kim gelsin?', 'gelen', C2.map(x => [x.id, x.ad + (x.yokBugun && i.tarih === bugun() ? ' (bugün yok)' : '')]), '', { bos: 'Kimse gelmesin' })}<p class="alt">Ekip öteki günler aynı kalır.</p>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: async (_, v) => { if (!v.giden) throw new Hata('Kimin gelmediğini seç.'); await Z.isVer([{ isId: id, saat: i.saat, yerine: v.giden, calisanId: v.gelen }]); return true; } });
        if (r) { haber('Kaydedildi'); ciz(); }
      },
      async sil() { if (await sor('Bu iş iptal edilsin mi?', `${i.ad}, ${gunUzun(i.tarih)}. Yalnız bu günkü iş iptal olur, haftalık plan kalır.`, 'İptal et', 'kirm')) { await Z.isSil(id); haber('İptal edildi'); git(geri); } }
    }
  };
};

/* ---------- ziyaret ve ek iş ekleme ---------- */
const yerler = S => S.filter(s => s.durum === 'acik').flatMap(s => s.bloklar.map(b => [`${s.id}|${b.id}`, s.ad + (b.ad ? `, ${b.ad}` : '')]));
const ekleSayfasi = ek => async siteId => {
  const [S, C2] = [await Z.siteler(), await Z.kimler()], Y = yerler(S); const bu = Y.find(y => y[0].startsWith(siteId + '|'));
  const bas = ust({ ad: ek ? 'Ek iş' : 'Ziyaret ekle', alt: ek ? 'Haftalık plana girmez, bir kez yapılır' : 'Bir kez, binanın normal iş listesiyle', geri: '#/plan' });
  if (!Y.length || !C2.length) return { baslik: 'Ekle', nav: 'plan', html: h`${bas}<div class="govde dar">${bosluk(C2.length ? 'Önce bina ekle.' : 'Önce çalışan ekle.', C2.length ? dugY('Bina ekle', '#/site/yeni', { c: 'kisa' }) : dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa' }))}</div>` };
  const sa = Math.min(95, Math.ceil((simdiDk() + 30) / 15));
  return {
    baslik: ek ? 'Ek iş' : 'Ziyaret ekle', nav: 'plan',
    html: h`${bas}<form class="govde dar" data-g="ekle">${secim('Nerede', 'yer', Y, bu?.[0])}${ek && h`<div><div class="etk">Ne yapılacak</div>${cipler('ne', ['Dış cam', 'İnşaat sonrası', 'Halı', 'Depo'].map(x => [x, x]), null, { tek: 1, yaz: 'Ne yapılacak?', ad: 'Ne yapılacak' })}</div>`}<div class="iki">${gunSec('Gün', 'gun', bugun())}${saatSec('Saat', 'saat', dkYaz(sa * 15))}</div><div class="${ek && 'iki'}">${secim('Kim', 'kim', C2.map(x => [x.id, x.ad]), (C2.find(x => !x.ekip) || C2[0]).id)}${ek && alan('Ücret (TL)', 'ucret', '', { mod: 'decimal', en: 12, c: 'rak' })}</div>${ek && h`<div class="kart sat"><div><div class="ad">Alacağa ekle</div><div class="alt">İş bitince borca yazılır</div></div>${anahtar('alacakta', true, { ad: 'Alacağa ekle' })}</div>`}<div class="dip">${dug(ek ? 'Ek işi ekle' : 'Ziyareti ekle', '', { ic: 'arti', tur: 'submit' })}</div></form>`,
    eylem: {
      async ekle(_, v) {
        const [s, b] = v.yer.split('|'), ucret = ek ? paraOku(v.ucret) : 0; if (ek && !v.ne) throw new Hata('Ne yapılacağını seç.'); if (ek && v.alacakta && !(ucret > 0)) throw new Hata('Ücreti yaz ya da “Alacağa ekle”yi kapat.');
        if (v.gun === bugun() && dkOku(v.saat) < simdiDk() && !await sor('Bu saat geçti', `Saat ${saatY(v.saat)} geride kaldı. Yine de eklensin mi?`, 'Ekle')) return;
        await Z.isEkle({ siteId: s, blokId: b, tarih: v.gun, saat: v.saat, calisanId: v.kim, ekAd: v.ne, ucret, alacakta: v.alacakta }); haber('Eklendi'); git(v.gun === bugun() ? '#/isler' : `#/plan/${v.gun}`);
      }
    }
  };
};
SAYFA.sahip.ekis = ekleSayfasi(true); SAYFA.sahip.ziyaret = ekleSayfasi(false);

/* ---------- siteler ---------- */
SAYFA.sahip.siteler = async () => {
  const S = await Z.siteler(), kart = s => h`<a class="kart sat ${s.durum !== 'acik' && 'soluk'}" href="#/site/${s.id}"><span class="si kc c1">${ic('bina', 29)}</span><div><div class="ad">${s.ad}</div><div class="alt">${s.bloklar.length > 1 ? `${s.bloklar.length} blok, ` : ''}${s.plan.length ? s.plan.map(p => GUNK[p.gun]).join(', ') : 'Gün seçilmedi'}${s.calisanAd && `, ${s.calisanAd}`}</div></div>${s.durum !== 'acik' ? et('Kapalı', 'gri') : h`<span class="sag alt">${ic('ileri', 22)}</span>`}</a>`;
  const a = S.filter(s => s.durum === 'acik'), k = S.filter(s => s.durum !== 'acik');
  return { baslik: 'Binalarım', nav: 'siteler', canli: true, html: h`${ust({ ad: 'Binalarım', alt: `${a.length} bina`, geri: '#/menu', sag: yuv('arti', 'Bina ekle', '#/site/yeni') })}<div class="govde">${S.length ? h`<div class="liste">${a.map(kart)}</div>` : bosluk('Henüz bina yok.', dugY('Bina ekle', '#/site/yeni', { c: 'kisa', ic: 'arti' }))}${k.length > 0 && h`<div class="bas">Kapalı binalar</div><div class="liste">${k.map(kart)}</div>`}</div>` };
};
SAYFA.sahip.site = async id => {
  const yeni = id === 'yeni', C2 = await Z.kimler(), s = yeni ? { ad: '', bloklar: [{ id: '', ad: '' }], plan: [], blokDk: 60, isler: ISLER_HAZIR.slice(), kat: 4, aylik: 0, odemeGunu: 5, durum: 'acik' } : await Z.site(id);
  const B = s.bloklar.map(b => ({ ...b })), I = s.isler.slice(), PL = s.plan.map(p => ({ gun: p.gun, saat: p.saat, yol: p.yol, calisanId: p.ekipId || p.calisanId })), P = new Map(PL.map(p => [p.gun, { ...p }]));
  const ilk = { ...(PL[0] || { saat: '09:00', calisanId: (C2.find(x => !x.ekip) || C2[0])?.id || '' }) }; let ayri = PL.some(p => p.saat !== ilk.saat || p.calisanId !== ilk.calisanId);
  const kisiler = C2.map(x => [x.id, x.ad]);
  const blokHtml = () => h`${B.map((b, n) => h`<button type="button" class="blok" data-e="blok" data-id="${n}">${b.kod ? KareKod.svg(KareKod.kapiAdresi(b.kod)) : h`<span class="bosk gri" style="display:grid;place-items:center">${ic('qr', 34)}</span>`}<span>${b.ad || (B.length > 1 ? 'Ad yaz' : 'Tek bina')}</span></button>`)}<button type="button" class="blok ekle" data-e="blokEkle">${ic('arti', 28)}<span>Blok ekle</span></button>`;
  const isHtml = () => h`${I.map((x, n) => h`<button type="button" class="cip sil" data-e="isSil" data-id="${n}" aria-label="${x} çıkar">${x}${ic('carpi', 15)}</button>`)}<button type="button" class="cip ek" data-e="isEkle">+ Ekle</button>`;
  const gunHtml = () => { const g = [...P.keys()].sort(); return h`${ayri && g.length ? g.map(n => h`<div class="sat" style="gap:8px"><b style="width:30px;flex:none">${GUNK[n]}</b><div style="flex:1">${saatSec('', `saat${n}`, P.get(n).saat, { ad: `${GUNLER[n]} saat` })}</div><div style="flex:1">${secim('', `kim${n}`, kisiler, P.get(n).calisanId, { bos: kisiler.some(k => k[0] === P.get(n).calisanId) ? '' : 'Seç', ad: `${GUNLER[n]} çalışan` })}</div></div>`) : h`<div class="iki">${saatSec('Başlangıç', 'saat', ilk.saat)}${secim('Kim gidiyor', 'kim', kisiler, ilk.calisanId, { bos: kisiler.some(k => k[0] === ilk.calisanId) ? '' : 'Seç' })}</div>`}${g.length > 1 && h`<div class="sat"><span class="alt b">Günlerin saati ya da çalışanı farklı</span>${anahtar('ayri', ayri, { d: 'ayri', ad: 'Günleri ayrı ayarla' })}</div>`}`; };
  const ciz2 = (n, f) => { document.getElementById(n).innerHTML = cev(f()); };
  const gunOkuForm = v => { if (ayri) for (const [n, p] of P) { if (v[`saat${n}`]) { p.saat = v[`saat${n}`]; p.calisanId = v[`kim${n}`]; } } else { ilk.saat = v.saat; ilk.calisanId = v.kim; for (const p of P.values()) { p.saat = v.saat; p.calisanId = v.kim; } } };
  const blokDkGoster = () => { document.querySelector('#bdk label').textContent = B.length > 1 ? 'Bir blok ne kadar sürer?' : 'Ne kadar sürer?'; };
  return {
    baslik: yeni ? 'Yeni bina' : s.ad, nav: 'siteler', hazir: blokDkGoster,
    html: h`${ust({ ad: yeni ? 'Yeni bina' : s.ad, alt: yeni ? '' : `${s.bloklar.length > 1 ? `${s.bloklar.length} blok, ` : ''}aylık ${para(s.aylik)} TL`, geri: '#/siteler' })}<form class="govde dar" data-g="kaydet">${s.durum !== 'acik' && h`<div class="kart sarik"><div class="bas ysari">Bu bina kapalı</div><div>Plana iş düşmez, eski kayıtları durur.</div></div>${dug('Binayı yeniden aç', 'ac', { c: 'kisa' })}`}
${alan('Binanın adı', 'ad', s.ad, { en: 60, ip: 'Örnek: Menekşe Apartmanı' })}<div><div class="bas bol">Bloklar</div><div class="bloklar" id="bloklar">${blokHtml()}</div>${!yeni && h`<div style="display:grid;gap:10px;margin-top:10px">${dugY('Kapı kodlarını yazdır', `#/kodlar/${id}`, { c: 'bos kisa', ic: 'yaz' })}${dugY('Bina bilgileri', `#/sitebilgi/${id}`, { c: 'bos kisa', ic: 'anah' })}${dugY('Kayıtlar', `#/kayitlar/${id}`, { c: 'bos kisa', ic: 'fatura' })}${dugY('Aylık rapor', `#/rapor/${id}`, { c: 'bos kisa', ic: 'not' })}</div>`}</div>
<div><div class="bas bol">Hangi günler</div><div class="gunler" data-ad="gunler" data-d="gun" role="group" aria-label="Hangi günler">${GUNK.map((g, n) => h`<button type="button" data-sec="${n}" aria-label="${GUNLER[n]}" aria-pressed="${P.has(n) ? 'true' : 'false'}">${g}</button>`)}</div></div><div id="gunler2" style="display:grid;gap:10px">${gunHtml()}</div>${!C2.length && h`<p class="hata">Gün seçmek için önce çalışan ekle. <a class="yana" href="#/yenicalisan">Çalışan ekle</a></p>`}
<div id="bdk">${secim('Ne kadar sürer?', 'blokDk', [...new Set([30, 45, 60, 70, 75, 90, 105, 120, 150, 180, 240, 300, s.blokDk])].sort((a, b) => a - b).map(n => [n, dkSoz(n)]), s.blokDk)}</div>
<div><div class="bas bol">Yapılacak işler</div><div class="cips" id="isler">${isHtml()}</div></div><div class="iki kirilir">${alan('Aylık ücret (TL)', 'aylik', s.aylik ? para(s.aylik) : '', { mod: 'decimal', en: 12, c: 'rak' })}${secim('Ödeme günü', 'odemeGunu', Array.from({ length: 31 }, (_, n) => [n + 1, `Ayın ${sayiU(n + 1)}`]), s.odemeGunu)}</div>${alan('Kat sayısı', 'kat', s.kat || '', { mod: 'numeric', en: 2, c: 'rak' })}<p class="alt" style="margin-top:-6px">Her işte hangi katın fotoğrafının isteneceği buna göre seçilir.</p>
${!yeni && s.durum === 'acik' && dug('Binayı kapat', 'kapatS', { c: 'bos kisa' })}<div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
    eylem: {
      gun(_, v) { gunOkuForm(v); const se = new Set(v.gunler.map(Number)); for (const n of [...P.keys()]) if (!se.has(n)) P.delete(n); for (const n of se) if (!P.has(n)) P.set(n, { gun: n, saat: ilk.saat, calisanId: ilk.calisanId }); if (P.size < 2) ayri = false; ciz2('gunler2', gunHtml); },
      ayri(_, v) { gunOkuForm(v); ayri = v.ayri; if (!ayri) { const p = [...P.values()].sort((a, b) => a.gun - b.gun)[0]; Object.assign(ilk, { saat: p.saat, calisanId: p.calisanId }); } ciz2('gunler2', gunHtml); },
      async blokEkle() { if (B.length === 1 && !B[0].ad) { const a = await yazSor('İlk bloğun adı', 'A Blok', { etiket: 'Blok adı', en: 30 }); if (!a) return; B[0].ad = a; } const v = await yazSor('Yeni blok', `${'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ'[B.length] || B.length + 1} Blok`, { etiket: 'Blok adı', en: 30 }); if (v) { if (B.some(b => b.ad === v)) throw new Hata('Bu adda bir blok var.'); B.push({ id: '', ad: v }); } ciz2('bloklar', blokHtml); blokDkGoster(); },
      async blok(el) { const n = +el.dataset.id, v = await yazSor('Blok', B[n].ad, { etiket: 'Blok adı', en: 30, sil: B.length > 1 && 'Bu bloğu çıkar' }); if (v === null) B.splice(n, 1); else if (v) { if (B.some((b, x) => x !== n && b.ad === v)) throw new Hata('Bu adda bir blok var.'); B[n].ad = v; } ciz2('bloklar', blokHtml); blokDkGoster(); },
      isSil(el) { I.splice(+el.dataset.id, 1); ciz2('isler', isHtml); },
      async isEkle() { const k = ISLER_HAZIR.filter(x => !I.includes(x)); const v = await pencere(h`<form data-g="tamam"><h2>İş ekle</h2>${k.length > 0 && h`<div class="cips">${k.map(x => h`<button type="button" class="cip" data-e="hazir" data-id="${x}">${x}</button>`)}</div>`}${alan('Ya da kendin yaz', 'v', '', { en: 50, ip: 'Örnek: Posta kutuları silindi' })}${dug('Ekle', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { hazir: el => el.dataset.id, tamam: (_, x) => x.v.trim() || undefined }); if (v && !I.includes(v)) { I.push(v); ciz2('isler', isHtml); } },
      async kaydet(_, v) { gunOkuForm(v); if (P.size && [...P.values()].some(p => !p.calisanId)) throw new Hata(C2.length ? 'Kimin gideceğini seç.' : 'Önce çalışan ekle.'); if (paraOku(v.aylik) < 0) throw new Hata('Aylık ücret eksi olamaz.'); const y = await Z.siteKaydet({ id: yeni ? '' : id, ad: v.ad, bloklar: B, plan: [...P.values()], blokDk: +v.blokDk, isler: I, kat: Math.min(60, +rakam(v.kat) || 0), aylik: paraOku(v.aylik), odemeGunu: +v.odemeGunu }); haber('Kaydedildi'); if (yeni) git(`#/sitebilgi/${y}`); else ciz(); },
      async kapatS() { if (await sor('Bina kapatılsın mı?', 'Bekleyen işleri plandan çıkar. Eski kayıtları ve borcu durur. Sonra yeniden açabilirsin.', 'Binayı kapat', 'kirm')) { await Z.siteDurum(id, 'kapali'); git('#/siteler'); } },
      async ac() { await Z.siteDurum(id, 'acik'); haber('Bina açıldı'); ciz(); }
    }
  };
};
SAYFA.sahip.sitebilgi = async (id, kip) => {
  const s = await Z.site(id), b = s.bilgi, dolu = Object.values(b).some(Boolean);
  if (kip === 'duzenle' || !dolu) return {
    baslik: s.ad, nav: 'siteler', html: h`${ust({ ad: s.ad, alt: 'Bina bilgileri', geri: dolu ? `#/sitebilgi/${id}` : `#/site/${id}` })}<form class="govde dar" data-g="kaydet">${alan('Bina yöneticisinin adı', 'yonetici', b.yonetici)}${alan('Yöneticinin telefonu', 'yoneticiTel', b.yoneticiTel, { tur: 'tel', en: 20 })}${alan('Adres', 'adres', b.adres)}<div class="iki">${alan('Kapı şifresi', 'sifre', b.sifre, { en: 40, ham: 1 })}${alan('Anahtar', 'anahtar', b.anahtar, { ip: 'Kimde?' })}</div>${alan('Malzeme odası', 'oda', b.oda)}${alan('Not', 'not', b.not, { cok: 1, en: 300 })}<div class="dip">${dug('Kaydet', '', { tur: 'submit' })}${!dolu && dugY('Sonra yazarım', `#/site/${id}`, { c: 'bos kisa' })}</div></form>`,
    eylem: { async kaydet(_, v) { await Z.siteBilgi(id, v); haber('Kaydedildi'); git(Object.values(v).some(x => x.trim()) ? `#/sitebilgi/${id}` : `#/site/${id}`); } }
  };
  const bil = (i, a, m, sag) => m && h`<div class="kart sat"><span class="yuv kc">${ic(i, 23)}</span><div><div class="ad">${a}</div><div class="alt">${m}</div></div>${sag && h`<span class="sag">${sag}</span>`}</div>`;
  return {
    baslik: s.ad, nav: 'siteler', html: h`${ust({ ad: s.ad, alt: 'Bina bilgileri', geri: `#/site/${id}`, sag: yuv('kalem', 'Düzenle', `#/sitebilgi/${id}/duzenle`) })}<div class="govde sik dar">${bil('tel', b.yonetici || 'Bina yöneticisi', b.yoneticiTel || 'Telefon yazılmadı', b.yoneticiTel && miniY('Ara', araY(b.yoneticiTel)))}${bil('bina', 'Adres', b.adres, miniY('Harita', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.adres)}`, { dis: 1 }))}${b.sifre && h`<div class="kart sat"><span class="yuv kc">${ic('kilit', 23)}</span><div><div class="ad">Kapı şifresi</div><div class="alt rak gizli">••••</div></div><button class="mini sag" data-e="goster">Göster</button></div>`}${bil('anah', 'Anahtar', b.anahtar)}${bil('oda', 'Malzeme odası', b.oda)}${bil('not', 'Not', b.not)}<div class="kart sat vur" style="margin-top:8px"><div><div class="ad">Çalışan da görsün</div><div class="alt">Yalnız o binaya gideceği gün</div></div>${anahtar('gorsun', s.calisanGorsun, { ad: 'Çalışan da görsün', d: 'gorsun' })}</div></div>`,
    eylem: { goster: gosterici(b), gorsun: (_, v) => Z.siteGorsun(id, v.gorsun) }
  };
};
SAYFA.sahip.kodlar = async id => {
  const s = await Z.site(id);
  return {
    baslik: `${s.ad} kapı kodları`, nav: 'siteler', eylem: { yazdir: () => { print(); } },
    html: h`${ust({ ad: 'Kapı kodları', alt: s.ad, geri: `#/site/${id}` })}<div class="govde dar"><div class="yazdirma">${dug('Yazdır', 'yazdir', { ic: 'yaz' })}<p class="alt b" style="margin-top:10px">Her kâğıdı kendi bloğunun girişine as. Çalışan kodu okutur ya da altındaki sayıyı yazar.</p></div><div class="sayfakod">${s.bloklar.map(b => h`<div class="kagit"><div>${ben.firmaAd}</div><h2>${s.ad}${b.ad && h`<br>${b.ad}`}</h2>${KareKod.svg(KareKod.kapiAdresi(b.kod))}<div class="kod rak">${kodYaz(b.sayi)}</div><div>Gelince bu kodu okut</div></div>`)}</div></div>`
  };
};

/* ---------- alacaklar ---------- */
const borcEt = a => a.kalan <= 0 ? null : a.gec > 0 ? [`${a.gec} gün gecikti`, 'kir'] : a.alinan > 0 ? ['Kısmi ödendi', 'sari'] : a.gec === 0 ? ['Bugün', 'sari'] : [`${gunAy(a.vade)} günü`, 'gri'];
const neParasi = a => a.tur === 'aylik' ? `${ayAdi(a.donem)} ayı` : a.baslik;
SAYFA.sahip.alacak = async () => {
  const v = await Z.alacaklar(), dn = donemi(bugun()), borc = v.liste.filter(a => a.kalan > 0), tam = v.liste.filter(a => a.kalan <= 0);
  const kart = a => { const e = borcEt(a); return h`<div class="kart alk"><a class="sol" href="#/odeme/${a.id}"><div class="sat" style="align-items:flex-start"><div><div class="ad b">${a.siteAd}</div><div class="alt rak">${neParasi(a)}${a.alinan > 0 && `, ${para(a.alinan)} TL aldın`}</div></div><span class="sag ad b rak" >${para(a.kalan)} TL</span></div><div class="sat" style="margin:8px 0 14px">${et(...e)}<span class="alt sag yana" style="font-weight:600">Ayrıntı</span></div></a>${dugY('Para geldi', `#/paraal/${a.id}`, { c: 'kisa', ic: 'ok' })}</div>`; };
  const sec2 = async () => { const r = await pencere(h`<div class="ic2"><h2>Kime hatırlatalım?</h2>${borc.length ? h`<div>${borc.map(a => h`<button class="bag" data-e="s" data-id="${a.id}"><span>${a.siteAd}<span class="alt sol ince">${a.baslik}</span></span><span class="ok2 rak">${para(a.kalan)} TL</span></button>`)}</div>` : h`<p>Kalan alacak yok.</p>`}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { s: el => el.dataset.id }); if (r) git(`#/hatirlat/${r}`); };
  return {
    baslik: 'Alacaklarım', nav: 'alacak', canli: true, eylem: { hat: () => { sec2(); } },
    html: h`${ust({ ad: 'Alacaklarım', alt: borc.length ? `Toplam ${para(v.kalan)} TL, ${new Set(borc.map(a => a.siteId)).size} bina` : 'Kimsenin borcu yok', geri: '#/bugun' })}<div class="govde">${borc.length > 0 && h`<div class="liste" style="gap:14px">${borc.map(kart)}</div>`}${!v.liste.length && bosluk('Bu ay alacak yok. Binalara aylık ücret yazınca burada çıkar.')}
${borc.length > 0 && dug('Borcunu hatırlat', 'hat', { c: 'bos', ic: 'wp' })}<div class="kart cz">${bagY('fatura', 'Ödeme geçmişi', 'Bugüne kadar aldıkların', '#/gecmis')}${bagY('arti', 'Borç ekle', 'Aylık ücret dışında bir şey', '#/borc')}</div>
${tam.length > 0 && h`<div><h2 class="bas bol">${ayAdi(dn)} ayında ödeyenler</h2><div class="kart cz"><div class="cizgili">${tam.map(a => h`<a class="sat satl" href="#/odeme/${a.id}"><span class="yok">${ic('ok', 27)}</span><div><div class="ad">${a.siteAd}</div><div class="alt">${neParasi(a)}</div></div><span class="sag"><span class="ad rak sol">${para(a.tutar)} TL</span><span class="alt yok">Ödendi</span></span></a>`)}</div></div></div>`}
<div class="kart borc"><div class="kk">${ayAdi(dn)} ${dn.slice(0, 4)}</div><div class="cub"><i style="width:${v.toplam ? Math.min(100, v.alinan / v.toplam * 100) : 0}%"></i></div><div class="sat rak"><span>Alınan ${para(v.alinan)}</span><span class="sag">Toplam ${para(v.toplam)}</span></div></div></div>`
  };
};
/* ---------- para geldi: her sayfada tek soru ---------- */
SAYFA.sahip.paraal = async (id, adim = '', x = '') => {
  const a = await Z.alacak(id), t = +x || a.kalan, geri0 = '#/alacak', sayfa = (geri, ic2) => h`${ust({ ad: '', geri })}<div class="govde dar"><div class="tek">${ic2}</div></div>`;
  if (adim === 'oldu') {
    const o = a.odemeler.find(y => y.id === x && !y.geri); if (!o) return SAYFA.sahip.odeme(id);
    return { baslik: 'Yazıldı', nav: 'alacak', html: sayfa('', h`<div class="daire">${ic('ok', 62)}</div><h1 tabindex="-1">${a.siteAd} ödemesi yazıldı</h1><div class="tutar rak">${para(o.tutar)} TL</div>${a.kalan > 0 && h`<p>Kalan borcu ${para(a.kalan)} TL.</p>`}${dugY('Alacaklarıma dön', geri0, { ic: 'ok' })}${dugY('Makbuz yaz', `#/makbuzyaz/makbuz/${a.siteId}/${o.id}`, { c: 'bos', ic: 'yaz' })}${dug('Yanlış oldu, geri al', 'geriAl', { c: 'bos', ic: 'geri' })}`), eylem: { async geriAl() { if (await odemeGeriAl(o)) degistir(`#/paraal/${id}`); } } };
  }
  if (a.iptal || a.kalan <= 0) return SAYFA.sahip.odeme(id);
  if (adim === 'az') return { baslik: 'Ne kadar verdi?', nav: 'alacak', html: sayfa(`#/paraal/${id}`, h`<div class="daire c1">${ic('cuz', 62)}</div><h1 tabindex="-1">${a.siteAd} ne kadar verdi?</h1><form data-g="devam" novalidate style="display:grid;gap:14px"><input class="alan rak" name="tutar" inputmode="decimal" maxlength="12" autocomplete="off" aria-label="Ne kadar verdi, TL" placeholder="0 TL">${dug('Devam', '', { tur: 'submit', ic: 'ileri' })}</form><p>Borcu ${para(a.kalan)} TL.</p>`), hazir: k => k.querySelector('input').focus(), eylem: { devam(_, v) { const n = paraOku(v.tutar); if (!(n > 0)) throw new Hata('Ne kadar verdiğini yaz.'); if (n > a.kalan) throw new Hata(`Borcu ${para(a.kalan)} TL. Daha fazla yazılamaz.`); git(`#/paraal/${id}/nasil/${n}`); } } };
  if (adim === 'nasil') {
    const yaz = async yol => { const once = new Set(a.odemeler.map(o => o.id)); await Z.odemeYaz(id, { tutar: t, yol, gun: bugun() }); const o = (await Z.alacak(id)).odemeler.find(y => !once.has(y.id)); haber(`${para(t)} TL yazıldı`); degistir(`#/paraal/${id}/oldu/${o.id}`); };
    return { baslik: 'Nasıl verdi?', nav: 'alacak', html: sayfa(x && t < a.kalan ? `#/paraal/${id}/az` : `#/paraal/${id}`, h`<div class="daire c1">${ic('el', 62)}</div><h1 tabindex="-1">${para(t)} TL’yi nasıl verdi?</h1>${dug('Elden verdi', 'elden', { ic: 'el' })}${dug('Hesaba yatırdı', 'havale', { ic: 'banka' })}<p>Bugünün tarihiyle yazılır.</p><a class="yazi" href="#/odeme/${id}/elle">Başka gün verdi</a>`), eylem: { elden: () => yaz('elden'), havale: () => yaz('havale') } };
  }
  return { baslik: 'Para geldi', nav: 'alacak', html: sayfa(geri0, h`<div class="daire c1">${ic('bina', 62)}</div><h1 tabindex="-1">${a.siteAd} paranın hepsini verdi mi?</h1><div class="tutar rak">${para(a.kalan)} TL</div>${dugY('Evet, hepsini', `#/paraal/${id}/nasil`, { ic: 'ok' })}${dugY('Daha az verdi', `#/paraal/${id}/az`, { c: 'bos' })}<p>Yanlış basarsan sorun değil, sonradan düzeltebilirsin.</p>`) };
};
SAYFA.sahip.odeme = async (id, kip) => {
  const a = await Z.alacak(id); if (a.iptal) return { baslik: a.siteAd, nav: 'alacak', html: h`${ust({ ad: a.siteAd, alt: a.baslik, geri: `#/kayitlar/${a.siteId}` })}<div class="govde dar"><div class="kart kirk"><div class="bas ykir">Borç geri alındı</div><div>${a.iptal.sebep}</div><div class="alt">${a.iptal.kim}, ${gunTam(anGun(a.iptal.an))}</div></div>${satirlar([['Ne için', a.baslik], ['Tutar', `${para(a.tutar)} TL`], ['Ödeme günü', gunTam(a.vade)]])}</div>` };
  const e = borcEt(a), ACIK = { elden: 'Elden', havale: 'Hesaba' }, elle = kip === 'elle' && a.kalan > 0;
  const yol = (d, i, b, c, v) => h`<button type="button" class="kart sat" data-sec="${d}" aria-pressed="${v ? 'true' : 'false'}"><span class="si kc c1">${ic(i, 29)}</span><div><div class="ad">${b}</div><div class="alt">${c}</div></div><span class="rd"></span></button>`;
  const onceki = a.odemeler.length > 0 && h`<div><div class="bas bol">Aldığın paralar</div><div class="kart cz"><div class="cizgili">${a.odemeler.map(o => h`<div class="sat"><div><a class="ad rak ${o.geri && 'cizik'}" href="#/kayit/${o.id}">${para(o.tutar)} TL</a><div class="alt rak">${ACIK[o.yol]}, ${kucukGun(gunSoz(o.gun))}, kayıt ${noYaz(o.no)}</div></div>${o.geri ? h`<span class="sag alt ykir">Geri alındı</span>` : mini('Geri al', 'geriAl', { id: o.id, c: 'sag' })}</div>`)}</div></div></div>`;
  const bas = h`<div class="orta" style="padding:4px 0 2px">${a.kalan > 0 ? h`<div class="alt b">Kalan borcu</div><div class="buyuk rak">${para(a.kalan)} TL</div><div style="margin-top:8px"><span class="et ${e[1]}">${e[0]}</span></div>` : h`<div class="daire">${ic('ok', 62)}</div><div class="ad bb">${para(a.tutar)} TL ödendi</div>`}</div>`;
  const eylem = {
    async ode(_, v) { const t = paraOku(v.tutar); await Z.odemeYaz(id, { tutar: t, yol: v.yol, gun: v.gun }); haber(`${para(t)} TL yazıldı`); git('#/alacak'); },
    async geriAl(el) { const o = a.odemeler.find(x => x.id === el.dataset.id); if (await odemeGeriAl(o)) ciz(); },
    async borcGeri() { const s = await sebepSor('Borç geri alınsın mı?', `${a.baslik}, ${para(a.tutar)} TL. Kayıt silinmez, binanın kayıtlarında durur.`, ['Yanlış tutar', 'Yanlış bina', 'Gerek kalmadı'], 'Geri al'); if (!s) return; await Z.borcGeriAl(id, s); haber('Geri alındı'); git('#/alacak'); }
  };
  if (elle) return { baslik: a.siteAd, nav: 'alacak', eylem, html: h`${ust({ ad: 'Para geldi', alt: `${a.siteAd}, ${a.baslik}`, geri: `#/odeme/${id}` })}<form class="govde dar" data-g="ode" novalidate><div class="bas">Nasıl verdi?</div><div data-ad="yol" data-tek style="display:grid;gap:12px" role="group" aria-label="Nasıl verdi">${yol('elden', 'el', 'Elden', 'Parayı aldım', true)}${yol('havale', 'banka', 'Hesaba yatırdı', 'Hesabıma geldi')}</div>${alan('Ne kadar? (TL)', 'tutar', para(a.kalan), { mod: 'decimal', en: 12, c: 'rak' })}<p class="alt" style="margin-top:-6px">Bir kısmını verdiyse o kadarını yaz.</p>${alan('Hangi gün verdi?', 'gun', bugun(), { tur: 'date', max: bugun() })}<div class="dip">${dug('Kaydet', '', { c: 'yes', ic: 'ok', tur: 'submit' })}</div></form>` };
  return {
    baslik: a.siteAd, nav: 'alacak', eylem,
    html: h`${ust({ ad: a.siteAd, alt: a.baslik, geri: '#/alacak' })}<div class="govde dar">${bas}${a.kalan > 0 ? h`${dugY('Para geldi', `#/paraal/${id}`, { ic: 'ok' })}${dugY('Borcunu hatırlat', `#/hatirlat/${id}`, { c: 'bos kisa', ic: 'wp' })}${dugY('Başka gün verdi', `#/odeme/${id}/elle`, { c: 'bos kisa', ic: 'takvim' })}` : ''}${onceki}${a.gecmis?.length > 0 && h`<div><div class="bas">Borç değişti</div>${a.gecmis.map(x => h`<div class="alt rak">${gunTam(anGun(x.an))} gününe kadar ${para(x.tutar)} TL, ödeme günü ${gunAy(x.vade)}</div>`)}</div>`}${a.tur === 'elle' && !a.alinan && dug('Bu borcu geri al', 'borcGeri', { c: 'bos kisa', ic: 'geri' })}${a.kalan <= 0 && h`<div class="dip">${dugY('Alacaklarıma dön', '#/alacak', { c: 'kisa' })}</div>`}</div>`
  };
};
SAYFA.sahip.hatirlat = async id => {
  const a = await Z.alacak(id), metin = `Merhaba, ${a.siteAd} ${a.baslik} için ${para(a.kalan)} TL ödemeniz ${a.gec > 0 ? `${gunAy(a.vade)} gününden beri bekliyor` : a.gec === 0 ? 'bugün' : `${gunAy(a.vade)} günü`}.${a.iban ? `\nIBAN: ${a.iban}` : ''}\n${a.unvan}`;
  return {
    baslik: 'Borcunu hatırlat', nav: 'alacak',
    html: h`${ust({ ad: 'Borcunu hatırlat', alt: a.siteAd, geri: '#/alacak' })}<div class="govde dar">${alan('Mesaj', 'metin', metin, { cok: 1, en: 1000 })}${!a.iban && h`<p class="alt">IBAN yazılmadı. <a class="yana" style="font-weight:600" href="#/profil">Firma bilgilerine yaz</a></p>`}<p class="alt b">Mesajı sen gönderirsin. Uygulama kendisi göndermez.</p><div class="dip">${dug('WhatsApp’ta aç', 'wp', { c: 'yes', ic: 'wp' })}${dug('Kopyala', 'kopya', { c: 'bos kisa', ic: 'kopya' })}</div></div>`,
    hazir: k => { const m = k.querySelector('textarea'); m.style.height = `${m.scrollHeight + 6}px`; },
    eylem: { kopya: (_, v) => { kopyala(v.metin); }, wp: (_, v) => { const l = document.createElement('a'); l.href = wpY(a.yoneticiTel, v.metin); l.target = '_blank'; l.rel = 'noopener noreferrer'; l.click(); } }
  };
};
SAYFA.sahip.borc = async () => {
  const S = (await Z.siteler()).filter(s => s.durum === 'acik'), bas = ust({ ad: 'Borç ekle', alt: 'Aylık ücret kendiliğinden yazılır, bu ondan ayrıdır', geri: '#/alacak' });
  if (!S.length) return { baslik: 'Borç ekle', nav: 'alacak', html: h`${bas}<div class="govde dar">${bosluk('Önce bina ekle.', dugY('Bina ekle', '#/site/yeni', { c: 'kisa' }))}</div>` };
  return { baslik: 'Borç ekle', nav: 'alacak', html: h`${bas}<form class="govde dar" data-g="ekle">${secim('Kim', 'site', S.map(s => [s.id, s.ad]), '')}${alan('Ne için', 'ne', '', { en: 60, ip: 'Örnek: Malzeme' })}<div class="iki">${alan('Tutar (TL)', 'tutar', '', { mod: 'decimal', en: 12, c: 'rak' })}${gunSec('Ödeme günü', 'vade', bugun(), 90)}</div><div class="dip">${dug('Ekle', '', { ic: 'arti', tur: 'submit' })}</div></form>`, eylem: { async ekle(_, v) { await Z.borcEkle({ siteId: v.site, ad: v.ne, tutar: paraOku(v.tutar), vade: v.vade }); haber('Eklendi'); git('#/alacak'); } } };
};

/* ---------- gelemiyor (ekip sayfaları ekip.js'te) ---------- */
SAYFA.sahip.gelemiyor = async (id, son0) => {
  const B = bugun(), son = /^\d{4}-\d\d-\d\d$/.test(son0 || '') && son0 >= B ? son0 : B, v = await Z.gelemiyorOner(id, son), yarin = gunEkle(B, 1), sec = son === B ? 'b' : son === yarin && son0 ? 'y' : 't', tek = [...new Set(v.isler.map(i => i.onerKim).filter(Boolean))];
  const adi = x => v.aday.find(a => a.id === x)?.ad || ''; const dugme = k => k.length === 1 && adi(k[0]) ? `İşleri ${adaEk(adi(k[0]))} ver` : k.length || !v.isler.every(i => i.ekipte) ? 'İşleri ver' : 'Kaydet';
  return {
    baslik: `${v.ad} gelemiyor`, nav: 'ekip',
    html: h`${ust({ ad: `${v.ad} gelemiyor`, alt: 'Çalışan değiştir', geri: '#/ekip' })}<form class="govde dar" data-g="ver"><div class="bas">Ne kadar?</div>${cipler('sure', [['b', 'Bugün'], ['y', 'Yarın da'], ['t', 'Tarih seç']], sec, { tek: 1, d: 'sure', ad: 'Ne kadar' })}${sec === 't' && gunSec('Hangi güne kadar (o gün de yok)', 'son', son, 45, { bas: 1, d: 'tarih' })}
${v.neden && h`<div class="kart sarik"><div class="bas ysari">Kendisi haber verdi</div><div>${v.neden}</div></div>`}${!v.isler.length ? bosluk('Bu günlerde bekleyen işi yok.') : !v.aday.length && v.isler.some(i => !i.ekipte) ? bosluk('İşi verecek başka çalışan yok.', dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa', ic: 'arti' })) : h`<div class="bas">Kalan ${v.isler.length} işi</div>${v.isler.map((i, n) => h`<div class="kart"><div class="sat"><div><div class="ad">${i.ad}</div><div class="alt rak">${i.tarih !== B ? `${gunKisa(i.tarih)}, ` : ''}${saatY(i.saat)}${i.ekipte ? `, ${i.calisanAd}, ${i.ekipte} kişi gidiyor` : ''}</div></div><span class="sag yana">${ic('degis', 26)}</span></div><div class="${!i.ekipte && 'iki'}" style="margin-top:10px">${secim(i.ekipte ? 'Yerine kim gelsin?' : 'Kim', `kim${n}`, v.aday.filter(x => !i.ekip?.includes(x.id)).map(x => [x.id, x.ad]), i.onerKim, { bos: i.ekipte ? 'Kimse gelmesin' : i.onerKim ? '' : 'Seç', d: 'kim' })}${!i.ekipte && saatSec('Saat', `saat${n}`, i.onerSaat)}</div></div>`)}<p class="alt">Boş saatlere göre önerildi, değiştirebilirsin.</p>`}
<div class="dip">${v.isler.length && (v.aday.length || v.isler.every(i => i.ekipte)) ? h`<button class="dug" type="submit">${ic('ok', 25)}<span id="verAd">${dugme(tek)}</span></button>` : dug('Gelmiyor olarak işaretle', '', { c: 'kisa', tur: 'submit' })}</div></form>`,
    eylem: {
      sure(_, x) { degistir(`#/gelemiyor/${id}${x.sure === 'b' ? '' : x.sure === 'y' ? `/${yarin}` : `/${gunEkle(B, 2)}`}`); }, tarih(_, x) { degistir(`#/gelemiyor/${id}/${x.son}`); },
      kim(_, x) { document.getElementById('verAd').textContent = dugme([...new Set(v.isler.map((_2, n) => x[`kim${n}`]).filter(Boolean))]); },
      async ver(_, x) { const l = v.aday.length || v.isler.every(i => i.ekipte) ? v.isler.map((i, n) => ({ isId: i.id, calisanId: x[`kim${n}`] || '', saat: x[`saat${n}`] || i.saat, ...(i.ekipte ? { yerine: id } : {}) })) : []; if (l.some(y => !y.calisanId && !y.yerine)) throw new Hata('Her iş için çalışan seç.'); if (l.length) await Z.isVer(l); await Z.yokYaz(id, son); const vs = l.filter(y => y.calisanId).length; haber(vs ? `${vs} iş verildi` : 'İşaretlendi'); git('#/ekip'); }
    }
  };
};

/* ---------- eksikler, bildirimler, profil, menü, yardım ---------- */
SAYFA.sahip.eksikler = async () => {
  const E = await Z.eksikler(), b = E.filter(e => e.durum === 'bekliyor'), g = E.filter(e => e.durum !== 'bekliyor');
  return { baslik: 'Eksik malzemeler', nav: 'eksikler', canli: true, eylem: eksikEylem(E), html: h`${ust({ ad: 'Eksik malzemeler', alt: b.length ? `${b.length} istek bekliyor` : 'Bekleyen istek yok', geri: '#/menu' })}<div class="govde dar">${E.length ? h`${b.length > 0 && h`<div class="kart cz"><div class="cizgili">${b.map(eksikSat)}</div></div>`}${g.length > 0 && h`<div class="bas">Gönderilenler</div><div class="kart cz"><div class="cizgili">${g.slice(0, 20).map(eksikSat)}</div></div>`}<p class="alt b">Malzemeyi gönderince “Gönderdim”e bas. Çalışan kendi sayfasında görür.</p>` : bosluk('Çalışanlar eksik bildirince burada görünür.')}</div>` };
};
const BILD = { geciken: ['uyari', 'kir'], biten: ['ok', 'ok'], eksik: ['kutu', 'sari'], odeme: ['para', 'sari'], aksam: ['ay', 'mavi'], saat: ['saat', 'sari'], gelemiyor: ['ekip', 'kir'] };
SAYFA.sahip.bildirim = async () => {
  const v = await Z.bildirimler(); setTimeout(() => Veri.sahip.bildirimGoruldu().catch(() => { }), 1200);
  return {
    baslik: 'Bildirimler', nav: 'bildirim', eylem: { ayar: async el => { await Z.bildirimAyar(el.dataset.an, el.getAttribute('aria-checked') === 'true'); } },
    html: h`${ust({ ad: 'Bildirimler', geri: '#/bugun' })}<div class="govde dar">${v.liste.length ? h`<div class="cizgili">${v.liste.map(b => h`<a class="sat" style="padding:9px 0" href="${b.yol || '#/bildirim'}"><span class="si kc ${BILD[b.tur]?.[1]}">${ic(BILD[b.tur]?.[0] || 'zil', 28)}</span><div><div class="ad" style="${b.goruldu ? 'font-weight:500' : ''}">${b.baslik}</div><div class="alt rak">${b.alt}</div></div><span class="sag alt rak">${anGun(b.an) === bugun() ? anSaat(b.an) : gunSoz(anGun(b.an))}</span></a>`)}</div>` : bosluk('Henüz bildirim yok.')}<div><div class="bas" style="margin:8px 0 2px">Hangileri gelsin?</div>${[['geciken', 'Geciken iş'], ['biten', 'Biten iş'], ['eksik', 'Eksik malzeme'], ['odeme', 'Ödeme günü'], ['aksam', 'Akşam özeti']].map(([k, a]) => h`<div class="bag" style="padding:9px 2px;min-height:52px">${a}${anahtar(k, v.ayar[k], { ad: a, d: 'ayar' })}</div>`)}</div><p class="alt b">Bildirimler uygulama açıkken bu listede görünür.</p></div>`
  };
};
const ibanBak = s => { s = s.toUpperCase().replace(/\s/g, ''); if (!s) return ['', true]; if (!/^TR\d{24}$/.test(s)) throw new Hata('IBAN “TR” ve 24 rakamdan oluşur.'); let m = 0; for (const c of (s.slice(4) + '2927' + s.slice(2, 4))) m = (m * 10 + +c) % 97; return [s.match(/.{1,4}/g).join(' '), m === 1 || /^TR0+$/.test(s)]; };
SAYFA.sahip.profil = async () => {
  const f = await Z.profil(); let logo = f.logo; const yaz = () => h`<span class="yuv" style="width:80px;height:80px;font-size:32px">${logo ? fotoIc({ veri: logo }) : basHarf(f.unvan)}</span><div class="minis">${mini(logo ? 'Logoyu değiştir' : 'Logo ekle', 'logo')}${logo && mini('Kaldır', 'logoSil')}</div>`;
  return {
    baslik: 'Firma bilgilerim', nav: 'profil',
    html: h`${ust({ ad: 'Firma bilgilerim', alt: 'Bilgileri kendin yazarsın', geri: '#/menu' })}<form class="govde dar" data-g="kaydet"><div class="sat" id="logo">${yaz()}</div>${alan('Firma unvanı', 'unvan', f.unvan)}${alan('Telefon', 'telefon', f.telefon, { tur: 'tel', en: 20 })}<p class="alt" style="margin-top:-6px">Çalışanlar “Ofisi ara”ya basınca bu numara aranır.</p><div class="iki">${alan('Vergi dairesi', 'vergiDairesi', f.vergiDairesi, { en: 60 })}${alan('Vergi no', 'vergiNo', f.vergiNo, { mod: 'numeric', en: 14, c: 'rak' })}</div>${alan('IBAN', 'iban', f.iban, { en: 40, c: 'rak', ham: 1 })}<p class="alt" style="margin-top:-6px">IBAN, binalara yazdığın hatırlatma mesajında görünür. <a class="yana" style="font-weight:600" href="#/ibanlar">IBAN geçmişi</a></p><div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
    eylem: {
      async logo() { const d = await Kamera.dosyaSec(false); if (!d) return; logo = await Kamera.dosyadan(d, 256, 'image/png'); document.getElementById('logo').innerHTML = yaz().s; }, logoSil() { logo = ''; document.getElementById('logo').innerHTML = yaz().s; },
      async kaydet(_, v) { const [iban, iyi] = ibanBak(v.iban); if (!iyi && !await sor('IBAN hatalı görünüyor', 'Rakamlardan biri yanlış olabilir. Yanlış IBAN’a para gider. Yine de kaydedilsin mi?', 'Yine de kaydet')) return; await Z.profilKaydet({ ...v, iban, logo }); haber('Kaydedildi'); ciz(); }
    }
  };
};
SAYFA.sahip.menu = async () => {
  const s = await Z.sayilar(), sat = ([y, i, a, b, n]) => h`<a class="bag" href="#/${y}"><span class="si kc ${sat.c}">${ic(i, 28)}</span><span>${a}<span class="alt sol ince">${b}</span></span>${n > 0 && h`<span class="et kir">${n}</span>`}<span class="ok2">${ic('ileri', 24)}</span></a>`;
  const bol = (c, ad, l) => { sat.c = c; return h`<div><h2 class="bas bol">${ad}</h2><div class="kart cz">${l.map(sat)}</div></div>`; };
  return {
    baslik: 'Diğer işler', nav: 'menu', html: h`${ust({ ad: 'Diğer işler', alt: ben.firmaAd, geri: '#/bugun' })}<div class="govde dar">${bol('c1', 'İş', [['siteler', 'bina', 'Binalarım', 'Bina ekle, günlerini seç'], ['plan', 'takvim', 'Haftalık plan', 'Kim, ne zaman, nerede'], ['eksikler', 'kutu', 'Eksik malzemeler', 'Çalışanların istedikleri', s.eksik], ['sureler', 'saat', 'Bina süreleri', 'Hangi bina ne kadar sürüyor']])}${bol('c2', 'Para', [['makbuzlar', 'yaz', 'Makbuz ve fatura', 'Yaz, yazdır, gönder'], ['gecmis', 'fatura', 'Ödeme geçmişi', 'Bugüne kadar aldıkların'], ['rapor', 'not', 'Aylık rapor', 'Bina yöneticisine gönder']])}${bol('c3', 'Firmam', [['bildirim', 'zil', 'Bildirimler', 'Olan biteni gör', s.bildirim], ['profil', 'kalem', 'Firma bilgilerim', 'Ad, telefon, IBAN'], ['uyelik', 'kart', 'Üyeliğim', 'Paketin ve ödemelerin'], ['ayarlar', 'ayar', 'Ayarlar', 'Şifre, çıkış']])}</div>`
  };
};
SAYFA.sahip.destek = async () => {
  const M = await Z.destekim();
  return {
    baslik: 'Bize yaz', nav: '', canli: true,
    html: h`${ust({ ad: 'Bize yaz', alt: 'Sorunu yaz, cevabı burada gör', geri: '#/yardim' })}<form class="govde dar" data-g="yolla">${M.length ? M.map(m => h`<div class="balon ${m.kim === 'firma' && 'ben'}">${m.metin}<div class="alt rak">${m.kim === 'firma' ? '' : 'Yönetim, '}${anSoz(m.an)}</div></div>`) : bosluk('Henüz soru yazmadın.')}<div class="dip">${alan('Sorun', 'metin', '', { cok: 1, en: 1000 })}${dug('Gönder', '', { ic: 'yolla', tur: 'submit' })}</div></form>`,
    eylem: { async yolla(_, v) { await Z.destekYaz(v.metin); haber('Yazıldı. Cevap burada görünür.'); ciz(); } }
  };
};
