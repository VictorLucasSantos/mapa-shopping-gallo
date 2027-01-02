/* Visão "Região": os prédios no lugar certo, com as ruas em volta (dados em regiao-dados.js), e o caminho a pé entre eles.
   Usa as funções do index.html; igual nos dois mapas. REG, foraDe e mostraPasso ficam lá, para o app seguir inteiro se este arquivo não chegar.
   Unidade do desenho: metro. st.reg = true enquanto ela está aberta. */
"use strict";
const regPts = l => { const r = []; for (let i = 0; i < l.length; i += 2) r.push({ x: l[i], y: l[i + 1] }); return r; };
const regLugares = () => Object.entries(REG.lugares).filter(([b]) => Object.values(G).some(g => g.b === b));

/* ---------- abrir ---------- */
function abreRegiao(enquadra) {
  st.reg = true; $("mapwrap").classList.remove("carregando"); renderTabs(); draw(); $("sub").textContent = "Região da 44 · Goiânia";
  if (enquadra !== false) fitRegiao();
}
/* prédio tocado: abre o térreo (ou o primeiro andar que tiver) */
function abrePredio(b) { showGroup(G[b + "|T"] ? b + "|T" : MM.groupOrder(G).find(k => G[k].b === b), true); renderSheet(); $("tabs").querySelector(".tab.on").focus({ preventScroll: true }); }

/* trechos de rua da rota aberta, sem repetir ida e volta */
function regRuas() {
  let l = [];
  if (st.view === "store" && st.sel != null && !st.card) l = rotaLoja().ruas; else if (st.view === "fac" && st.fac) l = st.fac.lg.ruas; else if (st.view === "list" && st.list.length) l = planList().flatMap(x => x.ruas);
  const ja = new Set(); return l.filter(([a, b]) => { const k = [a, b].sort().join(); return !ja.has(k) && ja.add(k); });
}
const regPasso = () => { if (st.view !== "store" || st.sel == null || st.card || st.step == null) return null; const t = rotaLoja().geo[st.step]; return t && t.rua ? t : null; };
function fitRegiao() {
  const t = regPasso(), ruas = regRuas(), pts = t ? t.pts.slice() : ruas.flatMap(([a, b]) => REG.caminhos[a + ">" + b].trechos.flatMap(x => regPts(x[3])));
  if (!t) { const l = ruas.length ? regLugares().filter(([b]) => ruas.some(r => r.includes(b))) : regLugares(), f = l.length > 1 ? 30 : 130; l.forEach(([, p]) => pts.push({ x: p.x - f, y: p.y - f }, { x: p.x + f, y: p.y + f })); }
  fitPts(pts, { inteiro: true, livre: true });
}

/* ---------- desenho ---------- */
let regBase = "", regItens = [];
function desenhaRegiao() {
  if (!regBase) {
    const p = l => l.join(" "), via = (c, m) => REG.ruas.map(([w, l]) => `<polyline class="${c}" points="${p(l)}" stroke-width="${w + m}"/>`).join("");
    regBase = REG.verdes.map(l => `<polygon class="rg-verde" points="${p(l)}"/>`).join("") + REG.predios.map(l => `<polygon class="rg-viz" points="${p(l)}"/>`).join("") + REG.agua.map(l => `<polyline class="rg-agua" points="${p(l)}"/>`).join("") + via("rg-meio", 2) + via("rg-rua", 0);
  }
  const m = $("map"), ruas = regRuas(), passo = regPasso(), me = fromPos(), sel = (st.view === "store" && st.sel != null) ? STORES[st.sel].b : st.view === "fac" && st.fac ? G[st.fac.g].b : null;
  const alvo = sel || (me ? G[me.g].b : G[st.g].b), acesos = new Set(ruas.flat());
  let h = regBase; regItens = [];
  const lojas = {}; STORES.forEach(s => { if (!s.vaga) (lojas[s.b] = lojas[s.b] || { n: 0, f: 0, l: 0 }).n++; if (lojas[s.b]) { if (filtering() && match(s)) lojas[s.b].f++; if (st.list.includes(s.s)) lojas[s.b].l++; } });
  const linha = (l, c) => `<polyline class="${c}" points="${l.join(" ")}"/>`;
  let rota = "", pinos = "";
  ruas.forEach(([a, b]) => {
    const t = REG.caminhos[a + ">" + b].trechos, tudo = t.flatMap(x => x[3]), pa = REG.lugares[a], pb = REG.lugares[b];
    [pa, pb].forEach(q => rota += linha([q.x, q.y, ...q.ent], "rg-porta"));
    rota += linha(tudo, "rg-halo") + linha(tudo, "rg-rota" + (passo ? " rg-longe" : ""));
    pinos += `<g class="rg-esc" data-x="${pa.ent[0]}" data-y="${pa.ent[1]}"><circle class="rg-ini" r="7"/></g>`;
    if (!passo) pinos += `<g class="rg-esc" data-x="${pb.ent[0]}" data-y="${pb.ent[1]}"><circle class="rg-fim" r="8"/></g>`;
    regItens.push({ x: pa.ent[0], y: pa.ent[1] }, { x: pb.ent[0], y: pb.ent[1] });
  });
  if (passo) { const l = passo.pts.flatMap(q => [q.x, q.y]), z = passo.pts[passo.pts.length - 1], y = passo.pts[passo.pts.length - 2]; rota += linha(l, "rg-halo") + linha(l, "rg-rota");
    pinos += `<g class="rg-esc" data-x="${z.x}" data-y="${z.y}" data-r="${Math.round(Math.atan2(z.y - y.y, z.x - y.x) * 180 / Math.PI)}"><path class="rg-seta" d="M12 0L-7 -10L-3 0L-7 10Z"/></g>`; regItens.push({ x: z.x, y: z.y }); }
  let casas = "";
  regLugares().forEach(([b, p]) => {
    const B = BUILD[b], c = lojas[b] || { n: 0, f: 0, l: 0 }, on = b === alvo, sub = me && G[me.g].b === b ? "Você está aqui" : filtering() ? (c.f ? `${c.f} encontrada${c.f > 1 ? "s" : ""}` : "Nenhuma encontrada") : c.l ? `${c.l} da sua lista` : `${c.n} loja${c.n === 1 ? "" : "s"}`;
    casas += `<g class="rg-pr${on ? " on" : ""}${acesos.size && !acesos.has(b) ? " rg-longe" : ""}" data-pr="${b}" role="button" tabindex="0" aria-label="${esc(B.name)}, ${esc(p.rua)}. ${sub}. Abrir o mapa das lojas">${p.forma ? `<polygon class="rg-forma" points="${p.forma.join(" ")}"/>` : ""}<g class="rg-esc" data-x="${p.x}" data-y="${p.y}"><circle class="rg-pt" r="7"/></g><g class="rg-placa"><rect/><text class="rg-n">${esc(B.name)}</text><text class="rg-s">${esc(sub)}</text></g></g>`;
  });
  const gps = st.gps && st.watch != null ? `<g class="rg-esc" data-x="${(st.gps.lng - REG.lng0) * 111320 * Math.cos(REG.lat0 * Math.PI / 180)}" data-y="${-(st.gps.lat - REG.lat0) * 111320}"><circle class="rg-eu" r="8"/></g>` : "";
  m.innerHTML = h + `<g id="rgn"></g>` + rota + casas + pinos + gps;
  emFoco = null; m.removeAttribute("data-foco"); apagaMapa(m); $("mapwrap").setAttribute("data-reg", ""); $("mapwrap").toggleAttribute("data-rota", ruas.length > 0 && !document.documentElement.hasAttribute("data-hc"));
  m.setAttribute("role", "group"); m.setAttribute("aria-label", `Mapa da região com as ruas: ${regLugares().map(([b, p]) => `${BUILD[b].name}, ${p.rua}`).join("; ")}`);
  try { lod(pz.vb()); } catch (e) {} regRotulos();
}

/* ---------- placas e nomes de rua: tamanho fixo na tela, um nunca em cima do outro ---------- */
const regLarg = {};
function regMede(t, c, p) { const k = c + t; if (regLarg[k]) return regLarg[k]; const e = document.createElementNS("http://www.w3.org/2000/svg", "text"); e.setAttribute("class", c); e.textContent = t; p.append(e); const w = e.getComputedTextLength(); e.remove(); if (w && document.fonts && document.fonts.status === "loaded") regLarg[k] = w; return w; }
function regRotulos() {
  const m = $("map"), cam = m.querySelector("#rgn"); if (!st.reg || !cam) return;
  const vb = pz.vb(), wr = $("mapwrap").getBoundingClientRect(), W = wr.width, H = wr.height; if (!W || !H) return;
  const k = Math.min(W / vb.w, H / vb.h), ox = (W - vb.w * k) / 2 - vb.x * k, oy = (H - vb.h * k) / 2 - vb.y * k, X = x => x * k + ox, Y = y => y * k + oy, e = 1 / k;
  m.querySelectorAll(".rg-esc").forEach(g => g.setAttribute("transform", `translate(${g.dataset.x} ${g.dataset.y}) scale(${e})` + (g.dataset.r ? ` rotate(${g.dataset.r})` : "")));
  const cx = [], caixa = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 }), bate = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  document.querySelectorAll("#mapwrap .fab,#locb,#rgc").forEach(q => { const r = q.getBoundingClientRect(); if (r.width) cx.push(caixa(r.left - wr.left - 4, r.top - wr.top - 4, r.right - wr.left + 4, r.bottom - wr.top + 4)); });
  const fixos = cx.length; regItens.forEach(p => cx.push(caixa(X(p.x) - 10, Y(p.y) - 10, X(p.x) + 10, Y(p.y) + 10)));
  const lug = regLugares(); lug.forEach(([, p]) => cx.push(caixa(X(p.x) - 8, Y(p.y) - 8, X(p.x) + 8, Y(p.y) + 8)));
  /* a linha da rota, ponto a ponto: nome de rua não fica embaixo dela, e a placa só cobre se não houver outro lugar */
  const traco = []; regRuas().forEach(([a, b]) => REG.caminhos[a + ">" + b].trechos.forEach(t => { const l = t[3]; for (let i = 2; i < l.length; i += 2) { const x0 = X(l[i - 2]), y0 = Y(l[i - 1]), x1 = X(l[i]), y1 = Y(l[i + 1]), n = Math.min(400, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9)); for (let j = 0; j <= n; j++) traco.push([x0 + (x1 - x0) * j / (n || 1), y0 + (y1 - y0) * j / (n || 1)]); } }));
  /* placas: acima do ponto; se bater, embaixo, à direita ou à esquerda; na borda, encosta sem sair da tela */
  const placas = [...m.querySelectorAll(".rg-pr")].sort((a, b) => b.classList.contains("on") - a.classList.contains("on"));
  placas.forEach(g => {
    const p = REG.lugares[g.dataset.pr], pl = g.querySelector(".rg-placa"), [r, n, s] = pl.children, w = Math.max(regMede(n.textContent, "rg-n", m), regMede(s.textContent, "rg-s", m)) + 20, h = 44, x = X(p.x), y = Y(p.y);
    const visivel = x > 0 && x < W && y > 0 && y < H, c = [[x - w / 2, y - 14 - h], [x - w / 2, y + 14], [x + 14, y - h / 2], [x - 14 - w, y - h / 2], [x + 10, y - 10 - h], [x - 10 - w, y - 10 - h], [x + 10, y + 10], [x - 10 - w, y + 10]];
    [.25, .75].forEach(z => c.push([x - w * z, y - 14 - h], [x - w * z, y + 14])); cx.slice(0, fixos).forEach(o => { if (o.x0 > W / 2) c.push([o.x0 - w - 1, y - 14 - h], [o.x0 - w - 1, y + 14]); }); /* encostada nos botões */
    pl.style.display = visivel ? "" : "none"; if (!visivel) return;
    const porta = caixa(X(p.ent[0]) - 8, Y(p.ent[1]) - 8, X(p.ent[0]) + 8, Y(p.ent[1]) + 8); /* com um prédio só, a rua da entrada fica à vista; com vários, a placa junto do ponto vale mais */
    let bom = null, mal = 1e9;
    c.forEach(([a, b], i) => { const a2 = Math.max(4, Math.min(W - w - 4, a)), b2 = Math.max(4, Math.min(H - h - 4, b)), q = caixa(a2, b2, a2 + w, b2 + h); let v = i * .1 + Math.hypot(a2 - a, b2 - b) / 20; cx.forEach((o, j) => { if (bate(q, o)) v += j < fixos ? 60 : j < fixos + regItens.length ? 20 : 40; }); v += traco.filter(z => z[0] > q.x0 - 6 && z[0] < q.x1 + 6 && z[1] > q.y0 - 6 && z[1] < q.y1 + 6).length * 5; if (lug.length === 1 && bate(q, porta)) v += 3; if (v < mal) { mal = v; bom = q; } });
    cx.push(caixa(bom.x0 - 3, bom.y0 - 3, bom.x1 + 3, bom.y1 + 3));
    pl.setAttribute("transform", `translate(${(bom.x0 - ox) / k} ${(bom.y0 - oy) / k}) scale(${e})`); r.setAttribute("width", w); r.setAttribute("height", h);
    n.setAttribute("x", 10); n.setAttribute("y", 19); s.setAttribute("x", 10); s.setAttribute("y", 35);
  });
  /* nomes: seguem a rua; só aparecem onde cabem no trecho reto, com as ruas dos prédios e da rota na frente */
  const bolas = [], livre = b => b.every(([x, y]) => x > 8 && x < W - 8 && y > 8 && y < H - 8 && !cx.some(o => x + 8 > o.x0 && x - 8 < o.x1 && y + 8 > o.y0 && y - 8 < o.y1) && !traco.some(q => Math.abs(q[0] - x) < 14 && Math.abs(q[1] - y) < 14) && !bolas.some(q => Math.abs(q[0] - x) < 18 && Math.abs(q[1] - y) < 18 && Math.hypot(q[0] - x, q[1] - y) < 18));
  const passa = (t, c, x, y, r) => { const w = regMede(t, c, m), n = Math.ceil(w / 10), cs = Math.cos(r), sn = Math.sin(r), b = []; for (let i = 0; i <= n; i++) { const d = -w / 2 + w * i / n; b.push([x + cs * d, y + sn * d]); } return livre(b) ? b : null; };
  let h = ""; const ps = regPasso(), dentro = new Set(lug.map(([, p]) => p.rua)); regRuas().forEach(([a, b]) => REG.caminhos[a + ">" + b].trechos.forEach(t => dentro.add(t[0]))); if (ps) dentro.add(ps.nome);
  REG.refs.forEach(([t, x, y]) => { const b = passa(t, "rg-ref", X(x), Y(y), 0); if (b) { bolas.push(...b); h += `<text class="rg-ref" transform="translate(${x} ${y}) scale(${e})" dy="4">${esc(t)}</text>`; } });
  /* rua da entrada: o nome vai no trecho mais perto da porta (a Rua 67-A tem um de cada lado da Av. Leste-Oeste) */
  const portas = new Map(lug.map(([, p]) => [p.rua, p.ent]));
  const ruas = REG.nomes.slice().sort((a, b) => dentro.has(b[0]) - dentro.has(a[0]));
  ruas.forEach(([t, w, l]) => {
    if (k * w < 3 && !dentro.has(t)) return; /* de longe, só as ruas largas */
    const cl = "rg-nm" + (dentro.has(t) ? " rg-forte" : ""), larg = regMede(t, cl, m), postos = [];
    if (!l.ord) { l.sort((a, b) => b[3] - a[3]); l.ord = true; }
    const pt = portas.get(t), dp = q => Math.hypot(q[0] - pt[0], q[1] - pt[1]);
    for (const [x, y, a, L] of pt ? l.slice().sort((a, b) => dp(a) - dp(b)) : l) { if (L * k < larg + 6) { if (pt) continue; break; } const sx = X(x), sy = Y(y); if (sx < 0 || sy < 0 || sx > W || sy > H || postos.some(p => Math.hypot(p[0] - sx, p[1] - sy) < 320)) continue; const b = passa(t, cl, sx, sy, a * Math.PI / 180); if (!b) continue; bolas.push(...b); postos.push([sx, sy]); h += `<text class="${cl}" transform="translate(${x} ${y}) rotate(${a}) scale(${e})" dy="4.5">${esc(t)}</text>`; if (postos.length > 2) break; }
  });
  cam.innerHTML = h;
}
document.getElementById("map").addEventListener("keydown", e => { const g = (e.key === "Enter" || e.key === " ") && e.target.closest("[data-pr]"); if (g) { e.preventDefault(); e.stopPropagation(); abrePredio(g.dataset.pr); } });
if (document.fonts) document.fonts.ready.then(() => { if (typeof st !== "undefined" && st.reg) regRotulos(); });
