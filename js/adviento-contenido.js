// Contenido de respaldo del calendario de adviento (adviento.html).
// Lo que publiques desde el modo edición (cuenta admin) reemplaza esto.
//
// Cada día guarda de 1 a 3 piezas que salen de la ventana (mira js/premio.js):
//   piezas   → cuáles lleva y en qué orden: ["cupon", "nota", "imagen"] (la primera queda al frente)
//   cupon    → { titulo: "lo que vale", texto: "detalle", + diseño: forma, colores, letra… }
//   nota     → { texto: "…", + diseño }
//   imagen   → { src: "foto", pie: "…", marco: "polaroid", + diseño }
//   cancion  → la "canción del día" (solo el nombre; se ve abajo)
//   boton / enlace → opcional: un botón dentro del día (el 24 lleva al regalo de Navidad)
// Lo que no se escribe aquí sale con el diseño de siempre. (El formato anterior, con vale / mensaje / foto, también se entiende.)

const nota = (texto, cancion) => ({ piezas: ["nota"], nota: { texto }, cancion });
const vale = (titulo, texto, cancion) => ({ piezas: ["cupon"], cupon: { titulo, texto }, cancion });
// Un vale y, aparte, una notita que sale detrás
const valeYnota = (titulo, texto, cancion) => ({ piezas: ["cupon", "nota"], cupon: { titulo }, nota: { texto }, cancion });

export default {
  nombre: "Ari",
  firma: "Iván",
  anio: 2026, // diciembre de este año: la ventana N se abre el N de diciembre a las 00:00
  musica: "", // canción de fondo (ruta o subida en el modo edición); vacío = "Noche de paz" como caja musical

  intro: {
    psst: "psst… hay algo en el buzón",
    sobre: "Para Ari",
    sobreHint: "una carta para ti · tócala para abrirla",
    cartaHint: "toca la carta para leerla",
    fecha: "diciembre 2026",
    carta: "Una ventanita por cada día hasta Navidad. Abre una cada mañana, con tu café.",
    boton: "Abrir tu calendario",
    modo: "siempre", // cuándo sale sola: "siempre" (cada vez que entra a la tarjeta) o "una" (solo la primera vez)
  },

  cabecera: {
    titulo: "Para Ari",
    sub: "Calendario de adviento",
    firma: "con amor, de Iván",
  },

  ui: {
    hoy: "hoy suena:",
    cerrada: "¡Sin trampas! Esta se abre el",
    tocar: "toca la ventana para abrirla",
    sacar: "toca lo que hay adentro",
    vale: "Vale por",
    releer: "Releer la carta",
  },

  dias: [
    nota("Empieza diciembre y empieza la cuenta. Cada mañana va a haber algo nuevo aquí, solo para ti.", "All I Want for Christmas Is You · Mariah Carey"),
    vale("un chocolate caliente hecho por mí", "Con bombones. Muchos.", "Feliz Navidad · José Feliciano"),
    vale("un desayuno en la cama", "Tú solo despiértate.", "Last Christmas · Wham!"),
    nota("Hoy solo quería recordarte lo bonita que eres. Ya. Eso era todo.", "Santa Tell Me · Ariana Grande"),
    vale("una noche de película navideña", "Tú eliges la película, yo las palomitas.", "Jingle Bell Rock · Bobby Helms"),
    nota("Una cosa que me encanta de ti: lo fácil que haces que todo se sienta bien.", "Mistletoe · Justin Bieber"),
    vale("un masaje de 15 minutos", "Sin reloj de por medio.", "Rockin' Around the Christmas Tree · Brenda Lee"),
    nota("Si hoy fue un día pesado, respira. Ya casi es Navidad, y ya casi te veo.", "Let It Snow! · Dean Martin"),
    vale("una cita sorpresa", "Yo planeo todo. Tú solo dime qué día.", "It's Beginning to Look a Lot Like Christmas · Michael Bublé"),
    nota("Te debo un abrazo. Cóbramelo hoy.", "Underneath the Tree · Kelly Clarkson"),
    vale("decorar algo juntos", "Galletas, el árbol, lo que sea. Juntos.", "Holly Jolly Christmas · Burl Ives"),
    nota("Vamos a la mitad del camino. Gracias por estar en cada uno de estos días.", "Santa Baby · Eartha Kitt"),
    valeYnota("un paseo para ver luces navideñas", "Con chocolate en la mano.", "Snowman · Sia"),
    nota("Hoy te tocan tres cumplidos: eres lista, eres hermosa y eres lo mejor de mi año.", "Christmas Tree Farm · Taylor Swift"),
    vale("tu postre favorito", "Cuando quieras, donde quieras.", "White Christmas · Bing Crosby"),
    nota("Hoy empiezan las posadas. Que te toque la piñata más llena.", "Los peces en el río · villancico"),
    vale("un día en el que hago todo lo que tú quieras", "Todo. (Bueno, casi todo.)", "Campana sobre campana · villancico"),
    nota("Una semana para Navidad. Ya quiero verte abrir todo.", "Merry Christmas Everyone · Shakin' Stevens"),
    vale("un abrazo de cinco minutos", "Sin soltar.", "Wonderful Christmastime · Paul McCartney"),
    nota("Cosas que quiero hacer contigo el próximo año: todas.", "Have Yourself a Merry Little Christmas · Judy Garland"),
    valeYnota("una carta escrita a mano", "De las de verdad, en papel.", "Winter Wonderland · Darlene Love"),
    nota("Faltan dos días. Te quiero más que ayer y menos que mañana.", "Rodolfo el reno · villancico"),
    valeYnota("una foto juntos con suéteres navideños", "Feos. Mientras más feos, mejor.", "Hark! The Herald Angels Sing · villancico"),
    { ...nota("Feliz Nochebuena, mi amor. Ya puedes abrir tu regalo.", "Noche de paz · villancico"), boton: "Abrir tu regalo de Navidad", enlace: "navidad.html" },
  ],
};
