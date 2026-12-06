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

// Mientras no haya foto: una postal ilustrada de Australia (assets/viaje/postal-1…6)
const POSTALES = 6;
const HERO_FOTO = "assets/viaje/fotos/avion.webp";
const postal = (i) => `assets/viaje/postal-${(i % POSTALES) + 1}.webp`;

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

// Fotos con el marco gris oscuro de una captura (Photoshop, etc.): se le quita al mostrarlas.
// Solo recorta orillas casi negras y parejas, y nunca más de un 8 % por lado.
const trimmed = new Map();
function trimFrame(url) {
  if (!url) return Promise.resolve("");
  if (!trimmed.has(url)) {
    trimmed.set(
      url,
      (async () => {
        try {
          const img = new Image();
          img.src = url;
          await img.decode();
          const w = img.naturalWidth;
          const h = img.naturalHeight;
          const cv = document.createElement("canvas");
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, w, h).data;
          const dark = (i) => {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            return Math.max(r, g, b) < 64 && Math.max(r, g, b) - Math.min(r, g, b) < 10;
          };
          const rowDark = (y) => {
            let n = 0;
            for (let x = 0; x < w; x++) n += dark((y * w + x) * 4);
            return n / w > 0.9;
          };
          const colDark = (x) => {
            let n = 0;
            for (let y = 0; y < h; y++) n += dark((y * w + x) * 4);
            return n / h > 0.9;
          };
          const maxY = Math.floor(h * 0.08);
          const maxX = Math.floor(w * 0.08);
          let t = 0, bt = 0, l = 0, r = 0;
          while (t < maxY && rowDark(t)) t++;
          while (bt < maxY && rowDark(h - 1 - bt)) bt++;
          while (l < maxX && colDark(l)) l++;
          while (r < maxX && colDark(w - 1 - r)) r++;
          if (!(t + bt + l + r)) return url;
          // la rayita clara que deja el marco por dentro
          const pad = 3;
          t = t ? t + pad : 0; bt = bt ? bt + pad : 0; l = l ? l + pad : 0; r = r ? r + pad : 0;
          const out = document.createElement("canvas");
          out.width = w - l - r;
          out.height = h - t - bt;
          out.getContext("2d").drawImage(img, l, t, out.width, out.height, 0, 0, out.width, out.height);
          const blob = await new Promise((res) => out.toBlob(res, "image/jpeg", 0.9));
          return blob ? URL.createObjectURL(blob) : url;
        } catch {
          return url;
        }
      })()
    );
  }
  return trimmed.get(url);
}
const showPhoto = async (src) => trimFrame(await resolveMedia(src));

const photo = (src, alt, { className = "", place = "", n = 0 } = {}) => {
  const fig = el("div", `ph ${className}`);
  if (src) {
    const img = el("img");
    img.alt = alt;
    img.loading = "lazy";
    img.decoding = "async";
    showPhoto(src).then((url) => url && (img.src = url));
    fig.append(img);
  } else {
    fig.classList.add("ph--empty");
    const img = el("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = postal(n);
    fig.append(img);
    if (place) fig.append(el("span", "ph__place", place));
    if (EDITING) fig.append(el("span", "ph__hint", "Toca para poner la foto"));
  }
  return fig;
};

// La foto de arriba: si es horizontal (un paisaje, un pasaporte…), el marco se hace más ancho
function watchWide(box) {
  const img = box.querySelector("img");
  if (!img) return;
  const check = () => img.naturalWidth && box.classList.toggle("is-wide", img.naturalWidth > img.naturalHeight * 1.1);
  img.addEventListener("load", check);
  if (img.complete) check();
}

function renderHero() {
  const box = $("#hero-photo");
  // Sin foto principal: la del avión (la que mejor le ve la carita)
  box.replaceChildren(photo(C.hero.foto || HERO_FOTO, C.nombre, { className: "hero__ph" }));
  watchWide(box);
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
    pic.append(photo(s.foto, s.lugar, { place: s.lugar, n: i }));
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
async function lightbox(s, i) {
  action("viaje_foto");
  $("#lb-img").src = s.foto ? (await showPhoto(s.foto)) || "" : postal(i);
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
    ...row("Aviso si la liberas mientras ella está viendo la carta:", "ui.aviso")
  );
  page.prepend(box);
  const tag = (sel, text) => $(sel)?.before(el("p", "intro-edit__tag intro-edit__tag--sep", text));
  tag(".fase2-only.fase", "Cuando ya llegó · la página de verdad (ella no la ve hasta que la liberes)");
}
const getPath = (path) => path.split(".").reduce((o, k) => o?.[k], C) ?? "";

// Modo edición: al elegir una foto nueva, el recuadro deja de ser "de muestra" y toma la forma de la foto.
addEventListener("ari:change", (e) => {
  const path = e.detail?.path || "";
  if (!/^(hero\.foto|viaje\.paradas\.\d+\.foto)$/.test(path)) return;
  document.querySelectorAll(`[data-ed-img="${path}"] .ph`).forEach((ph) => {
    ph.classList.remove("ph--empty");
    ph.querySelectorAll(".ph__place, .ph__hint").forEach((n) => n.remove());
    const img = ph.querySelector("img");
    // edit.js le pone la foto nueva; aquí solo se le quita el marco gris si lo trae
    if (img) showPhoto(e.detail.value).then((url) => url && (img.src = url));
  });
  if (path === "hero.foto") watchWide($("#hero-photo"));
  document.querySelectorAll(`[data-ed-img="${path}"]`).forEach((n) => n.style.removeProperty("aspect-ratio"));
});

/* ---------- Arranque ---------- */

motes();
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
