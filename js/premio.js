// Recompensas del calendario de adviento: cada día guarda de 1 a 3 piezas (cupón, nota, imagen).
// Lo usan el calendario (adviento.js) y el editor (premio-editor.js): lo que ves al editar es exactamente lo que ve ella.
//
// Un día se guarda así:
//   piezas: ["cupon", "nota", "imagen"]   → cuáles lleva y en qué orden salen (la primera queda al frente)
//   cupon / nota / imagen: { … }          → el diseño y el texto de cada pieza (aunque no esté activa, se conserva)
//   cancion, boton, enlace                → canción del día y botón opcional
// Los días del formato anterior (vale / mensaje / foto) se convierten solos con `migrate`.

import { resolveMedia } from "./content.js";

export const TIPOS = ["cupon", "nota", "imagen"];
export const NOMBRES = { cupon: "Cupón", nota: "Nota", imagen: "Foto" };

/* ---------- Opciones de diseño (las que muestra el editor) ---------- */

export const PALETAS = [
  { id: "rosa", nombre: "Rosa", fondo: "#fbd9df", tinta: "#a8232f", acento: "#c8323e" },
  { id: "rojo", nombre: "Rojo navideño", fondo: "#fdeceb", tinta: "#8f1b2c", acento: "#c8263d" },
  { id: "pino", nombre: "Pino", fondo: "#e3f0e2", tinta: "#1f5a3a", acento: "#2f8a58" },
  { id: "dorado", nombre: "Dorado", fondo: "#fbf0cf", tinta: "#7a5518", acento: "#c8962a" },
  { id: "noche", nombre: "Azul noche", fondo: "#dde6f6", tinta: "#1f3868", acento: "#3d62b8" },
  { id: "lavanda", nombre: "Lavanda", fondo: "#ebe2f7", tinta: "#4f2f7e", acento: "#8a5cc6" },
  { id: "menta", nombre: "Menta", fondo: "#dcf3ee", tinta: "#1d5b52", acento: "#2aa08e" },
  { id: "durazno", nombre: "Durazno", fondo: "#ffe6d6", tinta: "#8c3f1f", acento: "#e0733f" },
  { id: "crema", nombre: "Crema", fondo: "#fff8ec", tinta: "#5a4636", acento: "#b0805b" },
  { id: "oro", nombre: "Oscuro y oro", fondo: "#2b2230", tinta: "#f5d99a", acento: "#e8b44a" },
];

// escala = ajuste óptico para que todas las letras se vean del mismo tamaño; etiqueta = la letra de los rótulos chiquitos
const SERIF = '"Cormorant Garamond", Georgia, serif';
export const FUENTES = {
  casual: { nombre: "Casual", css: '"Patrick Hand", "Segoe Print", "Comic Sans MS", cursive', etiqueta: SERIF, escala: 1 },
  manuscrita: { nombre: "Manuscrita", css: '"Great Vibes", "Brush Script MT", cursive', etiqueta: SERIF, escala: 1.28 },
  elegante: { nombre: "Elegante", css: SERIF, etiqueta: SERIF, escala: 1.12 },
  maquina: { nombre: "Máquina de escribir", css: '"Courier New", ui-monospace, monospace', etiqueta: '"Courier New", ui-monospace, monospace', escala: 0.8 },
  moderna: { nombre: "Moderna", css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', etiqueta: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', escala: 0.86 },
};

export const FORMAS = [["boleto", "Boleto"], ["tarjeta", "Tarjeta"], ["feston", "Festón"], ["etiqueta", "Etiqueta"]];
export const BORDES = [["punteado", "Punteado"], ["liso", "Liso"], ["doble", "Doble"], ["ninguno", "Sin borde"]];
export const TEXTURAS = [["liso", "Lisa"], ["puntos", "Puntos"], ["rayas", "Rayas"], ["cuadros", "Cuadros"], ["nieve", "Nieve"], ["rombos", "Rombos"]];
export const ADORNOS = [["ninguno", "Ninguno"], ["cinta", "Cinta"], ["chincheta", "Chincheta"]];
export const MARCOS = [["polaroid", "Polaroid"], ["marco", "Marco"], ["redondo", "Redonda"], ["corazon", "Corazón"], ["libre", "Sin marco"]];
export const ICONOS = ["☕", "🍫", "🎬", "🌹", "🎁", "✦", "♥", "🍪", "🎄", "💆", "🍷", "🌙"];

/* ---------- Valores de cada pieza ---------- */

const col = (p) => ({ fondo: p.fondo, tinta: p.tinta, acento: p.acento });
export const BASE = {
  cupon: {
    forma: "boleto",
    encabezado: "", // vacío = el texto "Vale por" de los ajustes
    titulo: "",
    texto: "",
    firma: "", // vacío = "de <tu nombre>"
    lado: "Vale ♥",
    numero: true,
    vence: "",
    icono: "",
    colores: col(PALETAS[0]),
    borde: "punteado",
    textura: "liso",
    fuente: "casual",
    tamano: 1,
    giro: 0,
    brillo: false,
  },
  nota: {
    texto: "",
    firma: "", // vacío = "— <tu nombre>"
    colores: { fondo: "#fffdf9", tinta: "#4a3439", acento: "#f2b5c1" },
    fuente: "casual",
    tamano: 1,
    alinea: "centro",
    lineas: false,
    borde: "feston",
    adorno: "ninguno",
    giro: 0,
  },
  imagen: {
    src: "",
    ratio: "4/5",
    pie: "",
    marco: "polaroid",
    colores: { fondo: "#ffffff", tinta: "#6a4a52", acento: "#e8b4be" },
    fuente: "manuscrita",
    adorno: "cinta",
    giro: -2,
  },
};

// Qué campos de cada pieza son "diseño" (lo demás es texto o foto): sirve para volver al diseño original y para copiarlo a los demás días.
export const DISENO = {
  cupon: ["forma", "borde", "textura", "numero", "brillo", "fuente", "tamano", "giro", "colores"],
  nota: ["borde", "adorno", "alinea", "lineas", "fuente", "tamano", "giro", "colores"],
  imagen: ["marco", "adorno", "fuente", "tamano", "giro", "colores"],
};

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
// Completa una pieza con los valores de siempre (un nivel de profundidad: `colores`).
function fill(base, cfg) {
  const out = structuredClone(base);
  if (!isObj(cfg)) return out;
  for (const [k, v] of Object.entries(cfg)) out[k] = isObj(v) && isObj(out[k]) ? { ...out[k], ...v } : v;
  return out;
}

// Un día cualquiera (viejo o nuevo, completo o a medias) → el formato nuevo, con todas las piezas completas.
export function migrate(d = {}) {
  const src = { cupon: d.cupon, nota: d.nota, imagen: d.imagen };
  let piezas;
  if (Array.isArray(d.piezas)) piezas = d.piezas.filter((t, i, a) => TIPOS.includes(t) && a.indexOf(t) === i);
  else {
    // Formato anterior: "vale" (vacío = notita), "mensaje" y "foto"
    if (d.vale) {
      piezas = ["cupon"];
      src.cupon = { titulo: d.vale, texto: d.mensaje || "" };
    } else {
      piezas = ["nota"];
      src.nota = { texto: d.mensaje || "" };
    }
    if (d.foto) {
      piezas.push("imagen");
      src.imagen = { src: d.foto };
    }
  }
  if (!piezas.length) piezas = ["nota"];
  const out = { piezas, cancion: d.cancion ?? "", boton: d.boton ?? "", enlace: d.enlace ?? "" };
  for (const t of TIPOS) out[t] = fill(BASE[t], src[t]);
  return out;
}

// ¿Este día guardado trae algo de la recompensa? (si no, el calendario usa el de respaldo)
export const tieneRecompensa = (d) => isObj(d) && ["piezas", "vale", "mensaje", "foto", "cupon", "nota", "imagen"].some((k) => k in d);

// Un día tal como lo muestra el calendario: el guardado (en el formato nuevo o en el anterior) o, si no tiene nada, el de respaldo. Siempre completo.
export function diaDe(guardado, respaldo = {}) {
  return migrate(tieneRecompensa(guardado) ? { cancion: respaldo.cancion, boton: respaldo.boton, enlace: respaldo.enlace, ...guardado } : respaldo);
}

const VACIA = {
  cupon: (c) => !String(c.titulo || "").trim(),
  nota: (c) => !String(c.texto || "").trim(),
  imagen: (c) => !c.src,
};
export const estaVacia = (tipo, cfg) => VACIA[tipo](cfg);

// Las piezas que salen de la ventana. Al editar se ven todas (aunque estén vacías); ella solo ve las que tienen algo.
export function piezasDe(day, editing = false) {
  const d = migrate(day);
  const list = d.piezas.map((tipo) => ({ tipo, cfg: d[tipo] })).filter((p) => editing || !estaVacia(p.tipo, p.cfg));
  return list.length ? list : [{ tipo: "nota", cfg: { ...d.nota, texto: "Hoy solo quería decirte que te quiero. ♥", firma: d.nota.firma } }];
}

/* ---------- Dibujo ---------- */

const el = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
};
const rgb = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  const n = m ? parseInt(m[1], 16) : 0x888888;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const alpha = (hex, a) => `rgba(${rgb(hex).join(",")},${a})`;
// Aclara (k > 0) u oscurece (k < 0) un color
export const shade = (hex, k) => {
  const to = k < 0 ? 0 : 255;
  const [r, g, b] = rgb(hex).map((v) => Math.round(v + (to - v) * Math.abs(k)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};
const font = (key) => FUENTES[key] || FUENTES.casual;
const num = (v, def, min, max) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : def));

function setVars(card, p, c) {
  const k = c.colores || {};
  const f = font(c.fuente);
  const s = card.style;
  s.setProperty(`--${p}-bg`, k.fondo);
  s.setProperty(`--${p}-bg2`, shade(k.fondo, -0.06));
  s.setProperty(`--${p}-ink`, k.tinta);
  s.setProperty(`--${p}-acc`, k.acento);
  for (const a of [12, 22, 38, 55, 75]) {
    s.setProperty(`--${p}-acc-${a}`, alpha(k.acento, a / 100));
    s.setProperty(`--${p}-ink-${a}`, alpha(k.tinta, a / 100));
  }
  s.setProperty("--font", f.css);
  s.setProperty("--label", f.etiqueta);
  s.setProperty("--fs", String(num(c.tamano, 1, 0.7, 1.5) * f.escala));
  s.setProperty("--rot", `${num(c.giro, 0, -10, 10)}deg`);
}

// El cupón: talón a cada lado, muescas y borde. ctx = { n, UI, firma }
export function cuponCard(c, ctx = {}) {
  const card = el("div", "card card--cupon");
  setVars(card, "c", c);
  const box = el("div", "coupon");
  box.dataset.forma = c.forma;
  box.dataset.borde = c.borde;
  box.dataset.textura = c.textura;
  if (c.brillo) box.dataset.brillo = "";
  const main = el("div", "coupon__main");
  if (c.icono) main.append(el("span", "coupon__icon", c.icono));
  main.append(el("p", "coupon__kicker", c.encabezado || ctx.UI?.vale || "Vale por"));
  main.append(el("p", "coupon__title", c.titulo || (ctx.editing ? "Escribe aquí lo que vale" : "")));
  if (c.texto) main.append(el("p", "coupon__note", c.texto));
  main.append(el("p", "coupon__from", c.firma || `de ${ctx.firma || ""}`.trim()));
  if (c.vence) main.append(el("p", "coupon__vence", c.vence));
  box.append(
    el("span", "coupon__side coupon__side--l", c.numero ? `No. ${String(ctx.n || 1).padStart(2, "0")}` : "✦"),
    main,
    el("span", "coupon__side coupon__side--r", c.lado || "♥")
  );
  card.append(box);
  if (c.forma === "etiqueta") card.append(el("i", "coupon__string"));
  return card;
}

// La notita: papel con borde festoneado (o liso), renglones y un adorno opcional.
export function notaCard(c, ctx = {}) {
  const card = el("div", "card card--nota");
  setVars(card, "n", c);
  const note = el("div", "note");
  note.dataset.borde = c.borde;
  note.dataset.adorno = c.adorno;
  note.dataset.alinea = c.alinea;
  if (c.lineas) note.dataset.lineas = "";
  const body = el("div", "note__body");
  body.append(el("p", "note__text", c.texto || (ctx.editing ? "Escribe aquí tu nota…" : "")), el("p", "note__from", c.firma || `— ${ctx.firma || ""}`.trim()));
  note.append(el("i", "note__deco"), body);
  card.append(note);
  return card;
}

// La foto: polaroid, marco, redonda, corazón o libre.
export function imagenCard(c, ctx = {}) {
  const card = el("div", "card card--imagen");
  setVars(card, "i", c);
  const [w, h] = String(c.ratio || "4/5").split("/").map(Number);
  const ratio = w > 0 && h > 0 ? w / h : 0.8;
  card.style.setProperty("--ratio", `${w > 0 && h > 0 ? `${w}/${h}` : "4/5"}`);
  card.style.setProperty("--rn", ratio.toFixed(4));
  const fig = el("figure", "photo");
  fig.dataset.marco = c.marco;
  fig.dataset.adorno = c.adorno;
  const frame = el("div", "photo__img");
  const img = el("img");
  img.alt = c.pie || "";
  img.decoding = "async";
  img.draggable = false;
  if (c.src) {
    resolveMedia(c.src).then((u) => (u ? (img.src = u) : frame.classList.add("is-empty")));
    frame.append(img);
  } else {
    frame.classList.add("is-empty");
    if (ctx.editing) frame.append(el("span", "photo__ph", "＋ Elige una foto"));
  }
  fig.append(el("i", "photo__deco"), frame);
  if (c.pie || ctx.editing) fig.append(el("figcaption", "photo__cap", c.pie || (ctx.editing ? "Pie de foto" : "")));
  card.append(fig);
  return card;
}

export const CARTAS = { cupon: cuponCard, nota: notaCard, imagen: imagenCard };
export const cartaDe = (tipo, cfg, ctx) => CARTAS[tipo](cfg, ctx);

// Lo que se ve dentro de la ventana (chiquito) antes de sacarlo: una miniatura por pieza
export function miniDe(tipo, c, ctx = {}) {
  const m = el("span", `mini mini--${tipo}`);
  const k = c.colores || {};
  m.style.setProperty("--m-bg", k.fondo);
  m.style.setProperty("--m-ink", k.tinta);
  m.style.setProperty("--m-acc", k.acento);
  m.style.setProperty("--m-line", alpha(k.acento, 0.6));
  if (tipo === "cupon") m.append(el("b", "", c.encabezado || ctx.UI?.vale || "Vale por"), el("span", "", c.titulo || "…"));
  else if (tipo === "nota") m.append(el("b", "", "para ti"), el("i"), el("i"), el("i"));
  else {
    const ph = el("span", "mini__ph");
    if (c.src) resolveMedia(c.src).then((u) => u && (ph.style.backgroundImage = `url("${u}")`));
    m.append(ph);
  }
  return m;
}
