// Panel de estadísticas (solo admin): quién entró, cuánto tiempo pasó y qué hizo. Datos en vivo desde usuarios/{uid}.
// Las reglas de Firestore también lo protegen: solo el admin puede leer los documentos de otras cuentas.

import { ACTION_NAMES, PAGE_NAMES, ago, avatarEl, awards, derived, entries, fmtDate, fmtDuration, hourLabel, sectionName } from "./stats-lib.js";
import { fetchPublished } from "./content.js";
import { itemAdviento, itemCodigo, itemNavidad, itemRegalo, soloDigitos, visibles } from "./cofre-items.js";
import { diaDe } from "./premio.js";
import ADVIENTO from "./adviento-contenido.js";
import NAVIDAD from "./navidad-contenido.js";

const app = document.getElementById("app");

const h = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const append = (parent, ...kids) => (parent.append(...kids.flat().filter(Boolean)), parent);

let state = { users: [], roles: {}, fb: null };

/* ---------- Pantallas ---------- */

function message(title, text, link = true) {
  const box = h("section", "adm__empty");
  append(box, h("h1", "adm__title", title), h("p", "adm__muted", text), link && Object.assign(h("a", "adm__btn", "Volver"), { href: "index.html" }));
  app.replaceChildren(box);
}

function bars(rows, { max, format = fmtDuration } = {}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  const list = h("ul", "bars");
  rows.forEach((r) => {
    const li = h("li", "bars__row");
    const fill = h("span", "bars__fill");
    fill.style.width = `${Math.max(2, (r.value / top) * 100)}%`;
    append(li, h("span", "bars__label", r.label), append(h("span", "bars__track"), fill), h("span", "bars__value", format(r.value)));
    list.append(li);
  });
  return list;
}

function columns(items, { label = (x) => x.label, tip = (x) => `${x.label}: ${fmtDuration(x.value)}` } = {}) {
  const top = Math.max(1, ...items.map((i) => i.value));
  const wrap = h("div", "cols");
  items.forEach((it) => {
    const c = h("span", "cols__bar");
    c.style.height = `${it.value ? Math.max(6, (it.value / top) * 100) : 0}%`;
    c.title = tip(it);
    const slot = h("span", "cols__slot");
    slot.append(c);
    const wrapCol = h("span", "cols__col");
    append(wrapCol, slot, h("span", "cols__label", label(it)));
    wrap.append(wrapCol);
  });
  return wrap;
}

function kpi(value, label) {
  return append(h("div", "kpi"), h("strong", "kpi__value", value), h("span", "kpi__label", label));
}

function userRow(u) {
  const d = derived(u);
  const rol = state.roles[u.id]?.rol || "viewer";
  const a = h("a", "urow");
  a.href = `#${u.id}`;
  append(
    a,
    avatarEl(u, 46),
    append(h("span", "urow__main"), h("strong", null, u.nombre || u.correo || "Sin nombre"), h("small", null, `${u.correo || ""}`)),
    append(h("span", "urow__stats"), h("b", null, fmtDuration(d.total)), h("small", null, `${d.aperturas} aperturas · ${ago(u.ultimaVisita)}`)),
    rol === "admin" && h("span", "badge", "admin")
  );
  return a;
}

function overview() {
  const users = [...state.users].sort((a, b) => (b.segundos || 0) - (a.segundos || 0));
  const total = users.reduce((n, u) => n + (u.segundos || 0), 0);
  const opens = users.reduce((n, u) => n + (u.aperturas || 0), 0);
  const view = h("section");
  append(
    view,
    h("h2", "adm__sub", "Resumen"),
    append(h("div", "kpis"), kpi(String(users.length), users.length === 1 ? "cuenta" : "cuentas"), kpi(fmtDuration(total), "tiempo total"), kpi(String(opens), "aperturas"), kpi(users[0] ? ago(users.map((u) => u.ultimaVisita?.toMillis?.() ?? 0).sort((a, b) => b - a)[0]) : "—", "última visita")),
    h("h2", "adm__sub", "Cuentas"),
    users.length ? append(h("div", "ulist"), users.map(userRow)) : h("p", "adm__muted", "Todavía nadie ha iniciado sesión.")
  );
  return view;
}

function detail(u) {
  const x = derived(u);
  const rol = state.roles[u.id]?.rol || "viewer";
  const view = h("section");

  // Cabecera de la persona
  const head = h("div", "dhead");
  append(
    head,
    avatarEl(u, 72),
    append(h("div", "dhead__main"), h("h1", "adm__title", u.nombre || "Sin nombre"), h("p", "adm__muted", u.correo || ""), h("p", "adm__muted", `Se unió el ${fmtDate(u.creada)} · última visita ${ago(u.ultimaVisita)}`))
  );

  // Rol
  const select = h("select", "adm__select");
  [["viewer", "Visualizador (solo ve)"], ["admin", "Admin (puede editar)"]].forEach(([v, t]) => select.append(Object.assign(h("option", null, t), { value: v })));
  select.value = rol;
  select.addEventListener("change", async () => {
    const { db, doc, setDoc } = state.fb;
    select.disabled = true;
    try {
      await setDoc(doc(db, "roles", u.id), { rol: select.value }, { merge: true });
    } catch {
      alert("No se pudo cambiar el rango.");
      select.value = rol;
    }
    select.disabled = false;
  });
  const actions = append(h("div", "dactions"), Object.assign(h("a", "adm__btn", "🎁 Ver su Wrapped"), { href: `wrapped.html?uid=${u.id}` }), append(h("label", "adm__field"), h("span", "adm__muted", "Rango"), select));

  const kpis = append(
    h("div", "kpis"),
    kpi(fmtDuration(x.total), "tiempo total"),
    kpi(String(x.aperturas), "aperturas"),
    kpi(String(x.sesiones || "—"), "sesiones"),
    kpi(x.sesiones ? fmtDuration(x.promedioSesion) : "—", "promedio por sesión"),
    kpi(String(x.diasActivos || "—"), "días activos"),
    kpi(hourLabel(x.horaFavorita), "hora favorita")
  );

  // Últimos 30 días
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.push({ label: String(d.getDate()), value: u.dias?.[key] || 0, key });
  }
  const hours = Array.from({ length: 24 }, (_, i) => ({ label: i % 3 === 0 ? String(i) : "", value: u.horas?.[i] || 0, hour: i }));

  const card = (title, ...kids) => append(h("section", "dcard"), h("h3", "dcard__title", title), kids);

  append(
    view,
    head,
    actions,
    kpis,
    card("Por página", x.topPaginas.length ? bars(x.topPaginas.map(([k, v]) => ({ label: PAGE_NAMES[k] || k, value: v }))) : h("p", "adm__muted", "Sin datos todavía.")),
    card("Dónde pasa más tiempo", x.topApartados.length ? bars(x.topApartados.slice(0, 10).map(([k, v]) => ({ label: sectionName(k), value: v }))) : h("p", "adm__muted", "Sin datos todavía.")),
    card("Últimos 30 días", columns(days, { tip: (d) => `${d.key}: ${fmtDuration(d.value)}` })),
    card("A qué horas", columns(hours, { tip: (d) => `${hourLabel(d.hour)}: ${fmtDuration(d.value)}` })),
    card(
      "Lo que ha hecho",
      entries(x.acciones).length
        ? bars(entries(x.acciones).map(([k, v]) => ({ label: ACTION_NAMES[k] || k, value: v })), { format: (n) => `${n}×` })
        : h("p", "adm__muted", "Todavía no ha tocado nada especial.")
    ),
    card(`Cofre (${visibles(u.cofre || {}).length})`, cofreCard(u)),
    card("Sus premios (así saldrían en el Wrapped)", append(h("ul", "awards"), awards(u).map((a) => append(h("li", "award"), h("span", "award__emoji", a.emoji), append(h("span"), h("strong", null, a.title), h("small", null, a.detail)))))),
  );
  return view;
}

/* ---------- Cofre: dar y quitar tesoros a cualquier cuenta (también a la tuya) ---------- */

// Lo que se puede dar, armado igual que en las páginas (js/cofre-items.js): códigos, cupones del calendario y regalos de Navidad.
let catalogo = null;
async function cargarCatalogo() {
  const pub = async (page) => {
    try {
      return (await fetchPublished(6000, page)) || {};
    } catch {
      return {};
    }
  };
  const [idx, adv, nav] = await Promise.all([pub("index"), pub("adviento"), pub("navidad")]);
  const grupos = [];
  const firma = idx.cofre?.firma || "";
  const cods = (Array.isArray(idx.codigos) ? idx.codigos : [])
    .map((c, i) => soloDigitos(c?.codigo).length === 6 && itemCodigo(c, i, firma))
    .filter(Boolean);
  if (cods.length) grupos.push(["Códigos secretos", cods.map((it) => ({ it, label: `${it.codigo} · ${it.titulo}${it.zona ? " 🔓" : ""}` }))]);

  const A = { ...ADVIENTO, ...adv, ui: { ...ADVIENTO.ui, ...(adv.ui || {}) } };
  const year = Number(A.anio) || new Date().getFullYear();
  const dias = Array.from({ length: 24 }, (_, i) => itemAdviento(diaDe(Array.isArray(A.dias) ? A.dias[i] : null, ADVIENTO.dias[i]), i + 1, { year, firma: A.firma, vale: A.ui.vale })).filter(Boolean);
  if (dias.length) grupos.push(["Calendario de adviento", dias.map((it) => ({ it, label: `Día ${it.n} · ${it.titulo}` }))]);

  const N = { ...NAVIDAD, ...nav, regalos: { ...NAVIDAD.regalos, ...(nav.regalos || {}) } };
  const lista = Array.isArray(N.regalos.lista) ? N.regalos.lista : [];
  const regalos = lista.map((g, i) => itemNavidad(g, i, { year: new Date().getFullYear(), firma: N.firma, vale: N.regalos.vale })).filter(Boolean);
  if (regalos.length) grupos.push(["Regalos de Navidad", regalos.map((it) => ({ it, label: `🎁 ${it.titulo}` }))]);
  catalogo = { grupos, firma: firma || A.firma || "" };
  render();
}

const ORIGEN = { adviento: "Calendario", navidad: "Navidad", codigo: "Código", regalo: "Regalo tuyo" };
const origen = (it) => (it.origen === "codigo" && it.codigo ? `Código ${it.codigo}` : it.origen === "adviento" && it.n ? `Calendario · día ${it.n}` : ORIGEN[it.origen] || "Tesoro");
const icono = (it) => (it.zona ? "🔓" : it.premio?.piezas?.includes("cupon") ? "🎟" : it.premio?.piezas?.includes("imagen") ? "📷" : "💌");
// Fecha que gana siempre a la anterior, aunque el reloj de algún dispositivo vaya adelantado
const despues = (iso) => new Date(Math.max(Date.now(), (Date.parse(iso || "") || 0) + 1)).toISOString();

async function guardarCofre(u, patch, btn) {
  const { db, doc, setDoc } = state.fb;
  if (btn) btn.disabled = true;
  try {
    await setDoc(doc(db, "usuarios", u.id), { cofre: patch }, { merge: true });
    return true;
  } catch {
    alert("No se pudo guardar. Revisa que las reglas de Firestore nuevas estén publicadas (firestore.rules).");
    if (btn) btn.disabled = false;
    return false;
  }
}

// Lo que escribes en "Dar algo" no se pierde si llegan estadísticas nuevas mientras tanto
const borrador = { sel: "", titulo: "", texto: "" };

function cofreCard(u) {
  const c = u.cofre || {};
  const items = visibles(c);
  const quitados = c.quitados || {};
  const nombre = (u.nombre || "esta cuenta").split(" ")[0];
  const box = h("div", "acf");

  // Lo que tiene
  if (items.length) {
    const ul = h("ul", "acf__list");
    items.forEach((it) => {
      const quitar = h("button", "acf__del", "Quitar");
      quitar.type = "button";
      quitar.addEventListener("click", async () => {
        if (!confirm(`¿Quitarle “${it.titulo}” del cofre a ${nombre}?`)) return;
        const t = despues(it.dado || it.fecha);
        await guardarCofre(u, { quitados: { [it.id]: t } }, quitar);
      });
      append(
        ul,
        append(
          h("li", "acf__item"),
          h("span", "acf__ico", icono(it)),
          append(
            h("span", "acf__main"),
            h("strong", null, it.titulo || "Sin título"),
            h("small", null, [origen(it), it.dado ? "se lo diste tú" : "", it.fecha ? fmtDate(it.fecha) : ""].filter(Boolean).join(" · "))
          ),
          h("span", `acf__state${it.usado ? " is-used" : ""}`, it.usado ? "Usado" : "Sin usar"),
          quitar
        )
      );
    });
    box.append(ul);
  } else box.append(h("p", "adm__muted", "Su cofre está vacío."));

  // Dar algo
  const form = h("form", "acf__give");
  form.dataset.keep = "";
  const sel = h("select", "adm__select");
  sel.append(Object.assign(h("option", null, "✍️ Escribir un cupón nuevo"), { value: "nuevo" }));
  const porId = new Map();
  const tiene = new Set(items.map((it) => it.id));
  (catalogo?.grupos || []).forEach(([titulo, opts]) => {
    const g = Object.assign(h("optgroup"), { label: titulo });
    opts.forEach(({ it, label }) => {
      porId.set(it.id, it);
      const o = Object.assign(h("option", null, tiene.has(it.id) ? `${label} · ya lo tiene` : quitados[it.id] ? `${label} · se lo quitaste` : label), { value: it.id, disabled: tiene.has(it.id) });
      g.append(o);
    });
    sel.append(g);
  });
  sel.value = borrador.sel && porId.has(borrador.sel) && !tiene.has(borrador.sel) ? borrador.sel : "nuevo";
  const titulo = Object.assign(h("input", "acf__input"), { placeholder: "Vale por… (ej. un helado)", value: borrador.titulo, maxLength: 80 });
  const texto = Object.assign(h("textarea", "acf__input"), { placeholder: "Detalle (opcional)", value: borrador.texto, rows: 2, maxLength: 240 });
  const libres = append(h("div", "acf__free"), titulo, texto);
  const dar = Object.assign(h("button", "adm__btn", "Dar"), { type: "submit" });
  const sync = () => {
    borrador.sel = sel.value;
    borrador.titulo = titulo.value;
    borrador.texto = texto.value;
    libres.hidden = sel.value !== "nuevo";
    dar.disabled = sel.value === "nuevo" && !titulo.value.trim();
  };
  [sel, titulo, texto].forEach((n) => n.addEventListener("input", sync));
  sel.addEventListener("change", sync);
  sync();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const base = sel.value === "nuevo" ? itemRegalo({ titulo: titulo.value, texto: texto.value }, catalogo?.firma || "") : porId.get(sel.value);
    if (!base) return;
    const t = despues(quitados[base.id]);
    const item = { ...base, fecha: t, dado: t, usado: "" };
    const patch = { items: { [item.id]: item } };
    if (item.codigo) patch.codigos = { [item.codigo]: t };
    if (await guardarCofre(u, patch, dar)) Object.assign(borrador, { sel: "", titulo: "", texto: "" });
    document.activeElement?.blur?.();
    render(); // el snapshot de la cuenta también lo redibuja
  });
  append(
    form,
    h("p", "acf__label", `Dar algo a ${nombre}`),
    append(h("label", "adm__field"), h("span", "adm__muted", "Qué le das"), sel),
    libres,
    dar,
    !catalogo && h("p", "adm__muted", "Cargando códigos y cupones de las páginas…")
  );
  box.append(form);
  return box;
}

/* ---------- Render ---------- */

let pendiente = false;
export function render(data) {
  if (data) state = { ...state, ...data };
  // Mientras escribes en un formulario no se redibuja (llegan estadísticas en vivo); se hace al salir de él
  if (document.activeElement?.closest?.("[data-keep]") && app.contains(document.activeElement)) {
    if (!pendiente) {
      pendiente = true;
      document.activeElement.closest("[data-keep]").addEventListener(
        "focusout",
        () =>
          setTimeout(() => {
            pendiente = false;
            render();
          }, 0),
        { once: true }
      );
    }
    return;
  }
  const id = decodeURIComponent(location.hash.slice(1));
  const user = id && state.users.find((u) => u.id === id);

  const top = h("header", "adm__top");
  const back = Object.assign(h("a", "adm__back", user ? "← Todas las cuentas" : "← Volver"), { href: user ? "#" : "index.html" });
  append(top, back, h("span", "adm__tag", "Panel · solo admin"));
  const body = user ? detail(user) : append(h("div"), h("h1", "adm__title", "Estadísticas"), overview());
  app.replaceChildren(top, body);
}

/* ---------- Arranque ---------- */

function whenRole() {
  return window.ARI?.rol
    ? Promise.resolve(window.ARI)
    : new Promise((resolve) => document.addEventListener("ari:role", (e) => resolve(e.detail), { once: true }));
}

async function boot() {
  const ari = await whenRole();
  if (ari.rol !== "admin") return message("Solo para admins", "Esta sección es del dueño de la página.");
  const { db, collection, onSnapshot } = ari.fb;
  state.fb = ari.fb;
  let ready = 0;
  const done = () => ++ready >= 2 && render();
  onSnapshot(collection(db, "usuarios"), (snap) => {
    state.users = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    done();
    if (ready >= 2) render();
  }, () => message("No se pudieron leer las estadísticas", "Revisa que las reglas de Firestore estén publicadas (firestore.rules)."));
  onSnapshot(collection(db, "roles"), (snap) => {
    state.roles = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    done();
    if (ready >= 2) render();
  }, () => {});
  addEventListener("hashchange", () => render());
  cargarCatalogo();
}

boot();
