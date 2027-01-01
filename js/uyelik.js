'use strict';
/* ÜYELİK: firma kendisi üye olur, paketini seçer, üyeliğini yönetir. Denemede para alınmaz. */
const KUR = h`<p class="alt b orta">Deneme sürümünde hiçbir ödeme alınmaz.</p>`;
const paketSinirY = p => `${p.site ? `${p.site} binaya kadar` : 'Sınırsız bina'}, ${p.calisan ? `${p.calisan} çalışan` : 'sınırsız çalışan'}`;
const bilgiSat = (i, a, b) => h`<div class="sat"><span class="yuv kc">${ic(i, 22)}</span><div><div class="ad">${a}</div><div class="alt">${b}</div></div></div>`;
const acikSayfa = ic2 => h`<div class="uyg calisan"><main class="ana">${ic2}</main></div>`;

SAYFA.acik.uye = async () => {
  const d = await Veri.denemeDurumu(), baska = ad => pencere(h`<div class="ic2"><h2>${ad} ile giriş</h2><p>Deneme sürümünde açık değil. Asıl uygulamada çalışacak. Şimdilik e-postayla üye ol.</p>${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`);
  return {
    baslik: 'Üye ol',
    html: acikSayfa(h`${ust({ ad: 'Üye ol', alt: d.gun2 ? `${d.gun2} gün ücretsiz dene` : 'Paketini kendin seçersin', geri: '#/giris' })}<div class="govde"><form data-g="uye" style="display:grid;gap:13px">${alan('Firmanın adı', 'ad', '', { en: 80, oto: 'organization' })}${alan('E-posta', 'eposta', '', { tur: 'email', mod: 'email', ham: 1, en: 120, oto: 'email' })}${alan('Şifre belirle', 's1', '', { tur: 'password', oto: 'new-password', en: 100 })}<p class="alt" style="margin-top:-6px">En az 6 harf ya da sayı.</p>${dug('Devam et', '', { tur: 'submit' })}</form>
<div class="iki">${dug('Apple ile', 'apple', { c: 'bos kisa' })}${dug('Google ile', 'google', { c: 'bos kisa' })}</div><a class="yazi orta" href="#/giris">Zaten üyeyim</a><div class="kart vur"><div class="ad">Çalışan mısın?</div><div class="alt">Üye olma. Firmandan davet bağlantısı iste.</div></div><p class="alt">Denemede bilgiler yalnız bu cihazda durur. Gerçek şifreni yazma.</p></div>`),
    eylem: { apple: () => { baska('Apple'); }, google: () => { baska('Google'); }, async uye(_, v) { await Veri.uyeOl({ ad: v.ad, eposta: v.eposta, sifre: v.s1 }); ben = await Veri.ben(); git('#/paket'); } }
  };
};

/* ---------- davet bağlantısı: çalışan katılır ---------- */
SAYFA.acik.davet = async (j = '') => {
  const d = await Veri.davetBak(j), yazi = { yok: ['Bu davet burada bulunamadı', 'Deneme sürümünde bağlantı yalnız hazırlandığı telefonda açılır.'], kullanildi: ['Bu davet kullanıldı', 'Bağlantı bir kez çalışır. Yeni telefonun varsa firmandan yeni davet iste.'], iptal: ['Bu davet iptal edildi', 'Firmandan yeni davet iste.'], gecti: ['Bu davetin süresi doldu', 'Davet 3 gün geçerlidir. Firmandan yeni davet iste.'] }[d.durum];
  if (yazi) return { baslik: 'Davet', html: acikSayfa(h`<div class="govde" style="padding-top:calc(60px + env(safe-area-inset-top))"><div class="daire kir">${ic('uyari', 46)}</div><h1 tabindex="-1" class="orta" style="font-size:24px">${yazi[0]}</h1><p class="alt b orta">${yazi[1]}</p><div class="dip">${d.tel && h`<a class="dug bos kisa" href="${araY(d.tel)}">${ic('tel', 22)}Firmanı ara</a>`}${dugY('Giriş sayfası', '#/', { c: 'kisa' })}</div></div>`) };
  return {
    baslik: 'Davet',
    html: acikSayfa(h`<div class="govde" style="padding-top:calc(44px + env(safe-area-inset-top))"><div class="orta"><span class="yuv" style="width:88px;height:88px;font-size:36px;margin:0 auto 12px">${basHarf(d.ad).slice(0, 1)}</span><h1 tabindex="-1" style="font-size:27px">Merhaba ${d.ad}</h1><p class="alt b">${d.firmaAd}${d.ekipAd && `, ${d.ekipAd}`} seni bekliyor</p></div><div class="kart" style="padding:3px 14px"><div class="cizgili">${bilgiSat('ok', 'Ücret ödemezsin', 'Parasını firma öder')}${bilgiSat('ok', 'Şifre yok', 'Bu telefon seni tanır')}${bilgiSat('ok', 'Konumun izlenmez', 'Yalnız kapıdaki kodu okutursun')}</div></div><div class="dip">${dug(d.ekipAd ? 'Ekibe katıl' : 'Katıl', 'katil')}${dug(`Ben ${d.ad} değilim`, 'degil', { c: 'bos kisa' })}</div></div>`),
    eylem: { async katil() { const r = await Veri.davetKabul(j); haber(`Hoş geldin ${d.ad}`); await girildi(r); }, async degil() { await pencere(h`<div class="ic2"><h2>O zaman katılma</h2><p>Bu davet ${d.ad} için. Yanlış sana geldiyse firmaya söyle, iptal etsin.</p>${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`); git('#/'); } }
  };
};

/* ---------- paket seçme ve son adım ---------- */
const paketKart = (p, sec) => h`<button type="button" class="kart sat" data-sec="${p.id}" aria-pressed="${p.id === sec ? 'true' : 'false'}"><div><div class="ad b">${p.ad}</div><div class="alt">${paketSinirY(p)}</div></div><span class="sag"><span class="ad b rak sol">${para(p.ucret)} TL</span><span class="alt">ayda</span></span><span class="rd" style="margin-left:0"></span></button>`;
SAYFA.sahip.paket = async () => {
  const v = await Z.paketler(), ilk = !v.secili, sec = v.secili || (v.liste[1] || v.liste[0])?.id;
  return {
    baslik: 'Paketini seç', nav: ilk ? '' : 'uyelik',
    html: h`${ust({ ad: 'Paketini seç', alt: 'İstediğin zaman değiştirirsin', geri: ilk ? '' : '#/uyelik' })}<div class="govde dar"><div data-ad="paket" data-tek style="display:grid;gap:10px" role="group" aria-label="Paket">${v.liste.map(p => paketKart(p, sec))}</div><p class="alt b">Ücreti yalnız firma öder, çalışanlar ödemez. Ücretler örnektir.</p><div class="dip">${dug(ilk ? 'Devam et' : 'Bu pakete geç', 'devam')}${ilk && dug('Çıkış yap', 'cikis', { c: 'bos kisa' })}</div></div>`,
    eylem: {
      async cikis() { await Veri.cikis(); ben = null; git('#/giris'); },
      async devam(_, x) { if (!x.paket) throw new Hata('Paket seç.'); if (ilk) { git(`#/onay/${x.paket}`); return; } const p = v.liste.find(y => y.id === x.paket); if (x.paket === v.secili) { git('#/uyelik'); return; } if (!await sor(`${p.ad} pakete geçilsin mi?`, `Ayda ${para(p.ucret)} TL. ${paketSinirY(p)}. Kayıtların değişmez.`, 'Evet, geç')) return; await Z.paketSec(p.id); haber('Paketin değişti'); git('#/uyelik'); }
    }
  };
};
SAYFA.sahip.onay = async id => {
  const v = await Z.paketler(), p = v.liste.find(x => x.id === id); if (!p) throw new Hata('Paket seç.'); if (v.secili) { return SAYFA.sahip.uyelik(); } const g = v.denemeGun, ilk = gunEkle(bugun(), g);
  return {
    baslik: 'Son adım',
    html: h`${ust({ ad: 'Son adım', geri: '#/paket' })}<div class="govde dar"><div class="kart" style="padding:3px 14px"><div class="cizgili"><div class="sat"><div><div class="ad">${p.ad} paket</div><div class="alt">${paketSinirY(p)}</div></div><span class="sag ad rak">${para(p.ucret)} TL / ay</span></div>${g > 0 && h`<div class="sat"><div><div class="ad">Ücretsiz deneme</div><div class="alt rak">${gunAy(bugun())} – ${gunAy(ilk)}</div></div><span class="sag ad">${g} gün</span></div>`}<div class="sat"><div class="ad">Bugün ödenecek</div><span class="sag ad b rak yok">${g ? 0 : para(p.ucret)} TL</span></div></div></div>
<div class="cizgili">${bilgiSat('takvim', `İlk ödeme ${g ? gunAy(ilk) : 'bugün'}`, 'Sonra her ay kendiliğinden çekilir')}${g > 3 && bilgiSat('zil', 'Önceden haber veririz', 'Deneme bitmeden 3 gün önce')}${bilgiSat('kilit', 'Kart bilgin bize gelmez', 'App Store ya da Google Play çeker')}</div>${g > 0 && h`<p class="alt b orta">${gunAy(ilk)} gününden önce iptal edersen ücret alınmaz.</p>`}${KUR}<div class="dip">${dug(g ? 'Ücretsiz başlat' : 'Başlat', 'basla')}</div></div>`,
    eylem: { async basla() { await Z.paketSec(id); git('#/hazir'); } }
  };
};
SAYFA.sahip.hazir = async () => {
  const S = (await Z.siteler()).length, C2 = (await Z.calisanlar()).length, adim = (n, tam, a, b, i, y) => h`<a class="kart sat" href="${y}"><span class="yuv kc">${tam ? ic('ok', 24) : n}</span><div><div class="ad">${a}</div><div class="alt">${b}</div></div><span class="sag yana">${ic(i, 24)}</span></a>`;
  return { baslik: 'Hazırsın', nav: 'bugun', html: h`<div class="govde dar" style="padding-top:calc(34px + env(safe-area-inset-top))"><div class="orta"><div class="daire">${ic('ok', 50)}</div><h1 tabindex="-1" style="font-size:27px">Hazırsın</h1><p class="alt b">Üç adımda ilk planını kur</p></div>${adim(1, C2, 'Çalışanlarını davet et', 'Ad ve telefon yeter', 'ekip', '#/yenicalisan')}${adim(2, S, 'Binalarını ekle', 'Adı, günleri, yapılacak işler', 'bina', '#/site/yeni')}${adim(3, false, 'Kapı kodlarını as', 'Her binanın girişine bir kâğıt', 'qr', '#/siteler')}<div class="dip">${dugY(C2 ? 'İlk binayı ekle' : 'İlk çalışanı davet et', C2 ? '#/site/yeni' : '#/yenicalisan', { ic: 'arti' })}${dugY('Sonra yaparım', '#/bugun', { c: 'bos kisa' })}</div></div>` };
};

/* ---------- üyeliğim ---------- */
SAYFA.sahip.uyelik = async () => {
  const v = await Z.uyelik(), B = bugun(), p = v.paket, kal = v.denemeBitis ? gunFark(v.denemeBitis, B) : -1, bitti = v.iptal && v.iptal.bitis < B, cub = (a, n, s) => h`<div><div class="sat" style="margin-bottom:5px"><span class="ad" style="font-size:16px">${a}</span><span class="sag alt b rak">${n} / ${s || 'sınırsız'}</span></div><div class="cub"><i style="width:${s ? Math.min(100, n / s * 100) : 4}%"></i></div></div>`;
  return {
    baslik: 'Üyeliğim', nav: 'uyelik',
    html: h`${ust({ ad: 'Üyeliğim', alt: ben.firmaAd, geri: bitti ? '' : '#/menu' })}<div class="govde dar">${v.iptal && h`<div class="kart sarik"><div class="bas ysari">${bitti ? 'Üyeliğin bitti' : 'Üyeliğin iptal edildi'}</div><div>${bitti ? 'Kayıtların duruyor. Yeniden başlatınca kaldığın yerden sürer.' : `${gunAy(v.iptal.bitis)} gününe kadar kullanmaya devam edersin.`}</div><div style="margin-top:9px">${mini('Üyeliği sürdür', 'surdur', { c: 'dolu' })}</div></div>`}
<div class="kart vur"><div class="sat"><div><div class="alt">Paketin</div><div class="ad bb">${p?.ad || 'Seçilmedi'}</div></div>${!v.iptal && (kal >= 0 ? et(`Deneme, ${kal} gün kaldı`, 'mavi') : et('Açık', 'ok'))}</div>${p && h`<div class="alt b rak" style="margin-top:3px">${kal >= 0 ? `${gunAy(v.denemeBitis)} gününden sonra ayda ${para(p.ucret)} TL` : `Ayda ${para(p.ucret)} TL`}</div>`}</div>${p && h`${cub('Çalışan', v.calisan, p.calisan)}${cub('Bina', v.site, p.site)}`}
${dugY('Paketi değiştir', '#/paket', { c: 'bos kisa', ic: 'degis' })}${dugY('Ödemeler ve faturalar', '#/uyelikodeme', { c: 'bos kisa', ic: 'fatura' })}${!v.iptal && h`<button type="button" class="yazi orta ykir" data-e="iptal">Üyeliği iptal et</button>`}<p class="alt b orta">Kayıtların silinmez. Geri dönersen kaldığın yerden sürer.</p>${KUR}</div>`,
    eylem: {
      async iptal() { if (!await sor('Üyelik iptal edilsin mi?', 'Ödediğin ya da ücretsiz olan süre bitene kadar kullanırsın. Sonra sen de çalışanların da giremez. Kayıtların silinmez.', 'Üyeliği iptal et', 'kirm')) return; await Z.uyelikIptal(); haber('İptal edildi'); ciz(); },
      async surdur() { await Z.uyelikSurdur(); haber('Üyeliğin sürüyor'); ciz(); }
    }
  };
};
