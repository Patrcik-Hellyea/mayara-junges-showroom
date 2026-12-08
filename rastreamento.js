/* MAYARA JUNGES — LP Showrooms · rastreamento
   IDs em config.js (SITE.rastreamento). Conversão oficial = `invitee_meeting_scheduled`,
   disparado pelo próprio Calendly no pixel da Mayara quando o agendamento é confirmado.
   Aqui medimos o caminho até lá e levamos a origem (UTM) para dentro do Calendly. */
(() => {
  const S = window.SITE || {};
  const R = S.rastreamento || {};

  /* ── Origem da visita: guarda as UTMs da entrada para a sessão inteira ── */
  const CHAVES = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const daUrl = new URLSearchParams(location.search);
  let origem = {};
  try { origem = JSON.parse(sessionStorage.getItem("mj_origem") || "{}"); } catch (e) {}
  if (CHAVES.some((k) => daUrl.get(k))) {
    origem = {};
    CHAVES.forEach((k) => { if (daUrl.get(k)) origem[k] = daUrl.get(k); });
    try { sessionStorage.setItem("mj_origem", JSON.stringify(origem)); } catch (e) {}
  }

  /* ── Meta Pixel ─────────────────────────────────────────────────────── */
  if (R.metaPixel) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", R.metaPixel);
    fbq("track", "PageView");
    fbq("track", "ViewContent", { content_name: "Showrooms", content_category: "showroom" });
  }

  /* ── GA4 ────────────────────────────────────────────────────────────── */
  if (R.ga4) {
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + R.ga4;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", R.ga4);
  }

  /* ── Microsoft Clarity ──────────────────────────────────────────────── */
  if (R.clarity) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", R.clarity);
  }

  /* ── Onde o botão está (para saber qual CTA puxa mais) ─────────────── */
  const local = (el) => {
    if (el.closest(".barra-cta")) return "barra-fixa";
    if (el.closest("header")) return "topo";
    if (el.closest("footer")) return "rodape";
    if (el.classList.contains("whats")) return "botao-flutuante";
    const sec = el.closest("section[id], [id]");
    return sec ? sec.id : "pagina";
  };

  /* ── Link do Calendly com a origem da visita ────────────────────────── */
  const comOrigem = (href) => {
    try {
      const u = new URL(href);
      const o = Object.keys(origem).length ? origem : { utm_source: "site-showroom", utm_medium: "direto" };
      Object.entries(o).forEach(([k, v]) => u.searchParams.set(k, v));
      return u.toString();
    } catch (e) { return href; }
  };

  /* ── Cliques: agendar e WhatsApp ────────────────────────────────────── */
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("a");
    if (!a) return;
    if (a.classList.contains("js-agendar")) {
      a.href = comOrigem(a.href);
      const onde = local(a);
      if (window.fbq) fbq("trackCustom", "CliqueAgendar", { local: onde });
      if (window.gtag) gtag("event", "clique_agendar", { local: onde, link_url: "calendly" });
      if (window.clarity) clarity("event", "clique_agendar");
    } else if (a.classList.contains("js-whats")) {
      const onde = local(a);
      if (window.fbq) fbq("track", "Contact", { content_name: "WhatsApp showroom", local: onde });
      if (window.gtag) gtag("event", "clique_whatsapp", { local: onde });
      if (window.clarity) clarity("event", "clique_whatsapp");
    }
  }, true);
})();
