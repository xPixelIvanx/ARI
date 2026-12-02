import DEFAULTS from "./navidad-contenido.js";
import { applyStatic, editMode, loadContent, markRendered, resolveMedia } from "./content.js";
import { createMusic } from "./navidad-musica.js";

// Lo publicado manda; lo que falte (por ejemplo, un texto nuevo) sale de navidad-contenido.js.
const loaded = await loadContent(DEFAULTS, "navidad");
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const C = Object.fromEntries(Object.entries({ ...DEFAULTS, ...loaded }).map(([k, v]) => [k, isObj(DEFAULTS[k]) && isObj(v) ? { ...DEFAULTS[k], ...v } : v]));
const EDITING = editMode(); // modo edición de la cuenta admin (js/edit.js)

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

const intro = $("#intro");
const tree = $("#tree");
const hint = $("#hint");
const enterBtn = $("#enter");
const page = $("#page");
const reason = $("#reason");
const introLine = $("#intro-line");

// Canción subida desde el modo edición (si hay): se resuelve antes, para poder sonar en el mismo toque.
let musicUrl = "";
resolveMedia(C.musica).then((url) => (musicUrl = url || ""));
const music = createMusic($("#music"), () => musicUrl);

const UI = C.ui;
const TOTAL = C.adornos.length;

applyStatic(C);
introLine.textContent = C.frase;
hint.textContent = UI.hint;
enterBtn.textContent = UI.entrar;
$("#end-title").textContent = `${C.estrella.titulo}, ${C.nombre}`;
$("#end-text").textContent = C.estrella.texto;

/* ---------- Nieve de fondo ---------- */

const snow = (() => {
  const canvas = $("#snow");
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let density = 0.5;
  let w = 0;
  let h = 0;
  let last = 0;
  const make = (anyY) => ({
    x: Math.random() * w,
    y: anyY ? Math.random() * h : -10,
    r: 0.8 + Math.random() * 2.2,
    s: 18 + Math.random() * 38, // px/s
    a: Math.random() * Math.PI * 2,
    o: 0.35 + Math.random() * 0.5,
  });
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(110, (w * h) / 9000) * density);
    while (flakes.length < want) flakes.push(make(true));
    flakes.length = Math.min(flakes.length, want);
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      f.y += f.s * dt;
      f.a += dt * 0.8;
      f.x += Math.sin(f.a) * 12 * dt;
      if (f.y > h + 10) Object.assign(f, make(false));
      ctx.globalAlpha = f.o;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  return {
    start() {
      if (reduceMotion) return;
      size();
      addEventListener("resize", size);
      last = performance.now();
      requestAnimationFrame(frame);
    },
    more() {
      density = 1;
      if (!reduceMotion) size();
    },
  };
})();
snow.start();

/* ---------- El árbol ---------- */

const ORN = [
  { x: 163, y: 104, c: "red" },
  { x: 120, y: 158, c: "gold" },
  { x: 186, y: 180, c: "rose" },
  { x: 108, y: 238, c: "silver" },
  { x: 196, y: 262, c: "red" },
];
const ORN_COLORS = {
  red: ["#FF8A8A", "#C8323E"],
  gold: ["#FFF0B0", "#D9A62E"],
  rose: ["#FFC6D6", "#CF6A8A"],
  silver: ["#F4F7FF", "#8FA6C8"],
};
const BULB_COLORS = ["#FFE6A3", "#FF8A8A", "#9EE6B8", "#FFF7E0", "#A8C8FF"];

// Guirnalda: tres hileras curvas de foquitos (de [x, y] a [x, y] con su punto de control).
const ROWS = [
  [[116, 112], [150, 134], [186, 120], 6],
  [[86, 176], [150, 210], [214, 188], 9],
  [[60, 254], [150, 294], [242, 268], 12],
];
const quad = ([x0, y0], [cx, cy], [x1, y1], t) => [
  (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
  (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
];
let bulbIndex = 0;
const wires = [];
const bulbs = [];
ROWS.forEach(([a, c, b, n]) => {
  wires.push(`<path class="wire" d="M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}"/>`);
  for (let i = 0; i < n; i++) {
    const [x, y] = quad(a, c, b, (i + 0.5) / n);
    const k = bulbIndex++;
    bulbs.push(
      `<circle class="bulb" data-g="${k % TOTAL}" cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="3.2" style="--c:${BULB_COLORS[k % BULB_COLORS.length]};--d:${(Math.random() * 2.4).toFixed(2)}s"/>`
    );
  }
});

const starPoints = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 7.5 : 18;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(150 + r * Math.cos(a)).toFixed(1)},${(34 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

tree.innerHTML = `
<svg viewBox="0 0 300 340" aria-hidden="true">
  <defs>
    <linearGradient id="t-green" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C7A50"/><stop offset="1" stop-color="#123F29"/></linearGradient>
    <radialGradient id="t-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
    ${Object.entries(ORN_COLORS)
      .map(([k, [a, b]]) => `<radialGradient id="o-${k}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`)
      .join("")}
    <filter id="t-bulb" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <ellipse class="ground" cx="150" cy="330" rx="130" ry="9"/>
  <g class="presents">
    <rect x="70" y="298" width="42" height="30" rx="3" fill="#C8323E"/><rect x="87" y="298" width="8" height="30" fill="#E9C46A"/><rect x="70" y="309" width="42" height="7" fill="#E9C46A"/>
    <rect x="192" y="306" width="36" height="23" rx="3" fill="#E9C46A"/><rect x="206" y="306" width="7" height="23" fill="#C8323E"/>
    <path d="M91 298c-8-10-16-4-9 0zM91 298c8-10 16-4 9 0z" fill="#E9C46A"/>
  </g>
  <rect class="trunk" x="137" y="290" width="26" height="36" rx="3"/>
  <g class="tiers" fill="url(#t-green)">
    <path d="M150 150 L254 286 Q150 310 46 286 Z"/>
    <path d="M150 92 L224 200 Q150 218 76 200 Z"/>
    <path d="M150 50 L196 128 Q150 142 104 128 Z"/>
  </g>
  <g class="garland">${wires.join("")}${bulbs.join("")}</g>
  ${ORN.map(
    (o, i) => `<g class="orn" data-i="${i}">
      <circle class="orn__ghost" cx="${o.x}" cy="${o.y}" r="13"/>
      <g class="orn__in">
        <path d="M${o.x} ${o.y - 22} v8" stroke="#E9C46A" stroke-width="1.2"/>
        <rect x="${o.x - 3.5}" y="${o.y - 14.5}" width="7" height="4.5" rx="1" fill="#C9A54A"/>
        <circle cx="${o.x}" cy="${o.y}" r="11" fill="url(#o-${o.c})"/>
        <ellipse cx="${o.x - 4}" cy="${o.y - 4}" rx="3.2" ry="2" fill="#fff" opacity=".55" transform="rotate(-35 ${o.x - 4} ${o.y - 4})"/>
      </g>
    </g>`
  ).join("")}
  <g class="star">
    <circle class="star__glow" cx="150" cy="34" r="46" fill="url(#t-glow)"/>
    <g class="star__rays">${Array.from({ length: 12 }, (_, i) => `<path d="M150 34 L150 ${i % 2 ? -2 : -14}" transform="rotate(${i * 30} 150 34)"/>`).join("")}</g>
    <polygon class="star__shape" points="${starPoints}"/>
  </g>
</svg>`;

const svg = tree.querySelector("svg");
const ornaments = [...tree.querySelectorAll(".orn")];

/* ---------- Motivos (encima del árbol) ---------- */

// El espacio de arriba mide lo que el texto más largo, para que nunca se encime con el árbol.
function fitIntro() {
  const top = $(".intro__top");
  const probe = (node) => {
    const p = node.cloneNode(true);
    [p, ...p.querySelectorAll("[id]")].forEach((n) => n.removeAttribute("id"));
    p.style.cssText = "position:absolute;inset:0 0 auto 0;visibility:hidden;opacity:0;transform:none;transition:none;";
    top.append(p);
    return p;
  };
  const p = probe(reason);
  let hgt = 0;
  C.adornos.forEach((a, i) => {
    p.querySelector(".reason__num").textContent = `${i + 1} de ${TOTAL}`;
    p.querySelector(".reason__title").textContent = a.titulo;
    p.querySelector(".reason__text").textContent = a.texto;
    hgt = Math.max(hgt, p.offsetHeight);
  });
  p.remove();
  for (const node of [introLine, $("#intro-end")]) {
    const q = probe(node);
    hgt = Math.max(hgt, q.offsetHeight);
    q.remove();
  }
  top.style.minHeight = `${Math.ceil(hgt) + 12}px`;
}
fitIntro();
document.fonts?.ready.then(fitIntro);
let fitTimer = 0;
addEventListener("resize", () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(fitIntro, 150);
});

function showReason(n) {
  const r = C.adornos[n];
  $("#reason-num").textContent = `${n + 1} de ${TOTAL}`;
  $("#reason-title").textContent = r.titulo;
  $("#reason-text").textContent = r.texto;
  reason.classList.remove("is-in");
  void reason.offsetWidth; // reinicia la animación
  reason.classList.add("is-in");
}

/* ---------- Tocar el árbol ---------- */

let current = 0; // adornos colgados
let busy = false; // pausa corta entre adorno y adorno, para alcanzar a leer
let finished = false;

const markNext = () => ornaments.forEach((o, i) => o.classList.toggle("is-next", !finished && i === current));
const setLit = () => tree.style.setProperty("--lit", String(current / TOTAL));
markNext();
setLit();

function sparkle(x, y, count = 14, spread = 40) {
  if (reduceMotion) return;
  const box = tree.getBoundingClientRect();
  const r = svg.getBoundingClientRect();
  const px = r.left - box.left + (x / 300) * r.width;
  const py = r.top - box.top + (y / 340) * r.height;
  for (let i = 0; i < count; i++) {
    const s = el("span", "spark");
    const a = (Math.PI * 2 * i) / count;
    const d = spread * (0.8 + Math.random() * 0.7);
    s.style.left = `${px}px`;
    s.style.top = `${py}px`;
    s.style.setProperty("--dx", `${Math.cos(a) * d}px`);
    s.style.setProperty("--dy", `${Math.sin(a) * d}px`);
    tree.append(s);
    s.addEventListener("animationend", () => s.remove());
  }
}

function hang() {
  if (finished || busy) return;
  music.start(); // primer toque: arranca la música (Safari solo deja sonar dentro del toque)
  if (current === 0) introLine.classList.remove("is-in");
  const i = current;
  const o = ORN[i];
  ornaments[i].classList.add("is-on");
  tree.querySelectorAll(`.bulb[data-g="${i}"]`).forEach((b) => b.classList.add("is-on"));
  music.ornament(i);
  sparkle(o.x, o.y);
  showReason(i);
  current++;
  setLit();
  markNext();
  if (current >= TOTAL) return lightStar();
  hint.textContent = `${UI.otro} · ${current} de ${TOTAL}`;
  busy = true;
  setTimeout(() => (busy = false), reduceMotion ? 200 : 750);
}

function lightStar() {
  finished = true;
  hint.textContent = "";
  tree.setAttribute("aria-label", "El árbol ya está encendido");
  setTimeout(
    () => {
      tree.classList.add("is-star");
      music.star();
      sparkle(150, 34, 22, 70);
      snow.more();
    },
    reduceMotion ? 0 : 1400
  );
  setTimeout(
    () => {
      reason.classList.remove("is-in");
      intro.classList.add("is-finale");
      hint.hidden = true;
      enterBtn.hidden = false;
      enterBtn.focus({ preventScroll: true });
    },
    reduceMotion ? 300 : 4200
  );
}

tree.addEventListener("click", hang);

/* ---------- Entrar a la página ---------- */

function enterPage({ playMusic = true } = {}) {
  if (playMusic) music.start();
  intro.classList.add("is-out");
  page.inert = false;
  document.body.classList.remove("is-locked");
  scrollTo(0, 0);
  setTimeout(() => (intro.hidden = true), reduceMotion ? 0 : 1300);
  observe();
}
enterBtn.addEventListener("click", () => {
  action("navidad_arbol");
  enterPage();
});

// Aparecer al bajar
const once = (node, fn, threshold = 0.18) => {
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
  const items = [...document.querySelectorAll(".reveal")];
  if (reduceMotion) return items.forEach((n) => n.classList.add("is-in"));
  items.forEach((n) => once(n, () => n.classList.add("is-in")));
}

// Barra de progreso de arriba
const bar = $("#progress span");
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
};
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);

/* ---------- Carta ---------- */

const letter = $("#letter");
C.carta.parrafos.forEach((text, i) => {
  const p = ed(el("p", "postcard__p", text), `carta.parrafos.${i}`);
  p.dataset.edItem = "";
  letter.append(p);
});

/* ---------- Regalos ---------- */

const PALETTES = [
  ["#C8323E", "#F3D27A"],
  ["#1F6B45", "#F3ECF1"],
  ["#E2B44C", "#B5283A"],
  ["#9B4563", "#F3D27A"],
  ["#2B4C7E", "#F3ECF1"],
];
const gifts = $("#gifts");
const giftsDone = $("#gifts-done");
let opened = 0;
const LIST = C.regalos.lista;

LIST.forEach((g, i) => {
  const [box, ribbon] = PALETTES[i % PALETTES.length];
  const li = el("li", "gift reveal");
  li.dataset.edItem = "";
  li.style.setProperty("--box", box);
  li.style.setProperty("--ribbon", ribbon);
  li.style.setProperty("--d", `${(i % 4) * 90}ms`);

  const btn = el("button", "gift__box");
  btn.type = "button";
  btn.setAttribute("aria-label", `Abrir el regalo ${i + 1}`);
  btn.append(el("span", "gift__lid"), el("span", "gift__body"), el("span", "gift__bow"));

  const card = el("div", "gift__card");
  card.append(
    ed(el("p", "gift__kicker", C.regalos.vale), "regalos.vale"),
    ed(el("h3", "gift__title", g.titulo), `regalos.lista.${i}.titulo`),
    ed(el("p", "gift__text", g.texto), `regalos.lista.${i}.texto`)
  );
  card.setAttribute("aria-hidden", "true");

  btn.addEventListener("click", () => {
    if (li.classList.contains("is-open") || li.classList.contains("is-opening")) return;
    music.gift();
    action("navidad_regalo");
    li.classList.add("is-opening");
    setTimeout(
      () => {
        li.classList.add("is-open");
        card.removeAttribute("aria-hidden");
        btn.tabIndex = -1;
        opened++;
        if (opened === LIST.length) setTimeout(() => (giftsDone.hidden = false), 600);
      },
      reduceMotion ? 0 : 650
    );
  });
  li.append(btn, card);
  gifts.append(li);
});

/* ---------- Carta a Santa ---------- */

const wishList = $("#wish-list");
C.santa.lista.forEach((text, i) => {
  const li = el("li", "wish__item");
  li.dataset.edItem = "";
  li.style.setProperty("--i", i);
  li.append(ed(el("span", "wish__text", text), `santa.lista.${i}`));
  wishList.append(li);
});
// Cuando ella llega a la P. D., se tacha toda la lista (en el modo edición no, para poder leerla).
if (!EDITING) once($("#wish-end"), () => setTimeout(() => $("#wish").classList.add("is-struck"), reduceMotion ? 0 : 700), 0.9);

/* ---------- Esfera de nieve ---------- */

const globe = $("#globe");
const globeMsg = $("#globe-msg");
const globeHint = $("#globe-hint");
const finaleBox = $("#finale");
const SHAKES = 3;
let shakes = 0;

const globeSnow = (() => {
  const canvas = $("#globe-snow");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let parts = [];
  let raf = 0;
  let last = 0;
  let visible = false;
  const floor = () => h * 0.86;
  function size() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const first = !parts.length;
    if (!first && r.width !== w) {
      // Cambió el tamaño (girar el celular): la nieve se reacomoda en proporción.
      const k = r.width / w;
      parts.forEach((p) => ((p.x *= k), (p.y *= k)));
    }
    w = r.width;
    h = r.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first) {
      // Al principio casi toda la nieve está asentada abajo, y unos copos todavía flotan.
      parts = Array.from({ length: 160 }, (_, i) => {
        const air = i < 30;
        return {
          x: w * (0.12 + Math.random() * 0.76),
          y: air ? Math.random() * floor() : floor() - Math.random() * h * 0.06,
          vx: 0,
          vy: 0,
          r: 0.8 + Math.random() * 1.9,
          ph: Math.random() * 6.28,
          rest: !air,
        };
      });
    }
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    let moving = false;
    const f = floor();
    for (const p of parts) {
      if (!p.rest) {
        moving = true;
        p.vy += 70 * dt; // gravedad suave
        p.vx *= 1 - 1.6 * dt; // el agua frena
        p.vy *= 1 - 1.6 * dt;
        p.ph += dt * 2;
        p.x += (p.vx + Math.sin(p.ph) * 10) * dt;
        p.y += p.vy * dt;
        // Paredes de la esfera (círculo)
        const cx = w / 2;
        const cy = h / 2;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const lim = w / 2 - 6;
        const d = Math.hypot(dx, dy);
        if (d > lim) {
          p.x = cx + (dx / d) * lim;
          p.y = cy + (dy / d) * lim;
          p.vx *= -0.3;
          p.vy *= -0.3;
        }
        if (p.y >= f && p.vy > 0) {
          p.y = f - Math.random() * h * 0.06;
          p.rest = true;
        }
      }
      ctx.globalAlpha = p.rest ? 0.9 : 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = moving || visible ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) (size(), kick());
    }).observe(canvas);
  }
  addEventListener("resize", () => (size(), kick()));
  return {
    shake(power = 1) {
      size();
      for (const p of parts) {
        p.rest = false;
        p.vx = (Math.random() * 2 - 1) * 220 * power;
        p.vy = -(120 + Math.random() * 320) * power;
      }
      kick();
    },
    draw: () => (size(), kick()),
  };
})();

globeHint.textContent = C.esfera.hint;

function shakeGlobe() {
  music.start();
  music.bells(4 + shakes * 2);
  globeSnow.shake(1 + shakes * 0.15);
  if (!reduceMotion) {
    globe.classList.remove("is-shaking");
    void globe.offsetWidth;
    globe.classList.add("is-shaking");
  }
  if (shakes >= SHAKES) return;
  shakes++;
  globe.style.setProperty("--msg", String(shakes / SHAKES));
  if (shakes < SHAKES) {
    globeHint.textContent = `${"❄".repeat(shakes)} Otra vez…`;
    return;
  }
  // Tercera agitada: aparece el mensaje y el final.
  action("navidad_esfera");
  globe.classList.add("is-revealed");
  globeHint.textContent = "";
  setTimeout(
    () => {
      music.star();
      finaleBox.hidden = false;
      finaleBox.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      celebrate();
    },
    reduceMotion ? 0 : 1300
  );
}
globe.addEventListener("click", shakeGlobe);

function celebrate() {
  if (reduceMotion) return;
  const symbols = ["❄️", "✨", "❤️", "⭐", "🎄", "❄️"];
  for (let i = 0; i < 36; i++) {
    const s = el("span", "confetti", symbols[i % symbols.length]);
    s.style.left = `${Math.random() * 100}vw`;
    s.style.animationDelay = `${Math.random() * 2}s`;
    s.style.animationDuration = `${4 + Math.random() * 2.5}s`;
    s.style.fontSize = `${16 + Math.random() * 16}px`;
    document.body.append(s);
    s.addEventListener("animationend", () => s.remove());
  }
}

/* ---------- Modo edición (solo cuenta admin) ---------- */

// La intro (que es una capa encima de todo) se muestra arriba de la página como tarjetas editables.
function introPreview() {
  const box = el("div", "intro-edit");
  box.append(
    el("p", "intro-edit__tag", "La intro · así se edita (ella la ve con el árbol)"),
    ed(el("p", "intro-edit__line", C.frase), "frase"),
    el("p", "intro-edit__small", "Abajo del árbol dice:"),
    ed(el("p", "intro-edit__small intro-edit__strong", UI.hint), "ui.hint")
  );
  const list = el("ol", "intro-edit__items");
  list.dataset.edList = "adornos";
  C.adornos.forEach((a, i) => {
    const li = el("li", "intro-edit__item");
    li.dataset.edItem = "";
    li.append(
      el("p", "reason__num", `Adorno ${i + 1} de ${TOTAL}`),
      ed(el("h3", "reason__title", a.titulo), `adornos.${i}.titulo`),
      ed(el("p", "reason__text", a.texto), `adornos.${i}.texto`)
    );
    list.append(li);
  });
  const end = el("div", "intro-edit__end");
  const title = el("h3", "intro__end-title");
  title.append(ed(el("span", "", C.estrella.titulo), "estrella.titulo"), el("span", "", `, ${C.nombre}`));
  end.append(
    el("p", "intro-edit__tag", "Cuando se enciende la estrella"),
    title,
    ed(el("p", "intro__end-text", C.estrella.texto), "estrella.texto"),
    el("p", "intro-edit__small", "Entre adorno y adorno dice:"),
    ed(el("p", "intro-edit__small intro-edit__strong", UI.otro), "ui.otro"),
    el("p", "intro-edit__small", "Botón para entrar:"),
    ed(el("p", "enter intro-edit__enter", UI.entrar), "ui.entrar")
  );
  box.append(list, end);
  page.prepend(box);
}

if (EDITING) {
  introPreview();
  // Todo a la vista: regalos abiertos, el mensaje de la esfera y el final.
  gifts.querySelectorAll(".gift").forEach((g) => g.classList.add("is-open"));
  gifts.querySelectorAll(".gift__card").forEach((c) => c.removeAttribute("aria-hidden"));
  giftsDone.hidden = false;
  globe.classList.add("is-revealed");
  globe.style.setProperty("--msg", "1");
  finaleBox.hidden = false;
  finaleBox.classList.add("is-preview");
  finaleBox.prepend(el("p", "intro-edit__tag", "Al agitar la esfera 3 veces · así lo verá ella"));
  finished = true;
  enterPage({ playMusic: false });
  intro.hidden = true;
}
onScroll();
markRendered("navidad");
