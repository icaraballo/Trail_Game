// ══════════════════════════════════════
//  LO QUE PASA EN UNA ULTRA Y EN UN BACKYARD (v140, RC-216 tanda 5)
// ══════════════════════════════════════
// Hasta la v139 solo había líneas en el diario. Aquí van los sucesos con decisión, los de antes de la salida y los de entre
// semanas de Ultratrail. Salen por sorteaEvento() (state.js), con la misma memoria que los demás modos.
// Lo que hace cada opción va en campos, y con ellos se escriben el botón y el desenlace: [decisión, efectos, cómo acaba].
// Lo pendiente se guarda dentro de la carrera (G.ut.carrera.evento, G.by.evento) solo con su id: el texto se monta al pintar.
//
// En la ultra: tiempo (segundos; en negativo, los ganas) · energia · agua · piernas · lucidez · estomago y pies (−1 mejoran)
//   luz (horas) · mediobaston · puesto · mental (para siempre) · sinBolsa · cost (solo con dinero: en Ultratrail)
// En el backyard: min (de la vuelta o del corral) · energia · piernas · lucidez · animo · pies · quieto (los pies, una vuelta)
//   todos, rival, uno (ánimo de los demás, de {rival}, de uno cualquiera) · sale, noSale ({rival}) · quita · descanso · silla
//   oye · sitio · luego:{cuando, min, piernas, animo, masDe}: en la vuelta siguiente
// En los dos: azar:{p, cuando, si, no, callado}: a suertes; callado es que aún no se sabe

// ── La ultra: [título, lo que se lee, cuándo, opciones, peso] ───
// e: ultraEntorno(). gente: no sale corriendo sin dorsal (el epílogo). Se decide al acabar un bloque, antes de parar.
const EVENTOS_ULTRA={
  // De día, y a cualquier hora
  u_grupo:['El grupo','Tres que van a tu ritmo y hablan poco.',e=>e.gente&&e.pct<0.9,[
    ['Quedarte con ellos',{tiempo:360,lucidez:8},'En una hora dicen cuatro palabras. Sobran dos.'],['Seguir a tu paso',{}]]],
  u_fuente:['Una fuente','No está en el libro de ruta. El agua sale helada.',e=>!e.noche,[
    ['Llenarlo todo',{tiempo:180,agua:25}],['Mojarte la nuca',{tiempo:60,lucidez:4}]]],
  u_bar:['Un bar abierto','En la puerta hay tres hombres y un perro. «¿De dónde vienes?». Se lo dices. No te creen.',e=>e.dinero&&e.hora>=8&&e.hora<21,[
    ['Un café',{cost:2,tiempo:300,lucidez:12},'Te lo sirven mirándote los pies.'],['Un bocadillo para el camino',{cost:5,tiempo:180,energia:14}],['Dar las buenas y seguir',{}]]],
  u_pies:['Los pies hablan','Notas una bolsa bajo el talón.',e=>e.c.pies>=1&&e.c.pies<=2,[
    ['Parar ahora y curarla',{tiempo:480,pies:-1}],['Esperar a otro puesto',{pies:1},'El talón no espera.']],2],
  u_dulce:['Ya no entra nada dulce','Tienes ocho geles y no puedes mirar ninguno.',e=>e.gente&&e.pct>=0.4&&e.c.estomago<2,[
    ['Cambiarlos por media tortilla',{tiempo:180,energia:12,estomago:-1},'El voluntario sale ganando. Tú también.'],['Obligarte',{energia:12,azar:{p:1/2,cuando:'sienta mal',si:{estomago:1,txt:'El tercero vuelve a subir.'},no:{txt:'Con los ojos cerrados.'}}}]]],
  u_nino:['Un niño pregunta cuánto llevas','«{km} kilómetros». «¿Y te faltan?».',e=>e.hora>=9&&e.hora<21,[
    ['Decírselo',{tiempo:60,lucidez:5},'Se lo cuenta a su madre a gritos.'],['«Ya casi»',{},'No cuela.']]],
  u_tormenta:['Tormenta seca','Truena, no llueve, y vas por lo alto de la cresta.',e=>e.c.tiempo==='tormenta'&&e.b.tipo!=='bajada',[
    ['Bajar a esperar',{tiempo:900},'Cuentas segundos entre la luz y el ruido. Cada vez son más.'],['Correr hasta el otro lado',{energia:-8,piernas:-5}]],2],
  u_helicoptero:['Le recogen','Un helicóptero, dos valles más allá. Todos miran sin dejar de andar.',e=>e.gente&&!e.noche&&e.c.tiempo!=='tormenta',[
    ['Preguntar en el puesto',{tiempo:120,lucidez:4},'Una muñeca. Está bien.'],['No preguntar',{lucidez:-4}]]],
  u_siesta:['La siesta de otro','Hay alguien dormido en la cuneta, con el dorsal hacia arriba.',e=>e.gente&&e.pct>=0.3,[
    ['Comprobar que respira',{tiempo:120,lucidez:3},'Ronca.'],['Tumbarte a su lado diez minutos',{tiempo:600,lucidez:10,piernas:2},'Os despierta el mismo pájaro.']]],
  u_gente:['Tu gente','Están en el puesto con una silla y un plato. La silla es el problema.',e=>e.gente&&e.hora>=8&&e.hora<23,[
    ['Sentarte',{tiempo:420,piernas:5,energia:10},'Levantarse lleva dos intentos.'],['Comer de pie',{tiempo:180,energia:7}],['Un beso y seguir',{lucidez:6,energia:-3}]]],
  u_cuentas:['Las cuentas no salen','Has sumado los kilómetros tres veces, con tres resultados.',e=>e.gente&&e.c.lucidez<50,[
    ['Parar a mirar el perfil',{tiempo:180,lucidez:6},'Era el segundo.'],['Andar hasta la siguiente cinta',{},'La cinta no opina.']],2],
  u_baston:['Se rompe un bastón','Se ha quedado entre dos piedras. La mitad de abajo.',e=>e.c.material&&e.c.material.bastones===true&&!e.ultimo,[
    ['Buscar un palo',{tiempo:240},'De avellano. Aguanta.'],['Seguir con uno',{mediobaston:1}]]],
  u_sombra:['La sombra','Un nogal, y debajo tres corredores que ya no tienen prisa.',e=>e.gente&&e.hora>=11&&e.hora<19&&!['lluvia','tormenta'].includes(e.c.tiempo),[
    ['Sentarte con ellos',{tiempo:480,piernas:4,lucidez:6},'Uno pregunta qué día es. Nadie contesta.'],['Pasar de largo',{lucidez:-3}]]],
  u_vaselina:['El roce de la mochila','Lleva dos horas en el mismo sitio.',e=>e.pct>=0.25,[
    ['Parar a poner vaselina',{tiempo:180}],['Seguir',{lucidez:-5}]]],
  u_reloj:['El reloj se apaga','La caja decía cuarenta horas. Van {horas}.',e=>e.gente&&e.horas>=6&&e.horas<38,[
    ['Cargarlo en el puesto',{tiempo:300},'Vuelve con otra hora.'],['Seguir sin él',{lucidez:-4}]]],
  u_burro:['Un burro','Lleva un kilómetro detrás, a tu ritmo.',e=>!e.noche,[
    ['Hablarle',{tiempo:120,lucidez:5},'Escucha mejor que tu grupo.'],['Trotar hasta dejarlo atrás',{energia:-4},'También trota.']]],
  u_pastor:['Un pastor','Dice que por ahí no es. Las cintas dicen que sí.',e=>e.gente&&!e.noche,[
    ['Seguir las cintas',{}],['Quedarte a escucharle',{tiempo:180,lucidez:6},'Es por ahí. Pero hace cuarenta años no lo era.']]],
  u_rio:['El río','Cubre hasta la rodilla y baja frío.',e=>!e.noche&&e.pct>=0.2&&e.c.tiempo!=='tormenta',[
    ['Meter las piernas',{tiempo:360,piernas:5}],['Cruzar por las piedras',{}]]],
  u_piedra:['Una piedra en la zapatilla','Del tamaño de un grano de arroz.',e=>e.c.pies<3,[
    ['Quitarla',{tiempo:120},'No aparece. Ya no molesta.'],['Luego',{azar:{p:1/2,cuando:'roza',si:{pies:1,txt:'Luego era tarde.'},no:{txt:'Se va por donde vino.'}}}]]],
  u_baliza:['El de la baliza','Ochenta años, una silla y una radio. Está ahí desde anoche.',e=>e.gente&&!e.noche&&e.horas>=3,[
    ['Oír el resultado con él',{tiempo:240,lucidez:8},'Pierden.'],['Darle las gracias',{tiempo:60,lucidez:2}]]],
  u_cuesta:['Una cuesta que no estaba','En el perfil no sale.',e=>e.b.tipo!=='subida',[
    ['Andarla',{tiempo:180}],['Subirla trotando',{piernas:-6}]]],
  u_olla:['Caldo con fideos','Hay una olla, y una cola.',e=>e.gente&&e.pct>=0.3,[
    ['Hacer cola',{tiempo:360,energia:14,agua:10},'Los fideos los cuentan.'],['Un vaso de lo que haya',{tiempo:60,agua:6}]]],
  u_manguera:['Una manguera','Alguien riega la calle, te ve y espera.',e=>!e.noche&&e.c.tiempo==='calor',[
    ['Que te moje',{tiempo:60,agua:10}],['Beber de ella',{tiempo:120,agua:18},'Sabe a goma.'],['No parar',{}]],3],
  u_excursion:['Excursionistas','Suben despacio, con bocadillos. Preguntan si es una carrera.',e=>e.hora>=9&&e.hora<18,[
    ['«Más o menos»',{lucidez:4}],['Adelantarles corriendo, que miran',{tiempo:-60,energia:-4},'En la curva vuelves a andar.']]],
  u_comer:['La hora de comer','Platos, una tele y nadie en la calle.',e=>e.hora>=13.5&&e.hora<16,null,2],
  u_cuaderno:['El cuaderno de la cumbre','Lo firmas. La letra no parece tuya.',e=>!e.noche&&e.b.tipo!=='bajada'&&e.horas>=5,null],

  // De noche
  u_detras:['El frontal de detrás','Alumbra más que el tuyo, y tu propia sombra te tapa el camino.',e=>e.gente&&e.noche&&e.luz>=0.5,[
    ['Dejarle pasar',{tiempo:120}],['Pedirle que vaya a tu lado',{tiempo:180,luz:0.5}],['Tirar para despegarte',{energia:-6}]],2],
  u_luz:['Bajas la luz','Al mínimo, la batería dura el doble. Al mínimo no se ve nada.',e=>e.noche&&e.luz>=1.5,[
    ['Al mínimo',{tiempo:240,luz:1}],['Como iba',{}],['A tope',{tiempo:-120,luz:-1}]],2],
  u_ojos:['Ojos','Dos puntos verdes. Luego, veinte.',e=>e.noche&&e.luz>0,[
    ['Son ovejas. Seguro que son ovejas',{lucidez:-3}],['Parar y alumbrar',{tiempo:120,lucidez:2},'Son ovejas.']],2],
  u_buho:['Un búho','Pasa rozándote el frontal y se lleva la gorra.',e=>e.noche&&e.luz>0,[
    ['Apagar la luz un minuto',{tiempo:120,lucidez:5},'La gorra no vuelve.'],['Correr',{energia:-5}]],2],
  u_venus:['Una luz que no se mueve','Hace una hora que la tienes delante. Es Venus.',e=>e.noche&&e.raso&&(e.trasOcaso<3||e.antesAlba<3),[
    ['Reírte sol{o|a}',{lucidez:4}],['Seguir persiguiéndola',{tiempo:-180,energia:-4},'Gana ella.']],3],
  u_hoguera:['La hoguera','Los del puesto han encendido una. Hay un hueco.',e=>e.gente&&e.noche&&(e.c.tiempo==='frio'||e.hora<8&&[10,11,12,1,2,3,4].includes(e.c.month)||e.c.material&&!e.c.material.chaqueta),[
    ['Cinco minutos',{tiempo:300,lucidez:8,azar:{p:1/4,cuando:'son veinte',si:{tiempo:900,txt:'Alguien te toca el hombro. Ya no queda nadie de los que estaban.'},no:{txt:'Cinco. Los has contado.'}}}],['Calentarte las manos de pie',{tiempo:120,lucidez:3}]],2],
  u_estrellas:['Silencio','Apagas el frontal para mear, y ves todas las estrellas que hay.',e=>e.noche&&e.raso,[
    ['Quedarte un minuto',{tiempo:60,lucidez:7}],['Encenderlo ya',{}]],3],
  u_duerme:['Duerme de pie','Quien va delante hace eses.',e=>e.gente&&e.noche&&e.pct>=0.3,[
    ['Hablarle hasta el puesto',{tiempo:360,lucidez:6},'Le cuentas tu trabajo. Se despierta para pedirte que pares.'],['Avisar al llegar',{tiempo:60},'Salen dos a buscarle.']],2],
  u_voz:['Una voz conocida','Te llama desde la izquierda. A la izquierda no hay nada.',e=>e.noche&&e.c.lucidez<45,[
    ['Contestar',{lucidez:-2,energia:5},'Un rato vas mejor acompañad{o|a}.'],['Cantar en alto',{lucidez:4,energia:-2},'Se calla.']],3],
  u_cintas:['Las cintas brillan','Todas menos la que toca.',e=>e.gente&&e.noche&&!e.ultimo&&!e.conocido,[
    ['Volver a la última',{tiempo:300},'Estaba veinte metros a la derecha.'],['Seguir de frente',{azar:{p:2/3,cuando:'aciertas',si:{txt:'Allí está, dada la vuelta.'},no:{tiempo:840,lucidez:-5,txt:'Acabas en un corral. Las ovejas tampoco lo saben.'}}}]],2],
  u_niebla:['Niebla con frontal','Ves una pared blanca a un metro.',e=>e.gente&&e.noche&&!e.raso,[
    ['Llevar la luz en la mano, abajo',{tiempo:180}],['Seguir la espalda de otro',{lucidez:-4},'La espalda tampoco ve.']],2],
  u_cuatro:['Las cuatro de la mañana','Es la hora a la que nadie sabe por qué está aquí.',e=>e.hora>=3&&e.hora<5,[
    ['Llamar a casa',{tiempo:240,lucidez:10},'Primero, el susto. Después te preguntan si has cenado.'],['Poner una canción',{lucidez:5}],['Andar sin pensar',{tiempo:300,piernas:2}]],3],

  // Las barreras y el final
  u_escoba:['La escoba','El último voluntario va retirando cintas a doscientos metros de ti.',e=>e.gente&&!e.ultimo&&e.margen>=0&&e.margen<60,[
    ['Apretar',{tiempo:-360,energia:-10}],['Andar con él',{tiempo:180,lucidez:6},'Conoce un atajo legal.']],4],
  u_no_llegais:['«No llegáis»','Lo dice uno del grupo, y los demás se paran.',e=>e.gente&&!e.ultimo&&e.margen>=0&&e.margen<60,[
    ['Seguir sin ellos',{lucidez:-4}],['Convencerles',{tiempo:240,lucidez:10},'Ahora corren más que tú.']],4],
  u_coche:['Os esperan con el coche','La puerta está abierta y la calefacción puesta.',e=>e.gente&&e.noche&&e.pct>=0.3&&!e.ultimo,[
    ['No mirar',{lucidez:-3}],['Pedir solo los guantes',{tiempo:120,lucidez:4},'Los guantes están calientes. Cierras tú la puerta.']],2],
  u_naranja:['Comparte lo último','Te ofrece media naranja. No le queda otra cosa.',e=>e.gente&&e.pct>=0.5,[
    ['Aceptarla',{agua:6,lucidez:4}],['Darle tú algo',{energia:-5,lucidez:8},'Al final coméis los dos.']]],
  u_bajada:['La última bajada','Ves el pueblo. Lleva una hora estando igual de lejos.',e=>e.ultimo&&e.s.tipo!=='subida',[
    ['Correrla',{tiempo:-360,piernas:-12}],['Bajarla andando',{tiempo:240,piernas:-3}]],4],
  u_altura:['Alguien a tu altura','Lleváis {horas} horas adelantándoos, y no sabéis cómo os llamáis.',e=>e.ultimo&&e.gente&&e.horas>=8&&!!ultraDelante(e.c),[
    ['Entrar juntos',{tiempo:180,mental:1},'Al llegar os lo decís. Se te olvida al momento.'],['Ganarle',{piernas:-8,puesto:1}]],4],
  // Un momento: se lee y se sigue
  u_sabanas:['Ropa tendida','Llevas un rato saludando a unas sábanas.',e=>e.c.lucidez<50&&e.trasAlba<2,null,3],
  u_panadero:['El panadero','Abre la persiana, te ve pasar y mira el reloj.',e=>e.hora>=5&&e.hora<7,null,2],
};
// ── Antes de la salida ─────────────────
// El título y el texto de los que ya estaban se leen de MANANA (eventos-carrera.js); aquí, lo que hacen en una ultra
const SALIDA_ULTRA={
  s_calcetines:[['Correr con ellos',{pies:1}],['Comprar unos',{cost:18}],['Pedir unos por la salida',{energia:-4},'Con la hora justa.']],
  s_aparcar:[['Dejarlo a dos kilómetros y bajar trotando',{energia:-5}],['Dejarlo donde no se puede',{azar:{p:2/5,cuando:'hay multa',si:{cost:60,txt:'Está en el parabrisas, doblada con cariño.'},no:{txt:'Nadie ha dicho nada.'}}}]],
  s_documento:[['Buscar a alguien que te conozca',{energia:-3}],['Volver al hotel',{tiempo:240},'Sales por detrás de todos.']],
  s_bano:[['Hacer cola',{tiempo:180},'Sales por detrás de todos. Y liger{o|a}.'],['Detrás de la ermita',{azar:{p:1/4,cuando:'te ven',si:{lucidez:-8,txt:'Había una excursión.'},no:{txt:'No había nadie.'}}}],['Aguantar',{energia:-1,azar:{p:1/2,cuando:'se pasa',si:{txt:'En el kilómetro uno ya no te acuerdas.'},no:{tiempo:300,txt:'En el kilómetro tres sales corriendo hacia unos pinos.'}}}]],
  s_discurso:[['Escuchar',{piernas:-2},'Te quedas helad{o|a}. Aplaudes.'],['Calentar por detrás',{energia:-2},'Te miran mal.']],
  s_recorrido:[['Preguntar a la organización',{tiempo:120}],['Seguir a los demás',{azar:{p:1/4,cuando:'os equivocáis todos',si:{tiempo:360,energia:-4,txt:'Treinta frontales dando la vuelta a la vez.'},no:{txt:'Era por ahí.'}}}]],
  s_silencio:null,s_tiembla:null,
  su_bolsa:[['Volver a la mesa y cambiarla',{tiempo:240},'Sales por detrás de todos.'],['Confiar en que se den cuenta',{azar:{p:3/4,cuando:'te llega igual',callado:1,si:{},no:{sinBolsa:1}}}]],
};
const SALIDA_BY={
  sb_sitio:[['El de los baños',{animo:-3,sitio:5}],['La cuesta',{animo:4},'Se ve todo el valle. Y la cola del baño.']],
  s_calcetines:[['Correr con ellos',{pies:1}],['Comprar unos',{cost:18}],['Pedir unos por el corral',{animo:5,energia:-4},'Con la hora justa.']],
  s_aparcar:[['Dejarlo a dos kilómetros y bajar trotando',{energia:-5}],['Dejarlo donde no se puede',{azar:{p:2/5,cuando:'hay multa',si:{cost:60,txt:'Está en el parabrisas, doblada con cariño.'},no:{txt:'Nadie ha dicho nada.'}}}]],
  s_documento:[['Buscar a alguien que te conozca',{animo:4,energia:-3}],['Volver al hotel',{animo:-4},'Llegas con el cencerro en alto.']],
  s_bano:[['Hacer cola',{energia:-2},'Treinta minutos de pie.'],['Detrás de la ermita',{azar:{p:1/4,cuando:'te ven',si:{animo:-8,txt:'Había una excursión.'},no:{txt:'No había nadie.'}}}],['Aguantar',{luego:{cuando:'en la primera vuelta',min:2}}]],
  s_discurso:[['Escuchar',{piernas:-1},'Te quedas helad{o|a}. Aplaudes.'],['Calentar por detrás',{energia:-2,animo:-1},'Te miran mal.']],
  s_silencio:null,s_tiembla:null,
};
const SALIDA_TXT={
  su_bolsa:['La bolsa de vida','Ya está en el camión, y en la etiqueta has escrito el número de otro.'],
  sb_sitio:['El sitio en el corral','Quedan dos: uno junto a los baños y otro cuesta arriba.'],
};

// ── El backyard: [título, lo que se lee, dónde, cuándo, opciones, peso] ───
// e: byEntorno(donde). En la vuelta, los minutos alargan la vuelta; en el corral, se comen el descanso.
const EVENTOS_BY={
  // En la vuelta
  b_raiz:['La misma raíz','Cuarta vez que tropiezas con ella.','vuelta',e=>e.n>=4,[
    ['Ponerle una cinta',{min:1,animo:3},'Una cinta rosa. La raíz no se mueve.'],['Insultarla',{animo:5,luego:{cuando:'en la próxima vuelta',piernas:-2}},'Se queda igual.']]],
  b_callado:['Alguien va muy callado','Hace dos vueltas hablaba sin parar.','vuelta',e=>e.n>=5&&e.quedan>=3,[
    ['Ir a su lado',{min:1,animo:5},'Habla de su perro hasta la borda.'],['Dejarle',{}]]],
  b_frontal:['El frontal se apaga','En la única parte sin luna.','vuelta',e=>e.noche,[
    ['Seguir a otro',{min:1}],['Ir de memoria',{piernas:-2,azar:{p:1/3,cuando:'te equivocas',si:{min:3,txt:'La memoria era de otra vuelta.'},no:{animo:4,txt:'Hasta la vaca estaba donde tenía que estar.'}}}]],2],
  b_pilas:['Te has dejado las pilas','El frontal parpadea y quedan cuatro kilómetros.','vuelta',e=>e.noche&&e.quedan>=2,[
    ['Andar por lo oscuro',{min:2}],['Pedir una prestada',{animo:-3},'Ahora le debes algo a un rival.']],2],
  b_vaca:['La vaca','Todas las vueltas estaba tumbada en el mismo sitio. Ahora está de pie, y en el camino.','vuelta',e=>e.n>=8&&!e.noche,[
    ['Rodearla',{min:1}],['Hablarle como a una amiga',{animo:6,azar:{p:1/2,cuando:'no se aparta',si:{min:3,txt:'Se lo piensa.'},no:{txt:'Se aparta. Os conocéis desde hace ocho horas.'}}}]]],
  b_atajo:['Un atajo','Lo has visto {n} veces. Son doscientos metros y no mira nadie.','vuelta',e=>e.n>=20,[
    ['No',{animo:4}],['Hoy tampoco, pero lo has pensado',{animo:-2,lucidez:2}]]],
  b_barro:['Barro nuevo','Con tanta gente pasando, el prado ya es una pista de patinaje.','vuelta',e=>e.llueve&&e.b.pies<3,[
    ['Por la orilla',{min:1}],['Por el centro',{azar:{p:1/2,cuando:'se te mojan del todo',si:{pies:1,txt:'El barro entra por arriba.'},no:{txt:'Patinas, pero de pie.'}}}]],3],
  b_zapatilla:['Una zapatilla se queda','El pie sale. Ella no.','vuelta',e=>e.llueve,[
    ['Volver a por ella',{min:1}],['Correr hasta la borda con un pie descalzo',{piernas:-2,animo:6},'Nadie lo va a olvidar.']],3],
  b_memoria:['No recuerdas la última media hora','Pero estás donde tienes que estar.','vuelta',e=>e.b.lucidez<45,[
    ['Mojarte la cara en el arroyo',{min:1,lucidez:8}],['Agradecerlo',{lucidez:-4,piernas:1}]],3],
  b_reves:['Alguien va al revés','Viene de frente. Uno de los dos se equivoca.','vuelta',e=>e.noche&&e.b.lucidez<50&&e.quedan>=2,[
    ['Pararte a pensar',{min:1,lucidez:4},'La borda queda a la espalda. Vas bien.'],['Decirle que se equivoca',{lucidez:-2,animo:5},'Se da la vuelta. Casi siempre es el otro.']],3],
  b_arboles:['Los números','Cuentas árboles. Esta vuelta hay uno más.','vuelta',e=>e.n>=24,[
    ['Volver a contarlos',{min:1,animo:3},'Era un corredor.'],['Aceptarlo',{lucidez:-3}]]],
  b_sentado:['Lo deja en mitad de la vuelta','Está sentado en el prado, mirando el valle. No vuelve a salir.','vuelta',e=>e.n>=5&&!e.noche&&e.quedan>=5,[
    ['Sentarte un minuto',{min:1,animo:4,azar:{p:1/5,cuando:'te cuesta levantarte',si:{min:2,txt:'El valle tira de los dos.'},no:{txt:'Te señala un pico y no sabe cómo se llama.'}}}],['Darle la mano sin parar',{animo:2}]]],
  b_tractor:['El tractor','El de la finca de al lado siega de noche. Os saluda en cada vuelta.','vuelta',e=>e.noche&&!e.llueve&&!e.b.ut,null],
  b_amanece:['Amanece y nadie dice nada','Se apagan los frontales de uno en uno.','vuelta',e=>e.alba&&e.quedan>=3,null,6],
  b_silba:['Alguien silba','La misma canción desde la vuelta tres.','vuelta',e=>e.n>=4&&e.quedan>=3,[
    ['Silbar tú también',{animo:4,energia:-2}],['Pedirle otra',{min:1,animo:6},'Solo se sabe esa.']]],
  b_portilla:['La portilla','Vienen cuatro detrás.','vuelta',e=>e.quedan>=6,[
    ['Sujetarla hasta que pasen',{min:1,animo:4,todos:1},'Dan las gracias los cuatro.'],['Pasar',{}]]],
  b_perro:['Un perro corre la vuelta','Nadie sabe de quién es. Lleva seis.','vuelta',e=>e.n>=6&&!e.noche,[
    ['Correr con él',{animo:5,piernas:-1}],['A tu paso',{},'En la borda te espera. Ya ha comido.']]],
  b_rodilla:['Un pinchazo en la rodilla','Solo en la cuesta.','vuelta',e=>e.n>=5,[
    ['Andar la cuesta',{min:2}],['Trotar igual',{piernas:-2}]]],
  b_kilometros:['Echas la cuenta','Llevas {km} kilómetros. La borda sigue a cuatrocientos metros.','vuelta',e=>e.n>=10,null],
  b_liebre:['Los que salen deprisa','Te adelantan a los cien metros, como siempre. Os volvéis a ver en la cuesta.','vuelta',e=>e.quedan>=8,null],

  // En el corral
  b_radio:['La radio','En la carpa de al lado dan el tiempo para esta noche.','corral',e=>!e.noche&&e.n>=2,[
    ['Escuchar',{min:1,lucidez:3},'«Variable.»'],['No querer saberlo',{animo:2}]]],
  b_calcetin:['Un calcetín','Tienes uno. El otro estaba aquí hace una hora.','corral',e=>e.n>=3,[
    ['Buscarlo',{min:3,animo:4},'Lo llevabas puesto.'],['Ponerte dos distintos',{animo:-2}]]],
  b_pepinillos:['Pepinillos','Los de la silla de al lado tienen un bote de dos kilos.','corral',e=>e.quedan>=3,[
    ['Coger uno',{min:1,energia:4},'Te miran hasta que coges otro.'],['«Luego»',{animo:2}]]],
  b_foto:['Una foto','Es para el periódico del valle. Piden que sonrías.','corral',e=>e.n>=5&&!e.noche,[
    ['Sonreír',{min:1,animo:5},'Sale el de detrás.'],['La cara que tienes',{lucidez:2}]]],
  b_silla:['Alguien duerme en tu silla','Con tu manta.','corral',e=>e.n>=3&&e.quedan>=3,[
    ['Despertarle con cariño',{min:1}],['Tumbarte en la hierba',{piernas:1,animo:-3}]]],
  b_tortilla:['Tortilla','La ha traído la abuela de un corredor que ya se ha ido.','corral',e=>e.n<=40&&e.caidos>0,[
    ['Un trozo',{min:3,energia:14}],['Dos trozos',{min:5,energia:22,luego:{cuando:'en la próxima vuelta',min:1}},'La abuela mira hasta que acabas.']]],
  b_cafe:['No queda café','Son las {hora}, y la cola llega a la puerta.','corral',e=>e.noche,[
    ['Esperar a la siguiente cafetera',{min:4,lucidez:12}],['Agua fría en la nuca',{min:1,lucidez:5}]],2],
  b_discuten:['Tu equipo discute','Uno quiere que comas. Otro, que duermas.','corral',e=>e.n>=4,[
    ['Comer',{min:4,energia:12}],['Dormir',{min:6,lucidez:12}],['Mandarlos a dar un paseo',{min:1,animo:4},'Vuelven sin hablarse.']]],
  b_dormidos:['Tu equipo se ha dormido','Los dos, con la olla en la mano.','corral',e=>e.noche,[
    ['No despertarles',{min:3,energia:7,animo:6},'Te haces tú la sopa.'],['Despertarles',{min:1,energia:10,animo:-3}]],2],
  b_lluvia:['La lluvia entra en la carpa','Gotea justo encima de la mochila.','corral',e=>e.llueve&&e.b.inv.ropa>0,[
    ['Mover todo',{min:4}],['Que se moje',{quita:'ropa'}]],3],
  b_butaca:['La silla cómoda','Hay una butaca al lado del fuego. Txomin la ha puesto ahí a propósito.','corral',e=>e.n>=6,[
    ['Ni mirarla',{animo:2}],['Un minuto',{min:1,piernas:2,silla:1}]]],
  b_pregunta:['Txomin pregunta','«¿Qué tal?». Lo pregunta delante de todos.','corral',e=>e.n>=6&&e.quedan>=3,[
    ['«Bien»',{todos:-3,segun:{ok:()=>byPeor()<45,cuando:'si mientes',si:{animo:-3,txt:'Se te nota.'},no:{txt:'Lo apunta.'}}}],['«Fatal»',{animo:3,todos:2},'Hay quien se sienta más recto.']]],
  b_masaje:['Un masaje de verdad','El fisio de otro equipo se ha quedado sin corredor.','corral',e=>e.caidos>0&&e.quedan>=2,[
    ['Aceptarlo',{min:6,piernas:2}],['Que atienda a otro',{animo:3,uno:6}]]],
  b_ampolla:['Ampolla','Está justo donde se dobla el dedo.','corral',e=>e.b.pies>=1,[
    ['Pincharla',{min:4,pies:-1}],['Otro calcetín encima',{min:1,quieto:1}]],2],
  b_dibujo:['Tu sobrina te ha hecho un dibujo','Sales tú, y un perro con cinco patas.','corral',e=>!e.noche&&e.n>=3,[
    ['Mirarlo despacio',{min:2,animo:12},'La quinta es la cola.'],['Guardarlo en el dorsal',{animo:6}]]],
  b_apuesta:['Una apuesta','En la barra dicen que no pasas de la próxima.','corral',e=>e.n>=8,[
    ['Que lo oigan: salir en cabeza',{piernas:-2,animo:8}],['Apostar por ti',{animo:5,luego:{cuando:'si la próxima vuelta pasa de 57 min',masDe:57,animo:-10}},'Diez euros. Nadie más se apunta.']]],
  b_trueque:['Trueque','Un rival te cambia sus calcetines secos por una cafeína.','corral',e=>e.b.inv.cafeina>0&&e.b.pies>=1&&e.quedan>=2,[
    ['Hecho',{pies:-1,quita:'cafeina'}],['No',{}]],2],
  b_cencerro:['El cencerro suena','Aún faltan {min} minutos. Solo lo has oído tú.','corral',e=>e.b.lucidez<45&&e.min>=2,[
    ['Preguntar',{min:1,lucidez:3},'Era una vaca.'],['Ir a la línea por si acaso',{descanso:1,animo:3}]],3],

  // Cuando quedáis pocos
  b_cinco:['Quedáis cinco','Nadie lo dice, pero todos han contado.','corral',e=>e.quedan===5,[
    ['Hablarlo',{animo:4,todos:4}],['Callar y mirar el suelo',{animo:-3,todos:-3}]],6],
  b_una_mas:['«Una más y lo dejo»','Te lo dice {rival}. Lo dijo hace cuatro vueltas.','corral',e=>e.quedan>=2&&e.quedan<=4,[
    ['«Yo no»',{rival:-6,piernas:-2}],['«Yo también»',{animo:4,rival:4},'Os reís. Ninguno de los dos se levanta aún.']],5],
  b_dormido:['Se ha sentado','{rival} tiene los ojos cerrados. Si nadie le dice nada, igual no sale.','corral',e=>e.quedan>=2&&e.quedan<=4,[
    ['Despertarle',{animo:10,sale:1},'Te da las gracias sin saber quién eres.'],['Mirar el cencerro',{animo:-8,azar:{p:1/3,cuando:'no sale',callado:1,si:{noSale:1},no:{}}}]],5],
  b_risa:['Os reís','De nada. De una piña. No podéis parar.','corral',e=>e.quedan===2,[
    ['Dejarte llevar',{min:1,animo:12,rival:12}],['Aprovechar para irte delante',{animo:-4,rival:-4}]],6],
  b_equipo:['Su equipo le pide que pare','Es el de {rival}. Lo oyes desde tu silla.','corral',e=>e.quedan===2,[
    ['Hacer como que no',{}],['Decirle que ha estado enorme',{azar:{p:1/4,cuando:'no sale',callado:1,si:{noSale:1},no:{rival:15}}}]],6],
  b_musica:['Txomin apaga la música','Quiere que oigáis solo los pasos del otro.','corral',e=>e.quedan===2,[
    ['Contar los tuyos',{lucidez:4}],['Contar los suyos',{animo:-3,oye:1}]],6],
};

// ── Entre semanas, en Ultratrail: [título, lo que se lee, cuándo, opciones] ───
// carga · cost · mental · base, encaje, estomago, nocturna (puntos de preparación)
const EVENTOS_UT={
  w_una:['Una uña menos','Se ha caído en la ducha.',u=>utCorridaEsteAnio(),[
    ['Reposo de bajadas',{encaje:-1,carga:-5}],['Esparadrapo',{carga:3}]]],
  w_jefe:['Han visto la clasificación en el trabajo','«¿Esto es lo que haces los fines de semana?».',u=>u.escalon!=='profesional'&&utCorridaEsteAnio(),[
    ['Contárselo todo',{mental:1,carga:2},'Te quedas a recuperar la hora.'],['«Más o menos»',{}]]],
  w_amanecer:['Una noche de prueba','Alguien propone subir a ver amanecer, un martes.',()=>true,[
    ['Ir',{nocturna:3,carga:5},'El miércoles bostezas en dos reuniones.'],['El miércoles se trabaja',{carga:-3}]]],
  w_nevera:['La nevera','Comes de pie, de noche, sin saber qué.',()=>true,[
    ['Dejar cosas preparadas',{cost:20,estomago:2}],['Que sea lo que toque',{carga:2},'Aceitunas y un yogur.']]],
  w_mochila:['Un veterano vende su mochila','Lleva doce ultras cosidas.',()=>true,[
    ['Comprarla',{cost:60,mental:1},'Huele a las doce.'],['Pedirle que te cuente una',{base:1,encaje:1},'Te cuenta tres.']]],
  w_perro:['No te reconoce el perro','Has vuelto con barro hasta los ojos.',()=>true,[
    ['Una tarde en casa',{carga:-6}],['Llevártelo mañana',{base:1,carga:3}]]],
};
function utCorridaEsteAnio(){const u=G.ut;return u.historial.some(h=>h.t===u.temporada&&h.kind==='finisher');}

// ── Cuántos salen (medido con tests/simula-eventos.js) ───
const SUCESOS_ULTRA={preparacion:3,'100k':4,'100m':5.5};   // por carrera, de media
const SUCESO_RIVAL=100;                                  // segundos que cuesta uno de media: a los demás también les pasan
const SUCESOS_BY={vuelta:0.12,corral:0.11};              // en cada una: uno cada cuatro o cinco vueltas
const SUCESOS_SALIDA=0.35;                               // en una de cada tres salidas
const SUCESOS_UT=0.3;                                    // al volver al plan; como mucho uno por temporada

// ── Lo que hace una opción, en palabras ─
const horasTxt=h=>h===0.5?'media hora de luz':h+' h de luz';
function dosTxt(x,f){const si=f(x.si||{}),no=f(x.no||{}),cuando=x.p?vecesDe(x.p)+' '+x.cuando:x.cuando;return cuando+(si?': '+si:'')+(no?'; si no, '+no:'');}
const conSigno=(v,que)=>v?masMenos(v)+' '+que:'';
// Lo que no cambiaría nada no se promete: el estómago que ya va bien no mejora
function efectosUltra(o){
  const c=ultraCarrera(),L=[o.cost?'−'+fmtEur(o.cost):'',o.tiempo?(o.tiempo>0?'+':'ganas ')+fmt(Math.abs(o.tiempo)):'',conSigno(o.energia,'energía'),conSigno(o.agua,'hidratación'),conSigno(o.piernas,'piernas'),conSigno(o.lucidez,'lucidez'),
    o.estomago>0&&c.estomago<2?'el estómago empeora':o.estomago<0&&c.estomago>0?'el estómago mejora':'',o.pies>0?'los pies empeoran un punto':o.pies<0?'los pies mejoran un punto':'',
    o.luz?(o.luz>0?'ahorras ':'gastas ')+horasTxt(Math.abs(o.luz)):'',o.mediobaston?'los bastones ayudan la mitad hasta la meta':'',o.puesto?'adelantas un puesto':'',o.mental?masMenos(o.mental)+' Mental, para siempre':'',
    o.sinBolsa?'en la bolsa de vida no tendrás ni calcetines ni batería':''].filter(Boolean);
  if(o.azar)L.push(dosTxt(o.azar,efectosUltra));
  return L.join(', ');
}
// En el corral los minutos se gastan («4 min»); en la vuelta, se suman («+1 min»)
function efectosBy(o,corral){
  const L=[o.cost?'−'+fmtEur(o.cost):'',o.min?(corral?o.min+' min':conSigno(o.min,'min')):'',conSigno(o.energia,'energía'),conSigno(o.piernas,'piernas'),conSigno(o.lucidez,'lucidez'),conSigno(o.animo,'ánimo'),
    o.pies>0?'los pies empeoran un punto':o.pies<0?'los pies mejoran un punto':'',o.quieto?'en la próxima vuelta no empeoran':'',o.quita?(o.quita==='ropa'?'una muda limpia menos':'una cafeína menos'):'',
    o.descanso?'pierdes el descanso que te queda':'',o.silla?'con el cuerpo vacío, puede que no te levantes':'',o.sitio?'un minuto más de descanso cada cinco vueltas':'',
    o.todos?conSigno(o.todos,'ánimo a los demás'):'',o.uno?conSigno(o.uno,'ánimo a un rival'):'',o.rival?conSigno(o.rival,'ánimo a {rival}'):'',o.sale?'sale seguro':'',o.oye?'sabes cuánto le queda':''].filter(Boolean);
  if(o.luego)L.push(o.luego.cuando+', '+efectosBy({min:o.luego.min,piernas:o.luego.piernas,animo:o.luego.animo}));
  for(const x of [o.azar,o.segun])if(x)L.push(dosTxt(x,y=>efectosBy(y,corral)));
  return L.join(', ');
}
function efectosUt(o){
  return [o.cost?'−'+fmtEur(o.cost):'',o.carga?'carga '+masMenos(o.carga):'',conSigno(o.mental,'Mental'),...UT_PREPS.map(([k,l])=>o[k]?l+' '+masMenos(o[k]):'')].filter(Boolean).join(', ');
}

// ── Montar uno para pintarlo ────────────
// Devuelve {id, title, desc, choices:[{i, text, cost, no}]}: i es el número de la opción en la tabla y `no`, por qué no se puede.
// Sin dinero que gastar (el backyard suelto), las opciones que cuestan no salen.
function montaSuceso(id,[title,desc],ops,nombra,efectos,dinero,falta){
  const L=ops||SEGUIR;
  return {id,title:nombra(title),desc:nombra(desc),choices:L.map(([l,o],i)=>({i,o,l})).filter(x=>!(x.o.cost&&dinero==null)).map(({i,o,l})=>({i,cost:o.cost||0,
    text:L.length>1?`${nombra(l)} (${nombra(efectos(o))||'sin coste'})`:l,no:o.cost&&dinero<o.cost?'No te llega':falta?falta(o):''}))};
}
const textoSalida=id=>{const m=SALIDA_TXT[id],x=m?null:MANANA.find(e=>e.id===id);return m||[x.title,x.desc];};
const cuentaDinero=o=>!!(o.cost||(o.azar&&(o.azar.si.cost||o.azar.no.cost)));
// Lo que ganas tiene que caberte: «+12 lucidez» con 98 sería mentira
const cabeEn=(o,tengo)=>[o,...(o.azar?[o.azar.si,o.azar.no]:[])].every(x=>['energia','agua','piernas','lucidez','animo'].every(k=>!(x[k]>0)||tengo[k]==null||tengo[k]+x[k]<=106));
const fraseDe=(l,fin,txt,ef)=>[/[.»?!]$/.test(l)?l:l+'.',fin,txt,enFrase(ef)].filter(Boolean).join(' ');

// ══ LA ULTRA ════════════════════════════
function ultraDelante(c){return c.rivales.filter(x=>!x.out&&x.time<G.time).sort((a,b)=>b.time-a.time)[0]||null;}
function ultraEntorno(){
  const c=ultraCarrera(),race=G.selectedRaces[0],b=race.bloques[c.bloque-1]||race.bloques[0],s=race.bloques[c.bloque]||b,hora=(c.salida+G.time/3600)%24,[cae,sale]=ultraLuz(c.month),tras=(h,x)=>(h-x+24)%24;
  return {c,b,s,hora,noche:ultraEsNoche(c),pct:c.bloque?b.km[1]/race.km:0,km:c.bloque?b.km[1]:0,horas:Math.floor(G.time/3600),luz:race.noches?c.frontal.horas:0,ultimo:c.bloque===race.bloques.length-1,
    margen:ultraMargen(),gente:!c.solo,dinero:G.gameMode==='ultratrail',raso:['calor','frio'].includes(c.tiempo),conocido:(ultraReco(c,s.sector)||0)>=2,
    trasOcaso:tras(hora,cae),antesAlba:tras(sale,hora),trasAlba:tras(hora,sale)};
}
function candidatosUltra(){
  const e=ultraEntorno(),r=G.runner,tengo={energia:r.energy,agua:r.hydration,piernas:r.legs,lucidez:e.c.lucidez};
  return Object.entries(EVENTOS_ULTRA).filter(([,[,,si,ops]])=>si(e)&&(ops||[]).every(([,o])=>cabeEn(o,tengo))).map(([id,[,,,,peso]])=>({id,peso:peso||1}));
}
// Antes de salir. La de los calcetines, el dorsal… sale de MANANA; la bolsa, solo si hay bolsa
function candidatosSalidaUltra(){
  const c=ultraCarrera(),bolsa=G.selectedRaces[0].bloques.some(b=>b.fin==='bolsa_vida');
  return Object.entries(SALIDA_ULTRA).filter(([id,ops])=>(id!=='su_bolsa'||bolsa)&&(G.gameMode==='ultratrail'||!(ops||[]).some(([,o])=>cuentaDinero(o)))).map(([id])=>({id,peso:id==='su_bolsa'?2:1,c}));
}
// ¿Pasa algo? Lo llaman los botones de salir y de seguir, una vez por bloque. Deja el suceso en la carrera
function ultraPasaAlgo(salida){
  const c=ultraCarrera();if(!c||c.fin||c.evento||c.sueno||(salida&&c.solo))return null;
  const f=window.devTake?.(salida?'ultraSalida':'ultraEvento')?.replace('ultra:','');   // DEV: armado desde el panel
  const cuantos=SUCESOS_ULTRA[G.selectedRaces[0].tipo]||SUCESOS_ULTRA['100k'],p=salida?SUCESOS_SALIDA:cuantos/(G.selectedRaces[0].bloques.length-1);
  if(!f&&Math.random()>=p)return null;
  const e=f?{id:f}:sorteaEvento(salida?'ultra_salida':'ultra',salida?candidatosSalidaUltra():candidatosUltra());
  c.evento=e?{id:e.id}:null;
  return c.evento;
}
// Lo que un rival pierde por bloque en sus cosas: así un suceso no te deja peor que antes frente a ellos
function ultraSucesoRival(){const r=G.selectedRaces[0];return Math.round((SUCESOS_ULTRA[r.tipo]||SUCESOS_ULTRA['100k'])/(r.bloques.length-1)*SUCESO_RIVAL*2*Math.random());}
const opsUltra=id=>id in SALIDA_ULTRA?SALIDA_ULTRA[id]:EVENTOS_ULTRA[id][3];
function montaUltra(id){
  const e=ultraEntorno(),nombra=t=>yo(t).replace('{km}',e.km).replace('{horas}',e.horas);
  return montaSuceso(id,id in SALIDA_ULTRA?textoSalida(id):EVENTOS_ULTRA[id],opsUltra(id),nombra,efectosUltra,G.gameMode==='ultratrail'?G.ut.dinero:null);
}
function aplicaUltra(o){
  const c=ultraCarrera(),r=G.runner,suma=(k,v)=>{if(v)r[k]=acota(r[k]+v,0,Math.max(100,r[k]));},ef=efectosUltra({...o,azar:null});
  if(o.cost)utMov('En carrera',-Math.min(o.cost,Math.max(0,G.ut.dinero)));
  if(o.tiempo)G.time=Math.max(0,G.time+o.tiempo);
  suma('energy',o.energia);suma('hydration',o.agua);suma('legs',o.piernas);
  if(o.lucidez)c.lucidez=acota(c.lucidez+o.lucidez,0,100);
  if(o.estomago)c.estomago=acota(c.estomago+o.estomago,0,2);
  if(o.pies)c.pies=acota(c.pies+o.pies,0,3);
  if(o.luz)c.frontal.horas=Math.max(0,c.frontal.horas+o.luz);
  if(o.mediobaston&&c.material)c.material.bastones=0.5;
  if(o.puesto){const x=ultraDelante(c);if(x)x.time=G.time+30;}
  if(o.mental)r.stats.mental=Math.min(100,(r.stats.mental||50)+o.mental);
  if(o.sinBolsa)c.sinBolsa=true;
  const y=o.azar?aplicaUltra(Math.random()<o.azar.p?o.azar.si:o.azar.no):{txt:'',ef:''},calla=o.azar&&o.azar.callado;
  return {txt:[o.txt,calla?'':y.txt].filter(Boolean).join(' '),ef:[ef,calla?'':y.ef].filter(Boolean).join(', ')};
}
// Resuelve el que está pendiente con la opción i de la tabla. Devuelve si se ha podido
function ultraDecide(i){
  const c=ultraCarrera(),ev=c&&c.evento;if(!ev)return false;
  const ops=opsUltra(ev.id)||SEGUIR,x=ops[i],m=montaUltra(ev.id),op=m.choices.find(y=>y.i===i);if(!x||!op||op.no)return false;
  c.evento=null;
  const {txt,ef}=aplicaUltra(x[1]);
  if(ops.length>1){ultraLog(fraseDe(yo(x[0]),x[2]?yo(x[2]):'',txt?yo(txt):'',ef));c.log[c.log.length-1].ev=1;}
  return true;
}

// ══ EL BACKYARD ═════════════════════════
const byPeor=()=>Math.min(G.by.piernas,G.by.energia,G.by.lucidez,G.by.animo);
function byEntorno(donde){
  const b=G.by,n=b.lap,vivos=byVivos(),mira=donde==='vuelta'?n:n+1;
  return {b,n,vivos,quedan:vivos.length+1,caidos:b.rivals.length-vivos.length,noche:byEsNoche(mira),alba:byHora(n)===byLuz()[1],min:b.corral,
    llueve:b.meteo.llueve&&mira>=b.meteo.rainFrom&&mira<=b.meteo.rainTo};
}
// Los minutos que puede costar una opción en el peor caso: nadie se queda fuera por un suceso
const minDe=o=>(o.min||0)+(o.azar?Math.max(o.azar.si.min||0,o.azar.no.min||0):0);
function candidatosBy(donde){
  const e=byEntorno(donde),b=e.b;
  if(donde==='salida')return Object.entries(SALIDA_BY).filter(([,ops])=>b.ut||!(ops||[]).some(([,o])=>o.azar&&cuentaDinero(o))).map(([id])=>({id,peso:id==='sb_sitio'?2:1}));
  return Object.entries(EVENTOS_BY).filter(([,[,,d,si,ops]])=>d===donde&&e.quedan>1&&si(e)&&(ops||[]).every(([,o])=>cabeEn(o,b))
    &&(donde==='vuelta'?(ops||[]).every(([,o])=>b.lastLap+minDe(o)<59.5):!ops||ops.filter(([,o])=>minDe(o)<=b.corral).length>1)).map(([id,[,,,,,peso]])=>({id,peso:peso||1}));
}
// La memoria del reto suelto vive en el navegador: no tiene partida donde quedarse
function byMemoria(){if(!G.by.ut&&!((G.memoria||{}).backyard)){const m=LS.json('by_memoria',null);if(m&&typeof m==='object')G.memoria={...G.memoria,...m};}}
function byGuardaMemoria(){if(!G.by.ut)LS.set('by_memoria',JSON.stringify({backyard:memoriaDe('backyard'),backyard_salida:memoriaDe('backyard_salida')}));}
// donde: salida · vuelta (al acabarla) · corral (al entrar). Lo llaman los botones y la rutina
function byPasaAlgo(donde){
  const b=G.by;if(!b||b.result||b.evento)return null;
  byMemoria();
  const f=window.devTake?.({salida:'bySalida',vuelta:'byVuelta',corral:'byCorral'}[donde])?.replace('by:','');   // DEV
  if(!f&&Math.random()>=(donde==='salida'?SUCESOS_SALIDA:SUCESOS_BY[donde]))return null;
  const e=f?{id:f}:sorteaEvento(donde==='salida'?'backyard_salida':'backyard',candidatosBy(donde));
  if(!e)return null;
  b.evento=bySuceso(e.id,donde);byGuardaMemoria();byGuardar();
  return b.evento;
}
// De quién habla, y quien lo deja en mitad de la vuelta: el que menos aguantaba
function bySuceso(id,donde){
  const vivos=byVivos(),con=vivos.filter(x=>x.name&&!x.noSale),r=con[Math.floor(Math.random()*con.length)],nombra=/\{rival\}|"(rival|noSale|oye)"/.test(JSON.stringify(EVENTOS_BY[id]||''));
  if(id==='b_sentado'&&vivos.length)vivos.slice().sort((a,b)=>a.cap-b.cap)[0].noSale=true;
  return {id,donde,rival:nombra&&r?r.id:null};
}
const opsBy=id=>id in SALIDA_BY?SALIDA_BY[id]:EVENTOS_BY[id][4];
const byRivalDe=ev=>G.by.rivals.find(r=>r.id===ev.rival)||null;
function byNombra(ev){const b=G.by,r=byRivalDe(ev);return t=>yo(t).replace(/\{rival\}/g,esc(r?.name||'tu rival')).replace('{n}',b.lap).replace('{km}',Math.round(b.lap*BY_KM_VUELTA)).replace('{min}',b.corral).replace('{hora}',byHoraTxt(b.lap+1));}
function montaBy(ev){
  const b=G.by,falta=o=>ev.donde==='corral'&&minDe(o)>b.corral?'No te da tiempo':'';
  return montaSuceso(ev.id,ev.id in SALIDA_BY?textoSalida(ev.id):EVENTOS_BY[ev.id],opsBy(ev.id),byNombra(ev),o=>efectosBy(o,ev.donde==='corral'),b.ut?G.ut.dinero:null,falta);
}
// Lo que se oye en los pasos de un rival: lo que le queda de verdad
function byPasos(r){const q=r?r.cap-G.by.lap:0;return q<3?'Arrastra un pie. No le quedan muchas.':q<9?'Pisa más fuerte con uno que con otro. Aún le quedan unas cuantas.':'Suena como en la primera vuelta.';}
function aplicaBy(o,ev){
  const b=G.by,r=byRivalDe(ev),ef=efectosBy({...o,azar:null,segun:null},ev.donde==='corral'),mueve=(x,v)=>{x.animo=byClamp(x.animo+v);};let txt=o.txt||'';
  if(o.cost&&b.ut)utMov('En el backyard',-Math.min(o.cost,Math.max(0,G.ut.dinero)));
  if(o.min){
    if(ev.donde==='vuelta'){const antes=`Vuelta ${b.lap} en ${byMinSeg(b.lastLap)}.`;b.lastLap+=o.min;const x=b.log.find(y=>y.t===antes);if(x)x.t=`Vuelta ${b.lap} en ${byMinSeg(b.lastLap)}.`;}
    else b.corral=Math.max(0,b.corral-o.min);
  }
  if(o.descanso)b.corral=0;
  for(const k of ['energia','piernas','lucidez','animo'])if(o[k])b[k]=byClamp(b[k]+o[k]);
  if(o.pies)b.pies=acota(b.pies+o.pies,0,3);
  if(o.quieto)b.piesQuietos=b.lap+1;
  if(o.quita)b.inv[o.quita]=Math.max(0,b.inv[o.quita]-1);
  if(o.sitio)b.sitio=o.sitio;
  if(o.todos)byVivos().forEach(x=>mueve(x,o.todos));
  if(o.uno){const v=byVivos();if(v.length)mueve(v[Math.floor(Math.random()*v.length)],o.uno);}
  if(o.rival&&r)mueve(r,o.rival);
  if(o.sale&&r)r.sale=true;
  if(o.noSale&&r)r.noSale=true;
  if(o.oye)txt=byPasos(r);
  if(o.luego)b.luego=[...(b.luego||[]),{min:o.luego.min||0,piernas:o.luego.piernas||0,animo:o.luego.animo||0,masDe:o.luego.masDe||0}];
  if(o.silla&&bySeQueda())return {txt:'',ef:'',silla:true};
  const x=o.azar||o.segun,y=x?aplicaBy((o.azar?Math.random()<o.azar.p:o.segun.ok())?x.si:x.no,ev):{txt:'',ef:''},calla=x&&x.callado;
  return {txt:[txt,calla?'':y.txt].filter(Boolean).join(' '),ef:[ef,calla?'':y.ef].filter(Boolean).join(', ')};
}
// Devuelve false, true o 'silla' (te sentaste y no te levantas: la tirada ha terminado)
function byDecide(i){
  const b=G.by,ev=b&&b.evento;if(!ev)return false;
  const ops=opsBy(ev.id)||SEGUIR,x=ops[i],op=montaBy(ev).choices.find(y=>y.i===i);if(!x||!op||op.no)return false;
  const nombra=byNombra(ev);
  b.evento=null;
  const {txt,ef,silla}=aplicaBy(x[1],ev);
  if(silla)return 'silla';
  if(ops.length>1){byLog(fraseDe(nombra(x[0]),x[2]?nombra(x[2]):'',txt?nombra(txt):'',nombra(ef)));b.log[b.log.length-1].ev=1;}
  return true;
}

// ══ ENTRE SEMANAS ═══════════════════════
function utPasaAlgo(){
  const u=G.ut;if(!u||u.evento||u.final||u.retirado)return null;
  const f=window.devTake?.('utEntre');   // DEV
  if(!f&&(u.huboSuceso===u.temporada||Math.random()>=SUCESOS_UT))return null;
  if(!f)pasaVez('ut_entre');
  const e=f?{id:f}:sorteaEvento('ut_entre',Object.entries(EVENTOS_UT).filter(([,[,,si]])=>si(u)).map(([id])=>({id,peso:1})));
  if(!e)return null;
  u.huboSuceso=u.temporada;u.evento={id:e.id};
  return u.evento;
}
function montaUt(id){return montaSuceso(id,EVENTOS_UT[id],EVENTOS_UT[id][3],yo,efectosUt,G.ut.dinero);}
function utDecide(i){
  const u=G.ut,ev=u&&u.evento;if(!ev)return false;
  const x=EVENTOS_UT[ev.id][3][i],m=montaUt(ev.id),op=m.choices.find(y=>y.i===i);if(!x||!op||op.no)return false;
  const o=x[1];u.evento=null;
  if(o.cost)utMov(m.title,-o.cost);
  if(o.carga)u.carga=acota(u.carga+o.carga,0,100);
  if(o.mental)G.runner.stats.mental=Math.min(100,(G.runner.stats.mental||50)+o.mental);
  UT_PREPS.forEach(([k])=>{if(o[k])u.prep[k]=acota(u.prep[k]+o[k],0,100);});   // tal cual lo dice el botón, sin rendimiento decreciente
  G.runner.stats.nutricion=Math.round(u.prep.estomago);
  utDiario(m.title+'. '+fraseDe(x[0],x[2],'',efectosUt(o)));
  return true;
}

// ══ LAS PANTALLAS ═══════════════════════
function sucesoHTML(etiqueta,m,fn){
  return `<div class="pz-tarjeta">
    <div class="pz-etiqueta acento">${etiqueta}</div>
    <div class="pz-titulo" style="font-size:22px;margin-top:8px">${m.title}</div>
    <p class="pz-sub" style="color:var(--ink);line-height:1.6">${m.desc}</p>
    ${m.choices.map(c=>`<button class="pz-opcion sin-check${c.no?' pz-bloqueado':''}" ${c.no?'disabled':`onclick="${fn}(${c.i})"`}>${opcionHTML(c.text)}${c.no?motivoHTML(c.no):''}</button>`).join('')}
  </div>`;
}
function renderUtEvento(){
  const el=$main();hideChrome();
  const c=ultraCarrera();if(!c||!c.evento){G.screen=!c?'utPre':c.fin?'utFin':c.enBolsa?'utBolsa':'utBloque';render();return;}
  el.innerHTML=`<div class="pz">${utCabecera()}${sucesoHTML(c.bloque&&!(c.evento.id in SALIDA_ULTRA)?`Por ${esc(G.selectedRaces[0].bloques[c.bloque-1].sector)}`:'Antes de la salida',montaUltra(c.evento.id),'utElige')}${utEstado()}</div>`;
}
window.utElige=i=>{if(!ultraDecide(i))return;G.screen=ultraCarrera().enBolsa?'utBolsa':'utBloque';utGuardarCarrera();render();window.scrollTo(0,0);};
function renderByEvento(){
  const el=$main();hideChrome();
  const b=G.by;if(!b||!b.evento){G.screen=!b?'byPre':b.phase==='corral'?'byCorral':b.phase==='loop'?'byLoop':'byBell';render();return;}
  const d=b.evento.donde,quedan=byVivos().length+1;
  el.innerHTML=`<div class="pz">
    <div class="pz-cab-carrera"><div class="pz-cab-fila"><span class="pz-cab-nombre">${d==='salida'?BY_EVENTOS[b.dif].label:`Vuelta ${b.lap}`} · ${quedan} en pie</span><span class="pz-cab-dato">${d==='corral'?`${b.corral} min`:d==='vuelta'?byMinSeg(b.lastLap):byHoraTxt(1)}</span></div></div>
    ${sucesoHTML({salida:'Antes de la salida',vuelta:'En la vuelta',corral:'En el corral'}[d],montaBy(b.evento),'byElige')}${byPanelEstado()}</div>`;
}
window.byElige=i=>{
  const b=G.by,d=b?.evento?.donde,r=byDecide(i);if(!r)return;
  if(r==='silla'){byTerminar();byIr('byEnd');return;}
  byGuardar();byIr(d==='vuelta'?'byLoop':d==='corral'?'byCorral':'byBell');
};
function renderUtEntre(){
  const el=$main();hideChrome();
  const u=G.ut;if(!u||!u.evento){G.screen=u?'utHub':'utNueva';render();return;}
  el.innerHTML=`<div class="pz">
    <div class="ut-top"><span><b>Ultratrail</b> · Temporada ${u.temporada}</span><span>Semana ${u.semana}</span></div>
    ${sucesoHTML('Entre semanas',montaUt(u.evento.id),'utEntreElige')}
    <div class="pz-efectos">Dinero ${fmtEur(u.dinero)} · carga ${Math.round(u.carga)} %</div></div>`;
}
window.utEntreElige=i=>{if(!utDecide(i))return;G.screen='utHub';autoSave();render();window.scrollTo(0,0);};
// Lo que hiciste, para la pantalla que no enseña el diario (el corral y la bolsa de vida)
function sucesoRecienteHTML(log,vale){const x=log[log.length-1];return x&&x.ev&&vale(x)?`<div class="narrative-item">${esc(x.t)}</div>`:'';}

Object.assign(MODE_ROUTES.ultra,{utEvento:renderUtEvento});
Object.assign(MODE_ROUTES.ultratrail,{utEntre:renderUtEntre});
Object.assign(MODE_ROUTES.backyard,{byEvento:renderByEvento});
