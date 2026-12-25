// ══════════════════════════════════════════════════════════════════
//  PANEL DE DESARROLLO, EL MOTOR (v135) — solo con ?dev=1
//
//  Tres piezas, todas con las funciones del juego:
//   §1 La copia: desde la primera acción del panel, nada se escribe en las partidas ni en los logros de verdad.
//   §2 El que da pasos: DEV_PASO sabe qué haría una persona en cada pantalla. Con él se llega a cualquier sitio.
//   §3 Las escenas: cada pantalla del juego, con la situación que necesita. DEV_ESCENAS promete una pantalla y
//      devEscena() falla si no acaba en ella (lo mira tests/bot/panel.mjs).
//  Lo pinta devpanel.js. Aquí, nada del nivel raíz toca el DOM ni envuelve nada: eso lo hace devMotorInit().
// ══════════════════════════════════════════════════════════════════

// ══ §1 LA COPIA ════════════════════════════════════════════════════
const DEVC={on:false,caja:{},original:null,nombre:'',calla:0,callaHasta:0,dicho:[],nueva:false};   // nueva: esta acción ha cambiado de partida
window.DEVC=DEVC;

// Copia exacta de la partida en memoria, también lo que no se guarda (claves _). Las funciones van por referencia.
function devClona(v){
  if(v===null||typeof v!=='object')return v;
  if(Array.isArray(v))return v.map(devClona);
  if(v instanceof Set)return new Set([...v].map(devClona));
  if(v instanceof Map)return new Map([...v].map(([k,x])=>[k,devClona(x)]));
  const o={};for(const k in v)o[k]=devClona(v[k]);return o;
}
function devFoto(){return {g:devClona(G),caja:{...DEVC.caja}};}
function devPonFoto(f){
  devParaRelojes();
  for(const k in G)delete G[k];
  Object.assign(G,devClona(f.g));DEVC.caja={...f.caja};
}
function devParaRelojes(){clearExpressTimer();clearCoachRaceTimer();if(typeof byPararTenso==='function')byPararTenso();}

function devCopiaEmpieza(){
  if(DEVC.on)return;
  DEVC.original=devFoto();DEVC.caja={};DEVC.on=true;DEVC.nombre='';
}
function devCopiaVuelve(){
  if(!DEVC.on)return;
  const o=DEVC.original;DEVC.on=false;DEVC.original=null;DEVC.nombre='';
  devPonFoto({g:o.g,caja:{}});DEV.undo=[];
}
// Copias con nombre: la partida y lo que se había escrito en la caja (logros, ranuras, récords)
function devCopias(){const l=devLSGet('dev_copias',[]);return Array.isArray(l)?l:[];}
function devCopiaDatos(nombre){return {id:Date.now(),nombre,ts:Date.now(),build:GAME_BUILD,donde:devDonde(),state:serializableState(),caja:{...DEVC.caja}};}
function devCopiaGuarda(nombre){
  devCopiaEmpieza();
  nombre=String(nombre||'').trim().slice(0,60)||devDonde();
  const l=devCopias().filter(c=>c.nombre!==nombre);l.unshift(devCopiaDatos(nombre));
  if(!devLSSet('dev_copias',l))throw new Error('No cabe: borra alguna copia que ya no uses');
  DEVC.nombre=nombre;return nombre;
}
function devCopiaAbre(id){
  const c=id==='ultima'?devLSGet('dev_ultima',null):devCopias().find(x=>x.id===id);
  if(!c)throw new Error('Esa copia ya no está');
  devCopiaEmpieza();devParaRelojes();DEVC.nueva=true;
  for(const k in G)delete G[k];
  const limpio=sanitizeState(migrateState(sanitizeState(c.state)));
  Object.assign(G,freshState(),limpio);
  if(G._saveSlot==null)G._saveSlot=0;
  DEVC.caja={...(c.caja||{})};DEVC.nombre=c.nombre==='(última)'?'':c.nombre;
}
function devCopiaBorra(id){devLSSet('dev_copias',devCopias().filter(c=>c.id!==id));}
function devCopiaRenombra(id,nombre){
  nombre=String(nombre||'').trim().slice(0,60);if(!nombre)return;
  devLSSet('dev_copias',devCopias().map(c=>c.id===id?{...c,nombre}:c));
}
// La última, sola: por si se recarga la página sin haberla guardado
function devCopiaUltima(){if(DEVC.on&&partidaViva())devLSSet('dev_ultima',devCopiaDatos('(última)'));}
// Pasar la copia a una ranura del juego de verdad
function devCopiaARanura(){
  const f=devFoto(),logros=DEVC.on;DEVC.on=false;
  try{
    let i=0;while(i<NUM_SLOTS&&LS.get(SAVE_KEY+i))i++;
    if(i>=NUM_SLOTS)throw new Error('Las '+NUM_SLOTS+' ranuras del juego están ocupadas');
    const antes=G._saveSlot;G._saveSlot=i;
    const ok=saveToSlot(i,true);G._saveSlot=antes;
    if(!ok)throw new Error('El navegador no ha dejado guardar');
    return i+1;
  }finally{DEVC.on=logros;DEVC.caja=f.caja;}
}

// En qué modo estás, mirando la partida y no solo gameMode (en la Carrera de Vida, gameMode no cambia)
function devModo(){
  const s=String(G.screen||''),m=G.gameMode;
  if(G.prote&&/^prote/.test(s))return 'protectora';
  if(G.by&&/^by/.test(s)||m==='backyard')return 'backyard';
  if(m==='ultra')return 'ultra';
  if(m==='ultratrail'||G.ut)return 'ultratrail';
  if(m==='canicross')return 'canicross';
  if(m==='club'||G.clubModeData)return 'club';
  if(m==='coach'||isCoachPhase()||(G.lifecyclePhase==='overlap'&&coachViewActive()))return 'coach';
  if(m==='expres')return 'expres';
  return 'clasico';
}
const DEV_MODO_TXT={clasico:'Clásico',expres:'Exprés',coach:'Entrenador',club:'Club',canicross:'Canicross',protectora:'La Protectora',ultratrail:'Ultratrail',ultra:'Ultra suelta',backyard:'Backyard'};
function devAnio(){
  const m=devModo();
  return m==='coach'?G.coachSeason||1:m==='club'?G.clubModeData?.temporada||1:m==='canicross'?G.cnSeason||1:m==='protectora'?G.prote?.anio||1:m==='ultratrail'?G.ut?.temporada||1:m==='ultra'||m==='backyard'?1:G.year||1;
}
function devDonde(){
  if(!partidaViva()&&!G.by)return 'Sin partida';
  const m=devModo(),dif=modeLabelOf(G.gameMode);
  return DEV_MODO_TXT[m]+(m==='clasico'&&dif?' · '+dif:'')+(m==='ultra'||m==='backyard'?'':` · año ${devAnio()}`);
}

// ══ §2 EL QUE DA PASOS ═════════════════════════════════════════════
// Con el juego callado: las ventanas se contestan solas que sí, los avisos se apuntan y no se guarda a cada paso.
function devCallado(fn){
  DEVC.calla++;DEV.busy++;
  // Los avisos que el juego deja para dentro de un momento (setTimeout) tampoco salen
  try{return fn();}finally{DEVC.calla--;DEV.busy--;DEVC.callaHasta=Date.now()+300;}
}
const devAzar=a=>a[Math.floor(Math.random()*a.length)];
// Política de los pasos: 'normal' corre de verdad; 'ganar' y 'perder' acaban las carreras en ese puesto
const DEV_POL={fin:'normal'};

// Pulsa lo que pulsaría una persona: el botón principal de la pantalla y, si no hay, la primera opción
function devPulsa(){
  const el=$main(),libres=q=>[...el.querySelectorAll(q)].filter(b=>!b.disabled&&!b.closest('[hidden]')&&!/^\s*←|Volver|Men[uú] principal|Glosario|Entendido/.test(b.textContent));
  const b=libres('.pz-btn:not(.sec),.btn-primary').pop()||libres('.pz-opcion')[0]||libres('.pz-btn')[0]||libres('button[onclick]')[0];
  if(!b)return false;
  b.click();return true;
}
function devNombre(){if(!G.runner.name)G.runner.name='Prueba';if(!G.runner.specialty)G.runner.specialty='todoterreno';}
// Calendario de Clásico y Exprés: las que puedes correr, una por mes, sin gastar más de la mitad
function devCalendario(n=4){
  let gasto=(G.selectedRaces||[]).reduce((a,r)=>a+costeCarrera(r),0);
  const meses=new Set((G.selectedRaces||[]).map(r=>r.month));
  for(const r of shuffle(RACES_DB.filter(r=>canAccessRace(r)&&!r.zegamaSpecial&&carreraPorDelante(r)))){
    if(G.selectedRaces.length>=n)break;
    if(meses.has(r.month)||gasto+costeCarrera(r)>Math.max(G.money*0.6,60))continue;
    if(apuntaCarrera({...r})===false)continue;
    meses.add(r.month);gasto+=costeCarrera(r);
  }
  if(!G.selectedRaces.length){const r=RACES_DB.filter(x=>canAccessRace(x)&&carreraPorDelante(x)).sort((a,b)=>costeCarrera(a)-costeCarrera(b))[0];G.money=Math.max(G.money,costeCarrera(r)+50);apuntaCarrera({...r});}
}
function devRitmo(){const r=G.runner;return Math.min(r.energy,r.legs,r.hydration)>45?'push':Math.min(r.energy,r.legs,r.hydration)>25?'steady':'conservar';}
// Acaba la carrera en curso (de cualquier modo) en el puesto que se pida. Es el mando «Ganar», «Perder» y «Acabar en…»
function devAcabaEn(pos){
  const m=devModo();
  if(m==='coach'){
    const d=G.coachRaceData;if(!d)throw new Error('No hay carrera en curso');
    clearCoachRaceTimer();G.coachRaceEventPending=null;d.dnfEn=null;d.finalPos=Math.max(1,Math.min(pos,d.totalParticipants||20));doCoachRaceFinish();return;
  }
  if(m==='canicross'){
    const rs=G.cnRaceState;if(!rs||rs.done||!rs.rivals?.length)throw new Error('No hay carrera en curso');
    rs.pendingEvent=null;rs.timePenalty=0;rs.time=devTiempoPara(pos,rs.rivals.map(r=>cnRivalTime(r)));cnFinishRace();return;
  }
  if(m==='ultratrail'||m==='ultra'){devUltraAcaba(pos);return;}
  if(m==='backyard'){devBackyardAcaba(pos===1);return;}
  if(!devEnCarrera())throw new Error('No hay carrera en curso');
  clearExpressTimer();G.midRaceEvent=null;
  // Los rivales, hasta la meta: si no, a mitad de carrera se compararía un tiempo entero con uno a medias
  const segs=curSegs(),race=G.selectedRaces[G.currentRaceIdx];
  for(let i=G.seg;i<segs.length;i++)G.rivals.forEach(rv=>{rv.time+=Math.round(segs[i].base*rv.mult*multEspecialidad(race,rv.spec,true));});
  // Hueco para ti: con dos rivales en el mismo segundo, el redondeo de la meta te dejaba un puesto antes
  [...G.rivals].sort((a,b)=>a.time-b.time).slice(Math.max(0,pos-1)).forEach(r=>{r.time+=4;});
  G.time=devTiempoPara(pos,G.rivals.map(r=>r.time));G.seg=segs.length-1;
  finishRace();
}
// El tiempo que te deja en ese puesto entre los demás
function devTiempoPara(pos,tiempos){
  const t=tiempos.filter(Number.isFinite).sort((a,b)=>a-b),n=t.length;
  pos=Math.max(1,Math.min(pos,n+1));
  if(pos===1)return Math.max(1,t[0]-60);
  if(pos===n+1)return t[n-1]+60;
  return Math.max(1,(t[pos-2]+t[pos-1])/2);
}
function devUltraAcaba(pos){
  const c=ultraCarrera();if(!c||c.fin)throw new Error('No hay carrera en curso');
  const race=G.selectedRaces[0];let p=0;c.evento=null;
  while(!c.fin&&p++<200){
    // Con el cuerpo entero y con margen sobre la barrera, para que solo decida el puesto
    Object.assign(G.runner,{energy:90,hydration:90,legs:90});c.lucidez=90;c.sueno=false;c.pies=0;c.enBolsa=false;c.paradaUsada=[];
    const b=race.bloques[c.bloque],tope=(b.barrera?b.barrera.hora:c.cierre)*3600;if(Number.isFinite(tope))G.time=Math.min(G.time,Math.round(tope*0.6));
    ultraCorrerBloque('steady');
  }
  if(!c.fin)throw new Error('La carrera no ha llegado a la meta');
  if(c.fin.kind==='finisher'&&c.fin.pos!=null){
    const t=c.rivales.filter(x=>!x.out).map(x=>x.time);
    if(t.length){G.time=Math.min(devTiempoPara(pos,t),c.cierre*3600-60);c.fin.pos=t.filter(x=>x<G.time).length+1;c.fin.why='Meta en '+ultraDur(G.time)+'.';}
  }
  G.screen='utFin';
}
function devBackyardAcaba(gana){
  const b=G.by;if(!b||b.result)throw new Error('No hay tirada en curso');
  b.evento=null;
  if(!gana){byNoSalgo();if(!b.result)byTerminar();G.screen='byEnd';return;}
  let p=0;
  while(b.phase!=='end'&&p++<600){
    Object.assign(b,{piernas:95,energia:95,lucidez:95,animo:80,pies:0});
    if(p>12)b.rivals.forEach(r=>{if(!r.out&&Math.random()<0.4){r.cap=0;r.terq=0;r.animo=0;}});
    devPasoBackyard();
  }
  G.screen='byEnd';
}
function devPasoBackyard(){const b=G.by;if(b.phase==='bell')bySalir(b.esfuerzo||'medio');else if(b.phase==='loop')byEntrarCorral();else if(b.phase==='corral')byALaLineaLogica();else if(b.phase!=='end')byTerminar();}

const devEnCarrera=()=>!!((G.rivals||[]).length&&(G.selectedRaces||[])[G.currentRaceIdx]&&['segment','aid','midRaceEvent'].includes(G.screen));
function devFinCarrera(){return DEV_POL.fin==='ganar'?1:DEV_POL.fin==='perder'?99:DEV_POL.fin==='podio'?2+Math.floor(Math.random()*2):null;}

// Lo que haría una persona en cada pantalla. Si no está aquí, devPulsa()
const DEV_PASO={
  // ── Clásico
  intro:()=>{devNombre();if(G.gameMode==='canicross')doStartCanicross();else doStart();},
  workSetup:()=>{G.activeTab='game';if(!G.forcedFullTime)jornadaTodoElAnio(1);G.screen='seasonStart';},
  seasonStart:()=>{if(!G.selectedRaces.length)devCalendario();if(!G.yearObjective)selectYearObjective('wins3');G.screen='calendar';},
  calendar:()=>{if(!G.selectedRaces.length)devCalendario();G.screen='sponsors';},
  sponsors:()=>{(G.sponsorPenalties||[]).slice().forEach(p=>negotiatePenalty(p.id));confirmSponsors();if(G.screen==='sponsors')G.screen='training';},
  training:()=>{for(const q of [1,2,3,4])if(!trainingQuarterLocked(q))selectTraining(q,['volumen','velocidad','tecnico','recuperacion'][q-1]);doStartRaces();},
  clubSetup:()=>{G.screen='seasonStart';},circuits:()=>{G.screen='seasonStart';},midSeasonCalendar:()=>{G.screen='betweenManage';},
  preRacePrep:()=>goPreRace(),
  manana:()=>{const e=G.manana;if(!e){G.screen=G.canicrossMode?'canicrossPreRace':'preRace';return;}eligeManana(e.choices.findIndex(c=>!c.cost));},
  betweenManage:()=>{if(G.bodyLoad>50)doRecovery('rest');afterRace();},
  betweenRace:()=>{const e=G.pendingEvent;if(e)handleEv(e.id,0);else afterRace();},
  segment:()=>{const p=devFinCarrera();if(p)devAcabaEn(p);else doPace(devRitmo());},
  aid:()=>{G.aidSelected=['agua'];if(G.runner.energy<70||G.runner.legs<70)G.aidSelected.push('solido');confirmAid();},
  midRaceEvent:()=>{const e=G.midRaceEvent;if(!e){G.screen='segment';return;}clearExpressTimer();resolveMidRaceEvent(e.id,devAzar(e.choices).id);},
  raceResult:()=>{const k=G._raceResult?.kind;if(k==='final')postRaceContinue();else if(k==='baja')skipInjuredRace();else afterRace();},
  seasonBalance:()=>{(G.monthlyEvents||[]).forEach((e,i)=>{if(!e.resolved)resolveMonthlyEvent(i,0);});doNextYear(seasonYearNet());},
  // ── Exprés
  expresSeasonStart:()=>{G.screen='expresCalendar';},
  expresCalendar:()=>{for(const r of RACES_DB){if(G.selectedRaces.length>=2)break;if(canAccessRace(r)&&r.cost<=G.money)toggleExpresRace(r.id);}G.screen='expresSponsors';},
  // ── Entrenador
  coachSelect:()=>{const a=(G.coachPool||[])[0];if(a)doCoachSelect(a.id);else devPulsa();},
  coachStyleSelect:()=>{G._pendingTrainerStyle=G._pendingTrainerStyle||'cientifico';doConfirmTrainerStyle();},
  coachHub:()=>{switchCoachSlot(G.coachActiveIdx||0);G.screen='coachHome';},
  coachHome:()=>{
    if(!G.coachAthlete){G.screen='coachSelect';return;}
    if(G.coachPendingEvent){G.screen='coachEvent';return;}
    if(!G.coachSelectedRaces?.length){G.screen='coachCalendar';return;}
    if(G.coachRaceIdx>=G.coachSelectedRaces.length){doCoachVerBalance();return;}
    if(G.coachInjury&&G.coachInjury.racesLeft>0){doCoachSaltarCarrera();return;}
    if(!coachYaEntreno()){G.screen='coachTraining';return;}
    doCoachStartRace();
  },
  coachCalendar:()=>{if(!G.coachSelectedRaces?.length){for(const r of shuffle(coachCarrerasDisponibles())){if(G.coachSelectedRaces.length>=4)break;doCoachToggleRace(r.id);}}doCoachConfirmCalendar();},
  coachTraining:()=>doCoachTraining(G.coachBodyLoad>50?'recuperacion':coachBloqueRecomendado(G.coachSelectedRaces[G.coachRaceIdx])),
  coachEvent:()=>doCoachEventChoice(0),
  coachPreRace:()=>doCoachLaunchRace(),coachManana:()=>eligeCoachManana(Math.max(0,coachSalidaDe().choices.findIndex(c=>coachSalidaPuede(c)&&!c.casa))),
  coachRace:()=>{const p=devFinCarrera();if(p){devAcabaEn(p);return;}G.coachRaceEventPending=null;if(coachCarreraAcabada(G.coachRaceData))doCoachRaceFinish();else doCoachSkipRace();},
  coachSponsors:()=>{G.screen='coachHome';},
  coachSeasonEnd:()=>doCoachNextSeason(true),
  // ── Club
  clubCreate:()=>{G._clubNameDraft=G._clubNameDraft||'Club de Pruebas';devPulsa();},
  clubEvent:()=>devClubDecide(),
  clubHub:()=>{const d=G.clubModeData;if(d.pendingEvent){devClubDecide();return;}G.screen='clubCalendar';},
  clubPlantilla:()=>{G.screen='clubHub';},clubStaff:()=>{G.screen='clubHub';},clubSponsors:()=>{G.screen='clubHub';},clubRivals:()=>{G.screen='clubHub';},clubMonthly:()=>{G.screen='clubHub';},
  clubCalendar:()=>{
    const d=G.clubModeData;if(d.pendingEvent)devClubDecide();
    if(!Object.values(d.calAssignments||{}).some(x=>x&&x.length)){
      const n={};CLUB_RACES.filter(r=>clubAbierta(r,d)).forEach(r=>{[...d.plantilla].sort((a,b)=>(n[a.id]||0)-(n[b.id]||0)).slice(0,3).forEach(x=>{if((n[x.id]||0)>=clubAguante(d))return;doClubToggleAssign(r.id,x.id);n[x.id]=(n[x.id]||0)+1;});});
    }
    doClubSimulateSeason();
  },
  clubParada:()=>{const p=G.clubModeData.curso?.parada?.tipo;if(p==='suceso')doClubSuceso(montaClub(G.clubModeData).choices.find(c=>!c.no).i);else if(p==='grande')doClubTactica(Object.keys(CLUB_TACTICAS)[0]);else doClubSigueTemporada();},
  clubSimulate:()=>doClubSimSigue(true),
  clubSeasonEnd:()=>doClubNextSeason(),
  clubDespedida:()=>doClubSigue(),
  clubFinal:()=>{if(G.clubModeData?.finOferta)doClubTrasElite(false);else throw new Error('El club ha llegado a su final');},
  // ── Canicross
  canicrossCreateDog:()=>{G._cnDogBreed=G._cnDogBreed||'mestizo';G._cnAdoptionOrigin=G._cnAdoptionOrigin||'rescate';const i=document.getElementById('dogname');if(i&&!i.value)i.value='Txuri';doCreateDog();},
  canicrossPreseason:()=>{if(!G.cnPreseasonDone?.length)for(const a of ['salida','vet'])cnDoPreseasonAct(a);G.screen='canicrossCalendarSetup';},
  canicrossCalendarSetup:()=>{
    if(!G.cnSelectedRaces?.length){const lv=cnTeamLevel(),t=lv>74?4:lv>62?3:lv>50?2:1;for(const m of CN_MONTHS){const op=CANICROSS_RACES.filter(r=>r.month===m).sort((a,b)=>b.tier-a.tier);const r=op.find(x=>x.tier<=t)||op[op.length-1];if(r)cnToggleRace(r.id);}}
    cnConfirmCalendar();
  },
  canicrossTrainingSetup:()=>{devHorasCn();G.screen='canicrossHub';},
  canicrossHub:()=>{
    G.activeTab='game';
    if(!cnActiveDog()||cnActiveDog().retired){cnNewDogAfterRetirement();return;}
    if(cnSeasonOver()){G.screen='canicrossSeasonBalance';return;}
    if(!G.cnSelectedRaces?.length&&!G.cnEmpezada){G.screen='canicrossCalendarSetup';return;}
    const i=G.cnSelectedRaces.findIndex(r=>r.month===cnMonth());
    if(i>=0&&!cnDoneIds().includes(G.cnSelectedRaces[i].id)&&!cnCancelled(G.cnSelectedRaces[i].id)&&cnCanRace()){cnStartRace(i);if(G.screen!=='canicrossHub')return;}
    devHorasCn();cnAdvanceWeek();
  },
  canicrossRaceMorning:()=>cnMorningChoice(G.cnRaceState?.morning?.type==='condicion'?'cuidado':'volver'),
  canicrossPreRace:()=>cnGoToRace(),
  canicrossSegment:()=>{
    const rs=G.cnRaceState,p=devFinCarrera();if(p){devAcabaEn(p);return;}
    if(rs.pendingEvent){cnMakeDecision(Math.max(0,rs.pendingEvent.options.findIndex(x=>!x.injuryRisk&&!x.retire)));return;}
    cnDecide(rs.behaviour?rs.behaviour.wants:'mantener','');
  },
  canicrossQuiebra:()=>cnBrokeChoice('minima'),
  canicrossSeasonBalance:()=>cnEndSeason(),
  canicrossDisplasia:()=>{cnResolveDislasia('treat');if(G.screen==='canicrossDisplasia')cnResolveDislasia('retire');},
  canicrossDogRetirement:()=>cnNewDogAfterRetirement(),
  // ── La Protectora
  proteHub:()=>{const p=G.prote;p.puerta.slice().forEach(d=>{if(prAcogidos().length<prPlazas())prAceptar(d.id);});prAcogidos().forEach(d=>{if(!d.programa)d.programa='basico';});G.activeTab='game';prCerrarMes();},
  proteMes:()=>prSeguir(),
  proteFicha:()=>{G._prFicha=null;G.screen='proteHub';},
  proteEvento:()=>{prEventoElegir(0);if(G.prote.evento)prEventoElegir(1);},
  proteCrisis:()=>{for(const o of ['campania','federacion','pausa'])if(G.prote.rojo>0)prCrisis(o);},
  proteAdios:()=>{G._prFicha=null;G.screen='proteHub';},
  // ── Ultratrail
  utNueva:()=>{utNueva({nombre:G.runner.name||'Prueba',perfil:'veterano',edad:30});G._utNueva=null;G.screen='utHub';},
  utHub:()=>{if(!utObjetivoSiguiente()&&G.ut.semana<30&&!G.ut.planes.length){try{devUtApunta();}catch(e){/* este año no hay a qué apuntarse */}}utBoton();},
  utFase:()=>{const f=G._utFase;if(!f.plan)f.plan=(UT_PLANES[f.fase].find(p=>!p.coste)||UT_PLANES[f.fase][0]).id;utConfirmarFase();},
  utTirada:()=>devPulsa(),utRecup:()=>devPulsa(),
  utObjetivos:()=>{G.screen='utHub';},utPiedras:()=>{G.screen='utHub';},utMaterial:()=>{G.screen='utHub';},utFinanzas:()=>{G.screen='utHub';},utReco:()=>{G.screen='utObjetivos';},
  utPre:()=>utSalir(),
  utBloque:()=>{const c=ultraCarrera(),r=G.runner,p=devFinCarrera();if(p){devAcabaEn(p);return;}ultraParar('beber');if(r.energy<78)ultraParar('comer');if(c.sueno||c.lucidez<25)ultraParar('dormir');devRitmoUltra();},
  utEvento:()=>utElige(devLibre(montaUltra(ultraCarrera().evento.id))),byEvento:()=>byElige(devLibre(montaBy(G.by.evento))),utEntre:()=>utEntreElige(devLibre(montaUt(G.ut.evento.id))),
  utBolsa:()=>{const c=ultraCarrera();if(ultraBateriaEnBolsa(c))ultraParar('bateria');if(G.runner.energy<78)ultraParar('comer');utSalirBolsa();},
  utFin:()=>{if(G.ut)utVolverDeCarrera();else throw new Error('La ultra ha terminado');},
  utTemporada:()=>{if(G.ut.final&&!G.ut.final.hecho)G.screen='utEpilogo';else utSiguienteTemporada();},
  // ── Backyard
  byMenu:()=>{byBorrarTirada();G.screen='byPre';},
  byPre:()=>byEmpezar(),
  // ── Carrera de Vida
  lifeAthleteOffer:()=>acceptLifeAthlete(),
  overlapHub:()=>goToRunnerFromOverlap(),
  lifeRetirement:()=>confirmLifeCoachTransition(),
  clubOffer:()=>rejectClubOffer(),
  achievements:()=>{G.screen=G._achPrev||'modeSelect';},glosario:()=>{G.screen=G._glosPrev||'modeSelect';},
};
function devRitmoUltra(){const r=ultraCorrerBloque('steady'),c=ultraCarrera();if(r==='fin'||c.fin)G.screen='utFin';else if(c.enBolsa)G.screen='utBolsa';}
function devClubDecide(){const d=G.clubModeData,e=d.pendingEvent;if(!e){G.screen='clubHub';return;}doClubEvent(Math.max(0,e.options.findIndex(o=>!clubSinFondos(d,o.cost))));}
function devHorasCn(){
  if(cnHoursUsed()>0)return;
  const d=cnActiveDog();G.cnHoursPlan=d.injury?{solo:0,perro:0,juntos:8,descanso:32}:{solo:8,perro:8,juntos:8,descanso:16};
  if(!G.cnHoursCmd)G.cnHoursCmd='water';
}

// La primera opción de un suceso que se puede coger
const devLibre=m=>(m.choices.find(c=>!c.no&&!c.cost)||m.choices[0]).i;
// Una pantalla de la que no se sale: la partida ha terminado
const DEV_FINALES=['careerEnd','clubDissolved','proteFin','utFinal','byEnd','retirement'];
function devPaso(){
  const s=G.screen,f=DEV_PASO[s];
  if(f)f();else if(!devPulsa())throw new Error('No sé seguir desde «'+devPantallaTxt(s)+'»');
  render();
}
// Da pasos hasta que se cumpla. Lanza si se atasca, si la partida termina antes o si no llega
function devAvanza(hasta,{max=900,fin='normal',que='llegar'}={}){
  const antes=DEV_POL.fin;DEV_POL.fin=fin;
  let igual=0,firma='';
  try{
    return devCallado(()=>{
      render();
      for(let n=0;n<max;n++){
        if(hasta())return n;
        if(DEV_FINALES.includes(G.screen))throw new Error('La partida ha terminado antes de '+que+' (en «'+devPantallaTxt(G.screen)+'»)');
        devPaso();
        const f=[G.screen,G.seg,G.currentRaceIdx,G.year,G.coachRaceIdx,G.coachSeason,G.cnMonthIdx,G.cnRaceState?.currentSeg,G.clubModeData?.temporada,G.clubModeData?.curso?.paso,G._clubSimIdx,G.ut?.semana,G.prote?.mes,G.by?.phase,G.by?.vuelta,G.time].join('|');
        if(f===firma){if(++igual>6)throw new Error('Me he atascado en «'+devPantallaTxt(G.screen)+'» intentando '+que);}else{igual=0;firma=f;}
      }
      throw new Error('No he conseguido '+que);
    });
  }finally{DEV_POL.fin=antes;}
}
// Adelantar temporadas, jugándolas
function devPasaTemporadas(n,fin='normal'){
  const a0=devAnio(),m=devModo();
  if(m==='ultra'||m==='backyard')throw new Error('Aquí no hay temporadas: es una carrera suelta');
  const principio={clasico:['workSetup','overlapHub'],expres:['expresSeasonStart'],coach:['coachHome'],club:['clubHub'],canicross:['canicrossPreseason','canicrossHub'],protectora:['proteHub'],ultratrail:['utHub']}[m];
  devAvanza(()=>devAnio()>=a0+n&&(principio.includes(G.screen)||devModo()!==m),{max:260*n+200,fin,que:'pasar '+n+(n===1?' temporada':' temporadas')});
}

// ══ §3 LAS ESCENAS ═════════════════════════════════════════════════
// Una partida nueva de cada modo, por su puerta de verdad
function devNueva(modo,o={}){
  devParaRelojes();DEVC.nueva=true;
  for(const k in G)delete G[k];
  Object.assign(G,freshState());G._saveSlot=0;G.activeTab='game';
  G.runner.name=o.nombre||'Prueba';G.runner.age=o.edad||27;G.runner.specialty=o.especialidad||'todoterreno';
  G.gameMode=modo;
  if(modo==='expres'||['facil','medio','dificil','hardcore'].includes(modo))doStart();
  else if(modo==='coach'){G.screen='coachSelect';G.coachPool=shuffle([...COACH_ATHLETE_POOL]).slice(0,3);}
  else if(modo==='club'){G.clubModeData=initClubModeData('Club de Pruebas','mixto','montanero','equilibrado');clubAbreTemporada(G.clubModeData);G.screen='clubHub';}
  else if(modo==='canicross'){G.canicrossMode=true;doStartCanicross();}
  else if(modo==='ultratrail'){utNueva({nombre:G.runner.name,perfil:'veterano',edad:o.edad||30});G.screen='utHub';}
  else if(modo==='ultra'){G.ut=null;G._utPre=null;G.screen='utPre';}
  else if(modo==='backyard'){G.by=null;byBorrarTirada();G.screen='byPre';}
  G.carreraVida=!!o.vida;
}
// Lo de siempre para montar una escena
const devHasta=(s,o)=>devAvanza(()=>G.screen===s,{que:'llegar a «'+devPantallaTxt(s)+'»',...o});
const devClasicoEn=(s,o={})=>{devNueva(o.modo||'medio',{vida:true,...o});if(o.anio){G.year=o.anio;}if(o.antes)o.antes();if(s)devHasta(s);};
function devCarreraCon(id,o={}){   // Clásico con una carrera concreta en el calendario, en la preparación
  devNueva(o.modo||'medio',{vida:o.modo!=='expres'});
  const r=typeof id==='function'?RACES_DB.find(id):RACES_DB.find(x=>x.id===id);
  G.money=5000;G.ranking=o.ranking||G.ranking;G.year=o.anio||1;
  G.selectedRaces=[{...r}];if(o.antes)o.antes();
}
const devEnRitmo=(n=2)=>devAvanza(()=>G.screen==='segment'&&G.seg>=n,{que:'entrar en carrera'});
function devLesiona(tipo){
  const m=devModo();devConQuien();if(m==='ultra'&&tipo&&!ultraCarrera())devACarrera();
  if(m==='coach'){
    if(!tipo){G.coachInjury=null;return;}
    const x=COACH_INJURY_TYPES.find(i=>i.id===tipo)||COACH_INJURY_TYPES[0];applyCoachInjury(x);return;
  }
  if(m==='canicross'){
    const d=cnActiveDog();
    if(!tipo){cnCurada(d);d.condition=null;return;}
    d.injury=tipo;d.injuryRaces=(CN_LESIONES[tipo]||{}).meses||1;d.injuryMes=Number(G.cnMonthIdx)||0;d.injuryT=G.cnSeason||1;d.health=Math.max(0,cnSalud(d)-20);return;
  }
  if(m==='club'){
    const r=G.clubModeData.plantilla[0];
    if(!tipo){G.clubModeData.plantilla.forEach(x=>{x.injury=null;x.racesInjured=0;});return;}
    devArm('clubDnf',r.id);return;
  }
  if(m==='ultratrail'||m==='ultra'){
    if(ultraCarrera()&&!ultraCarrera().fin&&tipo){const c=ultraCarrera();c.fin={kind:'dnf',motivo:'lesion',km:c.bloque?G.selectedRaces[0].bloques[c.bloque-1].km[1]:0,why:'Un mal apoyo. Hasta aquí.'};G.screen='utFin';return;}
    const u=G.ut;if(!u)throw new Error('No hay partida');
    if(!tipo){u.recuperaHasta=u.semana;return;}
    u.recuperaHasta=Math.max(u.recuperaHasta,u.semana+6);utSecuela();return;
  }
  devSetInjury(tipo||null);
}
// Canicross: con el perro que toca y en el mes que toca
const devCn=(s,antes)=>{devNueva('canicross');devHasta('canicrossPreseason');if(antes)antes();if(s)devHasta(s);};
function devCnManana(cond){
  devCn('canicrossHub');devAvanza(()=>G.screen==='canicrossHub'&&G.cnSelectedRaces.some(r=>r.month===cnMonth()),{que:'llegar a un mes con carrera'});
  // El tiempo de ese día sale al azar: se repite hasta que la mañana sea la que se pide
  const f=devFoto();
  for(let i=0;i<60;i++){
    devPonFoto(f);const d=cnActiveDog();
    if(cond){const c=CN_CONDITIONS.find(x=>x.id===cond);d.condition={id:c.id,daysLeft:20,severity:1};d.bond=90;}else d.condition=null;
    devCallado(()=>cnStartRace(G.cnSelectedRaces.findIndex(r=>r.month===cnMonth())));
    if(G.screen==='canicrossRaceMorning'&&(!cond||G.cnRaceState?.morning?.type==='condicion'))return;
    if(!cond&&G.screen==='canicrossPreRace')return;
  }
  throw new Error('No ha salido esa mañana');
}
function devPrNueva(meses=0,seguidores=6000){
  devNueva('canicross',{edad:47});G.followers=seguidores;G.cnMoney=900;G.cnSeason=9;
  const a=cnAddDog(cnInitDog('Txuri','husky'));Object.assign(a,{retired:true,status:'casa',destiny:'casa',retiredSeason:8,birthSeason:1});
  ['orejas_atras','pre_lame_pata','tira_sin_mirar','busca_mirada'].forEach(id=>{for(let i=0;i<4;i++)cnNoteSeen({id,temp:6,terrain:'climb'});});
  devCallado(()=>prAbrir());
  if(meses)devAvanza(()=>G.screen==='proteHub'&&(G.prote.anio*12+G.prote.mes)>=(16+meses),{que:'pasar '+meses+' meses'});
}
function devUtApunta(filtro=d=>!d.major){
  const u=G.ut;u.dinero=Math.max(u.dinero,3000);u.calendario.forEach(c=>{c.cancelada=false;});
  const c=u.calendario.find(x=>{const d=utDef(x.id);return d&&filtro(d)&&x.semana>u.semana+12&&!utNoPuedeInscribirse(x.id);});
  if(!c)throw new Error('No hay carrera a la que apuntarse');
  utInscribirse(c.id);
}
const devUt=(s,antes)=>{devNueva('ultratrail');devUtApunta();G.ut.material={...G.ut.material,frontal:true,bastones:true,chaqueta:true};if(antes)antes();if(s)devHasta(s);};
function devUtNoche(){devNueva('ultratrail');devUtApunta(d=>d.noches===1);G.ut.material={...G.ut.material,frontal:true,bastones:true,chaqueta:true};devHasta('utBloque');}
function devUtEpilogo(antes){devNueva('ultratrail',{edad:48});const u=G.ut;u.temporada=12;u.dinero=4000;if(antes)antes(u);G.screen='utEpilogo';}
const devUtConoce=u=>{for(const r of ULTRA_RACES.slice(0,4))utSectores(r).forEach(s=>utSubirReco(r.id,s,2));u.visitas.push({tipo:'voluntario',id:ULTRA_RACES[0].id,t:2},{tipo:'voluntario',id:ULTRA_RACES[1].id,t:3});};
const devClub=(antes,s)=>{devNueva('club');if(antes)antes(G.clubModeData);if(s)devHasta(s);};
const devCoach=(s,antes)=>{devNueva('coach');devAvanza(()=>G.screen==='coachHome'&&G.coachAthlete,{que:'elegir atleta'});if(antes)antes();if(s)devHasta(s);};
function devVidaCoach(){
  devNueva('medio',{vida:true,edad:41});G.year=14;G.followers=8000;G.ranking=40;
  devForceAthleteOffer();acceptLifeAthlete();
}

// {m: modo, va: pantalla prometida, txt, sub, monta, tab: pestaña}. El orden es el de la lista del panel
const DEV_ESCENAS=[
  // ── Clásico
  {id:'cl_intro',m:'clasico',va:'intro',txt:'Crear corredor',monta:()=>{devNueva('medio',{vida:true});G.runner.name='';G.screen='intro';}},
  {id:'cl_jornada',m:'clasico',va:'workSetup',txt:'La jornada laboral',sub:'Primer año, sin nada decidido',monta:()=>devClasicoEn('workSetup')},
  {id:'cl_hardcore',m:'clasico',va:'workSetup',txt:'La jornada, en Hardcore',monta:()=>devClasicoEn('workSetup',{modo:'hardcore'})},
  {id:'cl_temporada',m:'clasico',va:'seasonStart',txt:'Empezar la temporada',monta:()=>devClasicoEn('seasonStart')},
  {id:'cl_calendario',m:'clasico',va:'calendar',txt:'Elegir carreras',monta:()=>{devClasicoEn('seasonStart');G.selectedRaces=[];G.screen='calendar';}},
  {id:'cl_ligas',m:'clasico',va:'circuits',txt:'Circuitos y ligas',monta:()=>{devClasicoEn('seasonStart');G.screen='circuits';}},
  {id:'cl_club',m:'clasico',va:'clubSetup',txt:'Unirte a un club',sub:'Tercer año, con ranking',monta:()=>{devClasicoEn('seasonStart',{anio:3});G.ranking=90;G.screen='clubSetup';}},
  {id:'cl_marcas',m:'clasico',va:'sponsors',txt:'Patrocinadores',monta:()=>devClasicoEn('sponsors')},
  {id:'cl_marcas_grandes',m:'clasico',va:'sponsors',txt:'Patrocinadores, con fama',sub:'Año 6, puesto 20 y 30.000 seguidores',monta:()=>devClasicoEn('sponsors',{antes:()=>{G.year=6;G.ranking=20;G.followers=30000;G.money=9000;}})},
  {id:'cl_entreno',m:'clasico',va:'training',txt:'Planificar el entreno',monta:()=>devClasicoEn('training')},
  {id:'cl_prep',m:'clasico',va:'preRacePrep',txt:'Preparar la carrera',sub:'Cena, geles y calentamiento',monta:()=>devClasicoEn('preRacePrep')},
  {id:'cl_prep_larga',m:'clasico',va:'preRacePrep',txt:'Preparar una larga, con bolsa de vida',sub:'De más de 40 km',monta:()=>{devCarreraCon(r=>r.km>=42&&!r.zegamaSpecial);G.screen='preRacePrep';}},
  {id:'cl_manana',m:'clasico',va:'manana',txt:'La mañana de la carrera',sub:'Los calcetines, en casa',monta:()=>{devClasicoEn('preRacePrep');devSacaManana('s_calcetines');}},
  {id:'cl_previa',m:'clasico',va:'preRace',txt:'La previa',monta:()=>devClasicoEn('preRace')},
  {id:'cl_previa_tocado',m:'clasico',va:'preRace',txt:'La previa, con tendinitis',sub:'Se puede correr, y se nota',monta:()=>{devClasicoEn('preRacePrep');devSetInjury('tendinitis');devHasta('preRace');}},
  {id:'cl_salida',m:'clasico',va:'startStrategy',txt:'La estrategia de salida',monta:()=>devClasicoEn('startStrategy')},
  {id:'cl_carrera',m:'clasico',va:'segment',txt:'En carrera',sub:'Tercer tramo',monta:()=>{devClasicoEn('preRacePrep');devEnRitmo();}},
  {id:'cl_carrera_reserva',m:'clasico',va:'segment',txt:'En carrera, vacío',sub:'Energía, agua y piernas en reserva',monta:()=>{devClasicoEn('preRacePrep');devEnRitmo();Object.assign(G.runner,{energy:14,hydration:16,legs:12});}},
  {id:'cl_nevada',m:'clasico',va:'segment',txt:'En carrera, nevando',sub:'En invierno',monta:()=>{devCarreraCon(r=>[12,1,2].includes(r.month)&&!r.zegamaSpecial);G.screen='preRacePrep';devHasta('preRace');devClima('nevada');devEnRitmo(1);}},
  {id:'cl_larga',m:'clasico',va:'workSetup',txt:'Una partida larga',sub:'Ocho años corridos: tarda unos segundos',monta:()=>{devNueva('medio',{vida:true});devPasaTemporadas(8);}},
  {id:'cl_avitu',m:'clasico',va:'aid',txt:'Un avituallamiento',monta:()=>devClasicoEn('aid')},
  {id:'cl_evento',m:'clasico',va:'midRaceEvent',txt:'Un evento en carrera',sub:'La tormenta',monta:()=>{devCarreraCon(r=>r.km>=35&&!r.zegamaSpecial);G.screen='preRacePrep';devEnRitmo(1);devLaunchMid('storm');}},
  {id:'cl_gana',m:'clasico',va:'raceResult',txt:'Resultado: ganas',monta:()=>{devClasicoEn('preRacePrep');devEnRitmo(1);devAcabaEn(1);}},
  {id:'cl_ultimo',m:'clasico',va:'raceResult',txt:'Resultado: último',monta:()=>{devClasicoEn('preRacePrep');devEnRitmo(1);devAcabaEn(99);}},
  {id:'cl_dnf',m:'clasico',va:'raceResult',txt:'Resultado: abandonas',monta:()=>{devClasicoEn('preRacePrep');devEnRitmo(1);devCallado(()=>doAbandonConfirmed());}},
  {id:'cl_entre',m:'clasico',va:'betweenManage',txt:'Entre carreras',sub:'Recuperar y seguir',monta:()=>devClasicoEn('betweenManage')},
  {id:'cl_entre_evento',m:'clasico',va:'betweenRace',txt:'Un evento entre carreras',monta:()=>{devClasicoEn('betweenManage');G.pendingEvent=montaEntre('e_comida');G.screen='betweenRace';}},
  {id:'cl_baja',m:'clasico',va:'raceResult',txt:'De baja: te pierdes la carrera',sub:'Rotura de fibras a mitad de temporada',monta:()=>{devClasicoEn('betweenManage');devSetInjury('rotura');}},
  {id:'cl_cal_medio',m:'clasico',va:'midSeasonCalendar',txt:'Cambiar el calendario a mitad de año',monta:()=>{devClasicoEn('betweenManage');G.screen='midSeasonCalendar';}},
  {id:'cl_balance',m:'clasico',va:'seasonBalance',txt:'El balance del año',monta:()=>devClasicoEn('seasonBalance')},
  {id:'cl_balance_rojo',m:'clasico',va:'seasonBalance',txt:'El balance, con deudas',monta:()=>{devClasicoEn('seasonBalance');G.money=0;G.debt=Math.round(modeCfg().bankruptcy.soft*0.6);}},
  {id:'cl_corredor',m:'clasico',va:'seasonStart',tab:'runner',txt:'Pestaña Corredor',sub:'Con un año corrido',monta:()=>{devNueva('medio',{vida:true});devPasaTemporadas(1);devHasta('seasonStart');G.activeTab='runner';}},
  {id:'cl_finanzas',m:'clasico',va:'seasonStart',tab:'finances',txt:'Pestaña Finanzas',sub:'Con un año corrido',monta:()=>{devNueva('medio',{vida:true});devPasaTemporadas(1);devHasta('seasonStart');G.activeTab='finances';}},
  {id:'cl_fama',m:'clasico',va:'seasonStart',tab:'fame',txt:'Pestaña Seguidores',sub:'Con 3.000',monta:()=>{devClasicoEn('seasonStart');G.followers=3000;G.activeTab='fame';}},
  {id:'cl_tab_cal',m:'clasico',va:'betweenManage',tab:'calendar',txt:'Pestaña Calendario',monta:()=>{devClasicoEn('betweenManage');G.activeTab='calendar';}},
  {id:'cl_crisis',m:'clasico',va:'debtCrisis',txt:'La crisis de deuda',sub:'Te obligan a la jornada completa',monta:()=>{devClasicoEn('seasonBalance',{modo:'dificil'});G.money=0;G.debt=Math.round(modeCfg().bankruptcy.soft*1.6);G.forcedFullTime=false;devHasta('debtCrisis');}},
  {id:'cl_quiebra',m:'clasico',va:'careerEnd',txt:'La quiebra',sub:'El final de la carrera, en Difícil',monta:()=>{devClasicoEn('seasonBalance',{modo:'dificil'});G.money=0;G.forcedFullTime=true;G.debt=modeCfg().bankruptcy.hard*2;devHasta('careerEnd');}},
  {id:'cl_retiro',m:'clasico',va:'retirement',txt:'Retirarte',sub:'Sin Carrera de Vida, tras tres años',monta:()=>{devNueva('medio');devPasaTemporadas(3);G.carreraVida=false;devCallado(()=>doRetire());}},
  // ── Exprés
  {id:'xp_inicio',m:'expres',va:'expresSeasonStart',txt:'Empezar la temporada',monta:()=>devNueva('expres')},
  {id:'xp_cal',m:'expres',va:'expresCalendar',txt:'Elegir carreras',monta:()=>{devNueva('expres');G.screen='expresCalendar';}},
  {id:'xp_marcas',m:'expres',va:'expresSponsors',txt:'Patrocinadores',monta:()=>{devNueva('expres');devHasta('expresSponsors');}},
  {id:'xp_prep',m:'expres',va:'expresPrep',txt:'Entrenar, descansar o el foco',monta:()=>{devNueva('expres');devHasta('expresPrep');}},
  {id:'xp_previa',m:'expres',va:'expresPreRacePrep',txt:'Preparar la carrera',monta:()=>{devNueva('expres');devHasta('expresPreRacePrep');}},
  {id:'xp_carrera',m:'expres',va:'segment',txt:'En carrera',monta:()=>{devNueva('expres');devEnRitmo(1);}},
  {id:'xp_reloj',m:'expres',va:'midRaceEvent',txt:'Un evento con reloj',sub:'Siete segundos para contestar',monta:()=>{devNueva('expres');devEnRitmo(1);devLaunchMid(EXPRESS_TIMED_EVENTS[0].id);}},
  {id:'xp_gana',m:'expres',va:'raceResult',txt:'Resultado: ganas',monta:()=>{devNueva('expres');devEnRitmo(1);devAcabaEn(1);}},
  {id:'xp_balance',m:'expres',va:'expresSeasonBalance',txt:'El balance del año',monta:()=>{devNueva('expres');devHasta('expresSeasonBalance');}},
  {id:'xp_final',m:'expres',va:'retirement',txt:'El final de la partida',sub:'Tras tu última temporada',monta:()=>{devNueva('expres');devHasta('retirement');}},
  // ── Entrenador
  {id:'co_elegir',m:'coach',va:'coachSelect',txt:'Elegir atleta',monta:()=>devNueva('coach')},
  {id:'co_estilo',m:'coach',va:'coachStyleSelect',txt:'Tu estilo de entrenador',monta:()=>{devNueva('coach');devHasta('coachStyleSelect');}},
  {id:'co_casa',m:'coach',va:'coachHome',txt:'La pantalla de tu atleta',monta:()=>devCoach()},
  {id:'co_cal',m:'coach',va:'coachCalendar',txt:'Elegir sus carreras',monta:()=>{devCoach();G.screen='coachCalendar';}},
  {id:'co_marcas',m:'coach',va:'coachSponsors',txt:'Sus patrocinadores',monta:()=>{devCoach();G.screen='coachSponsors';}},
  {id:'co_entreno',m:'coach',va:'coachTraining',txt:'Entrenarle',monta:()=>devCoach('coachTraining')},
  {id:'co_reaccion',m:'coach',va:'coachTrainingReaction',txt:'Cómo se toma el entreno',monta:()=>devCoach('coachTrainingReaction')},
  {id:'co_previa',m:'coach',va:'coachPreRace',txt:'La previa de su carrera',monta:()=>devCoach('coachPreRace')},
  {id:'co_carrera',m:'coach',va:'coachRace',txt:'Su carrera, en marcha',sub:'La animación corre sola',monta:()=>devCoach('coachRace')},
  {id:'co_gana',m:'coach',va:'coachPostRace',txt:'Resultado: gana',monta:()=>{devCoach('coachRace');devAcabaEn(1);}},
  {id:'co_pierde',m:'coach',va:'coachPostRace',txt:'Resultado: último',monta:()=>{devCoach('coachRace');devAcabaEn(99);}},
  {id:'co_evento',m:'coach',va:'coachEvent',txt:'Un evento entre carreras',monta:()=>{devCoach('coachPostRace');G.coachPendingEvent=COACH_BETWEEN_EVENTS[0];G.screen='coachEvent';}},
  {id:'co_antes',m:'coach',va:'coachManana',txt:'Antes de la salida',sub:'No quiere salir del coche',monta:()=>{devCoach('coachPreRace');G.coachManana={id:'am_coche'};G.screen='coachManana';}},
  {id:'co_suceso',m:'coach',va:'coachRace',txt:'En su carrera pasa algo',sub:'Han venido sus padres',monta:()=>{devCoach('coachRace');clearCoachRaceTimer();G.coachRaceAnimIdx=2;G.coachRaceEventPending=COACH_MID_RACE_EVENTS.find(e=>e.id==='a_padres');}},
  {id:'co_lesion',m:'coach',va:'coachHome',txt:'Tu atleta, de baja',monta:()=>{devCoach('coachPostRace');devAvanza(()=>G.screen==='coachHome',{que:'volver a su pantalla'});devLesiona('x');G.screen='coachHome';}},
  {id:'co_balance',m:'coach',va:'coachSeasonEnd',txt:'El balance de la temporada',monta:()=>devCoach('coachSeasonEnd')},
  {id:'co_agencia',m:'coach',va:'coachHub',txt:'La agencia, con dos atletas',sub:'Reputación 45',monta:()=>{devCoach();G.coachReputation=45;addCoachSlot(coachFreeSlotIdx());devAvanza(()=>G.screen==='coachHome'&&G.coachAthlete,{que:'fichar al segundo'});G.screen='coachHub';}},
  {id:'co_40',m:'coach',va:'coachHome',txt:'Tu atleta, con sitio para otro',sub:'Reputación 40',monta:()=>{devCoach();G.coachReputation=40;}},
  {id:'co_tab',m:'coach',va:'coachHome',tab:'fame',txt:'Pestaña Reputación',sub:'Qué entrenador eres, tras una temporada',monta:()=>{devCoach();devPasaTemporadas(1);G.activeTab='fame';}},
  // ── Club
  {id:'cb_crear',m:'club',va:'clubCreate',txt:'Fundar el club',monta:()=>{devNueva('club');G.clubModeData=null;G.screen='clubCreate';}},
  {id:'cb_casa',m:'club',va:'clubHub',txt:'El club, primer año',monta:()=>devClub()},
  {id:'cb_evento',m:'club',va:'clubEvent',txt:'Un evento del club',monta:()=>devClub(d=>{d.pendingEvent=null;for(const e of CLUB_EVENTS){const x=clubPreparaEvento(e,d);if(x){d.pendingEvent=x;break;}}G.screen='clubEvent';})},
  {id:'cb_plantilla',m:'club',va:'clubPlantilla',txt:'La plantilla',monta:()=>devClub(()=>{G.screen='clubPlantilla';})},
  {id:'cb_cal',m:'club',va:'clubCalendar',txt:'Repartir las carreras',monta:()=>devClub(()=>{devClubDecide();G.screen='clubCalendar';})},
  {id:'cb_plan',m:'club',va:'clubMonthly',txt:'El plan de la temporada',monta:()=>devClub(()=>{G.screen='clubMonthly';})},
  {id:'cb_equipo',m:'club',va:'clubStaff',txt:'El equipo técnico',monta:()=>devClub(d=>{d.presupuesto=6000;G.screen='clubStaff';})},
  {id:'cb_marcas',m:'club',va:'clubSponsors',txt:'Los patrocinadores',monta:()=>devClub(()=>{G.screen='clubSponsors';})},
  {id:'cb_rivales',m:'club',va:'clubRivals',txt:'Los otros clubes',monta:()=>devClub(()=>{G.screen='clubRivals';})},
  {id:'cb_corre',m:'club',va:'clubSimulate',txt:'La temporada, carrera a carrera',monta:()=>devClub(null,'clubSimulate')},
  {id:'cb_parada',m:'club',va:'clubParada',txt:'La parada antes de una grande',sub:'O la de mitad de año',monta:()=>devClub(null,'clubParada')},
  {id:'cb_antes',m:'club',va:'clubParada',txt:'Antes de salir pasa algo',sub:'Las camisetas son rosas',monta:()=>devClub(()=>{devClubEnMarcha();devSacaSucesoClub('ca_camisetas');})},
  {id:'cb_despues',m:'club',va:'clubParada',txt:'Después de la carrera pasa algo',sub:'Sí que atajó',monta:()=>devClub(()=>{devClubEnMarcha();devSacaSucesoClub('cd_atajo');})},
  {id:'cb_balance',m:'club',va:'clubSeasonEnd',txt:'El balance de la temporada',monta:()=>devClub(null,'clubSeasonEnd')},
  {id:'cb_despedida',m:'club',va:'clubDespedida',txt:'Alguien se retira',monta:()=>devClub(d=>{devPasaTemporadas(1);d=G.clubModeData;const r=d.plantilla[0];d.despedidas=[{name:r.name,flag:r.flag,age:39,capitan:true,temporadas:6,wins:2,podiums:5}];G.screen='clubDespedida';})},
  {id:'cb_elite',m:'club',va:'clubFinal',txt:'El final: llegas a Élite',sub:'Se puede seguir',monta:()=>devClub(d=>{d.temporada=9;d.reputacion=93;d.socios=130;d.presupuesto=12000;d.historial=devHistorialClub(8);d.plantilla.forEach(r=>Object.keys(r.stats).forEach(k=>{r.stats[k]=92;}));},'clubFinal')},
  {id:'cb_final15',m:'club',va:'clubFinal',txt:'El final: la temporada 15',monta:()=>devClub(d=>{d.temporada=15;d.presupuesto=5000;d.historial=devHistorialClub(14);},'clubFinal')},
  {id:'cb_disuelto',m:'club',va:'clubDissolved',txt:'El club se disuelve',sub:'Cinco temporadas en rojo',monta:()=>devClub(d=>{d.temporada=5;d.redSeasons=4;d.presupuesto=-9000;},'clubDissolved')},
  // ── Canicross
  {id:'cn_perro',m:'canicross',va:'canicrossCreateDog',txt:'Elegir perro',monta:()=>devNueva('canicross')},
  {id:'cn_pretemp',m:'canicross',va:'canicrossPreseason',txt:'La pretemporada',monta:()=>devCn()},
  {id:'cn_cal',m:'canicross',va:'canicrossCalendarSetup',txt:'Elegir las carreras',monta:()=>devCn('canicrossCalendarSetup')},
  {id:'cn_mes',m:'canicross',va:'canicrossHub',txt:'El mes, en la pestaña Corredor',monta:()=>devCn('canicrossHub')},
  {id:'cn_horas',m:'canicross',va:'canicrossTrainingSetup',txt:'Repartir las horas',monta:()=>{devCn('canicrossHub');G.screen='canicrossTrainingSetup';}},
  {id:'cn_tab_perro',m:'canicross',va:'canicrossHub',tab:'runner',txt:'Pestaña Perro',monta:()=>{devCn('canicrossHub');G.activeTab='runner';}},
  {id:'cn_tab_equipo',m:'canicross',va:'canicrossHub',tab:'fame',txt:'Pestaña Equipo',monta:()=>{devCn('canicrossHub');G.activeTab='fame';}},
  {id:'cn_tab_cal',m:'canicross',va:'canicrossHub',tab:'calendar',txt:'Pestaña Calendario',monta:()=>{devCn('canicrossHub');G.activeTab='calendar';}},
  {id:'cn_tab_fin',m:'canicross',va:'canicrossHub',tab:'finances',txt:'Pestaña Finanzas',monta:()=>{devCn('canicrossHub');G.activeTab='finances';}},
  {id:'cn_tos',m:'canicross',va:'canicrossRaceMorning',txt:'La mañana de la carrera, con tos',sub:'¿Sale o se queda?',monta:()=>devCnManana('tos')},
  {id:'cn_previa',m:'canicross',va:'canicrossPreRace',txt:'La previa',monta:()=>devCn('canicrossPreRace')},
  {id:'cn_carrera',m:'canicross',va:'canicrossSegment',txt:'En carrera',sub:'Segundo tramo',monta:()=>{devCn('canicrossSegment');devAvanza(()=>G.screen==='canicrossSegment'&&G.cnRaceState.currentSeg>=1&&!G.cnRaceState.pendingEvent,{que:'entrar en carrera'});}},
  {id:'cn_gana',m:'canicross',va:'canicrossPostRace',txt:'Resultado: ganáis',monta:()=>{devCn('canicrossSegment');devAcabaEn(1);}},
  {id:'cn_pierde',m:'canicross',va:'canicrossPostRace',txt:'Resultado: últimos',monta:()=>{devCn('canicrossSegment');devAcabaEn(99);}},
  {id:'cn_baja',m:'canicross',va:'canicrossHub',txt:'El perro, de baja',sub:'Le quedan dos meses',monta:()=>{devCn('canicrossHub');devLesiona(devLesiones()[0].id);}},
  {id:'cn_quinta',m:'canicross',va:'canicrossPreseason',txt:'La quinta temporada',monta:()=>{devCn();devPasaTemporadas(4);}},
  {id:'cn_libreta',m:'canicross',va:'canicrossNotebook',txt:'El cuaderno',sub:'Con varias señales vistas',monta:()=>{devCn('canicrossHub');['orejas_atras','pre_lame_pata','tira_sin_mirar'].forEach(id=>{for(let i=0;i<4;i++)cnNoteSeen({id,temp:6,terrain:'climb'});});G.screen='canicrossNotebook';}},
  {id:'cn_quiebra',m:'canicross',va:'canicrossQuiebra',txt:'Sin dinero',monta:()=>{devCn('canicrossHub');G.cnMoney=CN_BROKE_LINE-300;devAvanza(()=>G.screen==='canicrossQuiebra',{que:'quedarte sin dinero'});}},
  {id:'cn_balance',m:'canicross',va:'canicrossSeasonBalance',txt:'Cerrar la temporada',monta:()=>devCn('canicrossSeasonBalance')},
  {id:'cn_displasia',m:'canicross',va:'canicrossDisplasia',txt:'La displasia',sub:'El veterinario la ve al cerrar el año',monta:()=>{devCn('canicrossSeasonBalance');cnActiveDog().age=6;G._cnDislasiaEvent=true;G.screen='canicrossDisplasia';}},
  {id:'cn_retiro',m:'canicross',va:'canicrossDogRetirement',txt:'Retirar al perro',sub:'Tras tres temporadas',monta:()=>{devCn();devPasaTemporadas(3);cnActiveDog().age=9;devCallado(()=>cnRetireDog());}},
  {id:'cn_final',m:'canicross',va:'canicrossEpilogo',txt:'El final',sub:'Dos perros retirados y 46 años',monta:()=>{devCn('canicrossHub');G.runner.age=46;G.cnSeason=12;for(const n of ['Botas','Luna']){const d=cnAddDog(cnInitDog(n,'mestizo'));Object.assign(d,{retired:true,status:'casa',destiny:'casa',retiredSeason:8,birthSeason:1});}devCallado(()=>cnRunnerRetire());}},
  {id:'cn_antigua',m:'canicross',va:'canicrossAntigua',txt:'Una partida de antes del rediseño',monta:()=>{devCn('canicrossHub');G.screen='canicrossAntigua';}},
  // ── La Protectora
  {id:'pr_casa',m:'protectora',va:'proteHub',txt:'La casa, recién abierta',monta:()=>devPrNueva()},
  {id:'pr_casa8',m:'protectora',va:'proteHub',txt:'La casa, tras ocho meses',monta:()=>devPrNueva(8)},
  {id:'pr_ficha',m:'protectora',va:'proteFicha',txt:'La ficha de un perro',monta:()=>{devPrNueva(2);devPrConPerro();G._prFicha=prAcogidos()[0].id;G.screen='proteFicha';}},
  {id:'pr_mes',m:'protectora',va:'proteMes',txt:'El parte del mes',monta:()=>{devPrNueva(1);devHasta('proteMes');}},
  {id:'pr_evento',m:'protectora',va:'proteEvento',txt:'Un evento',monta:()=>{devPrNueva(2);G.prote.evento=PR_EVENTOS[0].id;G.screen='proteEvento';}},
  {id:'pr_adios',m:'protectora',va:'proteAdios',txt:'Un perro se va a casa',monta:()=>{devPrNueva(3);devPrConPerro();const d=prAcogidos()[0];d.estado='familia';G._prFicha=d.id;G.screen='proteAdios';}},
  {id:'pr_crisis',m:'protectora',va:'proteCrisis',txt:'En números rojos',monta:()=>{devPrNueva(3);G.cnMoney=-300;G.prote.rojo=1;G.screen='proteCrisis';}},
  {id:'pr_llaves',m:'protectora',va:'proteFin',txt:'El final: pasar las llaves',monta:()=>{devPrNueva(4);G.prote.anio=5;prCierre('llaves');}},
  {id:'pr_cierre',m:'protectora',va:'proteFin',txt:'El final: se cierra',monta:()=>{devPrNueva(4);prCierre('dinero');}},
  // ── Ultratrail
  {id:'ut_nueva',m:'ultratrail',va:'utNueva',txt:'Crear corredor',monta:()=>{devNueva('ultratrail');G.ut=null;G.screen='utNueva';}},
  {id:'ut_plan',m:'ultratrail',va:'utHub',txt:'El plan del año',monta:()=>devUt()},
  {id:'ut_objetivos',m:'ultratrail',va:'utObjetivos',txt:'Los objetivos del año',monta:()=>{devUt();G.screen='utObjetivos';}},
  {id:'ut_piedras',m:'ultratrail',va:'utPiedras',txt:'Piedras y sorteo',monta:()=>{devUt();G.screen='utPiedras';}},
  {id:'ut_material',m:'ultratrail',va:'utMaterial',txt:'El material',monta:()=>{devUt();G.screen='utMaterial';}},
  {id:'ut_finanzas',m:'ultratrail',va:'utFinanzas',txt:'Las finanzas',monta:()=>{devUt();G.screen='utFinanzas';}},
  {id:'ut_reco',m:'ultratrail',va:'utReco',txt:'Reconocer el recorrido',monta:()=>{devUt();G._utReco=utObjetivoSiguiente().id;G.screen='utReco';}},
  {id:'ut_fase',m:'ultratrail',va:'utFase',txt:'Elegir el plan de la fase',monta:()=>devUt('utFase')},
  {id:'ut_tirada',m:'ultratrail',va:'utTirada',txt:'La tirada larga',monta:()=>devUt('utTirada')},
  {id:'ut_recup',m:'ultratrail',va:'utRecup',txt:'Recuperarte',sub:'Tras una carrera',monta:()=>{devUt();G.ut.planes=[];G.ut.recuperaHasta=G.ut.semana+4;G.screen='utRecup';}},
  {id:'ut_salida',m:'ultratrail',va:'utPre',txt:'La salida de tu carrera',monta:()=>devUt('utPre')},
  {id:'ut_carrera',m:'ultratrail',va:'utBloque',txt:'En carrera',monta:()=>{devUt('utBloque');devUltraTramo(3);}},
  {id:'ut_vacio',m:'ultratrail',va:'utBloque',txt:'En carrera, sin piernas',monta:()=>{devUt('utBloque');devUltraTramo(3);G.runner.legs=20;}},
  {id:'ut_suceso',m:'ultratrail',va:'utEvento',txt:'En carrera pasa algo',sub:'Un búho',monta:()=>{devUtNoche();devUltraTramo(3);devSacaUltra('u_buho');}},
  {id:'ut_antes',m:'ultratrail',va:'utEvento',txt:'Antes de la salida',sub:'La bolsa de vida, con el número de otro',monta:()=>{devUtNoche();devSacaUltra('ultra:su_bolsa');}},
  {id:'ut_entre',m:'ultratrail',va:'utEntre',txt:'Entre semanas',sub:'Un veterano vende su mochila',monta:()=>{devUt();G.ut.evento={id:'w_mochila'};G.screen='utEntre';}},
  {id:'ut_gana',m:'ultratrail',va:'utFin',txt:'La meta: ganas',monta:()=>{devUt('utBloque');devAcabaEn(1);}},
  {id:'ut_meta',m:'ultratrail',va:'utFin',txt:'No terminas',sub:'Lesión a mitad de carrera',monta:()=>{devUt('utBloque');devUltraTramo(2);devLesiona('x');}},
  {id:'ut_backyard',m:'ultratrail',va:'byBell',txt:'El backyard de otoño',monta:()=>{devNueva('ultratrail');G.ut.dinero=3000;utAceptarBackyard('local');G.ut.semana=UT_BACKYARD.semana;devHasta('byBell');}},
  {id:'ut_balance',m:'ultratrail',va:'utTemporada',txt:'El balance del año',monta:()=>devUt('utTemporada')},
  {id:'ut_epilogo',m:'ultratrail',va:'utEpilogo',txt:'Lo que queda: elegir final',sub:'Con los tres abiertos',monta:()=>devUtEpilogo(u=>{devUtConoce(u);u.historial.push({kind:'dnf',motivo:'barrera',id:ULTRA_RACES.find(r=>r.major).id,name:ULTRA_RACES.find(r=>r.major).name,km:98,t:7});})},
  {id:'ut_montar',m:'ultratrail',va:'utMontar',txt:'Final: montar tu carrera',monta:()=>{devUtEpilogo(devUtConoce);devCallado(()=>utEpilogoSi('montar'));}},
  {id:'ut_proyectos',m:'ultratrail',va:'utProyectoElegir',txt:'Final: elegir proyecto',monta:()=>{devUtEpilogo(u=>{u.sorteos.push({t:3,id:ULTRA_RACES.find(r=>r.major).id,entro:false});});devCallado(()=>utEpilogoSi('proyecto'));}},
  {id:'ut_travesia',m:'ultratrail',va:'utProyecto',txt:'Final: la travesía, primer día',monta:()=>{devUtEpilogo();devCallado(()=>{utEpilogoSi('proyecto');utProyectoSi('cordillera');});}},
  {id:'ut_final',m:'ultratrail',va:'utFinal',txt:'El final',monta:()=>{devUtEpilogo();devCallado(()=>{utEpilogoSi('proyecto');utProyectoSi('cimas');for(let i=0;i<9&&G.screen!=='utFinal';i++){G._utEtapa={etapa:'normal',dormir:'refugio'};utEtapaSi();}});}},
  {id:'us_salida',m:'ultra',va:'utPre',txt:'Ultra suelta: la salida',sub:'Sin partida, solo la carrera',monta:()=>devNueva('ultra')},
  {id:'us_carrera',m:'ultra',va:'utBloque',txt:'Ultra suelta: en carrera',monta:()=>{devNueva('ultra');devHasta('utBloque');}},
  {id:'us_bolsa',m:'ultra',va:'utBolsa',txt:'La bolsa de vida',monta:()=>{devNueva('ultra');devHasta('utBolsa');}},
  // ── Backyard
  {id:'by_menu',m:'backyard',va:'byMenu',txt:'Tienes una tirada a medias',monta:()=>{devNueva('backyard');devHasta('byBell');byGuardar();G.by=null;G.screen='byMenu';}},
  {id:'by_pre',m:'backyard',va:'byPre',txt:'Elegir corredor y nivel',monta:()=>devNueva('backyard')},
  {id:'by_campana',m:'backyard',va:'byBell',txt:'La campana',sub:'Primera vuelta',monta:()=>{devNueva('backyard');devHasta('byBell');}},
  {id:'by_vuelta',m:'backyard',va:'byLoop',txt:'Al acabar la vuelta',monta:()=>{devNueva('backyard');devHasta('byLoop');}},
  {id:'by_corral',m:'backyard',va:'byCorral',txt:'En el corral, de noche',sub:'Tras doce vueltas',monta:()=>{devNueva('backyard');devHasta('byCorral');devByVueltas(12);}},
  {id:'by_suceso',m:'backyard',va:'byEvento',txt:'En el corral pasa algo',sub:'Tu equipo discute',monta:()=>{devNueva('backyard');devHasta('byCorral');devByVueltas(6);devSacaBy('b_discuten','corral');}},
  {id:'by_duelo',m:'backyard',va:'byEvento',txt:'Quedáis dos',sub:'Su equipo le pide que pare',monta:()=>{devNueva('backyard');devHasta('byCorral');devByVueltas(6);devSacaBy('b_equipo','corral');}},
  {id:'by_gana',m:'backyard',va:'byEnd',txt:'El final: ganas',monta:()=>{devNueva('backyard');devHasta('byBell');devAcabaEn(1);}},
  {id:'by_pierde',m:'backyard',va:'byEnd',txt:'El final: no sales',monta:()=>{devNueva('backyard');devHasta('byBell');devAcabaEn(99);}},
  // ── Carrera de Vida
  {id:'vi_oferta',m:'vida',va:'lifeAthleteOffer',txt:'Te piden que entrenes a alguien',monta:()=>{devClasicoEn('seasonStart',{anio:12,edad:39});devForceAthleteOffer();}},
  {id:'vi_doble',m:'vida',va:'overlapHub',txt:'Correr y entrenar a la vez',monta:()=>devVidaCoach()},
  {id:'vi_retiro',m:'vida',va:'lifeRetirement',txt:'Dejas de correr',monta:()=>{devVidaCoach();devAvanza(()=>G.screen==='seasonBalance',{que:'acabar la temporada'});devCallado(()=>doRetire());}},
  {id:'vi_coach',m:'vida',va:'coachIntro',txt:'Empiezas de entrenador',monta:()=>{devVidaCoach();devAvanza(()=>G.screen==='seasonBalance',{que:'acabar la temporada'});devCallado(()=>{doRetire();confirmLifeCoachTransition();});}},
  {id:'vi_oferta_club',m:'vida',va:'clubOffer',txt:'Te ofrecen fundar un club',sub:'Ya de entrenador, con reputación 65',monta:()=>devVidaOferta()},
  {id:'vi_club',m:'vida',va:'clubIntro',txt:'El club de tu vida',monta:()=>{devVidaOferta();devCallado(()=>confirmClubOffer());devHasta('clubIntro');}},
  // ── De todos
  {id:'to_portada',m:'comun',va:'modeSelect',txt:'La portada',monta:()=>{devNueva('medio');G.runner.name='';G.gameMode='';G.screen='modeSelect';}},
  {id:'to_ranuras',m:'comun',va:'saveScreen',txt:'Partidas guardadas',monta:()=>{devClasicoEn('seasonStart');saveToSlot(0,true);G._prevScreen='seasonStart';G.screen='saveScreen';}},
  {id:'to_logros',m:'comun',va:'achievements',txt:'Los logros',sub:'Los de una partida de tres años',monta:()=>{devNueva('medio',{vida:true});devPasaTemporadas(2);G._achPrev=G.screen;G._achPrevTab='game';G.screen='achievements';}},
  {id:'to_glosario',m:'comun',va:'glosario',txt:'El glosario',monta:()=>{devClasicoEn('seasonStart');G._glosPrev='seasonStart';G.screen='glosario';}},
];
function devVidaOferta(){
  devVidaCoach();devAvanza(()=>G.screen==='seasonBalance',{que:'acabar la temporada'});
  devCallado(()=>{doRetire();confirmLifeCoachTransition();});
  devAvanza(()=>G.screen==='coachHome'&&G.coachAthlete,{que:'empezar de entrenador'});
  G.coachReputation=65;G._coachClubOfferReceived=true;G.screen='clubOffer';
}
const devHistorialClub=n=>Array.from({length:n},(_,i)=>({temporada:i+1,socios:8+i*4,reputacion:10+i*3,presupuesto:500*i,cohesion:55,wins:i%3,podiums:i%4}));
function devPrConPerro(){for(let i=0;i<30&&!prAcogidos().length;i++){if(G.prote.puerta[0]&&prAcogidos().length<prPlazas())prAceptar(G.prote.puerta[0].id);else devAvanza((n=>()=>G.prote.mes!==n&&G.screen==='proteHub')(G.prote.mes),{que:'que llegue un perro'});}if(!prAcogidos().length)throw new Error('No ha llegado ningún perro');}
function devUltraTramo(n){devAvanza(()=>G.screen==='utBloque'&&ultraCarrera()&&ultraCarrera().bloque>=n,{que:'llegar al tramo '+n});}
function devByVueltas(n){
  const b=G.by;
  devCallado(()=>{for(let i=0;i<n*4&&b.lap<n&&b.phase!=='end';i++){Object.assign(b,{piernas:80,energia:80,lucidez:70,animo:75,pies:0});b.rivals.forEach(r=>{r.animo=80;});devPasoBackyard();}
    while(b.phase!=='corral'&&b.phase!=='end')devPasoBackyard();});
  if(b.phase!=='corral')throw new Error('La tirada ha terminado antes');
  G.screen='byCorral';
}
// Las lesiones que existen en el modo en el que estás
function devLesiones(){
  const m=devModo(),t=o=>Object.entries(o).map(([id,x])=>({id,txt:x.label||x.name||id}));
  if(m==='coach')return COACH_INJURY_TYPES.map(x=>({id:x.id,txt:x.label||x.name||x.id}));
  if(m==='canicross')return [{id:'almohadillas',txt:'Almohadillas'},{id:'luxacion',txt:'Luxación'}];
  if(m==='club')return [{id:'dnf',txt:'Que uno no termine la próxima'}];
  if(m==='ultratrail'||m==='ultra')return [{id:'baja',txt:'Lesión'}];
  if(m==='clasico'||m==='expres')return t(INJURY_TYPES);
  return [];
}
// Monta la escena y comprueba que acaba donde promete
function devEscena(id){
  const e=DEV_ESCENAS.find(x=>x.id===id);if(!e)throw new Error('No conozco esa escena');
  devCopiaEmpieza();const antes=devFoto(),calla=DEV_POL.fin;
  try{devCallado(()=>{e.monta();render();});}
  catch(x){devPonFoto(antes);throw x;}
  finally{DEV_POL.fin=calla;}
  if(G.screen!==e.va){const s=G.screen;devPonFoto(antes);throw new Error('Quería ir a «'+e.txt+'» y he acabado en «'+devPantallaTxt(s)+'»: te dejo donde estabas');}
  return e;
}
// Las pantallas del juego que no tienen escena (la prueba pide que no haya ninguna)
function devSinEscena(){return Object.keys(screenRoutes()).filter(s=>!DEV_ESCENAS.some(e=>e.va===s));}
function devPantallaTxt(s){const e=DEV_ESCENAS.find(x=>x.va===s);return e?e.txt.split(':')[0]:s;}

// ══ §4 ENVOLTORIOS (solo con el panel) ═════════════════════════════
function devMotorInit(){
  // La caja: con la copia abierta, lo que el juego escribe en el navegador se queda en memoria. Lo del panel (dev_) sí va
  const get=LS.get,set=LS.set,del=LS.del,mia=k=>DEVC.on&&!String(k).startsWith('dev_');
  LS.get=k=>mia(k)&&k in DEVC.caja?DEVC.caja[k]:get(k);
  LS.set=(k,v)=>{if(!mia(k))return set(k,v);DEVC.caja[k]=String(v);LS.lastErr=null;return true;};
  LS.del=k=>{if(!mia(k))return del(k);DEVC.caja[k]=null;};
  const envuelve=(n,f)=>{const antes=window[n];window[n]=function(...a){return f(antes,a);};};
  // Con el juego callado, las ventanas dicen que sí y los avisos se apuntan
  envuelve('pregunta',(antes,a)=>{if(!DEVC.calla)return antes(...a);const [o,si]=a;if(o.bloqueado){DEVC.dicho.push(o.titulo);return;}si();});
  envuelve('avisa',(antes,a)=>{if(!DEVC.calla)return antes(...a);DEVC.dicho.push(a[0]+(a[1]?': '+a[1]:''));});
  envuelve('showToast',(antes,a)=>{DEVC.dicho.push(devPlain(a[0]));if(DEVC.dicho.length>200)DEVC.dicho.splice(0,100);if(!DEVC.calla&&Date.now()>DEVC.callaHasta)antes(...a);});
  envuelve('autoSave',(antes,a)=>{if(!DEVC.calla)return antes(...a);if(G.gameMode==='coach')saveCoachSlot();});
}
