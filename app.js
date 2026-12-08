/* MAYARA JUNGES — LP Showrooms · comportamento geral
   Base: template da skill site-cinematografico (rolagem que toca o vídeo), adaptado. */
(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  /* ── Links (Calendly / WhatsApp / Instagram) a partir do config ───────── */
  const whatsUrl = `https://wa.me/${String(S.whatsapp?.numero || "").replace(/\D/g, "")}?text=${encodeURIComponent(S.whatsapp?.mensagem || "")}`;
  document.querySelectorAll(".js-whats").forEach((a) => (a.href = whatsUrl));
  if (S.agendamento) document.querySelectorAll(".js-agendar").forEach((a) => (a.href = S.agendamento));
  if (S.instagram) document.querySelectorAll(".js-insta").forEach((a) => (a.href = S.instagram));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));
  const rec = document.querySelector(".js-recesso");
  if (rec && S.recesso && new Date() <= new Date(S.recesso.ate)) { rec.textContent = S.recesso.texto; rec.hidden = false; }

  /* ── Cortina de abertura: abre quando a 1ª foto da pilha está pronta (ou em 2,6 s) ─ */
  let aberta = false;
  const abrir = () => { if (aberta) return; aberta = true; document.body.classList.add("aberto"); dispatchEvent(new Event("pagina-aberta")); };
  Promise.race([
    Promise.all([
      new Promise((r) => addEventListener("abertura-pronta", r, { once: true })),
      document.fonts ? document.fonts.ready : null,
    ]),
    new Promise((r) => setTimeout(r, 2600)),
  ]).then(() => setTimeout(abrir, reduzir ? 0 : 250));

  /* ── 1 · Abertura: as fotos caem uma sobre a outra, como um moodboard ─── */
  const pilha = document.querySelector(".pilha");
  if (pilha) {
    const cartas = [...pilha.querySelectorAll("img")].reverse(); // a01 (topo) … a10
    const n = cartas.length;
    const contador = document.querySelector(".js-contador");
    const primeira = cartas[0];
    const avisar = () => dispatchEvent(new Event("abertura-pronta"));
    (primeira.complete ? Promise.resolve() : new Promise((r) => { primeira.onload = primeira.onerror = r; }))
      .then(() => (primeira.decode ? primeira.decode().catch(() => {}) : null)).then(avisar);

    if (!reduzir) {
      const PASSO = 1150; // ms por foto
      let topoI = 0, timer = 0, naTela = true;
      const marcar = () => cartas.forEach((c, k) => (c.dataset.d = (topoI - k + n) % n));
      pilha.classList.add("ativa");
      marcar();
      const proxima = () => {
        const k = (topoI + 1) % n, c = cartas[k];
        if (c.complete && c.naturalWidth) {
          topoI = k;
          pilha.appendChild(c); // vai para o topo da pilha e reinicia a "queda"
          marcar();
          if (contador) contador.textContent = String(k + 1).padStart(2, "0");
        } else c.loading = "eager";
        agendar();
      };
      const agendar = () => { clearTimeout(timer); if (aberta && naTela && !document.hidden) timer = setTimeout(proxima, PASSO); };
      addEventListener("pagina-aberta", () => { cartas.forEach((c) => (c.loading = "eager")); timer = setTimeout(proxima, 700); }, { once: true });
      new IntersectionObserver(([e]) => { naTela = e.isIntersecting; agendar(); }).observe(pilha);
      document.addEventListener("visibilitychange", agendar);
    }
  }

  /* ── 1b · Dentro do showroom: o reel carrega cedo e já está tocando quando a pessoa chega ─ */
  const cine = document.querySelector(".cine");
  const videoCine = cine && cine.querySelector(".cine-video");
  if (videoCine) {
    // o layout se ajusta sozinho ao formato do arquivo: horizontal = tela cheia
    const formato = () => cine.classList.toggle("horizontal", videoCine.videoWidth > videoCine.videoHeight);
    videoCine.addEventListener("loadedmetadata", formato);
    if (videoCine.readyState >= 1) formato();
    // pede o download antes da hora, sem chamar load() (load() reinicia e pausa um vídeo que já tocava)
    const preparar = () => { if (videoCine.preload !== "auto") videoCine.preload = "auto"; };
    // começa a baixar logo depois que a página abre, para já estar tocando quando a pessoa chegar
    addEventListener("pagina-aberta", () => setTimeout(preparar, 900), { once: true });
    setTimeout(preparar, 4000);
  }

  /* ── Manifesto: palavras acendem com a rolagem ────────────────────────── */
  const manifesto = document.querySelector(".js-palavras");
  let palavras = [];
  if (manifesto) {
    const txt = manifesto.textContent.trim();
    const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    manifesto.innerHTML = `<span class="sr">${esc(txt)}</span>` + txt.split(/\s+/).map((w) => `<span class="p" aria-hidden="true">${esc(w)}</span>`).join(" ");
    palavras = [...manifesto.querySelectorAll(".p")];
  }

  /* ── Elementos guiados pela rolagem (um único laço por frame) ─────────── */
  const costuras = [...document.querySelectorAll(".costura")];
  const paralaxes = reduzir ? [] : [...document.querySelectorAll(".paralaxe")];
  const visita = document.querySelector(".visita");
  const passos = visita ? [...visita.querySelectorAll(".visita-passo")] : [];
  const fotosVisita = visita ? [...visita.querySelectorAll(".visita-fotos img")] : [];
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const barraCta = document.querySelector(".barra-cta");
  const final = document.querySelector(".final");
  let passoAtivo = -1, agendado = false;

  const progressoNaTela = (el, inicio = 0.9, fim = 0.35) => {
    const r = el.getBoundingClientRect();
    const a = innerHeight * inicio, b = innerHeight * fim - r.height;
    return clamp01((a - r.top) / (a - b));
  };

  const ativarPasso = (i) => {
    if (i === passoAtivo) return;
    passoAtivo = i;
    passos.forEach((p, n) => p.classList.toggle("ativo", n === i));
    fotosVisita.forEach((f, n) => { f.classList.toggle("ativo", n === i); f.classList.toggle("antes", n < i); });
  };

  const tick = () => {
    agendado = false;
    const vh = innerHeight;

    if (palavras.length) {
      const p = reduzir ? 1 : progressoNaTela(manifesto, 0.85, 0.45);
      const n = Math.round(p * palavras.length);
      palavras.forEach((w, i) => w.classList.toggle("on", i < n));
    }

    for (const c of costuras) {
      const p = reduzir ? 1 : progressoNaTela(c.parentElement, 0.85, 0.5);
      c.style.setProperty("--c", p.toFixed(3));
    }

    for (const el of paralaxes) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const c = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.setProperty("--y", `${(c * -50).toFixed(1)}px`);
    }


    const y = scrollY;
    topo && topo.classList.toggle("rolou", y > 40);
    const depoisDoHero = cine ? y > cine.offsetTop + cine.offsetHeight - vh * 0.8 : y > vh;
    const noFinal = final ? final.getBoundingClientRect().top < vh * 0.7 : false;
    whats && whats.classList.toggle("visivel", depoisDoHero);
    barraCta && barraCta.classList.toggle("visivel", depoisDoHero && !noFinal);
  };
  const pedir = () => { if (!agendado) { agendado = true; requestAnimationFrame(tick); } };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  tick();
  /* ── A visita: as fotos trocam sozinhas enquanto a pessoa lê ─────────── */
  if (visita && passos.length) {
    const DURACAO = 2800; // ms por passo
    let t0 = 0, raf = 0, naTela = false;
    const ir = (i) => { ativarPasso(i); t0 = performance.now(); passos.forEach((p) => p.style.setProperty("--t", 0)); };
    const passo = (now) => {
      raf = 0;
      if (!naTela || reduzir) return;
      const t = Math.min(1, (now - t0) / DURACAO);
      passos[passoAtivo].style.setProperty("--t", t.toFixed(3));
      if (t >= 1) ir((passoAtivo + 1) % passos.length);
      raf = requestAnimationFrame(passo);
    };
    const tocar = () => { if (!raf && naTela && !reduzir) { t0 = performance.now() - (parseFloat(passos[passoAtivo].style.getPropertyValue("--t")) || 0) * DURACAO; raf = requestAnimationFrame(passo); } };
    ir(0);
    passos.forEach((p, i) => p.querySelector(".visita-botao").addEventListener("click", () => { ir(i); tocar(); }));
    const palco = visita.querySelector(".visita-palco");
    new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (naTela) tocar(); }, { threshold: 0.2 }).observe(palco);
  }

  /* ── 2 · Acervo: faixa em loop; a janela do centro abre em cápsula ────── */
  const faixa = document.querySelector("[data-faixa]");
  if (faixa) {
    const palco = faixa.querySelector(".faixa-palco");
    const trilho = faixa.querySelector(".faixa-trilho");
    const originais = [...trilho.children];
    const N = originais.length;
    const copia = () => { const f = document.createDocumentFragment(); originais.forEach((li) => { const c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.querySelector("img").alt = ""; f.appendChild(c); }); return f; };
    trilho.prepend(copia());
    trilho.append(copia());
    const itens = [...trilho.children];
    const janelas = itens.map((li) => li.querySelector(".faixa-janela"));
    const fotos = janelas.map((j) => j.querySelector("img"));
    let vertical = false, cell = 0, pill = 0, curta = 0, L = 0, deslocado = 0;

    const medir = () => {
      vertical = matchMedia("(max-width: 760px)").matches;
      const j = janelas[N];
      cell = vertical ? itens[N].offsetHeight : itens[N].offsetWidth;
      pill = vertical ? j.offsetHeight : j.offsetWidth;
      curta = vertical ? j.offsetWidth : j.offsetHeight;
      L = vertical ? palco.clientHeight : palco.clientWidth;
      desenhar(deslocado);
    };
    const suave = (x) => x * x * (3 - 2 * x);
    const desenhar = (off) => {
      if (!cell) return;
      const volta = N * cell, centro = L / 2;
      const pos = centro - cell / 2 - volta - (((off % volta) + volta) % volta);
      trilho.style.transform = vertical ? `translate3d(0,${pos.toFixed(1)}px,0)` : `translate3d(${pos.toFixed(1)}px,0,0)`;
      for (let i = 0; i < itens.length; i++) {
        const d = Math.abs(pos + i * cell + cell / 2 - centro) / cell;
        if (d > 1.8 && janelas[i]._s === 1) continue;
        const s = suave(Math.min(d, 1));
        const x = ((pill - curta) / 2) * s;
        janelas[i].style.clipPath = vertical ? `inset(${x.toFixed(1)}px 0 round ${curta / 2}px)` : `inset(0 ${x.toFixed(1)}px round ${curta / 2}px)`;
        fotos[i].style.setProperty("--zoom", (1 + 0.1 * s).toFixed(3));
        janelas[i]._s = s;
      }
    };

    medir();
    addEventListener("resize", medir);
    addEventListener("load", medir, { once: true });

    if (!reduzir) {
      const P = 2900, MOVE = 1150; // segura no centro, depois desliza para a próxima
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      let t = 0, ultimo = 0, raf = 0, naTela = false;
      const quadro = (agora) => {
        raf = 0;
        if (!naTela) return;
        t += Math.min(agora - (ultimo || agora), 50);
        ultimo = agora;
        const passo = Math.floor(t / P), dentro = t % P;
        const m = Math.max(0, Math.min(1, (dentro - (P - MOVE)) / MOVE));
        deslocado = (passo + ease(m)) * cell;
        desenhar(deslocado);
        raf = requestAnimationFrame(quadro);
      };
      new IntersectionObserver(([e]) => {
        naTela = e.isIntersecting;
        if (naTela && !raf) { ultimo = 0; raf = requestAnimationFrame(quadro); }
      }, { rootMargin: "120px 0px" }).observe(palco);
    }
  }

  /* ── Revelar ao entrar na tela ────────────────────────────────────────── */
  // tudo o que vem depois da abertura sobe levemente ao entrar na tela; itens que entram juntos vêm em cascata
  const SELETOR_REVELAR = [
    "main > section:not(.abertura) .rotulo", ".titulo-secao", ".titulo-medio", "main .texto", ".botao", ".link-linha",
    ".visita-passo", ".visita-fotos", ".video-card", ".processo-fila li", ".demanda-numero", ".demanda-foto",
    ".marca-foto", ".marca-detalhe", ".imprensa", ".cidade", ".enderecos-rodape", ".final-painel", ".rodape > *",
  ].join(",");
  const FORA = ".abertura, .topo, .barra-cta, .cortina, .faixa-item, .faixa-titulo, .cine-porta";
  const candidatos = [...document.querySelectorAll(SELETOR_REVELAR)].filter((el) => !el.closest(FORA));
  const conjunto = new Set(candidatos);
  // se um "pai" já anima, o filho não anima de novo
  const alvosRevelar = candidatos.filter((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (conjunto.has(p)) return false; return true; });
  if (!reduzir && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty("--atraso", `${Math.min(i, 5) * 0.09}s`);
        e.target.classList.add("visto");
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    alvosRevelar.forEach((el) => { el.classList.add("revelar"); io.observe(el); });
  }

  /* ── Vídeos: tocam só quando visíveis; pausa manual respeitada ────────── */
  const videos = [...document.querySelectorAll(".js-video, .cine-video")];
  const pausadoPelaPessoa = new WeakSet();
  const marcarBotao = (v) => {
    const b = v.parentElement.querySelector(".video-pausa");
    if (!b) return;
    const parado = v.paused;
    b.classList.toggle("parado", parado);
    b.setAttribute("aria-label", parado ? "Reproduzir vídeo" : "Pausar vídeo");
  };
  videos.forEach((v) => {
    v.addEventListener("play", () => marcarBotao(v));
    v.addEventListener("pause", () => marcarBotao(v));
    const b = v.parentElement.querySelector(".video-pausa");
    b && b.addEventListener("click", () => {
      if (v.paused) { pausadoPelaPessoa.delete(v); v.play().catch(() => {}); }
      else { pausadoPelaPessoa.add(v); v.pause(); }
    });
    marcarBotao(v);
  });
  if ("IntersectionObserver" in window) {
    const ioV = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) {
        if (v.preload === "none") { v.preload = "auto"; v.load(); }
        if (!reduzir && !pausadoPelaPessoa.has(v)) v.play().catch(() => marcarBotao(v));
      } else if (!v.paused) { v.pause(); }
    }), { threshold: 0.25, rootMargin: "200px 0px" });
    videos.forEach((v) => { if (!v.classList.contains("cine-video")) ioV.observe(v); });
    // o reel começa quando a pessoa chega nele (35% visível) e pausa quando sai
    if (videoCine) new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        if (reduzir || pausadoPelaPessoa.has(videoCine)) return;
        const p = videoCine.play();
        if (p) p.catch(() => { marcarBotao(videoCine); videoCine.addEventListener("canplay", () => { if (!pausadoPelaPessoa.has(videoCine)) videoCine.play().catch(() => {}); }, { once: true }); });
      } else if (!videoCine.paused) videoCine.pause();
    }), { threshold: 0.35 }).observe(videoCine);
  }
})();
