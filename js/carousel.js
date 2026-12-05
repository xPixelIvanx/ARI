import { applyStatic, fetchPublished, loadContent, markRendered } from "./content.js";
import { montarCofre, slideZona, zonasVisibles } from "./cofre-ui.js";

// Textos y fecha editables por la cuenta admin (modo edición); si no hay nada publicado se usa lo escrito aquí.
const CONTENT = await loadContent(
  {
    propuesta: "2026-10-23T11:00:00",
    wrapped: "2027-01-01T00:00:00",
    navidad: "2026-12-24T00:00:00",
    navidadVisible: "2026-12-01T00:00:00",
    viajeVisible: "2026-12-01T00:00:00",
    // Códigos secretos de 6 números (modo edición > Ajustes > Códigos secretos): cada uno da cupón, nota y/o foto y puede abrir una zona secreta
    codigos: [],
    cofre: { firma: "Iván" },
  },
  "index"
);
applyStatic(CONTENT);

// Fecha de la propuesta: viernes 23 de octubre de 2026, 11:00 am (hora local del dispositivo).
const PROPUESTA = new Date(CONTENT.propuesta);

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const scene = document.getElementById("scene");
const ring = document.getElementById("ring");

// Wrapped: la tarjeta aparece una semana antes de la fecha y se abre en año nuevo (fecha editable en el modo edición > Ajustes).
// El admin la ve siempre (js/session.js deja la marca "ari-admin" en este dispositivo).
const WRAPPED = new Date(CONTENT.wrapped);
const WRAPPED_VISIBLE_FROM = WRAPPED.getTime() - 7 * 86400000;
let isAdminHint = false;
try {
  isAdminHint = localStorage.getItem("ari-admin") === "1";
} catch {}
if (!isAdminHint && Date.now() < WRAPPED_VISIBLE_FROM) document.querySelector(".card--wrapped")?.closest(".slide")?.remove();

// Navidad: la tarjeta aparece desde "navidadVisible" (con su cuenta regresiva) y se abre en "navidad".
// Las dos fechas se cambian en el modo edición > Ajustes. El admin la ve siempre.
const NAVIDAD = new Date(CONTENT.navidad);
const NAVIDAD_VISIBLE_FROM = new Date(CONTENT.navidadVisible).getTime() || 0;
if (!isAdminHint && Date.now() < NAVIDAD_VISIBLE_FROM) document.querySelector(".card--xmas")?.closest(".slide")?.remove();

// Algo viene en camino (viaje.html): la tarjeta del buzón se ve desde "viajeVisible"; el admin la ve siempre.
if (!isAdminHint && Date.now() < (new Date(CONTENT.viajeVisible).getTime() || 0)) document.querySelector(".card--lamb")?.closest(".slide")?.remove();

// Zonas secretas: una tarjeta más por cada código que las abre (el admin las ve todas, con candado si ella aún no las abre)
zonasVisibles(CONTENT, isAdminHint).forEach((z) => ring.append(slideZona(z)));
montarCofre(CONTENT);

// ---------- Anillo: los folletos + sus clones ----------
const originals = [...ring.children];
const CARDS = originals.length; // folletos reales
const COPIES = 2; // cada folleto real tiene un clon: 5 reales + 5 clones = 10 posiciones en el círculo

for (let c = 1; c < COPIES; c++) {
  originals.forEach((orig) => {
    const clone = orig.cloneNode(true);
    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id")); // sin ids repetidos
    ring.append(clone);
  });
}

const slots = [...ring.children];
const N = slots.length;
const STEP = 360 / N; // grados entre folletos
const mod = (i, m = N) => ((i % m) + m) % m;

slots.forEach((slot, i) => slot.setAttribute("aria-label", `${(i % CARDS) + 1} de ${CARDS}`));

// ---------- Geometría ----------
let radius = 0;

// Alto de las tarjetas: el del CSS, o más si el contenido de alguna lo necesita
// (texto que se parte en más líneas por una pantalla angosta o por el zoom). Así nada se recorta.
function fitHeight() {
  scene.style.removeProperty("--h");
  const base = ring.offsetHeight;
  let need = 0;
  slots.forEach((slot) => {
    const card = slot.firstElementChild;
    card.style.height = "auto"; // altura natural del contenido
    need = Math.max(need, card.offsetHeight);
    card.style.height = "";
  });
  if (need > base) scene.style.setProperty("--h", `${Math.ceil(need)}px`);
}

function measure() {
  fitHeight();
  const w = ring.offsetWidth; // ancho de layout (no lo afecta la perspectiva)
  // Radio para que N tarjetas de ancho w formen un polígono, con un pequeño espacio.
  radius = (w / 2 / Math.tan(Math.PI / N)) * 1.12;
  slots.forEach((slot, i) => {
    slot.style.transform = `rotateY(${i * STEP}deg) translateZ(${radius}px)`;
  });
  render();
}

// ---------- Estado y animación ----------
let pos = 0; // posición actual (en folletos, continua)
let target = 0; // hacia dónde gira
let active = -1;
let raf = 0;
let last = 0;

function render() {
  ring.style.transform = `translateZ(${-radius}px) rotateY(${-pos * STEP}deg)`;
  slots.forEach((slot, i) => {
    // Distancia (en folletos) al que está al frente: los de los lados se oscurecen.
    const d = Math.abs(mod(i - pos + N / 2, N) - N / 2);
    const k = Math.min(d, 1);
    slot.style.opacity = String(1 - 0.2 * k);
    slot.style.filter = k > 0.001 ? `brightness(${1 - 0.55 * k})` : "";
  });
}

function updateActive() {
  const front = mod(Math.round(target));
  if (front === active) return;
  active = front;
  scene.dataset.front = String(front % CARDS);
  scene.dataset.frontName = originals[front % CARDS].dataset.stat || ""; // lo lee session.js para las estadísticas
  slots.forEach((slot, i) => slot.toggleAttribute("inert", i !== front));
}

function frame(now) {
  const dt = Math.min(now - last, 50);
  last = now;
  const k = reduceMotion ? 1 : 1 - Math.exp(-dt / 95); // suavizado independiente de los fps
  pos += (target - pos) * k;
  if (Math.abs(target - pos) < 0.0005) {
    pos = target;
    raf = 0;
    render();
    return;
  }
  render();
  raf = requestAnimationFrame(frame);
}

function kick() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function go(delta) {
  target = Math.round(target) + delta;
  updateActive();
  kick();
}

addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") go(-1);
  if (e.key === "ArrowRight") go(1);
});

// ---------- Girar arrastrando (con inercia) ----------
const DRAG_START = 6; // px antes de que cuente como arrastre (con el dedo, un poco más: un toque siempre tiembla)
const TOUCH_START = 12;
const RAD = 180 / Math.PI;
let drag = null;
let suppressClick = false;

// Safari (Mac, iPhone, iPad) a veces no sabe qué hay bajo el dedo o el mouse en una tarjeta 3D quieta: el clic "cae" en el
// carrusel (sale la manita de arrastrar) y el botón nunca se entera; con el carrusel girando sí funcionaba.
// Por eso un toque sin arrastre se resuelve aquí, con la posición en pantalla de los botones de la tarjeta del frente.
let tapClick = 0; // cuándo se activó un botón a mano (para no activarlo dos veces si el navegador también manda su clic)
const frontSlot = () => slots[mod(Math.round(target))];
const inRect = (r, x, y, m = 0) => x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
function tapTarget(x, y) {
  if (document.documentElement.classList.contains("ed-on")) return null; // modo edición: los textos se editan al tocarlos
  const front = frontSlot();
  if (!front || !inRect(front.getBoundingClientRect(), x, y)) return null;
  let best = null;
  let area = Infinity;
  front.querySelectorAll("a[href], button, [role='button']").forEach((el) => {
    if (el.disabled || el.closest("[hidden]") || !el.getClientRects().length || getComputedStyle(el).visibility === "hidden") return;
    const r = el.getBoundingClientRect();
    if (inRect(r, x, y, 6) && r.width * r.height < area) (best = el), (area = r.width * r.height);
  });
  return best;
}

// Se escucha en toda la página: si Safari manda el toque al fondo en vez de a la tarjeta, igual se reconoce
addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const t = e.target;
  const fellThrough = t === document.body || t === document.documentElement || t?.classList?.contains("hub");
  if (!scene.contains(t) && !(fellThrough && inRect(scene.getBoundingClientRect(), e.clientX, e.clientY))) return;
  drag = { x: e.clientX, startPos: pos, moved: false, min: e.pointerType === "mouse" ? DRAG_START : TOUCH_START, samples: [{ t: performance.now(), x: e.clientX }] };
});

addEventListener("pointermove", (e) => {
  // Con mouse, sobre un botón de la tarjeta del frente sale la manita de clic (no la de arrastrar)
  if (!drag && e.pointerType === "mouse") scene.style.cursor = tapTarget(e.clientX, e.clientY) ? "pointer" : "";
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) > drag.min) drag.moved = true;
  if (!drag.moved) return;

  // En un cilindro, un desplazamiento dx equivale a dx / radio radianes.
  pos = target = drag.startPos - (dx / radius) * RAD / STEP;
  const now = performance.now();
  drag.samples.push({ t: now, x: e.clientX });
  while (drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
  render();
  updateActive();
});

function endDrag(e) {
  if (!drag) return;
  const { moved, samples } = drag;
  drag = null;
  if (!moved) {
    // Un toque: se activa el botón o enlace de la tarjeta del frente que quedó bajo el dedo
    const el = e?.type === "pointerup" && tapTarget(e.clientX, e.clientY);
    if (el) {
      tapClick = performance.now();
      el.click();
    }
    return;
  }

  suppressClick = true; // evita que soltar encima de un botón lo active
  setTimeout(() => (suppressClick = false), 0);

  // Inercia: se proyecta la velocidad del dedo y se acomoda al folleto más cercano.
  const a = samples[0];
  const b = samples[samples.length - 1];
  const stopped = performance.now() - b.t > 80; // si el dedo se detuvo antes de soltar, no hay empuje
  const v = !stopped && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0; // px/ms
  const throwSlots = Math.max(-1.2, Math.min(1.2, -((v * 180) / radius) * RAD / STEP));
  target = Math.round(pos + throwSlots);
  updateActive();
  kick();
}
addEventListener("pointerup", endDrag);
addEventListener("pointercancel", endDrag);
addEventListener("click", (e) => {
  if (suppressClick && scene.contains(e.target)) e.preventDefault();
  // El navegador también mandó su clic después del que ya se activó a mano: se ignora (si no, se abriría dos veces)
  if (e.isTrusted && performance.now() - tapClick < 700) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

// ---------- Cuenta regresiva (en todas las copias) ----------
const pad = (v) => String(v).padStart(2, "0");
const setAll = (key, text) =>
  document.querySelectorAll(`[data-t="${key}"]`).forEach((el) => (el.textContent = text));
let timerId = null;
let ready = false; // el carrusel ya se midió

function tick() {
  const ms = PROPUESTA - Date.now();
  if (ms <= 0) {
    ["days", "hours", "mins", "secs"].forEach((k) => setAll(k, "00"));
    // La tarjeta pasa a verse como la del regalo: logo, título, texto y "Abrir"
    document.querySelectorAll('[data-t="count"]').forEach((el) => (el.hidden = true));
    document.querySelectorAll('[data-t="ready"]').forEach((el) => {
      el.hidden = false;
      el.closest(".card")?.classList.add("is-ready");
    });
    clearInterval(timerId);
    if (ready) measure(); // el botón nuevo cambia el alto de la tarjeta
    return;
  }
  const total = Math.floor(ms / 1000);
  setAll("days", Math.floor(total / 86400));
  setAll("hours", pad(Math.floor((total % 86400) / 3600)));
  setAll("mins", pad(Math.floor((total % 3600) / 60)));
  setAll("secs", pad(total % 60));
}

tick();
timerId = setInterval(tick, 1000);

function wrappedTick() {
  const ms = WRAPPED - Date.now();
  if (ms <= 0) {
    document.querySelectorAll('[data-t="wlink"]').forEach((el) => (el.hidden = false));
    document.querySelectorAll(".wrapped__count").forEach((el) => (el.hidden = true));
    clearInterval(wrappedId);
    if (ready) measure();
    return;
  }
  setAll("wdays", Math.ceil(ms / 86400000));
}
const wrappedId = setInterval(wrappedTick, 60000);
wrappedTick();

// Navidad: el botón abre el calendario de adviento desde que se ve la tarjeta; al llegar Nochebuena se quita la cuenta regresiva.
function navidadTick() {
  const ms = NAVIDAD - Date.now();
  if (Number.isNaN(ms)) return; // fecha vacía o mal escrita: se queda en "--"
  if (ms <= 0) {
    document.querySelectorAll('[data-t="xcount"]').forEach((el) => (el.hidden = true));
    document.querySelectorAll(".card--xmas").forEach((el) => el.classList.add("is-ready"));
    clearInterval(navidadId);
    if (ready) measure();
    return;
  }
  const total = Math.floor(ms / 1000);
  setAll("xdays", Math.floor(total / 86400));
  setAll("xhours", pad(Math.floor((total % 86400) / 3600)));
  setAll("xmins", pad(Math.floor((total % 3600) / 60)));
  setAll("xsecs", pad(total % 60));
}
const navidadId = setInterval(navidadTick, 1000);
navidadTick();

// Cuando el admin libera la página del viaje, la tarjeta pasa de "Tienes correo" a "Ya llegó".
fetchPublished(5000, "viaje-estado")
  .then((e) => {
    if (!e?.revelado) return;
    document.querySelectorAll('[data-t="vsoon"]').forEach((el) => (el.hidden = true));
    document.querySelectorAll('[data-t="vready"]').forEach((el) => (el.hidden = false));
    document.querySelectorAll(".card--lamb").forEach((el) => el.classList.add("is-ready"));
    if (ready) measure();
  })
  .catch(() => {});

addEventListener("resize", measure);
document.fonts?.ready.then(measure);
measure();
updateActive();
ready = true;

// Recién abrió una zona secreta: el carrusel gira hasta ella
try {
  const id = sessionStorage.getItem("ari-ir-zona");
  sessionStorage.removeItem("ari-ir-zona");
  const i = id ? slots.findIndex((s) => s.dataset.zona === id) : -1;
  if (i >= 0) setTimeout(() => go(i - mod(Math.round(target))), 500);
} catch {}
markRendered("index");
