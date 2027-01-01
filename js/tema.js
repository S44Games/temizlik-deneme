'use strict';
// Görünüm: 'acik' | 'koyu' | 'ayni'. Sayfa çizilmeden önce çalışır, göz kırpması olmaz.
const Tema = {
  oku() { try { return localStorage.getItem('tema') || 'ayni'; } catch { return 'ayni'; } },
  yaz(v) { try { localStorage.setItem('tema', v); } catch { /* gizli pencere */ } this.uygula(); },
  uygula() {
    const t = this.oku(), koyu = t === 'koyu' || (t === 'ayni' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('koyu', koyu);
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = koyu ? '#0f1c22' : '#ffffff';
  }
};
Tema.uygula();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => Tema.uygula());
addEventListener('storage', o => { if (o.key === 'tema') Tema.uygula(); });
