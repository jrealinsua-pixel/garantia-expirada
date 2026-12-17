# Estilo de arte (aprobado por el humano; en M14c cambia, ver la primera sección)

Los sprites de `art/referencia/` son la referencia. Todo el arte nuevo debe parecer hecho por la
misma mano. Los scripts que los generaron están en `tools/referencia/` (Python, solo como
ejemplo del método; el proyecto usa la versión en TypeScript de `tools/sprites/`).

## M14c · El estilo nuevo (decidido el 2026-11-14, en prueba)

El humano pidió el 13 de noviembre un arte mejor («es todo feísimo»), así que en M14c el estilo
cambia. Lo de abajo de esta sección sigue valiendo **salvo lo que esta sección cambia**, y vale
para todo el arte que se redibuje a partir de ahora ((a4)–(a12)); hasta que se redibuje, cada
hoja vieja se queda como está. La prueba está en `art/prueba/` (`comparativa.png`: antes y
ahora, a tamaño real sobre su suelo y a 3×), la genera `tools/sprites/prueba-a1.ts` y la vigila
`tests/estilo-a1.test.ts`. Si al humano no le gusta, que lo diga en sus notas y se cambia aquí.

- **Paleta por materiales** (`src/art/paleta.ts`): cada material es una rampa de **5 a 7 tonos**
  (de 4 solo los de adorno: óxido, latón), del brillo (0) a la sombra más honda (la última).
  Los tonos los elige uno a mano, no salen de una fórmula. Materiales: `acero`, `tostada`,
  `quemada`, `rojo`, `azul`, `goma`, `rosa`, `amarillo`, `oxido`, `laton` y `suelo`; los nuevos
  se añaden ahí con las mismas reglas (en (a5a) llegó `crema`, el esmalte de los electrodomésticos
  blancos viejos, como el microondas).
- **Sombras de color, nunca negras ni grises**: bajando por la rampa el tono gira hacia el
  azul-violeta y la saturación se mantiene; las luces se calientan hacia el amarillo (el acero
  brilla en blanco cálido `#fbf5e6` y se apaga en violeta `#2a2847`). La sombra en el suelo es
  violeta y transparente, no negra.
- **Luz arriba a la izquierda y algo de frente.** Por convención, en la vista de tres cuartos:
  la cara de arriba es la más clara, la cara frontal (la de la cara) va en tonos medios y la
  lateral izquierda en sombra. Los volúmenes redondos (el aspirador, los guantes, el secador) se
  sombrean con sus normales (`Paint.ellipsoid`, `Paint.cylinderH`), no con un tono plano.
- **El cromo se pinta como un espejo**: cielo claro arriba, un horizonte nítido a media altura,
  la sala más oscura debajo y el rebote del suelo abajo, con dos reflejos verticales de ventana.
- **Tramado (dithering) solo en las costuras**: Bayer 4×4 en una banda estrecha entre dos tonos
  de una superficie curva, o en el pozo de luz del suelo. Nunca a lo ancho de una cara plana: a
  tamaño real se lee como suciedad (se probó y se quitó).
- **Contorno selectivo**: por el lado de la luz (arriba y a la izquierda) el contorno es la
  sombra más honda del material que toca, mezclada al 45 % con la tinta; por el lado de la sombra
  (abajo y a la derecha) es **tinta** `#140f20` (violeta casi negro, en vez del negro `#0e0c16`).
  Las líneas de dentro (ranuras, juntas) son el tono más hondo del material, no negro.
- **Más grandes**: la carcasa de un personaje mide **24–32 px de ancho** (la tostadora, 28; antes
  22) en un lienzo de unos 48 × 50; un enemigo normal, unos 42 × 42; los jefes se deciden en (a7).
  Las cajas de choque no cambian (son de la simulación): el dibujo crece, el núcleo no.
- **Herramientas** (`src/art/pintor.ts`, M14c (a2)): `Paint` (el lienzo que recuerda el material
  de cada píxel y hace el contorno selectivo), `ellipsoid` y `cylinderH` (sombreado por normales),
  `heightShade` (el sombreador de volumen: cualquier forma es una función de alturas; una
  abolladura, un remache o un corazón acolchado salen de ahí), `aa` (antialias de pixel art: el
  píxel que la forma cubre a medias va un tono más oscuro en vez de quedar el escalón) y el brillo
  especular en `SHINE`. Con la luz plana justo en un tono (`bias`), una cara plana sale de un solo
  tono y solo cambian las pendientes. Demostración en `art/prueba/herramientas.png`.
- **Legibilidad, medida** (`legibility` y `silhouetteOverlap`, en los tests): sobre el tono medio
  del suelo, el borde de la silueta tiene que ser oscuro (≥ 80 % de sus píxeles), con contraste
  medio ≥ 1,6, y no más de un tercio del cuerpo puede fundirse con el suelo (contraste < 1,5);
  dos enemigos de la misma planta no deberían solaparse más de 0,8 en silueta (tostadora y
  aspirador viejos: 0,72; nuevos: 0,51).
- **Sprites hechos fuera** (M14c (a3)): se dejan en `art/entrada/` con su JSON (instrucciones en
  `art/entrada/LEEME.md`); `node tools/sprites/entrada.ts` los pasa a esta paleta y a su tamaño y
  `npm run sprites` los mete en las hojas. Tienen que cumplir esta guía igual que los de código
  (los tests de legibilidad valen para ellos); lo semitransparente (humo, brillos suaves) se pierde
  y se añade después por código.
- **En el juego** (M14c (a4a), la Tostadora primero, en `tools/sprites/tostadora.ts`): el
  personaje se pinta en dos capas, las piernas y el cable (fijos en el suelo) y el cuerpo (que
  respira y bota), y se juntan con `Paint.stamp` antes del contorno, para que la figura tenga un
  solo contorno. El fotograma deja dos filas arriba para el humo y la última fila es el contorno de
  las zapatillas (`feetY`); el cuerpo, centrado en `feetX`. Sin sombra en el suelo ni migas: el
  juego pone la sombra (`CharacterLook.shadowRx`, la mitad del ancho de la carcasa) y el arma con
  el guante. Las pantallas hechas a mano para el marco viejo de 40 × 41 (portada, final) colocan
  el dibujo con `classicOrigin`, con los pies donde iban.
- **La Batidora de Vaso** (M14c (a4c1), `tools/sprites/batidora-vaso.ts`): 40 × 50, más alta que
  la tostadora por el vaso. El motor es un cubo de tres cuartos de plástico violeta (material
  `violeta`) con la cara delante: ojos muy abiertos de no dormir (pupila diminuta, una vena roja y
  ojeras) y una sonrisa con todos los dientes; encima, el collar de goma acanalado y el vaso de
  `vidrio`, un cilindro con el reflejo de la ventana por el lado de la luz, las marcas de medida y
  el batido verde de la dieta seco dentro (su superficie se inclina al andar y se agita al rodar,
  `slosh`). Sus fotogramas son los mismos que los de la tostadora (andar 6, rodar 6, disparar,
  golpe en dos tiempos, dos sacudidas); el golpe hace saltar la tapa en lugar de las tostadas, y
  rota se queda con la tapa torcida, sin pajita y el vaso rajado. Guantes y zapatillas de correr
  lima, con calcetines blancos: compradas para la misma dieta, casi sin usar.
- **La Plancha de Vapor** (M14c (a4c2), `tools/sprites/plancha-vapor.ts`): 46 × 43, la más ancha y
  la más baja de los tres, de perfil mirando a la derecha con la punta de la suela hacia delante
  (silueta que no tiene nadie más). Carcasa de plástico `turquesa` con el lomo en sombra atrás, el
  canto inclinado de delante brillando y un reflejo largo arriba; el asa azul marino en arco con el
  botón rojo del vapor; el depósito de `cian` con el agua que se balancea al andar; el dial en
  LINO; la franja blanca y la suela de acero con sus agujeros. La cara, párpados planos a media
  altura y una boca recta: ha planchado cosas peores que tú. Los golpes y las sacudidas echan
  vapor por la suela (el vapor y los demás semitransparentes se ponen con `put`, no con `set`, que
  los mezclaría con el píxel vacío y saldrían grises); rota, el asa se suelta del poste de delante
  y la carcasa se raja. Guantes blancos de algodón y los zapatos negros de la entrevista, largos y
  con brillo en la puntera; el trozo del cuello de la camisa quemado sigue pegado bajo la suela.
- **El Becario Eterno** (M14c (a4d1), `tools/sprites/becario.ts`): 40 × 47, el único con **piel**
  (material nuevo `piel`, melocotón con las sombras hacia el rosa y el ciruela). Cabeza grande en
  bloque de tres cuartos (la oreja en el lado de sombra, la nariz asomando por el perfil), el pelo
  revuelto de `quemada` con mechones de punta y el flequillo por la frente, el pósit amarillo
  pegado (con la esquina que se levanta) y los ojos de sueño: párpado a media altura y ojeras.
  Camisa blanca de `acero`, una talla grande, con el cuello abierto, la mancha de café en la
  barriga, el cinturón con hebilla de latón y la acreditación de `crema` con la franja roja y el
  hueco gris de la foto que nunca le hicieron. En la mano de atrás, siempre, un **café para
  llevar** que no es suyo (vaso de cartón con funda y tapa). Chinos de `carton` y mocasines con un
  céntimo en la ranura. Sus fotogramas, como los de los otros tres; al rodar la acreditación da
  vueltas en su cinta, el golpe hace saltar el café, al morir le vuelan los papeles (no es un
  electrodoméstico: nada de chispas) y roto deja el café derramado en el suelo y el pósit caído.
- **El Móvil Reacondicionado** (M14c (a4d2), `tools/sprites/movil.ts`): 40 × 48, una losa de pie
  en tres cuartos con el canto redondeado en sombra a la izquierda (un cilindro visto de lado, con
  los botones de volumen y la pegatina «REACONDICIONADO» con su código de barras) y la cara de
  delante entera de **oro rosa** (material nuevo `ororosa`, melocotón rosado con sombras al
  ciruela): es un modelo viejo, con frente (el auricular y la cámara) y barbilla con el **botón de
  inicio gastado**. El cristal es `pantalla` (casi tinta, con un reflejo frío en diagonal arriba a
  la izquierda) y la cara está dibujada en él, iluminada: cejas de preocupación, ojos blancos con un
  brillo cian debajo, boca temblorosa y una **gota de sudor** (siempre a punto de apagarse). La
  barra de estado con la hora y la **batería al 1 %** en rojo; el **globo rojo de notificaciones**
  sin leer asoma por la esquina de arriba (rompe la silueta); la **grieta** sube desde la esquina de
  abajo. Andando sale el rayo de cargar; rodando, la **rueda de carga** gira en la pantalla; un golpe
  **raya la pantalla** (filas desplazadas y bandas roja y cian); al morir, la batería vacía ocupa la
  pantalla y saltan chispas del conector; roto, cristal negro con la grieta de punta a punta, sin
  globo y con el cable desenchufado delante. Apagado (`movil-apagado`), en el mismo marco, solo el
  logo de encendido. Manos de silicona de oro rosa (`mano-movil`), zapatillas blancas con una raya
  azul y el cable de cargar arrastrando con su cinta amarilla. Sus balas siguen con el dibujo
  viejo hasta la (a10).
- **Los jefes** (M14c (a7), decidido en la (a7a)): el fotograma crece **un sexto** (la Nevera,
  de 72 × 76 a 84 × 88), no más: la vista es de 480 × 270 y un jefe de 90 px ya ocupa un tercio
  del alto. El **cuerpo se queda del tamaño de su caja de golpes** (que no cambia; el test mira que
  la llene en más de un 85 % y que la carcasa no se salga más de 6 px por lado): lo que crece es lo
  que sobresale y se puede rozar sin tocarlo (corona, guantes, la puerta abierta). **Más
  fotogramas**: una **pose por ataque** (`pose` del ataque: se ve mientras avisa y justo después),
  un fotograma para el **cambio de fase** (`anim.clap`) y, en la fase 2, las mismas poses con su
  aspecto nuevo. **Despiece propio**: una hoja `despiece-<sprite>` de piezas de 12 × 12 con sus
  cosas; mientras se deshace suelta sobre todo piezas suyas (con algo de chatarra), y al romperse
  del todo salen todas de golpe con los trozos del sprite.
- **La Nevera Suprema** (M14c (a7a), `tools/sprites/nevera-nuevo.ts`; la vieja, la aprobada, se
  queda en `characters.ts` para `art/referencia/`): frigorífico de dos puertas en tres cuartos de
  **esmalte** (material nuevo, el blanco frío de las neveras: luz blanca cálida y sombras gris
  azulado hasta pizarra violeta; más frío que la `crema` del microondas). La cara en la puerta del
  congelador: dos pilotos rojos en cuencas oscuras, párpados planos de esmalte y **cejas de
  escarcha** hacia dentro; la boca es el **dispensador de hielo** (su `muzzle`), un pozo oscuro con
  dientes de carámbano arriba y de cubito abajo, la paleta colgando como una campanilla y la
  pantallita del «-18». Encima, la **corona de oro** que se compró ella, un poco torcida; en la
  puerta, la **etiqueta A+++** con su arcoíris y la **escarapela de «Empleada del mes»** que se
  colgó ella; tiradores cromados, zócalo con rejilla, óxido en las esquinas y carámbanos bajo la
  junta: veinte años sin descongelarse. **Guantes de fregar rosas** (de goma, con el pulgar y el
  puño vuelto) y botas de seguridad. Poses: al disparar cubitos, el dispensador se enciende de
  `cian` con un cubito saliendo; al lanzar escarcha, los guantes por encima de la cabeza, los ojos
  cian entornados y escarcha en la corona; el **cambio de fase**, la puerta reventando entreabierta
  con la luz saliendo y los ojos en blanco. **Fase 2**: la puerta de abajo abierta hacia la
  derecha (se ve por dentro, con la botella de kétchup, la mostaza y el cava de alguna Navidad) y
  el interior iluminado es la boca: carámbanos arriba, dos baldas de comida caducada (el yogur con
  sombrero de moho, el brik de leche, la lata, la tarta con una vela), el cajón de la lechuga mustia
  y un vaho verde. Poses: el abanico de **tarjetas de fidelización** en el guante, una ceja arriba
  (vendiendo), y la comida saliendo volando. Despiece: la corona, un tirador, un cubito, el yogur,
  la etiqueta A+++ y el kétchup.
- **La Lavadora Programa Eco** (M14c (a7b), `tools/sprites/lavadora-nuevo.ts`): el mismo marco
  de jefe (84 × 88) y el mismo **esmalte** que la Nevera (nunca coinciden: la semilla elige una de
  las dos para la planta 1), y todo lo demás distinto: el **ojo de buey** grande de cromo con su
  goma, que es la barriga y la boca (su `muzzle`), con lo de cada programa dentro (espuma hasta
  arriba en Prelavado; agua que se mueve y el calcetín rojo dando vueltas en Lavado; un remolino en
  Centrifugado); el **panel** sobre los ojos con el cajón del detergente medio abierto soltando
  polvo azul, la pantalla con el «2:59» de siempre (el «1400» en rojo centrifugando, rayas ámbar
  pesando) y el mando con la flecha en ECO; los ojos debajo del panel (párpados planos de
  superioridad en Prelavado, inclinados en Lavado, abiertos con la pupila en un punto
  centrifugando, mirándose los pies al pesar); la **toalla** encima, la etiqueta A+++ toda verde y
  la hoja ECO que se pegó ella, el calcetín rojo pillado en la goma, la manguera que no va a ningún
  sitio, **guantes turquesa** de la gama eco y **patas niveladoras** de rosca con su taco de goma
  (anda sobre las esquinas). Ocho fotogramas por programa (antes siete): el octavo es su **pose de
  ataque** (la espuma saliendo por toda la goma; un calcetín volando, sin pareja; el remolino a
  tope con los ojos dando vueltas y vapor por arriba). Despiece: el cristal, el mando, el cajón,
  el calcetín, la toalla y una pata.
- **El Router del Wifi** (M14c (a7c), `tools/sprites/router-nuevo.ts`; el viejo se queda en
  `router.ts`): router de casa ancho, en tres cuartos, de **`abs`** (material nuevo: el plástico
  blanco brillante de la electrónica, con sombras gris lila hasta índigo; ni el azul frío del
  `esmalte` ni el amarillo de `crema` y `beige`). La tapa con rejillas, un cerco de café y cuatro
  **antenas de goma negra** sombreadas como cilindros (la segunda doblada y con cinta de embalar);
  el lateral con la **pegatina de la contraseña arrancada**; delante, ojos grandes de párpado
  pesado con el iris verde de luz de estado y media sonrisa, el **logo del wifi en la frente**
  (su `muzzle`: se enciende cian al emitir), una **franja de plástico negro brillante** con las
  cinco luces (la de internet siempre en rojo) y la placa amarilla del «5G» que no es. Guantes de
  nitrilo azul (los de informática), zapatos marrones de oficina y el cable de red que sale del
  lateral y acaba en una clavija enchufada a nada. Poses: emitiendo (manos arriba, antenas y logo
  encendidos y ondas en el aire), escupiendo paquetes (boca abierta, todas las luces parpadeando,
  un paquete rojo en el guante). El **reinicio** es su cambio de fase (no lleva `clap`): ojos
  cerrados, antenas caídas, una rueda de carga en lugar del logo y las luces encendiéndose en ámbar
  una a una. **Fase 2, «actualizado»**: peor que antes: iris rojos, cejas abajo, puntas de las
  antenas al rojo, la de LAN 2 en ámbar y una etiqueta «v2.0» pegada torcida encima de la
  contraseña; sus poses, las mismas en rojo y, para las caídas de conexión, los puños al suelo, los
  ojos «> <» y el logo tachado. Despiece: una antena, una luz, la pegatina, la placa del «5G», la
  clavija de red y un trozo de tapa. **El repetidor**, 24 × 28: un enchufe de pared blanco de pie
  sobre sus dos patas de latón, una antena corta, ojos cansados, el logo del wifi pequeño entre
  ellos (su `muzzleY`) y una luz verde; desenchufado, se hunde, cierra los ojos y la antena cae.
- **La Nube de Almacenamiento** (M14c (a7d), `tools/sprites/nube-nuevo.ts`; la vieja se queda en
  `nube.ts`, que sigue dibujando su carpeta y sus balas hasta la (a10)): **una sola masa** de
  `vidrio` (casi blanca, sombras a azul pizarra) sombreada con el sombreador de volumen sobre la
  unión de diez esferas, así que las costuras entre los bultos salen solas de las pendientes; la
  barriga plana con una franja de sombra honda. Flota: nada suyo toca el suelo salvo la llovizna
  (transparente), el **cable USB** que dice que no necesita, colgando con la clavija que se balancea,
  y la sombra que pone el juego. Ojos de párpado pesado con el iris azul cielo, la boca en su
  `muzzle` (de ahí salen los archivos), la **barra de almacenamiento al 99 %** en el lado de
  sombra, la pegatina del **candado abierto** de «privacidad garantizada» y **guantes de
  chubasquero** de `mostaza`. Poses: aguantando la respiración (sincronizando: mejillas hinchadas,
  ojos apretados, un píxel más gorda), el error de conexión (ojos en X, boca temblona y el triángulo
  rojo encima), el chaparrón (manos arriba, mirando al suelo, lluvia larga y la barriga más oscura)
  y escupiendo archivos (boca abierta con un folio saliendo). **Llena**: la misma de `acero`, gris
  de tormenta, un píxel más gorda, con carpetas de `carton` clavadas, ojeras y la barra al 100 % en
  rojo; su pose propia, soltando carpetas por la barriga. Despiece: un trozo de nube, una carpeta,
  un folio, el candado, la clavija USB y la barra. Crece poco respecto a la vieja (un 7 % de área):
  la vieja ya se salía de su caja de golpes y la nueva se ciñe a ella.
- **El Muñeco de Moda** (M14c (a7e), `tools/sprites/muneco-nuevo.ts`; el viejo se queda en
  `muneco.ts`), 84 × 88: la caja de escaparate en tres cuartos, de **`cartulina`** (material
  nuevo: el rosa chicle de las cajas de muñecas, desteñido por una temporada al sol; mate y más
  cálido que el `fucsia` brillante del Sobre Sorpresa), del tamaño de su caja de golpes. Encima, la
  **pestaña de colgar con su ranura** (se ve el suelo a través), como cualquier juguete de
  percha; en el lateral en sombra, el código de barras, el «3+» y una abolladura; delante, la banda
  amarilla con «MODA» en letras de bloque y el «2025» tachado (es del año pasado), y la ventana:
  fondo azul noche con estrellas rosas y, detrás del plástico, el muñeco aplastado (el pelo dorado
  de `tostada` pegado al techo de la ventana, cara de **`vinilo`**, material nuevo, un melocotón
  más naranja y brillante que la `piel` del becario, ojos azules pintados con pestañas y ojeras, la
  sonrisa del anuncio y el colorete un poco fuera de sitio), americana turquesa y los **alambres**
  del cuello y la cintura; el reflejo del plástico, en tres trazos cortos que no tapan la cara; la
  estrella de «¡Novedad!» tachada con la cinta de «Temporada anterior», abajo a la derecha. La
  etiqueta del precio sigue siendo su hoja (`etiqueta-rebaja`, 22 × 12, redibujada con los
  materiales: blanca, amarilla, `tostada` y roja, cada rebaja pegada encima de la anterior) y ahora
  sube y baja con el cuerpo en todos los fotogramas. Manos de vinilo, vaqueros con el bajo vuelto y
  zapatillas blancas de suela rosa. Poses: posando (guiño, mano arriba y destello), lanzando
  accesorios (el bolso en la mano de atrás y un tacón rosa en la de delante), **«¡Rebajas!»** (las
  dos manos arriba junto a la pestaña, la sonrisa más grande) y el **cambio de fase** (`clap`):
  horrorizado por su precio nuevo, cejas arriba, los ojos en blanco, la boca en «O» y una gota de
  sudor. **Sin caja** (fase 3, `frameShift` 10): la cabeza grande de vinilo, el pelo **de punta en
  todas direcciones** (mechones que salen de la coronilla, cada uno de su largo), ojos de muñeca
  enormes con el iris encogido alrededor de un punto, la sonrisa rajada en la comisura, el alambre
  aún al cuello con la punta cortada y la cinta pegada en el pecho; de espaldas (todo pelo y la
  etiqueta «made in»), de frente con los ojos apretados y de lado con la nariz asomando para el
  giro, lanzando (gritando con un bolso) y cogiendo impulso para girar (las manos cruzadas, los
  ojos entornados). La caja rota (`caja-muneco`, 56 × 62): la misma caja vacía, el troquel del
  muñeco en el cartón, los alambres cortados, el plástico roto en picos brillantes, la pestaña
  arrancada y el −70 % puesto. Despiece: un tacón, una mano, la pestaña, un alambre, la estrella
  tachada y un mechón de pelo.
- **La Consola Edición Coleccionista** (M14c (a7f), `tools/sprites/consola-nuevo.ts`; la vieja se
  queda en `consola.ts`, que sigue dibujando la caja de botín y las balas): la torre de pie en tres
  cuartos (lado oscuro a la izquierda) de **`lacado`**, material nuevo: el negro piano brillante,
  casi todo azul negro hondo con **reflejos fríos y nítidos** (la veta de luz arriba a la izquierda,
  el reflejo de una ventana en diagonal, el canto de arriba encendido, un filo de luz en el canto
  del lado). Sus tonos medios se funden con el suelo, así que se usan poco: el brillo negro es eso,
  oscuro con reflejos. El oro de la edición coleccionista es `laton` (el filo de arriba, el zócalo y
  la **placa «000001»**). Ojos grandes de párpado de laca caído hacia dentro con el iris azul de
  consola; la **bandeja del disco** es la boca (su `muzzle`, la ranura de tinta), con la tira de luz
  debajo. La pegatina **«+3 %»**, la **trampilla del contenido descargable con candado** en el lado
  oscuro, dos USB (uno con pelusa), **guantes de jugador** sin dedos de `violeta` con el puño dorado
  y el **mando con cable** en la mano de delante, el cable hasta el suelo (el inalámbrico se vende
  aparte). Patas cortas de goma. Poses: la bandeja fuera con un disco (aviso), **escupiendo un
  cartucho** (ojos abiertos), **machacando un combo** con el mando en las dos manos (mirando abajo),
  una **caja de botín en alto** (iris de moneda) y **actualizando** (ojos cerrados, la barra de
  progreso verde casi vacía con «1/37», el botón ámbar). **Pase de temporada**: el pase morado
  colgado del cordón tapando la pegatina, la tira de luz de todos los colores y los iris dorados con
  el párpado más caído; su llegada (el cambio de fase, `anim.clap`) con la bandeja abierta, las
  manos arriba y destellos; y su pose de «Temporada remasterizada»: una **pegatina «HD» nueva
  encima de la vieja**. Despiece: un cartucho, un disco, el mando, el candado, un trozo de la placa
  y el pase. Crece poco (un 3 % de área), por la misma razón que la Nube: la vieja era más ancha que
  su caja de golpes.
- **La Fuente de Agua de Oficina** (M14 (j5), `tools/sprites/fuente.ts`), 84 × 96, ancla (40, 94): nacida ya
  con este estilo. La más alta y estrecha de los jefes: una torre de `beige` con la garrafa encima. La
  **garrafa** es un cilindro de `vidrio` con `azul` dentro: el agua lleva su línea de luz arriba, que se
  inclina al andar (`lean`), el brillo de la ventana por el lado de la luz y burbujas que suben. El hueco
  del vaso es la boca, los grifos (`azul` y `rojo`) los colmillos y la rejilla los dientes. Diez fotogramas
  por fase: quieta, andando, el **trago** (la boca llena de agua), los **vasos** en alto, los **dos grifos
  abiertos** y el **filtro** en la mano con los ojos cerrados. Sin garrafa mira hacia arriba, a lo que le
  falta; la nueva es `turquesa` y lleva un clip hundido. La garrafa vacía (40 × 30) rueda con la etiqueta
  dando la vuelta. Sus balas: el trago (cian, gordo, con aire dentro) y el vaso de cono, rojo y blanco.
  Para mirar cualquier hoja fotograma a fotograma: `node tools/ver-hoja.ts clave[,clave…] [salida.png]`.
- **La Política de Devoluciones** (M14 (j6), `tools/sprites/politica.ts`), 84 × 92, ancla (42, 90): una hoja de
  `crema` con una ondulación lenta (`heightShade`) entre dos rollos (`cylinderH` con su espiral en el canto).
  La cara sale del documento: el título de frente, la firma de boca, las gafas de `laton` por debajo de los
  ojos para que mire por encima. La letra pequeña son filas de palabras de 1 px, nunca una mancha. Enmendada:
  notas `amarillo`, el título en `granate`, el lacre partido y los iris rojos. Enrollada, un tubo de 52 × 23 con
  la cinta roja dando la vuelta. **Lo que lleva letras no se espeja**: el título y el «NO» de la Fuente van en
  su hoja (`EnemyAnim.badge`), como la etiqueta del Muñeco.
- **El Director de Recursos Inhumanos** (M14c (a7g), `tools/sprites/director-nuevo.ts`; el viejo
  se queda en `director.ts`, que sigue dibujando sus balas, las mamparas y la mesa larga hasta la
  (a9) y la (a10)), 84 × 88, ancla (40, 86). Tres materiales nuevos: **`bronceado`** (su moreno de
  noviembre, más naranja que la `piel` del becario), **`traje`** (gris marengo con un punto
  violeta, más oscuro y cálido que el `acero`, para que el traje no parezca cromo) y
  **`polipiel`** (la silla, granate brillante; más clara que la vieja en sus sombras, porque sobre
  la moqueta carbón de la Sala de Juntas la de antes se fundía). La cabeza, un bloque de
  `bronceado` sombreado como un cojín, con el lado izquierdo en sombra y en él la oreja con un
  **pinganillo** de luz azul (siempre está en una llamada); el pelo gris acero peinado hacia atrás
  a surcos, con la raya y el tupé con brillo de gomina. **Nunca se le ven los ojos**: las gafas
  enseñan la hoja de cálculo (cabecera, rejilla, una celda iluminada y el total en rojo), destellan
  en blanco cuando decide (aviso, palmada, sello, carta) y, presentando, reflejan **su diapositiva**
  (cabecera roja y un gráfico de barras bajando). Sentado, la sonrisa de la foto de perfil con el
  hoyuelo y una ceja arriba; de pie, la boca recta, las cejas abajo y la vena en la sien. Traje con
  hombreras de más, solapas, la corbata granate de logotipos con el pisacorbatas de `laton`, la
  acreditación de visitante colgando, el pañuelo en punta, **gemelos** de oro en los puños blancos
  (las manos flotan, pero con puño de camisa) y el anillo de sello en la de delante; zapatos negros
  con un brillo en la punta. La **silla**: respaldo alto capitoné con botones, asiento, el
  mecanismo, el pistón de cromo y la **base de estrella de cromo** (en negro desaparecía en la
  moqueta), con ruedas cuyo brillo gira al rodar. **24 fotogramas** (antes 18): sentado, respirar,
  los cuatro tiempos del impulso con los pies, el **aviso** (inclinado, los dedos en pirámide: «le
  voy a ser sincero»), la palmada y una **pose por ataque**: el sello en alto, el abanico de
  tarjetas, la carta de despido en alto y el **mando del proyector** con el punto del láser (las
  diapositivas, que antes no tenían pose); de pie (fase 3, `frameShift` 12) el mismo orden: el
  aviso con el dedo índice arriba («una cosita»), las tarjetas, el giro de espaldas (todo pelo,
  las orejas y la etiqueta de la tienda en el cuello), de frente con las manos abiertas y de lado
  (de perfil, con la nariz y una sola lente) y, antes de girar la línea de recortes, **colocándose
  la corbata**. Sentado llena su caja de golpes en más de un 80 % (bajo el asiento solo hay aire,
  el pistón y las piernas); de pie, en más de un 60 % (las piernas son el hueco). La **silla sola**
  (`silla-director`, 46 × 60, ancla (25, 58), la misma silla que la de él): con la marca de su
  peso en el asiento y la etiqueta de su chaqueta caída encima, que se levanta de una esquina
  quieta y se echa hacia atrás rodando. Despiece: las gafas con la hoja de cálculo, un trozo de
  corbata con el pisacorbatas, el sello, una tarjeta de visita, una rueda con su pata y la
  acreditación.
- **La Centralita** (M14c (a7h), `tools/sprites/centralita-nuevo.ts`; la vieja se queda en
  `centralita.ts`, que sigue dibujando sus balas, los mostradores bajos y las zonas del menú): el
  armario de conexiones en tres cuartos (lado oscuro a la izquierda) de **`teca`**, material nuevo:
  la madera barnizada de cuando las centralitas eran muebles, miel donde el barniz coge la luz y
  marrón rojizo hasta una sombra ciruela (más oscura y roja que la `haya` del sello). El lado en
  sombra va un tono más claro de lo que pediría la luz: con el tono hondo, el mueble se fundía con
  el linóleo. El cuadro de clavijas es de **baquelita** (`quemada`) con los conectores de aro de
  latón y los pilotos de las llamadas en espera, que se turnan y nunca se apagan todos. La cara: dos
  pilotos ámbar en bisel de cromo tapados por abajo en arco (**sonríen, ^ ^**) y el altavoz de tela
  `crema` con lamas, una **sonrisa de media luna** que se lee como dientes (la de una grabación:
  también cuando está furiosa). El pupitre con sus nueve clavijas de pie, las palancas y el disco
  de marcar; dos puertas con el **casco de la operadora colgado de un gancho, sin nadie**; el
  **pósit «Vuelva a llamar más tarde»** en el lado oscuro; la **placa de latón «1962»** (el juego
  la vuelve a pintar sin voltear, `placa-centralita` con `anim.badge`, para que se lea mirando a la
  izquierda); el zócalo rozado de arrastrarse. Sin piernas ni guantes: sus **brazos son los dos
  cables** de tela `violeta` (también en el cable que lanza en partida) con una **clavija gorda**
  por mano, `rojo` con núcleo blanco y negra (`goma`) en la fase 3. Poses: lanzando una clavija
  (la clavija en su `muzzle`), la **música de espera** (ojos cerrados de gusto, los cables
  dirigiendo y notas de latón; las balas siguen siendo cian), **«le paso con el departamento»**
  (el cambio a la fase 2, `anim.clap`: su clavija metida en su propio cuadro, todas las llamadas
  encendidas y el timbre sonando encima), y en la fase 3 **arrancándose las clavijas** (su propio
  `clap`, en `BossPhase.look`: ojos rojos muy abiertos, clavijas volando y chispas), **los cables
  en barrido** a los dos lados y la **música de espera rota** (notas rojas torcidas). Muda: los
  pilotos en blanco y el altavoz a oscuras. Despiece: una clavija, un trozo del cuadro, un piloto,
  el disco, el casco y el pósit.
- **La Trituradora** (M14c (a7i), `tools/sprites/trituradora-nuevo.ts`; la vieja se queda en
  `trituradora.ts`, que dibuja aún sus balas, la cinta, los rodillos, las etiquetas y las cajas): el
  jefe final es **más grande que los demás**, como ya lo era (96 × 88 cuando ellos eran 72 × 76):
  **108 × 96** frente a sus 84 × 88, ancla (53, 93); la caja de golpes no cambia y el cuerpo la llena
  en más de un 80 %. Material nuevo **`maquinaria`**, el verde martelé de toda máquina que ha
  sobrevivido a su garantía (luces salvia, sombras al verde azulado y al pizarra; más claro que el
  suelo oliva del taller y más gris que la `menta`). Cabina en tres cuartos sobre orugas (la de
  detrás asoma), la **tolva de acero galvanizado** por boca con los dos rodillos de cuchillas, la
  **tostada quemada** y la palanca de una tostadora todavía enganchadas, el triángulo amarillo de
  «no introducir las manos», un bollo y la soldadura; la **baliza naranja** en su poste, apagada en
  el diagnóstico y encendida (con su haz) desde el despiece. La placa «EN SERVICIO» con bisel y
  tornillos (la que el juego vuelve a pintar sin voltear es la misma), la visera de acero y **dos
  pilotos** con párpados de máquina que bajan hacia dentro: verdes en reposo (uno parpadea),
  **ámbar con la cruz** al diagnosticar, **rojos y más cerrados** en el despiece, **verdes con un
  visto blanco** en el control de calidad, **blancos y abiertos** al cambiar de fase. La ranura de
  salida es la sonrisa (su `muzzle`), con un peine de dientes y tiras de papel colgando; en las poses
  escupe tornillos, muelles o teclas. En el lateral, rejillas, la **seta de emergencia tapada con
  cinta** y la pegatina redonda «APTO»; delante, la tarjeta de revisión colgando; en el zócalo, la
  franja de peligro. Guantes de nitrilo azul con sus herramientas: el escáner, un destornillador del
  tamaño de una tostadora, un muelle estirado, medio teclado y la etiquetadora. **26 fotogramas**
  (antes 9): reposo, avanzar y el escáner; el cambio de fase (`anim.clap`); las mismas cuatro
  posturas en rojo para el despiece y en verde con pegatinas «APTO» por todo el cuerpo para el
  control de calidad (`BossPhase.look`), y una pose por ataque. Despiece propio
  (`despiece-trituradora`: una cuchilla, la tostada, un piloto, la franja de peligro, el escáner y
  la seta con su cinta).
- **Suelos y paredes, planta 1** (M14c (a8a), `src/art/almacen-nuevo.ts`): **chapas** de 24 × 24
  de la rampa `suelo` con la **cara lisa de un solo tono** (una sí y otra no, un punto más clara,
  en damero), la junta en el tono más hondo arriba y a la izquierda, bisel con luz por dentro de
  la junta y en sombra abajo y a la derecha, y un **remache** con su sombra en cada esquina; a
  veces un arañazo. El pozo de luz por chapa de `art/prueba/suelo.png` se probó en una sala
  entera y se quitó: su borde tramado dibujaba una estrellita en cada chapa. Tampoco hay ruido de
  píxeles sueltos encima (el de antes, ±11 al 8 %, es justo lo que la guía prohíbe). Variantes
  (con los nombres de siempre): grieta con su labio de luz y una mota de óxido, **desgastada**
  (el centro pulido un tono más claro, tramado solo en el borde, y un remache que falta, con su
  agujero), **parche** atornillado (más clara, su bisel, cuatro tornillos de acero y óxido
  asomando por un lado), **rejilla** (marco biselado, pozo casi tinta, barrotes con luz arriba y
  una moneda de latón al fondo que nadie recuperará) y **chapa estriada** (rombos de dos píxeles
  de luz y uno de sombra). **Muros** laterales y delantero: bloques de hormigón de 24 × 12 a
  tresbolillo vistos desde arriba, material nuevo **`muro`** (más gris y más oscuro que el suelo:
  la sala se lee como un foso), biselados, con algún poro. **Cinta de peligro** apagada (el
  amarillo mezclado con el suelo, nunca tan vivo como las balas), con el filo de cada franja un
  punto más claro y desconchones donde se ve el hormigón; **cantoneras** de acero con su tornillo
  donde la cinta dobla una esquina. El **tubo** de los muros, de acero redondo con abrazaderas; la
  **rejilla** del muro de delante, de lamas de acero. **Sombra de las paredes** en tres escalones
  hacia el violeta más hondo del suelo (no negro), con tramado solo en la costura entre dos
  escalones; **pozos de luz** de las lámparas en tres anillos de borde limpio (tramados, dibujaban
  círculos de puntos por toda la sala).
- **Estanterías, planta 1** (M14c (a8b), `src/art/almacen-estanterias.ts`): la pared del fondo es
  una **estantería de palés** que va de muro a muro: bloques de hormigón casi a oscuras detrás,
  montantes perforados cada 72 px, dos vigas de acero con **etiquetas de precio** y los pies
  atornillados. Todo lo que hay en ella es una devolución: **cartón** (precinto, etiqueta con
  código de barras, la flecha de «este lado arriba» apuntando abajo, el sello rojo de devuelto),
  **cajas de producto** de ocho colores con su dibujo y a veces la pegatina del −70 %,
  **electrodomésticos sin caja** (`LOOSE`: tostadora, hervidor, plancha, ventilador, radio,
  batidora y monitor, dibujados con texto y con varios colores cada uno), huecos, y como mucho una
  **caja abierta con alguien dentro que mira**. Regla de los fondos: el género usa los tonos medios
  y bajos de su rampa y se apaga un escalón cuanto más lejos está de una lámpara, para que las
  balas y los objetos brillen siempre más. El techo: tubo de acero con manguitos, **rociadores** de
  latón y **fluorescentes** con su carcasa. La **estantería exenta**: tapa de chapa más clara que el
  suelo, con bisel y tinta en los lados abiertos, **cajas encima** vistas desde arriba en las
  casillas de dentro, y delante dos baldas con género pequeño. Lo que hay en las baldas sale de su
  propio generador (`room-goods:`): cambiarlo no mueve los carteles.
- **Planta 2, Informática** (M14c (a8c), `src/art/informatica-nuevo.ts`): materiales nuevos
  **`tecnico`** (el laminado verde pantalla del suelo) y **`armario`** (chapa pintada de tabiques y
  servidores, más gris y más oscura). **Placas** de cara lisa, una sí y otra no más oscura, junta
  honda, bisel, las esquinas cortadas con la tapa del pilar y unas vetas cortas del laminado
  (rayitas, nunca píxeles sueltos). Variantes: **levantada** (mal puesta, se ven el hueco y dos
  cables; pocas y nunca dos juntas), **perforada**, **pasacables** con un cable enchufado a nada,
  **desgastada** con las rodadas de la silla y **pegatina** de inventario. Los colores de los cables
  del suelo van mezclados con la placa: con su color entero parecían objetos que recoger.
  **Paredes**: tabiques de chapa con tornillos y ranuras; rodapié con un enchufe y una toma de red
  cada dos casillas; canaleta y cajas en las laterales (el blanco `abs` mezclado con la pared: solo,
  se veía lila). **Pared del fondo**: dos baldas con tira de LED verde debajo, llenas de **pantallas
  encendidas** (pantallazo azul, carta de ajuste, texto verde, sin señal, la actualización al 99 %,
  la carita triste, el aviso de cookies con el «aceptar» en verde y el «rechazar» en gris, la oferta
  y la apagada), y un **armario de servidores** de suelo a techo cada 170 px más o menos, nunca
  delante de la puerta norte. **Servidores de dentro de la sala**: tapa clara con ventiladores y
  ranuras, y delante las unidades con sus LED y algún cable.
- **Planta 3, la Juguetería** (M14c (a8d), `src/art/jugueteria-nuevo.ts`): los cinco colores de las
  losetas son los de siempre (`EVA`); de cada uno salen su canto de luz (hacia la tostada clara), su
  canto en sombra y su ranura con `foam()`. La sombra del suelo es **marrón rojizo** (`FOAM_DEEP`) y
  no ciruela: con ciruela, la planta dejaba de ser la cálida. **Pestañas** de cabeza redonda con
  luz arriba, sombra abajo y ranura alrededor. Variantes: **letra** suelta en su hueco,
  **mordisco** de dientes pequeños en un lado, **desteñida** por el sol menos donde hubo algo,
  **estrella** con una punta despegada y **falta la loseta** (el grosor de las vecinas y tres
  cordones de cola). **Paredes**: acolchado de parque de bolas en rombos de 24 px con su botón,
  material nuevo **`ciruela`** (también la madera pintada de las baldas). Tallímetro, borde de goma
  con una **bola** de espuma en cada esquina y dibujos de niños (la familia: dos personas y una
  tostadora). **Pared del fondo**: papel de nubes en tiras que se despegan, dos baldas con
  **juguetes en caja** (ventana de plástico con alguien dentro esperando, el precio tachado dos
  veces) y **sueltos** (`TOYS`: oso, pato, pelota, robot, camión, cohete, cubos, payaso de muelle,
  casita y dinosaurio; todos inventados aquí, ninguno de nadie), y los **banderines** colgando por
  delante. Las estanterías de dentro llevan algún juguete olvidado encima.
- **Planta 4, las Oficinas** (M14c (a8e), `src/art/oficinas-nuevo.ts`): materiales nuevos
  **`moqueta`** (el único suelo gris), **`pladur`** (tabiques, placas de techo y laminado) y
  **`fieltro`** (la tela azul grisácea de mamparas y sillas). **Moqueta** de cara lisa con un
  **cordoncillo** cada 4 px, a lo ancho en una loseta y a lo largo en la siguiente; la junta, apenas.
  Variantes: **café** restregado (cerco oscuro, centro pálido), **gastada** donde vivía una silla
  (con las cinco marcas de las ruedas, flojas: más oscuras parecía un sumidero), **otra partida**
  (solo un poco más azul: con la mitad de `fieltro` parecía una casilla que pisar), **chicle** y
  **esquina levantada** con su cola. **Paredes**: el falso techo sigue por encima, placas de fibra en
  su rejilla, alguna con difusor de aire. Rodapié de PVC con cajas de suelo, **radiadores** de hierro
  (uno de cada tres con un calcetín secándose, verde: en rojo parecía un corazón) y **pósters** de la
  cima, los remeros y el iceberg. **Pared del fondo** por tramos, cada uno distinto del anterior y
  ninguno delante de la puerta: **archivo** (tres baldas de archivadores AZ por años), **ventana** con
  la persiana medio echada (la oficina de al lado, donde alguien sigue con la pantalla encendida, o la
  calle de noche con otras oficinas igual) y **muebles** (`THINGS`: fuente de agua, ficus, perchero
  con la chaqueta que nadie recogió, fotocopiadora, máquina de café, trituradora, silla y la caja del
  despedido; y archivadores metálicos con el cajón que no cierra), con un corcho o un **valor de la
  empresa** en vinilo al que le falta una letra y otra se descuelga. **Armarios de cubículo** dentro de
  la sala: tapa con lo que alguien dejó encima y frente de tela con algo clavado, nunca lo mismo que
  el vecino.
- **Planta 5, Atención al Cliente** (M14c (a8f), `src/art/atencion-nuevo.ts`): materiales nuevos
  **`linoleo`** (el azul petróleo del suelo) y **`servicio`** (la pintura «Azul Servicio» y todo lo que
  se pintó con ella, más gris). **Linóleo** liso en rollos de dos casillas, con la soldadura entre
  rollos (ranura y cordón con luz) y pocas vetas, flojas y sin dirección común: más marcadas y todas
  hacia el mismo lado, parecía que llovía. Variantes: **tacones**, **quemaduras**, **bulto** de humedad
  (solo su borde de luz y el de sombra: con volumen entero parecía una pelota con la que tropezar),
  **remiendo** de otro azul con su cinta y **huellas** de «espere aquí» (sin círculo alrededor: con
  él eran una cara). **Muros** de azulejo de 12 px con su brillo, alguno caído. Rodapié: el linóleo que
  sube en curva, con su remate de acero. **Expositores** de folletos con un solo bolsillo lleno. Techo
  de lamas con altavoces y una lama descolgada. **Pared del fondo**, la sala de espera: **ventanillas**
  (persiana y «CERRADO», «VUELVO», «PAUSA» o «SIGUIENTE», a veces con luz por debajo; o la cabina con
  la silla vacía o alguien de espaldas con cascos), **sillas** en bancada (una falta, otra la guarda un
  abrigo) y `THINGS`: la máquina de turnos, el buzón de sugerencias montado sobre una trituradora, el
  teléfono descolgado, la planta, la máquina de agua de lechuga y la fuente. Bajo los carteles solo
  van sillas. **Mostradores** de dentro: mampara con reflejos y agujeros, y delante el número, la
  tarjeta o la flecha a otro mostrador, por su sitio en la fila.
- **Planta 6, el Taller de Reacondicionado** (M14c (a8g), `src/art/taller-nuevo.ts`): materiales nuevos
  **`baldosa`** (el blanco que la grasa dejó en caqui) y **`nave`** (el verde de fábrica de la chapa).
  **Baldosa octogonal** lisa de 24 px con un taco verde oscuro donde se juntan cuatro. (Primero fueron
  baldosas de 24 × 12 a rompejuntas: vistas desde arriba eran un muro de ladrillo tumbado.) Variantes:
  **grasa** (dos manchas planas y la pasada del trapo; con brillo y cola parecía una bala de cañón),
  **grieta** de lado a lado con una lasca (con grietas saliendo de un golpe en medio era una araña),
  **desagüe**, **huella** de máquina con sus cuatro pernos, **hueco** con el mortero peinado (poco
  oscuro: más, era un pozo) y **gotas de estaño**. **Muros** de chapa ondulada con solape, tornillos,
  óxido y algún remiendo. Rodapié: angular verde desconchado. **Aire comprimido** con manguera en
  espiral y manómetro en rojo. Cercha y raíl amarillo de la grúa. **Pared del fondo**, el taller:
  **bancos** con algo abierto encima bajo el flexo, **gavetas** por colores, el expositor **«ANTES /
  DESPUÉS»** (la misma tostadora dos veces; la segunda, con pegatina) y `TALL`: carro, bombonas,
  compresor, esmeril, lavadora retractilada que gotea y disolvente. Bajo los carteles solo va lo bajo
  (`LOW`). En el **tablero** siempre falta alguna herramienta, con la nota de quién la tiene. **Jaulas**
  de dentro: tapa y frente de malla, las piezas apagadas detrás (a pleno color competían con los
  enemigos), etiqueta verde o candado por su sitio en la fila. Las cintas, con bastidor verde.
- **Las puertas** (M14c (a8h), `src/art/puertas.ts` y `tools/sprites/persianas-nuevo.ts`): por el hueco
  se ve el **paso** a la sala siguiente: de frente, un pasillo con sus paredes cerrándose; a los lados y
  abajo, el suelo de la planta desde arriba, apagándose en cinco escalones. Nunca es más claro que el suelo
  de la sala. Umbral de acero gastado y **marco** de 4 px, uno por planta: franjas de peligro, chapa con
  tira de LED (uno fundido), bloques de construcción, chapa de madera, acero con la línea azul y verde
  martillado con pernos. **Persianas**: los 9 px de arriba son la caja del rollo con el piloto (rojo o
  verde), lo único que queda a la vista al subir; debajo, lamas de 4 px entre guías, y el cartel: «CERRADO»
  pintado a plantilla, una pantallita con «ERROR», las luces de feria (una encendida), «REUNIÓN»,
  «CERRADA» con la flecha a la de al lado y «AVERIADA» con cinta. Para verlas todas: `node
  tools/ver-puertas.ts`.
- **Los trastos** (M14c (a9a), `src/art/decor.ts`): decoración que no se toca, seis por planta. Son datos
  (`JUNK`): filas de letras, las cifras son tonos del material del trasto y las letras, colores fijos.
  Contorno de tinta cerrado y todo el color **hundido un 27 % hacia la tinta**, para que no parezcan cosas
  que recoger ni que usar. Al dibujar uno nuevo, cuidado con **dos manchas claras simétricas**: a este
  tamaño son unos ojos. Para mirarlos todos sobre su suelo: `node tools/ver-trastos.ts`.
- **Lo pequeño del suelo** (M14c (a9d), `src/art/suelo.ts`): todo lo que cambia por planta está en
  `FLOOR_LOOKS`. **Restos**: filas de letras como los trastos, de 10 × 7 como mucho, sin contorno, hundidos
  un 36 % y con un hilo de sombra debajo; cinco o seis por planta más el recibo y el cable enrollado, que
  salen en todas. **Pintura**: se gasta a manchas (`worn`, ruido suave), nunca cada tantos píxeles, que hace
  ilegibles las palabras; las letras y las flechas se apagan pero no se borran. Ningún resto cae encima de
  una palabra ni se pinta nada donde irá la alfombra. **Felpudos** de coco con marco de goma y **alfombras**
  con cenefa de rombos y flecos. Ojo con los restos que tienen dos manchas oscuras juntas: el turno con dos
  cifras era un fantasma. Para verlo: `node tools/ver-suelo.ts`.
- **El Mostrador y las máquinas** (M14c (a9c), `tools/sprites/mostrador-nuevo.ts` y
  `maquinas-nuevo.ts`): cajas en tres cuartos (`box34`) con los materiales de siempre. Los que hablan
  crecen y llevan la cara en su pantalla: la **Caja de Devoluciones** (44 × 58, esmalte `menta`: dos dígitos
  verdes bajo los párpados, y el cajón es la boca), el **Chatarrero** (50 × 48: un transistor `granate` en
  el asiento del niño, con los ojos en el dial) y el **autocobro** (40 × 46, la pantalla en rojo al
  negarse). Los rojos de fondo (carteles, franjas, carcasas) son `granate`; el `rojo` de las balas, solo en
  luces y botones. El tablón lleva fotos de carné de 11 × 12 (`FACE_W`, `FACE_H` en `src/art/hub.ts`), las
  mismas del panel, sobre `vidrio` para que las siluetas se lean. La cinta avanza 2 px por fotograma y sus
  listones y flechas se repiten cada 8: quien la toque, que lo mantenga o dará saltos (lo mira un test).
  Los dos montacargas comparten la plancha (`plate`): franjas de peligro y flecha abajo, o verde oficial y
  flecha arriba; su centro no se mueve, que el juego cuenta con él. Para verlo todo: `node
  tools/ver-mostrador.ts`.
- **En las salas con forma**, lo que va de pie en la pared del fondo se reparte por tramos de la misma
  cara (`stretches` en `src/art/room.ts`, plantas 5 y 6), para que nada quede partido en la esquina.
- **Lo que no cambia**: tres cuartos mirando a la derecha, manos flotantes sin brazos, piernas
  cortas con zapatos propios, cabeza grande con actitud (párpados caídos, cejas hacia dentro),
  2 o 3 detalles con chiste por personaje (la pegatina del −70 %, la tostada quemada que humea),
  el óxido en motas sueltas, y las balas: enemigas saturadas (rojo, cian) con núcleo blanco y
  del jugador en naranja y amarillo. El suelo sigue igual de oscuro (luminancia media entre 0,035
  y 0,075) para que las balas se lean.

- **Las armas** (M14c (a13), `tools/sprites/armas-nuevo.ts`): las diez a **22 × 14** (antes 18 ×
  11): crecen cuatro píxeles por detrás y tres por arriba, así que la mano (`GUN_GRIP`, en
  `src/render/hud.ts`) y la boca siguen donde estaban y la simulación no se entera. Un solo dibujo
  para la mano, el suelo, la tienda, las fichas y el marcador, con la boca a la derecha. Se pintan
  como filas de letras sobre una clave de materiales (`pixels`), más cilindros y elipsoides donde hay
  volumen. **Las cuatro filas de abajo las tapa la mano**: ahí solo va la empuñadura; lo que
  distingue al arma va arriba. Cada una tiene un color y una silueta que no repite otra (el test pide
  menos de 0,85 de solape):
  - **Secador**: carcasa redonda rosa con rejilla, aro de cromo, boquilla encendida, la placa roja de
    los 2200 W y la quemadura junto a la boquilla.
  - **Grapadora**: abierta en cuña, el brazo rojo sobre su base de acero, una grapa colgando, la
    bisagra de latón, la pegatina del inventario y una mira de punto rojo que no hacía falta.
  - **Plancha**: de perfil con su asa en arco, depósito azul, la punta al rojo y una empuñadura de
    pistola pegada con cinta de embalar.
  - **Megáfono**: tambor rojo con cinta en la tapa de las pilas, bocina crema y garganta oscura.
  - **Etiquetadora**: cuña azul, rollo encima, ruedas del precio, palanca y una etiqueta a medio salir.
  - **Picahielos**: tolva transparente con cubitos de zumo; el enchufe cuelga, sin enchufar.
  - **Pulverizador de Almidón**: cabezal turquesa, botella blanca con el limón y la costra en la boquilla.
  - **Notificaciones**: campana dorada tumbada, el badajo fuera y el globo rojo con el «1».
  - **Soldador**: mango rojo gordo con banda amarilla, anillos, punta al blanco y una gota de estaño.
  - **Mando**: largo y negro, la tapa de las pilas con cinta, botones y la bombilla infrarroja.
  El arma se dibuja por detrás del cuerpo solo si apunta casi recto hacia arriba (antes, desde unos
  20°, y los cuerpos nuevos, más grandes, la tapaban entera). Para mirarlas todas en la mano:
  `npm run build && node tools/ver-armas.ts`.

- **Los efectos** (M14c (a10a), `tools/sprites/efectos-nuevo.ts`): bandas duras de la paleta, nunca un
  degradado, y **nada se desvanece: se enfría y se rompe en pedazos** (agujeros de ruido, inclinados
  para que no sigan la rejilla). Todo se genera con su semilla, así que sale igual siempre.
  - *Nubes* (`makeCloud`): bolas lanzadas desde el centro; cada píxel es de la más cercana y toma el
    tono de la luz y de lo frío que esté. De ahí salen la **explosión** del bidón (112 px: de blanco a
    amarillo, rojo y humo ciruela), el **cortocircuito** de la regleta (80 px, azul), la **baja** de un
    enemigo (52 px: un fogonazo crema que se vuelve polvo lila) y el **polvo** (12 px, gris lila
    claro, porque el juego lo tiñe). La bola de fuego no pasa del radio que hace daño.
  - *Estrellas* (`makeStar`): el impacto (17 px), el crítico (27, seis puntas y acaba en rojo) y la pared
    (11, de acero): estrella blanca, aro y puntas sueltas.
  - *Destellos* de disparo: lengua de fuego, o nube de vapor en las planchas (`look.flash: 'vapor'`),
    en dos tiempos.
  - *Quemadura*: hollín con rayos desiguales en el suelo.
  - En el juego, `burst()` toca una hoja entera una vez. Las grandes van **por debajo de las balas**.
- **Las balas** (M14c (a10b), `tools/sprites/balas-nuevo.ts`): la regla no cambia: **las tuyas, naranjas y
  amarillas; las que duelen, rojas o cian con el centro blanco y el borde oscuro**. Dos fotogramas que
  alternan, y el dibujo centrado en el punto que golpea (una cola lleva el mismo hueco por
  delante). Aire caliente con cola deshilachada, grapa al rojo, etiqueta que aletea, cubito de zumo que
  da vueltas, vapor y almidón hechos de círculos, gota de estaño, onda con su eco, globo con su
  punto rojo y pulso infrarrojo. El borde de las enemigas es granate o verde azulado, no tinta: con
  tinta parecían más pequeñas de lo que son. Las demás balas de enemigos y jefes, aquí debajo.
- **Las demás balas enemigas** (M14c (a10c), `tools/sprites/balas-enemigas-nuevo.ts`, 32 colores de bala
  en total): la misma regla, sin excepción de tinta. El papel (facturas, folios, tarjetas, tiques,
  archivos, diapositivas) es blanco con un canto grueso de color. Las cosas **giran de verdad**:
  `spin()` da las cuatro caras de una tarjeta (frente, de lado, de canto, dorso) y `wholeTurn()` las ocho
  de una vuelta entera a partir de dos dibujos (recto y a 45°). De canto nunca miden menos de 4 px: una
  bala no puede convertirse en una raya. Las pegatinas del Muñeco, antes amarillas, son **rojas con el
  «%» blanco** (el amarillo es tuyo); sus zapatos y bolsos siguen en `fucsia`, la única excepción.
  El tamaño de cada fotograma no se toca sin medir: el juego escala las balas enemigas con él.
  Velocidad y fotogramas de cada una, en `BULLET_ANIM` de `GameScene.ts`. Lo que se lanza en parábola
  (productos caducados, carta de despido) sí lleva tinta: es una cosa, no una bala.
- **Lo que queda en el suelo** (M14c (a10c)): la **escarcha** es hielo fino (se ve el suelo) con costra
  blanca arriba y cian abajo, plumas de hielo, grietas con su filo de luz y cristales de pie; la **tinta de
  DENEGADO** falla por zonas y su marco interior se abre a los lados de la palabra; el **estaño** es un
  espejo con el borde naranja (es tuyo); la **plastilina**, un pegote ciruela con vetas. Los **charcos de
  agua** se calculan píxel a píxel (`src/art/charco.ts`): lóbulos según el sitio, la orilla de arriba en
  sombra, la de abajo con luz y el reflejo de la lámpara; nunca salen de la elipse que moja.
  Para mirarlo todo junto: `node tools/ver-balas.ts salida.png [clave,clave…]`.

- **Los trastos que se usan** (M14c (a9b), `tools/sprites/props-nuevo.ts` y `estanteria.ts`): lo que
  estorba, tapa, vuelca o explota en una sala de combate. Las cajas de choque no cambian: el dibujo crece
  **hacia arriba** (4 px) y a lo ancho sigue siendo el de su caja, para que la bala dé donde parece.
  - **Regla: lo que explota es rojo y lleva la etiqueta amarilla, en las seis plantas**, y nada más que
    estorbe es rojo (lo mide `tests/estilo-a9b.test.ts`). Bidón de aceite, batería de SAI hinchada
    (sustituye al dispensador de agua, que no avisaba de nada), bombona de helio con dos globos, cafetera
    de la sala de reuniones, buzón de reclamaciones a rebosar y bidón de grasa usada.
  - **Volumen**: `block()` (tapa clara, canto encendido, frente en tonos medios) y `can()` (cilindro de
    pie sombreado por columnas, con el pie curvo). Lo pequeño, filas de letras sobre una clave de
    materiales, como las armas.
  - **Tres de cada caja** (precintada, frágil, abierta con una pila diminuta y mucho corcho; monitor
    rajado, con error, con un agujero…) y **dos mesas puestas** por planta: van en fila y la misma cosa
    repetida cantaba. Las reparte `variantAt()` por casilla, sin azar.
  - **A medio romper cambia el dibujo**, no solo el tinte: el bidón y la garrafa, agujereados y perdiendo
    lo suyo; las mesas volcadas, con agujeros de borde astillado y mordiscos en el canto (`battered()`,
    que solo toca el tablero); la estantería, con una balda colgando y la caja de arriba resbalando.
  - La **estantería** lleva los mismos aparatos devueltos que la pared del almacén (`LOOSE`).
  - **Lo que se abre o se compra** (`tools/sprites/botin-nuevo.ts`): la **caja fuerte**, de acero con su
    disco, la ranura con el resguardo a medio tragar y la franja de peligro; abierta, la tapa detrás y
    el resplandor de oro. La **premium** pasa de granate a **`violeta` con herrajes de `laton`** y una
    corona que se puso ella: el rojo es de lo que explota. El **expositor** de la tienda con la tapa
    iluminada, el **maniquí** (vinilo, peluca torcida, bigote de boli), la carpeta de los documentos y el
    rasca.
  - Se miran con `node tools/ver-props.ts salida.png [clave,prefijo*… [zoom]]`.
- **Los trastos de las salas de jefe** (M14c (a9e), `tools/sprites/salas-jefe.ts`): mismas medidas y anclas
  que antes (las constantes siguen con cada jefe). Lo que **va por debajo de las balas es oscuro o se
  transparenta**: la cinta de la Trituradora (goma casi negra, el galón gastado pero legible: dice hacia dónde te lleva el suelo) y las zonas del menú
  de voz (tecla de teléfono a rayas; más de tres cuartas partes dejan ver el suelo). Lo que **tapa un hueco
  llena su casilla entera**: las mamparas de cristal esmerilado con su punto rojo a la altura de la frente
  y los mostradores bajos de `servicio`, con la placa del departamento y lo que queda de él encima (el
  timbre, los impresos por triplicado, un teléfono de averías averiado, la planta del último de Bajas).
  La **mesa de juntas**, de `teca` barnizada con el reflejo de las lámparas, cinco sillas vacías y uno de
  cada cosa. La **caja de botín** es un cofre lacado cuya cerradura admite monedas.

### La luz y el ambiente (M14c (a12), `src/art/luz.ts` y `src/render/ambiente.ts`)

- Cada planta (y el Mostrador) tiene su entrada en `FLOOR_LIGHTS`: el color de sus lámparas, el de sus
  rincones (oscuro y del tono de su suelo, nunca negro), cuánta penumbra y qué flota en el aire. Una planta
  nueva, una entrada nueva.
- **Todo en escalones limpios**, como los pozos de luz pintados: ni degradados ni tramado.
- **Penumbra** lejos de las lámparas (tres escalones, como mucho un 40 %): en el rincón más oscuro se sigue
  viendo el suelo. **Tubos**: un cono de luz sobre la pared del fondo; en las plantas 1, 4 y 6, uno está
  averiado y parpadea cada siete segundos (con «Destellos suaves», no). **Viñeta** del color de la planta,
  con el centro limpio.
- **Las balas, el disparo y las explosiones alumbran el suelo**, por debajo de las sombras y de todo el
  mundo: rojo o cian las enemigas, ámbar las tuyas. Cuantas más balas hay, menos alumbra cada una
  (`crowdDim`): una cortina entera dejaría el suelo rosa y no se verían.
- **Motas** de un píxel (polvo, pelusa, purpurina, papel, hollín): pálidas, lentas y visibles solo donde hay
  luz; nada que se pueda tomar por una bala.
- **Sombra** de cada uno: violeta, en dos tonos (donde pisa y el borde), tan ancha como su cuerpo
  (`shadowSize`, de la caja de impacto). Los que vuelan, pequeña.

### El final verdadero (M14c (a14), `tools/sprites/final-nuevo.ts`)

La caja de reacondicionado se ve a 3×: cada píxel cuenta. Cartón `carton` (frente claro, costado en
sombra, canto con luz), franja `granate`, precinto `haya`, y los chistes de los cartones del almacén (las
flechas hacia abajo, la copa rota, el código de barras tachado). En la estantería, montantes `azul`
perforados y vigas `mostaza`; dentro de cada caja vecina, un producto de los sueltos del almacén (`LOOSE`).
El primer plano lleva detrás el mismo almacén ampliado, no un fondo liso; y en el taller, un foco sobre
quien está en la mesa.

### La interfaz (M14c (a11), `src/render/ventana.ts` y `tools/sprites/interfaz-nuevo.ts`)

Todo lo que no es el mundo es el **panel de mandos de un electrodoméstico viejo**: cristal ahumado
(`GLASS`, casi tinta, azul violeta) y acero. Ninguna pantalla pinta su propio recuadro: se usan
estas piezas, que solo necesitan `fillStyle` y `fillRect` y se prueban sin navegador.

- `hudPlate`: placa del marcador; cristal que deja ver un poco la sala, bisel de 1 px y esquinas
  cortadas. `panel`: ventana de menú; marco de acero de 3 px con un tornillo en cada esquina, cinta
  de peligro inclinada y una línea de acento al pie. `card`: ventana de descripción, bisel fino y
  cantoneras del color de lo que cuenta. `formSheet`: partes y papeles, con la cabecera del color
  del impreso y sus agujeros de corte.
- `well` (hueco hundido para un icono), `selected` (línea elegida: franja azul con lengüeta de oro),
  `groove`, `scrollBar`, `gaugeTube` con `fillGauge` (barras de tres tonos) y `battery`.
- Colores de texto en `UI`: oro para títulos y lo elegido, crema para leer, gris para lo secundario,
  turquesa para lo especial. Todos a 4,5:1 o más sobre el cristal (salvo `dim`, lo no disponible).
- **Corazones**, 11 × 10 y a 10 px uno de otro (comparten el contorno): plástico rojo con brillo en
  un casquillo de acero; el vacío **es** el casquillo, con la misma silueta, y el medio se parte en
  zigzag. Garantía: papel con una marca azul (un sello redondo parecía un ojo). Turbo: franja
  amarilla inclinada. Sobretensión: rayo de 1 px marrón (ancho y oscuro parecía un corazón roto).
  En el suelo son los mismos con su extra: etiqueta de recambio, llama, chispas.

- **La letra grande** (`FONT_BIG`, «Texto grande», títulos y sellos): las mismas letras a 16 px con las
  diagonales unidas (`smooth`), un tono más oscuras de la mitad para abajo y contorno fino. Las esquinas
  rectas se respetan: redondeándolas, la D era una O y la U una V. Mide justo el doble que la pequeña, así
  que las maquetaciones valen. La cara se elige con `face(tamaño)` o `sized(texto, tamaño)`, nunca
  escalando la pequeña.
- **El logotipo** (`src/art/logo.ts`): rótulo de tienda esmaltado, oro con canto rojo y contorno de tinta;
  a la última A se le ha soltado un tornillo.

## Lo que el humano pidió expresamente

- Pixel art al estilo de Enter the Gungeon y The Binding of Isaac: cabeza grande, cuerpo
  pequeño, mucho carácter.
- **Vista lateral de tres cuartos mirando a la derecha**, no de frente. Para mirar a la
  izquierda se voltea el sprite en horizontal.
- **Sin brazos ni piernas de palo.** Manos flotantes y redondeadas (3×3 px), como en Gungeon.
- **Piernas cortas pero visibles** (unos 4 px), con zancada y zapatos propios de cada personaje.
- **Nada de estética infantil o kawaii.** Caras con actitud: cansancio, rabia, suficiencia.
- **Mucha personalidad en los detalles:** cada personaje lleva 2 o 3 detalles que cuentan un
  chiste (la tostada quemada que humea, la etiqueta del -70 %, el reloj en 12:00, la polilla).
- Los electrodomésticos son humanoides. Algunos personajes jugables y jefes pueden no serlo
  (por ejemplo, el Becario Eterno es humano).

## Proporciones

| Tipo | Lienzo | Notas |
| --- | --- | --- |
| Personaje jugable | unos 40 × 40 px | La cabeza ocupa el 55–60 % de la altura |
| Enemigo normal | unos 32 × 36 px | Igual de proporciones que el jugador |
| Jefe | unos 72 × 76 px | Puede tener manos grandes, nunca brazos |
| Arma en mano | unos 18 × 11 px | Vista de lado, cañón hacia la derecha |
| Objeto recogible | 16 × 16 px | Silueta clara, legible a tamaño real |
| Casilla de suelo | 24 × 24 px | Remaches, juntas, suciedad sutil |

La resolución interna del juego es 480 × 270 (16:9) y se escala con números enteros.

## Técnica

- **Contorno negro de 1 px** (`#0e0c16`) alrededor de toda la silueta.
- **Luz desde arriba a la izquierda.** Cada material usa una rampa de 4 tonos (luz, base,
  sombra, sombra profunda). La cara lateral del objeto va en la rampa más oscura.
- Cabezas de electrodoméstico como **cubos en tres cuartos**: cara superior clara, cara lateral
  izquierda oscura y cara frontal a la derecha, donde van los ojos.
- Ojos: rectángulos negros de 2–3 px con un píxel de brillo blanco; párpados del color de la
  carcasa para dar actitud.
- Desgaste: puntos de óxido (`#b8683a`), abolladuras, pegatinas. Sin pasarse.
- Sombra en el suelo: elipse oscura semitransparente bajo los pies.
- Sin degradados suaves ni antialiasing. Sin filtros de difuminado: el juego se escala con
  `pixelArt: true`.

## Paleta base

| Nombre | Hex | Uso |
| --- | --- | --- |
| Negro Letra Pequeña | `#0e0c16` | Contornos, ojos |
| Blanco Roto | `#f4f1e8` | Brillos, texto |
| Gris Electrodoméstico | `#b7bed0` / `#858ea8` / `#5a627c` | Carcasas metálicas |
| Rojo Oferta | `#e0453b` | Balas enemigas, peligro, corazones |
| Amarillo Liquidación | `#f6c431` | Cupones, coronas, avisos |
| Naranja Tostada | `#ffb347` / `#ff7a1f` | Disparos del jugador, resistencias al rojo |
| Azul Aspirador | `#5f93d4` | Aspirador, plásticos |
| Cian Nevera | `#69dbd8` | Hielo, chispas eléctricas |
| Verde A+++ | `#58b45a` | Etiquetas energéticas, pantallas |
| Rosa Secador | `#e88fa4` | Secador |
| Marrón Cartón | `#a98258` | Cajas, maletines |
| Suelo | `#3a4060` / `#353b58` | Baldosas del almacén |

El aro blanco de la opción «Aro en las balas enemigas» es solo suyo: nada más del juego lleva un aro blanco entero.
Las balas enemigas siempre en colores saturados (rojo, cian) con núcleo blanco. Las del
jugador, en naranja y amarillo. Nunca se confunden.

## Animaciones mínimas por personaje

| Animación | Fotogramas | Notas |
| --- | --- | --- |
| Reposo | 2–4 | Respiración: la cabeza sube y baja 1 px |
| Andar | 4–6 | Zancada de las piernas, las manos se balancean |
| Rodar | 4–6 | La cabeza gira sobre sí misma; destello al empezar |
| Golpe | 1–2 | Destello blanco de 1 fotograma |
| Muerte | 4–8 | Se desmonta en piezas (tornillos, muelles, chispas) |

Cada personaje jugable suelta sus propias cuatro piezas de 8 × 8 (`despiece`, `despiece-batidora`,
`despiece-plancha`, `despiece-becario`, `despiece-movil`), con sus colores, para que el montón diga de
quién era: las dos primeras salen de arriba y las otras dos de abajo. El Becario no es un aparato:
sus piezas son papeles y oficina, y no echa chispas ni humo.

### Animación de los enemigos

Las mismas reglas que la tostadora: piernas en una capa y cuerpo en otra; respiración bajando
el cuerpo 1 px; zancada de cuatro fotogramas (contacto, paso elevado 1 px, contacto con las
piernas cruzadas, paso elevado). Las piernas crecen 1 px cuando el cuerpo sube. Los muy grandes
(la Nevera) no cruzan las piernas: levantan un pie 2 px cada vez. El fotograma 0 de cada hoja es
siempre el sprite aprobado. Qué fotogramas se usan lo dicen los datos (`anim` de cada enemigo).

## Escenarios

- La planta 1 es el almacén del vertedero: suelo de baldosas metálicas con remaches, líneas de
  seguridad pintadas, estanterías llenas de cajas en la pared superior, cintas amarillas y
  negras en los bordes, charcos de aceite, rejillas, barriles y carros de la compra.
- Viñeteado suave y focos de luz cálida de los fluorescentes.
- Cada planta nueva necesita su propio juego de casillas y su color dominante.

### Planta 2: Informática (`src/art/informatica.ts`)

Color dominante: **verde pantalla** (suelo `#304541` / `#2c403d`, juntas `#1c2a28`, paredes
`#1b2524`), igual de oscuro que el almacén para que las balas se lean igual en las dos plantas
(lo vigila `tests/roomart.test.ts`).

- **Suelo técnico**: placas de 24 × 24 sobre pilares, con el borde de arriba y de la izquierda
  iluminado, la junta oscura abajo y a la derecha, un cuadradito oscuro donde se juntan cuatro y
  vinilo moteado. Variantes: placa levantada (rendija con cables de colores), pasacables con un
  cable que no va a ninguna parte, desgaste de sillas de oficina, pegatina de inventario medio
  despegada y placa perforada de ventilación (rara).
- **Suelo**: anillos de café, manchas de tóner, cubrecables de goma de lado a lado (en lugar de las
  rodadas de carretilla), teclas sueltas y memorias USB (en lugar de tornillos), zona de
  «DEMO / EXPOSICIÓN / AGOTADO» y letras en verde gastado («REINICIE Y VUELVA», «ACEPTE LAS
  COOKIES»…). Las líneas de seguridad, en verde.
- **Paredes**: racks de servidores con LEDs en lugar de estanterías; canaleta blanca con enchufes y
  switches de red en las laterales; rodapié-canaleta gris con enchufes en lugar de la cinta
  amarilla y negra. Arriba, bandeja de cables con cables colgando y paneles LED fríos (la luz es
  fría, no cálida). En la pared del fondo, monitores encendidos (pantallazo azul, carta de ajuste,
  texto verde, «sin señal», una actualización atascada) y cajas de portátil; el reloj sigue en las
  12 y el turno es una barra de progreso en el 99 %.
- Salas: entrada con felpudo «CONECTANDO» y cartel «PLANTA 2 · INFORMÁTICA»; tienda con alfombra
  azul; tesoro «COPIAS DE SEGURIDAD»; secreta «PAPELERA DE RECICLAJE»; jefe «SALA DE SERVIDORES»
  con interferencias (nieve verde y píxeles muertos) en lugar de escarcha.
- Obstáculos: arriba, la caja es un **monitor de tubo** beis con un pósit, el bidón es una **fuente
  de agua** con la garrafa casi vacía y el carrito es una **silla de oficina** con ruedas (las
  balas pasan por encima, como con el carrito). Miden y chocan igual que los del almacén (sprites
  `caja-2`, `barril-2`, `carrito-2`). Las persianas, gris verdoso con la tira de goma del rodapié
  en vez de la cinta amarilla y negra (`persiana-*-2`). Regla: una versión de planta de un sprite
  se llama `<id>-<planta>` y mide lo mismo que el original.

### Planta 3: Juguetería (`src/art/jugueteria.ts`)

Color dominante: **cálido** (rojos y mostazas desvaídos de las losetas de goma, con azul, verde y
rosa en menor medida; paredes ciruela `#291d2b`), igual de oscuro que las otras dos plantas
(`tests/roomart.test.ts` lo vigila, y también que sea cálido y distinto de las otras).

- **Suelo de goma EVA de puzle**: losetas de 24 × 24 de cinco colores desvaídos (`EVA`), nunca
  del mismo color que la de la izquierda ni la de arriba, con textura de espuma, la junta oscura
  arriba y a la izquierda y la pestaña del puzle en cada lado compartido (sale hacia un lado o al
  otro alternando, con su ranura). Los colores están apagados a propósito: más vivos, el suelo
  competía con las balas. Variantes: loseta que falta (hormigón gris con restos de pegamento; ahí
  no hay pestañas), loseta de abecedario (la letra o el número recortado), mordisco en una esquina,
  descolorida por el sol y pegatina de estrella medio despegada.
- **Suelo**: garabatos de cera, purpurina, la **carretera de alfombra** de juguete de lado a lado
  (en lugar de las rodadas), piezas de construcción y canicas (en lugar de tornillos), zona de
  «ZONA DE JUEGO / NO TOCAR / AGOTADO» y letras en rosa gastado («PILAS NO INCLUIDAS», «EDAD: 3+»,
  «NO APTO PARA ADULTOS»…). Las líneas de seguridad, en ciruela.
- **Paredes**: estanterías de juguetes en caja (cada caja con su ventana de plástico, el juguete
  dentro y, a veces, el precio tachado) en lugar de estanterías de chapa; tallímetro de colores en
  las laterales y dibujos de niño con chincheta; rodapié de las piezas de borde de las losetas, de
  colores. Arriba, una guirnalda de banderines (le faltan algunos) y lámparas de luz cálida algo
  rosada. La pared del fondo es papel pintado de nubes que se despega en tiras (se ve el yeso y el
  rizo de papel). El turno es un cartel de precios con todos los precios tachados.
- Salas: entrada con felpudo «A JUGAR» y cartel «PLANTA 3 · JUGUETERÍA»; tienda «TODO A UN TICKET»
  con alfombra morada; tesoro «CARTAS A LOS REYES»; secreta «RETIRADOS POR SEGURIDAD»; jefe
  «ESCAPARATE DE NOVEDADES» con confeti de un lanzamiento al que no vino nadie.
- Obstáculos (`caja-3`, `barril-3`, `carrito-3`, `mesa-3`): una **casita de muñecas** rosa
  cerrada por reformas (cinta amarilla y negra en la puerta), una **bombona de helio** roja con dos
  globos atados (roja como el bidón: explota igual), un **caballito de balancín** desteñido (bajo:
  las balas pasan por encima) y una **mesa de manualidades** de plástico amarillo con patas rojas.
  Las persianas, ciruela, con el rodapié de colores y una tira de luces de feria fundidas (solo
  queda una encendida, en rosa) (`persiana-*-3`).

### Planta 4: Oficinas (`src/art/oficinas.ts`)

Color dominante: **gris neutro** (ni el azul del almacén, ni el verde de Informática, ni el cálido
de la Juguetería; paredes casi negras `#232227`), igual de oscuro que las demás (`tests/roomart.test.ts`
lo vigila). La planta más apagada a propósito: aquí el color lo ponen los enemigos y las balas.

- **Moqueta en losetas** de 24 × 24 colocadas a contrapelo (el pelo va a lo ancho en una y a lo
  largo en la siguiente, y cada dirección tiene un gris un pelo distinto), con la junta apenas
  marcada. Variantes: mancha de café restregada, óvalo gastado donde vive una silla, loseta de otra
  partida (otro gris y el pelo al revés), chicle aplastado y esquina levantada (poca, que de lejos
  parecía una flecha).
- **Suelo**: manchas de café, los arcos de las ruedas de las sillas, pósits y clips (en lugar de
  tornillos), el **pasillo de moqueta oscura** de lado a lado (en lugar de las rodadas), zonas de
  «PUESTO LIBRE / NO RESERVAR / REUNIÓN 5 MIN» y letras de cinta clara («OBJETIVOS Q3», «FICHE AL
  SALIR», «ESPACIO DIÁFANO»…).
- **Paredes**: las paredes de dentro son **mamparas de cubículo**: carril de aluminio arriba y tela
  gris azulada delante con lo que se clava en ellas (un pósit, una hoja impresa, el calendario del
  año pasado). La del fondo es pladur con los **valores de la empresa en vinilo** («PASIÓN»,
  «RESILIENCIA», «FAMILIA»…) a los que les falta alguna letra, una balda de archivadores AZ y otra
  con bandejas, cajas de folios y un teléfono. Falso techo con una placa que falta (cuelga un
  cable) y paneles fluorescentes de luz fría. Radiadores en las laterales, pósters motivacionales
  en vez de cuadros eléctricos, rodapié de PVC gris con cajas de suelo. El turno es una pizarrita
  con el gráfico de objetivos bajando.
- Salas: entrada con felpudo «FICHE AQUÍ» y cartel «PLANTA 4 · OFICINAS»; tienda «ECONOMATO» con
  alfombra azul; tesoro «MATERIAL DE OFICINA»; secreta «CONFIDENCIAL» con tiras de papel triturado
  y polvo gris; jefe «SALA DE JUNTAS» con la moqueta buena (carbón con ribete granate) y el aire
  acondicionado a 17 grados.
- Obstáculos (`caja-4`, `barril-4`, `carrito-4`, `mesa-4`): un **archivador metálico** con el cajón
  del medio que no cierra, un **termo de café** de acero con la banda roja y la etiqueta amarilla
  (como el bidón: explota igual), un **ficus de plástico** con polvo (bajo: las balas pasan por
  encima) y una **mesa de oficina** gris con una taza y un pósit. Las persianas, grises, con un
  cartel plastificado colgado: «REUNIÓN» (en las laterales, que no caben letras, una tarjeta roja).

### Planta 5: Atención al Cliente (`src/art/atencion.ts`)

Color dominante: **azul petróleo** (`#2d4a5e`), más verde y algo más claro que el añil del almacén
(`tests/roomart.test.ts` pide azul sobre rojo por 30 y verde sobre rojo por 16, distinto de las otras
cuatro e igual de oscuro); paredes azul noche `#1b2531`.

- **Linóleo institucional en rollos** de dos casillas de ancho, dos tintes que se alternan rollo a
  rollo, con vetas jaspeadas a lo largo del rollo y el cordón de soldadura entre rollos. Variantes:
  marcas negras de tacón, quemadura de cigarro de antes de la prohibición (más en la secreta),
  burbuja levantada, remiendo recortado en otro azul y pegatina de pies amarilla «espere aquí» con
  un talón despegado.
- **Suelo**: los remolinos de la pulidora, rayas de tacón, tiques de turno tirados y conos de papel
  del dispensador (en lugar de tornillos), la **línea amarilla «Siga la línea»** que entra desde una
  pared, gira una o dos veces y acaba con una flecha en mitad del suelo (en lugar de las rodadas; en
  la entrada, siempre), zonas de «ESPERE AQUÍ / COLA / NO PASAR» y letras en amarillo gastado
  («HORARIO: NUNCA», «VENTANILLA 0», «GRACIAS POR ESPERAR»…). Las líneas de seguridad, en azul gris.
- **Paredes**: las de dentro son **mostradores de ventanilla**: encimera de laminado con la mampara
  de metacrilato encima (un brillo claro con agujeros para hablar) y, delante, el frontal azul con el
  número de ventanilla, un cartel de «cerrada» o un folletero. La del fondo, pintura a dos tonos con
  zócalo oscuro, una fila de **sillas de espera en bancada** (a una le falta el asiento: quedan los
  tornillos), avisos A4 pegados con celo, el vinilo **«SU SATISFACCIÓN ES NUESTRA PRIORIDAD»** con
  su valoración (una estrella de cinco) cuando cabe, y **relojes que marcan cada uno su hora**.
  El turno es una pantalla que siempre dice «A047» en la ventanilla «0». Techo acústico de placas
  grandes con rejillas y paneles cuadrados de luz fría azulada. Folleteros en las laterales (todos
  vacíos menos uno) y el aviso de «hojas de reclamaciones a su disposición» en vez de pósters;
  rodapié de linóleo subido a la pared con su perfil metálico.
- Salas: entrada con felpudo «COJA NÚMERO» y cartel «PLANTA 5 · ATENCIÓN» (el nombre entero no
  cabe junto a la puerta de arriba); tienda «REPUESTOS ORIGINALES» con alfombra granate; tesoro «NO
  SE DEVUELVEN»; secreta «GRABACIONES» con cinta magnética sacada de los casetes y polvo gris
  azulado; jefe «CENTRALITA» con cables de teléfono rizados que salen de la pared del fondo.
- En la pared del fondo nada se pisa: en la planta 5 los sitios se reservan por tramos enteros
  (cartel, eslogan, pantalla, relojes) y lejos de la puerta de arriba.
- Obstáculos (`caja-5`, `barril-5`, `carrito-5`, `mesa-5`): dos **sillas de espera** de plástico
  azul atornilladas a su viga (con un chicle), el **buzón rojo de reclamaciones** lleno a reventar
  y con candado (rojo con la etiqueta amarilla: explota igual), el **cubo de fregar con el cartel
  amarillo de «suelo mojado»** (bajo: las balas pasan por encima) y la **mesita baja de la sala de
  espera**, haya clara sobre cromo, con revistas del año pasado. Las persianas, azul acero con el
  rodapié de linóleo y un cartel pegado con celo: «CERRADA» y una flecha a la ventanilla de al lado
  (en las laterales, solo la flecha) (`persiana-*-5`).

### El Muñeco de Moda, jefe de la planta 3 (`tools/sprites/muneco.ts`)

- **Con caja** (fotogramas 0–6): caja de escaparate magenta desvaído en tres cuartos (cara
  lateral a la izquierda con el código de barras), banda amarilla del logotipo con letras que no
  dicen nada, ventana con el cartón estampado azul noche y estrellas rosas, y el muñeco aplastado
  dentro: el pelo contra el borde de arriba, alambre de atar en la cintura, ojos azules de cristal
  cansados, colorete y la sonrisa de anuncio. Brillo del plástico en diagonal. Pegatina
  «¡Novedad!» tachada con rotulador y cinta con «Temporada anterior» garabateado. Manos grandes
  de vinilo fuera de la caja. Al posar: guiño, mano arriba y destello en los dientes.
- **Etiqueta de rebaja** (hoja aparte, 22×12): precio completo «99» en blanco, −30 % amarillo,
  −50 % naranja y −70 % rojo con letras blancas; cada una asoma una esquina de la anterior. Va en
  `TAG_ANCHOR` (esquina de abajo a la izquierda de la ventana), con el mismo `bob` que el cuerpo.
- **Sin caja** (7–15): el mismo muñeco más grande y desatado: pelo encrespado a mechones, el
  alambre en el cuello con la punta cortada, la cinta pegada en el pecho, cejas de rabia, ojos
  muy abiertos con la pupila pequeña y una grieta en la comisura de tanto sonreír. Al girar: de
  espaldas (la etiqueta «made in» asomando del cuello) y de frente con las manos abiertas.
- **Caja rota** (56×64): vacía, sin ventana (trozos de plástico en el marco), el troquel con la
  silueta del muñeco enseñando el cartón marrón, los alambres cortados colgando y el −70 % puesto.
- **Pegatinas de oferta** (`bala-pegatina`; desde M14c (a10c) son rojas, ver «Las demás balas enemigas»; antes, 9×9, 4 fotogramas): las
  balas de la fase 3. Pegatina redonda amarilla con un «%» rojo y el borde granate (no marrón:
  es una bala y no puede confundirse con un cupón), con brillo arriba a la izquierda; cuatro
  cuartos de vuelta para que giren al volar. Al girar, el Muñeco enseña de frente (15), de lado
  (7), de espaldas (14) y del otro lado (7 en espejo).
- **Accesorios** (`bala-accesorio`, 16 fotogramas de 9×9 desde M14c (a10c)): sus balas.
  Un zapato de salón de plástico rosa (puntera, hueco oscuro, talón y tacón de aguja) y un bolsito
  con asa y cierre blanco, cada uno en sus cuatro giros de un cuarto de vuelta: en vuelo, la mitad
  son zapatos y la mitad bolsos, y van girando. Contorno ciruela oscuro, como el muñeco.
- **En el juego**: la etiqueta se pinta encima (`EnemyAnim.badge`) en el sitio del fotograma,
  reflejada con el cuerpo pero sin voltearla (el precio se lee siempre), con el mismo tinte. Los
  destellos de la pasarela se marcan en el suelo con un anillo rosa que se cierra y una chispa de
  cuatro puntas que crece y se pone blanca al final.

### El Director de Recursos Inhumanos, jefe de la planta 4 (`tools/sprites/director.ts`)

El único jefe humano. Mismo método que los otros jefes (72 × 76, cabeza de bloque iluminada
arriba a la izquierda, manos grandes de 7 × 7 sin brazos), pero todo gris menos lo que manda.

- **Cabeza**: bloque de piel morena de noviembre con la cara lateral oscura a la izquierda y la
  oreja en ella; pelo gris acero peinado hacia atrás a surcos, con la raya y el tupé fijado con
  producto. **Nunca se le ven los ojos**: gafas rectangulares de montura fina que reflejan una
  hoja de cálculo (cabecera, rejilla y un total en rojo); cuando decide (lanzar, palmada, sello)
  las gafas destellan en blanco. Sonrisa de foto de perfil (dientes cerrados, comisuras
  simétricas, el hoyuelo) y una ceja levantada; de pie (fase 3) la sonrisa se va, las cejas bajan y
  le late una vena en la sien.
- **Traje** gris corporativo una talla grande (las hombreras sobresalen), solapas, camisa, la
  corbata granate de logotipos con el pisacorbatas dorado, el anillo de sello de la empresa, el
  pañuelo en punta y la acreditación azul que se le olvidó quitar. De espaldas, la etiqueta de la
  tienda sigue colgando del cuello de la chaqueta (el lunes lo devuelve).
- **Silla de dirección** de **polipiel granate** (en negro se perdía en la moqueta): respaldo alto
  con pespuntes, asiento, pistón y base de estrella con ruedas cuyo brillo gira al rodar.
- **Hoja `director-rrhh`** (18 fotogramas, nombres en `DIRECTOR_FRAMES`): 0–1 sentado; 2–5 el
  impulso (los pies delante, el empujón, rodando con los pies levantados en dos tiempos); 6
  lanzando una carta, 7 la palmada (con tres rayitas blancas fuera del contorno), 8 con su sello de
  Denegado en alto; 9–14 de pie (reposo, respiración y el paso levantando el pie, sin cruzar);
  15 lanzando de pie; 16–17 girando la línea de recortes, de espaldas y con las manos abiertas.
  Todos pisan la misma línea (las ruedas sentado, los zapatos de pie).
- **La silla sola** (`silla-director`, 44 × 52, 7): quieta, rodando en dos tiempos y a punto de
  embestir (polvo de moqueta detrás de la rueda). Con la marca de él en el asiento y la etiqueta
  de su chaqueta caída encima. En la fase 3 (M10 planta 4 5c) se añadieron tres: quieta con la
  etiqueta levantando una esquina (su respiración) y rodando con la etiqueta echada hacia atrás,
  para que ruede en cuatro pasos distintos (1, 2, 5, 6).
- **Balas**: tarjetas de visita (`bala-tarjeta-visita`, 10 × 8, 4 giros) blancas con el borde
  **cian**, para no confundirlas con las tarjetas rojas de la Nevera; cartas de despido
  (`carta-despido`, 12 × 10, 2: el sobre con el lacre rojo y el dorso con la línea roja de
  «Personal y confidencial»), que vuelan en parábola; diapositivas (`bala-diapositiva`, 9 × 9, 2:
  marco rojo, un gráfico de barras bajando, y de canto); y los recortes (`bala-recorte`, 9 × 9),
  bala roja con núcleo blanco y una flecha hacia abajo.
- **Sala de Juntas**: la mampara móvil (`mampara-movil`, 72 × 24, del tamaño de tres casillas de
  pared y con su carril de 7 px como las de cubículo): cristal esmerilado frío con vetas de luz,
  la banda de vinilo y la pegatina roja de alguien que se dio con ella; el fotograma 1 es la
  silueta discontinua de adónde va a ir. La **mesa larga** (`mesa-juntas`, 168 × 52, siete
  casillas) de nogal, con el tablero en tres cuartos y el faldón hasta el suelo: las sillas de
  enfrente vacías asomando, el portátil con el gráfico bajando, la pila de carpetas del «Plan de
  Reestructuración», la jarra con un solo vaso (aforo: uno), el mando del proyector, el
  vade de piel y la placa dorada de su sitio, y el cerco de café de otro.

### La Centralita, jefa de la planta 5 (`tools/sprites/centralita.ts`)

La primera jefa sin piernas ni manos: un cuadro de conexiones antiguo del tamaño de un armario. Mismo
lienzo que los otros jefes (72 × 76, todos los fotogramas sobre la misma línea de suelo) y la misma
luz (tapa clara, cara lateral oscura a la izquierda, frente a la derecha), pero en lugar de manos
lleva **los dos cables largos del pupitre como brazos**, con una clavija gorda en la punta.

- **Mueble** de **teca barnizada** (de cuando una centralita era un mueble; marrón cálido, que se
  despega del linóleo azul petróleo), sobre un zócalo oscuro rayado de arrastrarse. Cornisa con la
  placa de latón ilegible; en el lado oscuro, un pósit amarillo («Vuelva a llamar más tarde»).
- **Cara** en el panel de baquelita negra, rodeada de conectores con aro de latón y sus pilotos de
  llamada (siempre hay alguno encendido: llamadas en espera; se turnan entre fotogramas). **Ojos**:
  dos pilotos de cristal ámbar en bisel cromado, tapados por abajo en arco para que sonrían (^ ^).
  **Boca**: el altavoz de tela con lamas, en forma de sonrisa de media luna con las comisuras
  rizadas hacia arriba: la sonrisa de una voz grabada, la misma para todas las llamadas. Hablando,
  la tela se abre y se aclara en el centro y salen arcos de sonido (dos tiempos).
- **Pupitre** salido sobre las puertas, con la fila de clavijas de pie (rojas y negras, punta de
  latón), las palancas y el disco de marcar. **Puertas** de cuarterones con su bocallave y, colgado
  de un gancho, **el casco de la operadora, sin nadie dentro** (fue lo primero que sustituyó).
- **Fase 3, sin clavijas**: el pupitre vacío (solo los agujeros), los pilotos en **rojo** con
  párpados que bajan hacia el centro, la tela del altavoz rasgada (y sigue sonriendo), los cables en
  alto con chispas cian en la punta. **Muda**: los pilotos en blanco, sin brillo, el altavoz a
  oscuras y los cables caídos en el suelo con las clavijas negras: el momento de darle.
- **Hoja `centralita`** (14 fotogramas, nombres en `CENTRALITA_FRAMES`): 0–1 reposo (pilotos de
  llamada y cable que se mece); 2–5 arrastrarse (el cable de delante se estira, se clava en el
  suelo, tira del mueble un píxel hacia delante con polvo detrás, y el de atrás empuja); 6–7
  hablando; 8 lanzando una clavija con el cable en alto; 9–10 sin clavijas (cables arriba, en dos
  tiempos); 11–12 arrastrándose sin clavijas; 13 muda.
- **Balas**: la clavija (`bala-clavija`, 12 × 6) con funda **roja** de núcleo blanco, virola de
  acero y un trozo de cordón, apuntando a la derecha; las notas de la música de espera
  (`nota-espera`, 9 × 10, 2: corchea y dos semicorcheas unidas) en **cian** con núcleo blanco.
- **Su sala**: los **mostradores bajos** (`mostrador-bajo`, 72 × 30, tres casillas, uno por
  departamento: 1 Reclamaciones rojo con el timbre, 2 Facturación azul con la pila de impresos, 3
  Averías amarillo con un auricular roto, 4 Bajas gris con el cartel de cerrado) con la misma
  encimera que las ventanillas de la planta pero a la altura de la cintura y sin mampara, y su placa
  de color con el número en el frente; el vertical (`mostrador-bajo-v`, 24 × 82, tres casillas de
  largo). Sus cajas (`LOW_COUNTER_BOX`, `LOW_COUNTER_V_BOX`) las usará la sala en la (2c2). Las
  **zonas del menú de voz** (`zona-menu`, 72 × 48, 6): rectángulos de esquinas redondeadas
  translúcidos con «PULSE» y el número grande; 0–2 en espera (azul pálido, borde a trazos), 3–5 con
  las balas encima (rojo, rayado en diagonal, borde continuo).

### Los enemigos de la planta 5 (`tools/sprites/clientela.ts`)

Las mismas reglas que los demás enemigos (cabeza de cubo en tres cuartos mirando a la derecha,
manos flotantes del material de la carcasa, piernas cortas con zapato de oficina, contorno de 1 px),
y cada uno con un color que se despega del linóleo azul petróleo: **rojo**, **cromo**, **blanco** y
**beis**. Los nombres de los fotogramas están en `DISP_FRAMES`, `POST_FRAMES`, `AV_FRAMES` y
`PHONE_FRAMES`.

**Con el estilo nuevo (M14c (a6f1), `tools/sprites/recepcion-nuevo.ts`)** el Asistente Virtual y el
Teléfono de Recepción tienen hoja propia (los dibujos de arriba quedan como historia en
`clientela.ts`), con los mismos nombres de fotograma:

- **El Asistente Virtual**, 34 × 48: un tótem de autoservicio de plástico blanco (`acero` en sus
  tonos claros) con la pantalla grande de `azul` encendida, más clara arriba, con el reflejo en la
  esquina; la cara de siempre (ojos de punto con brillo, coloretes y una sonrisa enorme con la
  lengua) con la parte de abajo de la sonrisa en la fila de su `muzzleY`. La franja de la marca, en
  `turquesa`, con su raya blanca, y zapatillas a juego. Chistes: el «¿En qué puedo ayudarle?»
  quemado arriba de la pantalla, las huellas de dedos, el cartel de papel del costado, la pegatina
  QR de «Valore su experiencia», la webcam de arriba con la luz roja encendida (siempre escucha) y
  el tique que nadie pidió saliendo de la impresora. Escribiendo, los tres puntos bajo la sonrisa y
  la mano tocando la pantalla.
- **El Teléfono de Recepción**, 46 × 38: el teléfono de mesa de treinta años, de plástico
  amarillento (`crema`, ni el gris de la fotocopiadora ni el beis de las impresoras), una cuña de
  tres cuartos con la horquilla vacía arriba, la pantallita de «L1 RETENIDA» y el pósit «Ext. 0»;
  delante, ojos de recepcionista cansada (cejas caídas por fuera) sobre un teclado con demasiadas
  teclas y una columna roja que nadie sabe para qué es, y la luz de mensajes que parpadea. El
  auricular cuelga a la izquierda del cable rizado. Sonando, ojos cerrados, boca abierta, se agita y
  el auricular salta; pasando la llamada, mira de reojo, sonríe de lado y señala atrás con la mano.

- **Dispensador de Turnos** (`dispensador-turnos`, 30 × 35, 8): una caja roja de «coja número»
  (más oscura y parda que las balas, para que un tique no se pierda encima) sobre un poste cromado y
  un pie de hierro redondo, con sus piernas debajo. En la frente, la pantalla de LED con **«087»**,
  que no cambia nunca; debajo, ojos de funcionario aburrido; la ranura es la boca y el **rollo de
  papel le cuelga como una lengua**. En el lateral, la ventanita con el rollo; encima, el cartel
  «Respete su turno» torcido. 0–1 reposo, 2–5 andar, 6 **llama** (el número al blanco, las cejas
  arriba, las manos arriba, un tique a medio salir), 7 **escupe** («turno perdido»: furioso, la
  lengua larga y rota, tiques volando). Sus balas, los tiques (`tique-turno`, 9 × 7, 2: plano y
  doblado, para los que planean), rojos con núcleo blanco. El **círculo del turno**
  (`circulo-turno`, 82 × 82, radio 40, translúcido, con doce marcas de pegatina por dentro): 0
  llamado (amarillo, borde a trazos; el número lo escribe el juego encima), 1 atendido (verde,
  continuo), 2 perdido (rojo rayado).
- **Postes de Cola** (`poste-cola`, 22 × 34, 16): un poste separador cromado cuya cabeza es el
  tambor de la cinta, con ojos de portero que te ha visto intentar colarte y el enganche azul de la
  cinta asomando por delante. Andan con las piernas juntas (`narrowPoseCycle`). 0–1 reposo, 2–5
  andar, 6 dispara (cejas en V, destellos en la tapa), 7 suelta la cinta (sin enganche, la boca
  abierta); 8–15, los mismos con **la base desconchada** hasta el óxido (el otro de la pareja). La
  **cinta** (`cinta-poste`, 24 × 6, 2, opaca, para repetir a lo largo): azul vivo, más clara que el
  suelo, con «HAGA COLA AQUÍ» al revés en blanco; 1 tensa (más clara, empuja). No confundir con
  `cinta-cola`, la de la cola del Mostrador. Sus balas, las bolas de acero (`bola-acero`, 7 × 7) con
  brillo cian y núcleo blanco.
- **Asistente Virtual** (`asistente-virtual`, 27 × 36, 8): un tótem blanco de pantalla táctil
  sobre un pie estrecho. La cara es **el dibujo de la pantalla**: dos ojos de punto y una sonrisa
  grande que **no cambia en ningún fotograma** (lo vigila el test). La pantalla, con huellas de
  dedos y «¿En qué puedo ayudarle?» quemado arriba; en el lateral, el papel «Si no le entiende,
  hable más despacio». 0–1 reposo, 2–5 andar, 6–7 escribiendo (los tres puntitos bajo la sonrisa,
  la mano levantada). Balas: **bocadillos** (`bocadillo`, 11 × 9, 2: volando y parado con «…»),
  cian con núcleo blanco. El **escudo de preguntas frecuentes** (`escudo-faq`, 8 × 30, 2: puesto y
  desvaneciéndose): una pila curva de bocadillos translúcidos con una línea de texto cada uno,
  dibujado a la izquierda (el juego lo gira hacia los disparos). Al romperse, «¿Le he ayudado?»:
  los botones (`boton-ayuda`, 13 × 10, 2) **SÍ** en cian y **NO** en rojo, de cara blanca.
- **Teléfono de Recepción** (`telefono-recepcion`, 36 × 30, 7): un teléfono de mesa beis, bajo y
  ancho, con demasiadas teclas. La horquilla de arriba está **vacía**: el auricular le cuelga por
  detrás del cable rizado. Ojos de recepcionista cansada sobre el teclado, la luz roja de **mensaje
  en espera siempre encendida** y un pósit amarillo encima («Ext. 0»). Va a saltos: 0–1 reposo, 2
  agachado, 3 en el aire (piernas recogidas, el auricular sube), 4–5 sonando (tiembla, ojos
  apretados, boca abierta, arcos de timbre en dos colores), 6 «le paso con un compañero» (mira de
  reojo con media sonrisa). Su llamada (`bala-llamada`, 13 × 13, 2: el anillo late), roja con
  núcleo blanco y un auricular dibujado; los anillos de timbre y la espera usan `bala-roja` y
  `nota-espera`.

**Con el estilo nuevo (M14c (a6e), `tools/sprites/planta5-nuevo.ts`)**, los mismos fotogramas en el
mismo orden; los de `clientela.ts` se quedan como historia.

- **Dispensador de Turnos** (38 × 48, pies en (20, 46)): caja de esmalte **granate** (material nuevo
  `granate`, más pardo y oscuro que el `rojo` de las balas, con las sombras al vino y al ciruela) en
  tres cuartos con `box34`; la pantalla de LED con el **«087»** en dígitos de 3 × 5 (los segmentos
  apagados brillan un poco; al llamar, al blanco con cuatro destellos en las esquinas); ojos de
  funcionario con párpados pesados (sin párpados al llamar, rojos y con cejas en V al perder el
  turno); la **ranura de los tiques por boca a la altura de su `muzzleY`** (16) con la lengua de
  papel crema que crece al llamar y sale larga, rota y rizada al escupir; la ventanita del rollo en
  el costado y un arañazo hasta el metal; el cartel «Respete su turno» sobre su alambre, blanco con
  borde granate; el poste de cromo, el pie de hierro y zapatos negros. Manos granate.
- **Postes de Cola** (28 × 42, pies en (14, 40)): la cabeza es el **tambor de cromo sombreado como
  un cilindro** (`heightShade`) con la tapa encima; la **banda azul de la cinta enrollada** da la
  vuelta al tambor justo donde el juego tiende la cinta (`muzzleY - 3` = 24 px sobre los pies) y el
  enganche azul asoma por delante (desaparece al soltarla, con dos rayas de movimiento); ojos de
  portero desconfiado, rojos al disparar; una huella de dedos en el cromo y una abolladura en la
  tapa. El otro de la pareja, con **motas de óxido en la base**. Manos de cromo a los lados del
  tambor (al disparar sube la de atrás: la de delante taparía el enganche).
- **`cinta-poste`** (24 × 6, opaca para repetirse): la misma banda `azul` con «HAGA COLA AQUÍ» del
  revés; tensa, más clara y con las letras en sombra.

### La Carretilla Elevadora del Servicio Técnico (`tools/sprites/taller-nuevo.ts`)

M14c (a6f2), con el estilo nuevo; la de `taller.ts` (M12 (3c)) se queda como historia. 46 × 46,
ruedas en (22, 44); los ocho fotogramas de `FORK_FRAMES`. Pintura **mostaza** (material nuevo
`mostaza`, más parda que el `amarillo` de los cupones, sombras al marrón y al ciruela): el cuerpo,
una caja larga con el costado hacia ti en tonos más oscuros, y encima la cabina, más clara, con la
cara delante (visera de acero por cejas, dos faros por ojos con párpados mostaza de aburrimiento, la
rejilla por boca). Arco de seguridad de acero con la **rotativa ámbar** encima (encendida y con
destellos al avisar); contrapeso de hierro con la franja de peligro amarilla y tinta; la pegatina
verde «APTO» torcida y un arañazo hasta la imprimación. El mástil de acero delante, las horquillas
a la altura del tobillo (`FORK_TINE_LOW`, 3 px) que suben a 11 px antes de embestir y se doblan
hacia arriba al estrellarse, y la **tarjeta roja de «Fuera de servicio»** colgando del mástil. Dos
ruedas de goma con el buje mostaza y dos tornillos que giran un octavo por fotograma (la de atrás,
grande; la de delante, pequeña); la carrocería tiembla sobre ellas con el motor. Guantes de nitrilo
azules (`azul`), uno flotando detrás y otro en la palanca. Aturdida: ojos en X, rotativa apagada y
un muelle suelto saltando del techo. No se reacondiciona: conserva sus colores en el taller.

### Las armas de la planta 5 (`tools/sprites/megafono.ts`)

- **`arma-megafono`** (dibujo viejo; el de ahora, en «Las armas» de M14c) (18×11, la boca a la derecha como todas): el tambor rojo del altavoz detrás,
  con una tira de cinta gris en la tapa de las pilas; la bocina crema que se abre (de 3 a 9 px)
  con un aro rojo a medio camino y el borde rojo de la boca, por dentro oscuro; la pegatina
  amarilla del precio con el precio tachado; empuñadura de pistola gris oscuro con su gatillo.
- **`bala-onda`** (7×13, vuela a la derecha y el juego la gira): un arco claro delante (blanco en
  el centro, amarillo pálido en las puntas), un filo amarillo detrás y un arco naranja más pequeño
  dentro. Las siete ondas de un disparo se solapan en un abanico; cada una crece de ×0,9 a ×1,8 y
  se apaga hasta el 40 % (`look.swell`, el mismo mecanismo que el vapor de la plancha).
- **`arma-etiquetadora`** (dibujo viejo, como el anterior) (18×11): la pistola de etiquetar de
  cualquier pasillo de súper. Cuerpo de plástico azul en cuña (más alto detrás), el rollo de
  etiquetas blanco arriba atrás con su borde crema y las vueltas marcadas (sin un centro oscuro,
  que parecía un ojo), la ventanita crema con los números rojos del precio, la boquilla gris con
  una etiqueta a medio salir y, debajo, la empuñadura gris con la palanca azul delante.
- **`bala-etiqueta`** (7×5, gira con el vuelo): etiqueta blanca con el borde naranja de todas las
  balas del jugador y el precio en rojo.
- **`etiqueta-pegada`** (7×6, 3 fotogramas, cada una torcida a su manera): etiqueta de oferta
  amarilla pálida con el precio rojo en una franja blanca y contorno negro, para que se lea encima
  de cualquier cuerpo (la blanca se perdía en el microondas y en los blancos). El juego pone una por etiqueta, de
  arriba abajo en el cuerpo, y las hace parpadear el último medio segundo antes de despegarse.
  «Rebajado» es un aro amarillo con otro rojo dentro, del tamaño del estallido, chispas amarillas
  y rojas, trocitos de papel y el texto en amarillo.

### Las armas de M14 (v1) (`tools/sprites/armas-nuevo.ts`, `balas-nuevo.ts`)

Mismas reglas que las otras diez: 22×14, la boca a la derecha, la empuñadura en las columnas 8–10 y una
silueta propia (lo mide `estilo-a13`).

- **`arma-palomitera`**: el cubo de cartón a rayas rojas y blancas con las palomitas rebosando y un tubo de
  acero atornillado. **`arma-videoclub`**: lector de plástico violeta con el reloj sin poner en hora y un
  disco, con su arcoíris, a medio salir. **`arma-ladron`**: el enchufe múltiple blanco, con dos cosas
  más enchufadas encima, una toma chamuscada y dos puntas de cobre con la chispa en medio.
  **`arma-chicles`**: el globo de cristal lleno de bolas sobre su base roja. **`arma-cafetera`**: cromada,
  con el manómetro encima (la aguja, en rojo) y el grupo negro goteando café.
- **Balas**, naranjas y amarillas como todas las tuyas: `bala-maiz` (grano que da vueltas), `bala-palomita` (lo que
  suelta, sea del arma que sea), `bala-disco` (el brillo da la vuelta), `bala-chispazo`, `bala-chicle` y `bala-cafe` (la
  única con marrón dentro: el café va detrás y la espuma delante).
- **Lo que no es un disparo** (M14 (v5b)): `bala-devuelta` (un sobre naranja y crema que da la vuelta: lo que vuelve es
  tuyo, así que deja de ser rojo o cian) y `chincheta` (cabeza de latón, punta arriba; parpadea en su último segundo).
  Van por `Bullet.look`, no por un arma.
- **Los cacharros que la acompañan** (M14 (v6), `tools/sprites/cacharros.ts`): `dron` (amarillo de mensajería, con el
  paquete o sin él) y `satelite` (cuerpo forrado de papel dorado, paneles azules; a oscuras mientras descansa). Nunca
  grises: al lado de la carcasa no se veían. Su bala es `bala-paquete`. Los dibuja `src/render/cacharros.ts`, con sombra.
- **El salto de la corriente** es un rayo naranja con el centro blanco: el cian es de lo que te hace daño.
- **La presión** se ve encima de la cabeza: una barra de 20×5 que pasa de amarilla a roja; llena, parpadea, el
  arma tiembla y echa vapor.

### Las armas de M14 (v2) (`tools/sprites/armas-nuevo.ts`, `balas-nuevo.ts`, `armas-v2.ts`)

- **`arma-molinillo`**: molinillo de madera torneada tumbado, con la muela de acero delante y la linterna debajo.
  **`arma-imanes`**: herradura roja, abierta hacia delante (la única arma con hueco), con un sol, una palmera y una porción
  de pizza pegados. **`arma-extintor`**: botella roja con etiqueta y bocina negra. **`arma-taper`**: tapa azul
  levantada y lentejas verdes saliendo por delante, con un ojo. **`arma-datafono`**: turquesa, pantalla verde y el recibo rizado.
- **Balas**, naranjas y amarillas: `bala-pimienta`, `bala-iman`, `bala-polvo`, `bala-taper` (con verde dentro) y `bala-recibo`.
- **`nube-taper`** (60×58, cuatro fotogramas en bucle): tufo verde aplastado en el suelo, con la luz **solo desde arriba** y
  el borde tramado (con luz en diagonal parecía una sandía), y tres hilos en ese que suben. Va debajo de todos.
- **`recibo-plazos`** (9×15): el recibo que cuelga de quien debe; un renglón por plazo pendiente.
- Lo que va por el aire lleva su sombra en el suelo y crece un poco en lo alto del arco.

### Las armas de M14 (v3) (`tools/sprites/armas-nuevo.ts`, `balas-nuevo.ts`, `armas-v3.ts`)

- **`arma-tendedero`**: carrete blanco y azul con la manivela roja y una pinza de madera abierta por boca. **`arma-lector`**:
  cuña amarilla con la ventana encendida en rojo y el cable arrancado. **`arma-dardos`**: naranja y violeta, de
  juguete, con la ventosa rosa asomando. **`arma-tubo`**: latón con bridas, manómetro encima y la cápsula por la rendija.
  **`arma-tragaperras`**: mueble rojo con tres rodillos, la palanca cian detrás y la bandeja dorada por boca.
- **Balas**, naranjas y amarillas: `bala-pinza`, `bala-codigo`, `bala-dardo`, `bala-capsula` (crece con lo que vuela) y `bala-moneda`.
- **La cuerda** es una línea amarilla con borde de tinta que se comba, con una prenda de `colada` (9×10: camiseta, calcetín,
  calzoncillo y paño) cada 22 px; al romperse, la ropa cae.
- **`dardo-suelo`** (11×16): de pie sobre la ventosa, con un brillo de vez en cuando; tiembla al clavarse y parpadea antes de irse.
- **`rodillos`** (31×13): lo que ha pagado la tirada, encima de la cabeza; un fotograma girando y el marco dorado en el premio gordo.
- El precio del Lector es **una sola etiqueta** por enemigo, que cambia de cifra: dos a la vez no se leían.
- Para mirar cualquier hoja suelta ampliada sobre el suelo: `node tools/ver-hojas.ts salida.png 5 arma-tubo 'bala-*'`.

### Las armas de M14 (v4) (`tools/sprites/armas-nuevo.ts`, `balas-nuevo.ts`; efectos en `src/render/armas-v4.ts`)

- **`arma-raqueta`**: mango verde y marco amarillo con la malla cruzada por una chispa. **`arma-despertador`**: menta, campanas de
  latón y el tubo por donde sale el siguiente. **`arma-yoyo`**: azul con estrella dorada y la lazada del dedo (fuera, la mano
  se queda vacía). **`arma-puntero`**: bolígrafo cromado con botón y lente rojos. **`arma-telefono`**: auricular rojo con teclas.
- **Balas**: `bala-voltio` (lo que devuelve la raqueta), `bala-despertador`, `bala-yoyo`, `bala-puntero` y `bala-tono`.
- **`reloj-espera`** (15×14): tic, tac y sonando; los de un mismo enemigo se reparten por encima, para que se cuenten.
- **(p5)** `visita-cajero` (36×52): azul de banco, la pantalla verde es la cara, la ranura del dinero la boca, y ladrillos a los pies.
  `arma-hucha`: cerdito de loza rosa con una moneda a medio meter y una grieta pegada; su bala, `bala-centimo`.
- **El golpe de raqueta** es un abanico naranja, amarillo y blanco que se abre detrás de ella, con la corriente por el borde; la
  mano se adelanta con él. **El rayo** es naranja con el centro blanco: nunca rojo ni cian, que es lo que hiere.
- **Seis estallidos seguidos** no pueden tapar a quien está debajo: son un círculo que se abre y se va, no la nube de los bidones.

### El Altavoz Inteligente, M14 (v7b) (`tools/sprites/altavoz.ts`; efectos en `src/render/altavoz.ts`)

- **`altavoz`** (40×44, pies en (19, 42), boca en la fila de su `muzzleY`, 15): cilindro de tela `mostaza` (un hilo de cada dos,
  un tono más hondo, siguiendo la curva), base de `acero` blanco, la tapa de `goma` con su aro de luz, la pegatina de la
  tienda, el piloto rojo de «micrófono apagado» y la mano de delante detrás de la oreja.
- **Treinta y dos fotogramas**: los seis de siempre (0-1 respirar, 2-5 andar) por cada marca de volumen, de 0 a 4, y 30-31
  contestando. El aro se llena por cuartos, en `cian`, luego `amarillo` y al final `rojo`, y los ojos se abren con él.
- **Contestando**, ojos cerrados de amabilidad, las manos arriba y la boca, un ecualizador.
- **En el suelo**, dos ondas elípticas donde oyó el último disparo, del color del aro: es adonde va.
