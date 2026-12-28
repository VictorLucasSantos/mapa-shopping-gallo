/* Modo totem (?totem=1) e modo apresentação (?apresentar=1). Usa as funções do index.html; igual nos dois mapas.
   Nenhum dos dois grava lista, posição ou preferências no aparelho; a apresentação também não conta nas estatísticas. */
"use strict";
(function () {
  if (!TOTEM && !DEMO) return;
  const raiz = document.documentElement, NOME = document.title.split(" · ")[0].replace(/^Mapa /, "");
  const el = (tag, id, html) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  let inicio = null; /* onde o totem está: vem do #qr-... no endereço */

  /* volta tudo ao começo, sem recarregar a página */
  function zera() {
    if (st.marking) { st.antes = null; setMarking(false); }
    Object.assign(st, { sel: null, card: false, guia: false, step: null, share: null, receb: null, fac: null, q: "", seg: null, list: [], manual: false, okey: "", parei: null, pnota: "", fav: [], enc: null, voz: false, rec: false, more: 60, view: "home", back: "home", legForce: null, me: inicio });
    st.visited.clear(); $("q").value = ""; try { document.activeElement.blur(); } catch (e) {}
    st.rot = -30; if (st.v3) setV3(false);
    setSheet("mid"); const k = inicio ? inicio.g : piso; if (st.g !== k) showGroup(k, false);
    refresh(true); fit(); $("sb").scrollTop = 0; $("hint").style.display = "none";
  }
  let piso = null;

  /* ---------- totem ---------- */
  function totem() {
    let seg = 60; try { seg = Math.max(5, +new URLSearchParams(location.search).get("espera") || 60); } catch (e) {}
    inicio = st.me; piso = st.g;
    const capa = el("button", "capa", `<b>Encontre sua loja</b><span>Toque na tela para começar</span>`);
    const aviso = el("div", "aviso", `<div role="alertdialog" aria-labelledby="avt"><b id="avt">Você ainda está aí?</b><span id="avs"></span><button class="btn pri" id="avb">Continuar</button></div>`);
    let t = null, c = null;
    const conta = () => { clearTimeout(t); clearInterval(c); aviso.hidden = true; if (capa.hidden) t = setTimeout(pergunta, seg * 1000); };
    const fecha = () => { clearInterval(c); aviso.hidden = true; zera(); if (MM.dark) applyTheme("light", true); if (raiz.hasAttribute("data-hc")) applyHC(false); capa.hidden = false; };
    function pergunta() {
      let n = 10; const diz = () => { $("avs").textContent = `A tela volta ao início em ${n} segundo${n > 1 ? "s" : ""}.`; };
      aviso.hidden = false; diz(); foco($("avb")); c = setInterval(() => { if (--n <= 0) fecha(); else diz(); }, 1000);
    }
    aviso.hidden = true; fecha();
    capa.onclick = () => { capa.hidden = true; conta(); };
    ["pointerdown", "keydown", "wheel", "input"].forEach(ev => document.addEventListener(ev, () => { if (capa.hidden) conta(); }, { passive: true, capture: true }));
    document.addEventListener("contextmenu", e => e.preventDefault());
  }

  /* ---------- apresentação ---------- */
  function apresenta() {
    piso = st.g; const D = allDist(), g = G[piso], lojas = STORES.filter(s => !s.vaga);
    const perto = g.stores.filter(s => !s.vaga && s.door).sort((a, b) => D.get(a.id) - D.get(b.id));
    const passos = s => MM.leg(G, null, s, "").steps.length, em = f => perto[Math.min(perto.length - 1, Math.floor(perto.length * f))];
    const alvo = perto.slice(Math.floor(perto.length * .3)).find(s => passos(s) >= 4) || em(.7);
    const tres = [...new Set([em(.15), em(.45), em(.8)])], vagas = STORES.filter(s => s.vaga), dest = STORES.filter(s => !s.vaga && (s.dest || s.promo));
    const termo = lojas.some(MM.matcher(STORES, "jeans", null)) ? "jeans" : (alvo.cats[0] || alvo.n);
    let vez = 0, i = 0, tocando = !matchMedia("(prefers-reduced-motion:reduce)").matches, rel = null;
    const rota = () => { selectStore(alvo.id, true, true); iniciaGuia(); if (lado()) todosPassos(); };
    const T = [
      ["Todas as lojas no celular", `${lojas.length} lojas em um mapa que abre pelo navegador, sem instalar nada.`, 6, async () => {}],
      ["Busca por loja, produto ou box", "Entende erros de digitação e mostra primeiro o que está mais perto.", 8, async ok => { for (let k = 1; k <= termo.length; k++) { if (!ok()) return; $("q").value = termo.slice(0, k); buscar(termo.slice(0, k)); await espera(220); } }],
      ["Rota passo a passo", "As lojas do caminho viram referência, e cada passo aparece destacado no mapa.", 11, async ok => { rota(); const n = rotaLoja().steps.length; for (let k = 1; k < n; k++) { await espera(2300); if (!ok()) return; vaiPasso(k, "pnext"); } }],
      ["O mesmo caminho em 3D", "Ajuda a reconhecer o corredor e a fachada antes de chegar.", 9, async ok => { rota(); setV3(true); for (let k = 0; k < 2; k++) { await espera(2600); if (!ok()) return; rotate(k ? 30 : -30); fitRoute(); } }],
      ["Várias lojas, um só trajeto", "A lista é organizada na ordem mais curta. Bom para quem vem comprar no atacado.", 8, async () => { st.list = tres.map(s => s.s); st.okey = ""; st.view = "list"; ensureOrder(); refresh(); fitRoute(); }],
      ["Do seu celular para o do grupo", "A lista vai por link ou QR Code. Aponte a câmera e teste agora.", 10, async () => { st.list = tres.map(s => s.s); st.okey = ""; st.view = "list"; ensureOrder(); refresh(); fitRoute(); abreShare({ tipo: "lista" }); }],
      ["Onde parei", "A pessoa guarda a entrada e a vaga, e o mapa mostra a volta.", 7, async () => { const p = em(.5); st.me = { g: p.g, x: p.door.x, y: p.door.y, how: "loja" }; st.parei = { g: piso, x: g.entry.x, y: g.entry.y, nota: "", quando: Date.now() }; goParei(); }],
      vagas.length && ["Boxes disponíveis no mapa", `${vagas.length} ${vagas.length > 1 ? "boxes aparecem" : "box aparece"} em destaque${(window.MM_CONFIG || {}).whatsLocacao ? ", com contato direto para locação" : ""}.`, 8, async () => filtraCat("_vaga")],
      dest.length && ["Lojas em destaque e promoções", "Um espaço de divulgação que o shopping pode oferecer aos lojistas.", 8, async () => filtraCat("_dest")],
      ["O que o painel mostra ao shopping", "Lojas mais procuradas, QR Codes lidos e as buscas sem resultado: o que o público quer e ainda não encontra.", 9, async () => mostra(`<b>No painel do shopping</b><ul>${[["search", "Lojas e produtos mais procurados"], ["alert", "Buscas sem resultado"], ["pin", "QR Codes mais lidos"], ["key", "Interesse em boxes vagos"], ["share", "Cliques no WhatsApp por loja"]].map(([k, t]) => `<li>${ic(k)}${t}</li>`).join("")}</ul>`)],
      ["Agora é com você", "Use o mapa à vontade ou veja a apresentação de novo.", 0, async () => mostra(`<b>Abra no seu celular</b><div class="qrbox">${MM.qrSvg(location.origin + location.pathname)}</div><span>Aponte a câmera para o código.</span>`)]
    ].filter(Boolean);
    const f = el("section", "faixa", `<div class="fx" role="status"><small id="fxn"></small><b id="fxt"></b><span id="fxd"></span></div>
      <div class="fb"><button class="ibt" id="fxa" aria-label="Anterior">${ic("back")}</button><button class="ibt" id="fxp"></button><button class="ibt" id="fxs" aria-label="Próximo">${ic("next")}</button><a class="btn" id="fxu" href="${location.pathname}">Usar o mapa</a></div><i id="fxb"></i>`);
    f.setAttribute("aria-label", "Apresentação");
    const cart = el("div", "cartao", ""), mostra = h => { cart.innerHTML = h; cart.hidden = false; }; cart.hidden = true;
    const mede = () => { raiz.style.setProperty("--faixa", f.offsetHeight + "px"); setAvail(); };
    const botao = () => { const fim = i === T.length - 1; $("fxp").innerHTML = ic(fim ? "reset" : tocando ? "pause" : "play"); $("fxp").setAttribute("aria-label", fim ? "Recomeçar" : tocando ? "Pausar" : "Continuar"); };
    const barra = s => { const b = $("fxb"); b.style.transition = "none"; b.style.width = "0"; if (s && tocando) { b.offsetWidth; b.style.transition = `width ${s}s linear`; b.style.width = "100%"; } };
    async function vai(k) {
      i = Math.max(0, Math.min(T.length - 1, k)); const eu = ++vez, [t, d, s, faz] = T[i]; clearTimeout(rel);
      $("fxn").textContent = `${NOME} · ${i + 1} de ${T.length}`; $("fxt").textContent = t; $("fxd").textContent = d; $("fxa").disabled = !i; $("fxs").disabled = i === T.length - 1; botao(); mede();
      cart.hidden = true; zera(); barra(s); const t0 = Date.now(); await faz(() => eu === vez); if (eu !== vez) return;
      if (s) rel = setTimeout(() => { if (tocando && eu === vez) vai(i + 1); }, Math.max(1500, s * 1000 - (Date.now() - t0)));
    }
    const pausa = () => { tocando = false; clearTimeout(rel); barra(0); botao(); };
    $("fxa").onclick = () => { pausa(); vai(i - 1); }; $("fxs").onclick = () => { pausa(); vai(i + 1); };
    $("fxp").onclick = () => { if (i === T.length - 1) { tocando = true; return vai(0); } if (tocando) return pausa(); tocando = true; vai(i + (vez > 1 || i ? 1 : 0)); };
    document.addEventListener("keydown", e => { if (e.target.matches("input,textarea")) return; if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); if (i < T.length - 1) $("fxs").click(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); if (i) $("fxa").click(); } });
    /* mexeu no app: a apresentação espera */
    ["header", "#mapwrap", "#sheet", "#bar"].forEach(q => document.querySelector(q).addEventListener("pointerdown", e => { if (e.isTrusted && tocando) { vez++; pausa(); } }, true));
    window.addEventListener("resize", mede); vai(0);
  }
  window.MODO = () => { raiz.dataset.modo = TOTEM ? "totem" : "demo"; if (TOTEM) totem(); else apresenta(); };
  if (TOTEM) raiz.dataset.modo = "totem"; else raiz.dataset.modo = "demo";
})();
