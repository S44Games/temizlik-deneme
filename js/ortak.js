'use strict';
/* Yazı, tarih, para yardımcıları. Ekrana basılan her değer h`` içinden geçer ve kaçışlanır. */
class Ham { constructor(s) { this.s = s; } toString() { return this.s; } }
const ham = s => new Ham(s);
const esc = s => String(s).replace(/[&<>"'`]/g, k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[k]));
const cev = v => v == null || v === false || v === true ? '' : v instanceof Ham ? v.s : Array.isArray(v) ? v.map(cev).join('') : esc(v);
const h = (p, ...d) => new Ham(p.reduce((a, x, i) => a + cev(d[i - 1]) + x));

/* Kullanıcıya gösterilecek hata */
class Hata extends Error { }
class OturumHatasi extends Hata { }

/* Tarih: 'YYYY-AA-GG' yazısı, cihazın kendi saatine göre */
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const GUNK = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const iki = n => String(n).padStart(2, '0');
const gunYaz = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const gunOku = s => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g, 12); };
const bugun = () => gunYaz(new Date());
const gunEkle = (s, n) => { const d = gunOku(s); d.setDate(d.getDate() + n); return gunYaz(d); };
const gunFark = (a, b) => Math.round((gunOku(a) - gunOku(b)) / 864e5);
const haftaGun = s => (gunOku(s).getDay() + 6) % 7; // 0 = Pazartesi
const haftaBasi = s => gunEkle(s, -haftaGun(s));
const donemi = s => s.slice(0, 7);
const ayAdi = dn => AYLAR[+dn.slice(5, 7) - 1];
const gunAy = s => `${+s.slice(8)} ${ayAdi(s)}`;
const gunUzun = s => `${gunAy(s)} ${GUNLER[haftaGun(s)]}`;
const gunKisa = s => `${gunAy(s)} ${GUNK[haftaGun(s)]}`;
const gunSoz = s => { const f = gunFark(s, bugun()); return f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : f === -1 ? 'Dün' : gunAy(s); };
/* cümle içinde: 'bugün', 'dün'; ay adı büyük kalır */
const kucukGun = s => s.replace(/^(Bugün|Dün|Yarın)/, k => k.toLocaleLowerCase('tr'));
const haftaYaz = (p, son) => { const s = gunEkle(p, son); return donemi(p) === donemi(s) ? `${+p.slice(8)} – ${gunAy(s)}` : `${gunAy(p)} – ${gunAy(s)}`; };
const vadeGunu = (dn, g) => { const [y, a] = dn.split('-').map(Number); return `${dn}-${iki(Math.min(g, new Date(y, a, 0).getDate()))}`; };
const donemEkle = (dn, n) => { const [y, a] = dn.split('-').map(Number), d = new Date(y, a - 1 + n, 1, 12); return `${d.getFullYear()}-${iki(d.getMonth() + 1)}`; };
const ayYil = dn => `${ayAdi(dn)} ${dn.slice(0, 4)}`;
const gunTam = s => `${gunAy(s)} ${s.slice(0, 4)}`; // kayıtlarda yıl hep yazılır
const gunYil = s => s.slice(0, 4) === bugun().slice(0, 4) ? gunAy(s) : gunTam(s);
const sonrakiDonem = dn => { const [y, a] = dn.split('-').map(Number); return a === 12 ? `${y + 1}-01` : `${y}-${iki(a + 1)}`; };

/* Saat: içeride 'SS:DD', ekranda 'SS.DD' */
const dkOku = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
const dkYaz = n => { n = Math.max(0, Math.min(1439, Math.round(n))); return `${iki(Math.floor(n / 60))}:${iki(n % 60)}`; };
const saatY = s => s.replace(':', '.');
const anSaat = t => { const d = new Date(t); return `${iki(d.getHours())}.${iki(d.getMinutes())}`; };
const anGun = t => gunYaz(new Date(t));
const anSoz = t => anGun(t) === bugun() ? `Bugün ${anSaat(t)}` : `${gunSoz(anGun(t))} ${anSaat(t)}`;
const simdiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const sureYaz = ms => { const d = Math.max(1, Math.round(ms / 6e4)); return d < 60 ? `${d} dk` : `${Math.floor(d / 60)} sa${d % 60 ? ` ${d % 60} dk` : ''}`; };

/* Türkçe ekler: 10.18'de, Ayşe'ye, Mehmet'in */
const SAYI_EK = { 1: "'de", 2: "'de", 3: "'te", 4: "'te", 5: "'te", 6: "'da", 7: "'de", 8: "'de", 9: "'da", 10: "'da", 20: "'de", 30: "'da", 40: "'ta", 50: "'de" };
const saatte = s => { s = s.replace(':', '.'); const [a, b] = s.split('.').map(Number), n = b || a; return s + (n === 0 ? "'da" : SAYI_EK[n % 10 || n]); };
const denBeri = dn => { const y = +dn.slice(2, 4); return `${ayYil(dn)}${y ? SAYI_EK[y % 10 || y] || "'de" : "'de"}n beri`; }; // Ekim 2026'dan beri
const sonUnlu = ad => (ad.toLocaleLowerCase('tr').match(/[aıoueiöü]/g) || ['e']).pop();
const unluBiter = ad => /[aıoueiöü]$/.test(ad.toLocaleLowerCase('tr'));
const adaEk = ad => `${ad}'${unluBiter(ad) ? 'y' : ''}${'aıou'.includes(sonUnlu(ad)) ? 'a' : 'e'}`;
const adinEk = ad => `${ad}'${unluBiter(ad) ? 'n' : ''}${{ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[sonUnlu(ad)]}n`;

/* 3'ü, 6'sı, 10'u */
const sayiU = n => n + ({ 1: "'i", 2: "'si", 3: "'ü", 4: "'ü", 5: "'i", 6: "'sı", 7: "'si", 8: "'i", 9: "'u" }[n % 10] || { 10: "'u", 20: "'si", 30: "'u", 40: "'ı", 50: "'si", 60: "'ı", 70: "'i", 80: "'i", 90: "'ı" }[n % 100] || "'ü");
/* Lale Apartmanı'na, Deniz Plaza'ya, B Blok'a; Mehmet'i, A Ekibi'ni */
const iyelikli = ad => /(Apartmanı|Sitesi|Evleri|Konakları|Konutları|Merkezi|Binası|Hanı|Okulu|Ekibi|İşhanı)$/.test(ad);
const yereEk = ad => iyelikli(ad) ? `${ad}'n${'aıou'.includes(sonUnlu(ad)) ? 'a' : 'e'}` : adaEk(ad);
const adiEk = ad => `${ad}'${iyelikli(ad) ? 'n' : unluBiter(ad) ? 'y' : ''}${{ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[sonUnlu(ad)]}`;

/* Para: TL, en çok iki kuruş basamağı */
const yuvar = n => Math.round(n * 100) / 100;
const para = n => yuvar(n).toLocaleString('tr-TR', { minimumFractionDigits: yuvar(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const paraOku = s => {
  const eksi = /^\s*[-−–]/.test(s); // eksi yazılırsa eksi kalır, tutar diye kabul edilmez
  s = String(s).replace(/[^\d.,]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? yuvar(eksi ? -n : n) : 0;
};
/* KDV: tutar KDV dahil ya da hariç yazılabilir; matrah + kdv her zaman toplamı tutar */
const kdvHesap = (tutar, oran, dahil) => { if (dahil) { const matrah = yuvar(tutar / (1 + oran / 100)); return { matrah, kdv: yuvar(tutar - matrah), toplam: yuvar(tutar) }; } const kdv = yuvar(tutar * oran / 100); return { matrah: yuvar(tutar), kdv, toplam: yuvar(tutar + kdv) }; };
const dkSoz = n => n < 60 ? `${n} dk` : `${Math.floor(n / 60)} sa${n % 60 ? ` ${n % 60} dk` : ''}`;

const noYaz = n => String(n).padStart(4, '0');
/* Excel için ; ayraçlı satır. Kişinin yazdığı = + - @ ile başlayan yazı formül sayılmasın diye başına ' konur. */
const csvHucre = v => typeof v === 'number' ? String(yuvar(v)).replace('.', ',') : `"${String(v ?? '').replace(/^(?=\s*[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
const csvYap = satirlar => '\uFEFF' + satirlar.map(s => s.map(csvHucre).join(';')).join('\r\n') + '\r\n';
const listele = l => l.map((x, i) => i ? x.charAt(0).toLocaleLowerCase('tr') + x.slice(1) : x).join(', ');
const rakam = s => String(s).replace(/\D/g, '');
const kodYaz = k => `${k.slice(0, 3)} ${k.slice(3)}`;
const rastgele = n => { const a = new Uint32Array(1), s = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= s); return a[0] % n; };
const kodUret = () => String(rastgele(1e6)).padStart(6, '0');
const jeton = (n = 12) => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[rastgele(31)]).join('');
const kisalt = ad => ad.replace(/ Apartmanı$/, ' Apt.').replace(/ Residence$/, ' Res.').replace(/ Evleri$/, ' Evl.').replace(/ Sitesi$/, '');
const basHarf = ad => ad.trim().split(/\s+/).slice(0, 2).map(x => x[0]?.toLocaleUpperCase('tr') || '').join('');
const telTemiz = t => rakam(t).replace(/^90(?=\d{10}$)/, '').replace(/^0/, '');
const telYaz = t => { const r = telTemiz(t); return r.length === 10 ? `0${r.slice(0, 3)} ${r.slice(3, 6)} ${r.slice(6, 8)} ${r.slice(8)}` : String(t).trim(); };
