import DEFAULTS from "./adviento-contenido.js";
import { applyStatic, editMode, loadContent, markRendered, resolveMedia } from "./content.js";
import { createMusic } from "./navidad-musica.js";
import { createSnow } from "./nieve.js";
import { createCamera } from "./adviento-camara.js";
import { reduceMotion, sparkleAt, tilt, typewriter } from "./adviento-fx.js";
import { NOMBRES, cartaDe, diaDe, estaVacia, miniDe, piezasDe } from "./premio.js";
import { avisoCofre, cofre } from "./cofre.js";

/* ---------- Utilidades ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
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
// Espera (un rato, no para siempre) a que carguen las imágenes importantes: así no aparecen a pedazos.
const settle = (imgs, max = 1800) =>
  Promise.race([Promise.allSettled(imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()))), new Promise((resolve) => setTimeout(resolve, max))]);

// Ilustraciones (assets/adviento/, pintadas con Stitch). Con su tamaño real para reservar el espacio mientras cargan.
const SIZES = {
  arbol: [520, 878],
  farol: [300, 769],
  buzon: [380, 781],
  trineo: [420, 360],
  guirnalda: [720, 355],
  corona: [365, 380],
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
const aspectOf = (name) => (SIZES[name] ? SIZES[name][1] / SIZES[name][0] : 1.6);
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
const FORCE_INTRO = !EDITING && new URLSearchParams(location.search).has("intro"); // adviento.html?intro → la intro completa, otra vez

// La intro sale SOLA al entrar a la tarjeta, sin ningún botón. Cómo se entró: "navigate" = desde el carrusel o con el enlace,
// "reload" = recargó, "back_forward" = volvió atrás. Recargar o volver no la repite (no estorba al editar ni al regresar de otra página).
// Si todavía no ha leído la carta, sale siempre; si ya la leyó, depende del ajuste "La intro": cada vez que entra ("siempre") o solo la primera ("una").
const NAV = performance.getEntriesByType?.("navigation")?.[0]?.type || "navigate";
const MODO_KEY = "ari-adviento-intro-modo"; // lo último que se supo del ajuste (así se decide antes de que cargue el contenido)
const introSale = (leida, modo) => FORCE_INTRO || (EDITING ? NAV === "navigate" : !leida || (modo !== "una" && NAV === "navigate"));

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

// Si la intro no va a salir (recargó o volvió atrás), ni se asoma mientras carga el contenido.
if (!introSale(ls.get(`ari-adviento-carta-${Number(DEFAULTS.anio) || new Date().getFullYear()}`) === "1", ls.get(MODO_KEY))) intro.hidden = true;

/* ---------- Contenido ---------- */

// Lo publicado manda; lo que falte sale de adviento-contenido.js (siempre 24 días).
const loaded = await loadContent(DEFAULTS, "adviento");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const C = Object.fromEntries(Object.entries({ ...DEFAULTS, ...loaded }).map(([k, v]) => [k, isObj(DEFAULTS[k]) && isObj(v) ? { ...DEFAULTS[k], ...v } : v]));
// Un día publicado (en el formato nuevo o en el anterior) o, si no hay, el de respaldo; siempre completo (js/premio.js).
const dayFrom = (list, i) => diaDe(Array.isArray(list) ? list[i] : null, DEFAULTS.dias[i]);
C.dias = Array.from({ length: 24 }, (_, i) => dayFrom(C.dias, i));
const UI = C.ui;
const YEAR = Number(C.anio) || new Date().getFullYear();
const ctxFor = (n) => ({ n, UI, firma: C.firma, editing: EDITING });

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
  opened.forEach((n) => guardarCupon(n, true));
});

// El cupón de cada ventanita que abre se guarda en su cofre (lo ve en el carrusel, botón "Cofre"); los de días ya abiertos, sin avisar.
function guardarCupon(n, silencio = false) {
  const d = C.dias[n - 1];
  if (EDITING || !d || !d.piezas.includes("cupon") || estaVacia("cupon", d.cupon)) return;
  const nuevo = cofre.add({ id: `adviento-${YEAR}-${n}`, origen: "adviento", titulo: d.cupon.titulo, n, firma: C.firma, vale: UI.vale, premio: { piezas: ["cupon"], cupon: d.cupon } });
  if (nuevo && !silencio) setTimeout(() => avisoCofre(), 2600);
}
opened.forEach((n) => guardarCupon(n, true));

function markOpened(n) {
  if (EDITING || opened.has(n)) return;
  opened.add(n);
  justOpened.add(n);
  saveLocal();
  guardarCupon(n);
  action("adviento_dia");
  whenRole()
    .then(({ fb, user }) => fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { adviento: { [YEAR]: { [n]: fb.serverTimestamp() } } }, { merge: true }))
    .catch(() => {});
}

/* ---------- El edificio ---------- */

// Fachada como en el video: 4 pisos de 5 ventanas y la planta baja con la puerta (el 24) en medio.
// Las 24 son del calendario (todas con su número). 0 = la corona de Navidad, que es solo adorno.
const LAYOUT = [
  [15, 5, 23, 3, 1],
  [9, 11, 14, 2, 13],
  [22, 19, 0, 21, 12],
  [4, 8, 17, 20, 16],
  [18, 7, 24, 6, 10],
];
const cell = {};
let wreathAt = [3, 3];
LAYOUT.forEach((row, r) =>
  row.forEach((n, c) => {
    if (!n) wreathAt = [r + 1, c + 1];
    else cell[n] = { row: r + 1, col: c + 1 };
  })
);

// Una ventana de la fachada: cuarto iluminado + marco (con hueco) + dos postigos 3D + guirnalda + número.
function facadeWindow(n) {
  const w = el("button", n === 24 ? "wn wn--door" : "wn");
  w.type = "button";
  if (n === 24) {
    w.append(pic("puerta"), pic("puerta-luces", "lights"), el("span", "wn__num", "24"));
    return w;
  }
  const left = el("span", "wn__sh wn__sh--l");
  const right = el("span", "wn__sh wn__sh--r");
  left.append(pic("postigo-izq"));
  right.append(pic("postigo-der"));
  w.append(pic("ventana-dentro", "wn__in"), pic("ventana-marco", "wn__frame"), left, right, el("span", "wn__dim"), pic("guirnalda", "wn__garland"), el("span", "wn__num", String(n)));
  return w;
}

// En el HTML van del 1 al 24 (así el modo edición las numera bien); la rejilla las acomoda revueltas.
const facade = $("#facade");
const wins = C.dias.map((_, i) => {
  const n = i + 1;
  const { row, col } = cell[n];
  const li = el("li", `win${row === 5 ? " win--ground" : ""}${n === 24 ? " win--door" : ""}`);
  li.dataset.edItem = "";
  li.dataset.day = n;
  li.style.gridArea = `${row} / ${col}`;
  const btn = facadeWindow(n);
  btn.addEventListener("click", () => openDay(n));
  li.append(btn);
  facade.append(li);
  return { li, btn, n };
});

// Destellos en la guirnalda del techo (posiciones en % del techo recortado), en el árbol y en la corona.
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
const WREATH_LIGHTS = [[22, 21], [13, 37.5], [12.3, 52.6], [20.5, 68.4], [29.5, 84], [37, 15.8], [57.5, 12.5], [73.3, 18.4], [83.6, 35.5], [88.4, 50], [82.9, 57.9], [71.2, 73.7]];
twinkles($("#roof-twinkles"), ROOF_LIGHTS);

// La corona va en el hueco del centro de la fachada
{
  const wreath = el("span", "wreath");
  wreath.style.gridArea = `${wreathAt[0]} / ${wreathAt[1]}`;
  const box = el("span", "wreath__box");
  box.append(pic("corona"), twinkles(el("span", "twinkles"), WREATH_LIGHTS));
  wreath.append(box);
  $("#deco").append(wreath);
}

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
// Lo que se puede tocar en la calle (casas y árboles: la cámara vuela hasta ahí; el buzón repite la intro; el trineo suena)
const targets = [];
const built = (list, extra) =>
  list.map((p) => {
    const node = piece(p);
    const more = extra?.(p);
    if (more) targets.push({ el: node, p, aspect: aspectOf(p.img), ...more });
    return node;
  });
$("#street").append(...built(BACK, () => ({})));
$("#street-front").append(
  el("div", "ground"),
  ...built(FRONT, (p) => {
    if (p.img === "buzon") return { action: () => replayIntro() };
    if (p.img === "trineo")
      return {
        action: (t) => {
          music.bells(5);
          sparkleAt(t.el, { n: 12, spread: 70 });
        },
      };
  })
);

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

/* ---------- Explorar la calle: arrastrar, acercar, volar hasta una casa ---------- */

const building = $("#calendario");
const wideBtn = $("#wide");
const zoomUi = $("#zoom");
const exploreHint = $("#explore-hint");
const HINT_KEY = "ari-adviento-explora";
let exploreTimer = 0;
function showExploreHint() {
  if (EDITING || ls.get(HINT_KEY) === "1" || document.body.classList.contains("is-locked")) return;
  const touch = matchMedia("(pointer: coarse)").matches;
  exploreHint.textContent = touch ? "arrastra para recorrer la calle · pellizca para acercar" : "arrastra para recorrer la calle · ctrl + rueda para acercar";
  exploreHint.classList.add("is-on");
  exploreTimer = setTimeout(hideExploreHint, 6500);
}
function hideExploreHint() {
  clearTimeout(exploreTimer);
  if (!exploreHint.classList.contains("is-on")) return;
  exploreHint.classList.remove("is-on");
  ls.set(HINT_KEY, "1");
}

const cam = createCamera({
  stage,
  building,
  reduceMotion,
  targets,
  onZoom(z, fit) {
    const far = z <= fit + 0.05; // se ve toda la calle
    wideBtn.setAttribute("aria-pressed", String(far));
    $("#wide-text").textContent = far ? "cerca" : "ancho";
  },
  onGesture: hideExploreHint,
  onFly(t) {
    music.ornament(Math.floor(Math.random() * 5));
    sparkleAt(t.el, { n: 12, spread: 80 });
  },
});
wideBtn.addEventListener("click", () => (hideExploreHint(), cam.toggleWide()));
$("#zoom-in").addEventListener("click", () => (hideExploreHint(), cam.zoomBy(1.4)));
$("#zoom-out").addEventListener("click", () => (hideExploreHint(), cam.zoomBy(1 / 1.4)));

/* ---------- La cámara: de la calle sube hasta el techo (como en el video) ---------- */

function headerIn() {
  if (reduceMotion) return document.body.classList.add("cam-done");
  document.body.classList.add("cam");
  nextFrame(() => document.body.classList.replace("cam", "cam-done"));
}

// Ya se puede recorrer la calle: la pista de cómo moverse sale una sola vez
function calendarShown() {
  setTimeout(showExploreHint, 1400);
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
    calendarShown();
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
const LEIDA = ls.get(INTRO_KEY) === "1"; // ya leyó la carta alguna vez en este dispositivo
const MODO = C.intro.modo === "una" ? "una" : "siempre"; // modo edición > Ajustes > La intro
if (!EDITING) ls.set(MODO_KEY, MODO);
const SALE_SOLA = introSale(LEIDA, MODO);
const mailbox = $("#mailbox");
const envelope = $("#envelope");
const letter = $("#letter");
const letterText = $("#letter-text");
$("#psst").textContent = C.intro.psst;
$("#envelope-to").textContent = C.intro.sobre;
$("#letter-date").textContent = C.intro.fecha;
letterText.textContent = C.intro.carta;
$("#open-cal-text").textContent = C.intro.boton;
$("#mailbox-name").textContent = C.nombre;

// Pueblito lejano (borroso) y copos grandes de enfrente: dan profundidad a la escena
{
  const FAR = [["casa-rosa", 1, 1], ["arbol", 11, 0.7], ["casa-verde", 19, 1], ["casa-azul", 32, 0.92], ["arbol", 42, 0.75], ["pasteleria", 50, 1], ["casa-amarilla", 65, 0.95], ["arbol", 76, 0.72], ["casa-rosa", 83, 0.9], ["arbol", 93, 0.66]];
  $("#far").append(
    ...FAR.map(([name, x, k]) => {
      const img = pic(name);
      img.style.cssText = `left:${x}%;--k:${k}`;
      return img;
    })
  );
  if (!reduceMotion) {
    $("#flakes").append(
      ...Array.from({ length: 12 }, () => {
        const size = 14 + Math.random() * 46;
        const f = el("i");
        f.style.cssText = `--x:${(Math.random() * 100).toFixed(1)}%;--s:${size.toFixed(0)}px;--o:${(0.25 + size / 120).toFixed(2)};--b:${(1 + size / 14).toFixed(1)}px;--d:${(11 + Math.random() * 10).toFixed(1)}s;--w:${(-Math.random() * 20).toFixed(1)}s;--dx:${(-40 + Math.random() * 80).toFixed(0)}px`;
        return f;
      })
    );
  }
}

// Con el mouse, la escena se mueve un poquito (cada capa distinto)
{
  let px = 0;
  let py = 0;
  let gx = 0;
  let gy = 0;
  let raf = 0;
  const glide = () => {
    px += (gx - px) * 0.08;
    py += (gy - py) * 0.08;
    intro.style.setProperty("--px", px.toFixed(3));
    intro.style.setProperty("--py", py.toFixed(3));
    raf = Math.abs(gx - px) + Math.abs(gy - py) > 0.002 ? requestAnimationFrame(glide) : 0;
  };
  if (!reduceMotion)
    intro.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      gx = (e.clientX / innerWidth - 0.5) * 2;
      gy = (e.clientY / innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(glide);
    });
}

function lockIntro(lock) {
  document.body.classList.toggle("is-locked", lock);
  page.inert = lock;
  bar.hidden = lock;
  zoomUi.hidden = lock;
  cam.enable(!lock);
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

let typing = null;
let ctaTimer = 0;
function showCta() {
  clearTimeout(ctaTimer);
  if (!cta.hidden || intro.dataset.step !== "leer") return;
  cta.hidden = false;
  nextFrame(() => cta.classList.add("is-on"));
  cta.focus({ preventScroll: true });
  sparkleAt(cta, { n: 10, spread: 70 });
}

mailbox.addEventListener("animationend", () => mailbox.classList.remove("is-shake"));
mailbox.addEventListener("click", () => {
  const step = intro.dataset.step;
  if (step === "buzon") {
    music.start();
    music.bells(6);
    aimMail();
    replay(mailbox, "is-shake");
    sparkleAt(mailbox, { n: 14, spread: 90 });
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
    setTimeout(() => sparkleAt(envelope, { n: 10, spread: 100 }), T(500));
    setTimeout(() => letter.focus({ preventScroll: true }), T(900));
  } else if (step === "abre") {
    music.ornament(3);
    toStep("leer");
    // La carta sube y se acerca; cuando llega, se escribe sola (tocarla otra vez la muestra completa)
    typing = typewriter(letterText, C.intro.carta, { delay: T(1000) });
    ctaTimer = setTimeout(showCta, T(typing.duration + 500));
    setTimeout(() => sparkleAt(letter, { n: 10, spread: 110 }), T(1050));
  } else if (step === "leer" && cta.hidden) {
    typing?.finish();
    showCta();
  }
});
letter.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  letter.click();
});

let firstVisit = FORCE_INTRO || (!EDITING && !LEIDA); // la cámara solo sube la primera vez (al entrar otra vez o al releer, no)
let replaying = FORCE_INTRO || LEIDA; // viéndola otra vez: no cuenta como "ya la leyó" (ni como otra lectura en las estadísticas)
cta.addEventListener("click", () => {
  if (!replaying && !EDITING) {
    ls.set(INTRO_KEY, "1");
    action("adviento_carta");
  }
  music.star();
  sparkleAt(cta, { n: 22, spread: 140 });
  intro.classList.add("is-out");
  setTimeout(() => (intro.hidden = true), T(1100));
  lockIntro(false);
  if (!firstVisit || reduceMotion) {
    scrollTo(0, 0);
    headerIn();
    return calendarShown();
  }
  firstVisit = false;
  // Empieza a nivel de la calle, con la calle completa, y sube acercándose al techo.
  const c0 = camStart();
  document.body.classList.add("cam", "cam-run");
  stage.style.setProperty("--cam", c0.toFixed(4));
  scrollTo(0, document.documentElement.scrollHeight);
  setTimeout(() => panUp(c0), 1000);
});

// "Releer la carta": directo al sobre
$("#reread").addEventListener("click", () => {
  if (EDITING || !day.hidden) return;
  firstVisit = false;
  replaying = true;
  typing?.finish();
  cta.hidden = true;
  cta.classList.remove("is-on");
  intro.hidden = false;
  toStep("sobre");
  void intro.offsetWidth;
  intro.classList.remove("is-out");
  lockIntro(true);
  setTimeout(() => envelope.focus({ preventScroll: true }), T(600));
});

// La intro completa desde el principio (el buzón, el sobre, la carta y la cámara subiendo); se llega tocando el buzón de la calle
function replayIntro() {
  if (!day.hidden || !intro.hidden) return;
  replaying = true;
  firstVisit = true;
  hideExploreHint();
  cam.stop();
  typing?.finish();
  clearTimeout(ctaTimer);
  letterText.textContent = C.intro.carta;
  cta.hidden = true;
  cta.classList.remove("is-on");
  document.body.classList.remove("cam", "cam-done", "cam-run");
  // Se acomoda todo de golpe (sin transiciones) y la intro aparece con un fundido
  intro.classList.add("is-reset", "is-out");
  intro.hidden = false;
  toStep("buzon");
  aimMail();
  lockIntro(true);
  void intro.offsetWidth;
  intro.classList.remove("is-reset");
  void intro.offsetWidth;
  intro.classList.remove("is-out");
  intro.classList.add("is-ready");
}

/* ---------- Un día: la ventana vuela al frente, se abren los postigos y salen las tarjetas ---------- */

const day = $("#day");
const dayStage = $("#day-stage");
const dayFront = $("#day-front");
const dayHint = $("#day-hint");
let current = 0;
let busy = false;
let closing = false;
let deck = null; // { el, slots, chips, order } mientras las tarjetas están afuera

function sayDay(text) {
  dayHint.classList.remove("is-on");
  dayHint.textContent = text || "";
  if (text) nextFrame(() => dayHint.classList.add("is-on"));
}

// Lo que hay adentro de la ventana, chiquito: una miniatura por pieza (la primera arriba)
function itemFor(n) {
  const item = el("span", "bw__item");
  const ctx = ctxFor(n);
  piezasDe(C.dias[n - 1], EDITING).forEach(({ tipo, cfg }) => item.append(miniDe(tipo, cfg, ctx)));
  return item;
}

// La ventana grande. En las que todavía no tocan no se pone nada adentro (ni escondido): sin spoilers.
function bigWindow(n) {
  const door = n === 24;
  const bw = el("div", door ? "bw bw--door" : "bw");
  bw.tabIndex = 0;
  bw.setAttribute("role", "button");
  bw.setAttribute("aria-label", unlocked(n) ? `Abrir el ${dayName(n)}` : `${dayName(n)}: todavía cerrada`);
  const item = unlocked(n) ? itemFor(n) : null;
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

// El mazo de tarjetas del día: de 1 a 3 (cupón, nota, foto) apiladas; tocar una de atrás la pasa al frente.
function buildDeck(n, front = 0) {
  const d = C.dias[n - 1];
  const ctx = ctxFor(n);
  const list = piezasDe(d, EDITING);
  const wrap = el("div", "deck");
  const slots = list.map(({ tipo, cfg }, i) => {
    const slot = el("div", "slot");
    slot.append(cartaDe(tipo, cfg, ctx));
    const x = el("button", "card__x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Cerrar");
    x.addEventListener("click", closeDay);
    slot.append(x);
    slot.addEventListener("click", (e) => {
      if (!deck || e.target.closest(".card__x") || slot.dataset.p === "0") return;
      e.stopPropagation();
      bringTo(i);
    });
    wrap.append(slot);
    return slot;
  });
  const chips = list.length > 1 ? list.map(({ tipo }, i) => Object.assign(el("button", "chip", NOMBRES[tipo]), { type: "button", onclick: () => bringTo(i) })) : [];
  const nodes = [wrap];
  if (chips.length) nodes.push(el("div", "deck__chips"));
  if (chips.length) nodes[1].append(...chips);
  if (d.enlace) {
    const a = el("a", "card__link", `${d.boton || "Abrir"} →`);
    a.href = d.enlace;
    nodes.push(a);
  }
  const order = slots.map((_, i) => i);
  deck = { el: wrap, slots, chips, order: front > 0 && front < order.length ? [front, ...order.filter((k) => k !== front)] : order };
  layoutDeck();
  return nodes;
}

function layoutDeck() {
  if (!deck) return;
  const front = deck.slots[deck.order[0]];
  const measured = front.isConnected && front.offsetWidth > 0;
  deck.order.forEach((idx, pos) => {
    const slot = deck.slots[idx];
    slot.dataset.p = String(pos);
    slot.style.setProperty("--p", String(pos));
    if (!measured || pos === 0) return;
    // Las de atrás se asoman siempre por arriba y por un lado, aunque sean más chicas que la del frente
    const dw = Math.max(0, (front.offsetWidth - slot.offsetWidth) / 2);
    const dh = Math.max(0, (front.offsetHeight - slot.offsetHeight) / 2);
    slot.style.setProperty("--dx", `${(pos === 1 ? 1 : -1) * (dw + 24)}px`);
    slot.style.setProperty("--dy", `${-(dh + 16 + (pos - 1) * 14)}px`);
  });
  deck.chips.forEach((chip, i) => {
    chip.classList.toggle("is-on", deck.order[0] === i);
    chip.setAttribute("aria-pressed", String(deck.order[0] === i));
  });
}

function bringTo(i) {
  if (!deck || deck.order[0] === i) return;
  deck.order = [i, ...deck.order.filter((k) => k !== i)];
  layoutDeck();
  replay(deck.slots[i], "is-lift");
  music.ornament(i + 1);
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
  clearFront();
  sayDay("");
  return bw;
}

function clearFront() {
  deck = null;
  dayFront.replaceChildren();
  dayFront.classList.remove("has-deck", "is-in", "is-out");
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

// Ya llegó la ventana al frente: según el día, se queda cerrada, invita a abrirla o saca sus tarjetas.
function arrive(n, bw) {
  if (current !== n || !bw.isConnected) return;
  if (!unlocked(n)) return nope(n, bw);
  if (bw.classList.contains("is-open")) return setTimeout(() => current === n && !deck && bw.isConnected && pullCard(n, bw), T(260));
  sayDay(UI.tocar);
}

function tapWindow(n, bw) {
  if (busy || closing || deck) return;
  if (!unlocked(n)) {
    music.ornament(0);
    return nope(n, bw);
  }
  if (!bw.classList.contains("is-open")) {
    bw.classList.add("is-open");
    music.ornament(n % 5);
    sayDay(UI.sacar);
    setTimeout(() => bw.isConnected && sparkleAt(bw, { n: 12, spread: 80 }), T(600));
    return;
  }
  pullCard(n, bw);
}

// Lo de adentro sale volando y se hace grande: las tarjetas del día (con instant = true aparecen sin vuelo, para repintar al editar).
function pullCard(n, bw, instant = false, front = 0) {
  const item = $(".bw__item", bw);
  const nodes = buildDeck(n, front);
  dayFront.replaceChildren(...nodes);
  dayFront.classList.add("has-deck");
  layoutDeck(); // ya con tamaño: acomoda cuánto se asoma cada tarjeta de atrás
  if (!instant) {
    sayDay("");
    music.gift();
    markOpened(n);
    bw.classList.add("is-back");
  }
  const land = () => {
    deck?.el.classList.add("is-in");
    dayFront.classList.add("is-in");
    if (!instant) setTimeout(() => deck && sparkleAt(deck.slots[deck.order[0]], { n: 14, spread: 130 }), T(520));
  };
  if (instant || reduceMotion || !item) return land();
  const a = item.getBoundingClientRect();
  const b = deck.el.getBoundingClientRect();
  deck.el.classList.add("is-flip");
  deck.el.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}) rotate(-4deg)`;
  item.style.visibility = "hidden";
  nextFrame(() => {
    deck?.el.classList.remove("is-flip");
    if (deck) deck.el.style.transform = "";
    land();
  });
}

function openDay(n) {
  if (busy || closing || !day.hidden) return;
  busy = true;
  music.start();
  hideExploreHint();
  cam.enable(false);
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

  // Detrás del fondo (opaco) se acomoda la calle para que la ventana de ese día quede a la vista.
  cam.reveal(btn.getBoundingClientRect());
  const r = btn.getBoundingClientRect();
  if (r.top < 70 || r.bottom > innerHeight - 90) scrollBy(0, r.top + r.height / 2 - innerHeight / 2);
  // La fachada ya la muestra como quedó (abierta o no), sin animar: la grande aterriza encima.
  li.classList.add("is-away", "no-anim");
  paintWindows();

  if (deck) dayFront.classList.add("is-out");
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
    clearFront();
    li.classList.remove("is-away");
    nextFrame(() => li.classList.remove("no-anim"));
    if (justOpened.delete(n)) {
      replay(li, "is-fresh");
      sparkleAt(btn, { n: 16, spread: 90 });
      setTimeout(() => li.classList.remove("is-fresh"), 2400);
    }
    closing = false;
    cam.enable(!document.body.classList.contains("is-locked"));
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
    // Con las tarjetas afuera, tocar fuera de ellas cierra.
    if (deck && !e.target.closest(".slot, .chip, .card__link, .day__nav, .day__close, .day__edit")) {
      e.stopPropagation();
      closeDay();
    }
  },
  true
);
// La tarjeta del frente se inclina un poco hacia el mouse
tilt(dayFront, () => deck?.slots[deck.order[0]]?.firstElementChild);

/* ---------- Modo edición ---------- */

// Cada cambio en el panel de edición (js/edit.js) se ve al instante: se repinta el día abierto, sin recargar la página.
let redraw = 0;
addEventListener("ari:change", (e) => {
  if (e.detail.path === "intro.modo") return e.preventDefault(); // solo cuenta la próxima vez que entre: no hay nada que repintar
  const m = /^dias(?:\.(\d+))?(?:\.|$)/.exec(e.detail.path);
  if (!m) return;
  e.preventDefault(); // ya se repinta aquí
  const only = m[1] == null ? null : Number(m[1]); // sin número = cambió la lista entera (por ejemplo, "usar este diseño en todos los días")
  const dias = e.detail.draft.dias;
  if (only == null) C.dias = Array.from({ length: 24 }, (_, k) => dayFrom(dias, k));
  else C.dias[only] = dayFrom(dias, only);
  clearTimeout(redraw);
  redraw = setTimeout(() => {
    paintWindows();
    if (day.hidden || (only != null && current !== only + 1)) return;
    const n = current;
    const bw = dayStage.firstElementChild;
    $("#day-song").textContent = C.dias[n - 1].cancion ? `♫ ${C.dias[n - 1].cancion}` : "";
    const fresh = itemFor(n);
    $(".bw__item", bw)?.replaceWith(fresh);
    if (!deck) return;
    fresh.style.visibility = "hidden"; // las tarjetas ya están afuera
    pullCard(n, bw, true, deck.order[0]); // se repintan sin volar, dejando al frente la que se estaba viendo
  }, 90);
});
// Si el panel de edición cambia de día, el día abierto lo sigue
addEventListener("ari:item-open", (e) => {
  if (e.detail.path !== "dias" || day.hidden || busy || closing) return;
  const n = e.detail.index + 1;
  if (n !== current) go(n - current);
});

// Modo edición: los textos de la intro se editan arriba como tarjetas (la intro de verdad sale sola al entrar) y todas las ventanas están abiertas.
function introPreview() {
  const ed = (node, path) => ((node.dataset.ed = path), node);
  const box = el("div", "intro-edit");
  box.append(
    el("p", "intro-edit__tag", "La intro · así se edita (sale sola al entrar: el buzón, el sobre y la carta)"),
    ed(el("p", "intro-edit__psst", C.intro.psst), "intro.psst"),
    ed(el("p", "intro-edit__to", C.intro.sobre), "intro.sobre"),
    ed(el("p", "intro-edit__small", C.intro.sobreHint), "intro.sobreHint"),
    ed(el("p", "intro-edit__small", C.intro.cartaHint), "intro.cartaHint"),
    ed(el("p", "intro-edit__small", C.intro.fecha), "intro.fecha"),
    ed(el("p", "intro-edit__letter", C.intro.carta), "intro.carta"),
    ed(el("p", "cta intro-edit__cta", C.intro.boton), "intro.boton"),
    el("p", "intro-edit__tag", "Las ventanas: toca ✎ en cada una (o ábrela y toca “Editar recompensa”) para cambiar su cupón, nota, foto o canción")
  );
  page.prepend(box);
}

if (EDITING) {
  // Al editar, el botón de la ventana abierta lleva directo al panel de ese día
  const edit = el("button", "day__edit", "✎ Editar recompensa");
  edit.type = "button";
  edit.addEventListener("click", () => dispatchEvent(new CustomEvent("ari:edit-item", { detail: { path: "dias", index: current - 1 } })));
  day.append(edit);
}

/* ---------- Arranque ---------- */

const townImages = () => $$("img", $("#town"));
if (EDITING) introPreview();
$("#head-links").hidden = EDITING || MODO !== "una"; // "Releer la carta" solo hace falta si la intro no sale sola cada vez
if (SALE_SOLA) {
  // Entró a la tarjeta: arranca la intro, sin botón de por medio (también en el modo edición, para verla como la ve ella).
  intro.hidden = false;
  lockIntro(true);
  aimMail();
  await settle($$("img", intro), 1500);
  aimMail();
  intro.classList.add("is-ready"); // ya hay textos e imágenes: sale la burbuja
} else if (EDITING) {
  intro.hidden = true;
  lockIntro(false);
} else {
  // Recargó o volvió atrás: directo al calendario (cuando ya cargó la calle, para que no aparezca a pedazos).
  intro.hidden = true;
  await settle(townImages());
  lockIntro(false);
  headerIn();
  calendarShown();
}
markRendered("adviento");
