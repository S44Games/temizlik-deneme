'use strict';
/* YÖNETİM SAYFALARI. Şifre ve apartmanların firmaya ödediği para burada hiç yoktur. */
const Y = Veri.yonetim;
const firmaEt = f => f.durum !== 'acik' ? ['Kapalı', 'kir', 'Bilgileri duruyor'] : f.denemeBitis ? f.denemeBitis >= bugun() ? ['Denemede', 'mavi', `${gunFark(f.denemeBitis, bugun())} gün kaldı`] : ['Deneme bitti', 'sari', gunAy(f.denemeBitis)] : ['Açık', 'ok', f.ilk ? 'Daha girmedi' : ''];
const sinir = (n, s, ek) => n ? `${n} ${s} kadar` : `Sınırsız ${ek}`;
const firmaSifirla = async f => { if (!await sor('Şifre sıfırlansın mı?', `${f.ad} eski şifresiyle giremez. Yeni kodla girip şifresini yeniden belirler.`, 'Sıfırla')) return; await kodPenceresi(await Y.firmaKod(f.id), f.telefon, 'Firma ID'); ciz(); };

SAYFA.yonetim.firmalar = async () => {
  const F = await Y.firmalar(), P = (await Y.paketler()).liste, sat = f => { const [a, c, b] = firmaEt(f); return { a, c, b }; };
  return {
    baslik: 'Firmalar', nav: 'firmalar',
    eylem: { sifirla: el => firmaSifirla(F.find(f => f.id === el.dataset.id)), async ac(_, v) { const r = await Y.firmaAc({ ad: v.ad, telefon: v.tel, paketId: v.paket }); await kodPenceresi(r, v.tel, 'Firma ID'); ciz(); } },
    html: h`${ust({ ad: 'Firmalar' })}<div class="govde"><div class="ozet rak"><div class="kart"><span>Firma</span><b>${F.length}</b></div><div class="kart"><span>Açık</span><b class="yok">${F.filter(f => f.durum === 'acik').length}</b></div><div class="kart"><span>Denemede</span><b class="ymavi">${F.filter(f => f.durum === 'acik' && f.denemeBitis >= bugun()).length}</b></div><div class="kart"><span>Kapalı</span><b class="ykir">${F.filter(f => f.durum !== 'acik').length}</b></div></div>
<div class="ikisut genis-sol"><div><div class="kart bilde" style="padding:2px 6px"><table><thead><tr><th>Firma ve ID</th><th>Paket</th><th>Aylık</th><th>Durum</th><th></th></tr></thead><tbody>${F.map(f => { const s = sat(f); return h`<tr><td><div class="ad">${f.ad}</div><div class="alt">ID ${f.id}</div></td><td>${f.paket}<div class="alt">${f.site} site, ${f.kisi} kişi</div></td><td class="rak bas" style="white-space:nowrap">${para(f.ucret)} TL</td><td><span class="et ${s.c}">${s.a}</span><div class="alt">${s.b}</div></td><td><div class="minis" style="justify-content:flex-end">${mini('Şifre sıfırla', 'sifirla', { ic: 'kilit', id: f.id })}${miniY('Ayrıntı', `#/firma/${f.id}`)}</div></td></tr>`; })}</tbody></table></div>
<div class="liste telde">${F.map(f => { const s = sat(f); return h`<a class="kart sat" href="#/firma/${f.id}"><div><div class="ad">${f.ad}</div><div class="alt rak">ID ${f.id}, ${f.paket}, ${f.site} site, ${f.kisi} kişi</div></div>${et(s.a, s.c)}</a>`; })}</div></div>
<form class="kart" data-g="ac" style="padding:16px 18px;display:grid;gap:12px"><h2 class="ad b">Yeni firma aç</h2>${alan('Firma adı', 'ad', '', { en: 80 })}${alan('Telefon', 'tel', '', { tur: 'tel', en: 20, ip: '0500 000 00 00' })}<div><div class="etk">Paket</div>${cipler('paket', P.map(p => [p.id, p.ad]), P[0]?.id, { tek: 1, ad: 'Paket' })}</div><p class="alt">Açınca firma ID’si ve bir kez çalışan giriş kodu çıkar. Firma şifresini kendisi belirler.</p>${dug('Firmayı aç', '', { c: 'kisa', tur: 'submit' })}</form></div></div>`
  };
};
SAYFA.yonetim.firma = async id => {
  const f = await Y.firma(id), P = (await Y.paketler()).liste, [a, c, b] = firmaEt(f), ac = f.durum === 'acik', r = (x, y) => h`<div class="sat"><span class="alt b">${x}</span><span class="sag ad rak" style="font-size:16px">${y}</span></div>`;
  return {
    baslik: f.ad, nav: 'firmalar',
    html: h`${ust({ ad: f.ad, alt: `ID ${f.id}`, geri: '#/firmalar', sag: ara(f.telefon, f.ad) })}<div class="govde dar"><div class="sat"><span class="et ${c}">${a}</span><span class="alt b">${b}</span></div><div class="kart" style="padding:3px 14px"><div class="cizgili">${r('Telefon', f.telefon || 'Yazılmadı')}${r('Açılış', gunAy(anGun(f.acilis)))}${r('Site', f.site)}${r('Çalışan', f.kisi)}${r('Aylık', `${para(f.ucret)} TL`)}</div></div><div><div class="bas bol">Paket</div>${cipler('paket', P.map(p => [p.id, p.ad]), f.paketId, { tek: 1, d: 'paket', ad: 'Paket' })}</div><div class="dip">${dug('Şifre sıfırla', 'sifirla', { c: 'bos kisa', ic: 'kilit' })}${dug(ac ? 'Firmayı kapat' : 'Firmayı aç', 'durum', { c: ac ? 'bos kisa' : 'kisa' })}</div></div>`,
    eylem: {
      sifirla: () => firmaSifirla(f), async paket(_, v) { await Y.firmaPaket(id, v.paket); haber('Paket değişti'); ciz(); },
      async durum() { if (ac && !await sor('Firma kapatılsın mı?', `${f.ad} ve çalışanları giremez. Bilgileri silinmez, yeniden açabilirsin.`, 'Firmayı kapat', 'kirm')) return; await Y.firmaDurum(id, ac ? 'kapali' : 'acik'); haber(ac ? 'Firma kapatıldı' : 'Firma açıldı'); ciz(); }
    }
  };
};
SAYFA.yonetim.paketler = async () => {
  const v = await Y.paketler();
  const duzen = async p => { const r = await pencere(h`<form data-g="tamam"><h2>${p ? p.ad : 'Yeni paket'}</h2>${alan('Paket adı', 'ad', p?.ad || '', { en: 30 })}${alan('Aylık ücret (TL)', 'ucret', p ? para(p.ucret) : '', { mod: 'decimal', en: 10 })}<div class="iki">${alan('Kaç siteye kadar', 'site', p?.site || '', { mod: 'numeric', en: 5 })}${alan('Kaç çalışana kadar', 'cs', p?.calisan || '', { mod: 'numeric', en: 5 })}</div><p class="alt">Boş bırakırsan sınırsız olur.</p>${dug('Kaydet', '', { c: 'kisa', tur: 'submit' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: async (_, x) => { if (!rakam(x.ucret)) throw new Hata('Ücreti yaz.'); await Y.paketKaydet({ id: p?.id, ad: x.ad, ucret: paraOku(x.ucret), site: +rakam(x.site), calisan: +rakam(x.cs) }); return true; } }); if (r) { haber('Kaydedildi'); ciz(); } };
  return {
    baslik: 'Paketler', nav: 'paketler',
    eylem: { yeni: () => { duzen(null); }, degis: el => { duzen(v.liste.find(p => p.id === el.dataset.id)); }, async gun() { const r = await yazSor('Ücretsiz deneme', v.denemeGun, { etiket: 'Kaç gün', mod: 'numeric', en: 3, evet: 'Kaydet' }); if (r === undefined) return; await Y.denemeGunYaz(+rakam(r)); ciz(); } },
    html: h`${ust({ ad: 'Paketler', sag: h`<button class="mini dolu" style="min-height:46px;font-size:16px" data-e="yeni">${ic('arti', 20)}Yeni paket</button>` })}<div class="govde"><div class="liste" style="gap:14px">${v.liste.map(p => h`<div class="kart" style="padding:18px"><div class="ad" style="font-size:20px">${p.ad}</div><div class="rak" style="font-size:31px;font-weight:700;margin:4px 0 8px">${para(p.ucret)} <span style="font-size:16px;font-weight:500">TL / ay</span></div><div style="font-size:16.5px;line-height:1.75">${sinir(p.site, 'siteye', 'site')}<br>${sinir(p.calisan, 'çalışana', 'çalışan')}</div><div class="sat" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><span class="alt b">${p.firma} firma</span>${mini('Değiştir', 'degis', { id: p.id, c: 'sag' })}</div></div>`)}</div><div class="kart sat" style="padding:16px 18px"><div><div class="ad">Ücretsiz deneme</div><div class="alt">Yeni açılan firmanın yanında kalan gün görünür</div></div><span class="sag sat" style="gap:10px"><span class="ad">${v.denemeGun} gün</span>${mini('Değiştir', 'gun')}</span></div><p class="alt b">Ücretler ve sınırlar örnektir.</p></div>`
  };
};
SAYFA.yonetim.destek = async sec => {
  const L = await Y.destekler(), y = L.filter(d => d.durum === 'yeni').length, d = L.find(x => x.id === sec), gos = d || L[0];
  const liste = h`<div class="kart" style="padding:0;overflow:hidden">${L.map(x => h`<a class="sol" href="#/destek/${x.id}" style="padding:13px 14px;border-bottom:1px solid var(--line);${x === gos ? 'background:var(--acik)' : ''}"><div class="sat"><div class="ad">${x.ad}</div>${x.durum === 'yeni' ? et('Yeni', 'mavi') : et('Çözüldü', 'ok')}</div><div class="alt" style="font-size:15.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.mesajlar.filter(m => m.kim === 'firma').pop()?.metin}</div></a>`)}</div>`;
  const konus = gos && h`<form class="kart" data-g="cevap" style="display:flex;flex-direction:column;gap:12px"><div class="sat"><div><h2 class="ad b">${gos.ad}</h2><div class="alt">ID ${gos.firmaId}, ${gos.paket} paket</div></div>${gos.telefon && miniY('Ara', araY(gos.telefon), { ic: 'tel', c: 'sag' })}</div>${gos.mesajlar.map(m => h`<div class="balon ${m.kim === 'yonetim' && 'ben'}">${m.metin}<div class="alt rak">${anSoz(m.an)}</div></div>`)}<div style="margin-top:24px">${alan('Cevap', 'metin', '', { cok: 1, en: 1000, ip: 'Cevap yaz' })}</div><div class="minis" style="justify-content:space-between">${mini('Şifre sıfırla', 'sifirla', { ic: 'kilit' })}${gos.durum === 'yeni' ? mini('Çözüldü', 'coz') : mini('Yeniden aç', 'acik')}<button class="mini dolu" type="submit" style="padding:8px 20px;font-size:16px">Cevabı yaz</button></div><p class="alt">Cevabı firma Yardım sayfasında görür.</p></form>`;
  return {
    baslik: 'Destek', nav: 'destek', canli: true,
    eylem: { async cevap(_, v) { await Y.destekCevap(gos.id, v.metin); haber('Yazıldı'); ciz(); }, async coz() { await Y.destekDurum(gos.id, 'cozuldu'); ciz(); }, async acik() { await Y.destekDurum(gos.id, 'yeni'); ciz(); }, sifirla: () => firmaSifirla({ id: gos.firmaId, ad: gos.ad, telefon: gos.telefon }) },
    html: h`${ust({ ad: 'Destek', geri: d ? '#/destek' : '', sag: y > 0 && h`<span class="et mavi" style="font-size:16px">${y} yeni</span>` })}<div class="govde">${L.length ? h`<div class="ikisut dar-sol"><div class="${d && 'bilde'}">${liste}</div><div class="${!d && 'bilde'}">${konus}</div></div>` : bosluk('Henüz soru yok.')}</div>`
  };
};
