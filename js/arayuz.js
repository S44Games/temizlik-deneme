'use strict';
/* Yönlendirme, ortak parçalar, pencereler. Sayfa = async (parça) => ({ baslik, html, eylem, ... }) */
const SAYFA = { acik: {}, calisan: {}, sahip: {}, yonetim: {} };
const ANA = { calisan: '#/bugun', sahip: '#/bugun', yonetim: '#/firmalar' };
const MENU = {
  calisan: {},
  sahip: {
    yan: [['bugun', 'ev', 'Ana sayfa'], ['plan', 'takvim', 'Takvim'], ['siteler', 'bina', 'Binalarım'], ['alacak', 'cuz', 'Alacaklarım'], ['gecmis', 'fatura', 'Ödeme geçmişi'], ['hesap', 'grafik', 'Gelir gider'], ['makbuzlar', 'yaz', 'Makbuz ve fatura'], ['rapor', 'not', 'Aylık rapor'], ['ekip', 'ekip', 'Çalışanlarım'], ['eksikler', 'kutu', 'Eksik malzemeler'], ['bildirim', 'zil', 'Bildirimler'], ['profil', 'kalem', 'Firma bilgilerim'], ['uyelik', 'kart', 'Üyeliğim'], ['ayarlar', 'ayar', 'Ayarlar']]
  },
  yonetim: { nav: [['firmalar', 'bina', 'Firmalar'], ['odemeler', 'para', 'Ödemeler'], ['paketler', 'kart', 'Paketler'], ['destek', 'destek', 'Destek'], ['ayarlar', 'ayar', 'Ayarlar']] }
};
MENU.yonetim.yan = MENU.yonetim.nav;

const kok = document.getElementById('kok');
let ben = null, simdiki = null, sira = 0, sonHtml = '';
const git = y => { if (location.hash === y) ciz(); else location.hash = y; };
const degistir = y => { history.replaceState(null, '', y); ciz(); };
const parcala = () => location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return ''; } });

/* ---------- ortak parçalar ---------- */
const ust = ({ ad, alt, geri, sag }) => h`<header class="ust ${geri && 'gerili'}">${geri && h`<a class="geri" href="${geri}">${ic('geri', 26)}Geri</a>`}${ad && h`<div class="basl"><h1 tabindex="-1">${ad}</h1>${alt && h`<small class="rak">${alt}</small>`}</div>`}${sag && h`<div class="ustsag">${sag}</div>`}</header>`;
const yuv = (s, ad, yol, sayi) => h`<a class="ustd" href="${yol}"${sayi ? h` data-sayi="${sayi > 99 ? '99+' : sayi}" aria-label="${ad}, ${sayi} yeni"` : ''}>${ic(s, 24)}${ad}</a>`;
const yuvD = (s, ad, e) => h`<button type="button" class="ustd" data-e="${e}">${ic(s, 24)}${ad}</button>`;
const araY = t => `tel:+90${telTemiz(t)}`;
const ara = (t, kisi) => t && h`<a class="ustd" href="${araY(t)}" aria-label="${kisi || 'Ofisi'} ara">${ic('tel', 24)}${kisi ? 'Ara' : 'Ofisi ara'}</a>`;
const et = (s, c, st) => h`<span class="sag et ${c}" ${st && h`style="${st}"`}>${s}</span>`;
/* gecikme rengi: saati gelince sarı, dakika geçtikçe turuncu, yarım saatte kıpkırmızı */
const GEC_RENK = [[244, 200, 50], [246, 160, 45], [240, 102, 42], [220, 31, 31]];
const gecRenk = dk => { const x = Math.min(3, Math.max(0, dk) / 10), a = Math.min(2, Math.floor(x)), r = GEC_RENK[a].map((c, n) => Math.round(c + (GEC_RENK[a + 1][n] - c) * (x - a))); return `background:rgb(${r.join(',')});color:${dk < 28 ? '#151515' : '#fff'}`; };
const gecSoz = i => i.tarih < bugun() ? 'Yapılmadı' : i.gecDk < 1 ? 'Saati geldi' : `${dkSoz(i.gecDk)} geçti`;
const dug = (ad, e, o = {}) => h`<button class="dug ${o.c || ''}" ${o.tur ? h`type="${o.tur}"` : h`type="button" data-e="${e}"`} ${o.id && h`data-id="${o.id}"`}>${o.ic && ic(o.ic, 28)}<span>${ad}</span></button>`;
const dugY = (ad, yol, o = {}) => h`<a class="dug ${o.c || ''}" href="${yol}">${o.ic && ic(o.ic, 28)}<span>${ad}</span></a>`;
const mini = (ad, e, o = {}) => h`<button type="button" class="mini ${o.c || ''}" data-e="${e}" ${o.id && h`data-id="${o.id}"`}>${o.ic && ic(o.ic, 21)}${ad}</button>`;
const miniY = (ad, yol, o = {}) => h`<a class="mini ${o.c || ''}" href="${yol}" ${o.dis && ham('target="_blank" rel="noopener noreferrer"')}>${o.ic && ic(o.ic, 21)}${ad}</a>`;
let alanNo = 0;
const alan = (etiket, ad, deger = '', o = {}) => { const n = `a${++alanNo}`; return h`<div><label class="etk" for="${n}">${etiket}</label>${o.cok ? h`<textarea class="alan" id="${n}" name="${ad}" maxlength="${o.en || 500}" placeholder="${o.ip || ''}">${deger}</textarea>` : h`<input class="alan ${o.c || ''}" id="${n}" name="${ad}" type="${o.tur || 'text'}" value="${deger}" maxlength="${o.en || 120}" placeholder="${o.ip || ''}" ${o.mod && h`inputmode="${o.mod}"`} autocomplete="${o.oto || 'off'}" ${o.max && h`max="${o.max}"`} ${o.ham && ham('autocapitalize="none" spellcheck="false"')}>`}</div>`; };
const secim = (etiket, ad, liste, deger, o = {}) => { const n = `a${++alanNo}`; return h`<div>${etiket && h`<label class="etk" for="${n}">${etiket}</label>`}<select class="alan" id="${n}" name="${ad}" ${!etiket && h`aria-label="${o.ad || ad}"`} ${o.d && h`data-d="${o.d}"`}>${o.bos && h`<option value="">${o.bos}</option>`}${liste.map(([v, a]) => h`<option value="${v}" ${String(v) === String(deger) && ham('selected')}>${a}</option>`)}</select></div>`; };
const SAATLER = Array.from({ length: 96 }, (_, i) => dkYaz(i * 15));
const saatSec = (etiket, ad, deger, o) => secim(etiket, ad, [...new Set([...SAATLER, deger])].sort().map(s => [s, saatY(s)]), deger, o);
const gunSec = (etiket, ad, deger, gunSay = 60, o = {}) => secim(etiket, ad, Array.from({ length: gunSay }, (_, i) => gunEkle(bugun(), i + (o.bas || 0))).map(t => [t, t === bugun() ? 'Bugün' : gunKisa(t)]), deger, o);
const cipler = (ad, liste, secili, o = {}) => h`<div class="cips ${o.c || ''}" data-ad="${ad}" ${o.tek && ham('data-tek')} ${o.d && h`data-d="${o.d}"`} role="group" aria-label="${o.ad || ad}">${liste.map(([v, a]) => h`<button type="button" class="cip" data-sec="${v}" aria-pressed="${[].concat(secili ?? []).map(String).includes(String(v)) ? 'true' : 'false'}">${a}</button>`)}${o.yaz && h`<button type="button" class="cip ek" data-yaz="${o.yaz}">+ Yaz</button>`}</div>`;
const anahtar = (ad, v, o = {}) => h`<button type="button" class="an" role="switch" aria-checked="${v ? 'true' : 'false'}" data-an="${ad}" aria-label="${o.ad || ad}" ${o.d && h`data-d="${o.d}"`} ${o.id && h`data-id="${o.id}"`}></button>`;
const bosluk = (metin, d) => h`<div class="bosluk"><div>${metin}</div>${d}</div>`;
const fotoKutu = (f, e = 'foto') => h`<button type="button" class="foto" data-e="${e}" data-id="${f.id}" aria-label="${f.etiket} fotoğrafını büyüt">${fotoIc(f)}<span class="rak">${f.etiket} ${anSaat(f.an)}</span></button>`;

/* ay, hafta gibi ileri geri geçişler: yol boşsa düğme soluk durur */
const gecis = (ad, once, sonra, ne = '') => h`<div class="gecis"><div class="ad bb orta">${ad}</div><div class="iki">${[[once, 'Önceki', true], [sonra, 'Sonraki', false]].map(([y, a, sol]) => y ? h`<a class="mini" href="${y}" aria-label="${a}${ne && ` ${ne}`}">${sol && ic('geri', 21)}${a}${!sol && ic('ileri', 21)}</a>` : h`<span class="mini soluk" aria-hidden="true">${sol && ic('geri', 21)}${a}${!sol && ic('ileri', 21)}</span>`)}</div></div>`;
/* ana sayfanın üstü: selam, bugünün halkası */
const selam = () => { const s = new Date().getHours(); return s < 5 ? 'İyi geceler' : s < 12 ? 'Günaydın' : s < 18 ? 'İyi günler' : 'İyi akşamlar'; };
const halka = (n, t) => h`<div class="halka" role="img" aria-label="${t} işten ${n} tanesi bitti"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/>${n > 0 && h`<circle class="dolu" cx="18" cy="18" r="15" stroke-dasharray="${(94.25 * n / t).toFixed(1)} 95"/>`}</svg><b>${n}</b></div>`;
const hero = ({ ad, gun, n, t, sag }) => h`<header class="hero"><div class="hs"><div><div class="gunu">${gun}</div><h1 tabindex="-1">${ad}</h1></div>${sag}</div><div class="hdu">${t > 0 && halka(n, t)}<p>${t ? h`Bugün ${t} iş var.<br>${!n ? 'Henüz biten yok.' : n >= t ? 'Hepsi bitti.' : `${sayiU(n)} bitti.`}` : 'Bugün iş yok.'}</p></div></header>`;
const ktu = (renk, i, ad, alt, yol) => h`<a class="ktu" href="${yol}"><span class="si ${renk}">${ic(i, 34)}</span><div><div class="n">${ad}</div><div class="r rak">${alt}</div></div></a>`;
const ktuEn = (renk, i, ad, alt, yol) => h`<a class="ktu en" href="${yol}"><span class="si ${renk}">${ic(i, 34)}</span><div><div class="n">${ad}</div><div class="r">${alt}</div></div><span class="ok2">${ic('ileri', 26)}</span></a>`;

/* ekrandaki alanları topla */
function topla(kk) {
  const v = {};
  kk.querySelectorAll('[name]').forEach(a => { v[a.name] = a.value; });
  kk.querySelectorAll('[data-ad]').forEach(g => { const s = [...g.querySelectorAll('[data-sec][aria-pressed=true]')].map(x => x.dataset.sec); v[g.dataset.ad] = 'tek' in g.dataset ? s[0] || '' : s; });
  kk.querySelectorAll('[data-an]').forEach(a => { v[a.dataset.an] = a.getAttribute('aria-checked') === 'true'; });
  return v;
}

/* ---------- haber ve pencere ---------- */
function haber(metin, kirmizi) {
  const k = document.getElementById('haberler'), d = document.createElement('div');
  d.className = 'haber' + (kirmizi ? ' kirm' : ''); d.innerHTML = h`${ic(kirmizi ? 'uyari' : 'ok', 22)}<span>${metin}</span>`.s;
  (([...document.querySelectorAll('dialog[open]')].pop()) || document.body).append(k); // açık pencerenin arkasında kalmasın
  k.replaceChildren(d); setTimeout(() => d.remove(), kirmizi ? 5200 : 3200);
}
function hataGoster(e) {
  if (e instanceof OturumHatasi) { ben = null; oturumBitti(e.message); return; }
  if (e instanceof Hata) haber(e.message, true); else { console.error(e); haber('Bir sorun oldu, tekrar dene.', true); }
}
const haberiKurtar = d => { const k = document.getElementById('haberler'); if (d.contains(k)) document.body.append(k); };
async function oturumBitti(mesaj) { await Veri.cikis().catch(() => { }); ben = null; document.querySelectorAll('dialog').forEach(d => d.close()); if (mesaj) haber(mesaj, true); git('#/giris'); }
/* pencere(içerik, eylemler) → kapanınca sonuç. eylem işlevi bir değer döndürürse pencere onunla kapanır. */
function pencere(icerik, eylem = {}, sinif = '') {
  return new Promise(coz => {
    const d = document.createElement('dialog'); d.className = sinif; d.innerHTML = cev(icerik); document.body.append(d);
    const kapat = v => { d.sonuc = v; d.close(); };
    d.eylem = { kapat: () => kapat(undefined), ...eylem }; d.kapat = kapat;
    d.addEventListener('click', o => { if (o.target === d) { const k = d.getBoundingClientRect(); if (o.clientX < k.left || o.clientX > k.right || o.clientY < k.top || o.clientY > k.bottom) kapat(undefined); } });
    d.addEventListener('close', () => { haberiKurtar(d); d.remove(); coz(d.sonuc); }); d.showModal();
  });
}
const sor = (baslik, metin, evet, c = '') => pencere(h`<div class="ic2"><h2>${baslik}</h2>${metin && h`<p>${metin}</p>`}${dug(evet, 'evet', { c: 'kisa ' + c })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`, { evet: () => true });
const yazSor = (baslik, deger = '', o = {}) => pencere(h`<form data-g="tamam"><h2>${baslik}</h2>${alan(o.etiket || 'Yaz', 'v', deger, o)}${dug(o.evet || 'Tamam', '', { c: 'kisa', tur: 'submit' })}${o.sil && dug(o.sil, 'sil', { c: 'bos kisa' })}${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</form>`, { tamam: (_, v) => v.v.trim() || undefined, sil: () => null });
const buyut = f => pencere(h`<div class="ic2"><div class="cer">${fotoIc(f)}</div><div class="sat" style="padding:0 6px"><div><div class="ad">${f.etiket}</div><div class="rak">${anSoz(f.an)}</div></div><button class="mini sag" data-e="kapat" style="background:none;border-color:#90a6ae">Kapat</button></div></div>`, {}, 'buyukfoto');
async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); } catch { const t = document.createElement('textarea'); t.value = metin; (document.querySelector('dialog[open]') || document.body).append(t); t.select(); const o = document.execCommand('copy'); t.remove(); if (!o) { haber('Kopyalanamadı. Yazıyı seçip kopyala.', true); return; } }
  haber('Kopyalandı');
}
const wpY = (tel, metin) => `https://wa.me/${telTemiz(tel).length === 10 ? '90' + telTemiz(tel) : ''}?text=${encodeURIComponent(metin)}`;
/* ID ve tek kullanımlık kod, yalnız bu an görünür */
const kodPenceresi = ({ id, kod, ad }, tel, kim) => {
  const metin = `Merhaba. Avucumda için giriş bilgin:\nID: ${id}\nİlk giriş kodu: ${kodYaz(kod)}\nKod bir kez çalışır, şifreni kendin belirlersin.`;
  return pencere(h`<div class="ic2"><h2>${ad}</h2><div class="kart vur orta"><div class="iki"><div><div class="alt">${kim}</div><div class="kod rak" id="yeniId">${id}</div></div><div><div class="alt">İlk giriş kodu</div><div class="kod rak" id="yeniKod">${kodYaz(kod)}</div></div></div><p class="alt" style="margin-top:9px">Kod bir kez çalışır, şifresini kendi belirler. Bu kodu bir daha göremezsin.</p></div>${dug('Kopyala', 'kopya', { c: 'kisa', ic: 'kopya' })}<a class="dug bos kisa" href="${wpY(tel, metin)}" target="_blank" rel="noopener noreferrer">${ic('wp', 22)}WhatsApp’ta aç</a>${dug('Tamam', 'kapat', { c: 'bos kisa' })}</div>`, { kopya: () => { kopyala(metin); } });
};

/* ---------- çizim ---------- */
const KABUK = (rol, ic2, sec, s) => {
  const m = MENU[rol], no = { bildirim: s?.bildirim, eksikler: s?.eksik, destek: s?.destek };
  return h`<div class="uyg ${rol} ${(sec || rol !== 'yonetim') && 'navli'}">${m.yan && h`<nav class="yan" aria-label="Sayfalar"><div class="mar">${logo(44)}<span>${rol === 'yonetim' ? 'Yönetim' : ben.firmaAd}</span></div>${m.yan.map(([y, i, a]) => h`<a href="#/${y}" class="${sec === y && 'sec'}" ${sec === y && ham('aria-current="page"')}>${ic(i)}${a}${no[y] ? h`<span class="say">${no[y]}</span>` : ''}</a>`)}${rol === 'sahip' && h`<button type="button" class="yr" data-yardim>${ic('soru')}Yardım</button>`}</nav>`}<main class="ana">${ic2}</main>${rol !== 'yonetim' ? h`<nav class="altb" aria-label="Ana sayfa ve yardım">${parcala()[0] !== 'bugun' && !ben.paketsiz && !ben.bitti && h`<a class="altd" href="#/bugun">${ic('ev', 26)}Ana sayfa</a>`}<button type="button" class="altd" data-yardim>${ic('soru', 27)}Yardım</button></nav>` : sec && h`<nav class="nav" aria-label="Sayfalar">${m.nav.map(([y, i, a]) => h`<a href="#/${y}" class="${sec === y && 'sec'}" ${sec === y && ham('aria-current="page"')}>${ic(i, 27)}${a}</a>`)}</nav>`}</div>`;
};
/* sayfa geçişinin yönü: daha önce gelinen sayfaya dönülüyorsa geri */
const gecYol = [];
function gecis2(tazele) {
  const y = location.hash, i = gecYol.lastIndexOf(y); if (tazele || gecYol[gecYol.length - 1] === y) { delete kok.dataset.gec; return; }
  const geri = i >= 0; if (geri) gecYol.length = i + 1; else gecYol.push(y);
  kok.dataset.gec = geri ? 'geri' : 'ileri';
}
async function ciz(tazele) {
  const no = ++sira, [ad = '', ...p] = parcala();
  try {
    if (!tazele && location.hash.startsWith('#davet=')) { degistir(`#/davet/${location.hash.slice(7)}`); return; }
    if (!tazele && location.hash.startsWith('#kapi=')) { await kapiGeldi(location.hash.slice(6)); return; }
    ben = Veri.oturumVar() ? await Veri.ben() : null;
    const rol = ad === 'davet' ? 'acik' : ben?.rol || 'acik', S = SAYFA[rol];
    let f = S[ad];
    if (rol === 'sahip' && ben.paketsiz && !['paket', 'onay', 'ayarlar', 'sifre', 'yardim', 'destek'].includes(ad)) { degistir('#/paket'); return; }
    if (ben?.bitti && rol !== 'acik' && rol !== 'yonetim' && !(rol === 'sahip' && ['uyelik', 'uyelikodeme', 'paket', 'gecmis', 'kayit'].includes(ad)) && !['ayarlar', 'sifre', 'yardim', ...(rol === 'sahip' ? ['destek'] : [])].includes(ad)) { if (rol === 'sahip') { degistir('#/uyelik'); return; } f = async () => ({ baslik: 'Üyelik bitti', html: h`${ust({ ad: ben.firmaAd })}<div class="govde">${bosluk('Firmanın üyeliği bitti. Şirket sahibine söyle, yenileyince kaldığın yerden devam edersin.')}</div>` }); }
    if (!f) { const y = rol === 'acik' ? '#/giris' : ANA[rol]; if (location.hash !== y) { degistir(y); return; } f = S[rol === 'acik' ? 'giris' : ANA[rol].slice(2)]; }
    const s = await f(...p), say = rol === 'sahip' ? await Veri.sahip.sayilar() : rol === 'yonetim' ? { destek: await Veri.yonetim.destekSayi() } : null;
    if (no !== sira) { s.birak?.(); return; }
    const html = rol === 'acik' ? cev(s.html) : KABUK(rol, s.html, s.nav, say).s, ayni = html.replace(/(id|for)="a\d+"/g, '');
    if (tazele && ayni === sonHtml) { simdiki = { ...s, ad }; return; }
    if (!tazele) simdiki?.birak?.();
    const y = scrollY; sonHtml = ayni; gecis2(tazele); kok.innerHTML = html; simdiki = { ...s, ad };
    document.title = s.baslik ? `${s.baslik} – Avucumda` : 'Avucumda';
    if (tazele) scrollTo(0, y); else { scrollTo(0, 0); kok.querySelector('h1')?.focus({ preventScroll: true }); }
    s.hazir?.(kok);
  } catch (e) {
    if (no !== sira) return;
    if (e instanceof OturumHatasi) { await oturumBitti(e.message); return; }
    if (!(e instanceof Hata)) console.error(e);
    if (tazele) return;
    const ic2 = h`<header class="ust"><h1 tabindex="-1">Açılamadı</h1></header><div class="govde">${bosluk(e instanceof Hata ? e.message : 'Bu sayfa açılamadı. Tekrar dene.', h`<a class="dug kisa" href="#/">Başa dön</a>`)}</div>`;
    kok.innerHTML = ben ? KABUK(ben.rol, ic2, '', null).s : h`<div class="uyg">${ic2}</div>`.s; sonHtml = ''; simdiki = null;
  }
}
/* Kendiliğinden tazeleme: yalnız liste sayfaları, kullanıcı yazı yazmıyorken */
const tazele = () => { if (simdiki?.canli && !document.hidden && !document.querySelector('.gosteri') && !document.querySelector('dialog[open]') && !kok.contains(document.activeElement?.closest('input,textarea,select'))) ciz(true); };

/* ---------- olaylar ---------- */
async function calistir(adi, o, el) {
  const d = el.closest('dialog'), f = (d?.eylem || simdiki?.eylem || {})[adi]; if (!f || el.dataset.mesgul) return;
  el.dataset.mesgul = 1; const dd = el.tagName === 'FORM' ? el.querySelector('[type=submit]') : el; if (dd?.tagName === 'BUTTON' && !dd.dataset.an) dd.disabled = true;
  try { const r = await f(el, topla(d || kok), o); if (d?.isConnected && r !== undefined) d.kapat(r); }
  catch (e) { hataGoster(e); } finally { delete el.dataset.mesgul; if (dd?.tagName === 'BUTTON') dd.disabled = false; }
}
document.addEventListener('click', async o => {
  const el = o.target.closest('[data-sec],[data-an],[data-yaz],[data-e]'); if (!el) return;
  if (el.dataset.yaz !== undefined) { const g = el.closest('[data-ad]'), v = await yazSor(el.dataset.yaz, '', { en: 40 }); if (!v) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'cip'; b.dataset.sec = v; b.textContent = v; b.setAttribute('aria-pressed', 'false'); el.before(b); b.click(); return g; }
  if (el.dataset.sec !== undefined) { const g = el.closest('[data-ad]'), v = el.getAttribute('aria-pressed') === 'true'; if ('tek' in g.dataset) g.querySelectorAll('[data-sec]').forEach(x => x.setAttribute('aria-pressed', x === el)); else el.setAttribute('aria-pressed', !v); if (g.dataset.d) calistir(g.dataset.d, o, g); return; }
  if (el.dataset.an !== undefined) { const v = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', v); if (el.dataset.d) calistir(el.dataset.d, o, el); return; }
  calistir(el.dataset.e, o, el);
});
document.addEventListener('submit', o => { o.preventDefault(); if (o.target.dataset.g) calistir(o.target.dataset.g, o, o.target); });
document.addEventListener('change', o => { const el = o.target.closest('select[data-d],input[data-d]'); if (el) calistir(el.dataset.d, o, el); });
document.addEventListener('input', o => { const el = o.target.closest('input[data-i]'), f = el && simdiki?.eylem?.[el.dataset.i]; if (f) f(el); }); // arama kutusu, yazdıkça
/* iş listesi sayfasında kutuya basınca sayfa yeniden çizilmeden işaretlenir */
addEventListener('hashchange', () => { document.querySelectorAll('dialog').forEach(d => d.close()); ciz(); });

/* ---------- yol tarifi: telefonun kendi harita uygulaması açılır. Uygulama kimsenin yerini okumaz, yalnız yazılan adresi verir. ---------- */
const TELEFON = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'apple' : /Android/.test(navigator.userAgent) ? 'android' : '';
const HARITA = {
  apple: ['Apple Haritalar', 'iPhone’un kendi haritası', a => `https://maps.apple.com/?daddr=${a}&dirflg=d`],
  google: ['Google Haritalar', 'Yolu hemen çizer', a => `https://www.google.com/maps/dir/?api=1&destination=${a}&travelmode=driving`],
  waze: ['Waze', 'Telefonunda kuruluysa', a => `https://waze.com/ul?q=${a}&navigate=yes`],
  yandex: ['Yandex Haritalar', 'Adresi açar, sen Rota’ya basarsın', a => `https://yandex.com.tr/harita/?text=${a}`],
  telefon: ['Telefonumdaki başka harita', 'Telefon sana sorar', a => `geo:0,0?q=${a}`]
};
const haritalar = () => TELEFON === 'apple' ? ['apple', 'google', 'waze', 'yandex'] : TELEFON === 'android' ? ['google', 'waze', 'yandex', 'telefon'] : ['google', 'yandex'];
const haritam = () => { try { const k = localStorage.getItem('temizlik_harita'); return haritalar().includes(k) ? k : ''; } catch { return ''; } };
const haritaYol = (k, adres) => HARITA[k][2](encodeURIComponent(adres.replace(/\s+/g, ' ').trim()));
const DIS_BAG = k => k !== 'telefon' && ham('target="_blank" rel="noopener noreferrer"');
/* harita seçilmişse doğrudan açan bağlantı, seçilmemişse soran düğme */
const yolBag = (adres, c, icerik) => { const k = haritam(); return k ? h`<a class="${c}" href="${haritaYol(k, adres)}" ${DIS_BAG(k)}>${icerik}</a>` : h`<button type="button" class="${c}" data-harita="${adres}">${icerik}</button>`; };
const yolDug = (adres, c = 'bos kisa') => yolBag(adres, `dug ${c}`, h`${ic('tarif', 27)}<span>Yol tarifi al</span>`);
const yolKart = adres => adres && h`<section class="kart yolk">${yolBag(adres, 'sat', h`<span class="yana">${ic('yer', 29)}</span><span><span class="alt sol">Adres</span><span class="ad adr">${adres}</span></span>`)}${yolDug(adres)}${haritam() && h`<button type="button" class="bagl" data-harita="${adres}">${HARITA[haritam()][0]} açılır. Değiştir</button>`}</section>`;
function haritaSor(adres = '') {
  const sec = haritam(), d = pencere(h`<div class="ic2"><h2>Hangi harita açılsın?</h2><p class="alt b">Birini seç, bundan sonra hep o açılır.</p><div class="harl">${haritalar().map(k => { const [a, b] = HARITA[k], i = h`${ic(k === sec ? 'ok' : 'yer', 27)}<span>${a}<span class="alt sol ince">${b}</span></span><span class="ok2">${ic('ileri', 23)}</span>`; return adres ? h`<a class="bag" data-hsec="${k}" href="${haritaYol(k, adres)}" ${DIS_BAG(k)}>${i}</a>` : h`<button type="button" class="bag" data-hsec="${k}">${i}</button>`; })}</div>${dug('Vazgeç', 'kapat', { c: 'bos kisa' })}</div>`);
  return d;
}
document.addEventListener('click', o => {
  const s = o.target.closest('[data-hsec]'), b = o.target.closest('[data-harita]');
  if (s) { try { localStorage.setItem('temizlik_harita', s.dataset.hsec); } catch { } setTimeout(() => { s.closest('dialog')?.kapat(); ciz(true); }, 60); }
  else if (b) { o.preventDefault(); haritaSor(b.dataset.harita); }
});
