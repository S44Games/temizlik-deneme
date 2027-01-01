'use strict';
/* PARA: gelir gider, makbuz ve fatura yazma, aylık bina raporu. Hiçbir kayıt silinmez. */
const GIDER_TUR = ['Malzeme', 'Maaş', 'Muhasebe', 'Vergi', 'Sigorta', 'Yakıt', 'Yol', 'Yemek', 'Kira', 'Telefon ve internet'], GELIR_TUR = ['Malzeme satışı', 'Eski makine satışı', 'Destek ya da iade'];
const TUR_IC = { Malzeme: 'kutu', Maaş: 'ekip', Muhasebe: 'not', Vergi: 'fatura', Sigorta: 'kilit', Yakıt: 'degis', Yol: 'degis', Kira: 'bina', 'Uygulama üyeliği': 'kart', 'Temizlik geliri': 'para' };
const eksiPara = (n, yon) => `${yon === 'gider' ? '− ' : ''}${para(n)} TL`;

/* ---------- gelir gider ---------- */
const HS = { firma: '', s: 'hep', kac: 20 };
SAYFA.sahip.hesap = async (p0, kisim = '') => {
  if (HS.firma !== ben.id) Object.assign(HS, { firma: ben.id, s: 'hep', kac: 20 });
  const v = await Z.gelirGider(p0), yil = v.p.length === 4, B = bugun(), simdi = yil ? B.slice(0, 4) : donemi(B), ad = yil ? v.p : ayYil(v.p), ek = n => yil ? String(+v.p + n) : donemEkle(v.p, n), ilk = yil ? v.ilk.slice(0, 4) : v.ilk, once = v.p > ilk, sonra = v.p < simdi, yol = `#/hesap/${v.p}`;
  const turler = (l, top, yon) => h`<div class="kart cz"><div class="cizgili">${l.map(x => h`<div><div class="sat"><span class="yuv kc">${ic(TUR_IC[x.tur] || 'not', 21)}</span><div><div class="ad">${x.tur}</div><div class="alt">${x.sayi} kayıt</div></div><span class="sag ad rak">${eksiPara(x.tutar, yon)}</span></div><div class="cub" style="height:6px;margin-top:8px"><i style="width:${top ? x.tutar / top * 100 : 0}%;${yon === 'gider' ? 'background:var(--kir)' : ''}"></i></div></div>`)}</div></div>`;
  const yon = { gelen: 'gelir', giden: 'gider' }[kisim] || '', suz = () => v.liste.filter(x => yon ? x.yon === yon : HS.s === 'hep' || x.yon === HS.s);
  const hareket = () => { const l = suz(), n = l.slice(0, HS.kac); return l.length ? h`<div class="cizgili">${n.map(x => h`<a class="sat satl" href="${x.yol}"><div><div class="ad">${x.ad}</div><div class="alt rak">${gunYil(x.gun)}${x.alt && `, ${x.alt}`}</div></div><span class="sag ad rak ${x.yon === 'gelir' ? 'yok' : 'ykir'}">${eksiPara(x.tutar, x.yon)}</span></a>`)}</div>${l.length > n.length && dug('Daha fazla', 'eski', { c: 'bos kisa' })}` : bosluk('Kayıt yok.'); };
  const yenile = () => { document.getElementById('hareket').innerHTML = cev(hareket()); };
  const ver = () => ({ baslik: 'Gelir gider', alt: ad, kolon: ['Gün', 'Gelir mi gider mi', 'Tür', 'Ad', 'Açıklama', 'Gelir (TL)', 'Gider (TL)'], satir: v.liste.slice().reverse().map(x => [gg(x.gun), x.yon === 'gelir' ? 'Gelir' : 'Gider', x.tur, x.ad, x.alt, x.yon === 'gelir' ? x.tutar : 0, x.yon === 'gider' ? x.tutar : 0]), son: `Gelen ${para(v.gelen)} TL, giden ${para(v.giden)} TL, kalan ${para(v.kalan)} TL. Vergi hesabı değildir.` });
  const eylem = { ...disaEylem(ver), suz(_, x) { HS.s = x.suz || 'hep'; HS.kac = 20; yenile(); }, eski() { HS.kac += 30; yenile(); } };
  if (yon) {
    const gl = kisim === 'gelen', T = gl ? v.gelirTur : v.giderTur, top = gl ? v.gelen : v.giden;
    return {
      baslik: gl ? 'Gelen para' : 'Giden para', nav: 'hesap', canli: true, eylem,
      html: h`${ust({ ad: gl ? 'Gelen para' : 'Giden para', alt: `${ad}, ${para(top)} TL`, geri: yol })}<div class="govde dar">${T.length ? h`${T.length > 1 && h`<div><h2 class="bas bol">${gl ? 'Nereden geldi?' : 'Nereye gitti?'}</h2>${turler(T, top, yon)}</div>`}<div><h2 class="bas">Hepsi</h2><div id="hareket">${hareket()}</div></div>` : bosluk(gl ? 'Bu sürede gelen para yok.' : 'Bu sürede harcama yazılmadı.', dugY(gl ? 'Gelir ekle' : 'Gider ekle', `#/giderekle/${yon}`, { c: 'kisa', ic: 'arti' }))}</div>`
    };
  }
  if (kisim === 'geri') return {
    baslik: 'Geri alınanlar', nav: 'hesap', canli: true, html: h`${ust({ ad: 'Geri alınanlar', alt: `${ad}, toplamda sayılmaz`, geri: yol })}<div class="govde dar">${v.geriler.length ? h`<div class="cizgili">${v.geriler.map(g => h`<a class="sat satl" href="#/gider/${g.id}"><div><div class="ad">${g.tur}</div><div class="alt rak">${gunYil(g.gun)}, ${g.geri.sebep}</div></div><span class="sag"><span class="ad rak cizik">${para(g.tutar)} TL</span><span class="alt sol ykir">Geri alındı</span></span></a>`)}</div>` : bosluk('Geri alınan kayıt yok.')}</div>`
  };
  const ok = (y, a, i) => y ? h`<a class="gok" href="${y}" aria-label="${a}">${ic(i, 28)}</a>` : h`<span class="gok soluk" aria-hidden="true">${ic(i, 28)}</span>`;
  const buyuk = (i, a, t, c, y) => h`<a class="kart sat pkart" href="${y}"><span class="${c}">${ic(i, 32)}</span><div><div class="alt">${a}</div><div class="bt rak ${c}">${para(t)} TL</div></div><span class="sag alt">${ic('ileri', 24)}</span></a>`;
  return {
    baslik: 'Gelir gider', nav: 'hesap', canli: true, eylem,
    html: h`${ust({ ad: 'Gelir gider', geri: '#/bugun', sag: h`<div class="ustsag bilde">${DISA}</div>` })}<div class="govde"><div class="ikisut"><div class="govdeic"><div class="kart sat ayk">${ok(once && `#/hesap/${ek(-1)}`, yil ? 'Önceki yıl' : 'Önceki ay', 'geri')}<div class="ad b">${ad}</div>${ok(sonra && `#/hesap/${ek(1)}`, yil ? 'Sonraki yıl' : 'Sonraki ay', 'ileri')}</div>
${buyuk('asagi', 'Gelen', v.gelen, 'yok', `${yol}/gelen`)}${buyuk('yukari', 'Giden', v.giden, 'ykir', `${yol}/giden`)}<div class="kart kalank"><div>${v.kalan < 0 ? 'Eksiye düştü' : 'Kalan'}</div><div class="buyuk rak" id="kalan">${para(v.kalan)} TL</div></div>
<div class="iki">${dugY('Gider ekle', '#/giderekle/gider', { c: 'bos kisa', ic: 'arti' })}${dugY('Gelir ekle', '#/giderekle/gelir', { c: 'bos kisa', ic: 'arti' })}</div>
${v.aylar.length > 0 && h`<div class="kart" style="padding:3px 2px"><table class="dartab"><thead><tr><th>Ay</th><th class="sagyaz">Gelen</th><th class="sagyaz">Giden</th><th class="sagyaz">Kalan</th></tr></thead><tbody>${v.aylar.slice().reverse().map(x => h`<tr><td><a class="yana bas" href="#/hesap/${x.dn}">${ayAdi(x.dn)}</a></td><td class="rak sagyaz">${para(x.gelen)}</td><td class="rak sagyaz">${para(x.giden)}</td><td class="rak bas sagyaz ${x.gelen < x.giden && 'ykir'}">${para(x.gelen - x.giden)}</td></tr>`)}</tbody></table></div>`}
<div class="kart cz">${v.bekleyen > 0 && bagY('cuz', 'Henüz ödenmeyen', `${para(v.bekleyen)} TL, kalana katılmadı`, '#/alacak')}${yil ? bagY('takvim', 'Ay ay bak', '', `#/hesap/${v.p === B.slice(0, 4) ? donemi(B) : `${v.p}-12`}`) : bagY('takvim', 'Bütün yıla bak', v.p.slice(0, 4), `#/hesap/${v.p.slice(0, 4)}`)}${v.geriler.length > 0 && bagY('geri', 'Geri alınanlar', `${v.geriler.length} kayıt`, `${yol}/geri`)}<button type="button" class="bag telde" data-e="disa">${ic('indir', 26)}<span>Listeyi al</span><span class="ok2">${ic('ileri')}</span></button></div><p class="alt b">Vergi hesabı değildir, firmanın kendi takibidir.</p></div>
<div class="bilde"><h2 class="bas bol">Hareketler</h2>${cipler('suz', [['hep', 'Hepsi'], ['gelir', 'Gelen'], ['gider', 'Giden']], HS.s, { tek: 1, d: 'suz', ad: 'Hangi hareketler' })}<div id="hareket" style="margin-top:6px">${hareket()}</div></div></div></div>`
  };
};
SAYFA.sahip.giderekle = async (yon0, calisan0 = '', tutar0 = '') => {
  const gelir = yon0 === 'gelir', T = await Z.giderTurleri(), tur = [...new Set([...(gelir ? GELIR_TUR : GIDER_TUR), ...(gelir ? T.gelir : T.gider)])], S = await Z.siteler(), C2 = gelir ? [] : await Z.calisanlar(); let belge = null;
  const kutu = () => belge ? h`<div class="foto belge">${belge.startsWith('data:application/pdf') ? h`${ic('not', 40)}<span>PDF seçildi</span>` : fotoIc({ veri: belge })}</div><button type="button" class="mini" data-e="dosya" style="justify-self:start">Değiştir</button>` : h`<button type="button" class="fotocek" style="height:78px" data-e="dosya">${ic('cam', 26)}<span>${gelir ? 'Belgenin' : 'Fişin'} fotoğrafını ekle</span></button>`;
  return {
    baslik: gelir ? 'Gelir ekle' : 'Gider ekle', nav: 'hesap',
    html: h`${ust({ ad: gelir ? 'Gelir ekle' : 'Gider ekle', alt: gelir ? 'Apartman ödemeleri kendiliğinden gelir, bu ondan ayrıdır' : 'Firmanın her türlü harcaması', geri: '#/hesap' })}<form class="govde dar" data-g="ekle" novalidate><div><div class="bas bol">${gelir ? 'Neyin parası?' : 'Ne için?'}</div>${cipler('tur', tur.map(x => [x, x]), calisan0 ? 'Maaş' : '', { tek: 1, yaz: gelir ? 'Neyin parası?' : 'Ne için?', d: 'tur', ad: 'Tür' })}</div><div class="iki kirilir">${alan('Tutar (TL)', 'tutar', +tutar0 > 0 ? para(+tutar0) : '', { mod: 'decimal', en: 12, c: 'rak' })}${alan('Gün', 'gun', bugun(), { tur: 'date', max: bugun() })}</div>${C2.length > 0 && h`<div id="kimin" ${!calisan0 && ham('hidden')}>${secim('Kimin maaşı?', 'calisan', C2.map(x => [x.id, x.ad]), calisan0, { bos: 'Bütün çalışanlar' })}</div>`}${S.length > 0 && secim('Hangi bina?', 'site', S.map(x => [x.id, x.ad]), '', { bos: 'Hepsi, firmanın kendisi' })}${alan('Not', 'not', '', { en: 200, ip: gelir ? '' : 'Örnek: Deterjan, çöp poşeti' })}<div id="dosya" style="display:grid;gap:8px">${kutu()}</div><div class="kart sat"><div><div class="ad">Her ay tekrar et</div><div class="alt">${gelir ? 'Her ay aynı gün kendiliğinden yazılır' : 'Maaş, kira, muhasebe gibi sabit giderler için'}</div></div>${anahtar('tekrar', false, { ad: 'Her ay tekrar et' })}</div><p class="alt b">Yanlış yazılan kayıt silinmez, geri alınır.</p><div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
    eylem: {
      tur(_, v) { const k = document.getElementById('kimin'); if (k) k.hidden = v.tur !== 'Maaş'; }, async dosya() { const d = await belgeAl(); if (d) { belge = d; document.getElementById('dosya').innerHTML = cev(kutu()); } },
      async ekle(_, v) { await Z.giderEkle({ yon: gelir ? 'gelir' : 'gider', tur: v.tur, tutar: paraOku(v.tutar), gun: v.gun, siteId: v.site || '', calisanId: v.tur === 'Maaş' ? v.calisan || '' : '', not: v.not, belge, tekrar: v.tekrar }); haber(`${para(paraOku(v.tutar))} TL yazıldı`); git(`#/hesap/${donemi(v.gun)}`); }
    }
  };
};
SAYFA.sahip.gider = async id => {
  const g = await Z.gider(id), gelir = g.yon === 'gelir';
  return {
    baslik: g.tur, nav: 'hesap',
    html: h`${ust({ ad: g.tur, alt: gelir ? 'Gelir kaydı' : 'Gider kaydı', geri: `#/hesap/${donemi(g.gun)}` })}<div class="govde dar">${g.geri && h`<div class="kart kirk"><div class="bas ykir">Geri alındı</div><div>${g.geri.sebep}</div><div class="alt">Bu para toplamda sayılmaz.</div></div>`}${satirlar([['Tutar', `${para(g.tutar)} TL`], ['Gün', gunTam(g.gun)], g.calisanAd && ['Kim', g.calisanAd], ['Bina', g.siteAd || 'Firmanın kendisi'], g.not && ['Not', g.not], ['Kaydeden', g.kim]])}${g.belge && h`<div class="tekbelge">${belgeKutu(g.belge)}</div>`}${g.tekrarKok && !g.geri && h`<div class="kart sat vur"><span class="yana">${ic('takvim', 26)}</span><div><div class="ad">Her ay yazılıyor</div><div class="alt">Ayın ${+g.gun.slice(8)}. günü</div></div>${mini('Durdur', 'dur', { c: 'sag' })}</div>`}${gecmisListe(g.gecmis)}${!g.geri && h`<div class="dip">${dug('Geri al', 'geri', { c: 'bos kisa', ic: 'geri' })}</div>`}</div>`,
    eylem: {
      belge: () => { belgeAc(g.belge); }, async dur() { if (await sor('Her ay yazılması dursun mu?', 'Yazılmış olanlar kalır, yenisi eklenmez.', 'Durdur')) { await Z.giderTekrarDur(g.tekrarKok); haber('Durduruldu'); ciz(); } },
      async geri() { const s = await sebepSor('Kayıt geri alınsın mı?', `${para(g.tutar)} TL toplamdan düşer. Kayıt silinmez, “Geri alındı” diye durur.${g.tekrar ? ' Her ay tekrarı da durur.' : ''}`, ['Yanlış tutar', 'Yanlış tür', 'İki kez yazıldı'], 'Geri al'); if (!s) return; await Z.giderGeriAl(id, s); haber('Geri alındı'); ciz(); }
    }
  };
};

/* ---------- makbuz ve fatura yazma ---------- */
const MK = { makbuz: 'Makbuz', fatura: 'Fatura' }, mkAlt = { makbuz: 'Vergisiz, bilgi için', fatura: 'Vergili' };
const MS = { firma: '', s: 'hep' };
SAYFA.sahip.makbuzlar = async () => {
  if (MS.firma !== ben.id) Object.assign(MS, { firma: ben.id, s: 'hep' });
  const L = await Z.makbuzlar(), suz = () => L.filter(x => MS.s === 'hep' || x.tur === MS.s), gecer = l => l.filter(x => !x.iptal);
  const govde = () => { const l = suz(), g = gecer(l); return l.length ? h`<div class="kart sat vur"><div><div class="alt b">Toplam</div><div class="alt">${g.length} kâğıt</div></div><span class="sag ad bb rak">${para(topl2(g))} TL</span></div><div class="cizgili">${l.map(x => h`<a class="sat satl" href="#/makbuz/${x.id}"><div><div class="ad">${x.kime}</div><div class="alt rak">${MK[x.tur]} ${x.no}, ${gunYil(x.gun)}</div></div><span class="sag"><span class="ad rak ${x.iptal && 'cizik'}">${para(x.toplam)} TL</span><span class="alt sol ${x.iptal ? 'ykir' : x.tur === 'fatura' ? 'yana' : ''}">${x.iptal ? 'İptal' : x.tur === 'fatura' ? `KDV %${x.oran}` : 'Vergisiz'}</span></span></a>`)}</div>` : bosluk('Henüz kâğıt yazılmadı.'); };
  const ver = () => { const l = suz(), g = gecer(l); return { baslik: 'Makbuz ve fatura', alt: MS.s === 'hep' ? 'Hepsi' : MK[MS.s], kolon: ['No', 'Tür', 'Gün', 'Kime', 'Ne için', 'KDV hariç (TL)', 'KDV oranı', 'KDV (TL)', 'Toplam (TL)', 'Resmî fatura no', 'Durum', 'Sebep'], satir: l.map(x => [x.no, MK[x.tur], gg(x.gun), x.kime, x.ne, x.matrah, x.oran ? `%${x.oran}` : 'Yok', x.kdv, x.toplam, x.resmiNo, x.iptal ? 'İptal' : 'Geçerli', x.iptal?.sebep || '']), son: `Toplam ${para(topl2(g))} TL, ${g.length} kâğıt` }; };
  return {
    baslik: 'Makbuz ve fatura', nav: 'makbuzlar', canli: true, eylem: { ...disaEylem(ver), suz(_, v) { MS.s = v.suz || 'hep'; document.getElementById('mkl').innerHTML = cev(govde()); } },
    html: h`${ust({ ad: 'Makbuz ve fatura', alt: 'Kendi yazdıkların', geri: '#/menu', sag: L.length > 0 && DISA })}<div class="govde dar">${cipler('suz', [['hep', 'Hepsi'], ['makbuz', 'Makbuz'], ['fatura', 'Fatura']], MS.s, { tek: 1, d: 'suz', ad: 'Tür' })}<div id="mkl" class="govdeic">${govde()}</div><div class="dip">${dugY('Makbuz yaz, vergisiz', '#/makbuzyaz/makbuz', { c: 'kisa', ic: 'yaz' })}${dugY('Fatura yaz, vergili', '#/makbuzyaz/fatura', { c: 'bos kisa', ic: 'fatura' })}</div></div>`
  };
};
const topl2 = l => yuvar(l.reduce((n, x) => n + x.toplam, 0));
SAYFA.sahip.makbuzyaz = async (tur0, site0 = '', odeme0 = '') => {
  let tur = tur0 === 'fatura' ? 'fatura' : 'makbuz'; const S = await Z.siteler(), P = await Z.profil(), o = odeme0 ? await Z.odemeKaydi(odeme0) : null; let oran = '20';
  const site = id => S.find(s => s.id === id), ne = s => o ? o.baslik === `${ayAdi(o.donem)} temizliği` ? `${ayYil(o.donem)} temizliği` : o.baslik : s ? `${ayYil(donemi(bugun()))} temizliği` : '', s0 = site(site0);
  const turKart = (t, a, b, i) => h`<button type="button" class="kart sat" data-sec="${t}" aria-pressed="${t === tur ? 'true' : 'false'}"><span class="yuv">${ic(i, 24)}</span><div><div class="ad">${a}</div><div class="alt">${b}</div></div><span class="rd"></span></button>`;
  const hesap = () => { const v = topla(kok), t = paraOku(v.tutar), k = document.getElementById('toplam2'); if (!(t > 0)) { k.innerHTML = h`<p class="alt b">Tutarı yazınca burada hesaplanır.</p>`.s; return; } if (tur === 'makbuz') { k.innerHTML = h`<div class="sat"><span class="alt b">Toplam</span><span class="sag ad b rak">${para(t)} TL</span></div>`.s; return; } const r = kdvHesap(t, +v.oran || 0, v.dahil); k.innerHTML = h`<div class="sat"><span class="alt b">KDV hariç</span><span class="sag ad rak">${para(r.matrah)} TL</span></div><div class="sat" style="margin-top:5px"><span class="alt b">KDV %${v.oran || 0}</span><span class="sag ad rak">${para(r.kdv)} TL</span></div><div class="sat" style="margin-top:7px"><span class="ad">Toplam</span><span class="sag ad b rak" id="genel">${para(r.toplam)} TL</span></div>`.s; };
  const goster = () => { document.querySelectorAll('[data-fatura]').forEach(x => { x.hidden = tur !== 'fatura'; }); hesap(); };
  return {
    baslik: 'Makbuz ya da fatura yaz', nav: 'makbuzlar',
    html: h`${ust({ ad: 'Makbuz ya da fatura yaz', geri: o ? `#/kayit/${odeme0}` : '#/makbuzlar' })}<form class="govde dar" data-g="yaz" novalidate><div data-ad="tur" data-tek data-d="tur" style="display:grid;gap:10px" role="group" aria-label="Tür">${turKart('makbuz', 'Makbuz, vergisiz', 'Yalnız bilgi için, KDV yazılmaz', 'yaz')}${turKart('fatura', 'Fatura, vergili', 'KDV oranını sen seçersin', 'fatura')}</div>
${S.length > 0 && secim('Kime?', 'site', S.map(x => [x.id, x.ad]), site0, { bos: 'Başka biri', d: 'site' })}${alan(S.length ? 'Kâğıtta yazacak ad' : 'Kime?', 'kime', s0?.ad || '', { en: 120 })}${alan('Adresi', 'adres', s0?.bilgi?.adres || '', { en: 200, ip: 'Boş bırakabilirsin' })}<div class="iki kirilir" data-fatura>${alan('Vergi dairesi', 'vd', '', { en: 60 })}${alan('Vergi no ya da TC', 'vn', '', { mod: 'numeric', en: 14, c: 'rak' })}</div>${alan('Ne için?', 'ne', ne(s0), { en: 160, ip: 'Örnek: Ocak 2027 temizliği' })}<div class="iki kirilir">${alan('Tutar (TL)', 'tutar', o ? para(o.tutar) : s0?.aylik ? para(s0.aylik) : '', { mod: 'decimal', en: 12, c: 'rak' })}${alan('Gün', 'gun', o?.gun || bugun(), { tur: 'date', max: bugun() })}</div>
<div data-fatura><div class="etk">KDV oranı</div>${cipler('oran', [['20', '%20'], ['10', '%10'], ['1', '%1'], ['ozel', 'Başka']], oran, { tek: 1, d: 'oran', ad: 'KDV oranı' })}</div><div class="kart sat" data-fatura><div><div class="ad">Tutarın içinde KDV var</div><div class="alt">Kapalıysa KDV üstüne eklenir</div></div>${anahtar('dahil', true, { ad: 'Tutarın içinde KDV var', d: 'dahil' })}</div><div class="kart vur" id="toplam2"></div>${alan('Not', 'not', '', { en: 300 })}
<div class="kart sarik" data-fatura><div class="bas ysari">Resmî e-fatura değildir</div><div>Uygulama vergi sistemine bağlı değil. Resmî olanı kendi e-fatura sisteminden ya da mali müşavirinle kesersin, numarasını buraya yazarsın. Hangi oranı seçeceğin firmanın işidir.</div></div>${(!P.vergiNo || !P.vergiDairesi) && h`<p class="alt b" data-fatura>Kendi vergi bilgilerin eksik. <a class="yana" style="font-weight:600" href="#/profil">Firma bilgilerine yaz</a></p>`}<div class="dip">${dug('Kaydet ve göster', '', { tur: 'submit' })}</div></form>`,
    hazir: k => { goster(); k.querySelector('[name=tutar]').addEventListener('input', hesap); },
    eylem: {
      tur(_, v) { tur = v.tur; goster(); }, site(el) { const s = site(el.value), y = (n, x) => { kok.querySelector(`[name=${n}]`).value = x; }; y('kime', s?.ad || ''); y('adres', s?.bilgi?.adres || ''); if (!o) { y('ne', ne(s)); y('tutar', s?.aylik ? para(s.aylik) : ''); } hesap(); }, dahil: hesap,
      async oran(el, v) { if (v.oran === 'ozel') { const x = paraOku(await yazSor('KDV oranı', '', { etiket: 'Yüzde kaç?', mod: 'decimal', en: 5 }) || ''), b = el.querySelector('[data-sec=ozel]'); if (!(x > 0 && x <= 50)) { b.setAttribute('aria-pressed', 'false'); (el.querySelector(`[data-sec="${oran}"]`) || el.querySelector('[data-sec]')).setAttribute('aria-pressed', 'true'); hesap(); return; } let y = el.querySelector(`[data-sec="${x}"]`); if (!y) { y = b.cloneNode(); y.dataset.sec = x; y.textContent = `%${para(x)}`; b.before(y); } b.setAttribute('aria-pressed', 'false'); y.setAttribute('aria-pressed', 'true'); oran = String(x); } else oran = v.oran; hesap(); },
      async yaz(_, v) { const id = await Z.makbuzYaz({ tur, siteId: v.site || '', kime: v.kime, adres: v.adres, vergiDairesi: tur === 'fatura' ? v.vd : '', vergiNo: tur === 'fatura' ? v.vn : '', ne: v.ne, tutar: paraOku(v.tutar), gun: v.gun, oran: +v.oran, dahil: v.dahil, odemeId: o && v.site === o.siteId ? odeme0 : '', not: v.not }); haber('Kaydedildi'); git(`#/makbuz/${id}`); }
    }
  };
};
const mkUyari = x => x.tur === 'makbuz' ? 'Bilgi içindir, fatura yerine geçmez.' : x.resmiNo ? `Resmî fatura no: ${x.resmiNo}` : 'Ön fatura. Resmî e-fatura değildir.';
const mkKagit = x => { const f = x.firma; return h`<div class="mkkagit"><div class="mkust"><div>${f.logo && h`<div class="mklogo">${fotoIc({ veri: f.logo })}</div>`}<b>${f.unvan}</b>${f.vergiNo && h`<div>${f.vergiDairesi && `${f.vergiDairesi}, `}vergi no ${f.vergiNo}</div>`}${f.telefon && h`<div>${f.telefon}</div>`}</div><div class="mkno"><b>${x.tur === 'fatura' ? 'FATURA' : 'MAKBUZ'}</b><div>${x.no}</div><div>${gg(x.gun)}</div></div></div>${x.iptal && h`<div class="mkiptal">İPTAL: ${x.iptal.sebep}</div>`}<div class="mkkime"><span>Sayın</span><b>${x.kime}</b>${x.adres && h`<div>${x.adres}</div>`}${x.vergiNo && h`<div>${x.vergiDairesi && `${x.vergiDairesi}, `}vergi no ${x.vergiNo}</div>`}</div><table><tbody><tr><td>${x.ne}</td><td>${para(x.matrah)} TL</td></tr>${x.tur === 'fatura' && h`<tr><td>KDV %${para(x.oran)}</td><td>${para(x.kdv)} TL</td></tr>`}<tr class="mktop"><td>Toplam</td><td>${para(x.toplam)} TL</td></tr></tbody></table>${x.not && h`<p>${x.not}</p>`}${f.iban && h`<p>IBAN: ${f.iban}</p>`}<p class="mkson">${mkUyari(x)}</p></div>`; };
SAYFA.sahip.makbuz = async id => {
  const x = await Z.makbuz(id), metin = `${x.firma.unvan}\n${MK[x.tur]} ${x.no}, ${gg(x.gun)}\nSayın ${x.kime}\n${x.ne}\n${x.tur === 'fatura' ? `KDV hariç ${para(x.matrah)} TL, KDV %${para(x.oran)} ${para(x.kdv)} TL\n` : ''}Toplam ${para(x.toplam)} TL${x.firma.iban ? `\nIBAN: ${x.firma.iban}` : ''}\n${mkUyari(x)}`;
  return {
    baslik: `${MK[x.tur]} ${x.no}`, nav: 'makbuzlar',
    html: h`${ust({ ad: `${MK[x.tur]} ${x.no}`, alt: mkAlt[x.tur], geri: '#/makbuzlar' })}<div class="govde dar">${mkKagit(x)}${!x.iptal && h`<div class="iki">${dug('Yazdır', 'yazdir', { c: 'kisa', ic: 'yaz' })}${dug('Gönder', 'gonder', { c: 'bos kisa', ic: 'wp' })}</div>`}${x.odemeId && h`<div>${bagY('para', 'Bağlı ödeme', '', `#/kayit/${x.odemeId}`)}</div>`}${x.tur === 'fatura' && !x.iptal && !x.resmiNo && h`<div class="kart vur"><div class="ad">Resmî faturayı kestin mi?</div><div class="alt">Numarasını yaz, binanın faturaları arasına da girer.</div><div style="margin-top:9px">${mini('Resmî fatura no yaz', 'resmi', { ic: 'fatura' })}</div></div>`}${gecmisListe(x.gecmis)}${!x.iptal && h`<div class="dip">${dug('İptal et', 'iptal', { c: 'bos kisa' })}</div>`}</div>`,
    eylem: {
      yazdir() { kagitBas(mkKagit(x)); }, gonder() { const l = document.createElement('a'); l.href = wpY(x.yoneticiTel || '', metin); l.target = '_blank'; l.rel = 'noopener noreferrer'; l.click(); },
      async resmi() { const n = await yazSor('Resmî fatura no', '', { etiket: 'Numarası', en: 30, ham: 1, evet: 'Kaydet' }); if (!n) return; await Z.resmiNoYaz(id, n); haber('Yazıldı'); ciz(); },
      async iptal() { const s = await sebepSor(`${MK[x.tur]} iptal edilsin mi?`, 'Kâğıt silinmez, “İptal” diye durur. Numarası başkasına verilmez.', ['Yanlış tutar', 'Yanlış kişi', 'Gerek kalmadı'], 'İptal et'); if (!s) return; await Z.makbuzIptal(id, s); haber('İptal edildi'); ciz(); }
    }
  };
};

/* ---------- aylık bina raporu ---------- */
const RS = { gun: true, is: true, foto: true, saat: true, ad: false };
SAYFA.sahip.rapor = async (site0 = '', ay0 = '') => {
  const S = await Z.siteler(), dn = donemi(bugun());
  if (!S.length) return { baslik: 'Aylık rapor', nav: 'rapor', html: h`${ust({ ad: 'Aylık rapor', geri: '#/menu' })}<div class="govde dar">${bosluk('Önce bina ekle.', dugY('Bina ekle', '#/site/yeni', { c: 'kisa', ic: 'arti' }))}</div>` };
  if (/^\d{4}-\d\d$/.test(ay0)) return raporGoster(site0, ay0);
  const sat = (a, ad2, alt2) => h`<div class="bag" style="padding:9px 2px;min-height:52px"><span>${ad2}${alt2 && h`<span class="alt sol" style="font-weight:400">${alt2}</span>`}</span>${anahtar(a, RS[a], { ad: ad2 })}</div>`;
  return {
    baslik: 'Aylık rapor', nav: 'rapor',
    html: h`${ust({ ad: 'Aylık rapor', alt: 'Bina yöneticisine yaptığın işi gösterir', geri: '#/menu' })}<form class="govde dar" data-g="hazirla">${secim('Bina', 'site', S.map(x => [x.id, x.ad]), site0 || S[0].id)}${secim('Ay', 'ay', Array.from({ length: 12 }, (_, n) => donemEkle(dn, -n)).map(d => [d, ayYil(d)]), dn)}<div><div class="bas">Raporda ne olsun?</div>${sat('is', 'Yapılan işler')}${sat('foto', 'Fotoğraflar')}${sat('saat', 'Giriş ve çıkış saatleri')}${sat('ad', 'Çalışanların adı', 'Kendiliğinden kapalıdır')}</div><p class="alt b">Geldiğin günler hep yazılır. Ücretin ve giderlerin rapora hiçbir zaman girmez.</p><div class="dip">${dug('Raporu hazırla', '', { ic: 'not', tur: 'submit' })}</div></form>`,
    eylem: { hazirla(_, v) { for (const k of ['is', 'foto', 'saat', 'ad']) RS[k] = v[k]; git(`#/rapor/${v.site}/${v.ay}`); } }
  };
};
async function raporGoster(site, ay) {
  const r = await Z.rapor(site, ay), ek = g => [RS.saat && `${anSaat(g.giris)} – ${anSaat(g.cikis)}`, RS.ad && g.kim.join(', ')].filter(Boolean).join(', ');
  const kagit = h`<div class="mkkagit rapor"><div class="mkust"><div>${r.logo && h`<div class="mklogo">${fotoIc({ veri: r.logo })}</div>`}<b>${r.firma}</b>${r.firmaTel && h`<div>${r.firmaTel}</div>`}</div><div class="mkno"><b>${ayYil(ay)}</b></div></div><div class="mkkime"><span>Aylık temizlik raporu</span><b>${r.siteAd}</b><div>Planlanan ${r.planlanan} gün, gelinen ${r.gunler.length} gün</div></div><table><tbody>${r.gunler.map(g => h`<tr><td>${gunUzun(g.tarih)}${RS.is && h`<div class="mkince">${g.yapilan} iş yapıldı${g.ek.length ? `, ek iş: ${g.ek.join(', ')}` : ''}</div>`}</td><td>${ek(g)}</td></tr>`)}</tbody></table>${RS.is && r.gunler.length > 0 && h`<p><b>Yapılan işler:</b> ${listele([...new Set(r.gunler.flatMap(g => g.isler))])}</p>`}${RS.foto && r.fotolar.length > 0 && h`<div class="mkfoto">${r.fotolar.map(f => h`<figure>${fotoIc(f)}<figcaption>${gunAy(f.tarih)}, ${f.etiket}${f.blokAd && `, ${f.blokAd}`}</figcaption></figure>`)}</div>${r.fotoSayi > r.fotolar.length && h`<p class="mkince">${r.fotoSayi} fotoğraftan ${r.fotolar.length} tanesi.</p>`}`}</div>`;
  const metin = `Merhaba, ${r.siteAd} ${ayYil(ay)} temizlik raporu:\nPlanlanan ${r.planlanan} gün, gelinen ${r.gunler.length} gün.\n${r.gunler.map(g => `${gunAy(g.tarih)}${RS.is ? `, ${g.yapilan} iş` : ''}${ek(g) ? `, ${ek(g)}` : ''}`).join('\n')}\n${r.firma}`;
  return {
    baslik: 'Rapor', nav: 'rapor',
    html: h`${ust({ ad: 'Rapor', alt: `${r.siteAd}, ${ayYil(ay)}`, geri: `#/rapor/${site}` })}<div class="govde dar">${r.gunler.length ? h`${kagit}<div class="dip yn">${dug('Yazdır', 'yazdir', { c: 'kisa', ic: 'yaz' })}${dug('Gönder', 'gonder', { c: 'bos kisa', ic: 'wp' })}</div><p class="alt b">Yazdır’a basınca PDF olarak da kaydedebilirsin. Gönder yalnız yazıyı yollar, fotoğraflar PDF’te olur.</p>` : bosluk(`${ayYil(ay)} için biten iş yok.`, dugY('Başka ay seç', `#/rapor/${site}`, { c: 'kisa' }))}</div>`,
    eylem: { yazdir() { kagitBas(kagit); }, gonder() { const l = document.createElement('a'); l.href = wpY(r.tel, metin); l.target = '_blank'; l.rel = 'noopener noreferrer'; l.click(); } }
  };
}
