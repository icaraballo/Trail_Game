// La confianza cuesta más de ganar cuanto más alta está (v116): vivía en 95-98 hicieras lo que hicieras. Perderla,
// siempre entera. coachGana(d) es lo que de verdad va a sumar, y es lo que enseñan los botones.
function coachGana(d){const t=G.coachTrust??60;return d>0?Math.min(100-t,Math.round(d*Math.min(1,(105-t)/50))):Math.max(-t,d);}
function coachConfia(d){const g=coachGana(d||0);G.coachTrust=(G.coachTrust??60)+g;return g;}
function updateEmotionalState(){
  const trust=G.coachTrust??60;
  const load=G.coachBodyLoad||0;
  const results=G.coachRaceResults||[];
  const log=G.coachDecisionLog||[];
  const prev=G.coachEmotionalState||'fresco';

  // Decisiones positivas en log
  const posDecisions=log.filter(d=>d.positive).length;
  const negDecisions=log.filter(d=>!d.positive).length;

  // Racha reciente (últimas 2 carreras)
  const recent=results.slice(-2);
  const recentBad=recent.filter(r=>r.dnf||r.pos>15).length;
  const recentGood=recent.filter(r=>!r.dnf&&r.pos<=5).length;

  let next=prev;

  if(prev==='quemado'){
    // Puede recuperarse si trust sube y hay decisiones positivas
    if(trust>=60&&posDecisions>=2)next='recuperado';
  } else if(prev==='recuperado'){
    if(recentGood>=1&&trust>=65)next='confiado';
    else if(load>85||negDecisions>posDecisions)next='dudoso';
  } else if(prev==='confiado'){
    if(recentBad>=2||trust<40)next='dudoso';
    else if(load>90)next='quemado';
  } else if(prev==='dudoso'){
    if(trust>=70&&recentGood>=1)next='confiado';
    else if(trust<30||load>85)next='quemado';
    else if(posDecisions>=3&&trust>=50)next='fresco';
  } else { // fresco
    if(recentGood>=1&&trust>=65)next='confiado';
    else if(recentBad>=2||trust<35)next='dudoso';
    else if(load>90)next='quemado';
  }

  if(next!==prev){
    G.coachEmotionalState=next;
    const es=etiqueta(EMOTIONAL_STATES[next],G.coachAthlete);
    showToast(`${G.coachAthlete?.name?.split(' ')[0]||'Tu atleta'}: ahora, ${es.label.toLowerCase()}`);
  }
}
// ── Estilos de entrenador (E10) ─────────────────────────────────────────────
// ── Tu rasgo de entrenador (RC-200, v117) ───────────────────────────────────
// Es tuyo, no del atleta: vive fuera de los huecos (G.coachTrait) y se decide al cerrar cada temporada.
function coachMedia(a){const v=Object.values(a.currentStats||a.baseStats||{});return v.reduce((x,y)=>x+y,0)/(v.length||1);}
function coachEsDura(r){return ['nacional','elite'].includes(r&&r.tier);}
// Está para carreras duras y en su calendario no hay ninguna
function coachPideDuras(s){const l=s.coachSelectedRaces||[];return l.length>0&&coachMedia(s.coachAthlete)>=COACH_RASGO.nivel&&!l.some(coachEsDura);}
// Cómo encaja un rasgo con un atleta: {rel:'encaja'|'choca'|'poco'|'', por}. `s` es un hueco o G.
function coachEncaje(t,s){
  const a=s.coachAthlete,n=(s.coachSelectedRaces||[]).length;
  if(t.poco)return {rel:'poco',por:'Se lleva bien con cualquiera, sin más.'};
  if(t.id==='protector'&&coachPideDuras(s))return {rel:'choca',por:'Tiene nivel para una carrera nacional y este año no corre ninguna.'};
  if(t.mayores&&(a.age||24)>=COACH_RASGO.mayor)return {rel:t.mayores[0],por:t.mayores[1]};
  if(t.encaja&&t.encaja[a.personality])return {rel:'encaja',por:t.encaja[a.personality]};
  if(t.choca&&t.choca[a.personality])return {rel:'choca',por:t.choca[a.personality]};
  if(t.id==='protector'&&n>0&&n<3)return {rel:'choca',por:'Con menos de tres carreras, el año se le hace corto.'};
  return {rel:'',por:''};
}
// Lo que hace tu rasgo con ese atleta. El juego y las fichas leen de aquí: `ef` son las cifras ya con la relación dentro.
function coachRasgo(s=G){
  const t=TRAINER_TRAITS.find(x=>x.id===G.coachTrait);
  if(!t||!s.coachAthlete)return {t:null,rel:'',por:'',conf:0,ef:{},bien:[],mal:[]};
  const {rel,por}=coachEncaje(t,s),ef={},lista=(o,k)=>Object.entries(o).map(([q,v])=>{ef[q]=v*k;return COACH_EFECTO_TXT[q](v*k);});
  const bien=lista(t.bueno,rel==='choca'?COACH_RASGO.mitad:1),mal=lista(t.malo,rel==='encaja'?COACH_RASGO.mitad:1);
  return {t,rel,por,conf:COACH_RASGO.conf[rel]||0,ef,bien,mal};
}
function coachPc(v){return Math.round(Math.abs(v)*100)+' %';}
const COACH_EFECTO_TXT={
  lesion:v=>`${coachPc(v)} menos de riesgo de lesión`,
  secuela:v=>`las secuelas se curan un ${coachPc(v)} más rápido`,
  duro:v=>`volumen, velocidad y técnico dan un ${coachPc(v)} ${v>0?'más':'menos'}`,
  tiron:v=>`tras un podio, el siguiente entreno rinde un ${coachPc(v)} más`,
  cargaCarrera:v=>`cada carrera le carga ${v} puntos más`,
  malPuesto:v=>`acabar del 11.º para atrás, o vaciarse, cuesta ${-v} de confianza más`,
  charla:v=>`hablar con tu atleta da un ${coachPc(v)} más de confianza`,
  mental:v=>`Mental sube solo: un punto cada ${Math.round(1/v)} carreras que diriges`,
  delega:v=>`delegar cuesta ${-v} de confianza`,
  delegaRitmo:v=>`y sin ti corre un ${String(Math.round(v*1000)/10).replace('.',',')} % más lento`,
  cargaDuro:v=>`cada bloque duro le carga ${v} puntos más`,
  repite:v=>`dos bloques duros seguidos cuestan ${-v} de confianza`,
  colchon:v=>`un mal resultado quita un ${coachPc(v)} menos de confianza`,
};
// Hablar con el atleta: lo que da de más un Comunicador
function coachCharla(d){return d>0?Math.round(d*(1+(coachRasgo().ef.charla||0))):d;}
// ── La huella: lo que haces esta temporada con este atleta, hacia cada rasgo ──
function coachApunta(k,n){if(!G.coachCuenta||typeof G.coachCuenta!=='object')G.coachCuenta={};G.coachCuenta[k]=(G.coachCuenta[k]||0)+n;}
function coachApuntaGesto(c){
  const H=COACH_HUELLA;
  if(c.huella)Object.entries(c.huella).forEach(([k,n])=>coachApunta(k,n));
  else if(c.bodyLoad<0)coachApunta('protector',H.gesto);
  else if(c.bodyLoad>0||c.trust<=-3)coachApunta('exigente',H.gesto);
  else if(c.trust>=4)coachApunta('comunicador',H.gesto);
}
// Puntos de la temporada en curso, llevados a cuatro carreras para que correr más no sea ser más de todo
function coachPuntosHuella(){
  const H=COACH_HUELLA,c=G.coachCuenta||{},rs=G.coachRaceResults||[],fin=rs.filter(r=>!r.dnf),k=4/Math.max(2,rs.length);
  const p={protector:c.protector||0,ganador:c.ganador||0,comunicador:c.comunicador||0,exigente:c.exigente||0};
  p.ganador+=fin.filter(r=>r.pos<=3).length*H.podio+fin.filter(r=>r.pos===1).length*H.victoria+rs.filter(r=>!r.baja&&coachEsDura(r)).length*H.dura;
  Object.keys(p).forEach(q=>{p[q]*=k;});
  const n=(G.coachSelectedRaces||[]).length;
  if(n>0&&(n<3||coachPideDuras(G)))p.protector+=H.flojo;
  return p;
}
function coachRasgoDe(p){
  const H=COACH_HUELLA,l=Object.entries(p).map(([id,v])=>[id,v+(id===G.coachTrait?H.inercia:0)]).filter(([,v])=>v>=H.umbral).sort((a,b)=>b[1]-a[1]);
  return l.length?l[0][0]:'equilibrado';
}
// Al cerrar la temporada: la media de las dos últimas de cada atleta que llevas
function coachCierraHuella(){
  if(!(G.coachRaceResults||[]).length)return;
  if(!Array.isArray(G.coachHuella))G.coachHuella=[];
  const e={name:G.coachAthlete.name,season:G.coachSeason,puntos:coachPuntosHuella(),antes:G.coachTrait||null},m={};
  G.coachHuella.push(e);
  if(G.coachHuella.length>6)G.coachHuella.shift();
  const ult=G.coachHuella.slice(-COACH_HUELLA.temporadas*Math.max(1,coachAtletasVivos().length));
  Object.keys(e.puntos).forEach(k=>{m[k]=ult.reduce((a,x)=>a+(x.puntos[k]||0),0)/ult.length;});
  G.coachTrait=e.ahora=coachRasgoDe(m);
}
function coachSinPodio(r){return r.dnf||r.pos>3;}
// Lo que se ve venir, antes de que te lo diga (las condiciones, en COACH_ENTRE_SI)
function coachAvisoRasgo(){
  const {t}=coachRasgo(),rs=(G.coachRaceResults||[]).filter(r=>!r.baja),u=rs[rs.length-1],quedan=(G.coachSelectedRaces||[]).length-(G.coachRaceIdx||0);
  if(!t||quedan<=1||(G.coachEventLog||[]).some(e=>e.evtId==='queja_'+t.id))return '';
  if(t.id==='protector'&&COACH_ENTRE_SI.queja_protector())return 'Quiere correr más, o más duro. Si el calendario sigue así, te lo va a decir.';
  if(t.id==='ganador'&&u&&coachSinPodio(u)&&G.coachBodyLoad>=50)return 'La última acabó sin podio y lleva mucha carga. Otra igual, y te lo va a decir.';
  if(t.id==='exigente'&&G.coachDuros>=1&&G.coachBodyLoad>45)return 'Viene de un bloque duro. Otro seguido con esta carga, y te lo va a decir.';
  return '';
}
// Una línea con el encaje: en la ficha de tu atleta y en la de los candidatos
function coachEncajeHTML(s){
  const r=coachRasgo(s);if(r.rel!=='encaja'&&r.rel!=='choca')return '';
  return `<div class="pz-diag ${r.rel==='encaja'?'mas':'ojo'}"><b>${r.rel==='encaja'?'Encaja':'Choca'} con tu forma de entrenar</b> (${r.t.label}). ${r.por} <span class="${r.conf>0?'pz-mas':'pz-menos'}">${r.conf>0?'+':'−'}${Math.abs(r.conf)} confianza por carrera</span></div>`;
}
function coachRasgoFichaHTML(){
  const r=coachRasgo();if(!r.t)return '';
  const l=(x,cl,sg)=>`<div class="pz-efectos"><span class="${cl}">${sg}</span> ${x}</div>`;
  return `<div class="pz-label" style="margin:14px 0 6px">Tu forma de entrenar</div>
    <div class="pz-tarjeta"><b>${r.t.label}</b><div class="pz-efectos" style="margin-bottom:6px">${r.t.desc}</div>
      ${r.bien.map(x=>l(x,'pz-mas','+')).join('')}${(r.mal.length?r.mal:['no destaca en nada']).map(x=>l(x,'pz-menos','−')).join('')}
      ${r.rel==='poco'?`<div class="pz-efectos" style="margin-top:6px">${r.por} <span class="pz-mas">+${r.conf} confianza por carrera</span></div>`:''}
      ${coachEncajeHTML(G)}
      ${r.rel==='encaja'?'<div class="pz-efectos">Como encajáis, lo malo se nota la mitad.</div>':r.rel==='choca'?'<div class="pz-efectos">Como chocáis, lo bueno se nota la mitad.</div>':''}
    </div>`;
}
// Reputación: qué fama tienes, con qué se gana cada una y hacia dónde tiras este año
function coachFamaHTML(){
  const t=TRAINER_TRAITS.find(x=>x.id===G.coachTrait),p=coachPuntosHuella(),U=COACH_HUELLA.umbral;
  const hay=!!G.coachAthlete&&((G.coachRaceResults||[]).length>0||Object.keys(G.coachCuenta||{}).length>0);
  const barra=v=>`<div class="pz-barra" style="margin-top:3px"><div class="pz-relleno" style="width:${Math.max(0,Math.min(100,Math.round(v/U*100)))}%;background:${v>=U?'var(--pos)':'var(--acc)'}"></div></div>`;
  return `<div class="pz-label" style="margin:14px 0 6px">${yo('Qué entrenador{|a} eres')}</div>
    <div class="pz-tarjeta">
      <b>${t?t.label:'Aún no se sabe'}</b>
      <div class="pz-efectos">${t?t.desc:'Se sabrá al cerrar tu primera temporada.'} Sale de lo que haces en las dos últimas temporadas, con todos tus atletas, y puede cambiar.</div>
      <div class="pz-label" style="margin:10px 0 0">${hay?`Hacia dónde tiras este año con ${esc(G.coachAthlete.name)}`:'Con qué se gana'}</div>
      ${TRAINER_TRAITS.map(x=>`<div style="margin-top:8px"><div class="pz-efectos"><b>${x.label}</b>: ${x.gana}.</div>${hay&&!x.poco?barra(p[x.id]):''}</div>`).join('')}
    </div>`;
}
// type: string id único | label: texto legible | positive: bool
function logCoachDecision(type, label, positive){
  if(!G.coachDecisionLog)G.coachDecisionLog=[];
  // No duplicar el mismo tipo en la misma temporada
  const alreadyThisSeason=G.coachDecisionLog.some(d=>d.type===type&&d.season===G.coachSeason);
  if(alreadyThisSeason)return;
  G.coachDecisionLog.push({type,label,positive,season:G.coachSeason});
  // Mantener máximo 12 entradas totales (histórico multi-temporada)
  if(G.coachDecisionLog.length>12)G.coachDecisionLog.shift();
}
// ══════════════════════════════════════
//  MULTI-ATLETA — GESTIÓN DE SLOTS
// ══════════════════════════════════════
function coachSlotKeys(){
  return['coachAthlete','coachSeason','coachYear','coachTrust','coachEarnings','coachSelectedRaces',
    'coachRaceIdx','coachRaceResults','coachBodyLoad','coachRaceData','coachRaceAnimIdx',
    'coachRaceAidPaused','coachLastTraining','coachNemesis','coachPendingEvent',
    'coachLastDialogue','coachDayCondition','coachRaceEventPending','coachEventLog',
    'coachGels','coachGelsUsed','coachRadioUsed','coachAidExtras','coachPreRaceBlock',
    'coachSeasonObjective','coachInjury','coachInjurySequel','coachEarningsIni','coachLiquidada','coachSponsors','coachSponsorPool',
    'coachRadioWindowOpen','coachTrainingSelected','coachPool','_coachSlotNotifs',
    'coachEmotionalState','coachDecisionLog','coachTrainerStyle','coachCuenta','coachDuros','coachPromesa'];
}

// T101 (v88): saveCoachSlot guardaba el MISMO objeto que G (coachAthlete,
// coachRaceResults, coachSponsors…), no un clon. Mutar el atleta activo mutaba
// también su entrada del roster y al revés: es la causa probable de cualquier
// "se me ha mezclado el progreso de dos atletas". Se clona en ambos sentidos.
// Los dos sitios que pintan el roster (coachSlotNotifCount y renderCoachHub) ya
// llaman a saveCoachSlot() antes de leer, así que la copia no queda obsoleta.
function cloneSlotValue(v){
  if(v==null||typeof v!=='object')return v;
  try{return structuredClone(v);}catch(e){return JSON.parse(JSON.stringify(v));}
}

function saveCoachSlot(){
  const idx=G.coachActiveIdx||0;
  if(!G.coachRoster)G.coachRoster=[];
  const slot={};
  coachSlotKeys().forEach(k=>{slot[k]=cloneSlotValue(G[k]);});
  G.coachRoster[idx]=slot;
}

function loadCoachSlot(idx){
  if(!G.coachRoster||!G.coachRoster[idx])return;
  const slot=G.coachRoster[idx];
  G.coachActiveIdx=idx;
  // T100 (v88): con `if(k in slot)` una clave ausente en el slot destino dejaba
  // en pie el valor del atleta que estabas mirando antes. Se parte del valor
  // limpio de freshState() en ese caso.
  const fresh=freshState();
  coachSlotKeys().forEach(k=>{G[k]=(k in slot)?cloneSlotValue(slot[k]):cloneSlotValue(fresh[k]);});
}

window.switchCoachSlot=idx=>{
  if(idx===(G.coachActiveIdx||0)){G.screen='coachHome';G.activeTab='game';render();return;}
  saveCoachSlot();
  loadCoachSlot(idx);
  G.screen='coachHome';G.activeTab='game';render();
};

// ── El año, en la Carrera de Vida (RC-56, v115) ─────────────────────────────
// Una temporada de cada atleta por año. En el solapamiento el año lo pasa el corredor; de entrenador, el
// primer atleta que cierra. Otro atleta puede ir un año por detrás y ponerse al día; si se queda a dos,
// ese año le pasa igual (cumple, y lo que tuviera a medias se cierra), y antes se pregunta.
function coachYearDe(s){return s&&Number.isFinite(s.coachYear)?s.coachYear:G.year;}
// Solapamiento: ya ha cerrado su temporada de este año y espera a que cierres la tuya
function coachAdelantado(){return !!(G.carreraVida&&G.lifecyclePhase==='overlap'&&G.coachAthlete&&coachYearDe(G)>G.year);}
// Huecos que se quedarían a dos años si se pasa a `anio`. El activo no cuenta si es el que cierra.
function coachRezagados(anio,menosActivo){
  saveCoachSlot();
  return G.coachRoster.map((s,i)=>i).filter(i=>G.coachRoster[i]&&G.coachRoster[i].coachAthlete
    &&!(menosActivo&&i===(G.coachActiveIdx||0))&&coachYearDe(G.coachRoster[i])<anio-1);
}
function confirmaRezagados(anio,menosActivo,sigue){
  if(!G.carreraVida||G.lifecyclePhase==='runner')return true;
  const medias=coachRezagados(anio,menosActivo).filter(i=>(G.coachRoster[i].coachSelectedRaces||[]).length);
  if(!medias.length)return true;
  return permiso('rezagados',{titulo:'¿Pasar de año?',texto:`Temporada a medias del año pasado: ${medias.map(i=>G.coachRoster[i].coachAthlete.name).join(', ')}. Si pasas de año, se cierra como está.`,boton:'Pasar de año'},sigue);
}
function pasaAnioRezagados(anio,menosActivo){
  if(!G.carreraVida)return;
  const rez=coachRezagados(anio,menosActivo);
  if(!rez.length)return;
  const act=G.coachActiveIdx||0;
  rez.forEach(i=>{loadCoachSlot(i);
    while(G.coachAthlete&&coachYearDe(G)<anio-1){
      if(coachSeRetira()){showToast(`${G.coachAthlete.name} se ha retirado`);liquidaTemporada();vaciaHuecoAtleta('retirada');}
      else cierraTemporadaAtleta();
    }
    saveCoachSlot();});
  loadCoachSlot(act);
}
// De entrenador: el año pasa para todos, tú incluido
function avanzaAnioEntrenador(anio){
  G.year=anio;G.runner.age=(G.runner.age||25)+1;
  G.coachTemporadas=(G.coachTemporadas||0)+1;   // RC-114 (v116): la oferta de club contaba solo los años con el último atleta
  pasaAnioRezagados(anio,true);
  checkRivalRetirements();
}
// El año que empezaría al cerrar esta temporada, o 0 si no cambia el año de la partida
function coachAnioQueCierra(){
  const anio=coachYearDe(G)+1;
  return G.carreraVida&&G.lifecyclePhase==='coach'&&anio>G.year?anio:0;
}
function coachAnios(){return (G.coachTemporadas||0)+1;}   // el año de entrenador en el que estás
// RC-59 (v115): el hijo o la hija de un rival que corre hoy. Sale en la precarrera y está en el pelotón.
function hijoEnCarrera(){
  const hijos=(G.rivalChildren||[]).filter(h=>G.year>=(h.debut||0));
  return hijos.length?hijos[((G.coachSeason||1)*7+(G.coachRaceIdx||0))%hijos.length]:null;   // v111: al azar, cambiaba en cada redibujo
}
// RC-39 (v115): lo ganado con los atletas que llevas y los honorarios de todos ellos
function coachAtletasVivos(){
  const act=G.coachActiveIdx||0,otros=(G.coachRoster||[]).filter((s,i)=>i!==act&&s&&s.coachAthlete);
  return G.coachAthlete?[G,...otros]:otros;
}
function coachGanancias(){return coachAtletasVivos().reduce((a,s)=>a+(s.coachEarnings||0),0);}
function coachHonorariosMes(){return coachAtletasVivos().reduce((a,s)=>a+(s.coachAthlete.monthlyFee||250),0);}

// v132 (decisión de Iñigo): la agencia sale cuando hay algo que elegir. Con un solo atleta y sin sitio para otro,
// se va directo a la suya. A la agencia se puede ir siempre con el botón de arriba.
function coachHuecoLibre(){
  const act=G.coachActiveIdx||0;
  return [0,1,2].some(i=>coachSlotUnlocked(i)&&!(i===act?G.coachAthlete:(G.coachRoster||[])[i]?.coachAthlete));
}
function coachVaAlInicio(){
  G.activeTab='game';
  if(coachAtletasVivos().length!==1||coachHuecoLibre()){G.screen='coachHub';return;}
  if(!G.coachAthlete)loadCoachSlot((G.coachRoster||[]).findIndex(s=>s&&s.coachAthlete));
  G.screen='coachHome';
}

function coachSlotUnlocked(idx){
  if(idx===0)return true;
  if(idx===1)return(G.coachReputation||0)>=40;
  if(idx===2)return(G.coachReputation||0)>=70;
  return false;
}

// T111 (v92): llamaba a saveCoachSlot() en cada invocación, y se la invoca una
// vez por slot dentro del map que pinta el roster — tres clonados profundos por
// render. NO se puede quitar del todo: el comentario de T101 (v88) explica que
// el roster guarda clones y se queda obsoleto si no se refresca antes de leer.
// Así que sube a las dos funciones que pintan, una sola vez cada una. Quitarlo
// de verdad exige que el roster deje de ser una caché de clones (T55/T58).
function coachSlotNotifCount(idx){
  const slot=G.coachRoster[idx];
  if(!slot||!slot.coachAthlete)return 0;
  let n=0;
  if((slot._coachSlotNotifs||[]).filter(x=>!x.read).length)n+=(slot._coachSlotNotifs||[]).filter(x=>!x.read).length;
  if(slot.coachPendingEvent&&!slot.coachPendingEvent.resolved)n++;
  return n;
}

function addCoachNotif(text,type='info'){
  if(!G._coachSlotNotifs)G._coachSlotNotifs=[];
  G._coachSlotNotifs.push({text,type,read:false,ts:Date.now()});
}

function markNotifsRead(){
  (G._coachSlotNotifs||[]).forEach(n=>n.read=true);
}
// Paso 6 de la dirección visual (2026-10-30): tipo Formulario: cada candidato en una opción
// con su ficha resumida; la personalidad como chip neutro (el color del dato ya no se usa).
// RC-114 (v116): tres candidatos que no estén ya contigo. Primero los que no has llevado nunca; si se acaban,
// los de la Carrera de Vida, y en último caso alguien que se fue. Quien se retiró no vuelve.
function coachCandidatos(){
  saveCoachSlot();
  const hist=G.coachAthleteHistory||[],mios=G.coachRoster.filter(s=>s&&s.coachAthlete).map(s=>s.coachAthlete.name);
  const todos=[...COACH_ATHLETE_POOL,...[...LIFE_ATHLETE_POOL,...LIFE_EXTRA_ATHLETES].filter(a=>a.id!==G.lifeAthlete?.id).map(a=>({...a,monthlyFee:200}))]
    .filter(a=>!mios.includes(a.name)&&!hist.some(h=>h.name===a.name&&h.motivo==='retirada'));
  const nuevo=a=>!hist.some(h=>h.name===a.name),deAgencia=a=>COACH_ATHLETE_POOL.some(x=>x.id===a.id);
  const orden=[a=>nuevo(a)&&deAgencia(a),a=>nuevo(a)&&!deAgencia(a),a=>!nuevo(a)];
  return orden.flatMap(f=>shuffle(todos.filter(f))).slice(0,3).map(a=>({...a,currentStats:{...a.baseStats}}));
}
function coachChip(t,title){return`<span class="pz-chip" style="margin:0;background:var(--soft)"${title?` title="${title}"`:''}>${t}</span>`;}
function renderCoachSelect(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const pool=G.coachPool||[];
  el.innerHTML=`<div class="pz">
    ${G.gameMode==='coach'&&!(G.coachAthleteHistory||[]).length&&!coachAtletasVivos().length?generoHTML(G.runner.genero,'G.runner.genero'):''}
    <div class="pz-titulo">¿A quién entrenas?</div>
    <p class="pz-sub">${G._coachUnlockedHint?'Tu nombre en las carreras te abre puertas. Elige a quién quieres entrenar.':'Te presentan a tres atletas. Solo puedes entrenar a uno.'}</p>
    ${G._coachUnlockedHint?`<div class="pz-diag mas">Por lo que corriste, uno de los tres es de los que no suelen llamar a alguien que empieza.</div>`:''}
    ${pool.map(a=>{
      const pl=etiqueta(PERSONALITY_LABEL[a.personality],a);
      return`<button class="pz-opcion sin-check" onclick="doCoachSelect('${a.id}')">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-size:24px">${a.flag}</span>
          <span class="pz-fila-txt"><b>${a.name}</b><div class="pz-efectos">${a.age} años${a.age>=33?' · en declive':a.age<23?' · en formación':''} · ${specDe(a.spec,a)}</div></span>
          <span style="text-align:right"><div class="pz-efectos">Honorarios</div><span class="pz-num">${fmtEur(a.monthlyFee)}/mes</span></span>
        </div>
        <p style="margin:8px 0;font-style:italic;color:var(--ink2)">${a.bio}</p>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">${coachChip(pl.label)}<span class="pz-efectos">${pl.desc}</span></div>
        ${coachEncajeHTML({coachAthlete:a})}
        ${Object.entries(a.baseStats).map(([k,v])=>`<div style="display:flex;align-items:center;gap:8px;margin-bottom:3px">
          <span class="pz-efectos" style="width:78px">${statTxt(k)}</span>
          <div class="pz-barra" style="flex:1"><div class="pz-relleno" style="width:${v}%;background:var(--acc)"></div></div>
          <span class="pz-num" style="width:24px;text-align:right">${v}</span></div>`).join('')}
      </button>`;
    }).join('')}
    <button class="pz-btn sec" onclick="coachVolverDeElegir()">← Volver</button>
  </div>`;
}

// RC-107 (v114): este «Volver» abría la portada con la partida viva, y «Continuar» → «Empezar»
// creaba otra encima. Con partida se vuelve a la agencia, con uno de los atletas que ya llevas.
window.coachVolverDeElegir=()=>{
  const i=(G.coachRoster||[]).findIndex(s=>s&&s.coachAthlete);
  if(i<0&&!G.carreraVida){G.screen='modeSelect';render();return;}
  if(i>=0)loadCoachSlot(i);
  coachVaAlInicio();render();
};
// Primer día con un atleta: su hueco, a cero. Lo usan el fichaje y la Carrera de Vida (RC-109, v115), que se
// lo saltaba y dejaba el primer año sin objetivo ni patrocinadores.
function estrenaAtleta(a){
  G.coachAthlete=cloneSlotValue({...a,monthlyFee:a.monthlyFee||250,currentStats:{...(a.currentStats||a.baseStats)}});
  G.coachYear=Math.max(G.year,G.coachYear||0);
  G.coachTrust=60;G.coachSeason=1;G.coachEarnings=0;G.coachEarningsIni=0;G.coachLiquidada=false;G.coachInjurySequel={};
  G.coachSelectedRaces=[];G.coachRaceIdx=0;G.coachRaceResults=[];
  G.coachBodyLoad=0;G.coachLastTraining=null;G.coachRaceData=null;
  G.coachRaceAnimIdx=0;G.coachRaceAidPaused=false;
  G.coachNemesis=null;G.coachPendingEvent=null;G.coachLastDialogue=null;
  G.coachDayCondition=null;G.coachRaceEventPending=null;G.coachEventLog=[];
  G.coachGels=3;G.coachGelsUsed=0;G.coachRadioUsed={};G.coachAidExtras={};G.coachPreRaceBlock=null;
  G.coachSeasonObjective=null;G.coachInjury=null;G.coachSponsors=[];G.coachSponsorPool=null;G.coachRadioWindowOpen=false;
  G._coachSlotNotifs=[];
  // T100 (v88): aquí se reseteaban las 20 claves del atleta menos esta, que hacía
  // `G.coachDecisionLog=G.coachDecisionLog||[]` y por tanto heredaba el log del
  // atleta anterior: sus decisiones aparecían en el historial del recién fichado.
  G.coachEmotionalState='fresco';G.coachDecisionLog=[];
  G.coachCuenta={};G.coachDuros=0;G.coachPromesa=false;
  generateCoachSeasonObjective();
  generateCoachSponsorPool();
  saveCoachSlot();
}
window.doCoachSelect=id=>{
  const a=(G.coachPool||[]).find(x=>x.id===id);
  if(!a)return;
  estrenaAtleta(a);
  // RC-108 (v115): si el de toda la vida ya no está contigo, la historia sigue con el nuevo
  if(G.carreraVida&&G.lifecyclePhase==='overlap'&&!G.coachRoster.some(s=>s&&s.coachAthlete&&s.coachAthlete.id===G.lifeAthlete?.id))
    G.lifeAthlete=cloneSlotValue(G.coachAthlete);
  if(!G.coachTrainerStyle){G.screen='coachStyleSelect';autoSave();render();return;}
  coachVaAlInicio();
  autoSave();render();
};

// Paso 6 de la dirección visual (2026-10-30): tipo Decisión; efectos en línea (+ verde, − rojo).
function renderCoachStyleSelect(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const sel=G._pendingTrainerStyle||null;
  const ef=(v,txt,inv)=>{const k=inv?-v:v;return`<span class="${k>0?'pz-mas':k<0?'pz-menos':''}">${v>=0?'+':''}${v}${txt}</span>`;};   // inv: menos carga es bueno
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">¿Cómo entrenas?</div>
    <p class="pz-sub">Se elige una vez, y se nota en cada entreno.</p>
    ${Object.entries(TRAINER_STYLES).map(([id,s])=>`<button class="pz-opcion${sel===id?' sel':''}" onclick="G._pendingTrainerStyle='${id}';render()">
      <b>${s.label}</b><div class="pz-efectos" style="margin-bottom:4px">${s.desc}</div>
      <div class="pz-efectos">${[ef(s.trustMod,' confianza/carrera'),ef(s.bodyLoadMod,' carga',true),ef(s.perfMod,' % rendimiento'),s.trainingBonus?`<span class="pz-mas">↑ ${s.trainingBonus}</span>`:'',s.trainingPenalty?`<span class="pz-menos">↓ ${s.trainingPenalty}</span>`:''].filter(Boolean).join(' · ')}</div>
    </button>`).join('')}
    <button class="pz-btn" style="margin-top:10px;${!sel?'opacity:0.4;pointer-events:none':''}" onclick="doConfirmTrainerStyle()">Este es mi estilo →</button>
    <button class="pz-btn sec" onclick="coachVolverDeEstilo()">← Volver</button>
  </div>`;
}

// En la Carrera de Vida no se viene de elegir candidato (RC-109)
window.coachVolverDeEstilo=()=>{
  G._pendingTrainerStyle=null;
  if((G.coachPool||[]).length){G.screen='coachSelect';render();return;}
  if(G.carreraVida&&G.lifecyclePhase==='overlap'){goToRunnerFromOverlap();return;}
  G.screen=G.carreraVida?'coachIntro':'modeSelect';render();
};
window.doConfirmTrainerStyle=()=>{
  if(!G._pendingTrainerStyle)return;
  G.coachTrainerStyle=G._pendingTrainerStyle;
  G._pendingTrainerStyle=null;
  showToast(`Tu estilo: ${TRAINER_STYLES[G.coachTrainerStyle].label}`);
  (G.coachRoster||[]).forEach(s=>{if(s)s.coachTrainerStyle=G.coachTrainerStyle;});   // RC-109: uno para todos tus atletas
  if(G.carreraVida&&!(G.coachPool||[]).length){G.screen='coachHome';G.activeTab='game';}else coachVaAlInicio();
  autoSave();render();
};


// RC-59 (v115): el relevo del año se cuenta al empezar temporada; solo salía en el Diario, que de entrenador no se ve
function relevoHTML(){
  if(!G.carreraVida||G.lifecyclePhase!=='coach'||(G.coachSelectedRaces||[]).length)return '';
  const r=Object.entries(G.rivalRetirements||{}).find(([,x])=>x&&x.year===G.year&&x.child);
  if(!r)return '';
  const [padre,{child:h}]=r;
  return `<div class="pz-tarjeta"><span class="pz-etiqueta fam-gente">Relevo generacional</span>
    <div style="margin-top:4px"><b>${esc(padre)}</b> cuelga las zapatillas${h.parentWins>0?`. Te ganó ${h.parentWins} ${h.parentWins===1?'vez':'veces'}`:''}. Su ${h.chica?'hija':'hijo'} ${esc(h.name.split(' ')[0])} empieza a entrenar.</div></div>`;
}
function renderCoachHome(){
  const el=$main();
  const a=G.coachAthlete;
  if(!a){G.screen='coachSelect';render();return;}
  const pl=etiqueta(PERSONALITY_LABEL[a.personality],a);
  const racesSelected=(G.coachSelectedRaces||[]).length>0;
  const allDone=racesSelected&&G.coachRaceIdx>=(G.coachSelectedRaces||[]).length;
  const nextRace=racesSelected?(G.coachSelectedRaces||[])[G.coachRaceIdx]:null;
  const umbral=coachUmbralRuptura();   // C-35 (v116): avisaba por debajo de 30 y se iba por debajo de 40
  const trustColor=G.coachTrust>=60?'var(--pos)':G.coachTrust>=umbral?'var(--avi-bar)':'var(--neg)';
  const trustLabel=G.coachTrust>=80?'Excelente':G.coachTrust>=60?'Buena':G.coachTrust>=umbral?'Tensa':'Crítica';
  const results=G.coachRaceResults||[];
  markNotifsRead();

  // Build slot tabs
  saveCoachSlot(); // T111/T112 (v92): una vez antes de pintar, no una por slot
  const roster=G.coachRoster||[];
  const activeIdx=G.coachActiveIdx||0;
  const filledSlots=roster.filter(s=>s&&s.coachAthlete).length;
  const slot1Unlocked=coachSlotUnlocked(1);
  const slot2Unlocked=coachSlotUnlocked(2);
  const tabsHtml=`
    <div class="slot-tabs" style="margin-bottom:14px">
      ${roster.map((s,i)=>{
        if(!s||!s.coachAthlete)return'';
        const notifs=coachSlotNotifCount(i);
        const isActive=i===activeIdx;
        return`<button class="slot-tab ${isActive?'active':''}" onclick="switchCoachSlot(${i})">
          ${s.coachAthlete.flag} ${esc(s.coachAthlete.name.split(' ')[0])}
          ${notifs>0&&!isActive?`<span class="notif-dot"></span>`:''}
        </button>`;
      }).join('')}
      ${filledSlots<2&&slot1Unlocked?`<button class="slot-tab" onclick="addCoachSlot()" style="border-style:dashed;color:var(--acc)">+ Atleta</button>`:''}
      ${filledSlots===2&&slot2Unlocked?`<button class="slot-tab" onclick="addCoachSlot()" style="border-style:dashed;color:var(--acc)">+ Atleta</button>`:''}
    </div>`;

  // Paso 6 de la dirección visual (2026-10-30): tipo Hub de modo: el atleta como cabecera (con sus
  // slots), confianza como barra, lesión y objetivo como diagnósticos y el evento pendiente
  // resaltado en familia gente. Estilo, rasgo, personalidad y estado en chips neutros.
  const fila=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
  const st=G.coachTrainerStyle?TRAINER_STYLES[G.coachTrainerStyle]:null;
  const mio=coachRasgo().t,aviso=coachAvisoRasgo();   // RC-200 (v117)
  const es=etiqueta(EMOTIONAL_STATES[G.coachEmotionalState||'fresco'],G.coachAthlete);
  const lesion=G.coachInjury&&G.coachInjury.racesLeft>0;
  const adelantado=coachAdelantado();   // RC-56 (v115)
  el.innerHTML=`<div class="pz">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <button class="pz-btn sec" style="width:auto;padding:6px 12px;margin:0" onclick="G.screen='coachHub';render()">${coachAtletasVivos().length>1?'← Tus atletas':'← Tu agencia'}</button>
      <span class="pz-efectos">Reputación de entrenador <b class="pz-num">${G.coachReputation||0}/100</b></span>
    </div>
    ${filledSlots>1?tabsHtml:''}
    <div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px">
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:28px">${a.flag}</span>
        <span class="pz-fila-txt"><span class="pz-titulo" style="font-size:22px;margin:0">${esc(a.name)}</span><div class="pz-efectos">Temporada ${G.coachSeason} · ${specDe(a.spec,a)}</div></span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${coachChip(pl.label)}${coachChip(es.label,es.desc)}${st?coachChip(st.label):''}${mio?coachChip(mio.label,mio.desc):''}</div>
      <div style="display:flex;justify-content:space-between;margin:12px 0 4px"><span class="pz-label">Confianza del atleta</span><span class="pz-num">${G.coachTrust}/100 · ${trustLabel}</span></div>
      <div class="pz-barra"><div class="pz-relleno" style="width:${G.coachTrust}%;background:${trustColor}"></div></div>
      ${G.coachTrust<umbral?`<div class="pz-diag menos" style="margin-top:6px"><b>Se le está acabando la confianza.</b> Si termina la temporada por debajo de ${umbral}, no renueva.</div>`:''}
    </div>
    ${fichaHTML('co_confianza')}
    ${coachEncajeHTML(G)}
    ${aviso?`<div class="pz-diag ojo">${aviso}</div>`:''}
    ${results.length&&results[results.length-1].delegated&&G.coachLastDialogue?`<div class="pz-diag"><b>De la carrera que delegaste:</b> ${G.coachLastDialogue}</div>`:''}
    ${coachAtletasVivos().length===1&&coachHuecoLibre()?`<button class="pz-opcion sin-check" onclick="G.screen='coachHub';render()"><b>Tienes sitio para otro atleta →</b><div class="pz-efectos">Se busca en tu agencia, cuando quieras</div></button>`:''}
    ${relevoHTML()}
    ${coachSeRetira()?`<div class="pz-diag ojo"><b>Última temporada.</b> Tiene ${a.age} años y al acabarla se retira.</div>`:''}
    ${G.coachPendingEvent?`<button class="pz-opcion sin-check fam-gente" style="border-color:var(--gente);border-width:1.5px" onclick="G.screen='coachEvent';render()">
      <span class="pz-etiqueta fam-gente">Quiere hablar contigo</span>
      <b style="display:block;margin-top:4px">${G.coachPendingEvent.title} →</b>
    </button>`:''}
    ${lesion?`<div class="pz-diag menos"><b>${G.coachInjury.label}</b> · ${G.coachInjury.racesLeft} carrera${G.coachInjury.racesLeft!==1?'s':''} de baja. ${G.coachInjury.desc}</div>`:''}
    ${coachSecuelaTxt()?`<div class="pz-diag"><b>Secuela:</b> ${coachSecuelaTxt()}. Vuelve poco a poco con cada carrera, y la mitad en invierno.</div>`:''}
    ${G.coachSeasonObjective?`<div class="pz-diag ${G.coachSeasonObjective.met?'mas':''}"><b>Objetivo de ${esc(a.name)}${G.coachSeasonObjective.met?' (cumplido)':''}:</b> ${G.coachSeasonObjective.label}. <i>${gen(G.coachSeasonObjective.desc,a)}</i></div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Temporada</div>
    <div class="pz-tarjeta">
      <div>${adelantado?`Temporada cerrada. La del año ${coachYearDe(G)} empieza cuando cierres la de tus carreras.`
        :!racesSelected?'Aún no has planificado el calendario de esta temporada.'
        :allDone?`Temporada completa: ${results.filter(r=>!r.dnf).length} de ${results.length} carreras terminadas.`
        :`${G.coachRaceIdx}/${(G.coachSelectedRaces||[]).length} carreras. Próxima: <b>${esc(nextRace?.name||'—')}</b>`}</div>
      ${G.coachBodyLoad>70?`<div class="pz-diag ojo" style="margin-top:6px">Lleva un ${Math.round(G.coachBodyLoad)} % de carga: le vendría bien un bloque de recuperación.</div>`:''}
    </div>
    ${adelantado?`<button class="pz-btn" onclick="goToRunnerFromOverlap()">Volver a tu temporada →</button>`
    :allDone?`<button class="pz-btn" onclick="doCoachVerBalance()">Ver balance de temporada →</button>`
    :!racesSelected?`<button class="pz-btn" onclick="G.screen='coachCalendar';G.activeTab='calendar';render()">Planificar carreras de la temporada</button>
      ${(G.coachSponsorPool||[]).length>0&&(G.coachSponsors||[]).length<2?`<button class="pz-btn sec" onclick="G.screen='coachSponsors';render()">Negociar patrocinadores del atleta (${(G.coachSponsorPool||[]).length} oferta${(G.coachSponsorPool||[]).length!==1?'s':''})</button>`:''}`
    :`${coachYaEntreno()?`<div class="pz-diag">Entreno hecho: <b>${G.coachLastTraining.blockName}</b>. El siguiente, después de la carrera.</div>`
        :`<button class="pz-btn sec" onclick="G.screen='coachTraining';render()">Proponer bloque de entrenamiento</button>`}
      ${lesion?`<div class="pz-diag ojo">Con esta lesión no puede correr. Si os saltáis <b>${esc(nextRace?.name||'la próxima')}</b>, descansa y le queda una carrera menos de baja.</div>
        <button class="pz-btn" onclick="doCoachSaltarCarrera()">Saltar la carrera y descansar →</button>`
      :`<button class="pz-btn" onclick="doCoachStartRace()">Ir a la carrera: ${esc(nextRace?.name||'siguiente')}</button>`}`}
    ${G.coachNemesis&&G.coachNemesis.wins>=2?`<div class="pz-diag ojo" style="margin-top:8px"><b>${esc(G.coachNemesis.name)}</b> lleva ${G.coachNemesis.wins} carreras por delante de ${esc(a.name)}.</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">El dinero de este año</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${fila('Honorarios',`${fmtEur(a.monthlyFee||250)}/mes`)}
      ${fila('Cobrado esta temporada',fmtEur((G.coachEarnings||0)-(G.coachEarningsIni||0),true),'pz-mas')}
    </div>
    ${adelantado?'':'<p class="pz-efectos">Cada carrera, un mes y tu parte del premio. Al cerrar el año entran los meses que falten y los patrocinadores.</p>'}
    ${results.length>0?`<div class="pz-label" style="margin:14px 0 6px">Resultados de este año</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${results.map((r,i)=>fila(esc(r.raceName||'Carrera '+(i+1)),coachResTxt(r),r.dnf?'pz-menos':'')).join('')}
    </div>`:''}
  </div>`;
}

// RC-114 (v116): recomendaba «Subida específica», que no existe. Lo que sube la subida es el volumen.
function coachBloqueRecomendado(race){
  if(G.coachBodyLoad>70||(G.coachInjury&&G.coachInjury.racesLeft>0))return 'recuperacion';
  if(!race)return null;
  const km=t=>(race.segs||[]).filter(s=>s.type===t).reduce((a,s)=>a+s.km,0);
  if(km('climb')/race.km>0.35||race.km>=40)return 'volumen';
  return km('descent')/race.km>0.3?'tecnico':'velocidad';
}
// RC-14 (v116): uno por carrera. Se podían encadenar diez y acabar el primer año con 98 en todo.
function coachYaEntreno(){return !!G.coachLastTraining&&G.coachLastTraining.idx===(G.coachRaceIdx||0);}
const COACH_BLOQUES_LESION=['recuperacion','cruzado','taper'];
const COACH_CARGA_BLOQUE={volumen:15,velocidad:12,tecnico:10,recuperacion:-10,taper:-15,cruzado:4};
function coachEsDuro(id){return (COACH_CARGA_BLOQUE[id]||0)>=10;}
function coachCargaDe(id){return (COACH_CARGA_BLOQUE[id]??8)+(coachEsDuro(id)?coachRasgo().ef.cargaDuro||0:0);}
// Lo que suma un bloque de media, con lo tuyo dentro: [[stat, puntos], …]
function coachEfectosBloque(b){
  const st=TRAINER_STYLES[G.coachTrainerStyle]||{},E=COACH_ENTRENO,mio=1+(coachEsDuro(b.id)?coachRasgo().ef.duro||0:0);
  return Object.entries(b.effects).filter(([,v])=>v!==0)
    .map(([k,v])=>[k,v*E.escala*(v>0&&st.trainingBonus===k?1+E.estilo:v>0&&st.trainingPenalty===k?1-E.estilo:1)*(v>0?mio:1)]);
}
// Los decimales se guardan para la siguiente vez, como en Clásico (trainingCarry). Devuelve lo que ha subido.
function coachSumaStat(a,k,v){
  const pico=a.pico||(a.pico={}),raw=v+(pico[k]||0),n=Math.round(raw),antes=a.currentStats[k];
  pico[k]=raw-n;a.currentStats[k]=Math.max(10,Math.min(100,antes+n));
  return a.currentStats[k]-antes;
}
// Un Ganador, tras un podio: el siguiente entreno rinde más
function coachTiron(){const u=(G.coachRaceResults||[]).slice(-1)[0];return u&&!u.dnf&&u.pos<=3?coachRasgo().ef.tiron||0:0;}
// C-19 (v116): en el solapamiento, las horas que le dedicas son lo que rinden sus entrenos
function coachHorasEff(){
  if(!(G.carreraVida&&G.lifecyclePhase==='overlap'))return 1;
  const h=horasAtleta();return h>=10?1:h>=5?0.85:h>=2?0.7:0.5;
}
function renderCoachTraining(){
  const el=$main();
  const a=G.coachAthlete;
  if(coachYaEntreno()){G.screen='coachHome';render();return;}
  const pl=etiqueta(PERSONALITY_LABEL[a.personality],a);
  const nextRace=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  const nextQ=nextRace?.quarter||1;

  const recKey=coachBloqueRecomendado(nextRace),recLabel=TRAINING_BLOCKS.find(b=>b.id===recKey)?.name||'';
  const baja=G.coachInjury&&G.coachInjury.racesLeft>0;

  // Quarter races summary
  const qRaces=(G.coachSelectedRaces||[]).filter(r=>r.quarter===nextQ);
  const MONTH_NAMES=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión (como el Entreno de Clásico):
  // carreras del trimestre en filas con su nivel, perfil, consejo y bloques como pz-opcion con
  // efectos en línea; los avisos del contexto como diagnósticos.
  const warnings=(()=>{
      // Warn about reduced effectiveness based on context
      const ev=G.coachPendingEvent;
      const load=G.coachBodyLoad||0;
      const pers=a.personality;
      const warnings=[];
      if(ev){
        if(ev.id==='family_stress')warnings.push({type:'ojo',msg:`${esc(a.name)} tiene un problema en casa y no lo habéis hablado. El bloque rinde un 30 % menos.`});
        if(ev.id==='overtraining_signal')warnings.push({type:'menos',msg:`${esc(a.name)} duerme mal y le pesan las piernas. Volumen, velocidad y técnico le cargan 5 puntos más.`});
        if(ev.id==='doubt_crisis')warnings.push({type:'ojo',msg:`${esc(a.name)} duda de todo estos días. El entreno puede salir muy bien o muy mal.`});
        if(ev.id==='injury_scare')warnings.push({type:'ojo',msg:`Hay una molestia. Volumen y velocidad le cargan 6 puntos más.`});
      }
      if(pers==='quemado'&&load>60)warnings.push({type:'ojo',msg:`Con la carga que lleva es más fácil que hoy no aparezca al entrenamiento.`});
      if(pers==='motivado'&&(G.coachRaceResults||[]).slice(-1)[0]?.dnf)warnings.push({type:'ojo',msg:`Viene de un abandono. Se va a pasar para compensar: 5 puntos más de carga.`});
      if(load>80)warnings.push({type:'menos',msg:`Lleva un ${Math.round(load)} % de carga. Hoy, solo recuperación o descarga.`});
      if(baja)warnings.push({type:'menos',msg:'Con la lesión solo puede hacer trabajo suave: recuperación, cruzado o descarga.'});
      const mio=coachRasgo().ef;   // RC-200 (v117)
      if(mio.repite&&G.coachDuros>=1)warnings.push({type:'ojo',msg:`Viene de un bloque duro. Otro seguido le cuesta ${-mio.repite} de confianza.`});
      if(coachTiron())warnings.push({type:'mas',msg:`Viene de un podio y se lo recuerdas: hoy rinde un ${coachPc(coachTiron())} más.`});
      if(coachHorasEff()<1)warnings.push({type:'ojo',msg:`Le dedicas ${G.lifeAthleteHours||0} h a la semana: sus entrenos rinden al ${Math.round(coachHorasEff()*100)} %. Se cambia en tu bloque de entrenamiento.`});
      return warnings.map(w=>`<div class="pz-diag ${w.type}">${w.msg}</div>`).join('');
  })();
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">Proponer entrenamiento</div>
    <p class="pz-sub"><b>${esc(a.name)}</b> · temporada ${G.coachSeason}</p>
    ${nextRace?`<div class="pz-label" style="margin:8px 0 6px">Carreras del ${TRIMESTRES[nextQ]}</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${qRaces.map(r=>{const isNext=r.id===nextRace.id;
        return`<div class="pz-fila"><span class="pz-fila-txt">${isNext?'<b>→ ':''}${esc(r.name)}${isNext?'</b>':''}<div class="pz-efectos">${MONTH_NAMES[(r.month||1)-1]} · ${dondeEs(r)}${r.type} · ${r.km} km · ${raceDesnivel(r)}${isNext?' · próxima':''}</div></span>${nivelTag(r.tier,TIER_LABEL_RACE[r.tier])}</div>`;}).join('')}
    </div>
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">${esc(nextRace.name)}</div>
      <div id="coach-train-prof-wrap">${profSvg(nextRace,-1,'preview',0,'coach-train')}</div>
      <div id="coach-train-prof-info" data-sel="-1" style="min-height:16px">${profSegInfo(nextRace,null,'preview',0)}</div>
      ${profLeyenda(false)}
    </div>
    ${recLabel?consejoHTML('coach_rec_bloque',`Para este recorrido, ${recLabel.toLowerCase()}.`,''):''}`:''}
    <div class="pz-diag"><b>${pl.label}:</b> ${pl.desc}</div>
    ${warnings}
    <div class="pz-label" style="margin:14px 0 6px">Elige bloque</div>
    ${TRAINING_BLOCKS.filter(b=>!baja||COACH_BLOQUES_LESION.includes(b.id)).map(b=>{
      const isRec=b.id===recKey,carga=coachCargaDe(b.id);
      const isSel=G.coachTrainingSelected===b.id;
      return`<button class="pz-opcion${isSel?' sel':''}" onclick="G.coachTrainingSelected='${b.id}';render()">
        <b>${b.name}</b>${isRec?' <span class="pz-chip" style="margin:0 0 0 4px;background:var(--acc-t)">Recomendado</span>':''}
        <div class="pz-efectos">${b.desc}</div>
        <div class="pz-efectos">${coachEfectosBloque(b).map(([k,v])=>`<span class="${v>0?'pz-mas':'pz-menos'}">${v>0?'+':'−'}${String(Math.abs(Math.round(v*10)/10)).replace('.',',')} ${statTxt(k)}</span>`).join(' · ')} · <span class="${carga>0?'pz-menos':'pz-mas'}">${carga>0?'+':'−'}${Math.abs(carga)} carga</span></div>
      </button>`;
    }).join('')}
    ${G.coachTrainingSelected
      ?`<button class="pz-btn" style="margin-top:10px" onclick="doCoachTraining(G.coachTrainingSelected)">Proponerle ${(TRAINING_BLOCKS.find(b=>b.id===G.coachTrainingSelected)?.name||'').toLowerCase()} →</button>`
      :`<p class="pz-efectos" style="text-align:center;margin-top:8px">Toca un bloque para seleccionarlo</p>`}
    <button class="pz-btn sec" onclick="G.coachTrainingSelected=null;G.screen='coachHome';render()">← Volver sin entrenar aún</button>
  </div>`;

  // Attach profile tap handlers after render
  if(nextRace){
    setTimeout(()=>{
      const svg=document.getElementById('prof-svg-coach-train');   // T106 (v93)
      if(!svg)return;
      svg.querySelectorAll('rect[data-seg]').forEach(r=>{
        const h=()=>{
          const si=parseInt(r.dataset.seg);
          const info=document.getElementById('coach-train-prof-info');
          const wrap=document.getElementById('coach-train-prof-wrap');
          if(!info||!wrap)return;
          const cur=info.dataset.sel;
          const next=cur==si?-1:si;
          info.dataset.sel=next;
          info.innerHTML=profSegInfo(nextRace,next>=0?next:null,'preview',0);
          wrap.innerHTML=profSvg(nextRace,next>=0?next:-1,'preview',0,'coach-train');
          // re-attach
          renderCoachTraining._reattach&&renderCoachTraining._reattach();
        };
        r.addEventListener('click',h);r.addEventListener('touchend',e=>{e.preventDefault();h();});
      });
    },0);
  }
}

window.doCoachTraining=blockId=>{
  const a=G.coachAthlete;
  const block=TRAINING_BLOCKS.find(b=>b.id===blockId);
  if(!block||coachYaEntreno()||(G.coachInjury&&G.coachInjury.racesLeft>0&&!COACH_BLOQUES_LESION.includes(blockId)))return;
  const ev=G.coachPendingEvent?.id,duro=coachEsDuro(blockId),lesion=G.coachInjury&&G.coachInjury.racesLeft>0;
  let actualBlockId=blockId,reactionMsg='',trustDelta=0,effMult=1.0,cargaExtra=0;
  switch(a.personality){
    case'rebelde':
      if(!lesion&&Math.random()<0.30){
        actualBlockId=['volumen','velocidad'].find(b=>b!==blockId)||blockId;
        reactionMsg=`«Esto me lo sé.» Cambia el plan sin avisarte.`;
        trustDelta=-1;effMult=1.1;
      } else {reactionMsg=`Tuerce el gesto, pero esta vez hace lo que habíais dicho.`;trustDelta=+1;}
      break;
    case'motivado':{
      const lr=(G.coachRaceResults||[]).slice(-1)[0];
      if(lr&&lr.pos<=5&&!lr.dnf){reactionMsg=`Aún le dura la carrera del domingo. No hay quien le pare.`;effMult=1.25;trustDelta=+2;}
      else{reactionMsg=`Sale demasiado fuerte. Las dos últimas series no llegan.`;effMult=0.85;trustDelta=+1;cargaExtra=duro?(lr&&lr.dnf&&!lr.baja?5:2):0;}
      break;}
    case'obediente':
      reactionMsg=`Hace el plan tal como se lo diste. Ni una serie más.`;effMult=1.0;trustDelta=+1;break;
    case'perfeccionista':
      if((G.coachTrust??60)>=75){
        reactionMsg=`Se ha apuntado cada ritmo en la mano. Los clava.`;
        effMult=1.3;trustDelta=+1;
      } else {
        reactionMsg=`Pregunta por qué antes de cada serie. Alguna no la hace.`;
        effMult=0.85;trustDelta=0;
      }
      break;
    case'quemado':
      // C-27 (v116): con confianza se recupera («con el tiempo»), y la carga alta le aleja
      if(Math.random()<((G.coachTrust??60)>=75?0.08:0.25)+(G.coachBodyLoad>60?0.15:0)){reactionMsg=`Hoy no viene. Un mensaje: «Mañana hablamos».`;effMult=0;trustDelta=-2;}
      else if((G.coachTrust??60)>=75){reactionMsg=`Llega antes que tú. No dice nada, pero hacía tiempo que no pasaba.`;effMult=0.9;trustDelta=+1;}
      else{reactionMsg=`Entrena mirando el suelo. No está aquí.`;effMult=0.65;trustDelta=+1;}
      break;
  }
  const usedBlock=TRAINING_BLOCKS.find(b=>b.id===actualBlockId)||block;
  // Lo que tenga pendiente contigo también entrena (lo avisa la pantalla)
  if(ev==='family_stress')effMult*=0.7;
  if(ev==='doubt_crisis'&&effMult>0)effMult*=0.6+Math.random()*0.6;
  if(ev==='overtraining_signal'&&duro)cargaExtra+=5;
  if(ev==='injury_scare'&&['volumen','velocidad'].includes(actualBlockId))cargaExtra+=6;
  effMult*=coachHorasEff()*(1+coachTiron());
  const sube=[],H=COACH_HUELLA,repite=coachRasgo().ef.repite||0;
  // Tu huella es lo que propones, no lo que cambie por su cuenta; con lesión, lo suave no se elige
  if(duro)coachApunta('exigente',H.duro+(G.coachBodyLoad>=H.carga?H.duroCargado:0));
  else if(!lesion&&COACH_CARGA_BLOQUE[blockId]<0)coachApunta('protector',G.coachBodyLoad>=H.carga?H.suaveCargado:H.suave);   // descansar cuando va cargado es sentido común
  if(effMult>0){
    coachEfectosBloque(usedBlock).forEach(([k,v])=>{
      if(a.currentStats[k]===undefined)return;
      const n=coachSumaStat(a,k,v*effMult);
      if(n)sube.push([k,n]);
    });
    G.coachBodyLoad=Math.max(0,Math.min(100,(G.coachBodyLoad||0)+coachCargaDe(actualBlockId)+cargaExtra));
    if(coachEsDuro(actualBlockId)){if(G.coachDuros>=1)trustDelta+=repite;G.coachDuros=(G.coachDuros||0)+1;}
    else G.coachDuros=0;
  }
  trustDelta=coachConfia(trustDelta);
  G.coachLastTraining={idx:G.coachRaceIdx||0,blockId:actualBlockId,blockName:usedBlock.name,effMult,reactionMsg,trustDelta,sube};
  G.coachTrainingSelected=null;
  G.screen='coachTrainingReaction';autoSave();render();
};

// Paso 6 de la dirección visual (2026-10-30): tipo Evento de familia gente: la reacción del atleta.
function renderCoachTrainingReaction(){
  const el=$main();
  const lt=G.coachLastTraining;
  const a=G.coachAthlete;
  if(!lt){G.screen='coachHome';render();return;}
  el.innerHTML=`<div class="pz">
    <span class="pz-etiqueta fam-gente">Reacción del atleta</span>
    <div class="pz-titulo">${esc(a.name)}</div>
    <p style="font-style:italic;line-height:1.6">${lt.reactionMsg}</p>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${lt.effMult>0
        ?`<div class="pz-fila"><span class="pz-fila-txt">Bloque</span><span class="pz-fila-dato">${lt.blockName}</span></div>
          <div class="pz-fila"><span class="pz-fila-txt">Ha rendido</span><span class="pz-fila-dato">${Math.round(lt.effMult*100)} %</span></div>
          <div class="pz-fila"><span class="pz-fila-txt">Mejora</span><span class="pz-fila-dato">${(lt.sube||[]).length?lt.sube.map(([k,v])=>`<span class="${v>0?'pz-mas':'pz-menos'}">${v>0?'+':'−'}${Math.abs(v)} ${statTxt(k)}</span>`).join(' · '):'Aún no se nota'}</span></div>`
        :`<div class="pz-fila"><span class="pz-fila-txt pz-menos">No ha entrenado.</span></div>`}
      <div class="pz-fila"><span class="pz-fila-txt">Confianza</span><span class="pz-fila-dato"><span class="${lt.trustDelta>=0?'pz-mas':'pz-menos'}">${lt.trustDelta>=0?'+':'−'}${Math.abs(lt.trustDelta)}</span> → ${G.coachTrust}/100</span></div>
    </div>
    ${G.coachBodyLoad>70?`<div class="pz-diag ojo">Lleva un ${Math.round(G.coachBodyLoad)} % de carga. Otro bloque duro puede acabar en lesión.</div>`:''}
    <button class="pz-btn" style="margin-top:12px" onclick="G.screen='coachHome';render()">Continuar →</button>
  </div>`;
}

// Lo que se puede correr esta temporada
function coachCarrerasDisponibles(){return RACES_DB.filter(r=>!(G.coachSeason<=1&&(r.tier==='elite'||(r.reqRanking||999)<25)));}
// Ceder a «¿por qué no me dejas correr…?»: la dura que entra y, si el año está lleno, la más floja que sale
function coachCambioDura(){
  const sel=G.coachSelectedRaces||[],l=coachCarrerasDisponibles().filter(r=>coachEsDura(r)&&r.month>coachMesCorrido()&&!sel.some(x=>x.id===r.id));
  const entra=l.find(r=>r.tier==='nacional')||l[0];if(!entra)return null;
  if(sel.length<4)return {entra,sale:null};
  const quedan=sel.slice(G.coachRaceIdx||0),sale=quedan.find(r=>r.tier==='local')||quedan.find(r=>!coachEsDura(r));
  return sale?{entra,sale}:null;
}
function renderCoachCalendar(){
  const el=$main();
  const a=G.coachAthlete;
  if(!a){G.screen='coachSelect';render();return;}
  const selIds=(G.coachSelectedRaces||[]).map(r=>r.id),corridas=selIds.slice(0,G.coachRaceIdx||0),mes=coachMesCorrido();
  const maxRaces=4;
  const available=coachCarrerasDisponibles(),ra=coachRasgo(),choca=ra.rel==='choca'&&ra.t.id==='protector';
  // Paso 6 de la dirección visual (2026-10-30): tipo Lista (como el Calendario de Clásico).
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">Calendario del atleta</div>
    <p class="pz-sub">${esc(a.name)} · Temporada ${G.coachSeason} · hasta ${maxRaces} carreras</p>
    ${corridas.length?'<div class="pz-diag">Con el año empezado solo se cambian las carreras que quedan por delante.</div>':''}
    ${selIds.length>=maxRaces?`<div class="pz-diag mas">Calendario completo: ${maxRaces} de ${maxRaces}.</div>`:''}
    ${choca?`<div class="pz-diag ojo"><b>Con tu forma de entrenar, chocáis.</b> ${ra.por} <span class="pz-menos">−${-ra.conf} confianza por carrera</span></div>`:''}
    ${QUARTERS.map(q=>{
      const qRaces=available.filter(r=>r.quarter===q.n);
      if(!qRaces.length)return'';
      return`<div class="pz-label" style="margin:14px 0 6px">${q.label} · ${q.months}</div>
        ${qRaces.map(r=>{
          const isSel=selIds.includes(r.id);
          const hecha=corridas.includes(r.id),pasada=!hecha&&r.month<=mes;
          const isFull=(selIds.length>=maxRaces&&!isSel)||pasada||hecha;
          return`<button class="pz-opcion${isSel?' sel':''}${isFull?' pz-bloqueado':''}" ${isFull?'':`onclick="doCoachToggleRace('${r.id}')"`}>
            <span style="float:right">${nivelTag(r.tier,TIER_LABEL_RACE[r.tier])}</span><b>${r.name}</b>
            <div class="pz-efectos">${r.monthName} · ${dondeEs(r)}${r.type} · premio <span class="pz-num">${fmtEur(r.prize)}</span>${hecha?' · ya corrida':pasada?' · ese mes ya pasó':''}</div>
          </button>`;
        }).join('')}`;
    }).join('')}
    ${selIds.length>0
      ?`<button class="pz-btn" style="margin-top:10px" onclick="doCoachConfirmCalendar()">Confirmar (${plural(selIds.length,'carrera','carreras')}) →</button>`
      :`<p class="pz-efectos" style="text-align:center;margin-top:8px">Elige al menos una carrera.</p>`}
    <button class="pz-btn sec" onclick="G.screen='coachHome';G.activeTab='game';render()">← Volver</button>
  </div>`;
}
// RC-113 (v116): el mes de la última carrera corrida. De ahí para atrás no se toca nada: añadir enero en marzo
// hacía repetir marzo, y era la única salida con el atleta lesionado (RC-13).
function coachMesCorrido(){return G.coachRaceIdx>0?(G.coachSelectedRaces||[])[G.coachRaceIdx-1]?.month||0:0;}
window.doCoachToggleRace=id=>{
  const race=RACES_DB.find(r=>r.id===id);if(!race||race.month<=coachMesCorrido())return;
  if(!G.coachSelectedRaces)G.coachSelectedRaces=[];
  const idx=G.coachSelectedRaces.findIndex(r=>r.id===id);
  if(idx>=0)G.coachSelectedRaces.splice(idx,1);
  else if(G.coachSelectedRaces.length<4)G.coachSelectedRaces.push(race);
  G.coachSelectedRaces.sort((a,b)=>a.month-b.month);
  autoSave();render();
};
window.doCoachConfirmCalendar=()=>{
  if(!(G.coachSelectedRaces||[]).length)return;
  G.screen='coachHome';G.activeTab='game';autoSave();render();
};

// v98 (CR-81): la condición del día se sorteaba al pintar la precarrera. Se sortea aquí, al
// empezar la carrera, justo antes de pintar: la misma tirada en el mismo orden.
function coachRollDayCondition(){
  const dc=COACH_DAY_CONDITIONS[Math.floor(Math.random()*COACH_DAY_CONDITIONS.length)];
  // Estado emocional modifica los mods del día de carrera
  const es=G.coachEmotionalState||'fresco';
  let modDc={...dc};
  if(es==='confiado'){modDc.energyMod=(modDc.energyMod||0)+4;modDc.legsMod=(modDc.legsMod||0)+3;modDc.text=modDc.text+' Y se le nota la confianza.';}
  else if(es==='quemado'){modDc.energyMod=(modDc.energyMod||0)-6;modDc.legsMod=(modDc.legsMod||0)-5;modDc.text='Calienta sin hablar con nadie. Son demasiadas semanas apretando.';}
  else if(es==='recuperado'){modDc.energyMod=(modDc.energyMod||0)+3;modDc.text=modDc.text+' Y vuelve con ganas.';}
  else if(es==='dudoso'){modDc.energyMod=(modDc.energyMod||0)-2;modDc.text='Calienta con cara seria. Algo le ronda.';}
  return modDc;
}

// v111: el coste de los geles se enseñaba y no se cobraba. Sale de tus ganancias con el atleta al
// acabar la carrera, a la vez que entran los honorarios (la primera de la temporada empiezas a
// cero). `||3` leía 0 geles como 3: se elegía ninguno y se corría con tres.
const COACH_GEL_COST=2;
function coachGelsN(){const n=Number(G.coachGels);return Number.isFinite(n)?Math.max(0,Math.min(6,n)):3;}
function coachGelsGratis(){return (G.coachSponsors||[]).some(s=>s.geles);}
function coachGelsCaben(n){if(coachGelsGratis())return true;return n*COACH_GEL_COST<=(G.coachEarnings||0)+(G.coachAthlete?.monthlyFee||250);}
const COACH_DIA_NEUTRO={text:'Un día como otro cualquiera.',energyMod:0,legsMod:0};
function coachEventText(t){
  const a=G.coachAthlete;
  return gen((t||'').replace(/\{\{(lo)\}\}/gi,(_,x)=>gen(x==='Lo'?'{Lo|La}':'{lo|la}',a?.rivalName)),a).replace(/\{\{name\}\}/g,esc(a?.name||'el atleta')).replace(/\{\{rival\}\}/g,esc(a?.rivalName||'el rival')).replace(/\{\{carrera\}\}/g,()=>esc(coachCambioDura()?.entra.name||'Una de las grandes'));
}
function coachPuedePagar(c){return !(c.money<0)||(G.coachEarnings||0)>=-c.money;}

window.doCoachStartRace=()=>{
  const race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!race||coachAdelantado()||(G.coachInjury&&G.coachInjury.racesLeft>0))return;
  const puestos=Math.min(6,race.segs.filter(s=>s.aid).length);   // de entrada, uno por avituallamiento
  G.coachGels=coachGelsCaben(puestos)?puestos:0;G.coachGelsUsed=0;
  G.coachRadioUsed={};G.coachAidExtras={};G.coachPreRaceBlock=null;
  if(!G.coachDayCondition)G.coachDayCondition=coachRollDayCondition();
  G.screen='coachPreRace';render();
};

function renderCoachPreRace(){
  const el=$main();
  const race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!race){G.screen='coachHome';render();return;}
  const a=G.coachAthlete,mio=coachRasgo().ef;
  const gels=coachGelsN();
  // CR-81: la sortea doCoachStartRace(); aquí solo se lee (sin ella, la neutra, como coachBuildRaceData)
  const dc=G.coachDayCondition||COACH_DIA_NEUTRO;
  const puestos=race.segs.filter(s=>s.aid).length;
  const MONTH_NAMES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión (Briefing de Clásico): perfil,
  // condición del día, geles con stepper y ajuste como pz-opcion. El hijo del rival, familia gente.
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">Precarrera</div>
    <p class="pz-sub">${esc(race.name)} · ${MONTH_NAMES[(race.month||1)-1]} · temporada ${G.coachSeason}</p>
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">El recorrido</div>
      <div id="coach-pre-prof-wrap">${profSvg(race,-1,'preview',0,'coach-pre')}</div>
      <div id="coach-pre-prof-info" data-sel="-1" style="min-height:16px">${profSegInfo(race,null,'preview',0)}</div>
      ${profLeyenda(true)}
    </div>
    ${(()=>{
      // Rival hijo en esta carrera
      const child=hijoEnCarrera();
      if(!child)return '';
      return `<div class="pz-tarjeta"><span class="pz-etiqueta fam-gente">${esc(child.name)} corre hoy</span>
        <div class="pz-efectos" style="margin-top:4px">${child.chica?'Hija':'Hijo'} de ${esc(child.parentName)}, ${child.parentWins>0?`que te ganó ${child.parentWins} ${child.parentWins===1?'vez':'veces'} en tu época`:'de tus años de corredor'}. Ahora corre ${child.chica?'ella':'él'}.</div></div>`;
    })()}
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:4px">Cómo amanece</div>
      <div>${dc.text}</div>
    </div>
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:4px">Geles</div>
      <div class="pz-efectos" style="margin-bottom:8px">Los que lleva ${esc(a.name)} en el bolsillo. Uno por avituallamiento, +12 % de energía cada uno.</div>
      <div style="display:flex;align-items:center;gap:14px">
        <span class="pz-stepper"><button onclick="G.coachGels=Math.max(0,coachGelsN()-1);render()" ${gels<=0?'disabled':''}>−</button><span class="pz-stepper-n">${gels}</span><button onclick="G.coachGels=Math.min(6,coachGelsN()+1);render()" ${gels>=6||!coachGelsCaben(gels+1)?'disabled':''}>+</button></span>
        <span class="pz-efectos">${coachGelsGratis()?'Los pone su patrocinador.':`Cuestan <span class="pz-num">${fmtEur(gels*COACH_GEL_COST)}</span>, de tus ganancias, al acabar.`} Si delegas, ni se cobran ni cuentan.</span>
      </div>
      <div class="pz-diag ${gels<puestos?'ojo':gels>puestos?'':'mas'}" style="margin-top:6px">Hay ${puestos} avituallamiento${puestos!==1?'s':''}${gels>puestos?': los que sobren se quedan en el bolsillo':''}.</div>
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Antes de salir</div>
    ${[{id:'taper_race',label:'Descarga de víspera',desc:'Ayer, veinte minutos y a casa',ef:'+5 % energía'},
       {id:'mental_talk',label:'Hablar un rato',desc:'Diez minutos a solas antes de salir',ef:`+${coachGana(coachCharla(6))} confianza`},
       {id:'nothing',label:'Nada',desc:'Lo que no esté hecho ya no se hace'}
    ].map(opt=>{
      const isSel=(G.coachPreRaceBlock||'nothing')===opt.id;
      return`<button class="pz-opcion${isSel?' sel':''}" onclick="G.coachPreRaceBlock='${opt.id}';render()"><b>${opt.label}</b><div class="pz-efectos">${opt.desc}${opt.ef?` · <span class="pz-mas">${opt.ef}</span>`:''}</div></button>`;
    }).join('')}
    <button class="pz-btn" style="margin-top:12px" onclick="doCoachLaunchRace()">A la salida →</button>
    <button class="pz-btn sec" onclick="doCoachDelegateRace()">Delegar: ${esc(a.name)} ${gen('corre sol{o|a}',a)}</button>
    <p class="pz-efectos" style="text-align:center;margin:4px 0 8px">Sin ti corre a no fallar: no ganará, y te ganas la mitad de confianza y de nombre.</p>
    ${mio.delega?`<div class="pz-diag ojo">Se ha acostumbrado a tenerte cerca: delegar cuesta ${-mio.delega} de confianza, y sin ti corre más lento.</div>`:''}
    ${G.coachPromesa?`<div class="pz-diag menos">Le dijiste que estarías. Si delegas, −${-COACH_RASGO.promesa} de confianza.</div>`:''}
    <button class="pz-btn sec" onclick="G.screen='coachHome';render()">← Volver</button>
  </div>`;

  // Attach profile touch handlers
  setTimeout(()=>{
    const svg=document.getElementById('prof-svg-coach-pre');   // T106 (v93)
    if(!svg)return;
    svg.querySelectorAll('rect[data-seg]').forEach(r=>{
      const h=()=>{
        const si=parseInt(r.dataset.seg);
        const info=document.getElementById('coach-pre-prof-info');
        const wrap=document.getElementById('coach-pre-prof-wrap');
        if(!info||!wrap)return;
        const cur=info.dataset.sel;const next=cur==si?-1:si;
        info.dataset.sel=next;
        info.innerHTML=profSegInfo(race,next>=0?next:null,'preview',0);
        wrap.innerHTML=profSvg(race,next>=0?next:-1,'preview',0,'coach-pre');
        setTimeout(()=>{const s2=document.getElementById('prof-svg-coach-pre');if(s2)s2.querySelectorAll('rect[data-seg]').forEach(r2=>{r2.addEventListener('click',h);r2.addEventListener('touchend',e=>{e.preventDefault();h();});});},0);
      };
      r.addEventListener('click',h);r.addEventListener('touchend',e=>{e.preventDefault();h();});
    });
  },0);
}

// El ajuste de última hora. Devuelve la energía de más con la que sale.
function aplicaAjusteSalida(){
  if(G.coachPreRaceBlock==='mental_talk'){coachConfia(coachCharla(6));coachApunta('comunicador',COACH_HUELLA.charla);logCoachDecision('mental_talk','Hablasteis un rato antes de salir',true);}
  if(G.coachPreRaceBlock!=='taper_race')return 0;
  coachApunta('protector',COACH_HUELLA.descarga);
  logCoachDecision('taper_used','Le mandaste descargar la víspera',true);
  return 5;
}
window.doCoachLaunchRace=()=>{
  const race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!race)return;
  const extra=aplicaAjusteSalida();
  G._taperUsedThisRace=extra>0;
  G.coachRaceData=coachBuildRaceData(race,extra);
  G.coachRaceAnimIdx=0;G.coachRaceAidPaused=false;G.coachRaceEventPending=null;
  G.coachGelsUsed=0;G.coachRadioUsed={};G.coachAidExtras={};
  G.screen='coachRace';autoSave();render();
  startCoachRaceAnim();
};

// ── La carrera (RC-01 y RC-111, v116) ───────────────────────────────────────
// Antes se simulaba entera al salir, con los rivales a un 84-116 % del tiempo de TU atleta: entrenaras lo que
// entrenaras, mitad de tabla, y nada de lo que hicieras en carrera cambiaba el puesto. Ahora los rivales
// tienen su ritmo y la carrera es una cuenta que se rehace con cada decisión tuya. Lo que decides se apunta en el
// tramo donde estás (dE energía, dL piernas, dT segundos, ahorra) y cuenta de ahí en adelante.
function coachBuildRaceData(race,extraEnergyBonus=0){
  const a=G.coachAthlete,dc=G.coachDayCondition||COACH_DIA_NEUTRO,C=COACH_CARRERA;
  const carga=(G.coachBodyLoad||0)>70?1:0;
  let aid=0;
  const segments=race.segs.map((s,i)=>({idx:i,name:s.name,type:s.type,km:s.km,base:s.base,isAid:!!s.aid,aidNum:s.aid?++aid:null,
    ruido:0.97+Math.random()*0.06,frase:Math.random(),dE:0,dL:0,dT:0}));
  // El pelotón: el rival de tu atleta, el hijo de un rival tuyo si corre hoy (RC-59) y el resto, sin repetir (RC-57)
  const ref=race.segs.reduce((t,s)=>t+s.base,0)*C.ritmo*(C.nivel[race.tier]||1);
  const mios=coachAtletasVivos().map(s=>s.coachAthlete.name),hijo=hijoEnCarrera();
  const nombres=[...new Set([a.rivalName,hijo&&hijo.name,...shuffle([...COACH_PELOTON])].filter(n=>n&&!mios.includes(n)))].slice(0,C.rivales);
  const rivals=nombres.map(name=>({name,time:ref*(C.abanico[0]+Math.random()*C.abanico[1])})).sort((x,y)=>x.time-y.time);
  const data={race,segments,rivals,totalParticipants:rivals.length+1,
    st:{...a.currentStats},rinde:(TRAINER_STYLES[G.coachTrainerStyle]?.perfMod||0)/100,calor:dc.hydMod<0?1.6:1,
    sale:{energia:100+(dc.energyMod||0)+extraEnergyBonus-carga*6,piernas:100+(dc.legsMod||0)-carga*5,agua:100+(dc.hydMod||0)}};
  coachRecalcula(data);
  coachPonEvento(data);
  return data;
}
function coachRecalcula(data){
  const C=COACH_CARRERA,st=data.st,segs=data.segments;
  const cuida=cuidaStat,alivio=cuida(st.mental);
  const gasto=(q,peso,f)=>{const [fijo,porKm]=C.gasto[q],w=s=>s.km*(peso?peso[s.type]:1),T=(fijo+porKm*data.race.km)*f/segs.reduce((t,s)=>t+w(s),0);return s=>T*w(s);};
  const gE=gasto('energia',C.peso.energia,cuida(st.nutricion)),gL=gasto('piernas',C.peso.piernas,cuida(st.resistencia)),gH=gasto('agua',null,data.calor);
  const flojo=(v,q)=>v<C.flojo[q].tope?1+(C.flojo[q].tope-v)/C.flojo[q].tope*C.flojo[q].castigo*alivio:1;
  const suma=(v,d)=>Math.max(0,d>0?Math.min(Math.max(100,v),v+d):v+d);
  const baseTot=segs.reduce((t,s)=>t+s.base,0);
  let {energia:e,piernas:l,agua:h}=data.sale,t=0,base=0,ahorra=false;
  segs.forEach(s=>{
    const k=ahorra?C.ahorro.gasto:1;
    e=Math.max(0,e-gE(s)*k);l=Math.max(0,l-gL(s)*k);h=Math.max(0,h-gH(s)*k);
    const terreno=s.type==='climb'?1-(st.subida-50)*0.004:s.type==='descent'?1-(st.bajada-50)*0.004:1-(st.velocidad-50)*0.003;
    t+=s.base*terreno*(1-(st.resistencia-50)*0.002)*s.ruido*(1-data.rinde)*flojo(e,'energia')*flojo(l,'piernas')*flojo(h,'agua')*(ahorra?C.ahorro.tiempo:1)+s.dT;
    if(s.isAid){e=suma(e,C.avituallamiento.energia);h=suma(h,C.avituallamiento.agua);ahorra=false;}
    if(s.ahorra)ahorra=true;
    e=suma(e,s.dE);l=suma(l,s.dL);base+=s.base;
    s.energy=Math.round(e);s.legs=Math.round(l);s.hydration=Math.round(h);s.cumTime=t;s.parte=base/baseTot;
    s.puesto=1+data.rivals.filter(r=>r.time*s.parte<t).length;
    const np=COACH_NARRATIVES[s.type]||COACH_NARRATIVES.flat,m=Math.min(e,l),lista=m<15?np.vacio:m<40?np.justo:s.puesto<=5?[...np.cabeza,...np.bien]:np.bien;
    s.narrative=lista[Math.floor(s.frase*lista.length)];
  });
  data.totalTime=t;data.finalPos=segs[segs.length-1].puesto;
}
// Al rival se le ve si va a menos de un 4 % de tiempo en ese punto
function coachRivalCerca(data,i){const r=data.rivals.find(x=>x.name===G.coachAthlete.rivalName),s=data.segments[i];return !!r&&Math.abs(r.time*s.parte/s.cumTime-1)<0.04;}
// C-31 (v116): cada evento, solo si viene a cuento. «Me quedé sin geles» salía con tres en el bolsillo.
const COACH_EVENTO_SI={
  confidence_crash:(d,i)=>Math.min(d.segments[i].legs,d.segments[i].energy)<65,
  rival_block:coachRivalCerca,nemesis_passes:coachRivalCerca,
  gel_crisis:()=>coachGelsN()===0,
};
function coachPonEvento(data){
  let i=Math.floor(data.segments.length*0.45);
  while(i>0&&data.segments[i].isAid)i--;      // en 5 de las 12 carreras caía en un avituallamiento y no salía nunca
  // DEV: fuerza un evento concreto por id, consumido una sola vez. Ver js/devmode.js.
  const forzado=window.devTake?.('coachMidEvent');
  // v136: el que lleve más sin salir; el que pide algo para salir pesa el doble. Se apunta al verlo (doCoachMidRaceEvent)
  const lista=COACH_MID_RACE_EVENTS.filter(e=>!COACH_EVENTO_SI[e.id]||COACH_EVENTO_SI[e.id](data,i));
  pasaVez('entrenador');
  data.segments[i].isMidEvent=true;
  data.segments[i].midEvent=COACH_MID_RACE_EVENTS.find(e=>e.id===forzado)||eligeEvento(eventosQueTocan('entrenador',lista.map(e=>({...e,peso:COACH_EVENTO_SI[e.id]?2:1}))));
}
// Riesgo de no llegar si sigue desde este avituallamiento: crece según baja de 30 de energía o 25 de piernas
function coachRiesgo(data,s,ahorrando){
  const F=COACH_CARRERA.flojo,falta=(v,q)=>Math.max(0,F[q].tope-v)/F[q].tope;
  return Math.min(0.6,(falta(s.energy,'energia')*0.15+falta(s.legs,'piernas')*0.2)*(1.3-0.006*(data.st.mental??50))*(ahorrando?0.4:1));
}
function coachVaVacio(s){return s.energy<COACH_CARRERA.flojo.energia.tope||s.legs<COACH_CARRERA.flojo.piernas.tope;}
// Sigue desde el avituallamiento `i`: aquí se decide si llega
function coachSigue(data,i,ahorra){
  const s=data.segments[i],p=coachRiesgo(data,s,ahorra);
  if(ahorra){s.ahorra=true;coachRecalcula(data);}
  if(i+1<data.segments.length&&Math.random()<p){data.dnfEn=i+1;data.dnfMotivo='agotado';}
}
// Quién va delante y detrás en un punto de la carrera, con su diferencia
function coachVecinos(data,s){
  const l=data.rivals.map(r=>({name:r.name,time:r.time*s.parte})),del=l.filter(r=>r.time<s.cumTime),det=l.filter(r=>r.time>=s.cumTime);
  return {above:del.slice(-2),below:det.slice(0,2)};
}
let _coachRaceTimer=null;
let _coachRadioPauseTimer=null;
let _coachRadioPauseVal=0;  // countdown 0–35 (×100ms = 3.5s)
function clearCoachRadioPause(){
  if(_coachRadioPauseTimer){clearInterval(_coachRadioPauseTimer);_coachRadioPauseTimer=null;}
  _coachRadioPauseVal=0;
}

function startRadioPause(onDone){
  clearCoachRadioPause();
  _coachRadioPauseVal=35; // 35 × 100ms = 3.5s
  G.coachRadioWindowOpen=true;
  // Update the countdown bar every 100ms
  _coachRadioPauseTimer=setInterval(()=>{
    if(relojParado())return;   // RC-155 (v124)
    _coachRadioPauseVal--;
    const bar=document.getElementById('coach-radio-bar');
    const secs=document.getElementById('coach-radio-secs');
    if(bar)bar.style.width=(_coachRadioPauseVal/35*100)+'%';
    if(secs)secs.textContent=Math.ceil(_coachRadioPauseVal/10);
    if(_coachRadioPauseVal<=0){
      clearCoachRadioPause();
      G.coachRadioWindowOpen=false;
      onDone();
    }
  },100);
}

function coachCarreraAcabada(data){return G.coachRaceAnimIdx>=data.segments.length||(data.dnfEn!=null&&G.coachRaceAnimIdx>data.dnfEn);}
// v116: al cargar una partida guardada en plena carrera, sigue donde estaba
function reanudaCarreraAtleta(){
  G.coachRadioWindowOpen=false;
  if(G.screen==='coachRace'&&G.coachRaceData&&!coachCarreraAcabada(G.coachRaceData))startCoachRaceAnim();
}
function startCoachRaceAnim(){
  clearCoachRaceTimer();
  clearCoachRadioPause();
  G.coachRadioWindowOpen=false;
  _coachRaceTimer=setInterval(()=>{
    if(G.coachRaceAidPaused||G.coachRaceEventPending||G.coachRadioWindowOpen||relojParado())return;
    const data=G.coachRaceData;
    if(!data){clearCoachRaceTimer();return;}
    if(coachCarreraAcabada(data)){clearCoachRaceTimer();render();return;}
    const seg=data.segments[G.coachRaceAnimIdx];
    G.coachRaceAnimIdx++;
    if(coachCarreraAcabada(data)){clearCoachRaceTimer();render();return;}
    // Pause for mid-race event
    if(seg.isMidEvent&&seg.midEvent){
      G.coachRaceEventPending=seg.midEvent;clearCoachRaceTimer();autoSave();render();return;
    }
    // Pause for aid station
    if(seg.isAid&&G.coachRaceAnimIdx<data.segments.length){
      G.coachRaceAidPaused=true;clearCoachRaceTimer();autoSave();render();return;
    }
    render();
    // Open 3.5s radio window (not on last seg, not on aid)
    if(G.coachRaceAnimIdx<data.segments.length&&!seg.isAid){
      startRadioPause(()=>{render();});
    }
  },1500);
}
function clearCoachRaceTimer(){
  if(_coachRaceTimer){clearInterval(_coachRaceTimer);_coachRaceTimer=null;}
}

window.doCoachSkipRace=()=>{
  const data=G.coachRaceData;if(!data)return;
  clearCoachRaceTimer();
  clearCoachRadioPause();
  // Lo que queda lo corre sin ti: en cada avituallamiento sigue, con su riesgo
  for(let i=Math.max(0,G.coachRaceAnimIdx-(G.coachRaceAidPaused?1:0));i<data.segments.length&&data.dnfEn==null;i++)if(data.segments[i].isAid)coachSigue(data,i,false);
  G.coachRaceAnimIdx=data.dnfEn!=null?data.dnfEn+1:data.segments.length;
  G.coachRaceAidPaused=false;
  G.coachRaceEventPending=null;
  G.coachRadioWindowOpen=false;
  autoSave();render();
};

function renderCoachRace(){
  const el=$main();
  const data=G.coachRaceData;
  if(!data){G.screen='coachHome';render();return;}
  const race=data.race;
  const shown=data.segments.slice(0,G.coachRaceAnimIdx);
  const isDone=coachCarreraAcabada(data)&&!G.coachRaceAidPaused&&!G.coachRaceEventPending,roto=isDone&&data.dnfEn!=null;
  const aidSeg=G.coachRaceAidPaused?data.segments[G.coachRaceAnimIdx-1]:null;
  const midEvt=G.coachRaceEventPending;
  // (había aquí un `currentSeg` que era exactamente `lastSeg`, calculado más
  //  abajo y ya usado por la plantilla. Borrado en v92 con la revisión de
  //  variables muertas: no era interfaz que faltase, era un resto duplicado.)
  const COL={climb:'var(--ter-subida-l)',descent:'var(--ter-bajada-l)',flat:'var(--ter-llano-l)'};
  const ICO={climb:'▲',descent:'▼',flat:'▶'};
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const kmDone=shown.reduce((s,x)=>s+x.km,0);
  const pct=Math.round(G.coachRaceAnimIdx/data.segments.length*100);
  const rival=G.coachAthlete?.rivalName||'el rival';
  const aName=G.coachAthlete?.name||'el atleta';
  const dc=G.coachDayCondition;
  const gelsLeft=coachGelsN()-(G.coachGelsUsed||0);
  const lastSeg=shown[shown.length-1];

  // Radio: show only when the 3.5s window is open
  const showRadio=G.coachRadioWindowOpen&&!G.coachRaceAidPaused&&!midEvt&&!isDone;
  const radioUsedHere=G.coachRadioUsed[G.coachRaceAnimIdx-1];
  const highTrust=G.coachTrust>=70;

  // Paso 6 de la dirección visual (2026-10-30): tipo En directo, con la cabecera de carrera de
  // Clásico; el tramo en curso con el acento, la radio como tarjeta con su cuenta atrás, el
  // avituallamiento con opciones y la llegada como franja según el puesto. Sin hex.
  const sec=t=>`<div class="pz-label" style="margin:12px 0 6px">${t}</div>`;
  const op=(onc,txt,extra)=>`<button class="pz-opcion sin-check" onclick="${onc}"${extra||''}>${txt}</button>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-cab-carrera">
      <div class="pz-cab-fila"><span class="pz-cab-nombre">${esc(race.name)} · ${race.type} · ${raceDesnivel(race)}</span><span class="pz-cab-dato">${Math.round(kmDone)}/${race.km} km</span></div>
      <div class="pz-barra" style="margin-top:6px"><div class="pz-relleno" style="width:${pct}%;background:var(--acc)"></div></div>
    </div>
    ${dc&&G.coachRaceAnimIdx<=1?`<div class="pz-diag">${dc.text}</div>`:''}
    ${!isDone?`<div style="text-align:right;margin-bottom:8px"><button class="pz-btn sec" style="width:auto;padding:5px 12px;margin:0;font-size:13px" onclick="doCoachSkipRace()">Saltar al resultado</button></div>`:''}
    ${shown.length===0?`<p class="pz-efectos" style="text-align:center;padding:30px 0">Todos detrás de la cinta.</p>`:''}
    <div id="coach-race-feed">
    ${shown.map((seg,i)=>{
      const isLast=i===shown.length-1;
      const usedRadio=G.coachRadioUsed[i];
      return`<div class="narrative-item ${seg.isAid?'aid-stop':''}" style="${isLast&&!isDone?'border:1.5px solid var(--acc)':''}">
        <div style="display:flex;justify-content:space-between;margin-bottom:3px">
          <span style="font-size:12px;font-weight:600;color:${COL[seg.type]}">${ICO[seg.type]} ${esc(seg.name)}</span>
          ${seg.isAid?`<span style="font-size:12px;font-weight:600;color:var(--ter-avi)">Avituallamiento</span>`:''}
        </div>
        <div style="color:var(--ink2)">${seg.narrative}</div>
        ${usedRadio?`<div class="pz-efectos" style="margin-top:3px">${usedRadio}</div>`:''}
        ${seg.tacticMsg?`<div class="pz-efectos" style="margin-top:3px">${esc(seg.tacticMsg)}</div>`:''}
        ${isLast&&!isDone?`<div class="pz-efectos" style="margin-top:5px;display:flex;flex-wrap:wrap;gap:4px 12px">
          <span>${seg.puesto}.º</span>${coachDepositos(seg)}${gelsLeft>0?`<span>${plural(gelsLeft,'gel','geles')}</span>`:''}
        </div>`:''}
      </div>`;
    }).join('')}
    </div>

    ${showRadio&&!radioUsedHere?`<div class="pz-tarjeta" style="border-color:var(--acc);margin-top:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b>Radio</b><span class="pz-efectos">Se cierra solo en <span id="coach-radio-secs">${Math.ceil(_coachRadioPauseVal/10)}</span> s</span>
      </div>
      <div class="pz-barra" style="margin-bottom:10px"><div id="coach-radio-bar" class="pz-relleno" style="background:var(--acc);width:${(_coachRadioPauseVal/35*100).toFixed(0)}%;transition:width .1s linear"></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${COACH_RADIO_MESSAGES.map((m,mi)=>{
          const disabled=m.id==='attack'&&lastSeg?.energy<20;
          const canAlone=m.id==='silent'&&highTrust;
          return`<button class="pz-opcion sin-check${disabled?' pz-bloqueado':''}" style="margin:0;padding:8px 10px;${canAlone?'border-color:var(--pos)':''}" onclick="doCoachRadio(${mi})" ${disabled?'disabled':''}>
            <b style="font-size:13px">${m.label}</b><div class="pz-efectos" style="font-size:12px">${m.desc}</div>
          </button>`;
        }).join('')}
      </div>
    </div>`:''}
    ${showRadio&&radioUsedHere?`<div class="pz-diag" style="margin-top:8px">${radioUsedHere}</div>`:''}

    ${midEvt&&!isDone?`<div class="pz-tarjeta" style="border-color:var(--avi-bar);border-width:1.5px;margin-top:10px">
      <span class="pz-etiqueta acento">En carrera</span>
      <div class="pz-titulo" style="font-size:22px">${esc(midEvt.title)}</div>
      <p style="font-style:italic;color:var(--ink2)">${(midEvt.desc||'').replace(/\{\{name\}\}/g,esc(aName)).replace(/\{\{rival\}\}/g,esc(rival))}</p>
      ${midEvt.choices.map((c,ci)=>op(`doCoachMidRaceEvent(${ci})`,opcionHTML(c.text))).join('')}
    </div>`:''}

    ${aidSeg&&!midEvt?`<div class="pz-tarjeta" style="border-color:var(--ter-avi);margin-top:10px">
      <b>Avituallamiento ${aidSeg.aidNum||''}. ¿Qué hace ${esc(aName)}?</b>
      <div class="pz-efectos" style="display:flex;flex-wrap:wrap;gap:4px 12px;margin:4px 0 8px">${coachDepositos(aidSeg)}<span>${gelsLeft?plural(gelsLeft,'gel','geles'):'sin geles'}</span></div>
      ${coachVaVacio(aidSeg)?`<div class="pz-diag menos">Llega con lo puesto. Si sigue así, no termina ${Math.round(coachRiesgo(data,aidSeg)*100)} de cada 100 veces.</div>`:''}
      ${(()=>{const n=G.coachNemesis&&G.coachNemesis.wins>=2&&data.rivals.find(r=>r.name===G.coachNemesis.name);if(!n)return '';
        const d=n.time*aidSeg.parte-aidSeg.cumTime;return `<div class="pz-diag ojo">${esc(n.name)} va ${d<0?'por delante':'por detrás'}, a ${fmt(Math.abs(d))}.</div>`;})()}
      ${sec('Cómo va la carrera')}
      ${(()=>{const {above,below}=coachVecinos(data,aidSeg),f=(p,n,d,cl)=>`<div class="pz-fila" style="padding:4px 0"><span class="pz-fila-txt pz-efectos">${p}.º ${esc(n)}</span><span class="pz-fila-dato ${cl}">${d}</span></div>`;
        return above.map((r,i)=>f(aidSeg.puesto-above.length+i,r.name,'−'+fmt(aidSeg.cumTime-r.time),'pz-menos')).join('')
          +`<div class="pz-fila" style="padding:4px 8px;background:var(--acc-t);border-radius:6px"><span class="pz-fila-txt"><b>${aidSeg.puesto}.º ${esc(aName)}</b></span><span class="pz-fila-dato">← aquí</span></div>`
          +below.map((r,i)=>f(aidSeg.puesto+1+i,r.name,'+'+fmt(r.time-aidSeg.cumTime),'pz-mas')).join('');})()}
      ${sec('Ritmo')}
      ${op(`doCoachAidAdvice('mantener')`,'<b>Que siga como va</b>')}
      ${op(`doCoachAidAdvice('bajar')`,'<b>Que baje el ritmo</b><div class="pz-efectos">Hasta el siguiente: <span class="pz-menos">algo más lento</span> · <span class="pz-mas">gasta un cuarto menos</span></div>')}
      ${coachVaVacio(aidSeg)?op(`doCoachAidAdvice('abandonar')`,'<b>Que lo deje aquí</b><div class="pz-efectos">Menos carga · <span class="pz-menos">sin puesto</span></div>',' style="border-color:var(--neg)"'):''}
      ${gelsLeft>0&&!G.coachAidExtras[aidSeg.aidNum||0]?`${sec('Nutrición')}${op(`doCoachGiveGel(${aidSeg.aidNum||0})`,`<b>Darle un gel</b><div class="pz-efectos">${gelsLeft===1?'Queda':'Quedan'} ${gelsLeft} · <span class="pz-mas">+12 % energía</span></div>`)}`:''}
      ${race.km>=35&&!G.coachAidExtras.socks?`${sec('Los pies')}${op(`doCoachSocksChange(${aidSeg.aidNum||0})`,'<b>Cambiarle los calcetines</b><div class="pz-efectos"><span class="pz-menos">+1 min 30 s</span> · <span class="pz-mas">+8 % piernas</span> · una vez por carrera</div>')}`:''}
      ${sec('Información')}
      ${aidSeg.tacticMsg?`<div class="pz-diag">Se lo dices: ${esc(aidSeg.tacticMsg)}</div>`:op(`doCoachTacticInfo(${aidSeg.aidNum||0})`,'<b>Decirle su posición</b><div class="pz-efectos">Y la diferencia con el siguiente</div>')}
    </div>`:''}

    ${isDone?`
      ${roto?`<div class="pz-franja negativo">
        <div class="pz-franja-sub" style="margin:0 0 4px">No terminó</div>
        <div class="pz-franja-num" style="font-size:34px">Km ${Math.round(kmDone)}</div>
        <div class="pz-franja-sub">${data.dnfMotivo==='atajo'?'Descalificación por el atajo':'Se sienta en una piedra y no se levanta.'}</div>
      </div>`:`<div class="pz-franja ${data.finalPos<=3?'podio':'fuera'}">
        <div class="pz-franja-sub" style="margin:0 0 4px">${data.finalPos<=3?'Podio':data.finalPos<=10?'Entre los diez primeros':'En meta'}</div>
        <div class="pz-franja-num">${data.finalPos}.º</div>
        <div class="pz-franja-sub">de ${data.totalParticipants} · ${fmt(data.totalTime)}</div>
      </div>`}
      <button class="pz-btn" onclick="doCoachRaceFinish()">Seguir →</button>`:''}
  </div>`;

  setTimeout(()=>{
    const feed=document.getElementById('coach-race-feed');
    if(feed){const items=feed.querySelectorAll('.narrative-item');if(items.length)items[items.length-1].scrollIntoView({behavior:'smooth',block:'nearest'});}
  },50);
}

window.doCoachAidAdvice=advice=>{
  const data=G.coachRaceData;if(!data||!G.coachRaceAidPaused)return;
  const i=G.coachRaceAnimIdx-1,s=data.segments[i];
  if(advice==='abandonar'){coachAbandona('abandono');return;}
  const vacio=coachVaVacio(s);
  // RC-114 (v116): seguir restaba siempre y abandonar sumaba siempre
  const d=advice==='bajar'?(vacio?+2:0):vacio?-1:0;
  coachConfia(d);
  coachSigue(data,i,advice==='bajar');
  G.coachRaceAidPaused=false;
  autoSave();startCoachRaceAnim();render();
};
// El atleta no termina y se cierra ya: por consejo tuyo, por un evento o por cambiar de lado en plena carrera
function coachAbandona(motivo){
  const data=G.coachRaceData;if(!data)return;
  const i=Math.max(0,Math.min(data.segments.length,G.coachRaceAnimIdx)-1),km=data.segments.slice(0,i+1).reduce((t,s)=>t+s.km,0);
  clearCoachRaceTimer();clearCoachRadioPause();G.coachRadioWindowOpen=false;
  cierraCarreraAtleta(data.race,{motivo,parte:G.coachRaceAnimIdx?km/data.race.km:0});
  G.screen='coachPostRace';autoSave();render();
}

window.doCoachRadio=msgIdx=>{
  const msg=COACH_RADIO_MESSAGES[msgIdx];if(!msg)return;
  const segIdx=G.coachRaceAnimIdx-1,data=G.coachRaceData;
  // Close the radio window immediately and continue
  clearCoachRadioPause();
  G.coachRadioWindowOpen=false;
  if(!data||!data.segments[segIdx]||G.coachRadioUsed[segIdx])return;
  // C-31 (v116): el rebelde «ignoraba» la indicación y el efecto se aplicaba igual
  if(msg.id!=='silent'&&G.coachAthlete?.personality==='rebelde'&&Math.random()<0.3){
    showToast(`${G.coachAthlete.name} hace como que no te oye`);
    G.coachRadioUsed[segIdx]='No te ha hecho caso';
    render();return;
  }
  G.coachRadioUsed[segIdx]=msg.label;
  const s=data.segments[segIdx];
  s.dT+=msg.timeMod||0;s.dE+=(msg.energySave||0)-(msg.energyCost||0);
  if(msg.trustBoost&&!data.animado){data.animado=true;coachConfia(msg.trustBoost);}   // la primera vez; luego ya lo sabe
  coachRecalcula(data);
  showToast(msg.id==='silent'?'Sin radio':msg.label);
  render();
};

window.doCoachGiveGel=aidNum=>{
  const data=G.coachRaceData;if(!data)return;
  if(!G.coachAidExtras)G.coachAidExtras={};
  if((G.coachGelsUsed||0)>=coachGelsN()||G.coachAidExtras[aidNum])return;
  G.coachGelsUsed=(G.coachGelsUsed||0)+1;
  G.coachAidExtras[aidNum]=true;
  data.segments[G.coachRaceAnimIdx-1].dE+=12;
  coachRecalcula(data);
  showToast('Un gel. +12 % de energía');
  autoSave();render();
};

window.doCoachSocksChange=()=>{
  const data=G.coachRaceData;if(!data)return;
  if(!G.coachAidExtras)G.coachAidExtras={};
  if(G.coachAidExtras.socks)return;
  G.coachAidExtras.socks=true;
  const s=data.segments[G.coachRaceAnimIdx-1];
  s.dT+=90;s.dL+=8;
  coachRecalcula(data);
  showToast('Calcetines secos. +1 min 30 s, +8 % de piernas');
  autoSave();render();
};

// RC-112 (v116): una vez por avituallamiento, con la diferencia de verdad y a la vista
window.doCoachTacticInfo=()=>{
  const data=G.coachRaceData;if(!data)return;
  const s=data.segments[G.coachRaceAnimIdx-1];if(!s||s.tacticMsg)return;
  s.dT-=(G.coachTrust??60)>=70?20:8;   // saberlo ayuda, y más si se fía de ti
  coachRecalcula(data);
  const del=coachVecinos(data,s).above.slice(-1)[0];
  s.tacticMsg=del?`Va ${s.puesto}.º, a ${fmt(s.cumTime-del.time)} de ${del.name}.`:'Va en cabeza.';
  if(G.coachAthlete?.personality==='motivado')coachConfia(1);
  autoSave();render();
};

// v98 · La lesión del atleta, fuera de doCoachRaceFinish para que el modo dev la aplique
// igual que el juego: baja, stats, confianza, entrada en el log y aviso.
// RC-110 (v116): lo que quita se apunta y vuelve, como en Clásico; antes era para siempre y no se decía.
function applyCoachInjury(inj){
  G.coachInjury={...inj,racesLeft:inj.racesOut};
  if(!G.coachInjurySequel||typeof G.coachInjurySequel!=='object')G.coachInjurySequel={};
  const st=G.coachAthlete.currentStats,quita=[];
  Object.entries(inj.statPenalty||{}).forEach(([k,v])=>{
    if(st[k]===undefined)return;
    const antes=st[k];st[k]=Math.max(10,antes+v);
    if(antes>st[k]){G.coachInjurySequel[k]=(G.coachInjurySequel[k]||0)+antes-st[k];quita.push(`${statTxt(k)} −${antes-st[k]}`);}
  });
  if(inj.severity>=2&&G.coachSeasonObjective)G.coachSeasonObjective.lesionGrave=true;   // al curarse se olvidaba
  coachConfia(-4); // coach pushed too hard
  logCoachDecision('forced_injury','Apretaste hasta que hubo lesión',false);
  showToast(`${inj.label}: ${inj.racesOut} carrera${inj.racesOut>1?'s':''} de baja · ${quita.join(', ')}`);
}
function coachSecuelaTxt(){return Object.entries(G.coachInjurySequel||{}).filter(([,v])=>v>0).map(([k,v])=>`${statTxt(k)} −${v}`).join(' · ');}
// En directo decía «⚡ 80 % 🦵 70 % 💧 60 %»: con su nombre se entiende sin aprenderse los dibujos (RC-151, v127)
function coachDepositos(s){return `<span>Energía ${s.energy} %</span><span>Piernas ${s.legs} %</span><span>Agua ${s.hydration} %</span>`;}

// ── Cierre de una carrera (v116) ────────────────────────────────────────────
// Uno para todas: en directo, delegada, abandono, descalificación y la que se salta por lesión. Cada camino
// tenía el suyo y a todos les faltaba algo. motivo: '' = terminó.
const COACH_CONF_DNF={agotado:-3,abandono:-1,atajo:-4,cambio:-5};
const COACH_DNF_TXT={agotado:'Abandono: se quedó sin nada',abandono:'Abandono, porque se lo dijiste',evento:'Abandono, porque se lo dijiste',atajo:'Descalificación por el atajo',cambio:'Abandono: te fuiste a medias'};
function coachResTxt(r){return r.baja?'No corrió':r.dnf?'No terminó':r.pos+'.º';}
function cierraCarreraAtleta(race,{pos=null,time=0,motivo='',parte=1,delegada=false,rivals=[]}={}){
  const a=G.coachAthlete,dnf=!!motivo,baja=motivo==='lesion',est=TRAINER_STYLES[G.coachTrainerStyle]||{},ra=coachRasgo(),ef=ra.ef;
  let confMia=0,mental=0;
  const tope=v=>Math.max(0,Math.min(100,v));
  const prize=dnf||pos>8?0:Math.round((race.prize||0)*(PRIZE_TABLE[pos-1]||0)),coachCut=Math.round(prize*0.20);
  const geles=delegada||baja||coachGelsGratis()?0:coachGelsN()*COACH_GEL_COST;
  G.coachEarnings=Math.max(0,(G.coachEarnings||0)+coachCut+(a.monthlyFee||250)-geles);

  // Su mejor tiempo en cada carrera: es lo que mira «Batir su tiempo»
  let marca=false;
  if(!dnf&&time&&race.id){const m=a.marcas||(a.marcas={});marca=m[race.id]!=null&&time<m[race.id];if(m[race.id]==null||marca)m[race.id]=Math.round(time);}

  if(!baja){
    // Delegar: la mitad de confianza y de nombre (Iñigo, 24-12-2026)
    const conf=dnf?COACH_CONF_DNF[motivo]||0:pos<=3?(delegada?4:8):pos<=10?(delegada?1:3):pos<=15?0:-4;
    coachConfia((conf<0?Math.round(conf*(1+(ef.colchon||0))):conf)+(dnf||delegada?Math.min(0,est.trustMod||0):est.trustMod||0));
    // Tu rasgo (RC-200, v117): encajar suma si estás y termina; chocar resta siempre
    const malo=dnf?motivo==='agotado':pos>10;
    confMia=coachConfia((ra.conf>0&&(dnf||delegada)?0:ra.conf)+(malo?ef.malPuesto||0:0)+(delegada?(ef.delega||0)+(G.coachPromesa?COACH_RASGO.promesa:0):0));
    G.coachPromesa=false;
    if(ef.mental&&!delegada)mental=coachSumaStat(a,'mental',ef.mental);
    const rep=dnf?(motivo==='atajo'?-3:parte>0.66?-1:0):pos<=3?(delegada?3:7):pos<=10?(delegada?1:2):0;
    G.coachReputation=tope((G.coachReputation||0)+rep);
  }
  // El rival: solo cuenta como derrota si llegó antes, y ganarle salda la cuenta
  const rv=rivals.find(r=>r.name===a.rivalName);
  if(rv&&!dnf){
    if(rv.time<time)G.coachNemesis={name:rv.name,wins:((G.coachNemesis&&G.coachNemesis.wins)||0)+1};
    else{if(G.coachNemesis&&G.coachNemesis.wins>=2)G._coachBeatNemesis=true;   // CR-38 (v76): logro coach_beat_nemesis
      if(G.coachNemesis)G.coachNemesis.wins=0;}
  }
  // DS01 (v95): la carga es del atleta y se acumula. Lo que no corre no le pesa; saltarse una es descansar.
  G.coachBodyLoad=tope((G.coachBodyLoad||0)+(baja?-15:raceLoadGain(race.km)*parte+(est.bodyLoadMod||0)+(ef.cargaCarrera||0)));
  if(G.coachInjurySequel)devuelveSecuela(G.coachInjurySequel,a.currentStats,Math.min(1,COACH_SECUELA.porCarrera*(1+(ef.secuela||0))));
  if(G.coachInjury){
    G.coachInjury.racesLeft=Math.max(0,(G.coachInjury.racesLeft||1)-1);
    if(G.coachInjury.racesLeft===0)G.coachInjury=null;
  } else {
    const load=G.coachBodyLoad,candidates=COACH_INJURY_TYPES.filter(t=>load>=t.causeLoad);
    if(candidates.length&&Math.random()<(load-65)/100*(1+(ef.lesion||0))){
      const inj=candidates[Math.floor(Math.random()*candidates.length)];
      applyCoachInjury(inj);coachApunta('exigente',COACH_HUELLA.lesion);
    }
  }
  // Lo que dice al acabar (E1: según la confianza). Los textos de abandono no salían nunca.
  G.coachLastDialogue=null;
  if(!baja){
    const dlg=COACH_POST_RACE_DIALOGUES[a.personality]||{},cat=dnf?'dnf':pos<=3?'great':pos<=10?'good':'bad';
    const conf=G.coachTrust??60,suyo=dlg[conf>=75?'highTrust':conf<=30?'lowTrust':'']?.[cat],base=dlg[cat]||['«...»'];
    const pool=suyo&&suyo.length&&Math.random()<0.6?suyo:base;
    G.coachLastDialogue=pool[Math.floor(Math.random()*pool.length)].replace(/\{\{km\}\}/g,Math.max(1,Math.round(race.km*0.6)));
    G.coachLastDialogue=gen(G.coachLastDialogue,a);
  }
  const res={pos,dnf,dnfReason:motivo||null,prize,coachCut,raceName:race.name||'',tier:race.tier||'local',time:Math.round(time)};
  if(baja)res.baja=true;if(marca)res.marca=true;if(delegada)res.delegated=true;
  if(confMia)res.confMia=confMia;if(mental)res.mental=mental;
  if(!coachYaEntreno())G.coachDuros=0;   // una carrera sin entrenar corta la racha de bloques duros
  if(!Array.isArray(G.coachRaceResults))G.coachRaceResults=[];
  G.coachRaceResults.push(res);
  G._lastRaceResult={...res,dialogue:G.coachLastDialogue};
  G.coachRaceIdx=(G.coachRaceIdx||0)+1;G.coachRaceData=null;G.coachRaceAidPaused=false;
  G.coachRaceEventPending=null;G.coachDayCondition=null;G.coachPreRaceBlock=null;
  if(!dnf&&pos<=3)logCoachDecision('podio_logrado','El atleta consiguió podio',true);
  if(motivo==='agotado')logCoachDecision('dnf_carrera','Siguió sin fuerzas y no llegó a la meta',false);
  if(motivo==='atajo')logCoachDecision('atajo','Miraste a otro lado y le descalificaron',false);
  updateEmotionalState();
  // C-26 (v116): tras la última no se sortea nada, porque el cierre del año se lo comía
  if(G.coachRaceIdx<(G.coachSelectedRaces||[]).length&&!G.coachPendingEvent)generateCoachBetweenEvent();
  checkAndUnlockAchievements();   // CR-38 (v76)
  return res;
}
// RC-13 (v116): con el atleta lesionado se quedaba parado: prometía «se saltará la próxima» y no había botón.
window.doCoachSaltarCarrera=()=>{
  const race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!race||coachAdelantado()||!(G.coachInjury&&G.coachInjury.racesLeft>0))return;
  cierraCarreraAtleta(race,{motivo:'lesion',parte:0});
  showToast(G.coachInjury?`Descansa. Le queda${G.coachInjury.racesLeft!==1?'n':''} ${G.coachInjury.racesLeft} de baja`:`${G.coachAthlete.name.split(' ')[0]} puede volver a correr`);
  G.screen='coachHome';autoSave();render();
};

window.doCoachRaceFinish=()=>{
  const data=G.coachRaceData;if(!data)return;
  // Modo desarrollador — "modo dios": fuerza 1er puesto en cualquier carrera de Entrenador.
  // Ver js/devmode.js. No afecta a partidas normales (sin ?dev=1, devGod no existe).
  if(window.devGod?.('coach')){data.finalPos=1;data.dnfEn=null;}
  const roto=data.dnfEn!=null,km=roto?data.segments.slice(0,data.dnfEn+1).reduce((t,s)=>t+s.km,0):0;
  cierraCarreraAtleta(data.race,roto?{motivo:data.dnfMotivo,parte:km/data.race.km}:{pos:data.finalPos,time:data.totalTime,rivals:data.rivals});
  G.screen='coachPostRace';autoSave();render();
};

// ══════════════════════════════════════
//  POST-CARRERA UNIFICADA (E16)
// ══════════════════════════════════════
function renderCoachPostRace(){
  const el=$main();
  hideChrome();
  const a=G.coachAthlete;if(!a){G.screen='coachHome';render();return;}
  const r=G._lastRaceResult||{pos:0,raceName:'Carrera',prize:0,coachCut:0};
  if(!r.dnf&&!(r.pos>0)){G.screen='coachHome';render();return;}   // sin resultado que enseñar
  const es=etiqueta(EMOTIONAL_STATES[G.coachEmotionalState||'fresco'],G.coachAthlete);
  const isAllDone=(G.coachRaceIdx>=(G.coachSelectedRaces||[]).length);
  const nextRace=!isAllDone?(G.coachSelectedRaces||[])[G.coachRaceIdx]:null;

  // Reacción del atleta según estilo del entrenador
  const style=G.coachTrainerStyle?TRAINER_STYLES[G.coachTrainerStyle]:null;
  const styleReaction=style&&!r.dnf?gen(r.pos<=5?style.reactionGood:style.reactionBad,G.coachAthlete):null;

  // Lo que toca después, con el mismo criterio que la pantalla de entreno
  const rec=TRAINING_BLOCKS.find(b=>b.id===coachBloqueRecomendado(nextRace));
  const suggestedBlock=isAllDone?'':G.coachBodyLoad>70?`${rec.name}: la carga está alta.`:`${rec.name}, para ${esc(nextRace.name)}.`;
  const taperWasUsed=G._taperUsedThisRace||false;   // se apaga en la salida de la siguiente

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento: franja según el puesto, lo que dice
  // el atleta (familia gente), balance en filas y el siguiente paso como consejo.
  const fila=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja ${r.dnf?'negativo':r.pos<=3?'podio':'fuera'}">
      <div class="pz-franja-sub" style="margin:0 0 4px">${esc(r.raceName)}</div>
      <div class="pz-franja-num"${r.dnf?' style="font-size:34px"':''}>${coachResTxt(r)}</div>
      <div class="pz-franja-sub">${a.name} · Temporada ${G.coachSeason}</div>
    </div>
    ${G.coachLastDialogue?`<div class="pz-tarjeta">
      <span class="pz-etiqueta fam-gente">${a.name} dice</span>
      <p style="font-style:italic;margin:6px 0">${esc(G.coachLastDialogue)}</p>
      <div class="pz-efectos">Estado: <b>${es.label}</b></div>
    </div>`:''}
    ${styleReaction?`<div class="pz-diag">Reacción a tu estilo: <i>${esc(styleReaction)}</i></div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Balance de la carrera</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${r.dnf?fila('Qué pasó',COACH_DNF_TXT[r.dnfReason]||'No terminó','pz-menos'):fila('Puesto',`<b>${r.pos}.º</b>`)}
      ${!r.dnf&&r.time?fila('Tiempo',fmt(r.time)+(r.marca?' · <span class="pz-mas">su mejor marca aquí</span>':'')):''}
      ${r.prize>0?fila('Premio',fmtEur(r.prize,true),'pz-mas'):''}
      ${r.coachCut>0?fila('Tu comisión (20 %)',fmtEur(r.coachCut,true),'pz-mas'):''}
      ${fila('Confianza del atleta',`${G.coachTrust}/100`,G.coachTrust<coachUmbralRuptura()?'pz-menos':'')}
      ${r.confMia?fila('Por tu forma de entrenar',`${r.confMia>0?'+':'−'}${Math.abs(r.confMia)} confianza`,r.confMia>0?'pz-mas':'pz-menos'):''}
      ${r.mental?fila('De tanto hablar contigo',`+${r.mental} Mental`,'pz-mas'):''}
      ${fila('Carga',`${Math.round(G.coachBodyLoad)} %`,G.coachBodyLoad>70?'pz-menos':'')}
    </div>
    ${G.coachPendingEvent?`<div class="pz-tarjeta" style="border-color:var(--gente)"><span class="pz-etiqueta fam-gente">Quiere hablar contigo</span><b style="display:block;margin-top:4px">${G.coachPendingEvent.title}</b><div class="pz-efectos">Te está esperando</div></div>`:''}
    ${taperWasUsed?`<div class="pz-diag mas"><b>La descarga de la víspera se notó.</b> Salió con un 5 % más de energía.</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Lo siguiente</div>
    <div class="pz-tarjeta">
      ${suggestedBlock?`<div>${suggestedBlock}</div>`:''}
      ${nextRace?`<div class="pz-efectos" style="margin-top:4px">Próxima carrera: <b>${esc(nextRace.name)}</b></div>`:'<div class="pz-diag mas" style="margin-top:4px">Era la última del año.</div>'}
    </div>
    ${isAllDone
      ?`<button class="pz-btn" onclick="doCoachVerBalance()">Ver balance de temporada →</button>`
      :`<button class="pz-btn" onclick="G._lastRaceResult=null;G.screen='coachHome';render()">Continuar →</button>`}
  </div>`;
}

// Con menos confianza que esto, no renueva. El desgaste emocional sube el listón (C-27, v116).
function coachUmbralRuptura(){return G.coachEmotionalState==='quemado'?50:40;}
function coachSeRetira(){return (G.coachAthlete?.age||24)>=EDAD_RETIRO_ATLETA;}   // RC-74 (v116)
function coachSponsorMet(sp,results){
  const fin=results.filter(r=>!r.dnf),top=n=>fin.some(r=>r.pos<=n);
  switch(sp.objKey){case 'finish2':return fin.length>=2;case 'finish3':return fin.length>=3;case 'top15':return top(15);
    case 'top10':return top(10);case 'top5':return top(5);case 'podio':return top(3);}
  return false;
}
// C-17 (v116): el dinero del año, en una sola cuenta. El balance decía €3.066 y se cobraban €1.024. Los
// patrocinadores pagan el 60 % y, si se cumple su objetivo, todo (como en Club).
function coachCuentas(){
  const rs=G.coachRaceResults||[],fee=G.coachAthlete.monthlyFee||250;
  const sponsors=(G.coachSponsors||[]).map(sp=>{const met=coachSponsorMet(sp,rs),todo=(sp.salary||0)*(sp.coachCut||0.15);return {...sp,met,paga:Math.round(todo*(met?1:0.6))};});
  const pat=sponsors.reduce((s,x)=>s+x.paga,0),comision=rs.reduce((s,r)=>s+(r.coachCut||0),0),resto=Math.max(0,12-rs.length)*fee;
  const total=(G.coachEarnings||0)-(G.coachEarningsIni||0)+(G.coachLiquidada?0:resto+pat);
  return {sponsors,pat,comision,resto,honorarios:Math.max(12,rs.length)*fee,total,gastos:total-Math.max(12,rs.length)*fee-comision-pat};
}
// Cierra las cuentas del año y cuenta el objetivo, una sola vez
function liquidaTemporada(){
  if(G.coachLiquidada||!G.coachAthlete)return;
  const k=coachCuentas(),obj=G.coachSeasonObjective;
  G.coachEarnings=(G.coachEarnings||0)+k.resto+k.pat;
  G.coachLiquidada=true;
  if(obj){
    const met=coachObjectiveMet(obj,G.coachRaceResults);
    G.coachSeasonObjective={...obj,met,confianza:coachConfia(met?obj.reward||8:obj.penalty||-5)};
  }
  coachCierraHuella();
}
window.doCoachVerBalance=()=>{liquidaTemporada();G.screen='coachSeasonEnd';autoSave();render();};

function renderCoachSeasonEnd(){
  const el=$main();
  hideChrome();
  const a=G.coachAthlete;
  if(!a){G.screen='coachHub';render();return;}
  const results=G.coachRaceResults||[];
  const wins=results.filter(r=>r.pos===1&&!r.dnf).length;
  const podiums=results.filter(r=>r.pos<=3&&!r.dnf).length;
  const bajas=results.filter(r=>r.baja).length,dnfs=results.filter(r=>r.dnf).length-bajas;
  const bestPos=results.filter(r=>!r.dnf).reduce((best,r)=>Math.min(best,r.pos),999);
  const cuentas=coachCuentas();
  const obj=G.coachSeasonObjective,objMet=!!obj?.met,objTrustDelta=obj?.confianza||0;

  const trust=G.coachTrust??60;
  const log=(G.coachDecisionLog||[]).filter(d=>d.season>=G.coachSeason-1);   // C-36 (v116): un tropiezo pesaba seis años
  const posDecisions=log.filter(d=>d.positive).length;
  const negDecisions=log.filter(d=>!d.positive).length;
  const es=etiqueta(EMOTIONAL_STATES[G.coachEmotionalState||'fresco'],G.coachAthlete);
  const thisSeasonLog=log.filter(d=>d.season===G.coachSeason);

  const retira=coachSeRetira(),umbral=coachUmbralRuptura();
  const hu=(G.coachHuella||[]).filter(h=>h.name===a.name&&h.season===G.coachSeason).slice(-1)[0],fama=hu&&TRAINER_TRAITS.find(t=>t.id===hu.ahora),era=hu&&TRAINER_TRAITS.find(t=>t.id===hu.antes);
  const isEnthusiastic=!retira&&trust>=70&&posDecisions>=2&&negDecisions===0;
  const isBreakup=!retira&&trust<umbral;

  // RC-73 (v116): el titular lo ponen los resultados; la confianza, la segunda línea y lo que dice el atleta
  const n=(x,uno,varios)=>x===1?uno:`${['cero','una','dos','tres','cuatro'][x]||x} ${varios}`,May=t=>t.charAt(0).toUpperCase()+t.slice(1);
  const otros=podiums-wins;
  const logro=wins&&wins===results.length&&wins>1?`Ha ganado todo lo que ha corrido: ${n(wins,'una carrera','carreras')}.`
    :wins?`${May(n(wins,'una victoria','victorias'))}${otros?` y ${n(otros,'otro podio','podios más')}`:''}.`
    :podiums?`${May(n(podiums,'un podio','podios'))}, que nadie le quita.`
    :bajas>=2?'La lesión se ha llevado media temporada. Lo que importa ahora es que vuelva bien.'
    :dnfs>=2?`${May(n(dnfs,'un abandono','abandonos'))}. Hay que revisar la carga y el calendario.`
    :bestPos<=5?`Sin podio, pero muy cerca: su mejor puesto, ${bestPos}.º.`
    :bestPos<=10?`Un año discreto. Su mejor puesto, ${bestPos}.º.`
    :bestPos<999?`Un año duro: no ha entrado entre los diez primeros. Su mejor puesto, ${bestPos}.º.`
    :'No ha terminado ninguna carrera este año.';
  const buena=wins>=2||podiums>=3,quien=esc(a.name);
  const historia=(G.coachAthleteHistory||[]).filter(h=>h.name===a.name),suma=k=>historia.reduce((s,h)=>s+(h[k]||0),0);
  const endingConfig=retira?{
    franja:'cierre',titleText:'Hasta aquí',
    subtitleText:`${quien} se retira con ${a.age} años.`,
    athleteQuote:trust>=70?'«He tenido otros entrenadores. Contigo es con quien quería acabar.»':trust>=40?'«Ha habido de todo entre nosotros. Pero he llegado hasta aquí, y no lo he hecho a solas.»':'«No siempre nos hemos entendido. Aun así, gracias por estar en la meta.»',
    texto:`${logro} En ${historia.length+1===1?'la única temporada':`${historia.length+1} temporadas`} contigo: ${suma('wins')+wins} ${suma('wins')+wins===1?'victoria':'victorias'} y ${suma('podiums')+podiums} ${suma('podiums')+podiums===1?'podio':'podios'}.`,
  }:{
    franja:buena?'podio':isBreakup?'negativo':'cierre',
    titleText:buena?'Un año para guardar':wins||podiums?'Buena temporada':bestPos<=10?'Temporada discreta':'Un año que pase pronto',
    subtitleText:isBreakup?`${podiums?'Y aun así, ':''}${quien} no seguirá.`:trust>=70?`${quien} se fía de ti.`:trust>=60?`${quien} quiere seguir contigo.`:`${quien} sigue, con dudas.`,
    athleteQuote:isBreakup?(negDecisions>=2?'«Hubo cosas que no entendí, y no me las explicaste.»'
        :G.coachEmotionalState==='quemado'?'«No me queda nada. No es el cuerpo. Quiero empezar con otra persona.»'
        :'«No nos hemos entendido. No es culpa de nadie. Necesito un cambio.»')
      :trust>=70?(buena?'«Esto lo hemos construido entre los dos.»':podiums?'«Este año he entendido todo lo que me mandabas. Hasta lo del martes.»':'«Los resultados no han llegado. Pero sé por qué hacemos cada cosa.»')
      :trust>=60?'«No ha estado mal. El que viene, más.»':'«Ha costado. Seguimos, pero hay cosas que hablar.»',
    texto:logro+(isBreakup?(negDecisions>=2?' Pero recuerda decisiones que le pesaron.':G.coachEmotionalState==='quemado'?' Pero el desgaste ha podido más.':' Pero la confianza no ha llegado.'):''),
  };

  // Paso 6 de la dirección visual (2026-10-30): primero el Momento (franja según cómo acaba la
  // relación, lo que dice el atleta y tu huella) y después el Resumen (objetivo, cifras,
  // economía, sponsors) y la decisión como opciones. Sin hex.
  const fila=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja ${endingConfig.franja}">
      <div class="pz-franja-sub" style="margin:0 0 4px">Temporada ${G.coachSeason}</div>
      <div class="pz-franja-num" style="font-size:34px">${endingConfig.titleText}</div>
      <div class="pz-franja-sub">${endingConfig.subtitleText}</div>
    </div>
    <div class="pz-tarjeta">
      <span class="pz-etiqueta fam-gente">${esc(a.name)}, al acabar el año</span>
      <p style="font-style:italic;margin:6px 0">${endingConfig.athleteQuote}</p>
      <div class="pz-efectos">Estado: <b>${es.label}</b></div>
    </div>
    <div class="pz-tarjeta">
      <p style="margin:0 0 ${thisSeasonLog.length?'8px':'0'}">${endingConfig.texto}</p>
      ${thisSeasonLog.length?`<div class="pz-label" style="margin-bottom:4px">Lo que recuerda de este año</div>
        ${thisSeasonLog.map(d=>`<div class="pz-diag ${d.positive?'mas':'ojo'}">${esc(d.label)}</div>`).join('')}`:''}
    </div>
    ${obj?`<div class="pz-diag ${objMet?'mas':'menos'}"><b>Objetivo de ${esc(a.name)}${objMet?' cumplido':' no cumplido'}:</b> ${obj.label} · <span class="${objTrustDelta>=0?'pz-mas':'pz-menos'}">${objTrustDelta>=0?'+':'−'}${Math.abs(objTrustDelta)} confianza</span>${obj.fromHistory?' <span class="pz-efectos">(por lo que ya habéis pasado)</span>':''}</div>`:''}
    ${fama?`<div class="pz-diag">${fama===era?'En el banquillo, sigues igual:':era?`En el banquillo, has cambiado. Antes, ${era.label}; ahora,`:yo('Ya se sabe qué entrenador{|a} eres:')} <b>${fama.label}</b>. ${fama.desc}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Resultados</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">
      ${[['Carreras',results.filter(r=>!r.dnf).length],['Podios',podiums],['Sin terminar',dnfs],['Mejor',bestPos<999?bestPos+'.º':'—']].map(([l,v])=>`<div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">${l}</div><div class="pz-num" style="font-size:20px">${v}</div></div>`).join('')}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Economía</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${fila('Honorarios (12 meses)',fmtEur(cuentas.honorarios,true),'pz-mas')}
      ${fila('Tu parte de los premios (20 %)',fmtEur(cuentas.comision,true),cuentas.comision>0?'pz-mas':'')}
      ${cuentas.pat>0?fila('Patrocinadores',fmtEur(cuentas.pat,true),'pz-mas'):''}
      ${cuentas.gastos?fila('Geles y otros gastos',fmtEur(cuentas.gastos,true),cuentas.gastos<0?'pz-menos':'pz-mas'):''}
      ${fila('<b>El año</b>',`<b>${fmtEur(cuentas.total,true)}</b>`,'pz-mas')}
      ${fila('Reputación de entrenador',`${G.coachReputation}/100`)}
    </div>
    ${cuentas.sponsors.length>0?`<div class="pz-label" style="margin:14px 0 6px">Patrocinadores</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${cuentas.sponsors.map(sp=>fila(`${esc(sp.name)}<div class="pz-efectos">${sp.objective}</div>`,`${sp.met?'✓ Cumplido':'✗ No cumplido: paga el 60 %'} · ${fmtEur(sp.paga)}`,sp.met?'pz-mas':'pz-menos')).join('')}
    </div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Qué decide</div>
    ${retira?`<div class="pz-diag"><b>${esc(a.name)} cuelga las zapatillas.</b> Su sitio en tu agencia queda libre.</div>
      <button class="pz-btn" style="margin-top:8px" onclick="doCoachNewAthlete()">Despedirle y buscar atleta →</button>`
    :isEnthusiastic?`<div class="pz-diag mas"><b>${esc(a.name)} quiere renovar, y a más.</b> Un 10 % más de honorarios y de 1 a 3 puntos más en cada habilidad.</div>
      <button class="pz-btn" style="margin-top:8px" onclick="doCoachRenewEnthusiastic()">Renovar con esas condiciones →</button>
      <button class="pz-btn sec" onclick="doCoachNewAthlete()">Buscar otro atleta</button>`
    :isBreakup?`<div class="pz-diag menos"><b>${esc(a.name)} no renueva.</b> ${negDecisions>=2?'Recuerda cada vez que decidiste en su contra.':G.coachEmotionalState==='quemado'?'Necesita otro aire.':'Nunca llegasteis a fiaros.'} <span class="pz-menos">−${COACH_REP_RUPTURA} de reputación</span>: en el circuito se sabe.</div>
      <button class="pz-btn" style="margin-top:8px" onclick="doCoachNewAthlete()">Buscar otro atleta →</button>`
    :`<div class="pz-diag"><b>${esc(a.name)} ${trust>=60?'quiere renovar':gen('está dispuest{o|a} a renovar',a)}.</b> Confianza: ${trust}/100 · ${trust>=60?'La relación funciona.':'No ha sido fácil, pero sigue.'}</div>
      <button class="pz-btn" style="margin-top:8px" onclick="doCoachNextSeason()">Renovar para la temporada ${G.coachSeason+1} →</button>
      <button class="pz-btn sec" onclick="doCoachNewAthlete()">Buscar otro atleta</button>`}
    <button class="pz-btn sec" style="margin-top:14px" onclick="saveCoachSlot();G.screen='coachHub';render()">← Tus atletas</button>
    <button class="pz-btn sec" onclick="backToMainMenu()">← Menú principal</button>
  </div>`;
}

// Renovación entusiasta: el atleta propone mejoras de condiciones
window.doCoachRenewEnthusiastic=()=>{
  if(coachSeRetira())return;
  const a=G.coachAthlete;
  const anio=coachAnioQueCierra();
  if(anio&&!confirmaRezagados(anio,true,doCoachRenewEnthusiastic))return;
  // T114: +1..3 en vez de +2..5, y se marca para que doCoachNextSeason NO sume
  // además el bono de madurez. Antes se apilaban los dos: hasta +42 puntos.
  Object.keys(a.currentStats).forEach(k=>{
    a.currentStats[k]=Math.min(100,a.currentStats[k]+1+Math.floor(Math.random()*3));
  });
  G._skipMaturityThisSeason=true;
  a.monthlyFee=Math.round((a.monthlyFee||250)*1.10);
  showToast(`Renováis. Honorarios, +10 %`);
  doCoachNextSeason(true);
};

// T114 (v83): madurez y declive. Antes, cerrar temporada daba +0..2 en los seis
// stats pasara lo que pasara, y la renovación entusiasta apilaba otro +2..5
// encima: hasta +42 puntos sin entrenar. Ahora el progreso gratis es pequeño,
// depende de la edad y se apaga; a partir de 33 empieza el declive.
// El grueso del progreso debe venir de los bloques de entrenamiento.
// C-36 (v116): `soloDeclive`, tras la renovación buena. Antes rejuvenecía: con 38 años, diez renovaciones sumaban 125 puntos.
function applyAthleteMaturity(a,soloDeclive){
  if(!a||!a.currentStats)return;
  const keys=Object.keys(a.currentStats);
  const bump=(n,lo,hi)=>{
    shuffle([...keys]).slice(0,n).forEach(k=>{
      a.currentStats[k]=Math.min(100,a.currentStats[k]+lo+Math.floor(Math.random()*(hi-lo+1)));
    });
  };
  const age=a.age||24;
  if(soloDeclive&&age<33)return;
  if(age<23)       bump(2,1,2);          // joven: crece solo por competir
  else if(age<30)  bump(1,0,1);          // madurez: casi nada
  else if(age>=33){                      // declive: velocidad y bajada se van primero
    ['velocidad','bajada'].forEach(k=>{
      if(a.currentStats[k]!==undefined)
        a.currentStats[k]=Math.max(10,a.currentStats[k]-(1+Math.floor(Math.random()*2)));
    });
  }
}

// Una línea en el historial por temporada de cada atleta. motivo: renovo · ruptura · cambio · retirada
function apuntaTemporada(motivo){
  const rs=G.coachRaceResults||[],fin=rs.filter(r=>!r.dnf);
  if(rs.length>=3&&rs.every(r=>r.pos===1&&!r.dnf))G._coachPerfectSeason=true;   // CR-38 (v76): logro coach_perfect_season
  if(!G.coachAthleteHistory)G.coachAthleteHistory=[];
  G.coachAthleteHistory.push({name:G.coachAthlete.name,season:G.coachSeason,motivo,completed:motivo==='renovo',
    wins:fin.filter(r=>r.pos===1).length,podiums:fin.filter(r=>r.pos<=3).length,bestPos:fin.reduce((b,r)=>Math.min(b,r.pos),999),
    dnfs:rs.filter(r=>r.dnf&&!r.baja).length,trust:G.coachTrust,emotionalState:G.coachEmotionalState});
}
const COACH_MOTIVO_TXT={renovo:'Renovó',ruptura:'Se fue',cambio:'Cambiaste tú',retirada:'Se retiró'};
function coachMotivoTxt(h){return COACH_MOTIVO_TXT[h.motivo]||(h.completed?'Renovó':'Se fue');}
// El hueco se queda sin atleta y con candidatos a la vista
function vaciaHuecoAtleta(motivo){
  apuntaTemporada(motivo);
  if(G.carreraVida)G.coachYear=coachYearDe(G)+1;
  G.coachAthlete=null;G.coachSeason=1;G.coachRaceResults=[];G.coachSelectedRaces=[];G.coachRaceIdx=0;
  G.coachPendingEvent=null;G.coachInjury=null;G.coachSponsors=[];G.coachLiquidada=false;
  G._coachSlotNotifs=[];
  G.coachPool=coachCandidatos();
  saveCoachSlot();
}
// Cierra la temporada del atleta activo y lo deja listo para la siguiente. Sin pantallas: también la usa
// el paso de año de los atletas que se quedaron atrás.
function cierraTemporadaAtleta(){
  liquidaTemporada();
  apuntaTemporada('renovo');
  if(G.carreraVida)G.coachYear=coachYearDe(G)+1;
  G.coachSeason++;G.coachSelectedRaces=[];G.coachRaceIdx=0;
  G.coachRaceResults=[];G.coachLastTraining=null;
  G.coachBodyLoad=Math.max(0,(G.coachBodyLoad||0)-20);
  G.coachEarningsIni=G.coachEarnings||0;G.coachLiquidada=false;G.coachDayCondition=null;
  devuelveSecuela(G.coachInjurySequel||{},G.coachAthlete.currentStats,Math.min(1,COACH_SECUELA.invierno*(1+(coachRasgo().ef.secuela||0))));
  G.coachCuenta={};G.coachDuros=0;G.coachPromesa=false;
  G.coachPendingEvent=null;G.coachLastDialogue=null;
  G.coachRaceEventPending=null;G.coachEventLog=[];
  G.coachGels=3;G.coachGelsUsed=0;G.coachRadioUsed={};G.coachAidExtras={};G.coachPreRaceBlock=null;
  G.coachSeasonObjective=null;G.coachInjury=null;G.coachSponsors=[];G.coachSponsorPool=null;G.coachRadioWindowOpen=false;
  if(G.coachEmotionalState==='quemado')G.coachEmotionalState='dudoso';
  else if(G.coachEmotionalState==='confiado'||G.coachEmotionalState==='recuperado')G.coachEmotionalState='fresco';
  generateCoachSeasonObjective();
  generateCoachSponsorPool();
  const a=G.coachAthlete;
  a.age=(a.age||24)+1;                   // T114: antes la edad nunca subía
  applyAthleteMaturity(a,G._skipMaturityThisSeason);
  G._skipMaturityThisSeason=false;
}
window.doCoachNextSeason=yaPreguntado=>{
  if(coachSeRetira()){doCoachNewAthlete();return;}   // RC-74 (v116): ya no hay otra
  const anio=coachAnioQueCierra();   // RC-56 (v115)
  if(anio&&!yaPreguntado&&!confirmaRezagados(anio,true,doCoachNextSeason))return;
  cierraTemporadaAtleta();
  checkAndUnlockAchievements(); // CR-38 (v76)
  G.screen='coachHome';G.activeTab='game';
  // v96 · Carrera de Vida: retiros de rivales, atleta extra y oferta de club se comprobaban solo
  // en doNextYear(), el cierre de Clásico, al que en fase Entrenador no se llega nunca.
  // v115: los rivales, una vez por año y no por atleta (avanzaAnioEntrenador).
  if(anio)avanzaAnioEntrenador(anio);
  if(G.carreraVida&&G.lifecyclePhase==='coach'){
    checkLifeExtraAthlete();
    if(G.screen!=='lifeAthleteOffer')checkClubOffer();
  }
  saveCoachSlot();autoSave();render();
};

window.doCoachNewAthlete=()=>{
  const anio=coachAnioQueCierra();   // RC-56 (v115): cambiar de atleta también cierra el año
  if(anio&&!confirmaRezagados(anio,true,doCoachNewAthlete))return;
  liquidaTemporada();
  const motivo=coachSeRetira()?'retirada':G.coachTrust<coachUmbralRuptura()?'ruptura':'cambio';
  if(motivo==='ruptura'){
    G.coachReputation=Math.max(0,(G.coachReputation||0)-COACH_REP_RUPTURA);
    showToast(`${G.coachAthlete.name.split(' ')[0]} se va, y lo cuenta: −${COACH_REP_RUPTURA} de reputación`);
  }
  vaciaHuecoAtleta(motivo);
  checkAndUnlockAchievements();
  if(anio)avanzaAnioEntrenador(anio);
  G.screen='coachSelect';autoSave();render();
};
function renderCoachHub(){
  const el=$main();
  hideChrome();
  saveCoachSlot(); // T111/T112 (v92): una vez antes de pintar, no una por slot (DS12, v95: estaba dos veces)
  const roster=G.coachRoster||[];
  const rep=G.coachReputation||0;
  // E2: detectar desbloqueo de slot y celebrar
  const prevRep=G._prevCoachRep||0;
  if(prevRep<40&&rep>=40&&!G._slot1Celebrated){
    G._slot1Celebrated=true;
    setTimeout(()=>showToast('Ya puedes entrenar a un segundo atleta'),400);
  }
  if(prevRep<70&&rep>=70&&!G._slot2Celebrated){
    G._slot2Celebrated=true;
    setTimeout(()=>showToast('Ya puedes entrenar a un tercer atleta'),400);
  }
  G._prevCoachRep=rep;
  // Paso 6 de la dirección visual (2026-10-30): tipo Hub de modo (como el del Club): cabecera con
  // el acento, cifras, barra de reputación y los slots como opciones; bloqueados con motivo.
  const repTier=rep<20?{label:yo('Entrenador{|a} novat{o|a}')}:rep<40?{label:yo('Entrenador{|a} regional')}:rep<60?{label:yo('Entrenador{|a} conocid{o|a}')}:rep<80?{label:yo('Entrenador{|a} nacional')}:{label:yo('Entrenador{|a} de élite')};
  const filledSlots=roster.filter(s=>s&&s.coachAthlete).length;

  // Build slot cards
  const slotCards=[0,1,2].map(idx=>{
    const slot=roster[idx];
    const unlocked=coachSlotUnlocked(idx);
    const notifs=coachSlotNotifCount(idx);
    const hasAthlete=slot&&slot.coachAthlete;

    if(!unlocked&&!hasAthlete){   // v116: si la reputación baja, quien ya está contigo sigue contigo
      const reqRep=idx===1?40:70;
      return`<div class="pz-opcion pz-bloqueado"><b>Hueco ${idx+1}</b>${motivoHTML(`Con ${reqRep} de reputación (tienes ${rep})`)}</div>`;
    }
    if(!hasAthlete){
      return`<button class="pz-opcion sin-check" style="border-style:dashed" onclick="addCoachSlot(${idx})"><b>+ Buscar otro atleta</b><div class="pz-efectos">Te presentan a tres; eliges a quién</div></button>`;
    }
    const a=slot.coachAthlete;
    const trust=slot.coachTrust??60;
    const season=slot.coachSeason||1;
    const raceIdx=slot.coachRaceIdx||0;
    const totalRaces=(slot.coachSelectedRaces||[]).length;
    const allDone=totalRaces>0&&raceIdx>=totalRaces;
    const nextRace=totalRaces>0?(slot.coachSelectedRaces||[])[raceIdx]:null;
    const pendingEvent=slot.coachPendingEvent&&!slot.coachPendingEvent.resolved;
    const injury=slot.coachInjury&&slot.coachInjury.racesLeft>0;
    const unreadNotifs=(slot._coachSlotNotifs||[]).filter(x=>!x.read);
    const isActive=(G.coachActiveIdx||0)===idx;

    // Status text
    let statusText='';
    if(allDone)statusText='Temporada corrida: falta el balance';
    else if(totalRaces===0)statusText='Sin calendario';
    else if(injury)statusText=`Lesión: ${slot.coachInjury.racesLeft} carrera${slot.coachInjury.racesLeft!==1?'s':''} de baja`;
    else if(nextRace)statusText=`Próxima: ${nextRace.name}`;
    else statusText='Entrenando';

    return`<button class="pz-opcion sin-check${isActive?' sel':''}" onclick="switchCoachSlot(${idx})">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:24px">${a.flag}</span>
        <span class="pz-fila-txt" style="min-width:0">
          <span style="display:flex;align-items:center;gap:6px"><b>${esc(a.name)}</b>${notifs>0?`<span class="notif-dot ${pendingEvent||unreadNotifs.some(n=>n.type==='urgent')?'urgent':''}"></span>`:''}${isActive?'<span class="pz-chip" style="margin:0;background:var(--acc-t)">Activo</span>':''}</span>
          <div class="pz-efectos">Temporada ${season} · ${specDe(a.spec,a)} · confianza <span class="${trust<30?'pz-menos':''}">${trust}/100</span></div>
          <div style="margin-top:2px">${statusText}</div>
          ${unreadNotifs.length>0?`<div style="margin-top:6px">${unreadNotifs.slice(0,2).map(n=>`<div class="pz-diag">${n.text}</div>`).join('')}${unreadNotifs.length>2?`<div class="pz-efectos">+${unreadNotifs.length-2} más</div>`:''}</div>`:''}
        </span>
      </div>
    </button>`;
  }).join('');

  const hist=G.coachAthleteHistory||[];
  const totalWins=hist.reduce((s,h)=>s+(h.wins||0),0);
  const totalAthletes=coachAtletasDistintos();

  el.innerHTML=`<div class="pz">
    <div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px">
      <div class="pz-label">Tu agencia</div>
      <div class="pz-titulo" style="margin:2px 0 8px">${repTier.label}</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;gap:6px">
        ${[['Reputación',`${rep}/100`],['Atletas',totalAthletes],['Victorias',totalWins]].map(([l,v])=>`<div><div class="pz-num" style="font-size:20px">${v}</div><div class="pz-efectos">${l}</div></div>`).join('')}
      </div>
      <div class="pz-barra" style="margin-top:10px"><div class="pz-relleno" style="width:${rep}%;background:var(--acc)"></div></div>
      ${rep<40?`<div class="pz-efectos" style="margin-top:4px;text-align:center">Con 40 cabe un segundo atleta; con 70, un tercero</div>`:''}
    </div>
    ${filledSlots<(rep>=70?3:2)&&((G._slot1Celebrated&&rep>=40&&rep<70)||(G._slot2Celebrated&&rep>=70))?`<div class="pz-diag mas"><b>${rep>=70?'Tienes sitio para tres atletas':'Tienes sitio para dos atletas'}</b> ${rep>=70?'A la vez. Las tardes se te van a quedar cortas.':'Cuando quieras, elige a quién.'}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Tus atletas</div>
    ${slotCards}
    ${hist.length>0?`<div class="pz-label" style="margin:14px 0 6px">Los que han pasado</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${hist.slice(-4).reverse().map(h=>`<div class="pz-fila"><span class="pz-fila-txt">${esc(h.name)}<div class="pz-efectos">Temporada ${h.season} · ${h.wins||0} victorias · acabó con ${h.trust} de confianza</div></span><span class="pz-chip ${h.completed?'mas':'menos'}" style="margin:0">${coachMotivoTxt(h)}</span></div>`).join('')}
    </div>`:''}
    <button class="pz-btn sec" style="margin-top:12px" onclick="backToMainMenu()">← Menú principal</button>
  </div>`;
}

// C-33 (v116): el palmarés contaba cada temporada como un atleta más
function coachAtletasDistintos(){return new Set([...(G.coachAthleteHistory||[]).map(h=>h.name),...coachAtletasVivos().map(s=>s.coachAthlete.name)]).size;}
// v96 · Primer hueco desbloqueado y vacío del roster, o -1. Guarda antes el slot activo: si
// no, el atleta que estás viendo podría no constar todavía en G.coachRoster.
function coachFreeSlotIdx(){
  saveCoachSlot();
  for(let i=0;i<3;i++){
    if(coachSlotUnlocked(i)&&!(G.coachRoster&&G.coachRoster[i]&&G.coachRoster[i].coachAthlete))return i;
  }
  return -1;
}
window.addCoachSlot=idx=>{
  // Determine which slot to fill: if idx given, use it; else find first empty unlocked slot
  let targetIdx=idx!==undefined?idx:-1;
  if(targetIdx===-1){
    for(let i=0;i<3;i++){
      if(coachSlotUnlocked(i)&&!(G.coachRoster&&G.coachRoster[i]&&G.coachRoster[i].coachAthlete)){
        targetIdx=i;break;
      }
    }
  }
  if(targetIdx===-1){showToast('No te queda ningún hueco');return;}
  // Save current slot, switch to target, show select
  saveCoachSlot();
  G.coachActiveIdx=targetIdx;
  const anioHueco=G.coachRoster[targetIdx]?.coachYear??null;   // RC-56: vaciar un hueco no regala otra temporada este año
  // Hueco vacío, con los valores de una partida nueva. El estilo es tuyo, no del atleta; el rasgo ni siquiera está en los huecos.
  const fresh=freshState();
  coachSlotKeys().forEach(k=>{if(k!=='coachTrainerStyle')G[k]=cloneSlotValue(fresh[k]);});
  G.coachYear=anioHueco;
  G.coachPool=coachCandidatos();
  G.screen='coachSelect';render();
};

// Delegar (Iñigo, 24-12-2026): peor que dirigir. La misma carrera, sin geles ni radio, a no fallar: no gana, y
// da la mitad de confianza y de reputación. Antes se resolvía con otra cuenta en la que salía mejor.
window.doCoachDelegateRace=()=>{
  const race=(G.coachSelectedRaces||[])[G.coachRaceIdx];
  if(!race||(G.coachInjury&&G.coachInjury.racesLeft>0))return;
  const a=G.coachAthlete,data=coachBuildRaceData(race,aplicaAjusteSalida());
  data.segments.forEach((s,i)=>{if(s.isAid&&data.dnfEn==null)coachSigue(data,i,coachVaVacio(s));});
  const time=data.totalTime*(1.02+(coachRasgo().ef.delegaRitmo||0)),roto=data.dnfEn!=null;
  const r=cierraCarreraAtleta(race,roto?{motivo:data.dnfMotivo,delegada:true,parte:data.segments[data.dnfEn].parte}
    :{pos:Math.max(2,1+data.rivals.filter(x=>x.time<time).length),time,delegada:true,rivals:data.rivals});
  addCoachNotif(`${race.name}: ${r.dnf?COACH_DNF_TXT[r.dnfReason]:(r.pos<=3?'¡Podio! ':'')+r.pos+'.º'} · ${G.coachLastDialogue}`,'race_result');
  saveCoachSlot();
  showToast(`${a.name}: ${r.dnf?'no ha terminado':r.pos+'.º'}`);
  coachVaAlInicio();autoSave();render();
};

// RC-39 (v115): Finanzas del entrenador. Antes salía la del corredor, con sueldo y patrocinadores que ya no se cobran.
function renderCoachFinancesTab(){
  const el=$main();
  const F=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
  const at=coachAtletasVivos();
  el.innerHTML=`<div class="pz">
    <div class="pz-tarjeta">
      <div class="pz-label">Tus ganancias como entrenador</div>
      <div class="pz-num pz-mas" style="font-size:40px;line-height:1.1">${fmtEur(coachGanancias())}</div>
      <div class="pz-efectos">Lo cobrado con ${at.length===1?'tu atleta':'los atletas que llevas'}. Honorarios: <span class="pz-num">${fmtEur(coachHonorariosMes())}/mes</span>.</div>
    </div>
    ${at.map(s=>{const a=s.coachAthlete,rs=s.coachRaceResults||[];
      const com=rs.reduce((x,r)=>x+(r.coachCut||0),0),pat=(s.coachSponsors||[]).reduce((x,sp)=>x+Math.round((sp.salary||0)*(sp.coachCut||0.15)),0);
      return `<div class="pz-label" style="margin:14px 0 6px">${a.flag} ${esc(a.name)}</div>
      <div class="pz-tarjeta" style="padding:2px 14px">
        ${F('Honorarios',fmtEur(a.monthlyFee||250)+'/mes')}
        ${F('Tu parte de los premios, esta temporada',fmtEur(com,true),com>0?'pz-mas':'')}
        ${pat>0?F('Sus patrocinadores, si cumple',fmtEur(pat,true),'pz-mas'):''}
        ${F('<b>Cobrado hasta hoy</b>',`<b>${fmtEur(s.coachEarnings||0)}</b>`,'pz-mas')}
      </div>`;}).join('')}
    <p class="pz-efectos">Cobras al acabar cada carrera: los honorarios de un mes y el 20 % del premio, menos los geles (${fmtEur(COACH_GEL_COST)} cada uno). Al cerrar el año, los meses que falten y los patrocinadores.</p>
    ${G.carreraVida?`<div class="pz-diag">Tus ahorros de cuando corrías, <span class="pz-num">${fmtEur(G.money||0)}</span>, van aparte${G.lifecyclePhase==='coach'?'. De ahí saldría la inversión si un día fundas un club':''}.</div>`:''}
  </div>`;
}

// ══════════════════════════════════════
//  MODO CLUB — PANTALLAS
function renderCoachAthleteTab(){
  const el=$main();
  const a=G.coachAthlete;
  if(!a){el.innerHTML='<div class="hint" style="margin-top:20px">Sin atleta activo.</div>';return;}
  const pl=etiqueta(PERSONALITY_LABEL[a.personality],a);
  const load=G.coachBodyLoad||0;
  const es=etiqueta(EMOTIONAL_STATES[G.coachEmotionalState||'fresco'],G.coachAthlete);
  const decisionLog=(G.coachDecisionLog||[]).slice(-6); // últimas 6 decisiones
  // Paso 6 de la dirección visual (2026-10-30): tipo Ficha (como la de Corredor): cabecera,
  // barras con tokens, fuerte/débil/tendencia en cifras y alertas como diagnósticos.
  const statRow=(k,v,der)=>`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span class="pz-efectos" style="width:84px">${statTxt(k)}</span><div class="pz-barra" style="flex:1"><div class="pz-relleno" style="width:${v}%;background:var(--acc)"></div></div><span class="pz-num" style="width:30px;text-align:right">${der}</span></div>`;
  const stats=Object.entries(a.currentStats);
  const sorted=[...stats].sort((x,y)=>y[1]-x[1]);
  const top=sorted[0];const weak=sorted[sorted.length-1];
  // Tendencia: comparar con baseStats
  const improving=stats.filter(([k,v])=>v>(a.baseStats[k]||v)).length;
  const declining=stats.filter(([k,v])=>v<(a.baseStats[k]||v)).length;
  const trendLabel=improving>declining?'↗ Mejorando':declining>improving?'↘ Bajando':'→ Estable';
  // Alertas
  const alerts=[];
  if((G.coachBodyLoad||0)>75)alerts.push({cls:'menos',text:'Mucha carga: puede lesionarse'});
  if(G.coachTrust<coachUmbralRuptura())alerts.push({cls:'ojo',text:`Se le acaba la confianza: por debajo de ${coachUmbralRuptura()} no renueva`});
  if(coachSecuelaTxt())alerts.push({cls:'',text:'Secuela de lesión, se va recuperando: '+coachSecuelaTxt()});
  if(weak[1]<40)alerts.push({cls:'ojo',text:`Punto débil: ${weak[0]} (${weak[1]})`});
  if(G.coachEmotionalState==='quemado')alerts.push({cls:'',text:gen('Está quemad{o|a}. Antes que las piernas, la cabeza',G.coachAthlete)});
  const cap=statTxt;
  el.innerHTML=`<div class="pz">
    <div class="pz-tarjeta">
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:30px">${a.flag}</span>
        <span class="pz-fila-txt"><span class="pz-titulo" style="font-size:22px;margin:0">${esc(a.name)}</span><div class="pz-efectos">${a.age} años · ${specDe(a.spec,a)}</div></span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${coachChip(pl.label)}${coachChip(es.label,es.desc)}</div>
      <div class="pz-efectos" style="margin-top:4px;font-style:italic">${es.desc}</div>
    </div>
    ${G.carreraVida&&G.lifecyclePhase==='overlap'?`<div class="pz-diag">Le dedicas <b>${G.lifeAthleteHours||0} h a la semana</b>${(G.lifeAthleteHours||0)>0?`: al cerrar tu temporada ganará +1 en ${lifeAthleteSeasonGain(G.lifeAthleteHours)} habilidad${lifeAthleteSeasonGain(G.lifeAthleteHours)>1?'es':''}`:'. Se asignan en tu bloque de entrenamiento'}.</div>`:''}
    <div class="pz-tarjeta">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="pz-label">Confianza</span><span class="pz-num">${G.coachTrust}/100</span></div>
      <div class="pz-barra"><div class="pz-relleno" style="width:${G.coachTrust}%;background:${G.coachTrust>=60?'var(--pos)':G.coachTrust>=coachUmbralRuptura()?'var(--avi-bar)':'var(--neg)'}"></div></div>
    </div>
    ${fichaHTML('co_forma')}
    ${coachRasgoFichaHTML()}
    <div class="pz-label" style="margin:14px 0 6px">En qué destaca</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center">
      <div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">Punto fuerte</div><b>${cap(top[0])}</b><div class="pz-num pz-mas">${top[1]}</div></div>
      <div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">Punto débil</div><b>${cap(weak[0])}</b><div class="pz-num">${weak[1]}</div></div>
      <div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">Tendencia</div><b class="${improving>declining?'pz-mas':declining>improving?'pz-menos':''}">${trendLabel}</b></div>
    </div>
    ${alerts.length?`<div style="margin-top:6px">${alerts.map(al=>`<div class="pz-diag ${al.cls}">${al.text}</div>`).join('')}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Habilidades</div>
    <div class="pz-tarjeta">${stats.map(([k,v])=>statRow(k,v,v)).join('')}</div>
    <div class="pz-tarjeta">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="pz-label">Carga</span><span class="pz-num">${Math.round(load)} %</span></div>
      <div class="pz-barra"><div class="pz-relleno" style="width:${load}%;background:${load>70?'var(--neg)':load>50?'var(--avi-bar)':'var(--pos)'}"></div></div>
      <div class="pz-efectos" style="margin-top:4px">${load>70?'Alta: puede lesionarse':load>50?'Media: cuidado con los bloques duros':'En buena forma'}</div>
    </div>
    ${decisionLog.length>0?`<div class="pz-label" style="margin:14px 0 6px">Lo que recuerda de ti</div>
    <div class="pz-tarjeta">${decisionLog.map(d=>`<div class="pz-diag ${d.positive?'mas':'ojo'}">${esc(d.label)} <span class="pz-efectos">· temporada ${d.season}</span></div>`).join('')}</div>`:''}
  </div>`;
}

function renderCoachRepTab(){
  const el=$main();
  const hist=G.coachAthleteHistory||[];
  const curResults=G.coachRaceResults||[];
  const curWins=curResults.filter(r=>r.pos===1&&!r.dnf).length;
  const curPodiums=curResults.filter(r=>r.pos<=3&&!r.dnf).length;
  const curBest=curResults.filter(r=>!r.dnf).reduce((b,r)=>Math.min(b,r.pos),999);
  const totalWins=hist.reduce((s,h)=>s+(h.wins||0),0)+curWins;
  const totalPodiums=hist.reduce((s,h)=>s+(h.podiums||0),0)+curPodiums;
  const totalAthletes=coachAtletasDistintos();
  const totalSeasons=hist.length+coachAtletasVivos().length;
  const rep=G.coachReputation||0;
  const repTier=rep<20?{label:yo('Novat{o|a}')}:rep<40?{label:'Regional'}:rep<60?{label:yo('Conocid{o|a}')}:rep<80?{label:'Nacional'}:{label:'Élite'};
  const repDesc=rep<20?'Casi nadie sabe quién eres.':rep<40?'En las carreras regionales te saludan.':rep<60?'Los atletas preguntan por ti.':rep<80?'Te llaman desde otras provincias.':'Los mejores te buscan a ti.';
  const a=G.coachAthlete;

  // Build per-season data for sparkline
  const allSeasons=[
    ...hist.map(h=>({name:h.name,season:h.season,wins:h.wins||0,podiums:h.podiums||0,trust:h.trust,completed:h.completed,motivo:h.motivo,bestPos:h.bestPos||999})),
    ...(a?[{name:a.name,season:G.coachSeason,wins:curWins,podiums:curPodiums,trust:G.coachTrust,completed:false,bestPos:curBest,current:true}]:[])
  ].sort((a,b)=>a.season-b.season);

  // Paso 6 de la dirección visual (2026-10-30): tipo Lista (Reputación): cifra grande, palmarés,
  // temporada actual con la diferencia sobre la base y el historial en filas.
  const statRow=(k,v,der)=>`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span class="pz-efectos" style="width:84px">${statTxt(k)}</span><div class="pz-barra" style="flex:1"><div class="pz-relleno" style="width:${v}%;background:var(--acc)"></div></div><span class="pz-num" style="width:30px;text-align:right">${der}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-tarjeta">
      <div style="display:flex;align-items:baseline;gap:8px"><span class="pz-num" style="font-size:34px">${rep}</span><span class="pz-efectos">/100 · reputación · <b>${repTier.label}</b></span></div>
      <div class="pz-barra" style="margin:8px 0"><div class="pz-relleno" style="width:${rep}%;background:var(--acc)"></div></div>
      <div class="pz-efectos">${repDesc}</div>
    </div>
    ${coachFamaHTML()}
    <div class="pz-label" style="margin:14px 0 6px">Palmarés</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">
      ${[['Atletas',totalAthletes],['Temporadas',totalSeasons],['Victorias',totalWins],['Podios',totalPodiums]].map(([l,v])=>`<div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">${l}</div><div class="pz-num" style="font-size:20px">${v}</div></div>`).join('')}
    </div>
    ${a?`<div class="pz-label" style="margin:14px 0 6px">Este año, con ${esc(a.name)}</div>
    <div class="pz-tarjeta">
      <div class="pz-efectos" style="margin-bottom:8px">Temporada ${G.coachSeason} · ${specDe(a.spec,a)} · confianza <b>${G.coachTrust}/100</b></div>
      ${Object.entries(a.currentStats).map(([k,v])=>{const diff=v-(a.baseStats?.[k]??50);
        return statRow(k,v,`<span class="${diff>0?'pz-mas':diff<0?'pz-menos':''}">${diff>0?'+':diff<0?'−':''}${Math.abs(diff)||0}</span>`);}).join('')}
    </div>`:''}
    ${allSeasons.length>0?`<div class="pz-label" style="margin:14px 0 6px">Historial de temporadas</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${allSeasons.map(s=>`<div class="pz-fila"><span class="pz-fila-txt"><b>${esc(s.name)}</b>
        <div class="pz-efectos">Temporada ${s.season} · ${plural(s.wins,'victoria','victorias')} · ${plural(s.podiums,'podio','podios')}${s.bestPos<999?` · mejor puesto, ${s.bestPos}.º`:''} · confianza ${s.trust}</div></span>
        <span class="pz-chip ${s.current?'':s.completed?'mas':'menos'}" style="margin:0;${s.current?'background:var(--acc-t)':''}">${s.current?'En curso':coachMotivoTxt(s)}</span></div>`).join('')}
    </div>`:consejoHTML('coach_rep_hist','Completa tu primera temporada','para ver el historial.')}
  </div>`;
}

// ── Mid-race event resolution (Tanda 2) ──
window.doCoachMidRaceEvent=choiceIdx=>{
  const evt=G.coachRaceEventPending;if(!evt)return;
  const choice=evt.choices[choiceIdx];if(!choice)return;
  recuerdaEvento('entrenador',evt.id);
  if(choice.trust)coachConfia(choice.trust);
  if(choice.reputation)G.coachReputation=Math.min(100,(G.coachReputation||0)+(choice.reputation||0));
  if(choice.dnf){coachAbandona('evento');return;}
  const data=G.coachRaceData,s=data&&data.segments[G.coachRaceAnimIdx-1];
  if(s){
    s.dT+=choice.timeMod||0;s.dL+=choice.legBoost||0;s.dE+=(choice.energyBoost||0)-(choice.energyCost||0);
    if(choice.azar&&Math.random()<choice.azar.prob){   // C-31 (v116): el riesgo que anunciaba y no existía
      showToast(choice.azar.texto);
      s.dT+=choice.azar.timeMod||0;
      if(choice.azar.dnf&&G.coachRaceAnimIdx<data.segments.length){data.dnfEn=G.coachRaceAnimIdx;data.dnfMotivo=choice.azar.dnf;}
    }
    coachRecalcula(data);
  }
  if(!G.coachEventLog)G.coachEventLog=[];
  G.coachEventLog.push({evtId:evt.id,choice:choice.text,trust:choice.trust||0});
  G.coachRaceEventPending=null;
  autoSave();startCoachRaceAnim();render();
};

// ── Between-race event generator (Tanda 1) ──
// C-40 (v116): los que piden algo para tener sentido
const COACH_ENTRE_SI={
  sponsor_pressure:()=>(G.coachSponsors||[]).length>0,
  overtraining_signal:()=>G.coachBodyLoad>=45,
  personal_best_ambition:()=>G.coachBodyLoad>=20,
  rival_obsession:()=>!!G.coachNemesis&&G.coachNemesis.wins>0,
  // El desencanto (RC-200, v117): lo que tiene que pasar para que te lo diga
  queja_protector:()=>coachRasgo().rel==='choca'&&(coachPideDuras(G)||(G.coachSelectedRaces||[]).length<3)&&!!coachCambioDura(),
  queja_ganador:()=>{const l=(G.coachRaceResults||[]).filter(r=>!r.baja).slice(-2);return l.length===2&&l.every(coachSinPodio)&&G.coachBodyLoad>=60;},
  queja_exigente:()=>G.coachDuros>=2&&G.coachBodyLoad>60,
  queja_comunicador:()=>!!(G.coachRaceResults||[]).slice(-1)[0]?.delegated,
};
function generateCoachBetweenEvent(){
  if(!G.coachAthlete)return;
  const already=(G.coachEventLog||[]).map(e=>e.evtId);
  const queja=COACH_BETWEEN_EVENTS.find(e=>e.rasgo&&e.rasgo===G.coachTrait&&!already.includes(e.id)&&COACH_ENTRE_SI[e.id]());
  pasaVez('entrenador_entre');
  if(queja){G.coachPendingEvent=queja;return;}
  // v136: primero si pasa algo (lo mismo que antes, siete de cada diez veces) y después qué
  if(Math.random()>=0.7)return;
  const e=sorteaEvento('entrenador_entre',COACH_BETWEEN_EVENTS.filter(e=>!e.rasgo&&(!COACH_ENTRE_SI[e.id]||COACH_ENTRE_SI[e.id]())).map(e=>({id:e.id,peso:e.prob})));
  if(e)G.coachPendingEvent=COACH_BETWEEN_EVENTS.find(x=>x.id===e.id);
}

// ── Render between-race event (Tanda 1) ──
function renderCoachEvent(){
  const el=$main();
  const ev=G.coachPendingEvent;
  if(!ev){G.screen='coachHome';render();return;}
  const a=G.coachAthlete;
  const name=a?.name||'el atleta';
  const desc=coachEventText(ev.desc);
  // Paso 6 de la dirección visual (2026-10-30): tipo Evento de familia gente; efectos en línea.
  el.innerHTML=`<div class="pz">
    <span class="pz-etiqueta fam-gente">Entre carreras · ${esc(name)}</span>
    <div class="pz-titulo">${ev.title}</div>
    <p style="font-style:italic;line-height:1.6">${desc}</p>
    ${ev.choices.map((c,ci)=>{
      const meta=[];
      if(c.trust)meta.push(`<span class="${c.trust>0?'pz-mas':'pz-menos'}">${masMenos(coachGana(coachCharla(c.trust)))} confianza</span>`);
      if(c.bodyLoad)meta.push(`<span class="${c.bodyLoad<0?'pz-mas':'pz-menos'}">${masMenos(c.bodyLoad)} carga</span>`);
      if(c.money)meta.push(`<span class="${c.money>0?'pz-mas':'pz-menos'}">${c.money>0?'+':'−'}${fmtEur(Math.abs(c.money))}</span>`);
      if(c.reputation)meta.push(`<span class="pz-mas">+${c.reputation} de reputación</span>`);
      if(c.stat)Object.entries(c.stat).forEach(([k,v])=>meta.push(`<span class="pz-mas">+${v} ${statTxt(k)}</span>`));
      if(c.promesa)meta.push(`si luego delegas, <span class="pz-menos">−${-COACH_RASGO.promesa} confianza</span>`);
      const cambio=c.carreraDura&&coachCambioDura();
      if(cambio)meta.push(`entra ${esc(cambio.entra.name)}${cambio.sale?` en lugar de ${esc(cambio.sale.name)}`:''}`);
      const ok=coachPuedePagar(c);   // v111: el dinero sale de tus ganancias con el atleta
      return`<button class="pz-opcion sin-check${ok?'':' pz-bloqueado'}" ${ok?`onclick="doCoachEventChoice(${ci})"`:''}><b>${coachEventText(c.text)}</b>${meta.length?`<div class="pz-efectos">${meta.join(' · ')}</div>`:''}${ok?'':motivoHTML('No te llega con lo ganado')}</button>`;
    }).join('')}
  </div>`;
}

window.doCoachEventChoice=choiceIdx=>{
  const ev=G.coachPendingEvent;if(!ev)return;
  const c=ev.choices[choiceIdx];if(!c||!coachPuedePagar(c))return;
  const delta=coachConfia(coachCharla(c.trust));
  coachApuntaGesto(c);
  if(c.promesa)G.coachPromesa=true;
  if(c.stat)Object.entries(c.stat).forEach(([k,v])=>coachSumaStat(G.coachAthlete,k,v));
  const cambio=c.carreraDura&&coachCambioDura();
  if(cambio){
    G.coachSelectedRaces=[...G.coachSelectedRaces.filter(r=>r.id!==cambio.sale?.id),cambio.entra].sort((a,b)=>a.month-b.month);
  }
  if(c.bodyLoad)G.coachBodyLoad=Math.max(0,Math.min(100,(G.coachBodyLoad||0)+(c.bodyLoad||0)));
  if(c.money)G.coachEarnings=Math.max(0,(G.coachEarnings||0)+c.money);   // v111: iba a G.money, el dinero del corredor
  if(c.reputation)G.coachReputation=Math.min(100,(G.coachReputation||0)+(c.reputation||0));
  // Registrar decisión si el evento la define
  if(c.decisionType)logCoachDecision(c.decisionType, coachEventText(c.text).replace(/[«»]/g,'').slice(0,60), c.decisionPositive===true);
  showToast(delta?`${masMenos(delta)} de confianza`:'Hablado');
  if(!G.coachEventLog)G.coachEventLog=[];
  G.coachEventLog.push({evtId:ev.id,choice:c.text,trust:c.trust||0});
  G.coachPendingEvent=null;
  updateEmotionalState();
  G.screen='coachHome';autoSave();render();
};

// DS05 (v95): el objetivo guardaba su comprobación como función (checkAll).
// JSON.stringify la tira al guardar y cloneSlotValue cae a JSON al cambiar de
// slot, así que tras recargar o cambiar de atleta el objetivo salía SIEMPRE
// fallido: el jugador perdía confianza aunque lo hubiera cumplido. Ahora el
// objetivo es solo datos (id + prevBest) y se evalúa aquí por id. Cada rama
// reproduce el checkAll que se ejecutaba de verdad en partida —no los `check` de
// COACH_SEASON_OBJECTIVES, que no coinciden—, comparado contra v94.
function coachObjectiveMet(obj,all){
  const res=(all||[]).filter(r=>!r.baja);           // la que se salta por lesión no es un abandono
  const fin=res.filter(x=>!x.dnf);
  switch(obj&&obj.id){
    case 'win_elite':     return fin.some(r=>r.pos===1&&['elite','nacional'].includes(r.tier||''));
    case 'no_abandon':
    case 'no_dnf_season':
    case 'perf_no_dnf':   return res.length>0&&fin.length===res.length;
    case 'podio_x2':      return fin.filter(x=>x.pos<=3).length>=2;
    case 'top10_all':     return res.length>0&&res.every(x=>!x.dnf&&x.pos<=10);
    case 'finish_all':    return fin.length>0&&fin.length>=(G.coachSelectedRaces||[]).length;
    case 'perf_time':     return fin.some(x=>x.marca);
    case 'no_injury':     return !obj.lesionGrave;
    case 'two_races':     return fin.length>=2;
    case 'first_podio':   return fin.some(r=>r.pos<=3);
    case 'improve_pb':
    case 'beat_pb':       return Math.min(...fin.map(x=>x.pos))<(obj.prevBest??999);
    case 'rebuild_trust': return G.coachTrust>=60;
    case 'zegama_time':   return fin.some(r=>['nacional','elite'].includes(r.tier||'')&&r.pos<=10);
    case 'perf_top5':     return fin.some(x=>x.pos<=5&&['regional','nacional','elite'].includes(x.tier||''));
  }
  return false;
}
// RC-114 (v116): los que no se podían fallar el primer año o no se podían cumplir tras ganar, no se sortean
function coachObjetivoVale(o,a,prevBest){
  if(o.id==='improve_pb')return prevBest<999&&prevBest>1;
  if(o.id==='perf_time')return Object.keys(a.marcas||{}).length>0;
  if(o.id==='win_elite')return (G.coachSeason||1)>=2;
  return true;
}

// ── Generate season objective ──
function generateCoachSeasonObjective(){
  const a=G.coachAthlete;if(!a)return;
  const hist=G.coachAthleteHistory||[];
  const season=G.coachSeason||1;
  const lastSeason=hist.filter(h=>h.name===a.name).slice(-1)[0];   // RC-114 (v116): era la última de cualquiera de tus atletas
  const prevBest=lastSeason?.bestPos||999;

  // Pool base por personalidad
  const basePool=(COACH_SEASON_OBJECTIVES[a.personality]||COACH_SEASON_OBJECTIVES.obediente).filter(o=>coachObjetivoVale(o,a,prevBest));

  // Pool extra basado en historial (solo temporada 2+)
  const historyPool=[];
  if(season>=2){
    if(lastSeason&&lastSeason.wins===0&&lastSeason.podiums===0){
      historyPool.push({id:'first_podio',label:'Su primer podio contigo',
        desc:`«El año pasado no pisamos un podio. Este, sí.»`,reward:+15,penalty:-8});
    }
    if(lastSeason&&(lastSeason.dnfs||0)>=2){
      historyPool.push({id:'no_dnf_season',label:'Temporada completa sin abandonos',
        desc:`«El año pasado me quedé a medias dos veces. Este quiero llegar.»`,
        reward:+10,penalty:-6});
    }
    if(prevBest<999&&prevBest>5){
      historyPool.push({id:'beat_pb',label:`Superar su mejor puesto del año pasado (${prevBest}.º)`,
        desc:`«El año pasado, ${prevBest}.º. Este, delante.»`,
        reward:+12,penalty:-5});
    }
    if(lastSeason&&lastSeason.trust<50){
      historyPool.push({id:'rebuild_trust',label:'Rehacer la relación: acabar con 60 de confianza o más',
        desc:`«El año pasado acabamos mal. No quiero otro así.»`,
        reward:+14,penalty:-4});
    }
    if(season>=3&&a.personality==='perfeccionista'){
      historyPool.push({id:'zegama_time',label:'Entre los diez primeros en una carrera nacional o élite',
        desc:`«${gen('Estoy list{o|a}',a)}. Lo he mirado por todos lados.»`,
        reward:+18,penalty:-10});
    }
  }

  // Elegir: si hay historial relevante, 60% de probabilidad de usarlo
  const useHistory=historyPool.length>0&&Math.random()<0.6;
  const pool=useHistory?historyPool:basePool;
  const chosen=pool[Math.floor(Math.random()*pool.length)];

  G.coachSeasonObjective={
    id:chosen.id,label:chosen.label,desc:chosen.desc,
    reward:chosen.reward,penalty:chosen.penalty,met:false,
    fromHistory:useHistory,
    prevBest,   // DS05 (v95): beat_pb compara con el mejor puesto del año pasado tal como era al generarse
  };
}

// ── Generate sponsor pool for the season ──
function generateCoachSponsorPool(){
  const season=G.coachSeason||1;
  const tier=season<=1?1:2;
  const pool=shuffle([...COACH_SPONSORS_POOL].filter(s=>s.tier<=tier));
  G.coachSponsorPool=pool.slice(0,3);
}

// ── Sponsors screen ──
function renderCoachSponsors(){
  const el=$main();
  const a=G.coachAthlete;
  const pool=G.coachSponsorPool||[];
  const active=G.coachSponsors||[];
  const CAT_LABEL={zapatillas:'Zapatillas',ropa:'Ropa',nutricion:'Nutrición',tecnologia:'Tecnología'};
  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión (como los sponsors del Club).
  const libres=pool.filter(sp=>!active.find(ac=>ac.id===sp.id));
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">Patrocinadores del atleta</div>
    <p class="pz-sub">${esc(a?.name||'—')} · temporada ${G.coachSeason}. Cobras al cerrar el año: todo si cumple su objetivo; si no, el 60 %.</p>
    ${active.length>0?`<div class="pz-label" style="margin:6px 0">Los de este año</div>
      ${active.map(sp=>`<div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px">
        <div style="display:flex;justify-content:space-between;gap:8px"><span><b>${esc(sp.name)}</b> <span class="pz-efectos">${CAT_LABEL[sp.cat]||sp.cat}</span></span><span class="pz-num">${fmtEur(sp.salary)}/año</span></div>
        <div class="pz-efectos">Objetivo: ${sp.objective} · <span class="pz-mas">+${fmtEur(Math.round(sp.salary*(sp.coachCut||0.15)))} para ti</span></div>
      </div>`).join('')}`:''}
    <div class="pz-label" style="margin:14px 0 6px">Ofertas</div>
    ${libres.length>0?libres.map(sp=>active.length<2
      ?`<button class="pz-opcion sin-check" onclick="doCoachAcceptSponsor('${sp.id}')">
        <span style="float:right" class="pz-num">${fmtEur(sp.salary)}/año</span><b>${esc(sp.name)}</b> <span class="pz-efectos">${CAT_LABEL[sp.cat]||sp.cat}</span>
        <div class="pz-efectos">Objetivo: ${sp.objective}${sp.geles?' · pone los geles':''} · <span class="pz-mas">+${fmtEur(Math.round(sp.salary*(sp.coachCut||0.15)))} para ti</span> (el ${Math.round((sp.coachCut||0.15)*100)} %)</div>
      </button>`
      :`<div class="pz-opcion pz-bloqueado"><b>${esc(sp.name)}</b> · ${fmtEur(sp.salary)}/año${motivoHTML('Como mucho, dos a la vez')}</div>`).join('')
    :'<div class="pz-diag">Ahora mismo no llama nadie.</div>'}
    <button class="pz-btn sec" style="margin-top:8px" onclick="G.screen='coachHome';render()">← Volver</button>
  </div>`;
}

window.doCoachAcceptSponsor=id=>{
  const sp=(G.coachSponsorPool||[]).find(s=>s.id===id);
  if(!sp||(G.coachSponsors||[]).find(s=>s.id===id))return;
  if(!G.coachSponsors)G.coachSponsors=[];
  G.coachSponsors.push({...sp});
  showToast(`Firmado: ${sp.name}`);
  autoSave();render();
};
