// En el carrusel: arriba a la izquierda, "Cofre" (sus cupones y tesoros) y "Código" (un teclado para canjear códigos secretos de 6 números).
//
// Los códigos los inventa Iván en el modo edición (carrusel > Ajustes > Códigos secretos) y los esconde en las páginas.
// Cada código da lo mismo que una ventanita del calendario (cupón, nota y/o foto) y, si quiere, abre una zona secreta en el carrusel.

import { cofre, pendientes } from "./cofre.js";
import { cartaDe, estaVacia, migrate, piezasDe } from "./premio.js";

const LARGO = 6;
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
};
const action = (name) => dispatchEvent(new CustomEvent("ari:action", { detail: { name } }));
const fecha = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
};
export const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");

/* ---------- Las piezas (cupón, nota, foto) se dibujan aisladas: el carrusel también usa la clase .card ---------- */

function escenario(piezas, ctx, { mini = false } = {}) {
  const host = h("div", { class: mini ? "cs-stage cs-stage--mini" : "cs-stage" });
  const root = host.attachShadow({ mode: "open" });
  root.append(
    h("link", { rel: "stylesheet", href: "css/premio.css" }),
    h("style", {}, ":host{display:block}.wrap{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-items:center;padding:8px 0}.card{filter:drop-shadow(0 14px 22px rgba(0,0,0,.35))}")
  );
  const wrap = h("div", { class: "wrap" }, ...piezas.map(({ tipo, cfg }) => cartaDe(tipo, cfg, ctx)));
  root.append(wrap);
  // Cada pieza se achica lo necesario para caber (se mide a su tamaño natural)
  const fit = () => {
    const W = host.clientWidth;
    if (!W) return;
    [...wrap.children].forEach((c) => {
      c.style.zoom = "1";
      const w = c.getBoundingClientRect().width;
      if (w) c.style.zoom = Math.min(mini ? 0.62 : 1, (W - 6) / w).toFixed(3);
    });
  };
  new ResizeObserver(fit).observe(host);
  root.querySelector("link").addEventListener("load", fit);
  [60, 400, 1200].forEach((ms) => setTimeout(fit, ms)); // las letras y la hoja de estilos llegan un poco después
  document.fonts?.ready.then(fit);
  return host;
}

const piezasDeItem = (it) => (it.premio?.piezas?.length ? it.premio.piezas.map((tipo) => ({ tipo, cfg: it.premio[tipo] })) : []);
const ctxDe = (it) => ({ n: it.n || 1, UI: { vale: it.vale || "Vale por" }, firma: it.firma || "" });
const esCupon = (it) => !!it.premio?.piezas?.includes("cupon");

/* ---------- La hoja (panel que sube desde abajo) ---------- */

let sheet = null;
let onKey = null;
function abrirHoja(title, body, { back } = {}) {
  cerrarHoja(true);
  const close = h("button", { type: "button", class: "cs__close", "aria-label": "Cerrar", onclick: () => cerrarHoja() }, "×");
  const head = h(
    "div",
    { class: "cs__head" },
    back ? h("button", { type: "button", class: "cs__back", onclick: back }, "‹ Cofre") : h("span"),
    h("h2", { class: "cs__title" }, title),
    close
  );
  const panel = h("div", { class: "cs__panel", role: "dialog", "aria-modal": "true", "aria-label": title, tabindex: "-1" }, head, h("div", { class: "cs__body" }, body));
  sheet = h("div", { class: "cs" }, h("div", { class: "cs__shade", onclick: () => cerrarHoja() }), panel);
  document.body.append(sheet);
  document.documentElement.classList.add("cs-open");
  requestAnimationFrame(() => sheet?.classList.add("is-on"));
  panel.focus({ preventScroll: true });
  return panel;
}
function cerrarHoja(now = false) {
  if (onKey) removeEventListener("keydown", onKey), (onKey = null);
  if (!sheet) return;
  const s = sheet;
  sheet = null;
  document.documentElement.classList.remove("cs-open");
  if (now) return s.remove();
  s.classList.remove("is-on");
  setTimeout(() => s.remove(), 420);
}
addEventListener("keydown", (e) => e.key === "Escape" && sheet && cerrarHoja());

// Destellos dorados al encontrar algo
function destellos(target, n = 22) {
  const r = target.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const s = h("i", { class: "cs-spark" });
    const a = Math.random() * Math.PI * 2;
    const d = 60 + Math.random() * 120;
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--s:${4 + Math.random() * 8}px;--t:${0.7 + Math.random() * 0.6}s`;
    document.body.append(s);
    setTimeout(() => s.remove(), 1500);
  }
}

/* ---------- El teclado ---------- */

let fallos = 0;
let bloqueoHasta = 0;

export function abrirCodigo(CONTENT) {
  let digits = "";
  const dots = h("div", { class: "kp-dots", "aria-hidden": "true" }, ...Array.from({ length: LARGO }, () => h("span", { class: "kp-dot" })));
  const live = h("p", { class: "kp-msg", "aria-live": "polite" });
  const sr = h("span", { class: "kp-sr", "aria-live": "polite" });
  const paint = () => {
    [...dots.children].forEach((d, i) => {
      d.textContent = digits[i] || "";
      d.classList.toggle("is-full", i < digits.length);
      d.classList.toggle("is-next", i === digits.length);
    });
    sr.textContent = digits.length ? `${digits.length} de ${LARGO}` : "";
    ok.disabled = digits.length !== LARGO;
  };
  const say = (text, kind = "") => {
    live.textContent = text;
    live.dataset.kind = kind;
  };

  function tecla(d) {
    if (Date.now() < bloqueoHasta) return;
    if (digits.length >= LARGO) return;
    digits += d;
    say("");
    paint();
    navigator.vibrate?.(8);
    if (digits.length === LARGO) setTimeout(probar, 260);
  }
  function borrar() {
    digits = digits.slice(0, -1);
    say("");
    paint();
  }
  function probar() {
    if (digits.length !== LARGO) return;
    const wait = Math.ceil((bloqueoHasta - Date.now()) / 1000);
    if (wait > 0) return say(`Espera ${wait} s y vuelve a intentar`, "error");
    const lista = Array.isArray(CONTENT.codigos) ? CONTENT.codigos : [];
    const i = lista.findIndex((c) => soloDigitos(c?.codigo) === digits);
    if (i < 0) {
      fallos++;
      panel.classList.remove("is-wrong");
      void panel.offsetWidth;
      panel.classList.add("is-wrong");
      navigator.vibrate?.([30, 40, 30]);
      if (fallos >= 5) {
        bloqueoHasta = Date.now() + 15000;
        fallos = 0;
        say("Muchos intentos… espera 15 segundos ⏳", "error");
      } else say("Ese código no existe… sigue buscando ✦", "error");
      digits = "";
      return paint();
    }
    fallos = 0;
    const code = digits;
    if (cofre.canjeado(code) && !cofre.isAdmin()) {
      say("Ese ya lo canjeaste ♥ — está en tu cofre", "ok");
      digits = "";
      paint();
      return;
    }
    canjear(CONTENT, lista[i], i);
  }

  const key = (label, onclick, cls = "", aria) => h("button", { type: "button", class: `kp-key ${cls}`, onclick, "aria-label": aria || label }, label);
  const ok = key("✓", probar, "kp-key--ok", "Canjear");
  const pad = h(
    "div",
    { class: "kp-pad" },
    ..."123456789".split("").map((d) => key(d, () => tecla(d))),
    key("⌫", borrar, "kp-key--soft", "Borrar"),
    key("0", () => tecla("0")),
    ok
  );
  const panel = abrirHoja(
    "Código secreto",
    h(
      "div",
      { class: "kp" },
      h("p", { class: "kp-help" }, `Hay códigos de ${LARGO} números escondidos en las páginas. Encuéntralos y escríbelos aquí.`),
      dots,
      sr,
      live,
      pad
    )
  );
  panel.classList.add("cs__panel--kp");
  paint();
  onKey = (e) => {
    if (/^\d$/.test(e.key)) tecla(e.key);
    else if (e.key === "Backspace") borrar();
    else if (e.key === "Enter") probar();
  };
  addEventListener("keydown", onKey);
}

// Código correcto: se guarda en el cofre y se muestra lo que trae
function canjear(CONTENT, c, i) {
  const code = soloDigitos(c.codigo);
  const premio = migrate(c);
  const z = c.zona || {};
  const zona = String(z.titulo || "").trim() ? { id: `codigo-${code}`, titulo: z.titulo, texto: z.texto || "", boton: z.boton || "", enlace: z.enlace || "" } : null;
  // Solo las piezas que tienen algo (si no trae nada, ni zona, sale una notita de respaldo)
  let llenas = premio.piezas.filter((t) => !estaVacia(t, premio[t])).map((tipo) => ({ tipo, cfg: premio[tipo] }));
  if (!llenas.length && !zona) llenas = piezasDe(premio, false);
  const item = {
    id: `codigo-${code}`,
    origen: "codigo",
    codigo: code,
    titulo: String(c.nombre || "").trim() || "Código secreto",
    n: i + 1,
    firma: CONTENT.cofre?.firma || "",
    premio: llenas.length ? { piezas: llenas.map((p) => p.tipo), ...Object.fromEntries(llenas.map((p) => [p.tipo, p.cfg])) } : null,
    zona,
  };
  const nuevo = cofre.add(item);
  cofre.marcarCodigo(code);
  if (nuevo) action("codigo_canjeado");
  mostrarTesoro(cofre.get(item.id) || item, { nuevo: true, codigo: code });
}

/* ---------- Ver un tesoro (recién encontrado o desde el cofre) ---------- */

function mostrarTesoro(it, { nuevo = false, codigo = "", volver } = {}) {
  const piezas = piezasDeItem(it);
  const body = h("div", { class: "tz" });
  if (nuevo) body.append(h("p", { class: "tz-kicker" }, codigo ? `✦ Código ${codigo} ✦` : "✦ Nuevo ✦"));
  body.append(h("h3", { class: "tz-title" }, it.titulo));
  if (!nuevo) body.append(h("p", { class: "tz-meta" }, origenDe(it), it.fecha ? ` · lo encontraste el ${fecha(it.fecha)}` : ""));
  if (piezas.length) body.append(escenario(piezas, ctxDe(it)));
  if (it.zona) {
    body.append(
      h(
        "div",
        { class: "tz-zona" },
        h("span", { class: "tz-zona__lock", "aria-hidden": "true" }, "🔓"),
        h("div", {}, h("b", {}, "Zona secreta: ", it.zona.titulo), h("p", {}, "Ya está en el carrusel, junto a las demás tarjetas."))
      )
    );
  }
  const acts = h("div", { class: "tz-acts" });
  if (esCupon(it)) {
    if (it.usado) acts.append(h("p", { class: "tz-used" }, `Usado el ${fecha(it.usado)} ✓`));
    else
      acts.append(
        h(
          "button",
          {
            type: "button",
            class: "cs-btn cs-btn--gold",
            onclick: (e) => {
              if (!confirm("¿Usar este cupón ahora? Quedará marcado como usado.")) return;
              cofre.use(it.id);
              destellos(e.currentTarget, 16);
              mostrarTesoro(cofre.get(it.id), { volver });
            },
          },
          "Usar este cupón"
        )
      );
  }
  if (it.zona)
    acts.append(
      h(
        "button",
        {
          type: "button",
          class: "cs-btn",
          onclick: () => {
            try {
              sessionStorage.setItem("ari-ir-zona", it.zona.id);
            } catch {}
            location.reload();
          },
        },
        "Ir a la zona secreta"
      )
    );
  if (nuevo) acts.append(h("button", { type: "button", class: "cs-btn cs-btn--ghost", onclick: () => abrirCofre() }, "Ver mi cofre"));
  body.append(acts);
  if (nuevo) body.append(h("p", { class: "tz-saved" }, "Se guardó en tu cofre 🎟"));
  const panel = abrirHoja(nuevo ? "¡Lo encontraste!" : it.titulo, body, { back: volver });
  if (nuevo) setTimeout(() => destellos(panel.querySelector(".tz-title"), 28), 250);
}

const ORIGEN = { adviento: "Calendario de adviento", navidad: "Regalos de Navidad", codigo: "Código secreto" };
const origenDe = (it) =>
  it.origen === "codigo" && it.codigo ? `Código ${it.codigo}` : it.origen === "adviento" && it.n ? `Calendario · ${it.n} de diciembre` : ORIGEN[it.origen] || "Tesoro";

/* ---------- El cofre ---------- */

let pestana = "cupones";
export function abrirCofre() {
  const todos = cofre.items();
  const grupos = { cupones: todos.filter(esCupon), tesoros: todos.filter((it) => !esCupon(it)) };
  if (!grupos[pestana].length && grupos.cupones.length + grupos.tesoros.length) pestana = grupos.cupones.length ? "cupones" : "tesoros";
  const body = h("div", { class: "cf" });
  const tabs = h("div", { class: "cf-tabs", role: "tablist" });
  const grid = h("div", { class: "cf-grid" });
  const draw = () => {
    tabs.replaceChildren(
      ...[
        ["cupones", "🎟 Cupones"],
        ["tesoros", "✦ Tesoros"],
      ].map(([k, label]) =>
        h(
          "button",
          { type: "button", role: "tab", class: "cf-tab", "aria-selected": String(k === pestana), onclick: () => ((pestana = k), draw()) },
          label,
          h("small", {}, String(grupos[k].length))
        )
      )
    );
    const list = grupos[pestana];
    if (!list.length) {
      grid.replaceChildren(
        h(
          "div",
          { class: "cf-empty" },
          h("span", { "aria-hidden": "true" }, pestana === "cupones" ? "🎟" : "🗝"),
          h(
            "p",
            {},
            pestana === "cupones"
              ? "Aún no hay cupones. Los del calendario de adviento se guardan aquí solos cuando abres su ventanita."
              : "Aún no hay tesoros. Busca códigos de 6 números escondidos en las páginas y canjéalos con el botón “Código”."
          )
        )
      );
      return;
    }
    // Los que no ha usado van primero
    const orden = [...list].sort((a, b) => !!a.usado - !!b.usado);
    grid.replaceChildren(
      ...orden.map((it) => {
        const piezas = piezasDeItem(it);
        const vista = piezas.length ? escenario([piezas[0]], ctxDe(it), { mini: true }) : h("div", { class: "cf-key", "aria-hidden": "true" }, "🔓");
        return h(
          "button",
          { type: "button", class: `cf-item${it.usado ? " is-used" : ""}`, onclick: () => mostrarTesoro(it, { volver: () => abrirCofre() }) },
          vista,
          h("span", { class: "cf-item__name" }, it.titulo),
          h("span", { class: "cf-item__from" }, origenDe(it)),
          it.usado && h("span", { class: "cf-item__stamp" }, "Usado")
        );
      })
    );
  };
  draw();
  body.append(tabs, grid);
  abrirHoja("Tu cofre", body).classList.add("cs__panel--wide");
}

/* ---------- Los botones de la esquina ---------- */

export function montarCofre(CONTENT) {
  if ($(".cofre-tools")) return;
  const badge = h("b", { class: "ct-badge", "aria-hidden": "true" });
  const cofreBtn = h(
    "button",
    { type: "button", class: "ct-btn", "aria-label": "Tu cofre de cupones y tesoros", onclick: () => abrirCofre() },
    h("span", { class: "ct-icon", "aria-hidden": "true" }, "🎟"),
    h("span", { class: "ct-label" }, "Cofre"),
    badge
  );
  const codigoBtn = h(
    "button",
    { type: "button", class: "ct-btn", "aria-label": "Canjear un código secreto", onclick: () => abrirCodigo(CONTENT) },
    h("span", { class: "ct-icon ct-icon--hash", "aria-hidden": "true" }, "#"),
    h("span", { class: "ct-label" }, "Código")
  );
  const paint = () => {
    const n = pendientes();
    badge.textContent = n ? String(n) : "";
    badge.hidden = !n;
    cofreBtn.setAttribute("aria-label", n ? `Tu cofre: ${n} cupones sin usar` : "Tu cofre de cupones y tesoros");
  };
  paint();
  addEventListener("ari:cofre", paint);
  document.body.append(h("div", { class: "cofre-tools" }, cofreBtn, codigoBtn));
  if (location.hash === "#cofre") abrirCofre();
  if (location.hash === "#codigo") abrirCodigo(CONTENT);
}

/* ---------- Zonas secretas: tarjetas extra del carrusel ---------- */

// Las que ya abrió (con el texto más nuevo, si Iván lo cambió). El admin las ve todas, marcadas.
export function zonasVisibles(CONTENT, admin) {
  const vivas = new Map(
    (Array.isArray(CONTENT.codigos) ? CONTENT.codigos : [])
      .filter((c) => String(c?.zona?.titulo || "").trim())
      .map((c) => [`codigo-${soloDigitos(c.codigo)}`, { id: `codigo-${soloDigitos(c.codigo)}`, ...c.zona }])
  );
  const abiertas = new Map(cofre.zonas().map((it) => [it.zona.id, vivas.get(it.zona.id) || it.zona]));
  if (!admin) return [...abiertas.values()];
  return [...vivas.values()].map((z) => ({ ...z, cerrada: !abiertas.has(z.id) }));
}

export function slideZona(z) {
  const card = h(
    "div",
    { class: "card card--secret" },
    h("span", { class: "secret__glow", "aria-hidden": "true" }),
    h("span", { class: "secret__lock", "aria-hidden": "true" }, z.cerrada ? "🔒" : "🔓"),
    h("p", { class: "card__kicker" }, z.cerrada ? "Zona secreta · aún cerrada" : "Zona secreta"),
    h("h2", { class: "secret__word" }, z.titulo),
    z.texto && h("p", { class: "card__text" }, z.texto),
    String(z.enlace || "").trim() && h("a", { class: "btn btn--secret", href: z.enlace }, z.boton || "Entrar")
  );
  return h("section", { class: "slide", "data-stat": "zona_secreta", "data-zona": z.id, "aria-roledescription": "diapositiva" }, card);
}
