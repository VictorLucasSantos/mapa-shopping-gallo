/* Gerador de QR Code (ISO/IEC 18004), modo byte e correção de erro L, sem biblioteca e sem rede.
   MM.qrSvg(texto) devolve o SVG, ou "" quando o texto é longo demais para ler bem numa tela de celular. */
(function (W) {
"use strict";
const MM = W.MM;
const ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28];      // bytes de correção por bloco (versões 1 a 20)
const BLK = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];                           // blocos por versão
const rawBits = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const cap = v => Math.floor(rawBits(v) / 8) - ECC[v] * BLK[v];
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function divisor(n) { const r = Array(n - 1).fill(0).concat(1); let root = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
function resto(data, div) { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); } return r; }
function codewords(bytes, v) {
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, C = cap(v) * 8;
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, C - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xec; bits.length < C; p ^= 0xec ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  const nb = BLK[v], ne = ECC[v], raw = Math.floor(rawBits(v) / 8), curtos = nb - raw % nb, len = Math.floor(raw / nb), div = divisor(ne), blocos = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + len - ne + (i < curtos ? 0 : 1)); k += d.length; const e = resto(d, div); if (i < curtos) d.push(null); blocos.push(d.concat(e)); }
  const out = []; for (let i = 0; i < blocos[0].length; i++) blocos.forEach(b => { if (b[i] != null) out.push(b[i]); });
  return out;
}
function matriz(texto) {
  const bytes = [...new TextEncoder().encode(texto)]; let v = 1;
  while (v <= 15 && bytes.length > cap(v) - (v < 10 ? 2 : 3)) v++;
  if (v > 15) return null; /* acima disso os quadradinhos ficam pequenos demais na tela */
  const n = v * 4 + 17, M = Array.from({ length: n }, () => Array(n).fill(false)), F = Array.from({ length: n }, () => Array(n).fill(false));
  const set = (x, y, d) => { M[y][x] = !!d; F[y][x] = true; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); }
  if (v > 1) { const q = Math.floor(v / 7) + 2, passo = Math.ceil((v * 4 + 4) / (q * 2 - 2)) * 2, P = [6]; for (let p = n - 7; P.length < q; p -= passo) P.splice(1, 0, p);
    P.forEach((x, i) => P.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === q - 1) || (i === q - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const formato = m => { const d = (1 << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, bit = i => (b >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, 1); };
  formato(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const d = (b >>> i) & 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); } }
  const cw = codewords(bytes, v); let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - k : k; if (!F[y][x] && i < cw.length * 8) { M[y][x] = !!((cw[i >>> 3] >>> (7 - (i & 7))) & 1); i++; } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const aplica = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] = !M[y][x]; };
  /* penalidade: sequências longas, quadrados 2x2, falso marcador de canto e desequilíbrio claro/escuro */
  const pena = () => { let p = 0, esc = 0; const L = [];
    for (let y = 0; y < n; y++) { L.push(M[y].map(c => +c).join("")); L.push(M.map(r => +r[y]).join("")); }
    L.forEach(l => { (l.match(/0{5,}|1{5,}/g) || []).forEach(r => p += r.length - 2); for (let k = 0; k + 11 <= n; k++) { const t = l.substr(k, 11); if (t === "10111010000" || t === "00001011101") p += 40; } });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { esc += M[y][x]; if (y && x && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(esc * 20 - n * n * 10) / (n * n)) * 10; };
  let best = 0, bp = Infinity; for (let m = 0; m < 8; m++) { aplica(m); formato(m); const p = pena(); if (p < bp) { bp = p; best = m; } aplica(m); }
  aplica(best); formato(best);
  return M;
}
MM.qrMatriz = matriz;
MM.qrSvg = function (texto) {
  const M = matriz(texto); if (!M) return "";
  const n = M.length; let d = "";
  M.forEach((l, y) => l.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR Code do link" shape-rendering="crispEdges"><path d="M0 0h${n + 8}v${n + 8}H0z" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
};
})(window);
