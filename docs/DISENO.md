# Garantía Expirada — documento de diseño

Documento vivo. Claude lo amplía a medida que el juego crece, pero la premisa, el tono y el
estilo aprobados no se cambian sin una nota del humano.

## Premisa

Te vendieron una tostadora «para toda la vida». Duró hasta el martes.

Ahora estás en el vertedero de **Megamarket Outlet**, una cadena de grandes almacenes infinita
donde acaba todo lo que se rompe un día después de que caduque la garantía. La única salida es
subir planta por planta hasta la oficina del **Servicio Técnico Oficial**, que según la
leyenda arregla cualquier cosa. Nadie ha vuelto para confirmarlo.

Por el camino te esperan los demás productos desechados. Ellos tampoco pidieron esto, y
tienen tantos motivos como tú para estar enfadados. Están dispuestos a pagarlo con el primero
que pase.

### El gran chiste de fondo (se revela poco a poco)

El Servicio Técnico no existe. Es un número de teléfono con música de espera. El verdadero
final, que se desbloquea tras varias victorias, es descubrir que el «Servicio Técnico» es una
máquina que tritura lo que le llevan y vende las piezas como «reacondicionadas». El jugador es,
literalmente, el producto.

## Tono y guía de humor

**Sátira, humor negro y crítica social.** El referente de tono es Enter the Gungeon (juegos de
palabras con el tema, objetos absurdos) mezclado con la amargura de The Binding of Isaac, pero
el blanco es el consumismo moderno.

Temas que alimentan los chistes:

- Obsolescencia programada, garantías, letra pequeña, «condiciones aplicables».
- Atención al cliente: esperas, bots, «su llamada es muy importante», encuestas de satisfacción.
- Precariedad: becarios, contratos temporales, ascensos a mando intermedio sin subida.
- Publicidad y ofertas: «-70 %», «solo hoy», programas de fidelización, suscripciones.
- Reciclaje que nadie hace, eficiencia energética de pega, ecopostureo.
- Burocracia corporativa: tickets, devoluciones, formularios, reuniones.

Reglas de escritura:

1. **Corto.** Nombre de objeto: 2 a 4 palabras. Descripción: una frase, dos como mucho.
2. **Seco.** El chiste se cuenta sin explicarlo y sin signos de exclamación.
3. **Concreto.** Mejor «Válido durante 14 días» que «muy gracioso y absurdo».
4. **El blanco son las empresas y los sistemas**, nunca grupos de personas vulnerables.
5. **Variado.** Que no todo sea un juego de palabras. Alterna ironía, absurdo y amargura.

Ejemplos aprobados (sirven de patrón):

| Nombre | Descripción |
| --- | --- |
| Manual en Chino | Nadie sabe por qué funciona. Tampoco el fabricante. |
| Pila Casi Agotada | Dura lo que un contrato temporal. Después, nada. |
| Ticket de Compra | Se puede devolver todo menos el tiempo perdido. Válido durante 14 días. |
| Garantía Extendida | Cubre todo excepto lo que te pase. La letra pequeña no se puede leer: forma parte del servicio. |
| Secador Mágnum 2200 W | Dispara aire caliente a presión. Despeina, quema y no cubre daños por mal uso. |
| Grapadora Táctica | Munición: grapas de la empresa. Ya se descontarán de tu nómina. |
| Plancha de Vapor Turbo | Vapor a tres bares. Quita las arrugas, la pintura y las ganas de reclamar. No planchar la ropa puesta. |

Pantalla de muerte: en vez de «Has muerto», un **parte de baja** del producto con causa
(«Daños por mal uso: no cubiertos»), tiempo de vida útil, sala, y una línea de
«Recomendación del fabricante» con un chiste distinto cada vez.

## Personajes

### Jugables

| Personaje | Estado | Idea |
| --- | --- | --- |
| **Tostadora Reacondicionada** | Aprobada (sprite en `art/referencia/`) | Protagonista inicial. Harta de todo, quema una tostada de cada dos, arrastra el cable deshilachado. Arma inicial: Secador Mágnum. |
| Batidora de Vaso | Por desbloquear | Rápida y frágil. Su esquiva es un giro de cuchillas. |
| Plancha de Vapor | Por desbloquear | Lenta y dura. Deja un rastro que quema. |
| Un humano: el Becario Eterno | Por desbloquear (no es un electrodoméstico) | El único humano atrapado en el vertedero. Lleva seis años en prácticas. Arma inicial: Grapadora Táctica. |
| Móvil Reacondicionado | Por diseñar | Vendido «como nuevo» con la pantalla rajada y la batería al 1 %. Se apaga si se queda quieto demasiado tiempo. Nadie le actualiza el sistema desde hace dos versiones. |

Son **cinco personajes jugables**, cada uno con su historia: por qué acabó en el vertedero, una
escena al empezar la partida y su propio final (hito M13).

#### Los cinco, en detalle (diseño de M13, 2026-11-12)

Reglas comunes: cada uno se elige en el tablón «Productos en Exposición» del Mostrador (el que
está en exposición es el que pisa la cinta); tiene **estadísticas, arma inicial y una habilidad**
propias, todo en datos (`src/data/characters.ts`), y la habilidad no pide botón nuevo (sale de
andar, rodar, recargar o limpiar salas). Ninguno es mejor que otro: el que gana en algo pierde en
otra cosa, como las armas. La silueta tiene que distinguirse a la primera (contorno, color
dominante y tamaño distintos) y el tamaño en pantalla parecido al de la tostadora (26–34 px de
alto). Sus armas iniciales cuentan para las 30 de M14 y no salen en los cofres hasta que el
personaje está desbloqueado; desde entonces, sí, en las partidas de los demás (hecho en M13 (8):
`weaponPool` en `src/sim/world.ts`; el Picahielos desde la planta 1, las Notificaciones desde la 2,
el Almidón desde la 3 y el Secador para todos menos la Tostadora; nadie encuentra la suya).

| Personaje | Vida | Andar | Rodar | Arma inicial | Habilidad | A cambio |
| --- | ---: | ---: | --- | --- | --- | --- |
| Tostadora Reacondicionada | 3 corazones | 100 | normal | Secador Mágnum | **Una de cada dos**: al acabar una recarga que ha rellenado al menos medio cargador salta una tostada hacia donde apunta (atraviesa, 1 de daño); una de cada dos sale **quemada** (el doble, y su humo borra las balas enemigas que toca) | Nada: es la de referencia |
| Batidora de Vaso | 2 corazones | 118 | más larga (190 × 0,5 s), menos espera (0,26 s) | **Picahielos Turbo** (cubitos de zumo de naranja, dos por disparo: la que más balas echa, 16 por segundo; alcance de la plancha, unos 100 px; la que más se abre, 28°) | **Giro de cuchillas**: rodar tritura a los enemigos que toca (4 de daño, una vez por enemigo y vuelta) y rompe las balas que atraviesa | Muy poca vida; el arma no llega lejos |
| Plancha de Vapor | 4 corazones | 80 | corta y lenta (150 × 0,36 s), tarda en volver (0,48 s) | **Pulverizador de Almidón** (dos gotas de almidón amarillo limón por disparo, unos 100 px de alcance; los enemigos que toca quedan almidonados, pálidos y a tres cuartos de su ritmo durante 1 s; la que menos daño por segundo hace) | **Suela caliente**: por donde anda (no rodando) queda un rastro de vapor (1,2 s) que quema a los enemigos que lo pisan (2 de daño por segundo; lo que vuela, no) | Lenta, rueda poco: lo esquiva todo mal |
| El Becario Eterno | 3 corazones | 104 | normal | Grapadora Táctica | **Experiencia demostrable**: cada sala limpiada sin que le hieran suma un punto (+4 % de daño, hasta 6; se lleva de planta en planta); una herida le deja la mitad, redondeando hacia abajo («no se valora») | **Sin remunerar**: los enemigos (jefes incluidos) le dejan la mitad exacta de cupones, sin dados |
| Móvil Reacondicionado | 3 corazones | 100 | normal | **Notificaciones Push** (balitas lentas que persiguen al enemigo más cercano) | **Carga en movimiento**: andar carga el objeto activo (una pila cada 600 px) | **Batería al 1 %**: si se queda quieto 3 s se apaga 1 s (no dispara ni se mueve; la pantalla en negro con el logo) |

Historias (cada una en una línea; la escena al empezar es la ficha de devolución que la cinta
lee en voz alta, y el final cambia el texto de la caja y de la estantería):

- **Tostadora**: devuelta por «quemar las tostadas»; el fabricante la rechazó porque la
  garantía «acababa el lunes». Final: ya escrito (M12 (5)).
- **Batidora de Vaso**: comprada para una dieta de batidos que duró una semana; motivo de
  devolución: «no se usa». Final: en la estantería, con un recetario de regalo «para que esta
  vez sí».
- **Plancha de Vapor**: quemó una camisa de cuello en una entrevista de trabajo; la culpa fue
  «de la plancha». Final: vendida en un pack «Vuelta al Cole» con una tabla que cojea.
- **El Becario Eterno** (hecho en M13 (5): camisa blanca con una mancha de café, pelo sin peinar con un pósit amarillo pegado, ojeras y la acreditación «BECARIO» sin foto; mano desnuda, `mano-becario`): no es un electrodoméstico. Lo metieron en el contenedor de devoluciones
  junto con el material de oficina al cerrar la delegación, y nadie firmó su baja. Final: la caja
  dice «Becario Reacondicionado. Con experiencia. Prácticas: 6 meses»; y no cobra.
- **Móvil Reacondicionado**: cambiado por el modelo nuevo, que es igual pero con otro color; su
  dueño perdió con él las fotos de diez años porque «no se hizo copia». Final: vendido «como
  nuevo», con la batería al 1 % y una funda con purpurina.

Hechos: **Batidora de Vaso** (M13 (3), 2026-11-12): bloque del motor violeta con cara de no haber
dormido desde la dieta, vaso de cristal con el batido verde seco al fondo, pajita de rayas, cable
enrollado aún con el alambre de la caja y zapatillas de correr verde lima sin estrenar; al rodar,
un remolino de tres cuchillas alrededor (`giro-cuchillas`). Medida con el bot
(`node tools/medir-personajes.ts`, 60 partidas por personaje, mismas semillas): gana la planta 1 el
23,3 %, lo mismo que la tostadora, con 0,75 heridas por sala (la tostadora, 1,3) y dos corazones en
vez de tres. Su Picahielos sale en los cofres de los demás una vez desbloqueada (M13 (8)).

**Plancha de Vapor** (M13 (4), 2026-11-12): carcasa verde azulada (ni gris, ni violeta, ni la
menta de la Batidora de Mano, ni la plancha blanca de los cofres), ancha y baja con la punta de la
suela hacia delante y el asa azul marino por encima: la silueta que ninguna otra tiene. Párpados
planos y boca recta («he planchado cosas peores que usted»), el depósito de agua como ventana, el
selector clavado en LINO, el trozo de cuello de camisa quemado aún pegado a la suela (la
entrevista) y zapatos negros de entrevista. Al caer revienta el depósito: vapor y agua. Medida
igual que la Batidora: gana la planta 1 el 31,7 %, lo mismo que la tostadora con las mismas
semillas, con 1,46 heridas por sala (la tostadora, 1,13) y 29 s por sala (21): aguanta más y tarda
más.

**Móvil Reacondicionado** (M13 (6), 2026-11-12): un móvil de pie, en tres cuartos, con la funda en
«oro rosa» (el canto oscuro a la izquierda con los botones de volumen), la pantalla por cara (dos
ojos blancos, una boca de preocupación, la hora y la batería en rojo a la vista, el globo rojo de
una notificación sin leer en la esquina) rajada desde una esquina, zapatillas blancas y el cable de
carga arrastrando, con cinta aislante amarilla donde se pela; roto, la pantalla negra rajada entera
y el cable suelto. **Notificaciones Push**: globitos naranjas con «!» a 150 px/s (las balas más
lentas) que persiguen al enemigo más cercano durante 2,2 s (260°/s, a 150 px); 1,4 de daño,
3,2 por segundo, 14 de cargador; no sale en cofres. **Carga en movimiento**: solo con enemigos en la
sala (si no, pasearse por una sala vacía rellenaba cualquier objeto activo gratis), 600 px andando
(no rodando, ni llevado por una cinta o el viento) son una pila; los objetos que cargan más deprisa
no cuentan aquí. **Batería al 1 %**: solo en combate, 3 s sin andar ni rodar (disparar quieto no
cuenta como moverse) y se apaga 1 s: ni anda, ni rueda, ni dispara, ni cambia de arma, ni usa el
objeto, y las balas le siguen dando; el último segundo parpadea una pila vacía sobre su cabeza, y
al apagarse se ve la pantalla negra con el logo (`movil-apagado`). Medido (`medir-personajes`, 60
partidas): gana la planta 1 el 31,7 %, como la tostadora, con 1,16 heridas y 22,5 s por sala.

**La ficha de devolución** (M13 (7a), 2026-11-12): al pisar la cinta del Mostrador, la partida
empieza con la ficha del que va encima (`src/data/stories.ts`): producto, motivo (entre comillas,
como lo escribió el cliente), comentarios, diagnóstico de la tienda (la culpa siempre es del
cliente), garantía, destino, «Firma del cliente: ilegible» y un sello rojo (FUERA DE PLAZO, SIN
USO, USO INDEBIDO, SIN TRAMITAR, OBSOLETO). La cinta la lee en voz alta letra a letra (un pitido
cada tres), y la partida espera: disparar, usar o rodar la lee de golpe y la sella; otra vez (o
echar a andar), a jugar. Rosa de copia en papel de calco, para no confundirla con el parte de baja
(rojo) ni con la planta superada (cian). Solo en la planta 1 de una partida que sale de la cinta.

**Los finales** (M13 (7b), 2026-11-12): el final verdadero es el mismo para todos (la cinta, la
limpieza, la reparación, la caja, la estantería y «El producto era usted.»), pero cada uno tiene su
reparación, una etiqueta en la caja junto a la pegatina, su estantería, su cartel y su precio
(`ENDINGS` en `src/data/final.ts`): la **Batidora**, cuchillas afiladas y el batido del fondo «de
serie», «Recetario de regalo», «Para que esta vez sí», en VIDA SANA a 79,99 €; la **Plancha**, el
cuello de camisa rascado «casi todo», «Pack Vuelta al Cole» con una tabla que cojea, a 34,99 €
«Pack ahorro»; el **Becario**, «Se le renueva el contrato en prácticas. Seis meses. Otra vez.»,
«Prácticas: 6 meses», «Con experiencia. No cobra.», en MATERIAL OFICINA a 0,00 € «Sin
remunerar»; el **Móvil**, la batería cambiada por otra al 1 % («Las fotos no vuelven»), «Funda con
purpurina», a 599,99 € de nuevo. La etiqueta, oscura con letra amarilla: la letra lleva contorno
oscuro y sobre amarillo se emborrona.

**Las muertes** (M13 (7c), 2026-11-12): cada uno se desmonta a su manera (`CHARACTER_DOWNS` en
`src/data/bajas.ts`, piezas en `tools/sprites/despiece.ts`). La **Tostadora**, como siempre (las
tostadas, el muelle y la palanca); la **Batidora**, la tapa del vaso, la pajita de rayas, una cuchilla
y un trozo del vaso con el batido seco, y salpica verde; la **Plancha**, el selector clavado en LINO,
el cuello de camisa quemado, el tapón del depósito y un zapato de entrevista, y revienta en vapor
(en el suelo sigue echando vapor blanco); el **Becario**, que no es un electrodoméstico, no suelta
chatarra ni echa chispas ni humo: vuelan la acreditación sin foto, el vaso de café, el convenio de
prácticas sin firmar y el boli, y salpica café; el **Móvil**, la batería hinchada, un trozo de pantalla
rajada, la SIM y el enchufe con cinta, entre cristalitos (sin humo: solo chispas del cable). El parte
de baja dice quién era («Unidad»: el Becario, «Becario Eterno (sin número de serie)», y su línea de
tiempo se llama «Prácticas») y trae sus propias excusas y recomendaciones («Uso real: una semana.
Garantía: dos años. No cuadra.», «La camisa no figuraba en la póliza.», «Sin contrato no hay nada que
cubrir.», «Haga una copia de seguridad. Ah, ya es tarde.»). La causa (quién le dio) sigue siendo la
del enemigo. Los partes de planta superada y de partida ganada también llevan su nombre.

Desbloqueos (definitivos desde M13 (8), `src/data/unlocks.ts`), cada uno con una condición propia
que tiene que ver con su historia: **Batidora** al vencer a la Nevera Suprema (la jefa de la
cocina), **Móvil** al vencer al Router del Wifi («Por fin, cobertura»), **Becario** tras diez bajas
(«Se valorará experiencia demostrable») y **Plancha**, la última, al vencer al Director de
Recursos Inhumanos, el de la entrevista de la camisa quemada («Traiga camisa»). Antes, la Plancha
salía con el Router y el Móvil con veinte objetos distintos: encontrar objetos no tenía que ver con
él, y la Plancha, la más dura, es premio de quien ya ha llegado a la planta 4. Lo desbloqueado no
se pierde aunque la condición cambie. Con cada personaje nuevo, el requisito de «ganar con varios
personajes» del Servicio Técnico pide uno más, hasta tres.

### Enemigos de la primera planta (Electrodomésticos)

| Enemigo | Estado | Comportamiento |
| --- | --- | --- |
| **Aspirador Desahuciado** | Aprobado | Patina hacia ti en línea recta y **rebota en las paredes como una bola de billar** (dos veces por carga, M14b (h9a)); a la tercera pared se queda aturdido. Aún lleva la etiqueta del -70 %. |
| **Microondas Sin Seguro** | Aprobado | **Va a tu reflejo en el cristal de su puerta**: entre ataque y ataque anda hasta el punto simétrico al tuyo respecto al centro de la sala (te acercas, se aleja; vas a la izquierda, va a la derecha; solo os cruzáis en el centro; M14b (h9c)), se para, «calienta» 1 s (parpadea) y dispara anillos de ondas. El reloj parpadea en 12:00 desde hace diez años. |
| **Bombilla de Bajo Consumo** | Aprobada | Mando intermedio. Tarda en encenderse y dispara espirales de chispas. **Encendida, no para de flotar en diagonal rebotando en paredes y muebles, como un salvapantallas** (también mientras dispara; M14b (h9a)), con su polilla fiel dando vueltas alrededor. |
| Polilla Fiel | Hecha | Acompaña a la Bombilla: le da vueltas y de vez en cuando se lanza contra ti. Las polillas van a la luz: con la bombilla apagada no ataca. Lo llama lealtad; la bombilla, «compromiso con la empresa». |
| Batidora de Mano | Hecha | Persigue y hace daño cuerpo a cuerpo: de cerca se para, gira las varillas y se lanza **tres veces seguidas**, apuntando otra vez antes de cada una con un aviso cortísimo (M14b (h9a)). Cinco velocidades: la uno y el turbo; con poca vida el selector por fin se mueve y entra en TURBO (todo más deprisa). Varillas con masa de una tarta de hace años y el cable atado en un nudo. |
| Mando a Distancia | Hecho | Enemigo débil (4 de vida) que viene en grupo de tres. Nunca está donde lo buscas: se pasea alrededor de ti, avisa y suelta una ráfaga corta de «infrarrojos» (rojos, para que se vean) y se apaga como una tele vieja (se aplasta en una raya blanca y luego en un punto); mientras no está, el suelo donde va a volver chisporrotea de estática. Reaparece lejos de donde apuntas. Si le das, también se esfuma (como mucho una vez cada 2,5 s). Sin tapa de las pilas (las sujeta un trozo de celo), sin el botón del uno, con un ganchito pegado en la cabeza y en zapatillas de casa: vive en el sofá. |

### Enemigos de la segunda planta (Informática)

Salen solo desde la planta 2 (letra en la plantilla y en `SLOT_ENEMIES_2` de `src/data/rooms.ts`),
mezclados con los de la planta 1.

| Enemigo | Estado | Comportamiento |
| --- | --- | --- |
| Impresora que se Atasca | Hecha | Torreta que **va de lado a lado como el cabezal por su carril** (solo en horizontal, da la vuelta en la pared; M14b (h9b)), se para y te imprime ráfagas de seis facturas (hojas blancas con borde rojo) que vuelan haciendo eses. Cada dos o tres ráfagas se atasca: 2 s quieta, temblando, sin disparar («Atasco de papel»): es el momento de ir a por ella. Al desatascarse avisa y lo suelta todo en dos anillos (bolas de papel rojas y facturas). Beis amarillento, un montón de folios detrás, la ranura de salida como boca con la factura colgando, un pósit que dice NO, la etiqueta del precio de la tinta y zapatos de oficina. |
| Cargador Falso | Hecho | Viene en pareja y espera tirado en el suelo como un cargador olvidado, con su etiqueta de GRATIS. Si te acercas (64 px) o le disparas, salta («No homologado»), corre hacia ti y, de cerca, chisporrotea medio segundo y suelta un calambre en corro: dos anillos de chispas cian que se apagan enseguida (alejarse o rodar basta). 8 de vida. Las clavijas son sus cuernos, el cable es su cola, tiene una quemadura en la cara (se recalienta) y lleva chanclas. |
| Ratón Inalámbrico sin Pilas | Hecho | Va hacia ti (sin meterse encima: de cerca te rodea) y, cada poco más de un segundo, se queda sin señal: se congela 0,85 s con un círculo de carga por ojos mientras un anillo rojo marca dónde va a aparecer (hasta 110 px más cerca, nunca a menos de 56 px de ti; si ya está cerca, salta de lado). Luego aparece allí de golpe y hace clic: dos anillos de ocho balas. 10 de vida. Ruedecita, luz de batería baja parpadeando, el hueco de las pilas vacío con una telaraña y el cable cortado con tijeras para hacerlo «inalámbrico». |
| Webcam Siempre Encendida | Hecha | Enemigo de apoyo, como mucho una por sala. **Solo se mueve cuando no la miras** (con la mira a más de 35° de ella): entonces se escabulle deprisa hasta 150 px detrás de tu espalda; mirada, se queda quieta (M14b (h9b)). Cada 1,6–2,6 s, si te ve (nada en medio, a menos de 260 px), **graba**: 1,2 s con el objetivo en rojo, «Grabando» encima y una línea de puntos rojos que te sigue. Si te escondes detrás de algo, «Conexión perdida» y vuelta a empezar. Si no, «Compartiendo pantalla»: los demás enemigos de la sala dejan de esperar y atacan ya, y durante 4 s sus esperas corren ×1,6; ella saca la foto (dos abanicos, de cinco y de cuatro balas). 12 de vida. Barra de webcam negra sobre su pinza de monitor, el objetivo como único ojo bajo la tapa de privacidad bajada a medias como un párpado receloso; la lucecita de «no estoy grabando», apagada y rota (graba igual); el trozo de celo que alguien le puso, despegado y colgando, y la cola USB. |
| Altavoz Inteligente | Hecho | El único que castiga disparar sin parar; como mucho uno por sala. Siempre escucha: cada disparo lo manda **a donde se disparó** (no a donde estás: hay ondas en el suelo que lo marcan, y se le puede engañar) y le sube el volumen, que se ve en el aro de luz de arriba (cian, amarillo, rojo). Cuenta el tiempo que llevas disparando, no los tiros (cada uno suma lo que ha pasado desde el anterior, hasta 0,4 s): con cualquier arma se llena en unos 1,9 s seguidos. Lleno, se para, dice «Perdona, no te he entendido» (o «Vale. Añadido a tu cesta», o «Esto es lo que he encontrado») y, 0,7 s después, suelta tres ondas de catorce balas cian; mientras contesta no escucha. Con 0,7 s sin disparos empieza a bajar, y en 1,6 s más se apaga. Anda a 38 px/s callado y a 84 casi lleno. Si nadie dispara en 4,5 s, pregunta «¿Sigues ahí?» y viene a ver. 6 de vida. Letra `Â`. Un altavoz de salón de tela mostaza con una mano en la oreja; la lucecita roja de «micrófono apagado», siempre encendida. |

### Enemigos de la tercera planta (Juguetería)

La planta 3 es el muro de la partida (nota del humano: pasar de ella tiene que ser difícil de
verdad). Sus enemigos no pegan más fuerte: castigan quedarse quieto y no mirar el suelo. Salen
desde la planta 3, mezclados con los de las plantas de abajo. Lo que sí cambia es lo que aguantan:
en la Juguetería todos los enemigos de las salas (también los de abajo) tienen un 30 % más de vida
(«juguetes homologados para resistir a un niño de tres años»; los jefes, aparte, conservan la suya),
y en las Oficinas un 50 % (`FLOOR_TOUGHNESS` en `src/data/rooms.ts`, medido en M10 (7)). Juguetes gastados, nunca monos:
caras de cansancio y de rencor, pintura saltada, pegatinas de oferta a medio despegar (la regla
de `docs/ESTILO_ARTE.md` de nada de estética infantil vale aquí más que en ningún sitio).

| Enemigo | Estado | Comportamiento |
| --- | --- | --- |
| Robot de Cuerda | Hecho | Entra dándose cuerda (0,6 s) y sale hacia la tostadora (±35°). Anda en línea recta y deprisa (92 px/s) mientras le gira la llave, y rebota en las paredes y en las cosas como una bola de billar, nunca recto por un eje (para que no rebote siempre en la misma línea); en cada rebote suelta un abanico de tres tuercas apuntado a la tostadora (como mucho uno cada 0,35 s, para que una esquina no dé dos). Cada 4–5 s se le acaba la cuerda: se para en seco 2 s, con la llave quieta y «Cuerda agotada» encima, y recibe el doble de daño; los últimos 0,6 s se da cuerda él solo (avisa con el ruido de la llave y tiembla). 14 de vida. Letra `Q` de las plantillas; sale desde la planta 3. Hojalata abollada, un ojo de tornillo, la llave a la espalda con un esparadrapo y la etiqueta «Edad: 3+» rayada a «Edad: 33+». |
| Coche Teledirigido | Hecho | Rodea a la tostadora a mucha velocidad (125 px/s, más que ella), a unos 90 px, en arcos (gira como mucho 200° por segundo), derrapando: deja marcas de ruedas que se borran en unos segundos. Tras 1,2–2,2 s, en cuanto la tiene de lado (a menos de 35° de perpendicular) y a menos de 170 px, frena y apunta (0,38 s, con su línea roja y los faros en rojo) y embiste en línea recta (265 px/s, 0,75 s). Si choca con la pared o con una caja vuelca 1,5 s con las ruedas al aire (el momento de darle; ponerse detrás de algo lo provoca). «Pilas no incluidas»: cada 3,5–6 s se para 0,8 s a mitad de un arco, parpadea y sigue. Rozando una pared mientras da vueltas, rebota y cambia de sentido. 10 de vida. Letra `V`; sale desde la planta 3. Un deportivo de plástico con cara de matón en el parachoques, una antena doblada, un alerón pegado con celo y una rueda de otro coche. |
| Cubo de Piezas | Hecho | Torreta lenta que **sigue tus pasos**: anda por el camino exacto que has hecho, algo más de un segundo por detrás (si te paras, se para a esa distancia de camino; M14b (h9c)), y lanza en parábola puñados de piezas de construcción: caen donde marca una sombra y se quedan en el suelo 6 s. Pisarlas andando quita medio corazón (como pisar una de verdad descalzo); rodando por encima no pasa nada, y una bala las barre (si una cae a tus pies, no cuenta hasta que te apartas y la vuelves a pisar). Anda a 78 px/s; cada 2,6–3,6 s levanta la tapa 0,55 s (aviso) y lanza tres piezas (0,85 s de vuelo, cruces amarillas donde caerán): una adonde va la tostadora y dos a menos de 32 px. Como mucho 12 piezas en el suelo. Es lo contrario de la escarcha: aquí lo que castiga es andar. 16 de vida. Letra `U`; sale desde la planta 3. Un cubo de plástico con asa, la tapa como gorra, ojos de dos piezas redondas y una pieza que no encaja con nada pegada en la frente. |
| Sobre Sorpresa | Hecho | Un sobre de cromos sellado, de papel metalizado rosa, con una estrella con «?», la línea de «abrir por aquí» y la letra pequeña en el lateral. Da saltitos (0,42 s en el aire, hasta 14 px de alto, 30–55 px por salto) buscando quedarse a unos 110 px, con un regate a un lado; en el aire se le da donde se le ve. Cada tres saltos se hincha y escupe dos abanicos cortos de confeti de papel de regalo (5 y 4 trozos que se frenan y no pasan de unos 130 px). Al romperlo sale algo al azar, con su letrero: dos **Muñequitos Repetidos** (75 %; 3 de vida, salen disparados, persiguen a 66 px/s y muerden), una lluvia de **4 cupones** (20 %) o el **Muñequito Dorado Ultrarraro** (5 %; 10 de vida, guarda las distancias, dispara anillos de confeti y suelta 5 cupones). Las probabilidades están en su descripción, «en el reverso, en letra pequeña». 8 de vida. Letra `Y`; sale desde la planta 3 (los muñequitos solo salen de los sobres, y más adelante del jefe). |

### Enemigos de la cuarta planta (Oficinas)

La planta 4 llega después del muro: aquí la partida ya va cargada de objetos, así que sus
enemigos no tienen más vida de base que los de la Juguetería (la planta entera aguanta un 50 %,
ver arriba), sino que atacan cada uno una costumbre
del jugador: disparar siempre de frente, ignorar al que apoya, rodar a todas horas y quedarse
en un sitio. Salen desde la planta 4, mezclados con los de las plantas de abajo. Aparatos de
oficina con años de servicio y ninguno de reconocimiento: plástico beis amarilleado, pegatinas
de inventario («Activo n.º 00412»), cables con bridas y pósits que nadie quita.

| Enemigo | Estado | Comportamiento |
| --- | --- | --- |
| Destructora de Documentos | Hecho | Anda hacia la tostadora despacio (34 px/s), **siempre de cara**: la boca de cuchillas por delante, y gira despacio (90° por segundo). Las balas que le entran por delante (en 100° de frente) no le hacen nada: se las traga con ruido de trituración y, cada cuatro balas tragadas, escupe hacia la tostadora un abanico de cinco tiras de papel (lo que le das de frente te vuelve). Por los lados recibe daño normal y por detrás, donde lleva la papelera llena, el doble. Cada 3–4 s, si la tostadora está a menos de 110 px y delante, avisa («Atasco», 0,4 s, las cuchillas en rojo) y se lanza 0,5 s hacia ella intentando tragársela (medio corazón). 18 de vida. Castiga disparar de frente sin moverse: hay que rodearla. Beis, con la papelera transparente a rebosar de tiras, la pegatina «No introducir la mano» y un pósit pegado en la boca que dice «Confidencial». |
| Fotocopiadora de Planta | Hecho (letra `K`) | Enemigo de apoyo, como mucho una por sala. Guarda las distancias (170 px) y anda muy despacio. Cada 4–5 s levanta la tapa: una luz verde barre el cristal (1 s de aviso, con una raya de luz verde hasta el enemigo que va a copiar, el más cercano que no sea copia ni jefe) y saca por la bandeja una **copia**: el mismo enemigo, gris y con rayas de tóner, con la mitad de vida, un 20 % más lento, sin cupones. Como mucho tres copias suyas a la vez. Si no hay a quién copiar (o ya tiene tres copias), imprime un abanico de tres folios hacia la tostadora. Tampoco copia cebos escondidos ni cosas desaparecidas. **Se esconde detrás de los demás** (M14b (h9d)): ya no guarda las distancias, sino que se escabulle (44 px/s) a 30 px detrás del enemigo más cercano, al otro lado de la tostadora, para que se coma él los disparos; si la tostadora la rodea, cambia de lado (rodeando a su escudo). No se esconde detrás de otra fotocopiadora ni de quien esté a menos de 80 px de la tostadora; sin nadie detrás de quien ponerse, guarda las distancias como antes. Se planta en seco al levantar la tapa. Al salir, sobre la copia: «Copia no compulsada». Al romperla, «Sin tóner»: sus copias se destiñen y caen en un segundo. 14 de vida. Castiga ignorar al que apoya, como la Webcam, pero aquí cada segundo que vive llena la sala. Grande y cuadrada, con la pantallita en «Error E-04», un folio atascado asomando como una lengua y un cartel de «Averiada, no tocar» del que nadie se acuerda. |
| Sello de Denegado | Hecho (letra `G`) | Un tampón de caucho con mango de madera. Avanza a saltos hacia la tostadora (0,5 s en el aire, 40–60 px por salto; en el aire se le da donde se le ve) y cada tercer salto cae de golpe (sombra cuadrada de aviso, 0,5 s) y estampa en el suelo un cuadro de tinta roja de unos 40 × 40 px con «DENEGADO» que dura 5 s. Pillar a la tostadora debajo al estampar quita medio corazón y suelta un anillo corto de ocho gotas de tinta. **Dentro de la tinta no se puede rodar**: la voltereta se queda en un paso torpe, sin invulnerabilidad, y sale «Solicitud denegada»; andar y disparar, sí. Como mucho tres sellos suyos en el suelo. 10 de vida. Castiga fiarlo todo a la voltereta. El caucho gastado de tanto denegar, el mango con marcas de dientes y la almohadilla de tinta seca colgando de una cuerda. Como lo hizo el juego: para estampar sube 30 px y planea hasta encima de donde está la tostadora (como mucho a 110 px) durante el aviso; las gotas salen siempre, pero un golpe limpia las balas del aire, como cualquier otro; la voltereta se deniega si empieza dentro de la tinta (rodar hacia ella desde fuera sí vale); en el aire, mientras estampa, no hace daño por contacto. Como mucho dos por sala. |
| Climatizador Portátil | Hecho (letra `H`) | Torreta pesada que se arrastra muy poco y oscila de lado a lado (90° en 3 s), soplando un cono de aire frío de 45° y 200 px que se ve con rayas blancas: **dentro del cono la tostadora es empujada** (60 px/s: se puede andar contra él, pero cuesta) y sus balas se tuercen hacia fuera del cono. Cada 2,5–3,5 s, si la tostadora está en el cono, sopla seis copos de escarcha en el sentido del aire. Por detrás, la manguera de salida echa aire caliente: quien se pega a su espalda está a salvo del cono, pero no de los demás. 20 de vida. Castiga quedarse quieto: el aire lleva a la tostadora hacia las balas de los demás. La pantallita marca 17 °C («Nadie sabe quién lo ha puesto»), la manguera remendada con cinta y un folio pegado con celo: «NO TOCAR. Firmado: Dirección». Como lo hizo el juego: el centro del vaivén sigue a la tostadora a 35 °/s; las balas se tuercen a 110 °/s hacia fuera del cono, así que de frente y de lejos no se le da (de cerca, o desde un lado, sí); dos conos no suman (nunca empujan más que uno), la fotocopiadora no lo copia y como mucho hay uno por sala. **Va atado a su manguera** (M14b (h9d)): la manguera está enchufada a la pared más cercana (la rejilla de la ventana por donde echa el calor) y llega a 110 px (más, si apareció más lejos). Dentro de ese círculo va deprisa (38 px/s) al punto de la línea entre el enchufe y la tostadora más cercano a ella, sin acercarse a menos de 80 px; con la manguera tirante, se desliza por el borde de su alcance pero no puede seguirte. La manguera se dibuja, floja o tirante, para que su alcance se lea de un vistazo. Como un perro atado: lejos de la pared estás a salvo de él (no de su aire). |

### Enemigos de la quinta planta (Atención al Cliente)

La última planta normal (M11, diseño del 2026-11-05). La partida llega con muchos objetos y la
tostadora ya sabe rodar, rodear y no quedarse quieta; los enemigos de aquí atacan lo que queda:
**esconderse y esperar** (el Dispensador te saca de detrás de la mesa), **ir siempre por el
camino corto** (los Postes te hacen la cola), **disparar siempre desde el mismo sitio** (el
Asistente aprende) y **fijar a uno y no soltarlo** (el Teléfono te lo cambia de sitio). El chiste
es la espera: turnos, colas, menús de voz, «le paso con un compañero». El blanco es el sistema y
la empresa, nunca la gente que trabaja detrás del mostrador: aquí no hay teleoperadores, solo
las máquinas que los sustituyen. Salen desde la planta 5, mezclados con los de abajo; la planta
aguanta como las Oficinas o algo más (`FLOOR_TOUGHNESS`, se mide en M11 (7)). Aparatos de
atención al público: plástico azul institucional desteñido, pegatinas de «Fuera de servicio» que
nadie quita, cables con cinta de embalar y números de serie rascados.

| Enemigo | Estado | Comportamiento |
| --- | --- | --- |
| Dispensador de Turnos | Hecho (M11 4s y 4a) | La máquina de «Coja número» sobre su pie. Enemigo de apoyo, como mucho uno por sala, lento y a distancia. Cada 4–5 s **llama un turno**: «Turno 087, ventanilla 3». En el suelo se enciende un círculo con el número (unos 40 px de radio, lejos de donde está la tostadora y siempre alcanzable) y una cuenta atrás de 2,5 s. Si la tostadora llega al círculo a tiempo, «Atendido»: no pasa nada (y el círculo para las balas enemigas que lo cruzan, una ventanilla con mampara). Si no, «Turno perdido» y la máquina escupe un abanico ancho de tiques de papel hacia ella. Sin turno, suelta tiques sueltos que planean despacio. 14 de vida. Castiga esconderse detrás de algo y esperar: el sitio seguro lo elige ella. Carcasa roja con el rollo de papel asomando como una lengua, la pantalla que marca un número que nunca cambia y el cartel «Respete su turno» torcido. **Va pegado a la pared** (M14b (h9e1)), como los de verdad: entre turno y turno no guarda las distancias en medio de la sala, sino que cada 0,8 s elige un sitio contra una pared, libre de muebles y a la vista de la tostadora, a unos 150 px de ella y cerca de donde ya está, y va (44 px/s, rodeando lo que haya en medio). Si la tostadora cruza la sala, la sigue por las paredes. Para acercarse a romperlo hay que ir a la pared, que es donde menos sitio queda para esquivar. |
| Postes de Cola | Hecho (M11 4s y 4b) | Dos postes separadores de acero cromado con su cinta retráctil, que siempre salen juntos (un grupo de dos). Se mueven despacio buscando ponerse a los lados de la tostadora y **tienden la cinta entre ellos**: una barrera que no se cruza ni andando ni rodando («No se cuele») y que deja pasar las balas. Cuando la tienen en medio, la cinta se acorta y empuja hacia dentro: te hacen la cola. Cada 3 s el poste más cercano suelta un anillo corto de cuatro bolas de acero. Romper uno suelta la cinta (vuelve al otro con un chasquido) y el que queda dispara más a menudo. 10 de vida cada uno. Castiga ir siempre por el camino más corto y atravesarlo todo rodando. La cinta azul con «Haga cola aquí» impreso del revés y un poste con la base desconchada. |
| Asistente Virtual | Hecho (M11 4s y 4c) | Un tótem de pantalla táctil con una cara sonriente de dibujos que no cambia nunca (el chatbot). Guarda las distancias y dispara **bocadillos de texto** que se paran un momento a mitad de camino («Escribiendo…», tres puntitos) y siguen hacia donde la tostadora iba a estar. **Aprende**: si recibe tres balas seguidas desde casi el mismo sitio (menos de 60° de diferencia), «Pregunta frecuente»: un escudo de respuestas predefinidas que para todo lo que llega por ese lado 3 s; hay que darle desde otro ángulo. Al romperse, «¿Le he ayudado? Sí / No» y los dos botones caen como balas lentas. 16 de vida. Castiga disparar siempre desde el mismo sitio. **Esquiva la pregunta** (M14b (h9e2)): si le sostienes la mira encima 0,3 s (a menos de 9°, a la vista y a menos de 260 px), se desliza de lado 45 px fuera de la línea de tiro (0,3 s; hacia el lado al que ya se inclinaba o, si está tapado, al otro), como mucho cada 1,7 s y nunca mientras escribe; la primera vez, «Reformule su pregunta». Hay que dispararle cuando escribe, o seguirlo con la mira justo después de que se aparte. La pantalla con huellas de dedos, el «¿En qué puedo ayudarle?» quemado en ella y un cartel de papel «Si no le entiende, hable más despacio». |
| Teléfono de Recepción | Hecho (M11 4s y 4d) | Un teléfono de mesa beis de los de muchas teclas, que va dando saltitos arrastrando el cable rizado. Suena (tres timbrazos, cada uno un anillo pequeño de seis balas lentas) y lanza **llamadas**: una bala gorda que persigue un poco. Cuando ha perdido la mitad de la vida, **«Le paso con un compañero»**: una línea de puntos lo une 0,8 s con el enemigo más lejano de la tostadora y se cambian de sitio (como mucho una vez cada 4 s). Si no queda nadie, pone a la tostadora en espera («No cuelgue, por favor»): un anillo de notas de música lentas que ondulan. Suena y llama por turnos, cada tres saltos; si algo le tapa a la tostadora, salta rodeándolo hacia ella. No pasa con jefes, torretas, polillas, postes de cola ni con quien aún se hace pasar por otra cosa. 12 de vida. Castiga fijar a un enemigo de lejos y no soltarlo. El auricular colgando del cable, un pósit con «Ext. 0» y la luz de «mensaje en espera» siempre encendida. |

### Jefes

| Jefe | Estado | Idea |
| --- | --- | --- |
| **La Nevera Suprema** | Aprobada | Jefa de la planta 1, 135 de vida (200 hasta M9b 15: las armas pegan menos) y rabia 0,45. Fase 1, «Congelación de precios»: ráfagas de cubitos, anillos de granizo y bolas de escarcha que dejan charcos que frenan al andar (no al rodar). Fase 2, «Oferta irrechazable» (desde la mitad de la vida): abre la puerta y enseña un interior lleno de comida caducada; dispara tarjetas de fidelización que te persiguen un rato (más lentas que tú, giran abierto y se rompen a tiros), escupe yogures hinchados, bricks y latas abolladas que caen donde marca un anillo rojo y revientan en balas, y sigue soltando cubitos. Entra con cartel: «Jefa de planta · Almacén de devoluciones» y el lema «Congelamos los precios. Y las reclamaciones.» **Cómo se mueve (M14b (h10a1)): patina.** Veinte años sin descongelarse: tiene los pies de hielo. No anda: se impulsa (hasta 2,2 veces su paso) hacia un punto de su vuelta alrededor de la tostadora y se desliza frenando despacio (130 px/s²; sobre la escarcha que ella misma lanza, a un tercio: es su pista, y llega mucho más lejos), con un rascado de hielo y escarcha que salta hacia atrás. Mientras avisa o dispara no se impulsa, pero sigue deslizándose. Deslizándose deprisa deja un **rastro fino de escarcha** (un charco cada 30 px, 2,6 s, frena al 85 %; como mucho ocho a la vez) que no le sirve a ella de pista. |
| El Router del Wifi | Hecho | Jefe de la planta 2 (letra `X`; la Nevera sigue en la 1). 170 de vida (200 hasta M9b 15). Un router blanco de cuatro antenas (una doblada y con celo), ojos verdes de piloto bajo unos párpados de suficiencia, la luz de «internet» siempre en rojo (conectado, sin internet), la pegatina de la clave medio arrancada y un cable de red que no lleva a ninguna parte. Entra con cartel: «Jefe de planta · Informática» y el lema «Cobertura total. En la otra habitación.». Fase 1, «Cobertura total»: al empezar planta dos **repetidores** (8 de vida) en las esquinas más lejanas de la tostadora; ataca con dos anillos de ondas cian, cada uno con su «zona sin cobertura» (un hueco de 60° a un lado de la tostadora, un poco más girado en el segundo: hay que moverse hasta él), que los repetidores reenvían a la vez desde su sitio con un anillo fino; y con tres abanicos de «paquetes» rojos. **Reinicio** a media vida: «Reiniciando. No desenchufe el dispositivo», 5 s apagado con los ojos cerrados y las luces encendiéndose una a una, sin recibir daño; se limpian las balas y caen los repetidores. Fase 2, «Actualización de firmware»: tres anillos más rápidos con dos huecos que se separan, cada uno hacia su lado; abanicos más anchos; y «caídas de conexión»: tres sitios marcados en el suelo (uno bajo la tostadora) que al cabo de 1 s sueltan un anillo corto. Sin repetidores, planta uno nuevo cada 12 s. Su sala es amplia y despejada en el centro, con cuatro escuadras de rack para cubrirse de los repetidores. **Cómo se mueve (M14b (h10a2)): cambia de punto de acceso.** Cada 4–7 s (andando o disparando), si tiene un repetidor más cerca de la tostadora que él (pero a 90 px por lo menos de ella), una línea discontinua cian lo une a ese repetidor y un anillo se cierra sobre él durante 0,7 s («Cambiando de punto de acceso...» la primera vez); luego se cambian el sitio al instante, con un chispazo en los dos extremos, y sale del repetidor atacando. |
| El Muñeco de Moda | En el juego, con sus tres fases (M10 5b y 5c) | Jefe de la planta 3 (Juguetería). 220 de vida (se pensó en 300 antes de que las armas perdieran daño en M9b): el más duro hasta ahora. El juguete del año pasado, todavía en su caja de escaparate (la caja va con él: es su armadura), con una sonrisa de anuncio que ya no le llega a los ojos, el pelo de plástico encrespado, la pegatina «¡Novedad!» tachada a rotulador y encima «Temporada anterior». Entra con cartel: «Jefe de planta · Juguetería» y el lema «Pasado de moda. Como tú.». Fase 1, «Lanzamiento»: abanicos de accesorios (zapatitos y bolsos de plástico rosa, que giran) y la **pasarela**: cruza la sala de lado a lado posando, y por donde pasa deja una fila de destellos de flash que estallan en balas a los 0,6 s (antes posa y el aviso enseña el carril: primero se pone en él, de frente, y luego lo recorre; elige uno libre de pared a pared que pase a unos 40 px de la tostadora, no por encima). Fase 2, «Rebajas» (desde el 60 %): la etiqueta de su caja va bajando (−30 %, −50 %, −70 %); con cada rebaja va más deprisa, dispara anillos más densos y llama a dos Muñequitos Repetidos, y suelta «¡Ahora con más accesorios!». Fase 3, «Fin de existencias» (desde el 25 %; se iba a llamar «Liquidación total», pero ese es el sello de jefe vencido), con el grito «¡Todo debe desaparecer! Yo también.»: rompe la caja, que se queda en la sala como un obstáculo que tapa balas, y sin ella gira sobre sí misma soltando espirales de pegatinas de oferta que persiguen un poco, más rápido que nunca y recibiendo un 25 % más de daño (sin caja). Su sala, el Escaparate de Novedades: centro despejado y cuatro expositores de cristal que paran balas, abiertos hacia las esquinas para que quede un carril ancho por el medio. **Cómo se mueve (M14b (h10b1)): desfila.** Anda como un modelo: tramos rectos, solo de lado o solo arriba y abajo, por turnos, alrededor de la tostadora como alrededor de un rectángulo (de lado hasta 135 px a un lado de ella, 90 px como mucho de una vez, cruzando al otro; arriba o abajo hasta 60 px por encima o por debajo), a 1,5 veces su paso (0,6 mientras dispara). Al final de cada tramo se para y **posa** 0,45 s (menos con la rabia), con su fotograma de pose y un flash de cámara («Posando para el catálogo» la primera vez). 128 de vida desde entonces (140): con el desfile la tiene más lejos y el combate pasaba de 100 s. |
| El Director de Recursos Inhumanos | Hecho (M10 planta 4 5a–5c) | Jefe de la planta 4 (Oficinas), el único jefe humano: el que firma las bajas de todo el edificio. 220 de vida (medido con el bot: su mesa larga también le para las balas a la tostadora). Letra de plantilla `E`. Traje gris un número grande, corbata con pisacorbatas de la empresa, sonrisa de foto de perfil profesional y unas gafas que reflejan una hoja de cálculo; siempre en su **silla de oficina con ruedas**, que es como se mueve: a impulsos con los pies, en arcos y derrapando (errático, más deprisa cuanta menos vida). Entra con cartel: «Jefe de planta · Oficinas» y el lema «Aquí nadie es imprescindible. Usted tampoco.». Fase 1, «Somos una familia»: abanicos de **tarjetas de visita** que giran y **cartas de despido**: sobres lanzados en parábola que caen donde marca un anillo rojo y se abren en un anillo corto de cinco folios que caen al suelo a los dos pasos (como los yogures de la Nevera, pero en papel; tres cartas por tanda, cuatro en la fase 2). Fase 2, «Reestructuración» (desde el 60 %): da una palmada («Hemos decidido redistribuir los espacios.») y **las cuatro mamparas de su sala se recolocan**: el sitio nuevo se marca 1 s con una silueta discontinua y la mampara se desliza hasta él en 0,7 s (no aplasta: empuja a quien esté en medio); cada 12 s otra vez, así la cobertura nunca está donde estaba. Cada mampara se queda en su cuarto de la sala, a dos casillas por lo menos de donde estaba y con una casilla libre alrededor: nunca cierra un paso. Además, anillos de «diapositivas» con dos huecos que giran, y estampa con su propio **sello de Denegado** (dos cuadros de tinta, como el enemigo). Fase 3, «Despido procedente» (desde el 25 %), con el grito «No es nada personal. Es todo.»: se levanta de la silla, que sale rodando sola por la sala (la Silla Ergonómica de Dirección, 30 de vida: se puede romper, no vuelve y cae con él) y embiste en línea recta cuando la tostadora le queda delante; contra la pared o la mesa se para en seco. Él, de pie y más lento, gira sobre sí mismo la **línea de recortes**: una espiral de catorce brazos de balas rojas con un hueco que empieza en la tostadora y gira con ella (unos 30° por segundo, hacia un lado o hacia el otro): hay que seguir el hueco alrededor de él. Más abanicos de tarjetas. Las mamparas se quedan donde las dejó la última reestructuración. Su sala, la Sala de Juntas: una mesa larga en el centro que para balas (se puede rodear por los dos lados) y cuatro mamparas de cristal esmerilado. Su documento para el archivador: la evaluación de desempeño de la tostadora («Producto: tostadora. Valoración: amortizada. Destino: última planta, como todos.»). **Cómo se mueve (M14b (h10b2)): «distancia de seguridad».** Sentado, rueda en su silla siempre de cara a la tostadora, a impulsos de los pies: cada vez que casi se ha parado se impulsa (a 2,4 veces su paso) **hacia atrás**, lejos de ella, torcido 20–55° hacia el lado con sitio (de lado, si está acorralado), y rueda frenando (150 px/s²). Si se ha alejado más de 20 px de su distancia, se impulsa de vuelta hacia ella, torcido 25–50°. Mientras lanza no se impulsa: sigue rodando. Contra una pared o un mueble se para en seco con un golpe y se impulsa enseguida. La primera vez: «Mantenga la distancia de seguridad». De pie (fase 3) anda como antes. Para que el combate no se alargue (se fue a 130 s), 132 de vida (140) y descansa menos entre ataques (0,65–0,95 s y 0,7–1 s): se aleja, pero lanza más. |
| La Centralita | Hecha (M11 5a–5c, 2c2) | Jefa de la planta 5 (Atención al Cliente), la última planta normal: el menú de voz que contesta todas las llamadas del edificio y no resuelve ninguna. Unos 240 de vida (se mide como los demás). Un cuadro de conexiones antiguo, de clavijas y cables, del tamaño de un armario, con un altavoz por boca, dos pilotos por ojos y una voz grabada demasiado amable; los cables le cuelgan como brazos y con ellos se arrastra por la sala. Entra con cartel: «Jefa de planta · Atención al Cliente» y el lema «Todos nuestros operadores están ocupados. Siempre.». Fase 1, «Su llamada es importante»: el **menú de voz**: en el suelo se encienden tres zonas grandes con un número («Pulse 1», «Pulse 2», «Pulse 3»), ella dice la opción («Para reclamaciones, pulse 3») y 1,5 s después llueven balas en las otras dos (la buena cambia cada vez; a veces es la que está más lejos). Entre menú y menú, abanicos de clavijas y anillos de notas de la música de espera que ondulan. Fase 2, «Le paso con el departamento» (desde el 60 %): la sala está partida en cuatro «departamentos» por mostradores bajos (paran balas, se cruzan rodando); cada 10 s suena un timbre, un círculo marca a la tostadora y a los 0,8 s **la pasa a otro departamento** (aparece en él, con medio segundo de invulnerabilidad), donde la espera un patrón distinto; y llama a un Teléfono de Recepción. Fase 3, «Se ha cortado la llamada» (desde el 25 %), con el grito «Le atenderemos lo antes posible. No.»: se arranca las clavijas y gira los cables como **barridos de balas en línea** (cuatro brazos que giran despacio, con aviso), corre por la sala más deprisa que nunca y cada tanto se queda muda (los pilotos en blanco, el tono de comunicando y «Pi. Pi. Pi.») 1 s: quieta, sin atacar y con un 50 % más de daño, el momento de darle. Las clavijas arrancadas salen volando en dos anillos al empezar la fase; los brazos son rizos de cable (balas propias) que salen apuntados con la tostadora entre dos, se avisan con cuatro líneas de puntos y giran 90° en 2 s (en un sentido o en el otro); entre barrido y barrido, alguna vez la música de espera. Su sala, la Centralita (Operadores Ocupados; el nombre largo no cabía en el rótulo): grande, partida en cuatro departamentos por cuatro mostradores bajos en cruz (dos largos en la fila del medio, dos de pie en la columna del medio) con el vestíbulo en el centro, y el número y el nombre de cada departamento pintados en el suelo. Vencerla acaba la partida normal: «Su incidencia ha sido cerrada.» (M12 añadirá el Servicio Técnico para quien cumpla los requisitos). Su documento para el archivador: la transcripción de una llamada al Servicio Técnico que, tras cuarenta minutos de música, acaba en «su producto será reacondicionado». **Cómo se mueve (M14b (h10b3)): «se arrastra con los cables».** No anda: lanza el cable de delante más allá de un sitio a su distancia de la tostadora (45–100° más allá en su círculo, hacia un lado u otro), lo enchufa en la pared o en un mostrador (0,4 s con el cable en el aire y el carril marcado en rojo en el suelo, con el sitio donde parará) y se arrastra por él de un tirón (hasta 4,2 veces su paso, frenando para pararse justo en el sitio). Entre tirón y tirón se arrastra despacio a mano. Si algo la para por el camino, suelta el cable. Lanzando no lanza el cable, pero un tirón empezado sigue. Muda (fase 3) lo suelta y se para en seco. La primera vez: «Un momento, le conecto». 148 de vida (155): se mueve más y el combate se alargaba. |

### Jefes al azar (M14, nota del humano del 2026-10-30)

Cada planta trae un jefe de su lista (`FLOOR_BOSS_POOLS` en `src/data/rooms.ts`), elegido con la
semilla de la partida y su propio generador: la misma semilla, el mismo jefe. Lo que antes pedía un
jefe concreto pide ahora «el jefe de la planta N», sea cual sea: los personajes del tablón, la
cita del Servicio Técnico y el documento del archivador de cada jefe (es de la planta: lo deja
cualquiera de sus jefes). Los diálogos que hablan de un jefe concreto (el teléfono, el Chatarrero)
se quedan como están: son chistes de ese jefe. La Trituradora no se sortea.

Primero, un jefe más por planta (con su sala de siempre: la sala del jefe es de la planta). Ideas,
para diseñarlas a fondo al hacerlas, cada una con su chiste y su forma de moverse (sin repetir
nombres de objetos que ya existen: el Antivirus Gratuito, la Encuesta de Satisfacción y el Café de
Máquina son objetos):

| Planta | Jefe | Lema | Idea |
| --- | --- | --- | --- |
| 1 | **La Lavadora Programa Eco** | «Tres horas para lavar lo mismo. Pero ahorra.» | Sus fases son programas: Prelavado (anillos de espuma lentos que tapan la vista), Lavado (calcetines desparejados que rebotan en las paredes) y Centrifugado (se desplaza a saltos temblando por la sala soltando espirales rápidas). Entre programas se para a «pesar la carga»: la ventana para pegarle. |
| 2 | **La Nube de Almacenamiento** | «Sus archivos, a salvo en la nube. Ya no son suyos.» | Flota por la sala y llueve en columnas; «almacenamiento lleno» suelta carpetas que hacen de pared un rato y hay que romper a tiros; «sincronizando…» llena una barra y, al completarla, suelta un anillo enorme (romperle la barra a tiros lo cancela). |
| 3 | **La Consola Edición Coleccionista** | «Ahora con un 3 % más de contenido. Desbloqueable.» | Suelta cajas de botín que, al romperse, sueltan un enemigo de la Juguetería o un puñado de cupones falsos; en la segunda fase, «pase de temporada»: sus ataques cambian cada pocos segundos. |
| 4 | **La Fuente de Agua de Oficina** | «Hidratación corporativa. En vasos que no se pueden dejar en la mesa.» | Borbotones del garrafón (anillos que suben y caen), vasos de cono en abanico que giran, charcos que resbalan, y una fase de «cambio de garrafa» en la que rueda por la sala la garrafa vacía. |
| 5 | **La Política de Devoluciones** | «Devolución en 14 días. Hábiles. Del año que viene.» | Un contrato enorme que se desenrolla: cláusulas que cierran franjas de la sala, letra pequeña (muchas balas diminutas y lentas) y asteriscos que remiten a otra cláusula (balas que cambian de rumbo hacia una marca). |

#### La Lavadora Programa Eco (planta 1, hecha en M14 (j2))

«Tres horas para lavar lo mismo. Pero ahorra.» Jefa de planta de Electrodomésticos, la otra que
puede salir en lugar de la Nevera (la semilla elige, más o menos a medias). Una lavadora de carga
frontal con patas cortas: el cajetín del detergente medio abierto y perdiendo polvo azul, una
pantalla que dice **2:59** siempre, el mando de programas en ECO, una toalla arrugada encima (todo
el mundo la usa de estante) y el ojo de buey como barriga, donde se ve en qué programa está. Mira
desde arriba, con los párpados de carcasa medio caídos: tiene todo el día. Chistes: el 2:59, un
calcetín rojo pillado en la goma de la puerta y, en el costado, la etiqueta A+++ y la hoja verde de
«ECO» que se puso ella misma. 130 de vida (la Nevera, 135).

**Cómo se mueve (M14b (h10a1)): anda a pivotes**, como se mueve una lavadora por una cocina (o como
se va ella sola cuando la carga está desequilibrada): una esquina y luego la otra, cada 0,42 s, a
tirones (parada en los extremos de cada paso, deprisa en medio), ladeándose sobre la esquina que
gira y con un golpe sordo y polvo al apoyarla. Avanza en zigzag, 42° a cada lado del camino que
lleva. Centrifugando, 58° y cada 0,26 s: va dando bandazos.

- **Prelavado** (toda la vida): anillos de pompas de jabón grandes que salen deprisa, frenan y se
  quedan flotando unos segundos, llenando la sala y tapando lo que viene detrás; un disparo revienta
  cada una, así que uno se abre camino a tiros. Y «Llenado»: un chorro de agua apuntado y algo loco.
- **Lavado** (desde dos tercios): calcetines desparejados en abanico que **rebotan dos veces en las
  paredes** (nunca van en pareja), y dos abanicos pequeños a cada lado con el hueco en el medio, que
  rebotan una. A veces, todavía, espuma. El ojo de buey se llena de agua con un calcetín dando vueltas.
- **Centrifugado** (desde un tercio): «1400 revoluciones. Las que pone en la caja.» Anda mucho más
  deprisa, a tirones, temblando sobre las patas (el sprite vibra), y suelta espirales rápidas de agua
  de cuatro brazos y dos anillos de «Desagüe» que empiezan lentos y aceleran. La pantalla marca 1400 en
  rojo y el ojo de buey es un remolino.
- **Pesando la carga**: en los tres programas, cada 8–13 s, entre dos ataques, se para en seco a
  pesar la carga: dos pitidos, «Pesando la carga…» encima, la pantalla en guiones ámbar y los ojos
  mirándose los pies (a la báscula que no tiene). Durante esos 2 s ni se mueve ni ataca y recibe un
  50 % más: la ventana para pegarle.
- Causa de baja: «Calcetín desparejado a 1400 revoluciones» o «Arrollado por un electrodoméstico de
  clase A+++».

#### La Nube de Almacenamiento (planta 2, hecha en M14 (j3))

«Sus archivos, a salvo en la nube. Ya no son suyos.» Jefa de planta de Informática, la otra que
puede salir en lugar del Router (la semilla elige, más o menos a medias). Una nube gorda que flota
sobre la sala, sin piernas (solo su sombra toca el suelo), con lóbulos iluminados desde arriba a la
izquierda, párpados pesados de suficiencia, manos grandes flotando y una llovizna debajo. Chistes:
la barra de almacenamiento en su costado oscuro, al **99 %** (100 % y en rojo cuando se llena); el
cable USB que dice no necesitar, colgando de la barriga con el enchufe balanceándose; y la pegatina
del candado **abierto** de «privacidad garantizada». 175 de vida (el Router, 170).

**Cómo se mueve (M14b (h10a2)): es un nubarrón.** No da vueltas alrededor de la tostadora: se le pone
encima, 100 px al norte (al sur si al norte está la pared del fondo), meciéndose 70 px a los lados y
la mitad arriba y abajo. Va a la deriva (acelera como mucho 90 px/s²: se pasa y vuelve), a 64 px/s
(72 con el almacenamiento lleno), y flota por encima de los muebles: solo la paran las paredes. Así
la lluvia en columnas le cae siempre encima a quien está debajo.

- **Subiendo archivos** (toda la vida): **lluvia en columnas**: marca cinco calles de la sala, desde
  la pared del fondo hasta abajo (una encima de ti, las demás a 50 px como poco), y por cada una cae
  un chorro de gotas; un mueble en la calle te tapa. **Archivos** que revolotean en dos abanicos.
  **Sincronizando…**: se para y llena una barra (3,2 s); si se llena, suelta todo lo que guardaba en
  tres anillos de archivos y gotas. Si le haces 8 de daño mientras tanto, la barra se rompe: «Error
  de sincronización», y se queda 1,8 s aturdida con una X en cada ojo (la ventana para pegarle).
- **Almacenamiento lleno** (desde la mitad): «Su almacenamiento está lleno. Mejore su plan.» Se
  hincha y se pone gris, con carpetas clavadas. Suelta un **muro de cinco carpetas** (`carpeta-nube`,
  «Carpeta Sin Título (37)») atravesado a mitad de camino entre ella y tú: paran las balas de los
  dos lados y el paso hasta que las rompes a tiros (8 de vida; su propia lluvia no las gasta, así
  que también te sirven de techo) y se van solas a los 7 s. Seis calles de lluvia, abanicos más
  densos y la sincronización más corta (2,8 s, se rompe con 9).
- Causa de baja: «Sincronizado sin su consentimiento» o «Absorbido por la nube (sin opción de descarga)».

#### La Consola Edición Coleccionista (planta 3, hecha en M14 (j4))

«Ahora con un 3 % más de contenido. Desbloqueable.» Jefa de planta de la Juguetería, la otra que
puede salir en lugar del Muñeco de Moda (la semilla elige, más o menos a medias). Una consola de
sobremesa puesta de pie como una torre, de plástico negro brillante con el ribete dorado de la
edición coleccionista, sobre patas cortas, con la bandeja del disco cruzándole el frente (escupe
cartuchos por ella, que no tiene sentido, y lo sabe), mirada codiciosa de párpados caídos y un mando
con cable en la mano de delante. Chistes: la placa dorada numerada **000001** (de una tirada de cuatro
millones), la pegatina en estrella del **«+3 %»** y, en el costado oscuro, la trampilla del contenido
descargable con su candado. 165 de vida (el Muñeco, 220: sus cajas también se llevan disparos).

- **Edición Coleccionista** (toda la vida): dos abanicos de **cartuchos** (balas rojas con etiqueta
  blanca, el segundo girado: siempre queda hueco), el **cable del mando** (dos brazos de balas que
  barren por delante de ti) y las **cajas de botín**: lanza dos (nunca más de tres de sus cosas en
  pie) que caen hacia ti y se quedan brillando. Rota a tiros, una caja da «Común» (un Muñequito
  Repetido), «Poco común» (un Robot de Cuerda), «Cupones (no canjeables)» (un abanico lento de
  cupones falsos, que son balas) o, una vez de cada veinte, «Legendario» (tres cupones de verdad). Si
  nadie la rompe, a los 6,5 s tiembla y se abre sola, y entonces solo sale lo peor: dos Repetidos o un
  Robot. Lo que sale es de la Consola y cae con ella.
- **Actualización obligatoria (1 de 37)**: cada 8–11 s, entre dos ataques, se para en seco 2,2 s a
  actualizarse: los ojos cerrados, la bandeja convertida en una barra de progreso que no avanza.
  Recibe un 60 % más: la ventana para pegarle.
- **Pase de temporada** (desde la mitad): «Temporada nueva disponible. Su progreso no se conserva.»
  Se cuelga el pase al cuello, la tira de luz se pone de todos los colores y los ojos, dorados. Sus
  ataques cambian cada 8 s, por temporadas, y cada una se anuncia: **de botín** (más cajas y
  cartuchos), **competitiva** (el cable a dos bandas y ráfagas rápidas) y **remasterizada** (lo de
  siempre, más: anillos de cartuchos con el hueco que gira). La actualización sigue («Descargando
  contenido de temporada (2 de 37)»).

**Cómo se mueve (M14b (h10b1)): va con lag.** No está donde la ves andar. Su paseo (el de todos los
jefes, alrededor de la tostadora, a 1,5 veces su paso) lo hace un **fantasma** suyo, una silueta cian
transparente que parpadea y a ratos se «rompe» un par de píxeles de lado; ella se queda quieta y cada
0,55–0,95 s, entre ataques, **salta** a donde ha llegado el fantasma, con estática cian y roja en los
dos sitios y un pitido roto («Conexión inestable» la primera vez). Uno de cada cinco saltos es al
revés, **rubber-banding**: vuelve al sitio de donde venía, y el fantasma con ella («Reconectando...»).
Nunca salta encima de la tostadora. Mientras se actualiza no hay lag: todo quieto. Las balas le dan
donde está ella, no al fantasma: el fantasma solo dice adónde va a ir.
- Causa de baja: «Cartucho de edición limitada» o «Atropellado por contenido exclusivo».

#### La Fuente de Agua de Oficina (planta 4, hecha en M14 (j5))

«Hidratación corporativa. En vasos que no se pueden dejar en la mesa.» Jefa de planta de las Oficinas,
la otra que puede salir en lugar del Director (la semilla elige, más o menos a medias), en su misma
Sala de Juntas. Una torre beis y estrecha con la garrafa de diecinueve litros en la cabeza: el hueco del
vaso es la boca, la rejilla del goteo los dientes de abajo y los dos grifos, los colmillos. Mira de
reojo: lleva doce años en el pasillo y lo ha oído todo. Chistes: la nota amarilla que dice **NO**, el
grifo rojo que nunca ha dado agua caliente, el piloto del filtro, encendido desde 2011, el tubo con los
tres últimos vasos de cono y los mocasines. 122 de vida (el Director, 132).

**Cómo se mueve: a oleadas.** Lleva mucha agua encima y el agua manda: un empujón hacia delante (hasta
2,6 veces su paso) y la resaca, más corta, hacia atrás; cada 1,15 s, ladeándose con ella. Una de cada
tres oleadas se sale por el borde y deja un **charco** a sus pies.

**Los charcos resbalan** (todos, también los de las garrafas rotas de cualquier planta): andando cuesta
arrancar, girar y sobre todo pararse; rodar es la forma de salir. Los suyos se secan a los 7 s (encogen
antes de irse), y nunca hay más de seis.

- **Hidratación corporativa** (toda la vida): **borbotones**, dos anillos de agua que salen, se paran en
  el aire y **vuelven a caer** por donde vinieron (se esquivan dos veces); **vasos de cono** en dos
  abanicos que vuelan **en curva**, uno hacia cada lado; y **salpicones** en parábola, que revientan y
  mojan el suelo. Cada 9–12 s se para 2 s a limpiar el filtro («Filtro pendiente de cambio desde 2011»)
  y recibe un 50 % más: la ventana para pegarle.
- **Cambio de garrafa** (desde el 62 %): «Se ha terminado. Que la cambie el siguiente.» Se quita la
  garrafa y la **vacía rueda suelta** por la sala, rebotando y goteando lo que le quedaba (se puede
  romper: 13 de vida). Sin ella, la Fuente es más ligera (anda más deprisa) y recibe un 15 % más. Abre los
  **dos grifos** a la vez: un barrido azul por un lado y uno rojo por el otro, que se cruzan delante de ti.
- **Garrafa nueva, misma agua** (desde el 30 %): «Agua mineral natural del grifo.» La nueva viene verde y
  con un clip dentro. Tres borbotones seguidos, y de todo lo anterior.
- Causa de baja: «Hidratación corporativa, en la cara» o «Arrollado en una conversación de pasillo»; la
  garrafa, «Atropellado por un envase retornable».

#### La Política de Devoluciones (planta 5, hecha en M14 (j6))

«Devolución en 14 días. Hábiles. Del año que viene.» Jefa de planta de Atención al Cliente, la otra que
puede salir en lugar de la Centralita (la semilla elige, más o menos a medias), en su misma sala. Un
contrato del tamaño de un armario que cuelga de su propio rollo: el título hace de frente, los ojos miran
por encima de unas gafas de media luna, la boca es la línea de puntos donde se firma (con la X y una firma
que nadie recuerda haber hecho) y lo demás es letra pequeña. Chistes: el lacre de medalla, el cerco del café
de quien dejó de leer, el clip de la página 47 y, en las condiciones particulares, las notas adhesivas que
enmiendan lo pactado, el subrayador y el lacre roto. 144 de vida (la Centralita, 148).

**Cómo se mueve: se enrolla.** Entre ataque y ataque se recoge (0,34 s, con una línea de puntos rojos por
donde va a ir), rueda como un tubo a 4,6 veces su paso hasta otro sitio alrededor de la tostadora y se
despliega. Enrollada no ataca, atropella, y se le da donde está el rollo (bajo y ancho).

- **Condiciones generales** (toda la vida): **letra pequeña**, tres anillos de letras diminutas y lentas con
  huecos entre palabra y palabra; **asteriscos**, que se abren en abanico, se paran y van todos a donde dice
  su nota: el sitio donde estabas al lanzarlos, marcado en el suelo con un «*»; y **cláusulas**: franjas de
  contrato que se desenrollan por la sala, a lo largo o a lo ancho por turnos, una siempre bajo ti. Avisan 1 s
  y están en vigor 2,6 s: quien las pisa andando pierde medio corazón; rodando se cruzan, y las balas pasan
  por encima. Entre dos siempre queda sitio (62 px). Cada 10–13 s alguien la lee («Leyendo las condiciones...
  1 %»): se queda quieta, halagada, y recibe un 50 % más: la ventana para pegarle.
- **Condiciones particulares** (desde la mitad): «Hemos cambiado las condiciones. Si sigue vivo, las acepta.»
  Renglones de letras leídos a la cara, la letra pequeña en espiral, dos tandas de asteriscos con dos notas
  y una cláusula más.
- Causa de baja: «Letra pequeña, leída demasiado cerca», «Arrollado por un contrato» o, en una
  cláusula, «Cláusula sin leer, pisada».

## Mecánicas

### Control

- Movimiento en 8 direcciones (WASD o stick izquierdo), apuntar con el ratón o el stick derecho.
- Disparo (clic izquierdo o gatillo), recarga automática o manual.
- **Esquiva rodando** (espacio o botón): recorre unas 3 casillas, invulnerable las primeras
  0,4 s, enfriamiento corto. Es la mecánica central: el combate se diseña alrededor de ella.
- Objeto activo (Q o botón) y cambio de arma (rueda o botón).
- **Con mando** (M14d (c2)): los textos nombran los botones del mando mientras se juega con él (los de PlayStation,
  por su nombre) y las teclas en cuanto se toca el teclado o el ratón. El mando **vibra** con los temblores de cámara.
  La **ayuda de puntería** del stick derecho acaba de apuntar a quien está casi en línea (hasta 6° de lleno, hasta 16°
  a medias), nunca se da la vuelta, no atraviesa paredes ni delata a quien se hace pasar por otra cosa. Las dos se
  quitan en Opciones. Con el stick derecho suelto y sin disparar, la tostadora mira hacia donde anda. Tras un parte, el
  botón de recargar sigue y el de volver va a la portada.
- **Accesibilidad** (Opciones): quitar el temblor de cámara, **destellos suaves** (sin blancos
  sólidos ni parpadeos), **texto grande** (lo que se lee con calma a doble tamaño; el HUD no
  cambia) y **cambiar teclas** (cada acción del teclado a la tecla que se quiera; Esc y P son
  de la pausa). Los textos que nombran teclas dicen las elegidas.

### Estructura de una partida

- **Plantas** (pisos). Cada planta tiene unas 10–15 salas generadas por procedimiento: entrada,
  combate, tesoro, tienda, una sala secreta opcional y la sala del jefe.
- En las salas de combate las puertas se cierran hasta acabar con los enemigos (persianas
  metálicas con piloto rojo).
- Al vencer al jefe se sube a la siguiente planta. Primera versión: 1 planta. Objetivo a medio
  plazo: **5 plantas** (Electrodomésticos, Informática, Juguetería, Oficinas y Atención al
  Cliente) y un **piso final especial**, el Servicio Técnico, que solo se desbloquea cumpliendo
  unos requisitos (vencer a los 5 jefes, ganar con varios personajes, reunir la historia).
  Mucha variedad de enemigos, jefes, armas y objetos en cada planta.
- **Muerte permanente.** Al morir se pierde la partida. Se conservan los desbloqueos.
- **La partida se guarda** (M14d (c1)) a la entrada de cada planta: lo que lleva la tostadora y la semilla, así que la
  planta vuelve a ser la misma. «Retomar expediente» en la portada sigue desde ahí; lo hecho en la planta a medias se
  pierde. Hay una sola, se borra con la baja o con la victoria, y la siguiente la pisa al subir a la cinta del
  Mostrador. El reto del día no se guarda: es de una sentada.

### Economía

- **Cupones descuento** como moneda: caen de los enemigos y se gastan en la tienda.
- **Tickets** como llaves: abren cofres y puertas cerradas. Escasos (nota del humano del
  2026-10-30): la partida empieza con **1 ticket**; cada planta tiene 1 sala de combate que suelta
  otro al limpiarla, y la tienda vende uno. Las **Cajas Fuertes de Devoluciones** (los cofres)
  son más que los tickets y **nunca hay dos en la misma sala** (nota del humano del 2026-11-13):
  **1 en la sala del tesoro**, 1 en la secreta, **1 sala de combate que siempre deja otro** al
  limpiarla, y cada una de las demás tiene un 15 % de dejar otro (y, si no deja ni ticket ni
  cofre, un **15 %** de dejar un **corazón de recambio**: M9b 15, rebajado del 35 % en M14b (h4)
  porque la planta 1 daba para rellenar la vida vez y media). Muchas veces un cofre se queda cerrado. Se abre con el botón
  de interactuar (F) y un ticket: se lo traga y suelta un objeto pasivo (lo normal), un arma o un
  activo, y un cupón. Sin ticket, se queja («Sin ticket no hay devolución»).
- **Dos calidades de cofre.** La Caja Fuerte de Devoluciones normal (gris, la de siempre) solo
  da cosas corrientes: pasivos normales, activos o la Grapadora. La **Caja Fuerte Premium · Solo
  Clientes Oro** (granate y dorada, brilla de vez en cuando; un 15 % de los cofres) solo da cosas
  de calidad «buena»: la Plancha o un pasivo bueno (Garantía Extendida, Broca del Ocho,
  Resistencia de Recambio, Cable HDMI Dorado, Actualización Obligatoria, Ratón Gaming RGB, Copia
  de Seguridad). La calidad está en los datos (`quality: 'buena'`).
- **La Garantía Provisional** (M9b 12a, el escudo que pidió el humano): un corazón recortado de un
  resguardo de garantía, papel crema con un sello azul y la esquina doblada. Aguanta un corazón de
  daño antes que la vida («Cubierto. Esta vez.»; al gastarse, «Garantía agotada»); no se cura, se
  pueden llevar dos y **caduca al bajar de planta** (es provisional: 30 días, y en el vertedero
  nadie cuenta los días). Se dibuja tras los corazones, algo separada. Sale al limpiar una sala de
  combate que no da ticket ni cofre: un 10 % de las veces (antes que el corazón de recambio, que es
  el 35 %). Es lo más común de lo especial; los corazones con efecto de M9b (12b) son más raros.
- **Los corazones especiales** (M9b 12b, `src/data/hearts.ts`): también premio de salas limpias,
  más raros que la garantía y cuanto más potentes, más raros. Ninguno dura: caducan al bajar de
  planta, o antes.
  - **Corazón Modo Turbo** (5 %): rojo con una franja amarilla de carreras y una llamita detrás,
    como el botón turbo de un secador. Cura un corazón y, **hasta limpiar la siguiente sala de
    combate**, cada disparo hace un 30 % más (las balas salen anaranjadas y la tostadora suelta
    chispas). «Modo Turbo · hasta la próxima sala»; al acabar, «Fin del modo turbo». En el
    marcador, tras los corazones, con la franja parpadeando.
  - **Corazón de Sobretensión** (3 %): amarillo con un rayo negro, como el cartel de alta tensión.
    Un corazón prestado que paga antes que la garantía y la vida; cuando un golpe lo rompe,
    descarga un rayo a **todos los enemigos de la sala** (8 de daño: se lleva polillas, mandos y
    cargadores, deja a medias a un aspirador y a un jefe apenas le hace cosquillas). «Subida de
    tensión · daños no cubiertos». Uno como mucho.
- **Los objetos nunca están sueltos** por una sala: solo salen de cofres o de la tienda.
- **Los cupones vuelan solos** hasta la tostadora en cuanto la sala está limpia, desde cualquier
  rincón y por encima de los muebles (nota del humano del 2026-11-13, que corrige la del 5 de
  noviembre). **Todo lo demás del suelo se coge con el botón de interactuar** («F: Coger»: armas,
  objetos, activos, tickets y documentos); los corazones (de recambio, la garantía y los
  especiales) son lo único que se coge al pasar por encima. Los cupones son **escasos, como en el
  Isaac**: casi todos los enemigos sueltan 0–1, los jefes 3–6; una planta da unos 12.
- **La tienda** (Tienda del Personal): la atiende la **Caja de Autocobro**, una caja de
  autopago que se quedó sola después de que despidieran a las demás. Tres baldas: el siguiente
  objeto de la baraja de la planta (20 cupones; si no quedan pasivos, un activo por 15 o un arma
  por 24), un corazón de recambio (8) y un ticket (12). Se compra poniéndose delante y pulsando el botón de interactuar (F; «F: Comprar por 20» bajo la tostadora);
  sin cupones suficientes la pantalla se pone roja («Saldo insuficiente. Pruebe a tener más.») y
  con la vida llena no vende corazones («No le vendo nada que no necesite. Aún.»). Una planta
  entera da unos 12 cupones y un objeto cuesta 20 (activo 15, arma 24, corazón 8, ticket 12):
  muchas plantas no se compra nada, y comprar es elegir (M14b (h2)).
- **Pilas** como cargas del objeto activo.

### Armas y objetos

- Las armas tienen cargador, cadencia, dispersión, velocidad de bala, daño y retroceso. Todas
  son objetos cotidianos convertidos en arma.
- Objetos pasivos que modifican estadísticas o comportamiento de las balas.
- Cada arma gana claramente en algo y pierde en otra cosa (nota del humano; lo comprueba
  `tests/armas.test.ts` y lo mide `npm run armas`). Armas de la planta 1:

| Arma | Daño | Disparos/s | Cargador | Recarga | Alcance | Daño/s (con recargas) | Gana en | Pierde en |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Secador Mágnum 2200 W | 1,6 | 2,6 | 10 | 1,2 s | 350 | 3,2 | Alcance, puntería, golpe por bala | Daño por segundo |
| Grapadora Táctica | 0,8 | 11 | 33 | 2,2 s | 220 | 5,1 | Cadencia, cargador | Daño por bala, recarga larga |
| Plancha de Vapor Turbo | 1,6 × 5 | 1,3 | 4 | 1,7 s | 100 | 6,7 de cerca | Golpe por disparo (8) | Alcance, cargador, puntería |

Desde M9b (7) (nota del humano del 2026-10-30: «las armas hacen demasiado daño») todo el daño de
base es un quinto menor (2 → 1,6, 1 → 0,8). Como ya no se pintan números de daño, el daño no tiene
que ser entero, y los objetos lo suben en porcentaje (+25–30 %), nunca en puntos.

Objetos pasivos de la planta 1 (`src/data/items.ts`). Casi todos dan algo y quitan algo, y desde
M9b (7) suben menos: ninguno sube una estadística más de un 30 % (el cargador, un 50 %), lo vigila
`tests/equilibrio.test.ts`:

| Objeto | Descripción | Efecto |
| --- | --- | --- |
| Pila Casi Agotada | Dura lo que un contrato temporal. Después, nada. | Cadencia ×1,2, cargador ×0,7 |
| Manual en Chino | Nadie sabe por qué funciona. Tampoco el fabricante. | Las balas rebotan 2 veces y duran ×1,3 |
| Garantía Extendida | Cubre todo excepto lo que te pase. La letra pequeña no se puede leer: forma parte del servicio. | +1 corazón |
| Regleta Sin Tierra | Seis enchufes y un solo contrato de luz. Lo que salte después no está cubierto. | +1 bala por disparo, +6° de dispersión, cadencia ×0,6 |
| Tarjeta de Socio | Te sigue a todas partes. Como los correos de la tienda. | Las balas persiguen un momento; un poco más lentas |
| Etiqueta A+++ | Eficiencia energética certificada por el propio fabricante. | Velocidad ×1,1, voltereta ×0,85 |
| Alargador de Tres Metros | Llega a todas partes. Sobre todo a los tobillos. | Alcance ×1,25, balas ×1,1 más rápidas |
| Broca del Ocho | Para colgar un cuadro. Ya puestos, para todo lo demás. | Las balas atraviesan 1 enemigo; menos empuje |
| Cinta Americana | Lo arregla todo durante una semana. | Recarga ×0,75 |
| Resistencia de Recambio | Pieza no original. Calienta más de lo que pone en la caja. | Daño ×1,3, balas más gordas, cadencia ×0,85, más retroceso |
| Batería Hinchada | Rinde un 20 % más. Hasta que revienta. Eso no viene en la ficha técnica. | Daño ×1,25, −1 corazón (M9b) |

Objetos pasivos de la planta 2 (Informática, `level: 2`). Solo salen desde la planta 2: cada planta
reparte los suyos y los de las plantas de abajo (`itemsUpTo` en `src/data/items.ts`).

| Objeto | Descripción | Efecto |
| --- | --- | --- |
| Pendrive de 2 GB | Cabe todo lo que no necesitas. Copiarlo tarda una tarde. | Cargador ×1,4, recarga ×1,3 |
| Antivirus Gratuito | Te protege de todo menos de sí mismo. Gasta la mitad del procesador. | +1 corazón, velocidad ×0,9, voltereta ×1,3 más tarde |
| Contrato de Permanencia | Dieciocho meses de compromiso. El primero, gratis. Los otros diecisiete se cobran en salud. | Velocidad ×1,12, voltereta ×0,7, −1 corazón (M9b) |
| Cable HDMI Dorado | Mejora la imagen un 0 %. Lo pone en la caja, en letras doradas. | Balas ×1,15 más rápidas, dispersión ×0,6 (solo bueno) |
| Ventilador de Portátil | Suena como un avión y enfría como una vela. | Cadencia ×1,15, +5° de dispersión, alcance ×0,85 |
| Actualización Obligatoria | Reinicie para aplicar los cambios. Sí, ahora. | Daño ×1,25, recarga ×1,6, cargador ×0,8 |
| Ratón Gaming RGB | Dieciséis millones de colores y un clic que a veces cuenta doble. | 15 % de balas con daño ×2 («Doble clic» sobre el blanco) |
| Batería Externa | Carga cualquier cosa menos el móvil. Pesa como un ladrillo. | +1 pila por sala limpia, velocidad ×0,92 |
| Cookies de Terceros | Aceptaste todas. Ahora cada enemigo te deja un regalito, y a ellos tus datos. | El 50 % de las bajas (jefes aparte) suelta un cupón más |
| Modo Avión | Corta todas las conexiones. También las que vienen hacia ti. | La voltereta corta las balas enemigas que toca; voltereta ×1,25 más tarde |
| Copia de Seguridad | Restaura el sistema tal y como estaba el martes. Funciona una vez, como todo. | Una vez, en vez de la baja, vuelve con 1 corazón («Restaurando copia del martes»), limpia las balas y se gasta |

Los tres últimos no son solo cifras: un modificador puede llevar, además de `stats` y `bullets`,
golpes críticos (`bullets.crit`) y `perks` (pilas de más por sala, cupones de más por baja,
voltereta que corta balas y vuelta de la baja).

Objetos pasivos de la planta 3 (Juguetería, `level: 3`). Más raros que los de abajo: muchos
cambian cómo se juega, no solo las cifras. Ocho llegaron primero (M10 6a: Pilas No Incluidas,
Muelle de Juguete, Bote de Purpurina, Juguete del Menú Infantil y Caja de Cartón Vacía; 6b1:
Pegatina de Edición Limitada, Llave Allen Sobrante y Mando con Vibración, con la sinergia Unboxing;
la llave se usa antes que un ticket, porque solo vale en su planta). Los diez están ya en el juego
(6b2: Plastilina Mezclada y Mascota Virtual, con la sinergia Manualidades). Los pegotes de plastilina
se forman donde la bala choca con una pared o un obstáculo (no en los enemigos), dañan una sola vez
a cada enemigo que los toca y no empujan; con Manualidades duran 2,5 s y frenan a la mitad 1,5 s. La
Mascota Virtual no da +1 de daño por nivel sino ×1,1 (hasta ×1,3): un +1 fijo era casi doblar el
daño del Ventilador y, tras moderar los objetos en M9b, un 30 % sostenido ya pide jugar sin un rasguño;
la sala que se limpia tras un golpe no la alimenta;
el Juguete del Menú Infantil sube la velocidad ×1,15 y la cadencia ×1,12 (no ×1,2 y ×1,15: en M9b
los objetos se moderaron), y la voltereta larga del muelle es la velocidad de la voltereta
(misma duración y mismos fotogramas invulnerables, más recorrido).

| Objeto | Descripción | Efecto |
| --- | --- | --- |
| Pilas No Incluidas | Funciona de maravilla. Con otras pilas. | Tras cada recarga, cadencia ×1,4 durante 3 s; el resto del tiempo, ×0,9 |
| Pegatina de Edición Limitada | Solo se han fabricado diez millones. | La última bala de cada cargador hace el triple de daño |
| Plastilina Mezclada | Era de cuatro colores. Ahora es de uno, y no tiene nombre. | Las balas que chocan con algo se quedan pegadas 1,5 s y dañan a quien pase; balas ×0,85 más lentas |
| Muelle de Juguete | Salta. No se sabe hacia dónde. | Voltereta ×1,3 más larga y +1 rebote, +4° de dispersión |
| Llave Allen Sobrante | Siempre sobra una pieza. Esta es la tuya. | Una vez por planta, un cofre se abre sin ticket |
| Mando con Vibración | Para notar cada golpe en la muñeca. | Al recibir daño, suelta un anillo de 10 balas |
| Caja de Cartón Vacía | El niño jugó con la caja. El juguete sigue sin abrir. | Un 20 % de los golpes no hacen daño («Era solo la caja») (solo bueno) |
| Bote de Purpurina | Se queda para siempre. En todo. | Los enemigos tocados van ×0,8 más lentos 2 s; balas un poco más pequeñas |
| Juguete del Menú Infantil | Venía con la comida. Duró menos que la comida. | Velocidad ×1,2 y cadencia ×1,15, −1 corazón |
| Mascota Virtual | Había que darle de comer cada cinco minutos. | Cada sala limpia sin recibir daño, daño ×1,1 más (hasta ×1,3); un golpe lo pone a cero (solo bueno) |

Dos sinergias nuevas: **Unboxing** (Caja de Cartón Vacía + Pegatina de Edición Limitada: «Abrirlo
le quita la mitad del valor. Grabarlo se lo devuelve.»; la bala de la pegatina atraviesa a todos) y
**Manualidades** (Plastilina + Bote de Purpurina: «Nadie sabe qué es, pero la nevera de casa lo va a lucir
igual.»; los charcos de plastilina también frenan).

La Juguetería se ve a la primera: suelo de goma EVA de puzle (losetas de colores primarios
desvaídos, alguna que falta y deja ver el hormigón), una carretera de alfombra de juguete en los
pasillos, estanterías altas de cajas con ventana de plástico y precios tachados una y otra vez,
papel pintado de nubes despegándose en la pared de atrás, y obstáculos propios: casitas de muñecas
cerradas por reformas, cajas de pelotas, caballitos de balancín quietos y montones de peluches
desteñidos. Persianas con una tira de luces de feria fundidas.

Objetos pasivos de la planta 4 (Oficinas, `level: 4`). Como los de la Juguetería, la mitad cambian
cómo se juega; aquí el tema es el trabajo: rachas, plazos, castigos y premios que no compensan.
Ninguno sube una estadística más de un 30 % (la regla de M9b, que vigila `tests/equilibrio.test.ts`).

| Objeto | Descripción | Efecto |
| --- | --- | --- |
| Taza de Mejor Empleado | Te la dieron el año que no hubo subida. | Daño ×1,2 mientras la vida esté llena; al primer golpe, «Empleado del mes: otro» |
| Pósit de Urgente | Pone «Urgente». Nadie recuerda de qué. | Tras cada voltereta, la siguiente bala hace el doble de daño |
| Silla con Ruedas | Ergonómica para otra espalda. | Velocidad ×1,15, pero resbala: agarra el suelo un 30 % (tarda en frenar y en girar; la voltereta, igual) |
| Corbata de Lunes | Aprieta lo justo para recordar quién manda. | Daño ×1,2, velocidad ×0,92 |
| Café de Máquina | Sabe a vaso. Pero despierta. | Cadencia ×1,15, recarga ×0,85, +5° de dispersión (tiembla el pulso) |
| Tarjeta de Fichar | Apunta cuándo entras. Cuándo sales, no tanto. | Las salas limpiadas en menos de 25 s sueltan un cupón más |
| Responder a Todos | Una pregunta. Cuarenta respuestas. Ninguna tuya. | Un 25 % de las balas que aciertan se parten en dos balas pequeñas hacia otros enemigos |
| Contrato en Prácticas | Seis meses de prueba. Renovables hasta la jubilación. | Daño, cadencia y velocidad ×1,1; al bajar de planta, se acaba y desaparece del inventario |
| Acreditación de Visitante | Abre todas las puertas menos la que buscas. | La tienda cobra un 25 % menos (solo bueno) |
| Bola Antiestrés | Llevas tres. Ninguna ha funcionado. | Tras un golpe, la invulnerabilidad dura el doble; cadencia ×0,9 |

Dos sinergias nuevas: **Pausa del Café** (Café de Máquina + Taza de Mejor Empleado: «Diez
minutos. Se descuentan de la nómina.»; limpiar una sala con la vida llena da una pila más; el
nombre perdió el «para» porque las sinergias se llaman con tres palabras como mucho) y
**Cadena de Correos** (Responder a Todos + Pósit de Urgente: «Urgente, importante y para todos. Sin
leer.»; la bala doble del pósit siempre se parte, y sus trozos también hacen el doble).
El Pósit carga con cada voltereta y la gasta el siguiente disparo (todas sus balas, si es de
varias), que sale en amarillo y rojo. Responder a Todos parte la bala en dos trozos de la mitad de
daño, uno hacia cada uno de los dos enemigos más cercanos (los dos al mismo si solo queda otro);
sin nadie más en la sala no se parte, y los trozos no se vuelven a partir.
Indirectas (en `src/data/complements.ts`, medidas): la Bola Antiestrés con la Batería Hinchada
(tapa: con un corazón menos, una lluvia de golpes tarda más en tumbar a la pareja que a la
tostadora sin nada). La Silla con Ruedas con la Etiqueta A+++ se descartó: sus velocidades solo se
multiplican, como las de dos objetos de velocidad cualesquiera, y con el bot la pareja salía peor
que la etiqueta sola.

Las Oficinas se ven a la primera (M10 planta 4 (1), detalle en `docs/ESTILO_ARTE.md`): moqueta gris en losetas, con manchas de café y las
rodadas de las sillas; pasillos de moqueta más oscura entre cubículos; pared de atrás de pladur
con vinilos de valores («Pasión», «Resiliencia», «Familia») medio despegados y un fluorescente
que parpadea; mamparas de cubículo como paredes; obstáculos propios: archivadores metálicos con un
cajón que no cierra, termos de café (los que explotan), ficus de plástico con polvo y mesas de
oficina que se vuelcan. Persianas con un cartel colgado:
«Reunión en curso». Sus salas especiales: la **Recepción (Firme Aquí, y Aquí, y Aquí)**, la
entrada; la **Sala de Material (Pida Cita Previa)**, el tesoro; el **Economato de Empresa
(Descuento en Nómina)**, la tienda, que sigue atendiendo la Caja de Autocobro; el **Archivo
**Papeles para Destruir (Confidencial)**, la secreta (el Archivo Muerto ya es el cartel de la secreta
del almacén), con un acta de reunión para el archivador (la planta 4 compra a peso lo que
la última planta «reacondiciona», y lo apunta como activo); y la **Sala de Juntas (Aforo: Uno)**,
la del jefe.

Objetos pasivos de la planta 5 (Atención al Cliente, `level: 5`, M11 6a–6b). El tema es la
espera: turnos, menús, encuestas y promesas de que le llamarán. Como en las Oficinas, la mitad
cambian cómo se juega y ninguno sube una estadística más de un 30 %.

| Objeto | Descripción | Efecto |
| --- | --- | --- |
| Número de Turno | Van por el 12. Tú tienes el 87. | Daño ×0,9 al entrar en una sala; +5 % cada 5 s que sigas en ella (hasta ×1,25) |
| Contestador Automático | Deje su mensaje después de la señal. Nadie lo escuchará. | Cada 4 s, el siguiente disparo se repite solo 0,5 s después (eco más flojo, ×0,6) |
| Cable de Teléfono Rizado | Se enreda solo. Nunca se desenreda. | Las balas avanzan en tirabuzón (ondulan 5 px a cada lado de su línea, tres veces por segundo) y hacen ×1,15 de daño; alcance ×0,9 |
| Llamada Grabada | Esta llamada podrá ser grabada con fines de calidad. | El enemigo que te hiere queda marcado 6 s y recibe ×1,5 de daño (solo bueno) |
| Hoja de Reclamaciones | Por triplicado. La copia rosa no la lee nadie. | Tras recibir un golpe, las tres balas siguientes persiguen al que te ha dado |
| Formulario en Línea | Todos los campos son obligatorios. Otra vez. | Cargador ×1,4, recarga ×1,25 más lenta |
| Tecla Almohadilla | Para volver al menú principal, pulse almohadilla. | El objeto activo se carga ×1,5 más deprisa (pila y media por sala; la media pila espera a la siguiente) |
| Valoración de Cinco Estrellas | Obligatoria para cobrar. | Cada sala limpia sin daño da una estrella; con cinco, +1 corazón y vuelta a cero; un golpe borra las estrellas (solo bueno) |
| Tiempo de Espera Estimado | Menos de un minuto. Desde hace una hora. | Espera entre volteretas ×0,75, velocidad ×0,95 |
| Código Promocional Caducado | Válido hasta ayer, como todos. | Los enemigos sueltan un cupón más una de cada cuatro veces; 3 de cada 10 cofres de premio (los de las salas de combate) han caducado y no salen («Promoción caducada») |

Sinergias de la planta 5 (M11 6b2, medidas): **Ticket de Incidencia** (Hoja de Reclamaciones +
Llamada Grabada: «Su caso ha sido escalado. Muy arriba. Sin respuesta.»; las balas que persiguen
al grabado le hacen la marca otra vez, ×1,5 sobre el ×1,5, y cada una le renueva los 6 s de la
marca: el caso no se cierra nunca) y **Buzón Lleno** (Contestador Automático + Cable de Teléfono
Rizado: «No se pueden dejar más mensajes. Se dejan igual.»; el eco ya ondulaba con el cable, y con
la sinergia atraviesa a un enemigo y se graba cada 3 s en vez de cada 4).
La Hoja de Reclamaciones apunta a quien te ha herido (cuerpo a cuerpo o con sus balas): los tres
disparos siguientes, con todas sus balas, giran hacia él (540° por segundo, desde cualquier
distancia) y salen rosas con un rastro de papel; si cae antes, vuelan rectos. La Valoración de
Cinco Estrellas cuenta las salas de combate limpias sin un golpe; la quinta da un corazón de vida
máxima, lleno (si ya no caben más, cura uno), y vuelta a empezar.
Indirecta: el diseño proponía el Número de Turno con el Formulario en Línea, pero medido es solo el
producto de los dos (daño hecho disparando 35 s seguidos con el Secador: turno ×1,050, formulario
×1,000, la pareja ×1,046): los dos multiplican los mismos disparos y ninguno alimenta al otro.
Descartada. En su lugar, el **Formulario en Línea con la Cinta Americana** (tapa: la cinta devuelve
la recarga que el formulario alarga y se queda el cargador grande).

Armas de la planta 5 (M11 6c), las dos primeras desde la planta 1; como las otras, cada una gana
claramente en algo y pierde en otra cosa (`tests/armas.test.ts`, `npm run armas`):

| Arma | Idea | Gana en | Pierde en |
| --- | --- | --- | --- |
| Etiquetadora de Precios | Dispara etiquetas adhesivas a ráfagas; se quedan pegadas al enemigo y la tercera etiqueta en el mismo, «Rebajado», hace una explosión pequeña de daño | Cadencia, daño acumulado contra uno | Daño por bala suelta, cargador corto, contra muchos |
| Megáfono de Reclamaciones | Un arco de ondas de sonido a corta distancia que atraviesa a todos y los empuja hacia atrás | Atravesar, empujar, controlar | Alcance, daño por golpe, cadencia baja |

El **Megáfono** está en el juego (M11 6c2): 0,7 × 7 ondas, 1,25 disparos/s, cargador 6, recarga
1,5 s, alcance 105 (el de la plancha, la mitad que la grapadora), empuje 140 por onda y
`pierce: 99` (atraviesa a todos; es la única arma que lo trae de serie, y los objetos le suman el
suyo). Daño/s con recargas 4,7. Medido con `npm run armas` (bot solo con el arma, salas de la
planta 1 y la Nevera): limpia el 78 % de las salas (secador 92, plancha 90: con el bot, que
pelea de lejos, lo corto pesa) y gana a la jefa el 85 % en 66 s con 3,3 heridas (secador 60 %,
grapadora 70, plancha 90). Las armas llevan ya `level` como los objetos: la planta *n* reparte
las suyas y las de abajo (`weaponsUpTo`), así que el Megáfono solo sale en Atención al Cliente
(y en la Sala de Pruebas, que enseña todas en su tercer pedestal).

La **Etiquetadora** está en el juego (M11 6c1): ráfagas de tres etiquetas (8 disparos/s dentro
de la ráfaga y 0,32 s de pausa después; soltar el gatillo a media ráfaga también espera la pausa,
para que pulsar no salga más rápido que mantener), 0,85 por etiqueta (la mitad que el secador),
cargador 9 (tres ráfagas, el que menos dura: 2,1 s), recarga 1,3 s, alcance 225. Cada etiqueta
que hiere se queda pegada (se ve en el cuerpo del enemigo, y en los maniquíes); **la tercera
seguida en el mismo, «Rebajado», estalla**: 3,5 veces el daño de la etiqueta (3 de serie) a todo
lo que haya a 26 px, él incluido, y las etiquetas se van. Sin otra en 3 s, se despegan (parpadean
antes). El estallido sale del daño de la bala, así que los objetos de daño lo suben también.
Contra muchos pierde: las etiquetas repartidas no se suman. Daño/s con recargas, contra uno,
4,9. La cadencia del diseño se queda en la grapadora (11/s): la Etiquetadora gana en lo que
acumula contra uno (en `tests/armas.test.ts`, «estallido de etiquetas»).

Armas de M14 (v1), para que de la planta 1 a la 4 haya más que encontrar. Cada una tiene una regla que
no tiene ninguna otra, y contra un enemigo solo todas hacen parecido (3,3 de daño/s con recargas, un
poco más que el Secador): se eligen por cómo se juega con ellas, no por el número.

| Arma | Planta | Su regla | Gana en | Pierde en |
| --- | --- | --- | --- | --- |
| Palomitera de Fiesta | 1 | El grano revienta donde acaba (enemigo, pared o final del alcance) en seis palomitas con un 35 % de su daño. Perdonan al que golpeó el grano | Grupos, y lo que se esconde detrás de algo | Uno solo: las palomitas no le tocan |
| Videoclub a Domicilio | 2 | El disco atraviesa a todos, da la vuelta y vuelve a la mano por encima de muebles y paredes, hiriendo otra vez. Al cogerlo vuelve al cargador y corta la recarga | Filas de enemigos; si juegas cerca, casi no recargas | Cargador (tres discos) y daño por golpe |
| Ladrón de Cinco Tomas | 2 | La corriente salta del que golpea a los dos más cercanos (80 px), cada salto con un 60 % del anterior | Enemigos juntos | Empuje (ninguno); uno solo |
| Máquina de Chicles | 3 | Rebota tres veces y cada rebote suma un 35 % del daño (hasta ×2,05) | Esquinas, coberturas, tiros a la banda | Tiro directo: es el Secador |
| Cafetera de 19 Bares | 4 | Se mantiene pulsado (0,75 s) y se suelta. Con prisas sale un cuarto del daño; a tope atraviesa a dos. Si no sueltas, a los 0,6 s cede la válvula y dispara sola | Daño de una sola bala (5,8) | Cadencia y cargador (5); obliga a pensar mientras te disparan |

Cinco objetos llevan esas mismas reglas, en pequeño, a cualquier arma (M14 (v5a), uno por planta). Con el
arma de la que salen se suman sin cartel de sinergia (Palomitas con la Palomitera, nueve palomitas;
Enganche con el Ladrón, tres saltos):

| Objeto | Planta | Da | Quita |
| --- | --- | --- | --- |
| Palomitas de Microondas | 1 | Cada bala acaba en tres palomitas (30 % de su daño) | Daño −8 %, alcance −10 % |
| Enganche a la Farola | 2 | La corriente salta a uno más (65 px, la mitad del daño) | Cadencia −8 % |
| Canica Perdida | 3 | Un rebote, y cada rebote pega un 30 % más (hasta dos). Pareja con el Manual en Chino | Balas un 8 % más lentas |
| Modo Reposo | 4 | Tras 1,4 s sin disparar (recargar cuenta), el siguiente disparo hace ×1,8, y avisa | Cadencia −7 % |
| Devolución Gratuita | 5 (buena) | Todas las balas atraviesan y vuelven. La munición gastada no vuelve: eso es solo del Videoclub | Daño −35 %, alcance −20 % |

Y tres que juegan con lo que los demás no tocan: la voltereta, el golpe y el monedero (M14 (v5b)):

| Objeto | Planta | Da | Quita |
| --- | --- | --- | --- |
| Caja de Chinchetas | 2 | Cada voltereta deja cuatro chinchetas en el suelo, 5 s; pinchan una vez (1,5) a quien las pisa | Recarga un 12 % más lenta |
| Airbag de Segunda Mano | 3 | Al recibir un golpe, aparta a los enemigos a menos de 100 px, los frena a la mitad 2,5 s y borra las balas del corro | Velocidad −5 % |
| Monedero Electrónico | 4 | Cada cupón que lleves, daño +1 % (hasta +25 %): gastar o pegar | Cada golpe cobra dos cupones de comisión |

Y los cinco últimos, uno por planta, que son cacharros que la acompañan (M14 (v6), `src/sim/gadgets.ts`):

| Objeto | Planta | Da | Quita |
| --- | --- | --- | --- |
| Piloto de Avería | 1 | Cada corazón que te falte, daño +12 % (hasta +36 %). Parpadea sobre la cabeza | Con la vida llena, daño −5 % |
| Patas Antideslizantes | 2 | Tras 0,4 s sin moverte, cadencia +35 % hasta que andes o ruedes | Velocidad −6 % |
| Bombona de Camping | 3 | Quien cae explota 0,18 s después: 2,5 de daño a los enemigos a menos de 46 px, en cadena. A ti no te hace nada | Volteretas un 15 % más espaciadas |
| Dron de Reparto | 4 | Vuela contigo y cada 1,5 s suelta un paquete (1 de daño) al enemigo más cercano que tengas a la vista | Daño −8 % |
| Satélite Fuera de Servicio | 5 | Da vueltas a tu alrededor; la bala enemiga que toca se queda ahí, y descansa 1,5 s | Velocidad −5 % |

Lo que sueltan la bombona y el dron no son disparos: solo los cambia lo que multiplica tu daño. Pareja nueva:
el Piloto con la Copia de Seguridad, que te devuelve con un solo corazón.

Reglas con los objetos: lo que da más balas por disparo no regala discos (vuelve una por cada una
gastada); los discos no se quedan pegados con la Plastilina; los trozos de Responder a Todos no
revientan, ni saltan, ni vuelven; más cadencia llena antes la presión; el corro del Mando con Vibración
sale con café sin presión. Medido con `npm run armas` (bot solo con el arma, 120 salas de la planta 1 y
20 Neveras; el Secador, 16,1 s por sala y 80 % a la jefa): palomitera 13,6 s y 100 %, videoclub 13 s y 100 %,
ladrón 13,7 s y 85 %, chicles 15,1 s y 95 %, cafetera 12,5 s y 90 %.

Armas de M14 (v2), una más por planta. Misma idea: una regla que no tiene ninguna otra y, contra uno solo,
más o menos lo mismo que las demás.

| Arma | Planta | Su regla | Gana en | Pierde en |
| --- | --- | --- | --- | --- |
| Molinillo a Pilas | 1 | Arranca a un cuarto de su cadencia y en 1 s sin soltar llega a 13 granos/s; al soltar o recargar se para | No soltar el gatillo; cargador de 42 | El primer segundo, el daño por grano y la recarga más larga |
| Imanes de Nevera | 2 | El golpeado atrae a los que tenga a 110 px (a los jefes no) | Juntar a todos para lo que venga después | Empuje (ninguno); uno solo |
| Extintor Caducado | 3 | Cada nube de polvo apaga dos balas enemigas y sigue | Escudo | Alcance y puntería |
| Táper Olvidado | 4 | Vuela por encima de todo hasta donde apuntas, salpica (20 px) y deja una nube que hiere 2,4 s | Detrás de muebles y en los pasos estrechos | Tarda en caer; cuatro tiros |
| Datáfono sin Contacto | 5 | Cada golpe se cobra en el acto y en cuatro plazos del 30 %, uno cada medio segundo; los planes se suman | Pegar y esconderse | Daño inmediato |

Detalles: el Táper no atraviesa ni rebota (va por el aire), pero frena, pega etiquetas, cobra, revienta
en palomitas y deja saltar la corriente si un objeto lo dice (con la Devolución Gratuita no vuelve: lo que cae, cae), y balas más grandes son una nube más grande; su nube es la misma pieza que el vapor de la Plancha (`World.steam`).
A quien no se puede herir (un jefe rugiendo) no se le cobra: queda a deber.

Armas de M14 (v3), una para cada una de las cuatro primeras plantas y un premio.

| Arma | Planta | Su regla | Gana en | Pierde en |
| --- | --- | --- | --- | --- |
| Tendedero Extensible | 1 | Dos pinzas que se abren con una cuerda en medio: la cuerda hiere una vez a todos los que barre | Filas y grupos | Salas con muebles: la pinza que se para tira la cuerda |
| Lector de Códigos | 2 | Cada golpe seguido al mismo hace un 15 % más, hasta +150 %; con otro, o 1,4 s sin acertar, vuelve a empezar | Los que aguantan: jefes | Grupos, y cada recarga |
| Dardos de Ventosa | 3 | Se quedan 8 s en el suelo; pisarlos los devuelve al cargador o, recargando, ahorra su parte | Quien va a por ellos no recarga | Seis dardos y una recarga larga |
| Tubo Neumático | 4 | El daño crece con lo volado, de ×1 a ×2,8 a los 260 px | La otra punta de la sala | Cuerpo a cuerpo |
| Tragaperras de Bar | premio | Cada tirada paga: 46 % una moneda, 30 % tres, 17 % una gorda que atraviesa a tres, 7 % catorce en corro | La suerte | No saber qué viene |

Detalles: mientras hay cuerda, las pinzas pasan de largo (hiere la cuerda); suelta, la que queda es una bala corriente. Con
una bala más por disparo hay dos cuerdas, que no pegan dos veces al mismo. La boca de la Destructora y el escudo del
Asistente rompen la cuerda. Con la Devolución Gratuita los dardos vuelven a la mano. La Tragaperras es el premio de «Don
de gentes» (ayudar a tres visitas distintas). La repetición del Contestador nunca lleva premio: siempre una moneda.
Medido con `npm run armas` (60 salas y 20 Neveras; el Secador, 17,2 s y 80 %): tendedero 15,9 s y 90 %, lector 16,3 s y 95 %,
dardos 13,7 s y 95 %, tubo 15,4 s y 100 %, tragaperras 13,2 s y 95 %.

Armas de M14 (v4), una por planta: con ellas son treinta. Las cuatro primeras no disparan balas que vuelan y dan.

| Arma | Planta | Su regla | Gana en | Pierde en |
| --- | --- | --- | --- | --- |
| Raqueta Matamoscas | 1 | No dispara: golpea en arco (130°, 50 px) a todos, y las balas que pilla vuelven adonde apuntas | Daño por segundo y devolver balas | El alcance más corto de todos: hay que estar ahí |
| Despertador con Repetición | 2 | Los despertadores se quedan en quien golpean, o en el suelo; al recargar suenan y estallan todos, uno detrás de otro | Un estallido grande cuando conviene | La espera: hasta entonces casi no hace daño |
| Yoyó de Campeonato | 3 | Sin soltar el gatillo, se queda fuera y va adonde apuntas, golpeando a quien toca; el hilo se gasta mientras está fuera | Guiarlo, también tras las esquinas | Alcance (139 px) y empuje |
| Puntero Láser de Reunión | 4 | Un rayo: llega en el acto y rebota una vez en la pared | No hay que adelantarse a nadie | Daño por golpe y empuje |
| Teléfono de Góndola | 5 | A quien un golpe dejaría con menos del 30 % de vida, le cuelga: cae. A un jefe por debajo de eso, ×1,5 | Rematar | Todo lo que viene antes |

Detalles: todas llevan lo que añadan los objetos. Más balas por disparo son un golpe de raqueta más ancho o varios yoyós en
abanico; balas más grandes, una raqueta y un estallido mayores. Un despertador se queda en el suelo si cae quien lo llevaba, y
a los 12 s suena solo. Lo que hace más fuerte un tiro suelto (voltereta, reposo, crítico) le vale al yoyó solo para el primer
golpe. El rayo con la Tarjeta de Socio se tuerce como mucho 14° hacia quien busca. La boca de la Destructora
y el escudo del Asistente paran también la raqueta y el yoyó.
Medido con `npm run armas -- --solo …` (60 salas y 20 Neveras; el Secador, 17,2 s y 80 %): raqueta 19,2 s y 95 %, despertador
12,8 s y 95 %, yoyó 15,3 s y 75 %, puntero 14,7 s y 80 %, teléfono 15,5 s y 80 %.

Atención al Cliente se ve a la primera (M11 (1)): linóleo azul institucional con una línea
amarilla pintada en el suelo («Siga la línea») que no lleva a ninguna parte, colas de postes con
cinta, filas de sillas de espera atornilladas al suelo como obstáculos, mostradores de ventanilla
con mampara de metacrilato con agujeros, una pantalla de turnos que siempre dice el mismo número,
el buzón rojo de reclamaciones lleno a reventar y el cubo de fregar con su cartel de «suelo mojado»
(los dispensadores de agua y las plantas de plástico se quedaron fuera: ya eran la fuente de
Informática y el ficus de las Oficinas; los postes con cinta, también, para no confundirlos con el
enemigo Postes de Cola). Pared de atrás con el cartel «Su
satisfacción es nuestra prioridad» con una estrella de cinco, y relojes que marcan horas
distintas. Persianas con «Ventanilla cerrada. Diríjase a la ventanilla de al lado». Sus salas
especiales: **Coja Número (Espere a Ser Llamado)**, la entrada; **Objetos Perdidos (No Se
Devuelven)**, el tesoro; **Repuestos Originales (A Precio de Original)**, la tienda, con la Caja
de Autocobro; **Grabaciones con Fines de Calidad**, la secreta, con un documento para el
archivador (el registro de llamadas: todas las del edificio acaban en el mismo número, el del
Servicio Técnico); y **la Centralita (Todos Nuestros Operadores Están Ocupados)**, la de la jefa.

Objetos activos (tecla Q o botón B del mando). Se lleva uno; al coger otro, el viejo se queda en
el suelo con sus pilas. Cada sala de combate limpia mete una pila; se usa cuando está lleno:

| Objeto | Descripción | Pilas | Efecto |
| --- | --- | --- | --- |
| Encuesta de Satisfacción | Su opinión es muy importante para nosotros. Por eso nadie la lee. | 2 | Borra todas las balas enemigas |
| Música de Espera | Todos nuestros enemigos están ocupados. Su ataque será atendido en breve. | 3 | Enemigos, balas y ataques en espera 3,5 s (siguen recibiendo daño) |
| Pegamento Exprés | Pega cualquier cosa a cualquier cosa. Sobre todo los dedos. Un solo tubo: después se seca. | — | Devuelve un corazón y se acaba: **un solo uso** (M9b 7; antes se recargaba en dos salas). Con la vida llena no se gasta |
| Devuélvase al Remitente | Destinatario desconocido, ausente o harto. Marque la casilla que corresponda. | 3 | Las balas enemigas a menos de 130 px se vuelven sobres y van a quien las disparó (o al más cercano), a 1,2 de daño cada una (M14 (v5b)). Sin balas cerca no se gasta |
| Cambio sin Ticket | Por otro artículo de igual valor. El valor lo decidimos nosotros. | 4 | Cambia cada arma, objeto o activo que haya en la sala (también en la tienda, al mismo precio) por otro de su clase y calidad; lo que se va, al fondo de la baraja (M14 (v5b)). Sin nada que cambiar no se gasta |
| Vendo por No Usar | Como nuevo. Solo se ha sacado para la foto. Sigue disponible. | 2 | Vende las armas, objetos y activos que haya en el suelo de la sala (nunca los de la tienda): 5 cupones un objeto, 4 un activo, 6 un arma, y 4 más si es de los buenos. Lo vendido, al fondo de la baraja (M14 (v6)). Nunca paga el ticket del cofre |

La sala del tesoro tiene tres pedestales (un arma, un objeto pasivo y uno activo) y la secreta
uno (lo siguiente que quede). Los cofres sacan de las mismas barajas, así que una planta no
repite objeto.
- **Sinergias:** ciertas combinaciones activan un efecto extra y un texto especial, en
  `src/data/synergies.ts`. Las que piden un arma solo cambian esa arma, y cuentan mientras esté
  en el arsenal (no hace falta llevarla en la mano). Al activarse sale «Sinergia corporativa:», su nombre y
  su frase en un recuadro bajo la descripción del objeto.

| Sinergia | Piezas | Frase | Efecto |
| --- | --- | --- | --- |
| Sobrecarga | Pila Casi Agotada + Secador | El secador sopla como nunca hasta que salta el diferencial. | Secador: cadencia ×1,15, balas +1 de radio, recarga ×1,4 |
| Papeleo Exprés | Cinta Americana + Grapadora | Grapa, cinta y archivado. Así se cierran los expedientes sin leerlos. | Grapadora: cargador ×1,5, recarga ×0,8 |
| Bricolaje Avanzado | Manual en Chino + Broca del Ocho | Nadie ha leído las instrucciones, así que las balas improvisan. | +1 rebote y +1 enemigo atravesado |
| Instalación Casera | Regleta Sin Tierra + Alargador | Todo enchufado a todo. El seguro del hogar ha dejado de coger el teléfono. | +1 bala por disparo, 3° menos de dispersión |
| Cliente Preferente | Tarjeta de Socio + Etiqueta A+++ | Puntos dobles en cada disparo. Caducan mañana. | Persecución más fuerte: gira 400°/s durante 1 s, desde 150 px |
| Setup Gamer | Ratón Gaming RGB + Ventilador de Portátil | Luces, ruido y el ventilador al máximo. Los fotogramas no suben, pero se nota. | +10 % de críticos (25 % en total) |
| Conflicto de Software | Antivirus Gratuito + Actualización Obligatoria | El antivirus bloquea la actualización. Por una vez, se agradece. | Recarga ×0,625: anula la recarga lenta de la actualización y deja su daño |

- **Sinergias indirectas** (M9b (14), nota del 2026-10-30): parejas que funcionan mucho mejor
  juntas que separadas sin activar nada: ni nombre en pantalla ni modificador extra. Están en
  `src/data/complements.ts`, cada una medida en `tests/complementos.test.ts` y con el bot en
  `npm run objetos -- --parejas`. Son de dos clases: **tapa** (un objeto devuelve casi todo lo
  que el otro quita, y queda lo bueno de los dos) y **multiplica** (uno hace más grande lo bueno
  del otro). Para que la Tarjeta tenga con quién multiplicar hay una regla general: una bala que
  persigue vuelve a perseguir (otros 0,7 s) cada vez que rebota o atraviesa a un enemigo.

| Pareja | Clase | Por qué |
| --- | --- | --- |
| Tarjeta de Socio + Manual en Chino | multiplica | Cada rebote, la bala vuelve a buscar enemigo |
| Tarjeta de Socio + Broca del Ocho | multiplica | Atraviesa a uno y ya va a por el siguiente |
| Pila Casi Agotada + Cinta Americana | multiplica | La pila vacía el cargador antes; con la cinta, recargar más a menudo casi no cuesta |
| Pila Casi Agotada + Pendrive de 2 GB | tapa | El pendrive devuelve el cargador que la pila recorta |
| Actualización Obligatoria + Cinta Americana | tapa | La cinta anula la recarga lenta de la actualización |
| Resistencia de Recambio + Pila Casi Agotada | tapa | La pila devuelve la cadencia que la resistencia quita |
| Ventilador de Portátil + Cable HDMI Dorado | tapa | El cable cierra la dispersión que abre el ventilador |
| Batería Hinchada + Garantía Extendida | tapa | La garantía devuelve el corazón que la batería quita |
| Batería Externa + Etiqueta A+++ | tapa | La etiqueta devuelve el paso que la batería quita |
| Modo Avión + Etiqueta A+++ | tapa | La etiqueta devuelve casi toda la voltereta que el avión alarga |

No se anuncian: descubrirlas es parte del juego. Cuando exista el glosario (M14) podrá contarlas
con la frase de cada una (el campo `why`), una vez que el jugador haya llevado la pareja.

### Objetos del escenario (M9b 13)

- **Bidón de aceite usado** (13a): aguanta 10 de daño (unos siete disparos del Secador; una bala
  enemiga cuenta 1), se enciende (parpadea en blanco, tiembla y sisea; ya muy tocado echa humo) y a
  los 0,3 s explota: 12 de daño a los enemigos a 36 px, **un corazón a la tostadora** si está
  igual de cerca, y enciende a los bidones vecinos, que van saltando uno detrás de otro (0,15 s).
  Deja una mancha quemada y desaparece de la sala para siempre. Cobertura que se gasta y trampa
  para quien la usa mal. Causa de baja: «Bidón de aceite usado sin etiquetar».
- **Mesa de Saldos** (13b; en la planta 2, una mesa de demostración beige con un teclado de
  exposición): un mueble bajo que sale en los huecos de obstáculo (`v` en las plantillas; ahora le
  quita sitio a los huecos vacíos, no a las cajas ni a los bidones). De pie no para nada (las balas
  pasan por encima) y estorba al andar. Con el botón de interactuar («F: Volcar», a 8 px) se
  vuelca **lejos de la tostadora**, por el eje en que está más apartada de ella, y ya no se
  levanta: su tapa queda mirando al otro lado y para las balas que vienen hacia ella, mientras
  deja pasar las que se alejan (la tostadora dispara por encima desde detrás). Aguanta 14 (una
  bala enemiga, 1; las de la tostadora, su daño) y se rompe en astillas; un bidón que explota al
  lado la rompe al momento, esté de pie o volcada. Cobertura de un lado, que se gasta, y que hay
  que pensar dónde poner.
- **Regleta Sobrecargada** (M14b h11a1): una regleta blanca con un ladrón encima de otro, un cargador
  gordo que no es de nadie y el piloto rojo encendido. Sale en algunos huecos de obstáculo que se
  quedaron vacíos (más en Informática, la planta de los cables; como mucho dos por sala) y es igual
  en todas las plantas: lo que se enchufa en todas partes. Mientras hay pelea, cada 4,5 s chisporrotea
  1,1 s (su alcance, 40 px, se enciende en el suelo en azul y parpadea, la regleta tiembla y escupe
  chispas) y da una **descarga a todo lo que tenga cerca, enemigos incluidos** (3 de daño; a la
  tostadora, medio corazón). Rodando no llega: la tostadora está en el aire. Es baja (se salta
  rodando) pero para las balas, así que se le puede disparar: con 3 de daño hace **cortocircuito**
  (un último estallido azul de 46 px que también enciende bidones) y se va. Con la sala limpia, el
  piloto se apaga y descansa. Causa de baja: «Regleta con catorce aparatos y un solo enchufe».
  Trampa para quien se queda quieto y herramienta para quien atrae a los enemigos hacia ella.
- **Estantería Inestable** (M14b h11a2): un expositor metálico alto, de fondo de tablero perforado,
  cargado de devoluciones (una tetera, una jarra de batidora, una radio, la caja de «devuelto», un
  microondas) y con dos cajas de más encima. Sale en un hueco de obstáculo vacío de algunas salas de
  combate (una como mucho; más en la Juguetería y las Oficinas) y es igual en todas las plantas. De
  pie es **alta**: para balas y no se salta. Aguanta 6 (la tostadora, su daño; una bala enemiga, 1)
  y a la mitad se ve tocada (las baldas se comban, la caja de arriba resbala). Al acabársele, **se
  tambalea 0,6 s con su caída marcada en el suelo** (una sombra que se oscurece con el borde rojo
  parpadeando) y **cae lejos de quien la empujó** (la bala, o un bidón que explota al lado) sobre la
  casilla de al lado: 10 de daño a los enemigos que pille y un corazón a la tostadora, salvo si
  rueda (en el aire). Nunca cae contra una pared, encima de otro prop, delante de una puerta ni de
  forma que parta la sala en dos: busca otro lado (primero el de la otra dirección del empujón,
  luego los costados, al final hacia atrás) y, si no hay ninguno, se desploma en un montón donde
  estaba. Tumbada se queda para siempre como **cobertura baja** (para balas, se salta rodando).
  Causa de baja: «Caída de stock sobre el personal». Las balas enemigas también la gastan: quien se
  esconde detrás mucho rato acaba debajo.
- **Garrafa de Agua «de Manantial»** (M14b h11a3): una garrafa azul de las de fianza que nadie
  reclama, con su etiqueta amarilla de una montaña que no ha visto un manantial. Sale en un hueco de
  obstáculo vacío de algunas salas (una como mucho; el doble de a menudo si la sala tiene Regleta) y
  es igual en todas las plantas. Baja (se salta rodando) y para balas; con dos impactos (cualquier
  bala; un bidón al lado, de golpe) **revienta y deja un charco** de unos 70 × 45 px que se queda en
  la sala. **El agua conduce**: si la descarga de una Regleta alcanza un charco (o un charco que toca
  a otro que alcanza), da a todo lo que tenga los pies en el agua, aunque esté lejos de la regleta;
  rodando, en el aire, la tostadora se libra, y la polilla vuela. Mientras la regleta avisa, los
  charcos a los que va a llegar brillan en azul y parpadean. Romper la garrafa junto a una regleta
  con enemigos alrededor es la jugada; pisar el charco cuando chisporrotea, el error.

### Lo que pasa fuera de la pantalla (M14f (f1))

Las salas son más grandes que la pantalla. A quien está cargando un ataque fuera de ella lo señala una flecha roja que late
en el borde, por donde está. Cuando quedan tres enemigos o menos, a los que no se ven los señala una amarilla, quieta. Los
que están escondidos (disfrazados, por salir) no se chivan. Las flechas no se meten debajo del marcador
(`src/render/bordes.ts`; `node tools/medir-bordes.ts` mide cuántos avisos quedan fuera de cuadro).

El parte de baja dice además quién te ha dado en esa planta y cuántas veces, el peor primero (`World.hurtsBy`, `hurtLine`
en `src/data/texts.ts`). La causa sigue siendo el chiste; esta línea es la que ayuda.

Y una opción, apagada de serie: «Aro en las balas enemigas», un aro blanco alrededor de cada una (`src/render/aros.ts`).

### Balas enemigas

- Grandes, de colores saturados y con borde claro, para que se lean sobre cualquier suelo.
- Los patrones (anillo, abanico, espiral, ráfaga dirigida, onda) se definen como datos y se
  combinan. Cada enemigo telegrafía su ataque (parpadeo, sonido) antes de disparar.

### Progresión entre partidas

- Al ganar o al llegar a ciertos hitos se desbloquean personajes, objetos nuevos en el
  conjunto de botín y salas raras.
- Un pequeño **centro**: el mostrador de Devoluciones del vertedero, con PNJs (el Servicio
  Técnico al teléfono, un vendedor ambulante de piezas) que cambian con el progreso.
- **El glosario, «Catálogo de siniestros»** (M14), en la pausa y en la portada: dos pestañas,
  enemigos y armas. Un enemigo queda fichado cuando lo desmontas una vez (o, si te tumba, con
  «Te ha desmontado, de momento»); un jefe, cuando lo derrotas; un arma, cuando terminas una planta
  o una partida con ella encima. Lo que falta sale como una silueta oscura «Sin catalogar», con
  una pista de cómo ficharlo. El perfil cuenta las bajas de cada tipo (`Profile.killed`), que
  servirán también para los logros.
- **Los logros, «Méritos del cliente»** (M14 l1–l2): 20 en `src/data/logros.ts`, cada uno mira un
  solo número del perfil (bajas de un mismo modelo, jefes vencidos sin perder vida desde su
  entrada, sinergias encendidas alguna vez, plantas, una planta en 4 minutos, retos del día
  seguidos, el final de verdad, ganar con los cinco…). Se ganan para siempre al guardar una planta
  o una partida; en la partida sale el aviso «Mérito conseguido» con el sello dorado arriba a la
  derecha, y el Catálogo de siniestros tiene una tercera pestaña, «Méritos», con todos (no son
  secretos: lo que piden es la gracia), lo que llevas («Llevas 7 de 25») y, ganados, su chiste. Los
  que no has mirado salen como «Nuevo» y el menú dice «Glosario · ¡Mérito nuevo!».
- **El contenido limitado** (M14 l3, nota del humano del 2026-10-30): 12 de los logros traen un
  **premio**, un arma o un objeto que no sale en cofres, pedestales, tiendas ni salas raras hasta
  ganarlo (`reward` en `src/data/logros.ts`; la partida lleva la lista de bloqueados en
  `World.locked`). El premio tiene que ver con el logro: la primera baja da la Garantía Extendida
  («Bienvenido al servicio postventa»); la primera sinergia, la Copia de Seguridad («¿Le interesa
  también el seguro?»); 10 plantas, la Taza de Mejor Empleado; un jefe sin un rasguño, la Caja de
  Cartón Vacía; 100 de un modelo, la Etiquetadora de Precios; 30 objetos, la Mascota Virtual; 6
  armas, el Cable HDMI Dorado; 300 cupones, la Tarjeta de Socio; tres retos seguidos, las Cookies
  de Terceros; una planta en 4 minutos, la Llave Allen Sobrante; ganar, la Valoración de Cinco
  Estrellas; los 5 jefes de planta, el Megáfono de Reclamaciones. **Los logros difíciles** (M14 l4)
  traen objetos nuevos que solo existen como premio, de la planta 1 en adelante una vez ganados:
  25 partidas, la Bolsa de Tela Reutilizable (cargador ×1,3, recarga ×1,1, más cupones); 50 bajas,
  la Póliza a Todo Riesgo (+1 corazón, uno de cada diez golpes no hace nada, anda ×0,9); 1000
  bajas enemigas, el Contenedor Amarillo (las balas atraviesan a uno y rebotan una vez, más
  lentas); 8 sinergias, la Oferta Tres por Dos (dos balas más por disparo, la mitad de daño cada
  una, más abiertas); 4 jefes sin perder vida, el Plástico Protector (la voltereta corta balas y
  el parpadeo tras un golpe dura ×1,5; voltereta más lenta de recuperar). Y dos **armas premio**
  (M14 l4b): llegar al final de verdad da el **Soldador de Estaño**, la herramienta del Servicio
  Técnico (gotas lentas y pesadas, las que fallan se quedan pegadas 3 s donde caen y queman una vez
  a quien las pisa; gana en aguantar una puerta, pierde en empuje) y ganar con los cinco productos,
  el **Mando Universal** (pulsos de infrarrojo, los más rápidos, que atraviesan a uno y uno de cada
  cinco «acierta con el canal» por el triple; gana en velocidad de bala y críticos, pierde en
  tamaño de bala: un punto de luz hay que apuntarlo). Ya ningún logro se queda sin nada. Reglas: ningún premio es el arma de salida de nadie; ninguna sinergia
  necesita dos premios; a la planta 1 le queda al menos un objeto y un arma «buenos» (la Caja
  Fuerte Premium); lo que cuentan los logros («30 objetos», «6 armas») se puede conseguir sin ningún
  premio. Ganado en mitad de la partida, el premio ya entra en la planta siguiente; el aviso
  «Mérito conseguido» añade «Nuevo en los cofres: …» y la ficha del mérito dice el premio antes
  («Premio: …. Hasta entonces, agotado en todos los cofres.») y después. El **reto del día** los
  deja todos fuera, para que sea igual para todos (y el regalo del día nunca es un premio). Los
  bots y los tests, sin lista, lo tienen todo.
- **El reto del día, «Boletín de ofertas del día»** (M14 r1), en la portada: una partida al día
  con la semilla fija (`reto-AAAA-MM-DD`, por el calendario del jugador), la misma para todo el
  mundo ese día: mismas plantas, mismo botín. Siempre con la Tostadora, sin cita del Servicio
  Técnico ni armas de otros personajes (si no, el desbloqueo de cada uno cambiaría la partida), y
  con un **regalo del día**: un objeto pasivo de la planta 1 elegido por la fecha, ya en la bolsa
  al empezar («Garantía Extendida (sin garantía)»). El boletín lleva número (el 1 es el 1 de enero
  de 2026), la fecha, los intentos de hoy, el mejor (ganar antes que perder; luego la planta más
  alta; luego más bajas o menos tiempo) y los días seguidos con algún intento. El parte de baja
  del reto lo dice («Intento 3 · Lo mejor de hoy: planta 2») y R prueba el mismo reto otra vez.
  Nada sale del navegador: no hay tabla de récords en ningún servidor. El perfil guarda los
  últimos 60 días (`Profile.dailies`).
- **Salas raras** (M14 r2): de vez en cuando (una planta de cada cinco, más o menos) un callejón sin
  salida que sobra se convierte en una sala rara. La primera es la **Oficina de Financiación
  (Financiación al Momento, TAE: Sí)**: la misma Caja de Autocobro de la tienda, pluriempleada, vende
  un arma buena y un objeto pasivo bueno, y no cobra en cupones: cada cosa cuesta **un corazón de
  máximo, para siempre** («Compre ahora y pague después. Con el corazón»). Con un solo corazón no
  financia («Riesgo de impago»). La sátira: el crédito al consumo que te vende lo que no puedes
  pagar y te cobra en lo que más falta te hace. Es la misma en todas las plantas (el banco es el
  mismo en todas partes), con su moqueta verde de borde dorado y el cartel y la palabra del suelo
  de cada planta («Letra pequeña», «Crédito preaprobado», «Nómina domiciliada», «Embargado»…). En
  el minimapa, un «%» verde. El bot no se endeuda nunca, para que sus cifras midan el juego sin
  préstamos.
  La segunda (M14 r2b) es el **Sorteo de Fidelización (Participar No Implica Ganar)**: la misma caja
  vende tres rascas a 5 cupones. Se rascan en el acto: la mitad dicen «Siga participando»; el resto,
  diez cupones, un ticket, un corazón de recambio («de segunda mano»), una Garantía Provisional o,
  muy de vez en cuando, el premio gordo: un cofre premium («Revisaremos las cámaras»). De media
  devuelve más o menos lo que cuesta: la gracia es la varianza, no la ganancia. Moqueta roja, cartel
  «SORTEO» y «SIGA PARTICIPANDO» en el suelo, en todas las plantas. Cuál de las dos sale lo decide la
  semilla de la planta (se reparten como las demás plantillas). El bot tampoco juega.

### El Servicio Técnico (planta secreta, hito M12)

**Los requisitos** (la «Cita previa», datos en `src/data/servicio.ts`): vencer alguna vez a los
cinco jefes de planta; ganar la partida (vencer a la Centralita) con **tres productos
distintos** (mientras haya menos de tres jugables, con los que haya: hasta M13, con uno); y
reunir el **expediente completo** del archivador (todos los documentos, de jefes y de salas
secretas). Valen de cualquier partida y se comprueban al acabar cada una. Cumplidos una vez, la
cita es para siempre. En el Mostrador, un **cartel de «Cita previa»** pegado con celo en la pared,
a la izquierda del tablón, con una casilla por requisito que se marca al cumplirlo y, al final,
el sello verde «Concedida». Con el botón de interactuar se abre como panel, con lo que falta
(«2/5», «6/10») o «Cumplido». El teléfono lo confirma («Le confirmamos su cita previa… Si el
producto es usted, tráigase») y el Chatarrero, desde el tercer jefe, señala el cartel.

**El acceso** (M12 (2)): con la cita, al vencer a la Centralita la partida cuenta como ganada
(la victoria se apunta en ese momento), pero en vez de cerrarse se abre una ventanilla con el
cartel «Servicio Técnico Oficial · Solo con cita previa»: un montacargas que sube a la planta
secreta. Sin cita, todo sigue como ahora: la partida acaba en la planta 5. Hecho así: la cita va
en el perfil, el Mostrador se la pasa a la partida (`World.service`) y viaja de planta en planta;
el montacargas del Servicio Técnico (`montacargas-servicio`) tiene el borde verde y blanco, la
flecha hacia arriba y detrás el cartel de la ventanilla; la tostadora sube en un haz de luz fría.
Morir arriba no quita la partida ganada (no se apunta otra).

**La planta** (el Taller de Reacondicionado): corta, 5 o 6 salas casi en línea (recepción,
taller, almacén de piezas, la sala del jefe; ni tienda ni tesoro: aquí no se regala nada).
Azulejo blanco de taller con grasa, fluorescentes fríos, jaulas de piezas con la etiqueta
verde «REACONDICIONADO · COMO NUEVO», cintas transportadoras en el suelo que arrastran a todo
el que las pisa. Sus enemigos son los de las cinco plantas **reacondicionados**: el mismo
comportamiento, más vida, la carcasa gris y una etiqueta verde pegada; y alguno propio del
taller (un brazo de montaje anclado al suelo que barre, una carretilla elevadora que embiste). Hecho
en M12 (3a): `generateWorkshop` (de 5 a 6 salas en fila, que siguen recto dos de cada tres veces
y si no giran, sin tocar ninguna sala que no sea la de al lado); la Recepción de Averías y cuatro
salas de combate (Banco de Pruebas, Almacén de Piezas, Línea de Desmontaje, Zona de Embalaje);
cupones, corazones y garantías sí, tickets y cofres no; los enemigos de las cinco plantas con
dureza 1,6 (la 5, 1,4) y tope 16, dibujados con la carcasa a gris y la pegatina verde en una
esquina del cuerpo (`refurbishedOf`, en la escena). Su suelo y sus paredes (M12 (3b1), `src/art/taller.ts`): azulejo pequeño que fue blanco y la grasa ha dejado color hueso (caqui sucio, igual de oscuro que las otras plantas para que las balas se lean), con grasa, gotas de aceite, desagües, pernos de una máquina que se llevaron, azulejos que faltan y salpicaduras de soldadura; una pasarela peatonal pintada en amarillo; jaulas de piezas con la etiqueta verde como paredes interiores; pared verde de fábrica con azulejo abajo, gavetas de piezas, un panel de herramientas con el contorno de las que faltan y el cartel «Días sin incidencias: 0»; cercha de acero con fluorescentes colgados de cadenas, tubería de aire comprimido en las paredes; virutas en la sala del jefe, y en la Recepción el rótulo luminoso «Servicio Técnico Oficial · Solo con cita previa». Sus muebles (M12 (3b2)): dos cajas de piezas grises apiladas con la etiqueta verde, un bidón de grasa usada (estalla igual), una transpaleta naranja bajo un palé vacío (baja: las balas pasan por encima), el banco de trabajo que se vuelca (tornillo de banco y una tostadora abierta encima) y persianas grises con cinta amarilla y negra y el cartel «AVERIADA» (en el Servicio Técnico nadie abre incidencia de lo suyo).
y hasta la Trituradora (4a) la sala del jefe es la de la Centralita.
Sus cintas transportadoras (M12 (3b3)): flechas `→`/`←` en las plantillas, arrastran a la tostadora y a los enemigos a pie, y si acaban contra una jaula de piezas, sus rodillos muerden («Procesado en cadena sin cita previa»). Su enemigo propio (M12 (3c)): la **Carretilla Elevadora**, amarillo mostaza de taller y sin reacondicionar, que embiste con las horquillas como el aspirador pero pesa (las balas casi no la mueven), avisa con la rotativa encendida y las horquillas arriba, y lleva colgada la tarjeta roja de «Fuera de servicio» que nadie ha leído. **Se conduce como una carretilla** (M14b (h9e2)): nunca va de lado; gira despacio hacia la tostadora (100 °/s como mucho) y solo avanza hacia donde miran las horquillas, así que da vueltas anchas, y solo embiste cuando te tiene a menos de 20° delante. Después de cada embestida (o de estrellarse) **da marcha atrás pitando** por donde vino («Vehículo en maniobra»; 1,1 s a 62 px/s, hasta que choca con algo): de espaldas también golpea. Por detrás y a los lados es por donde se le da.

**El jefe final, la Trituradora** (el Servicio Técnico en persona): una trituradora industrial
del tamaño de una pared, con la tolva por boca, dos pilotos de «En servicio» por ojos y una
cinta transportadora delante que lleva hacia ella. Fase 1, «Diagnóstico»: un haz la recorre a
la tostadora y responde con un patrón de cada jefe vencido, uno por turno, en versión
reacondicionada. Fase 2, «Despiece» (desde el 60 %): la cinta del suelo arrastra hacia la tolva
y ella escupe piezas (tornillos, muelles, teclas) en abanicos; hay que andar contra la cinta.
Fase 3, «Control de calidad» (desde el 35 %): pega etiquetas de «APTO» que frenan, y caen
pilas de cajas que cierran la sala por trozos.
**Cómo se mueve (M14b (h10b3)): «orugas».** En la fase 1 no anda: gira sobre sí misma hacia la
tostadora (90° por segundo, más con rabia); alineada, marca su recorrido en el suelo (las dos
orugas en rojo, 0,5 s) y avanza en línea recta a 2,2 veces su paso, sin girar, por donde estaba la
tostadora y 70 px más allá. Lo que pilla por delante lo tritura (una caja se hace astillas, un
barril se enciende); contra la pared se para en seco y vuelve a girar. Dispara mientras gira y
avanza. La primera vez: «Recogida a domicilio». En las fases 2 y 3 va sobre su cinta, como antes.
Hecha la fase 1 (M12 (4a)): 300 de vida (más que cualquier jefe de planta); rueda sobre orugas;
manos grandes con guantes de nitrilo azules; una rebanada de tostada quemada asoma entre las
cuchillas de la tolva (el cliente anterior). Responde en orden fijo, uno por turno: los cubitos de
la Nevera con granizo detrás, la cobertura del Router en tres anillos, los accesorios del Muñeco
con un anillo de rebajas, las tarjetas del Director en cinco abanicos y la música de espera de la
Centralita en tres anillos. Antes de cada uno, el láser rojo del escáner barre a la tostadora y
sale el diagnóstico («Diagnóstico: le falta frío.», «…sin cobertura.», «…pasado de moda.»,
«…plantilla excesiva.», «…no contesta.»). Su documento, el «Parte de reacondicionado», está más
allá de la cita: no cuenta para el expediente completo que la pide.
Hecha la fase 2 (M12 (4b)), «Despiece», desde el 60 %: grita «Procedemos al despiece. No se
mueva.» y **el suelo entero se vuelve una cinta transportadora** (goma negra con lamas y un galón
amarillo desvaído cada dos casillas, que corre) hacia la pared lateral más lejana de la tostadora,
a 44 px/s (la tostadora anda a 100: quieta, la cinta se la lleva; andando en contra, avanza
despacio). Ella cruza a esa pared (a tres veces su paso, sin atacar) y desde allí **sube y baja
por el final de la cinta** con los pilotos en rojo y la ranura llena de piezas, escupiendo lo que
ha desmontado en abanicos: **tornillos** (cuatro abanicos estrechos y rápidos que barren),
**muelles** (tres abanicos anchos que culebrean) y **teclas** (un teclado entero: abanicos de 150°
que salen despacio y aceleran). Al final de la cinta, **los rodillos de entrada**: una columna de
rodillos dentados con su franja amarilla y negra; tocarlos quita un corazón (cuenta como «Recogido
para reacondicionar») y te devuelve cinta abajo unos 60 px. La cinta sigue en las fases de
después y se para cuando ella cae. Es la primera cinta del juego (`src/sim/conveyors.ts`): las del
taller (3b3) usarán el mismo motor.
Hecha la fase 3 (M12 (4c)), «Control de calidad», desde el 25 % (el 35 % desde la (6)): grita «Control de calidad. Todo
APTO, sin mirar.» (el control de calidad que lo aprueba todo) y saca una **etiquetadora de precios
de su tamaño** (los pilotos en verde brillante, con un visto bueno en cada uno). Sigue en su pared,
la cinta sigue corriendo, y alterna los abanicos de tornillos, muelles (desde la (6)) y teclas con **las etiquetas «APTO»**:
cuatro, una donde estás y las otras alrededor, que revolotean por el aire (el aro verde marca dónde
caerán) y se quedan pegadas en el suelo seis segundos: una etiqueta blanca con la franja verde y
«APTO» en letra de plantilla; pisarla es como andar sobre pegamento (al 55 % de la velocidad, igual
que la escarcha, sin el tinte de frío). Y desde el principio de la fase, **las pilas de cajas**
(`src/sim/crates.ts`): tres cajas grises de piezas reacondicionadas con la cinta de embalar, la
etiqueta verde y un fleje blanco, que caen del techo media columna cada vez (la mitad de arriba, luego
la de abajo), cada 3,2 s, empezando por la pared de la que sale la cinta (la más lejana a ella) y
avanzando hacia ella, hasta ocho columnas. Cada trozo se marca antes en el suelo (la casilla se
oscurece y un marco de franjas amarillas y negras corre a su alrededor, parpadeando cada vez más
deprisa, con un crujido arriba) y en el último instante se ven caer. A quien pilla debajo le quita un
corazón y lo despide hacia ella, al otro lado de la columna. Son casillas enteras: una columna es una
pared, paran las balas y no se rompen. La sala se va cerrando hacia los rodillos: el refugio del
fondo, donde se aguantaba la cinta, desaparece.

**El final verdadero** (M12 (4)): al vencerla, la tostadora no sale por ninguna puerta. La cinta
se la lleva, la limpian, le cambian la resistencia y la meten en una caja con la etiqueta
«Reacondicionado. Como nuevo. Garantía: 6 meses». La última imagen es esa caja en la estantería
de la planta 1, con precio de nuevo. El jugador era el producto. Después, los créditos.
Hecho (M12 (5), `src/data/final.ts` y `src/render/FinalScene.ts`): al caer la Trituradora la
tostadora salta dos veces (cree que ha ganado) y la pantalla se va a negro; no hay parte de la
partida (ya se apuntó al vencer a la Centralita). Cinco planos, cada uno con su paso de la orden de
trabajo en verde y un pie de foto: **Recepción** (la tostadora, con cara de golpe, va por la cinta
hasta los rodillos: chispazo y temblor; «Producto recibido. Diagnóstico: reacondicionable.»),
**Limpieza** (una barra de duchas con cinco boquillas, agua cian y burbujas; sale sin la mugre;
«Lo de dentro no sale en las fotos.»), **Reparación** (un guante de nitrilo azul saca por la ranura
la resistencia vieja, negra y con una miga, y mete otra más fina con su pegatina de precio; «por
otra de igual o menor calidad»), **Embalaje** (la tostadora baja a una caja de cartón nueva con
ventana de celofán, se cierran las solapas con cinta, cae la pegatina verde «Reacondicionado · Como
nuevo» y un sello rojo con la garantía; «Embalaje original. Bueno: una caja.») y **Planta 1 ·
Pequeño electrodoméstico** (el almacén de siempre, una estantería de palés azul y naranja llena de
cajas reacondicionadas con el cartel rojo «Reacondicionados», la de la tostadora en el hueco del
medio y la etiqueta roja «49,99 € · PVP de nuevo»; corte a primer plano y, encima, «El producto era
usted.»). Luego los créditos suben junto a la caja: el equipo, el motor, el producto («Tostadora
Reacondicionada»: ya lo decía su nombre), los seis jefes en orden, todo el reparto del catálogo y
unas líneas de la casa («Departamento de garantías: cerrado por inventario»); al final, «Gracias
por su compra.» y de vuelta a la portada. Disparar salta los planos y luego los créditos.
**La garantía encoge**: cada vez que se ve el final (`Profile.endings`) la caja trae menos: 6
meses, 3 meses, 6 semanas, 3 semanas, 10 días, 5 días, 2 días y, para siempre, «hasta el martes»
(el chiste de la portada). Ver el final apunta la Trituradora como jefe vencido, su documento («Parte
de reacondicionado») y la planta del taller en el perfil.

### Las visitas (M14 (p1), nota del humano del 2026-10-30)

Personajes que a veces esperan en la **entrada** de una planta, junto a la puerta del fondo, y piden
algo. Siempre es para esa misma planta, siempre se puede decir que no (basta con no hacerlo) y nunca
castigan. El encargo se toma al hablar con ellos; bajo el plano sale en qué consiste y cuántas salas
llevas. Al cumplirlo, el premio aparece **allí donde estés**: nadie tiene que volver andando.

- El premio de la primera vez es un objeto que hasta entonces no salía en ningún cofre ni tienda
  (como los de los méritos); desde ese momento, sí. Los tres son buenos.
- A quien ayudas se muda a la **Sala de Espera** del Mostrador y cuenta su historia.
- Sale alguien nuevo en dos de cada cinco plantas; si ya están todos en el Mostrador, los que
  vuelven salen en una de cada siete, y pagan con un ticket.
- Nunca en el reto del día (es igual para todos) ni en las partidas del bot.

| Visita | Plantas | Aparece | Pide | Premio |
| --- | --- | --- | --- | --- |
| **Buzón de Sugerencias**: de hierro, mostaza, con un papel de caramelo en la boca. Nadie lo ha abierto nunca. | 1 a 5 | Desde la tercera partida | Tres salas seguidas sin un rasguño (un golpe y vuelta a empezar), para poder escribir una opinión buena | Carta Certificada: atraviesa a un enemigo y llega más lejos, pero más despacio |
| **Regalo sin Ticket**: regalado seis veces, sin abrir ninguna. Quiere devolverse a sí mismo. | 2 a 5 | Tras vencer a un jefe | Un ticket de compra (un cofre que no abrirás) | Lazo Reutilizado: un corazón más, y el parpadeo tras un golpe dura más |
| **Reloj de Fichar**: un ojo enorme y una ficha por lengua. Treinta años contando minutos ajenos. | 2 a 5 | Tras ayudar al Buzón | Tres salas limpias en menos de 15 segundos cada una, seguidas o no | Horas Extra: más daño, cadencia y paso, por un corazón de máximo |
| **Mochila de Reparto**: una bolsa térmica verde con un casco torcido. Su repartidor lo dejó en marzo; los pedidos siguen entrando. | 3 a 5 | Tras vencer a dos jefes distintos | Llevar un pedido en la cabeza hasta la sala del jefe: al tercer golpe se estropea y hay que volver a por otro | Casco de Talla Única: uno de cada seis golpes no hace daño, pero apunta un poco peor |
| **Cajero Automático**: arrancado de la fachada de una sucursal que cerró, con los ladrillos a los pies. | 3 a 5 | Tras vencer a tres jefes distintos | Dejarle todos los cupones a plazo fijo (cinco por lo menos) y vencer al jefe antes de cinco minutos: vuelven con la mitad más (doce como mucho). Fuera de plazo se queda una cuarta parte, no paga nada y puede volver a salir | **Hucha de Cerdito**, un arma: cada segundo gana un 12 % de lo que le quede en el cargador, también guardada; vacía, hay que recargarla entera (2,5 s) |

El Regalo no vuelve a salir: ya está devuelto (es el primero de la cola, que no se mueve).

**Para qué sirven en la Sala de Espera (M14 (p3)).** Primero cuentan lo suyo; si se vuelve a pulsar el
botón, abren su panel. Nada es obligatorio y nada hace el juego más fácil gratis:

- **Reloj de Fichar, «Registro de jornada»**: la mejor marca de cada planta y la de la partida entera.
  Con él allí, el parte de una planta avisa cuando es su mejor marca.
- **Regalo sin Ticket, «Envoltorio a elegir»**: tres objetos corrientes de las plantas 1 y 2 (nunca de
  los buenos; antes, los que ya se conocen), distintos tras cada partida. Cuesta el ticket con el que
  se empieza: se cambia un cofre a ciegas por algo flojo pero elegido.
- **Buzón, «Sugerencia núm. N»**: algo que cumplir en la planta 1, distinto tras cada partida. Se
  resuelve cuando cae el jefe; mientras, se ve bajo el plano. Fallar no cuesta nada. Las difíciles
  pagan un ticket (jefe sin daños, menos de 4 minutos, solo el arma de serie) y las otras, 6 cupones
  (todas las salas limpias, 12 cupones sin gastar, un ticket sin usar).

### El Mostrador de Devoluciones (el centro, hito M9)

Donde empieza y acaba cada partida: el mostrador de Devoluciones del sótano del Megamarket,
una sala de 18 × 19 casillas (el mostrador arriba; la Sala de Espera, abajo) que se recorre andando,
sin enemigos ni balas. Al
abrir el juego, «Partida nueva» lleva aquí; tras el parte de baja (o tras ganar la última
planta) se vuelve aquí. El chiste de fondo: es el único sitio del edificio donde de verdad te
atienden, y no sirve para nada.

Con todo lo que hay en él se habla (o se mira) con el botón de interactuar (F, o LB en el mando),
no al acercarse (nota del humano del 2026-10-30).

- **La cola de cinta**: postes con cinta extensible que hacen un zigzag hasta el mostrador.
  Vacía. Se puede (y se debe) cruzar por debajo.
- **La Caja de Devoluciones** (PNJ, tras el mostrador): una caja registradora vieja con el
  cajón abierto como boca y el cartel «Esta caja cierra en 5 minutos» desde hace años. Sella
  el parte de baja y comenta la última partida: de qué caíste, hasta qué planta llegaste, qué
  jefe te tumbó. Seca y burocrática: «Motivo de la devolución: le disparó un microondas. No
  cubierto».
- **El teléfono del Servicio Técnico** (PNJ, en la pared): un teléfono de góndola descolgado
  con música de espera. La grabación «avanza» con los jefes vencidos y va soltando la historia
  (el Servicio Técnico existe, tiene una oficina en lo alto, «su reparación está en curso»…),
  sin revelar el final verdadero (M12).
- **La máquina de turnos**: su pantalla roja enseña «Atendiendo al 12» y tu número, que es el de
  partidas jugadas más cuatro millones. Nunca llega.
- **El Chatarrero** (PNJ, aparece tras vencer al primer jefe): un carrito de supermercado con
  una rueda que chirría, lleno de piezas sueltas, que «compra y vende reacondicionados». En M9
  solo habla: da pistas de cómo se desbloquea lo que falta. Su tienda entre partidas, más
  adelante (M14).
- **El tablón «Productos en Exposición»**: los cinco personajes jugables. Los desbloqueados, a
  color; los otros, en silueta y con su condición en letra pequeña («Disponible al vencer a la
  Nevera Suprema»). Las condiciones son datos y se comprueban al acabar cada partida.
- **El archivador «Reclamaciones sin Resolver»**: los documentos de historia encontrados
  (albaranes, correos internos, manuales de procedimiento del Servicio Técnico), uno por jefe
  vencido por primera vez y alguno en salas secretas. Leídos en orden cuentan, poco a poco, que
  el Servicio Técnico no repara nada. El de la secreta de la Juguetería (un catálogo de Navidad
  interno) deja ver adónde van las piezas: a los juguetes de la temporada siguiente. El de la
  secreta de las Oficinas (un acta del Comité de Dirección) cuenta que la empresa compra a peso lo
  que el Servicio Técnico «reacondiciona» y lo apunta como activo, a precio de nuevo.
- **La Sala de Espera** (M14 (p2)): por el hueco de las estanterías, hacia abajo. Filas de asientos
  vacíos y, pegadas a la pared, las visitas a las que has ayudado (ver «Las visitas»). La cámara se
  queda arriba, con los carteles enteros, hasta que bajas.
- **La cinta de entrada al almacén**: una cinta transportadora con cortinas de tiras de
  plástico en una pared, bajo el cartel «Mercancía devuelta». Pisarla empieza la partida en la
  planta 1 (como un producto más que vuelve al almacén).

### La música (hito M14e)

Todas las canciones esconden las mismas cinco notas: **la sintonía de la empresa** (baja, baja, sube y vuelve a la
segunda nota). En el Mostrador es la música de espera del Servicio Técnico, en do mayor y desafinada; cada planta la pasa
por su máquina; y solo en los créditos del final verdadero suena entera, afinada y en serio. La del parte de baja se
corta una nota antes de acabar.

| Dónde | Canción | Cómo suena |
| --- | --- | --- |
| Mostrador | `mostrador` | Bossa de caja de música, agria: la espera misma |
| 1 · Almacén | `planta` | El hilo musical de siempre, un poco pasado |
| 2 · Informática | `informatica` | Semicorcheas sin respirar, con eco de pasillo de servidores |
| 3 · Juguetería | `jugueteria` | Vals de caja de música en menor |
| 4 · Oficinas | `oficinas` | Jazz de ascensor con las máquinas de escribir de batería |
| 5 · Atención al Cliente | `atencion` | La espera por la línea del teléfono; a los ocho compases se corta y comunica |
| Servicio Técnico | `taller` | Lenta, con chatarra: aquí nadie ha puesto música en años |
| Tienda | `tienda` | Demasiado alegre para lo que cobra |
| Jefes | `jefa`, `jefe-…` | Una por planta, más deprisa que la suya; la del Servicio Técnico lleva en medio la música de espera |
| Sintonías | `superada`, `baja` | Planta superada y parte de baja |

**Dos capas.** Cada canción de planta y de jefe tiene dos, que suenan a la vez: en calma, la melodía; en pelea entran más
batería y un bajo más nervioso, y se van poco a poco al limpiar la sala. Con los jefes, la segunda entra cuando cambian
de fase o les queda media vida. Al salir de la tienda o del jefe, la canción de la planta sigue por donde iba.

Se escriben en `src/audio/songs.ts` (datos) y `node tools/medir-musica.ts` mide su volumen, sus picos y cuántas notas
caen en el acorde; con `--wav <carpeta>` las guarda para oírlas fuera del juego.

## Pautas del humano (2026-10-29)

- Objetos pasivos que dan y quitan (más daño y más cadencia pero menos velocidad, por ejemplo);
  no todos: algunos pueden ser solo buenos.
- Un menú para ver los objetos que llevas y tus estadísticas. Interfaz más o menos limpia.
- Juego equilibrado, con armas que se diferencian de verdad en daño y velocidad.
- Dificultad media-alta: pasar de la planta 3 tiene que ser difícil de verdad.
- Entornos bien diseñados, manteniendo la generación procedural.

Están repartidas como tareas en `docs/HOJA_DE_RUTA.md` (M6, M7, M8 y M10).

## Pautas del humano (2026-10-30)

- Todo más difícil: jefes que se mueven, erráticos y más rápidos cuanto menos vida tienen; balas
  enemigas más grandes; armas con menos daño de base y objetos que suben menos.
- Escasez: se empieza con 1 ticket; cupones y tickets escasos (muchas veces no se podrá abrir un
  cofre); los objetos solo salen de cofres o de la tienda; unos 2 cofres por planta y alguno más
  al limpiar salas. Cofres de calidades: el normal da cosas flojas, el raro solo cosas buenas.
- Un botón de interactuar para hablar, comprar, abrir cofres y volcar muebles como cobertura;
  objetos del escenario que explotan o hacen otras cosas.
- ~~Los cupones se recogen solos al limpiar la sala~~ (corregido el 2026-11-05: hay que recogerlos, y el minimapa avisa de los que quedan). Sin números de daño ni textos al matar.
- (2026-11-05) Lo que se queda en una sala por coger o abrir (cofres, tickets, corazones, armas u
  objetos, cupones) se marca en el minimapa, una sola marca por tipo, como en otros juegos del género.
- Corazones que suben y bajan con objetos; un escudo temporal ligado a la trama; corazones
  especiales temporales con su sprite y su rareza (cuanto más potentes, más raros).
- Sinergias indirectas: objetos que se complementan sin crear nada nuevo (hecho en M9b (14): diez parejas en «Armas y objetos»).
- Los activos que curan no pueden recargarse en dos salas.
- Para más adelante: jefes al azar en cada planta (varios posibles por planta), glosario de
  enemigos y armas, contenido limitado que se desbloquea con logros, PNJs en las plantas que
  piden cosas y acaban en el Mostrador, un Mostrador más grande, y enemigos más distinguibles.

Repartidas en `docs/HOJA_DE_RUTA.md`: M9b (lo inmediato) y M14 (lo de más adelante).

## Pautas del humano (2026-11-13)

- La dificultad no es vida: enemigos que caen pronto, con balas difíciles de esquivar y
  movimientos erráticos. Cada enemigo (y cada jefe) se mueve de una forma propia.
- Los cupones (la moneda) vuelan solos al limpiar la sala; todo lo demás del suelo se coge con el
  botón de interactuar, salvo los corazones, que se cogen al pasar. Comprar tiene que ser difícil,
  como en el Isaac: muchos menos cupones.
- Nunca dos cofres en la misma sala. Menos corazones, sobre todo al principio.
- Bidones que explotan antes, más lejos y más fuerte. Mesas que se vuelcan hacia el lado bueno, que
  se saltan rodando (como los demás obstáculos bajos) y que se rompen tras unos disparos.
- Escenarios con mucho más detalle, decoración y cosas que usar. Hitboxes más justas.
- Un hito entero de arte nuevo (M14c) y el juego, al menos un 50 % más largo de hacer.

Repartidas en `docs/HOJA_DE_RUTA.md`: M14b y M14c.

## Lo que hacen otros juegos del género (investigado el 2026-11-13)

Para no copiar nada sino entender por qué funcionan. Fuentes: los wikis de Enter the Gungeon
(enterthegungeon.wiki.gg) y de The Binding of Isaac: Rebirth (bindingofisaacrebirth.wiki.gg),
la entrevista de Game Developer a Dodge Roll sobre el Gungeon y análisis de diseño de enemigos.

- **Vida corta, balas peligrosas.** En el Gungeon el enemigo básico cae en unos tres disparos del
  arma inicial; lo difícil son sus balas (lentas pero en patrones que cierran huecos), las que
  vienen de varios enemigos a la vez, y que cada enemigo dispare distinto. En el Isaac, las salas
  se limpian en segundos y el peligro es la mezcla de enemigos. Regla nuestra: vida para 2–4
  disparos en un normal; la planta sube la dificultad añadiendo patrones y mezclas, no vida.
- **Cada enemigo, un verbo.** Los enemigos se distinguen por cómo se mueven antes que por cómo se
  ven: el que salta a donde estás, el que embiste en línea recta hasta chocar, el que rebota en
  diagonal por la sala, el que se esconde y es invulnerable hasta que asoma, el que se divide al
  morir, el que se teletransporta, el que cava y sale bajo tus pies, el que huye y dispara, el que
  solo se mueve cuando no le miras, el que deja rastro en el suelo. Cada uno avisa antes (pose,
  parpadeo, sonido) y castiga quedarse quieto o correr en línea recta.
- **Economía con hambre.** En el Isaac una sala limpia suelta premio solo a veces, las monedas
  llegan con cuentagotas y un objeto de la tienda cuesta lo que se junta en una planta o más: comprar
  es una decisión, y muchas plantas no compras nada. Las monedas se recogen solas o casi, porque
  ir a por ellas no es la gracia; lo que se elige (objetos) sí pide una acción.
- **Mesas.** En el Gungeon una mesa volcada para balas por un lado, tiene vida y se rompe, se vuelca
  en la dirección en que la empujas y la esquiva puede pasar por encima de ella. La cobertura es un
  respiro, no un búnker.
- **Explosivos.** Un barril que explota tiene que ser una herramienta: mecha corta y visible, radio
  claro (más grande que el barril), y daño que limpia a los enemigos de alrededor.
- **Salas.** Salas con forma (columnas, fosos, desniveles, muebles) y decoración que cuenta dónde
  estás; props que se rompen al disparar, y algunas trampas del entorno que hacen daño a todos.
- **Hitboxes.** El protagonista tiene una caja de golpe mucho más pequeña que su dibujo (en los
  bullet hell, a veces de 2–4 px); las balas enemigas se dibujan más grandes de lo que golpean. Así
  esquivar por poco se siente justo.

## Contenido mínimo de la primera versión jugable (fin del hito M6)

- 1 personaje (Tostadora), 3 armas, 10 objetos pasivos, 3 activos.
- 5 tipos de enemigo y 1 jefe (La Nevera Suprema) con dos fases.
- 1 planta de unas 10 salas generadas, con tienda y tesoro.
- Menú, pausa, muerte con parte de baja, victoria, guardado de desbloqueos.
- Efectos de sonido y una pista de música.
