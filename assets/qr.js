/* JikelTech — générateur de QR code (octets, correction L, versions 1 à 10 : jusqu'à 271 caractères). Aucun envoi : tout se fait sur l'appareil. */
(() => {
  'use strict';
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function rs(data, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); g.forEach((c, j) => { ng[j] ^= c; ng[j + 1] ^= mul(c, EXP[i]); }); g = ng; }
    const r = new Array(n).fill(0);
    data.forEach((d) => { const f = d ^ r[0]; r.shift(); r.push(0); if (f) for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); });
    return r;
  }
  // version : [mots de code au total, mots de correction par bloc, blocs de n données [[nb, taille]...]]
  const V = [null,
    [26, 7, [[1, 19]]], [44, 10, [[1, 34]]], [70, 15, [[1, 55]]], [100, 20, [[1, 80]]], [134, 26, [[1, 108]]],
    [172, 18, [[2, 68]]], [196, 20, [[2, 78]]], [242, 24, [[2, 97]]], [292, 30, [[2, 116]]], [346, 18, [[2, 68], [2, 69]]]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  function bchFormat(d) { let v = d << 10; for (let i = 14; i >= 10; i--) if (v & (1 << i)) v ^= 0x537 << (i - 10); return ((d << 10) | v) ^ 0x5412; }
  function bchVersion(ver) { let v = ver << 12; for (let i = 17; i >= 12; i--) if (v & (1 << i)) v ^= 0x1f25 << (i - 12); return (ver << 12) | v; }
  const MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => (((r / 2) | 0) + ((c / 3) | 0)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];

  function encode(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let ver = 0;
    for (let v = 1; v <= 10; v++) { const cap = V[v][2].reduce((s, b) => s + b[0] * b[1], 0); if (bytes.length + (v < 10 ? 2 : 3) <= cap) { ver = v; break; } }
    if (!ver) return null;
    const info = V[ver], cap = info[2].reduce((s, b) => s + b[0] * b[1], 0);
    const bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
    for (let i = 0; i < 4 && bits.length < cap * 8; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; cw.length < cap; p++) cw.push(p % 2 ? 0x11 : 0xec);
    const blocks = []; let k = 0;
    info[2].forEach(([n, sz]) => { for (let i = 0; i < n; i++) { const d = cw.slice(k, k + sz); k += sz; blocks.push({ d, e: rs(d, info[1]) }); } });
    const out = [], maxd = Math.max(...blocks.map((b) => b.d.length));
    for (let i = 0; i < maxd; i++) blocks.forEach((b) => { if (i < b.d.length) out.push(b.d[i]); });
    for (let i = 0; i < info[1]; i++) blocks.forEach((b) => out.push(b.e[i]));
    const n = ver * 4 + 17;
    const base = Array.from({ length: n }, () => new Array(n).fill(null)); // null = libre, 0/1 = réservé (fonction)
    const setF = (r, c, v) => { if (r >= 0 && c >= 0 && r < n && c < n) base[r][c] = v; };
    const finder = (r0, c0) => { for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) { const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)); setF(r0 + r, c0 + c, on ? 1 : 0); } };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    const al = ALIGN[ver];
    al.forEach((ar) => al.forEach((ac) => {
      if (base[ar][ac] !== null) return;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) setF(ar + r, ac + c, Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0);
    }));
    for (let i = 8; i < n - 8; i++) { setF(6, i, i % 2 ? 0 : 1); setF(i, 6, i % 2 ? 0 : 1); }
    setF(n - 8, 8, 1); // module sombre
    const fmtPos = []; // positions des 15 bits de format
    for (let i = 0; i < 15; i++) { fmtPos.push(i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i]); }
    const fmtPos2 = [];
    for (let i = 0; i < 15; i++) { fmtPos2.push(i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8]); }
    [...fmtPos, ...fmtPos2].forEach(([r, c]) => setF(r, c, 0));
    if (ver >= 7) { const vb = bchVersion(ver); for (let i = 0; i < 18; i++) { const bit = (vb >> i) & 1, a = (i / 3) | 0, b = (i % 3) + n - 11; setF(a, b, bit); setF(b, a, bit); } }
    const reserved = base.map((row) => row.map((v) => v !== null));
    // placement des données en zigzag
    const data = [];
    out.forEach((b) => { for (let i = 7; i >= 0; i--) data.push((b >> i) & 1); });
    const place = (mask) => {
      const m = base.map((row) => row.slice());
      let idx = 0, up = true;
      for (let c = n - 1; c > 0; c -= 2) {
        if (c === 6) c--;
        for (let i = 0; i < n; i++) {
          const r = up ? n - 1 - i : i;
          for (let d = 0; d < 2; d++) {
            const cc = c - d;
            if (reserved[r][cc]) continue;
            let bit = idx < data.length ? data[idx] : 0; idx++;
            if (MASKS[mask](r, cc)) bit ^= 1;
            m[r][cc] = bit;
          }
        }
        up = !up;
      }
      const f = bchFormat((1 << 3) | mask); // niveau L = 01
      for (let i = 0; i < 15; i++) { const bit = (f >> i) & 1; m[fmtPos[i][0]][fmtPos[i][1]] = bit; m[fmtPos2[i][0]][fmtPos2[i][1]] = bit; }
      return m;
    };
    const penalty = (m) => {
      let p = 0;
      for (let pass = 0; pass < 2; pass++) for (let a = 0; a < n; a++) {
        let run = 1;
        for (let b = 1; b < n; b++) {
          const x = pass ? m[b][a] : m[a][b], y = pass ? m[b - 1][a] : m[a][b - 1];
          if (x === y) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
        }
      }
      for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) { const v = m[r][c]; if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) p += 3; }
      let dark = 0; m.forEach((row) => row.forEach((v) => { dark += v; }));
      p += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
      return p;
    };
    let best = null, bp = 1e9;
    for (let mk = 0; mk < 8; mk++) { const m = place(mk); const p = penalty(m); if (p < bp) { bp = p; best = m; } }
    return { n, m: best };
  }

  /* Dessine le QR dans un canvas (avec marge blanche) */
  window.JTQR = {
    encode,
    draw(canvas, text, size = 280, fg = '#0B0F0D', bg = '#ffffff') {
      const q = encode(text);
      if (!q) return false;
      const quiet = 4, cells = q.n + quiet * 2, px = Math.max(1, Math.floor(size / cells));
      canvas.width = canvas.height = px * cells;
      const x = canvas.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, canvas.width, canvas.height);
      x.fillStyle = fg;
      for (let r = 0; r < q.n; r++) for (let c = 0; c < q.n; c++) if (q.m[r][c]) x.fillRect((c + quiet) * px, (r + quiet) * px, px, px);
      return true;
    },
  };
})();
