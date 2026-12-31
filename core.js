/* Mapa Shopping Gallo — núcleo compartilhado entre o app (index.html) e o painel (admin.html).
   Dados, planta (esquemática ou desenhada no painel), rotas em grafo, QR Codes e desenho SVG. */
(function (W) {
"use strict";
const MM = W.MM = {};
const CFG = MM.cfg = Object.assign({ url: "", key: "" }, W.MM_CONFIG || {});
const HTTP = /^https?:/.test(location.protocol);
MM.online = () => !!(CFG.url && CFG.key) && HTTP;

/* ---------- constantes ---------- */
MM.BUILD = {
  shopping: { name: "Shopping Gallo", short: "Gallo", addr: "R. 67-A, s/n – Setor Central, Goiânia – GO, 74055-045", lat: -16.66181, lng: -49.25506 }
};
MM.BORDER = ["shopping"];
MM.FLOORS = { SS: "Subsolo", T: "Térreo", P1: "Piso 1", G3: "G3 · Estacionamento" };
MM.FLEVEL = { SS: -1, T: 0, P1: 1, G3: 0 };
MM.SEGS = [
  ["Feminino", "#e0618e"], ["Masculino", "#3b6fd1"], ["Jeans", "#2f3d8f"], ["Infantil", "#f2b632"],
  ["Moda Praia", "#19a7b8"], ["Moda Fitness", "#3aa660"], ["Moda Íntima", "#c2456b"], ["Plus Size", "#9c5ad1"],
  ["Moda Cristã", "#8a6d3b"], ["Social", "#455a64"], ["Modinha", "#ef7d4c"], ["Moda Balada", "#b4237e"],
  ["Acessórios", "#d39a1c"], ["Calçados", "#8d5a3b"], ["Cosméticos", "#a855c7"], ["Alimentação", "#ea6a1f"],
  ["Serviços", "#7d8790"], ["Outlets", "#555555"], ["Entretenimento", "#6c4ad1"], ["Estética", "#d65f9a"]
];
MM.SEGCOLOR = Object.fromEntries(MM.SEGS);
MM.ICON = {
  "Feminino": "👗", "Masculino": "👔", "Jeans": "👖", "Infantil": "🧸", "Moda Praia": "👙", "Moda Fitness": "🏋️",
  "Moda Íntima": "🩲", "Plus Size": "🌸", "Moda Cristã": "🕊️", "Social": "🤵", "Modinha": "✨", "Moda Balada": "🎉",
  "Acessórios": "👜", "Calçados": "👟", "Cosméticos": "💄", "Alimentação": "🍔", "Serviços": "🛎️", "Outlets": "🏷️", "Entretenimento": "🎬", "Estética": "💅"
};
/* marcos de referência (banheiro, escada, elevador…): ficam em layout['marcos'] = { "<piso>": [{id,t,x,y}] } */
MM.MT = { wc: ["🚻", "Banheiro"], escada: ["🪜", "Escada rolante"], elevador: ["🛗", "Elevador"], entrada: ["🚪", "Entrada"], info: ["ℹ️", "Informações"], praca: ["🍴", "Alimentação"], caixa: ["🏧", "Caixa eletrônico"], estac: ["🅿️", "Estacionamento"] };
MM.MARCOS = {};
/* ícones desenhados dos marcos (mesmo traço dos ícones do app) */
MM.MTI = { wc: "M7 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 6a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM5.5 21v-6H4l1.5-7h3L10 15H8.5v6M15 21V8h4v7h-1v6M12 3v18", escada: "M3 20h4v-4h4v-4h4V8h4V4", elevador: "M6 3h12v18H6zM9.5 9.5L12 7l2.5 2.5M9.5 14.5L12 17l2.5-2.5", entrada: "M14 4h5v16h-5M10 8l4 4-4 4M14 12H3", info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.5h.01", praca: "M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-2.5 5-2.5 8h2.5v10", caixa: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM6.5 10v4M17.5 10v4", estac: "M5 3h14v18H5zM10 17V7h3a3 3 0 010 6h-3" };
MM.mtSvg = (t, x, y, sz, col) => `<g transform="translate(${r1(x - sz / 2)} ${r1(y - sz / 2)}) scale(${Math.round(sz / 24 * 100) / 100})"><path d="${MM.MTI[t] || MM.MTI.info}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
MM.iconOf = c => MM.ICON[c] || "🛍️";
MM.SVGI = {"Feminino": "M9.5 3l-1.5 5 2.5 2L7 21h10l-3.5-11L16 8l-1.5-5M9.5 3c.8 1.2 4.2 1.2 5 0", "Masculino": "M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3c-.6 1.6-1.8 2.4-4 2.4S8.6 4.6 8 3z", "Jeans": "M7 3h10l1 18h-4.5L12 11l-1.5 10H6L7 3zM7 7h10", "Infantil": "M12 5.2a5 5 0 100 10 5 5 0 000-10zM7.6 5.2a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8zM16.4 5.2a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8zM7 21c0-3 2-5 5-5s5 2 5 5M12 12.2v.01", "Moda Praia": "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2", "Moda Fitness": "M6 7v10M3.5 9v6M18 7v10M20.5 9v6M6 12h12", "Moda Íntima": "M12 20s-7-4.4-7-10a4 4 0 017-2.4A4 4 0 0119 10c0 5.6-7 10-7 10z", "Plus Size": "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v8M8 12h8", "Moda Cristã": "M12 3v18M7 8h10", "Social": "M10 3h4l-.8 3.2L15.5 18 12 21l-3.5-3 2.3-11.8L10 3z", "Modinha": "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z", "Moda Balada": "M5 4h14l-7 8-7-8zM12 12v8M8 20h8", "Acessórios": "M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2", "Calçados": "M3 17v-3c2 0 3-1 4-3l2-4 3 3c1 1 3 1.5 6 2.5 2 .6 3 1.5 3 3V17H3zM3 20h18", "Cosméticos": "M9 21v-7h6v7zM10 14V9h4v5M10.5 9l1-5 2.5 2-.5 3", "Alimentação": "M7 3v7a2 2 0 004 0V3M9 3v18M17 3c-2 1-3 4-3 7h3v11", "Serviços": "M6 17v-6a6 6 0 1112 0v6l2 2H4zM10 21h4", "Outlets": "M3 12V4h8l10 10-8 8L3 12zM7.5 7.5v.01", "Entretenimento": "M3 8h18v12H3zM3 8l3-4h4L7 8M10 8l3-4h4l-3 4", "Estética": "M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z", "_vaga": "M8 11a4 4 0 100 8 4 4 0 000-8zM11 12l8-8M15 8l2 2M17 6l2 2", "_def": "M6 7h12l1 13H5L6 7zM9 10V6.5a3 3 0 016 0V10"};
MM.icoHTML = (k, col) => { const c = col || (k === "_vaga" ? "#c98a00" : MM.SEGCOLOR[k] || "#7d8790"); return `<svg class="gi" viewBox="0 0 24 24" style="color:${c}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${MM.SVGI[k] || MM.SVGI._def}"/></svg>`; };
/* tinta do ícone sobre a cor do tipo: escura nas cores claras */
MM.tinta = c => { const n = parseInt(String(c).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? "#16122b" : "#fff"; };
MM.icoSvg = (k, x, y, size, col) => `<g transform="translate(${(x - size / 2).toFixed(1)} ${(y - size / 2).toFixed(1)}) scale(${(size / 24).toFixed(3)})" fill="none" stroke="${col}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"><path d="${MM.SVGI[k] || MM.SVGI._def}"/></g>`;

const SHOP_T_ORDER = ["Via Mega", "Via Central", "Via Fashion", "Via da Moda", "Via Tendência", "Via Look", "Via Paetê", "Via Tulipa", "Via Acácia", "Via Gérbera", "Alameda dos Eventos", "Alameda Elegante", "Alameda do Sabor", "Alameda Lírio", "Externa 69", "Externa Contorno", "Outros"];
MM.SYN = [
  [/biquin|bikini|maio|saida de praia|praia|sunga|beach/, "Moda Praia"],
  [/legging|fitness|academia|esport|activewear|treino/, "Moda Fitness"],
  [/lingerie|calcinha|sutia|pijama|intima|cueca|modelador|cinta/, "Moda Íntima"],
  [/crianc|kids|infantil|bebe|baby|menin/, "Infantil"],
  [/jeans|denim|calca/, "Jeans"],
  [/tenis|sapato|sandalia|chinelo|sapatilha|bota|calcad/, "Calçados"],
  [/joia|semijoia|folhead|bijou|bolsa|oculos|cinto|acessori/, "Acessórios"],
  [/perfum|maquiag|make|cosmet/, "Cosméticos"],
  [/camisa social|terno|social|blazer/, "Social"],
  [/evangel|crista/, "Moda Cristã"],
  [/plus/, "Plus Size"],
  [/comida|lanche|cafe|restaurante|almoco|comer|empada|burguer|burger/, "Alimentação"],
  [/correio|frete|transportad|envio|carga|clinica|estetica|otica/, "Serviços"],
  [/masculin|homem|bermuda/, "Masculino"],
  [/vestido|blusa|feminin|mulher|cropped|body/, "Feminino"]
];

const norm = MM.norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esc = MM.esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const slugify = MM.slugify = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const r1 = n => Math.round(n * 10) / 10;

/* ---------- acesso ao Supabase (REST puro, sem biblioteca) ---------- */
MM.headers = function (token) {
  const h = { apikey: CFG.key, "Content-Type": "application/json" };
  const t = token || (CFG.key.startsWith("eyJ") ? CFG.key : null);
  if (t) h.Authorization = "Bearer " + t;
  return h;
};
MM.rest = async function (path, opt) {
  const r = await fetch(CFG.url.replace(/\/$/, "") + "/rest/v1/" + path, Object.assign({ headers: MM.headers() }, opt || {}));
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json().catch(() => null);
};
let SID = "";
try { SID = localStorage.getItem("gallo_sid") || ""; if (!SID) { SID = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("gallo_sid", SID); } } catch (e) { SID = "anon"; }
MM.track = function (tipo, d) {
  if (!MM.online()) return;
  d = d || {};
  const body = { tipo, sessao: SID, loja: d.loja || null, termo: d.termo ? String(d.termo).slice(0, 80) : null, n: d.n == null ? null : d.n, ponto: d.ponto || null };
  try {
    fetch(CFG.url.replace(/\/$/, "") + "/rest/v1/eventos", { method: "POST", keepalive: true, headers: Object.assign(MM.headers(), { Prefer: "return=minimal" }), body: JSON.stringify(body) }).catch(() => {});
  } catch (e) {}
};

/* ---------- carga de dados ---------- */
MM.rowToStore = r => ({ n: r.nome, s: r.slug, c: r.categorias || [], l: r.localizacao || "", desc: r.descricao || "", prod: r.produtos || "", whats: r.whatsapp || "", insta: r.instagram || "", promo: r.promo || "", dest: !!r.destaque, vaga: r.status === "vaga", locacao: r.locacao_info || "" });
MM.embedded = () => (W.MM_RAW || []).map(l => { const p = l.split("|"); return { n: p[0], s: p[1], c: p[2] ? p[2].split(",") : [], l: p[3] || "" }; });
MM.load = async function () {
  let stores = MM.embedded(), layouts = {}, src = "embutido", date = W.MM_DATE || "";
  try { const l = JSON.parse(localStorage.getItem("gallo_layouts") || "null"); if (l) layouts = l; } catch (e) {}
  if (HTTP) {
    if (MM.online()) {
      try {
        const cols = "slug,nome,categorias,localizacao,descricao,produtos,whatsapp,instagram,promo,destaque";
        const [a, b] = await Promise.all([
          MM.rest("lojas?select=" + cols + ",status,locacao_info").catch(() => MM.rest("lojas?select=" + cols)), /* banco ainda sem a migração de vagas */
          MM.rest("layout?select=chave,dados")
        ]);
        if (a && a.length) { stores = a.map(MM.rowToStore); src = "online"; }
        if (b) { layouts = {}; b.forEach(r => layouts[r.chave] = r.dados); }
        try { localStorage.setItem("gallo_cache", JSON.stringify({ v: 2, stores, layouts })); }
        catch (e) { try { localStorage.setItem("gallo_cache", JSON.stringify({ v: 2, stores, layouts: {} })); } catch (e2) {} }
      } catch (e) {
        try { const c = JSON.parse(localStorage.getItem("gallo_cache") || "null"); if (c && c.stores && c.v === 2) { stores = c.stores; layouts = c.layouts || {}; src = "offline"; } } catch (e2) {}
      }
    } else {
      try { const r = await fetch("lojas.json", { cache: "no-store" }); if (r.ok) { const j = await r.json(); if (j.lojas && j.lojas.length) { stores = j.lojas.map(x => ({ n: x.n, s: x.s, c: x.c || [], l: x.l })); date = j.data || date; src = "lojas.json"; } } } catch (e) {}
      try { const r = await fetch("layout.json", { cache: "no-store" }); if (r.ok) { const j = await r.json(); if (j && typeof j === "object") layouts = j; } } catch (e) {}
    }
  }
  return { stores, layouts, src, date };
};

/* ---------- loja ---------- */
MM.mk = function (o, i) {
  const l = (o.l || "").trim();
  const cats = (o.c || []).map(x => x.trim()).filter(Boolean);
  let f = "T";
  if (/piso\s*1/i.test(l)) f = "P1"; else if (/^subsolo/i.test(l)) f = "SS"; else if (/^G3/.test(l)) f = "G3";
  let cor;
  const m = l.match(/^(.+?)\s*[–-]\s*(T[ée]rreo|Piso)/i);
  if (m) cor = m[1].trim(); else if (f === "SS") cor = "Subsolo"; else if (f === "G3") cor = "G3"; else cor = "Outros";
  cor = cor.replace(/\bcentral\b/, "Central").replace(/\blook\b/, "Look");
  const rm = cor.match(/^Rua\s*0?(\d+)/i); if (rm) cor = "Rua " + rm[1].padStart(2, "0");
  const pm = l.match(/\(([^)]*)\)/);
  let num = pm ? pm[1] : "";
  for (let k = 0; k < 2; k++) num = num.replace(/^(Loja|LJ|ML|G3)\s*/i, "").trim();
  const om = num.match(/\d+/); const ord = om ? +om[0] : 99999;
  const b = "shopping";
  const prim = cats.find(x => x !== "Feminino") || cats[0] || "Outlets";
  return { id: i, n: o.n, s: o.s, cats, loc: l, f, cor, num, ord, b, g: b + "|" + f, prim, icon: o.vaga ? "🔑" : MM.iconOf(prim), ik: o.vaga ? "_vaga" : prim,
    desc: o.desc || "", prod: o.prod || "", whats: o.whats || "", insta: o.insta || "", promo: o.promo || "", dest: !!o.dest,
    vaga: !!o.vaga, locacao: o.locacao || "",
    key: norm([o.n, cats.join(" "), cor, num, MM.refKey(cor, num), o.prod, o.desc, o.promo, o.vaga ? "vaga vago box disponivel alugar aluguel locacao" : ""].join(" ")) };
};
/* ---------- busca tolerante a erros de digitação (Fuse.js) ---------- */
const VOC = (() => { /* palavras-chave dos sinônimos → segmento (corrige "biquine", "legin", "sandalía"…) */
  const m = new Map();
  MM.SYN.forEach(([re, cat]) => re.source.split("|").forEach(w => { w = w.replace(/[^a-z ]/g, "").trim(); if (w.length >= 3) m.set(w, cat); }));
  /* nomes dos tipos de loja e suas palavras ("jeans", "praia", "intima"…) também corrigem erro de digitação */
  MM.SEGS.forEach(([c]) => { const n = norm(c); m.set(n, c); n.split(/\s+/).forEach(w => { if (w.length >= 4 && w !== "moda") m.set(w, c); }); });
  return m;
})();
let FZ = { S: null };
function fuzzyIndex(stores) {
  if (FZ.S === stores || !W.Fuse) return FZ;
  const docs = stores.map(s => ({ id: s.id, n: norm(s.n), c: norm(s.cats.join(" ")), p: norm([s.prod, s.promo, s.desc].join(" ")), w: norm(s.cor + " " + s.num) }));
  const opt = { threshold: 0.3, ignoreLocation: true, minMatchCharLength: 3 };
  FZ = { S: stores, main: new W.Fuse(docs, Object.assign({ keys: [{ name: "n", weight: 3 }, { name: "p", weight: 1.5 }, { name: "c", weight: 1 }, { name: "w", weight: 0.4 }] }, opt)),
    voc: new W.Fuse([...VOC.keys()].map(w => ({ w })), Object.assign({ keys: ["w"] }, opt)) };
  return FZ;
}
/* distância de edição (Damerau–Levenshtein simples) entre duas palavras curtas */
MM.lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i].concat(Array(n).fill(0))); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[m][n]; };
/* ids das lojas que casam, de forma aproximada, com TODAS as palavras da busca */
function fuzzyIds(stores, toks, soTipo) { /* soTipo: já há resultado exato; só acrescenta tipos de loja com 1 letra de diferença */
  const F = fuzzyIndex(stores); if (!F.main) return null;
  let acc = null;
  for (const t of toks) {
    const set = new Set();
    if (t.length < 3) stores.forEach(s => { if (s.key.includes(t)) set.add(s.id); });
    else {
      if (!soTipo) F.main.search(t).forEach(r => set.add(r.item.id));
      /* vocabulário de tipos e sinônimos: até 1 letra de diferença (2 em palavras longas); o Fuse falha em palavras curtas com letra faltando ("jens") */
      const cats = new Set(); if (!soTipo) F.voc.search(t).slice(0, 3).forEach(r => cats.add(VOC.get(r.item.w)));
      const lim = t.length >= 7 ? 2 : 1; for (const [w, c] of VOC) if (Math.abs(w.length - t.length) <= lim && MM.lev(w, t) <= lim) cats.add(c);
      cats.forEach(cat => stores.forEach(s => { if (s.cats.includes(cat)) set.add(s.id); }));
    }
    acc = acc ? new Set([...acc].filter(x => set.has(x))) : set;
    if (!acc.size) break;
  }
  return acc || new Set();
}
MM.matcher = function (stores, q, seg) {
  q = norm(q).trim().replace(/^(rua|r)\s*0?(\d+)$/, (m, a, n) => "rua " + n.padStart(2, "0"));
  const corMode = q && /^(rua|via|alameda|externa|passarela|subsolo|g3)\b/.test(q) && stores.some(x => norm(x.cor) === q);
  const toks = q ? q.split(/\s+/) : [];
  const syn = q ? MM.SYN.filter(([re]) => re.test(q)).map(x => x[1]) : [];
  const exact = s => toks.every(t => s.key.includes(t)) || syn.some(c => s.cats.includes(c));
  let fz = null;
  const nEx = q ? stores.filter(exact).length : 0;
  if (q && !corMode && nEx < 5) fz = fuzzyIds(stores, toks, nEx > 0); /* nada exato: busca aproximada completa; pouco exato: só tipos de loja parecidos */
  const f = function (s) {
    if (seg && !(seg === "_vaga" ? s.vaga : seg === "_fav" ? MM.fav && MM.fav(s) : seg === "_dest" ? !s.vaga && (s.dest || s.promo) : s.cats.includes(seg))) return false;
    if (!q) return true;
    if (corMode) return norm(s.cor) === q;
    return fz ? (fz.has(s.id) || exact(s)) : exact(s);
  };
  f.fuzzy = !!(fz && fz.size && !nEx); /* só avisa "resultados parecidos" quando nada bateu */
  return f;
};

/* ---------- planta ---------- */
const CELL = 46, SH = 36, CW = 20, LANE = CW + 2 * SH + 18, U0 = 80, SP = 40;
function schematic(g) {
  const vert = g.b === "park";
  const P = (u, v) => vert ? { x: v, y: u } : { x: u, y: v };
  const cols = Math.max(3, ...g.lanes.map(L => Math.ceil(L.list.length / 2)));
  const sA = SP, sB = U0 + cols * CELL + SP, n = g.lanes.length;
  g.cw = CW; g.depth = SH; g.mpu = 0.09; g.bg = null; g.custom = false; g.segs = []; g.shapes = [];
  g.lanes.forEach((L, i) => {
    const v = 70 + i * LANE, a = P(sA, v), b = P(sB, v);
    L.seg = { id: "L:" + L.slug, name: L.name, kind: "lane", x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    L.t0 = U0 - sA; L.cell = CELL; g.segs.push(L.seg);
  });
  const v0 = 70, vN = 70 + (n - 1) * LANE, e = P(sA, v0 - 46), a2 = P(sA, vN);
  g.entry = e;
  g.segs.push({ id: "K:a", name: "corredor principal", kind: "link", x1: e.x, y1: e.y, x2: a2.x, y2: a2.y });
  if (n > 1) { const b1 = P(sB, v0), b2 = P(sB, vN); g.segs.push({ id: "K:b", name: "corredor principal", kind: "link", x1: b1.x, y1: b1.y, x2: b2.x, y2: b2.y }); }
}
function custom(g, lay) {
  g.custom = true; g.cw = lay.cw || CW; g.depth = lay.depth || SH; g.mpu = lay.mpu || 0.09; g.bg = lay.bg || null; g.segs = [];
  g.shapes = (lay.shapes || []).filter(s => s && s.pts && s.pts.length >= 3).map(s => Object.assign({}, s));
  let maxY = g.bg ? g.bg.h : 0;
  for (const k in lay.lanes) maxY = Math.max(maxY, lay.lanes[k].y1, lay.lanes[k].y2);
  (lay.links || []).forEach(k => { maxY = Math.max(maxY, k.y1, k.y2); });
  let j = 0;
  /* planta desenhada: só valem corredores posicionados dentro do desenho; os demais ficam fora do mapa (sem rótulo, rota nem pontos de loja) */
  const plan = g.shapes.length > 0; let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const sh of g.shapes) for (const [x, y] of sh.pts) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  if (g.bg) { bx0 = Math.min(bx0, 0); by0 = Math.min(by0, 0); bx1 = Math.max(bx1, g.bg.w); by1 = Math.max(by1, g.bg.h); }
  const inPlan = q => { const x = (q.x1 + q.x2) / 2, y = (q.y1 + q.y2) / 2; return x >= bx0 && x <= bx1 && y >= by0 && y <= by1; };
  g.lanes.forEach(L => {
    const q = lay.lanes[L.slug];
    const s = q ? { x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2 }
      : { x1: 40, y1: maxY + 90 + j * LANE, x2: 40 + 80 + Math.max(3, Math.ceil(L.list.length / 2)) * CELL, y2: maxY + 90 + (j++) * LANE };
    L.seg = Object.assign({ id: "L:" + L.slug, name: L.name, kind: "lane", loose: !q }, s);
    L.t0 = null; L.off = plan && (!q || !inPlan(q));
    if (!L.off) g.segs.push(L.seg);
  });
  (lay.links || []).forEach(k => g.segs.push({ id: "K:" + k.id, name: k.name || "corredor principal", kind: "link", x1: k.x1, y1: k.y1, x2: k.x2, y2: k.y2 }));
  g.entry = lay.entry || (g.segs[0] ? { x: g.segs[0].x1, y: g.segs[0].y1 } : { x: 40, y: 40 });
}
function place(g) {
  for (const L of g.lanes) {
    const s = L.seg, dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const cols = Math.max(1, Math.ceil(L.list.length / 2));
    let t0 = L.t0, cell = L.cell;
    if (t0 == null) { const m = Math.min(8, len * 0.04); t0 = m; cell = (len - 2 * m) / cols; }
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;
    L.list.forEach((st, k) => {
      const col = Math.floor(k / 2), side = k % 2 ? 1 : -1, t = t0 + col * cell + cell / 2;
      st.door = { x: s.x1 + ux * t, y: s.y1 + uy * t };
      st.bw = Math.max(4, Math.min(cell - 6, 46)); st.bh = g.depth; st.ang = ang;
      const off = g.cw / 2 + 2 + g.depth / 2;
      st.cx = st.door.x + nx * side * off; st.cy = st.door.y + ny * side * off;
      st.lane = L;
    });
  }
}
/* planta desenhada: polígonos de lojas/áreas. Loja vinculada (s = slug) ganha a forma real, centro e porta no corredor mais perto */
MM.polyInfo = function (pts) {
  let a = 0, cx = 0, cy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length], f = xa * yb - xb * ya;
    a += f; cx += (xa + xb) * f; cy += (ya + yb) * f;
    x0 = Math.min(x0, xa); y0 = Math.min(y0, ya); x1 = Math.max(x1, xa); y1 = Math.max(y1, ya);
  }
  a /= 2; if (Math.abs(a) < 1e-6) { cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; } else { cx /= 6 * a; cy /= 6 * a; }
  /* centro fora do polígono (forma em L/U): usa o ponto interno mais central da linha do meio */
  if (!MM.inPoly(cx, cy, pts)) { const ym = cy, xs = [];
    for (let i = 0; i < pts.length; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length]; if ((ya > ym) !== (yb > ym)) xs.push(xa + (ym - ya) * (xb - xa) / (yb - ya)); }
    xs.sort((p, q) => p - q); let best = 0; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > best) { best = xs[i + 1] - xs[i]; cx = (xs[i] + xs[i + 1]) / 2; } }
  return { cx, cy, area: Math.abs(a), x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
};
MM.inPoly = function (x, y, pts) {
  let o = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; }
  return o;
};
function shapes(g) {
  g.plan = g.shapes.length > 0; g.hasArea = g.shapes.some(s => s.k === "area");
  const by = {}; for (const s of g.stores) by[s.s] = s;
  for (const sh of g.shapes) {
    const st = sh.k === "loja" && sh.s ? by[sh.s] : null; sh.st = st || null;
    const inf = MM.polyInfo(sh.pts); sh.cx = inf.cx; sh.cy = inf.cy; sh.w = inf.w; sh.h = inf.h;
    if (!st) continue;
    st.poly = sh.pts.map(([x, y]) => [x - inf.cx, y - inf.cy]); st.cx = inf.cx; st.cy = inf.cy; st.ang = 0;
    st.bw = Math.max(12, Math.min(inf.w, 160)); st.bh = Math.max(12, Math.min(inf.h, 120)); st.big = Math.min(inf.w, inf.h);
    const q = sh.d ? { x: sh.d[0], y: sh.d[1] } : (MM.nearest(g, { x: inf.cx, y: inf.cy }) || { x: inf.cx, y: inf.cy });
    st.door = { x: q.x, y: q.y }; st.shape = sh.id;
  }
}
MM.build = function (raw, layouts) {
  MM.MARCOS = (layouts && layouts.marcos) || {};
  const stores = raw.map(MM.mk), G = {};
  for (const s of stores) (G[s.g] || (G[s.g] = { key: s.g, b: s.b, f: s.f, stores: [] })).stores.push(s);
  for (const g of Object.values(G)) {
    const by = {};
    for (const s of g.stores) (by[s.cor] || (by[s.cor] = [])).push(s);
    let names = Object.keys(by);
    if (g.key === "shopping|T") names.sort((a, b) => (SHOP_T_ORDER.indexOf(a) + 1 || 99) - (SHOP_T_ORDER.indexOf(b) + 1 || 99));
    else names.sort((a, b) => a.localeCompare(b, "pt", { numeric: true }));
    g.lanes = names.map(name => ({ name, slug: slugify(name), list: by[name].sort((a, b) => a.ord - b.ord || a.n.localeCompare(b.n)) }));
    const lay = layouts && layouts[g.key];
    if (lay && lay.lanes) custom(g, lay); else schematic(g);
    place(g);
    shapes(g);
    /* planta desenhada: loja sem forma, num corredor fora do desenho, não aparece no mapa (s.off); o corredor também some */
    if (g.plan) { for (const s of g.stores) if (!s.poly && s.lane && s.lane.off) s.off = true;
      g.all = g.stores; g.stores = g.stores.filter(s => !s.off); g.lanes = g.lanes.filter(L => !L.off); }
  }
  return { stores, G };
};
MM.groupOrder = function (G) {
  const fo = ["T", "P1", "SS", "G3"];
  return Object.keys(G).sort((a, b) => { const [ba, fa] = a.split("|"), [bb, fb] = b.split("|"); return MM.BORDER.indexOf(ba) - MM.BORDER.indexOf(bb) || fo.indexOf(fa) - fo.indexOf(fb); });
};
MM.layoutOf = function (g) {
  const lay = { v: 1, cw: g.cw, depth: g.depth, mpu: g.mpu, bg: g.bg || null, lanes: {}, links: [], entry: { x: r1(g.entry.x), y: r1(g.entry.y) },
    shapes: (g.shapes || []).map(s => { const o = { id: s.id, k: s.k || "loja", pts: s.pts.map(([x, y]) => [r1(x), r1(y)]) }; if (s.s) o.s = s.s; if (s.t) o.t = s.t; if (s.d) o.d = s.d; return o; }) };
  for (const s of g.segs) {
    const q = { x1: r1(s.x1), y1: r1(s.y1), x2: r1(s.x2), y2: r1(s.y2) };
    if (s.kind === "lane") lay.lanes[s.id.slice(2)] = q; else lay.links.push(Object.assign({ id: s.id.slice(2), name: s.name }, q));
  }
  return lay;
};
MM.bounds = function (g) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y, p) => { x0 = Math.min(x0, x - p); y0 = Math.min(y0, y - p); x1 = Math.max(x1, x + p); y1 = Math.max(y1, y + p); };
  const pad = g.cw / 2 + g.depth + 14;
  for (const s of g.segs) { add(s.x1, s.y1, pad); add(s.x2, s.y2, pad); }
  add(g.entry.x, g.entry.y, 44);
  for (const sh of g.shapes || []) for (const [x, y] of sh.pts) add(x, y, 8);
  if (g.bg) { add(0, 0, 0); add(g.bg.w, g.bg.h, 0); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

/* ---------- geometria e rotas ---------- */
function proj(p, s) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy || 1;
  let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
  const x = s.x1 + t * dx, y = s.y1 + t * dy;
  return { x, y, t, d: Math.hypot(p.x - x, p.y - y) };
}
function inter(a, b) {
  const d = (a.x2 - a.x1) * (b.y2 - b.y1) - (a.y2 - a.y1) * (b.x2 - b.x1);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((b.x1 - a.x1) * (b.y2 - b.y1) - (b.y1 - a.y1) * (b.x2 - b.x1)) / d;
  const u = ((b.x1 - a.x1) * (a.y2 - a.y1) - (b.y1 - a.y1) * (a.x2 - a.x1)) / d;
  const e = 1e-6;
  if (t < -e || t > 1 + e || u < -e || u > 1 + e) return null;
  return { x: a.x1 + t * (a.x2 - a.x1), y: a.y1 + t * (a.y2 - a.y1) };
}
MM.nearest = function (g, p, exceptId) {
  let best = null;
  g.segs.forEach((s, i) => { if (s.id === exceptId) return; const q = proj(p, s); if (!best || q.d < best.d) best = Object.assign(q, { i, seg: s }); });
  return best;
};
function solve(g, from, tos) {
  const segs = g.segs, TOL = 14, nodes = [], idx = new Map(), adj = [], brk = segs.map(() => []);
  const node = (x, y) => { const k = Math.round(x * 2) + "," + Math.round(y * 2); let id = idx.get(k); if (id == null) { id = nodes.length; idx.set(k, id); nodes.push({ x, y }); adj.push([]); } return id; };
  const edge = (a, b, w, si) => { if (a === b) return; adj[a].push({ to: b, w, si }); adj[b].push({ to: a, w, si }); };
  const add = (i, p) => { const q = proj(p, segs[i]); const id = node(q.x, q.y); brk[i].push({ t: q.t, id }); return id; };
  segs.forEach((s, i) => { add(i, { x: s.x1, y: s.y1 }); add(i, { x: s.x2, y: s.y2 }); });
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const p = inter(segs[i], segs[j]);
    if (p) { add(i, p); add(j, p); }
    for (const [a, b] of [[i, j], [j, i]]) for (const e of [{ x: segs[b].x1, y: segs[b].y1 }, { x: segs[b].x2, y: segs[b].y2 }]) {
      const q = proj(e, segs[a]);
      if (q.d < TOL && q.d > 0.01) edge(add(a, q), node(e.x, e.y), q.d, b);
    }
  }
  const nf = MM.nearest(g, from);
  if (!nf) return null;
  const S = add(nf.i, nf);
  const Ds = tos.map(p => { const q = MM.nearest(g, p); return q ? add(q.i, q) : -1; });
  segs.forEach((s, i) => { const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1); brk[i].sort((a, b) => a.t - b.t); for (let k = 1; k < brk[i].length; k++) edge(brk[i][k - 1].id, brk[i][k].id, (brk[i][k].t - brk[i][k - 1].t) * L, i); });
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => null), done = nodes.map(() => false);
  dist[S] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] === Infinity) break; done[u] = true;
    for (const e of adj[u]) if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = { u, si: e.si }; }
  }
  return { nodes, dist, prev, S, Ds, segs };
}
MM.route = function (g, from, to) {
  const r = solve(g, from, [to]);
  if (!r || r.Ds[0] < 0 || r.dist[r.Ds[0]] === Infinity) return null;
  const D = r.Ds[0], { nodes, prev, segs } = r, pts = [], es = [];
  for (let v = D; v != null; v = prev[v] ? prev[v].u : null) { pts.unshift(nodes[v]); if (prev[v]) { const a = nodes[prev[v].u], b = nodes[v], len = Math.hypot(b.x - a.x, b.y - a.y); es.unshift({ si: prev[v].si, len, a, b, dir: len ? [(b.x - a.x) / len, (b.y - a.y) / len] : null }); } }
  /* junta trechos do mesmo corredor (e da rede desenhada) quando quase não há curva; guarda a direção de entrada/saída para "vire à direita/esquerda" */
  const legs = [], ang = (p, q) => p && q ? Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1]))) * 180 / Math.PI : 0;
  for (const e of es) { const l = legs[legs.length - 1], sg = segs[e.si];
    if (l && (l.seg === sg || (l.seg.name === sg.name && l.seg.kind === sg.kind && ang(l.d1, e.dir) < 40))) { l.len += e.len; l.p1 = e.b; if (e.dir && e.len > 1) l.d1 = e.dir; }
    else legs.push({ seg: sg, len: e.len, d0: e.dir, d1: e.dir, p0: e.a, p1: e.b }); }
  return { pts, legs, len: r.dist[D] };
};
/* distâncias (em unidades do mapa) de um ponto até várias portas, com um único cálculo por piso */
MM.routeLens = function (g, from, tos) {
  const r = solve(g, from, tos);
  return tos.map((_, i) => r && r.Ds[i] >= 0 ? r.dist[r.Ds[i]] : Infinity);
};
MM.meters = (u, g) => Math.max(5, Math.round(u * g.mpu / 5) * 5);
/* loja que serve de referência perto de um ponto (curva): a mais próxima, até 8 m, sem contar box vago nem a loja de destino */
MM.refLoja = function (g, p, skip) {
  let b = null, bd = Infinity;
  for (const s of g.stores) { if (s.vaga || !s.door || s.id === skip) continue;
    const d = Math.hypot(s.door.x - p.x, s.door.y - p.y); if (d < bd) { bd = d; b = s; } }
  return b && bd * g.mpu <= 8 ? b : null;
};
/* loja vizinha, do mesmo lado do corredor: ajuda a reconhecer a fachada na chegada */
MM.vizinha = function (g, s) {
  if (s.cx == null || !s.door) return null;
  const vx = s.cx - s.door.x, vy = s.cy - s.door.y, vn = Math.hypot(vx, vy); if (vn < 1) return null; let b = null, bd = Infinity;
  for (const o of g.stores) { if (o === s || o.vaga || o.id === s.id) continue;
    const dx = o.cx - s.cx, dy = o.cy - s.cy, d = Math.hypot(dx, dy); if (d < 1 || d > Math.max(s.bw, s.bh) * 1.6 || Math.abs((vx * dx + vy * dy) / (vn * d)) > 0.35) continue;
    if (d < bd) { bd = d; b = o; } }
  return b;
};
/* loja sem corredor cadastrado cai em "Outros", nome que não existe nas placas: o passo a passo não o cita */
const semNome = n => !n || n === "Outros";
/* passo a passo dentro de um piso: de `from` até a porta da loja `s`. geo[i] = pontos do mapa percorridos no passo i */
MM.walk = function (g, from, s, label) {
  const r = MM.route(g, from, s.door), steps = [], geo = [], viz = MM.vizinha(g, s);
  const arrive = side => `Chegou: <b>${esc(s.n)}</b>${s.num ? ` — box <b>${esc(s.num)}</b>` : ""}${side ? ", " + side : ""}${viz ? `, ao lado da loja <b>${esc(viz.n)}</b>` : ""}.`;
  if (!r) { steps.push(`${label} vá até ${semNome(s.lane.name) ? "a loja" : `a <b>${esc(s.lane.name)}</b>`}.`); steps.push(arrive("")); return { pts: [from, s.door], steps, geo: [[from, s.door], [s.door]] }; }
  /* trechos curtos (ziguezague da rede desenhada) entram no trecho anterior; a curva é medida pela direção geral de cada trecho */
  const legs = [];
  for (const l0 of r.legs) { const l = Object.assign({}, l0), p = legs[legs.length - 1];
    const dirOf = q => { const dx = q.p1.x - q.p0.x, dy = q.p1.y - q.p0.y, n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n]; };
    if (p && (l.len * g.mpu < 7 || (p.seg.name === l.seg.name && p.seg.kind === l.seg.kind && (() => { const a = dirOf(p), b = dirOf(l); return a[0] * b[0] + a[1] * b[1] > 0.85; })()))) { p.len += l.len; p.p1 = l.p1; continue; }
    legs.push(l); }
  legs.forEach(l => { if (l.p0 && l.p1) { const dx = l.p1.x - l.p0.x, dy = l.p1.y - l.p0.y, n = Math.hypot(dx, dy) || 1; l.d0 = l.d1 = [dx / n, dy / n]; } });
  if (legs.length && legs[0].len * g.mpu < 1.5) legs.shift();
  const via = l => semNome(l.seg.name) ? "em frente" : l.seg.kind === "lane" ? `pela <b>${esc(l.seg.name)}</b>` : (/^corredor|^passarela|^escada|^hall/i.test(l.seg.name) ? "pelo" : "por") + ` <b>${esc(l.seg.name)}</b>`;
  legs.forEach((l, i) => {
    const m = MM.meters(l.len, g), i0 = r.pts.indexOf(l.p0), i1 = r.pts.indexOf(l.p1);
    geo.push((i === 0 ? [from] : []).concat(i0 >= 0 && i1 > i0 ? r.pts.slice(i0, i1 + 1) : [l.p0, l.p1]));
    if (i === 0) steps.push(`${label} siga ${via(l)} por ~${m} m.`);
    else { const p = legs[i - 1], a = p.d1, b = l.d0; let turn = "";
      if (a && b) { const cr = a[0] * b[1] - a[1] * b[0], dt = a[0] * b[0] + a[1] * b[1]; if (dt < 0.82) turn = (cr > 0 ? "Vire " + (dt < -0.5 ? "bem " : "") + "à direita" : "Vire " + (dt < -0.5 ? "bem " : "") + "à esquerda"); }
      /* a curva é reconhecida pela vitrine que fica nela, não só pelos metros */
      const rf = turn || l.seg.kind === "lane" ? MM.refLoja(g, l.p0, s.id) : null, perto = rf ? `Perto da loja <b>${esc(rf.n)}</b>, ` : "";
      if (rf) turn = turn.replace("Vire", "vire");
      if (l.seg.kind === "lane" && semNome(l.seg.name)) steps.push(`${perto}${turn ? turn + " e siga" : rf ? "siga" : "Siga"} em frente por ~${m} m.`);
      else if (l.seg.kind === "lane") steps.push(`${perto}${turn ? turn + ", entre" : rf ? "entre" : "Entre"} na <b>${esc(l.seg.name)}</b> e ande ~${m} m.`);
      else steps.push(turn ? `${perto}${turn} e siga ${via(l)} por ~${m} m.` : `Continue ${via(l)} por ~${m} m.`); }
  });
  if (!legs.length) steps.push(`${label} ${s.lane ? `a loja está a poucos passos${semNome(s.lane.name) ? "" : `, na <b>${esc(s.lane.name)}</b>`}` : "é a poucos passos"}.`), geo.push([from].concat(r.pts));
  let side = "";
  const n = r.pts.length;
  if (n >= 2 && s.cx != null) { /* banheiro, escada e "onde parei" são pontos, sem lado */
    const a = r.pts[n - 2], b = r.pts[n - 1], dx = b.x - a.x, dy = b.y - a.y;
    if (Math.hypot(dx, dy) > 2) side = (dx * (s.cy - s.door.y) - dy * (s.cx - s.door.x)) > 0 ? "à sua direita" : "à sua esquerda";
  }
  steps.push(arrive(side)); geo.push([s.door]);
  return { pts: [from].concat(r.pts), steps, geo };
};

/* ---------- trajeto completo (entre pisos e prédios), distâncias e ordem por proximidade ---------- */
const plen = pts => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return d; };
MM.PEN = { floor: 25, building: 90 };   // metros "equivalentes" para trocar de andar ou de prédio
MM.VN = { escada: { a: "a escada rolante", d: "da escada" }, elevador: { a: "o elevador", d: "do elevador" } };
/* ponto de passagem entre pisos: escada/elevador marcado no piso (o mais perto de `from`); sem marcos, a entrada/escadas do piso */
MM.vert = function (fg, from) {
  const ms = (MM.MARCOS[fg.key] || []).filter(m => MM.VN[m.t]);
  if (!ms.length) return { x: fg.entry.x, y: fg.entry.y, t: null };
  const d = MM.routeLens(fg, from, ms.map(m => ({ x: m.x, y: m.y })));
  let bi = 0; d.forEach((v, i) => { if (v < d[bi]) bi = i; });
  return { x: ms[bi].x, y: ms[bi].y, t: ms[bi].t };
};
/* onde a pessoa chega no piso de destino: escada/elevador do mesmo tipo mais próximo da posição de origem (as escadas se alinham entre pisos) */
MM.arrival = function (g, ex) {
  const ms = (MM.MARCOS[g.key] || []).filter(m => MM.VN[m.t]);
  if (!ms.length || !ex.t) return { x: g.entry.x, y: g.entry.y };
  const same = ms.filter(m => m.t === ex.t), pool = same.length ? same : ms;
  let b = pool[0]; pool.forEach(m => { if (Math.hypot(m.x - ex.x, m.y - ex.y) < Math.hypot(b.x - ex.x, b.y - ex.y)) b = m; });
  return { x: b.x, y: b.y };
};
/* caminho a pé pela rua entre dois prédios (regiao-dados.js); null quando não há (prédio de demonstração, painel) */
MM.rua = (a, b) => { const r = typeof window !== "undefined" && window.MM_REGIAO; return (r && r.caminhos[a + ">" + b]) || null; };
MM.penPredio = (a, b) => { const c = MM.rua(a, b); return c ? c.m : MM.PEN.building; };
MM.leg = function (G, from, s, label) {
  const g = G[s.g], B = MM.BUILD[s.b], steps = [], geo = [], parts = [], vert = [], ruas = []; let m = 0, warn = "";
  /* geo[i] = { g: piso, pts } do passo i: é o que o mapa destaca no "um passo por vez" */
  const add = (t, gk, pts) => { steps.push(t); geo.push({ g: gk, pts }); };
  const floorMove = (f0, how, gk, pt) => {
    if (s.f === f0) return;
    if (s.f === "G3" || f0 === "G3") add(`Vá até a área <b>${MM.FLOORS[s.f]}</b> (siga as placas “G3”).`, gk, [pt]);
    else add(`Pegue ${how || "a escada rolante/elevador"} e ${MM.FLEVEL[s.f] > MM.FLEVEL[f0] ? "suba" : "desça"} para o <b>${MM.FLOORS[s.f]}</b>.`, gk, [pt]);
  };
  const walkIn = (start, lab) => { const w = MM.walk(g, start, s, lab); w.steps.forEach((t, i) => add(t, g.key, w.geo[i])); parts.push({ g: g.key, pts: w.pts }); m += plen(w.pts) * g.mpu; };
  const exitTo = (fg, to) => { to = to || fg.entry; const r = MM.route(fg, from, to); if (!r) return [from, to]; const pts = [from].concat(r.pts); parts.push({ g: fg.key, pts }); m += r.len * fg.mpu; return pts; };
  const fg = from && G[from.g];
  if (!fg) {
    add(`Comece pela entrada do <b>${B.name}</b>.`, g.key, [g.entry]); floorMove("T", null, g.key, g.entry); walkIn(g.entry, "Da entrada,");
    warn = "Marque sua posição (botão “Marcar onde estou”, QR Code do corredor ou “Estou nesta loja”) para a rota sair de onde você está.";
  } else if (fg.b !== s.b) {
    const saida = exitTo(fg), cam = MM.rua(fg.b, s.b);
    if (cam) {
      add(`Saia do <b>${MM.BUILD[fg.b].name}</b> para a rua.`, fg.key, saida); ruas.push([fg.b, s.b]);
      cam.trechos.forEach(([nome, d, vira, l], i) => { const prox = cam.trechos[i + 1], pts = []; for (let k = 0; k < l.length; k += 2) pts.push({ x: l[k], y: l[k + 1] });
        const mt = Math.max(5, Math.round(d / 5) * 5), ate = prox ? `até a <b>${prox[0]}</b>` : `até o <b>${B.name}</b>`, v = vira > 0 ? "Vire à direita" : vira < 0 ? "Vire à esquerda" : "";
        steps.push(i === 0 ? `Siga pela <b>${nome}</b> por ~${mt} m, ${ate}.` : v ? `${v} na <b>${nome}</b> e ande ~${mt} m, ${ate}.` : `Continue pela <b>${nome}</b> por ~${mt} m, ${ate}.`);
        geo.push({ g: "rua", rua: fg.b + ">" + s.b, nome, pts }); });
    } else add(s.b === "real" || fg.b === "real" ? `Esta loja fica em outro shopping: o <b>${B.name}</b>. Lá, comece pela entrada.` : `Saia do <b>${MM.BUILD[fg.b].name}</b> e vá ao <b>${B.name}</b> — os prédios do complexo ficam lado a lado.`, fg.key, saida);
    m += MM.penPredio(fg.b, s.b); floorMove("T", null, g.key, g.entry); if (s.f !== "T") m += MM.PEN.floor; walkIn(g.entry, "Da entrada,");
  } else if (from.g !== s.g) {
    const ex = MM.vert(fg, from), ar = MM.arrival(g, ex), nm = ex.t ? MM.VN[ex.t] : null;
    add(nm ? `Vá até ${nm.a} mais perto de você (marcado no mapa).` : "Vá até a escada/elevador mais próximo.", fg.key, exitTo(fg, ex));
    m += MM.PEN.floor; floorMove(fg.f, nm && nm.a, fg.key, ex); walkIn(ar, ex.t ? "Saindo " + nm.d + "," : "Saindo da escada,");
    const up = MM.FLEVEL[s.f] > MM.FLEVEL[fg.f], fl = MM.FLOORS[s.f].split(" ·")[0];
    vert.push({ g: fg.key, x: ex.x, y: ex.y, text: (up ? "Suba" : "Desça") + " para o " + fl, dir: up ? "up" : "down" }, { g: g.key, x: ar.x, y: ar.y, text: "Você chega aqui" });
  } else walkIn(from, label || "De onde você está,");
  return { steps, geo, warn, m, parts, vert, ruas };
};
/* metros (aprox.) de `from` até a porta de cada loja — usado para ordenar listas "do mais perto ao mais longe" */
MM.distMany = function (G, from, stores) {
  const out = new Map(), by = {}; stores.forEach(s => (by[s.g] || (by[s.g] = [])).push(s));
  const fg = G[from.g]; let toEntry = null;
  const fin = d => isFinite(d) ? d : 9999;
  for (const k in by) {
    const g = G[k], list = by[k];
    if (k === from.g) { const d = MM.routeLens(g, from, list.map(s => s.door)); list.forEach((s, i) => out.set(s.id, fin(d[i] * g.mpu))); continue; }
    if (toEntry == null) toEntry = fin(MM.routeLens(fg, from, [fg.entry])[0] * fg.mpu);
    const pen = g.b === fg.b ? MM.PEN.floor : MM.penPredio(fg.b, g.b) + (g.f === "T" ? 0 : MM.PEN.floor);
    const d = MM.routeLens(g, g.entry, list.map(s => s.door));
    list.forEach((s, i) => out.set(s.id, toEntry + pen + fin(d[i] * g.mpu)));
  }
  return out;
};
/* ordem de visita "vizinho mais próximo": a cada parada, vai para a loja restante mais perto da anterior */
MM.orderNearest = function (G, ref, stores) {
  const left = stores.slice(), out = []; let cur = ref;
  while (left.length) {
    const d = MM.distMany(G, cur, left); let bi = 0;
    left.forEach((s, i) => { if (d.get(s.id) < d.get(left[bi].id)) bi = i; });
    const s = left.splice(bi, 1)[0]; out.push(s); cur = { g: s.g, x: s.door.x, y: s.door.y };
  }
  return out;
};

/* otimizar rota: agrupa por piso e corredor/ala, visita um corredor inteiro antes de passar ao próximo */
MM.orderRoute = function (G, ref, stores) {
  const left = stores.slice(), out = []; let cur = ref;
  const ck = s => s.g + "|" + s.cor;
  while (left.length) {
    const d = MM.distMany(G, cur, left); let bi = 0;
    left.forEach((s, i) => { if (d.get(s.id) < d.get(left[bi].id)) bi = i; });
    const first = left[bi], key = ck(first);
    const grp = left.filter(s => ck(s) === key), rest = left.filter(s => ck(s) !== key);
    left.length = 0; left.push(...rest);
    let c2 = cur;
    /* dentro do corredor: do mais perto para o mais longe a partir de onde entra */
    const todo = grp.slice();
    while (todo.length) {
      const dd = MM.distMany(G, c2, todo); let k = 0;
      todo.forEach((s, i) => { if (dd.get(s.id) < dd.get(todo[k].id)) k = i; });
      const s = todo.splice(k, 1)[0]; out.push(s); c2 = { g: s.g, x: s.door.x, y: s.door.y };
    }
    cur = c2;
  }
  return out;
};
/* nome do corredor mais próximo de um ponto do piso */
MM.laneAt = function (g, p) {
  let best = null, bd = Infinity;
  for (const L of g.lanes || []) {
    const sg = L.seg, dx = sg.x2 - sg.x1, dy = sg.y2 - sg.y1, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - sg.x1) * dx + (p.y - sg.y1) * dy) / l2));
    const d = Math.hypot(p.x - (sg.x1 + t * dx), p.y - (sg.y1 + t * dy));
    if (d < bd) { bd = d; best = L; }
  }
  return best && bd < (g.cw || 30) * 2.2 ? best.name : null;
};
/* horário de funcionamento: MM_CONFIG.horario = { "0":null, "2":"08:00-18:00", ... } (0 = domingo); sem config, devolve null */
MM.openState = function (now, hor) {
  hor = hor || (window.MM_CONFIG && MM_CONFIG.horario); if (!hor) return null;
  now = now || new Date();
  const tm = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v); return m ? +m[1] * 60 + +m[2] : null; };
  const slot = d => { const v = hor[d]; if (!v) return null; const [a, b] = String(v).split("-"); const x = tm(a), y = tm(b); return x == null || y == null ? null : [x, y]; };
  const dn = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], cur = now.getHours() * 60 + now.getMinutes(), t = slot(now.getDay());
  if (t && cur >= t[0] && cur < t[1]) { const left = t[1] - cur; return left <= 60 ? { open: true, soon: true, txt: `Fecha em ${left} min` } : { open: true, txt: "Aberto agora" }; }
  if (t && cur < t[0]) return { open: false, txt: `Abre hoje às ${String(Math.floor(t[0] / 60)).padStart(2, "0")}:${String(t[0] % 60).padStart(2, "0")}` };
  for (let k = 1; k <= 7; k++) { const d = (now.getDay() + k) % 7, n = slot(d); if (n) return { open: false, txt: `Fechado · abre ${k === 1 ? "amanhã" : dn[d]} ${String(Math.floor(n[0] / 60)).padStart(2, "0")}:${String(n[0] % 60).padStart(2, "0")}` }; }
  return { open: false, txt: "Fechado" };
};

/* ---------- QR Codes de posição ---------- */
MM.qrPoints = function (g) {
  const base = "qr-" + g.b + "-" + g.f.toLowerCase() + "-", out = [{ code: base + "entrada", label: "Entrada", x: g.entry.x, y: g.entry.y }];
  for (const L of g.lanes) [[0.03, "início"], [0.5, "meio"], [0.97, "fim"]].forEach(([t, nm], k) => {
    const s = L.seg; out.push({ code: base + L.slug + "-" + (k + 1), label: L.name + " · " + nm, x: s.x1 + (s.x2 - s.x1) * t, y: s.y1 + (s.y2 - s.y1) * t });
  });
  return out;
};
MM.resolveQR = function (hash, G) {
  const m = /^qr-(shopping|park|mini|real)-(t|p1|ss|g3)-(.+)$/.exec(hash || "");
  if (!m) return null;
  const g = G[m[1] + "|" + m[2].toUpperCase()]; if (!g) return null;
  const p = MM.qrPoints(g).find(q => q.code === hash);
  return p ? { g: g.key, x: p.x, y: p.y, label: p.label } : null;
};

/* ---------- desenho ---------- */
function lines(name) {
  const out = [""];
  for (const w of name.split(/\s+/)) {
    const cur = out[out.length - 1];
    if ((cur + " " + w).trim().length <= 10) out[out.length - 1] = (cur + " " + w).trim();
    else if (out.length < 2) out.push(w.slice(0, 10));
    else { out[1] = out[1].slice(0, 9) + "…"; break; }
  }
  return out;
}
/* trecho do passo atual: linha cheia por cima da rota, com a ponta indicando o sentido; passo sem deslocamento vira um anel */
function trechoSvg(pts) {
  const q = (pts || []).filter((p, i, a) => !i || Math.hypot(p.x - a[i - 1].x, p.y - a[i - 1].y) > 0.5); if (!q.length) return "";
  const z = q[q.length - 1];
  if (q.length < 2) return `<g class="trecho" transform="translate(${r1(z.x)} ${r1(z.y)})" pointer-events="none"><g class="pin"><circle r="15" fill="none" stroke="var(--halo,#fff)" stroke-width="7"/><circle r="15" fill="none" stroke="var(--me)" stroke-width="3.5"/></g></g>`;
  const l = q.map(p => r1(p.x) + "," + r1(p.y)).join(" "), y = q[q.length - 2], a = Math.atan2(z.y - y.y, z.x - y.x) * 180 / Math.PI;
  return `<g class="trecho" pointer-events="none"><polyline points="${l}" fill="none" stroke="var(--halo,#fff)" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${l}" fill="none" stroke="var(--me)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<g transform="translate(${r1(z.x)} ${r1(z.y)}) rotate(${r1(a)})"><g class="pin"><path d="M-8 -10L11 0L-8 10Z" fill="var(--me)" stroke="var(--halo,#fff)" stroke-width="2.5" stroke-linejoin="round"/></g></g></g>`;
}
/* "Onde parei": pino abaixo do ponto (a placa da entrada e os selos de andar ficam acima), em tamanho fixo de tela */
MM.CARRO = "M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3M7.5 14h.01M16.5 14h.01";
MM.PESSOA = "M12 11.5a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c.4-3.8 3.4-6 7.5-6s7.1 2.2 7.5 6";
const pareiSvg = (p, ico) => `<g class="parei" pointer-events="none" transform="translate(${r1(p.x)} ${r1(p.y)})"><g class="lgs"><path d="M0 14L7 23H-7Z" fill="var(--acc2,#6b1c2b)"/><circle cy="35" r="15" fill="var(--acc2,#6b1c2b)" stroke="var(--halo,#fff)" stroke-width="2"/><g transform="translate(-9.6 25.4) scale(.8)"><path d="${ico || MM.CARRO}" fill="none" stroke="var(--panel,#fff)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`;
function routeSvg(paths) {
  let h = "";
  paths.forEach((path, k) => {
    if (!path || path.length < 2) return;
    const pts = path.map(p => r1(p.x) + "," + r1(p.y)).join(" ");
    h += `<polyline points="${pts}" fill="none" stroke="var(--halo,#fff)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>` +
      `<polyline class="route" points="${pts}" fill="none" stroke="var(--me)" stroke-width="4" stroke-dasharray="8 4" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
  });
  return h;
}
/* legenda de catálogo: linha fina da loja escolhida até o rótulo REF + nome, como a legenda de uma peça no lookbook */
MM.corAbbr = c => { c = String(c || ""); const r = /^Rua\s*0?(\d+)/i.exec(c); if (r) return "R" + r[1].padStart(2, "0");
  const w = c.split(/\s+/).filter(x => x && !/^(da|do|dos|das|de|e)$/i.test(x));
  return w.length > 1 ? w.map(x => x[0]).join("").toUpperCase().slice(0, 3) : c.toUpperCase().slice(0, 4); };
/* REF para a busca: "VM 89" e "VM89", para casar com o que a pessoa vê no app */
MM.refKey = (cor, num) => { const n = String(num || "").split(/[\/,;]/)[0].trim(); if (!n) return ""; const r = MM.corAbbr(cor) + " " + n; return r + " " + r.replace(/\s/g, ""); };
MM.refOf = s => { const n = String(s.num || "").split(/[\/,;]/)[0].trim(); return n ? MM.corAbbr(s.cor) + " " + n : "S/Nº"; };
MM.legenda = function (g, s, toLeft, upForce) {
  if (!s) return "";
  const b = MM.bounds(g), nm = s.n.length > 26 ? s.n.slice(0, 25) + "…" : s.n, rf = s.num ? MM.refOf(s) : s.cor.toUpperCase();
  const W = Math.max(nm.length * 8.6, rf.length * 8) + 8, left = toLeft != null ? toLeft : s.cx > b.x + b.w * 0.62, up = upForce != null ? upForce : s.cy - b.y > b.h * 0.4, dx = left ? -1 : 1;
  const ex = dx * 30, ey = up ? -40 : 40, x2 = ex + dx * W, tx = (left ? x2 : ex) + 2;
  /* desenhada em px de tela: o grupo interno é escalado por --lgs (1 / pixels por unidade), então a legenda não encolhe com o zoom */
  return `<g class="legenda" aria-hidden="true" transform="translate(${r1(s.cx)} ${r1(s.cy)})"><g class="lgs"><path class="ln" d="M0 0L${ex} ${ey}H${r1(x2)}"/><circle class="pt" r="4.5"/>` +
    `<text class="rf" x="${r1(tx)}" y="${up ? ey - 24 : ey + 17}" font-size="13">${esc(rf)}</text>` +
    `<text class="nm" x="${r1(tx)}" y="${up ? ey - 6 : ey + 36}" font-size="17">${esc(nm)}</text></g></g>`;
};
MM.draw = function (g, o) {
  o = o || {}; let h = "";
  const paths = o.paths || (o.path ? [o.path] : []);
  /* planta desenhada com imagem: no app a própria imagem é o mapa; as formas ficam transparentes por cima (clique, destaque e rota) */
  const img = !o.edit && g.plan && !!g.bg;
  if (g.bg) h += `<image href="${g.bg.src}" x="0" y="0" width="${g.bg.w}" height="${g.bg.h}" opacity="${o.edit ? (g.plan ? 0.35 : 0.75) : img ? 1 : 0.45}" preserveAspectRatio="none"/>`;
  const SHC = { area: "var(--corr)", praca: "var(--praca,#efe6d2)", bloco: "var(--block,#ddd6cc)", loja: "var(--store)" };
  const ptsS = (pts, dx, dy) => pts.map(([x, y]) => r1(x - (dx || 0)) + "," + r1(y - (dy || 0))).join(" ");
  /* chão: áreas comuns e praças primeiro */
  for (const sh of g.shapes || []) if (!img && (sh.k === "area" || sh.k === "praca")) {
    const sel = o.selSeg === "S:" + sh.id;
    h += `<polygon ${o.edit ? `data-h="S:${sh.id}|m" style="cursor:move"` : 'pointer-events="none"'} points="${ptsS(sh.pts)}" fill="${SHC[sh.k]}" stroke="${sel ? "#e65100" : o.edit ? "rgba(0,0,0,.18)" : "none"}" stroke-width="${sel ? 2.5 : 1}" stroke-linejoin="round"/>`;
    if (sh.t) h += `<text class="zc" x="${r1(sh.cx)}" y="${r1(sh.cy + 4)}" font-size="${r1(Math.max(9, Math.min(16, sh.w / (sh.t.length * 0.7))))}" font-weight="900" fill="var(--acc2)" text-anchor="middle" pointer-events="none" letter-spacing=".5">${esc(sh.t.toUpperCase())}</text>`;
  }
  for (const s of g.segs) {
    const col = o.selSeg === s.id ? "#f0b65c" : s.loose ? "#f3c1b8" : s.kind === "link" && o.edit ? "#d9cdbd" : "var(--corr)";
    const op = g.hasArea ? (o.edit ? (o.selSeg === s.id ? 0.9 : 0.45) : 0) : g.bg ? 0.85 : 1;
    h += `<line ${o.edit ? `data-h="${s.id}|m"` : 'pointer-events="none"'} x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${col}" stroke-width="${g.hasArea && o.edit ? Math.min(g.cw, 10) : g.cw}" stroke-linecap="round" opacity="${op}"/>`;
  }
  for (const sh of g.shapes || []) if (!img && (sh.k === "bloco" || (sh.k === "loja" && (!sh.st || o.edit)))) {
    const sel = o.selSeg === "S:" + sh.id, nm = sh.st ? sh.st.n : sh.t || "";
    h += `<polygon ${o.edit ? `data-h="S:${sh.id}|m" style="cursor:move"` : 'pointer-events="none"'} points="${ptsS(sh.pts)}" fill="${sh.k === "bloco" ? SHC.bloco : o.edit && !sh.st ? "#fff7e8" : SHC.loja}" stroke="${sel ? "#e65100" : o.edit && !sh.st && sh.k === "loja" ? "#d08a2c" : "var(--line,#d8cfc2)"}" stroke-width="${sel ? 2.6 : 1.2}" stroke-linejoin="round"${o.edit && !sh.st && sh.k === "loja" ? ' stroke-dasharray="5 3"' : ""}/>`;
    if (nm || o.edit) { const fs = Math.max(6.5, Math.min(15, Math.min(sh.w / Math.max(4, (nm || "?").length * 0.62), sh.h * 0.32)));
      h += `<text x="${r1(sh.cx)}" y="${r1(sh.cy + fs * 0.35)}" font-size="${r1(fs)}" font-weight="800" fill="${sh.st ? "var(--ink)" : "var(--mut)"}" text-anchor="middle" pointer-events="none">${esc(nm || (sh.k === "loja" ? "sem loja" : ""))}</text>`; }
  }
  /* placa da entrada: no painel segue o mapa para poder arrastar; no app é desenhada mais abaixo, por cima dos rótulos */
  if (o.edit) { const e = g.entry; h += `<g data-h="entry" style="cursor:move"><rect x="${e.x - 44}" y="${e.y - 11}" width="88" height="22" rx="6" fill="var(--acc2)"/><text x="${e.x}" y="${e.y + 3.5}" font-size="9" font-weight="800" fill="#fff" text-anchor="middle">Entrada/Escadas</text></g>`; }
  /* rótulos numa camada própria, acima de todas as lojas: a caixa da loja vizinha nunca corta a pílula */
  let mks = "";
  for (const s of g.stores) {
    const on = !o.filter || o.filter(s), fora = o.foco && !o.foco.has(s.id) ? " fora" : "", sel = o.sel === s.id, col = MM.SEGCOLOR[s.prim] || "#999";
    if (s.poly && o.edit) continue;
    const k = s.poly ? Math.max(0.7, Math.min(1.9, Math.min(s.bw / 46, s.bh / 34))) : Math.min(1, s.bw / 40, s.bh / 30), ls = lines(s.n);
    h += `<g data-id="${s.id}" class="${s.dest || s.prim === "Alimentação" || s.big > 90 ? "anc" : ""}${fora}" opacity="${on ? 1 : 0.2}" style="cursor:pointer" transform="translate(${r1(s.cx)} ${r1(s.cy)}) rotate(${r1(s.ang)})">` +
      (s.poly ? `<polygon points="${ptsS(s.poly)}" fill="${sel ? "var(--hi,#ffc233)" : s.vaga ? "var(--vaga,#fff1c2)" : s.dest ? "var(--dest,#fffaf0)" : "var(--store)"}" stroke="${sel ? "var(--acc)" : s.vaga ? "#c98a00" : s.dest ? "#e2a400" : "var(--line,#d8cfc2)"}" stroke-width="${sel ? 2.6 : s.dest || s.vaga ? 1.8 : 1.2}" stroke-linejoin="round"${s.vaga ? ' stroke-dasharray="4 2"' : ""}${img ? ` fill-opacity="${sel ? 0.35 : 0.01}" stroke-opacity="${sel ? 1 : 0}"` : ""}/>` +
        `<polygon class="tint" points="${ptsS(s.poly)}" fill="${col}" pointer-events="none"${img ? ' fill-opacity=".12"' : ""}/>`
      : `<rect x="${-s.bw / 2}" y="${-s.bh / 2}" width="${s.bw}" height="${s.bh}" rx="2" fill="${sel ? "var(--hi,#ffc233)" : s.vaga ? "var(--vaga,#fff1c2)" : s.dest ? "var(--dest,#fffaf0)" : "var(--store)"}" stroke="${sel ? "var(--ink,#16163f)" : s.vaga ? "#c98a00" : s.dest ? "#e2a400" : "var(--line,#d8cfc2)"}" stroke-width="${sel ? 2.4 : s.dest || s.vaga ? 1.8 : 1}"${s.vaga ? ' stroke-dasharray="4 2"' : ""}/>` +
      `<rect class="tint"${sel ? ' opacity="0" style="opacity:0"' : ""} x="${-s.bw / 2}" y="${-s.bh / 2}" width="${s.bw}" height="${s.bh}" rx="2" fill="${col}" pointer-events="none"/>` +
      `<rect x="${-s.bw / 2}" y="${-s.bh / 2}" width="${s.bw}" height="5" fill="${sel ? "none" : col}"/>`);
    if (img) { /* o logo já está na imagem: só o marcador com o nome */ }
    else if (k > 0.45) {
      h += `<g transform="rotate(${r1(-s.ang)})"><g class="zi">${MM.icoSvg(s.ik, 0, -10.5 * k, 11 * k, s.vaga ? "#c98a00" : col)}</g>` +
        `<text class="zl" y="${ls.length > 1 ? r1(1.5 * k) : r1(3.5 * k)}" font-size="${r1(6.2 * k)}" font-weight="700" text-anchor="middle" fill="var(--ink,#2a2420)">${ls.map((t, i) => `<tspan x="0" dy="${i ? r1(7 * k) : 0}">${esc(t)}</tspan>`).join("")}</text>` +
        `<text class="zn" y="${r1(15 * k)}" font-size="${r1(5.4 * k)}" text-anchor="middle" fill="var(--mut,#8a7d72)">${esc(s.num.slice(0, 12))}</text></g>`;
    } else if (s.bw >= 9) h += `<g class="zi" transform="rotate(${r1(-s.ang)})">${MM.icoSvg(s.ik, 0, 0, 9, s.vaga ? "#c98a00" : col)}</g>`;
    { const col2 = s.vaga ? "#c98a00" : col, badge = s.dest ? "★" : s.vaga ? "🔑" : s.promo ? "%" : "", tin = MM.tinta(col2);
      const label = s.n + (s.num ? " · " + s.num : ""), txt = label.length > 26 ? label.slice(0, 25) + "…" : label, w = Math.round(txt.length * 5.6 + 38), hx = -w / 2;
      /* selo desenhado: destaque (estrela), vago (chave), promoção (etiqueta) */
      const BDG = { "★": "M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z", "🔑": "M15 13a4 4 0 100-8 4 4 0 000 8zM12.2 11.8L4 20M7 17l2.5 2.5", "%": "M3 12V4h8l10 10-8 8zM7.5 8.5h.01" };
      const bd = (x, y) => badge ? `<rect x="${r1(x - 6)}" y="${r1(y - 6)}" width="12" height="12" rx="2" fill="#fff" stroke="${col2}" stroke-width="1.3"/><g transform="translate(${r1(x - 4)} ${r1(y - 4)}) scale(.333)"><path d="${BDG[badge]}" fill="${badge === "★" ? col2 : "none"}" stroke="${col2}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>` : "";
      mks += `<g data-id="${s.id}" opacity="${on ? 1 : 0.2}" style="cursor:pointer" transform="translate(${r1(s.cx)} ${r1(s.cy)}) rotate(${r1(s.ang)})"><g class="mk${sel ? " sel" : ""}${fora}" data-s="${s.id}" transform="rotate(${r1(-s.ang)})">${sel ? `<circle class="pulse" r="10" fill="var(--hi,#ffc233)" pointer-events="none"/>` : ""}<g class="pin">` +
        `<g class="cm"><rect x="-10.5" y="-10.5" width="21" height="21" rx="2" fill="${col2}"/>${MM.icoSvg(s.ik, 0, 0, 14, tin)}${bd(8.5, -8.5)}</g>` +
        `<g class="pl"><rect x="${hx}" y="-12.5" width="${w}" height="25" rx="2" fill="var(--glass)" stroke-width="1"/><rect x="${hx}" y="-12.5" width="24" height="25" rx="2" fill="${col2}"/>${MM.icoSvg(s.ik, hx + 12, 0, 14, tin)}<text x="${hx + 30}" y="3.9" font-size="11" font-weight="700" font-stretch="88%" fill="var(--ink)">${esc(txt)}</text>${bd(hx + w - 4, -10)}</g>` +
        (sel ? `<g class="stip"><rect x="${r1(-(s.n.length * 3.1 + 9))}" y="-44" width="${r1(s.n.length * 6.2 + 18)}" height="17" rx="8.5" fill="var(--acc2,#6b1c2b)" stroke="#fff" stroke-width="1.5"/><text y="-32.2" font-size="9.5" font-weight="800" text-anchor="middle" fill="#fff">${esc(s.n)}</text></g>` : "") +
        `</g></g></g>`; }
    h += `</g>`;
  }
  h += mks;
  { const by = {}; for (const s of g.stores) if (!o.filter || o.filter(s)) (by[s.cor] || (by[s.cor] = [])).push(s);
    for (const k in by) { const l = by[k], cx = l.reduce((a, s) => a + s.cx, 0) / l.length, cy = l.reduce((a, s) => a + s.cy, 0) / l.length, cnt = {};
      l.forEach(s => cnt[s.prim] = (cnt[s.prim] || 0) + 1); const dom = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], col = MM.SEGCOLOR[dom] || "#777";
      h += `<g class="clu" data-cz="${r1(cx)}|${r1(cy)}" style="cursor:pointer" transform="translate(${r1(cx)} ${r1(cy)})"><g class="pin"><rect x="-17" y="-13" width="34" height="26" rx="2" fill="var(--sign,#16163f)"/><text y="5" font-size="15" font-weight="800" text-anchor="middle" fill="var(--sign-ink,#fff)" pointer-events="none">${l.length}</text></g></g>`; } }
  for (const L of g.lanes) {
    const s = L.seg, len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1, ux = (s.x2 - s.x1) / len, uy = (s.y2 - s.y1) / len;
    let a = Math.atan2(uy, ux) * 180 / Math.PI; const flip = a > 90.01 || a < -90.01; if (flip) a += 180;
    const lab = (t, anchor) => { const x = r1(s.x1 + ux * t), y = r1(s.y1 + uy * t); return `<text class="zc" x="${x}" y="${y}" dy="3" font-size="8.5" font-weight="800" fill="var(--acc2)" text-anchor="${anchor}" transform="rotate(${r1(a)} ${x} ${y})" pointer-events="none">${esc(L.name)}</text>`; };
    h += lab(6, flip ? "end" : "start");
    if (len > 260) h += lab(len - 6, flip ? "start" : "end");
  }
  h += o.trecho ? `<g opacity=".5">${routeSvg(paths)}</g>${trechoSvg(o.trecho)}` : routeSvg(paths);
  { const seen = {}; (o.badges || []).forEach(bd => { const kk = Math.round(bd.x / 20) + "," + Math.round(bd.y / 20), k = seen[kk] = (seen[kk] == null ? 0 : seen[kk] + 1); h += MM.badgeSvg(bd.x, bd.y, bd.text, !!MM.dark, Math.hypot(bd.x - g.entry.x, bd.y - g.entry.y) < 40, bd.dir, k); }); }
  if (paths.length && (!o.stops || o.fac)) { const l = paths[paths.length - 1], e = l[l.length - 1]; if (e) h += `<circle cx="${r1(e.x)}" cy="${r1(e.y)}" r="6" fill="var(--acc)" stroke="#fff" stroke-width="2" pointer-events="none"/>`; }
  if (o.feitos) for (const s of g.stores) if (o.feitos.includes(s.id)) h += `<g class="stp feito" transform="translate(${r1(s.door.x)} ${r1(s.door.y)})" pointer-events="none"><g class="pin"><path d="M0 0C-3-8-11-12-11-20a11 11 0 0122 0C11-12 3-8 0 0z" fill="var(--chip,#f4e8e5)" stroke="var(--mut,#6f4f55)" stroke-width="1.6"/><path d="M-4.5 -20l3 3 6-6" fill="none" stroke="var(--mut,#6f4f55)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
  if (o.stops) for (const s of g.stores) { const n = o.stops[s.id]; if (n) h += `<g class="stp" transform="translate(${r1(s.door.x)} ${r1(s.door.y)})" pointer-events="none"><g class="pin"><path d="M0 0C-3-8-11-12-11-20a11 11 0 0122 0C11-12 3-8 0 0z" fill="var(--lst)" stroke="#fff" stroke-width="2.4"/><text y="-16.5" font-size="11" font-weight="900" fill="var(--lst-ink,#fff)" text-anchor="middle">${n}</text></g></g>`; }
  if (o.me) h += `<g transform="translate(${o.me.x} ${o.me.y})" pointer-events="none"><g class="pin"><circle class="pulse" r="8" fill="var(--me)"/><circle r="9" fill="var(--me)" stroke="#fff" stroke-width="3"/><circle r="3" fill="#fff"/></g></g>`;
  if (o.parei) h += pareiSvg(o.parei);
  if (o.enc) h += pareiSvg(o.enc, MM.PESSOA);
  /* placa da entrada em tamanho fixo de tela, acima dos rótulos das lojas e da rota */
  if (!o.edit) { const EX = g.entry.x, EY = g.entry.y; h += `<g class="ent" data-x="${r1(EX)}" data-y="${r1(EY)}" pointer-events="none" transform="translate(${r1(EX)} ${r1(EY)})"><g class="lgs"><rect x="-56" y="-12" width="112" height="24" rx="2" fill="var(--ent-bg,#6b1c2b)" stroke="var(--halo)" stroke-width="1.5"/><text y="4.5" font-size="12" font-weight="800" fill="var(--ent-ink,#fff)" text-anchor="middle">Entrada/Escadas</text></g></g>`; }
  for (const m of (MM.MARCOS[g.key] || [])) { const t = MM.MT[m.t]; if (t) h += `<g ${o.edit ? `data-h="M:${m.id}|m" style="cursor:move"` : 'pointer-events="none"'}><circle cx="${r1(m.x)}" cy="${r1(m.y)}" r="${o.edit ? 13 : 9.5}" fill="var(--panel,#fff)" stroke="${o.selSeg === "M:" + m.id ? "#e65100" : "var(--acc2,#6b1c2b)"}" stroke-width="${o.selSeg === "M:" + m.id ? 3.2 : 1.8}"/>${MM.mtSvg(m.t, m.x, m.y, 12, "var(--acc2,#6b1c2b)")}</g>`; }
  if (o.qr) for (const p of o.qr) h += `<g pointer-events="none"><rect x="${p.x - 5}" y="${p.y - 5}" width="10" height="10" rx="2" fill="#111"/><rect x="${p.x - 2.5}" y="${p.y - 2.5}" width="5" height="5" fill="#fff"/></g>`;
  if (!o.edit && o.sel != null && !o.semLegenda) h += MM.legenda(g, g.stores.find(x => x.id === o.sel), o.legLeft, o.legUp);
  if (o.edit && o.selSeg && o.selSeg.startsWith("S:")) { const sh = (g.shapes || []).find(x => "S:" + x.id === o.selSeg);
    if (sh) sh.pts.forEach(([x, y], i) => { const [x2, y2] = sh.pts[(i + 1) % sh.pts.length];
      h += `<circle class="hd hm" data-h="S:${sh.id}|a${i}" cx="${r1((x + x2) / 2)}" cy="${r1((y + y2) / 2)}" r="5" fill="#fff" stroke="#e65100" stroke-width="2" style="cursor:copy"/>`;
      h += `<circle class="hd hv" data-h="S:${sh.id}|v${i}" cx="${r1(x)}" cy="${r1(y)}" r="7" fill="#e65100" stroke="#fff" stroke-width="2.5" style="cursor:move"/>`; }); }
  if (o.draft && o.draft.length) { const d = o.draft; h += `<polyline points="${ptsS(d)}" fill="rgba(230,81,0,.12)" stroke="#e65100" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>` + d.map(([x, y], i) => `<circle class="hd" cx="${r1(x)}" cy="${r1(y)}" r="${i ? 5 : 8}" fill="${i ? "#e65100" : "#fff"}" stroke="#e65100" stroke-width="2.5" pointer-events="none"/>`).join(""); }
  if (o.edit) for (const s of g.segs.filter(x => x.kind === "link").concat(g.segs.filter(x => x.kind === "lane"))) for (const k of [1, 2]) {
    if (g.hasArea && o.selSeg !== s.id) continue;
    h += `<circle class="hd" data-h="${s.id}|${k}" cx="${s["x" + k]}" cy="${s["y" + k]}" r="8" fill="${s.kind === "lane" ? "var(--acc2)" : "var(--acc)"}" stroke="#fff" stroke-width="2.5" style="cursor:move"/>`;
  }
  return h;
};

/* ---------- visão 3D (projeção ortográfica inclinada, girável) ---------- */
MM.proj3 = function (g, rot) {
  const b = MM.bounds(g), cx = b.x + b.w / 2, cy = b.y + b.h / 2, th = (rot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), K = 0.62, Z = 0.79;
  const P = (x, y, z) => { const dx = x - cx, dy = y - cy; return { x: dx * c - dy * s, y: (dx * s + dy * c) * K - (z || 0) * Z }; };
  const inv = (sx, sy) => { const xr = sx, yr = sy / K; return { x: cx + c * xr + s * yr, y: cy - s * xr + c * yr }; };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) for (const z of [-9, 28]) { const p = P(x, y, z); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { P, inv, c, s, K, Z, cx, cy, rot: rot || 0, b, bounds: { x: x0 - 6, y: y0 - 6, w: x1 - x0 + 12, h: y1 - y0 + 12 } };
};
function hexMix(h, to, t) {
  if (!/^#[0-9a-f]{6}$/i.test(h)) return h;
  const n = parseInt(h.slice(1), 16), f = v => Math.round(v + (to - v) * t);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
/* selo de troca de andar: tamanho fixo na tela (--lgs) e acima da placa da entrada, para os dois nunca se cobrirem */
MM.badgeSvg = (x, y, text, D, perto, dir, k) => { k = k || 0; const dy = -26 * k, ar = dir ? 16 : 0, w = text.length * 7.2 + 20 + ar, x0 = -w / 2;
  /* seta desenhada (não caractere); perto da entrada, sem pino nem haste, para não cobrir a placa */
  const seta = dir ? `<path d="${dir === "up" ? "M0 5V-5M-4 -1L0 -5L4 -1" : "M0 -5V5M-4 1L0 5L4 1"}" transform="translate(${r1(x0 + 14)} -35)" fill="none" stroke="var(--bdg-ink,#fff)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : "";
  return `<g class="bdg" pointer-events="none" transform="translate(${r1(x)} ${r1(y)})"><g class="lgs"><g transform="translate(0 ${dy})"><rect x="${r1(x0)}" y="-46" width="${r1(w)}" height="22" rx="2" fill="var(--bdg-bg,#6b1c2b)" stroke="var(--halo,#fff)" stroke-width="1.5"/>${seta}${perto || k ? "" : `<path d="M0 -24V-6" stroke="var(--bdg-bg,#6b1c2b)" stroke-width="1.5"/><circle r="4" fill="var(--bdg-bg,#6b1c2b)" stroke="#fff" stroke-width="1.5"/>`}<text x="${r1(ar / 2)}" y="-30.5" font-size="12" font-weight="800" fill="var(--bdg-ink,#fff)" text-anchor="middle">${esc(text)}</text></g></g></g>`; };
MM.draw3d = function (g, o) {
  o = o || {}; const V = o.V, P = V.P, pt = p => r1(p.x) + "," + r1(p.y);
  const paths = o.paths || (o.path ? [o.path] : []);
  const poly = (ps, fill, stroke, sw, ex) => `<polygon points="${ps.map(pt).join(" ")}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw || 1}" stroke-linejoin="round"` : ""}${ex || ""}/>`;
  const vis = (nx, ny) => (nx * V.s + ny * V.c) * V.K > 0.001;
  const D = !!MM.dark, INK = D ? "#fbf0f2" : "#2a2420";
  const halo = ` paint-order="stroke" stroke="${D ? "#1f0f14" : "#fff"}" stroke-width="1.6" stroke-linejoin="round"`;
  const box = (cx, cy, ang, bw, bh, H, topFill, sideCol, stroke, sw, pts) => {
    const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const loc = pts ? pts.map(([x, y]) => ({ x: cx + x, y: cy + y })) : [[-bw / 2, -bh / 2], [bw / 2, -bh / 2], [bw / 2, bh / 2], [-bw / 2, bh / 2]].map(([x, y]) => ({ x: cx + x * ca - y * sa, y: cy + x * sa + y * ca }));
    let h = "", ar = 0; const n = loc.length;
    for (let i = 0; i < n; i++) { const A = loc[i], B = loc[(i + 1) % n]; ar += A.x * B.y - B.x * A.y; }
    const sg = ar >= 0 ? 1 : -1;
    loc.forEach((A, i) => {
      const B = loc[(i + 1) % n], dx = B.x - A.x, dy = B.y - A.y, ln = Math.hypot(dx, dy) || 1, nx = sg * dy / ln, ny = -sg * dx / ln; if (!vis(nx, ny)) return;
      const lx = nx * V.c - ny * V.s;
      h += poly([P(A.x, A.y, 0), P(B.x, B.y, 0), P(B.x, B.y, H), P(A.x, A.y, H)], hexMix(sideCol, 0, 0.1 + 0.22 * (lx + 1) / 2), "rgba(0,0,0,.18)", 0.5);
    });
    h += poly(loc.map(p => P(p.x, p.y, H)), topFill, stroke, sw);
    return { h, top: P(cx, cy, H) };
  };
  let h = "";
  const b = V.b, corners = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nx, ny], i) => {
    if (!vis(nx, ny)) return; const A = corners[i], B = corners[(i + 1) % 4];
    h += poly([P(A[0], A[1], 0), P(B[0], B[1], 0), P(B[0], B[1], -9), P(A[0], A[1], -9)], D ? "#14080c" : "#cdbfab", D ? "#0d0508" : "#bba98f", 0.8);
  });
  h += poly(corners.map(([x, y]) => P(x, y, 0)), D ? "#2a151c" : "#f4ede2", D ? "#4a2a33" : "#dccfbb", 1);
  [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([nx, ny], i) => {
    if (vis(nx, ny)) return; const A = corners[i], B = corners[(i + 1) % 4];
    h += poly([P(A[0], A[1], 0), P(B[0], B[1], 0), P(B[0], B[1], 16), P(A[0], A[1], 16)], D ? "#3a1f28" : "#e8e0d2", D ? "#5e3641" : "#b9ad99", 0.9);
  });
  if (g.bg) h += `<image href="${g.bg.src}" x="0" y="0" width="${g.bg.w}" height="${g.bg.h}" opacity="${g.plan ? 1 : 0.45}" preserveAspectRatio="none" transform="matrix(${V.c} ${V.K * V.s} ${-V.s} ${V.K * V.c} ${-V.c * V.cx + V.s * V.cy} ${V.K * (-V.s * V.cx - V.c * V.cy)})"/>`;
  /* ruas: primeiro todos os contornos, depois todos os pisos na mesma cor. Assim os cruzamentos se abrem em vez de uma rua cortar a outra */
  if (!g.hasArea) {
    const rua = (s, folga) => {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, m = g.cw / 2 + folga, e = (s.kind === "link" ? g.cw / 2 : 0) + folga;
      return [[s.x1 - ux * e - uy * m, s.y1 - uy * e + ux * m], [s.x2 + ux * e - uy * m, s.y2 + uy * e + ux * m], [s.x2 + ux * e + uy * m, s.y2 + uy * e - ux * m], [s.x1 - ux * e + uy * m, s.y1 - uy * e - ux * m]].map(([x, y]) => P(x, y, 0.2));
    };
    for (const s of g.segs) h += poly(rua(s, 1.2), D ? "#70434f" : "#b7a78d");
    for (const s of g.segs) h += poly(rua(s, 0), D ? "#462832" : "#ece1d0");
  }
  for (const sh of g.shapes || []) {
    if (!g.bg && (sh.k === "area" || sh.k === "praca")) h += poly(sh.pts.map(([x, y]) => P(x, y, 0.25)), sh.k === "praca" ? (D ? "#54303b" : "#efe2c8") : (D ? "#462832" : "#ece1d0"), D ? "#5a3540" : "#d9cbb6", 0.6);
    else if (sh.k === "bloco" || (sh.k === "loja" && !sh.st)) h += box(0, 0, 0, 0, 0, sh.k === "bloco" ? 10 : 6, D ? "#3d222b" : "#e9e2d6", D ? "#6d414d" : "#d8d0c2", "rgba(0,0,0,.2)", 0.6, sh.pts).h;
    if (sh.t && (sh.k === "area" || sh.k === "praca")) { const p = P(sh.cx, sh.cy, 0.5); h += `<text x="${r1(p.x)}" y="${r1(p.y)}" font-size="9" font-weight="900" fill="${D ? "#f3c9d0" : "#6b1c2b"}" text-anchor="middle" pointer-events="none"${halo}>${esc(sh.t.toUpperCase())}</text>`; }
  }
  for (const s of g.stores) { if (!s.door) continue; const a = P(s.door.x, s.door.y, 0.5); h += `<ellipse cx="${r1(a.x)}" cy="${r1(a.y)}" rx="3.2" ry="${r1(3.2 * V.K)}" fill="${s.vaga ? "#e2a400" : "var(--acc2)"}" opacity=".85" pointer-events="none"/>`; }
  /* nome da rua pintado no piso, na faixa que a loja da frente não cobre */
  for (const L of g.lanes) {
    const s = L.seg, len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1, k0 = ((s.x2 - s.x1) * V.c - (s.y2 - s.y1) * V.s) < 0 ? -1 : 1, ux = k0 * (s.x2 - s.x1) / len, uy = k0 * (s.y2 - s.y1) / len;
    const vx = -uy, vy = ux, A = [ux * V.c - uy * V.s, (ux * V.s + uy * V.c) * V.K], B = [vx * V.c - vy * V.s, (vx * V.s + vy * V.c) * V.K], fundo = B[1] > 0 ? -1 : 1, fs = Math.min(10, g.cw * 0.5);
    const lab = (t, anchor) => { const d = fundo * g.cw * 0.24, p = P((k0 > 0 ? s.x1 : s.x2) + ux * t + vx * d, (k0 > 0 ? s.y1 : s.y2) + uy * t + vy * d, 0.4); return `<text class="cor3" transform="matrix(${[A[0], A[1], B[0], B[1]].map(v => v.toFixed(3)).join(" ")} ${r1(p.x)} ${r1(p.y)})" y="${r1(fs * 0.35)}" font-size="${r1(fs)}" font-weight="800" fill="${D ? "#f3c9d0" : "#6b1c2b"}" text-anchor="${anchor}" pointer-events="none"${halo}>${esc(L.name)}</text>`; };
    h += lab(0, "start"); if (len > 260) h += lab(len, "end");
  }

  const depth = s => { const dx = s.cx - V.cx, dy = s.cy - V.cy; return dx * V.s + dy * V.c; };
  const stores = g.stores.slice().sort((a, b) => depth(a) - depth(b)), tops = {};
  for (const s of stores) {
    const on = !o.filter || o.filter(s), sel = o.sel === s.id, col = MM.SEGCOLOR[s.prim] || "#999";
    const H = !on ? 3 : sel ? 18 : s.dest ? 12 : 9, /* baixo o bastante para a rua de trás continuar à vista */ k = Math.min(1, s.bw / 40), wall = D ? "#6d414d" : "#d8d0c2";
    const bx = box(s.cx, s.cy, s.ang, s.bw, s.bh, s.poly ? Math.min(H, 8 + (sel ? 10 : 0)) : H, sel ? "#ffc233" : s.vaga ? (D ? "#5a4a12" : "#ffe69a") : s.dest ? (D ? "#4a2f38" : "#fffaf0") : (D ? hexMix(col, 22, 0.7) : hexMix(col, 255, 0.78)), sel ? "#d99a12" : wall, sel ? (D ? "#fff" : "#16163f") : s.vaga ? "#c98a00" : s.dest ? "#e2a400" : "rgba(0,0,0,.25)", sel ? 2 : s.dest ? 1.6 : 0.6, s.poly);
    tops[s.id] = bx.top;
    h += `<g data-id="${s.id}"${o.foco && !o.foco.has(s.id) ? ` class="fora"` : ""} opacity="${on ? 1 : 0.35}" style="cursor:pointer"><g class="bx">${bx.h}</g>`;
    if (on) {
      { const col2 = s.vaga ? "#c98a00" : col, rr = Math.max(8, 10.5 * k);
        h += `<g class="m3"><rect x="${r1(bx.top.x - rr * .95)}" y="${r1(bx.top.y - 2 - rr * .95)}" width="${r1(rr * 1.9)}" height="${r1(rr * 1.9)}" rx="1.8" fill="${col2}"/>${MM.icoSvg(s.ik, bx.top.x, bx.top.y - 2, rr * 1.3, MM.tinta(col2))}</g>`; }
      if (k > 0.5) h += `<text class="zl" x="${r1(bx.top.x)}" y="${r1(bx.top.y + 8)}" font-size="${r1(5.8 * k)}" font-weight="700" fill="${INK}" text-anchor="middle" pointer-events="none"${halo}>${esc(lines(s.n)[0])}</text>`;
    }
    h += `</g>`;
  }
  for (const m of (MM.MARCOS[g.key] || [])) { const t = MM.MT[m.t]; if (!t) continue; const p = P(m.x, m.y, 3); h += `<g pointer-events="none"><circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="9.5" fill="${D ? "#33202a" : "#fff"}" stroke="${D ? "#e8a0ab" : "#6b1c2b"}" stroke-width="1.8"/>${MM.mtSvg(m.t, p.x, p.y, 12, D ? "#f3c9d0" : "#6b1c2b")}</g>`; }
  const lift = paths.map(pa => (pa || []).map(p => P(p.x, p.y, 1.5)));
  lift.forEach(pa => { if (pa.length < 2) return; const pts = pa.map(pt).join(" "); h += `<polyline points="${pts}" fill="none" stroke="${D ? "#1f0f14" : "#fff"}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/><polyline class="route" points="${pts}" fill="none" stroke="var(--me)" stroke-width="4" stroke-dasharray="8 4" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`; });
  if (o.trecho) h += trechoSvg(o.trecho.map(p => P(p.x, p.y, 1.5)));
  if (o.parei) h += pareiSvg(P(o.parei.x, o.parei.y, 0));
  if (o.enc) h += pareiSvg(P(o.enc.x, o.enc.y, 0), MM.PESSOA);
  const pin = (p, fill, label) => `<g pointer-events="none" style="--pin-ink:${fill === "var(--lst)" ? "var(--lst-ink,#fff)" : "#fff"}"><line x1="${r1(p.x)}" y1="${r1(p.y)}" x2="${r1(p.x)}" y2="${r1(p.y - 15)}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><circle cx="${r1(p.x)}" cy="${r1(p.y - 20)}" r="8.5" fill="${fill}" stroke="#fff" stroke-width="2.2"/>${label != null ? `<text x="${r1(p.x)}" y="${r1(p.y - 16.8)}" font-size="9.5" font-weight="800" fill="var(--pin-ink,#fff)" text-anchor="middle">${label}</text>` : ""}</g>`;
  { const seen = {}; (o.badges || []).forEach(bd => { const p = P(bd.x, bd.y, 0), kk = Math.round(bd.x / 20) + "," + Math.round(bd.y / 20), k = seen[kk] = (seen[kk] == null ? 0 : seen[kk] + 1); h += MM.badgeSvg(p.x, p.y, bd.text, D, Math.hypot(bd.x - g.entry.x, bd.y - g.entry.y) < 40, bd.dir, k); }); }
  if (o.feitos) for (const s of g.stores) if (o.feitos.includes(s.id)) h += pin(P(s.door.x, s.door.y, 0), "var(--mut)", null);
  if (o.stops) { for (const s of g.stores) { const n = o.stops[s.id]; if (n) h += pin(P(s.door.x, s.door.y, 0), "var(--lst)", n); } }
  if (paths.length && (!o.stops || o.fac)) { const l = paths[paths.length - 1], e = l[l.length - 1]; if (e) h += pin(P(e.x, e.y, 0), "var(--acc)", null); }
  { const ep = P(g.entry.x, g.entry.y, 6), EX = ep.x, EY = ep.y; h += `<g class="ent" data-x="${r1(EX)}" data-y="${r1(EY)}" pointer-events="none" transform="translate(${r1(EX)} ${r1(EY)})"><g class="lgs"><rect x="-56" y="-12" width="112" height="24" rx="2" fill="var(--ent-bg,#6b1c2b)" stroke="var(--halo)" stroke-width="1.5"/><text y="4.5" font-size="12" font-weight="800" fill="var(--ent-ink,#fff)" text-anchor="middle">Entrada/Escadas</text></g></g>`; }
  if (o.sel != null) { const s = g.stores.find(x => x.id === o.sel); if (s && tops[s.id]) h += MM.legenda(g, Object.assign({}, s, { cx: tops[s.id].x, cy: tops[s.id].y }), o.legLeft, true); }
  if (o.me) { const p = P(o.me.x, o.me.y, 0); h += `<ellipse class="pulse3" cx="${r1(p.x)}" cy="${r1(p.y)}" rx="13" ry="${r1(13 * V.K)}" fill="var(--me)" opacity=".28" pointer-events="none"/>` + pin(p, "var(--me)", null); }
  return h;
};

/* ---------- arrastar / zoom ---------- */
MM.panZoom = function (svg, wrap, cb) {
  cb = cb || {}; let vb = { x: 0, y: 0, w: 400, h: 400 };
  const set = () => { svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); if (cb.view) cb.view(vb); };
  const world = (cx, cy) => { const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; const m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
  const zoom = (k, px, py) => {
    const r = svg.getBoundingClientRect(), p = world(px == null ? r.left + r.width / 2 : px, py == null ? r.top + r.height / 2 : py);
    const nw = Math.min(8000, Math.max(70, vb.w / k)); k = vb.w / nw;
    vb.x = p.x - (p.x - vb.x) / k; vb.y = p.y - (p.y - vb.y) / k; vb.w /= k; vb.h /= k; set();
  };
  const ptrs = new Map(); let ge = null;
  svg.addEventListener("pointerdown", e => {
    try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      const hd = cb.handle && e.target.closest("[data-h]");
      ge = { mode: hd ? "hold" : "tap", h: hd ? hd.getAttribute("data-h") : null, sx: e.clientX, sy: e.clientY, vb: Object.assign({}, vb), target: e.target };
      if (hd && cb.handle(ge.h, world(e.clientX, e.clientY), "start") === false) ge.mode = "tap";
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      ge = { mode: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y), vb: Object.assign({}, vb), mid: world((a.x + b.x) / 2, (a.y + b.y) / 2) };
    }
  });
  svg.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId) || !ge) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svg.getBoundingClientRect(), sc = Math.max(ge.vb ? ge.vb.w / r.width : 1, ge.vb ? ge.vb.h / r.height : 1);
    if (ge.mode === "pinch" && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], k = Math.hypot(a.x - b.x, a.y - b.y) / ge.d;
      const nw = Math.min(8000, Math.max(70, ge.vb.w / k)), kk = ge.vb.w / nw;
      vb.w = ge.vb.w / kk; vb.h = ge.vb.h / kk; vb.x = ge.mid.x - (ge.mid.x - ge.vb.x) / kk; vb.y = ge.mid.y - (ge.mid.y - ge.vb.y) / kk; set();
    } else if (ptrs.size === 1) {
      const dx = e.clientX - ge.sx, dy = e.clientY - ge.sy, far = Math.hypot(dx, dy) > 6;
      if (ge.mode === "tap" && far) ge.mode = "pan";
      if (ge.mode === "hold" && far) ge.mode = "drag";
      if (ge.mode === "pan") { vb.x = ge.vb.x - dx * sc; vb.y = ge.vb.y - dy * sc; set(); }
      if (ge.mode === "drag") cb.handle(ge.h, world(e.clientX, e.clientY), "move");
    }
  });
  const end = e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
    if (ge && ptrs.size === 0) {
      if (ge.mode === "drag") cb.handle(ge.h, world(e.clientX, e.clientY), "end");
      else if ((ge.mode === "tap" || ge.mode === "hold") && cb.tap) cb.tap(ge.target, world(e.clientX, e.clientY), ge.h);
    }
    if (ptrs.size === 0) ge = null;
    else if (ptrs.size === 1) { const [a] = [...ptrs.values()]; ge = { mode: "pan", sx: a.x, sy: a.y, vb: Object.assign({}, vb) }; }
  };
  svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
  svg.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  return {
    zoom, world, vb: () => vb,
    fit(b, maxW) {
      maxW = maxW || 900; const ar = (wrap.clientWidth || 1) / (wrap.clientHeight || 1);
      let w = Math.min(b.w, maxW), h = w / ar;
      if (maxW === Infinity && h < b.h) { h = b.h; w = h * ar; }
      vb = { x: w >= b.w ? b.x + (b.w - w) / 2 : b.x, y: h >= b.h ? b.y + (b.h - h) / 2 : b.y, w, h }; set();
    },
    center(x, y, w) { const ar = (wrap.clientWidth || 1) / (wrap.clientHeight || 1); w = w || vb.w; vb = { w, h: w / ar, x: x - w / 2, y: y - w / ar / 2 }; set(); }
  };
};
MM.hav = function (a, b, c, d) { const R = 6371e3, r = x => x * Math.PI / 180, dl = r(c - a), dn = r(d - b), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
})(window);
