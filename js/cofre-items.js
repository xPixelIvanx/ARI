// Cómo se arma cada tesoro del cofre. Lo usan las páginas (al ganarlo) y el panel de admin (al regalarlo o quitarlo),
// así un cupón dado por el admin es idéntico al que ella encontraría (mismo id: si luego lo encuentra, no se duplica).
//
// Quitar: el admin deja una "lápida" en cofre.quitados[id] = fecha. Un tesoro se ve solo si no tiene lápida
// o si se lo volvieron a dar después (su fecha es más nueva que la lápida).

import { estaVacia, migrate, piezasDe } from "./premio.js";

export const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");

export const visible = (it, quitados = {}) => !!it && (!quitados[it.id] || String(it.fecha || "") > String(quitados[it.id]));

// Los tesoros que se ven de un cofre guardado ({ items, quitados }), del más nuevo al más viejo
export const visibles = (c = {}) =>
  Object.entries(c.items || {})
    .map(([id, it]) => ({ ...it, id: it?.id || id }))
    .filter((it) => it.titulo != null && visible(it, c.quitados || {}))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

// Un código secreto (index > codigos[i])
export function itemCodigo(c, i, firma = "") {
  const code = soloDigitos(c.codigo);
  const premio = migrate(c);
  const z = c.zona || {};
  const zona = String(z.titulo || "").trim() ? { id: `codigo-${code}`, titulo: z.titulo, texto: z.texto || "", boton: z.boton || "", enlace: z.enlace || "" } : null;
  // Solo las piezas que tienen algo (si no trae nada, ni zona, sale una notita de respaldo)
  let llenas = premio.piezas.filter((t) => !estaVacia(t, premio[t])).map((tipo) => ({ tipo, cfg: premio[tipo] }));
  if (!llenas.length && !zona) llenas = piezasDe(premio, false);
  return {
    id: `codigo-${code}`,
    origen: "codigo",
    codigo: code,
    titulo: String(c.nombre || "").trim() || "Código secreto",
    n: i + 1,
    firma,
    premio: llenas.length ? { piezas: llenas.map((p) => p.tipo), ...Object.fromEntries(llenas.map((p) => [p.tipo, p.cfg])) } : null,
    zona,
  };
}

// El cupón de la ventanita N del calendario (d = el día ya completo, js/premio.js diaDe)
export function itemAdviento(d, n, { year, firma = "", vale = "" }) {
  if (!d || !d.piezas?.includes("cupon") || estaVacia("cupon", d.cupon || {})) return null;
  return { id: `adviento-${year}-${n}`, origen: "adviento", titulo: d.cupon.titulo, n, firma, vale, premio: { piezas: ["cupon"], cupon: d.cupon } };
}

// Un regalo de debajo del árbol de Navidad (i = su lugar en la lista)
export function itemNavidad(g, i, { year, firma = "", vale = "" }) {
  if (!String(g?.titulo || "").trim()) return null;
  return {
    id: `navidad-${year}-${i}`,
    origen: "navidad",
    titulo: g.titulo,
    n: i + 1,
    firma,
    vale,
    premio: { piezas: ["cupon"], cupon: { titulo: g.titulo, texto: g.texto || "", colores: { fondo: "#e3f0e2", tinta: "#1f4d33", acento: "#b5283a" }, icono: "🎁" } },
  };
}

// Un cupón escrito a mano por el admin
export function itemRegalo({ titulo, texto = "", icono = "" }, firma = "") {
  const t = String(titulo || "").trim();
  if (!t) return null;
  return {
    id: `regalo-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    origen: "regalo",
    titulo: t,
    firma,
    // Con el diseño de cupón por defecto (el mismo de una ventanita nueva del calendario)
    premio: { piezas: ["cupon"], cupon: migrate({ piezas: ["cupon"], cupon: { titulo: t, texto: String(texto || "").trim(), ...(icono ? { icono } : {}) } }).cupon },
  };
}
