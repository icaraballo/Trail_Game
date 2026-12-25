// ══════════════════════════════════════════════════════════════════
//  MODO CANICROSS
// ══════════════════════════════════════════════════════════════════

const CN_BREED_MODS={
  husky:   {speed:-5,  stamina:15, label:'Husky Siberiano', desc:'Resistencia larga distancia. Débil en calor.'},
  vizsla:  {speed:15,  stamina:-10,label:'Vizsla',          desc:'Velocidad en tramos cortos. Se agota rápido.'},
  malinois:{speed:10,  stamina:5,  sinEntreno:12, label:'Malinois',   desc:'Rápido y fuerte. Necesita entrenar: si un mes no lo hace, se estresa.'},
  mestizo: {speed:0,   stamina:0,  label:'Mestizo',         desc:'Equilibrado. Sin pico en nada.'},
};
const CN_ENTRENO_MIN=8;   // horas al mes (el perro solo o juntos) por debajo de las que un malinois se estresa

// ── LOS EVENTOS DE CARRERA (RC-94 y RC-75, v122; 44 más en la v138, RC-216) ─────
// Cada uno pide su sitio con `si(rs,seg)`: antes la nieve salía a 8 °C y la cuesta, en llano.
// Lo que hacen, el suceso o cada una de sus opciones:
//   timeLoss (segundos; en negativo, ganados) · piernas (las tuyas) · bondMod (vínculo) · syncMod (sincronía) · fatiga y
//   salud (del perro) · mentalMod (tu Mental, para siempre) · seguidores · ritmo {mult,tramos} (los tramos siguientes) ·
//   descalzo (acaba sin escarpines) · lesion · injuryRisk · retire
//   azar {p,si,no}: a suertes · segun {orden|fia,si,no}: si sabe esa orden, o si se fía de ti
// El texto y la opción (`l`) solo cuentan lo que pasa: el efecto lo escribe cnEfectos(), y así el botón no puede mentir.
// Y del perro se cuenta lo que hace, nunca lo que siente. `dice`: cómo acabó, cuando podía acabar de dos maneras.
// `propio`: de ese suelo, tiempo o raza; pesa el doble. `distrae`: la orden «Deja» lo corta. `cada`: carreras que espera.
const CN_AGOTADO=65;   // de fatiga: a partir de aquí el perro no pide apretar (a 100 se para)
const cnFatigaHoy=rs=>(Number((cnActiveDog()||{}).fatigue)||0)+(rs.fatigueGained||0);
const cnQuedan=rs=>(rs.numSegs||0)-(rs.currentSeg||0)-1;   // tramos que faltan después de este
const cnSuelo=rs=>cnSegSurface(rs,rs.currentSeg||0);
const cnPisa=(rs,...s)=>s.includes(cnSuelo(rs));
const cnLlueve=rs=>(rs.weatherTimeline||[])[rs.currentSeg||0]==='lluvia';
const cnHaceCalor=rs=>{const t=cnSegTemp(rs,rs.currentSeg||0);return t>=12||t>cnComfort(cnActiveDog()).max;};
const cnDescalzo=rs=>!(rs.pack&&rs.pack.booties);
const cnEsRaza=r=>(cnActiveDog()||{}).breed===r;
// Cojear pide un motivo: piedra, nieve, cansancio o una lesión de esta temporada. Y una vez por carrera, no dos
const cnMotivoCojera=rs=>(cnFatigaHoy(rs)>50||cnPisa(rs,'piedra','nieve')||(cnActiveDog()||{}).injuryT===(G.cnSeason||1))
  &&!(rs.eventLog||[]).some(x=>x.event&&['cojera','coj_grave'].includes(x.event.id));
// El último perro tuyo que vive con una familia, y la primera carrera del que corre ahora
function cnConFamilia(){return cnDogs().filter(x=>x.retired&&x.destiny==='familia').pop()||null;}
function cnPrimeraCarrera(){const d=cnActiveDog();return ((G.cnRaceResults||[]).find(r=>d&&r.dogId===d.id)||{}).raceId;}

const CN_EVENTS_POS=[
  {id:'mirada',  text:'[DOG] se gira a mirarte en el km [KM].', bondMod:5, mentalMod:1},
  {id:'ritmo',   text:'Lleváis el mismo ritmo sin esfuerzo.', bondMod:8, ritmo:{mult:0.96,tramos:1}, si:rs=>(rs.sync||0)>=60},
  {id:'rival',   text:'[DOG] ladra al pasar junto a otro equipo.', bondMod:4, mentalMod:1, si:rs=>cnRivalCerca(rs)},
  {id:'cuesta',  text:'[DOG] te arrastra cuesta arriba sin que se lo pidas.', piernas:10, bondMod:5, propio:true, si:(rs,seg)=>seg.type==='climb'},
  {id:'nieve',   text:'[DOG] encuentra nieve sin pisar y se revuelca en ella.', bondMod:6, propio:true, si:rs=>cnPisa(rs,'nieve')},
  {id:'cn_tronco',  text:'Hay un tronco cruzado en la senda. [DOG] lo salta. Tú, casi.', bondMod:5, si:rs=>!cnPisa(rs,'pista')},
  {id:'cn_recta',   text:'Pista recta, y la línea tensa como una cuerda.', bondMod:4, ritmo:{mult:0.96,tramos:1}, si:(rs,seg)=>seg.type==='flat'&&cnPisa(rs,'pista')},
  {id:'cn_trazada', text:'[DOG] elige la trazada seca, y tú vas detrás.', piernas:6, bondMod:2, propio:true, si:rs=>cnPisa(rs,'barro')},
  {id:'cn_pasada',  text:'Adelantáis a tres equipos en la misma cuesta. [DOG] no mira a ninguno.', bondMod:5, mentalMod:1, propio:true, si:(rs,seg)=>seg.type==='climb'&&cnRivalCerca(rs)},
  {id:'cn_resbalas',text:'Resbalas. [DOG] se para en seco y te mira hasta que te levantas.', bondMod:7, si:rs=>cnPisa(rs,'barro','nieve','hierba','piedra')},
  {id:'cn_rebano',  text:'Pasáis junto a un rebaño. [DOG] gira una oreja, y nada más.', bondMod:5, propio:true, si:rs=>cnPisa(rs,'hierba','tierra')&&cnSabe('leaveit')},
  {id:'cn_niebla',  text:'La niebla no deja ver la curva. [DOG] ya la está tomando.', bondMod:6, ritmo:{mult:0.96,tramos:1}, si:(rs,seg)=>seg.type!=='flat'&&cnSegTemp(rs,rs.currentSeg||0)<=8},
  {id:'cn_rodilla', text:'En el puesto, [DOG] bebe y apoya la cabeza en tu rodilla.', bondMod:5, piernas:4, propio:true, si:(rs,seg)=>!!seg.aid},
  {id:'cn_nina',    text:'Una niña pregunta cómo se llama [DOG]. Cuando ya estáis lejos, lo grita.', bondMod:3, mentalMod:1},
  {id:'cn_zancada', text:'[DOG] coge tu ritmo en la primera zancada.', bondMod:4, piernas:4, propio:true, si:rs=>!rs.currentSeg},
  {id:'cn_palmada', text:'Alguien de otro equipo te da una palmada. «Vaya perr{o|a}».', mentalMod:1, seguidores:40},
  {id:'cn_manta',   text:'Un perro viejo os ve pasar desde una manta. [DOG] le mira a él.', bondMod:5},
  {id:'cn_canta',   text:'En la salida, [DOG] empieza a aullar, y le contestan otros nueve.', bondMod:5, propio:true, si:rs=>cnEsRaza('husky')&&!rs.currentSeg},
  {id:'cn_mestizo', text:'Te preguntan de qué raza es. Contestas la verdad: de todas.', mentalMod:1, bondMod:2, si:()=>cnEsRaza('mestizo')},
];
const CN_EVENTS_NEG=[
  {id:'olor', distrae:true, text:'[DOG] se para en seco: huele algo.', decision:true,
   options:[{l:'Esperar con calma',bondMod:2,timeLoss:15},{l:'Tirar de la línea',bondMod:-4}]},
  {id:'cojera', cada:4, text:'[DOG] cojea un poco. ¿Sigues o bajas el ritmo?', decision:true, si:cnMotivoCojera,
   options:[{l:'Seguir igual',bondMod:-8,injuryRisk:true},{l:'Bajar el ritmo',bondMod:4,timeLoss:120}]},
  {id:'dessinc', text:'No vais a una: el arnés tira a cada paso.', bondMod:-5, si:rs=>(rs.sync||0)<50&&(rs.currentSeg||0)>=1},
  {id:'cn_nudo', text:'La línea del equipo de al lado y la vuestra son ahora un nudo.', decision:true, si:rs=>!rs.currentSeg||cnRivalCerca(rs),
   options:[{l:'Parar los dos y soltarlo',timeLoss:20,bondMod:1},{l:'Pasar por debajo sin parar',piernas:-4,azar:{p:0.5,si:{timeLoss:20,dice:'El nudo se cierra, y hay que parar igual.'},no:{dice:'Pasas limpio.'}}}]},
  {id:'cn_suelto', distrae:true, text:'Un perro suelto viene a saludar. Su dueño grita que no hace nada.', decision:true,
   options:[{l:'Ponerte en medio y andar',timeLoss:25,bondMod:4},{l:'Seguir corriendo',bondMod:-4}]},
  {id:'cn_conejo', distrae:true, text:'Se cruza un conejo, y la línea se tensa de lado.', decision:true, si:rs=>!cnPisa(rs,'pista'),
   options:[{l:'Ir detrás diez metros y volver',timeLoss:20,bondMod:2},{l:'Clavar los pies',piernas:-7}]},
  {id:'cn_ladra', distrae:true, text:'[DOG] ladra al equipo que vais a pasar.', decision:true, propio:true, si:rs=>cnRivalCerca(rs,1),
   options:[{l:'Esperar a que calle',timeLoss:15,bondMod:3},{l:'Pasar deprisa',piernas:-6}]},
  {id:'cn_hielo', text:'[DOG] se para a morderse una pata. Lleva bolas de hielo entre los dedos.', decision:true, propio:true, si:rs=>cnPisa(rs,'nieve')&&cnDescalzo(rs),
   options:[{l:'Quitárselas con la mano',timeLoss:30,bondMod:5},{l:'Seguir hasta el puesto',azar:{p:0.2,si:{lesion:'almohadillas',dice:'En el puesto le ven las almohadillas en carne viva.'},no:{dice:'El hielo se cae solo.'}}}]},
  {id:'cn_escarpin', text:'Falta un escarpín. Está atrás, en la nieve.', decision:true, propio:true, si:rs=>cnPisa(rs,'nieve')&&!cnDescalzo(rs),
   options:[{l:'Volver a por él',timeLoss:30},{l:'Quitarle los otros tres',timeLoss:10,bondMod:-2,descalzo:true}]},
  {id:'cn_arnes', text:'El arnés se ha movido. [DOG] lleva una tira en la axila.', decision:true,
   options:[{l:'Parar y ajustarlo',timeLoss:20,bondMod:3},{l:'Aguantar hasta la meta',bondMod:-3,salud:-5}]},
  {id:'cn_mosqueton', text:'Se ha abierto el mosquetón. [DOG] corre diez metros por delante, suelt{o|a}.', decision:true,
   options:[{l:'Llamar{le|la}',segun:{fia:true,si:{bondMod:6,dice:'Vuelve, y se pone a tu lado.'},no:{timeLoss:40,dice:'Da tres vueltas a un pino antes de dejarse coger.'}}},{l:'Correr hasta alcanzar{le|la}',timeLoss:-10,piernas:-9}]},
  {id:'cn_petardo', text:'Un petardo, lejos. [DOG] ha pegado la barriga al suelo.', decision:true, peso:()=>cnHasTrait(cnActiveDog(),'miedoso')?3:1,
   options:[{l:'Sentarte a su lado',timeLoss:40,bondMod:8},{l:'Trotar despacio para salir de ahí',timeLoss:10,bondMod:-3}]},
  {id:'cn_espiga', text:'[DOG] se para y levanta la pata. Hay una espiga entre los dedos.', decision:true, si:rs=>cnPisa(rs,'hierba','tierra')&&!cnLlueve(rs),
   options:[{l:'Sacarla',timeLoss:25,bondMod:4},{l:'Que la vean en el puesto',timeLoss:10,bondMod:-2}]},
  {id:'cn_caes', text:'Te caes. [DOG] sigue un metro más, y tú con él.', decision:true, propio:true, si:(rs,seg)=>seg.type==='descent'||cnPisa(rs,'barro'),
   options:[{l:'Soltar el cinturón',timeLoss:20},{l:'Aguantar y levantarte en marcha',piernas:-8}]},
];
// Raros, para que se recuerden. Los dos primeros, solo con mucho vínculo
const CN_EVENTS_RARE=[
  {id:'autopilot',    text:'[DOG] se adelanta a lo que vas a hacer.', ritmo:{mult:0.95,tramos:2}, piernas:8, propio:true, si:rs=>cnActiveDog().bond>=75&&(rs.sync||0)>=70},
  {id:'publico_rare', text:'El público os señala a los dos. Alguien grita vuestros dos nombres.', mentalMod:2, bondMod:5, propio:true, si:()=>cnActiveDog().bond>=75},
  {id:'cn_corzo',     cada:18, text:'Un corzo corre en paralelo a vosotros, al otro lado del arroyo. Dura seis segundos.', si:rs=>!cnPisa(rs,'pista')},
  {id:'cn_copos',     cada:12, text:'Empieza a nevar. [DOG] salta a por cada copo.', bondMod:6, propio:true, si:rs=>{const w=rs.weatherTimeline||[],i=rs.currentSeg||0;return w[i]==='nieve'&&w[i-1]!=='nieve';}},
  {id:'cn_primera',   cada:18, text:'Aquí corristeis vuestra primera carrera. [DOG] huele el mismo poste que entonces.', bondMod:8, propio:true, si:rs=>(cnActiveDog().races||0)>=1&&cnPrimeraCarrera()===rs.raceId},
  {id:'cn_familia',   cada:18, text:'Junto al camino está la familia que vive con [EX]. Le han traído. [DOG] y [EX] se huelen.', mentalMod:2, propio:true, si:()=>!!cnConFamilia()},
  {id:'cn_medalla',   cada:12, text:'En la meta, [DOG] se tumba encima de tus pies y no deja que te den la medalla.', bondMod:5, propio:true, si:rs=>cnQuedan(rs)===0},
  {id:'cn_teckel',    cada:18, text:'Os adelanta una mujer de setenta con un teckel. No volvéis a verlos.'},
];
const CN_EVENTS_SPECIAL=[
  {id:'ardilla',  distrae:true, text:'[DOG] ve una ardilla.', decision:true,
   options:[{l:'Dejar que mire',bondMod:3,timeLoss:15},{l:'Sujetar y seguir',bondMod:-3}]},
  {id:'arroyo',   text:'[DOG] encuentra un arroyo y bebéis los dos.', piernas:10, si:rs=>!cnPisa(rs,'pista')},
  {id:'espectad', text:'Los espectadores gritan tu nombre y el de [DOG].', mentalMod:1, bondMod:4, si:()=>cnActiveDog().bond<75},
  {id:'coj_grave',cada:12, text:'[DOG] cojea en el km [KM]. ¿Lo dejáis o seguís?', decision:true, si:cnMotivoCojera,
   options:[{l:'Dejar la carrera',retire:true,bondMod:2},{l:'Seguir',injuryRisk:true,injurySevere:true,bondMod:-3}]},
  {id:'cn_agacha', text:'A mitad de recta, [DOG] se agacha. No es para beber.', decision:true, si:rs=>((rs.currentSeg||0)+1)*2<=(rs.numSegs||0),
   options:[{l:'Esperar y recogerlo',timeLoss:25,bondMod:2},{l:'Recogerlo y dárselo a un voluntario',timeLoss:15,syncMod:-2}]},
  {id:'cn_charco', text:'El charco es del tamaño de una piscina. [DOG] va derech{o|a}.', decision:true, propio:true, si:rs=>cnLlueve(rs)||cnPisa(rs,'barro'),
   options:[{l:'Dentro los dos',piernas:-4,bondMod:5},{l:'Rodearlo tirando de la línea',timeLoss:10,bondMod:-3}]},
  {id:'cn_palo', distrae:true, text:'[DOG] ha cogido un palo. Mide un metro y ocupa todo el camino.', decision:true, si:rs=>!cnPisa(rs,'nieve'),
   options:[{l:'Dejar que lo lleve',timeLoss:10,bondMod:4},{l:'Quitárselo',bondMod:-2}]},
  {id:'cn_paso', text:'Os piden paso. «¡Por la izquierda!».', decision:true, propio:true, si:rs=>cnRivalCerca(rs,-1),
   options:[{l:'Apartarte y sujetar corto',timeLoss:10,syncMod:2},{l:'Mantener la línea',piernas:-4,azar:{p:0.5,si:{bondMod:-3,dice:'Pasan rozando, y la línea da un tirón.'},no:{dice:'Pasan por fuera, sin tocaros.'}}}]},
  {id:'cn_abrevadero', text:'[DOG] lleva la lengua muy larga. Hay un abrevadero a veinte metros del camino.', decision:true, propio:true, si:cnHaceCalor,
   options:[{l:'Ir',timeLoss:35,fatiga:-10},{l:'Esperar al puesto',fatiga:4}]},
  {id:'cn_sombra', text:'En la mitad del camino da el sol. La otra mitad tiene sombra y piedra.', decision:true, propio:true, si:rs=>cnHaceCalor(rs)&&!cnLlueve(rs),
   options:[{l:'Por la sombra, pisando piedra',piernas:-5},{l:'Por el sol, pisando tierra',fatiga:5}]},
  {id:'cn_talones', text:'La bajada tira de ti: detrás llevas los talones, y delante un motor.', decision:true, propio:true, si:(rs,seg)=>seg.type==='descent',
   options:[{l:'Pedirle «Despacio»',segun:{orden:'easy',si:{syncMod:5,dice:'Acorta el paso.'},no:{timeLoss:10,dice:'Sigue tirando igual, y frenas tú.'}}},{l:'Dejarte llevar',piernas:-9,ritmo:{mult:0.96,tramos:1}}]},
  {id:'cn_puente', text:'El puente es de rejilla, y se ve el río por los agujeros. [DOG] pone una pata y la quita.', decision:true, si:rs=>!cnPisa(rs,'pista'),
   options:[{l:'Pasar tú primero, agachad{o|a}',mio:true,timeLoss:20,bondMod:6},{l:'Coger{le|la} en brazos',piernas:-8,bondMod:2},{l:'Cruzar el río a pie',piernas:-4,fatiga:4}]},
  {id:'cn_bocadillo', text:'Un espectador tenía un bocadillo en la mano. Ya no. [DOG] mastica.', decision:true,
   options:[{l:'Pedir perdón y reírte',timeLoss:15,seguidores:60},{l:'Seguir como si no fuera contigo'}]},
  {id:'cn_vacas', distrae:true, text:'[DOG] se ha quedado mirando a las vacas de la valla. Ellas también.', decision:true, si:rs=>cnPisa(rs,'hierba','tierra'),
   options:[{l:'Esperar a que se aburran',timeLoss:15,bondMod:2},{l:'Decirle «Deja»',segun:{orden:'leaveit',si:{dice:'Echa a andar contigo.'},no:{bondMod:-3,dice:'No se mueve hasta que tiras.'}}}]},
  {id:'cn_otro_cojea', text:'El perro del equipo de delante cojea. Su corredor no se ha dado cuenta.', decision:true, propio:true, si:rs=>cnRivalCerca(rs,1),
   options:[{l:'Avisarle',timeLoss:15,mentalMod:1,seguidores:50},{l:'Pasarles sin decir nada',timeLoss:-10,mentalMod:-1}]},
  {id:'cn_perdiz', distrae:true, text:'[DOG] se queda quiet{o|a}, con una pata en el aire. Señala una perdiz.', decision:true, propio:true, si:rs=>cnEsRaza('vizsla')&&!cnPisa(rs,'pista'),
   options:[{l:'Dejar{le|la}',timeLoss:10,bondMod:4},{l:'Seguir',bondMod:-2}]},
  {id:'cn_pastor', text:'[DOG] rodea a los corredores de delante para que vayan juntos.', decision:true, propio:true, si:rs=>cnEsRaza('malinois')&&cnRivalCerca(rs,1),
   options:[{l:'Reírte',timeLoss:10,bondMod:3},{l:'Corregir{le|la}',bondMod:-2,syncMod:3}]},
];
const CN_EVENTOS=()=>[[CN_EVENTS_POS,'pos'],[CN_EVENTS_NEG,'neg'],[CN_EVENTS_SPECIAL,'special'],[CN_EVENTS_RARE,'rare']];

// ── STATE HELPERS ─────────────────────────────────────

// ── ESTADO DEL MODO (patrón de carga de modos, 2026-10-30) ──────────────────
// Los campos de G de Canicross, con sus valores de partida. freshState() (state.js) junta
// los de todos los modos registrados en MODE_STATE.
// Revisión del modelo de Canicross. Sube en cada paso del rediseño que cambia la forma de
// su estado (TG-Diseno-Canicross § 12). Una partida de Canicross guardada con una revisión
// menor no pasa: migrateState() la lleva a la pantalla «canicrossAntigua» en lugar de
// intentar jugarla. Canicross avisaba en su ficha de que sus partidas no pasarían al
// rediseño; es lo que evita escribir una migración en cada paso.
// 1 = G.dogs[] en lugar de G.dog (2026-10-27).
// 2 = reloj por mes (cnMonthIdx/cnMonthWeek, adiós a cnWeek) y carreras con perfil fijo.
// 3 = rivales persistentes (cnRivals) con parciales en cnRaceState y nivel de equipo.
// 4 = perro con ánimo, fatiga, temperamento y seis comandos con dominio; sincronía en carrera.
// 5 = temperatura y clima por carrera, salud cotidiana (d.condition, d.sex) y carreras suspendidas.
// 6 = reparto de horas, equipación y consumibles nuevos, economía con quiebra; adiós a
//     bloques de entreno, vacaciones (B6) y cnMonthWeek.
// 7 = circuito con puntos, destinos de retiro (status/destiny), fase del modo y epílogo.
const CN_REV=7;
MODE_STATE.canicross=()=>({
    canicrossMode:false,
    cnSeason:1, cnSelectedRaces:[], cnCurrentRaceIdx:0, cnRaceResults:[],
    cnMoney:500,
    cnMonthIdx:0,                // reloj (paso 2): mes 0-5 (6 = temporada terminada)
    cnRivals:{}, cnNemesis:{}, cnSeasonShift:{},   // paso 3: rivales persistentes, némesis y nivel de la temporada por tier
    cnNotebook:{},               // paso 4: el cuaderno — por conducta, veces vista, contexto, qué hiciste y tu nota
    cnSeasonWinter:'normal',   // paso 5: frio · normal · suave, sorteado al empezar cada temporada
    cnCancelledRaces:[],       // paso 5: carreras suspendidas por calor o no corridas ({raceId,season,why}); la inscripción se paga
    cnFirme:null,              // v122: la carrera del mes en curso, con la inscripción ya cerrada (no se puede desapuntar)
    cnEmpezada:false,          // v122: la temporada ha arrancado. Quien adopta entonces no vuelve a «septiembre»
    cnNoticias:[],             // v122: lo que ha pasado en verano (un perro tuyo que deja de correr…); sale en la pretemporada
    // Paso 6: reparto de horas del mes, equipación contextual, consumibles y economía
    cnHoursTotal:40, cnHoursPlan:{solo:0,perro:0,juntos:0,descanso:0}, cnHoursCmd:'forward',
    cnOwned:{harness:['h_basic'],line:['l_medium'],belt:['b_basic']},
    cnEquipped:{harness:'h_basic',line:'l_medium',belt:'b_basic'},
    cnConsumables:{booties:0,coat:0,coolvest:0,recovery:0,electrolytes:0},
    cnMinCare:false, cnBrokeSeason:0,   // manutención mínima (estrechez) y temporada en que se vio la pantalla
    // Paso 7: circuito, fase del modo y contadores de los logros nuevos
    cnCircuitPoints:0, cnCircuitTable:{}, cnCircuitWins:0, cnPhase:'runner',
    cnWinNoForce:0, cnExDogPodium:0,
    cnVetHistory:[], cnBirthdayToastShown:{}, cnRaceState:null,
    // Rediseño de Canicross, paso 1 (TG-Diseno-Canicross § 3.1): G.dog pasa a una lista.
    // El perro que compite es el de activeDogId; se lee con cnActiveDog().
    dogs:[], activeDogId:null, cnNextDogId:1,
    cnRev:CN_REV,   // revisión del modo: una partida con una menor no se carga (ver migrateState)
    cnPreseasonDone:[],          // ids de actividades de pretemporada hechas (es array, pese al nombre)
    cnOpenMonths:[],             // meses desplegados en el calendario mensual
    cnOpenSeasonMonths:[],       // meses desplegados en el calendario de temporada
    // transitorios (no se guardan: no están en PERSISTENT_UNDERSCORE_KEYS)
    _cnDogBreed:null,            // raza elegida antes de crear el perro
    _cnDogName:null,
    _cnAdoptionOrigin:null,      // 'cachorro'|'retirado'|…

    _cnDislasiaEvent:false,      // el evento de displasia ya saltó
});

// ── PERROS (rediseño, paso 1 · TG-Diseno-Canicross § 3.1) ─────────────────
// Antes había un solo G.dog. Ahora G.dogs[] con un id cada uno, y el que compite es el
// de G.activeDogId (sigue siéndolo al retirarse, como antes seguía en G.dog). Nadie lee
// G.dogs a pelo: estas cuatro funciones son la única entrada.
function cnDogs(){return G.dogs||[];}
function cnActiveDog(){const id=G.activeDogId;return id==null?null:(G.dogs||[]).find(d=>d.id===id)||null;}
function cnHomeDogs(){return (G.dogs||[]).filter(d=>d.status==='casa');}   // retirados que siguen contigo (paso 7)
function cnDogById(id){return (G.dogs||[]).find(d=>d.id===id)||null;}
// Da de alta un perro con su id y lo deja como el que compite.
function cnAddDog(dog){
  if(!Array.isArray(G.dogs))G.dogs=[];
  dog.id=G.cnNextDogId||1;G.cnNextDogId=dog.id+1;
  G.dogs.push(dog);G.activeDogId=dog.id;
  return dog;
}

function cnInitDog(name,breed){
  const m=CN_BREED_MODS[breed]||CN_BREED_MODS.mestizo;
  return{name,breed,age:1,
    speed:Math.min(100,Math.max(0,50+(m.speed||0))),
    stamina:Math.min(100,Math.max(0,50+(m.stamina||0))),
    bond:0,health:100,birthSeason:G.cnSeason||1,
    retired:false,races:0,kmTogether:0,peakBond:0,
    injury:null,injuryRaces:0,
    // Paso 4 (§ 3.2, § 4.1-4.5): estado oculto (nunca se enseña como número), temperamento
    // y seis comandos con dominio 0-3.
    mood:60,fatigue:0,temperament:cnPickTemperament(),
    sex:Math.random()<0.5?'macho':'hembra',condition:null,   // paso 5: la hembra puede tener celo
    commands:{forward:0,hold:0,easy:0,left:0,leaveit:0,water:0},
    cmdHours:{forward:0,hold:0,easy:0,left:0,leaveit:0,water:0},   // paso 6: horas acumuladas por comando
    syncBase:0,   // paso 6: sincronía de base que dejan las horas juntos (se va perdiendo)
  };
}
function cnPickTemperament(){
  const pool=shuffle([...CN_TEMPERAMENTS]);
  return pool.slice(0,Math.random()<0.5?1:2);
}
// Ánimo con 60 por defecto solo si falta: un 0 es un 0 (con || se volvía 60).
function cnMood(v){const n=Number(v);return Number.isFinite(n)?n:60;}
// Lo mismo con la salud y con tus piernas (E-20, v122): con || un perro a 0 se leía como sano, y a 100 subía.
function cnSalud(d){const n=Number(d&&d.health);return d&&d.health!=null&&Number.isFinite(n)?n:100;}
function cnPiernas(rs){return rs.runnerEnergy==null?100:Number(rs.runnerEnergy)||0;}
function cnHasTrait(d,t){return !!(d&&Array.isArray(d.temperament)&&d.temperament.includes(t));}

// Lo que ha corrido este perro (RC-93, v122): antes el nuevo heredaba las victorias del anterior.
function cnComputeDogStats(){
  const id=G.activeDogId,results=(G.cnRaceResults||[]).filter(r=>r.dogId===id);
  const finished=results.filter(r=>!r.dnf);
  return{
    victories:finished.filter(r=>r.pos===1).length,
    podiums:finished.filter(r=>r.pos&&r.pos<=3).length,
    bestTime:finished.length>0?Math.min(...finished.map(r=>r.time)):null,
  };
}

function cnCanRace(){
  const d=cnActiveDog();
  if(!d||d.retired)return false;
  if(d.injury&&d.injuryRaces>0)return false;
  if(d.bond<cnRaceThreshold())return false; // T142 (v91): el umbral vivía aquí y en cnRaceThreshold()
  return true;
}

function cnRaceThreshold(){return(G.cnSeason||1)===1?20:30;}

// v131 (decisión de Iñigo): el vínculo y la salud se cuentan, no se puntúan. Cada frase empieza donde cambia algo de verdad:
// lo que piden para correr; por debajo de 70 de salud coge más cosas, y de 40 se retira gastado (cnDestinyText).
const CN_FRASES={
  vinculo:[[90,'Va contigo sin mirar atrás','mas'],[70,'Te busca con la mirada','mas'],[50,'Se fía de ti','mas'],[0,'Viene cuando le llamas','']],
  salud:[[85,'Está como un roble','mas'],[70,'Come y duerme bien','mas'],[55,'Le cuesta arrancar por las mañanas','ojo'],[40,'Le pesa el invierno','ojo'],[0,'Está gastad{o|a}','menos']],
};
function cnFraseVinculo(v){
  const pide=cnRaceThreshold();
  if(v<pide)return ['Aún te mira de lejos','ojo'];
  if(v<pide+8)return ['Viene si le llamas dos veces','ojo'];
  return CN_FRASES.vinculo.find(x=>v>=x[0]).slice(1);
}
function cnFraseSalud(d){const [,txt,clase]=CN_FRASES.salud.find(x=>cnSalud(d)>=x[0]);return [gen(txt,d),clase];}

function cnCommandLabel(id){return(CN_COMMANDS.find(k=>k.id===id)||{}).label||id;}
function cnCommandsList(){
  const d=cnActiveDog();if(!d)return[];
  const c=d.commands||{};
  return CN_COMMANDS.map(k=>({id:k.id,label:k.label,desc:k.desc,level:Number(c[k.id])||0,learned:(Number(c[k.id])||0)>=1}));
}

function cnDogAgeLabel(){
  const y=cnActiveDog()?cnActiveDog().age:0;
  return y===1?'1 año':y+' años';
}

// Paso 6: €40 al mes; en estrechez, manutención mínima a €20 (le cuesta salud al perro).
function cnMonthlyDogCost(){return G.cnMinCare?20:40;}

// ── RELOJ (rediseño, paso 2 · TG-Diseno-Canicross § 4.12) ───────────────────
// Antes, G.cnWeek y una tabla de semanas → mes (cnCurrentMonth). Dos fallos salieron de ahí:
// el primer «Avanzar» que no cambiaba de mes (B5, BUG-17) y marzo, que no terminaba nunca
// (CR-75). Ahora el mes es G.cnMonthIdx (0 = octubre … 5 = marzo; 6 = temporada terminada)
// Desde el paso 6 el mes es un reparto de horas: ya no hay semanas sueltas (adiós vacaciones).
function cnMonth(){return CN_MONTHS[Math.max(0,Math.min(5,Number(G.cnMonthIdx)||0))];}
function cnSeasonOver(){return (Number(G.cnMonthIdx)||0)>=6;}
// Cierra el mes: cobra la manutención del perro y pasa al siguiente (tras marzo, a 6).
function cnEndMonth(){
  const d=cnActiveDog();
  cnMonthlyCondition();   // paso 5
  const cost=cnMonthlyDogCost();
  G.cnMoney=(G.cnMoney||0)-cost;   // paso 6: sin suelo, la quiebra existe
  if(d&&G.cnMinCare)d.health=Math.max(0,cnSalud(d)-5);
  if(d&&d.displasia&&!d.displasia.tratada)d.health=Math.max(0,cnSalud(d)-5);   // RC-75: lo decía el botón y no pasaba
  // RC-92: la baja son meses. El mes en que se lesiona no cuenta: ese ya lo había corrido.
  if(d&&d.injury&&d.injuryMes!==(Number(G.cnMonthIdx)||0)){d.injuryRaces=(d.injuryRaces||0)-1;if(d.injuryRaces<=0)cnCurada(d);}
  G.cnMonthIdx=Math.min(6,(Number(G.cnMonthIdx)||0)+1);
  cnCierraInscripcion();
  return cost;
}
function cnCurada(d){d.injury=null;d.injuryRaces=0;d.injuryMes=null;}
function cnMesesTxt(n){return n+(n===1?' mes':' meses')+' de baja';}
// La inscripción del mes en curso queda cerrada: hasta entonces, desapuntarse es gratis (RC-139).
function cnCierraInscripcion(){
  const r=cnSeasonOver()?null:(G.cnSelectedRaces||[]).find(x=>x.month===cnMonth());
  G.cnFirme=r?r.id:null;
}
// Una carrera del mes sin correr: la inscripción se pierde igual, como cuando no corréis por el perro.
function cnNoPresentado(){
  const done=cnDoneIds(),r=(G.cnSelectedRaces||[]).find(x=>x.month===cnMonth()&&!done.includes(x.id));
  if(!r)return null;
  G.cnMoney=(G.cnMoney||0)-(r.cost||0);
  if(!Array.isArray(G.cnCancelledRaces))G.cnCancelledRaces=[];
  G.cnCancelledRaces.push({raceId:r.id,season:G.cnSeason,why:'nopresentado'});
  return r;
}
// Lo que cuestan las inscripciones de la temporada: ya pagado y lo que queda por pagar
function cnInscripciones(){
  const done=cnDoneIds(),de=f=>(G.cnSelectedRaces||[]).filter(f).reduce((a,r)=>a+(r.cost||0),0);
  return {pagado:de(r=>done.includes(r.id)),pendiente:de(r=>!done.includes(r.id))};
}
// La carrera que habías empezado a preparar y no has corrido: se retoma, no se vuelve a sortear (RC-138).
function cnAMedias(raceId){const rs=G.cnRaceState;return rs&&!rs.done&&rs.raceId===raceId&&rs.season===(G.cnSeason||1)?rs:null;}
// ¿Hay alguien a menos de 15 s al acabar este tramo? lado: 1, solo por delante; −1, solo por detrás
function cnRivalCerca(rs,lado){
  const n=(rs.currentSeg||0)+1,t=(rs.time||0)+(rs.timePenalty||0);
  return (rs.rivals||[]).some(r=>{const x=t-cnRivalTime(r,n);return Math.abs(x)<15&&(!lado||x*lado>0);});
}
function cnSabe(cmd){return (Number(((cnActiveDog()||{}).commands||{})[cmd])||0)>=1;}
// «Se fía de ti»: la frase del vínculo que se lee en carrera (CN_FRASES)
function cnSeFia(rs){return (rs.dogBond||0)+(rs.bondDelta||0)>=50;}

// Un evento para el tramo que se acaba de correr: que encaje donde estáis y que no se repita en la carrera.
function cnPickEvent(rs){
  const ev=cnSorteaEvento(rs);if(!ev)return null;
  const seg=(rs.segs||[])[rs.currentSeg]||{km:1};
  const antes=(rs.segs||[]).slice(0,rs.currentSeg).reduce((a,s)=>a+(s.km||0),0);
  return {...cnMontaEvento(ev,rs),km:Math.max(1,Math.round(antes+(seg.km||1)*(0.3+Math.random()*0.7)))};
}
// Lo que solo sirve si queda carrera: en el último tramo, gastar piernas saldría gratis
function cnMiraAdelante(e){
  const L=[e,...(e.options||[])].flatMap(o=>[o,...[o.azar,o.segun].filter(Boolean).flatMap(x=>[x.si,x.no])]).filter(Boolean);
  return L.reduce((m,o)=>Math.max(m,o.ritmo?o.ritmo.tramos:0,o.piernas||o.syncMod?1:0),e.id==='dessinc'?1:0);
}
// Los que encajan ahora, con lo que pesan. v136: cada clase conserva su parte repartida entre los suyos, y de todos ellos
// sale el que lleve más sin salir. Solo mira.
function cnCandidatos(rs){
  const seg=(rs.segs||[])[rs.currentSeg]||{},ya=(rs.eventLog||[]).map(x=>x.event&&x.event.id);
  const PARTE={pos:0.35,neg:0.35,special:0.25,rare:0.05};
  return CN_EVENTOS().flatMap(([lista,eventType])=>{
    const pool=lista.filter(e=>!ya.includes(e.id)&&cnMiraAdelante(e)<=cnQuedan(rs)&&(!e.si||e.si(rs,seg))&&haceQueSalio('canicross',e.id)>(e.cada||0));
    const peso=e=>(e.propio?2:1)*(typeof e.peso==='function'?e.peso():1),total=pool.reduce((a,e)=>a+peso(e),0);
    return pool.map(e=>({...e,eventType,peso:PARTE[eventType]*peso(e)/total}));
  });
}
function cnSorteaEvento(rs){
  if(!cnActiveDog())return null;
  // DEV: fuerza un evento concreto por id, consumido una sola vez, sin tocar
  // las probabilidades reales del resto de jugadores.
  const forcedId=window.devTake?.('cnEvent');
  if(forcedId)for(const [lista,eventType] of CN_EVENTOS()){const found=lista.find(e=>e.id===forcedId);if(found)return {...found,eventType};}
  if(Math.random()>0.57)return null;
  return sorteaEvento('canicross',cnCandidatos(rs));
}

function cnReplaceVars(text,km){
  const d=cnActiveDog();if(!d)return text;
  return gen(text,d).replace(/\[DOG\]/g,esc(d.name)).replace(/\[EX\]/g,esc((cnConFamilia()||{name:'tu perro anterior'}).name)).replace(/\[KM\]/g,km||1);
}

// Mental (decisión de Iñigo, 24-12-2026): quien está tranquilo se hace obedecer. Sube poco a poco.
function cnMentalDa(n){const s=G.runner&&G.runner.stats;return !s||!n?0:n<0?n:Math.round(n*statCapMult(s.mental||50));}
function cnSubeMental(n){const x=cnMentalDa(n);if(x)bumpStat(G.runner,'mental',x);}
function cnMentalObed(){const s=G.runner&&G.runner.stats;return ((s&&s.mental!=null?s.mental:50)-50)*0.002;}

// Todo lo que hace un suceso o una opción, en palabras: lo escribe el botón (v138)
function cnEfectos(o,rs){
  const n=(v,que)=>v?masMenos(v)+' '+que:'',r=o.ritmo;
  const L=[o.timeLoss?(o.timeLoss>0?'+':'ganas ')+fmt(Math.abs(o.timeLoss)):'',n(o.piernas,'piernas'),n(o.bondMod,'vínculo'),n(o.syncMod,'sincronía'),n(o.fatiga,'de fatiga'),n(o.salud,'de salud'),
    n(cnMentalDa(o.mentalMod),'Mental'),n(o.seguidores,'seguidores'),r?(r.tramos>1?'los '+r.tramos+' próximos tramos, un ':'el próximo tramo, un ')+Math.round((1-r.mult)*100)+' % más '+(r.tramos>1?'rápidos':'rápido'):'',
    o.cost?'−'+fmtEur(o.cost):'',o.descalzo?'acaba sin escarpines':'',o.lesion?CN_LESIONES[o.lesion].label.toLowerCase():'',o.injuryRisk?'riesgo de lesión'+(o.injurySevere?' grave':''):''].filter(Boolean);
  const dos=(x,cuando)=>{const si=cnEfectos(x.si,rs),no=cnEfectos(x.no,rs);return cuando+(si?': '+si:'')+(no?'; si no, '+no:'');};
  if(o.azar)L.push(dos(o.azar,vecesDe(o.azar.p)+(o.azar.cuando?' '+o.azar.cuando:'')));
  if(o.segun){const s=o.segun;
    if(s.fia)L.push(dos(s,'si se fía de ti, vuelve'));
    else{const sabe=cnSabe(s.orden),x=cnEfectos(sabe?s.si:s.no,rs);L.push((sabe?'la sabe':'aún no la sabe')+(x?': '+x:', sin coste'));}
  }
  return L.join(', ');
}
// El evento, listo para guardar y pintar: sin funciones y con sus botones escritos
function cnMontaEvento(ev,rs){
  const {si,peso,propio,cada,...e}=ev;void si;void peso;void propio;void cada;
  return e.options?{...e,options:cnMontaOpciones(e.options,rs)}:e;
}
function cnMontaOpciones(L,rs){return L.map(o=>{const l=o.mio?yo(o.l):gen(o.l,cnActiveDog());return {...o,l,label:l+' ('+(cnEfectos(o,rs)||'sin coste')+')'};});}

// Lo que hace. Devuelve lo que ha pasado al final, para contarlo: {hecho, dice}
function cnAplica(o,rs){
  const {azar,segun,...solo}=o,d=cnActiveDog(),tope=v=>Math.max(0,Math.min(100,v)),hecho=cnEfectos(solo,rs);
  const rama=azar?(Math.random()<azar.p?azar.si:azar.no):segun?((segun.fia?cnSeFia(rs):cnSabe(segun.orden))?segun.si:segun.no):null;
  if(o.cost)G.cnMoney=(G.cnMoney||0)-o.cost;
  if(o.timeLoss)rs.timePenalty=(rs.timePenalty||0)+o.timeLoss;
  if(o.piernas)rs.runnerEnergy=tope(cnPiernas(rs)+o.piernas);
  if(o.bondMod)rs.bondDelta=(rs.bondDelta||0)+o.bondMod;
  if(o.syncMod){rs.sync=tope((rs.sync||0)+o.syncMod);rs.minSync=Math.min(rs.minSync==null?100:rs.minSync,rs.sync);}
  if(o.fatiga)rs.fatigueGained=Math.max(0,(rs.fatigueGained||0)+o.fatiga);
  if(o.salud&&d)d.health=tope(cnSalud(d)+o.salud);
  if(o.mentalMod)cnSubeMental(o.mentalMod);
  if(o.seguidores)addFollowers(o.seguidores);
  if(o.ritmo)rs.impulso={...o.ritmo};
  if(o.descalzo&&rs.pack)rs.pack.booties=false;
  if(o.lesion&&!rs.injuryPending)rs.injuryPending=o.lesion;
  if(o.injuryRisk&&Math.random()<(cnDescalzo(rs)?0.4:0.25))rs.injuryPending=o.injurySevere?'luxacion':'almohadillas';   // paso 6: los escarpines protegen
  if(o.retire)rs.retired=true;
  const y=rama?cnAplica(rama,rs):{};
  return {hecho:[hecho,y.hecho].filter(Boolean).join(', '),dice:y.dice||o.dice||''};
}
function cnApplyEventAuto(ev,rs){return cnAplica(ev,rs);}
// Lo que llevas ganado de «Lleváis el mismo ritmo» para el tramo que viene
function cnImpulso(rs){return rs.impulso&&rs.impulso.tramos>0?rs.impulso.mult:1;}

function cnCheckBirthday(){
  const d=cnActiveDog();if(!d||d.retired)return;
  const key='s'+G.cnSeason;
  if(!G.cnBirthdayToastShown)G.cnBirthdayToastShown={};
  if(G.cnBirthdayToastShown[key])return;
  const age=G.cnSeason-(d.birthSeason||1);
  if(age>0){
    G.cnBirthdayToastShown[key]=true;
    d.bond=Math.min(100,(d.bond||0)+3);
    d.peakBond=Math.max(d.peakBond||0,d.bond);
    setTimeout(()=>showToast('Hoy hace '+age+' año'+(age>1?'s':'')+' que '+d.name+' vive contigo. +3 vínculo'),350);
  }
}

const CN_CATEGORIES=[
  {id:'junior',  label:'Júnior',      min:0,  max:19},
  {id:'senior',  label:'Sénior',      min:20, max:39},
  {id:'vetA',    label:'Veterano A',  min:40, max:49},
  {id:'vetB',    label:'Veterano B',  min:50, max:59},
  {id:'vetC',    label:'Veterano C',  min:60, max:99},
];

function cnGetCategory(age){
  // T120 (v92): una edad negativa no casaba con ninguna categoría y caía en el
  // fallback, que es la categoría del medio. Ahora una edad inválida da la
  // primera categoría, que es la que de verdad le corresponde.
  const a=Number.isFinite(age)?Math.max(0,age):0;
  return CN_CATEGORIES.find(c=>a>=c.min&&a<=c.max)||CN_CATEGORIES[1];
}

// ── TEMPERATURA, CLIMA Y SALUD COTIDIANA (rediseño, paso 5 · § 4.6 y § 4.8) ─────
function cnWinterRoll(){const x=Math.random();G.cnSeasonWinter=x<0.3?'frio':x<0.75?'normal':'suave';}
function cnComfort(d){
  const c=CN_COMFORT[d&&d.breed]||CN_COMFORT.mestizo,sh=cnHasTrait(d,'friolero')?4:0;
  return {min:c.min+sh,max:c.max+sh,heat:c.heat,cold:c.cold};
}
function cnTempDev(d,temp){const c=cnComfort(d);return Math.max(0,temp-c.max,c.min-temp);}
// Multiplicador de tiempo por calor o frío fuera del confort de la raza
function cnTempPen(d,temp){const c=cnComfort(d);return (Math.max(0,temp-c.max)*c.heat+Math.max(0,c.min-temp)*c.cold)*0.015;}
// El tiempo cambia durante la carrera: la lluvia baja 2 °C y, un tramo después, convierte la
// tierra y la hierba en barro; la nieve cubre todo.
function cnRainFrom(rs){return (rs.weatherTimeline||[]).findIndex(w=>w==='lluvia');}
function cnSegTemp(rs,i){const rf=cnRainFrom(rs);return Math.round((rs.tempReal!=null?rs.tempReal:8)-(rf>=0&&i>=rf?2:0));}
function cnSegSurface(rs,i){
  const seg=(rs.segs||[])[i]||{};const w=(rs.weatherTimeline||[])[i];
  if(w==='nieve')return 'nieve';
  // I-32 (v122): las que se corren sobre nieve, con 5 °C o más, son barro
  if(seg.surface==='nieve'&&rs.tempReal!=null&&rs.tempReal>=5)return 'barro';
  const rf=cnRainFrom(rs);
  if(rf>=0&&i>rf&&(seg.surface==='tierra'||seg.surface==='hierba'))return 'barro';
  return seg.surface;
}
function cnWeatherTimeline(n,temp){
  const tl=Array(n).fill('seco');const x=Math.random();
  if(temp<=1&&x<0.35){const k=Math.floor(Math.random()*n);for(let i=k;i<n;i++)tl[i]='nieve';}
  else if(x<0.30){const k=Math.floor(Math.random()*n);for(let i=k;i<n;i++)tl[i]='lluvia';}
  return tl;
}
// La temperatura que toca este invierno en una carrera, antes del azar del día (±3 °C)
function cnTempPrevista(r){return (r.tempBase!=null?r.tempBase:8)+(CN_WINTER_SHIFT[G.cnSeasonWinter]||0);}
function cnTempTxt(r){const t=cnTempPrevista(r);return `unos ${t} °C`+(t+3>CN_HEAT_CANCEL?' · puede suspenderse por calor':'');}
// Carreras de la temporada ya resueltas: corridas, suspendidas o no corridas.
function cnDoneIds(){
  return [...(G.cnRaceResults||[]).filter(r=>r.season===G.cnSeason).map(r=>r.raceId),
          ...(G.cnCancelledRaces||[]).filter(r=>r.season===G.cnSeason).map(r=>r.raceId)];
}
function cnCancelled(raceId){return (G.cnCancelledRaces||[]).find(r=>r.raceId===raceId&&r.season===G.cnSeason)||null;}
function cnConditionDef(d){return d&&d.condition?CN_CONDITIONS.find(c=>c.id===d.condition.id)||null:null;}
function cnGiveCondition(d,severity){
  const pool=CN_CONDITIONS.filter(c=>!c.onlyFemale||d.sex==='hembra');
  const c=pool[Math.floor(Math.random()*pool.length)];
  d.condition={id:c.id,daysLeft:c.days[0]+Math.floor(Math.random()*(c.days[1]-c.days[0]+1)),severity:severity||1+Math.floor(Math.random()*2)};
  if(c.mood)d.mood=Math.max(0,cnMood(d.mood)+c.mood);
  return c;
}
function cnTickCondition(d,days){
  if(!d||!d.condition)return;
  d.condition.daysLeft-=days;
  if(d.condition.daysLeft<=0)d.condition=null;
}
// Cada mes puede aparecer algo: más con fatiga, poca salud o invierno frío.
function cnMonthlyCondition(){
  const d=cnActiveDog();if(!d||d.condition||d.retired)return;
  const p=0.08+(Number(d.fatigue)||0)*0.002+(cnSalud(d)<70?0.05:0)+(G.cnSeasonWinter==='frio'?0.03:0);
  if(Math.random()<p)cnGiveCondition(d);
}

// ── CONDUCTA (rediseño, paso 4 · § 4.1-4.4) ──────────────────────────────
// El estado del perro (ánimo, fatiga, temperamento) no se enseña nunca como número: sale una
// frase de CN_BEHAVIOURS cuyas causas casan con el estado y el contexto, y esa frase dice
// qué intención «pide» el perro. El jugador aprende a leerla; el cuaderno lo apunta.
function cnCauseOk(c,ctx){
  const cmp=(v,expr)=>{const m=/^([<>])(-?\d+)$/.exec(String(expr));if(!m)return true;return m[1]==='>'?v>Number(m[2]):v<Number(m[2]);};
  for(const [k,v] of Object.entries(c)){
    if(k==='wants')continue;
    if(k==='mood'||k==='fatigue'||k==='temp'||k==='tier'){if(!cmp(ctx[k],v))return false;}
    else if(k==='temperament'){if(!ctx.temperament.includes(v))return false;}
    else if(k==='terrain'||k==='surface'){if(ctx[k]!==v)return false;}
    else if(!!ctx[k]!==!!v)return false;
  }
  return true;
}
function cnBehaviourCtx(rs,when){
  const d=cnActiveDog()||{};
  const seg=when==='seg'?(rs.segs||[])[rs.currentSeg]||{}:{};
  const def=CANICROSS_RACES.find(x=>x.id===rs.raceId)||{};
  const myT=(rs.time||0)+(rs.timePenalty||0);
  const rivalNear=when==='seg'&&rs.currentSeg>0&&(rs.rivals||[]).some(r=>Math.abs(cnRivalTime(r,rs.currentSeg)-myT)<15);
  const temperament=Array.isArray(d.temperament)?d.temperament:[];
  return {mood:cnMood(rs.mood!=null?rs.mood:d.mood),fatigue:(Number(d.fatigue)||0)+(rs.fatigueGained||0),
    temp:rs.tempReal!=null?cnSegTemp(rs,rs.currentSeg||0):(def.tempBase!=null?def.tempBase:8),tier:rs.tier||1,temperament,terrain:seg.type,
    surface:when==='seg'?cnSegSurface(rs,rs.currentSeg):seg.surface,
    // estoico: oculta el dolor, sus conductas de lesión salen la mitad de las veces
    injury:!!(d.injury||rs.injuryPending||(d.condition&&d.condition.id==='almohadilla'))&&!(temperament.includes('estoico')&&Math.random()<0.5),
    rivalNear,mismatch:!!rs.lastMismatch,aid:!!seg.aid,
    mojado:when==='seg'&&(cnSegSurface(rs,rs.currentSeg)==='barro'||(rs.weatherTimeline||[])[rs.currentSeg]==='lluvia')};
}
function cnPickBehaviour(rs,when){
  const ctx=cnBehaviourCtx(rs,when);
  const cands=[];
  CN_BEHAVIOURS.filter(b=>b.when===when||b.when==='both').forEach(b=>{
    const c=(b.causes||[]).find(c=>cnCauseOk(c,ctx));
    // v122: agotado no pide apretar. Haciéndole caso se paraba en la mitad de las carreras largas.
    if(c&&!((c.wants||b.wants)==='apretar'&&ctx.fatigue>CN_AGOTADO))cands.push({id:b.id,wants:c.wants||b.wants,distraction:!!b.distraction});
  });
  // olfateador: las distracciones salen el doble
  const pool=cands.flatMap(c=>c.distraction&&ctx.temperament.includes('olfateador')?[c,c]:[c]);
  const pick=pool.length?pool[Math.floor(Math.random()*pool.length)]
    :{id:when==='pre'?'pre_tranquilo':'clavado',wants:'mantener',distraction:false};
  return {...pick,temp:ctx.temp,terrain:ctx.terrain||null};
}
function cnBehaviourText(id){
  const b=CN_BEHAVIOURS.find(x=>x.id===id);
  return b?cnReplaceVars(b.text):'';
}
// Cuaderno (§ 4.3): cada conducta vista se apunta con su contexto y, si lo hay, qué hiciste y
// cómo salió. La pantalla del cuaderno llega en el paso 7; los datos se guardan desde ya.
function cnNoteSeen(beh){
  if(!beh||!beh.id)return;
  if(!G.cnNotebook||typeof G.cnNotebook!=='object')G.cnNotebook={};
  const n=G.cnNotebook[beh.id]||(G.cnNotebook[beh.id]={seen:0,ctx:[],out:[],note:''});
  n.seen++;
  n.ctx.push({temp:beh.temp,terrain:beh.terrain,season:G.cnSeason||1});
  if(n.ctx.length>20)n.ctx.shift();
}
function cnNoteOutcome(beh,chose,good){
  const n=G.cnNotebook&&beh&&G.cnNotebook[beh.id];if(!n)return;
  n.out.push({chose,result:good?'good':'bad'});
  if(n.out.length>20)n.out.shift();
}

// ── NIVEL DE EQUIPO Y RIVALES (rediseño, paso 3 · § 4.7, § 5.1-5.3) ──────────
// Antes el tier no hacía la carrera más difícil: basePace salía en mi tiempo y en el del
// rival y se cancelaba, y la habilidad del rival era la misma en los cuatro tiers (§ 2.2).
// Ahora hay UNA escala de nivel 0-100 para el jugador y para los rivales, y el tiempo sale
// del trazado (refPace) dividido por cnPerfFactor(nivel), que no satura.
function cnPerfFactor(level){return 0.70+0.0075*level;}
function cnAgeCurve(age){
  const a=Number(age)||1;
  return a<=1?0.80:a===2?0.92:a<=5?1.00:a===6?0.95:a===7?0.88:a===8?0.78:a===9?0.66:0.52;
}
// Techo blando del perro: cuanto más alto, menos rinde entrenar (como statCapMult del corredor).
// Desde 97 ya no sube (el máximo de los rivales): un perro no llega a 100 (test 4 de § 10).
function cnDogCapMult(v){return v<60?1.00:v<75?0.65:v<85?0.35:v<92?0.18:v<97?0.07:0;}
// Ganancia entera con el techo aplicado: la parte decimal se gana por sorteo, con la misma
// media, para que las stats del perro sigan siendo números enteros.
function cnDogGain(v,g){
  const x=(g||0)*(g>0?cnDogCapMult(v):1);
  const f=Math.floor(x);
  return f+(Math.random()<x-f?1:0);
}
function cnDogPerf(d){
  const speed=d.speed||0,stamina=d.stamina||0;   // paso 6: la equipación cuenta por tramo, no aquí
  const healM=0.70+0.003*Math.max(0,Math.min(100,d.health==null?100:d.health));
  const forced=G.cnRaceState&&G.cnRaceState.forced&&!G.cnRaceState.done;
  const condM=d.condition&&d.condition.severity&&!forced?(1-0.06*d.condition.severity):1;
  const cdef=forced?null:cnConditionDef(d);
  if(cdef&&cdef.stamina)return ((speed*0.60+(stamina+cdef.stamina)*0.40))*cnAgeCurve(d.age)*healM*condM;
  return (speed*0.60+stamina*0.40)*cnAgeCurve(d.age)*healM*condM;
}
// Frescura del corredor: en carrera baja con la energía (0,75 … 1); fuera de carrera, 1.
function cnRunnerFreshness(){
  const rs=G.cnRaceState;
  if(!rs||rs.done||rs.runnerEnergy==null)return 1;
  return 0.75+0.25*Math.max(0,Math.min(100,rs.runnerEnergy))/100;
}
function cnRunnerPerf(){
  const st=(G.runner&&G.runner.stats)||{};
  const base=(st.resistencia||0)*0.40+(st.velocidad||0)*0.30+(st.subida||0)*0.15+(st.bajada||0)*0.15;
  return base*cnRunnerFreshness();
}
function cnTeamLevel(){
  const d=cnActiveDog();
  if(!d)return 0;
  return Math.max(0,Math.min(100,cnDogPerf(d)*0.55+cnRunnerPerf()*0.45));
}
// Tiempo de un tramo con un nivel y un multiplicador de ritmo dados: el mismo cálculo para
// el jugador y para los rivales.
function cnSegTime(race,seg,level,mult){
  const ref=race.refPace||240;
  return ref*(seg.km||0)*(mult||1)*(CN_TERRAIN_MULT[seg.type]||1)*(CN_SURFACE_MULT[seg.surface]||1)/cnPerfFactor(level);
}

// Rivales persistentes. Los 22 de CN_RIVAL_TEAMS van a todas las carreras de sus tiers; el
// resto del campo son equipos de relleno, también persistentes y atados a un tier
// (id «f<tier>_<n>»), con nombre, edad y nivel fijos (B2: la edad ya no cambia por carrera).
// RC-58 (v122): 40 y 40, más que equipos caben en una salida, y sin los perros de los equipos con nombre. Con 24 y
// hasta 27 de relleno, «Pedro · Cuco» salía dos veces en el Campeonato.
const CN_FILL_HUMANS=['Elena','Carlos','Ana','Javi','Laura','Pedro','Marta','Iñaki','Sara','Pol','Eva','Tomás',
  'Noa','Rubén','Lidia','Diego','Claudia','Andrei','Miriam','Sergio','Verónica','Pau','Sofía','Alberto',
  'Nerea','Jon','Rosa','Martín','Aitana','Gorka','Silvia','Adrián','Olga','Quim','Leire','Manu','Berta','Xabier','Inés','Raúl'];
const CN_FILL_DOGS=['Zara','Rex','Nina','Boss','Cuco','Mika','Duna','Pancho','Canica','Lur','Trasto','Chispa',
  'Bimba','Gaua','Mendi','Roco','Tango','Pirata','Nube','Sua','Kai','Greta','Moka','Lince','Turrón','Brisa',
  'Otto','Vilma','Sira','Tito','Menta','Neska','Poli','Curro','Dingo','Roble','Ginebra','Tila','Zuri','Bosco'];
// Un nombre que no lleve ya ningún perro tuyo; si hace falta, uno de reserva
function cnOtroNombre(n){const mios=cnDogs().map(d=>d.name);return mios.includes(n)?['Sultán','Perla','Golfo','Tizón','Lady'].find(x=>!mios.includes(x))||n:n;}
// De una lista, uno que no esté usando ningún rival
function cnLibre(lista,campo){const u=new Set(Object.values(G.cnRivals||{}).map(x=>String(x[campo]||'').split(' ')[0]));
  const l=lista.filter(x=>!u.has(x)),de=l.length?l:lista;return de[Math.floor(Math.random()*de.length)];}
function cnRandNormal(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function cnRival(id,tier){
  if(!G.cnRivals||typeof G.cnRivals!=='object')G.cnRivals={};
  if(G.cnRivals[id])return G.cnRivals[id];
  const team=CN_RIVAL_TEAMS.find(t=>t.id===id);
  let st;
  if(team){
    const dog=cnOtroNombre(team.dog);
    st={name:team.human+' · '+dog,human:team.human,dog,level:team.level,style:team.style,age:team.age,dogAge:team.dogAge,tier:Math.min(...team.tiers)};
  }else{
    const T=CN_TIER_LEVELS[tier]||CN_TIER_LEVELS[1];
    const n=Number(String(id).split('_')[1])||0;
    const human=CN_FILL_HUMANS[(n+tier*7)%CN_FILL_HUMANS.length],dog=cnOtroNombre(CN_FILL_DOGS[(n*7+tier*3)%CN_FILL_DOGS.length]);
    const level=Math.round(Math.max(T.min,Math.min(T.max,T.mean+T.sd*cnRandNormal())));
    st={name:human+' · '+dog,human,dog,level,style:['salidor','remontador','tecnico','regular'][(n+tier)%4],
      age:20+Math.floor(Math.random()*36),dogAge:1+Math.floor(Math.random()*7),tier};
  }
  G.cnRivals[id]=st;
  return st;
}
// Desplazamiento de nivel de la temporada por tier (±4): hay temporadas con un campo más duro.
function cnSeasonShift(tier){
  if(!G.cnSeasonShift||typeof G.cnSeasonShift!=='object')G.cnSeasonShift={};
  if(G.cnSeasonShift[tier]==null)G.cnSeasonShift[tier]=Math.round((Math.random()*2-1)*4);
  return G.cnSeasonShift[tier];
}
function cnStyleMult(style,si,n,type){
  if(style==='salidor')return si<2?0.96:si===n-1?1.06:1;
  if(style==='remontador')return si<2?1.04:si>=n-2?0.96:1;
  if(style==='tecnico')return type==='descent'?0.94:type==='flat'?1.04:1;
  return 1;
}
const CN_RIVAL_PUSH=0.92;   // los rivales corren como «Apretar»: «Ritmo conjunto» a igual nivel pierde
function cnGenerateRivals(race){
  const tier=race.tier||1,T=CN_TIER_LEVELS[tier]||CN_TIER_LEVELS[1];
  const def=CANICROSS_RACES.find(r=>r.id===race.id)||race;
  const segs=def.segs||[];
  const named=[...CN_RIVAL_TEAMS.filter(t=>t.tiers.includes(tier)).map(t=>t.id),
    ...Object.keys(G.cnRivals||{}).filter(id=>G.cnRivals[id].exDog&&(G.cnRivals[id].tiers||[]).includes(tier))];   // paso 7
  const want=T.n[0]+Math.floor(Math.random()*(T.n[1]-T.n[0]+1));
  const fillers=shuffle(Array.from({length:Math.max(0,T.n[1]-named.length)},(_,k)=>'f'+tier+'_'+k)).slice(0,Math.max(0,want-named.length));
  const shift=cnSeasonShift(tier);
  // 12 %: un equipo atípico, muy por encima de la media del tier, solo en esta carrera
  const atipico=Math.random()<0.12&&fillers.length?fillers[0]:null;
  return [...named,...fillers].map(id=>{
    const st=cnRival(id,tier);
    const level=Math.max(0,Math.min(100,st.level+shift+(id===atipico?Math.max(0,T.mean+12-st.level):0)));
    const splits=segs.map((sg,si)=>Math.round(cnSegTime(def,sg,level,CN_RIVAL_PUSH*cnStyleMult(st.style,si,segs.length,sg.type))*(0.97+Math.random()*0.06)));
    // Incidentes (patrón de planRivalIncidents de race.js): revienta, problema con el perro o abandona
    let incident=null;
    if(segs.length&&Math.random()<0.08){
      const seg=Math.floor(Math.random()*segs.length),k=Math.random();
      incident=k<0.4?{seg,type:'revienta',loss:90+Math.floor(Math.random()*110)}
              :k<0.8?{seg,type:'perro',loss:40+Math.floor(Math.random()*80)}
              :{seg,type:'abandona',loss:0};
    }
    return {id,name:st.name,level:Math.round(level),style:st.style,age:st.age,splits,incident,exDog:!!st.exDog};
  });
}
// Tiempo de un rival tras `upTo` tramos (todos si se omite); Infinity si ha abandonado antes.
function cnRivalTime(r,upTo){
  const n=upTo==null?(r.splits||[]).length:upTo;
  if(r.incident&&r.incident.type==='abandona'&&r.incident.seg<n)return Infinity;
  let t=0;for(let i=0;i<n;i++)t+=(r.splits||[])[i]||0;
  if(r.incident&&r.incident.type!=='abandona'&&r.incident.seg<n)t+=r.incident.loss;
  return t;
}
// Némesis: el equipo con el que más veces has llegado a menos de 30 s (al menos dos).
function cnNemesisId(){
  let best=null,max=1;
  Object.entries(G.cnNemesis||{}).forEach(([id,c])=>{if(c>max){max=c;best=id;}});
  return best;
}
// Entre temporadas los rivales cumplen años y su perro también: el nivel sigue la edad del
// perro y, cuando le toca retirarse, el equipo vuelve con uno nuevo, más joven y peor.
// Un perro que fue tuyo no se sustituye (RC-76, v122): deja de correr y se cuenta. Y nadie corre con más de 65 años:
// le releva alguien de casa. Devuelve lo que hay que contar.
function cnAgeRivals(){
  const noticias=[];
  Object.entries(G.cnRivals||{}).forEach(([id,st])=>{
    st.age=(st.age||30)+1;st.dogAge=(st.dogAge||3)+1;
    const delta=st.dogAge<=3?3:st.dogAge<=5?0:st.dogAge<=7?-3:-6;
    st.level=Math.max(5,Math.min(97,(st.level||40)+delta));
    if(st.dogAge>=10&&st.exDog){
      const suyo=st.prote?prPerro(st.prote):cnDogById(Number(id.slice(4)));if(suyo)suyo.yaNoCorre=true;
      noticias.push(`${st.dog} ya no corre. ${st.human} dice que duerme mucho.`);
      delete G.cnRivals[id];if(G.cnNemesis)delete G.cnNemesis[id];
      return;
    }
    if(st.dogAge>=10){st.dog=cnOtroNombre(cnLibre(CN_FILL_DOGS,'dog'));st.dogAge=2;st.level=Math.max(5,st.level-8);}
    if(st.age>65){
      const ap=String(st.human).split(' ').slice(1).join(' ');
      st.human=cnLibre(CN_FILL_HUMANS,'human')+(ap?' '+ap:'');st.age=22+Math.floor(Math.random()*14);
      if(G.cnNemesis)delete G.cnNemesis[id];
    }
    st.name=st.human+' · '+st.dog;
  });
  G.cnSeasonShift={};
  return noticias;
}

// «Reconciliados»: haberlo tenido (50), haberlo perdido (menos de 30) y volver (70). Salía a cualquier cachorro (RC-33, v126)
function cnMiraVinculo(d){
  if((d.peakBond||0)>=50&&(d.bond||0)<30)d.vinculoRoto=true;
  if(d.vinculoRoto&&d.bond>70){d.vinculoRoto=false;G._cnBondRecovered=true;}
}

// ── RACE FINISH ───────────────────────────────────────
function cnFinishRace(){
  const rs=G.cnRaceState;if(!rs)return;
  const d=cnActiveDog();if(!d)return;
  const race=(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx]||{};
  // Modo desarrollador — "modo dios": fuerza victoria en cualquier carrera de
  // Canicross. Ver js/devmode.js. No afecta a partidas normales.
  if(window.devGod?.('cn')&&rs.rivals&&rs.rivals.length){
    rs.timePenalty=0;
    rs.time=Math.max(1,Math.min(...rs.rivals.map(r=>cnRivalTime(r)).filter(Number.isFinite))-60);
  }

  // Paso 4 (§ 4.4) · B1: la fatiga de la carrera vuelve al perro y le cuesta salud.
  // RC-189 (v122): la comida quitaba 25 y era la única compra que cambiaba la partida.
  d.fatigue=Math.max(0,Math.min(100,(Number(d.fatigue)||0)+(rs.fatigueGained||0)-(rs.pack&&rs.pack.recovery?12:0)));
  d.health=Math.max(0,Math.min(100,cnSalud(d)-Math.round((rs.fatigueGained||0)*0.12)));
  const totalBond=rs.bondDelta||0;
  d.bond=Math.max(0,Math.min(100,d.bond+totalBond));
  d.peakBond=Math.max(d.peakBond||0,d.bond);
  cnMiraVinculo(d);

  let totalTime=Math.round((rs.time||0)+(rs.timePenalty||0));
  const rivals=rs.rivals||[];
  const pos=Math.max(1,rivals.filter(r=>cnRivalTime(r)<totalTime).length+1);
  const myAge=G.runner.age||28;
  const myCat=cnGetCategory(myAge);
  const catRivals=rivals.filter(r=>cnGetCategory(r.age||30).id===myCat.id);
  const catPos=Math.max(1,catRivals.filter(r=>cnRivalTime(r)<totalTime).length+1);
  // Némesis (§ 4.7): quien llega a menos de 30 s de ti suma; el que más veces, lo es.
  if(!rs.retired){
    if(!G.cnNemesis||typeof G.cnNemesis!=='object')G.cnNemesis={};
    rivals.forEach(r=>{const t=cnRivalTime(r);if(Number.isFinite(t)&&Math.abs(t-totalTime)<30)G.cnNemesis[r.id]=(G.cnNemesis[r.id]||0)+1;});
  }

  // T07 (v82): race es `||{}` en la línea 235, así que race.prize puede ser
  // undefined. Sin el ||0, una 1.ª posición con la carrera fuera de rango metía
  // undefined en cnMoney y todos los importes del modo pasaban a NaN para
  // siempre. race.cost sí lo llevaba (línea 272): aquí se había olvidado.
  const rPrize=race.prize||0;
  const prize=rs.retired?0:(pos===1?rPrize:pos===2?Math.round(rPrize*0.6):pos===3?Math.round(rPrize*0.4):0);

  // Paso 5: correr con una almohadilla agrietada tiene riesgo alto; si la forzaste, la lesión
  // es un nivel peor. Salir con algo encima puede empeorarlo.
  if(!rs.injuryPending&&d.condition&&d.condition.id==='almohadilla'&&Math.random()<0.4)rs.injuryPending='almohadillas';
  // Paso 6: nieve o piedra sin escarpines, riesgo real de almohadillas
  if(!rs.injuryPending&&!(rs.pack&&rs.pack.booties)&&(rs.segs||[]).some((sg,i)=>['nieve','piedra'].includes(cnSegSurface(rs,i)))&&Math.random()<0.15)rs.injuryPending='almohadillas';
  if(rs.injuryPending&&rs.forced&&rs.injuryPending==='almohadillas')rs.injuryPending='luxacion';
  // RC-139: empeorar alargaba unos días algo que siempre se cura al cerrar el mes, o sea nada. Ahora cuesta salud.
  if(d.condition&&!rs.forced&&Math.random()<0.4){d.condition.severity=Math.min(3,d.condition.severity+1);d.condition.daysLeft+=3;d.health=Math.max(0,cnSalud(d)-10);rs.empeora=true;}
  if(rs.injuryPending){
    d.injury=rs.injuryPending;
    d.injuryRaces=(CN_LESIONES[rs.injuryPending]||{}).meses||1;
    d.injuryMes=Number(G.cnMonthIdx)||0;d.injuryT=G.cnSeason||1;   // RC-92: cuándo, para contar los meses y la temporada
    // CR-35 (v74): era Math.max(20,...) — con salud ya por debajo de 20
    // (perro descuidado) esto SUBÍA la salud en vez de bajarla. Floor a 0,
    // igual que el resto de restas de salud del archivo.
    d.health=Math.max(0,cnSalud(d)-20);
  }
  // T118 (v92): si has tomado la salida, la inscripción está pagada, termines o no. Y si no la
  // tomas, también, al cerrar el mes: cnNoPresentado() (v122).
  G.cnMoney=(G.cnMoney||0)-(race.cost||0);   // paso 6: sin suelo
  if(!rs.retired){
    d.races=(d.races||0)+1;
    d.kmTogether=(d.kmTogether||0)+(race.km||0);
    G.cnMoney=(G.cnMoney||0)+prize;
    addFollowers(Math.round((pos<=3?150:pos<=10?80:30)*(race.tier||1)));
  }

  // Last place tracking
  if(!rs.retired&&pos>=rivals.length+1)G._cnLastPlaceCount=(G._cnLastPlaceCount||0)+1;
  // Dog DNF tracking
  if(rs.retired&&rs.injuryPending)G._cnDogDnfCount=(G._cnDogDnfCount||0)+1;
  // Injury comeback tracking
  // En el perro, para que no se pierda al recargar, y hasta que gane
  if(rs.injuryPending)d.porVolver=true;
  else if(!rs.retired&&pos===1&&d.porVolver){d.porVolver=false;G._cnInjuryComeback=true;}
  if(!G.cnRaceResults)G.cnRaceResults=[];
  G.cnRaceResults.push({
    raceId:race.id,raceName:race.name,season:G.cnSeason||1,dogId:d.id,
    pos:rs.retired?null:pos,time:totalTime,dnf:!!rs.retired,dnfReason:rs.retired?'abandono':null, // T45 (v89): esta era ya la forma buena; solo se le añade el motivo
    bondDelta:totalBond,prize,km:race.km||0,tier:race.tier||1,
    catPos,edad:myAge,vinculo:d.bond,temp:rs.tempReal,minSync:rs.minSync==null?Math.round(rs.sync||0):rs.minSync,   // paso 7
  });
  if(!rs.retired){
    if(pos===1&&rs.couldForce&&!rs.forced)G.cnWinNoForce=(G.cnWinNoForce||0)+1;
    // Un perro tuyo, con otro, en el podio contra ti
    const orden=[{me:true,t:totalTime},...rivals.map(r=>({r,t:cnRivalTime(r)}))].filter(x=>Number.isFinite(x.t)).sort((a,b)=>a.t-b.t);
    if(orden.slice(0,3).some(x=>x.r&&x.r.exDog))G.cnExDogPodium=(G.cnExDogPodium||0)+1;
    // Circuito (§ 4.12): las carreras de tier 2+ puntúan 25·18·15·12·10·8·6·4·2·1
    if((race.tier||1)>=2){
      if(!G.cnCircuitTable||typeof G.cnCircuitTable!=='object')G.cnCircuitTable={};
      orden.slice(0,CN_CIRCUIT_POINTS.length).forEach((x,i)=>{
        if(x.me)G.cnCircuitPoints=(G.cnCircuitPoints||0)+CN_CIRCUIT_POINTS[i];
        else G.cnCircuitTable[x.r.id]=(G.cnCircuitTable[x.r.id]||0)+CN_CIRCUIT_POINTS[i];
      });
    }
  }

  rs.finalPos=pos;rs.finalCatPos=catPos;rs.finalCatTotal=catRivals.length+1;rs.finalCat=myCat.label;rs.finalTime=totalTime;rs.finalPrize=prize;rs.done=true;
  checkAndUnlockAchievements();
  autoSave();
  G.screen='canicrossPostRace';
  render();
}

// ── INIT FLOW ─────────────────────────────────────────
window.doStartCanicross=()=>{
  const nm=document.getElementById('rname');if(nm)G.runner.name=cleanSavedText(nm.value);
  const rn=document.getElementById('runname');if(rn)G.runName=cleanSavedText(rn.value);
  if(!(G.runner.name||'').trim())G.runner.name='Corredor';
  G.runner.stats=applyAgeToStats({...SPEC_STATS[G.runner.specialty]},G.runner.age||25);
  G.canicrossMode=true;
  G.gameMode='canicross';
  // v96: aquí se ponía _saveSlot=0 si no había ranura, y el primer autoguardado pisaba la
  // ranura 1 sin avisar. Sin ranura no se autoguarda, como en los demás modos.
  G.cnMoney=500;G.cnSeason=1;
  G.cnSelectedRaces=[];G.cnCurrentRaceIdx=0;G.cnRaceResults=[];
  G.cnMonthIdx=0;G.cnOpenMonths=[];G.cnOpenSeasonMonths=[...CN_MONTHS];
  const f=freshState();   // paso 6: horas, equipación y consumibles de inicio
  ['cnHoursTotal','cnHoursPlan','cnHoursCmd','cnOwned','cnEquipped','cnConsumables','cnMinCare','cnBrokeSeason','cnFirme','cnEmpezada','cnNoticias'].forEach(k=>{G[k]=f[k];});
  G.cnVetHistory=[];G.cnBirthdayToastShown={};G.cnRaceState=null;
  G.dogs=[];G.activeDogId=null;G.cnNextDogId=1;G.cnRev=CN_REV;G.cnRivals={};G.cnNemesis={};G.cnSeasonShift={};G.cnNotebook={};G.cnCancelledRaces=[];cnWinterRoll();G._cnDogBreed=null;G._cnDogName=null;
  G.screen='canicrossCreateDog';
  render();
};

window.doCreateDog=()=>{
  const nm=document.getElementById('dogname');
  const name=cleanSavedText(nm?nm.value:'').trim();
  if(!name){showToast('Ponle nombre al perro primero');return;}
  if(!G._cnDogBreed){showToast('Elige una raza');return;}
  if(!G._cnAdoptionOrigin){showToast('Elige cómo llegó el perro a ti');return;}
  const prev=cnActiveDog();
  cnAddDog(cnInitDog(name,G._cnDogBreed));
  // Paso 7 (§ 4.3): al cambiar de perro, lo aprendido de la raza se queda; lo del
  // temperamento se olvida, pero tu nota se conserva, marcada con el nombre del anterior.
  if(prev&&G.cnNotebook){
    CN_BEHAVIOURS.filter(b=>(b.causes||[]).some(c=>c.temperament)).forEach(b=>{
      const n=G.cnNotebook[b.id];if(!n)return;
      n.seen=0;n.ctx=[];n.out=[];if(n.note&&!n.about)n.about=prev.name;
    });
  }
  // Apply adoption origin bond
  const origin=CN_ADOPTION_ORIGINS.find(o=>o.id===G._cnAdoptionOrigin);
  if(origin){
    cnActiveDog().bond=origin.bondStart;
    cnActiveDog().peakBond=origin.bondStart;
    cnActiveDog().adoptionOrigin=G._cnAdoptionOrigin;
    if(G._cnAdoptionOrigin==='retirado'){cnActiveDog().commands.forward=1;cnActiveDog().cmdHours.forward=CN_CMD_LEVEL_HOURS[0];}
    // RC-75: «viene entrenado» llegaba con un año y como un cachorro
    if(origin.edad){const x=cnActiveDog();x.age=origin.edad;x.speed+=origin.speed||0;x.stamina+=origin.stamina||0;}
  }
  // Lo que se cuenta de un perro no pasa al siguiente (RC-93)
  G._cnDogHealthyStreak=0;G._cnDogHealthyPrev=true;
  G.cnPreseasonDone=[];
  G._cnDogBreed=null;G._cnDogName=null;G._cnAdoptionOrigin=null;
  G.activeTab='game';G.screen='canicrossPreseason';
  autoSave();
  showToast(cnActiveDog().name+' ya vive en casa');
  render();
};

window.cnSelectBreed=breed=>{G._cnDogBreed=breed;const nm=document.getElementById('dogname');if(nm)G._cnDogName=cleanSavedText(nm.value);render();};

window.cnToggleSeasonMonth=m=>{
  if(!G.cnOpenSeasonMonths)G.cnOpenSeasonMonths=[];
  const i=G.cnOpenSeasonMonths.indexOf(m);
  if(i>=0)G.cnOpenSeasonMonths.splice(i,1);else G.cnOpenSeasonMonths.push(m);
  render();
};

window.cnToggleMonth=m=>{
  if(!G.cnOpenMonths)G.cnOpenMonths=[];
  const i=G.cnOpenMonths.indexOf(m);
  if(i>=0)G.cnOpenMonths.splice(i,1);else G.cnOpenMonths.push(m);
  render();
};

// ── EL MES: REPARTO DE HORAS (rediseño, paso 6 · § 4.9) ─────────────────────
// Sustituye a los bloques de entreno, a las vacaciones y a «Avanzar» por semanas. Cada mes
// repartes G.cnHoursTotal horas entre tú solo, el perro solo, los dos juntos y descansar; las
// horas del perro y de juntos van a un comando que eliges (niveles a 10, 25 y 50 h).
function cnHoursUsed(){const p=G.cnHoursPlan||{};return ['solo','perro','juntos','descanso'].reduce((a,k)=>a+(Number(p[k])||0),0);}
window.cnSetHours=(k,delta)=>{
  if(!['solo','perro','juntos','descanso'].includes(k))return;
  if(!G.cnHoursPlan||typeof G.cnHoursPlan!=='object')G.cnHoursPlan={solo:0,perro:0,juntos:0,descanso:0};
  const total=Number(G.cnHoursTotal)||CN_HOURS_TOTAL;
  const cur=Number(G.cnHoursPlan[k])||0;
  // §10.6: la suma nunca pasa del total
  G.cnHoursPlan[k]=Math.max(0,Math.min(cur+delta,cur+(total-cnHoursUsed())));
  render();
};
window.cnSetHoursCmd=id=>{if(CN_COMMANDS.some(c=>c.id===id)){G.cnHoursCmd=id;render();}};
function cnCmdLevel(h){return CN_CMD_LEVEL_HOURS.filter(x=>h>=x).length;}
function cnApplyMonthHours(){
  const d=cnActiveDog();const p=G.cnHoursPlan||{};const R=CN_HOURS_RATES;
  const h={solo:Number(p.solo)||0,perro:Number(p.perro)||0,juntos:Number(p.juntos)||0,descanso:Number(p.descanso)||0};
  const st=G.runner&&G.runner.stats;
  const bump=(k,v)=>{if(st&&st[k]!==undefined&&v)st[k]=Math.max(10,Math.min(100,Math.round(st[k]+v*statCapMult(st[k]))));};
  bump('resistencia',h.solo*R.solo.resistencia+h.juntos*R.juntos.resistencia);
  bump('velocidad',h.solo*R.solo.velocidad);
  bump('subida',h.solo*R.solo.subida);bump('bajada',h.solo*R.solo.bajada);
  if(!d)return;
  d.speed=Math.max(0,Math.min(100,(d.speed||50)+cnDogGain(d.speed||50,h.perro*R.perro.speed+h.juntos*R.juntos.speed)));
  d.stamina=Math.max(0,Math.min(100,(d.stamina||50)+cnDogGain(d.stamina||50,h.perro*R.perro.stamina)));
  // Comando elegido: horas del perro ×1, juntos ×1,5; un veterano en casa enseña (+25 %)
  const cmd=CN_COMMANDS.some(c=>c.id===G.cnHoursCmd)?G.cnHoursCmd:'forward';
  if(!d.cmdHours)d.cmdHours={};
  const antes=Number((d.commands||{})[cmd])||0;
  d.cmdHours[cmd]=(Number(d.cmdHours[cmd])||0)+(h.perro*R.perro.cmd+h.juntos*R.juntos.cmd)*(cnHomeDogs().length?1.25:1);
  const lv=Math.min(3,cnCmdLevel(d.cmdHours[cmd]));
  if(!d.commands)d.commands={};
  d.commands[cmd]=Math.max(antes,lv);
  if(d.commands[cmd]>antes)setTimeout(()=>showToast(antes===0?d.name+' aprende «'+cnCommandLabel(cmd)+'»':d.name+' entiende mejor «'+cnCommandLabel(cmd)+'» (nivel '+d.commands[cmd]+')'),60);
  // Vínculo: lo quita entrenar solo y lo dan las horas juntos y el descanso
  let bond=h.solo*R.solo.bond+h.juntos*R.juntos.bond+h.descanso*R.descanso.bond;
  if(cnHasTrait(d,'pegajoso')&&bond>0)bond*=1.3;
  // Dejar al perro solo tiene precio: menos de 8 h juntos o descansando en el mes
  if(h.juntos+h.descanso<8)bond-=cnHasTrait(d,'pegajoso')?4:2;
  // RC-94: el malinois se estresa si no trabaja, salvo que esté de baja o con algo
  const est=(CN_BREED_MODS[d.breed]||{}).sinEntreno||0;
  if(est&&!d.injury&&!d.condition&&h.perro+h.juntos<CN_ENTRENO_MIN){bond-=est;setTimeout(()=>showToast(d.name+' apenas ha entrenado y se estresa: −'+est+' de vínculo'),80);}
  d.bond=Math.max(0,Math.min(100,Math.round((d.bond||0)+bond)));
  d.peakBond=Math.max(d.peakBond||0,d.bond);cnMiraVinculo(d);
  // Fatiga, ánimo, salud y la sincronía de base
  d.fatigue=Math.max(0,Math.min(100,Math.round((Number(d.fatigue)||0)+h.perro*R.perro.fatigue+h.juntos*R.juntos.fatigue+h.descanso*R.descanso.fatigue+R.mes.fatigue)));
  const moodTarget=45+(d.bond||0)*0.3;
  d.mood=Math.round(Math.max(0,Math.min(100,cnMood(d.mood)*0.5+moodTarget*0.5+h.descanso*R.descanso.mood+(Math.random()*2-1)*10)));
  d.health=Math.max(0,Math.min(100,Math.round((d.health==null?100:d.health)+h.descanso*R.descanso.health)));
  d.syncBase=Math.max(0,Math.min(15,Math.round(((Number(d.syncBase)||0)*0.6+h.juntos*R.juntos.sync)*10)/10));
  cnTickCondition(d,28);
}
window.cnAdvanceWeek=()=>{
  if(cnSeasonOver()){showToast('Marzo ya ha terminado: cierra la temporada');return;}
  if(cnHoursUsed()<=0){showToast('Reparte las horas del mes');G.screen='canicrossTrainingSetup';render();return;}
  const doneMonth=cnMonth();   // BUG-17 (v96): el aviso nombra el mes que termina
  const falta=cnNoPresentado(),d=cnActiveDog(),baja=!!(d&&d.injury);
  G.cnRaceState=null;   // la carrera que se quedó a medias ya no se corre
  cnApplyMonthHours();
  cnEndMonth();
  if(falta)setTimeout(()=>showToast(falta.name+': no corristeis y la inscripción se pierde (€'+(falta.cost||0)+')'),100);
  if(baja&&!d.injury&&!cnSeasonOver())setTimeout(()=>showToast(d.name+' ya puede volver a correr'),200);
  if(cnCheckBroke())return;
  autoSave();render();
  const sig=cnSeasonOver()?'cierra la temporada':'ahora '+CN_MONTH_NAMES[cnMonth()].toLowerCase();
  setTimeout(()=>showToast((CN_MONTH_NAMES[doneMonth]||'Mes')+' completado ✓ · '+sig),150);
};
// ── ECONOMÍA (paso 6 · § 4.11) ─────────────────────────────────────────────
function cnSponsorIncome(){return Math.min(CN_SPONSOR_CAP,CN_SPONSOR_BASE+Math.round((G.followers||0)*CN_SPONSOR_PER_FOLLOWER));}
// Por debajo de −€200 sale una vez por temporada la pantalla de estrechez. No hay game over.
function cnCheckBroke(){
  if((G.cnMoney||0)>=CN_BROKE_LINE||G.cnBrokeSeason===G.cnSeason)return false;
  G.cnBrokeSeason=G.cnSeason;G.screen='canicrossQuiebra';autoSave();render();return true;
}
window.cnBrokeChoice=opt=>{
  const done=cnDoneIds();
  if(opt==='inscripciones'){
    const quitadas=(G.cnSelectedRaces||[]).filter(r=>!done.includes(r.id)&&CN_MONTHS.indexOf(r.month)>=(Number(G.cnMonthIdx)||0));
    G.cnSelectedRaces=(G.cnSelectedRaces||[]).filter(r=>!quitadas.includes(r));G.cnFirme=null;
    showToast(quitadas.length?'Renuncias a '+quitadas.length+' inscripción(es)':'No quedaban inscripciones');
  }else if(opt==='vender'){
    let total=0;
    ['harness','line','belt'].forEach(cat=>{
      (G.cnOwned[cat]||[]).forEach(id=>{const it=CN_EQUIP[cat].find(x=>x.id===id);if(it&&!it.start)total+=Math.round(it.price/2);});
      G.cnOwned[cat]=CN_EQUIP[cat].filter(x=>x.start).map(x=>x.id);G.cnEquipped[cat]=G.cnOwned[cat][0];
    });
    G.cnMoney=(G.cnMoney||0)+total;
    showToast(total?'Vendes la equipación por €'+total:'No tenías equipación que vender');
  }else if(opt==='minima'){
    G.cnMinCare=true;showToast('Manutención mínima hasta fin de temporada');
  }
  G.screen='canicrossHub';G.activeTab='game';autoSave();render();
};
// ── EQUIPACIÓN Y CONSUMIBLES (paso 6 · § 4.10) ─────────────────────────────
window.cnBuyEquip=(cat,id)=>{
  const it=(CN_EQUIP[cat]||[]).find(x=>x.id===id);if(!it)return;
  if((G.cnOwned[cat]||[]).includes(id)){showToast('Ya lo tienes');return;}
  if((G.cnMoney||0)<it.price){showToast('No te llega el dinero');return;}   // v111: se compraba a crédito sin límite
  G.cnMoney=(G.cnMoney||0)-it.price;
  G.cnOwned[cat]=[...(G.cnOwned[cat]||[]),id];
  showToast(it.name+' comprado');autoSave();render();
};
window.cnSelectEquip=(cat,id)=>{
  if(!(G.cnOwned[cat]||[]).includes(id))return;
  G.cnEquipped[cat]=id;render();
};
window.cnBuyConsumable=id=>{
  const c=CN_CONSUMABLES.find(x=>x.id===id);if(!c)return;
  if((G.cnMoney||0)<c.price){showToast('No te llega el dinero');return;}
  G.cnMoney=(G.cnMoney||0)-c.price;
  G.cnConsumables[id]=(Number(G.cnConsumables[id])||0)+1;
  autoSave();render();
};
// En la precarrera eliges qué consumibles llevas; se gastan al salir.
window.cnTogglePack=id=>{
  const rs=G.cnRaceState;if(!rs)return;
  if(!rs.pack)rs.pack={};
  if(!rs.pack[id]&&!(Number(G.cnConsumables[id])>0)){showToast('No te quedan: cómpralos en Equipo');return;}
  rs.pack[id]=!rs.pack[id];render();
};
// Lo que la equipación hace en un tramo: [tiempo, sincronía]
function cnEquipSeg(rs,seg,si,d){
  const eq=G.cnEquipped||{};const tir=cnHasTrait(d,'tirador');
  let t=1,sy=0;
  if(eq.harness==='h_xback'){if(seg.type==='flat'&&(rs.km||0)>=10)t*=0.96;if(seg.type==='descent')sy-=5;}
  if(eq.harness==='h_freemotion'){if(seg.type==='descent')sy+=6;if(seg.type==='flat')t*=1.03;}
  if(eq.line==='l_short'){if(seg.type==='flat')t*=1.03;if(si===0&&!tir)t*=1.02;}
  if(eq.line==='l_long'){if(seg.type==='flat'&&tir)t*=0.97;if(seg.type==='descent')sy-=4;}
  return [t,sy];
}
// Sincronía de salida que pone la equipación
function cnEquipStartSync(rs,d){
  const eq=G.cnEquipped||{};let sy=0;
  if(eq.belt==='b_hip')sy+=3;
  if(eq.line==='l_short'&&(rs.tier||1)>=3)sy+=5;
  if(eq.line==='l_long'&&cnHasTrait(d,'tirador'))sy-=6;
  return sy;
}

window.cnStartRace=idx=>{
  const race=(G.cnSelectedRaces||[])[idx];
  // RC-138: volver atrás y entrar otra vez no sortea otro día
  const antes=race&&cnAMedias(race.id);
  if(antes){G.cnCurrentRaceIdx=idx;G.screen=antes.morning?'canicrossRaceMorning':antes.packUsed?'canicrossSegment':G.manana?'manana':'canicrossPreRace';render();return;}
  if(!cnCanRace()){
    const d=cnActiveDog();
    if(!d){showToast('Aún no tienes perro');return;}
    if(d.injury&&d.injuryRaces>0){showToast(d.name+': '+cnMesesTxt(d.injuryRaces));return;}
    if(d.bond<cnRaceThreshold()){showToast('Para competir hace falta '+cnRaceThreshold()+' de vínculo, y tenéis '+d.bond);return;}
    showToast('El perro no puede correr ahora');return;
  }
  if(!race){showToast('Carrera no disponible');return;}
  // RC-214 (v130): abriendo noviembre en octubre se podía correr ya, y después la de diciembre
  if(race.month!==cnMonth()){showToast('Se corre en '+CN_MONTH_NAMES[race.month].toLowerCase());return;}
  G.cnCurrentRaceIdx=idx;
  // Achievement tracking
  if(cnActiveDog()&&cnActiveDog().bond<35)G._cnLowBondRaced=(G._cnLowBondRaced||0)+1;
  if(idx===0){
    const cmds=cnActiveDog()?.commands||{};
    if(CN_COMMANDS.every(k=>!(Number(cmds[k.id])||0)))G._cnRacedWithoutCommands=true;
    if(!(G.cnPreseasonDone||[]).length)G._cnPreseasonNothing=true;
  }
  // Paso 2: el perfil es el de la carrera (constants.js), siempre el mismo. Se busca por id
  // porque G.cnSelectedRaces guarda la copia que se hizo al elegirla.
  const def=CANICROSS_RACES.find(r=>r.id===race.id)||race;
  const segs=(def.segs||[]).map(sg=>({...sg}));
  const numSegs=segs.length;
  const basePace=def.refPace||240;   // queda por compatibilidad con la recompensa de devmode; el tiempo usa refPace
  G.cnRaceState={
    raceId:race.id,raceName:race.name,season:G.cnSeason||1,km:race.km,tier:race.tier,month:race.month,
    numSegs,segs,rivals:cnGenerateRivals(race),basePace,
    currentSeg:0,pendingEvent:null,paceChosen:false,
    time:0,bondDelta:0,impulso:null,timePenalty:0,
    dogBond:cnActiveDog().bond,runnerEnergy:100,
    eventLog:[],retired:false,injuryPending:null,done:false,
    // Paso 4: sincronía (la barra central), ánimo del día, fatiga ganada y la conducta.
    sync:0,mood:0,fatigueGained:0,behaviour:null,preBehaviour:null,lastMismatch:false,
  };
  {
    // Paso 5: temperatura real del día y el tiempo tramo a tramo
    const rs=G.cnRaceState;
    rs.tempReal=Math.round((def.tempBase!=null?def.tempBase:8)+(CN_WINTER_SHIFT[G.cnSeasonWinter]||0)+(Math.random()*6-3));
    rs.weatherTimeline=cnWeatherTimeline(segs.length,rs.tempReal);
  }
  {
    const rs=G.cnRaceState,dd=cnActiveDog();
    rs.mood=Math.max(0,Math.min(100,cnMood(dd.mood)+Math.round((Math.random()*2-1)*10)));
    rs.sync=Math.max(0,Math.min(100,Math.round(40+(dd.bond||0)*0.5-(cnHasTrait(dd,'miedoso')&&(race.tier||1)>=3?8:0)+(Number(dd.syncBase)||0)+(cnHomeDogs().length?4:0))));   // paso 7: el de casa le calma
    rs.pack={};   // paso 6: consumibles que llevas (se eligen en la precarrera)
    rs.preBehaviour=cnPickBehaviour(rs,'pre');cnNoteSeen(rs.preBehaviour);
    rs.behaviour=cnPickBehaviour(rs,'seg');cnNoteSeen(rs.behaviour);
    // La mañana de la carrera (§ 4.8): por encima de 16 °C se suspende; con algo de salud
    // (o si aparece hoy, más fácil con fatiga y poca salud) toca decidir antes de salir.
    if(rs.tempReal>CN_HEAT_CANCEL){rs.morning={type:'calor'};}
    else{
      if(!dd.condition&&Math.random()<0.04+(Number(dd.fatigue)||0)*0.002+(100-(dd.health==null?100:dd.health))*0.002)cnGiveCondition(dd);
      if(dd.condition){
        // § 4.8 decía vínculo < 15, pero con menos de cnRaceThreshold() (20-30) ni se sale: el
        // perro se niega con un vínculo justo por encima del umbral, ánimo bajo y algo serio.
        rs.morning=((dd.bond||0)<cnRaceThreshold()+5&&(rs.mood||0)<25&&dd.condition.severity>=2)?{type:'negativa'}:{type:'condicion'};
      }
    }
    if(rs.morning&&rs.morning.type!=='condicion'){
      // Suspendida o el perro no se levanta: la inscripción ya está pagada y no se corre.
      G.cnMoney=(G.cnMoney||0)-(race.cost||0);
      if(!Array.isArray(G.cnCancelledRaces))G.cnCancelledRaces=[];
      G.cnCancelledRaces.push({raceId:race.id,season:G.cnSeason,why:rs.morning.type});
    }
    if(rs.morning){G.screen='canicrossRaceMorning';render();return;}
  }
  G.manana=sorteaManana('canicross');   // v139
  G.screen=G.manana?'manana':'canicrossPreRace';render();
};

window.cnGoToRace=()=>{
  // Paso 6: los consumibles elegidos se gastan al tomar la salida
  const rs=G.cnRaceState;
  if(rs&&rs.pack&&!rs.packUsed){pasaVez('canicross');Object.keys(rs.pack).forEach(k=>{if(rs.pack[k])G.cnConsumables[k]=Math.max(0,(Number(G.cnConsumables[k])||0)-1);});rs.packUsed=true;
    // v122: la equipación cuenta aquí, la que llevas puesta. Antes se sumaba al abrir la precarrera, con la de la vez anterior.
    rs.sync=Math.max(0,Math.min(100,(rs.sync||0)+cnEquipStartSync(rs,cnActiveDog())));}
  G.screen='canicrossSegment';render();
};

window.cnNextSegment=()=>{
  const rs=G.cnRaceState;if(!rs)return;
  rs.currentSeg++;
  rs.pendingEvent=null;rs.paceChosen=false;
  if(rs.currentSeg>=rs.numSegs){cnFinishRace();return;}
  rs.behaviour=cnPickBehaviour(rs,'seg');cnNoteSeen(rs.behaviour);   // paso 4
  render();
};

window.cnMakeDecision=optIdx=>{
  const rs=G.cnRaceState;if(!rs||!rs.pendingEvent)return;
  const ev=rs.pendingEvent;
  const opt=(ev.options||[])[optIdx];if(!opt)return;
  const {hecho,dice}=cnAplica(opt,rs);
  rs.eventLog.push({seg:rs.currentSeg,event:ev,choice:optIdx,resolved:true,hiciste:opt.l,hecho,dice});
  rs.pendingEvent=null;
  if(rs.retired){cnFinishRace();}
  else if(rs.currentSeg+1>=rs.numSegs){cnFinishRace();}
  else{cnNextSegment();}
};

// ── EL DIÁLOGO (paso 4 · § 4.4) ─────────────────────────────────────────
// Sustituye a cnChoosePace(): el perro ha dicho algo (rs.behaviour), tú eliges intención y,
// si quieres, una orden. Se cruza lo que pide el perro con lo que haces.
// Probabilidad de que el perro obedezca una orden (§ 4.4).
function cnObedience(d,rs,cmd){
  const mastery=Number((d.commands||{})[cmd])||0;
  const fatigue=(Number(d.fatigue)||0)+(rs.fatigueGained||0);
  const cond=rs.forced?null:cnConditionDef(d);
  const moodPen=((cond||d.injury)?0.20:0)+(cnMood(rs.mood)<35?0.10:0)-((cond&&cond.obed)||0)
    +0.02*cnTempDev(d,cnSegTemp(rs,rs.currentSeg||0));   // paso 5: −0,02 por grado fuera de confort
  return Math.max(0.15,Math.min(0.95,0.25+(d.bond||0)*0.005+(rs.sync||0)*0.003+mastery*0.15+cnMentalObed()-fatigue*0.004-moodPen-(cnHasTrait(d,'cabezota')?0.15:0)));
}
// ¿Tiene sentido la orden ahora? Las de intención validan la tuya; las de situación, su caso.
function cnCommandFits(cmd,intent,rs,seg){
  const k=CN_COMMANDS.find(x=>x.id===cmd);if(!k)return false;
  if(k.valida)return k.valida===intent;
  if(cmd==='left')return seg&&seg.type==='descent';
  if(cmd==='leaveit')return !!(rs.behaviour&&rs.behaviour.distraction);
  if(cmd==='water')return !!(seg&&seg.aid);
  return false;
}
// Tabla de resolución (§ 4.4): [sincronía, tiempo, vínculo, fatiga]
const CN_CROSS={
  coincide:[8,0.97,1,1.00], coincideOrden:[4,0.98,0,1.00],
  difiere:[-12,1.06,-2,1.15], ordenAcertada:[5,0.99,1,1.08], ordenFallida:[-10,1.08,-3,1.20],
};
window.cnDecide=(intentId,cmd)=>{
  const rs=G.cnRaceState;if(!rs||rs.paceChosen||rs.pendingEvent||rs.morning)return;
  const intent=CN_INTENTS.find(x=>x.id===intentId);if(!intent)return;
  if(cmd===undefined&&typeof document!=='undefined'&&document.querySelector){
    const el=document.querySelector('input[name="cncmd"]:checked');cmd=el?el.value:'';
  }
  const d=cnActiveDog();if(!d)return;
  cmd=cmd&&(Number((d.commands||{})[cmd])||0)>=1?cmd:'';
  const seg=rs.segs?.[rs.currentSeg]||{km:(rs.km||8)/rs.numSegs,type:'flat'};
  const beh=rs.behaviour||{wants:'mantener'};
  // Sin piernas no se sigue al perro que tira: «Apretar» con menos de 40 no cuenta como acierto.
  const coincide=intent.id===beh.wants&&!(intent.id==='apretar'&&cnPiernas(rs)<40);
  const fits=cmd?cnCommandFits(cmd,intent.id,rs,seg):false;
  const obeys=cmd?Math.random()<cnObedience(d,rs,cmd):false;
  const ok=cmd&&fits&&obeys;
  const caso=coincide?(cmd?'coincideOrden':'coincide'):(cmd?(ok?'ordenAcertada':'ordenFallida'):'difiere');
  let [dSync,tMult,dBond,fMult]=CN_CROSS[caso];
  // Efecto propio de la orden cuando sale bien
  let extraT=1,extraF=1;
  if(ok){
    if(cmd==='forward')extraT=0.96;
    if(cmd==='hold')extraF=0.70;
    if(cmd==='easy')dSync+=6;
    if(cmd==='left'&&seg.type==='descent')extraT=0.94;
    if(cmd==='water')rs.fatigueGained=Math.max(0,(rs.fatigueGained||0)-12);
    if(cmd==='leaveit')rs.skipDistraction=true;
  }
  // cabezota: si el perro tenía razón y no le hiciste caso, la sincronía no baja tanto
  if(caso==='difiere'&&cnHasTrait(d,'cabezota'))dSync=Math.round(dSync/2);
  const syncBefore=rs.sync||0;
  rs.sync=Math.max(0,Math.min(100,syncBefore+dSync));
  rs.minSync=Math.min(rs.minSync==null?100:rs.minSync,rs.sync);   // paso 7: logro «Un solo animal»
  // Tiempo: el del trazado al nivel del equipo, por intención y cruce, entre la sincronía
  const raceDef=CANICROSS_RACES.find(x=>x.id===rs.raceId)||rs;
  const factorSync=0.85+0.003*syncBefore;
  // Paso 5: el suelo de este tramo con su tiempo (barro tras la lluvia, nieve) y el calor o frío
  const segNow={...seg,surface:cnSegSurface(rs,rs.currentSeg)};
  const tempNow=cnSegTemp(rs,rs.currentSeg);
  const snowM=segNow.surface==='nieve'?(d.breed==='husky'?0.95:d.breed==='vizsla'?1.05:1):1;
  // Paso 6: la equipación de hoy y los consumibles (chaleco con calor, abrigo con frío)
  const [eqT,eqSync]=cnEquipSeg(rs,seg,rs.currentSeg,d);
  rs.sync=Math.max(0,Math.min(100,rs.sync+eqSync));
  let tp=cnTempPen(d,tempNow);
  if(rs.pack&&rs.pack.coolvest&&tempNow>cnComfort(d).max)tp*=0.5;
  if(rs.pack&&rs.pack.coat&&tempNow<cnComfort(d).min)tp=0;   // solo valía por debajo de −4 °C: casi nunca
  const tm=Math.round(cnSegTime(raceDef,segNow,cnTeamLevel(),intent.time*tMult*extraT*snowM*eqT*cnImpulso(rs)*(1+tp))/factorSync);
  if(rs.impulso&&rs.impulso.tramos>0)rs.impulso.tramos--;
  // Golpe de calor (B3): muy por encima del confort y apretando dos tramos seguidos
  rs.apretarStreak=intent.id==='apretar'?(rs.apretarStreak||0)+1:0;
  if(rs.apretarStreak>=2&&tempNow>cnComfort(d).max+6&&!rs.injuryPending&&Math.random()<0.25)rs.injuryPending='golpe_calor';
  rs.time=(rs.time||0)+tm;
  // Piernas del corredor y fatiga del perro
  rs.runnerEnergy=Math.max(0,cnPiernas(rs)-cnCostePiernas(intent,seg));
  const staminaFactor=Math.max(0.6,(d.stamina||50)/100);
  let f=intent.fatigue/staminaFactor*(seg.type==='climb'?1.2:seg.type==='descent'?0.85:1)*fMult*extraF;
  if(cnHasTrait(d,'tirador'))f*=1.1;
  rs.fatigueGained=Math.round(((rs.fatigueGained||0)+f)*10)/10;
  rs.bondDelta=(rs.bondDelta||0)+dBond;
  rs.lastMismatch=!coincide&&!ok;
  rs.lastCross={caso,intent:intent.id,cmd:cmd||null,obeys,fits};
  cnNoteOutcome(beh,intent.id+(cmd?'+'+cmd:''),coincide||ok);
  // Si el perro ya no puede más, se para: la carrera acaba ahí.
  if((Number(d.fatigue)||0)+rs.fatigueGained>=100){
    rs.retired=true;
    setTimeout(()=>showToast(d.name+' se para y no quiere seguir'),50);
  }

  const ev=cnPickEvent(rs);
  // Evento 'dessinc': si el perro sabe «Izquierda», se puede parar a recolocarse. Daba −100 s: el mejor atajo del
  // modo, por una avería (RC-75).
  if(ev&&ev.id==='dessinc'&&(Number(d?.commands?.left)||0)>=1){
    ev.decision=true;
    ev.options=cnMontaOpciones([{l:'Recolocaros con «Izquierda»',bondMod:2,syncMod:12,timeLoss:10},{l:'Seguir así',bondMod:-5}],rs);
  }
  // «Deja» acertada corta la próxima distracción (v138: antes, cualquier cosa mala, hasta una cojera)
  if(ev&&rs.skipDistraction&&ev.distrae){rs.skipDistraction=false;rs.eventLog.push({seg:rs.currentSeg,event:{text:'[DOG] obedece «Deja» y sigue a lo suyo.',eventType:'pos'},resolved:true});}
  else if(ev&&!ev.decision){
    rs.eventLog.push({seg:rs.currentSeg,event:ev,resolved:true,...cnApplyEventAuto(ev,rs)});
  }else if(ev&&ev.decision){
    rs.pendingEvent=ev;
  }
  rs.paceChosen=true;
  if(!rs.pendingEvent){
    if(rs.retired){cnFinishRace();}
    else if(rs.currentSeg+1>=rs.numSegs){cnFinishRace();}
    else{cnNextSegment();}
  } else {
    render();
  }
};

// Lo que gasta un tramo en tus piernas: más en subida, menos en bajada
function cnCostePiernas(intent,seg){return Math.round(intent.legs*(seg.type==='climb'?1.3:seg.type==='descent'?0.8:1));}

window.cnToggleRace=id=>{
  const race=CANICROSS_RACES.find(r=>r.id===id);if(!race)return;
  const sel=G.cnSelectedRaces||[];
  const idx=sel.findIndex(r=>r.id===id);
  if(idx>=0&&G.cnFirme===id){showToast('La inscripción de '+CN_MONTH_NAMES[race.month].toLowerCase()+' ya está cerrada: si no corréis, se pierde');return;}
  if(idx>=0){G.cnSelectedRaces.splice(idx,1);}
  else{
    // B4: se podían elegir dos del mismo mes y el hub solo enseñaba una; la otra caducaba
    // sin verse. Ahora el selector lo impide y lo dice.
    const mismoMes=sel.find(r=>r.month===race.month);
    if(mismoMes){showToast('Ya tienes «'+mismoMes.name+'» en '+CN_MONTH_NAMES[race.month].toLowerCase()+': una carrera por mes');return;}
    if(sel.length>=6){showToast('Máximo 6 carreras: una por mes');return;}
    G.cnSelectedRaces=[...sel,race];
  }
  render();
};

window.cnConfirmCalendar=()=>{
  // RC-91 (v114): se exigía una carrera, y con menos de €15 no hay ninguna que se pueda pagar: la
  // partida se quedaba aquí para siempre. Se puede empezar sin ninguna y apuntarse luego.
  // I-38 (v122): de octubre a marzo. Iba por número de mes y «la primera carrera» era la de enero
  G.cnSelectedRaces=[...(G.cnSelectedRaces||[])].sort((a,b)=>CN_MONTHS.indexOf(a.month)-CN_MONTHS.indexOf(b.month));
  G.cnEmpezada=true;cnCierraInscripcion();
  G.activeTab='game';G.screen='canicrossHub';
  autoSave();
  const n=G.cnSelectedRaces.length;
  showToast(n?`Calendario confirmado: ${n} ${n===1?'carrera':'carreras'}`:'Empiezas sin carreras: puedes apuntarte en el calendario');
  render();
};

window.cnCallVet=type=>{
  const d=cnActiveDog(),v=CN_VET[type];if(!d||!v||!d.injury)return;
  const cost=v.coste;
  if((G.cnMoney||0)<cost){showToast('No te llega el dinero');return;}
  G.cnMoney-=cost;
  if(!G.cnVetHistory)G.cnVetHistory=[];
  G.cnVetHistory.push({type,season:G.cnSeason,cost});
  G._cnVetThisSeason=true;
  // RC-92: la básica quita un mes de baja; el completo, toda, y algo de salud. Antes la básica «reducía» de 1 a 1.
  d.injuryRaces=Math.max(0,(d.injuryRaces||0)-v.meses);
  if(v.salud)d.health=Math.min(100,cnSalud(d)+v.salud);
  if(d.injuryRaces===0){cnCurada(d);showToast(d.name+' se recupera ✓');}
  else showToast('Le queda '+cnMesesTxt(d.injuryRaces));
  autoSave();render();
};

// Por qué un perro deja de correr al cerrar la temporada, si le toca (RC-75 y RC-140)
function cnFinDeCarrera(d){
  if(!d||d.retired)return null;
  if(d.displasia&&(G.cnSeason||1)>=d.displasia.hasta)return 'displasia';
  return (d.age||1)+1>=CN_EDAD_TOPE?'edad':null;
}

window.cnEndSeason=()=>{
  const d=cnActiveDog(),fin=cnFinDeCarrera(d);
  // Displasia: un 8 % entre los 4 y los 7 años, una vez. Lo primero, porque al decidir se vuelve aquí a cerrar.
  if(d&&!d.retired&&!fin&&d.age>=4&&d.age<=7&&!G._cnDislasiaEvent&&Math.random()<0.08){
    G._cnDislasiaEvent=true;G.screen='canicrossDisplasia';render();return;
  }
  if(fin){cnRetireDogAs(d,false);d.porque=fin;}
  // Paso 6: el mini-patrocinio de la temporada, ligado a los seguidores
  G.cnMoney=(G.cnMoney||0)+cnSponsorIncome();
  // RC-44 (v122): si se retira, la temporada se cierra igual. Antes te quedabas en marzo con el perro nuevo.
  cnDoSeasonTransition(fin?'canicrossDogRetirement':null);
};

// Clasificación del circuito de la temporada: [{id|me, name, pts}] ordenada.
function cnCircuitStanding(){
  const t=Object.entries(G.cnCircuitTable||{}).map(([id,pts])=>({id,name:(G.cnRivals&&G.cnRivals[id]&&G.cnRivals[id].name)||id,pts}));
  t.push({id:'me',name:G.runner.name||'Tú',pts:G.cnCircuitPoints||0,me:true});
  return t.sort((a,b)=>b.pts-a.pts||(a.me?-1:1));
}
window.cnDoSeasonTransition=function cnDoSeasonTransition(destino){
  // Paso 7: campeón del circuito y reinicio
  const st=cnCircuitStanding();
  if((G.cnCircuitPoints||0)>0&&st[0]&&st[0].me)G.cnCircuitWins=(G.cnCircuitWins||0)+1;
  G.cnCircuitPoints=0;G.cnCircuitTable={};
  // Paso 7 (§ 4.14): el corredor envejece; desde los 45 pierde algo cada temporada
  G.runner.age=(G.runner.age||25)+1;
  if(G.runner.age>=45&&G.runner.stats){const k=G.runner.age>=55?2:1;Object.keys(G.runner.stats).forEach(s=>{G.runner.stats[s]=Math.max(10,G.runner.stats[s]-k);});}
  cnDogs().forEach(x=>{if(!x.retired)x.seasonsWithYou=(x.seasonsWithYou||0)+1;});
  // ── Achievement tracking: end of cn season ──────────────────
  const thisSeason=G.cnSeason||1;
  const seasonResults=(G.cnRaceResults||[]).filter(r=>r.season===thisSeason);
  // Perfect season check
  if(seasonResults.length>=3&&seasonResults.every(r=>!r.dnf&&r.pos===1)){
    G._cnPerfectSeasons=(G._cnPerfectSeasons||0)+1;
  }
  // Dog healthy streak
  const dogInjuredThisSeason=!!(cnActiveDog()&&cnActiveDog().injuryT===thisSeason);
  if(!dogInjuredThisSeason){
    G._cnDogHealthyStreak=(G._cnDogHealthyStreak||0)+1;
  } else {
    if(G._cnDogHealthyPrev===false)G._cnDogInjury2Consecutive=true;
    G._cnDogHealthyStreak=0;
  }
  G._cnDogHealthyPrev=!dogInjuredThisSeason;
  // Vet check
  if(!G._cnVetThisSeason)G._cnIgnoredVetSeason=true;
  G._cnVetThisSeason=false;
  checkAndUnlockAchievements(true);
  // ────────────────────────────────────────────────────────────
  G.cnSeason=(G.cnSeason||1)+1;
  G.cnMonthIdx=0;G.cnSelectedRaces=[];G.cnCurrentRaceIdx=0;G.cnOpenMonths=[];
  G.cnRaceState=null;G.cnMinCare=false;G.cnFirme=null;G.cnEmpezada=false;
  // Cumplen años todos, también los de casa (RC-75). De abril a septiembre se cura lo que hubiera (RC-92).
  cnDogs().forEach(x=>{
    x.age=(x.age||1)+1;cnCurada(x);x.condition=null;
    // Paso 7 (§ 4.13): ya no hay muerte. Con la edad baja la salud y el juego sugiere el retiro.
    if(!x.retired&&x.age>=7)x.health=Math.max(1,cnSalud(x)-5);
  });
  G.cnPreseasonDone=[];   // paso 6 (§ 2.3): la pretemporada vuelve cada año
  // §0.4 del diseño: el cumpleaños (+3 vínculo) lo daban el hub y la ficha del perro al
  // pintarse. Ahora, aquí, al empezar la temporada: una pantalla no cambia la partida.
  cnCheckBirthday();
  cnWinterRoll();   // paso 5: cada temporada, su invierno
  cnDogs().forEach(x=>{x.fatigue=Math.max(0,(Number(x.fatigue)||0)-40);});   // paso 4: el verano descansa
  G.cnNoticias=cnAgeRivals();   // paso 3: los rivales cumplen años y su nivel sigue a su perro
  checkAndUnlockAchievements();   // con la temporada nueva: los de «completar N»
  G.activeTab='game';G.screen=destino||'canicrossPreseason';
  autoSave();render();
};

window.cnResolveDislasia=opt=>{
  const d=cnActiveDog();if(!d)return;
  if(opt==='treat'){
    if((G.cnMoney||0)<300){showToast('No te llega para el tratamiento (€300)');return;}
    G.cnMoney-=300;
    d.displasia={tratada:true,hasta:(G.cnSeason||1)+2};
    d.speed=Math.round((d.speed||50)*0.85);
    d.stamina=Math.round((d.stamina||50)*0.85);
    showToast('Empieza el tratamiento');
    cnEndSeason();   // v111: iba directo a la transición y ese año ni cumplía años ni se cobraba el patrocinio
  } else if(opt==='retire'){
    d.displasia={tratada:true,hasta:G.cnSeason||1};
    cnEndSeason();
  } else if(opt==='ignore'){
    d.displasia={tratada:false,hasta:(G.cnSeason||1)+1};
    d.bond=Math.max(0,(d.bond||0)-5);
    showToast(d.name+' nota que no le cuidas. −5 de vínculo');
    cnEndSeason();
  }
};

// ── RETIRO Y DESTINOS (paso 7 · § 4.13) ────────────────────────────────────
// El destino sale de cómo lo has tratado. «Deportivo» solo si lo dejas tú estando él capaz:
// sigue corriendo con otra persona y aparece entre los rivales.
function cnDestiny(d,voluntary){
  const h=d.health==null?100:d.health;
  if(h<40||(d.forcedRaces||0)>=2)return 'frio';
  if(voluntary&&(d.age||1)<=6&&h>=60)return 'deportivo';
  if((d.peakBond||0)>=70&&h>=50)return 'casa';
  if((d.peakBond||0)>=40)return 'familia';
  return 'frio';
}
function cnRetireDogAs(d,voluntary){
  if(!d)return;
  d.retired=true;d.retiredSeason=G.cnSeason||1;
  d.seasonsWithYou=(G.cnSeason||1)-(d.birthSeason||1)+1;
  d.destiny=cnDestiny(d,voluntary);
  d.status=d.destiny==='casa'?'casa':d.destiny==='deportivo'?'deportivo':'adoptado';
  if(d.destiny==='deportivo'){
    const level=Math.round(Math.max(20,Math.min(97,cnDogPerf(d)*0.55+55*0.45)));
    const human=CN_FILL_HUMANS[(d.id*7+3)%CN_FILL_HUMANS.length]+' '+['Ruiz','Ibarra','Sanz','Prats','Lago','Vera'][(d.id||0)%6];
    if(!G.cnRivals||typeof G.cnRivals!=='object')G.cnRivals={};
    G.cnRivals['dog_'+d.id]={name:human+' · '+d.name,human,dog:d.name,level,style:'regular',age:25+((d.id*13)%25),dogAge:d.age||3,
      tier:level<45?1:level<60?2:level<72?3:4,exDog:true,tiers:level<45?[1,2]:level<60?[2,3]:level<72?[3,4]:[4]};
  }
  prGuardarLegado();   // abre La Protectora en el menú
}
window.cnRetireDog=()=>{
  const d=cnActiveDog();if(!d)return;
  cnRetireDogAs(d,true);d.porque='tu';
  // RC-44: con marzo terminado, retirarle cierra también la temporada
  if(cnSeasonOver()){G.cnMoney=(G.cnMoney||0)+cnSponsorIncome();cnDoSeasonTransition('canicrossDogRetirement');return;}
  G.screen='canicrossDogRetirement';autoSave();render();
};
// Antes de decidirlo, qué va a ser de él (E-29)
window.cnPideRetiro=()=>{
  const d=cnActiveDog();if(!d||d.retired)return;
  const q={casa:'Se queda contigo, en casa.',familia:'Se va a vivir con una familia.',deportivo:'Tiene años por delante: seguirá corriendo, con otra persona.',frio:'Se va con una familia de acogida.'}[cnDestiny(d,true)];
  pregunta({titulo:`¿Retirar a ${d.name}?`,texto:q+(cnSeasonOver()?'':' La temporada está a medias: seguirías con otro perro desde este mes.'),boton:'Retirar'},()=>cnRetireDog());
};
// Tu retiro: lo abre el perro, no lo impone (§ 4.14). Lleva al epílogo.
function cnRunnerCanRetire(){return (G.runner.age||25)>=45&&cnDogs().filter(x=>x.retired).length>=2;}
window.cnRunnerRetire=()=>{checkAndUnlockAchievements();G.cnPhase='fin';G.screen='canicrossEpilogo';autoSave();render();};

window.cnNewDogAfterRetirement=()=>{
  if(cnActiveDog()&&!cnActiveDog().retired)cnActiveDog().retired=true;
  G._cnDogBreed=null;G._cnDogName=null;
  delete G._cnDislasiaEvent;
  G.screen='canicrossCreateDog';render();
};

// ══════════════════════════════════════════════════════
//  RENDER — CANICROSS
// ══════════════════════════════════════════════════════

const CN_ADOPTION_ORIGINS=[
  {id:'cachorro', icon:'perro', label:'Cachorro propio',
   desc:'Lo has criado desde pequeño. El vínculo es frágil al principio pero puede ser el más fuerte.',
   bondStart:5, note:'Vínculo inicial 5'},
  {id:'rescate', icon:'casa', label:'Rescate / protectora',
   desc:'Lo adoptaste de una protectora. Ya sabe confiar. Llega con historia y con ganas de empezar de nuevo.',
   bondStart:15, note:'Vínculo inicial 15'},
  {id:'retirado', icon:'medalla', label:'De corredor retirado',
   desc:'Su anterior compañero tuvo que dejarlo. Viene entrenado, sabe lo que es una carrera y ya conoce la orden «Adelante». Rinde desde el primer día, pero os quedan menos años juntos.',
   bondStart:25, edad:4, speed:2, stamina:4, note:'4 años · vínculo inicial 25 · sabe «Adelante»'},
];

const CN_PRESEASON_ACTS=[
  {id:'salida',  icon:'temporada', label:'Primera salida juntos',
   desc:'Un paseo largo por el monte para conoceros. Sin cronómetro, sin presión. Solo vosotros.',
   bondBonus:8, healthBonus:5, mentalBonus:2},
  {id:'vet',     icon:'cruz', label:'Revisión veterinaria',
   desc:'Chequeo completo antes de la temporada. El perro sale sano, con las vacunas al día y el chip actualizado.',
   healthBonus:12, bondBonus:2},
  {id:'adiest',  icon:'charla', label:'Primeras órdenes',
   desc:'Primeras sesiones de órdenes juntos. Aprende a leerte, y tú a leerle.',
   bondBonus:7, teachFirst:true},
  {id:'social',  icon:'personas', label:'Entreno con otros equipos',
   desc:'Os unís a un grupo de canicross. Aprendes a mantener la calma con otros perros alrededor.',
   bondBonus:5, mentalBonus:3},
];

window.cnSelectOrigin=id=>{G._cnAdoptionOrigin=id;render();};

window.cnDoPreseasonAct=id=>{
  const act=CN_PRESEASON_ACTS.find(a=>a.id===id);if(!act)return;
  if(!G.cnPreseasonDone)G.cnPreseasonDone=[];
  if(G.cnPreseasonDone.includes(id))return;
  const d=cnActiveDog();
  if(act.bondBonus&&d){d.bond=Math.min(100,(d.bond||0)+act.bondBonus);d.peakBond=Math.max(d.peakBond||0,d.bond);}
  if(act.healthBonus&&d)d.health=Math.min(100,cnSalud(d)+act.healthBonus);
  if(id==='vet'&&d){d.condition=null;(G.cnVetHistory=G.cnVetHistory||[]).push({type:'revision',season:G.cnSeason||1,cost:0});G._cnVetThisSeason=true;}   // «el perro sale sano»; y cuenta como veterinario (G-12)
  if(act.mentalBonus)cnSubeMental(act.mentalBonus);
  if(act.teachFirst&&d){d.commands=d.commands||{};if(!(Number(d.commands.forward)||0)){d.commands.forward=1;d.cmdHours=d.cmdHours||{};d.cmdHours.forward=Math.max(d.cmdHours.forward||0,CN_CMD_LEVEL_HOURS[0]);showToast(d.name+' aprende «Adelante» en el entreno');}}
  G.cnPreseasonDone.push(id);
  autoSave();render();
  setTimeout(()=>showToast(act.label+' completado ✓'),100);
};

// Las dos salidas empiezan de cero y sin ranura (así no se pisa la vieja sin preguntar).
window.cnAntiguaNueva=()=>{G=freshState();G.gameMode='canicross';G.screen='intro';render();};
window.cnAntiguaVolver=()=>{G=freshState();G.screen='saveScreen';render();};

window.cnMorningChoice=opt=>{
  const rs=G.cnRaceState,d=cnActiveDog();if(!rs||!d)return;
  const race=(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx]||{};
  const aCasa=()=>{G.cnRaceState=null;G.screen='canicrossHub';G.activeTab='game';autoSave();render();};
  if(opt==='volver'){aCasa();return;}
  if(opt==='nocorrer'){
    G.cnMoney=(G.cnMoney||0)-(race.cost||0);
    if(!Array.isArray(G.cnCancelledRaces))G.cnCancelledRaces=[];
    G.cnCancelledRaces.push({raceId:race.id,season:G.cnSeason,why:'baja'});
    aCasa();return;
  }
  if(opt==='cuidado'){
    // Paso 6: un sobre de electrolitos; si no te quedan, lo compras ahí mismo
    if(Number(G.cnConsumables.electrolytes)>0)G.cnConsumables.electrolytes--;
    else G.cnMoney=(G.cnMoney||0)-8;
    if(d.condition&&Math.random()<0.6){
      d.condition.severity-=1;
      if(d.condition.severity<=0){d.condition=null;showToast('Funciona: '+d.name+' está mejor');}
      else showToast('Algo mejor, no del todo');
    }else showToast('Hoy no ha bastado');
  }
  if(opt==='forzar'){
    G.cnMoney=(G.cnMoney||0)-35;rs.forced=true;d.forcedRaces=(d.forcedRaces||0)+1;
    d.bond=Math.max(0,(d.bond||0)-8);   // incondicional: el perro lo nota
  }
  if(opt!=='forzar')rs.couldForce=true;   // paso 7: tuvo algo, pudiste forzar y no lo hiciste
  rs.morning=null;G.screen='canicrossPreRace';render();
};

// 3. El cuaderno (§ 4.3): revelación progresiva y la nota del jugador.
window.cnSaveNote=(id,txt)=>{
  if(!G.cnNotebook||!G.cnNotebook[id])return;
  G.cnNotebook[id].note=String(txt||'').slice(0,280);G.cnNotebook[id].about=null;autoSave();
};

// ── CALIBRACIÓN (rediseño, paso 8 · § 12) ─────────────────────────────────────
// Corre n carreras de cada tier con un equipo de nivel `level` y devuelve la distribución
// de posiciones: lo que hace falta para ajustar CN_TIER_LEVELS contra una tabla y no contra
// una intuición. No toca la partida: deja G.cnRivals y G.cnSeasonShift como estaban.
function cnCalibrate(level,n,intentId,sync){
  const intent=CN_INTENTS.find(x=>x.id===(intentId||'mantener'))||CN_INTENTS[1];
  const fs=0.85+0.003*(sync==null?60:sync);
  const keep=JSON.stringify({r:G.cnRivals||{},s:G.cnSeasonShift||{}});
  const out={};
  try{
    [1,2,3,4].forEach(tier=>{
      const races=CANICROSS_RACES.filter(r=>r.tier===tier);
      const pos=[];let campo=0;
      for(let k=0;k<n;k++){
        const race=races[k%races.length];
        if(k%5===0)G.cnSeasonShift={};   // una «temporada» cada cinco carreras
        const rv=cnGenerateRivals(race);
        const my=race.segs.reduce((a,sg)=>a+cnSegTime(race,sg,level,intent.time),0)/fs;
        pos.push(rv.filter(r=>cnRivalTime(r)<my).length+1);campo+=rv.length+1;
      }
      const pct=f=>Math.round(pos.filter(f).length/pos.length*100);
      out[tier]={win:pct(p=>p===1),podio:pct(p=>p<=3),top5:pct(p=>p<=5),media:Math.round(pos.reduce((a,b)=>a+b,0)/pos.length*10)/10,campo:Math.round(campo/n)};
    });
  }finally{
    const k=JSON.parse(keep);G.cnRivals=k.r;G.cnSeasonShift=k.s;
  }
  return out;
}
