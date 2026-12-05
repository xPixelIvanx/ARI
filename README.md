# ARI

Página-regalo hecha en HTML/CSS/JS puro (sin frameworks, carga rápido), conectada a **Firebase** (Analytics), con el código en **GitHub** y desplegada con **Vercel**.

## Qué tiene

1. **Intro misteriosa**: nada arranca hasta que ella toca "Toca para comenzar". Luego aparecen las frases una por una (con tiempo para leerlas) y un sello de lacre que hay que *mantener presionado* para abrir el regalo. Al abrirse, se corre la cortina, caen pétalos y empieza la música.
2. **Hero** con su nombre y un contador en vivo de cuánto tiempo llevan juntos.
3. **Carta**: un sobre animado que se abre y revela la carta.
4. **Recuerdos**: galería de fotos con visor a pantalla completa (se puede deslizar en el celular).
5. **Nuestras canciones**: cada canción es un vinil dentro de su portada; al tocarlo sale girando y aparece la frase. No reproduce audio.
6. **Abre cuando…**: tarjetas que se voltean con mensajes para momentos específicos.
7. **Sorpresa final**: un botón de "no presiones este botón".
8. **Secretos**: el ✦ del pie de página esconde un mensaje, y tocar su nombre 3 veces lanza pétalos.
9. **Música de fondo** con botón flotante para pausar.
10. **Animaciones suaves**: scroll con inercia ([Lenis](https://github.com/darkroomengineering/lenis), incluido en `js/vendor/`, licencia MIT), títulos que aparecen palabra por palabra, fotos que se revelan, parallax en el inicio y contador que sube desde cero.

## Cómo personalizarla

Todo el contenido está en **`js/config.js`**: nombres, fecha de inicio, frases de la intro, carta, fotos, canciones, tarjetas, mensaje final y secreto. No hace falta tocar nada más.

### Fotos

1. Sube las fotos a `assets/fotos/` (ej. `assets/fotos/1.jpg`).
2. En `js/config.js`, en `memories`, pon la ruta en `src` y ajusta `ratio` a la forma de la foto (`"4/5"` vertical, `"1/1"` cuadrada, `"3/2"` horizontal).
3. Idealmente fotos de menos de ~500 KB cada una (puedes comprimirlas en https://squoosh.app) para que cargue rápido.

### Música

Sube un archivo `.mp3` como `assets/musica.mp3`. Si no existe, el botón de música simplemente no aparece.

## Modo edición en vivo (solo admin)

Si entras con la cuenta admin aparece el botón **✎ Editar** (abajo a la izquierda) en todas las páginas. Al tocarlo la página se salta las intros y se edita **directamente sobre ella**:

- **Textos:** tócalos y escribe.
- **Fotos y recuadros de foto:** tócalos y elige una imagen (se achica sola).
- **Listas** (fotos, canciones, tarjetas, párrafos de la carta, promesas…): cada elemento tiene ⠿ (mantén y **arrastra** para moverlo, con mouse o con el dedo), ✎ (todos sus campos) y ✕; debajo hay un botón **+ Agregar**.
- **Ajustes:** lo que no está a la vista (nombres, fecha del contador, frases de la intro, las 5 flores, música, secreto, fecha de la cuenta regresiva).
- **Confirmar cambios** publica en Firestore; ella lo ve al abrir o recargar. Mientras no confirmes, los cambios son un borrador en tu dispositivo. **Descartar** vuelve a lo publicado y **Salir** te deja ver la página como la ve ella.

### Modo creativo

- **＋ Bloque** (barra de abajo, o el botón **＋ Bloque aquí** que hay debajo de cada sección): agrega un título, texto, frase, emoji grande, foto, botón/enlace, separador o espacio, justo donde quieras. Cada bloque tiene ⠿ (arrástralo a donde quieras, incluso a otra sección), 🎨 (opciones), ⧉ duplicar y ✕ quitar.
- **🎨 Estilo:** toca cualquier texto (o un bloque) y cambia su color, tamaño, negrita, cursiva, alineación, tipo de letra y espacios.
- **🙈 Ocultar sección:** esconde cualquier sección completa (en el modo edición se ve atenuada para poder volver a mostrarla).
- **↶ ↷ Deshacer y rehacer** (también Ctrl/Cmd+Z fuera de un texto): cubre agregar, mover, quitar, estilos, fotos y secciones ocultas.
- **Páginas:** la barra tiene atajos a Inicio, Regalo y Próximo (en el menú ⋯); en el carrusel, el admin siempre ve el botón de la cuenta regresiva, aunque todavía no sea la hora.

Los bloques, estilos y secciones ocultas se guardan junto con el resto del contenido (`blocks`, `styles`, `hidden`) y se pintan para todos desde `js/blocks.js`. Solo existen en páginas con `data-ed-root` en su `<main>` (regalo y proximo).

Para agregar una página nueva al sistema: ponle a sus textos `data-ed="ruta"` (y `data-ed-img`, `data-ed-list` / `data-ed-item` si aplica), incluye `session.js` con su `data-page`, y agrega su entrada en `js/edit-schemas.js`. Las páginas escritas a mano en HTML aplican lo publicado con `applyStatic()` (ver `js/carousel.js`).

## Rangos

Colección `roles/{uid}` en Firestore, con el campo `rol`:

- `admin`: puede editar y publicar. El correo del dueño (`exmeu23@gmail.com`) es admin siempre (definido en `firestore.rules`).
- `viewer`: solo ve la página. Es lo que recibe cualquier otra cuenta al iniciar sesión por primera vez.

Para dar permiso de edición a otra cuenta: en la consola de Firebase > Firestore > `roles` > su documento, cambia `rol` a `admin`.

## Firebase

Proyecto `ariii-c43e3`. La configuración está en `js/firebase.js` (son valores públicos por diseño; la seguridad real se controla con las reglas de Firebase).

La página registra eventos en **Analytics** para que sepas cuándo ella la abrió: `gift_opened`, `letter_opened`, `memory_viewed`, `open_when`, `song_opened`, `final_surprise`, `secret_found`. Se ven en la consola de Firebase > Analytics > Events (tardan un rato en aparecer; en *DebugView* se ven casi en tiempo real).

## Vercel

1. https://vercel.com/ → **Add New… > Project** → importar `xPixelIvanx/ARI`.
2. Dejar todo por defecto (sitio estático, sin build ni variables de entorno) → **Deploy**.
3. Cada push a la rama conectada redespliega automáticamente.

## Probar en local

```bash
npx serve .
```

(Hace falta un servidor local porque los scripts son módulos ES; abrir el archivo con doble click no funciona.)

## Carrusel y página de la propuesta

- `index.html` es un carrusel 3D con 5 folletos: el regalo (`regalo.html`), la cuenta regresiva de la propuesta, Navidad, "Próximamente" y el Wrapped. La tarjeta de Navidad abre el calendario de adviento. Las fechas (propuesta, Navidad y Wrapped) se cambian en el modo edición > Ajustes del carrusel; las de respaldo están en `js/carousel.js`.
- `proximo.html` es la página de la propuesta: intro de 5 flores que crecen al mantener presionado, y después fotos, promesas y la pregunta.
- **Todo el texto y las fotos de esa página** están en `js/proximo-contenido.js`. Si una foto queda vacía (`""`) se ve un recuadro de muestra; para usar una foto, súbela a `assets/fotos/` y pon la ruta.
- **Música:** si subes `assets/proximo.mp3` se usa ese archivo; si no, suena una melodía suave generada por el navegador.

## Cofre y códigos secretos (carrusel)

- **Arriba a la izquierda del carrusel** hay dos botones: **Cofre** (con un numerito de cupones sin usar) y **Código**.
- **Código:** un teclado con los números del 0 al 9 para escribir **códigos de 6 números** (también con el teclado de la compu). Si el código no existe, tiembla; después de 5 intentos fallidos espera 15 s. Si es correcto, sale lo que trae con destellos y se guarda en su cofre. Un código solo se canjea una vez (el admin puede repetirlos para probar).
- **Qué da un código:** lo mismo que una ventanita del calendario (**cupón, nota y/o foto**, con todo el diseño) y, si quieres, **abre una zona secreta**: una tarjeta nueva en el carrusel (morada, con candado) con su título, texto y un botón a la página o link que elijas. Al canjearlo, el carrusel gira hasta ella.
- **Cofre:** pestañas **Cupones** y **Tesoros**. Ahí llegan solos los cupones del **calendario de adviento** (en cuanto abre los postigos de la ventanita, aunque no saque la tarjeta; los de días ya abiertos también. Solo los días que tienen la pieza **Cupón** activada dan cupón), los vales de los **regalos de Navidad** y lo de los códigos. Cada cupón se puede **usar** (queda sellado "Usado" con la fecha). Se guarda en su dispositivo y en su cuenta (`usuarios/{uid}.cofre`), así no se pierde. Las estadísticas registran `codigo_canjeado` y `cofre_usado`.
- **Crear códigos** (modo edición del carrusel > Ajustes > **Códigos secretos y cofre**): **+ Agregar código** inventa uno al azar y abre su panel: qué le da (el mismo editor de cupones del calendario), y en la pestaña **🔑 Código**: los 6 números (avisa si faltan o si se repite; 🎲 da otro), el título que ve al encontrarlo, **dónde lo escondiste** (nota solo para ti) y la zona secreta opcional. Para esconderlo, escribe los 6 números en cualquier texto de las páginas (una nota del calendario, un pie de foto, la letra chica de un cupón…).
- **Dar y quitar (admin):** en el **Panel** (`admin.html`) > una cuenta > tarjeta **Cofre** se ve todo lo que tiene esa cuenta (también la tuya), si ya lo usó, y un botón **Quitar**. Abajo, **Dar algo**: un cupón escrito a mano ("Vale por…" + detalle; sale firmado y como "Un regalo de Iván"), cualquier **código secreto** (con su zona secreta), el cupón de cualquier **día del calendario** o un **regalo de Navidad** — armados igual que en las páginas, así si luego lo encuentra no se duplica. Le aparece al momento si tiene la página abierta. Lo que quitas desaparece de su cofre y de todos sus dispositivos y no vuelve a guardarse solo (ni al reabrir el día ni al reescribir el código: dice "Ese código ya se canjeó"); solo vuelve si se lo das otra vez. Para que funcione en otras cuentas hay que **publicar las reglas nuevas** de `firestore.rules` (el admin solo puede cambiar el campo `cofre` de las demás cuentas).
- **Código:** `js/cofre.js` (el cofre y su sincronización en vivo; lo usan el carrusel, el calendario y Navidad), `js/cofre-items.js` (cómo se arma cada tesoro y cuáles se ven; lo comparten las páginas y el panel) y `js/cofre-ui.js` + `css/cofre.css` (botones, teclado, cofre y zonas secretas). Las piezas se dibujan en un shadow DOM para que sus estilos no choquen con los del carrusel.
- **Botones del carrusel en Safari:** Safari (Mac, iPhone, iPad) a veces no detecta el clic sobre una tarjeta 3D quieta (salía la manita de arrastrar y solo se podía entrar con el carrusel girando). Ahora un toque sin arrastre lo resuelve `js/carousel.js` con la posición en pantalla de los botones de la tarjeta del frente, sin depender de cómo detecte el clic el navegador, y nunca se activa dos veces.
- **Botones del carrusel:** solo la tarjeta del frente recibe clics (las de atrás tienen `pointer-events: none`); antes una tarjeta de atrás podía "tapar" el botón **Abrir el calendario** y el clic se iba al carrusel. Con el dedo, un toque tiene más margen antes de contar como arrastre. En el modo edición los textos de los botones se editan al tocarlos, así que para entrar a una página conviene salir del modo edición.

## Navidad (`navidad.html`)

- **En el carrusel** es la 3.ª tarjeta (verde pino, con nieve y esferas colgando). Se ve desde `navidadVisible` con una cuenta regresiva a `navidad` (por defecto, del 1 al 24 de diciembre de 2026 a medianoche) y su botón abre el **calendario de adviento**. Las dos fechas están en el modo edición > Ajustes del carrusel. El admin la ve siempre.
- **Cómo se llega:** desde la ventanita 24 del calendario de adviento (el 24 de diciembre). El admin puede entrar desde la barra del modo edición.
- **Intro:** un árbol apagado. Cada toque cuelga un adorno, prende una parte de las luces y revela uno de 5 "regalos que me diste este año". Al quinto se enciende la estrella y aparece "Feliz Navidad, Ari".
- **Secciones:** una carta con estampilla y matasellos, regalos que se abren y guardan vales, una carta a Santa que se tacha sola al llegar a la P. D., y una esfera de nieve que hay que agitar 3 veces para descubrir el mensaje de adentro y el final.
- **Música:** "Noche de paz" (dominio público) como caja musical, generada por el navegador. En Ajustes > Música se puede subir otra canción.
- **Textos:** todo se edita en el modo edición; los de respaldo están en `js/navidad-contenido.js`.
- **Estadísticas:** apartados `navidad_*` y acciones `navidad_arbol`, `navidad_regalo` y `navidad_esfera` (con sus premios en el Wrapped).

## Algo viene en camino (`viaje.html`)

Para el corderito que viene de Australia. Tiene dos fases y **tú decides cuándo cambia**:

1. **Antes de que llegue:** un buzón en un campo con cielo despejado. Ella lo toca, sale volando un sobre con un sello de estrellas (la Cruz del Sur) y adentro hay una carta sin firma: sabe que algo viene, pero no qué. Abajo está el **rastreo**: las etapas que aún no llegan salen como “? ? ?”.
2. **Cuando ya llegó:** en el mismo campo aparece una caja (“AUSTRALIA”). Al abrirla: su nombre, la foto principal y el **diario del viaje** (postales con foto, lugar y anécdota) y un final.

**Control del envío (solo admin):** en la página sale un botón “📦 Control del envío” abajo a la izquierda:
- **¿Dónde va?** elige hasta qué etapa del rastreo ve ella.
- **Ya llegó: liberar la página** cambia a la fase 2. Si ella tiene la página abierta, le sale el aviso “Algo acaba de llegar a tu puerta…”. **Volver a ocultarla** regresa a la fase 1.
- **Ver como ella: Antes / Después / Real** solo cambia lo que ves tú en ese dispositivo.

El estado se guarda en `edicion/viaje-estado` (no hace falta publicar el modo edición para liberarla). Textos, etapas, fotos de las postales (toca cada foto) y el nombre se cambian en el **modo edición**; ahí se ven las dos fases juntas. Mientras una postal no tenga foto, sale una ilustración de Australia (Sídney, la playa, el koala, el outback, Uluru, el aeropuerto). Las ilustraciones (campo, buzón, sobre, caja, postales) están hechas con Stitch y viven en `assets/viaje/`; las fotos montadas del corderito están en `assets/viaje/fotos/` (ya puestas en cada parada y arriba; se pueden cambiar tocándolas en el modo edición).

En el carrusel, la tarjeta “Tienes correo” (antes “Próximamente”) lleva al buzón y cambia sola a “Ya llegó” al liberar la página. Desde cuándo se ve: modo edición del carrusel > Ajustes > Algo viene en camino.

## Calendario de adviento (`adviento.html`)

- **Ilustraciones:** acuarelas pintadas con Stitch, en `assets/adviento/` (buzón, farol, sobre, techo, ventana con postigos, puerta, casas, árbol, trineo, nieve…). Las que llevan `-luces` son solo las luces, que se encienden de noche.
- **Intro:** un buzón rosa con nieve y "psst… hay algo en el buzón", con un pueblito lejano, copos grandes y un poco de profundidad al mover el mouse. Al tocar el buzón el sobre salta; al tocarlo vuela al centro con "Para Ari"; al tocarlo otra vez sale la carta, que se escribe sola (tocarla otra vez la muestra completa), y aparece "Abrir tu calendario".
- **La intro sale sola al entrar a la tarjeta** (desde el carrusel o abriendo el enlace), sin ningún botón de por medio: apenas se abre ya está el buzón. Al recargar la página o volver atrás no se repite. También sale sola en el modo edición (ahí los textos de la intro se editan en las tarjetas de arriba, ya con el calendario abierto).
- **Cuándo sale:** por defecto **cada vez que entra**. En el modo edición > Ajustes > **La intro** se puede cambiar a **solo la primera vez** (entonces el calendario muestra arriba **Releer la carta**, que va directo al sobre). Mientras no haya leído la carta, siempre sale. Para verla completa a propósito, con la cámara subiendo: tocar **el buzón de la calle** o abrir `adviento.html?intro`.
- **La cámara:** la primera vez que lee la carta la toma empieza abajo con toda la calle y sube acercándose hasta el techo, donde se escribe el título. Las veces siguientes entra directo al calendario.
- **El calendario:** una calle nevada (casas, pastelería, árbol, faroles con su luz, trineo) y un edificio rosa con techo de pizarra, guirnaldas y **24 ventanas con su número siempre a la vista**, revueltas como en el video; en el centro hay una corona navideña (no una ventana más). La ventana N se abre el N de diciembre de `anio` (hora del dispositivo); la de hoy brilla en rojo; las que aún no tocan se ven apagadas. Al abrir una, su ventana queda encendida y con su número en una etiqueta, para saber siempre cuál es. La 24 es la puerta.
- **Explorar la calle:** se puede recorrer toda la calle y acercarse a las casas vecinas — arrastrar (mouse o dedo), pellizcar o `Ctrl` + rueda, doble clic/toque para acercar, botones **＋ −** y **⇄ ancho**, teclas `←` `→` `+` `−` `0`, y **tocar una casa vuela hacia ella**. El trineo suena y el buzón lleva a la intro. La primera vez sale una pista de cómo moverse.
- **Cada día:** la ventana vuela al frente, se abren los postigos y adentro está la **recompensa**: de una a tres piezas apiladas (**cupón**, **nota** y/o **foto**); al tocar la ventana salen volando, la de enfrente se inclina un poco hacia el mouse, y tocar una de atrás (o su etiqueta) la pasa al frente. Al cerrar, la ventana regresa a su lugar ya encendida. Se puede pasar de un día a otro con ‹ › o deslizando. Si toca una que todavía no toca, la ventana tiembla y sale "¡Sin trampas!". La 24 lleva el botón a `navidad.html`, el regalo de Nochebuena.
- **Cielo:** cambia solo según la hora (amanecer, día, atardecer, noche con luna, estrellas y luces en las ventanas) y se puede elegir abajo. Abajo también dice qué canción "suena hoy".
- **Lo que ya abrió** se guarda en su dispositivo y en `usuarios/{uid}.adviento.{año}.{día}` (con la fecha y hora), así no se pierde si cambia de teléfono.
- **Editar las recompensas** (modo edición): toca el ✎ de una ventana, o abre el día y toca **✎ Editar recompensa**. El panel del día tiene:
  - **Qué sale de la ventana:** cupón, nota y/o foto (una sola o combinadas, 1 a 3) y en qué orden (la primera queda al frente). Una pieza vacía no se le muestra a ella.
  - **Cupón muy personalizable:** textos (lo que vale, detalle, encabezado, firma, letra chica, texto del talón, icono), **forma** (boleto, tarjeta, festón, etiqueta de regalo), borde, dibujo del fondo (puntos, rayas, cuadros, nieve, rombos), **colores** (10 paletas + fondo, textos y detalles a tu gusto), **tipo de letra**, tamaño, inclinación, numeración y brillo metálico.
  - **Nota** (papel festoneado o liso, renglones, alineación, cinta o chincheta, colores, letra) y **foto** (polaroid, marco, redonda, corazón o sin marco; forma, pie de foto, colores, letra).
  - Arriba queda una **vista previa** de lo que estás tocando y el calendario se repinta al instante. Cada pieza tiene **Volver al diseño original** y **Usar este diseño en los otros 23 días** (los textos y las fotos no cambian). Además hay una pestaña **Día** (canción del día y botón opcional) y flechas para ir al día anterior o siguiente.
- **Textos y respaldo:** lo demás se edita en el modo edición (Ajustes: nombres, año, textos de la ventana, cuándo sale la intro, música). Los 24 días de respaldo están en `js/adviento-contenido.js` (el formato anterior con `vale` / `mensaje` / `foto` también se entiende). En el modo edición todas las ventanas se pueden abrir para revisarlas y no se marca nada como abierto.
- **Código:** `js/premio.js` (modelo y dibujo de las piezas; lo comparten el calendario y el editor), `js/premio-editor.js` (el editor), `js/adviento-camara.js` (explorar la calle), `js/adviento-fx.js` (destellos, texto que se escribe, inclinación 3D) y `css/premio.css`.
- **Música:** "Noche de paz" como caja musical (la misma de Navidad) o la canción que subas en Ajustes > Música.
- **Estadísticas:** apartados `adviento_*`, acciones `adviento_carta`, `adviento_dia` y `adviento_cerrada`, y dos premios en el Wrapped (ventanitas abiertas e intentos de trampa).

## Adaptación a cualquier pantalla

Las páginas (`index.html`, `regalo.html`, `proximo.html`, `navidad.html`) se adaptan a celulares (vertical y horizontal), tablets y escritorio, y se pueden usar con zoom:

- **Zoom permitido:** el `viewport` no bloquea el zoom y ningún elemento usa `touch-action: none` ni `pan-y` solos (el carrusel usa `pan-y pinch-zoom`; los botones de mantener presionado usan `pinch-zoom`).
- **Nada se corta:** las intros hacen scroll si la pantalla es muy baja (celular acostado o con zoom), el visor de fotos tiene su propio scroll, y el carrusel agranda sus tarjetas si el contenido lo necesita.
- **Áreas táctiles:** botones y enlaces miden al menos 44 px.
- **Muescas y barras:** los márgenes respetan `env(safe-area-inset-*)`.
- **iPhone y iPad (todas las páginas, también `adviento`, `wrapped` y `admin`):** en `css/auth.css` (lo cargan todas) — los campos de texto usan 16 px en iOS para que Safari no haga zoom al tocarlos, los botones no muestran el recuadro gris ni esperan el "doble toque", mantener presionado no abre la lupa, y al girar el teléfono las letras no se agrandan solas. Los efectos de `:hover` solo se activan con mouse (`@media (hover: hover)`), así en el iPhone no se quedan "pegados" después de tocar. Los desenfoques llevan también `-webkit-backdrop-filter`.
- **Celular acostado** (`max-height: 520px`): el carrusel compacta sus tarjetas, el buzón del calendario se achica para que el "psst…" no se corte, el día del calendario pone la fecha a la izquierda y la ventana a la derecha, el teclado de códigos pone las teclas junto a los cuadritos, el Wrapped mide sus números por el alto, los regalos de Navidad salen 4 en fila y los discos de canciones se miden por el alto.
- **Cómo se revisó:** con Playwright (Chromium) emulando iPhone SE, iPhone 15, iPhone 15 Pro Max, iPhone acostado, iPad mini e iPad Pro acostado: ninguna página se desborda hacia los lados y las ventanas encima (cofre, teclado, día del calendario, premio, panel de edición) caben en la pantalla. No reemplaza probar en un iPhone de verdad (Safari usa otro motor).

## Cuentas, perfil y estadísticas

Todas las páginas piden iniciar sesión con Google (`js/session.js`). La **primera vez** se pide un perfil: nombre y foto (la foto se recorta y se achica a 256 px y se guarda en el propio documento). Se puede editar después desde el chip de la cuenta, arriba a la derecha del carrusel (`js/account.js`), donde también está **Cerrar sesión**.

Cada cuenta tiene `usuarios/{uid}` en Firestore:

- `aperturas`, `sesiones` (una por pestaña), `segundos` (tiempo total con la pestaña visible), `ultimaVisita`.
- `paginas.<página>.{aperturas,segundos}` y `apartados.<página>_<apartado>` (segundos por apartado: `regalo_carta`, `proximo_pregunta`, `index_wrapped`…).
- `dias.<AAAA-MM-DD>` y `horas.<0-23>` (segundos), para saber cuándo viene.
- `acciones.<nombre>`: cosas que hizo (`song_opened`, `open_when`, `final_surprise`, `secret_found`, `proximo_si`…). Cualquier página puede registrar una con `dispatchEvent(new CustomEvent("ari:action", { detail: { name } }))`.

Para activarlo en Firebase: Authentication > Google, dominios autorizados y publicar `firestore.rules`.

### Panel de estadísticas (admin)

Con una cuenta admin, el chip del carrusel tiene **📊 Panel de estadísticas** (`admin.html`): resumen, lista de cuentas en vivo y, por cuenta, tiempo total, sesiones, días activos, hora favorita, tiempo por página y apartado, últimos 30 días, horas del día, acciones y sus premios. También permite cambiar el rango (viewer/admin) y abrir el Wrapped de esa cuenta.

### Wrapped (`wrapped.html`)

Historias a pantalla completa con su tiempo total, visitas, rincón favorito, hora favorita, lo que tocó y **premios de broma** (`awards()` en `js/stats-lib.js`). En el carrusel es la 4.ª tarjeta: aparece una semana antes de la fecha (con cuenta regresiva) y se abre en año nuevo; el admin la ve siempre; la fecha y el mensaje final se cambian desde el modo edición (carrusel > Ajustes, y Wrapped > Ajustes). El admin puede verlo siempre y ver el de cualquier cuenta con `?uid=`.

