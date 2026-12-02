// Contenido de respaldo del calendario de adviento (adviento.html).
// Lo que publiques desde el modo edición (cuenta admin) reemplaza esto.
//
// Cada día tiene:
//   vale     → si tiene texto, la ventana guarda un vale: "Vale por …" (déjalo vacío para una notita)
//   mensaje  → la notita (o una línea chiquita debajo del vale)
//   foto     → opcional, se ve en la notita
//   cancion  → la "canción del día" (solo el nombre; se ve abajo)
//   boton / enlace → opcional: un botón dentro del día (el 24 lleva al regalo de Navidad)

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
    { vale: "", mensaje: "Empieza diciembre y empieza la cuenta. Cada mañana va a haber algo nuevo aquí, solo para ti.", foto: "", cancion: "All I Want for Christmas Is You · Mariah Carey" },
    { vale: "un chocolate caliente hecho por mí", mensaje: "Con bombones. Muchos.", foto: "", cancion: "Feliz Navidad · José Feliciano" },
    { vale: "un desayuno en la cama", mensaje: "Tú solo despiértate.", foto: "", cancion: "Last Christmas · Wham!" },
    { vale: "", mensaje: "Hoy solo quería recordarte lo bonita que eres. Ya. Eso era todo.", foto: "", cancion: "Santa Tell Me · Ariana Grande" },
    { vale: "una noche de película navideña", mensaje: "Tú eliges la película, yo las palomitas.", foto: "", cancion: "Jingle Bell Rock · Bobby Helms" },
    { vale: "", mensaje: "Una cosa que me encanta de ti: lo fácil que haces que todo se sienta bien.", foto: "", cancion: "Mistletoe · Justin Bieber" },
    { vale: "un masaje de 15 minutos", mensaje: "Sin reloj de por medio.", foto: "", cancion: "Rockin' Around the Christmas Tree · Brenda Lee" },
    { vale: "", mensaje: "Si hoy fue un día pesado, respira. Ya casi es Navidad, y ya casi te veo.", foto: "", cancion: "Let It Snow! · Dean Martin" },
    { vale: "una cita sorpresa", mensaje: "Yo planeo todo. Tú solo dime qué día.", foto: "", cancion: "It's Beginning to Look a Lot Like Christmas · Michael Bublé" },
    { vale: "", mensaje: "Te debo un abrazo. Cóbramelo hoy.", foto: "", cancion: "Underneath the Tree · Kelly Clarkson" },
    { vale: "decorar algo juntos", mensaje: "Galletas, el árbol, lo que sea. Juntos.", foto: "", cancion: "Holly Jolly Christmas · Burl Ives" },
    { vale: "", mensaje: "Vamos a la mitad del camino. Gracias por estar en cada uno de estos días.", foto: "", cancion: "Santa Baby · Eartha Kitt" },
    { vale: "un paseo para ver luces navideñas", mensaje: "Con chocolate en la mano.", foto: "", cancion: "Snowman · Sia" },
    { vale: "", mensaje: "Hoy te tocan tres cumplidos: eres lista, eres hermosa y eres lo mejor de mi año.", foto: "", cancion: "Christmas Tree Farm · Taylor Swift" },
    { vale: "tu postre favorito", mensaje: "Cuando quieras, donde quieras.", foto: "", cancion: "White Christmas · Bing Crosby" },
    { vale: "", mensaje: "Hoy empiezan las posadas. Que te toque la piñata más llena.", foto: "", cancion: "Los peces en el río · villancico" },
    { vale: "un día en el que hago todo lo que tú quieras", mensaje: "Todo. (Bueno, casi todo.)", foto: "", cancion: "Campana sobre campana · villancico" },
    { vale: "", mensaje: "Una semana para Navidad. Ya quiero verte abrir todo.", foto: "", cancion: "Merry Christmas Everyone · Shakin' Stevens" },
    { vale: "un abrazo de cinco minutos", mensaje: "Sin soltar.", foto: "", cancion: "Wonderful Christmastime · Paul McCartney" },
    { vale: "", mensaje: "Cosas que quiero hacer contigo el próximo año: todas.", foto: "", cancion: "Have Yourself a Merry Little Christmas · Judy Garland" },
    { vale: "una carta escrita a mano", mensaje: "De las de verdad, en papel.", foto: "", cancion: "Winter Wonderland · Darlene Love" },
    { vale: "", mensaje: "Faltan dos días. Te quiero más que ayer y menos que mañana.", foto: "", cancion: "Rodolfo el reno · villancico" },
    { vale: "una foto juntos con suéteres navideños", mensaje: "Feos. Mientras más feos, mejor.", foto: "", cancion: "Hark! The Herald Angels Sing · villancico" },
    { vale: "", mensaje: "Feliz Nochebuena, mi amor. Ya puedes abrir tu regalo.", foto: "", cancion: "Noche de paz · villancico", boton: "Abrir tu regalo de Navidad", enlace: "navidad.html" },
  ],
};
