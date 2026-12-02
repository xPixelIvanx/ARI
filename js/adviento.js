import DEFAULTS from "./adviento-contenido.js";
import { applyStatic, editMode, loadContent, markRendered, resolveMedia } from "./content.js";
import { createMusic } from "./navidad-musica.js";
import { createSnow } from "./nieve.js";

// Lo publicado manda; lo que falte sale de adviento-contenido.js (siempre 24 días).
const loaded = await loadContent(DEFAULTS, "adviento");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const C = Object.fromEntries(Object.entries({ ...DEFAULTS, ...loaded }).map(([k, v]) => [k, isObj(DEFAULTS[k]) && isObj(v) ? { ...DEFAULTS[k], ...v } : v]));
C.dias = Array.from({ length: 24 }, (_, i) => ({ ...DEFAULTS.dias[i], ...(Array.isArray(C.dias) ? C.dias[i] || {} : {}) }));
const EDITING = editMode(); // modo edición de la cuenta admin (js/edit.js): todo se ve abierto

const $ = (sel, root = document) => root.querySelector(sel);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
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

const page = $("#page");
const intro = $("#intro");
const bar = $("#bar");
const UI = C.ui;
const YEAR = Number(C.anio) || new Date().getFullYear();

let musicUrl = "";
resolveMedia(C.musica).then((url) => (musicUrl = url || ""));
const music = createMusic($("#music"), () => musicUrl);
const snow = createSnow($("#snow"), { density: 0.6, reduceMotion });
snow.start();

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

/* ---------- Ventanas abiertas (este dispositivo + su cuenta) ---------- */

const OPEN_KEY = `ari-adviento-${YEAR}`;
const opened = new Set();
try {
  JSON.parse(ls.get(OPEN_KEY) || "[]").forEach((n) => opened.add(Number(n)));
} catch {}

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

const saveLocal = () => ls.set(OPEN_KEY, JSON.stringify([...opened]));

function markOpened(n) {
  if (EDITING || opened.has(n)) return;
  opened.add(n);
  saveLocal();
  action("adviento_dia");
  whenRole()
    .then(({ fb, user }) => fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { adviento: { [YEAR]: { [n]: fb.serverTimestamp() } } }, { merge: true }))
    .catch(() => {});
}

/* ---------- Cielo ---------- */

const SKY_KEY = "ari-adviento-cielo";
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
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", { amanecer: "#F3D6DE", dia: "#CFE3F5", atardecer: "#E2BCD6", noche: "#0F1533" }[k]);
}
skySelect.value = ["ahora", "amanecer", "dia", "atardecer", "noche"].includes(ls.get(SKY_KEY)) ? ls.get(SKY_KEY) : "ahora";
setSky(skySelect.value);
skySelect.addEventListener("change", () => {
  ls.set(SKY_KEY, skySelect.value);
  setSky(skySelect.value);
});
setInterval(() => skySelect.value === "ahora" && setSky("ahora"), 5 * 60000);

/* ---------- El edificio ---------- */

// Snow along a line: little bumps from x0 to x1 resting on y.
function bumps(x0, x1, y, step = 8, hgt = 6) {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x1 - 0.1; x += step) {
    const e = Math.min(step, x1 - x);
    d += ` q${e / 2} ${-hgt} ${e} 0`;
  }
  return `${d} L${x1} ${y + 4} L${x0} ${y + 4} Z`;
}
const star = (cx, cy, R, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r : R;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
const bow = (x, y, s = 1) =>
  `<g class="r-bow" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-8-7-11 2-2 2ZM0 0C8-7 11 2 2 2ZM-1 1-5 9-2 8ZM1 1 5 9 2 8Z"/><circle r="1.8"/></g>`;

function roofSvg() {
  const tower = (cx) => `
    <rect class="r-stone" x="${cx - 24}" y="76" width="48" height="108"/>
    <rect class="r-trim" x="${cx - 28}" y="70" width="56" height="8" rx="2"/>
    <path d="M${cx - 26} 72C${cx - 26} 32 ${cx + 26} 32 ${cx + 26} 72Z" fill="url(#ad-slate)"/>
    <path class="r-rib" d="M${cx} 40V72M${cx - 13} 46Q${cx - 15} 60 ${cx - 14} 72M${cx + 13} 46Q${cx + 15} 60 ${cx + 14} 72"/>
    <path class="r-snow" d="M${cx - 23} 56C${cx - 15} 36 ${cx + 15} 36 ${cx + 23} 56q-6 6-11.5 1q-6 6-11.5 0q-6 6-11.5 0q-5.5 6-11.5-1Z"/>
    <path class="r-gold-line" d="M${cx} 40V25"/><circle class="r-gold" cx="${cx}" cy="22" r="3"/>
    <circle class="r-light" cx="${cx}" cy="98" r="6"/><circle class="r-frame" cx="${cx}" cy="98" r="6"/>
    <path class="r-light" d="M${cx - 9} 156V132a9 9 0 0 1 18 0V156Z"/>
    <path class="r-frame" d="M${cx - 9} 156V132a9 9 0 0 1 18 0V156ZM${cx} 123V156M${cx - 9} 142H${cx + 9}"/>
    <rect class="r-trim" x="${cx - 13}" y="156" width="26" height="4" rx="1"/>
    <path class="r-snow" d="${bumps(cx - 28, cx + 28, 70, 7, 6)}"/>`;
  const dormer = (cx) => `
    <rect class="r-stone" x="${cx - 15}" y="122" width="30" height="62"/>
    <path class="r-stone" d="M${cx - 18} 125Q${cx} 99 ${cx + 18} 125Z"/>
    <path class="r-snow" d="M${cx - 20} 124Q${cx} 93 ${cx + 20} 124Q${cx} 107 ${cx - 20} 124Z"/>
    <path class="r-light" d="M${cx - 8} 166V140a8 8 0 0 1 16 0V166Z"/>
    <path class="r-frame" d="M${cx - 8} 166V140a8 8 0 0 1 16 0V166ZM${cx} 132V166M${cx - 8} 150H${cx + 8}"/>`;
  const dentils = Array.from({ length: 40 }, (_, i) => `M${i * 10 + 3} 194h5v4h-5z`).join("");
  let swag = "M0 199";
  const lights = [];
  const bows = [];
  for (let x = 0; x < 400; x += 50) {
    swag += ` Q${x + 25} 215 ${x + 50} 199`;
    [0.25, 0.5, 0.75].forEach((t) => {
      const px = x + 50 * t;
      const py = (1 - t) ** 2 * 199 + 2 * (1 - t) * t * 215 + t * t * 199;
      lights.push(`<circle class="r-bulb" cx="${px}" cy="${(py + 1.5).toFixed(1)}" r="2"/>`);
    });
  }
  for (let x = 0; x <= 400; x += 50) bows.push(bow(x, 198));

  return `<svg viewBox="0 0 400 214" aria-hidden="true">
  <defs>
    <linearGradient id="ad-slate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="r-slate1"/><stop offset="1" class="r-slate2"/></linearGradient>
    <filter id="ad-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g class="r-stone"><rect x="92" y="80" width="14" height="36"/><rect x="296" y="76" width="14" height="40"/></g>
  <g class="r-snow"><rect x="89" y="74" width="20" height="8" rx="4"/><rect x="293" y="70" width="20" height="8" rx="4"/></g>
  <path d="M14 184L32 108H368L386 184Z" fill="url(#ad-slate)"/>
  <path class="r-rib" d="M27 130H373M22 152H378M18 172H382"/>
  <path class="r-snow" d="${bumps(30, 370, 109, 9, 7)}"/>
  ${dormer(114)}${dormer(286)}
  ${tower(52)}${tower(348)}
  <path class="r-stone" d="M146 184V96Q146 80 162 74L200 48L238 74Q254 80 254 96V184Z"/>
  <path class="r-trim-line" d="M152 98Q152 84 166 79L200 56L234 79Q248 84 248 98"/>
  <path class="r-snow" d="M156 78L200 46L244 78L238 82L200 55L162 82Z"/>
  <circle class="r-trim" cx="200" cy="106" r="21"/>
  <circle class="r-light" cx="200" cy="106" r="16"/>
  <path class="r-frame" d="M200 90V122M184 106H216"/>
  <rect class="r-trim" x="158" y="138" width="84" height="6" rx="2"/>
  <path class="r-snow" d="${bumps(158, 242, 138, 7, 5)}"/>
  <path class="r-light" d="M170 178V162a7 7 0 0 1 14 0V178ZM216 178V162a7 7 0 0 1 14 0V178Z"/>
  <path class="r-frame" d="M170 178V162a7 7 0 0 1 14 0V178ZM216 178V162a7 7 0 0 1 14 0V178Z"/>
  <circle class="r-wreath" cx="200" cy="162" r="7"/>${bow(200, 168, 0.8)}
  <polygon class="r-star" points="${star(200, 33, 10, 4.2)}"/>
  <rect class="r-trim" x="0" y="182" width="400" height="12" rx="2"/>
  <path class="r-dentil" d="${dentils}"/>
  <path class="r-snow" d="${bumps(0, 400, 183, 10, 7)}"/>
  <path class="r-garland" d="${swag}"/>
  <path class="r-garland2" d="${swag}"/>
  ${lights.join("")}${bows.join("")}
</svg>`;
}
$("#roof").innerHTML = roofSvg();

// Calle: árbol, faroles y casitas (las casitas solo en pantallas anchas).
const TREE = `<svg class="st-tree" viewBox="0 0 120 200"><path class="st-trunk" d="M54 176h12v20H54z"/>
  <path class="st-pine" d="M60 70 106 180Q60 192 14 180ZM60 40 94 120Q60 130 26 120ZM60 14 82 72Q60 80 38 72Z"/>
  <path class="st-snow" d="M60 14 70 40Q60 44 50 40ZM60 40 76 78Q66 72 60 78Q54 72 44 78ZM60 70 84 124Q72 116 60 124Q48 116 36 124Z"/>
  ${[[44, 100], [74, 92], [56, 128], [86, 150], [34, 156], [62, 160], [52, 62], [70, 58]].map(([x, y], i) => `<circle class="st-bulb" cx="${x}" cy="${y}" r="3" style="--d:${(i * 0.37) % 2}s"/>`).join("")}
  <polygon class="st-star" points="${star(60, 12, 8, 3.4)}"/></svg>`;
const LAMP = `<svg class="st-lamp" viewBox="0 0 30 150"><circle class="st-glow" cx="15" cy="24" r="16"/><path class="st-post" d="M13 40h4v104h-4zM9 140h12v6H9zM8 38h14l-2-4H10z"/><path class="st-lantern" d="M9 16h12l2 18H7z"/><path class="st-post" d="M7 14h16l-3-5H10zM14 4h2v5h-2z"/><circle class="st-wreath" cx="15" cy="58" r="5"/></svg>`;
const HOUSE = (body, roofc) => `<svg class="st-house" viewBox="0 0 160 150"><rect x="20" y="62" width="120" height="86" fill="${body}"/>
  <path d="M10 66 80 14 150 66Z" fill="${roofc}"/><path class="st-snow" d="M8 66 80 10 152 66 142 70 80 22 18 70Z"/>
  <rect x="104" y="20" width="14" height="28" class="st-chim"/><rect x="101" y="16" width="20" height="7" rx="3" class="st-snow"/>
  <rect class="st-light" x="36" y="80" width="24" height="26"/><rect class="st-light" x="100" y="80" width="24" height="26"/>
  <path class="st-frame" d="M36 80h24v26H36zM48 80v26M36 93h24M100 80h24v26h-24zM112 80v26M100 93h24"/>
  <path class="st-door" d="M68 148v-30a12 12 0 0 1 24 0v30z"/><circle class="st-wreath" cx="80" cy="122" r="5"/>
  <circle class="st-light" cx="80" cy="44" r="7"/></svg>`;
$("#street").innerHTML = `
  <div class="st-houses st-houses--l">${HOUSE("#E8D9C4", "#7D6B8F")}${HOUSE("#C9DCC8", "#6E7C95")}</div>
  <div class="st-houses st-houses--r">${HOUSE("#F2C9CF", "#6E7C95")}${HOUSE("#E8D9C4", "#8A6A7C")}</div>
  <div class="st-deco st-deco--l">${TREE}${LAMP}</div>
  <div class="st-deco st-deco--r">${LAMP}</div>
  <div class="st-ground"></div>`;

/* ---------- Las 24 ventanas ---------- */

// Orden en el edificio (revueltas, como un calendario de adviento de verdad). En el HTML van del 1 al 24
// (así el modo edición las numera bien) y el CSS las acomoda con `order`.
const LAYOUT = [15, 5, 23, 3, 1, 10, 9, 11, 7, 2, 13, 14, 22, 19, 21, 12, 4, 18, 6, 8, 17, 24, 20, 16];
const ICON_VALE =
  '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M1 3h22v3a2 2 0 0 0 0 4v3H1v-3a2 2 0 0 0 0-4z" fill="#F7B6C6" stroke="#C8323E"/><path d="M8 3v10" stroke="#C8323E" stroke-dasharray="1.5 1.5"/></svg>';
const ICON_NOTA =
  '<svg viewBox="0 0 24 16" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2" fill="#FFF8F0" stroke="#C8323E"/><path d="M1.5 2 12 9l10.5-7" fill="none" stroke="#C8323E"/><path d="M12 13.4l-2.3-2.1a1.3 1.3 0 0 1 2.3-1.5 1.3 1.3 0 0 1 2.3 1.5z" fill="#C8323E"/></svg>';

const facade = $("#facade");
const wins = C.dias.map((d, i) => {
  const n = i + 1;
  const li = el("li", "win");
  li.dataset.edItem = "";
  li.dataset.day = n;
  li.style.order = String(LAYOUT.indexOf(n));
  const btn = el("button", "win__btn");
  btn.type = "button";
  const frame = el("span", "win__frame");
  const inside = el("span", "win__in");
  inside.innerHTML = d.vale ? ICON_VALE : ICON_NOTA;
  frame.append(inside, el("span", "win__sh win__sh--l"), el("span", "win__sh win__sh--r"), el("span", "win__num", String(n)));
  btn.append(frame, el("span", "win__box"));
  btn.addEventListener("click", () => openDay(n, btn));
  li.append(btn);
  facade.append(li);
  return { li, btn, n };
});

function paintWindows() {
  const today = todayNumber();
  wins.forEach(({ li, btn, n }) => {
    const open = EDITING || opened.has(n);
    const can = unlocked(n);
    li.classList.toggle("is-open", open);
    li.classList.toggle("is-locked", !can);
    li.classList.toggle("is-today", n === today && !open);
    btn.setAttribute("aria-label", `${n} de diciembre${open ? " (abierta)" : can ? (n === today ? " (¡hoy!)" : "") : " (todavía cerrada)"}`);
  });
  // Canción del día (la de hoy o, después del 24, la del 24)
  const d = C.dias[Math.min(today, 24) - 1];
  $("#song-name").textContent = d?.cancion || "";
  $("#song").hidden = !d?.cancion;
}
paintWindows();
setInterval(paintWindows, 60000); // a medianoche se abre la siguiente sin recargar

/* ---------- Intro: buzón → sobre → carta ---------- */

const INTRO_KEY = `ari-adviento-carta-${YEAR}`;
$("#psst").textContent = C.intro.psst;
$("#envelope-to").textContent = C.intro.sobre;
$("#envelope-hint").textContent = C.intro.sobreHint;
$("#letter-date").textContent = C.intro.fecha;
$("#letter-text").textContent = C.intro.carta;
$("#open-cal-text").textContent = C.intro.boton;
$("#mailbox").innerHTML = `<svg viewBox="0 0 240 240" aria-hidden="true">
  <ellipse class="mb-ground" cx="110" cy="226" rx="104" ry="12"/>
  <rect class="mb-post" x="94" y="118" width="16" height="108" rx="2"/><rect class="mb-post2" x="104" y="118" width="6" height="108"/>
  <path class="mb-body" d="M46 122V92Q46 66 76 66H140Q154 66 154 80V122Z"/>
  <path class="mb-front" d="M46 122V92Q46 66 70 66Q60 72 60 94V122Z"/>
  <g class="mb-letter"><rect x="22" y="78" width="40" height="26" rx="2" transform="rotate(-16 42 91)"/><path d="M24 81 42 93 60 79" transform="rotate(-16 42 91)" fill="none"/></g>
  <path class="mb-snow" d="M50 74Q56 58 78 58H140Q156 58 157 74Q146 68 134 73Q120 66 106 73Q92 66 78 73Q64 67 50 74Z"/>
  <ellipse class="mb-holly" cx="92" cy="58" rx="9" ry="4" transform="rotate(-25 92 58)"/><ellipse class="mb-holly" cx="110" cy="58" rx="9" ry="4" transform="rotate(25 110 58)"/>
  <circle class="mb-berry" cx="100" cy="56" r="3"/><circle class="mb-berry" cx="105" cy="53" r="3"/><circle class="mb-berry" cx="96" cy="52" r="3"/>
  <rect class="mb-flag" x="150" y="62" width="4" height="44"/><path class="mb-flag" d="M154 62h22v14h-22z"/>
  ${bow(102, 132, 1.6)}
  <circle class="mb-glow" cx="212" cy="88" r="22"/>
  <path class="mb-lamp" d="M210 104h4v118h-4zM205 218h14v6h-14zM204 102h16l-2-4h-12z"/><path class="mb-lantern" d="M205 76h14l3 22h-20z"/><path class="mb-lamp" d="M203 74h18l-4-6h-10zM211 62h2v6h-2z"/>
</svg>`;

function lockIntro(lock) {
  document.body.classList.toggle("is-locked", lock);
  page.inert = lock;
  bar.hidden = lock;
}

$("#mailbox").addEventListener("click", () => {
  music.start();
  music.bells(6);
  intro.dataset.step = "sobre";
  setTimeout(() => $("#envelope").focus({ preventScroll: true }), 600);
});
$("#envelope").addEventListener("click", () => {
  if (intro.dataset.step !== "sobre") return;
  music.start();
  music.gift();
  intro.dataset.step = "carta";
  setTimeout(() => {
    intro.dataset.step = "leer";
    $("#open-cal").hidden = false;
    $("#open-cal").focus({ preventScroll: true });
  }, reduceMotion ? 100 : 1300);
});
$("#open-cal").addEventListener("click", () => {
  ls.set(INTRO_KEY, "1");
  action("adviento_carta");
  intro.classList.add("is-out");
  lockIntro(false);
  scrollTo(0, 0);
  setTimeout(() => (intro.hidden = true), reduceMotion ? 0 : 1100);
});
$("#reread").addEventListener("click", () => {
  intro.hidden = false;
  intro.classList.remove("is-out");
  intro.dataset.step = "sobre";
  $("#open-cal").hidden = true;
  lockIntro(true);
});

/* ---------- Un día ---------- */

const day = $("#day");
const stage = $("#day-stage");
const dayHint = $("#day-hint");
let current = 0;
let opener = null;

const dayName = (n) => `${n} de diciembre`;

// En las ventanas que todavía no tocan no se pone nada adentro (ni escondido): sin spoilers.
function bigWindow(n, { empty = false } = {}) {
  const w = el("button", "bigwin");
  w.type = "button";
  const frame = el("span", "bigwin__frame");
  const inside = el("span", "bigwin__in");
  const d = C.dias[n - 1];
  const peek = el("span", d.vale ? "peek peek--vale" : "peek peek--nota");
  peek.append(el("span", "", d.vale || "una notita para ti"));
  if (!empty) inside.append(peek);
  frame.append(inside, el("span", "bigwin__sh bigwin__sh--l"), el("span", "bigwin__sh bigwin__sh--r"));
  w.append(el("span", "bigwin__snow"), frame, el("span", "bigwin__box"));
  return w;
}

function cardFor(n) {
  const d = C.dias[n - 1];
  const wrap = el("div", "daycard");
  if (d.vale) {
    const c = el("div", "coupon");
    const main = el("div", "coupon__main");
    main.append(el("p", "coupon__kicker", UI.vale), el("p", "coupon__title", d.vale));
    if (d.mensaje) main.append(el("p", "coupon__note", d.mensaje));
    main.append(el("p", "coupon__from", `de ${C.firma}`));
    c.append(el("span", "coupon__side coupon__side--l", `No. ${String(n).padStart(2, "0")}`), main, el("span", "coupon__side coupon__side--r", "Vale ♥"));
    wrap.append(c);
  } else {
    const c = el("div", "note");
    if (d.foto) {
      const img = el("img", "note__photo");
      img.alt = "";
      resolveMedia(d.foto).then((u) => (u ? (img.src = u) : img.remove()));
      c.append(img);
    }
    c.append(el("p", "note__text", d.mensaje), el("p", "note__from", `— ${C.firma}`));
    wrap.append(c);
  }
  if (d.enlace) {
    const a = el("a", "daycard__link", `${d.boton || "Abrir"} →`);
    a.href = d.enlace;
    wrap.append(a);
  }
  return wrap;
}

function showCard(n, { animate = true } = {}) {
  stage.replaceChildren(cardFor(n));
  stage.classList.toggle("is-instant", !animate || reduceMotion);
  dayHint.textContent = "";
  markOpened(n);
}

function render(n, { fresh = false } = {}) {
  current = n;
  const d = C.dias[n - 1];
  $("#day-date").textContent = dayName(n);
  $("#day-song").textContent = unlocked(n) && d.cancion ? `♫ ${d.cancion}` : "";
  $("#day-prev").disabled = n <= 1;
  $("#day-next").disabled = n >= 24;
  stage.classList.remove("is-instant");

  if (!unlocked(n)) {
    const w = bigWindow(n, { empty: true });
    w.classList.add("is-locked");
    w.disabled = true;
    const left = daysUntil(n);
    stage.replaceChildren(w, el("p", "day__locked", `${UI.cerrada} ${dayName(n)}. Faltan ${left} ${left === 1 ? "día" : "días"}.`));
    dayHint.textContent = "";
    return;
  }
  if (opened.has(n) && !fresh) return showCard(n, { animate: false });

  // Primera vez: la ventana se abre sola y adentro se asoma lo que hay; se toca para verlo.
  const w = bigWindow(n);
  stage.replaceChildren(w);
  dayHint.textContent = UI.tocar;
  setTimeout(() => {
    w.classList.add("is-open");
    music.ornament(n % 5);
  }, reduceMotion ? 0 : 450);
  w.addEventListener("click", () => {
    music.gift();
    showCard(n);
  });
}

function openDay(n, from) {
  opener = from || null;
  music.start();
  if (!unlocked(n)) {
    action("adviento_cerrada");
    from?.closest(".win")?.classList.remove("is-wiggle");
    void from?.offsetWidth;
    from?.closest(".win")?.classList.add("is-wiggle");
  }
  day.hidden = false;
  document.body.classList.add("is-day");
  render(n, { fresh: !opened.has(n) });
  $("#day-close").focus({ preventScroll: true });
}

function closeDay() {
  day.hidden = true;
  document.body.classList.remove("is-day");
  paintWindows();
  opener?.focus({ preventScroll: true });
}
const go = (delta) => {
  const n = Math.min(24, Math.max(1, current + delta));
  if (n !== current) render(n, { fresh: !opened.has(n) });
};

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
day.addEventListener("click", (e) => {
  if (swiped) return e.stopPropagation();
  if (e.target === day) closeDay(); // tocar fuera de la tarjeta cierra
}, true);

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
} else {
  lockIntro(true);
}
markRendered("adviento");
