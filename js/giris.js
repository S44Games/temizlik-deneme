'use strict';
/* Giriş, ilk giriş, ve bütün rollerin ortak ayar sayfaları */
const kapiBekler = { al() { try { return sessionStorage.getItem('kapi') || ''; } catch { return ''; } }, koy(k) { try { k ? sessionStorage.setItem('kapi', k) : sessionStorage.removeItem('kapi'); } catch { /* gizli */ } } };
async function girildi(rol) { const k = kapiBekler.al(); kapiBekler.koy(''); ben = await Veri.ben(); if (k) { await kapiGeldi(k); return; } git(ANA[rol]); }
const amblem = h`<div style="width:88px;height:88px;border-radius:24px;background:var(--ana);color:var(--ust);display:grid;place-items:center;margin:0 auto 14px">${ic('ok', 56)}</div>`;

SAYFA.acik.giris = async () => {
  const kapi = kapiBekler.al(), d = await Veri.denemeDurumu();
  return {
    baslik: 'Giriş', html: h`<div class="uyg calisan"><main class="ana"><div class="govde" style="padding:calc(34px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom));gap:14px">
<div class="orta">${amblem}<h1 tabindex="-1" style="font-size:27px">Hoş geldin</h1><p class="alt b">Şirket sahibi de çalışan da buradan girer</p></div>
${kapi && h`<div class="kart mavik"><div class="ad">Kapı kodu okundu</div><div class="alt">Giriş yapınca işin açılır.</div></div>`}
<form data-g="gir" style="display:grid;gap:13px">${alan('ID', 'id', '1042', { oto: 'off', ham: 1, en: 20, ip: '' })}${alan('Şifre', 'sifre', 'deneme1234', { tur: 'password', oto: 'off', en: 100 })}
<div class="sat"><div><div class="ad">Beni tanı</div><div class="alt">Bir dahaki sefere sormaz</div></div>${anahtar('hatirla', true, { ad: 'Beni tanı' })}</div>
${dug('Giriş yap', '', { tur: 'submit' })}</form>
<button class="yazi orta" data-e="unuttum">Şifremi unuttum</button>
<a class="kart vur sat" href="#/ilk"><div><div class="ad">İlk girişin mi?</div><div class="alt">Sana verilen kodu yaz, şifreni kendin belirle.</div></div><span class="sag yana">${ic('ileri', 24)}</span></a>
<section class="kart" aria-label="Deneme"><div class="sat bol"><span class="bas">Başka biri olarak gir</span><span class="alt sag">Tek dokunuş</span></div>
<div class="iki">${DENEME_GIRIS.map(g => h`<button class="mini" style="flex-direction:column;gap:0;min-height:56px;min-width:0" data-e="dene" data-id="${g.id}"><span>${g.ad}</span><span class="alt" style="font-weight:500">${g.alt}</span></button>`)}</div>
${d.eski && h`<p class="alt" style="margin-top:10px">Örnek işler ${gunAy(d.gun)} gününe göre kurulu. Bugüne göre kurmak için sıfırla.</p>`}
<p class="alt" style="margin-top:10px">Bilgiler yalnız bu cihazda durur. Firmalar ve kişiler uydurmadır.</p>
<button class="yazi" style="padding:10px 0 0;font-size:16px" data-e="sifirla">Deneme verisini sıfırla</button></section>
</div></main></div>`,
    eylem: {
      async gir(_, v) {
        // DENEME SÜRÜMÜ: örnek kimliklerde şifre sorulmaz, düğmeye basınca girilir. Asıl sürümde bu satır kalkar.
        const o = v.id.trim() || '1042'; if (DENEME_GIRIS.some(g => g.id === o)) { await girildi(await Veri.denemeGiris(o, v.hatirla)); return; }
        const r = await Veri.giris(v.id, v.sifre, v.hatirla); if (r === 'ilk') { ilkBilgi = { id: v.id, kod: v.sifre, hatirla: v.hatirla }; git('#/ilk'); } else await girildi(r); },
      async dene(el) { await girildi(await Veri.denemeGiris(el.dataset.id)); },
      unuttum: () => pencere(h`<div class="ic2"><h2>Şifremi unuttum</h2><p><b>Çalışansan:</b> Şirket sahibine söyle. Ekip sayfasından sana yeni kod verir.</p><p><b>Şirket sahibiysen:</b> Yönetime söyle. Sana yeni kod verir.</p><p>Yeni kodu “İlk girişin mi?” bölümüne yaz, şifreni yeniden belirle.</p>${dug('Tamam', 'kapat', { c: 'kisa' })}</div>`),
      sifirla: async () => { if (await sor('Deneme verisi sıfırlansın mı?', 'Bu cihazda yazdığın her şey silinir, örnek veriler baştan kurulur. Geri alınamaz.', 'Sıfırla', 'kirm')) { await Veri.sifirla(); kapiBekler.koy(''); haber('Baştan kuruldu'); ciz(); } }
    }
  };
};
let ilkBilgi = null;
SAYFA.acik.ilk = async () => {
  const b = ilkBilgi; ilkBilgi = null;
  const form = k => k
    ? h`<form data-g="belirle" style="display:grid;gap:14px"><div class="kart vur sat"><span class="yok">${ic('ok', 28)}</span><div><div class="ad">Kod doğru</div><div class="alt">Şimdi şifreni belirle. En az 6 harf ya da sayı.</div></div></div>${alan('Yeni şifre', 's1', '', { tur: 'password', oto: 'new-password', en: 100 })}${alan('Yeni şifre, bir daha', 's2', '', { tur: 'password', oto: 'new-password', en: 100 })}<div class="sat"><span class="ad">Beni tanı</span>${anahtar('hatirla', k.hatirla !== false, { ad: 'Beni tanı' })}</div>${dug('Kaydet ve gir', '', { tur: 'submit' })}</form>`
    : h`<form data-g="bak" style="display:grid;gap:14px">${alan('ID', 'id', '', { oto: 'username', ham: 1, en: 20 })}${alan('İlk giriş kodu', 'kod', '', { mod: 'numeric', en: 9, oto: 'one-time-code', c: 'rak', ip: '6 rakam' })}${dug('Devam', '', { tur: 'submit' })}</form>`;
  let k = b;
  return {
    baslik: 'İlk giriş', html: h`<div class="uyg calisan"><main class="ana">${ust({ ad: 'İlk giriş', alt: 'Kod bir kez çalışır', geri: '#/giris' })}<div class="govde" id="ilkf">${form(k)}</div></main></div>`,
    eylem: {
      async bak(_, v) { if (!v.id.trim() || rakam(v.kod).length !== 6) throw new Hata('ID ve 6 rakamlı kodu yaz.'); await Veri.kodDogru(v.id, v.kod); k = { id: v.id, kod: v.kod }; document.getElementById('ilkf').innerHTML = form(k).s; document.querySelector('[name=s1]').focus(); },
      async belirle(_, v) { if (v.s1 !== v.s2) throw new Hata('İki şifre aynı değil.'); await girildi(await Veri.ilkGiris(k.id, k.kod, v.s1, v.hatirla)); }
    }
  };
};

/* ---------- ayarlar (üç rolde aynı) ---------- */
const ayarlar = async () => {
  const r = ben.rol, t = Tema.oku();
  return {
    baslik: 'Ayarlar', nav: r === 'calisan' ? '' : 'ayarlar',
    html: h`${ust({ ad: 'Ayarlar', alt: `${ben.ad}, ID ${ben.id}`, geri: r === 'calisan' ? '#/bugun' : r === 'sahip' ? '#/menu' : '' })}<div class="govde dar"><div><div class="bas bol">Görünüm</div><div class="gor" data-ad="tema" data-tek data-d="tema" role="group" aria-label="Görünüm">${[['acik', 'gun', 'Açık'], ['koyu', 'ay', 'Koyu'], ['ayni', 'cep', 'Telefonla aynı']].map(([v, i, a]) => h`<button type="button" data-sec="${v}" aria-pressed="${v === t ? 'true' : 'false'}">${ic(i, 30)}${a}</button>`)}</div></div>
<div>${r === 'calisan' && h`<div class="bag">${ic('zil', 25)}<span>Bildirimler<span class="alt sol" style="font-weight:400">Yeni iş haberi bugün sayfasında çıkar</span></span>${anahtar('bildirim', ben.bildirim, { ad: 'Bildirimler', d: 'bildirim' })}</div>`}${r === 'sahip' && h`<a class="bag" href="#/bildirim">${ic('zil', 25)}Bildirimler<span class="ok2">${ic('ileri')}</span></a>`}
<a class="bag" href="#/sifre">${ic('kilit', 25)}Şifremi değiştir<span class="ok2">${ic('ileri')}</span></a>${r !== 'yonetim' && h`<a class="bag" href="#/yardim">${ic('soru', 25)}Yardım<span class="ok2">${ic('ileri')}</span></a>`}</div>
<div class="dip">${dug('Çıkış yap', 'cikis', { c: 'bos kisa', ic: 'cikis' })}</div></div>`,
    eylem: { tema: (_, v) => Tema.yaz(v.tema), bildirim: (_, v) => Veri.bildirimAc(v.bildirim), cikis: async () => { await Veri.cikis(); ben = null; git('#/giris'); } }
  };
};
const sifre = async () => ({
  baslik: 'Şifremi değiştir', nav: ben.rol === 'calisan' ? '' : 'ayarlar',
  html: h`${ust({ ad: 'Şifremi değiştir', geri: '#/ayarlar' })}<form class="govde dar" data-g="kaydet">${alan('Şimdiki şifren', 'eski', '', { tur: 'password', oto: 'current-password', en: 100 })}${alan('Yeni şifre', 's1', '', { tur: 'password', oto: 'new-password', en: 100 })}${alan('Yeni şifre, bir daha', 's2', '', { tur: 'password', oto: 'new-password', en: 100 })}<p class="alt">En az 6 harf ya da sayı.</p><div class="dip">${dug('Kaydet', '', { tur: 'submit' })}</div></form>`,
  eylem: { async kaydet(_, v) { if (v.s1 !== v.s2) throw new Hata('İki yeni şifre aynı değil.'); await Veri.sifreDegistir(v.eski, v.s1); haber('Şifren değişti'); git('#/ayarlar'); } }
});
for (const r of ['calisan', 'sahip', 'yonetim']) Object.assign(SAYFA[r], { ayarlar, sifre });
