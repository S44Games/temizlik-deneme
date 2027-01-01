'use strict';
/* ŞİRKET SAHİBİ: çalışanlar, davet, ekipler, günün sırası, sahipsiz işler, süreler */
const davetAdres = j => location.href.split('#')[0].split('?')[0].replace(/index\.html$/, location.protocol === 'file:' ? 'index.html' : '') + '#davet=' + j;
const davetPenceresi = (r, tel) => {
  const adres = davetAdres(r.davet), metin = `Merhaba ${r.ad}, ${ben.firmaAd} seni ekibine ekledi${r.ekipAd ? ` (${r.ekipAd})` : ''}. Başlamak için dokun:\n${adres}`;
  return pencere(h`<div class="ic2"><h2>${adinEk(r.ad)} daveti hazır</h2><div class="orta" id="davetQr">${KareKod.svg(adres, 168)}</div><p class="alt orta">Yan yanaysanız telefonuyla okutsun. Uzaktaysa bağlantıyı yolla.</p><a class="dug kisa yes" href="${wpY(tel || '', metin)}" target="_blank" rel="noopener noreferrer">${ic('wp', 22)}WhatsApp’ta aç</a>${dug('Kopyala', 'kopya', { c: 'bos kisa', ic: 'kopya' })}<p class="alt">Bir kez çalışır, 3 gün geçerlidir. Yanlış kişiye giderse çalışanın sayfasından iptal edersin.</p><div class="kart vur"><div class="alt b">Deneme sürümünde bağlantı yalnız bu telefonda açılır.</div><div style="margin-top:8px">${mini('Çalışan olarak dene', 'dene')}</div></div>${dug('Tamam', 'kapat', { c: 'bos kisa' })}</div>`, { kopya: () => { kopyala(metin); }, dene: () => 'dene' }).then(s => { if (s === 'dene') { git(`#/davet/${r.davet}`); return true; } return false; });
};
const UCRET = [['aylik', 'Aylık'], ['gunluk', 'Günlük'], ['saatlik', 'Saatlik']];
const ucretAlan = (u = { tur: 'aylik', tutar: 0 }) => h`<div><div class="etk">Ücreti</div>${cipler('utur', UCRET, u.tur, { tek: 1, ad: 'Ücret türü' })}</div>${alan('Ne kadar? (TL)', 'ututar', u.tutar ? para(u.tutar) : '', { mod: 'decimal', en: 12, c: 'rak', ip: 'Boş bırakabilirsin' })}`;

SAYFA.sahip.ekip = async () => {
  const E = await Z.ekip(), T = await Z.ekipler(), bos = (await Z.sahipsiz()).liste.length, acik = E.filter(k => k.durum === 'acik'), kap = E.filter(k => k.durum !== 'acik');
  const kart = k => {
    const [a, b, c, st] = k.yok ? [k.yok.son === bugun() ? 'Bugün gelmiyor' : `${gunAy(k.yok.son)} gününe kadar yok`, 'Gelmiyor', 'gri'] : k.simdi ? [k.simdi.ad, 'Şu an işte', 'mavi'] : k.sirada ? [`Sıradaki: ${k.sirada.kisa} ${saatY(k.sirada.saat)}`, ...(k.sirada.gecDk >= 0 ? [gecSoz(k.sirada), 'gc', gecRenk(k.sirada.gecDk)] : ['Bekliyor', 'gri'])] : k.bugunSayi ? ['Bugünkü işleri bitti', 'Bitti', 'ok'] : ['Bugün işi yok', 'Boş', 'gri'];
    return h`<div class="kart"><a class="sat" href="#/calisan/${k.id}">${avatar(k.ad)}<div><div class="ad b">${k.ad}</div><div class="alt rak">${k.ilk ? 'Daha katılmadı' : a}${k.ekipAd && `, ${k.ekipAd}`}</div></div>${et(b, c, st)}</a>${k.yok?.neden && h`<div class="alt b" style="margin-top:8px">Haber verdi: ${k.yok.neden}</div>`}<div class="minis" style="margin-top:12px">${k.telefon && miniY('Ara', araY(k.telefon), { ic: 'tel', c: 'dolu' })}${k.yok ? mini('Geldi', 'geldi', { id: k.id }) : miniY('Gelemiyor', `#/gelemiyor/${k.id}`)}</div></div>`;
  };
  const ekipK = e => h`<div class="kart"><a class="sat" href="#/ekipduzen/${e.id}"><div><div class="ad b">${e.ad}</div><div class="alt">Ekip başı ${e.basiAd}</div></div>${e.simdi ? et(e.simdi.kisa, 'mavi') : e.sirada ? et(`Sıradaki ${saatY(e.sirada.saat)}`, 'gri') : et(e.bugun ? 'Bitti' : 'Bugün boş', e.bugun ? 'ok' : 'gri')}</a><div class="sat" style="margin-top:12px"><span class="avlar">${e.uyeler.map(u => avatar(u.ad, u.yok ? 'soluk' : ''))}</span><div class="alt">${e.uyeler.map(u => u.ad).join(', ')}</div></div><div class="minis" style="margin-top:12px">${miniY('Günün sırası', `#/sira/${e.id}`, { ic: 'takvim' })}${miniY('Düzenle', `#/ekipduzen/${e.id}`)}</div></div>`;
  return {
    baslik: 'Çalışanlarım', nav: 'ekip', canli: true, eylem: { geldi: async el => { await Z.yokYaz(el.dataset.id, null); haber('Yeniden işte'); ciz(true); } },
    html: h`${ust({ ad: 'Çalışanlarım', alt: `${acik.length} çalışan${T.length ? `, ${T.length} ekip` : ''}`, geri: '#/bugun', sag: yuv('arti', 'Çalışan ekle', '#/yenicalisan') })}<div class="govde">${bos > 0 && uyariSat('ekip', `${bos} iş sahipsiz`, 'Ayrılan çalışandan kaldı', '#/sahipsiz', 'Ver')}${E.length ? h`${acik.length > 0 && h`<div class="sat"><h2 class="bas">Ekipler</h2>${miniY('Yeni ekip', '#/ekipduzen/yeni', { ic: 'arti', c: 'sag' })}</div>${T.length ? h`<div class="liste" style="gap:12px">${T.map(ekipK)}</div>` : h`<p class="alt b">Aynı binaya birlikte gidenleri ekip yap, planı bir kez ver.</p>`}<h2 class="bas" style="margin-top:4px">Çalışanlar</h2>`}<div class="liste" style="gap:12px">${acik.map(kart)}</div>${acik.length > 0 && h`<div class="bas" style="margin-top:4px">Bu hafta</div><div class="kart" style="padding:3px 6px;max-width:640px"><table><thead><tr><th>Çalışan</th><th>Biten</th><th>Planlanan</th></tr></thead><tbody>${acik.map(k => h`<tr><td><b>${k.ad}</b></td><td>${k.biten}</td><td>${k.planlanan}</td></tr>`)}</tbody></table></div>${dugY('Bina süreleri', '#/sureler', { c: 'bos kisa', ic: 'saat' })}`}${kap.length > 0 && h`<div class="bas">İşten ayrılanlar</div><div class="liste">${kap.map(k => h`<a class="kart sat soluk" href="#/calisan/${k.id}">${avatar(k.ad)}<div><div class="ad">${k.ad}</div>${k.ayrilis && h`<div class="alt rak">${gunTam(k.ayrilis)}</div>`}</div>${et('Ayrıldı', 'gri')}</a>`)}</div>`}` : bosluk('Henüz çalışan yok.', dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa', ic: 'arti' }))}</div>`
  };
};
SAYFA.sahip.yenicalisan = async () => {
  const T = await Z.ekipler();
  return {
    baslik: 'Yeni çalışan', nav: 'ekip',
    html: h`${ust({ ad: 'Yeni çalışan', geri: '#/ekip' })}<form class="govde dar" data-g="ekle">${alan('Adı', 'ad', '', { en: 40 })}${alan('Telefonu', 'tel', '', { tur: 'tel', en: 20, ip: '0500 000 00 00' })}${T.length > 0 && h`<div><div class="etk">Ekibi</div>${cipler('ekip', [...T.map(e => [e.id, e.ad]), ['', 'Ekipsiz']], '', { tek: 1, ad: 'Ekibi' })}</div>`}${ucretAlan()}<div class="kart vur sat"><span class="yana">${ic('kilit', 26)}</span><div class="alt b">Ücreti ve para bilgisini yalnız sen görürsün. Kimlik numarası istenmez.</div></div><div class="dip">${dug('Daveti hazırla', '', { ic: 'yolla', tur: 'submit' })}</div></form>`,
    eylem: { async ekle(_, v) { const r = await Z.calisanEkle({ ad: v.ad, telefon: v.tel, ekipId: v.ekip || '', ucret: { tur: v.utur, tutar: paraOku(v.ututar) } }); if (!await davetPenceresi(r, v.tel)) git('#/ekip'); } }
  };
};
SAYFA.sahip.calisan = async id => {
  const k = await Z.calisan(id), ac = k.durum === 'acik', p = haftaBasi(bugun()), T = ac ? await Z.ekipler() : [], yenile = async soru => { if (!await sor('Yeni davet verilsin mi?', soru, 'Yeni davet')) return; const r = await Z.calisanDavet(id); if (!await davetPenceresi(r, k.telefon)) ciz(); };
  return {
    baslik: k.ad, nav: 'ekip',
    html: h`${ust({ ad: k.ad, alt: [k.ekipAd && `${k.ekipAd}${k.basi ? ', ekip başı' : ''}`, k.telefon].filter(Boolean).join(', ') || 'Çalışan', geri: '#/ekip', sag: ara(k.telefon, k.ad) })}<div class="govde dar">${!ac && h`<div class="kart sarik"><div class="bas ysari">İşten ayrıldı${k.ayrilis && `, ${gunTam(k.ayrilis)}`}</div><div>Uygulamaya giremez. Eski kayıtları durur.</div></div>`}${k.ilk && ac && h`<div class="kart mavik"><div class="ad">Daha katılmadı</div><div class="alt rak">${k.davet ? k.davet.gecti ? 'Davetinin süresi doldu.' : `Daveti ${gunAy(anGun(k.davet.bitis))} ${anSaat(k.davet.bitis)} saatine kadar geçerli.` : 'Geçerli daveti yok.'}</div><div class="minis" style="margin-top:9px">${k.davet && !k.davet.gecti ? h`${mini('Daveti göster', 'goster', { ic: 'qr' })}${mini('İptal et', 'iptal')}` : mini('Yeni davet ver', 'yeni', { ic: 'yolla' })}</div></div>`}<div><div class="bas">Bu haftaki işleri</div><div class="cizgili">${k.isler.length ? k.isler.map(i => { const [a, c] = isDurum(i); return h`<a class="sat" href="#/is/${i.id}"><div><div class="ad">${i.ad}</div><div class="alt rak">${gunKisa(i.tarih)}, ${saatY(i.saat)}</div></div>${et(a, c)}</a>`; }) : h`<p class="alt b">${haftaYaz(p, 6)} arasında işi yok.</p>`}</div></div>
<div>${bagY('saat', 'Aylık özeti', 'Gün, iş ve saat', `#/calisanay/${id}`)}${ac && h`${!k.ekipId && bagY('takvim', 'Günün sırası', 'Hangi binaya ne zaman', `#/sira/${id}`)}<a class="bag" href="#/gelemiyor/${id}">${ic('degis', 25)}Gelemiyor<span class="ok2">${ic('ileri')}</span></a><button class="bag" data-e="ekip">${ic('ekip', 25)}<span>Ekibi<span class="alt sol" style="font-weight:400">${k.ekipAd || 'Ekipsiz'}</span></span><span class="ok2">${ic('ileri')}</span></button>`}<button class="bag" data-e="duzen">${ic('kalem', 25)}<span>Bilgileri ve ücreti<span class="alt sol rak" style="font-weight:400">${k.ucret.tutar ? `${UCRET.find(u => u[0] === k.ucret.tur)[1]} ${para(k.ucret.tutar)} TL` : 'Ücret yazılmadı'}</span></span><span class="ok2">${ic('ileri')}</span></button>${ac && !k.ilk && h`<button class="bag" data-e="telefon">${ic('tel', 25)}Yeni telefona geçti<span class="ok2">${ic('ileri')}</span></button>`}${ac ? h`<a class="bag ykir" href="#/ayril/${id}">${ic('cikis', 25)}İşten ayrıldı<span class="ok2">${ic('ileri')}</span></a>` : h`<button class="bag" data-e="don">${ic('ok', 25)}Geri geldi, yeniden aç</button>`}</div></div>`,
    eylem: {
      goster: async () => { await davetPenceresi({ ad: k.ad, ekipAd: k.ekipAd, davet: k.davet.id }, k.telefon); }, async iptal() { if (await sor('Davet iptal edilsin mi?', 'Bağlantı artık çalışmaz. Sonra yenisini verebilirsin.', 'İptal et', 'kirm')) { await Z.davetIptal(k.davet.id); haber('Davet iptal edildi'); ciz(); } },
      yeni: () => yenile('Bağlantı bir kez çalışır, 3 gün geçerlidir.'), telefon: () => yenile(`${adinEk(k.ad)} eski telefonundaki girişi hemen kapanır. Yeni telefonda bu davetle girer, kayıtları aynen durur.`),
      async duzen() { const r = await pencere(h`<form data-g="tamam"><h2>${k.ad}</h2>${alan('Adı', 'ad', k.ad, { en: 40 })}${alan('Telefonu', 'tel', k.telefon, { tur: 'tel', en: 20 })}${ucretAlan(k.ucret)}<p class="alt">Ücreti yalnız sen görürsün.</p>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: async (_, v) => { await Z.calisanYaz(id, { ad: v.ad, telefon: v.tel, ucret: { tur: v.utur, tutar: paraOku(v.ututar) } }); return true; } }); if (r) ciz(); },
      async ekip() {
        if (!T.length) { git('#/ekipduzen/yeni'); return; }
        const r = await pencere(h`<form data-g="tamam"><h2>Hangi ekipte?</h2>${cipler('e', [...T.map(e => [e.id, e.ad]), ['', 'Ekipsiz']], k.ekipId, { tek: 1, ad: 'Ekip' })}<p class="alt">Bekleyen ekip işleri de buna göre değişir.</p>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: (_, v) => ({ e: v.e }) }); if (!r || r.e === k.ekipId) return;
        const e = T.find(x => x.id === (r.e || k.ekipId)), uy = e.uyeler.map(u => u.id); if (r.e) await Z.ekipKaydet({ id: e.id, ad: e.ad, basi: e.basi, uyeler: [...uy, id] }); else { const kal = uy.filter(x => x !== id); if (!kal.length) throw new Hata(`${adinEk(e.ad)} tek üyesi. Ekibi kapatabilirsin.`); await Z.ekipKaydet({ id: e.id, ad: e.ad, basi: e.basi === id ? kal[0] : e.basi, uyeler: kal }); } haber('Kaydedildi'); ciz();
      },
      async don() { await Z.calisanDurum(id, 'acik'); const r = await Z.calisanDavet(id); haber('Yeniden açıldı'); if (!await davetPenceresi(r, k.telefon)) ciz(); }
    }
  };
};

/* ---------- işten ayrılma ve sahipsiz işler ---------- */
SAYFA.sahip.ayril = async id => {
  const v = await Z.ayrilBilgi(id);
  return {
    baslik: 'İşten ayrıldı mı?', nav: 'ekip',
    html: h`${ust({ ad: v.ad, alt: v.ekipAd || 'Çalışan', geri: `#/calisan/${id}` })}<div class="govde dar"><h2 class="ad bb">İşten ayrıldı mı?</h2><div class="kart cz"><div class="cizgili">${bilgiSat('kilit', 'Girişi hemen kapanır', 'Telefonundan hiçbir şey göremez')}${bilgiSat('not', 'Eski kayıtları kalır', 'İşleri, saatleri, fotoğrafları silinmez')}${v.isSayi > 0 ? bilgiSat('takvim', `${v.isSayi} işi boşa çıkar`, 'Sonraki adımda başkasına verirsin') : bilgiSat('takvim', 'Boşa çıkan işi yok', v.ekipAd ? v.ekipKalan ? `${v.ekipAd} ${v.ekipKalan} kişiyle sürer` : `${v.ekipAd} kapanır, işleri sahipsiz kalır` : 'Bekleyen işi bulunmuyor')}</div></div>${v.sifreler.length > 0 && h`<div class="kart sarik sat"><span class="ysari">${ic('anah', 28)}</span><div><div class="bas ysari">Kapı şifrelerini değiştir</div><div>${v.ad} şunları biliyor: ${v.sifreler.join(', ')}</div></div></div>`}<p class="alt b">Geri gelirse aynı kişiyi yeniden açarsın.</p><div class="dip">${dug('İşten ayrıldı', 'ayril', { c: 'kirm' })}${dugY('Vazgeç', `#/calisan/${id}`, { c: 'bos kisa' })}</div></div>`,
    eylem: { async ayril() { if (v.durum !== 'acik') throw new Hata('Zaten ayrılmış.'); await Z.calisanDurum(id, 'kapali'); haber(`${adinEk(v.ad)} girişi kapatıldı`); git((await Z.sahipsiz()).liste.length ? '#/sahipsiz' : '#/ekip'); } }
  };
};
SAYFA.sahip.sahipsiz = async () => {
  const v = await Z.sahipsiz(), L = v.liste, kisi = [...new Set(L.map(l => l.eskiAd).filter(Boolean))], durum = a => a.cakisma ? `${a.cakisma} işle çakışıyor` : 'O saatlerde boş';
  const aday = (ad, sec) => h`<div data-ad="${ad}" data-tek style="display:grid;gap:9px" role="group" aria-label="Kime">${v.aday.map(a => h`<button type="button" class="kart sat" data-sec="${a.id}" aria-pressed="${a.id === sec ? 'true' : 'false'}">${avatar(a.ad)}<div><div class="ad">${a.ad}</div><div class="alt ${a.cakisma ? 'ysari' : 'yok'}">${durum(a)}</div></div><span class="rd"></span></button>`)}</div>`;
  const ver = async (idler, kim) => { await Z.sahiplen(idler, kim); haber(`İş ${adaEk(v.aday.find(a => a.id === kim).ad)} verildi`); ciz(); };
  return {
    baslik: 'Sahipsiz işler', nav: 'ekip',
    html: h`${ust({ ad: 'Sahipsiz işler', alt: L.length ? `${kisi.length === 1 ? `${kisi[0]} bıraktı, ` : ''}${L.length} iş` : '', geri: '#/ekip' })}<div class="govde dar">${!L.length ? bosluk('Bütün işlerin sahibi var.', dugY('Çalışanlarıma dön', '#/ekip', { c: 'kisa' })) : h`<div class="kart cz"><div class="cizgili">${L.map(l => h`<div class="sat"><div><div class="ad">${l.ad}</div><div class="alt rak">${l.tarih ? gunUzun(l.tarih) : `Her ${GUNLER[l.gun].toLocaleLowerCase('tr')}`}, ${saatY(l.saat)}</div></div>${v.aday.length > 0 && mini('Birini ver', 'bir', { id: l.id, c: 'sag' })}</div>`)}</div></div>${v.aday.length ? h`<h2 class="bas">Hepsini kime verelim?</h2>${aday('kim', v.aday[0].id)}<div class="dip">${dug('Hepsini ver', 'hepsi', { ic: 'ok' })}</div>` : bosluk('İşi verecek başka çalışan yok.', dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa', ic: 'arti' }))}`}</div>`,
    eylem: {
      async hepsi(_, x) { const a = v.aday.find(y => y.id === x.kim); if (a?.cakisma && !await sor('Yine de verilsin mi?', `${a.ad} bu işlerin ${a.cakisma} tanesinde o saatte başka yerde.`, 'Evet, ver')) return; await ver(L.map(l => l.id), x.kim); },
      async bir(el) { const l = L.find(y => y.id === el.dataset.id), r = await pencere(h`<div class="ic2"><h2>${l.ad}</h2>${aday('kim2', v.aday[0].id)}${dug('Ver', 'ver', { c: 'kisa' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { ver: (_, x) => x.kim2 }); if (r) await ver([l.id], r); }
    }
  };
};

/* ---------- ekip kurma ve günün sırası ---------- */
SAYFA.sahip.ekipduzen = async id => {
  const yeni = id === 'yeni', T = await Z.ekipler(), e = yeni ? { ad: '', basi: '', uyeler: [] } : T.find(x => x.id === id), C2 = await Z.calisanlar(); if (!e) throw new Hata('Ekip bulunamadı.');
  const secili = new Set(e.uyeler.map(u => u.id)); let basi = e.basi; const ekipAd = x => T.find(t => t.id !== id && t.uyeler.some(u => u.id === x))?.ad;
  const basHtml = () => { const l = C2.filter(x => secili.has(x.id)); if (!l.some(x => x.id === basi)) basi = l[0]?.id || ''; return l.length ? cipler('basi', l.map(x => [x.id, x.ad]), basi, { tek: 1, d: 'bas', ad: 'Ekip başı' }) : h`<p class="alt b">Önce ekipte olanları seç.</p>`; };
  return {
    baslik: yeni ? 'Yeni ekip' : e.ad, nav: 'ekip',
    html: h`${ust({ ad: yeni ? 'Yeni ekip' : e.ad, geri: '#/ekip' })}${C2.length ? h`<form class="govde dar" data-g="kaydet">${alan('Ekibin adı', 'ad', yeni ? `${'ABCDEFGHIJ'.split('').find(x => !T.some(t => t.ad === `${x} Ekibi`)) || T.length + 1} Ekibi` : e.ad, { en: 30 })}<div><div class="bas bol">Kimler var?</div>${cipler('uye', C2.map(x => [x.id, x.ad + (ekipAd(x.id) ? ` (${ekipAd(x.id)})` : '')]), [...secili], { d: 'uye', ad: 'Ekiptekiler' })}</div><div><div class="bas bol">Ekip başı kim?</div><div id="basi">${basHtml()}</div></div><p class="alt b">Ekip başı iş dağıtır ve işi bitirir. Başka ekipten seçtiğin kişi bu ekibe geçer.</p>${!yeni && dug('Ekibi kapat', 'kapatE', { c: 'bos kisa' })}<div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>` : h`<div class="govde dar">${bosluk('Önce çalışan ekle.', dugY('Çalışan ekle', '#/yenicalisan', { c: 'kisa', ic: 'arti' }))}</div>`}`,
    eylem: {
      uye(_, v) { secili.clear(); v.uye.forEach(x => secili.add(x)); document.getElementById('basi').innerHTML = cev(basHtml()); }, bas(_, v) { basi = v.basi; },
      async kaydet(_, v) { const r = await Z.ekipKaydet({ id: yeni ? '' : id, ad: v.ad, basi, uyeler: v.uye }); haber('Kaydedildi'); git(yeni ? `#/sira/${r}` : '#/ekip'); },
      async kapatE() { if (await sor('Ekip kapatılsın mı?', `Bekleyen işleri ekip başına (${e.basiAd}) kalır. Eski kayıtlar durur.`, 'Ekibi kapat', 'kirm')) { await Z.ekipKapat(id); haber('Ekip kapatıldı'); git('#/ekip'); } }
    }
  };
};
const YOLLAR = [0, 5, 10, 15, 20, 25, 30, 40, 45, 60, 70, 90, 120, 180];
SAYFA.sahip.sira = async (kim, gun0) => {
  const gun = /^[0-6]$/.test(gun0 || '') ? +gun0 : haftaGun(bugun()), v = await Z.sira(kim, gun); let son = 0, degisti2 = false;
  const L = v.liste.map((x, n) => { const b = dkOku(x.saat), yol = n ? Math.max(0, b - son) : 0; son = b + x.dk; return { ...x, yol }; }), BOS = v.bos.slice(); let bas = L[0]?.saat || '08:00';
  const hesap = () => { let t = dkOku(bas); return L.map((x, n) => { if (n) t += x.yol; const s = t; t += x.dk; return { ...x, b: s, s: t }; }); };
  const dn = (ad, e, n, a, don) => h`<button type="button" class="yuv kc" data-e="${e}" data-id="${n}" aria-label="${a}"><span style="display:grid;transform:rotate(${don}deg)">${ic(ad, 20)}</span></button>`;
  const govde = () => h`${L.length ? hesap().map((x, n) => h`${n > 0 && h`<div class="yolsat">${secim('', `yol${n}`, [...new Set([...YOLLAR, x.yol])].sort((a, b) => a - b).map(d => [d, d ? `Yol ve ara ${dkSoz(d)}` : 'Yol ve ara yok']), x.yol, { d: 'yol', ad: 'Yol ve ara' })}</div>`}<div class="kart"><div class="sat"><span class="yuv kc">${n + 1}</span><div><div class="ad">${x.ad}</div><div class="alt rak">${saatY(dkYaz(x.b))} – ${saatY(dkYaz(x.s))}, ${dkSoz(x.dk)}</div></div></div><div class="minis" style="margin-top:9px;justify-content:flex-end">${n > 0 && dn('geri', 'yukari', n, `${x.ad} öne al`, 90)}${n < L.length - 1 && dn('geri', 'asagi', n, `${x.ad} sona al`, -90)}${dn('carpi', 'cikar', n, `${x.ad} çıkar`, 0)}</div></div>`) : bosluk(`${GUNLER[gun]} günü için bina yok.`)}${BOS.length > 0 && dug('Bina ekle', 'ekle', { c: 'bos kisa', ic: 'arti' })}`;
  const yenile = () => { degisti2 = true; document.getElementById('sira').innerHTML = cev(govde()); };
  return {
    baslik: `${v.ad} sırası`, nav: 'ekip',
    html: h`${ust({ ad: v.ad, alt: `${GUNLER[gun]} planı`, geri: kim.startsWith('grup-') ? '#/ekip' : `#/calisan/${kim}` })}<div class="govde dar"><div class="gunler" data-ad="gun" data-tek data-d="gun" role="group" aria-label="Gün">${GUNK.map((g, n) => h`<button type="button" data-sec="${n}" aria-pressed="${n === gun ? 'true' : 'false'}" aria-label="${GUNLER[n]}, ${v.gunler[n]} bina">${g}</button>`)}</div>${saatSec('İlk binada kaçta olsunlar?', 'bas', bas, { d: 'bas' })}<div id="sira" style="display:grid;gap:10px">${govde()}</div><p class="alt b">Saatleri uygulama hesaplar. Plan her ${GUNLER[gun].toLocaleLowerCase('tr')} kendiliğinden tekrar eder.</p><div class="dip">${dug(kim.startsWith('grup-') ? 'Ekibe gönder' : 'Kaydet', 'kaydet', { ic: 'yolla' })}</div></div>`,
    eylem: {
      async gun(_, x) { if (degisti2 && !await sor('Kaydetmeden geçilsin mi?', `${GUNLER[gun]} için yaptığın değişiklik kaybolur.`, 'Kaydetmeden geç')) { ciz(); return; } degistir(`#/sira/${kim}/${x.gun}`); },
      bas(_, x) { bas = x.bas; yenile(); }, yol(el) { const s = el.matches('select') ? el : el.querySelector('select'); L[+s.name.slice(3)].yol = +s.value; yenile(); },
      yukari(el) { const n = +el.dataset.id; [L[n - 1], L[n]] = [L[n], L[n - 1]]; if (n === 1 && !L[1].yol) L[1].yol = L[0].yol || 20; yenile(); }, asagi(el) { const n = +el.dataset.id; [L[n + 1], L[n]] = [L[n], L[n + 1]]; if (!n && !L[1].yol) L[1].yol = L[0].yol || 20; yenile(); },
      cikar(el) { const [x] = L.splice(+el.dataset.id, 1); BOS.push(x); yenile(); },
      async ekle() { const r = await pencere(h`<div class="ic2"><h2>Hangi bina?</h2><p class="alt">${GUNLER[gun]} günü kimsenin gitmediği binalar.</p><div>${BOS.map(x => h`<button class="bag" data-e="s" data-id="${x.siteId}"><span>${x.ad}</span><span class="ok2 rak">${dkSoz(x.dk)}</span></button>`)}</div>${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { s: el => el.dataset.id }); if (!r) return; const n = BOS.findIndex(x => x.siteId === r); L.push({ ...BOS[n], yol: L.length ? 20 : 0 }); BOS.splice(n, 1); yenile(); },
      async kaydet() { const H = hesap(); if (H.some(x => x.b > 1425 || x.s > 1439)) throw new Hata('Son bina gece yarısını geçiyor. Birini başka güne al.'); await Z.siraKaydet(kim, gun, H.map((x, n) => ({ siteId: x.siteId, saat: dkYaz(x.b), yol: n ? x.yol : 0 }))); haber('Plan kaydedildi'); degisti2 = false; ciz(); }
    }
  };
};

/* ---------- süreyi düzeltme, çalışanın ayı, bina süreleri ---------- */
const saatIki = t => anSaat(t).replace('.', ':');
SAYFA.sahip.duzelt = async id => {
  const m = await Z.mesai(id), an = (s, sonra) => { const d = gunOku(m.tarih), [a, b] = s.split(':').map(Number); d.setHours(a, b, 0, 0); let t = d.getTime(); if (sonra && t <= sonra) { d.setDate(d.getDate() + 1); t = d.getTime(); } return t; };
  const on = new Map(); for (const x of m.arkadas) { const k = saatIki(x.cikis), e = on.get(k); on.set(k, e ? e.replace(/ çıktı$/, ` ve ${x.ad} çıktı`) : `${anSaat(x.cikis)}, ${x.ad} çıktı`); } if (m.plan) on.set(saatIki(m.plan), on.get(saatIki(m.plan)) || `${anSaat(m.plan)}, plana göre`); const ilk = m.cikis && m.cikis - m.giris < 18 * 36e5 ? saatIki(m.cikis) : [...on.keys()][0] || '';
  const oku2 = v => { if (!/^\d\d:\d\d$/.test(v.giris) || !/^\d\d:\d\d$/.test(v.cikis)) return null; const g = v.giris === saatIki(m.giris) ? m.giris : an(v.giris), c = m.cikis && v.cikis === saatIki(m.cikis) && g === m.giris ? m.cikis : an(v.cikis, g); return { g, c }; };
  const goster = () => { const r = oku2(topla(kok)); document.getElementById('sure').textContent = r ? sureYaz(r.c - r.g) : 'Saati yaz'; };
  return {
    baslik: 'Süreyi düzelt', nav: 'ekip',
    html: h`${ust({ ad: 'Süreyi düzelt', alt: `${m.ad}, ${gunUzun(m.tarih)}`, geri: `#/is/${m.isId}` })}<form class="govde dar" data-g="kaydet" novalidate>${satirlar([['Yer', m.is], ['Girişi', `${anSaat(m.giris)}, ${m.elle ? `${m.elle} yazdı` : 'kodu okuttu'}`], ['Çıkışı', m.cikis ? anSaat(m.cikis) : 'Yazılmadı']])}<div class="iki">${alan('Girişi', 'giris', saatIki(m.giris), { tur: 'time' })}${alan('Çıkışı', 'cikis', ilk, { tur: 'time' })}</div>${on.size > 0 && h`<div><div class="etk">Hazır saatler</div>${cipler('on', [...on], ilk, { tek: 1, d: 'on', ad: 'Hazır saatler' })}</div>`}<div><div class="etk">Neden</div>${cipler('hazir', ['Kodu okutmayı unuttu', 'Çıkışı yazılmadı', 'Telefonu kapandı'].map(x => [x, x]), m.cikis ? '' : 'Çıkışı yazılmadı', { tek: 1, ad: 'Neden' })}</div>${alan('Ya da nedenini yaz', 'neden', '', { en: 120 })}<div class="kart sat vur"><span class="alt b">Çalıştığı süre</span><span class="sag ad b rak" id="sure"></span></div>${m.duzeltme.length > 0 && gecmisListe(m.duzeltme.map(x => ({ an: x.an, kim: x.kim, ne: `${anSaat(x.girisE)} – ${x.cikisE ? anSaat(x.cikisE) : 'çıkış yok'} idi`, sebep: x.neden })))}<p class="alt b">Kimin, ne zaman düzelttiği yazılı kalır. ${m.ad} de kendi sayfasında görür.</p><div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
    hazir: k => { goster(); k.querySelectorAll('input[type=time]').forEach(x => x.addEventListener('input', goster)); },
    eylem: { on(_, v) { if (v.on) { kok.querySelector('[name=cikis]').value = v.on; goster(); } }, async kaydet(_, v) { const r = oku2(v); if (!r) throw new Hata('Giriş ve çıkış saatini yaz.'); await Z.sureDuzelt(id, { giris: r.g, cikis: r.c, neden: v.neden.trim() || v.hazir }); haber('Kaydedildi'); git(`#/is/${m.isId}`); } }
  };
};
SAYFA.sahip.calisanay = async (id, ay0) => {
  const ay = /^\d{4}-\d\d$/.test(ay0 || '') && ay0 <= donemi(bugun()) ? ay0 : donemi(bugun()), a = await Z.calisanAy(id, ay), u = a.ucret, tur = UCRET.find(x => x[0] === u.tur)[1];
  const ver = () => ({ baslik: `${a.ad} aylık özeti`, alt: ayYil(ay), kolon: ['Hafta', 'Gün', 'İş', 'Saat'], satir: a.haftalar.map(x => [`${+x.bas.slice(8)} – ${gunAy(x.son)}`, String(x.gun), String(x.is), saatSoz(x.ms)]), son: `${a.gun} gün, ${a.is} iş, ${saatSoz(a.ms)}. Gelmediği gün: ${a.yok}. Elle düzeltilen: ${a.duzeltme.length}.` });
  return {
    baslik: `${a.ad} ayı`, nav: 'ekip', canli: true,
    html: h`${ust({ ad: a.ad, alt: 'Aylık özeti', geri: `#/calisan/${id}`, sag: DISA })}<div class="govde dar">${ayGecis(ay, x => `#/calisanay/${id}/${x}`)}${ayGovde(a)}${u.tutar > 0 && h`<div class="kart"><div class="sat"><div><div class="ad">Ücreti</div><div class="alt rak">${tur} ${para(u.tutar)} TL${u.tur === 'gunluk' ? `, ${a.gun} gün` : u.tur === 'saatlik' ? `, ${saatSoz(a.ms)}` : ''}</div></div><span class="sag ad b rak">${para(a.hak)} TL</span></div><p class="alt" style="margin:6px 0 9px">Yalnız sen görürsün. Kesinti, mesai ve vergi katılmadı.</p>${a.hak > 0 && miniY('Maaşı gider yaz', `#/giderekle/gider/${id}/${a.hak}`, { ic: 'para' })}</div>`}<div class="dip">${dug(`${adaEk(a.ad)} gönder`, 'gonder', { c: 'bos kisa', ic: 'wp' })}</div></div>`,
    eylem: { ...disaEylem(ver), gonder() { const l = document.createElement('a'); l.href = wpY(a.telefon, `Merhaba ${a.ad}, ${ayYil(ay)} özetin: ${a.gun} gün geldin, ${a.is} iş bitti, ${saatSoz(a.ms)} çalıştın.${a.duzeltme.length ? ` ${a.duzeltme.length} saat elle düzeltildi.` : ''} Yanlış varsa yaz.`); l.target = '_blank'; l.rel = 'noopener noreferrer'; l.click(); } }
  };
};
SAYFA.sahip.sureler = async () => {
  const L = await Z.sureler();
  return {
    baslik: 'Bina süreleri', nav: 'sureler', canli: true,
    html: h`${ust({ ad: 'Bina süreleri', alt: 'Son 8 gidişin ortalaması', geri: '#/menu' })}<div class="govde">${L.length ? h`<div class="liste">${L.map(s => h`<div class="kart"><div class="sat"><div class="ad">${s.ad}</div>${!s.sayi ? et('Kayıt yok', 'gri') : s.oneri ? et('Uzun sürüyor', 'sari') : et('Uygun', 'ok')}</div><div class="alt b rak" style="margin-top:3px">Plan ${dkSoz(s.plan)}${s.sayi ? `, ortalama ${dkSoz(s.ort)}` : ''}${s.blok > 1 ? ', blok başına' : ''}</div>${s.sayi > 0 && h`<div class="cub" style="margin-top:9px"><i style="width:${Math.min(100, s.ort / Math.max(s.plan, s.ort) * 100)}%;${s.oneri ? 'background:var(--sari)' : ''}"></i></div>`}${s.emek > s.ort + 4 && h`<div class="alt rak" style="margin-top:7px">Ekibin toplam emeği ${dkSoz(s.emek)}</div>`}${s.oneri > 0 && h`<div style="margin-top:11px"><div class="ad">Planını ${dkSoz(s.oneri)} yapalım mı?</div><div class="minis" style="margin-top:8px">${mini(`${dkSoz(s.oneri)} yap`, 'uzat', { id: s.id, c: 'dolu' })}</div></div>`}</div>`)}</div><p class="alt b">Uygulama süreyi girişten çıkışa sayar ve öğrenir. Kararı sen verirsin. Toplam emek, ekipteki herkesin süresinin toplamıdır.</p>` : bosluk('Bina ekleyince burada çıkar.')}</div>`,
    eylem: { async uzat(el) { const s = L.find(x => x.id === el.dataset.id); if (!await sor(`${s.ad} planı ${dkSoz(s.oneri)} olsun mu?`, s.blok > 1 ? 'Blokların başlama saatleri buna göre kayar.' : 'Sonraki binaların saatini “Günün sırası”ndan ayarlarsın.', 'Evet')) return; await Z.sureUzat(s.id, s.oneri); haber('Kaydedildi'); ciz(); } }
  };
};
