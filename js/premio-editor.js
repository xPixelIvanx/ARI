// Editor de recompensas del modo edición: js/edit.js lo abre dentro del panel de cada día del calendario.
//
// Una ventana lleva de 1 a 3 piezas —cupón, nota y foto— y cada una se diseña por separado: textos, forma, colores, letra…
// Lo que se toca se ve al instante en la vista previa de arriba y en el calendario (js/premio.js dibuja las dos igual).
// `api` lo entrega edit.js: { h, get, put, set, checkpoint, pickImage, open }.

import { resolveMedia } from "./content.js";
import { ADORNOS, BASE, BORDES, DISENO, FORMAS, FUENTES, ICONOS, MARCOS, NOMBRES, PALETAS, TEXTURAS, TIPOS, cartaDe, diaDe, estaVacia } from "./premio.js";

const ICONO = { cupon: "🎟️", nota: "💌", imagen: "🖼️" };
// Para qué sirve cada color en cada pieza
const COLORES = {
  cupon: [
    ["fondo", "Fondo"],
    ["tinta", "Textos"],
    ["acento", "Título y borde"],
  ],
  nota: [
    ["fondo", "Papel"],
    ["tinta", "Letras"],
    ["acento", "Orilla y adornos"],
  ],
  imagen: [
    ["fondo", "Marco"],
    ["tinta", "Pie de foto"],
    ["acento", "Cinta y adornos"],
  ],
};
const PROPORCIONES = [
  ["4/5", "Vertical"],
  ["1/1", "Cuadrada"],
  ["3/2", "Horizontal"],
];

// "#abc" → "#aabbcc" (los selectores de color solo entienden los de 6 dígitos)
const hex = (v) => {
  const s = String(v || "")
    .trim()
    .toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}` : "#000000";
};

function ensureCss() {
  if (document.querySelector('link[href$="premio.css"]')) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "css/premio.css";
  document.head.append(link);
}

export function premioEditor(api, base, field = {}) {
  const { h } = api;
  ensureCss();

  const parent = base.split(".").slice(0, -1).join("."); // "dias" o "codigos"
  const index = Number(base.split(".").pop());
  const fallback = field.defaults?.[index] || {};
  // modo "codigo": el premio de un código secreto del carrusel (en vez de "Día" lleva la pestaña del código y su zona secreta)
  const esCodigo = field.modo === "codigo";
  const total = esCodigo ? (api.get(parent) || []).length : field.defaults?.length || 24;
  const unidad = esCodigo ? ["código", "códigos"] : ["día", "días"];

  // El día se completa (formato nuevo, todas las piezas con su diseño) sin marcar el borrador como cambiado; lo demás (código, zona…) se conserva.
  api.put(base, { ...(api.get(base) || {}), ...diaDe(api.get(base), fallback) });

  const day = () => api.get(base);
  const path = (tipo, key) => `${base}.${tipo}.${key}`;
  const val = (p) => api.get(p);
  const ctx = () => ({ n: index + 1, UI: api.get("ui") || {}, firma: api.get("firma") || api.get("cofre.firma") || "", editing: true });

  let tab = day().piezas[0]; // "cupon" | "nota" | "imagen" | "dia"
  const opened = new Set(["texto", "foto", "dia"]); // secciones abiertas (se conservan al cambiar de pestaña)

  /* ---------- Escribir, avisar y repintar ---------- */

  let frame = 0;
  const repaint = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => (drawStage(), drawTabs()));
  };
  const write = (p, v) => {
    api.set(p, v);
    repaint();
  };

  const msg = h("p", { class: "pe-msg", role: "status", "aria-live": "polite" });
  let msgTimer = 0;
  function say(text) {
    clearTimeout(msgTimer);
    msg.textContent = text;
    msg.classList.toggle("is-on", !!text);
    if (text) msgTimer = setTimeout(() => say(""), 4200);
  }

  /* ---------- Controles ---------- */

  const label = (text) => h("span", { class: "ed-label" }, text);

  // Una sección que se abre y se cierra
  function sec(id, title, ...kids) {
    const d = h("details", { class: "pe-sec" }, h("summary", {}, title), h("div", { class: "pe-sec__body" }, ...kids));
    d.open = opened.has(id);
    d.addEventListener("toggle", () => (d.open ? opened.add(id) : opened.delete(id)));
    return d;
  }

  function textAt(p, title, { rows = 0, placeholder = "", help = "", max = 0 } = {}) {
    const input = rows ? h("textarea", { rows }) : h("input", { type: "text", autocomplete: "off" });
    input.value = val(p) ?? "";
    if (placeholder) input.placeholder = placeholder;
    if (max) input.maxLength = max;
    input.addEventListener("focus", api.checkpoint);
    input.addEventListener("input", () => write(p, input.value));
    return h("label", { class: "ed-field" }, label(title), input, help && h("span", { class: "ed-help" }, help));
  }
  const text = (tipo, key, title, opts) => textAt(path(tipo, key), title, opts);

  // Botones de opción (uno solo activo). `after` = qué hacer después (por defecto, repintar los botones).
  function seg(tipo, key, options, title, after) {
    const p = path(tipo, key);
    const row = h("div", { class: "ed-seg" });
    const draw = () =>
      row.replaceChildren(
        ...options.map(([v, name]) =>
          h(
            "button",
            {
              type: "button",
              class: "ed-btn ed-btn--ghost ed-btn--sm",
              "aria-pressed": String(val(p) === v),
              onclick: () => {
                api.checkpoint();
                write(p, v);
                after ? after() : draw();
              },
            },
            name
          )
        )
      );
    draw();
    return h("div", { class: "ed-field" }, label(title), row);
  }

  function toggle(tipo, key, title, help) {
    const p = path(tipo, key);
    const input = h("input", { type: "checkbox" });
    input.checked = !!val(p);
    input.addEventListener("change", () => {
      api.checkpoint();
      write(p, input.checked);
    });
    return h("label", { class: "pe-switch" }, h("span", { class: "pe-switch__text" }, title, help && h("small", {}, help)), input, h("span", { class: "pe-switch__track", "aria-hidden": "true" }));
  }

  function range(tipo, key, title, { min, max, step, def, fmt }) {
    const p = path(tipo, key);
    const input = h("input", { type: "range", min, max, step });
    const out = h("output", { class: "pe-out" });
    const cur = () => (Number.isFinite(Number(val(p))) && val(p) !== "" && val(p) != null ? Number(val(p)) : def);
    const show = (v) => ((input.value = v), (out.textContent = fmt(v)));
    show(cur());
    input.addEventListener("pointerdown", api.checkpoint);
    input.addEventListener("keydown", api.checkpoint);
    input.addEventListener("input", () => {
      out.textContent = fmt(Number(input.value));
      write(p, Number(input.value));
    });
    const reset = h("button", { type: "button", class: "pe-reset", title: "Valor original", "aria-label": "Volver al valor original" }, "↺");
    reset.addEventListener("click", () => {
      api.checkpoint();
      show(def);
      write(p, def);
    });
    return h("div", { class: "ed-field" }, label(title), h("div", { class: "pe-range" }, input, out, reset));
  }

  const tamano = (tipo, title = "Tamaño de la letra") => range(tipo, "tamano", title, { min: 0.7, max: 1.5, step: 0.05, def: 1, fmt: (v) => `${Math.round(v * 100)}%` });
  const giro = (tipo) => range(tipo, "giro", "Inclinación", { min: -10, max: 10, step: 1, def: BASE[tipo].giro ?? 0, fmt: (v) => `${v > 0 ? "+" : ""}${v}°` });

  // Tipos de letra, cada uno escrito con su propia letra
  function fontPicker(tipo) {
    const p = path(tipo, "fuente");
    const row = h("div", { class: "pe-fonts" });
    const draw = () =>
      row.replaceChildren(
        ...Object.entries(FUENTES).map(([key, f]) =>
          h(
            "button",
            {
              type: "button",
              class: "pe-font",
              "aria-pressed": String(val(p) === key),
              onclick: () => {
                api.checkpoint();
                write(p, key);
                draw();
              },
            },
            h("span", { class: "pe-font__aa", style: `font-family:${f.css}` }, "Aa"),
            h("span", { class: "pe-font__name" }, f.nombre)
          )
        )
      );
    draw();
    return h("div", { class: "ed-field" }, label("Tipo de letra"), row);
  }

  // Paletas ya armadas + los tres colores sueltos
  function colors(tipo) {
    const cpath = path(tipo, "colores");
    const presets = [{ nombre: "Original", ...BASE[tipo].colores }, ...PALETAS];
    const cur = () => val(cpath) || {};
    const same = (p) => ["fondo", "tinta", "acento"].every((k) => hex(cur()[k]) === hex(p[k]));
    const swatches = h("div", { class: "pe-swatches", role: "group", "aria-label": "Paletas de colores" });
    const inputs = {};
    const sync = () => [...swatches.children].forEach((b, i) => b.setAttribute("aria-pressed", String(same(presets[i]))));

    presets.forEach((p) =>
      swatches.append(
        h("button", {
          type: "button",
          class: "pe-sw",
          title: p.nombre,
          "aria-label": p.nombre,
          "aria-pressed": "false",
          style: `--f:${p.fondo};--t:${p.tinta};--a:${p.acento}`,
          onclick: () => {
            api.checkpoint();
            write(cpath, { fondo: p.fondo, tinta: p.tinta, acento: p.acento });
            Object.entries(inputs).forEach(([k, input]) => (input.value = hex(p[k])));
            sync();
          },
        })
      )
    );
    const row = h(
      "div",
      { class: "pe-colors" },
      ...COLORES[tipo].map(([k, name]) => {
        const input = h("input", { type: "color", "aria-label": name });
        inputs[k] = input;
        input.value = hex(cur()[k]);
        input.addEventListener("pointerdown", api.checkpoint);
        input.addEventListener("focus", api.checkpoint);
        input.addEventListener("input", () => {
          write(`${cpath}.${k}`, input.value);
          sync();
        });
        return h("label", { class: "pe-color" }, input, h("span", {}, name));
      })
    );
    sync();
    return h("div", { class: "pe-fieldset" }, label("Paletas"), swatches, label("O elige cada color"), row);
  }

  // Icono del cupón: unos cuantos ya listos o el que quieras pegar
  function iconPicker() {
    const p = path("cupon", "icono");
    const input = h("input", { type: "text", class: "pe-emoji__input", maxlength: "12", placeholder: "…o pega otro icono", "aria-label": "Otro icono", autocomplete: "off" });
    input.value = val(p) || "";
    const row = h("div", { class: "pe-emoji" });
    const draw = () =>
      row.replaceChildren(
        h("button", { type: "button", class: "pe-emoji__btn", "aria-pressed": String(!val(p)), "aria-label": "Sin icono", onclick: () => pick("") }, "∅"),
        ...ICONOS.map((e) => h("button", { type: "button", class: "pe-emoji__btn", "aria-pressed": String(val(p) === e), onclick: () => pick(e) }, e))
      );
    const pick = (e) => {
      api.checkpoint();
      write(p, e);
      input.value = e;
      draw();
    };
    input.addEventListener("input", () => {
      write(p, input.value.trim());
      draw();
    });
    draw();
    return h("div", { class: "ed-field" }, label("Icono arriba del título"), row, input);
  }

  // La foto: elegir, cambiar o quitar
  function photoField() {
    const src = path("imagen", "src");
    const thumb = h("img", { class: "ed-thumb", alt: "" });
    const pick = h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm" }, "Elegir foto");
    const del = h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm" }, "Quitar");
    resolveMedia(val(src)).then((url) => {
      thumb.src = url || "";
      thumb.hidden = !url;
      del.hidden = !url;
      pick.textContent = url ? "Cambiar foto" : "Elegir foto";
    });
    pick.addEventListener("click", async () => {
      const picked = await api.pickImage(1600);
      if (!picked) return;
      api.checkpoint();
      write(src, picked.id);
      write(path("imagen", "orig"), picked.ratio); // la forma original de la foto (para poder volver a ella)
      write(path("imagen", "ratio"), picked.ratio);
      drawPane();
    });
    del.addEventListener("click", () => {
      api.checkpoint();
      write(src, "");
      drawPane();
    });
    return h("div", { class: "ed-field" }, label("Foto"), thumb, h("div", { class: "ed-seg" }, pick, del));
  }

  // Forma de la foto: como es, vertical, cuadrada u horizontal (se recorta para llenar el marco)
  function ratioPicker() {
    const p = path("imagen", "ratio");
    const orig = val(path("imagen", "orig"));
    const options = [...(orig ? [[orig, "Como es"]] : []), ...PROPORCIONES.filter(([v]) => v !== orig)];
    const row = h("div", { class: "ed-seg" });
    const draw = () =>
      row.replaceChildren(
        ...options.map(([v, name]) =>
          h(
            "button",
            {
              type: "button",
              class: "ed-btn ed-btn--ghost ed-btn--sm",
              "aria-pressed": String(val(p) === v),
              onclick: () => {
                api.checkpoint();
                write(p, v);
                draw();
              },
            },
            name
          )
        )
      );
    draw();
    return h("div", { class: "ed-field" }, label("Forma de la foto"), row);
  }

  /* ---------- Acciones de cada pieza ---------- */

  // El diseño de esta pieza vuelve al de siempre (los textos y la foto no se tocan)
  function resetDesign(tipo) {
    api.checkpoint();
    DISENO[tipo].forEach((k) => write(path(tipo, k), structuredClone(BASE[tipo][k] ?? (k === "tamano" ? 1 : ""))));
    say("Listo: volvió al diseño original.");
    drawPane();
  }

  // Copia el diseño de esta pieza a la misma pieza de los demás días (los textos y las fotos no cambian)
  function applyAll(tipo) {
    if (!confirm(`¿Usar este diseño de ${NOMBRES[tipo].toLowerCase()} en los otros ${total - 1} ${unidad[1]}? Los textos y las fotos no cambian.`)) return;
    api.checkpoint();
    const dias = api.get(parent);
    const mine = day()[tipo];
    for (let j = 0; j < total; j++) {
      if (j === index) continue;
      const d = dias[j];
      // Un día que aún no está en el formato nuevo se completa antes, para que no se pierda nada
      const full = Array.isArray(d?.piezas) ? d : diaDe(d, field.defaults?.[j]);
      full[tipo] = { ...(full[tipo] || {}), ...Object.fromEntries(DISENO[tipo].filter((k) => k in mine).map((k) => [k, structuredClone(mine[k])])) };
      dias[j] = full;
    }
    write(parent, dias);
    say(`Listo: el diseño se copió a los otros ${total - 1} ${unidad[1]}.`);
  }

  const actions = (tipo) =>
    h(
      "div",
      { class: "pe-actions" },
      h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm", onclick: () => resetDesign(tipo) }, "↺ Volver al diseño original"),
      total > 1 && h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm", onclick: () => applyAll(tipo) }, `⧉ Usar este diseño en los otros ${total - 1} ${unidad[1]}`)
    );

  /* ---------- Una pestaña por pieza ---------- */

  function paneCupon() {
    const boleto = day().cupon.forma === "boleto";
    const { UI, firma } = ctx();
    return [
      sec(
        "texto",
        "Texto",
        text("cupon", "titulo", "Lo que vale", { rows: 2, placeholder: "un desayuno en la cama" }),
        text("cupon", "texto", "Detalle (opcional)", { rows: 2, placeholder: "Tú solo despiértate." }),
        text("cupon", "encabezado", "Encabezado de arriba", { placeholder: UI.vale || "Vale por", help: "Vacío = el de Ajustes." }),
        text("cupon", "firma", "Firma", { placeholder: `de ${firma}`.trim() }),
        text("cupon", "vence", "Letra chica (opcional)", { placeholder: "Válido todo el año · no acumulable" }),
        iconPicker()
      ),
      sec(
        "forma",
        "Forma y borde",
        seg("cupon", "forma", FORMAS, "Forma", drawPane),
        seg("cupon", "borde", BORDES, "Borde"),
        seg("cupon", "textura", TEXTURAS, "Dibujo del fondo"),
        boleto && toggle("cupon", "numero", "Numerarlo", `Sale “No. ${String(index + 1).padStart(2, "0")}” en el talón de la izquierda.`),
        boleto && text("cupon", "lado", "Texto del talón de la derecha", { placeholder: "Vale ♥", max: 18 }),
        toggle("cupon", "brillo", "Brillo metálico", "Un destello que cruza el cupón.")
      ),
      sec("colores", "Colores", colors("cupon")),
      sec("letra", "Letra", fontPicker("cupon"), tamano("cupon"), giro("cupon")),
      actions("cupon"),
    ];
  }

  function paneNota() {
    const { firma } = ctx();
    return [
      sec("texto", "Texto", text("nota", "texto", "Mensaje", { rows: 5, placeholder: "Escribe aquí tu nota…" }), text("nota", "firma", "Firma", { placeholder: `— ${firma}`.trim() })),
      sec(
        "papel",
        "Papel",
        seg(
          "nota",
          "borde",
          [
            ["feston", "Festón"],
            ["liso", "Liso"],
          ],
          "Borde"
        ),
        seg(
          "nota",
          "alinea",
          [
            ["centro", "Centrado"],
            ["izquierda", "A la izquierda"],
          ],
          "Alineación"
        ),
        toggle("nota", "lineas", "Papel con renglones"),
        seg("nota", "adorno", ADORNOS, "Adorno")
      ),
      sec("colores", "Colores", colors("nota")),
      sec("letra", "Letra", fontPicker("nota"), tamano("nota"), giro("nota")),
      actions("nota"),
    ];
  }

  function paneImagen() {
    return [
      sec("foto", "Foto", photoField(), text("imagen", "pie", "Pie de foto (opcional)", { placeholder: "nuestra primera foto" }), ratioPicker()),
      sec("marco", "Marco", seg("imagen", "marco", MARCOS, "Marco"), seg("imagen", "adorno", ADORNOS, "Adorno")),
      sec("colores", "Colores", colors("imagen")),
      sec("letra", "Letra del pie", fontPicker("imagen"), tamano("imagen", "Tamaño del pie"), giro("imagen")),
      actions("imagen"),
    ];
  }

  function paneDia() {
    return [
      sec(
        "dia",
        "El día",
        textAt(`${base}.cancion`, "Canción del día", { placeholder: "Título · Artista", help: "Sale abajo cuando se abre la ventana." }),
        textAt(`${base}.boton`, "Botón dentro del día (opcional)", { placeholder: "Abrir tu regalo de Navidad" }),
        textAt(`${base}.enlace`, "A dónde lleva el botón", { placeholder: "navidad.html", help: "Una página del sitio (navidad.html) o un link completo." })
      ),
    ];
  }

  // El código secreto: sus 6 números, cómo se llama, dónde lo escondiste y la zona secreta que abre (opcional)
  const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");
  function codigoInfo(v) {
    const c = soloDigitos(v);
    if (c.length !== 6) return { ok: false, text: `Le faltan números: lleva ${c.length} de 6.` };
    const otros = (api.get(parent) || []).filter((x, j) => j !== index && soloDigitos(x?.codigo) === c);
    if (otros.length) return { ok: false, text: "Ese código ya lo usa otro. Cambia algún número." };
    return { ok: true, text: "✓ Listo para esconderlo." };
  }
  const azar = () => {
    const usados = new Set((api.get(parent) || []).map((x) => soloDigitos(x?.codigo)));
    let c;
    do c = String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
    while (usados.has(c));
    return c;
  };
  function codeField() {
    const p = `${base}.codigo`;
    const input = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: "6", class: "pe-code", "aria-label": "Código de 6 números" });
    const info = h("span", { class: "ed-help" });
    const show = () => {
      const r = codigoInfo(input.value);
      info.textContent = r.text;
      info.style.color = r.ok ? "" : "#b3261e";
      drawTabs();
    };
    input.value = soloDigitos(val(p));
    input.addEventListener("focus", api.checkpoint);
    input.addEventListener("input", () => {
      input.value = soloDigitos(input.value).slice(0, 6);
      write(p, input.value);
      show();
    });
    const dice = h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm", onclick: () => (api.checkpoint(), (input.value = azar()), write(p, input.value), show()) }, "🎲 Otro al azar");
    queueMicrotask(show);
    return h("div", { class: "ed-field" }, label("Código (6 números)"), h("div", { class: "ed-seg" }, input, dice), info);
  }
  function paneCodigo() {
    return [
      sec(
        "dia",
        "El código",
        codeField(),
        textAt(`${base}.nombre`, "Título cuando lo encuentra", { placeholder: "¡Un tesoro escondido!", help: "Sale arriba de su premio y en su cofre." }),
        textAt(`${base}.pista`, "Dónde lo escondiste (solo lo ves tú)", { placeholder: "En la nota del día 7", help: "Escribe los 6 números en cualquier texto de las páginas: una nota, un cupón, un pie de foto…" })
      ),
      sec(
        "zona",
        "Zona secreta (opcional)",
        h("p", { class: "ed-help" }, "Si le pones título, al canjear el código aparece una tarjeta secreta nueva en el carrusel."),
        textAt(`${base}.zona.titulo`, "Título de la tarjeta", { placeholder: "Nuestro lugar" }),
        textAt(`${base}.zona.texto`, "Texto", { rows: 2, placeholder: "Algo que solo tú y yo sabemos." }),
        textAt(`${base}.zona.boton`, "Botón", { placeholder: "Entrar" }),
        textAt(`${base}.zona.enlace`, "A dónde lleva el botón (opcional)", { placeholder: "regalo.html o un link completo" })
      ),
    ];
  }

  /* ---------- Armado ---------- */

  const nav = h(
    "div",
    { class: "pe-nav" },
    h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm", "aria-label": `${unidad[0]} anterior`, disabled: index <= 0, onclick: () => api.open(parent, index - 1) }, "‹ Anterior"),
    h("span", { class: "pe-nav__date" }, esCodigo ? `Código ${index + 1} de ${total}` : `${index + 1} de diciembre`),
    h("button", { type: "button", class: "ed-btn ed-btn--ghost ed-btn--sm", "aria-label": `${unidad[0]} siguiente`, disabled: index >= total - 1, onclick: () => api.open(parent, index + 1) }, "Siguiente ›")
  );

  // Qué piezas salen de la ventana y en qué orden
  const piecesBox = h("div", { class: "pe-box" });
  function setPieces(next, focus) {
    api.checkpoint();
    write(`${base}.piezas`, next);
    tab = focus || (next.includes(tab) || tab === "dia" ? tab : next[0]);
    drawPieces();
    drawTabs();
    drawPane();
  }
  function togglePiece(tipo) {
    const cur = day().piezas;
    if (!cur.includes(tipo)) return setPieces([...cur, tipo], tipo);
    if (cur.length === 1) return say(esCodigo ? "Cada código necesita al menos una cosa (puede quedar vacía si solo abre una zona secreta)." : "Cada ventana necesita al menos una cosa adentro.");
    setPieces(cur.filter((t) => t !== tipo));
  }
  function move(tipo, delta) {
    const cur = [...day().piezas];
    const i = cur.indexOf(tipo);
    const j = i + delta;
    if (j < 0 || j >= cur.length) return;
    [cur[i], cur[j]] = [cur[j], cur[i]];
    setPieces(cur);
  }
  function drawPieces() {
    const cur = day().piezas;
    piecesBox.replaceChildren(
      ...[
        label(esCodigo ? "¿Qué le da este código?" : "¿Qué sale de esta ventana?"),
        h(
          "div",
          { class: "pe-pieces" },
          ...TIPOS.map((t) => {
            const on = cur.includes(t);
            return h(
              "button",
              { type: "button", class: "pe-piece", "aria-pressed": String(on), onclick: () => togglePiece(t) },
              h("span", { class: "pe-piece__icon", "aria-hidden": "true" }, ICONO[t]),
              h("span", {}, NOMBRES[t]),
              h("span", { class: "pe-piece__mark", "aria-hidden": "true" }, on ? "✓" : "＋")
            );
          })
        ),
        cur.length > 1 &&
          h(
            "div",
            { class: "pe-order" },
            label("Orden: la primera queda al frente"),
            h(
              "div",
              { class: "pe-order__row" },
              ...cur.map((t, k) =>
                h(
                  "span",
                  { class: "pe-order__item" },
                  h("button", { type: "button", class: "pe-mv", "aria-label": `${NOMBRES[t]} antes`, disabled: k === 0, onclick: () => move(t, -1) }, "‹"),
                  h("b", {}, `${k + 1}. ${NOMBRES[t]}`),
                  h("button", { type: "button", class: "pe-mv", "aria-label": `${NOMBRES[t]} después`, disabled: k === cur.length - 1, onclick: () => move(t, 1) }, "›")
                )
              )
            )
          ),
      ].filter(Boolean)
    );
  }

  // La vista previa (siempre a la vista) y las pestañas
  const stage = h("div", { class: "pe-stage", "aria-label": "Vista previa" });
  const tabs = h("div", { class: "pe-tabs", role: "tablist" });
  const pane = h("div", { class: "pe-pane" });

  function drawStage() {
    const tipos = tab === "dia" ? day().piezas : [tab];
    const cards = tipos.map((t) => cartaDe(t, day()[t], ctx()));
    stage.replaceChildren(...cards);
    // Cada tarjeta se achica lo necesario para caber entera (se mide al tamaño natural)
    const W = stage.clientWidth - 28;
    const H = stage.clientHeight - 24;
    if (W <= 0 || H <= 0) return;
    const slot = (W - 12 * (cards.length - 1)) / cards.length;
    cards.forEach((c) => {
      c.style.zoom = "1";
      const r = c.getBoundingClientRect();
      c.style.zoom = Math.min(1, slot / r.width, H / r.height).toFixed(3);
    });
  }

  function drawTabs() {
    const items = [...day().piezas.map((t) => [t, NOMBRES[t], estaVacia(t, day()[t])]), ["dia", esCodigo ? "Código" : "Día", esCodigo && !codigoInfo(day().codigo).ok]];
    if (!items.some(([t]) => t === tab)) tab = items[0][0];
    tabs.replaceChildren(
      ...items.map(([t, name, empty]) =>
        h(
          "button",
          {
            type: "button",
            role: "tab",
            class: "pe-tab",
            "aria-selected": String(t === tab),
            onclick: () => {
              tab = t;
              drawTabs();
              drawPane();
              drawStage();
            },
          },
          t === "dia" ? (esCodigo ? "🔑 " : "♫ ") : `${ICONO[t]} `,
          name,
          empty && h("i", { class: "pe-tab__dot", title: t === "dia" ? "Falta el código" : "Está vacía: ella no la verá" })
        )
      )
    );
  }

  function drawPane() {
    pane.replaceChildren(...(tab === "cupon" ? paneCupon() : tab === "nota" ? paneNota() : tab === "imagen" ? paneImagen() : esCodigo ? paneCodigo() : paneDia()));
  }

  drawPieces();
  drawTabs();
  drawPane();
  new ResizeObserver(() => drawStage()).observe(stage); // también la dibuja la primera vez, cuando ya tiene tamaño

  return h("div", { class: "pe" }, nav, piecesBox, h("div", { class: "pe-sticky" }, stage, tabs), msg, pane);
}
