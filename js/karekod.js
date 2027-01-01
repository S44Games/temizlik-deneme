'use strict';
/* Kendi kare kod (QR) yazıcımız: bayt kipi, M düzeyi, sürüm 1-10 (213 bayta kadar). */
const KareKod = (() => {
  // sürüm: [blok başına düzeltme baytı, [blok sayısı, veri baytı]...]
  const M = [0, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
  const HIZA = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const US = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { US[i] = US[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
  const carp = (a, b) => a && b ? US[LOG[a] + LOG[b]] : 0;

  function duzeltme(veri, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const y = new Array(g.length + 1).fill(0); g.forEach((k, j) => { y[j] ^= k; y[j + 1] ^= carp(k, US[i]); }); g = y; }
    const r = new Array(n).fill(0);
    for (const b of veri) { const k = b ^ r.shift(); r.push(0); for (let j = 0; j < n; j++) r[j] ^= carp(g[j + 1], k); }
    return r;
  }
  function baytlar(metin) {
    const v = [...new TextEncoder().encode(metin)];
    const kap = s => M[s].slice(1).reduce((t, [a, b]) => t + a * b, 0);
    let s = 1; while (s <= 10 && 4 + (s < 10 ? 8 : 16) + v.length * 8 > kap(s) * 8) s++;
    if (s > 10) throw new Error('Kare koda sığmadı');
    const bit = [], ek = (n, u) => { for (let i = u - 1; i >= 0; i--) bit.push(n >> i & 1); };
    ek(4, 4); ek(v.length, s < 10 ? 8 : 16); v.forEach(b => ek(b, 8));
    const top = kap(s) * 8;
    ek(0, Math.min(4, top - bit.length)); while (bit.length % 8) bit.push(0);
    for (let i = 0; bit.length < top; i++) ek(i % 2 ? 0x11 : 0xec, 8);
    const d = []; for (let i = 0; i < top; i += 8) d.push(parseInt(bit.slice(i, i + 8).join(''), 2));
    const bl = [], dz = []; let y = 0;
    for (const [a, b] of M[s].slice(1)) for (let i = 0; i < a; i++) { const p = d.slice(y, y += b); bl.push(p); dz.push(duzeltme(p, M[s][0])); }
    const son = [];
    for (let i = 0; i < Math.max(...bl.map(x => x.length)); i++) bl.forEach(x => i < x.length && son.push(x[i]));
    for (let i = 0; i < M[s][0]; i++) dz.forEach(x => son.push(x[i]));
    return [s, son];
  }
  const ORTU = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];

  function matris(metin) {
    const [s, veri] = baytlar(metin), n = 17 + 4 * s;
    const m = Array.from({ length: n }, () => new Array(n).fill(0)), dolu = Array.from({ length: n }, () => new Array(n).fill(false));
    const koy = (y, x, v) => { if (y >= 0 && x >= 0 && y < n && x < n) { m[y][x] = v ? 1 : 0; dolu[y][x] = true; } };
    for (const [Y, X] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const u = Math.max(Math.abs(y - 3), Math.abs(x - 3)); koy(Y + y, X + x, u !== 2 && u !== 4); }
    for (const Y of HIZA[s]) for (const X of HIZA[s]) {
      if ((Y === 6 && X === 6) || (Y === 6 && X === n - 7) || (Y === n - 7 && X === 6)) continue;
      for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) koy(Y + y, X + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    }
    for (let i = 8; i < n - 8; i++) { koy(6, i, i % 2 === 0); koy(i, 6, i % 2 === 0); }
    const bicim = o => { // M düzeyi = 00
      let r = o; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537;
      const b = (o << 10 | r) ^ 0x5412, al = i => b >> i & 1;
      for (let i = 0; i <= 5; i++) koy(i, 8, al(i));
      koy(7, 8, al(6)); koy(8, 8, al(7)); koy(8, 7, al(8));
      for (let i = 9; i < 15; i++) koy(8, 14 - i, al(i));
      for (let i = 0; i < 8; i++) koy(8, n - 1 - i, al(i));
      for (let i = 8; i < 15; i++) koy(n - 15 + i, 8, al(i));
      koy(n - 8, 8, 1);
    };
    bicim(0);
    if (s >= 7) { let r = s; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = s << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); koy(c, a, b >> i & 1); koy(a, c, b >> i & 1); } }
    let i = 0;
    for (let sag = n - 1; sag > 0; sag -= 2) {
      if (sag === 6) sag = 5;
      for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
        const x = sag - j, y = (sag + 1 & 2) === 0 ? n - 1 - k : k;
        if (!dolu[y][x]) { m[y][x] = i < veri.length * 8 ? veri[i >> 3] >> 7 - (i & 7) & 1 : 0; i++; }
      }
    }
    const ortule = o => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!dolu[y][x] && ORTU[o](y, x) === 0) m[y][x] ^= 1; };
    const ceza = () => {
      let c = 0, kara = 0;
      const sat = al => { for (let y = 0; y < n; y++) { let u = 1, z = ''; for (let x = 0; x < n; x++) { const v = al(y, x); z += v; if (x && v === al(y, x - 1)) { u++; if (u === 5) c += 3; else if (u > 5) c++; } else u = 1; } for (let x = 0; x + 11 <= n; x++) { const p = z.slice(x, x + 11); if (p === '10111010000' || p === '00001011101') c += 40; } } };
      sat((y, x) => m[y][x]); sat((y, x) => m[x][y]);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { kara += m[y][x]; if (y && x && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) c += 3; }
      return c + Math.floor(Math.abs(kara * 20 - n * n * 10) / (n * n)) * 10;
    };
    let iyi = 0, az = Infinity;
    for (let o = 0; o < 8; o++) { ortule(o); bicim(o); const c = ceza(); if (c < az) { az = c; iyi = o; } ortule(o); }
    ortule(iyi); bicim(iyi);
    return m;
  }
  /* SVG; kenarda 4 kare boşluk, her zaman beyaz zemin */
  function svg(metin, genislik) {
    const m = matris(metin), n = m.length; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) { let u = 1; while (x + u < n && m[y][x + u]) u++; d += `M${x} ${y}h${u}v1h-${u}z`; x += u; }
    return ham(`<svg class="karekod" viewBox="-4 -4 ${n + 8} ${n + 8}"${genislik ? ` width="${genislik}" height="${genislik}"` : ''} shape-rendering="crispEdges" role="img" aria-label="Kare kod"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z"/><path fill="#000" d="${d}"/></svg>`);
  }
  const kapiAdresi = k => location.href.split('#')[0].split('?')[0].replace(/index\.html$/, location.protocol === 'file:' ? 'index.html' : '') + '#kapi=' + k;
  return { matris, svg, kapiAdresi };
})();
