import DEFAULTS from "./viaje-contenido.js";
import { applyStatic, editMode, fetchPublished, loadContent, markRendered, resolveMedia } from "./content.js";

// "Algo viene en camino" (viaje.html).
// Fase 1: un buzón en el campo y una carta sin firma + el rastreo del envío (el admin avanza las etapas).
// Fase 2: cuando el admin pica "Liberar la página", la caja, el nombre y el diario del viaje con fotos.
// El estado vive aparte del contenido, en edicion/viaje-estado ({ etapa, revelado, reveladoEn }), para que
// liberar la página no dependa de publicar el modo edición y le llegue a ella en vivo.

const [loaded, estado0] = await Promise.all([
  loadContent(DEFAULTS, "viaje"),
  fetchPublished(4000, "viaje-estado").catch(() => null),
]);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const C = Object.fromEntries(Object.entries({ ...DEFAULTS, ...loaded }).map(([k, v]) => [k, isObj(DEFAULTS[k]) && isObj(v) ? { ...DEFAULTS[k], ...v } : v]));
const EDITING = editMode();

const $ = (sel, root = document) => root.querySelector(sel);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const action = (name) => dispatchEvent(new CustomEvent("ari:action", { detail: { name } }));
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const ed = (node, path) => ((node.dataset.ed = path), node);
const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? Math.min(ms, 120) : ms));

const body = document.body;
const intro = $("#intro");
const page = $("#page");
const stage = $("#stage");
const envelope = $("#envelope");
const mailbox = $("#mailbox");
const parcel = $("#parcel");

const ETAPAS = Array.isArray(C.rastreo.etapas) ? C.rastreo.etapas : [];
let estado = { etapa: 1, revelado: false, ...(isObj(estado0) ? estado0 : {}) };

// El admin puede ver la página como ella la vería antes o después (solo en este dispositivo)
const VISTA_KEY = "ari-viaje-vista";
const vista = () => {
  try {
    return sessionStorage.getItem(VISTA_KEY) || "";
  } catch {
    return "";
  }
};
const fase = () => (EDITING ? "todo" : vista() === "antes" ? "1" : vista() === "despues" ? "2" : estado.revelado ? "2" : "1");

applyStatic(C);
$("#arrived-go").textContent = C.ui.ver;

/* ---------- Dibujos ---------- */

// El corderito (para cuando todavía no hay foto). Solo se usa en la fase 2.
function lambSVG(className = "") {
  const ns = "http://www.w3.org/2000/svg";
  const wrap = document.createElementNS(ns, "svg");
  wrap.setAttribute("viewBox", "0 0 200 200");
  wrap.setAttribute("aria-hidden", "true");
  if (className) wrap.setAttribute("class", className);
  wrap.innerHTML = `
    <g fill="#A8DEC7">
      <rect x="74" y="160" width="18" height="28" rx="9"/><rect x="108" y="160" width="18" height="28" rx="9"/>
    </g>
    <g fill="#C4ECDB">
      <circle cx="100" cy="132" r="46"/><circle cx="62" cy="114" r="22"/><circle cx="138" cy="114" r="22"/>
      <circle cx="66" cy="152" r="22"/><circle cx="134" cy="152" r="22"/><circle cx="100" cy="170" r="22"/>
      <circle cx="80" cy="96" r="20"/><circle cx="120" cy="96" r="20"/>
    </g>
    <path d="M100 157 C 74 140 80 116 100 128 C 120 116 126 140 100 157 Z" fill="#F48FB1" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="60" cy="72" rx="20" ry="9" transform="rotate(-28 60 72)" fill="#C4ECDB"/>
    <ellipse cx="60" cy="72" rx="12" ry="4.5" transform="rotate(-28 60 72)" fill="#F7B8CD"/>
    <ellipse cx="140" cy="72" rx="20" ry="9" transform="rotate(28 140 72)" fill="#C4ECDB"/>
    <ellipse cx="140" cy="72" rx="12" ry="4.5" transform="rotate(28 140 72)" fill="#F7B8CD"/>
    <ellipse cx="100" cy="78" rx="34" ry="30" fill="#EAF8F1"/>
    <g fill="#C4ECDB"><circle cx="86" cy="50" r="11"/><circle cx="100" cy="45" r="12"/><circle cx="114" cy="50" r="11"/></g>
    <ellipse cx="88" cy="80" rx="4.6" ry="5.6" fill="#2B2730"/><ellipse cx="112" cy="80" rx="4.6" ry="5.6" fill="#2B2730"/>
    <circle cx="89.6" cy="78" r="1.6" fill="#fff"/><circle cx="113.6" cy="78" r="1.6" fill="#fff"/>
    <circle cx="78" cy="92" r="5" fill="#F7B8CD" opacity="0.7"/><circle cx="122" cy="92" r="5" fill="#F7B8CD" opacity="0.7"/>
    <path d="M96 90 h8 l-4 4 z" fill="#E88AA8"/>
    <path d="M94 97 q6 5 12 0" fill="none" stroke="#2B2730" stroke-width="2" stroke-linecap="round"/>`;
  return wrap;
}

// Lucecitas que flotan en el campo (el "misterio")
function motes() {
  const box = $("#motes");
  const n = innerWidth < 600 ? 16 : 26;
  for (let i = 0; i < n; i++) {
    const m = el("span");
    m.style.setProperty("--x", `${Math.random() * 100}%`);
    m.style.setProperty("--y", `${35 + Math.random() * 60}%`);
    m.style.setProperty("--d", `${8 + Math.random() * 10}s`);
    m.style.setProperty("--delay", `${-Math.random() * 16}s`);
    m.style.setProperty("--s", `${2 + Math.random() * 4}px`);
    box.append(m);
  }
}

// Florecitas en el pasto, alrededor del buzón
function flowers() {
  const box = $("#flowers");
  const colors = ["#FFFFFF", "#FFE27A", "#F7B8CD", "#C9B6F2", "#FFFFFF"];
  const n = innerWidth < 600 ? 14 : 24;
  for (let i = 0; i < n; i++) {
    const f = el("span");
    const side = i % 2 ? 1 : -1;
    f.style.setProperty("--x", `${50 + side * (12 + Math.random() * 40)}%`);
    f.style.setProperty("--y", `${Math.random() * 70}%`);
    f.style.setProperty("--c", colors[i % colors.length]);
    f.style.setProperty("--s", `${5 + Math.random() * 6}px`);
    f.style.setProperty("--delay", `${-Math.random() * 4}s`);
    box.append(f);
  }
}

/* ---------- Fase 1: la carta y el rastreo ---------- */

function renderLetter() {
  const box = $("#letter");
  box.replaceChildren();
  C.carta.parrafos.forEach((t, i) => {
    const p = ed(el("p", "letter__p reveal", t), `carta.parrafos.${i}`);
    p.dataset.edItem = "";
    p.style.setProperty("--i", i);
    box.append(p);
  });
}

function renderTrack() {
  const list = $("#track");
  list.replaceChildren();
  const reached = Math.max(0, Math.min(ETAPAS.length, Number(estado.etapa) || 0));
  ETAPAS.forEach((s, i) => {
    const li = el("li", "track__step");
    li.dataset.edItem = "";
    const done = EDITING || i < reached;
    li.classList.toggle("is-done", done);
    li.classList.toggle("is-now", !EDITING && i === reached - 1);
    li.append(el("span", "track__dot"));
    const txt = el("div", "track__txt");
    if (done) {
      txt.append(ed(el("h3", "track__title", s.titulo), `rastreo.etapas.${i}.titulo`), ed(el("p", "track__text", s.texto), `rastreo.etapas.${i}.texto`));
      if (!EDITING && i === reached - 1) txt.prepend(el("span", "track__here", "Va aquí"));
    } else {
      txt.append(el("h3", "track__title track__title--hidden", "? ? ?"), el("p", "track__text", C.rastreo.oculto));
    }
    li.append(txt);
    list.append(li);
  });
}

/* ---------- Fase 2: el viaje ---------- */

const photo = (src, alt, { className = "", place = "" } = {}) => {
  const fig = el("div", `ph ${className}`);
  if (src) {
    const img = el("img");
    img.alt = alt;
    img.loading = "lazy";
    img.decoding = "async";
    resolveMedia(src).then((url) => url && (img.src = url));
    fig.append(img);
  } else {
    fig.classList.add("ph--empty");
    fig.append(lambSVG("ph__lamb"));
    if (place) fig.append(el("span", "ph__place", place));
    if (EDITING) fig.append(el("span", "ph__hint", "Toca para poner la foto"));
  }
  return fig;
};

function renderHero() {
  const box = $("#hero-photo");
  box.replaceChildren(photo(C.hero.foto, C.nombre, { className: "hero__ph" }));
}

function renderTrip() {
  const list = $("#trip");
  list.replaceChildren();
  (C.viaje.paradas || []).forEach((s, i) => {
    const li = el("li", `stop reveal stop--${i % 2 ? "r" : "l"}`);
    li.dataset.edItem = "";
    li.style.setProperty("--tilt", `${(i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.6)}deg`);
    const card = el("article", "stop__card");
    const pic = el("button", "stop__photo");
    pic.type = "button";
    pic.dataset.edImg = `viaje.paradas.${i}.foto`;
    pic.setAttribute("aria-label", `Ver la foto: ${s.lugar}`);
    pic.append(photo(s.foto, s.lugar, { place: s.lugar }));
    if (!EDITING) pic.addEventListener("click", () => lightbox(s, i));
    const meta = el("div", "stop__meta");
    meta.append(
      el("span", "stop__n", String(i + 1).padStart(2, "0")),
      ed(el("h3", "stop__place", s.lugar), `viaje.paradas.${i}.lugar`),
      ed(el("p", "stop__date", s.fecha), `viaje.paradas.${i}.fecha`)
    );
    card.append(pic, meta, ed(el("p", "stop__text", s.texto), `viaje.paradas.${i}.texto`));
    li.append(card);
    list.append(li);
  });
}

function renderFinal() {
  const box = $("#final-body");
  box.replaceChildren();
  C.final.parrafos.forEach((t, i) => {
    const p = ed(el("p", "finale__p", t), `final.parrafos.${i}`);
    p.dataset.edItem = "";
    box.append(p);
  });
}

/* ---------- Foto en grande ---------- */

const lb = $("#lightbox");
async function lightbox(s) {
  if (!s.foto) return;
  action("viaje_foto");
  $("#lb-img").src = (await resolveMedia(s.foto)) || "";
  $("#lb-img").alt = s.lugar;
  $("#lb-place").textContent = s.lugar;
  $("#lb-text").textContent = s.texto;
  lb.hidden = false;
  requestAnimationFrame(() => lb.classList.add("is-open"));
  $("#lb-close").focus();
}
const closeLb = () => {
  lb.classList.remove("is-open");
  setTimeout(() => (lb.hidden = true), reduceMotion ? 0 : 300);
};
lb.addEventListener("click", (e) => e.target.closest(".lightbox__fig img") || closeLb());
addEventListener("keydown", (e) => e.key === "Escape" && !lb.hidden && closeLb());

/* ---------- Entrar ---------- */

const once = (node, fn, threshold = 0.15) => {
  if (!("IntersectionObserver" in window)) return fn();
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      fn();
    }
  }, { threshold });
  io.observe(node);
};
function observe() {
  const items = [...document.querySelectorAll(".reveal:not(.is-in)")];
  if (reduceMotion) return items.forEach((n) => n.classList.add("is-in"));
  items.forEach((n) => once(n, () => n.classList.add("is-in")));
}

let entered = false;
function enterPage() {
  entered = true;
  intro.classList.add("is-out");
  stage.classList.add("is-out");
  page.inert = false;
  body.classList.remove("is-locked");
  body.classList.add("is-in");
  scrollTo(0, 0);
  setTimeout(() => {
    intro.hidden = true;
    stage.hidden = true;
  }, reduceMotion ? 0 : 1200);
  observe();
}

let busy = false;

// El buzón: se abre la puertita, baja la bandera y sale volando el sobre
mailbox.addEventListener("click", async () => {
  if (busy) return;
  busy = true;
  action("viaje_buzon");
  body.classList.add("mb-open");
  await wait(950);
  const r = mailbox.getBoundingClientRect();
  stage.style.setProperty("--fx", `${r.left + r.width * 0.3 - innerWidth / 2}px`);
  stage.style.setProperty("--fy", `${r.top + r.height * 0.42 - innerHeight / 2}px`);
  stage.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add("is-shown")));
  await wait(1300);
  stage.classList.add("is-ready");
  envelope.focus({ preventScroll: true });
});

envelope.addEventListener("click", async () => {
  if (!stage.classList.contains("is-ready") || stage.classList.contains("is-open")) return;
  action("viaje_carta");
  stage.classList.add("is-open");
  await wait(1500);
  enterPage();
});

// La caja: se abren las solapas, sale luz y corazoncitos
parcel.addEventListener("click", async () => {
  if (busy) return;
  busy = true;
  action("viaje_caja");
  body.classList.add("box-open");
  burst();
  await wait(1700);
  enterPage();
});

function burst() {
  if (reduceMotion) return;
  const r = parcel.getBoundingClientRect();
  for (let i = 0; i < 22; i++) {
    const h = el("span", "heart", i % 3 ? "♥" : "✦");
    h.style.left = `${r.left + r.width / 2}px`;
    h.style.top = `${r.top + r.height * 0.25}px`;
    h.style.setProperty("--dx", `${(Math.random() - 0.5) * 320}px`);
    h.style.setProperty("--dy", `${-140 - Math.random() * 260}px`);
    h.style.setProperty("--r", `${(Math.random() - 0.5) * 80}deg`);
    h.style.setProperty("--c", ["#F48FB1", "#C4ECDB", "#FFE27A", "#ffffff"][i % 4]);
    h.style.animationDelay = `${Math.random() * 0.4}s`;
    h.addEventListener("animationend", () => h.remove());
    body.append(h);
  }
}

/* ---------- Estado en vivo (liberar la página / avanzar el rastreo) ---------- */

function setFase() {
  body.dataset.fase = fase();
}

function applyEstado(next) {
  const was = estado;
  estado = { etapa: 1, revelado: false, ...next };
  renderTrack();
  observe();
  admin?.refresh();
  if (EDITING || vista()) return;
  if (estado.revelado && !was.revelado) {
    // Si todavía no abre el buzón, la escena cambia sola; si ya está leyendo, se le avisa.
    if (!entered && !busy) setFase();
    else showArrived();
  } else if (!estado.revelado && was.revelado && !entered) setFase();
}

function showArrived() {
  const box = $("#arrived");
  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("is-in"));
}
$("#arrived-go").addEventListener("click", () => {
  try {
    sessionStorage.removeItem(VISTA_KEY);
  } catch {}
  location.reload();
});

const estadoRef = (fb) => fb.doc(fb.db, "edicion", "viaje-estado");
const parseEstado = (snap) => {
  try {
    return snap.exists() ? JSON.parse(snap.data().json) : null;
  } catch {
    return null;
  }
};

function whenRole(fn) {
  if (window.ARI) return fn(window.ARI);
  document.addEventListener("ari:role", (e) => fn(e.detail), { once: true });
}

let admin = null;
whenRole((ari) => {
  const fb = ari?.fb;
  if (!fb?.onSnapshot) return;
  try {
    fb.onSnapshot(estadoRef(fb), (snap) => {
      const next = parseEstado(snap);
      if (next) applyEstado(next);
    });
  } catch {}
  if (ari.rol === "admin") admin = adminPanel(fb);
});

/* ---------- Control del envío (solo la cuenta admin) ---------- */

function adminPanel(fb) {
  const root = el("div", "ctl");
  root.setAttribute("data-ed-skip", "");
  const toggle = el("button", "ctl__toggle", "📦 Control del envío");
  toggle.type = "button";
  const panel = el("div", "ctl__panel");
  panel.hidden = true;
  toggle.addEventListener("click", () => (panel.hidden = !panel.hidden));

  const status = el("p", "ctl__status");
  const label = el("label", "ctl__label", "¿Dónde va? (lo que ella ve en el rastreo)");
  const select = el("select", "ctl__select");
  const opt = (v, t) => {
    const o = el("option", "", t);
    o.value = v;
    return o;
  };
  select.append(opt(0, "Nada todavía (todo en ???)"), ...ETAPAS.map((s, i) => opt(i + 1, `${i + 1}. ${s.titulo}`)));
  label.append(select);

  const release = el("button", "ctl__btn ctl__btn--go", "🐑 Ya llegó: liberar la página");
  release.type = "button";
  const hide = el("button", "ctl__btn", "Volver a ocultarla");
  hide.type = "button";
  const views = el("div", "ctl__views");
  const viewBtn = (v, t) => {
    const b = el("button", "ctl__view", t);
    b.type = "button";
    b.dataset.v = v;
    b.addEventListener("click", () => {
      try {
        v ? sessionStorage.setItem(VISTA_KEY, v) : sessionStorage.removeItem(VISTA_KEY);
      } catch {}
      location.reload();
    });
    return b;
  };
  views.append(el("span", "ctl__small", "Ver como ella (solo aquí):"), viewBtn("antes", "Antes"), viewBtn("despues", "Después"), viewBtn("", "Real"));
  const msg = el("p", "ctl__msg");
  msg.setAttribute("aria-live", "polite");

  const save = async (next, ok) => {
    msg.textContent = "Guardando…";
    try {
      await fb.setDoc(estadoRef(fb), { json: JSON.stringify(next) });
      msg.textContent = ok;
      applyEstado(next);
    } catch {
      msg.textContent = "No se pudo guardar. Revisa tu internet (y que las reglas dejen escribir al admin en edicion/).";
    }
  };
  select.addEventListener("change", () => save({ ...estado, etapa: Number(select.value) }, "Listo: el rastreo ya se actualizó para ella."));
  release.addEventListener("click", () => {
    if (!confirm("¿Ya llegó el corderito? Ella va a ver la página de verdad (la caja, su nombre y las fotos del viaje).")) return;
    save({ ...estado, etapa: ETAPAS.length, revelado: true, reveladoEn: new Date().toISOString() }, "¡Liberada! Si ella tiene la página abierta, le sale un aviso.");
  });
  hide.addEventListener("click", () => {
    if (!confirm("¿Ocultar otra vez la página? Ella volverá a ver el buzón y la carta.")) return;
    save({ ...estado, revelado: false, reveladoEn: null }, "Oculta otra vez: ella ve el buzón.");
  });

  panel.append(el("p", "ctl__title", "Control del envío"), status, label, release, hide, views, msg);
  root.append(panel, toggle);
  body.append(root);

  const refresh = () => {
    const when = estado.reveladoEn ? new Date(estado.reveladoEn).toLocaleString("es-MX", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
    status.textContent = estado.revelado ? `Liberada${when ? ` el ${when}` : ""}: ella ve la caja y el viaje.` : "Oculta: ella ve el buzón, la carta y el rastreo.";
    root.classList.toggle("is-live", !!estado.revelado);
    select.value = String(Math.max(0, Math.min(ETAPAS.length, Number(estado.etapa) || 0)));
    release.hidden = !!estado.revelado;
    hide.hidden = !estado.revelado;
    views.querySelectorAll(".ctl__view").forEach((b) => b.classList.toggle("is-on", b.dataset.v === vista()));
  };
  refresh();
  return { refresh };
}

/* ---------- Modo edición (solo cuenta admin) ---------- */

// Las capas de la intro (buzón, sobre, caja, aviso) se muestran arriba como tarjetas editables.
function introPreview() {
  const box = el("div", "intro-edit");
  const row = (label, path, cls = "") => [el("p", "intro-edit__small", label), ed(el("p", `intro-edit__strong ${cls}`, getPath(path)), path)];
  box.append(
    el("p", "intro-edit__tag", "Antes de que llegue · el buzón (ella lo ve en el campo)"),
    ...row("Arriba del buzón:", "buzon.frase", "intro-edit__big"),
    ...row("Abajo del buzón:", "buzon.hint"),
    ...row("Abajo del sobre:", "buzon.sobre"),
    el("p", "intro-edit__tag", "Cuando ya llegó · la caja"),
    ...row("Arriba de la caja:", "caja.frase", "intro-edit__big"),
    ...row("Abajo de la caja:", "caja.hint"),
    ...row("Etiqueta de la caja:", "caja.etiqueta"),
    ...row("Aviso si la liberas mientras ella está viendo la carta:", "ui.aviso")
  );
  page.prepend(box);
  const tag = (sel, text) => $(sel)?.before(el("p", "intro-edit__tag intro-edit__tag--sep", text));
  tag(".fase2-only.fase", "Cuando ya llegó · la página de verdad (ella no la ve hasta que la liberes)");
}
const getPath = (path) => path.split(".").reduce((o, k) => o?.[k], C) ?? "";

/* ---------- Arranque ---------- */

motes();
flowers();
renderLetter();
renderTrack();
renderHero();
renderTrip();
renderFinal();
setFase();

if (EDITING) {
  introPreview();
  enterPage();
  document.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-in"));
  intro.hidden = true;
}
markRendered("viaje");
