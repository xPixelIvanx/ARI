// Todo el texto de la página de Navidad (navidad.html). Es el contenido de respaldo:
// lo que publiques desde el modo edición (cuenta admin) reemplaza esto.
//
// Música: en el modo edición > Ajustes > Música puedes subir una canción. Si no hay ninguna,
// suena "Noche de paz" en caja musical, generada por el navegador (no necesita archivos).

export default {
  nombre: "Ari",
  firma: "— Iván",

  // Intro: el árbol apagado. Cada toque cuelga un adorno y revela uno de estos regalos.
  frase: "Este año me diste cinco regalos que no caben debajo de ningún árbol.",
  adornos: [
    { titulo: "Tu tiempo", texto: "Cada rato que me diste, aunque estuvieras cansada, fue el mejor regalo." },
    { titulo: "Tu paciencia", texto: "Con mis tardanzas, mis chistes malos y mis días raros." },
    { titulo: "Tus abrazos", texto: "Los que arreglan cualquier día, por malo que haya sido." },
    { titulo: "Un “sí”", texto: "El más bonito que me han dicho en la vida." },
    { titulo: "A ti", texto: "Lo más bonito que me pasó este año fuiste tú." },
  ],
  // Cuando se enciende la estrella
  estrella: {
    titulo: "Feliz Navidad",
    texto: "Ahora me toca a mí darte algo.",
  },
  ui: {
    hint: "Toca el árbol",
    otro: "Toca otra vez",
    entrar: "Abrir",
    heroSub: "Nuestra primera Navidad juntos.",
    para: "Feliz Navidad",
  },

  // Carta (con estampilla y matasellos)
  carta: {
    titulo: "Una carta de Navidad",
    texto: "Para leerse con un chocolate caliente.",
    sello: "Nochebuena 2026",
    saludo: "Ari:",
    parrafos: [
      "Es nuestra primera Navidad juntos y quería que tuviera algo hecho a mano, como todo lo que te hago.",
      "Este año pasaron muchas cosas, pero la mejor de todas llegó contigo. Gracias por cada plática, cada risa y cada día que decidiste quedarte.",
      "No sé qué traiga el próximo año, pero sé que lo quiero contigo: en las fiestas, en los días normales y en los que no salgan como esperamos.",
      "Feliz Navidad, mi amor. Te amo.",
    ],
  },

  // Regalos debajo del árbol: cada caja guarda un vale
  regalos: {
    titulo: "Debajo del árbol",
    texto: "Toca cada regalo para abrirlo. Son vales y no caducan.",
    vale: "Vale por",
    lista: [
      { titulo: "Una cita sorpresa", texto: "Yo planeo todo. Tú solo dime qué día." },
      { titulo: "Un maratón de películas navideñas", texto: "Con cobijas, palomitas y cero celulares." },
      { titulo: "Un chocolate caliente hecho por mí", texto: "Con bombones. Muchos bombones." },
      { titulo: "Un abrazo de cinco minutos", texto: "Canjeable cuando quieras. Sin preguntas." },
    ],
    cierre: "Ya abriste todos. El mejor regalo sigue siendo el que no cabe en una caja.",
  },

  // Carta a Santa: al final se tacha todo
  santa: {
    titulo: "Mi carta a Santa",
    texto: "Este año me porté bien (casi siempre).",
    saludo: "Querido Santa, esta Navidad quiero:",
    lista: [
      "Ver muchas películas con ella, abrazados.",
      "Más fotos juntos (aunque diga que sale mal).",
      "Conocer lugares nuevos a su lado.",
      "Que nunca se acaben nuestras pláticas hasta tarde.",
      "Que el próximo año sea todavía mejor que este.",
    ],
    cierre: "P. D. Pensándolo bien, olvida la lista.",
    cierreTexto: "Lo único que de verdad quería ya lo tengo: a ella.",
  },

  // La esfera de nieve: se agita para descubrir el mensaje de adentro
  esfera: {
    titulo: "Agita la esfera",
    texto: "Hay algo escondido adentro.",
    dentro: "Te amo",
    hint: "Toca la esfera para agitarla",
  },

  // Lo que aparece al descubrir la esfera
  final: {
    grande: "Feliz Navidad, mi amor",
    texto: "Gracias por ser mi regalo favorito de este año.",
  },

  // Canción de fondo (opcional). Vacío = "Noche de paz" en caja musical.
  musica: "",
};
