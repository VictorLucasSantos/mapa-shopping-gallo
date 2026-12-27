/* Modo câmera: vídeo ao vivo + seta no chão apontando o próximo trecho da rota.
   Direção: bússola do celular (precisa alinhar uma vez por piso). Avanço: contador de passos, botão "Próximo"
   ou leitura do QR Code do corredor pela própria câmera. */
(function (W) {
"use strict";
const MM = W.MM, esc = MM.esc;
const diff = (a, b) => ((a - b + 540) % 360) - 180;
const STEP_M = 0.7;
let S = null, el = null;
const CI = { prev: "M15 6l-6 6 6 6", next: "M9 6l6 6-6 6", x: "M6 6l12 12M18 6L6 18", cam: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14", compass: "M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z", check: "M5 12.5l4.5 4.5L19 7" };
const ci = k => `<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="${CI[k]}"/></svg>`;

const CSS = `
#cam{position:fixed;inset:0;z-index:50;background:#111;color:#fff;display:none;font-family:inherit}
#cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#cam .ctop{position:absolute;left:10px;right:10px;top:10px;background:rgba(58,15,25,.9);border-bottom:2px solid var(--gold,#ffc233);border-radius:12px;padding:10px 12px}
#cins{font-size:18px;font-weight:800;line-height:1.25}#csub{font-size:13px;opacity:.9;margin-top:3px;line-height:1.35}
#cbar{height:5px;border-radius:999px;background:rgba(255,255,255,.25);margin-top:8px;overflow:hidden}#cbar i{display:block;height:100%;width:0;background:var(--gold,#ffc233)}
#carrow{position:absolute;left:50%;top:56%;width:210px;height:210px;margin:-105px 0 0 -105px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4));transition:transform .12s linear}
#carrow path{fill:#1a73e8;stroke:#fff;stroke-width:5;stroke-linejoin:round}
#cmini{position:absolute;left:10px;bottom:74px;width:128px;height:128px;border-radius:12px;background:var(--bg,#f7f1ee);border:2px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.4)}
#cmsg{position:absolute;right:10px;left:150px;bottom:78px;font-size:13px;font-weight:700;background:rgba(58,15,25,.9);border-radius:10px;padding:8px 10px;line-height:1.35;display:none}
#cam .cbot{position:absolute;left:10px;right:10px;bottom:12px;display:flex;gap:6px}
#cam .cbot button{flex:1;font:inherit;font-size:13px;font-weight:800;padding:12px 6px;min-height:46px;border-radius:12px;border:0;background:var(--panel,#fff);color:var(--ink,#2a1519);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px}
#cam .cbot button:disabled{opacity:.45;cursor:default}
#cam .cbot button:focus-visible{outline:2px solid var(--gold,#ffc233);outline-offset:2px}
#cam .cbot #cnext{flex:1.6;background:var(--acc,#cc3366);color:var(--acc-ink,#fff)}#cam #cclose{position:absolute;top:8px;right:8px;width:44px;height:44px;min-height:44px;padding:0;border-radius:10px;border:0;background:var(--panel,#fff);color:var(--ink,#2a1519);display:grid;place-items:center;cursor:pointer;z-index:4}
#cam .ctop{padding-right:60px}
#cam.done #carrow{display:none}
#cam .ctop,#cam .cbot,#cmsg{z-index:3}
#ccone{display:none;position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;z-index:2;pointer-events:none;transition:transform .15s linear}
#ccone path{fill:rgba(26,115,232,.38)}
#cdot{display:none;position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 2px rgba(26,115,232,.35),0 2px 8px rgba(0,0,0,.4);z-index:2;pointer-events:none}
#cam.mapmode{background:var(--bg,#f7f1ee)}
#cam.mapmode video,#cam.mapmode #carrow{display:none}
#cam.mapmode #ccone,#cam.mapmode #cdot{display:block}
#cam.mapmode #cmini{left:-25%;top:-25%;bottom:auto;width:150%;height:150%;border:0;border-radius:0;box-shadow:none;background:transparent;z-index:1;transition:transform .15s linear;pointer-events:none}
#cam.mapmode #cmsg{left:10px;right:10px;bottom:74px}
#cam .cbot #cmode{flex:1.1}`;

function ui() {
  if (el) return el;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement("div"); el.id = "cam"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Navegação até a loja");
  el.innerHTML = `<video playsinline autoplay muted></video>
    <div class="ctop"><div id="cins" aria-live="polite"></div><div id="csub"></div><div id="cbar"><i></i></div></div>
    <svg id="carrow" viewBox="-50 -50 100 100"><path d="M0 -44 L28 0 H11 V42 H-11 V0 H-28 Z"/></svg>
    <svg id="cmini" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"></svg>
    <svg id="ccone" viewBox="-50 -50 100 100"><path d="M0 0 L-24 -46 A52 52 0 0 1 24 -46 Z"/></svg><div id="cdot"></div><div id="cmsg" aria-live="polite"></div>
    <div class="cbot"><button id="cprev">${ci("prev")}Voltar</button><button id="cmode"></button><button id="calign">${ci("compass")}Alinhar</button><button id="cnext"></button></div>`;
  el.querySelector(".ctop").insertAdjacentHTML("beforeend", `<button id="cclose" aria-label="Fechar">${ci("x")}</button>`);
  el.setAttribute("tabindex", "-1");
  el.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") { const b = [...el.querySelectorAll("#cam button")].filter(x => !x.disabled && x.offsetParent); if (!b.length) return;
      const i = b.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? b.length - 1 : i - 1) : (i < 0 || i >= b.length - 1 ? 0 : i + 1); e.preventDefault(); b[n].focus(); }
  });
  document.body.appendChild(el);
  const $ = id => document.getElementById(id);
  $("cclose").onclick = close;
  $("cnext").onclick = () => step(1);
  $("cprev").onclick = () => step(-1);
  $("calign").onclick = align;
  $("cmode").onclick = () => setMode(!S.mapMode);
  return el;
}
const $ = id => document.getElementById(id);

/* trechos retos da rota: direção (graus no mapa, horário a partir de "cima"), comprimento e nome do corredor */
function legsOf(g, pts) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y, len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const b = Math.atan2(dx, -dy) * 180 / Math.PI, l = out[out.length - 1];
    if (l && Math.abs(diff(b, l.b)) < 10) { l.len += len; l.end = pts[i]; }
    else out.push({ b, len, start: pts[i - 1], end: pts[i] });
  }
  for (const l of out) {
    // corredor deste trecho: o segmento mais próximo que corre na mesma direção
    const mid = { x: (l.start.x + l.end.x) / 2, y: (l.start.y + l.end.y) / 2 }, ux = (l.end.x - l.start.x) / l.len, uy = (l.end.y - l.start.y) / l.len;
    let best = null;
    for (const sg of g.segs) {
      const dx = sg.x2 - sg.x1, dy = sg.y2 - sg.y1, L = Math.hypot(dx, dy) || 1; if (Math.abs(ux * dy / L - uy * dx / L) > 0.26) continue;
      const t = Math.max(0, Math.min(1, ((mid.x - sg.x1) * dx + (mid.y - sg.y1) * dy) / (L * L))), d = Math.hypot(mid.x - sg.x1 - t * dx, mid.y - sg.y1 - t * dy);
      if (!best || d < best.d) best = { d, seg: sg };
    }
    const n = best && best.d < 20 ? best : MM.nearest(g, mid);
    l.name = n ? n.seg.name : ""; l.lane = !!n && n.seg.kind === "lane"; l.m = Math.max(1, l.len * g.mpu);
  }
  return out.filter(l => l.m >= 1.5 || l === out[out.length - 1]);
}
function plan(from) {
  const w = MM.walk(S.g, from, S.store, "");
  S.pts = w.pts; S.legs = legsOf(S.g, w.pts); S.arrive = w.steps[w.steps.length - 1]; S.i = 0; S.walked = 0;
  if (!S.legs.length) S.i = 0;
}

/* bússola: direção para onde a câmera traseira aponta (0 = norte, horário) */
function headingOf(e) {
  if (typeof e.webkitCompassHeading === "number") return e.webkitCompassHeading;
  if (e.alpha == null || !(e.absolute || e.type === "deviceorientationabsolute")) return null;
  const r = Math.PI / 180, a = e.alpha * r, b = (e.beta || 0) * r, c = (e.gamma || 0) * r;
  const x = Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c), y = Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c);
  if (Math.hypot(x, y) > 0.35) return (Math.atan2(-x, -y) * 180 / Math.PI + 360) % 360;   // celular em pé
  return (360 - e.alpha) % 360;                                                            // celular deitado
}
function onOrient(e) {
  const h = headingOf(e); if (h == null) return;
  S.heading = S.heading == null ? h : (S.heading + diff(h, S.heading) * 0.25 + 360) % 360; S.compass = true; paintArrow(); mapSpin();
}
/* contador de passos simples (pico de aceleração) */
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  const m = Math.hypot(a.x, a.y, a.z); S.avg = S.avg == null ? m : S.avg * 0.9 + m * 0.1;
  const t = Date.now();
  if (m - S.avg > 1.3 && t - (S.lastStep || 0) > 320) { S.lastStep = t; walked(STEP_M); }
}
function walked(m) {
  if (!S || S.done) return; const l = S.legs[S.i]; if (!l) return;
  S.walked += m; paintProgress(); autoAlign();
  /* no último trecho o pedômetro não registra a chegada sozinho: a pessoa confirma em "Cheguei" */
  if (S.walked >= l.m - 1) { try { navigator.vibrate && navigator.vibrate(120); } catch (e) {} if (S.i < S.legs.length - 1) step(1); }
}
function pos() {
  const l = S.legs[S.i]; if (!l) return S.store.door;
  const t = Math.min(1, S.walked / l.m); return { x: l.start.x + (l.end.x - l.start.x) * t, y: l.start.y + (l.end.y - l.start.y) * t };
}
function step(d) {
  if (!S) return;
  if (d > 0 && S.done) {
    const n = S.cb.next && S.cb.next();
    if (!n) return close();
    S.g = n.g; S.store = n.store; S.done = false; S.lastQR = null; plan(n.from);
    paint(); if (n.note) { note(n.note, 7000); S.noteUntil = Date.now() + 7000; } return;
  }
  if (d > 0) { if (S.i >= S.legs.length - 1) { S.done = true; S.cb.move && S.cb.move(S.store.door, S.g.key, "chegou", S.store); return paint(); } S.i++; }
  else { if (S.done) S.done = false; else if (S.i > 0) S.i--; }
  S.walked = 0; S.al = []; paint();
}
function align() {
  if (S.heading == null) return note("Este aparelho não informou a bússola. Siga as instruções do texto e use “Próximo” a cada esquina.");
  const l = S.legs[S.i]; if (!l) return;
  setNorth((S.heading - l.b + 360) % 360); note("Alinhado. A seta agora acompanha o celular.", 2500); paint();
}
function setNorth(n) {
  S.north = n; S.al = [];
  try { const o = JSON.parse(localStorage.getItem("gallo_north") || "{}"); o[S.g.key] = n; localStorage.setItem("gallo_north", JSON.stringify(o)); } catch (e) {}
}
/* sem alinhar: depois de ~6 passos com a bússola firme, assume que a pessoa anda no sentido do trecho e alinha sozinha */
function autoAlign() {
  const l = S.legs[S.i]; if (S.north != null || S.heading == null || !S.compass || !l) return;
  (S.al = S.al || []).push(S.heading); if (S.al.length > 6) S.al.shift(); if (S.al.length < 6) return;
  const r = Math.PI / 180, x = S.al.reduce((a, h) => a + Math.cos(h * r), 0), y = S.al.reduce((a, h) => a + Math.sin(h * r), 0);
  const mean = (Math.atan2(y, x) / r + 360) % 360;
  if (S.al.some(h => Math.abs(diff(h, mean)) > 22)) return;
  setNorth((mean - l.b + 360) % 360); note("Mapa alinhado automaticamente pelo seu caminhar. Se a seta parecer errada, toque em Alinhar apontando o celular ao longo do corredor.", 5000); paint();
}
/* modo Mapa (estilo Maps): ponto azul fixo no centro, cone da direção, mapa gira para a frente ficar para cima */
function setMode(map) {
  S.mapMode = !!map; try { localStorage.setItem("gallo_cammode", map ? "map" : "cam"); } catch (e) {}
  el.classList.toggle("mapmode", S.mapMode); $("cmode").innerHTML = S.mapMode ? ci("cam") + "Câmera" : ci("map") + "Mapa";
  if (!S.mapMode && !S.stream) startCam();
  paint(); mapSpin();
}
function mapSpin() {
  if (!S || !S.mapMode) return;
  const l = S.legs[S.i], m = $("cmini"), c = $("ccone");
  if (S.north != null && S.heading != null) {
    const mh = (S.heading - S.north + 360) % 360, cur = S.rot == null ? -mh : S.rot, t = -mh;
    S.rot = cur + (((t - cur) % 360) + 540) % 360 - 180;
    m.style.transform = `rotate(${S.rot.toFixed(1)}deg)`; c.style.transform = "rotate(0deg)";
  } else {
    m.style.transform = "rotate(0deg)"; S.rot = null; c.style.transform = `rotate(${(l && !S.done ? l.b : 0).toFixed(1)}deg)`;
  }
}
function note(t, ms) { const m = $("cmsg"); m.textContent = t; m.style.display = "block"; clearTimeout(note.t); if (ms) note.t = setTimeout(() => m.style.display = "none", ms); }

function paintArrow() {
  if (!S || S.done) return; const l = S.legs[S.i]; if (!l) return;
  const rel = S.north != null && S.heading != null ? diff(l.b + S.north, S.heading) : 0;
  $("carrow").style.transform = `perspective(420px) rotateX(58deg) rotateZ(${rel.toFixed(1)}deg)`;
}
function paintProgress() {
  const l = S.legs[S.i]; if (!l) return;
  $("cbar").firstChild.style.width = Math.min(100, S.walked / l.m * 100) + "%";
  const left = Math.max(0, Math.round((l.m - S.walked) / 5) * 5);
  const nx = S.legs[S.i + 1];
  let then;
  if (nx) { const d = diff(nx.b, l.b), rf = Math.abs(d) < 25 ? null : MM.refLoja(S.g, l.end, S.store.id); then = `depois${rf ? `, perto da loja ${esc(rf.n)},` : ""} ${Math.abs(d) < 25 ? "siga em frente" : d > 0 ? "vire à <b>direita</b>" : "vire à <b>esquerda</b>"}${nx.name ? ` ${nx.lane ? "na" : /^corredor|^passarela|^hall/i.test(nx.name) ? "no" : "em"} ${esc(nx.name)}` : ""}`; }
  else then = "a loja fica no fim deste trecho";
  $("csub").innerHTML = `${left > 0 ? `~${left} m` : "poucos passos"} · ${then}`;
  mini();
}
function mini() {
  const p = S.done ? S.store.door : pos(), m = $("cmini"), w = S.mapMode ? 170 : 230;
  m.setAttribute("viewBox", `${p.x - w / 2} ${p.y - w / 2} ${w} ${w}`);
  m.innerHTML = MM.draw(S.g, { sel: S.store.id, path: S.pts, me: p, semLegenda: true });
  /* placas de tamanho fixo (entrada, troca de andar) seguem a escala do mini-mapa */
  const px = m.clientWidth || 128; m.style.setProperty("--lgs", ((w / px) * (S.mapMode ? 1 : 0.7)).toFixed(3));
  mapSpin();
}
function paint() {
  el.classList.toggle("done", !!S.done);
  const tag = S.cb.tag ? S.cb.tag() : "", more = !!(S.cb.hasNext && S.cb.hasNext());
  $("cnext").innerHTML = S.done ? (more ? "Seguir" + ci("next") : ci("check") + "Concluir") : S.i >= S.legs.length - 1 ? ci("check") + "Cheguei" : "Próximo" + ci("next");
  $("cprev").disabled = !S.done && S.i === 0;
  if (S.done) { $("cmsg").style.display = "none"; $("cins").innerHTML = (tag ? tag + " · " : "") + S.arrive; $("csub").textContent = more ? "Toque em “Seguir” para ir à próxima loja da lista." : "Procure a fachada da loja."; $("cbar").firstChild.style.width = "100%"; return mini(); }
  const l = S.legs[S.i];
  if (!l) { S.done = true; S.cb.move && S.cb.move(S.store.door, S.g.key, "chegou", S.store); return paint(); } /* já na porta: conta como chegada */
  $("cins").innerHTML = `${tag ? tag + " · " : ""}trecho ${S.i + 1} de ${S.legs.length} · Siga ${l.lane ? "pela" : /^corredor|^passarela|^escada|^hall/i.test(l.name || "") ? "pelo" : "por"} <b>${esc(l.name || "este corredor")}</b>`;
  paintArrow(); paintProgress();
  if (S.north == null && !(S.noteUntil > Date.now())) note(S.compass === false ? "Sem bússola: use o texto e o botão “Próximo” a cada esquina." : S.mapMode ? "Comece a andar pelo corredor, no sentido da linha azul: o mapa se alinha sozinho. Ou aponte o celular ao longo do corredor e toque em Alinhar." : "Aponte a câmera ao longo do corredor, no sentido da linha azul do mapinha, e toque em Alinhar.");
}

async function scanLoop() {
  if (!("BarcodeDetector" in W)) return;
  let det; try { det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { return; }
  const v = el.querySelector("video");
  S.scan = setInterval(async () => {
    if (!S || v.readyState < 2) return;
    try {
      const r = await det.detect(v); if (!r.length) return;
      const m = /#(qr-[a-z0-9-]+)/.exec(r[0].rawValue || ""); if (!m || m[1] === S.lastQR) return;
      const p = S.cb.qr && S.cb.qr(m[1], S.g); if (!p) return;
      S.lastQR = m[1]; S.done = false; plan(p); S.cb.move && S.cb.move(p, S.g.key, "qr"); note("Posição atualizada pelo QR Code do corredor.", 3000); paint();
      try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    } catch (e) {}
  }, 700);
}

async function open(o) {
  ui(); if (S) close();
  const prev = document.activeElement;
  S = { g: o.g, store: o.store, cb: o, heading: null, compass: null, north: null, done: false, prevFocus: prev };
  try { const n = JSON.parse(localStorage.getItem("gallo_north") || "{}"); if (typeof n[o.g.key] === "number") S.north = n[o.g.key]; } catch (e) {}
  if (S.north == null && typeof o.g.north === "number") S.north = o.g.north;
  plan(o.from); el.style.display = "block"; $("cmsg").style.display = "none";
  // permissões de sensores no iOS precisam vir direto do toque
  try { if (W.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") await DeviceOrientationEvent.requestPermission(); } catch (e) {}
  try { if (W.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function") await DeviceMotionEvent.requestPermission(); } catch (e) {}
  if (!S) return;
  S.oev = "ondeviceorientationabsolute" in W ? "deviceorientationabsolute" : "deviceorientation";
  W.addEventListener(S.oev, onOrient); W.addEventListener("devicemotion", onMotion);
  setTimeout(() => { if (S && S.compass == null) { S.compass = false; if (!S.done) paint(); } }, 2500);
  S.mapMode = (() => { try { return localStorage.getItem("gallo_cammode") !== "cam"; } catch (e) { return true; } })();
  el.classList.toggle("mapmode", S.mapMode); $("cmode").innerHTML = S.mapMode ? ci("cam") + "Câmera" : ci("map") + "Mapa";
  paint(); try { $("cnext").focus({ preventScroll: true }); } catch (e) {}
  if (o.note) { note(o.note, 9000); S.noteUntil = Date.now() + 9000; }
  if (!S.mapMode) startCam();
}
async function startCam() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("sem câmera");
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    if (!S) { stream.getTracks().forEach(t => t.stop()); return; }
    S.stream = stream; const v = el.querySelector("video"); v.srcObject = stream; v.play().catch(() => {}); scanLoop();
  } catch (e) {
    if (S) note("Câmera indisponível ou bloqueada aqui (no site publicado em HTTPS ela funciona). A seta e os passos continuam valendo.", 6000);
  }
}
function close() {
  if (!S) return; el.classList.remove("mapmode");
  if (S.stream) S.stream.getTracks().forEach(t => t.stop());
  clearInterval(S.scan); W.removeEventListener(S.oev, onOrient); W.removeEventListener("devicemotion", onMotion);
  const v = el.querySelector("video"); v.srcObject = null; el.style.display = "none";
  const cb = S.cb, pf = S.prevFocus; S = null; cb.close && cb.close();
  try { if (pf && pf.isConnected && pf.offsetParent) pf.focus({ preventScroll: true }); else { const l = document.getElementById("lcam") || document.querySelector("#bar button.on"); l && l.focus({ preventScroll: true }); } } catch (e) {}
}
MM.cam = { open, close, _state: () => S, _walked: walked };
})(window);
