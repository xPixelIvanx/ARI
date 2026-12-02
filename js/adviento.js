import DEFAULTS from "./adviento-contenido.js";
import { applyStatic, editMode, loadContent, markRendered, resolveMedia } from "./content.js";
import { createMusic } from "./navidad-musica.js";
import { createSnow } from "./nieve.js";

/* ---------- Utilidades ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const T = (ms) => (reduceMotion ? 0 : ms); // duración de una animación (nada si pidió reducir movimiento)
const action = (name) => dispatchEvent(new CustomEvent("ari:action", { detail: { name } }));
const el = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
};
const ls = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
// Vuelve a disparar una animación de CSS aunque ya tenga la clase.
const replay = (node, cls) => {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
};
const nextFrame = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

// Ilustraciones (assets/adviento/, pintadas con Stitch). Con su tamaño real para reservar el espacio mientras cargan.
const SIZES = {
  arbol: [520, 878],
  farol: [300, 769],
  buzon: [380, 781],
  trineo: [420, 360],
  guirnalda: [720, 355],
  "casa-rosa": [480, 865],
  "casa-verde": [480, 846],
  "casa-amarilla": [480, 870],
  "casa-azul": [480, 843],
  pasteleria: [480, 784],
  puerta: [460, 575],
  "ventana-panel": [620, 958],
  "ventana-marco": [260, 385],
  "ventana-dentro": [320, 637],
  "postigo-izq": [170, 599],
  "postigo-der": [160, 600],
};
function pic(name, className = "") {
  const img = new Image();
  const size = SIZES[name.replace(/-luces$/, "")];
  if (size) [img.width, img.height] = size;
  img.src = `assets/adviento/${name}.webp`;
  img.alt = "";
  img.decoding = "async";
  img.draggable = false;
  if (className) img.className = className;
  return img;
}

const page = $("#page");
const intro = $("#intro");
const bar = $("#bar");
const stage = $("#stage");
const mail = $("#mail");
const hint = $("#hint");
const cta = $("#open-cal");
const EDITING = editMode(); // modo edición de la cuenta admin (js/edit.js): todo se ve abierto

let musicUrl = "";
const music = createMusic($("#song"), () => musicUrl);
const snow = createSnow($("#snow"), { density: 0.6, reduceMotion });
snow.start();

/* ---------- Cielo (antes que nada, para que no parpadee) ---------- */

const SKY_KEY = "ari-adviento-cielo";
const SKY_COLOR = { amanecer: "#F3D6DE", dia: "#CFE3F5", atardecer: "#E2BCD6", noche: "#0F1533" };
const skySelect = $("#sky");
function skyForHour(h = new Date().getHours() + new Date().getMinutes() / 60) {
  if (h >= 6 && h < 8.5) return "amanecer";
  if (h >= 8.5 && h < 17) return "dia";
  if (h >= 17 && h < 19.5) return "atardecer";
  return "noche";
}
function setSky(choice) {
  const k = choice === "ahora" ? skyForHour() : choice;
  document.body.dataset.sky = k;
  document.body.classList.toggle("is-night", k === "noche");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", SKY_COLOR[k]);
}
skySelect.value = ["ahora", "amanecer", "dia", "atardecer", "noche"].includes(ls.get(SKY_KEY)) ? ls.get(SKY_KEY) : "ahora";
setSky(skySelect.value);
skySelect.addEventListener("change", () => {
  ls.set(SKY_KEY, skySelect.value);
  setSky(skySelect.value);
});
setInterval(() => skySelect.value === "ahora" && setSky("ahora"), 5 * 60000);

// Si ya leyó la carta (o es el modo edición), la intro ni se asoma mientras carga el contenido.
if (EDITING || ls.get(`ari-adviento-carta-${Number(DEFAULTS.anio) || new Date().getFullYear()}`) === "1") intro.hidden = true;

/* ---------- Contenido ---------- */

// Lo publicado manda; lo que falte sale de adviento-contenido.js (siempre 24 días).
const loaded = await loadContent(DEFAULTS, "adviento");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const C = Object.fromEntries(Object.entries({ ...DEFAULTS, ...loaded }).map(([k, v]) => [k, isObj(DEFAULTS[k]) && isObj(v) ? { ...DEFAULTS[k], ...v } : v]));
C.dias = Array.from({ length: 24 }, (_, i) => ({ ...DEFAULTS.dias[i], ...(Array.isArray(C.dias) ? C.dias[i] || {} : {}) }));
const UI = C.ui;
const YEAR = Number(C.anio) || new Date().getFullYear();

resolveMedia(C.musica).then((url) => (musicUrl = url || ""));
applyStatic(C);

/* ---------- Fechas ---------- */

// La ventana N se abre el N de diciembre a las 00:00 (hora del dispositivo).
const opensAt = (n) => new Date(YEAR, 11, n, 0, 0, 0);
const unlocked = (n) => EDITING || Date.now() >= opensAt(n).getTime();
function todayNumber() {
  const now = new Date();
  if (now < opensAt(1)) return 0;
  if (now >= opensAt(25)) return 25;
  return now.getDate();
}
const daysUntil = (n) => Math.max(1, Math.ceil((opensAt(n) - Date.now()) / 86400000));
const dayName = (n) => `${n} de diciembre`;

/* ---------- Ventanas abiertas (este dispositivo + su cuenta) ---------- */

const OPEN_KEY = `ari-adviento-${YEAR}`;
const opened = new Set();
const justOpened = new Set(); // las que abrió ahora: al volver al edificio se encienden con un destello
try {
  JSON.parse(ls.get(OPEN_KEY) || "[]").forEach((n) => opened.add(Number(n)));
} catch {}
const saveLocal = () => ls.set(OPEN_KEY, JSON.stringify([...opened]));

const whenRole = () =>
  window.ARI?.rol ? Promise.resolve(window.ARI) : new Promise((resolve) => document.addEventListener("ari:role", (e) => resolve(e.detail), { once: true }));

// Lo que abrió en otro dispositivo (se guarda en usuarios/{uid}.adviento).
whenRole().then((ari) => {
  const remote = ari.profile?.adviento?.[YEAR] || {};
  let changed = false;
  Object.keys(remote).forEach((n) => {
    if (!opened.has(Number(n))) (opened.add(Number(n)), (changed = true));
  });
  if (changed) (saveLocal(), paintWindows());
});

function markOpened(n) {
  if (EDITING || opened.has(n)) return;
  opened.add(n);
  justOpened.add(n);
  saveLocal();
  action("adviento_dia");
  whenRole()
    .then(({ fb, user }) => fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { adviento: { [YEAR]: { [n]: fb.serverTimestamp() } } }, { merge: true }))
    .catch(() => {});
}

/* ---------- El edificio ---------- */

// Fachada como en el video: 4 pisos de 6 ventanas y la planta baja con la puerta (el 24) en medio.
// 0 = ventana de un vecino (siempre encendida, no se abre).
const LAYOUT = [
  [15, 5, 23, 3, 1, 0],
  [9, 11, 0, 2, 13, 14],
  [22, 19, 21, 12, 4, 0],
  [0, 8, 17, 0, 20, 16],
  [18, 7, 24, 24, 6, 10],
];
const cell = {};
const neighbours = [];
LAYOUT.forEach((row, r) =>
  row.forEach((n, c) => {
    if (!n) neighbours.push([r + 1, c + 1]);
    else if (cell[n]) cell[n].span++;
    else cell[n] = { row: r + 1, col: c + 1, span: 1 };
  })
);

// Una ventana de la fachada: cuarto iluminado + marco (con hueco) + dos postigos 3D + guirnalda + número.
function facadeWindow(n) {
  const neighbour = !n;
  const w = el(neighbour ? "span" : "button", n === 24 ? "wn wn--door" : "wn");
  if (!neighbour) w.type = "button";
  if (n === 24) {
    w.append(pic("puerta"), pic("puerta-luces", "lights"), el("span", "wn__num", "24"));
    return w;
  }
  const left = el("span", "wn__sh wn__sh--l");
  const right = el("span", "wn__sh wn__sh--r");
  left.append(pic("postigo-izq"));
  right.append(pic("postigo-der"));
  w.append(pic("ventana-dentro", "wn__in"), pic("ventana-marco", "wn__frame"), left, right, pic("guirnalda", "wn__garland"));
  if (!neighbour) w.append(el("span", "wn__num", String(n)));
  return w;
}

// En el HTML van del 1 al 24 (así el modo edición las numera bien); la rejilla las acomoda revueltas.
const facade = $("#facade");
const wins = C.dias.map((_, i) => {
  const n = i + 1;
  const { row, col, span } = cell[n];
  const li = el("li", `win${row === 5 ? " win--ground" : ""}${n === 24 ? " win--door" : ""}`);
  li.dataset.edItem = "";
  li.dataset.day = n;
  li.style.gridArea = `${row} / ${col} / span 1 / span ${span}`;
  const btn = facadeWindow(n);
  btn.addEventListener("click", () => openDay(n));
  li.append(btn);
  facade.append(li);
  return { li, btn, n };
});
neighbours.forEach(([row, col]) => {
  const c = el("span", "win deco is-open");
  c.style.gridArea = `${row} / ${col}`;
  c.append(facadeWindow(0));
  $("#deco").append(c);
});

// Destellos en la guirnalda del techo (posiciones en % del techo recortado) y en el árbol.
function twinkles(box, points) {
  points.forEach(([x, y], i) => {
    const t = el("i");
    t.style.cssText = `left:${x}%;top:${y}%;--d:${((i * 0.53) % 2.6).toFixed(2)}s;--t:${(1.8 + (i % 4) * 0.45).toFixed(2)}s`;
    box.append(t);
  });
  return box;
}
const ROOF_LIGHTS = [
  [7.5, 92.5], [16.5, 94.6], [21, 94.6], [29.5, 94.6], [33.5, 94.6], [41.7, 94.6], [45.8, 94.6],
  [54.2, 94.6], [58.3, 94.6], [66.2, 94.6], [70.3, 94.6], [79, 94.6], [83.5, 94.6], [92.5, 92.5],
];
const TREE_LIGHTS = [[28, 66], [38, 80], [41.5, 44.5], [47.7, 69], [50.8, 41.7], [56, 23.5], [62.7, 28.5], [72, 60.7], [80.8, 74]];
twinkles($("#roof-twinkles"), ROOF_LIGHTS);

// La calle: x = centro (en anchos de edificio desde el centro del edificio), w = ancho, y = altura del pie.
const BACK = [
  { img: "arbol", x: -2.16, w: 0.3, y: 0.12, lights: true },
  { img: "casa-verde", x: -1.74, w: 0.52, y: 0.15, lights: true, smoke: [0.78, 0.1] },
  { img: "casa-rosa", x: -1.2, w: 0.52, y: 0.15, lights: true, smoke: [0.77, 0.07] },
  { img: "arbol", x: -0.77, w: 0.36, y: 0.11, lights: true, glints: TREE_LIGHTS },
  { img: "casa-amarilla", x: 0.98, w: 0.52, y: 0.15, lights: true, smoke: [0.17, 0.1] },
  { img: "pasteleria", x: 1.52, w: 0.52, y: 0.15, lights: true, smoke: [0.7, 0.1] },
  { img: "casa-azul", x: 2.06, w: 0.52, y: 0.15, lights: true },
  { img: "arbol", x: 2.45, w: 0.28, y: 0.12, lights: true },
];
const FRONT = [
  { img: "farol", x: -0.585, w: 0.12, y: 0.05, lights: true, glow: true },
  { img: "farol", x: 0.585, w: 0.12, y: 0.05, lights: true, glow: true },
  { img: "farol", x: -1.47, w: 0.11, y: 0.06, lights: true, glow: true },
  { img: "farol", x: 1.25, w: 0.11, y: 0.06, lights: true, glow: true },
  { img: "buzon", x: 0.715, w: 0.085, y: 0.045 },
  { img: "trineo", x: 0.235, w: 0.2, y: -0.012 },
];
function piece(p) {
  const box = el("div", `st st--${p.img}`);
  box.style.cssText = `--x:${p.x};--y:${p.y};--w:${p.w}`;
  box.append(pic(p.img));
  if (p.lights) box.append(pic(`${p.img}-luces`, "lights"));
  if (p.glow) box.append(el("span", "lamp-glow"));
  if (p.glints) box.append(twinkles(el("span", "twinkles"), p.glints));
  if (p.smoke) {
    const s = el("span", "smoke");
    s.style.cssText = `--sx:${p.smoke[0] * 100}%;--sy:${p.smoke[1] * 100}%`;
    s.append(el("i"), el("i"), el("i"));
    box.append(s);
  }
  return box;
}
$("#street").append(...BACK.map(piece));
$("#street-front").append(el("div", "ground"), ...FRONT.map(piece));

function paintWindows() {
  const today = todayNumber();
  wins.forEach(({ li, btn, n }) => {
    const open = (EDITING || opened.has(n)) && unlocked(n);
    const can = unlocked(n);
    li.classList.toggle("is-open", open);
    li.classList.toggle("is-locked", !can);
    li.classList.toggle("is-today", n === today && !open);
    btn.setAttribute("aria-label", `${dayName(n)}${open ? " (abierta)" : can ? (n === today ? " (¡hoy!)" : "") : " (todavía cerrada)"}`);
  });
  // Canción del día (la de hoy; antes del 1 la del 1 y después del 24 la del 24)
  $("#song-name").textContent = C.dias[Math.min(Math.max(today, 1), 24) - 1]?.cancion || "Noche de paz";
}
paintWindows();
setInterval(paintWindows, 60000); // a medianoche se enciende la siguiente sin recargar

/* ---------- Vista ancha: se ve toda la calle ---------- */

const building = $("#calendario");
let wide = false;
function setWide(on) {
  wide = on;
  const B = building.offsetWidth || 1;
  const s = on ? Math.min(1, Math.max(0.36, innerWidth / (5.1 * B))) : 1;
  stage.style.setProperty("--s", s.toFixed(4));
  $("#wide").setAttribute("aria-pressed", String(on));
  $("#wide-text").textContent = on ? "cerca" : "ancho";
  document.body.classList.toggle("is-wide", on);
}
$("#wide").addEventListener("click", () => {
  setWide(!wide);
  if (wide) scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});
addEventListener("resize", () => wide && setWide(true));

/* ---------- La cámara: de la calle sube hasta el techo (como en el video) ---------- */

function headerIn() {
  if (reduceMotion) return document.body.classList.add("cam-done");
  document.body.classList.add("cam");
  nextFrame(() => document.body.classList.replace("cam", "cam-done"));
}

// La toma empieza abierta (se ve la calle) y se acerca mientras sube.
const camStart = () => Math.min(0.82, Math.max(0.5, innerWidth / (2.4 * (building.offsetWidth || 1))));

function panUp(c0) {
  const body = document.body;
  const from = scrollY;
  const dur = 3400;
  const t0 = performance.now();
  let stop = false;
  let titled = false;
  const cancel = () => (stop = true);
  const evs = ["wheel", "touchstart", "keydown", "pointerdown"];
  evs.forEach((ev) => addEventListener(ev, cancel, { passive: true }));
  const done = () => {
    evs.forEach((ev) => removeEventListener(ev, cancel));
    body.classList.remove("cam-run");
    stage.style.removeProperty("--cam");
    body.classList.replace("cam", "cam-done");
  };
  const frame = (now) => {
    if (stop) return done();
    const p = Math.min(1, (now - t0) / dur);
    const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    scrollTo(0, from * (1 - e));
    stage.style.setProperty("--cam", (c0 + (1 - c0) * e).toFixed(4));
    if (p > 0.72 && !titled) {
      titled = true; // el título se escribe mientras la cámara llega arriba
      body.classList.replace("cam", "cam-done");
    }
    if (p < 1) requestAnimationFrame(frame);
    else done();
  };
  requestAnimationFrame(frame);
}

/* ---------- Intro: buzón → el sobre sale → vuela al centro → se abre → la carta ---------- */

const INTRO_KEY = `ari-adviento-carta-${YEAR}`;
const mailbox = $("#mailbox");
const envelope = $("#envelope");
const letter = $("#letter");
$("#psst").textContent = C.intro.psst;
$("#envelope-to").textContent = C.intro.sobre;
$("#letter-date").textContent = C.intro.fecha;
$("#letter-text").textContent = C.intro.carta;
$("#open-cal-text").textContent = C.intro.boton;
$("#mailbox-name").textContent = C.nombre;

function lockIntro(lock) {
  document.body.classList.toggle("is-locked", lock);
  page.inert = lock;
  bar.hidden = lock;
}

// El sobre empieza escondido dentro del buzón: --mx/--my = del centro de la pantalla a la boca del buzón.
function aimMail() {
  const r = $("img", mailbox).getBoundingClientRect();
  if (!r.width) return;
  mail.style.setProperty("--mx", `${Math.round(r.left + r.width * 0.5 - innerWidth / 2)}px`);
  mail.style.setProperty("--my", `${Math.round(r.top + r.height * 0.32 - innerHeight * 0.45)}px`);
}
addEventListener("resize", () => !intro.hidden && aimMail());

let hintTimer = 0;
function say(text) {
  hint.classList.remove("is-on");
  clearTimeout(hintTimer);
  if (!text) return;
  hintTimer = setTimeout(() => {
    hint.textContent = text;
    hint.classList.add("is-on");
  }, T(450));
}

function toStep(step) {
  intro.dataset.step = step;
  say({ sale: C.intro.sobreHint, sobre: C.intro.sobreHint, abre: C.intro.cartaHint }[step] || "");
  envelope.tabIndex = step === "sale" || step === "sobre" ? 0 : -1;
  letter.tabIndex = step === "abre" ? 0 : -1;
}

mailbox.addEventListener("animationend", () => mailbox.classList.remove("is-shake"));
mailbox.addEventListener("click", () => {
  const step = intro.dataset.step;
  if (step === "buzon") {
    music.start();
    music.bells(6);
    aimMail();
    replay(mailbox, "is-shake");
    toStep("sale");
    setTimeout(() => envelope.focus({ preventScroll: true }), T(700));
  } else if (step === "sale") mail.click();
});

mail.addEventListener("click", () => {
  const step = intro.dataset.step;
  if (step === "sale") {
    music.ornament(1);
    toStep("sobre");
  } else if (step === "sobre") {
    music.gift();
    toStep("abre");
    setTimeout(() => letter.focus({ preventScroll: true }), T(900));
  } else if (step === "abre") {
    music.ornament(3);
    toStep("leer");
    setTimeout(() => {
      cta.hidden = false;
      nextFrame(() => cta.classList.add("is-on"));
      cta.focus({ preventScroll: true });
    }, T(1350));
  }
});
letter.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  letter.click();
});

let firstVisit = true; // la cámara solo sube la primera vez (al releer la carta, no)
cta.addEventListener("click", () => {
  ls.set(INTRO_KEY, "1");
  action("adviento_carta");
  music.star();
  intro.classList.add("is-out");
  setTimeout(() => (intro.hidden = true), T(1100));
  lockIntro(false);
  if (!firstVisit || reduceMotion) {
    scrollTo(0, 0);
    return headerIn();
  }
  firstVisit = false;
  // Empieza a nivel de la calle, con la calle completa, y sube acercándose al techo.
  const c0 = camStart();
  document.body.classList.add("cam", "cam-run");
  stage.style.setProperty("--cam", c0.toFixed(4));
  scrollTo(0, document.documentElement.scrollHeight);
  setTimeout(() => panUp(c0), 1000);
});

$("#reread").addEventListener("click", () => {
  if (EDITING) return;
  firstVisit = false;
  cta.hidden = true;
  cta.classList.remove("is-on");
  intro.hidden = false;
  toStep("sobre");
  void intro.offsetWidth;
  intro.classList.remove("is-out");
  lockIntro(true);
  setTimeout(() => envelope.focus({ preventScroll: true }), T(600));
});

/* ---------- Un día: la ventana vuela al frente, se abren los postigos y sale el vale (o la notita) ---------- */

const day = $("#day");
const dayStage = $("#day-stage");
const dayFront = $("#day-front");
const dayHint = $("#day-hint");
let current = 0;
let busy = false;
let closing = false;

function sayDay(text) {
  dayHint.classList.remove("is-on");
  dayHint.textContent = text || "";
  if (text) nextFrame(() => dayHint.classList.add("is-on"));
}

// La ventana grande. En las que todavía no tocan no se pone nada adentro (ni escondido): sin spoilers.
function bigWindow(n) {
  const d = C.dias[n - 1];
  const door = n === 24;
  const bw = el("div", door ? "bw bw--door" : "bw");
  bw.tabIndex = 0;
  bw.setAttribute("role", "button");
  bw.setAttribute("aria-label", unlocked(n) ? `Abrir el ${dayName(n)}` : `${dayName(n)}: todavía cerrada`);
  let item = null;
  if (unlocked(n)) {
    item = el("span", `bw__item mini ${d.vale ? "mini--vale" : "mini--nota"}`);
    item.append(el("b", "", d.vale ? UI.vale : "para ti"), el("span", "", d.vale || "una notita"));
  }
  if (door) {
    bw.append(pic("puerta", "bw__door"), pic("puerta-luces", "lights"), el("span", "bw__light"));
    if (item) bw.append(item);
  } else {
    const hole = el("span", "bw__hole");
    hole.append(pic("ventana-dentro", "bw__in"), el("span", "bw__light"));
    if (item) hole.append(item);
    const left = el("span", "bw__sh bw__sh--l");
    const right = el("span", "bw__sh bw__sh--r");
    left.append(pic("postigo-izq"));
    right.append(pic("postigo-der"));
    bw.append(hole, pic("ventana-panel", "bw__frame"), left, right, pic("guirnalda", "bw__garland"));
  }
  bw.append(el("span", "bw__num", String(n)));
  bw.addEventListener("click", () => tapWindow(n, bw));
  bw.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    tapWindow(n, bw);
  });
  return bw;
}

function cardFor(n) {
  const d = C.dias[n - 1];
  const card = el("div", "card");
  if (d.vale) {
    const c = el("div", "coupon");
    const main = el("div", "coupon__main");
    main.append(el("p", "coupon__kicker", UI.vale), el("p", "coupon__title", d.vale));
    if (d.mensaje) main.append(el("p", "coupon__note", d.mensaje));
    main.append(el("p", "coupon__from", `de ${C.firma}`));
    c.append(el("span", "coupon__side coupon__side--l", `No. ${String(n).padStart(2, "0")}`), main, el("span", "coupon__side coupon__side--r", "Vale ♥"));
    card.append(c);
  } else {
    const note = el("div", "note");
    const body = el("div", "note__body");
    if (d.foto) {
      const img = el("img", "note__photo");
      img.alt = "";
      resolveMedia(d.foto).then((u) => (u ? (img.src = u) : img.remove()));
      body.append(img);
    }
    body.append(el("p", "note__text", d.mensaje), el("p", "note__from", `— ${C.firma}`));
    note.append(body);
    card.append(note);
  }
  if (d.enlace) {
    const a = el("a", "card__link", `${d.boton || "Abrir"} →`);
    a.href = d.enlace;
    card.append(a);
  }
  const x = el("button", "card__x", "×");
  x.type = "button";
  x.setAttribute("aria-label", "Cerrar");
  x.addEventListener("click", closeDay);
  card.append(x);
  return card;
}

function render(n) {
  current = n;
  const d = C.dias[n - 1];
  $("#day-date").textContent = dayName(n);
  $("#day-song").textContent = unlocked(n) && d.cancion ? `♫ ${d.cancion}` : "";
  $("#day-prev").disabled = n <= 1;
  $("#day-next").disabled = n >= 24;
  dayStage.classList.toggle("is-door", n === 24);
  const bw = bigWindow(n);
  if (unlocked(n) && (EDITING || opened.has(n))) bw.classList.add("is-open");
  dayStage.replaceChildren(bw);
  dayFront.replaceChildren();
  sayDay("");
  return bw;
}

// El pedazo de la ventana grande que corresponde a la ventana de la fachada (el marco, o toda la puerta).
function innerRect(bw) {
  const b = dayStage.getBoundingClientRect();
  if (bw.classList.contains("bw--door")) return { b, r: b };
  return { b, r: { left: b.left + b.width * 0.0338, top: b.top + b.height * 0.0219, width: b.width * 0.9351 } };
}
// Transform que pone la ventana grande justo encima de la ventana de la fachada (para volar de una a otra).
function flipFrom(bw, src) {
  const r0 = src.getBoundingClientRect();
  const { b, r } = innerRect(bw);
  const k = r0.width / r.width;
  return `translate(${r0.left - b.left - (r.left - b.left) * k}px, ${r0.top - b.top - (r.top - b.top) * k}px) scale(${k})`;
}

function nope(n, bw) {
  replay(bw, "is-shake");
  const left = daysUntil(n);
  sayDay(`${UI.cerrada} ${dayName(n)}. Faltan ${left} ${left === 1 ? "día" : "días"}.`);
}

// Ya llegó la ventana al frente: según el día, se queda cerrada, invita a abrirla o saca su tarjeta.
function arrive(n, bw) {
  if (current !== n || !bw.isConnected) return;
  if (!unlocked(n)) return nope(n, bw);
  if (bw.classList.contains("is-open")) return setTimeout(() => current === n && !dayFront.firstElementChild && bw.isConnected && pullCard(n, bw), T(260));
  sayDay(UI.tocar);
}

function tapWindow(n, bw) {
  if (busy || closing || dayFront.firstElementChild) return;
  if (!unlocked(n)) {
    music.ornament(0);
    return nope(n, bw);
  }
  if (!bw.classList.contains("is-open")) {
    bw.classList.add("is-open");
    music.ornament(n % 5);
    sayDay(UI.sacar);
    return;
  }
  pullCard(n, bw);
}

// Lo de adentro sale volando y se hace grande: el vale (o la notita).
function pullCard(n, bw) {
  const item = $(".bw__item", bw);
  const card = cardFor(n);
  dayFront.replaceChildren(card);
  sayDay("");
  music.gift();
  markOpened(n);
  bw.classList.add("is-back");
  if (reduceMotion || !item) return card.classList.add("is-in");
  const a = item.getBoundingClientRect();
  const b = card.getBoundingClientRect();
  card.classList.add("is-flip");
  card.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}) rotate(-4deg)`;
  item.style.visibility = "hidden";
  nextFrame(() => {
    card.classList.remove("is-flip");
    card.style.transform = "";
    card.classList.add("is-in");
  });
}

function openDay(n) {
  if (busy || closing || !day.hidden) return;
  busy = true;
  music.start();
  if (!unlocked(n)) action("adviento_cerrada");
  const { li, btn } = wins[n - 1];
  day.hidden = false;
  document.body.classList.add("is-day");
  const bw = render(n);
  li.classList.add("is-away");
  if (!reduceMotion) {
    bw.classList.add("is-flip");
    bw.style.transform = flipFrom(bw, btn);
    bw.getBoundingClientRect();
  }
  nextFrame(() => {
    day.classList.add("is-in");
    bw.classList.remove("is-flip");
    bw.style.transform = "";
  });
  setTimeout(() => {
    busy = false;
    arrive(n, bw);
  }, T(840));
  $("#day-close").focus({ preventScroll: true });
}

function closeDay() {
  if (day.hidden || closing) return;
  closing = true;
  const n = current;
  const { li, btn } = wins[n - 1];
  const bw = dayStage.firstElementChild;
  const card = dayFront.firstElementChild;

  // Detrás del fondo (opaco) se acomoda la página para que la ventana de ese día quede a la vista.
  const r = btn.getBoundingClientRect();
  if (r.top < 70 || r.bottom > innerHeight - 90) scrollBy(0, r.top + r.height / 2 - innerHeight / 2);
  // La fachada ya la muestra como quedó (abierta o no), sin animar: la grande aterriza encima.
  li.classList.add("is-away", "no-anim");
  paintWindows();

  card?.classList.add("is-out");
  day.classList.remove("is-in");
  sayDay("");
  if (bw && !reduceMotion) {
    if (!opened.has(n) && !EDITING) bw.classList.remove("is-open"); // si no sacó nada, los postigos se cierran
    bw.classList.remove("is-back", "is-shake");
    bw.style.transform = flipFrom(bw, btn);
  }
  setTimeout(() => {
    day.hidden = true;
    document.body.classList.remove("is-day");
    dayStage.replaceChildren();
    dayFront.replaceChildren();
    li.classList.remove("is-away");
    nextFrame(() => li.classList.remove("no-anim"));
    if (justOpened.delete(n)) {
      replay(li, "is-fresh");
      setTimeout(() => li.classList.remove("is-fresh"), 2400);
    }
    closing = false;
    btn.focus({ preventScroll: true });
  }, T(780));
}

function go(delta) {
  const n = current + delta;
  if (n < 1 || n > 24 || busy || closing || day.hidden) return;
  busy = true;
  const out = delta > 0 ? "is-leaving-l" : "is-leaving-r";
  const into = delta > 0 ? "is-entering-l" : "is-entering-r";
  dayStage.classList.add(out);
  dayFront.classList.add(out);
  setTimeout(() => {
    const bw = render(n);
    dayStage.classList.remove(out);
    dayFront.classList.remove(out);
    dayStage.classList.add(into);
    dayStage.getBoundingClientRect();
    dayStage.classList.remove(into);
    busy = false;
    setTimeout(() => arrive(n, bw), T(420));
  }, T(280));
}

$("#day-close").addEventListener("click", closeDay);
$("#day-prev").addEventListener("click", () => go(-1));
$("#day-next").addEventListener("click", () => go(1));
addEventListener("keydown", (e) => {
  if (day.hidden) return;
  if (e.key === "Escape") closeDay();
  if (e.key === "ArrowLeft") go(-1);
  if (e.key === "ArrowRight") go(1);
});
// Deslizar a los lados para cambiar de día
let swipe = null;
let swiped = false;
day.addEventListener("pointerdown", (e) => (swipe = { x: e.clientX, y: e.clientY }));
day.addEventListener("pointerup", (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    swiped = true; // que soltar el dedo no cuente como toque
    setTimeout(() => (swiped = false), 0);
    go(dx < 0 ? 1 : -1);
  }
});
day.addEventListener(
  "click",
  (e) => {
    if (swiped) return e.stopPropagation();
    // Con la tarjeta afuera, tocar fuera de ella cierra.
    if (dayFront.firstElementChild && !e.target.closest(".card, .day__nav, .day__close")) {
      e.stopPropagation();
      closeDay();
    }
  },
  true
);

/* ---------- Arranque ---------- */

// Modo edición: la intro se muestra arriba como tarjetas editables y todas las ventanas están abiertas.
function introPreview() {
  const ed = (node, path) => ((node.dataset.ed = path), node);
  const box = el("div", "intro-edit");
  box.append(
    el("p", "intro-edit__tag", "La intro · así se edita (ella ve el buzón, el sobre y la carta)"),
    ed(el("p", "intro-edit__psst", C.intro.psst), "intro.psst"),
    ed(el("p", "intro-edit__to", C.intro.sobre), "intro.sobre"),
    ed(el("p", "intro-edit__small", C.intro.sobreHint), "intro.sobreHint"),
    ed(el("p", "intro-edit__small", C.intro.cartaHint), "intro.cartaHint"),
    ed(el("p", "intro-edit__small", C.intro.fecha), "intro.fecha"),
    ed(el("p", "intro-edit__letter", C.intro.carta), "intro.carta"),
    ed(el("p", "cta intro-edit__cta", C.intro.boton), "intro.boton"),
    el("p", "intro-edit__tag", "Las ventanas: toca ✎ en cada una para cambiar su vale, mensaje, foto o canción")
  );
  page.prepend(box);
}

if (EDITING) {
  introPreview();
  intro.hidden = true;
  lockIntro(false);
} else if (ls.get(INTRO_KEY) === "1") {
  // Ya leyó la carta antes: directo al calendario.
  intro.hidden = true;
  lockIntro(false);
  headerIn();
} else {
  intro.hidden = false;
  lockIntro(true);
  aimMail();
  intro.classList.add("is-ready"); // ya hay textos: sale la burbuja
}
markRendered("adviento");
