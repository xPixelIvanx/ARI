// Textos por defecto de "Algo viene en camino" (viaje.html). Todo se cambia en el modo edición de la cuenta admin.
//
// Dos fases:
//   1. Antes de que llegue: un buzón en el campo y una carta sin firma. Ella sabe que algo viene, pero no qué.
//   2. Cuando llega (el admin pica "Liberar la página"): una caja, el nombre y su diario de viaje con fotos.

export default {
  nombre: "Cedarean Deleon Lamb",

  ui: {
    aviso: "Algo acaba de llegar a tu puerta…",
    ver: "Ver",
  },

  /* ---------- Fase 1: el buzón ---------- */
  buzon: {
    frase: "Llegó algo para ti.",
    hint: "Toca el buzón",
    sobre: "Tócalo para abrirlo",
    cerrar: "Guardar la carta",
  },

  carta: {
    sello: "Correo · origen desconocido",
    saludo: "Para ti:",
    parrafos: [
      "No me conoces todavía. Bueno… tal vez sí. Tal vez ya me has soñado sin saberlo.",
      "Te escribo desde muy lejos, desde un lugar donde diciembre huele a sol y la Navidad se pasa en la playa. Aquí las estrellas están al revés, y hay cuatro que forman una cruz. Dicen que señalan el camino. Yo las estoy siguiendo.",
      "Ya voy para allá. El camino es largo: tengo que cruzar un océano entero, subirme a aviones que no entiendo y esperar en cuartos llenos de cajas. Pero no tengo miedo. Sé exactamente a dónde voy.",
      "Hay un lugar en tu repisa que lleva mucho tiempo esperándome. Lo sé porque desde aquí se siente el hueco.",
      "Soy pequeño, pero mi corazón no. Y tengo algo que contarte… pero eso tendrá que ser en persona.",
      "Espero llegar antes de Navidad. Si me tardo un poquito, no te enojes: te prometo que la espera va a valer la pena.",
      "Mientras tanto, guarda esta carta. Y cuando alguien toque a tu puerta… quizá sea yo.",
    ],
    despedida: "Con cariño (y muchos kilómetros),",
    firma: "Alguien que ya va en camino",
    pd: "P. D. Saluda a los dos de mi parte. Pronto vamos a ser más.",
  },

  rastreo: {
    titulo: "Sigue su rastro",
    texto: "No sé qué es. Solo sé que viene, y que viene de muy lejos.",
    llegada: "Llega entre el 24 de diciembre y el 4 de enero",
    oculto: "Todavía no llega hasta aquí",
    etapas: [
      { titulo: "Salió de casa", texto: "Un lugar al sur del mundo, donde ahora es verano." },
      { titulo: "Cruzando el océano", texto: "Muchas horas de agua. Muchas." },
      { titulo: "Ya está en tu país", texto: "Ya respira el mismo aire que tú." },
      { titulo: "Pasando la aduana", texto: "Lo están revisando. Se está portando bien." },
      { titulo: "En camino a tu casa", texto: "Ya casi. Ten la puerta cerca." },
      { titulo: "Llegó", texto: "Está aquí." },
    ],
  },

  /* ---------- Fase 2: ya llegó ---------- */
  caja: {
    frase: "Por fin llegó.",
    hint: "Toca la caja para abrirla",
    etiqueta: "Frágil · trátese con cariño",
  },

  hero: {
    saludo: "Hola, mamá.",
    sub: "Pero puedes decirme CeeDee. Vengo desde Australia, y me costó muchísimo llegar hasta ti.",
    foto: "",
  },

  viaje: {
    titulo: "Mi viaje",
    texto: "Papá me pidió que tomara fotos de todo para que vieras que de verdad vine desde lejos. Aquí están.",
    paradas: [
      {
        foto: "",
        lugar: "Sídney",
        fecha: "El día que salí",
        texto: "Aquí empezó todo. Me tomé esta foto antes de irme porque sabía que nadie me iba a creer que vengo de tan lejos.",
      },
      {
        foto: "",
        lugar: "Bondi Beach",
        fecha: "Navidad en la playa",
        texto: "Aquí la Navidad es con calor y en traje de baño. Los australianos están locos. Yo también un poquito, pero de algodón.",
      },
      {
        foto: "",
        lugar: "Un bosque de eucaliptos",
        fecha: "Segunda parada",
        texto: "Conocí a un koala. Le conté de ti, de Ferxxosito y de Ferxxosita. Se durmió a la mitad. Dicen que duermen 20 horas al día, no fue personal.",
      },
      {
        foto: "",
        lugar: "En medio de la nada",
        fecha: "Tercera parada",
        texto: "Un canguro me ofreció llevarme en su bolsa hasta tu casa. Le dije que gracias, que yo iba en avión. Se ofendió.",
      },
      {
        foto: "",
        lugar: "Uluru",
        fecha: "De noche",
        texto: "Aquí vi las cuatro estrellas de la cruz que te conté en la carta. Les pedí que me guiaran directo a tu repisa.",
      },
      {
        foto: "",
        lugar: "El aeropuerto",
        fecha: "La última foto en Australia",
        texto: "Me revisaron, me sellaron y me metieron en una caja. Estuvo oscuro muchos días. Pero yo sabía a dónde iba.",
      },
    ],
  },

  final: {
    titulo: "Por fin en casa",
    parrafos: [
      "¿Por qué yo? Porque papá dice que el mejor 88 de la historia se apellida Lamb. Y yo también.",
      "Ferxxosito, Ferxxosita: ya llegó su hermano. Háganme espacio en la repisa.",
      "Ya no hay un hueco, mamá. Ya llegué.",
    ],
    firma: "Te quiero. — CeeDee",
  },
};
