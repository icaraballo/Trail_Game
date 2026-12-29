// ══════════════════════════════════════
//  NOVEDADES Y VERSIÓN NUEVA (v112) — pieza común de todas las apps
// ══════════════════════════════════════
// La pieza (lib/avisos-version.js) es una copia exacta de Vault_Proyectos/Comun/avisos-version.js:
// no se toca aquí. Este fichero solo dice qué contar en cada versión.
// Al cerrar una versión: su entrada aquí, con frases cortas que entienda quien juega («+ » añadido,
// «~ » cambiado, «- » quitado) o [] si no hay nada que contar. tests/smoke.js falla si falta.
// version.json lo pone bump-version.sh: es lo que mira la página para ofrecer «Recargar».
const NOVEDADES={
  '142':[
    '+ Clásico y Exprés: la carrera se ve. Corres por un cartel de montaña que cambia con el mes, el tiempo, el suelo y la hora.',
    '+ Un botón enseña el mapa del recorrido, con los rivales. «Toda la ruta» lo enseña entero, y se puede arrastrar.',
    '+ Cada carrera tiene su hora de salida y su recorrido. La San Silvestre sale a las cinco y media de la tarde y acaba de noche.',
    '+ La previa abre con el mapa, tramo a tramo. Y el calendario, con el de España y el recorrido de cada carrera.',
    '~ Los cuatro ritmos se ven sin bajar. Si no quieres ver el tramo entero, toca el dibujo.',
  ],
  '141':[
    '+ Entrenador: 26 cosas nuevas en carrera, según el sitio, cómo va y cómo es. Sus padres en una curva, el cartón con sitio para una palabra. Una o dos por carrera, y nunca una de las tres últimas.',
    '+ Entrenador: antes de la salida también pasa algo, en una de cada tres. Y hay doce cosas nuevas entre carreras.',
    '+ Club: cada carrera cuenta algo de los vuestros. Y en una de cada tres hay que decidir, antes de salir o después: la furgoneta, la fiebre, el que atajó.',
    '~ Entrenador: los botones de en carrera dicen todo lo que hacen, y después lees cómo acabó.',
    '~ Club: el balance del año dice lo que costaron los imprevistos.',
  ],
  '140':[
    '+ Ultratrail: en carrera pasan cosas, y decides tú. Un bar abierto, un búho que se lleva la gorra, las cuatro de la mañana. Tres o cuatro por carrera, según la hora, el tiempo y cómo vas.',
    '+ Backyard: la vaca que se ha puesto de pie, tu equipo dormido con la olla en la mano, y lo que se dice cuando quedáis dos. Uno cada cuatro o cinco vueltas, y la rutina se para.',
    '+ Antes de la salida, también: la bolsa de vida con el número de otro, el sitio en el corral.',
    '+ Ultratrail: entre semanas también hay vida.',
    '~ Lo que sale en una carrera no vuelve en las tres siguientes.',
  ],
  '139':[
    '+ Clásico y Exprés: 92 cosas nuevas en carrera. Avispas, jamón, un túnel, la niña del vaso, bajar de culo por el barro. Según el sitio, el mes, el tiempo y quién corre a tu lado.',
    '+ La mañana de la carrera: calcetines que se quedan en casa, sitios donde no se puede aparcar, un dorsal con guantes. En una de cada tres, también en Canicross.',
    '+ Al salir de un avituallamiento también pasan cosas.',
    '~ Lo que más se repetía en Clásico salía en una de cada seis carreras. Ahora, en una de cada quince.',
  ],
  '138':[
    '+ Canicross: 44 cosas nuevas en carrera. Conejos, charcos, petardos, puentes que se ven por debajo y un bocadillo que ya no está. Algunas, solo de tu raza.',
    '~ Cada botón dice todo lo que hace, y después se cuenta cómo acabó.',
    '~ El perro cojea mucho menos, y solo si hay motivo: piedra, nieve, cansancio o una lesión de esta temporada.',
    '~ La orden «Deja» corta las distracciones, y solo eso.',
  ],
  '137':[
    '+ Clásico y Exprés: el ánimo. Cómo estás estas semanas, contado con una frase. Lo mueven los resultados y lo que te pasa, y se nota en carrera y al entrenar.',
    '+ 43 cosas nuevas entre carreras: comidas familiares, bodas, clubes que no convencen, hoteles que se equivocan. En Exprés también, que no tenía ninguna.',
    '~ Cada decisión te dice con qué sales a la carrera siguiente.',
  ],
  '136':[
    '~ Lo que pasa en carrera ya no se repite tanto. El juego recuerda lo que te ha salido, y tarda en volver. En todos los modos, también entre carreras y al cerrar el año.',
    '+ Los ocho que más salían se cuentan de varias maneras. A verte viene más gente que los de siempre.',
  ],
  '135':[],   // solo el panel de desarrollo
  '134':[
    '~ Clásico: la jornada pesa. Trabajar todo el día da más dinero, pero el entreno rinde menos y llegas más cargado. Con media jornada se gana más y te lesionas menos.',
    '+ Al elegir jornada y bloque de entreno ves cuánta carga te deja el trabajo.',
  ],
  '133':[
    '~ Clásico: cada marca dice también lo que paga al mes, y arriba ves juntos marcas, sueldo y gastos. Pagan lo mismo que antes.',
  ],
  '132':[
    '~ Entrenador: con un solo atleta vas directo a su pantalla. La agencia sale cuando hay a quién elegir, y la tienes siempre en el botón de arriba.',
    '+ En la pantalla de tu atleta se ve lo que dijo de la carrera que delegaste y si ya cabe otro.',
  ],
  '131':[
    '~ Canicross: el vínculo y la salud de tu perro ya no son una barra con su número, sino una frase. Si os falta vínculo para competir, te sigue diciendo cuánto.',
  ],
  '130':[
    '~ Canicross se ve como los demás modos: crear perro, calendario, las pestañas, la carrera, la meta y el cierre del año. Letra más grande y un botón principal en cada pantalla.',
    '~ En Canicross cada carrera se corre en su mes: ya no se puede adelantar la de noviembre a octubre.',
  ],
  '129':[
    '~ A tus rivales también les pesan los años: desde los 42 van algo más lentos, y los jóvenes aprietan.',
    '~ Carrera de Vida: los rivales se retiran por edad, no por sorteo. El diario dice con cuántos años.',
    '~ Siete carreras de Clásico tienen ya tiempos de montaña. El Kilómetro Vertical se hace más corto y las travesías largas, más largas. Ganarlas cuesta lo mismo.',
  ],
  '128':[
    '+ Club: la temporada ya no se corre sola. Antes de cada carrera grande decides si salen a llegar o a por todas, y a mitad de año puedes cambiar quién corre lo que queda.',
    '+ Cada corredor del club tiene su carácter. Un rebelde y un perfeccionista no llevan igual el brazalete.',
    '~ El Gregario sirve: quien corre a su lado abandona menos.',
    '~ La cohesión depende de ti: le duele dejar a alguien sin correr, pagar a unos el doble que a otros y fichar a varios de golpe. El club te avisa antes.',
    '+ Puedes subirle el sueldo a quien cobra mucho menos que el resto.',
    '~ El gimnasio y la clínica hacen el doble. Con clínica, además, un abandono no deja molestias.',
    '~ Carrera de Vida: tu nombre ayuda al club, pero llegar a Élite cuesta alguna temporada más.',
  ],
  '127':[
    '~ El juego se cuenta con una sola voz: frases cortas, en castellano y sin dibujitos. Clásico, Exprés, Entrenador y Club suenan ya como los modos nuevos.',
    '~ Cada decisión en dos líneas: lo que haces y, debajo, lo que cuesta.',
    '~ Una palabra por cosa: carga, seguidores, patrocinador, bolsa de vida, trimestre. Y las cifras, siempre escritas igual.',
    '~ «Reputación» se llama Seguidores, que es lo que era. En Entrenador y en Club sigue siendo reputación.',
    '~ Un atleta «Quemado» de carácter es ahora «Escéptico». Quemado, solo cuando lo está.',
    '+ Fichas de ayuda en Clásico, Exprés, Canicross, Entrenador y Club. Salen una vez y se quedan en el Glosario.',
    '+ Iconos nuevos, de línea, en lugar de los de colores.',
  ],
  '126':[
    '+ Corredora o corredor: te lo preguntamos al empezar, y el juego te habla como toca. A tus atletas y a los perros, también.',
    '~ Los logros miden lo que dicen: ninguno sale solo ni es imposible, cada uno en su modo, y seis más se pueden ganar en Fácil. Entrenador y Club tienen su pestaña.',
    '~ El día cuadra: si nieva hay nieve, con sol no hay barro, y un día malo dice si es calor, nevada o temporal.',
    '~ Lo que te pasa en carrera pasa donde toca: la subida sin fin, subiendo; el último descenso, bajando.',
    '~ Ya no hay decisiones tontas: cada opción gana en algo. Y si engañas a un rival, te pueden pillar.',
    '~ Tus rivales cumplen años y tienen su ranking: son los mismos de una carrera a otra.',
    '+ Cada carrera dice dónde se corre, y quien sale y llega al mismo pueblo llega a la misma altura.',
    '~ Nombres nuevos para unas cuantas personas, sitios y carreras.',
  ],
  '125':[
    '~ Clásico: las carreras son de quince de verdad, y ganar cuesta desde el primer año. En Difícil y Hardcore ya no eres último para siempre.',
    '+ Resistencia, Nutrición y Mental sirven: gastas menos piernas, las recuperas al comer y aguantas más cuando vas vacío.',
    '~ El ranking se gana y se defiende: quedando atrás, bajas. Y ya no se llega a n.º 1 con carreras de pueblo.',
    '~ El invierno descansa, los avisos de carga dicen el riesgo de tu dificultad, y si te lesionas sales tocado.',
    '~ La cena, la descarga y los días buenos se notan en la salida. La nieve, el barro y la altura frenan a todos.',
    '~ La tormenta sale lo que se anuncia, y nunca ayuda.',
    '~ Tu marca de ropa ya no regala el dinero. Y si le fallas dos años a un patrocinador, se va.',
    '~ Exprés: entrenar, descansar o aprenderte la ruta son tres cosas distintas.',
  ],
  '124':[
    '~ Las preguntas y los avisos ya son del juego, no del navegador, y el botón dice lo que va a pasar.',
    '+ Si te llaman o bloqueas el móvil, los relojes de Exprés, del Backyard y de la carrera de tu atleta te esperan.',
    '+ Se puede jugar entero con teclado, y con un lector de pantalla se sabe qué es cada cosa.',
    '~ Lo que abres se queda abierto al tocar otra opción, y la pantalla ya no parpadea con cada toque.',
    '~ Si tu móvil pide menos movimiento, el juego no se mueve.',
    '~ La Protectora: por muchos años que juegues, tu copia siempre se puede importar.',
  ],
  '123':[
    '~ Ultratrail: el terreno decide el ritmo. Cada botón dice lo que tardarás y lo que gastas, y «Fijo» ya no es siempre lo mejor.',
    '+ Con las piernas rotas o la cabeza ida te puedes caer. Y los días de calor, haberlo entrenado se nota.',
    '~ Los finales cuentan lo que pasó: tu última carrera sale en el resumen, y «La grande, a tu manera» se puede hacer.',
    '~ La chaqueta que compras en la salida te la pones. Y si no puedes o no quieres salir, puedes no presentarte.',
    '~ Recuperar dura lo que dice, y volver mal sale peor que descansar. Entrenar sube velocidad, subida y bajada hasta los 38.',
    '~ Si tienes dorsal para la grande, te lo dice y lo pides desde el plan. De voluntario, uno cada cuatro años.',
    '~ Las piedras salen de lo dura que es cada carrera. Reconocer cuesta su tiempo, y nada cae la misma semana.',
    '~ Backyard: el circuito se dice, el ánimo bajo frena y los faroles se notan. Sentarse en cada vuelta ya no lo gana todo.',
    '+ El backyard de otoño: quien gana uno recibe la invitación del siguiente, y puede volver al anterior.',
  ],
  '122':[
    '~ Canicross: repartir las horas del mes se nota. Se entrena más, y quien solo descansa se queda atrás.',
    '~ Una lesión son uno o dos meses de baja, no el resto del año, y el veterinario la acorta de verdad.',
    '+ Avituallamientos en las carreras de 9 km o más: «Agua» por fin sirve. Y tu Mental ayuda a que te haga caso.',
    '~ Lo que pasa en carrera mira dónde estáis: nieve si hay nieve, cuestas en las cuestas. Cada opción dice lo que cuesta.',
    '~ Un perro agotado ya no pide apretar. En las largas, hazle caso.',
    '~ La inscripción se paga aunque no corráis. Hasta que llega su mes, desapuntarse es gratis.',
    '~ La displasia y la edad ponen final a la carrera de un perro, y retirarle cierra la temporada.',
    '~ La Protectora: un mes mirándole enseña gestos que no engañan, y lo que empieces después cunde más.',
    '+ Tu nombre en la comarca se ve, y cada suceso dice lo que mueve. Lo que arreglas, arreglado se queda.',
    '~ Los finales y las historias cuentan lo que pasó de verdad, y tus perros cumplen años contigo.',
  ],
  '121':[
    '~ Clásico: las ligas se pueden ganar y dan todo su premio. Antes de unirte ves con cuántas carreras cuentas.',
    '~ Tus seguidores dan lo que dice la pantalla: inscripciones más baratas, marcas antes de tiempo y, arriba del todo, cualquier carrera.',
    '~ La gráfica del ranking es la tuya, carrera a carrera.',
    '~ El entrenador del Club Élite entrena. Lo que ya pone tu club no te deja pagarlo dos veces.',
    '~ Abandonar tiene precio: las marcas pagan menos durante dos temporadas. Se dice antes de hacerlo.',
    '~ Las marcas enseñan los puntos que te suman, y qué sube o baja lo que te pagan.',
    '~ Quedarte en casa con molestias descansa de verdad, y un bloque interrumpido estropea solo ese.',
    '~ Lo que pasaba sin avisar, ahora se cuenta: el estrés de la deuda y lo que cuesta llegar a cero.',
    '~ Exprés: si no cumples con tu patrocinador, sale en el balance y se cobra ese año.',
  ],
  '120':[
    '~ Al elegir ritmo ves lo que vas a gastar de verdad: energía, hidratación y piernas. En rojo, lo que te deja en reserva.',
    '~ El puesto que ves al final de la carrera es el que te dan. Tu especialidad cuenta tramo a tramo, y te lo dice antes de salir.',
    '~ La bolsa ya no desaparece al tocar otra cosa, y la chaqueta protege de la tormenta y del frío.',
    '~ Los botones de los eventos dicen todo lo que hacen, con sus cifras, y lo de una carrera dura una carrera.',
    '~ Las lesiones dicen cuántas carreras te pierdes, y el entrenamiento cruzado acorta la baja.',
    '~ Tu némesis cuenta también las veces que le ganas tú.',
    '~ La radio cuenta caídas en las bajadas y ataques en las subidas, y nadie gana tiempo sin que te enteres.',
    '~ Visto el día que hace, la preparación ya no se cambia. Y el invierno cura lo que arrastrabas.',
    '~ Harrigorri: bajar de 4h20 te da plaza para el año siguiente. En Exprés, salir a tope se nota.',
  ],
  '119':[
    '~ Clásico: los premios se cobran una vez, en la meta. El sueldo, el club y tu marca van por trimestres.',
    '~ El balance dice lo que te va a quedar de verdad, con ligas, objetivo, multas y deuda. Y cada pantalla, lo que se cobra en tu dificultad.',
    '~ Sin dinero no se compra nada, y lo que debes no se borra.',
    '~ Cambiar mucho de jornada de un trimestre a otro cuesta lo que avisa. Puedes elegir la misma para todo el año.',
    '~ El objetivo del año sale siempre, y se elige cada temporada.',
    '~ El calendario va por meses: la próxima es la que viene, nada se corre dos veces y las invitaciones se pueden quitar.',
    '+ La Copa de Clubes se corre: con 75 de reputación en tu club, o si te la pide el presidente.',
    '+ El entrenamiento especial se nota en la carrera, la plaza gratis es gratis y los eventos dan los seguidores que prometen.',
    '~ Exprés: tu patrocinador suma una vez, y las carreras van en el orden del año.',
  ],
  '118':[
    '~ Club: cada carrera la gana uno solo y paga un premio. Los primeros años se pierde dinero, y luego se vive de ello.',
    '+ Correr cansa y se puede abandonar. El fisio, la clínica y repartir las carreras sirven para algo.',
    '+ Cada carrera tiene su terreno: fíjate en a quién le va.',
    '+ Los corredores se despiden entre los 38 y los 42, y cada año buscan club personas distintas.',
    '~ Los eventos dicen todo lo que hacen y a quién le pasa, y hay que contestarlos.',
    '~ Un solo plan por temporada, y los roles, objetivos y patrocinadores explican lo que hacen.',
    '~ El balance enseña cómo queda el club de verdad.',
    '+ La historia del club tiene final: al llegar a Élite, si quieres, o en la temporada 15.',
  ],
  '117':[
    '+ Entrenador: cómo entrenas cuenta. Protector, Ganador, Comunicador, Exigente o Equilibrado, cada uno con su lado bueno y su lado malo.',
    '~ No se elige: sale de lo que haces en tus dos últimas temporadas, y puede cambiar. El balance del año te lo dice.',
    '+ Con unos atletas encajas y con otros chocas. Se ve al elegir a quién entrenar.',
    '+ Cuatro conversaciones nuevas cuando aprietas o frenas demasiado. Se ven venir, y toca ceder o plantarse.',
    '+ En Reputación, con qué se gana cada forma de entrenar y hacia dónde tiras este año.',
  ],
  '116':[
    '~ Entrenador: el puesto depende de tu atleta. Entrenar, los geles, la radio y los consejos cambian la carrera.',
    '+ Resistencia cuida las piernas, Nutrición la energía y Mental los malos momentos. Quien va vacío puede no llegar.',
    '~ Se propone un entreno por carrera. Si delegas, no gana y os da la mitad de confianza y de nombre.',
    '+ Con una lesión puedes saltarte la carrera, y los puntos que quita vuelven poco a poco.',
    '~ Tu atleta ya no corre contra sí mismo, nadie sale repetido y su rival está siempre.',
    '+ Los atletas se retiran a los 40, con su despedida. Y si alguno se va enfadado, tu reputación baja.',
    '~ El balance del año dice lo que ha pasado, y el dinero cuadra: doce meses, premios y patrocinadores según cumplan.',
    '~ Los objetivos se comparan con lo que hizo ese atleta, y ya no hay ninguno imposible ni regalado.',
    '~ Todo lo que haces como entrenador se guarda, también a mitad de una carrera.',
  ],
  '115':[
    '~ Carrera de Vida: al retirarte pasas a entrenador de verdad, con todos tus atletas y la confianza que os habíais ganado.',
    '~ Tu última temporada también cuenta: se cobra y sale en el diario.',
    '+ A los 60 años corres tu última temporada, y puedes cerrar ahí tu historia o seguir entrenando.',
    '~ De entrenador y con el club, los años pasan para ti y para todos tus atletas.',
    '~ Lo que inviertes en el club llega al club, y entran contigo todos los atletas que llevabas.',
    '+ Eliges cómo entrenas también en la Carrera de Vida, y el primer año ya tienes objetivo y patrocinadores.',
    '~ La barra de arriba enseña lo ganado como entrenador o el presupuesto del club, y Finanzas es la tuya.',
    '~ Los hijos y las hijas de tus rivales tardan en llegar, y cuando corren están en la carrera.',
    '~ En el móvil ya se ve el botón para cambiar entre Corredor y Entrenador.',
  ],
  '114':[
    '~ Tu partida ya no se pierde: mirar los logros, volver atrás al elegir atleta o entrar en La Protectora no empiezan otra encima.',
    '+ Toda partida nueva coge una ranura libre y se guarda sola. Si no queda ninguna, te avisa.',
    '+ Si abres el juego en dos pestañas, la que va por detrás ya no borra lo que hiciste en la otra.',
    '~ Abandonar una carrera es abandonar: se guarda, y ya no se puede seguir corriendo.',
    '~ Club: los objetivos se cumplen aunque cierres el juego, nadie sale repetido y las deudas hay que pagarlas.',
    '~ Canicross: puedes empezar la temporada sin dinero para carreras.',
    '~ Al pasar la partida a otro móvil, los logros van con ella.',
  ],
  '113':[
    '+ La Protectora: cuando dejas de correr en Canicross te dan las llaves. Entran perros, nadie sabe qué les pasa y solo ves lo que hacen.',
    '+ También se abre en el menú, en cuanto retiras a tu primer perro.',
    '+ Lo que apuntaste en tu cuaderno te ayuda a leerlos, y a los que colocas los ves correr.',
    '~ Guardar encima de una ranura, importar y recargar ya no te hacen perder nada.',
    '~ Los botones pequeños se tocan mejor y hay menos textos difíciles de leer.',
    '~ En Canicross ya no se compra sin dinero, y en Entrenador los geles se pagan.',
  ],
  '112':[
    '+ Al abrir una versión nueva, aquí verás lo que ha cambiado.',
    '~ Guardar encima de una ranura e importar una partida ya funcionan bien.',
    '~ Recargar la página ya no te hace perder decisiones a medias.',
    '~ Los botones pequeños ahora se tocan mejor con el dedo.',
    '~ En Canicross ya no se puede comprar sin dinero, y en Entrenador los geles se pagan.',
  ],
  '111':[],
};
// ¿Jugaba antes de que existiera este aviso? Mira lo que guarda el juego, sin escribir nada.
function novedadesUsuarioPrevio(){
  if(LS.get('globalAchs')||LS.get('by_run')||LS.get('by_records')||LS.get('ut_propias'))return true;
  for(let i=0;i<NUM_SLOTS;i++)if(LS.get(SAVE_KEY+i))return true;
  return false;
}
// La llama index.html justo antes del primer render. En el modo desarrollador, no.
function iniciarNovedades(){
  if(window.DEV_ON||!window.AvisosVersion)return;
  try{window.AvisosVersion.iniciar({app:'trail-game',nombre:'Trail Game',version:String(GAME_BUILD),novedades:NOVEDADES,usuarioPrevio:novedadesUsuarioPrevio,icono:'img/apple-touch-icon.png'});}
  catch(e){console.warn('Avisos de versión:',e.message);}
}
