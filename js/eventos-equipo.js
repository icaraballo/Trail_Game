// ══════════════════════════════════════
//  LO QUE PASA CON TU ATLETA Y CON TU CLUB (v141, RC-216 tanda 6)
// ══════════════════════════════════════
// Entrenador: en carrera, antes de la salida y entre carreras. Club: antes de salir, después de cada carrera y la frase
// que cuenta algo de los vuestros. Salen por sorteaEvento() (state.js), con la misma memoria que los demás modos.
// Lo que hace cada opción va en campos, y con ellos se escriben el botón y el desenlace: [decisión, efectos, cómo acaba].
//
// En Entrenador: conf (confianza) · tiempo (segundos; en negativo, los gana) · energia · piernas · rep · carga · dinero
//   dnf (motivo) · casa (no corre) · sinBloque (el próximo entreno no cuenta) · prox:{mental} (en la próxima carrera)
// En el Club: rep · socios · coh · cost · gana · rinde (todos, en esa carrera) · nocorre · tocado · descansa · quitaPuesto
//   juntos (nadie puntúa) · mitad (del premio) · juvenil · apunta ({quien}, a la siguiente que no corre)
// En los dos: azar:{p, cuando, si, no}: a suertes

// ══ ENTRENADOR ══════════════════════════
const COACH_CAMPOS={conf:'trust',tiempo:'timeMod',piernas:'legBoost',energia:'energyBoost',rep:'reputation',carga:'bodyLoad',dinero:'money'};
const camposCoach=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[COACH_CAMPOS[k]||k,k==='azar'?{...v,si:camposCoach(v.si),no:camposCoach(v.no)}:v]));

// Dónde encajan: d es la carrera, i el tramo que acaba de correr y s ese tramo
const coachFrio=d=>[11,12,1,2,3].includes(d.race.month)&&d.calor===1;
const coachParte=(a,b)=>(d,i,s)=>s.parte>=a&&s.parte<=b;
const coachTras=tipo=>(d,i,s)=>s.type===tipo;
const coachEsDe=p=>()=>G.coachAthlete.personality===p;
const coachY=(...f)=>(d,i,s)=>f.every(x=>x(d,i,s));

// En carrera: [título, lo que se lee, cuándo (0, siempre), opciones]
const EVENTOS_COACH={
  a_cobertura:['No contesta','Llevas tres kilómetros sin saber nada. En ese valle no hay cobertura.',0,[
    ['Esperar en el siguiente puesto',{conf:3},'Aparece. Tú también respiras.'],['Subir corriendo al collado',{conf:5,tiempo:15},'Te ve allí arriba y se despista.']]],
  a_cara:['«No me mires así»','Has puesto cara de preocupación, y te la ha visto.',0,[
    ['Sonreír',{conf:2},'No se lo cree. Lo agradece.'],['Decirle la verdad: va justo',{conf:3,tiempo:25,piernas:6}]]],
  a_dorsal:['Lleva el dorsal de otro','Se lo han dado mal, y el juez pregunta.',coachParte(0,0.5),[
    ['Arreglarlo tú con el juez',{conf:4,rep:1,tiempo:30}],['«Tú corre, ya lo hablarán»',{conf:1,azar:{p:1/5,cuando:'le paran',si:{tiempo:120,txt:'Lo hablan. Despacio.'},no:{txt:'Nadie vuelve a preguntar.'}}}]]],
  a_chaqueta:['Se ha quitado la chaqueta','Hace dos grados. «Me agobia».',coachFrio,[
    ['«Póntela»',{conf:-1,tiempo:20,energia:5}],['«Tú sabrás»',{conf:2,energia:-6},'Se frota los brazos cuando cree que no miras.']]],
  a_hablando:['Va hablando','Con quien lleva al lado, desde hace media hora, y se ríe.',coachParte(0.2,0.8),[
    ['Dejarle',{conf:3,tiempo:25}],['«Esto es una carrera»',{conf:-2,tiempo:-30}]]],
  a_puesto:['«¿Qué puesto llevo?»','Peor del que cree.',(d,i,s)=>s.puesto>=6,[
    ['Decírselo',{conf:3,azar:{p:1/2,cuando:'aprieta',si:{tiempo:-25,energia:-8,txt:'Baja la cabeza y tira.'},no:{txt:'Asiente. Sigue igual.'}}}],['«El que toca»',{conf:-1,energia:4}]]],
  a_plan:['Ha tirado el plan','Va delante, muy delante. Eso no era lo hablado.',coachY(coachEsDe('rebelde'),(d,i,s)=>s.puesto<=8),[
    ['«Afloja. Hay tiempo»',{conf:-2,tiempo:30,energia:10}],['«Pues adelante»',{conf:5,tiempo:-40,energia:-16}]]],
  a_hueco:['Solo hace lo que le dices','Hay un hueco clarísimo, y te mira esperando.',coachY(coachEsDe('obediente'),(d,i,s)=>s.puesto>1),[
    ['«Ahora»',{tiempo:-20,energia:-6}],['«Eso lo decides tú»',{conf:4,tiempo:15},'Tarda. Pero lo decide.']]],
  a_seguro:['«¿Seguro?»','Le has dicho que beba, y pregunta por qué.',coachEsDe('quemado'),[
    ['Explicárselo',{conf:4,tiempo:20}],['«Porque sí»',{conf:-3,energia:5},'Bebe. Sin mirarte.']]],
  a_parciales:['Ocho segundos','Lleva los parciales apuntados en la mano, y va ocho segundos por detrás.',coachEsDe('perfeccionista'),[
    ['«Bórralos»',{conf:-1,energia:6},'Se escupe en la mano y frota.'],['Cantarle los que faltan',{conf:4,energia:-4}]]],
  a_ya:['«¿Ya?»','Lleva los puños cerrados desde la salida.',coachEsDe('motivado'),[
    ['«Todavía no»',{conf:-1,tiempo:15,energia:8}],['«Ya»',{conf:3,tiempo:-25,energia:-11},'No espera a que acabes la palabra.']]],
  a_padres:['Han venido sus padres','No lo sabías. {{n}}, tampoco.',()=>(G.coachAthlete.age||24)<=32,[
    ['Ponerles en la curva buena',{conf:5,tiempo:15},'Se para a darles un beso.'],['Pedirles que esperen en la meta',{conf:1,energia:4}]]],
  a_otro:['Otro entrenador','Le grita consejos a tu atleta desde la cuneta. No son malos.',0,[
    ['Dejarle hacer',{tiempo:-15,conf:-2}],['Decirle que ya tiene quien le grite',{conf:3}]]],
  a_mesa:['El avituallamiento que no es','Has montado la mesa cien metros después de donde se puede.',(d,i)=>!!d.segments[i+1]?.isAid,[
    ['Recoger y correr',{conf:2,tiempo:20},'Llegas a la vez. Con un vaso.'],['Dárselo igual',{energia:10,azar:{p:1/4,cuando:'os ven',si:{tiempo:180,txt:'Tres minutos de sanción, y una firma.'},no:{txt:'Nadie ha medido los cien metros.'}}}]]],
  a_zapatillas:['Le duelen las zapatillas','En tu mochila están las otras.',(d,i,s)=>s.legs<=80,[
    ['Cambiarlas',{tiempo:75,piernas:12}],['«Ya no queda nada»',{conf:-2},'Quedaba.']]],
  a_foto:['Se ha parado a hacer una foto','Del valle, con la niebla abajo.',coachTras('climb'),[
    ['«Mándamela luego»',{conf:4,tiempo:20}],['«¡Vamos!»',{conf:-1,tiempo:5},'Sale movida.']]],
  a_llora:['Llora','No le duele nada. Dice que no sabe por qué.',coachParte(0.4,1),[
    ['Andar a su lado hasta el árbol',{conf:7,tiempo:45},'En el árbol se suena con la manga.'],['«Sigue, que se pasa»',{conf:-1,energia:-5}]]],
  a_voz:['Tu voz','Llevas toda la mañana gritando, y ya no sale nada.',coachParte(0.45,1),[
    ['Aplaudir',{conf:1}],['Escribirle en un cartón',{conf:4,tiempo:10},'Se para a leerlo. Hay una falta.']]],
  a_carton:['El cartón','Tienes sitio para una palabra.',0,[
    ['«Respira»',{energia:6,tiempo:10}],['«Ya»',{tiempo:-20,energia:-7}],['Un dibujo malo',{conf:5},'Pregunta si es una cabra.']]],
  a_rueda:['Una rueda buena','{{rival}} pasa al ritmo justo.',coachRivalCerca,[
    ['«Con él, y callando»',{tiempo:-30,energia:-9}],['«A tu ritmo»',{conf:2}]]],
  a_rodilla:['Le sangra la rodilla','No se ha dado cuenta.',coachTras('descent'),[
    ['Limpiársela',{tiempo:50,conf:4}],['Decírselo en la meta',{conf:-3},'«¿Desde cuándo lo sabías?».']]],
  a_ayuda:['Ha parado a ayudar','Ha perdido dos minutos, y te mira esperando bronca.',0,[
    ['«Bien hecho»',{conf:5,rep:3},'Lo ha visto media carrera.'],['«La próxima, avisas y sigues»',{conf:-3,tiempo:-15},'Aprieta. No contesta.']]],
  a_trozo:['Quiere que corras un trozo','Los últimos metros antes de la valla, por fuera.',coachParte(0.55,1),[
    ['Correr',{conf:6,tiempo:5},'A los cien metros te deja atrás.'],['Que lo haga sin ti',{conf:-1,tiempo:-10}]]],
  a_papel:['Se ha borrado','Apuntas los tiempos en la mano, y ha llovido diez minutos.',(d,i,s)=>d.calor===1&&![6,7,8].includes(d.race.month)&&s.parte>=0.3,[
    ['Decirle que va bien',{energia:5,azar:{p:1/3,cuando:'no es verdad',si:{conf:-5,txt:'Se lo dice otro, en la curva siguiente.'},no:{txt:'Va bien.'}}}],['Reconocerlo',{conf:2},'Se ríe.']]],
  a_gano:['Aquí ganó','Pasa por el pueblo. No dice nada, y se le nota.',d=>(G.coachAthlete.ganadas||{})[d.race.id]<G.coachSeason,[
    ['Recordárselo',{conf:3,tiempo:-15,energia:-5}],['Dejarle con ello',{conf:2}]]],
  a_libreta:['Una libreta','Alguien ha apuntado el dorsal de {{n}} y lo ha subrayado.',(d,i,s)=>s.puesto<=10,[
    ['Presentarte',{rep:4,conf:-1},'Es de una federación. Pregunta por ti.'],['Vigilarle de lejos',{conf:2}]]],
};
// Antes de la salida: una de cada tres carreras que diriges. Lo de energía, piernas y tiempo, sobre cómo sale
const SALIDA_COACH={
  am_calcetines:['Los calcetines de {{n}}','Se los ha dejado. Calza como tú.',0,[
    ['Quitarte los tuyos',{conf:7,rep:-1},'Pasas el día con los pies mojados, y se nota al andar.'],['Comprar unos',{dinero:-18,conf:2}],['«Pues sin ellos»',{piernas:-8,conf:-2}]]],
  am_coche:['No quiere salir','Está en el coche, con la puerta cerrada.',0,[
    ['Sentarte al lado, sin hablar',{conf:6,tiempo:20},'Sale sin calentar.'],['Hablarle del plan',{conf:2}],['«Nos volvemos a casa»',{conf:4,carga:-10,casa:1},'Paráis a comer. No habláis de correr.']]],
  am_aparcar:['No hay sitio para aparcar','Ni en el pueblo ni en el siguiente.',0,[
    ['Que baje, y aparcar tú a dos kilómetros',{conf:-2},'Llegas con el pistoletazo.'],['Dejarlo donde no se puede',{azar:{p:2/5,cuando:'hay multa',si:{dinero:-60,txt:'Está en el parabrisas, doblada con cariño.'},no:{txt:'Nadie ha dicho nada.'}}}]]],
  am_documento:['El documento','Se lo piden para darle el dorsal, y está en el hotel.',0,[
    ['Ir tú a por él, corriendo',{conf:4,tiempo:15},'Hacía años que no corrías. Se te nota.'],['Discutirlo en la mesa',{conf:2,rep:-1},'Se lo dan para que te calles.']]],
  am_bano:['Falta {{n}}','Quedan cuatro minutos. La cola del baño da la vuelta al pabellón.',0,[
    ['Ir a buscarle',{conf:3,tiempo:20},'Sale por detrás de todos.'],['Esperar en la salida',{azar:{p:1/4,cuando:'llega tarde',si:{tiempo:45,txt:'Pasa a tu lado abrochándose la mochila.'},no:{txt:'Aparece a falta de diez segundos.'}}}]]],
  am_desayuno:['No ha desayunado','Dice que no le entra nada.',0,[
    ['Un plátano, aunque sea a medias',{energia:4,conf:-1}],['«Lo que diga el cuerpo»',{conf:3,energia:-4}]]],
  am_discurso:['El discurso','El alcalde lleva doce minutos. {{n}} ha dejado de sentir los pies.',0,[
    ['Darle tu chaqueta',{conf:3,piernas:-3},'La chaqueta no es para los pies.'],['Sacarle a trotar por detrás',{energia:-2,rep:-1},'Os miran mal.']]],
  am_recorrido:['Cambian el recorrido','Lo dicen por megafonía, y solo se entiende «cuidado».',0,[
    ['Preguntar a la organización',{conf:2,tiempo:20},'Llegas con la salida ya dada, y se lo gritas.'],['«Sigue a los demás»',{azar:{p:1/4,cuando:'se equivocan todos',si:{tiempo:60,txt:'Vuelven en fila, como en una excursión.'},no:{txt:'Era por ahí.'}}}]]],
  am_tiembla:['Tiembla','Dice que es de frío.',0,[
    ['Cogerle las manos',{conf:5,tiempo:10}],['Contarle tu primera carrera',{conf:2,energia:3},'Le cuentas la mala.']]],
  am_estreno:['Zapatillas nuevas','Se las han regalado, y las quiere estrenar hoy.',0,[
    ['«Hoy, las viejas»',{conf:-2}],['«Vale»',{conf:4,piernas:-8},'Son bonitas.']]],
  am_supersticion:['La camiseta de siempre','Está sin lavar desde la última vez. «Da suerte».',0,[
    ['Dejarle',{conf:3,rep:-1},'En la foto os separan un poco.'],['Que se ponga la del patrocinador',{conf:-1,rep:1}]]],
  am_foto:['Una foto de los dos','Se la pide a quien pasa. Sales con los ojos cerrados.',0,null],
};
// Entre carreras: [título, lo que se lee, cuándo, opciones]
const ENTRE_COACH={
  ae_demas:['Ha entrenado de más','Lo has visto en su reloj. No te lo ha dicho.',()=>G.coachBodyLoad>=35,[
    ['Preguntárselo',{conf:3,carga:-5}],['Ajustar el plan sin decir nada',{carga:-10,conf:-1}]]],
  ae_blanco:['Tres días en blanco','Dice que se le olvidó cargar el reloj.',()=>G.coachBodyLoad>=20,[
    ['Creerle',{conf:4}],['«Se nota en las piernas»',{conf:-3,carga:-8}]]],
  ae_examenes:['Exámenes','Los tiene la misma semana que el bloque duro.',()=>(G.coachAthlete.age||24)<25&&!coachYaEntreno(),[
    ['Dejar el bloque',{conf:6,carga:-10,sinBloque:1}],['Entrenos de madrugada',{conf:-2,carga:6}]]],
  ae_cumple:['Cumpleaños','Es hoy, y hay series.',0,[
    ['Series con tarta',{conf:6}],['Día libre',{conf:4,carga:-6}]]],
  ae_pelo:['Se ha cortado el pelo','«Por el peso», dice.',0,[
    ['Reírte',{conf:3}],['Hablar en serio de lo que come',{conf:2,carga:-4}]]],
  ae_amigo:['Otro atleta te pide sitio','Es amigo de {{n}}, y no es bueno.',0,[
    ['Dejarle entrenar con vosotros',{conf:5,carga:4}],['Decirle que no puedes',{conf:-2}]]],
  ae_metodo:['Ha leído algo','Un método nuevo: todo en ayunas y con la boca cerrada.',0,[
    ['Probar una semana',{conf:4,carga:7},'Dura cuatro días.'],['Explicarle por qué no',{conf:1}]]],
  ae_madrugar:['Quiere madrugar contigo','«Tú corrías, ¿no?».',0,[
    ['Salir con {{n}}',{conf:7,carga:4},'Te espera en cada cruce.'],['«Mis rodillas ya han firmado la paz»',{conf:2}]]],
  ae_casera:['Una deuda pequeña','Le debe dos meses a la casera, y se nota en los entrenos.',0,[
    ['Adelantarle el dinero',{dinero:-150,conf:8}],['Buscarle unas horas en una tienda',{conf:3,carga:6}]]],
  ae_perdido:['Se ha perdido entrenando','Fuiste a recogerle a las diez de la noche.',0,[
    ['Regalarle un frontal',{dinero:-40,conf:5}],['Prohibirle salir de noche',{conf:-3,carga:-4}]]],
  ae_trofeo:['El deportista del pueblo','Le dan un trofeo, y no quiere subir a por él.',()=>(G.coachRaceResults||[]).some(r=>!r.dnf&&r.pos<=10),[
    ['Subir los dos',{conf:5,rep:2}],['Ir en su lugar',{rep:4,conf:-2},'Dices su nombre mal por los nervios.']]],
  ae_perfil:['Te dibuja el perfil','Lo ha hecho de memoria, con todas las cuestas. Está bien.',0,[
    ['Colgarlo en la pared',{conf:5}],['Corregirle una',{conf:1,prox:{mental:5}},'Tenía razón en las demás.']]],
};
const COACH_SUCESOS={salida:1/3,segundo:1/2};   // carreras con algo antes de salir, y con un segundo suceso en marcha

const deTabla=(T,cuando)=>Object.entries(T).map(([id,[title,desc,si,ops]])=>{if(si&&cuando)cuando[id]=si;return {id,title,desc,choices:(ops||SEGUIR).map(([text,o,fin])=>({text,...camposCoach(o),...(fin?{fin}:{})}))};});
COACH_MID_RACE_EVENTS.push(...deTabla(EVENTOS_COACH,COACH_EVENTO_SI));
COACH_BETWEEN_EVENTS.push(...deTabla(ENTRE_COACH,COACH_ENTRE_SI).map(e=>({...e,prob:0.1})));
const COACH_SALIDA_EVENTS=deTabla(SALIDA_COACH);

// Todo lo que hace una opción en carrera o antes de salir, en palabras. La confianza, la que de verdad vas a ganar
function coachEfectosTxt(o){
  const g=coachGana(o.trust||0),L=[o.trust?(g?masMenos(g)+' confianza':o.trust>0?'la confianza ya está al máximo':''):'',o.money?fmtEur(o.money,true):'',o.timeMod?(o.timeMod>0?'+':'gana ')+fmt(Math.abs(o.timeMod)):'',
    conSigno((o.energyBoost||0)-(o.energyCost||0),'energía'),conSigno(o.legBoost,'piernas'),o.reputation?masMenos(o.reputation)+' de reputación':'',o.bodyLoad?'carga '+masMenos(o.bodyLoad):'',
    o.casa?'no corre':'',o.dnf==='atajo'?'descalificación':o.dnf?'no termina':''].filter(Boolean);
  if(o.azar)L.push(dosTxt(o.azar,coachEfectosTxt));
  return L.join(', ');
}
function coachOpcionTxt(c,n){return n>1?`${coachEventText(c.text)} (${coachEfectosTxt(c)||'sin coste'})`:coachEventText(c.text);}
const coachRama=o=>o.azar?(Math.random()<o.azar.p?o.azar.si:o.azar.no):null;
// Lo de siempre, en carrera o antes: confianza, reputación, dinero y carga
function coachSumaBase(o){
  if(o.trust)coachConfia(o.trust);
  if(o.reputation)G.coachReputation=acota((G.coachReputation||0)+o.reputation,0,100);
  if(o.money)G.coachEarnings=Math.max(0,(G.coachEarnings||0)+o.money);
  if(o.bodyLoad)G.coachBodyLoad=acota((G.coachBodyLoad||0)+o.bodyLoad,0,100);
}
// Aplica una opción y su suerte. pon(o) es lo propio del sitio. Devuelve la frase entera de lo que ha pasado
function coachResuelve(c,pon){
  const L=[];let txt='';
  for(const o of [c,coachRama(c)])if(o){const {azar,...solo}=o;void azar;L.push(coachEfectosTxt(solo));coachSumaBase(o);pon(o);if(o!==c)txt=o.txt||'';}
  return fraseDe(coachEventText(c.text),c.fin?coachEventText(c.fin):'',txt,L.filter(Boolean).join(', '));
}
// Lo que gana le tiene que caber: «+12 piernas» con 98 sería mentira
function coachCabe(e,s){return e.choices.every(c=>[c,...(c.azar?[c.azar.si,c.azar.no]:[])].every(o=>!((o.energyBoost||0)>0&&s.energy+o.energyBoost>106)&&!((o.legBoost||0)>0&&s.legs+o.legBoost>106)));}

// ── En carrera ───
// Dónde: uno hacia la mitad y, la mitad de las veces, otro en un tramo distinto. Qué, se decide al llegar (coachEventoEn)
function coachPonEvento(data){
  const n=data.segments.length;let i=Math.floor(n*0.45);
  while(i>0&&data.segments[i].isAid)i--;      // en 5 de las 12 carreras caía en un avituallamiento y no salía nunca
  data.segments[i].isMidEvent=true;
  const otros=data.segments.filter(s=>!s.isAid&&s.idx!==i&&s.idx<n-1);
  if(otros.length&&Math.random()<COACH_SUCESOS.segundo)azarDe(otros).isMidEvent=true;
  data.forzado=window.devTake?.('coachMidEvent')||null;   // DEV: un evento concreto, una sola vez. Ver js/devmode.js
  pasaVez('entrenador');
}
// El de este tramo, con la carrera como va. Se guarda en él: recargar no lo cambia
function coachEventoEn(data,i){
  const s=data.segments[i];if(!s||!s.isMidEvent||s.midEvent)return s&&s.midEvent||null;
  const f=data.forzado;data.forzado=null;
  const id=f||sorteaEvento('entrenador',COACH_MID_RACE_EVENTS.filter(e=>(!COACH_EVENTO_SI[e.id]||COACH_EVENTO_SI[e.id](data,i,s))&&coachCabe(e,s)).map(e=>({id:e.id,peso:COACH_EVENTO_SI[e.id]?2:1})))?.id;
  const e=COACH_MID_RACE_EVENTS.find(x=>x.id===id);
  if(e)s.midEvent=e;else s.isMidEvent=false;
  return e||null;
}
window.doCoachMidRaceEvent=choiceIdx=>{
  const evt=G.coachRaceEventPending;if(!evt)return;
  const choice=evt.choices[choiceIdx];if(!choice)return;
  const data=G.coachRaceData,s=data&&data.segments[G.coachRaceAnimIdx-1];
  const dicho=coachResuelve(choice,o=>{
    if(!s)return;
    s.dT+=o.timeMod||0;s.dL+=o.legBoost||0;s.dE+=(o.energyBoost||0)-(o.energyCost||0);
    if(o.dnf&&o!==choice&&G.coachRaceAnimIdx<data.segments.length){data.dnfEn=G.coachRaceAnimIdx;data.dnfMotivo=o.dnf;}   // C-31 (v116): el riesgo que anunciaba y no existía
  });
  if(choice.dnf){coachAbandona('evento');return;}
  if(s){coachRecalcula(data);if(evt.choices.length>1)s.evMsg=dicho;}
  if(!G.coachEventLog)G.coachEventLog=[];
  G.coachEventLog.push({evtId:evt.id,choice:choice.text,trust:choice.trust||0});
  G.coachRaceEventPending=null;
  autoSave();startCoachRaceAnim();render();
};

// ── Antes de la salida ───
// ¿Pasa algo? Lo llama «A la salida», una vez por carrera. Si delegas no estás, así que no pasa nada
function coachPasaSalida(){
  const f=window.devTake?.('coachSalida');   // DEV
  pasaVez('entrenador_salida');
  if(!f&&Math.random()>=COACH_SUCESOS.salida)return null;
  const id=f||sorteaEvento('entrenador_salida',COACH_SALIDA_EVENTS.map(e=>({id:e.id,peso:1})))?.id;
  G.coachManana=id?{id}:null;
  return G.coachManana;
}
function coachSalidaDe(){return COACH_SALIDA_EVENTS.find(e=>e.id===G.coachManana?.id)||null;}
function coachSalidaPuede(c){return !(c.money<0)||(G.coachEarnings||0)>=-c.money;}
function renderCoachManana(){
  const el=$main(),ev=coachSalidaDe(),race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!ev||!race){G.screen='coachHome';render();return;}
  hideChrome();
  const m={title:coachEventText(ev.title),desc:coachEventText(ev.desc),choices:ev.choices.map((c,i)=>({i,text:coachOpcionTxt(c,ev.choices.length),no:coachSalidaPuede(c)?'':'No te llega con lo ganado'}))};
  el.innerHTML=`<div class="pz"><div class="pz-efectos" style="margin-bottom:8px">${esc(race.name)}</div>${sucesoHTML('Antes de la salida',m,'eligeCoachManana')}</div>`;
}
window.eligeCoachManana=i=>{
  const ev=coachSalidaDe(),c=ev&&ev.choices[i];if(!c||!coachSalidaPuede(c))return;
  const hoy={energia:0,piernas:0,tiempo:0};let casa=false;
  const dicho=coachResuelve(c,o=>{hoy.energia+=o.energyBoost||0;hoy.piernas+=o.legBoost||0;hoy.tiempo+=o.timeMod||0;casa=casa||!!o.casa;});
  G.coachManana=null;
  if(casa){
    cierraCarreraAtleta(G.coachSelectedRaces[G.coachRaceIdx],{motivo:'casa',parte:0});
    G.screen='coachHome';autoSave();render();avisa(coachEventText(ev.title),dicho);return;
  }
  hoy.dicho=ev.choices.length>1?dicho:'';
  coachSale(hoy);
};
// Sale a correr, con lo que haya pasado antes (hoy)
function coachSale(hoy){
  const race=G.coachSelectedRaces[G.coachRaceIdx],extra=aplicaAjusteSalida();
  G._taperUsedThisRace=extra>0;
  G.coachRaceData=coachBuildRaceData(race,extra);
  if(hoy){
    const d=G.coachRaceData;
    d.sale.energia+=hoy.energia;d.sale.piernas+=hoy.piernas;d.segments[0].dT+=hoy.tiempo;d.antes=hoy.dicho;
    coachRecalcula(d);
  }
  G.coachRaceAnimIdx=0;G.coachRaceAidPaused=false;G.coachRaceEventPending=null;
  G.coachGelsUsed=0;G.coachRadioUsed={};G.coachAidExtras={};
  G.screen='coachRace';autoSave();render();
  startCoachRaceAnim();
}

// ══ CLUB ════════════════════════════════
// La temporada se corre por tramos (d.curso). Antes o después de una carrera puede pasar algo que haya que decidir: la
// temporada se para ahí (parada 'suceso') y sigue con lo decidido. Las demás carreras llevan una frase sobre alguien.
// Con los nombres que ya usan los eventos del club (clubSuma, clubEfectos)
function camposClub({rep,socios,coh,gana,azar,...o}){
  return {...o,...(rep?{repDelta:rep}:{}),...(socios?{sociosDelta:socios}:{}),...(coh?{cohesionDelta:coh}:{}),...(gana?{income:gana}:{}),...(azar?{azar:{...azar,si:camposClub(azar.si),no:camposClub(azar.no)}}:{})};
}
const CLUB_SUCESOS={antes:0.11,despues:0.25};   // entre los dos, algo que decidir en una de cada tres

// e: clubEntorno(). van, quién corre; R, sus resultados (después), del mejor al último
const deR=f=>e=>e.R.filter(f).map(r=>r.runner);
const llego=deR(r=>!r.dnf),cayo=deR(r=>r.dnf),subio=deR(r=>!r.dnf&&r.pos<=3),gano=deR(r=>!r.dnf&&r.pos===1);
const delVan=f=>e=>e.van.filter(r=>f(r,e));
const deCaracter=(p,L)=>e=>L(e).filter(r=>r.personality===p);
const juntosEn=e=>e.R.filter(r=>!r.dnf).filter((r,i,L)=>L.some(x=>x!==r&&x.pos===r.pos+1));   // con alguien del club justo detrás
const justoDetras=(e,q)=>{const a=e.R.find(r=>r.runner.id===q.id);return e.R.filter(r=>!r.dnf&&r.pos===a.pos+1).map(r=>r.runner);};
const sois=n=>e=>e.van.length>=n;

// [título, lo que se lee, {antes, si, quien, otro, peso}, opciones]
const EVENTOS_CLUB={
  // Antes de salir
  ca_furgoneta:['No hay sitio para todos','La furgoneta es de nueve y sois once.',{antes:1,si:sois(2)},[
    ['Alquilar otra',{cost:90,coh:2}],['Que dos vayan en el autobús de línea',{coh:-1},'Llegan antes que vosotros.']]],
  ca_camisetas:['Las camisetas son rosas','Alguien las lavó con algo rojo.',{antes:1},[
    ['Correr así',{coh:3,rep:-1}],['Comprar otras',{cost:120,rep:1}]]],
  ca_falta:['Falta {quien}','No coge el teléfono, y salís en diez minutos.',{antes:1,si:sois(2),quien:e=>e.van},[
    ['Esperar en la recogida de dorsales',{coh:-1},'Llega corriendo, con la tostada en la mano.'],['Dar su dorsal por perdido',{nocorre:1,coh:1}]]],
  ca_manos:['Faltan manos','La organización os llama: el puesto que os tocaba llevar está vacío.',{antes:1},[
    ['Mandar a dos socios',{rep:1,coh:-1}],['Pagar a alguien',{cost:80,rep:1}]]],
  ca_despide:['La última de {quien}','Lo dice en la línea de salida, mirando al suelo.',{antes:1,peso:9,si:sois(2),quien:delVan((r,e)=>r.ultima&&!clubSiguiente(e.d,r))},[
    ['Correrla todos juntos',{coh:6,juntos:1},'Entráis de la mano, ocupando toda la recta.'],['Un aplauso en la meta',{coh:2},'Nadie se va hasta que llega.']]],
  ca_hora:['¿A qué hora es?','El cartel dice a las nueve. La web, a las ocho. Son las ocho menos diez.',{antes:1},[
    ['Salir sin calentar',{rinde:-2}],['Pedir que os esperen',{rep:-1},'Esperan. Os miran.']]],
  ca_dorsales:['{quien} lleva el dorsal de {otro}','Se han dado cuenta en la fila.',{antes:1,si:sois(2),quien:e=>e.van},[
    ['Cambiarlos, con un imperdible por persona',{rinde:-1}],['Correr así',{azar:{p:1/3,cuando:'lo ve un juez',si:{rep:-2,txt:'Os llaman por megafonía, con los nombres cambiados.'},no:{txt:'Durante una mañana son otra persona.'}}}]]],
  ca_fiebre:['{quien} tiene fiebre','Treinta y ocho y medio. Dice que se le pasa corriendo.',{antes:1,si:sois(2),quien:e=>e.van},[
    ['Que no corra',{nocorre:1},'Se queda en la furgoneta, con tu chaqueta.'],['Dejarle salir',{coh:1,tocado:1}]]],
  ca_cocina:['El desayuno es a las ocho','La salida, también.',{antes:1},[
    ['Bollos de gasolinera para todos',{cost:35}],['Salir con lo puesto',{rinde:-2}]]],
  ca_charla:['Te toca hablar','Están en corro, y te miran.',{antes:1},[
    ['Decir poco',{coh:2},'«Cuidado en la bajada». Con eso vale.'],['Recordarles a qué habéis venido',{coh:-1,rinde:2}]]],
  ca_tambor:['Han venido doce socios','Uno trae un tambor.',{antes:1,si:e=>e.d.socios>=20},[
    ['Que se pongan en la cuesta',{rinde:2}],['Que esperen en la meta, con la pancarta',{socios:1},'Alguien pregunta cómo se apunta uno.']]],
  ca_gasolinera:['Falta alguien','Vais por el segundo puerto cuando cuentas las cabezas. {quien} se ha quedado en la gasolinera.',{antes:1,si:sois(2),quien:e=>e.van},[
    ['Volver',{coh:2,rinde:-2}],['Que le traiga otro club',{coh:-2},'Llega con la gorra de los otros.']]],

  // Después
  cd_zapatillas:['{quien} ha corrido con las zapatillas de {otro}','Los dos calzan lo mismo, y los dos lo saben.',{si:sois(2),quien:e=>e.van},[
    ['Reíros',{coh:2}],['Marcar todo el material',{cost:20,rep:1},'Parecéis gente seria.']]],
  cd_reclamacion:['Una reclamación','Otro club dice que {quien} atajó. No es verdad, pero hay que ir a la mesa.',{quien:llego},[
    ['Ir a discutirlo',{coh:3,rep:-1}],['Pedir que miren los controles, y esperar',{rep:1,coh:-1},'Están todos. Se hace de noche.']]],
  cd_atajo:['Sí que atajó','Lo cuenta {quien} en la furgoneta, en voz baja.',{quien:deR(r=>!r.dnf&&r.pos<=10)},[
    ['Avisar al juez',{rep:3,coh:-3,quitaPuesto:1}],['Callar',{coh:1,azar:{p:1/3,cuando:'se sabe',si:{rep:-6,txt:'Alguien tenía un vídeo.'},no:{txt:'Nadie vuelve a hablar de eso.'}}}]]],
  cd_dos:['Los dos delante','{quien} y {otro} han subido juntos al podio, después de esprintar entre ellos.',{peso:4,si:e=>subio(e).length>1,quien:subio,otro:(e,q)=>subio(e).filter(r=>r.id!==q.id)},[
    ['«Así se corre»',{rep:1,azar:{p:1/3,cuando:'se pican',si:{coh:-3,txt:'En la foto miran cada cual a un lado.'},no:{txt:'Ya están discutiendo la revancha.'}}}],['«La próxima, de la mano»',{coh:3,rep:-1},'Al público no le gusta la idea.']]],
  cd_premio:['El premio','Son {premio}. {quien} quiere repartirlo con quien ha tirado del grupo.',{si:e=>e.premio>0&&e.van.length>1,quien:deR(r=>r.prize>0)},[
    ['Que lo haga',{mitad:1,coh:4}],['Lo que dice el reglamento',{},'El club lo cobra entero. {quien} lo entiende.']]],
  cd_chaval:['Un chaval del pueblo','Ha seguido a los vuestros quince kilómetros en bicicleta.',{},[
    ['Darle una camiseta',{cost:15,socios:1},'Le llega por las rodillas.'],['Apuntar su nombre para la cantera',{coh:-1,juvenil:1},'En la furgoneta hay quien dice que ya sois muchos.']]],
  cd_rodilla:['{quien} se ha caído y ha seguido','Tiene la rodilla abierta, y dice que no es nada.',{quien:e=>llego(e).filter(r=>clubSiguiente(e.d,r))},[
    ['Que descanse',{descansa:1}],['Una tirita',{tocado:1,coh:1}]]],
  cd_cena:['La cena','Podéis volver ya o quedaros.',{si:sois(2)},[
    ['Quedaros',{cost:110,coh:5},'Alguien canta. Alguien no debería.'],['Volver, que mañana se trabaja',{}]]],
  cd_copian:['Os copian la camiseta','Un club nuevo lleva vuestros colores.',{si:e=>e.d.temporada>=3},[
    ['Hablarlo con ellos',{rep:1},'No lo sabían. O eso dicen.'],['Hacer otra y venderla',{cost:150,socios:3}]]],
  cd_periodico:['En el periódico','Sale {quien} con el nombre de {otro}. Y corrió mejor.',{si:sois(2),quien:llego},[
    ['Pedir que lo corrijan',{rep:1,coh:-1},'Lo corrigen. Página treinta y dos.'],['Colgarlo en el local',{coh:2}]]],
  cd_bocadillos:['Cuarenta bocadillos','Han sobrado, y os los dan.',{},[
    ['Llevarlos al local y avisar a los socios',{cost:20,socios:1}],['Comerlos de camino',{coh:1},'Quedan once.']]],
  cd_sobre:['Una mochila de más','No es de nadie. Dentro hay un sobre con €140.',{},[
    ['Llevarla a la organización',{rep:1}],['Esperar a que alguien pregunte',{gana:140,azar:{p:1/2,cuando:'preguntan',si:{cost:140,rep:-1,txt:'Era del cronometrador.'},no:{txt:'Nadie llama.'}}}]]],
  cd_otra:['{quien} quiere correr la siguiente','No le toca. Te lo dice mientras se quita las zapatillas.',{quien:delVan((r,e)=>!!clubOtra(e.d,r))},[
    ['Apuntarle',{apunta:1,coh:1}],['«Descansa»',{coh:-1}]]],
  cd_averia:['La furgoneta se para','En el puerto, a las ocho de la tarde.',{quien:e=>e.van.filter(r=>clubSiguiente(e.d,r))},[
    ['Llamar a la grúa',{cost:130}],['Empujarla hasta la gasolinera',{coh:2,azar:{p:1/3,cuando:'{quien} se hace daño',si:{tocado:1,txt:'Un tirón, en la última curva.'},no:{txt:'Son tres kilómetros. Se hacen cortos.'}}}]]],
  cd_alcalde:['El alcalde','Quiere una foto con {quien}, y sujetar él el trofeo.',{peso:2,quien:subio},[
    ['Hacérsela',{rep:1,coh:-1}],['«Llevamos prisa»',{coh:1}]]],
  cd_marca:['{patro}','Ha venido alguien a veros. Habéis llegado tarde a la foto.',{peso:2,si:e=>(e.d.clubSponsors||[]).length>0,quien:e=>e.van},[
    ['Invitarle a comer',{cost:60,rep:1}],['Presentarle a {quien}',{coh:1},'Hablan de perros media hora.']]],
  cd_ritmo:['{quien} no está de acuerdo','Dice que esperar a los demás le ha costado el podio.',{si:sois(2),quien:deR(r=>!r.dnf&&r.pos>3&&r.pos<=12)},[
    ['Darle la razón',{rep:1,coh:-2}],['«Aquí se corre en grupo»',{azar:{p:1/3,cuando:'se lo toma mal',si:{coh:-3,txt:'Vuelve en tren.'},no:{coh:3,txt:'Se lo piensa hasta el peaje.'}}}]]],
  cd_video:['Un vídeo','{quien} se cae en la salida. Tiene veinte mil visitas.',{quien:e=>e.van},[
    ['Subirlo también vosotros',{socios:2,coh:-1}],['Pedir que lo quiten',{coh:1},'Lo quitan. Hay otros tres.']]],
  cd_vuelta:['Alguien sin vuelta','Es de otro club, y vive a setenta kilómetros.',{},[
    ['Llevarle',{cost:25,rep:1},'Se duerme en el primer semáforo.'],['Dejarle en la estación',{}]]],
  cd_perro:['Un perro en la furgoneta','Se ha subido en la salida, y no se baja.',{},[
    ['Buscar al dueño',{rep:1},'Era del alcalde.'],['Que viaje con vosotros hasta que llamen',{coh:2},'Llaman a los tres días.']]],
  cd_rio:['{quien} mira el río','No ha terminado, y lleva media hora sin hablar.',{peso:2,si:sois(2),quien:cayo},[
    ['Sentarte a su lado',{coh:3,rep:-1},'Llegáis tarde a los trofeos.'],['Mandar a {otro}',{azar:{p:1/2,cuando:'funciona',si:{coh:4,txt:'Vuelven riéndose de algo.'},no:{txt:'Ahora son dos mirando el río.'}}}]]],
};
for(const e of Object.values(EVENTOS_CLUB))e[3]=e[3].map(([l,o,fin])=>[l,camposClub(o),fin]);

// La frase de cada carrera: [texto, {si, quien, otro, peso}]
const FRASES_CLUB={
  f_mano:['{quien} ha llegado con una zapatilla en la mano. Dice que iba mejor sin ella.',{quien:llego}],
  f_vez:['{quien} esperó a {otro} en la última subida. Han entrado a la vez, y no se ponen de acuerdo en quién ganó.',{peso:3,quien:e=>juntosEn(e).map(r=>r.runner),otro:justoDetras}],
  f_calado:['La furgoneta se ha calado tres veces de camino. Habéis llegado con el pistoletazo.',{}],
  f_dorsal:['{quien} se dejó el dorsal en el hotel. Ha corrido con uno escrito a mano.',{quien:e=>e.van}],
  f_megafonia:['Han confundido el nombre del club por la megafonía. Toda la mañana.',{}],
  f_perdido:['{quien} se perdió, y siguió corriendo. Ha hecho cuatro kilómetros más que nadie.',{quien:deR(r=>!r.dnf&&r.pos>r.de*0.6)}],
  f_camilla:['{quien} no ha terminado. Se quedó con un corredor herido hasta que llegó la camilla.',{peso:2,quien:cayo}],
  f_pancarta:['Vuestra pancarta ha volado al río. La ha rescatado un juez.',{}],
  f_vomito:['{quien} ha vomitado en la meta. En los zapatos del alcalde.',{quien:llego}],
  f_primera:['Es la primera carrera de {quien} con vosotros. Ha mirado la camiseta diez veces.',{peso:4,quien:delVan((r,e)=>!(r.seasonsInClub>0)&&e.lleva[r.id]===1)}],
  f_cordon:['{quien} iba en el podio a dos kilómetros de la meta. Se paró a atarse el cordón.',{peso:2,quien:deR(r=>!r.dnf&&r.pos>=4&&r.pos<=8)}],
  f_madre:['{quien} ha ganado, y ha llamado a su madre antes de coger el trofeo.',{peso:3,quien:gano}],
  f_helados:['En el viaje de vuelta no ha hablado nadie. En la gasolinera, {quien} ha comprado helados para todos.',{peso:2,si:e=>!(e.mejor&&e.mejor.pos<=20),quien:e=>e.van}],
  f_bostezo:['Os han hecho una foto en la salida. {quien} sale bostezando.',{quien:e=>e.van}],
  f_calcetines:['{quien} ha corrido con dos calcetines distintos. Dice que es a propósito.',{quien:e=>e.van}],
  f_lluvia:['Ha llovido hasta que salisteis, y desde que llegasteis.',{si:e=>![6,7,8].includes(e.race.month)}],
  f_autografo:['A {quien} le han pedido un autógrafo. Era para una apuesta.',{quien:llego}],
  f_dormido:['{quien} se ha dormido en la furgoneta con el trofeo encima. En los baches lo sujeta sin despertarse.',{peso:2,quien:subio}],
  f_asientos:['{quien} adelantó a {otro} a cien metros de la meta. En la furgoneta se han sentado lejos.',{peso:3,quien:e=>juntosEn(e).map(r=>r.runner),otro:justoDetras}],
  f_tortilla:['{quien} paró en el último avituallamiento a por tortilla. Dice que lo volvería a hacer.',{quien:deR(r=>!r.dnf&&r.pos>10)}],
  f_arco:['Estaban desmontando el arco de meta. {quien} ha pasado por debajo igual.',{peso:2,quien:deR(r=>!r.dnf&&r.pos>r.de*0.85)}],
  f_escoba:['{quien} volvió en el coche escoba. El conductor quiere saber cuándo es la próxima.',{peso:2,quien:cayo}],
  f_curva:['{quien} lo dejó en la mitad, y se quedó en una curva aplaudiendo a los demás.',{peso:2,quien:cayo}],
  f_cruces:['Una señora ha gritado el nombre de {quien} en cada cruce. Nadie sabe quién es.',{quien:e=>e.van}],
  f_podio1:['Es el primer podio de {quien}. No sabía dónde poner las manos.',{peso:4,quien:e=>subio(e).filter(r=>!(r.careerPodiums>0))}],
  f_otra:['{quien} tiene {edad} años, y le ha preguntado a un juez si podía dar otra vuelta.',{peso:2,quien:e=>llego(e).filter(r=>r.age<=22)}],
  f_senor:['En el kilómetro ocho, a {quien} le han llamado «señ{or|ora}». Ha apretado hasta la meta.',{peso:2,quien:e=>llego(e).filter(r=>r.age>=34)}],
  f_piernas:['{quien} lleva {n} carreras este año. Dice que las piernas son de otra persona.',{peso:2,quien:delVan((r,e)=>e.lleva[r.id]>=4)}],
  f_sobre:['El premio os lo han dado en un sobre con el nombre de otro club. El dinero era el vuestro.',{si:e=>e.premio>0}],
  f_ducha:['{quien} ganó y se fue a la ducha. Han tenido que ir a buscarle para el podio.',{peso:2,quien:gano}],
  f_perro:['{quien} le ha dedicado el podio a su perro. El perro estaba dormido.',{peso:2,quien:subio}],
  f_sopa:['La sopa de la meta se acabó justo antes de que llegara {quien}.',{quien:deR(r=>!r.dnf&&r.pos>r.de*0.5)}],
  f_gorras:['{quien} y {otro} se cambiaron las gorras en la salida. Los de las fotos no se aclaran.',{si:sois(2),quien:e=>e.van}],
  f_cadena:['A un kilómetro de la meta, {quien} se paró a ponerle la cadena a la bici de un niño.',{quien:llego}],
  f_cantando:['{quien} ha hecho la última bajada cantando. Se oía desde el puesto de abajo.',{si:e=>e.race.perfil!=='vertical',quien:llego}],
  f_cinta:['{quien} discutió con una cinta que no estaba donde debía. Ganó la cinta.',{peso:2,quien:deCaracter('perfeccionista',e=>e.van)}],
  f_medido:['{quien} dice que al recorrido le faltan ciento veinte metros. Los ha medido.',{peso:2,quien:deCaracter('perfeccionista',llego)}],
  f_fiarse:['{quien} no se fiaba del recorrido. Tenía razón: había una cinta girada.',{peso:2,quien:deCaracter('quemado',e=>e.van)}],
  f_quejas:['{quien} se ha quejado del agua, de la cuesta y del trofeo. Ha preguntado cuándo es la siguiente.',{peso:2,quien:deCaracter('quemado',llego)}],
  f_exacto:['{quien} ha hecho exactamente lo que hablasteis. Hasta lo de saludar.',{peso:2,quien:deCaracter('obediente',llego)}],
  f_espera:['{quien} esperó en la salida a que le dijeras que ya. Salió la primera fila, y la segunda.',{peso:2,quien:deCaracter('obediente',e=>e.van)}],
  f_calma:['Le pediste calma en la salida. {quien} pasó el primer kilómetro en cabeza.',{peso:2,quien:deCaracter('rebelde',e=>e.van)}],
  f_camino:['{quien} bajó por donde no baja nadie. Dice que estaba permitido.',{peso:2,quien:deCaracter('rebelde',llego)}],
  f_gracias:['{quien} ha dado las gracias a los voluntarios, uno por uno. Eran cuarenta.',{peso:2,quien:deCaracter('motivado',llego)}],
  f_gritos:['{quien} ha animado a todo el que adelantaba. Alguno le ha pedido que se callara.',{peso:2,quien:deCaracter('motivado',e=>e.van)}],
  f_viento:['Arriba hacía tanto viento que a {quien} se le fue el dorsal. Lo han visto en el pueblo de al lado.',{peso:2,si:e=>e.race.perfil==='vertical',quien:e=>e.van}],
  f_comer:['{quien} ha comido tres veces durante la carrera, y dos al acabar.',{peso:2,si:e=>e.race.perfil==='larga',quien:llego}],
  f_calor:['Treinta y cuatro grados a las once. {quien} ha corrido con un pañuelo mojado debajo de la gorra.',{peso:2,si:e=>[7,8].includes(e.race.month),quien:e=>e.van}],
  f_noche:['Se hizo de noche antes de los trofeos. Los han dado a la luz de los frontales.',{peso:2,si:e=>e.race.month>=10}],
  f_cuenta:['{quien} ha contado a los suyos dos veces en la meta. Estaban todos.',{peso:2,si:e=>e.van.length>1&&!e.R.some(r=>r.dnf),quien:e=>llego(e).filter(r=>r.role==='capitan')}],
  f_radio:['Nadie ha llegado a la meta, y en la furgoneta nadie ha puesto la radio.',{peso:6,si:e=>e.R.every(r=>r.dnf)}],
  f_minuto:['Ha habido un minuto de silencio por el que ponía las balizas. {quien} se quitó la gorra antes que nadie.',{quien:e=>e.van}],
  f_misa:['La salida era delante de la iglesia, a la hora de misa. Han dado el pistoletazo en voz baja.',{}],
  f_ovejas:['Un rebaño cruzó la pista. {quien} esperó a que pasara la última, y le dio las buenas tardes.',{quien:e=>e.van}],
  f_grande:['En la recogida de dorsales os preguntaron si erais el equipo de los trofeos. Dijisteis que sí.',{si:e=>['nacional','elite'].includes(e.race.tier),peso:2}],
};

// La próxima carrera que tiene apuntada, y la próxima abierta a la que podría ir
function clubFuturas(d){const c=d.curso;return CLUB_RACES.filter((r,i)=>i>c.paso);}
function clubSiguiente(d,r){return clubFuturas(d).find(x=>clubApuntados(x,d).some(y=>y.id===r.id))||null;}
function clubOtra(d,r){
  const total=(d.curso.llevan[r.id]||0)+clubFuturas(d).filter(x=>clubApuntados(x,d).some(y=>y.id===r.id)).length;
  const x=clubFuturas(d).find(x=>clubApuntados(x,d).length);   // la siguiente a la que vais
  return x&&total<clubAguante(d)&&clubApuntados(x,d).length<4&&!clubApuntados(x,d).some(y=>y.id===r.id)?x:null;
}
function clubEntorno(d,race){
  const R=(d.seasonResults||[]).filter(r=>r.race.id===race.id).sort((a,b)=>(a.dnf?999:a.pos)-(b.dnf?999:b.pos));
  return {d,race,R,van:R.length?R.map(r=>r.runner):clubApuntados(race,d),mejor:R.find(r=>!r.dnf)||null,premio:R.reduce((s,r)=>s+(r.prize||0),0),lleva:d.curso.llevan};
}
// Los que encajan en una lista, con a quién le puede tocar
function clubEncajan(T,e,cual){
  return Object.entries(T).map(([id,x])=>({id,c:cual(x)})).filter(({c})=>c&&(!c.si||c.si(e))).map(({id,c})=>({id,peso:c.peso||1,c,quien:c.quien?c.quien(e):null})).filter(x=>!x.quien||x.quien.length);
}
function clubReparte(x,e){
  if(!x.quien)return {quien:null,otro:null};
  const q=azarDe(x.quien),o=azarDe(x.c.otro?x.c.otro(e,q):e.van.filter(r=>r.id!==q.id));
  return {quien:q.id,otro:o?o.id:null};
}
function candidatosClub(e,antes){return clubEncajan(EVENTOS_CLUB,e,x=>!!x[2].antes===!!antes?x[2]:null);}
// ¿Hay algo que decidir? Antes de cada carrera y después, una vez en cada sitio
function clubPasaAlgo(d,race,antes){
  const c=d.curso,k=antes?'clubAntes':'clubDespues',f=window.devTake?.(k);   // DEV
  if(antes){if(c.antes[race.id])return false;c.antes[race.id]=true;}
  if(!f&&(c.solos||Math.random()>=CLUB_SUCESOS[antes?'antes':'despues']))return false;
  const e=clubEntorno(d,race),L=candidatosClub(e,antes);
  pasaVez('club_carrera');
  const x=L.find(y=>y.id===f)||eligeEvento(eventosQueTocan('club_carrera',L));if(!x)return false;
  recuerdaEvento('club_carrera',x.id);
  c.suceso=clubSucesoDe(x,e);c.parada={tipo:'suceso',race:race.id};
  return true;
}
// Lo que se guarda: quién, y las carreras de las que habla
function clubSucesoDe(x,e){
  const s={id:x.id,race:e.race.id,...clubReparte(x,e)},q=e.van.find(r=>r.id===s.quien);
  if(q){s.sig=(clubSiguiente(e.d,q)||{}).id||null;s.otra=(clubOtra(e.d,q)||{}).id||null;}
  return s;
}
function clubFrase(d,race){
  const e=clubEntorno(d,race),L=clubEncajan(FRASES_CLUB,e,x=>x[1]);
  pasaVez('club_frase');
  const x=sorteaEvento('club_frase',L);if(!x||!e.R[0])return;
  const s=clubReparte(x,e);
  e.R[0].frase=clubNombra(d,s,e)(FRASES_CLUB[x.id][0]);
}
function clubNombra(d,s,e){
  const de=id=>clubTodos(d).find(r=>r.id===id)||e.van.find(r=>r.id===id),q=de(s.quien),o=de(s.otro),n=r=>r?clubNombre(r,d):'alguien';
  return t=>gen(t,q).replace(/\{quien\}/g,n(q)).replace(/\{otro\}/g,n(o)).replace('{edad}',q?q.age:'').replace('{n}',q?e.lleva[q.id]:'').replace('{premio}',fmtEur(e.premio)).replace('{patro}',(d.clubSponsors||[])[0]?.name||'Una marca');
}
function carreraClub(id){return CLUB_RACES.find(r=>r.id===id);}
// Lo que hace una opción de carrera, además de lo de siempre (clubEfectos). Texto con su color, como allí
function clubEfectosCarrera(o,s,d,nom){
  const mas=t=>`<span class="pz-mas">${t}</span>`,mal=t=>`<span class="pz-menos">${t}</span>`,e=clubEntorno(d,carreraClub(s.race)),antes=!e.R.length;
  const L=[o.rinde?(o.rinde>0?mas:mal)(`hoy rinden ${masMenos(o.rinde)}`):'',o.nocorre?mal(`${nom} no corre`):'',o.juntos?mal('hoy no cuentan ni el puesto ni el premio'):'',
    o.tocado?mal(`${nom} sale con molestias ${antes?'':'a la próxima '}(${masMenos(CLUB_FORMA.tocado)}, y más riesgo de no llegar)`):'',
    o.descansa&&s.sig?mal(`${nom} se salta ${esc(carreraClub(s.sig).name)}`):'',o.quitaPuesto?mal(`${nom} pierde el puesto`):'',
    o.mitad?mal(`el club se queda ${fmtEur(e.premio-Math.round(e.premio/2))}`):'',o.juvenil?mas('sale entre los juveniles del año que viene'):'',
    o.apunta&&s.otra?`${mas(`${nom} corre ${esc(carreraClub(s.otra).name)}`)}${carreraClub(s.otra).cost?' · '+mal(fmtEur(-carreraClub(s.otra).cost)):''}`:''];
  if(o.azar)L.push(dosTxt({...o.azar,cuando:clubNombra(d,s,e)(o.azar.cuando)},x=>{const t=clubEfectos(x,s,d);return t==='Sin efecto'?'':t;}));
  return L.filter(Boolean);
}
function montaClub(d){
  const s=d.curso.suceso,[title,desc,,ops]=EVENTOS_CLUB[s.id],nombra=clubNombra(d,s,clubEntorno(d,carreraClub(s.race)));
  return {id:s.id,title:nombra(title),desc:nombra(desc),choices:ops.map(([l,o],i)=>({i,o,text:nombra(l),ef:clubEfectos(o,s,d),no:clubSinFondos(d,o.cost)?'Sin fondos':''}))};
}
// Lo propio de una carrera. El dinero que se mueve aquí se apunta para el balance (d.cuentas.sucesos)
function clubAplicaCarrera(d,o,s){
  const c=d.curso,race=carreraClub(s.race),R=d.seasonResults.filter(r=>r.race.id===s.race),quita=id=>{d.calAssignments[id]=(d.calAssignments[id]||[]).filter(x=>x!==s.quien);};
  const antes=d.presupuesto;
  clubSuma(d,o);
  d.cuentas.sucesos=(d.cuentas.sucesos||0)+d.presupuesto-antes;
  if(o.rinde)c.hoy={race:s.race,rinde:o.rinde};
  if(o.juntos)c.juntos=s.race;
  if(o.nocorre)quita(s.race);
  if(o.tocado)c.toca[s.quien]=true;
  if(o.descansa&&s.sig)quita(s.sig);
  if(o.apunta&&s.otra)d.calAssignments[s.otra]=[...(d.calAssignments[s.otra]||[]),s.quien];
  if(o.juvenil)d.reserva=[...(d.reserva||[]),clubGenera(d,{min:16,max:16,pot:'alto'})];
  if(o.mitad)R.forEach(r=>{const x=Math.round(r.prize/2);r.prize-=x;d.presupuesto-=x;});
  if(o.quitaPuesto){
    const r=R.find(x=>x.runner.id===s.quien),paga=()=>R.reduce((a,x)=>a+x.prize,0),habia=paga();
    if(r){R.forEach(x=>{if(!x.dnf&&x.pos>r.pos)x.pos--;});r.pos=r.de;r.fuera='Descalificación';clubPagaPremio(race,R);d.presupuesto+=paga()-habia;}
  }
}
window.doClubSuceso=i=>{
  const d=G.clubModeData,s=d&&d.curso&&d.curso.suceso;if(!s)return;
  const m=montaClub(d),x=m.choices[i];if(!x||x.no)return;
  const nombra=clubNombra(d,s,clubEntorno(d,carreraClub(s.race))),fin=EVENTOS_CLUB[s.id][3][i][2],y=x.o.azar&&(Math.random()<x.o.azar.p?x.o.azar.si:x.o.azar.no);
  // Lo que tocó, dicho antes de aplicarlo: después ya no se sabe quién iba a dónde
  const ef=y?clubEfectos(y,s,d).replace(/<[^>]*>/g,''):'';
  clubAplicaCarrera(d,x.o,s);if(y)clubAplicaCarrera(d,y,s);
  d.curso.suceso=null;
  clubAvanza(d);
  if(fin||y)avisa(m.title,[fin?nombra(fin):'',y&&y.txt?nombra(y.txt):'',ef&&ef!=='Sin efecto'?enFrase(ef):''].filter(Boolean).join(' '));
  else showToast('Decidido');
};
function renderClubSuceso(d){
  const m=montaClub(d),race=carreraClub(d.curso.suceso.race),van=clubEntorno(d,race);
  $main().innerHTML=`<div class="pz">
    <div class="pz-efectos" style="margin-bottom:8px">${esc(race.name)}</div>
    <div class="pz-tarjeta">
      <div class="pz-etiqueta acento">${van.R.length?'Después de la carrera':'Antes de la salida'}</div>
      <div class="pz-titulo" style="font-size:22px;margin-top:8px">${esc(m.title)}</div>
      <p class="pz-sub" style="color:var(--ink);line-height:1.6">${esc(m.desc)}</p>
      ${m.choices.map(c=>`<button class="pz-opcion sin-check${c.no?' pz-bloqueado':''}" ${c.no?'disabled':`onclick="doClubSuceso(${c.i})"`}><b>${esc(c.text)}</b><div class="pz-efectos">${c.ef}</div>${c.no?motivoHTML(c.no):''}</button>`).join('')}
    </div></div>`;
}

Object.assign(MODE_ROUTES.coach||(MODE_ROUTES.coach={}),{coachManana:renderCoachManana});
