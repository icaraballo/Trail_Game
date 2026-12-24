// ══════════════════════════════════════
//  LA PROTECTORA — segunda pasada de Canicross (vault: Modos/TG-Modo-Canicross § La Protectora)
// ══════════════════════════════════════
// Lo que viene después del epílogo: ya no corres, lees perros que no son tuyos. Es una fase de
// Canicross (G.cnPhase==='protectora'), no un modo aparte: mismo perro en casa, mismo cuaderno,
// mismos seguidores (que ahora son socios) y mismo dinero (G.cnMoney).
//
// Lo que NO se enseña nunca con un número: qué le pasa al perro (d.causa, d.causa2) ni cuánto se
// ha soltado (d.suelto). Se ven sus gestos y su línea. Equivocarse de programa no avisa: el mes
// pasa y la línea sigue igual. Al irse, su ficha se cierra y se sabe qué tenía; de ahí aprende el
// cuaderno de la protectora.
//
// Estado: una sola entrada, G.prote. Pantallas en protectora-render.js.

MODE_STATE.protectora=()=>({prote:null,_prFicha:null});   // _prFicha: id del perro abierto (no se guarda)

// ── Datos ──────────────────────────────
// Seis causas y su programa. `era`: cómo se cuenta al cerrar la ficha.
const PR_CAUSAS={
  miedo:     {label:'miedo',            era:'Era miedo.'},
  dolor:     {label:'dolor',            era:'Le dolía algo.'},
  energia:   {label:'le sobraba perro', era:'Le sobraba energía y le faltaba en qué gastarla.'},
  duelo:     {label:'echaba de menos',  era:'Echaba de menos a alguien.'},
  perros:    {label:'otros perros',     era:'No sabía estar con otros perros.'},
  educacion: {label:'nadie le enseñó',  era:'Nadie le había enseñado nada.'},
};
const PR_PROGRAMAS=[
  {id:'basico',   label:'Solo cuidados',       h:3,  coste:0,  cura:null,       desc:'Comida, paseo y limpieza. Está atendido, nada más.'},
  {id:'observar', label:'Un mes mirándole',    h:6,  coste:0,  cura:null,       desc:'Sentarte a verle, sin pedirle nada. Verás gestos que no engañan, y lo que empieces después cundirá más.'},
  {id:'calma',    label:'Presencia tranquila', h:12, coste:0,  cura:'miedo',    desc:'Estar cerca sin tocarle, hasta que se acerque él.'},
  {id:'clinica',  label:'Clínica y reposo',    h:5,  coste:60, cura:'dolor',    desc:'Placas, tratamiento y paseos cortos.'},
  {id:'trabajo',  label:'Correr y trabajar',   h:12, coste:10, cura:'energia',  desc:'Arnés, monte y tareas. Que llegue a la noche sin ganas de más. Coge forma.'},
  {id:'casa',     label:'Vida de casa',        h:9,  coste:0,  cura:'duelo',    desc:'Las tardes en la oficina, con gente alrededor.'},
  {id:'grupo',    label:'Salir en grupo',      h:10, coste:15, cura:'perros',   desc:'Paseos en paralelo con perros tranquilos, cada día más cerca.'},
  {id:'escuela',  label:'Aprender lo básico',  h:10, coste:10, cura:'educacion',desc:'Sentarse, esperar, caminar al lado. Cinco minutos, muchas veces.'},
];
// Gestos: frases secas, como en carrera. `causas`: lo que puede haber detrás (dos = ambiguo).
// Los que llevan el id de una conducta de CN_BEHAVIOURS se leen con tu cuaderno de corredor.
const PR_GESTOS=[
  {id:'orejas_atras',   causas:['miedo','perros'],     text:'[DOG] lleva las orejas hacia atrás y la cola baja.'},
  {id:'pre_tiembla',    causas:['miedo','dolor'],      text:'[DOG] tiembla un poco y se sienta sobre tus pies.'},
  {id:'p_rincon',       causas:['miedo'],              text:'[DOG] duerme en el rincón más lejano, de cara a la puerta.'},
  {id:'p_cuenco',       causas:['miedo'],              text:'[DOG] come solo cuando te alejas del cuenco.'},
  {id:'p_mano',         causas:['miedo','dolor'],      text:'[DOG] se aparta cuando levantas la mano.'},
  {id:'pre_lame_pata',  causas:['dolor'],              text:'[DOG] se lame una pata delantera.'},
  {id:'levanta_pata',   causas:['dolor'],              text:'[DOG] levanta una pata del suelo cuando os paráis un segundo.'},
  {id:'trote_corto',    causas:['dolor','duelo'],      text:'[DOG] acorta el paso y cambia a un trote corto.'},
  {id:'p_escalon',      causas:['dolor'],              text:'[DOG] se queda mirando el escalón antes de subirlo.'},
  {id:'tira_sin_mirar', causas:['energia','educacion'],text:'[DOG] tira del arnés y mira al frente. No se gira.'},
  {id:'pre_cola_alta',  causas:['energia'],            text:'[DOG] lleva la cola alta y no para de moverse.'},
  {id:'p_manta',        causas:['energia','duelo'],    text:'[DOG] ha hecho tiras la manta esta noche.'},
  {id:'p_vueltas',      causas:['energia'],            text:'[DOG] da vueltas al patio, siempre hacia el mismo lado.'},
  {id:'busca_mirada',   causas:['duelo','miedo'],      text:'[DOG] gira la cabeza para mirarte cada pocos pasos.'},
  {id:'pre_tumbado',    causas:['duelo','dolor'],      text:'[DOG] se tumba en cuanto os paráis un momento.'},
  {id:'p_puerta',       causas:['duelo'],              text:'[DOG] se sienta delante de la puerta a la misma hora, todas las tardes.'},
  {id:'p_plato',        causas:['duelo'],              text:'[DOG] deja el plato a medias.'},
  {id:'pre_ladra',      causas:['perros','energia'],   text:'[DOG] ladra a los perros de al lado.'},
  {id:'mira_reojo',     causas:['perros'],             text:'[DOG] mira de reojo al perro que pasa por delante.'},
  {id:'p_valla',        causas:['perros'],             text:'[DOG] se queda rígid{o|a} cuando otro perro se acerca a la valla.'},
  {id:'p_paso',         causas:['perros','miedo'],     text:'[DOG] no pasa por el pasillo si hay alguien en los otros cheniles.'},
  {id:'distraido_olor', causas:['educacion'],          text:'[DOG] se distrae con el olor del monte y gira la cabeza.'},
  {id:'zigzag',         causas:['educacion','energia'],text:'[DOG] va en zigzag de un lado al otro del camino.'},
  {id:'p_mesa',         causas:['educacion'],          text:'[DOG] se sube a la mesa y se come tu bocadillo sin mirarte.'},
  {id:'p_nombre',       causas:['educacion','duelo'],  text:'[DOG] no levanta la cabeza cuando dices su nombre.'},
];
// Lo que se ve cuando va bien. Nunca dice «has acertado».
const PR_SENALES=[
  '[DOG] ha dormido de lado, con las patas estiradas.',
  '[DOG] te trae una piedra y la deja en el suelo.',
  '[DOG] se ha acercado a olerte la mano.',
  '[DOG] se sacude de arriba abajo al salir y echa a andar.',
  '[DOG] bosteza, se tumba y apoya la cabeza en tu bota.',
  '[DOG] ha comido delante de todos.',
  '[DOG] mueve la cola al oír la furgoneta.',
  '[DOG] juega sol{o|a} con una rama en el patio.',
];
// Quién llega: el problema y una línea de historia. La causa es una probabilidad, no un letrero.
// {o|a}: terminación según el sexo. `meses`: cuándo puede llegar; `sexo` y `razas`, si la historia lo pide (RC-76).
const PR_CASOS=[
  {id:'devuelto',  hist:'L{o|a} han devuelto dos veces porque tira de la correa.',               causas:{energia:5,educacion:3,miedo:2}, edad:[1,5]},
  {id:'viudo',     hist:'Su dueño murió. En la familia nadie puede tenerl{o|a}.',                  causas:{duelo:7,dolor:3},               edad:[11,13]},
  {id:'trespatas', hist:'Tres patas. L{o|a} encontraron en una cuneta.',                          causas:{dolor:4,miedo:4,duelo:2},       edad:[2,7]},
  {id:'gorra',     hist:'Ladra a los hombres con gorra.',                                          causas:{miedo:8,educacion:2},           edad:[2,7]},
  {id:'finca',     hist:'Ha vivido cinco años atad{o|a} en una finca.',                           causas:{miedo:4,energia:3,educacion:3}, edad:[5,7]},
  {id:'mudanza',   hist:'La familia se mudó y en el piso nuevo no admiten perros.',                causas:{duelo:6,educacion:2,energia:2}, edad:[2,9]},
  {id:'caza',      hist:'Era de caza. Acabó la temporada y apareció en un camino.',                causas:{miedo:4,dolor:3,duelo:3},       edad:[3,8], razas:['podenco','mestizo','vizsla','galgo']},
  {id:'navidad',   hist:'Regalo de Navidad. Han tardado ocho meses en traerl{o|a}.',              causas:{educacion:6,energia:4},         edad:[1,1], meses:[7,8,9]},
  {id:'pelea',     hist:'Se peleó en el parque. Pone el informe: «agresiv{o|a}».',                causas:{perros:6,dolor:2,miedo:2},      edad:[2,8]},
  {id:'terraza',   hist:'Vivía en una terraza. Los vecinos llamaron.',                              causas:{energia:4,perros:3,duelo:3},    edad:[1,6]},
  {id:'bebe',      hist:'Llegó un bebé y {él|ella} dejó de caber.',                                causas:{duelo:5,educacion:3,miedo:2},   edad:[2,8]},
  {id:'camada',    hist:'L{o|a} separaron de la camada con cinco semanas.',                        causas:{perros:5,miedo:3,educacion:2},  edad:[1,3]},
  {id:'mushing',   hist:'Tiraba de un trineo en un parque de nieve. El parque cerró.',              causas:{energia:6,dolor:3,duelo:1},     edad:[3,7]},
  {id:'coche',     hist:'L{o|a} atropelló un coche. Nadie ha reclamado.',                          causas:{dolor:6,miedo:4},               edad:[1,9]},
  {id:'residencia',hist:'Su dueña ha entrado en una residencia. Pregunta por {él|ella} cada día.', causas:{duelo:8,dolor:2},               edad:[8,13]},
  {id:'obra',      hist:'Guardaba una obra. La obra se terminó.',                                    causas:{perros:3,miedo:3,energia:4},    edad:[3,8]},
  {id:'come',      hist:'«Se lo come todo», dice la nota que traía al cuello.',                      causas:{educacion:5,energia:3,duelo:2}, edad:[1,4]},
  {id:'galgo',     hist:'Un{|a} galg{o|a}. No sabe subir escaleras ni qué es un sofá.',              causas:{miedo:6,dolor:3,perros:1},      edad:[3,6]},
  {id:'monte',     hist:'Llevaba semanas sol{o|a} en el monte. Costó tres noches cogerl{o|a}.',   causas:{miedo:7,educacion:3},           edad:[2,6]},
  {id:'hermanos',  hist:'Eran dos. Al otro ya lo han adoptado.',                                     causas:{duelo:6,perros:2,miedo:2},      edad:[2,9]},
  {id:'deporte',   hist:'Corría con alguien que se cansó de correr.',                                causas:{energia:7,dolor:2,duelo:1},     edad:[3,5]},
  {id:'criadero',  hist:'Siete años criando en una jaula.',                                          causas:{miedo:6,dolor:3,educacion:1},   edad:[7,9], sexo:'hembra'},
];
const PR_NOMBRES={
  macho:['Argi','Bruno','Canelo','Duque','Eko','Farruco','Galán','Hugo','Inti','Jaro','Lobo','Momo','Nubarrón','Otso','Pipo','Roque','Simón','Tizón','Urko','Viento','Xolo','Zipi'],
  hembra:['Aska','Bruma','Cala','Dana','Estrella','Fara','Gala','Haizea','Iris','Jara','Lluvia','Maca','Niebla','Olivia','Perla','Rula','Sombra','Trufa','Uxue','Vera','Yuca','Zarza'],
};
const PR_RAZAS=['mestizo','mestizo','mestizo','mestizo','podenco','galgo','pastor','husky','malinois','vizsla','bodeguero'];
const PR_RAZA_LABEL={mestizo:'Mestiz{o|a}',podenco:'Podenc{o|a}',galgo:'Galg{o|a}',pastor:'Cruce de pastor',husky:'Husky',malinois:'Malinois',vizsla:'Vizsla',bodeguero:'Bodeguer{o|a}'};
// Quién viene a adoptar. `mal`: lo que ahí no va a salir bien si el perro aún no está suelto.
const PR_FAMILIAS=[
  {id:'ninos',   text:'Una pareja con dos niños pequeños.',                          mal:['miedo','dolor']},
  {id:'otro',    text:'Una mujer que ya tiene otro perro.',                          mal:['perros']},
  {id:'piso',    text:'Un chico que vive en un piso y trabaja ocho horas fuera.',    mal:['energia','duelo']},
  {id:'mayores', text:'Una pareja jubilada que pasea despacio.',                     mal:['energia','educacion']},
  {id:'monte',   text:'Una familia que sale al monte todos los fines de semana.',    mal:['dolor']},
  {id:'granja',  text:'Gente de un caserío, con ovejas y tres perros sueltos.',      mal:['perros','miedo']},
  {id:'sola',    text:'Una mujer que trabaja en casa y vive sola.',                  mal:['energia']},
];
const PR_OBRAS=[
  {id:'cheniles1',label:'Dos cheniles más', coste:500, desc:'De 4 a 6 plazas.'},
  {id:'cheniles2',label:'El ala nueva',      coste:900, desc:'De 6 a 8 plazas.', antes:'cheniles1'},
  {id:'sala',     label:'Sala tranquila',    coste:450, desc:'Sin ruido y con sofá. «Presencia tranquila» y «Vida de casa» cunden más.'},
  {id:'campo',    label:'Campo vallado',     coste:600, desc:'«Correr y trabajar» y «Salir en grupo» cunden más.'},
  {id:'clinica',  label:'Cuarto de curas',   coste:700, desc:'«Clínica y reposo» cuesta la mitad y cunde más.'},
  {id:'furgo',    label:'Furgoneta',         coste:800, desc:'Ir a las ferias de adopción: viene más gente a conocerlos.'},
];
const PR_AYUDA={calma:'sala',casa:'sala',trabajo:'campo',grupo:'campo',clinica:'clinica'};
const PR_PLAZAS=4;            // ampliables a 8 con las obras
const PR_HORAS=40;            // las mismas que tenía el mes de Canicross
const PR_COMIDA=40;           // por perro y mes: los acogidos, los que se quedaron y el tuyo
const PR_OBRA_MES=15;
const PR_SUBVENCION=80;
const PR_ROJO_MESES=3;        // meses seguidos en rojo hasta el cierre
const PR_LISTO=55;            // de suelto: viene gente a verle
const PR_LISTO_DEPORTE=70;
const PR_FORMA=50;            // de forma física: por debajo no compite. La da «Correr y trabajar»
const PR_HECHO=45;            // de avance: la causa principal ya no pesa. En la segunda basta con PR_HECHO2
const PR_HECHO2=20;
const PR_MIRADO=1.7;          // lo que cunde de más el programa que empieza después de un mes mirándole
const PR_SOCIOS_TOPE=12000;   // seguidores que pueden acabar siendo socios (RC-190)
const PR_MESES=['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
// Lo que pasa algunos meses. Cada opción: d (dinero), r (nombre), h (horas del mes que viene),
// s (lo que se sueltan todos), txt (qué ocurrió), una (arreglado: ese suceso no vuelve; RC-141).
const PR_EVENTOS=[
  {id:'caldera', meses:[11,12,1,2], titulo:'Se ha roto la caldera', text:'Los cheniles están a cuatro grados.',
   op:[{l:'Llamar al técnico hoy',d:-140,txt:'A las seis vuelve a salir agua caliente.'},{l:'Mantas y arreglarla vosotros',h:-10,s:-3,txt:'Dos noches de frío y diez horas menos. Funciona.'}]},
  {id:'colegio', meses:[3,4,5,10,11], titulo:'Quieren venir de un colegio', text:'Veinticinco niños de ocho años. Una mañana.',
   op:[{l:'Que vengan',h:-6,r:3,txt:'Se han ido en silencio. Tres han preguntado a sus padres.'},{l:'Este mes no',txt:'Lo dejáis para otro curso.'}]},
  {id:'pienso', titulo:'Una tienda cierra', text:'Os ofrecen todo el pienso que les queda, si lo recogéis vosotros.',
   op:[{l:'Ir a por él',h:-5,d:90,txt:'Ciento cuarenta kilos. El almacén huele a pescado.'},{l:'No hay quien vaya',txt:'Se lo lleva otra protectora.'}]},
  {id:'periodista', titulo:'Llama una periodista', text:'Quiere escribir sobre el corredor que dejó de correr.',
   op:[{l:'Hablar de los perros',r:4,txt:'Sale un miércoles. La foto es de un perro, no tuya.'},{l:'Hablar de tus carreras',d:120,r:1,txt:'Sale el domingo. Alguien manda dinero.'}]},
  {id:'vecino', titulo:'El vecino se queja del ruido', text:'Dice que por las noches no hay quien duerma.',
   op:[{l:'Invitarle a pasar',h:-4,r:2,txt:'Se queda una hora. El martes trae pan duro.'},{l:'Poner paneles',d:-110,s:3,una:true,txt:'Se oye menos, también dentro. El vecino no vuelve a llamar.'}]},
  {id:'cohetes', meses:[8,12], titulo:'Hay fiestas en el pueblo', text:'Cohetes hasta las dos.',
   op:[{l:'Pasar la noche con ellos',h:-8,s:2,txt:'Nadie ha dormido. Por la mañana están todos en la misma manta.'},{l:'Cerrar y poner la radio',s:-4,txt:'Por la mañana hay dos puertas arañadas.'}]},
  {id:'voluntario', titulo:'Alguien pregunta si puede ayudar', text:'Tiene dieciséis años y no ha tenido perro nunca.',
   op:[{l:'Enseñarle',h:-5,r:2,s:2,una:true,txt:'La semana que viene vuelve con una amiga.'},{l:'No tienes tiempo ahora',txt:'Deja su teléfono en un papel.'}]},
  {id:'gotera', meses:[9,10,11,3,4], titulo:'Gotea el almacén', text:'Media tonelada de pienso debajo.',
   op:[{l:'Arreglar el tejado',d:-160,una:true,txt:'Tejas nuevas. No vuelve a gotear.'},{l:'Mover el pienso y un cubo',h:-7,txt:'Un saco perdido y la espalda también.'}]},
  {id:'carrera', meses:[10,11,12,1,2,3], titulo:'Te piden dar una salida', text:'Una carrera de canicross. Quieren que levantes tú la bandera.',
   op:[{l:'Ir, con una mesa y las fotos',h:-6,r:3,d:60,txt:'Has reconocido tres arneses. Uno te ha reconocido a ti.'},{l:'Quedarte',s:1,txt:'Lo lees por la noche en la clasificación.'}]},
];

// ── Utilidades ─────────────────────────
const prClamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const prRnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function prEl(arr){return arr[Math.floor(Math.random()*arr.length)];}
function prPeso(obj){const e=Object.entries(obj),t=e.reduce((a,x)=>a+x[1],0);let r=Math.random()*t;for(const [k,v] of e){r-=v;if(r<0)return k;}return e[0][0];}
function prEnFase(){return G.cnPhase==='protectora'&&!!G.prote;}
// [DOG] y {macho|hembra}
function prTxt(t,d){return gen(t,d).replace(/\[DOG\]/g,esc(d?d.name:'El perro'));}
function prPerro(id){return (G.prote?.perros||[]).find(d=>d.id===id)||null;}
function prAcogidos(){return (G.prote?.perros||[]).filter(d=>d.estado==='acogido');}
function prCasa(){return (G.prote?.perros||[]).filter(d=>d.estado==='casa');}      // los que se quedaron contigo
function prTuPerro(){return cnHomeDogs().slice(-1)[0]||null;}                        // el último que corrió contigo
function prPlazas(){const o=G.prote.obras;return PR_PLAZAS+(o.includes('cheniles1')?2:0)+(o.includes('cheniles2')?2:0);}
function prHoras(){const p=G.prote;return Math.max(12,PR_HORAS+(p.repu>=35?8:0)+(p.repu>=65?8:0)+(p.horasExtra||0));}   // con nombre, llegan voluntarios
function prProg(id){return PR_PROGRAMAS.find(x=>x.id===id)||PR_PROGRAMAS[0];}
function prProgCoste(p){return p.id==='clinica'&&G.prote.obras.includes('clinica')?Math.round(p.coste/2):p.coste;}
function prHorasUsadas(){return prAcogidos().reduce((a,d)=>a+prProg(d.programa).h,0);}
function prGesto(id){return PR_GESTOS.find(g=>g.id===id)||null;}
function prLog(txt,tipo){const p=G.prote;p.diario.push({a:p.anio,m:p.mes,t:txt,k:tipo||null});if(p.diario.length>40)p.diario.splice(0,p.diario.length-40);}
function prMov(txt,n){if(!n)return;const p=G.prote;G.cnMoney=(G.cnMoney||0)+n;p.movs.push({a:p.anio,m:p.mes,t:txt,n});if(p.movs.length>40)p.movs.splice(0,p.movs.length-40);}
// Cuanto mejor nombre tienes, más cuesta que suba; lo malo se nota siempre igual
function prRepu(n){const r=G.prote.repu;G.prote.repu=Math.round(prClamp(r+(n>0?n*(1-r/115):n))*10)/10;}

// ── Dinero del mes ─────────────────────
// Los seguidores de toda tu carrera son ahora la base de socios: la reputación deportiva se
// convierte en reputación moral. El diseño ponía seguidores × 0,04, pero una carrera larga deja
// 20.000 o más y sobraba el dinero desde el primer mes: con la raíz, tener el doble ayuda sin
// quitarle el sentido a las cuentas (vault: TG-protectora § Calibración).
// RC-190 (v122): con 30.000 sobraba el dinero (€12.300 en cinco años). Cuentan 12.000 como mucho.
function prSocios(){return Math.round(2.1*Math.sqrt(prClamp(G.followers||0,0,PR_SOCIOS_TOPE))+G.prote.repu*0.9);}
function prIngresos(){return PR_SUBVENCION+prSocios();}
function prGastos(){
  const p=G.prote,n=prAcogidos().length+prCasa().length+(prTuPerro()?1:0);
  return {comida:n*PR_COMIDA,obras:p.obras.length*PR_OBRA_MES,programas:prAcogidos().reduce((a,d)=>a+prProgCoste(prProg(d.programa)),0)};
}
function prNeto(){if(!prEnFase()||G.prote.fin)return 0;const g=prGastos();return prIngresos()-g.comida-g.obras-g.programas;}

// ── Empezar ────────────────────────────
function prCrearPerro(caso){
  const p=G.prote,c=caso||prEl(prCasosHoy()),sexo=c.sexo||(Math.random()<0.5?'macho':'hembra');
  const usados=[...p.perros,...p.puerta].map(d=>d.name).concat(cnDogs().map(d=>d.name));
  const libres=PR_NOMBRES[sexo].filter(n=>!usados.slice(-30).includes(n));
  const causa=prPeso(c.causas),resto={...c.causas};delete resto[causa];
  const grav=prPeso({1:4,2:4,3:2})*1,edad=prRnd(c.edad[0],c.edad[1]);
  return {id:p.sig++,name:prEl(libres.length?libres:PR_NOMBRES[sexo]),sexo,raza:c.id==='galgo'?'galgo':c.id==='mushing'?'husky':prEl(c.razas||PR_RAZAS),edad,
    caso:c.id,causa,causa2:Math.random()<0.4&&Object.keys(resto).length?prPeso(resto):null,grav,
    suelto:prRnd(8,30)+(3-grav)*3,avance:{},fis:edad<=6?prRnd(35,85):0,
    gestos:[],linea:[],programa:'basico',estado:'puerta',entro:null,meses:0,primero:null,nota:''};
}
// Las historias que pueden llegar este mes, sin repetir las últimas
function prCasosHoy(){
  const p=G.prote,l=PR_CASOS.filter(c=>!c.meses||c.meses.includes(p.mes)),n=l.filter(c=>!p.ultimos.includes(c.id));
  return n.length?n:l;
}
// Ya no le pesa nada: ni lo principal ni lo segundo
function prCurado(d){return (d.avance[d.causa]||0)>=PR_HECHO&&(!d.causa2||(d.avance[d.causa2]||0)>=PR_HECHO2);}
// Un gesto nuevo: casi siempre de lo que más le pesa. No repite el del mes anterior si puede. Con `claro` (un mes
// mirándole, RC-95) sale uno que solo puede ser de una cosa: 1, de lo principal; 2, de lo segundo si lo hay.
function prVerGesto(d,claro){
  const hecho=(d.avance[d.causa]||0)>=PR_HECHO;
  const c=d.causa2&&(hecho||claro===2||(!claro&&Math.random()<0.25))?d.causa2:d.causa;
  const ya=d.gestos.map(g=>g.id),pool=PR_GESTOS.filter(g=>g.causas.includes(c)&&(!claro||g.causas.length===1));
  const g=prEl(pool.filter(x=>!ya.slice(-2).includes(x.id)).length?pool.filter(x=>!ya.slice(-2).includes(x.id)):pool);
  d.gestos.push({id:g.id,a:G.prote.anio,m:G.prote.mes});if(d.gestos.length>8)d.gestos.shift();
  return g;
}
function prEntradas(){
  const p=G.prote,n=p.pausa>0?0:prPeso({1:6,2:4})*1;
  p.puerta=[];
  for(let i=0;i<n;i++){const d=prCrearPerro(prEl(prCasosHoy()));
    p.ultimos.push(d.caso);if(p.ultimos.length>10)p.ultimos.shift();p.puerta.push(d);prVerGesto(d);}
}
window.prAbrir=()=>{
  const seg=G.followers||0;
  G.cnPhase='protectora';G.canicrossMode=true;G.gameMode='canicross';
  G.prote={v:1,anio:1,mes:4,sig:1,perros:[],puerta:[],ofertas:[],obras:[],ultimos:[],diario:[],movs:[],resultados:[],
    repu:Math.round(prClamp(10+Math.min(25,seg/1200))),aprendido:{},evento:null,parte:null,horasExtra:0,pausa:0,
    rojo:0,campania:0,federacion:false,fin:null,hechos:[],
    cont:{familia:0,deporte:0,casa:0,devueltos:0,rechazados:0,aciertos:0,podios:0,mayores:0}};
  G.cnMoney=Math.max(300,G.cnMoney||0);
  // Los dos primeros ya estaban dentro cuando llegaste
  [0,1].forEach(()=>{const d=prCrearPerro(prEl(prCasosHoy()));G.prote.ultimos.push(d.caso);prMeter(d);prVerGesto(d);});
  prEntradas();
  prLog('Te dan las llaves. Una no abre nada.');
  G.screen='proteHub';G.activeTab='game';checkAndUnlockAchievements();autoSave();render();
};
// Desde el menú (Iñigo, 23-12-2026): por la vía larga hacen falta 45 años y dos perros retirados.
// Al retirar al primero se guarda lo que te llevarías —tus perros, el cuaderno, el nombre y quienes
// te siguen— en una clave propia ('pr_legado'), y el modo queda abierto en el menú. Es una copia:
// tu partida de Canicross sigue igual.
function prGuardarLegado(){
  const perros=cnDogs().filter(d=>d.retired);
  if(!perros.length||G.cnPhase==='protectora')return;
  // RC-140: una carrera corta de otro corredor no pisa la larga que ya había
  const nombre=G.runner?.name||'Corredor',seg=G.followers||0,hay=prLegado();
  const mejor=!hay||hay.nombre===nombre||perros.length>hay.perros.length||perros.length===hay.perros.length&&seg>=(Number(hay.seguidores)||0);
  // Los que siguen corriendo con otra persona van también: por el menú no te los cruzabas nunca
  const rivales=Object.fromEntries(Object.entries(G.cnRivals||{}).filter(([,r])=>r&&r.exDog));
  if(mejor)LS.set('pr_legado',JSON.stringify({v:1,nombre,edad:G.runner?.age||45,seguidores:seg,temporada:G.cnSeason||1,cuaderno:G.cnNotebook||{},perros,rivales}));
  const u=LS.json('unlocked',{});
  if(!u.protectora){u.protectora=true;LS.set('unlocked',JSON.stringify(u));showToast('La Protectora se ha abierto en el menú');}
}
function prLegado(){
  const l=LS.json('pr_legado',null);
  if(!l||typeof l!=='object'||l.v!==1||!Array.isArray(l.perros))return null;
  l.perros=l.perros.filter(d=>d&&typeof d==='object'&&d.name&&Number.isFinite(d.id));
  return l.perros.length?l:null;
}
function prLegadoTxt(){
  const l=prLegado();if(!l)return 'Perros que nadie sabe leer · horas que no dan para todos';
  const d=l.perros.filter(x=>x.status==='casa').slice(-1)[0];
  return 'Perros que nadie sabe leer · '+(d?'con '+esc(d.name)+' y tu cuaderno':'con tu cuaderno de Canicross');
}
// RC-140: llegas con los años que tenías. Eran 45 como poco, y tu perro seguía con los suyos.
window.prDesdeMenu=()=>{
  const l=prLegado();if(!l){showToast('Retira antes a un perro en Canicross');return;}
  const num=(v,a,b,def)=>{const n=Number(v);return Number.isFinite(n)?Math.max(a,Math.min(b,n)):def;};
  const slot=G._saveSlot;
  Object.assign(G,freshState());G._saveSlot=slot;
  G.gameMode='canicross';G.canicrossMode=true;G.cnRev=CN_REV;
  G.runner.name=String(l.nombre||'Corredor').slice(0,30);G.runner.age=Math.round(num(l.edad,16,75,45));
  G.followers=Math.round(num(l.seguidores,1500,99999999,1500));G.cnSeason=Math.round(num(l.temporada,1,60,1));
  G.cnNotebook=l.cuaderno&&typeof l.cuaderno==='object'&&!Array.isArray(l.cuaderno)?l.cuaderno:{};
  G.dogs=l.perros;G.activeDogId=l.perros[l.perros.length-1].id;G.cnNextDogId=Math.max(...l.perros.map(d=>d.id))+1;
  Object.entries(l.rivales&&typeof l.rivales==='object'?l.rivales:{}).forEach(([id,r])=>{
    if(!/^dog_\d+$/.test(id)||!r||!Array.isArray(r.tiers))return;
    const human=cleanSavedText(String(r.human||'')).slice(0,30),dog=cleanSavedText(String(r.dog||'')).slice(0,30);if(!human||!dog)return;
    G.cnRivals[id]={name:human+' · '+dog,human,dog,level:num(r.level,5,97,40),style:'regular',age:num(r.age,18,65,35),dogAge:num(r.dogAge,1,9,4),tier:num(r.tier,1,4,1),exDog:true,tiers:r.tiers.filter(t=>[1,2,3,4].includes(t))};
  });
  prAbrir();
};
function prMeter(d){d.estado='acogido';d.entro=G.prote.anio*12+G.prote.mes;d.linea=[d.suelto];G.prote.perros.push(d);}

// ── Decisiones del mes ─────────────────
window.prAceptar=id=>{
  const p=G.prote,i=p.puerta.findIndex(d=>d.id===id);if(i<0)return;
  if(prAcogidos().length>=prPlazas()){showToast('No queda sitio');return;}
  const d=p.puerta.splice(i,1)[0];prMeter(d);prLog(prTxt('Entra [DOG]. '+(PR_CASOS.find(c=>c.id===d.caso)||{}).hist,d));
  if(prAcogidos().length>=8)p.lleno=true;
  checkAndUnlockAchievements();autoSave();render();
};
window.prRechazar=id=>{
  const p=G.prote,d=p.puerta.find(x=>x.id===id);if(!d)return;
  p.puerta=p.puerta.filter(x=>x!==d);p.cont.rechazados++;prRepu(-1);
  showToast(prTxt('Le buscáis sitio en otra protectora',d));autoSave();render();
};
window.prPrograma=(id,prog)=>{
  const d=prPerro(id),x=PR_PROGRAMAS.find(k=>k.id===prog);if(!d||!x||d.estado!=='acogido')return;
  if(prHorasUsadas()-prProg(d.programa).h+x.h>prHoras()){showToast('No te dan las horas este mes');return;}
  d.programa=prog;autoSave();render();
};
window.prNota=(id,txt)=>{const d=prPerro(id);if(d){d.nota=cleanSavedText(String(txt||'')).slice(0,200);autoSave();}};
// Cerrar la ficha: se sabe qué tenía y el cuaderno de la protectora aprende de sus gestos.
function prCerrarFicha(d){
  const a=G.prote.aprendido;
  [...new Set(d.gestos.map(g=>g.id))].forEach(g=>{a[g]=a[g]||{};a[g][d.causa]=(a[g][d.causa]||0)+1;});
  d.salio=G.prote.anio*12+G.prote.mes;d.programa='basico';
  if(d.primero&&prProg(d.primero).cura===d.causa&&!d.contado){G.prote.cont.aciertos++;d.contado=true;}
}
window.prQuedarse=id=>{
  const p=G.prote,d=prPerro(id);if(!d||d.estado!=='acogido')return;
  if(!permiso('quedarse',{titulo:`¿${d.name} se queda contigo?`,texto:`Es para siempre. Deja libre su plaza y costará €${PR_COMIDA} al mes.`,boton:'Se queda'},()=>prQuedarse(id)))return;
  prCerrarFicha(d);d.estado='casa';p.cont.casa++;prRepu(1);
  p.ofertas=p.ofertas.filter(o=>o.perro!==id);
  prLog(prTxt('[DOG] se queda. Esta noche duerme en la oficina.',d),'casa');
  checkAndUnlockAchievements();G.screen='proteHub';G.activeTab='runner';autoSave();render();
};
window.prTuPerroFamilia=()=>{
  const d=prTuPerro();if(!d)return;
  if(!permiso('tu-perro',{titulo:`¿Buscarle una familia a ${d.name}?`,texto:'Corrió contigo.',boton:'Buscarla'},prTuPerroFamilia))return;
  d.status='adoptado';d.destiny='familia';d.desdeOficina=true;prLog(`${esc(d.name)} se va con una pareja mayor. Te mandan fotos en el sofá.`,'familia');
  autoSave();render();
};

// ── Adopciones ─────────────────────────
function prPuedeDeporte(d){return d.caso!=='trespatas'&&d.edad<=6&&d.fis>=PR_FORMA&&d.suelto>=PR_LISTO_DEPORTE&&(d.causa!=='dolor'||(d.avance.dolor||0)>=45);}
function prBuscarOfertas(){
  const p=G.prote;p.ofertas=[];
  prAcogidos().filter(d=>d.suelto>=PR_LISTO).forEach(d=>{
    const base=0.34+p.repu*0.005+(p.obras.includes('furgo')?0.25:0)-(d.edad>=9?0.22:0)-(d.grav===3?0.08:0);
    const n=(Math.random()<base?1:0)+(Math.random()<base*0.5?1:0);
    shuffle([...PR_FAMILIAS]).slice(0,n).forEach(f=>p.ofertas.push({id:p.sig++,perro:d.id,tipo:'familia',fam:f.id}));
    if(prPuedeDeporte(d)&&Math.random()<0.5){
      const h=CN_FILL_HUMANS[(d.id*7+p.anio)%CN_FILL_HUMANS.length]+' '+prEl(['Ruiz','Ibarra','Sanz','Prats','Lago','Vera','Otero','Rey']);
      p.ofertas.push({id:p.sig++,perro:d.id,tipo:'deporte',quien:h,dinero:Math.round((150+(d.fis-50)/35*250)/10)*10});
    }
  });
}
window.prAdoptar=id=>{
  const p=G.prote,o=p.ofertas.find(x=>x.id===id);if(!o)return;
  const d=prPerro(o.perro);if(!d||d.estado!=='acogido')return;
  const duro=d.grav===3||d.edad>=9;
  if(o.tipo==='familia'){
    const f=PR_FAMILIAS.find(x=>x.id===o.fam)||PR_FAMILIAS[0];
    // Lo que ahí no encaja puede volver. Cuanto más suelto se va, menos.
    const mal=[d.causa,d.causa2].filter(c=>c&&f.mal.includes(c)).length;
    d.vuelve=Math.random()<(mal?0.6*prClamp(1-(d.suelto-PR_LISTO)/55,0.08,1):0.03)?p.anio*12+p.mes+prRnd(1,2):null;
    d.estado='familia';d.con=f.text;p.cont.familia++;if(d.edad>=9&&!d.contado){d.contado=true;p.cont.mayores++;}   // uno que vuelve no cuenta dos veces
    prRepu(duro?6:3);
    prLog(prTxt('[DOG] se va a casa. '+f.text,d),'familia');
    // Adoptar no da dinero. Una historia que corre de boca en boca, a veces, sí.
    if(duro){const n=prRnd(5,14)*10;prMov(prTxt('Donaciones por la historia de [DOG]',d),n);G.followers=(G.followers||0)+prRnd(40,120);}
  }else{
    d.estado='deporte';d.con=o.quien;p.cont.deporte++;prRepu(2);
    prMov(prTxt('[DOG], colocad{o|a} a competición',d),o.dinero);
    prLog(prTxt('[DOG] correrá con '+esc(o.quien)+'. Le das su arnés viejo.',d),'deporte');
    const level=Math.round(prClamp(d.fis*0.6+d.suelto*0.25+8,20,90));
    if(!G.cnRivals||typeof G.cnRivals!=='object')G.cnRivals={};
    G.cnRivals['pr_'+d.id]={name:o.quien+' · '+d.name,human:o.quien,dog:d.name,level,style:prEl(['salidor','remontador','tecnico','regular']),age:prRnd(24,48),dogAge:d.edad,
      tier:level<45?1:level<60?2:level<72?3:4,exDog:true,prote:d.id,tiers:level<45?[1,2]:level<60?[2,3]:level<72?[3,4]:[4]};
  }
  p.ofertas=p.ofertas.filter(x=>x.perro!==d.id);
  prCerrarFicha(d);
  G._prFicha=d.id;G.screen='proteAdios';checkAndUnlockAchievements();autoSave();render();
};

// ── Obras ──────────────────────────────
window.prObra=id=>{
  const p=G.prote,o=PR_OBRAS.find(x=>x.id===id);if(!o||p.obras.includes(id)||(o.antes&&!p.obras.includes(o.antes)))return;
  if((G.cnMoney||0)<o.coste){showToast('No te llega el dinero');return;}
  prMov(o.label,-o.coste);p.obras.push(id);prLog(o.label+': hecho.');showToast(o.label+' ✓');autoSave();render();
};

// ── El mes ─────────────────────────────
function prAplicarPrograma(d){
  const p=G.prote,x=prProg(d.programa),obra=PR_AYUDA[x.id]&&p.obras.includes(PR_AYUDA[x.id])?1.25:1;
  // Los que se quedaron enseñan a los demás; el tuyo, a estar tranquilo
  const ayuda=(x.id==='casa'||x.id==='grupo'?1+0.1*Math.min(2,prCasa().length):1)*(x.id==='calma'&&prTuPerro()?1.1:1);
  let g=x.id==='basico'?prRnd(-1,1):x.id==='observar'?prRnd(0,3):0;
  // «Correr y trabajar» da forma: quien llegaba con menos de 50 no podía competir nunca (E-29)
  if(x.id==='trabajo'&&d.edad<=6)d.fis=prClamp((d.fis||0)+prRnd(2,5),0,85);
  if(x.id==='observar')d.mirado=true;
  if(x.cura){
    if(!d.primero)d.primero=x.id;
    const hecho=d.avance[x.cura]||0,dur=0.8+0.2*d.grav;
    if(x.cura===d.causa)g=(hecho>=45?6:21)*obra*ayuda/dur;
    else if(x.cura===d.causa2)g=(hecho>=45?4:11)*obra*ayuda/dur;
    else g=prRnd(-3,2);                                                                // un mes perdido
    if(g>0)g*=0.85+Math.random()*0.3;
    if(g>0&&d.mirado)g*=PR_MIRADO;
    d.mirado=false;
    if(x.cura===d.causa||x.cura===d.causa2)d.avance[x.cura]=hecho+Math.max(0,g);
  }
  if(d.meses>=6)g-=1.5;                                                                // el chenil pesa
  // Con lo segundo sin tocar no acaba de soltarse
  const techo=d.causa2&&(d.avance[d.causa2]||0)<20?78:100;
  const antes=d.suelto;
  d.suelto=Math.round(prClamp(d.suelto+g,2,Math.max(techo,d.suelto))*10)/10;
  d.meses++;d.linea.push(d.suelto);if(d.linea.length>24)d.linea.shift();
  return d.suelto-antes;
}
// Las carreras siguen: se corren solas y tú lees los resultados.
function prCarreras(mes){
  const p=G.prote,out=[],corrio=new Set();   // una carrera al mes por perro, como tú
  if(!Object.values(G.cnRivals||{}).some(r=>r&&r.exDog))return out;
  shuffle(CANICROSS_RACES.filter(r=>r.month===mes)).forEach(race=>{
    const orden=cnGenerateRivals(race).filter(r=>!corrio.has(r.id)).map(r=>({r,t:cnRivalTime(r)})).sort((a,b)=>a.t-b.t);
    orden.forEach((x,i)=>{
      if(!x.r.exDog)return;
      corrio.add(x.r.id);
      const st=G.cnRivals[x.r.id]||{},fin=Number.isFinite(x.t),pos=fin?i+1:null;
      const res={a:p.anio,m:mes,race:race.name,tier:race.tier,perro:st.dog||x.r.name,con:st.human||'',id:x.r.id,pos,de:orden.length};
      p.resultados.push(res);out.push(res);
      if(pos&&pos<=3&&st.prote){p.cont.podios++;prRepu(2);G.followers=(G.followers||0)+60*race.tier;const n=20*race.tier;prMov('Donaciones: '+st.dog+', '+pos+'.º en '+race.name,n);}
    });
  });
  if(p.resultados.length>40)p.resultados.splice(0,p.resultados.length-40);
  return out;
}
window.prCerrarMes=()=>{
  const p=G.prote;if(!p||p.fin||p.evento)return;
  const parte={a:p.anio,m:p.mes,perros:[],lineas:[],resultados:[]};
  const mes=p.mes,g=prGastos(),ing=prIngresos();
  // 1. Lo que ha dado cada programa: gestos, nunca cifras
  prAcogidos().forEach(d=>{
    const dif=prAplicarPrograma(d),bien=prCurado(d),veces=d.programa==='observar'?3:1;
    // RC-95: a quien ya no le pesa nada se le ve bien, aunque ese mes suba poco. Seguía con el gesto del primer día.
    if(!bien)for(let i=0;i<veces;i++)prVerGesto(d,veces===3?[0,2,1][i]:0);
    d.senal=bien||dif>=6?prRnd(0,PR_SENALES.length-1):null;
    parte.perros.push({id:d.id,txt:prVisto(d)});
  });
  // 2. Cuentas
  prMov('Subvención',PR_SUBVENCION);prMov('Socios',ing-PR_SUBVENCION);
  prMov('Comida y cuidados',-g.comida);prMov('Programas',-g.programas);prMov('Mantenimiento',-g.obras);
  parte.neto=ing-g.comida-g.obras-g.programas;
  prRepu(-0.8);p.horasExtra=0;if(p.pausa>0)p.pausa--;if(p.campania>0)p.campania--;
  // 3. Las carreras del mes
  parte.resultados=prCarreras(mes);
  // 4. Pasa el mes. En abril, un año más para todos
  p.mes=mes===12?1:mes+1;if(p.mes===1)p.anio++;
  if(p.mes===4&&(p.anio>1)){
    G.runner.age=(G.runner.age||45)+1;p.perros.forEach(d=>{d.edad++;});cnDogs().forEach(d=>{d.age=(d.age||1)+1;});
    cnAgeRivals().forEach(n=>{parte.lineas.push(esc(n));prLog(esc(n));});
  }
  const hoy=p.anio*12+p.mes;
  // 5. Alguno vuelve
  p.perros.filter(d=>d.estado==='familia'&&d.vuelve&&d.vuelve<=hoy).forEach(d=>{
    d.estado='acogido';d.vuelve=null;d.suelto=Math.max(12,d.suelto-24);d.linea.push(d.suelto);d.con=null;d.programa='basico';d.meses=0;d.devuelto=(d.devuelto||0)+1;
    p.cont.devueltos++;p.cont.familia=Math.max(0,p.cont.familia-1);prRepu(-4);
    parte.lineas.push(prTxt('Devuelven a [DOG]. «No es lo que esperábamos.»',d));prLog(prTxt('Devuelven a [DOG].',d),'vuelve');
  });
  prOlvidaFichas();
  // 6. Quien llama a la puerta y quien viene a mirar
  p.puerta.forEach(()=>{p.cont.rechazados++;prRepu(-1);});
  prEntradas();prBuscarOfertas();
  if(Math.random()<0.38){const l=PR_EVENTOS.filter(e=>(!e.meses||e.meses.includes(p.mes))&&e.id!==p.ultEvento&&!(p.hechos||[]).includes(e.id));if(l.length){p.evento=prEl(l).id;p.ultEvento=p.evento;}}
  const tuyo=prTuPerro();
  if(tuyo&&Math.random()<0.35)parte.lineas.push(prTxt(prEl(['[DOG] ha pasado la tarde tumbad{o|a} junto a los cheniles.','[DOG] ha salido al patio con los nuevos. No ha hecho falta nada más.','[DOG] duerme en la silla de la oficina. En la tuya.']),{name:tuyo.name,sexo:tuyo.sex}));
  // 7. Números rojos: aviso largo y con salidas; al tercer mes seguido, se cierra
  p.rojo=(G.cnMoney||0)<0?p.rojo+1:0;
  p.parte=parte;
  if(p.rojo>=PR_ROJO_MESES){prCierre('cierre');autoSave();render();return;}
  // Las programaciones que ya no caben en las horas se quedan en cuidados
  const caen=prAjustarHoras();if(caen)parte.lineas.push(esc(caen));
  checkAndUnlockAchievements();
  G.screen='proteMes';G.activeTab='game';autoSave();render();
};
// Devuelve a quién se le ha caído el programa, para decirlo (RC-141: pasaba sin avisar)
function prAjustarHoras(){
  const l=prAcogidos().filter(d=>d.programa!=='basico').sort((a,b)=>prProg(b.programa).h-prProg(a.programa).h),fuera=[];
  while(prHorasUsadas()>prHoras()&&l.length){const d=l.shift();d.programa='basico';fuera.push(d.name);}
  return fuera.length?`No dan las horas: ${fuera.join(' y ')} se ${fuera.length===1?'queda':'quedan'} solo con cuidados.`:'';
}
// Lo último que le has visto: una buena señal o un gesto
function prVisto(d){
  if(d.senal!=null&&PR_SENALES[d.senal])return prTxt(PR_SENALES[d.senal],d);
  const g=d.gestos[d.gestos.length-1];return g?prTxt(prGesto(g.id).text,d):'';
}
// RC-182 (v124): los perros que ya tienen casa se guardaban enteros para siempre, 9 KB al año. En «Se fueron» salen
// los doce últimos y las cuentas van aparte (p.cont), así que de los demás basta con quien aún corre, quien
// puede volver y quien se fue hace menos de dos años.
const PR_FUERA_A_LA_VISTA=12,PR_FUERA_MESES=24;
function prOlvidaFichas(){
  const p=G.prote,hoy=p.anio*12+p.mes,fuera=p.perros.filter(d=>['familia','deporte'].includes(d.estado));
  const van=new Set(fuera.slice(0,-PR_FUERA_A_LA_VISTA).filter(d=>!d.vuelve&&!(d.estado==='deporte'&&!d.yaNoCorre)&&hoy-(d.salio||0)>PR_FUERA_MESES));
  if(van.size)p.perros=p.perros.filter(d=>!van.has(d));
}
window.prSeguir=()=>{const p=G.prote;p.parte=null;G.screen=p.evento?'proteEvento':p.rojo>0?'proteCrisis':'proteHub';G.activeTab='game';autoSave();render();};
window.prEventoElegir=i=>{
  const p=G.prote,e=PR_EVENTOS.find(x=>x.id===p.evento),o=e&&e.op[i];if(!o)return;
  if(o.d<0&&(G.cnMoney||0)<-o.d){showToast('No te llega el dinero');return;}
  if(o.d)prMov(e.titulo,o.d);if(o.r)prRepu(o.r);if(o.h)p.horasExtra+=o.h;
  if(o.s)prAcogidos().forEach(d=>{d.suelto=prClamp(d.suelto+o.s,2,100);});
  if(o.una)(p.hechos=p.hechos||[]).push(e.id);
  p.evento=null;const caen=prAjustarHoras();prLog(o.txt);showToast(o.txt);if(caen)showToast(caen);
  G.screen=p.rojo>0?'proteCrisis':'proteHub';autoSave();render();
};

// ── Estrechez ──────────────────────────
function prCampaniaDa(){return Math.round((90+G.prote.repu*4+Math.min(200,(G.followers||0)*0.01))/10)*10;}
window.prCrisis=op=>{
  const p=G.prote;
  if(op==='campania'&&!p.campania){prMov('Campaña de donaciones',prCampaniaDa());p.campania=12;p.horasExtra-=12;prLog('Una mesa, unas fotos y una hucha. La gente responde.');}
  else if(op==='federacion'&&!p.federacion){prMov('Ayuda de la federación',500);p.federacion=true;prLog('La federación de canicross manda un cheque. En el concepto pone tu dorsal.');}
  else if(op==='pausa'&&!p.pausa){p.pausa=3;p.puerta=[];prRepu(-3);prLog('Tres meses sin admitir a nadie. Cuelgas el cartel tú.');}
  else return;
  if((G.cnMoney||0)>=0)p.rojo=0;
  const caen=prAjustarHoras();if(caen)showToast(caen);
  G.screen='proteHub';G.activeTab='game';autoSave();render();
};
// El final: porque no dan las cuentas o porque pasas las llaves. Los perros no desaparecen.
function prCierre(tipo){
  const p=G.prote;
  const a=prAcogidos();a.forEach(d=>{prCerrarFicha(d);d.estado='recolocado';});
  p.fin={tipo,a:p.anio,m:p.mes,recolocados:a.map(d=>d.id)};p.puerta=[];p.ofertas=[];p.evento=null;p.parte=null;
  prLog(tipo==='llaves'?'Dejas las llaves encima de la mesa.':'Se cierra. Han venido de cuatro protectoras a por ellos.');
  checkAndUnlockAchievements();G.screen='proteFin';
}
function prPuedeLlaves(){return prEnFase()&&!G.prote.fin&&G.prote.anio>=4;}
window.prLlaves=()=>{if(!prPuedeLlaves()||!permiso('llaves',{titulo:'¿Pasar las llaves?',texto:'La protectora sigue, con otra gente. Tu historia acaba aquí.',boton:'Pasarlas'},prLlaves))return;prCierre('llaves');autoSave();render();};

// ── Guardado ───────────────────────────
// La llama sanitizeState(): listas como listas, números acotados. Sin lo mínimo, null.
function prValida(p){
  if(!p||typeof p!=='object'||p.v!==1)return null;
  const num=(v,a,b,def)=>{const n=Number(v);return Number.isFinite(n)?Math.max(a,Math.min(b,n)):def;};
  ['perros','puerta','ofertas','obras','ultimos','diario','movs','resultados','hechos'].forEach(k=>{if(!Array.isArray(p[k]))p[k]=[];});
  p.anio=Math.round(num(p.anio,1,60,1));p.mes=Math.round(num(p.mes,1,12,4));p.repu=num(p.repu,0,100,10);p.sig=Math.round(num(p.sig,1,1e6,1000));
  p.horasExtra=num(p.horasExtra,-40,40,0);p.pausa=num(p.pausa,0,12,0);p.rojo=num(p.rojo,0,12,0);p.campania=num(p.campania,0,12,0);p.federacion=!!p.federacion;
  if(!p.aprendido||typeof p.aprendido!=='object'||Array.isArray(p.aprendido))p.aprendido={};
  const c=p.cont&&typeof p.cont==='object'?p.cont:{};p.cont={};
  ['familia','deporte','casa','devueltos','rechazados','aciertos','podios','mayores'].forEach(k=>{p.cont[k]=num(c[k],0,99999,0);});
  if(p.evento&&!PR_EVENTOS.some(e=>e.id===p.evento))p.evento=null;
  if(p.parte!=null&&(typeof p.parte!=='object'||!Array.isArray(p.parte.perros)||!Array.isArray(p.parte.lineas)||!Array.isArray(p.parte.resultados)))p.parte=null;
  if(p.fin!=null&&typeof p.fin!=='object')p.fin=null;
  const perro=d=>{
    if(!d||typeof d!=='object'||!PR_CAUSAS[d.causa]||!Number.isFinite(d.id))return null;   // v114: sin id numérico, fuera
    if(d.causa2&&!PR_CAUSAS[d.causa2])d.causa2=null;
    d.suelto=num(d.suelto,0,100,20);d.edad=num(d.edad,0,40,3);d.fis=num(d.fis,0,100,0);d.grav=num(d.grav,1,3,1);d.meses=num(d.meses,0,999,0);
    d.name=String(d.name||'Perro').slice(0,30);
    d.gestos=(Array.isArray(d.gestos)?d.gestos:[]).filter(g=>g&&PR_GESTOS.some(x=>x.id===g.id));
    d.linea=(Array.isArray(d.linea)?d.linea:[]).map(v=>num(v,0,100,20));
    if(!d.avance||typeof d.avance!=='object')d.avance={};
    d.senal=Number.isInteger(d.senal)&&PR_SENALES[d.senal]?d.senal:null;
    if(!PR_PROGRAMAS.some(x=>x.id===d.programa))d.programa='basico';
    return d;
  };
  p.perros=p.perros.map(perro).filter(Boolean);p.puerta=p.puerta.map(perro).filter(Boolean);
  p.obras=p.obras.filter(o=>PR_OBRAS.some(x=>x.id===o));
  p.ofertas=p.ofertas.filter(o=>o&&p.perros.some(d=>d.id===o.perro));
  return p;
}
