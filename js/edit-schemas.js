// Qué se puede editar en cada página además de lo que ya se edita directamente sobre ella (atributos data-ed / data-ed-img / data-ed-list).
//
// lists:    listas editables. `new` es el elemento que se agrega con "+"; `fields` son sus campos.
//           Si `new` es un texto, la lista es de textos sueltos. `fixed: true` = no se puede agregar ni quitar.
// settings: bloques del panel "Ajustes" (lo que no está a la vista o no es un texto simple).
//
// Para una página nueva: agrega aquí su entrada, ponle data-ed a los textos en el HTML y listo.
// Campo: { k | path, label, type: text | textarea | datetime | range | image | audio | spotify | list | premio }
//   premio = el editor completo de la recompensa de un día del calendario (js/premio-editor.js)

import ADVIENTO from "./adviento-contenido.js";

// Páginas a las que el admin salta desde la barra del modo edición (aunque todavía no sea "la hora").
export const PAGES = [
  ["Inicio", "index.html"],
  ["Regalo", "regalo.html"],
  ["Próximo", "proximo.html"],
  ["Adviento", "adviento.html"],
  ["Navidad", "navidad.html"],
  ["Viaje", "viaje.html"],
  ["Wrapped", "wrapped.html"],
  ["Panel", "admin.html"],
];

export default {
  regalo: {
    lists: {
      memories: {
        label: "foto",
        new: { src: "", caption: "Nuevo recuerdo", date: "Fecha", ratio: "4/5" },
        fields: [
          { k: "src", label: "Foto", type: "image" },
          { k: "caption", label: "Texto" },
          { k: "date", label: "Fecha" },
        ],
      },
      songs: {
        label: "canción",
        new: { spotify: "", cover: "", title: "Nombre de la canción", artist: "Artista", quote: "La frase que me recuerda a ti." },
        fields: [
          { k: "spotify", label: "Link de Spotify", type: "spotify", help: "En Spotify: ••• → Compartir → Copiar enlace. Se llenan solos el nombre y la portada." },
          { k: "title", label: "Canción" },
          { k: "artist", label: "Artista" },
          { k: "cover", label: "Portada", type: "image" },
          { k: "quote", label: "Frase", type: "textarea", rows: 3 },
        ],
      },
      openWhen: {
        label: "tarjeta",
        new: { title: "necesites algo", message: "Tu mensaje aquí." },
        fields: [
          { k: "title", label: "Abre cuando…" },
          { k: "message", label: "Mensaje", type: "textarea", rows: 5 },
        ],
      },
      "letter.paragraphs": { label: "párrafo", new: "Escribe aquí.", rows: 4 },
      introLines: { label: "frase", new: "Una frase nueva.", rows: 2 },
      "final.lines": { label: "frase", new: "Una frase nueva.", rows: 2 },
    },
    settings: [
      {
        title: "Nombres",
        fields: [
          { path: "herName", label: "Su nombre" },
          { path: "monogram", label: "Inicial del sello" },
          { path: "fromName", label: "Tu nombre" },
        ],
      },
      { title: "Contador", fields: [{ path: "startDate", label: "Juntos desde", type: "datetime" }] },
      { title: "Frases de la intro", fields: [{ path: "introLines", type: "list" }] },
      {
        title: "Sorpresa final",
        fields: [
          { path: "final.button", label: "Texto del botón" },
          { path: "final.lines", label: "Frases al presionarlo", type: "list" },
        ],
      },
      { title: "Secreto (✦)", fields: [{ path: "secret", type: "textarea", rows: 4 }] },
      {
        title: "Música",
        fields: [
          { path: "music.src", label: "Canción de fondo", type: "audio" },
          { path: "music.volume", label: "Volumen", type: "range" },
        ],
      },
    ],
  },

  proximo: {
    lists: {
      flores: {
        label: "flor",
        fixed: true,
        fields: [
          { k: "titulo", label: "Título" },
          { k: "texto", label: "Texto", type: "textarea", rows: 3 },
        ],
      },
      "promesas.lista": {
        label: "promesa",
        new: { titulo: "Nueva promesa", texto: "Escribe aquí." },
        fields: [
          { k: "titulo", label: "Título" },
          { k: "texto", label: "Texto", type: "textarea", rows: 3 },
        ],
      },
      "pregunta.noTextos": { label: "texto", new: "Otro texto", rows: 1 },
      "historia.momentos": {
        label: "momento",
        new: { fecha: "Fecha", titulo: "Nuevo momento", texto: "Escribe aquí.", foto: "" },
        fields: [
          { k: "fecha", label: "Fecha o etiqueta" },
          { k: "titulo", label: "Título" },
          { k: "texto", label: "Texto", type: "textarea", rows: 3 },
          { k: "foto", label: "Foto", type: "image" },
        ],
      },
      "antes.pares": {
        label: "par",
        new: { entonces: "Lo que pensé.", hoy: "Lo que pienso hoy." },
        fields: [
          { k: "entonces", label: "Entonces", type: "textarea", rows: 2 },
          { k: "hoy", label: "Hoy", type: "textarea", rows: 2 },
        ],
      },
      "ensenaste.lista": { label: "cosa", new: "Algo que me enseñaste.", rows: 2 },
      "planes.lista": {
        label: "plan",
        new: { titulo: "Nuevo plan", texto: "" },
        fields: [
          { k: "titulo", label: "Plan" },
          { k: "texto", label: "Detalle (opcional)" },
        ],
      },
      "futuro.carta": { label: "párrafo", new: "Escribe aquí.", rows: 6 },
    },
    settings: [
      {
        title: "Nombres",
        fields: [
          { path: "nombre", label: "Su nombre" },
          { path: "firma", label: "Firma" },
        ],
      },
      { title: "Frase de la intro", fields: [{ path: "frase", type: "textarea", rows: 2 }] },
      { title: "Las 5 flores", fields: [{ path: "flores", type: "list" }] },
      {
        title: "Al terminar las flores",
        fields: [
          { path: "ramo.titulo", label: "Título (después va su nombre)" },
          { path: "ramo.texto", label: "Texto", type: "textarea", rows: 2 },
        ],
      },
      {
        title: "Botones de “Lo que pensé la primera vez”",
        fields: [
          { path: "antes.entonces", label: "Botón de la izquierda" },
          { path: "antes.hoy", label: "Botón de la derecha" },
        ],
      },
      { title: "Textos del botón No", fields: [{ path: "pregunta.noTextos", type: "list" }] },
      {
        title: "Después del Sí",
        fields: [
          { path: "respuesta.grande", label: "Grande" },
          { path: "respuesta.texto", label: "Texto" },
          { path: "respuesta.extra", label: "Extra", type: "textarea", rows: 2 },
        ],
      },
    ],
  },

  adviento: {
    lists: {
      // Cada día lleva su propio editor de recompensas (js/premio-editor.js): cupón, nota y foto, solas o combinadas
      dias: { label: "día", fixed: true, wide: true, fields: [{ type: "premio", defaults: ADVIENTO.dias }] },
    },
    settings: [
      {
        title: "Nombres y año",
        fields: [
          { path: "nombre", label: "Su nombre" },
          { path: "firma", label: "Tu nombre (firma de vales y notas)" },
          { path: "anio", label: "Año (la ventana N se abre el N de diciembre)" },
        ],
      },
      {
        title: "Textos de la ventana",
        fields: [
          { path: "ui.vale", label: "Encabezado del vale" },
          { path: "ui.tocar", label: "Pista al abrir un día" },
          { path: "ui.sacar", label: "Pista con los postigos abiertos" },
          { path: "ui.cerrada", label: "Si toca una ventana que aún no toca (después va la fecha)" },
          { path: "ui.releer", label: "Enlace para releer la carta (solo sale si la intro es “solo la primera vez”)" },
        ],
      },
      {
        title: "La intro",
        fields: [
          {
            path: "intro.modo",
            label: "Cuándo le sale la intro (el buzón, el sobre y la carta)",
            type: "seg",
            def: "siempre",
            options: [
              ["siempre", "Cada vez que entra"],
              ["una", "Solo la primera vez"],
            ],
            help: "Sale sola al entrar a la tarjeta, sin botón. Al recargar o volver atrás no se repite. Los textos de la intro se editan arriba en la página.",
          },
        ],
      },
      { title: "Música", fields: [{ path: "musica", label: "Canción de fondo (si no hay, suena “Noche de paz”)", type: "audio" }] },
    ],
  },

  navidad: {
    lists: {
      adornos: {
        label: "adorno",
        fixed: true,
        fields: [
          { k: "titulo", label: "Título" },
          { k: "texto", label: "Texto", type: "textarea", rows: 3 },
        ],
      },
      "carta.parrafos": { label: "párrafo", new: "Escribe aquí.", rows: 4 },
      "regalos.lista": {
        label: "regalo",
        new: { titulo: "Algo especial", texto: "Escribe aquí cómo se canjea." },
        fields: [
          { k: "titulo", label: "Vale por…" },
          { k: "texto", label: "Detalle", type: "textarea", rows: 2 },
        ],
      },
      "santa.lista": { label: "deseo", new: "Un deseo más.", rows: 2 },
    },
    settings: [
      {
        title: "Nombres",
        fields: [
          { path: "nombre", label: "Su nombre" },
          { path: "firma", label: "Firma" },
        ],
      },
      { title: "Frase de la intro", fields: [{ path: "frase", type: "textarea", rows: 2 }] },
      { title: "Los 5 adornos del árbol", fields: [{ path: "adornos", type: "list" }] },
      {
        title: "Cuando se enciende la estrella",
        fields: [
          { path: "estrella.titulo", label: "Título (después va su nombre)" },
          { path: "estrella.texto", label: "Texto", type: "textarea", rows: 2 },
        ],
      },
      { title: "Deseos de la carta a Santa", fields: [{ path: "santa.lista", type: "list" }] },
      { title: "Música", fields: [{ path: "musica", label: "Canción de fondo (si no hay, suena “Noche de paz”)", type: "audio" }] },
    ],
  },

  viaje: {
    lists: {
      "carta.parrafos": { label: "párrafo", new: "Escribe aquí.", rows: 4 },
      "rastreo.etapas": {
        label: "etapa",
        new: { titulo: "Nueva etapa", texto: "Dónde va." },
        fields: [
          { k: "titulo", label: "Título" },
          { k: "texto", label: "Texto", type: "textarea", rows: 2 },
        ],
      },
      "viaje.paradas": {
        label: "parada",
        new: { foto: "", lugar: "Nuevo lugar", fecha: "", texto: "Lo que pasó aquí." },
        fields: [
          { k: "foto", label: "Foto", type: "image" },
          { k: "lugar", label: "Lugar" },
          { k: "fecha", label: "Cuándo" },
          { k: "texto", label: "Anécdota", type: "textarea", rows: 4 },
        ],
      },
      "final.parrafos": { label: "párrafo", new: "Escribe aquí.", rows: 3 },
    },
    settings: [
      {
        title: "Cuando ya llegó",
        fields: [
          { path: "nombre", label: "Su nombre (el del corderito)" },
          { path: "hero.foto", label: "Foto principal", type: "image" },
        ],
      },
      {
        title: "El rastreo (antes de que llegue)",
        fields: [
          { path: "rastreo.llegada", label: "Cuándo llega (texto)" },
          { path: "rastreo.etapas", type: "list", label: "Etapas. Cuál ya se ve lo eliges en la página, con el botón “Control del envío”." },
        ],
      },
      { title: "Las fotos del viaje", fields: [{ path: "viaje.paradas", type: "list" }] },
    ],
  },

  wrapped: {
    lists: {},
    settings: [{ title: "Mensaje final", fields: [{ path: "outro", label: "Mensaje", type: "textarea", rows: 4 }, { path: "firma", label: "Firma" }] }],
  },

  index: {
    lists: {
      // Códigos secretos: cada uno se edita en su propio panel (premio como una ventanita del calendario + código + zona secreta)
      codigos: {
        label: "código",
        wide: true,
        fields: [{ type: "premio", modo: "codigo" }],
        summary: (c) => {
          const code = String(c?.codigo || "").replace(/\D/g, "");
          const what = [c?.nombre, c?.zona?.titulo && `🔓 ${c.zona.titulo}`, c?.pista && `📍 ${c.pista}`].filter(Boolean).join(" · ");
          return [code.length === 6 ? code : `${code || "——"} (incompleto)`, what || "Sin título todavía"];
        },
        make: (arr) => {
          const used = new Set(arr.map((c) => String(c?.codigo || "")));
          let codigo;
          do codigo = String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
          while (used.has(codigo));
          return { codigo, nombre: "", pista: "", piezas: ["cupon"], cupon: { titulo: "" }, zona: { titulo: "", texto: "", boton: "Entrar", enlace: "" } };
        },
      },
    },
    settings: [
      { title: "Cuenta regresiva", fields: [{ path: "propuesta", label: "Fecha y hora de la propuesta", type: "datetime" }] },
      {
        title: "Navidad",
        fields: [
          { path: "navidad", label: "Cuándo se abre el regalo de Navidad", type: "datetime" },
          { path: "navidadVisible", label: "Desde cuándo se ve la tarjeta (con su cuenta regresiva)", type: "datetime" },
        ],
      },
      { title: "Algo viene en camino", fields: [{ path: "viajeVisible", label: "Desde cuándo se ve la tarjeta del buzón", type: "datetime" }] },
      { title: "Wrapped", fields: [{ path: "wrapped", label: "Cuándo se abre el Wrapped", type: "datetime" }] },
      {
        title: "Códigos secretos y cofre",
        fields: [
          {
            path: "codigos",
            type: "list",
            label: "Códigos de 6 números. Escóndelos en cualquier texto de las páginas; ella los canjea con el botón “Código” del carrusel y lo que dan se guarda en su cofre.",
          },
          { path: "cofre.firma", label: "Tu nombre (firma de los cupones de los códigos)" },
        ],
      },
    ],
  },
};
