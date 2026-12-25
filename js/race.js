function circuitPoints(pos,total){
  if(pos===1)return 50;if(pos===2)return 40;if(pos===3)return 32;
  if(pos<=5)return 25;if(pos<=8)return 18;if(pos<=10)return 12;
  return Math.max(1,Math.round(10*(1-pos/total)));
}

// T75/T76 (v90): COL, COL_LIGHT y el cálculo de bounds estaban duplicados
// literalmente entre profSvg y profSegInfo. Una sola definición para las dos.
// v102 (dirección visual, TG-Direccion-Visual § 2 *Terreno*): una sola paleta por
// terreno para todos los modos, con tokens. f = relleno, l = línea, w = grosor.
// En el SVG van en style= y no en fill=/stroke=: var() no vale en un atributo.
const PROF_TER={
  climb:  {f:'var(--ter-subida)',l:'var(--ter-subida-l)',w:2.5},
  descent:{f:'var(--ter-bajada)',l:'var(--ter-bajada-l)',w:2.5},
  flat:   {f:'var(--ter-llano)', l:'var(--ter-llano-l)', w:2},
};
// bounds[i] = km de inicio del tramo i · bounds[i+1] = km de su final.
function profBounds(segs){const b=[0];let c=0;for(const s of segs){c+=s.km;b.push(c);}return b;}

// T106 (v93): el <svg> se identificaba como `prof-${race.id}`, sin contexto. Dos
// perfiles de la MISMA carrera en pantalla (la vista previa y la de carrera, o
// el perfil de Entrenador junto al de Clásico) comparten id, y
// getElementById devuelve el primero: los clics de uno redibujan el otro. Los
// contenedores ya iban por contexto (`prof-wrap-${containerId}`); lo que
// faltaba era que el svg usara el mismo. containerId es opcional para no romper
// ninguna llamada suelta: sin él se comporta como antes.
function profSvg(race, activeSeg, mode, raceProgress, containerId){
  // T39 (v88): sin tramos, Math.min(...[]) devuelve Infinity y el SVG sale corrupto
  if(!race||!Array.isArray(race.segs)||!race.segs.length||!race.km)return '';
  const W=560,H=100,PT=8,PB=18,PL=4,PR=4;
  const cW=W-PL-PR,cH=H-PT-PB;
  const prog=raceProgress||0;
  const selSeg=activeSeg!=null?activeSeg:-1;

  // Build elevation points
  const pts=[{km:0,elev:0,seg:-1}];
  let ck=0,ce=0;
  race.segs.forEach((s,si)=>{
    const steps=Math.max(3,Math.round(s.km*3));
    for(let i=1;i<=steps;i++){ck+=s.km/steps;ce+=s.gain/steps;pts.push({km:ck,elev:ce,seg:si});}
  });
  // T60 (v90): cada uso hacía pts.filter(p=>p.seg===si) sobre el array entero,
  // una pasada por tramo y en cada redibujo — ~3.000 comparaciones en una
  // carrera de 100 km. Se agrupa una vez y se indexa.
  const bySeg=race.segs.map(()=>[]);
  for(const p of pts) if(p.seg>=0) bySeg[p.seg].push(p);
  const ultimo=a=>a&&a.length?a[a.length-1]:undefined;

  // T61 (v90): Math.min(...elevs) revienta con RangeError cuando hay decenas de
  // miles de puntos. Un recorrido no tiene tope de argumentos.
  let minE=Infinity,maxE=-Infinity;
  for(const p of pts){if(p.elev<minE)minE=p.elev;if(p.elev>maxE)maxE=p.elev;}
  const er=maxE-minE||1;

  // Boundaries — end at actual race km
  const bounds=profBounds(race.segs);
  const totalKm=race.km;

  const tx=km=>PL+(km/totalKm)*cW;
  const ty=e=>PT+cH-((e-minE)/er)*cH;

  let html='';

  // Fill and line per segment
  race.segs.forEach((s,si)=>{
    const prev=si===0?{km:0,elev:0}:ultimo(bySeg[si-1])||{km:bounds[si],elev:0};
    const segPts=[{km:bounds[si],elev:prev.elev},...bySeg[si]];
    if(segPts.length<2)return;
    const last=segPts[segPts.length-1];
    // v102: lo corrido y lo que se ve antes de salir, con el color de su terreno; lo
    // que queda por correr en carrera, solo la línea gris discontinua (sin relleno).
    const isCur=mode==='race'&&si===prog;
    const isSel=si===selSeg;
    const porCorrer=mode==='race'&&si>prog&&!isSel;
    const ter=PROF_TER[s.type]||PROF_TER.flat;
    const sw=isSel||isCur?ter.w+0.75:ter.w;
    const pp=segPts.map(p=>`${tx(p.km).toFixed(1)},${ty(p.elev).toFixed(1)}`).join(' ');
    const cp=` ${tx(last.km).toFixed(1)},${(PT+cH).toFixed(1)} ${tx(bounds[si]).toFixed(1)},${(PT+cH).toFixed(1)}`;
    if(!porCorrer)html+=`<polygon points="${pp}${cp}" style="fill:${ter.f}"/>`;
    html+=porCorrer
      ?`<polyline points="${pp}" style="fill:none;stroke:var(--ter-pend);stroke-width:1.75;stroke-dasharray:4 3" stroke-linejoin="round" stroke-linecap="round"/>`
      :`<polyline points="${pp}" style="fill:none;stroke:${ter.l};stroke-width:${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  });

  // Segment dividers
  bounds.slice(1,-1).forEach((k,i)=>{
    const ep=ultimo(bySeg[i]);
    if(!ep)return;
    html+=`<line x1="${tx(k).toFixed(1)}" y1="${ty(ep.elev).toFixed(1)}" x2="${tx(k).toFixed(1)}" y2="${PT+cH}" style="stroke:var(--line)" stroke-width="0.75" stroke-dasharray="3,2"/>`;
  });

  // Baseline
  html+=`<line x1="${PL}" y1="${PT+cH}" x2="${W-PR}" y2="${PT+cH}" style="stroke:var(--line2)" stroke-width="0.75"/>`;

  // Aid stations
  race.segs.forEach((s,si)=>{
    if(!s.aid)return;
    const ep=ultimo(bySeg[si]);
    if(!ep)return;
    html+=`<circle cx="${tx(bounds[si+1]).toFixed(1)}" cy="${ty(ep.elev).toFixed(1)}" r="4" style="fill:var(--card);stroke:var(--ter-avi)" stroke-width="1.8"/>`;
  });

  // Current position marker in race mode
  if(mode==='race'){
    // prog<0 no lo produce el juego (G.seg y currentSeg arrancan en 0), pero el
    // filtro original casaba ahí con el punto semilla seg:-1 y pintaba el marcador
    // en el km 0. Se conserva para que el refactor sea idéntico y no haya que
    // fiarse de ese razonamiento.
    const cp=prog>=0?(bySeg[prog]||[]):pts.filter(p=>p.seg<0);
    const mid=cp[Math.floor(cp.length/2)];
    if(mid){
      html+=`<circle cx="${tx(mid.km).toFixed(1)}" cy="${ty(mid.elev).toFixed(1)}" r="5" style="fill:var(--ink)"/>`;
      html+=`<circle cx="${tx(mid.km).toFixed(1)}" cy="${ty(mid.elev).toFixed(1)}" r="8.5" style="fill:none;stroke:var(--ink)" stroke-width="1.5"/>`;
    }
  }

  // Km axis — ends exactly at race.km
  const step=totalKm<=20?5:totalKm<=35?10:10;
  for(let k=0;k<=totalKm;k+=step)
    html+=`<text x="${tx(k).toFixed(1)}" y="${H-3}" text-anchor="middle" font-size="10" style="fill:var(--ink3);font-family:var(--f-num)">${k} km</text>`;
  // Always show final km label if not already shown
  if(totalKm%step!==0)
    html+=`<text x="${tx(totalKm).toFixed(1)}" y="${H-3}" text-anchor="middle" font-size="10" style="fill:var(--ink3);font-family:var(--f-num)">${totalKm} km</text>`;

  // Transparent tap/click zones
  race.segs.forEach((s,si)=>{
    const x1=tx(bounds[si]),x2=tx(bounds[si+1]);
    html+=`<rect x="${x1.toFixed(1)}" y="${PT}" width="${(x2-x1).toFixed(1)}" height="${cH+2}" fill="transparent" data-seg="${si}" style="cursor:pointer"/>`;
  });

  const svgId=`prof-svg-${containerId||race.id}`;   // T106 (v93)
  return `<svg id="${svgId}" viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;overflow:visible;cursor:pointer">${html}</svg>`;
}

// v102: la leyenda del perfil, una para todos (antes, cuatro copias con los colores
// viejos en race, coach y canicross). Los colores, los mismos tokens que PROF_TER.
function profLeyenda(conAvi){
  const caja=t=>`<span class="prof-ley-caja" style="background:${t.f};border-color:${t.l}"></span>`;
  return `<div class="prof-ley">
      <span>${caja(PROF_TER.climb)}Subida</span><span>${caja(PROF_TER.descent)}Bajada</span><span>${caja(PROF_TER.flat)}Llano</span>${conAvi?'<span><span class="prof-ley-avi"></span>Avituallamiento</span>':''}
    </div>`;
}
function profSegInfo(race, si, mode, raceProgress){
  if(si==null||si<0)return `<div style="font-size:12px;color:var(--ink3);text-align:center;padding:4px 0">Toca un tramo para ver los detalles</div>`;
  const ter=PROF_TER[race.segs[si]?.type]||PROF_TER.flat;   // v102
  const TYPE_LABEL={climb:'▲ Subida',descent:'▼ Bajada',flat:'▶ Llano'};
  const prog=raceProgress||0;
  const s=race.segs[si];
  const bounds=profBounds(race.segs);
  const kmLeft=race.km-bounds[si];
  const isDone=mode==='race'&&si<prog;
  const isCur=mode==='race'&&si===prog;
  const isAhead=mode==='race'&&si>prog;
  let badge='';
  if(isCur)badge=`<span style="font-size:12px;padding:1px 7px;border-radius:4px;background:var(--card);color:var(--ink);margin-left:7px">Aquí estás</span>`;
  else if(isDone)badge=`<span style="font-size:12px;padding:1px 7px;border-radius:4px;background:var(--card);color:var(--ink2);margin-left:7px">Completado</span>`;
  else if(isAhead)badge=`<span style="font-size:12px;padding:1px 7px;border-radius:4px;background:var(--card);color:var(--ink3);margin-left:7px">Por delante</span>`;
  const bg=isAhead?'var(--soft)':ter.f;
  const border=isAhead?'var(--line2)':ter.l;
  return `<div style="margin-top:8px;padding:8px 11px;border-radius:8px;background:${bg};border:1px solid ${border}">
    <div style="font-size:13px;font-weight:600;color:var(--ink);margin-bottom:2px">${TYPE_LABEL[s.type]} · ${s.name}${badge}</div>
    <div style="font-size:12.5px;color:var(--ink)">${s.km} km${s.gain>0?` · +${s.gain} m`:s.gain<0?` · ${s.gain} m`:''}${s.aid?' · Avituallamiento':''}${mode==='race'&&!isDone?` · <strong>${kmLeft.toFixed(0)} km para meta</strong>`:''}</div>
  </div>`;
}

function attachProfHandlers(race, containerId, mode, raceProgress){
  setTimeout(()=>{
    const svg=document.getElementById(`prof-svg-${containerId}`);   // T106 (v93)
    if(!svg)return;
    svg.querySelectorAll('rect[data-seg]').forEach(r=>{
      const handler=()=>{
        const si=parseInt(r.dataset.seg);
        const infoEl=document.getElementById(`prof-info-${containerId}`);
        if(!infoEl)return;
        const cur=infoEl.dataset.sel;
        const next=cur==si?-1:si;
        infoEl.dataset.sel=next;
        infoEl.innerHTML=profSegInfo(race,next>=0?next:null,mode,raceProgress);
        // Redraw with new selection
        const svgWrap=document.getElementById(`prof-wrap-${containerId}`);
        if(svgWrap)svgWrap.innerHTML=profSvg(race,next>=0?next:-1,mode,raceProgress,containerId);
        attachProfHandlers(race,containerId,mode,raceProgress);
      };
      r.addEventListener('click',handler);
      r.addEventListener('touchend',e=>{e.preventDefault();handler();});
    });
  },0);
}

function racePreviewCard(race, mode, raceProgress){
  const cid=race.id+(mode||'');
  return `<div class="card">
    <div style="font-size:14px;font-weight:600;margin-bottom:2px">${race.name}</div>
    <div style="font-size:12px;color:var(--ink3);margin-bottom:10px">${dondeEs(race)}${race.type} · ${race.km} km · ${raceDesnivel(race)}</div>
    <div id="prof-wrap-${cid}">${profSvg(race,-1,mode||'preview',raceProgress||0,cid)}</div>
    <div id="prof-info-${cid}" data-sel="-1" style="min-height:20px">${profSegInfo(race,null,mode||'preview',raceProgress||0)}</div>
    ${profLeyenda(true)}
  </div>`;
}
// quarter: el trimestre de un bloque de entreno (cada uno con su jornada y vacaciones).
// pct: para enseñar cómo quedaría con otra jornada (v119).
function horasEntreno(quarter,pct){
  const q=quarter||G.currentQuarter||1;
  const wo=pct==null?curWorkOpt(q):WORK_OPTIONS.find(o=>o.pct===pct);
  const vacBonus=vacTrainingHBonus(q);
  const brandH=brandHoursPerWeek(); // 6h/sem si marca activa sin empleado
  const promotionPenalty=G.trainingHPenalty||0; // 2h/sem por ascenso laboral aceptado
  return Math.max(0,(wo?.trainingH||5)+vacBonus-brandH-promotionPenalty);
}
// RC-207 (v125): a tu atleta no le puedes dar más horas de las que tienes
function horasAtleta(quarter,pct){return Math.min(G.lifeAthleteHours||0,Math.floor(horasEntreno(quarter,pct)));}
function effForWork(quarter,pct){
  const q=quarter||G.currentQuarter||1,h=horasEntreno(q,pct);
  const overlapMult=(G.carreraVida&&G.lifecyclePhase==='overlap')?lifeAthleteEffMult(horasAtleta(q,pct)):1.0;
  return trainingEffFromH(h)*(hasClubEntrenador()?1.2:1.0)*(q===trainingNextQuarter()?G.trainingEff*animoEntreno():1)*overlapMult*restWeeksEffMult()*(cambioJornada(q,pct)?.trainingEff??1);   // secuelas de zona roja (v95)
}
// RC-71 (v126): el tiempo, el suelo y la condición del día eran tres sorteos por separado: sol con nieve, calor en enero y ni un
// copo en noviembre a gran altura. Ahora salen en cadena: mes y altura → tiempo → suelo → cómo te levantas.
function puedeNevar(race){return getSeason(race.month)==='invierno'||!!race.nieve||(!!race.altitude&&[10,11,3,4].includes(race.month));}
function sorteaTiempo(race,aviso){
  const m=race.month,calor=[6,7,8].includes(m)?0.75:[5,9].includes(m)&&!race.altitude?0.4:0;
  if(aviso||Math.random()<race.weather_risk)return {weather:'extremo',clima:Math.random()<calor?'calor':puedeNevar(race)&&Math.random()<0.6?'nevada':'temporal'};
  return {weather:Math.random()<(getSeason(m)==='invierno'?0.35:0.5)?'soleado':'nublado',clima:null};
}
function getTerrainCondition(race,weather,clima){
  const x=Math.random(),s=getSeason(race.month);
  const id=clima==='nevada'?'nieve':clima==='temporal'?'barro':clima==='calor'?(x<0.6?'seco':'bueno')
    :weather==='nublado'&&puedeNevar(race)?(x<0.55?'nieve':x<0.9?'barro':'bueno')
    :s==='verano'?(x<(weather==='soleado'?0.5:0.15)?'seco':'bueno')
    :weather==='nublado'&&race.weather_risk>0.2&&x<0.3?'barro':'bueno';
  return {...SUELOS[id]};
}
// El calor o el frío de más, solo si hoy cabe
function condicionQueCabe(c,race){
  if(c.id!=='calor_extra')return c;
  if([5,6,7,8,9].includes(race.month)&&(G.weather==='soleado'||G.clima==='calor'))return c;
  return DAY_CONDITIONS.find(x=>x.id===(puedeNevar(race)?'frio_extra':'normal'));
}
// ¿Hoy hace de verdad ese tiempo? Con la tormenta encima, el de antes de que entrara.
function climaHoy(...tipos){return (G.stormActive?G.climaPrevio:G.weather)==='extremo'&&tipos.includes(G.clima||'calor');}
function haceFrio(){const race=G.selectedRaces[G.currentRaceIdx];return !climaHoy('calor')&&(climaHoy('nevada','temporal')||G.terrainCondition.id==='nieve'||[12,1,2].includes(race?.month));}
// Lo que vas de más (o ellos) en una carrera de tu especialidad
function multEspecialidad(race,spec,rival){return race?.spec&&race.spec===spec?(rival?SPEC_TIME_MULT_RIVAL:SPEC_TIME_MULT):1;}
function altitudTexto(p){return `Mucha altura: subes un ${Math.round(p*100)} % más lento`+(p<=0.03?', y eso que entrenas arriba':'')+`. Los rivales, un ${Math.round(ALTITUD_RIVALES*100)} %.`+(p<=0.03?'':' Con el Club de Alta Montaña o un entrenador sería un 3 %.');}
// RC-12 (v125): el suelo frena a todos. Solo te frenaba a ti: 42 minutos en un maratón con nieve.
function multTerreno(seg,altitud){
  const t=G.terrainCondition;
  return seg.type==='climb'?t.climbMult*(1+altitud):seg.type==='descent'?t.descentMult:1;
}
function getAltitudePenalty(race){
  if(!race.altitude)return 0;
  const hasAltitudeTraining=G.club?.id==='montana'||G.club?.id==='elite'||hasClubEntrenador();
  if(hasAltitudeTraining)return 0.03;
  return 0.10; // 10% slower without altitude training
}
function applyInjuryToRaceStart(){
  if(!G.injuryType)return;
  const inj=INJURY_TYPES[G.injuryType];
  const ns=inj&&comoSales(G.injuryType);
  if(!ns)return;
  // RC-80 (v125): se escribía en el corredor y initRace() lo devolvía a 100. Esto es lo que lee la salida.
  const peor=(a,b)=>Math.min(a??100,b);
  G.nextRaceEnergyStart=peor(G.nextRaceEnergyStart,ns.energy);G.nextRaceLegsStart=peor(G.nextRaceLegsStart,ns.legs);G.nextRaceHydrationStart=peor(G.nextRaceHydrationStart,ns.hydration);
}
// Una lesión de evento es una lesión como las demás: quita stats, queda en el historial y se nota en la siguiente salida (RC-80)
function lesionDeEvento(tipo){
  if(G.injuryType)return;
  G.injuryType=tipo;G.injuryStatus='moderada';applyInjuryStatPenalty(tipo);
  if(!G.injuryHistory)G.injuryHistory=[];
  G.injuryHistory.push({type:tipo,label:INJURY_TYPES[tipo].label,race:G.selectedRaces[G.currentRaceIdx]?.name||'',year:G.year,km:kmHechos()});
}

function getSpecificInjury(paceLog,load){
  const allout=paceLog.filter(p=>p==='allout').length;
  let risk=0;
  const nivel=nivelCarga(load);   // RC-102 (v125): 70 y 85 en todas las dificultades
  if(nivel>=3)risk+=0.25;
  else if(nivel>=2)risk+=0.12;
  if(allout>=3)risk+=0.15;
  else if(allout>=2)risk+=0.08; // T19 (v88): faltaba el else — con 3 'allout' se sumaban los dos tramos
  risk=Math.min(0.95,risk*modeCfg().injuryRiskMult);
  risk*=fisioInjuryMult(load);
  if(Math.random()>risk)return null;
  // Type depends on what dominated
  const descents=(G.selectedRaces[G.currentRaceIdx]?.segs||[]).filter(s=>s.type==='descent').length;
  if(nivel>=3&&allout>=3)return 'fractura';
  if(descents>=3)return 'tendinitis';
  return 'rotura';
}

// ══════════════════════════════════════
//  TANDA 7: REPUTACIÓN POR HISTORIAL
// ══════════════════════════════════════
// H14 (v95): el mental de los eventos de carrera era permanente (bumpStat sobre
// runner.stats): 21 opciones de +1 a +10, y con dos o tres eventos por carrera subía
// más que entrenando una temporada. Decisión del usuario: que cuente solo esa carrera.
// Va a G.raceModifiers —como el calentamiento y el momentum desde T15—, getEffStat()
// lo suma y endRaceCleanup() lo vacía. Los gestos de deportividad (ayudar a otro
// corredor, no devolver un sabotaje, arreglar una señal) dejan además +1 permanente.
function raceStat(k,n){
  if(!G.raceModifiers)G.raceModifiers=sinModificadores();
  G.raceModifiers[k]=(G.raceModifiers[k]||0)+n;
}
function raceMental(n){raceStat('mental',n);}
function fairPlayMental(n){bumpStat(G.runner,'mental',1);if(n>1)raceMental(n-1);}
function getRaceReputation(raceId){
  const hist=G.careerRaceHistory[raceId]||{finished:0,abandoned:0};
  return hist;
}
function getReputationBonus(raceId){
  const rep=getRaceReputation(raceId);
  // Conocer la carrera da algo de Mental ese día. Decía que las marcas «lo valoran», y no (RC-86, v121)
  if(rep.finished>=3)return {label:'La has terminado '+rep.finished+' veces',statBonus:{mental:2}};
  if(rep.finished>=2)return {label:'La has terminado '+rep.finished+' veces',statBonus:{mental:1}};
  return null;
}
// RC-48 (v126): la edad y el ranking se sorteaban en cada salida: el mismo corredor era sénior en marzo y máster en abril.
// Su ficha se hace la primera vez que os cruzáis, cumple años con la partida y su ranking se mueve poco a poco.
const RANGO_RIVAL={1:[200,500],2:[50,200],3:[2,50]};
function conoceRival(r){
  if(!G.rivalFichas)G.rivalFichas={};
  const entre=(a,b)=>Math.floor(a+Math.random()*(b-a));
  if(!G.rivalFichas[r.name]){const [a,b]={3:[20,34],2:[24,42],1:[28,50]}[r.tier]||[24,42];G.rivalFichas[r.name]={nace:G.year-entre(a,b),rk:entre(...(RANGO_RIVAL[r.tier]||RANGO_RIVAL[1])),anio:0,vict:0};}
  return G.rivalFichas[r.name];
}
function fichaRival(r){
  const f=conoceRival(r),rango=RANGO_RIVAL[r.tier]||RANGO_RIVAL[1];
  if(f.anio!==G.year){f.anio=G.year;f.vict=Math.random()<({1:0.2,2:0.45,3:0.7}[r.tier]||0.3)?Math.floor(1+Math.random()*(r.tier*1.5)):0;}
  const ocupados=new Set([G.ranking,...Object.values(G.rivalFichas).filter(x=>x!==f).map(x=>x.rk)]);
  f.rk=Math.max(rango[0],Math.min(rango[1],Math.round(f.rk*(0.94+Math.random()*0.12))));
  while(ocupados.has(f.rk))f.rk++;
  return {ranking:f.rk,recentWins:f.vict,age:G.year-f.nace};
}
function initRace(){
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race||G._raceInitialized)return;
  G._raceInitialized=true;G.xpRespuestas={bien:0,tarde:0};
  G.manana=null;G.mananaHoy='';G.luego=[];
  // Entreno trimestral: los bloques de los trimestres ya acabados se suman antes de
  // salir, y la previa enseña lo que han dado (G.trainingNews, que afterRace() vacía tras cada carrera).
  applyTrainingUpTo(race.quarter||1);
  G.currentQuarter=race.quarter||1;   // v119: el sueldo de la barra es el del trimestre que corres

  const fw=window.devTake?.('weather');   // DEV: clima armado desde el panel
  const hoy=sorteaTiempo(race,G.extremeForecast||fw==='extremo');
  G.weather=fw||hoy.weather;G.clima=G.weather==='extremo'?hoy.clima:null;
  G.extremeForecast=false;
  G.runner.energy=100;G.runner.hydration=100;
  G.time=0;G.seg=0;G.raceEvent='';G.aidSelected=[];
  // ── Condición del día (genera solo una vez por carrera) ───────────
  if(!G.dayConditionGenerated){
    const conditions=DAY_CONDITIONS;
    const fd=window.devTake?.('dayCondition');   // DEV: condición armada desde el panel
    const forcedDay=fd?conditions.find(c=>c.id===fd):null;
    let picked=conditions[0];
    if(forcedDay)picked=forcedDay;
    else{
      const dayRoll=Math.random();
      let cumul=0;
      for(const c of conditions){cumul+=c.w;if(dayRoll<=cumul){picked=c;break;}}
    }
    if(!forcedDay)picked=condicionQueCabe(picked,race);
    G.dayCondition=picked.id==='normal'?null:picked;
    G.dayConditionGenerated=true;
  }

  // Generar 14 rivales del pool según tier de carrera y ranking actual del jugador (5c)
  const rankingForcesHighTier=G.ranking<=10; // top 10 mundial: siempre hay élite
  const maxTier=rankingForcesHighTier||race.id===EXCLUSIVE_CLUB_RACE.id?3:(race.reqRanking===999?1:race.reqRanking<=15?3:race.tier==='nacional'?2:race.tier==='elite'?3:2);
  const minTier=rankingForcesHighTier?2:1; // al menos tier 2 si el jugador está en top 10
  // RC-03 (v125): los populares llenan las abiertas, pero en una nacional o en la élite son los menos
  const populares=minTier>1?[]:shuffle(RIVALS_POOL.filter(r=>r.tier===1)).slice(0,[0,14,10,4][maxTier]);
  const pool=[...RIVALS_POOL.filter(r=>r.tier>1&&r.tier<=maxTier),...populares];
  const shuffled=shuffle(pool).slice(0,14);

  // Escalar dificultad por tier de carrera — proporcional al modo (CR-33, v73)
  const diffMult=modeCfg().tierDiffMult[race.tier]||1.0;
  // Lo que aprietan con los años (modeCfg) y cuando ya eres alguien (5c). Multiplican (RC-02, v125)
  const {paso,tope}=modeCfg().rivalAnual;
  const aprietan=1+Math.max(tope,(G.year-1)*paso)+(G.ranking<=10?-0.05:G.ranking<=50?-0.02:0);

  G.rivals=shuffled.map(r=>({
    name:r.name,spec:r.spec,flag:r.flag||'',country:r.country||'',time:0,
    mult:r.base*diffMult*modeCfg().rivalMult*(0.87+Math.random()*0.26)*(1-agingDeg()*EDAD_RITMO)*aprietan,
    ...fichaRival(r),
  }));
  // RC-211 (v129): a ellos también les pesan los años, desde los 42. Parte de lo que pierden
  // los mayores lo ganan los demás: con 0 el juego se ablandaba con los años, y con 1 se endurecía (medido, simula-clasico.js).
  const pesan=G.rivals.map(r=>agingDeg(r.age)*EDAD_RITMO),media=pesan.reduce((a,x)=>a+x,0)/(pesan.length||1);
  G.rivals.forEach((r,i)=>{r.mult*=1+pesan[i]-media*0.6;});
  // T32 (v85): presupuesto de incidentes del pelotón cercano. El total de
  // segundos que pierden los rivales debe parecerse al que te cuestan a ti tus
  // propios eventos (~60-180s por carrera), o la carrera se vuelve más fácil
  // sin querer. Empezar en 3-5 y medir en playtest antes de tocar nada.
  G.rivalIncidents=planRivalIncidents();
  G.rivalRadio=null;
  G.aidSelected=[];
  G.terrainCondition=getTerrainCondition(race,G.weather,G.clima);
  G.paceLog=[];
  G.midRaceEventTriggered={};G.midRaceEvent=null;G.stormActive=false;G.stormProtected=false;pasaVez('carrera');
  // RC-82 (v125): un dado por carrera, con el riesgo que se anuncia. Se tiraba en cada tramo, y salía en tres de cada cuatro largas
  G.climaPrevio=null;G.tormentaKm=race.km>=35&&Math.random()<(race.weather_risk||0)?20+Math.random()*(race.km*0.75-20):null;

  const injStart=saleTocado();
  if(injStart)G.warmedUp=false;
  // Apply pre-race nutrition
  G.gelsCarried=gelesPosibles();G.preRaceNutrition=cenaPosible();   // RC-98 (v119): sin dinero no se regalan
  const nutr=PRE_RACE_NUTRITION.find(n=>n.id===G.preRaceNutrition)||PRE_RACE_NUTRITION[0];
  const nutrCost=getNutritionCost(nutr.id);
  if(nutrCost>0)G.money-=nutrCost;
  G.fatBurning=(nutr.id==='ayuno');
  // Coste de geles en bolsillo
  if((G.gelsCarried||0)>0){G.money-=G.gelsCarried*2;G.gelsUsed=0;}
  const TOPE_SALIDA=110;   // RC-11 (v125): era 100, y la descarga, la cena y los días buenos no hacían nada

  // ── Aplicar condición del día ────────────────────────────────────
  const dayEnergyMod=G.dayCondition?.energyMod||0;
  const dayLegsMod=G.dayCondition?.legsMod||0;
  const dayHydMod=G.dayCondition?.hydMod||0;

  // ── Aplicar taper bonus ──────────────────────────────────────────
  const taperE=G.taperBonus?TAPER_BONUS.energy:0;
  const taperL=G.taperBonus?TAPER_BONUS.legs:0;

  // Lo que te ha pasado estas semanas (v137). Con una lesión, las reservas las marca ella
  const llevo=G.proxima||{};
  G.proximaHoy=proximaTxt(injStart?{...llevo,energia:0,piernas:0,agua:0}:llevo).replace('sales con ','').replace(' en la próxima','');G.proxima={};
  G.runner.energy=injStart?injStart.energy:Math.min(TOPE_SALIDA,(llevo.energia||0)+Math.round((100+nutr.energyBonus+dayEnergyMod+taperE)*(G.nextRaceEnergyStart!=null?G.nextRaceEnergyStart/100:1)));
  G.runner.hydration=injStart?injStart.hydration:Math.min(100,(G.nextRaceHydrationStart??100)+dayHydMod+(llevo.agua||0));
  G.runner.legs=injStart?injStart.legs:Math.min(TOPE_SALIDA,(llevo.piernas||0)+Math.round((G.legsPenalty?82:100)*(G.nextRaceLegsStart!=null?G.nextRaceLegsStart/100:1)+dayLegsMod+taperL+(nutr.legsBonus||0)));
  G.legsPenalty=false;
  // T15 (v89): ni el momentum ni el calentamiento tocan ya runner.stats. Van a
  // G.raceModifiers, que getEffStat() suma al vuelo y endRaceCleanup() limpia.
  // Además de cerrar C2, esto arregla algo que nadie había anotado: los eventos
  // de carrera que dan mental permanente (`+2`, `+4` en resolveMidRaceEvent)
  // se aplicaban SOBRE el stat ya inflado por el momentum, así que el tope de
  // 100 se comía el premio y el cleanup lo restaba igual — el jugador perdía
  // mental por ganar un evento. Ahora el premio va al stat base y el momentum
  // vive aparte, así que no pueden interferir.
  // H14 (v95): desde entonces el mental de los eventos tampoco toca el stat base:
  // también vive aquí, solo para esa carrera (raceMental).
  G.raceModifiers=sinModificadores();
  if(!injStart)G.raceModifiers.mental=animoMental();   // el ánimo (v137)
  Object.keys(G.raceModifiers).forEach(k=>{G.raceModifiers[k]+=llevo[k]||0;});
  // H14 (v95): «Finisher veterano/repetido» anunciaba «+N Mental esta carrera» en la
  // preparación y no se sumaba en ningún sitio.
  const repB=getReputationBonus(race.id);
  if(repB?.statBonus?.mental)G.raceModifiers.mental+=repB.statBonus.mental;
  // Warmup bonus (p9) — temporal para esta carrera
  if(G.warmedUp&&!injStart){
    G.runner.energy=Math.max(10,G.runner.energy-5);
    G.raceModifiers.velocidad=4;
    G.raceModifiers.subida=3;
  }
  // RC-20 (v119): el entrenamiento especial cobraba €150 y no hacía nada
  // RC-19 (v125): en Exprés, el foco mental es haberte aprendido la ruta
  if(G.rutaVista){Object.entries(EXPRES_PREP.focus.carrera).forEach(([k,v])=>{G.raceModifiers[k]=(G.raceModifiers[k]||0)+v;});G.rutaVista=false;}
  if(G.specialPrep){['velocidad','subida','bajada'].forEach(k=>{G.raceModifiers[k]=(G.raceModifiers[k]||0)+5;});G.specialPrep=false;}
  G.nextRaceEnergyStart=null;G.nextRaceLegsStart=null;G.nextRaceHydrationStart=null;
  G.postRaceConsequence=null;
  G.preDegradMult=1.0;
}
// T25 (v89): la transición «se acabaron las carreras → balance» estaba escrita
// cuatro veces, una de ellas dentro de renderPreRace(). Ahora es una función con
// nombre y el efecto secundario deja de vivir en el cuerpo de un render.
function endSeasonRaces(balanceScreen){
  G.seasonPhase=2;   // v119: el año ya no se puede tocar
  applyTraining();
  G.screen=balanceScreen||(G.gameMode==='expres'?'expresSeasonBalance':'seasonBalance');
}
// v98 (CR-81): renderPreRace() llamaba a initRace() al pintarse: sorteaba clima, terreno,
// condición del día y rivales, y cobraba nutrición y geles, la primera vez que se dibujaba la
// pantalla. Ahora lo hace el botón que lleva a ella; la pantalla solo lee. initRace() sigue
// protegida por _raceInitialized, así que volver al briefing no repite nada.
window.goPreRace=()=>{
  const primera=!G._raceInitialized;
  initRace();
  // v139: entre la preparación y la previa, a veces pasa algo (eventos-carrera.js)
  if(primera&&G.selectedRaces[G.currentRaceIdx])G.manana=sorteaManana(G.gameMode==='expres'?'expres':'clasico');
  G.screen=G.manana?'manana':'preRace';autoSave();render();
};
// Entreno trimestral: la línea de «Cómo llegas» con lo que dio el bloque de un trimestre.
function trainingNewsLine(q,L){
  const lg=G.trainingLog?.[q];
  if(!lg)return '';
  const b=TRAINING_BLOCKS.find(x=>x.id===lg.block);
  const ev=lg.event?TRAINING_EVENTS_POOL.find(e=>e.id===lg.event):null;
  return L('+',`<b>Lo que entrenaste en el ${TRIMESTRES[q]}</b> (${(b?.name||lg.block).toLowerCase()}): ${trainingDeltasText(lg)}${ev?` · ${ev.title}`:''}.`);
}
function renderPreRace(){
  const race=G.selectedRaces[G.currentRaceIdx];
  // No debería llegarse aquí sin carrera: los tres caminos normales ya llaman a
  // endSeasonRaces(). Se deja como red de seguridad, ahora idempotente.
  if(!race){endSeasonRaces();render();return;}
  const el=$main();
  const wlabel={soleado:'Soleado',nublado:'Nublado',extremo:CLIMA_EXTREMO[G.clima||'calor'].label,tormenta:'Tormenta'};
  const hint=bodyLoadHint();
  const altPenalty=getAltitudePenalty(race);
  const rep=getReputationBonus(race.id);

  // ── PB de esta carrera ───────────────────────────────────────────
  const pb=G.personalBests&&G.personalBests[race.id];
  const pbHtml=pb?`Tu récord aquí: <b class="pz-num">${fmt(pb.time)}</b> · año ${pb.year}${pb.pos?', '+pb.pos+'.º':''}`:'';
  const nutr=PRE_RACE_NUTRITION.find(n=>n.id===(G.preRaceNutrition||'pasta'))||PRE_RACE_NUTRITION[0];

  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Briefing» (§ 7):
  // perfil por terreno (racePreviewCard) y «Cómo llegas» con + / − / ±. Sin hex.
  const L=(sig,txt)=>`<div class="pz-linea" style="align-items:flex-start"><span class="pz-num ${sig==='+'?'pz-mas':sig==='−'?'pz-menos':''}" style="width:14px;flex-shrink:0;font-size:17px;line-height:1.2">${sig}</span><span class="pz-efectos" style="color:var(--ink)">${txt}</span></div>`;
  const hintSig={warn:'−',danger:'−',hint:'±',note:'+'};
  const ad=agingDeg(),mm=saleTocado()?0:animoMental();
  const tocado=saleTocado();
  const llegas=[
    multEspecialidad(race,G.runner.specialty)<1?L('+',`<b>Es tu terreno.</b> Vas un ${Math.round((1-SPEC_TIME_MULT)*100)} % más rápido toda la carrera. Los rivales de tu especialidad, un ${Math.round((1-SPEC_TIME_MULT_RIVAL)*100)} %.`):'',
    tocado?L('−',`<b>Sales con ${INJURY_TYPES[G.injuryType].label.toLowerCase()}.</b> Energía ${tocado.energy} %, piernas ${tocado.legs} % e hidratación ${tocado.hydration} %, descanses o comas lo que quieras.`):'',
    G.dayCondition&&!tocado?L('±',`<b>Hoy</b> · ${G.dayCondition.label}`):'',
    ...(G.trainingNews||[]).map(q=>trainingNewsLine(q,L)),
    G.taperBonus&&!tocado?L('+',`<b>Vienes de una descarga.</b> +${TAPER_BONUS.energy} energía y +${TAPER_BONUS.legs} piernas.`):'',
    G.weather==='extremo'?L('−',CLIMA_EXTREMO[G.clima||'calor'].aviso):G.weather==='soleado'&&getSeason(race.month)==='verano'?L('−','Sol de verano: gastas más agua.'):'',
    G.terrainCondition.id==='barro'?L('−','Barro. Todos vais más despacio, sobre todo bajando, y es más fácil caerse.'):'',
    G.terrainCondition.id==='nieve'?L('−','Nieve en el recorrido. Todos vais mucho más despacio, subiendo y bajando.'):'',
    altPenalty>0?L('−',altitudTexto(altPenalty)):'',
    hint?L(hintSig[hint.type]||'±',hint.msg):'',
    ad>0?(Math.round(ad*100)>=16?L('−',`Con ${G.runner.age} años gastas más energía y los avituallamientos te devuelven menos. Los rivales se alejan un poco más.`):L('±',`A los ${G.runner.age} años cada tramo cansa algo más.`)):'',
    G.runner.legs<100&&!tocado?L('−',`Llegas con las piernas tocadas (${Math.round(G.runner.legs)} %).`):'',
    mm?L(mm>0?'+':'−',`<b>${animoFrase().txt}.</b> ${masMenos(mm)} Mental en esta carrera.`):'',
    G.proximaHoy?L('±',`<b>De estas semanas</b> · ${G.proximaHoy}`):'',
    G.mananaHoy?L('±',`<b>Esta mañana</b> · ${G.mananaHoy}`):'',
    nutr.energyBonus&&nutr.id!=='pasta'?L(nutr.id==='ayuno'?'±':'+',`${nutr.label}: energía ${nutr.energyBonus>0?'+':'−'}${Math.abs(nutr.energyBonus)}${nutr.legsBonus?`, piernas +${nutr.legsBonus}`:''}`):'',
    (G.dropbagItems||[]).length>0?L('+',`En la bolsa de vida: ${G.dropbagItems.map(id=>DROPBAG_OPTIONS.find(d=>d.id===id)?.label||id).join(' y ').toLowerCase()}`):'',
    (G.gelsCarried||0)>0?L('+',`Llevas ${G.gelsCarried} gel${G.gelsCarried>1?'es':''} en el bolsillo · ${fmtEur(G.gelsCarried*2)}`):'',
    G.raceModifiers?.bajada>0?L('+','Una semana entrenando allí · +5 Velocidad · +5 Subida · +5 Bajada'):'',
    G.warmedUp?L('±','Has calentado · −5 energía · +4 Velocidad · +3 Subida'):'',
    pbHtml?L('±',pbHtml):'',
  ].filter(Boolean);
  const chip=t=>`<span class="pz-chip" style="background:var(--soft);margin:0">${t}</span>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('temporada')}Carrera ${G.currentRaceIdx+1} de ${G.selectedRaces.length}</div>
    <div class="pz-titulo">${esc(race.name)}</div>
    <p class="pz-sub">${dondeEs(race)}${race.type} · ${race.km} km · ${raceDesnivel(race)}</p>
    <div class="pz-tarjeta">
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">
        ${[['Distancia',race.km+' km'],['Desnivel',raceDesnivel(race)],['Clima',wlabel[G.weather]]].map(([l,v])=>`<div><div class="pz-label">${l}</div><div class="pz-num" style="font-size:16px">${v}</div></div>`).join('')}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${chip(G.terrainCondition.label)}
        ${race.altitude?chip('Mucha altura'):''}
        ${rep?chip(rep.label):''}
        ${chip(modeLabelFull(G.gameMode))}
        ${G.startStrategy&&G.startStrategy!=='equilibrado'?chip(G.startStrategy==='conservador'?'Conservador':'A tope'):''}
      </div>
    </div>
    ${llegas.length?`<div class="pz-label" style="margin:14px 0 6px">Cómo llegas</div><div class="pz-tarjeta pz-estado">${llegas.join('')}</div>`:''}
    ${racePreviewCard(race,'preview',0)}
    <div class="pz-label" style="margin:14px 0 6px">${G.rivals.length} corredores en carrera <button class="tip-btn" onclick="showTip('Rivales en carrera','El primer número es su puesto en el ranking. Si pone «ganó 2», las carreras que ha ganado hace poco.<br><br>A los de arriba casi nadie les gana los primeros años. Mira a los de tu nivel.')">ⓘ</button></div>
    ${(()=>{const nem=G.nemesis;if(!nem||nem.wins<2)return '';const inRace=G.rivals.some(r=>r.name===nem.name);if(!inRace)return '';return `<div class="pz-diag ojo" style="margin-bottom:8px"><span><b>${nem.flag} ${nem.name}</b> está en esta carrera. ${nemesisTexto(nem)}</span></div>`;})()}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px">
      ${G.rivals.slice(0,8).map(rv=>`<span class="pz-chip" style="background:var(--card);border:1px solid var(--line);margin:0"><span title="${rv.country||''}">${rv.flag||''}</span> ${rv.name} <span class="pz-efectos">${rv.ranking}.º${rv.recentWins?` · ganó ${rv.recentWins}`:''}</span></span>`).join('')}
      ${G.rivals.length>8?`<span class="pz-efectos" style="padding:3px 8px">+${G.rivals.length-8} más…</span>`:''}
    </div>
    <button class="pz-btn" onclick="G.startStrategy=G.startStrategy||'equilibrado';G.screen=${G.gameMode==='expres'?`'segment';G.raceEvent=''`:`'startStrategy'`};render()">${G.gameMode==='expres'?'Salir a correr →':'Estrategia de salida →'}</button>
  </div>`;
  attachProfHandlers(race, race.id+'preview', 'preview', 0);
}

// T14 (v82): la clasificación en vivo se construía como variable local del panel
// y nunca se escribía en ningún sitio. G.liveClass, que dos eventos temporizados
// de Exprés consultaban para saber si vas en top 5, solo recibía [] en tres
// puntos del proyecto — así que findIndex daba -1, myPos era siempre 0 y
// xp_climb_attack y xp_rival llevaban 80 builds escritos sin dispararse nunca.
// Ahora el cálculo vive aquí y lo usan tanto el panel como los eventos, sin que
// una función de render tenga que escribir estado ni persistir nada.
// RC-79 (v120): sin botón de volver a «Preparación». Lo que se cambiaba allí después de ver el día salía como
// hecho y ni se cobraba ni se aplicaba (salvo los geles, que eran gratis).
function nemesisTexto(n){
  const el=n.wins,tu=n.perdidas||0,u=n.ultima||0,junto=x=>`<span style="white-space:nowrap">${x}</span>`;
  return (el>tu?'Te gana '+junto(el+'-'+tu):tu>el?'Le ganas '+junto(tu+'-'+el):'Vais '+junto(tu+'-'+el))+(u>0?`; la última vez te sacó ${fmt(u)}.`:u<0?`; la última vez le sacaste ${fmt(-u)}.`:'.');
}
// RC-136 (v120): cada incidente, en un tramo donde pueda pasar, y uno por tramo como mucho para que se cuenten
// todos. Casi la mitad movía el tiempo de un rival sin decirlo.
function planRivalIncidents(){
  const segs=curSegs();
  if(segs.length<2||!G.rivals||!G.rivals.length)return [];
  const n=3+Math.floor(Math.random()*3);   // 3-5 incidentes por carrera
  return shuffle(segs.slice(1).map((_,i)=>i+1)).slice(0,n).sort((a,b)=>a-b).map(seg=>{
    const s=segs[seg-1];   // el que se acaba de correr
    const caben=RIVAL_INCIDENTS.filter(d=>!d.donde||d.donde===s.type||(d.donde==='aid'&&s.aid));
    return {seg,type:caben[Math.floor(Math.random()*caben.length)].id,done:false};
  });
}

function applyRivalIncidents(){
  const due=(G.rivalIncidents||[]).filter(i=>i.seg===G.seg&&!i.done);
  if(!due.length)return;
  const cls=computeLiveClass();
  const myPos=cls.findIndex(x=>x.me);
  if(myPos<0)return;
  due.forEach(inc=>{
    inc.done=true;
    // Solo rivales a ±3 posiciones: lo que pasa 40 puestos más atrás no es noticia
    const near=cls.map((c,idx)=>({c,idx})).filter(o=>!o.c.me&&Math.abs(o.idx-myPos)<=3);
    if(!near.length)return;
    const pick=near[Math.floor(Math.random()*near.length)];
    const rv=G.rivals.find(r=>esc(r.name)===pick.c.name);
    if(!rv)return;
    const def=RIVAL_INCIDENTS.find(d=>d.id===inc.type);
    if(!def)return;
    const d=Math.round(def.delta[0]+Math.random()*(def.delta[1]-def.delta[0]));
    rv.time=Math.max(0,rv.time+d);
    G.rivalRadio={txt:def.txt(rv.name),delta:d};
  });
}

function computeLiveClass(){
  if(!G.rivals||G.rivals.length===0)return [];
  return [{name:esc(G.runner.name||'Tú'),time:G.time,me:true},
          ...G.rivals.map(r=>({name:esc(r.name),time:r.time,me:false,flag:r.flag||'',country:r.country||''}))]
         .sort((a,b)=>a.time-b.time);
}
function liveClassPanel(){
  if(!G.rivals||G.rivals.length===0||G.seg===0)return '';
  const all=computeLiveClass();
  const myPos=all.findIndex(x=>x.me);
  const start=Math.max(0,myPos-2);
  const end=Math.min(all.length,start+5);
  const slice=all.slice(start,end);
  const myTime=G.time;
  return `<div class="live-class">
    <div class="live-class-title">Clasificación · ${myPos+1}.º de ${all.length}</div>
    ${slice.map((r,i)=>{
      const absPos=start+i;
      const gap=r.me?'—':r.time<myTime?'−'+fmt(myTime-r.time):'+'+fmt(r.time-myTime);
      const flagHtml=r.flag?`<span title="${r.country||''}" style="cursor:default;font-size:13px">${r.flag}</span> `:'';
      return `<div class="live-row ${r.me?'me':''}">
        <span class="live-pos" style="color:${absPos===0?'var(--avi)':'var(--ink3)'}">${absPos+1}.º</span>
        <span class="live-name">${flagHtml}${r.name}${r.me?' ◀':''}</span>
        <span class="live-gap">${gap}</span>
      </div>`;}).join('')}
  </div>`;
}

// ── SEGMENT ────────────────────────────
// ── START STRATEGY ─────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Preparación»: tres
// opciones con su efecto en línea; lo elegido, con borde del acento. Sin hex.
function renderStartStrategy(){
  const el=$main();
  const race=G.selectedRaces[G.currentRaceIdx];
  const strategies=RACE_STRATEGIES; // T33 (v88): fuente única en constants.js
  const sel=G.startStrategy||'equilibrado';
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('temporada')}Carrera · la salida</div>
    <div class="pz-titulo">Estrategia de salida</div>
    <p class="pz-sub">${esc(race?.name||'')} </p>
    ${strategies.map(x=>`<button class="pz-opcion${sel===x.id?' sel':''}" style="display:flex;gap:12px;align-items:flex-start" onclick="G.startStrategy='${x.id}';render()">
      
      <span><b>${x.label}</b><div class="pz-efectos">${x.desc}</div><div class="pz-efectos">${x.detail}</div></span>
    </button>`).join('')}
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:8px">
      <button class="pz-btn sec" onclick="goPreRace()">← Volver</button>
      <button class="pz-btn" onclick="G.screen='segment';G.raceEvent='';render()">Salir a correr →</button>
    </div>
  </div>`;
}

function renderSegment(){
  const segs=curSegs();const s=segs[G.seg];
  if(!s){finishRace();return;}
  const race=G.selectedRaces[G.currentRaceIdx];
  const el=$main();
  // Paso 6 de la dirección visual (2026-10-30): tipo En directo, referencia «Tramo» (§ 7):
  // cabecera de carrera (posición en grande, tiempo, km y el perfil con tu punto), el aviso de
  // fatiga una sola vez y sin pestaña Finanzas. La barra de arriba no sale en carrera.
  const segsAll=segs,kmHechos=segsAll.slice(0,G.seg).reduce((a,x)=>a+x.km,0),kmTot=segsAll.reduce((a,x)=>a+x.km,0);
  const clas=(G.rivals&&G.rivals.length&&G.seg>0)?computeLiveClass():null;
  const miPos=clas?clas.findIndex(x=>x.me)+1:null;
  // Aviso de racha una sola vez, encima de los ritmos (antes salía en cada tarjeta)
  const logPrev=G.paceLog||[];
  const rachaTope=logPrev.slice(-2).filter(x=>x==='allout').length, rachaDura=logPrev.slice(-3).filter(x=>x==='allout'||x==='push').length;
  const avisoRacha=rachaTope>=2?`Llevas ${rachaTope} tramos a tope: otro más multiplica lo que gastas.`
    :rachaDura>=3?`Llevas ${rachaDura} tramos duros seguidos, y cada uno cuesta más.`:'';
  el.innerHTML=`
    <div class="pz-cab-carrera pz">
      <div class="pz-cab-fila"><span class="pz-cab-nombre">${esc(race?.name||'')} · tramo ${G.seg+1}/${segsAll.length}</span><span class="pz-cab-nombre">${modeLabelFull(G.gameMode)}</span></div>
      <div class="pz-cab-fila" style="margin:4px 0 6px">
        <span><span class="pz-cab-pos">${miPos?miPos+'.º':'—'}</span>${clas?` <span class="pz-efectos">de ${clas.length}</span>`:''}</span>
        <span style="text-align:right"><span class="pz-cab-dato">${fmt(G.time)}</span><div class="pz-efectos">${kmHechos} de ${kmTot} km</div></span>
      </div>
      ${race?`<div id="prof-wrap-race">${profSvg(race,G.seg,'race',G.seg,'race')}</div>
      <div id="prof-info-race" data-sel="${G.seg}">${profSegInfo(race,G.seg,'race',G.seg)}</div>`:''}
    </div>
    ${raceStats()}
    ${liveClassPanel()}
    ${G.rivalRadio?`<div class="race-radio">${G.rivalRadio.txt} <span style="color:${G.rivalRadio.delta>0?'var(--pos)':'var(--neg)'}">${G.rivalRadio.delta>0?'+':'−'}${fmt(Math.abs(G.rivalRadio.delta))}</span></div>`:''}
    ${G.raceEvent?`<div class="event-box">${G.raceEvent}</div>`:''}
    ${G.stormActive?`<div class="pz-diag ${G.stormProtected?'mas':'menos'}" style="margin-bottom:8px">Sigue la tormenta. ${G.stormProtected?'Vas a cubierto, y no te da más sed.':'Gastas mucha más agua en cada tramo.'}</div>`:''}
    ${avisoRacha?`<div class="pz-diag ojo" style="margin-bottom:8px">${avisoRacha}</div>`:''}
    ${fichaHTML('cl_ritmo')}
    <div class="pz-label" style="margin:6px 0">Elige tu ritmo</div>
    <div class="pz-efectos" style="margin:-2px 0 8px">Lo que gastas en este tramo. En rojo, lo que te deja en reserva: desde ahí vas más lento. Tu Mental baja esa raya.</div>
    <div class="pace-grid">
      ${Object.entries(PACE_COSTS).map(([id,pcDef])=>{
        // T17 (v88): antes estos cinco valores estaban copiados a mano aquí.
        const l=pcDef.label,d=pcDef.desc;
        // RC-89 (v120): la misma cuenta que doPace(), con dificultad, estrategia, edad, stats, terreno y tiempo.
        // Enseñaba la energía «de libro» y callaba la sed y las piernas, que son lo que decide.
        const cu=calcPaceCosts(id,s,[...(G.paceLog||[]),id]);
        const mins=Math.round(s.base*cu.tm/60);
        const gasto=(txt,k,n)=>`<div><span>${txt}</span><span class="pz-num ${G.runner[k]-n<umbralReserva(k)?'pz-menos':''}">−${String(n).replace('.',',')}</span></div>`;
        const sb=getEffStat('bajada');
        const load=getBodyLoad();
        const isAllout=id==='allout';
        const isPush=id==='push';
        const onDescent=s.type==='descent';
        // T16 (v88): doPace mete el ritmo elegido en G.paceLog ANTES de llamar a
        // calcPaceCosts, así que el motor cuenta la racha incluyendo esta elección
        // y la tarjeta la contaba sin ella: con dos 'a tope' seguidos anunciaba
        // ×1,6 y aplicaba ×2,2. Se proyecta el log con el ritmo de esta tarjeta.
        const recentLog=[...(G.paceLog||[]),id];
        const alloutStreak=recentLog.slice(-3).filter(x=>x==='allout').length;
        const hardCount=recentLog.slice(-4).filter(x=>x==='allout'||x==='push').length;
        let warningMsg='';let warningCol='';
        const lt=getLoadThresholdsByMode();
        // El aviso de racha va una vez encima de los ritmos; aquí, el multiplicador como cifra
        if(isAllout&&alloutStreak>=2){
          {const baseMult=alloutStreak>=3?2.2:1.6;const realMult=(baseMult*(modeCfg().fatigueMult||1.0)).toFixed(1).replace('.',',');warningMsg=`gasta ×${realMult}`;warningCol='menos';}
        } else if((isAllout||isPush)&&hardCount>=3){
          warningMsg='';
        } else if(isAllout&&onDescent){
          if(sb<50&&load>=lt.warningLevel2){warningMsg=`bajar así, con ${load} % de carga: es fácil caerse`;warningCol='menos';}
          else if(sb<50)     {warningMsg=`con ${sb} de Bajada puedes caerte`;warningCol='menos';}
          else if(load>=lt.criticalLevel)  {warningMsg=`${load} % de carga: puedes caerte`;warningCol='menos';}
          else if(load>=lt.warningLevel2)  {warningMsg=`${load} % de carga: alguna vez te caerás`;warningCol='ojo';}
        } else if(isAllout&&load>=lt.warningLevel2&&!onDescent){
          warningMsg=`${load} % de carga: te costará más`;warningCol='ojo';
        }
        return `<div class="pace" onclick="doPace('${id}')">
          <div class="pace-cab"><span class="pace-label">${l}</span><span class="pz-num">~${mins} min</span></div>
          <div class="pace-desc">${d}</div>
          ${warningMsg?`<div class="pz-diag ${warningCol}" style="font-size:12.5px;padding:0 0 4px">${warningMsg}</div>`:''}
          <div class="pace-gasto">${gasto('Energía','energy',cu.ec)}${gasto('Hidratación','hydration',cu.hc)}${gasto('Piernas','legs',cu.lc)}</div>
        </div>`;}).join('')}
    </div>
    ${(()=>{
      const {minStat,critCount}=runnerCritState();
      if(minStat<10){
        const scaled=getLoadWarningMsg(getBodyLoad());
        const cls=critCount>=2?'menos':critCount===1?'ojo':'';
        const fallback=critCount>=2?'No queda nada. Si sigues, lo pagarás semanas':critCount===1?'Estás en las últimas. Seguir puede salir caro':'Estás en las últimas';
        const msg=critCount>=1&&scaled.msg?scaled.msg:fallback;
        return `<div class="pz-tarjeta pz" style="margin-top:10px">
          <div class="pz-diag ${cls}" style="margin-bottom:8px"><b>${msg}</b></div>
          <button class="abandon-btn" style="margin-top:0" onclick="doAbandon()">Abandonar la carrera</button>
        </div>`;
      } else if(minStat<30){
        return `<button class="abandon-btn" style="color:var(--ink3);margin-top:8px;font-size:13px" onclick="doAbandon()">Abandonar la carrera</button>`;
      }
      return '';
    })()}
    ${(()=>{
      const gelesLeft=gelesQuedan();
      if(gelesLeft<=0)return '';
      const gelEnergy=energiaGel();
      const energyLow=G.runner.energy<50;
      return `<div class="pz-tarjeta pz" style="margin-top:10px;display:flex;align-items:center;gap:10px">
        
        <div class="pz-fila-txt"><b>${gelesLeft} gel${gelesLeft>1?'es':''}</b> <span class="pz-efectos">· energía <span class="pz-mas">+${gelEnergy}</span> · 8 s${energyLow?' · ahora te vendría bien':''}</span></div>
        <button class="pz-btn sec" style="width:auto;padding:8px 14px" onclick="doUseGel()">Usar gel</button>
      </div>`;
    })()}
    `;
  if(race) attachProfHandlers(race,'race','race',G.seg);
}

// ── AID ────────────────────────────────
function gelesQuedan(){return Math.max(0,(G.gelsCarried||0)-(G.gelsUsed||0));}
function energiaGel(){return Math.round(18*(G.sponsors.nutricion?1.2:1.0));}
window.doUseGel=()=>{
  if(gelesQuedan()<=0)return;
  const gelEnergy=energiaGel();
  sumaEnergia(G.runner,gelEnergy);
  G.time+=8; // 8 segundos de pausa para el gel
  G.gelsUsed=(G.gelsUsed||0)+1;
  showToast(`Un gel. +${gelEnergy} energía`);
  render();
};
const AID_OPTIONS=[
  {id:'gel',    label:'Un gel', timeCost:15, efFn:(nb,ef)=>`+${Math.round(20*nb*ef)} energía`},
  {id:'agua',   label:'Beber agua',     timeCost:0,  efFn:()=>'+30 hidratación'},
  {id:'solido', label:'Comida sólida',  timeCost:45, efFn:(nb,ef)=>`+${Math.round(35*nb*ef)} energía · +${piernasDeComer()} piernas`},
  {id:'descanso',label:'Descansar',     timeCost:90, efFn:(nb,ef)=>`+${Math.round(15*ef)} energía · +15 hidratación`},
];
// Con los años, comer y descansar recuperan menos (hasta un 25 % a los 54)
function aidEff(){return Math.max(0.5,1-agingDeg()*0.5);}
// RC-77 (v120): la bolsa está en el primer avituallamiento del centro de la carrera, y sigue ahí mientras estés en él.
// Se daba por vista al pintarla: tocar «Beber agua» o usar una de las dos cosas hacía desaparecer lo demás.
function tramoDeLaBolsa(){
  const race=G.selectedRaces[G.currentRaceIdx],segs=curSegs(),total=segs.reduce((a,s)=>a+s.km,0);
  if(!race||race.km<40)return -1;
  let km=0;
  for(let i=0;i<segs.length;i++){km+=segs[i].km;if(segs[i].aid&&km/total>=0.35&&km/total<=0.72)return i+1;}
  return -1;
}
function llevasAbrigo(){return (G.dropbagUsed||[]).includes('ropa');}   // la chaqueta de la bolsa, puesta
function renderAid(){
  const el=$main();
  const nb=G.sponsors.nutricion?1.2:1.0;
  const sel=G.aidSelected||[];
  const remaining=2-sel.length;
  const selLabel=sel.length===0?'':sel.map(id=>AID_OPTIONS.find(a=>a.id===id)?.label).join(' y ').toLowerCase();
  const nutBadge=G.sponsors.nutricion
    ? ' · <span class="zona" style="cursor:pointer;text-decoration:underline dotted" data-pliega="nut-tooltip" onclick="toggleNutTooltip()">tu patrocinador, <span class="pz-mas">+20 %</span> ⓘ</span>'
    : '';
  const ef=aidEff();
  const nutGel=Math.round(20*1.2*ef);
  const nutSolid=Math.round(35*1.2*ef);
  // Check if this is the dropbag aid point (middle of ultra)
  const race=G.selectedRaces[G.currentRaceIdx];
  const segs=curSegs();
  const _doneKm=segs.slice(0,G.seg).reduce((a,s)=>a+s.km,0);
  const _totalKm=segs.reduce((a,s)=>a+s.km,0);
  const dropItems=(G.dropbagItems||[]).filter(id=>!G.dropbagUsed?.includes(id));
  const isDropbagPoint=dropItems.length>0&&G.seg===tramoDeLaBolsa();
  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión con cabecera de carrera; hasta
  // dos cosas como opciones múltiples con casilla. Sin hex.
  const crit=runnerCritState().critCount;
  const scaledAid=getLoadWarningMsg(getBodyLoad());
  const abLabel=crit>=1&&scaledAid.msg?scaledAid.msg:crit>=2?'Abandonar aquí, que es lo sensato':crit===1?'Estás en las últimas. Abandonar aquí':'Abandonar en este avituallamiento';
  el.innerHTML=`<div class="pz">
    <div class="pz-cab-carrera"><div class="pz-cab-fila"><span class="pz-cab-nombre">${esc(race?.name||'')} · avituallamiento · ${Math.round(_doneKm)} de ${Math.round(_totalKm)} km</span><span class="pz-cab-dato">${fmt(G.time)}</span></div></div>
    ${raceStats()}
    ${liveClassPanel()}
    ${G.rivalRadio?`<div class="race-radio">${G.rivalRadio.txt} <span class="${G.rivalRadio.delta>0?'pz-mas':'pz-menos'}">${G.rivalRadio.delta>0?'+':'−'}${fmt(Math.abs(G.rivalRadio.delta))}</span></div>`:''}
    <div class="pz-titulo" style="font-size:22px">Avituallamiento</div>
    <p class="pz-sub">Hasta 2 cosas · te ${remaining===1?'queda':'quedan'} ${remaining}${nutBadge}</p>
    <div id="nut-tooltip" class="pz-consejo plegable">Con tu patrocinador de nutrición, los geles y la comida dan un 20 % más. Gel: +${nutGel} energía (en vez de +${Math.round(20*ef)}). Comida sólida: +${nutSolid} energía (en vez de +${Math.round(35*ef)}).</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
    ${AID_OPTIONS.map(a=>{
      const isSel=sel.includes(a.id);
      const disabled=!isSel&&remaining===0;
      return `<div class="pz-fila" style="cursor:${disabled?'default':'pointer'};${disabled?'color:var(--ink3)':''}" ${disabled?'':`onclick="toggleAid('${a.id}')"`}>
        <input type="checkbox" class="pz-casilla" style="pointer-events:none" ${isSel?'checked':''} ${disabled?'disabled':''} tabindex="-1" aria-hidden="true">
        <span class="pz-fila-txt"><b>${a.label}</b><div class="pz-efectos">${a.efFn(nb,ef)}</div></span>
        <span class="pz-fila-dato">${a.timeCost>0?`+${a.timeCost} s`:'sin parar'}</span>
      </div>`;}).join('')}
    </div>
    ${isDropbagPoint&&dropItems.length>0?`<div class="pz-tarjeta" style="border-color:var(--acc)">
      <b>Tu bolsa de vida está aquí</b>
      ${dropItems.map(id=>{const d=DROPBAG_OPTIONS.find(x=>x.id===id);if(!d)return '';
        return `<div class="pz-fila"><span class="pz-fila-txt">${d.label}<div class="pz-efectos">${d.desc}</div></span><button class="pz-btn sec" style="width:auto;padding:6px 12px" onclick="useDropbag('${id}')">Usar</button></div>`;}).join('')}
    </div>`:''}
    <button class="pz-btn" style="margin-top:8px" onclick="confirmAid()">${selLabel?`Seguir con ${selLabel}`:'Seguir sin coger nada'} →</button>
    <button class="abandon-btn" style="margin-top:6px;font-size:13px;${crit>=1?'font-weight:600':'color:var(--ink3)'}" onclick="doAbandon()">${abLabel}</button>
  </div>`;
}
function calcPaceCosts(p,seg,paceLog){
  const recentPaces=paceLog.slice(-4);
  const hardCount=recentPaces.filter(x=>x==='allout'||x==='push').length;
  const alloutStreak=paceLog.slice(-3).filter(x=>x==='allout').length;
  const fatigueMult=(alloutStreak>=3?2.2:alloutStreak===2?1.6:hardCount>=3?1.3:1.0)*modeCfg().fatigueMult;

  const segs=curSegs();const totalSegs=segs.length;
  const segPct=G.seg/totalSegs;
  const strat=G.startStrategy||'equilibrado';
  const STRAT=RACE_STRATEGY_BY_ID[strat]||RACE_STRATEGY_BY_ID.equilibrado; // T33 (v88)
  const stratTm=segPct<0.33?STRAT.earlyMult:segPct>0.67?STRAT.lateMult:1.0;
  const stratFatMod=1+STRAT.fatigueMod;

  const pc=PACE_COSTS[p]||PACE_COSTS.steady;
  let tm=pc.tm*stratTm*multEspecialidad(G.selectedRaces[G.currentRaceIdx],G.runner.specialty);
  let ec=Math.round(pc.ec*fatigueMult*stratFatMod);
  let hc=pc.hc;
  let lc=pc.lc*fatigueMult*stratFatMod;
  if(G.fatBurning){ec=Math.round(ec*0.90);hc=Math.round(hc*1.08);} // ayuno: quema grasas −10% energía pero +8% sed

  const ad=agingDeg();
  if(ad>0){ec=Math.round(ec*(1+ad));hc=Math.round(hc*(1+ad*0.8));lc=lc*(1+ad*0.7);}

  const sv=getEffStat('velocidad'),ss=getEffStat('subida'),sb=getEffStat('bajada'),sr=getEffStat('resistencia');
  const race=G.selectedRaces[G.currentRaceIdx];
  const hydMult=seasonWeatherMultiplier(race?.month||6);
  const altPenalty=race?getAltitudePenalty(race):0;
  const degradMult=G.preDegradMult||1.0;

  if(seg.type==='flat')   {tm*=1-(sv-50)*STAT_SCALE_PER_KM;}
  if(seg.type==='climb')  {tm*=1-(ss-50)*STAT_SCALE_PER_KM;ec=Math.round(ec*(1-(sr-50)*RESISTANCE_SCALE_PER_KM)*degradMult);}
  if(seg.type==='descent'){tm*=1-(sb-50)*STAT_SCALE_PER_KM;}
  tm*=multTerreno(seg,altPenalty);
  lc=Math.round(lc*cuidaStat(sr)*10)/10;   // RC-08 (v125): la Resistencia cuida las piernas en cualquier terreno

  // RC-82 (v125): la tormenta empeora lo que ya había. Borraba el calor, y con condiciones extremas te quitaba sed
  const cielo=G.stormActive?G.climaPrevio:G.weather,ext=cielo==='extremo'?CLIMA_EXTREMO[G.clima||'calor']:null,sed=ext?ext.sed:WEATHER_HYD_MULT[cielo];
  if(ext)ec=Math.round(ec*ext.gasto);
  hc=Math.round(hc*((sed?sed*hydMult:1)+(G.stormActive?(G.stormProtected?STORM_HYD_MULT.protected:STORM_HYD_MULT.exposed)-1:0)));

  const r=G.runner;
  // RC-08 (v125): ir vacío frena menos con la cabeza fuerte
  const aguante=cuidaStat(getEffStat('mental'));
  Object.entries(LOW_STAT_PENALTIES).forEach(([k,p])=>{if(r[k]<umbralReserva(k))tm*=1+(p.timeMult-1)*aguante;});

  // Riesgo base de lesión SEGÚN el ritmo elegido, sin escalar todavía por dificultad
  // (checkSegInjury aplica modeCfg().injuryRiskMult una sola vez, sobre el total)
  const INJURY_RISK_BASE={conservar:0,steady:0.01,push:0.03,allout:0.06};
  const injuryRiskBase=INJURY_RISK_BASE[p]??0.01;

  return {tm,ec,hc,lc,alloutStreak,sb,injuryRiskBase};
}

// ── Comprueba lesión durante el tramo ──
function checkSegInjury(p,seg,alloutStreak,sb,injuryRiskBase){
  const load=getBodyLoad();
  let descentFall=false,midRaceInjury=null;
  if(seg.type==='descent'&&p==='allout'){
    let fallRisk=injuryRiskBase;
    if(sb<50)    fallRisk+=((50-sb)/50)*0.30;
    fallRisk+=[0,0.07,0.18,0.30][nivelCarga(load)];   // RC-102 (v125)
    fallRisk=Math.min(0.95,fallRisk*modeCfg().injuryRiskMult);
    fallRisk*=fisioInjuryMult(load);
    if(window.devTake?.('descentFall')){descentFall=true;}
    else if(Math.random()<fallRisk)descentFall=true;
  }
  const lt=getLoadThresholdsByMode();
  if(alloutStreak>=3&&load>=lt.warningLevel2){
    let injRisk=injuryRiskBase;
    injRisk+=(0.08+(load-lt.warningLevel2)*0.004);
    injRisk=Math.min(0.95,injRisk*modeCfg().injuryRiskMult);
    injRisk*=(1+agingDeg()*0.8);
    injRisk*=fisioInjuryMult(load);   // T18: antes esta rama era inalcanzable con fisio
    if(Math.random()<injRisk)midRaceInjury=load>=lt.criticalLevel?'fractura':'rotura';
  } else if(alloutStreak>=2&&load>=(lt.warningLevel2+lt.criticalLevel)/2){
    if(Math.random()<0.06*modeCfg().injuryRiskMult*(1+agingDeg()*0.8)*fisioInjuryMult(load))midRaceInjury='tendinitis';
  }
  return {descentFall,midRaceInjury};
}

window.doPace=p=>{
  const segs=curSegs();const s=segs[G.seg];const r=G.runner;
  if(!G.paceLog)G.paceLog=[];
  G.paceLog.push(p);

  // Calcular costes del ritmo
  const {tm,ec,hc,lc,alloutStreak,sb,injuryRiskBase}=calcPaceCosts(p,s,G.paceLog);

  // Lesión durante el tramo
  const {descentFall,midRaceInjury}=checkSegInjury(p,s,alloutStreak,sb,injuryRiskBase);

  G.time+=Math.round(s.base*tm);
  drain(r,'energy',ec);
  drain(r,'hydration',hc);
  drain(r,'legs',lc);r.legs=Math.round(r.legs*10)/10;
  // T32: jitter reducido de ±4% a ±2%. La varianza total no sube, solo cambia
  // de sitio: pasa de ruido invisible a incidentes narrados.
  const race=G.selectedRaces[G.currentRaceIdx];
  G.rivals.forEach(rv=>rv.time+=Math.round(s.base*rv.mult*multTerreno(s,race?.altitude?ALTITUD_RIVALES:0)*multEspecialidad(race,rv.spec,true)*(0.98+Math.random()*0.04)));
  G.seg++;
  G.rivalRadio=null;
  applyRivalIncidents();

  // ── TRACKING ZONA ROJA ───────────────
  const inRedZone=r.energy<10||r.hydration<10||r.legs<10;
  if(inRedZone){
    G.redZoneStreak=(G.redZoneStreak||0)+1;
    G.redZoneMax=Math.max(G.redZoneMax||0,G.redZoneStreak);
  } else {
    G.redZoneStreak=0;
  }
  // CR-40: registra si cada stat llegó a tocar 0 en algún tramo, no solo al final
  // (energía/hidratación/piernas se pueden recuperar con geles/avituallamientos antes de meta)
  if(!G.redZoneZeroHits)G.redZoneZeroHits={energy:false,hydration:false,legs:false};
  if(r.energy===0)G.redZoneZeroHits.energy=true;
  if(r.hydration===0)G.redZoneZeroHits.hydration=true;
  if(r.legs===0)G.redZoneZeroHits.legs=true;

  // ── EVENTOS POST-TRAMO ───────────────
  if(midRaceInjury){
    const injData=INJURY_TYPES[midRaceInjury];
    G.injuryType=midRaceInjury;
    G.injuryStatus='moderada';
    // v96: la misma cuenta que la lesión post-carrera (fisio y fractura por carreras
    // restantes) y lo perdido queda como secuela recuperable
    G.injuryRacesLeft=injuryRacesBlocked(midRaceInjury,hasFisio(),racesLeftAfterCurrent());
    applyInjuryStatPenalty(midRaceInjury);
    // Record in injury history
    if(!G.injuryHistory)G.injuryHistory=[];
    G.injuryHistory.push({type:midRaceInjury,label:injData.label,race:G.selectedRaces[G.currentRaceIdx]?.name||'',year:G.year,km:kmHechos()});
    if(!injData.canRace){
      // Forzar abandono automático
      const race2=G.selectedRaces[G.currentRaceIdx];
      if(!G.careerRaceHistory)G.careerRaceHistory={};
            raceHistoryFor(race2.id).abandoned++;
      G.raceAbandonedCount=(G.raceAbandonedCount||0)+1;
      if(!G._abandonsByYear)G._abandonsByYear={};G._abandonsByYear[G.year]=(G._abandonsByYear[G.year]||0)+1;
      G.bodyLoad=Math.min(100,G.bodyLoad+5);
      recordDNF(race2,'abandono');   // v96: el abandono forzado no dejaba fila en ningún historial
      // Paso 6 (dirección visual) · T122: el resultado se guarda como datos, no como HTML
      G._raceResult={kind:'abandono',raceName:race2.name,km:kmHechos(),marcas:abandonoTexto(abandonosRecientes()),
        inj:{label:injData.label,desc:injData.desc},baja:bajaTexto()};
      endRaceCleanup();   // RC-78 (v114): el calentamiento seguía puesto hasta la siguiente salida
      G.screen='raceResult';
      autoSave();         // RC-78: sin esto, recargar deshacía la lesión y el abandono
      render();
      return;
    } else {
      G.raceEvent=`${injData.label}. Puedes terminar, pero ya no pisas igual. −15 piernas.`;
      drain(r,'legs',15);
    }
  } else if(descentFall){
    const sbVal=getEffStat('bajada');
    const cargado=nivelCarga()>=2;
    const cause=sbVal<50&&cargado?'Mucha carga y poca bajada':
                cargado?'Llevas mucha carga, y en la bajada el pie llega tarde':
                'Resbalas entre las piedras';
    G.raceEvent=`${cause}. Al suelo. −20 piernas, −10 energía.`;
    drain(r,'legs',20);G.time+=Math.round(45+Math.random()*30);
    drain(r,'energy',10);
  } else {
    const evPool=['','','La piedra está húmeda. Miras dónde pisas.','Cruzas un riachuelo.',''];
    G.raceEvent=
      alloutStreak>=3?'Tres tramos a tope. Las piernas ya no obedecen a la primera.':
      r.energy<25?'Queda poca energía. Cada cuesta parece otra.':
      r.hydration<15?'Boca seca. El ritmo baja sin querer.':
      r.legs<25?'Las piernas se han acabado antes que la carrera.':
      evPool[Math.floor(Math.random()*evPool.length)];
  }

  if(G.seg>=segs.length)finishRace();
  else if(segs[G.seg-1]?.aid){G.aidSelected=[];G.screen='aid';render();}
  else{
    const mre=loDeEstaManana()||checkMidRaceEvents();
    if(mre){G.midRaceEvent=mre;G.screen='midRaceEvent';render();}
    else render();
  }
};


// ── EVENTOS MID-RACE ──────────────────
// v136 (RC-216): en cada tramo, un dado decide si pasa algo (EVENTOS_POR_TRAMO) y otro, qué: se elige entre los que
// encajan (candidatosEnCarrera) y no han salido hace poco (sorteaEvento, state.js). Antes cada evento tiraba el suyo.

// Dónde vas: se calcula una vez por tramo y lo leen todas las condiciones
function raceProgressCtx(){
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race)return null;
  const segs=curSegs();
  const totalKm=race.km;
  const doneKm=segs.slice(0,G.seg).reduce((a,s)=>a+s.km,0);
  // antes y sigue: el tramo que acabas de hacer y el que viene (climb, descent o flat)
  return {race,segs,totalKm,doneKm,pct:totalKm>0?doneKm/totalKm:0,antes:segs[G.seg-1]?.type,sigue:segs[G.seg]?.type};
}

// Catálogo de los eventos de carrera de Clásico (v98): qué sale (build) y cuándo puede salir (conds, puras). `key` es la
// marca de G.midRaceEventTriggered, que no siempre es el id (hat → hat_blown). `env` es dónde vas (raceProgressCtx, con
// tu mental); sin él —el panel lanza el evento a mano— build calcula lo que necesita. Las etiquetas de conds las enseña
// el panel en «¿Qué puede salir ahora?».
// v136: `peso` es cuánto sale frente a los demás (1 si no se dice). Una condición con `propio` es de ese recorrido, ese
// tiempo o ese mes, y el evento que la lleva pesa el doble: lo de aquí, antes que lo que vale para cualquier sitio.
// `cada`: las carreras que tiene que esperar como poco para volver, si son más de las que ya pide la memoria.
// Probabilidad de lesión de un evento, en % y con tu dificultad: la misma cuenta que hace el resolutor
function pctLesion(p){return Math.round(Math.min(0.95,p*modeCfg().injuryRiskMult)*100);}
function classicEvtKm(env){return env&&env.doneKm!==undefined?env.doneKm:((raceProgressCtx()||{}).doneKm||0);}
function classicEvtMental(env){return env&&env.mental!==undefined?env.mental:getEffStat('mental');}
// Condición de tramo de carrera recorrido, la más repetida del catálogo.
function classicPct(a,b){return {label:'Entre el '+Math.round(a*100)+' % y el '+Math.round(b*100)+' % de la carrera',ok:e=>e.pct>=a&&e.pct<b,val:e=>Math.round(e.pct*100)+' %'};}
const TRAMO_TXT={climb:'subida',descent:'bajada',flat:'llano'};
const trasUn=t=>({propio:1,label:'Justo después de una '+TRAMO_TXT[t],ok:e=>e.antes===t,val:e=>TRAMO_TXT[e.antes]||'salida'});
// Cuántos van por detrás y por delante de ti ahora mismo
function detras(){const c=computeLiveClass();return c.length-1-c.findIndex(x=>x.me);}
function delante(){return computeLiveClass().findIndex(x=>x.me);}
const conDelante=n=>({label:'Entre el 2.º y el '+(n+1)+'.º puesto',ok:()=>{const d=delante();return d>=1&&d<=n;},val:()=>(delante()+1)+'.º'});
const enMeses=(txt,...m)=>({propio:1,label:txt,ok:()=>m.includes(G.selectedRaces[G.currentRaceIdx]?.month||6),val:()=>'mes '+(G.selectedRaces[G.currentRaceIdx]?.month||6)});
const haciaUn=t=>({propio:1,label:'Justo antes de una '+TRAMO_TXT[t],ok:e=>e.sigue===t,val:e=>TRAMO_TXT[e.sigue]||'meta'});
const conDetras=n=>({label:n===1?'Alguien por detrás':n+' o más por detrás',ok:()=>detras()>=n,val:()=>detras()+' detrás'});
// Varias formas de contar los que más salen (v136): [título, lo que se lee, cuándo encaja]. Las opciones y las cifras son
// las mismas, así que ni ellas ni el desenlace pueden hablar de cabras si hoy son burros. {km} es donde vas.
const conTrabajo=()=>G.gameMode!=='expres'&&sueldoDe(currentWorkPct(G.selectedRaces[G.currentRaceIdx]?.quarter||1))>0;
const MID_TEXTOS={
  friends_cheer:[
    ['Han venido a verte','Km {km}. Tu madre, con un abrigo que no pega con el monte. Lleva una hora ahí.'],
    ['Han venido a verte','Km {km}. Dos del trabajo. No sabían que esto iba tan despacio, y se lo dicen a todo el mundo.',conTrabajo],
    ['Han venido a verte','Km {km}. Una pancarta con tu nombre. Está mal escrito.'],
    ['Han venido a verte','Km {km}. Tus sobrinos, con un cencerro. No te ven: están jugando con el cencerro.'],
    ['Han venido a verte','Km {km}. Tu vecino. No sabías que le gustaba esto. Él tampoco.'],
    ['Han venido a verte','Km {km}. Los de siempre, pero en otra curva: se han perdido y os encontráis de casualidad.'],
    ['Han venido a verte','Km {km}. Un amigo corre a tu lado en vaqueros. Aguanta cien metros.'],
    ['Tu nombre en el suelo','Km {km}. Alguien lo ha pintado, y lo pisas sin querer. En la curva están los de la brocha.'],
  ],
  injured_runner:[
    ['Corredor en el suelo','Está sentado junto a la senda, con la mano en el tobillo. No hay nadie más. Te mira.'],
    ['No quiere sentarse','Va haciendo eses, sin color en la cara. Dice que está bien. No hay nadie más.'],
    ['«¿En qué puesto voy?»','Se sujeta la mano contra el pecho: la muñeca no está donde debe. Quiere saber su puesto. No hay nadie más.'],
    ['Alguien llora en una piedra','Dice que no le duele nada, y llora. No hay nadie más.'],
  ],
  trail_blocked:[
    ['Un rebaño en el sendero','Km {km}. Las cabras ocupan todo el camino. El pastor está lejos y ellas no tienen prisa.'],
    ['Un rebaño en el sendero','Km {km}. Ovejas, de lado a lado. El perro que debería moverlas mira hacia otra parte.'],
    ['Dos burros en el sendero','Km {km}. Ocupan todo el camino y no se apartan. Uno te huele el dorsal.'],
    ['Una oveja perdida','Km {km}. Corre delante de ti por la senda. Si paras, para. Si corres, corre.'],
  ],
  hat_blown:[
    ['La gorra sale volando','Una ráfaga te la quita y la deja unos metros cuesta abajo. Hace sol.'],
    ['La gorra se queda atrás','Una rama te la ha quitado. Se balancea, por encima de tu mano. Hace sol.'],
    ['Tu gorra tiene otro dueño','Te la habías quitado para beber. Un perro se la ha llevado y te mira desde diez metros. Hace sol.'],
  ],
  sock_adjust:[
    ['Rozadura en el pie','Km {km}. Hay una arruga en el calcetín, y roza cada vez más.'],
    ['Arena en la zapatilla','Km {km}. Es poca. En cada paso lija un poco.'],
    ['El calcetín se ha bajado','Km {km}. Va hecho una bola, justo debajo del talón.'],
    ['Un agujero en el calcetín','Km {km}. Está en el dedo gordo, y el dedo ya ha salido a mirar.'],
  ],
  empty_aid:[
    ['Te has quedado sin agua','El bidón pierde por el tapón y en el km {km} no queda ni un trago. El siguiente puesto está a varios kilómetros.'],
    ['El bidón se ha quedado en la bajada','Km {km}. Echas la mano atrás y no está. Ha debido de saltar en la última piedra. El siguiente puesto está a varios kilómetros.',e=>e.antes==='descent'],
    ['El bidón se ha quedado en el muro','Km {km}. Lo dejaste en el puesto, para tener las dos manos libres. El siguiente está a varios kilómetros.',e=>(e.segs||[]).slice(0,G.seg).some(s=>s.aid)],
  ],
  crowd_cameras:[
    ['Cámaras y público','La carrera cruza un pueblo. Gente a los dos lados, una cámara de la organización y muchos móviles.'],
    ['Un dron encima','Te sigue desde hace un kilómetro. Al entrar en el pueblo, todos miran hacia arriba, y después a ti.'],
    ['Una boda','Sale de la iglesia justo cuando pasáis. Os tiran arroz a todos, y el fotógrafo no sabe a quién enfocar.'],
    ['La hora del recreo','Un colegio entero, con las manos fuera de la valla. Una profesora graba con el móvil.',()=>![7,8].includes(G.selectedRaces[G.currentRaceIdx]?.month)],
  ],
  bottleneck:[
    ['Tapón en la subida','Km {km}. La canal se pasa de uno en uno, y hay ocho delante.'],
    ['Una escalera de hierro','Km {km}. Está clavada en la roca y solo cabe una persona. Hay ocho delante.'],
    ['Nadie mete prisa','Km {km}. Alguien se ha quedado a media canal, con los ojos cerrados. Es vértigo. Hay ocho esperando.'],
  ],
};
// La forma que toca hoy: la elige el sorteo (env.texto); sin él, la primera
function midTexto(id,env){const [title,desc]=MID_TEXTOS[id][(env&&env.texto)||0];return {title,desc:desc.replace('{km}',Math.round(classicEvtKm(env)))};}
const CLASSIC_MID_RACE_EVENTS={
  // ⛈ TORMENTA — km >20, carreras >=35km, 1 sola vez por carrera
  storm:{key:'storm',system:'clima',
    conds:[{label:'Sin tormenta activa',ok:e=>!G.stormActive,val:e=>G.stormActive?'tormenta activa':'sin tormenta'},
      {label:'Carrera de 35 km o más',ok:e=>e.totalKm>=35,val:e=>e.totalKm+' km'},
      {label:'Hoy toca, y has llegado a ella',ok:e=>G.tormentaKm!=null&&e.doneKm>=G.tormentaKm,val:e=>G.tormentaKm==null?'hoy no':'km '+Math.round(G.tormentaKm)}],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'storm',
        title:'Tormenta sorpresa',
        desc:`En el km ${Math.round(doneKm)} se cierra el cielo. Granizo y viento de lado en la cresta. Los voluntarios te hacen señas para que pares.${llevasAbrigo()?' Llevas puesta la chaqueta de la bolsa.':''}`,
        choices:llevasAbrigo()?[{text:'Seguir con la chaqueta puesta (sin parar, y no te da más sed)',id:'push_through'}]:[
          {text:'Refugiarse y ponerse el chubasquero (+3 min, y no te da más sed)',id:'shelter'},
          {text:'Cruzar sin parar (gastas mucha más agua hasta la meta)',id:'push_through'},
        ]
      };
    }},
  // 💨 EL VIENTO SE LLEVA LA GORRA — condiciones adversas, 1 vez
  hat_blown:{key:'hat',system:'clima',
    conds:[{propio:1,label:'Sol o calor extremo',ok:()=>G.weather==='soleado'||climaHoy('calor'),val:()=>G.clima||G.weather},
      classicPct(0.1,0.7)],
    build:env=>{
      return{id:'hat_blown',
        ...midTexto('hat_blown',env),
        choices:[
          {text:'Volver a por ella (+1 min 30 s)',id:'get_hat'},
          {text:'Olvidarse y seguir (−6 hidratación)',id:'ignore_hat'},
        ]
      };
    }},
  // 🌡 CAMBIO BRUSCO DE TEMPERATURA — altitud o otoño/invierno, 1 vez
  temp_change:{key:'temp_change',system:'clima',
    conds:[{propio:1,label:'De octubre a abril, y sin calor',ok:()=>!climaHoy('calor')&&[10,11,3,4,12,1,2].includes(G.selectedRaces[G.currentRaceIdx]?.month||6),val:e=>'mes '+(G.selectedRaces[G.currentRaceIdx]?.month||6)+(G.selectedRaces[G.currentRaceIdx]?.altitude?' · altitud':' · sin altitud')},
      {label:'Sin la chaqueta de la bolsa puesta',ok:()=>!llevasAbrigo(),val:()=>llevasAbrigo()?'puesta':'sin ella'},
      classicPct(0.15,0.65)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'temp_change',
        title:'El frío llega de golpe',
        desc:`Km ${Math.round(doneKm)}. Sales de la ladera y el viento te da de lleno. En unos minutos hay diez grados menos.`,
        choices:[
          {text:'Parar a ponerse el cortavientos (+1 min 30 s, +4 hidratación)',id:'put_jacket'},
          {text:'Apretar el paso para entrar en calor (−5 hidratación, −4 piernas)',id:'run_warm'},
        ]
      };
    }},
  // 🥶 MANOS CONGELADAS — invierno/cresta, 1 vez
  frozen_hands:{key:'frozen_hands',system:'clima',
    conds:[{propio:1,label:'Frío: invierno, nieve o temporal fuera del verano',ok:()=>haceFrio()&&![6,7,8].includes(G.selectedRaces[G.currentRaceIdx]?.month),val:e=>G.weather+' · mes '+(G.selectedRaces[G.currentRaceIdx]?.month||6)},
      {label:'Sin la chaqueta de la bolsa puesta',ok:()=>!llevasAbrigo(),val:()=>llevasAbrigo()?'puesta':'sin ella'},
      classicPct(0.15,0.7)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'frozen_hands',
        title:'Las manos dejan de responder',
        desc:`Km ${Math.round(doneKm)}. En la cresta las manos se te han quedado blancas. Agarras los bastones sin sentirlos.`,
        choices:[
          {text:'Parar a calentarlas con el cuerpo (+1 min 15 s, +4 piernas)',id:'warm_hands'},
          {text:'Guardar los bastones (+3 Velocidad y −4 Subida hasta la meta)',id:'no_poles'},
          {text:'Aguantar: el frío es temporal (−5 piernas por apoyar mal)',id:'push_cold'},
        ]
      };
    }},
  // 🌫 PERDERSE EN RUTA — Mental bajo + clima extremo/tormenta, 1 vez por carrera
  lost:{key:'lost',system:'terreno',
    conds:[{propio:1,label:'Nevada, temporal o tormenta',ok:()=>climaHoy('nevada','temporal')||G.stormActive,val:()=>(G.clima||G.weather)+(G.stormActive?' + tormenta':'')},
      {label:'Mental por debajo de 65',ok:e=>e.mental<65,val:e=>'mental '+e.mental},
      classicPct(0.3,0.8)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      const mental=classicEvtMental(env);
      return{id:'lost',
        title:'No se ve nada',
        desc:`Km ${Math.round(doneKm)}. Entre la niebla y la tormenta llevas unos minutos sin ver una marca. El GPS parpadea.`,
        choices:[
          {text:'Usar el GPS (+2 min 30 s, seguro)',id:'gps'},
          {text:`Buscar la senda a ojo (${mental} % de acertar: +1 min 20 s; si no, +3 min 30 s y −4 energía)`,id:'find_trail'},
        ]
      };
    }},
  // 🟫 CAÍDA EN EL BARRO — terreno barro o invierno, 1 vez
  mud_fall:{key:'mud',system:'terreno',
    conds:[{propio:1,label:'Terreno de barro o nieve',ok:e=>(G.terrainCondition.id==='barro'||G.terrainCondition.id==='nieve'),val:e=>G.terrainCondition.id},
      classicPct(0.3,0.8)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'mud_fall',
        title:G.terrainCondition.id==='nieve'?'Pisas hielo y te caes':'Pisas barro y te caes',
        desc:`Km ${Math.round(doneKm)}. El pie se va y acabas en el suelo. Te levantas enseguida. El golpe se queda.`,
        choices:[
          {text:'Levantarse y seguir sin perder tiempo (−5 piernas, −2 energía)',id:'get_up_fast'},
          {text:'Tomarte un momento para mirarte (+30 s, −3 piernas)',id:'check_first'},
        ]
      };
    }},
  // 🐐 SENDERO BLOQUEADO POR ANIMALES — carreras pirenaicas, tramo 10%-60%, 1 vez
  trail_blocked:{key:'trail_blocked',system:'terreno',
    conds:[classicPct(0.1,0.6)],
    build:env=>{
      return{id:'trail_blocked',
        ...midTexto('trail_blocked',env),
        choices:[
          {text:'Esperar, y estirar mientras (+1 min 30 s, +5 piernas)',id:'wait_herd'},
          {text:'Rodear por la ladera (+20 s, −7 piernas)',id:'detour_herd'},
          {text:'Abrirte paso con calma (+40 s, +1 Mental, +80 seguidores; 1 de cada 4 veces hay espantada: +2 min)',id:'weave_herd'},
        ]
      };
    }},
  // 🔀 CRUCE CONFUSO — carreras medianas/largas, tramo 15%-70%, 1 vez
  confusing_fork:{key:'confusing_fork',system:'terreno',
    conds:[{label:'Carrera de 15 km o más',ok:e=>e.totalKm>=15,val:e=>e.totalKm+' km'},
      conDetras(3),classicPct(0.15,0.7)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      const mental=classicEvtMental(env);
      return{id:'confusing_fork',
        title:'Bifurcación sin señal',
        desc:`Km ${Math.round(doneKm)}. La marca está en el suelo y salen dos sendas. Detrás vienen tres corredores que tampoco saben.`,
        choices:[
          {text:'Sacar el GPS y confirmar (+30 s, seguro)',id:'gps_fork'},
          {text:`Confiar en el instinto (${mental} % de acertar, sin perder nada; si no, +2 min 30 s y −5 energía)`,id:'gut_fork'},
          {text:'Esperar a los que vienen, y comer algo mientras (+1 min, +6 energía)',id:'wait_fork'},
        ]
      };
    }},
  // 🥾 BARRO HASTA EL TOBILLO — bajada lluviosa, 1 vez
  ankle_mud:{key:'ankle_mud',system:'terreno',
    conds:[{propio:1,label:'Terreno de barro',ok:()=>G.terrainCondition.id==='barro',val:()=>G.terrainCondition.id},trasUn('descent'),
      classicPct(0.3,0.8)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'ankle_mud',
        title:'Barro hasta el tobillo',
        desc:`Km ${Math.round(doneKm)}. La bajada es un lodazal. A cada paso hay que tirar de la zapatilla.`,
        choices:[
          {text:'Cambiar a la trazada de roca (+30 s)',id:'rock_line'},
          {text:'Atravesarlo de frente (−10 piernas)',id:'mud_direct'},
        ]
      };
    }},
  // 📐 FALSA LLANURA — tramo 15%-65%, 1 vez
  false_flat:{key:'false_flat',system:'terreno',
    conds:[{propio:1,label:'Justo después de un llano',ok:e=>e.antes==='flat',val:e=>TRAMO_TXT[e.antes]||'salida'},classicPct(0.15,0.65)],
    build:env=>{
      return{id:'false_flat',
        title:'Parece llano y no lo es',
        desc:`Llevas diez minutos a un ritmo cómodo y te falta el aire. Miras atrás: subes un 4 % desde el puente.`,
        choices:[
          {text:'Bajar un punto y leer bien el terreno (−6 energía)',id:'read_terrain'},
          {text:'Seguir como si fuera llano (ganas 45 s, −14 energía)',id:'ignore_flat'},
        ]
      };
    }},
  // 🏔 DESNIVEL INFINITO — carreras con mucho desnivel (>2000m), tramo 30%-65%, 1 vez
  // T12 (v82): la condición leía race.gain, una propiedad que NINGUNA carrera
  // tenía a nivel superior — el desnivel era una cadena y `gain` solo existía
  // dentro de cada tramo. Era siempre 0>=2000 y el evento llevaba 80 builds sin
  // dispararse. Se parcheó sumando los tramos aquí mismo; T52 (v92) le da nombre
  // y un solo sitio, así que este cálculo ya no vive suelto en el evento.
  endless_climb:{key:'endless_climb',system:'terreno',
    conds:[{label:'Carrera con 2.000 m de desnivel o más',ok:e=>raceGainTotal(G.selectedRaces[G.currentRaceIdx])>=2000,val:e=>raceGainTotal(G.selectedRaces[G.currentRaceIdx])+' m'},
      trasUn('climb'),classicPct(0.3,0.65)],
    build:env=>{
      return{id:'endless_climb',
        title:'La subida no tiene fin',
        desc:`Veinte minutos subiendo. En el mapa, el collado estaba aquí.`,
        choices:[
          {text:'Marchar rápido y guardar algo para la cima (−8 energía)',id:'manage_climb'},
          {text:'Empujar hasta arriba (ganas 2 min, −20 energía)',id:'push_climb'},
        ]
      };
    }},
  // 🩹 CORREDOR LESIONADO — tramo central (25%-75%), carreras >=18km, 1 vez por carrera
  injured_runner:{key:'injured_runner',system:'lesiones',
    conds:[{label:'Carrera de 18 km o más',ok:e=>e.totalKm>=18,val:e=>e.totalKm+' km'},
      classicPct(0.25,0.75)],
    build:env=>{
      return{id:'injured_runner',
        ...midTexto('injured_runner',env),
        choices:[
          {text:'Parar y ayudarle hasta que llegue un voluntario (+2 min, +2 Mental, +200 seguidores)',id:'help'},
          {text:'Apuntar su dorsal y avisar en el siguiente puesto (+20 s)',id:'warn'},
          {text:'Seguir a lo tuyo (−3 Mental: te lo llevas en la cabeza)',id:'ignore'},
        ]
      };
    }},
  // 😬 RESBALÓN SIN CAÍDA — terreno técnico o húmedo, tramo 20%-75%, 1 vez
  slip_nf:{key:'slip_nf',system:'lesiones',
    conds:[{propio:1,label:'Terreno de barro o nieve',ok:e=>(G.terrainCondition.id==='barro'||G.terrainCondition.id==='nieve'),val:e=>G.terrainCondition.id},
      classicPct(0.2,0.75)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'slip_nf',
        title:'El pie patina',
        desc:`Km ${Math.round(doneKm)}. Una raíz mojada. No llegas a caer, pero el tirón se queda detrás del muslo.`,
        choices:[
          {text:'Bajar un punto el ritmo (+20 s, −1 piernas)',id:'ease_slip'},
          {text:'Seguir igual (−6 piernas)',id:'push_slip'},
        ]
      };
    }},
  // 💥 CAÍDA GRAVE — barro/nieve/técnico, tramo 30%-70%, 1 vez
  bad_fall:{key:'bad_fall',system:'lesiones',
    conds:[{propio:1,label:'Terreno de barro o nieve',ok:e=>(G.terrainCondition.id==='barro'||G.terrainCondition.id==='nieve'),val:e=>G.terrainCondition.id},
      classicPct(0.3,0.7)],
    peso:()=>0.4,cada:40,   // una caída fea no es una más: tan rara como antes
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'bad_fall',
        title:'Caída de verdad',
        desc:`Km ${Math.round(doneKm)}. El pie se engancha en una raíz y caes de rodillas sobre la roca. Sangran las manos y la rodilla. Todo se mueve.`,
        choices:[
          {text:'Pararte a mirarte bien (+2 min, −8 piernas, sin riesgo de lesión)',id:'check_fall'},
          {text:`Levantarte y correr (−14 piernas, −8 energía y ${pctLesion(0.25)} % de tendinitis)`,id:'run_fall'},
        ]
      };
    }},
  // 🧦 ROZADURA EN EL PIE — cualquier tramo (20%-70%), 1 vez
  sock_adjust:{key:'sock',system:'fatiga',
    conds:[classicPct(0.2,0.7)],
    build:env=>{
      return{id:'sock_adjust',
        ...midTexto('sock_adjust',env),
        choices:[
          {text:'Parar a arreglarlo (+1 min)',id:'fix_sock'},
          {text:'Aguantar el roce (−8 piernas)',id:'push_sock'},
        ]
      };
    }},
  // 🫗 AVITUALLAMIENTO VACÍO — cualquier carrera, tramo 20%-70%, 1 vez
  empty_aid:{key:'empty_aid',system:'fatiga',
    conds:[classicPct(0.2,0.7)],
    build:env=>{
      return{id:'empty_aid',
        ...midTexto('empty_aid',env),
        choices:[
          {text:'Bajar el ritmo y racionarte (+1 min, −4 hidratación)',id:'ration'},
          {text:'Beber de un arroyo (+10 hidratación; 4 de cada 10 veces sienta mal: −12 energía)',id:'stream'},
          {text:'Seguir como si nada (−10 hidratación)',id:'push_empty'},
        ]
      };
    }},
  // 🤢 GEL EN MAL ESTADO — tramo 25%-65%, 1 vez
  bad_gel:{key:'bad_gel',system:'fatiga',
    conds:[{label:'Llevas geles en el bolsillo',ok:()=>gelesQuedan()>0,val:()=>gelesQuedan()+' geles'},classicPct(0.25,0.65)],
    build:env=>{
      return{id:'bad_gel',
        title:'El gel sabe raro',
        desc:'Lo abres y no huele como siempre. Lleva desde el verano pasado en la mochila.',
        choices:[
          {text:'Tomártelo (+9 energía; 1 de cada 3 veces sienta mal y son −9)',id:'eat_gel'},
          {text:'Tirarlo y enjuagarte la boca (un gel menos, +4 hidratación)',id:'discard_gel'},
        ]
      };
    }},
  // 🍬 MINI CRISIS DE HAMBRE — tramo 35%-75%, 1 vez
  hunger_crisis:{key:'hunger_crisis',system:'fatiga',
    conds:[classicPct(0.35,0.75)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'hunger_crisis',
        title:'Bajón de glucosa',
        desc:`Km ${Math.round(doneKm)}. De un paso al siguiente, las piernas no están. Ya sabes lo que es: falta azúcar.`,
        choices:[
          ...(gelesQuedan()>0?[{text:`Tomarte un gel de los tuyos (+${energiaGel()} energía, te ${gelesQuedan()===2?'queda':'quedan'} ${gelesQuedan()-1})`,id:'use_gel_now'}]:[]),
          {text:'Andar un rato hasta que se pase (+1 min 15 s, +10 energía)',id:'slow_hunger'},
          {text:'Comerte la barrita sin parar: es seca y da sed (+5 energía, −6 hidratación)',id:'snack_bar'},
        ]
      };
    }},
  // ⛰ MEDIA MONTAÑA TRAICIONERA — carreras con altitud, tramo 25%-65%, 1 vez
  mid_trap:{key:'mid_trap',system:'fatiga',
    conds:[{label:'Carrera con 1.500 m de desnivel o más',ok:()=>raceGainTotal(G.selectedRaces[G.currentRaceIdx])>=1500,val:()=>raceGainTotal(G.selectedRaces[G.currentRaceIdx])+' m'},trasUn('climb'),
      classicPct(0.25,0.65)],
    build:env=>{
      return{id:'mid_trap',
        title:'Otra cumbre falsa',
        desc:`Llegas al collado y hay otro detrás. Y detrás, otro.`,
        choices:[
          {text:'Bajar la potencia y adaptarte (−5 energía)',id:'manage_trap'},
          {text:'Seguir empujando: ya llegará el llano (ganas 1 min, −15 energía)',id:'push_trap'},
        ]
      };
    }},
  // 🧱 PIERNAS DE MADERA — bodyLoad alto o pct>40%, 1 vez
  heavy_legs:{key:'heavy_legs',system:'fatiga',
    conds:[{label:'Carga en aviso',ok:e=>nivelCarga()>=1,val:e=>'carga '+(G.bodyLoad||0)},
      classicPct(0.35,0.75)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'heavy_legs',
        title:'Piernas de piedra',
        desc:`Km ${Math.round(doneKm)}. No duele: pesa. Sube desde las pantorrillas, y es de todas las semanas de antes.`,
        choices:[
          {text:'Parar a estirar (+1 min, −3 piernas)',id:'stretch_legs'},
          {text:'Pasos cortos y más cadencia (−8 piernas)',id:'shuffle_legs'},
          {text:`Aguantar y forzar (ganas 45 s, −15 piernas${nivelCarga()>=2?` y ${pctLesion(0.35)} % de tendinitis: llevas mucha carga`:''})`,id:'force_legs'},
        ]
      };
    }},
  // 🪨 PIERNAS LLENAS DE PIEDRA — segunda mitad de carrera, bodyLoad alto, 1 vez
  stone_legs:{key:'stone_legs',system:'fatiga',
    conds:[{label:'Carga en aviso',ok:e=>nivelCarga()>=1,val:e=>'carga '+(G.bodyLoad||0)},
      trasUn('descent'),classicPct(0.55,0.85)],
    build:env=>{
      const doneKm=classicEvtKm(env);
      return{id:'stone_legs',
        title:'Los cuádriceps ya no responden',
        desc:`Km ${Math.round(doneKm)}. Cada paso hacia abajo es un golpe. Bajas de lado, como quien baja una escalera a oscuras.`,
        choices:[
          {text:'Andar las bajadas (+1 min 30 s, −2 piernas)',id:'walk_descents'},
          {text:'Bajar corriendo con los bastones (ganas 1 min 15 s, −13 piernas)',id:'run_descents'},
          {text:'Buscar la trazada más suave, aunque sea más larga (+30 s, −6 piernas)',id:'soft_line'},
        ]
      };
    }},
  // 👥 AMIGOS ANIMANDO — tramo cualquiera (15%-85%), 1 vez por carrera
  friends_cheer:{key:'friends',system:'social',
    conds:[classicPct(0.15,0.85)],
    build:env=>{
      return{id:'friends_cheer',
        ...midTexto('friends_cheer',env),
        choices:[
          {text:'Acelerar con el subidón (ganas 40 s, −6 energía, +4 Mental)',id:'sprint'},
          {text:'Saludar y seguir a tu ritmo (+4 Mental, +120 seguidores)',id:'wave'},
        ]
      };
    }},
  // 😈 PENSAMIENTO INTRUSO: dilema moral con otro corredor, 1 vez
  sabotage:{key:'sabotage',system:'social',
    conds:[{label:'Carrera de 15 km o más',ok:e=>e.totalKm>=15,val:e=>e.totalKm+' km'},
      classicPct(0.35,0.75)],
    peso:e=>e.mental<50?2:1,
    roll:e=>{const L=CLASSIC_MID_RACE_EVENTS.sabotage.scenarios.filter(s=>!s.detras||detras()>=s.detras);return{...e,scenario:L[Math.floor(Math.random()*L.length)]};},
    scenarios:[
      {title:'Un rival te pregunta por dónde es',
       desc:'Lleváis varios kilómetros pasándoos. En la bifurcación se para y pregunta: «¿Por cuál es?». Tú lo sabes.',
       opts:[
         {text:'Señalarle el camino correcto (+2 Mental, +80 seguidores)',id:'honest'},
         {text:'Señalarle el camino equivocado (ganas 5 min, −3 Mental, −150 seguidores; 3 de cada 10 veces te pillan: +10 min y −400 seguidores)',id:'deceive'},
       ]},
      {title:'Una señal de ruta está caída',detras:2,
       desc:'El viento ha tumbado una marca. Dos corredores vienen detrás, y aún no te ven.',
       opts:[
         {text:'Ponerla en su sitio (+2 Mental, +80 seguidores)',id:'honest'},
         {text:'Colocarla mal para que se pierdan (ganas 5 min, −3 Mental, −150 seguidores; 3 de cada 10 veces te pillan: +10 min y −400 seguidores)',id:'deceive'},
       ]},
    ],
    build:env=>{
      const s=(env&&env.scenario)||CLASSIC_MID_RACE_EVENTS.sabotage.scenarios[0];
      return{id:'sabotage',title:s.title,desc:s.desc,choices:s.opts.map(o=>({...o}))};
    }},
  // 🏃 RIVAL PIDE PASO — tramo 20%-75%, 1 vez
  rival_pass:{key:'rival_pass',system:'social',
    conds:[conDetras(1),classicPct(0.2,0.75)],
    build:env=>{
      return{id:'rival_pass',
        title:'«¡Paso, por favor!»',
        desc:'Viene más rápido y la senda es estrecha. Es el puesto que llevas defendiendo desde abajo.',
        choices:[
          {text:'Cederle el paso (+20 s, +2 Mental)',id:'give_way'},
          {text:'Aguantar: que te pase si puede (casi la mitad de las veces, +10 s y −5 energía)',id:'hold_pace'},
          {text:'Irte a su rueda (−8 energía; la mitad de las veces ganas 45 s)',id:'follow_wheel'},
        ]
      };
    }},
  // 📸 PÚBLICO Y CÁMARAS — tramos populares, 1 vez
  crowd_cameras:{key:'crowd_cameras',system:'social',
    conds:[classicPct(0.2,0.8)],
    build:env=>{
      return{id:'crowd_cameras',
        ...midTexto('crowd_cameras',env),
        choices:[
          {text:'Pararte a chocar manos (+15 s, +3 Mental, +100 seguidores)',id:'wave_crowd'},
          {text:'Subir el ritmo para la cámara (ganas 50 s, −6 energía, +250 seguidores)',id:'show_off'},
          {text:'Bajar la cabeza y a lo tuyo (+3 energía)',id:'focus_crowd'},
        ]
      };
    }},
  // 🚧 ATASCO EN SUBIDA TÉCNICA — tramo 20%-65%, 1 vez
  bottleneck:{key:'bottleneck',system:'social',
    conds:[trasUn('climb'),classicPct(0.2,0.65)],
    build:env=>{
      return{id:'bottleneck',
        ...midTexto('bottleneck',env),
        choices:[
          {text:'Esperar tu turno, y descansar mientras (+1 min 30 s, +6 piernas)',id:'wait_jam'},
          {text:'Buscar otra línea por la roca (−5 piernas y ganas 10 s; si resbala, −8 piernas y +45 s)',id:'alt_line'},
          {text:'Pedir paso con educación (+30 s; si nadie cede, +1 min 30 s)',id:'ask_jam'},
        ]
      };
    }},
  // 📣 PÚBLICO TE GRITA TU APODO — si tienes seguidores/fama, 1 vez
  nickname_shout:{key:'nickname_shout',system:'social',
    conds:[{label:'500 seguidores o más',ok:e=>(G.followers||0)>=500,val:e=>(G.followers||0)+' seguidores'},
      classicPct(0.2,0.8)],
    build:env=>{
      const nick=G.runner.name||'crack';
      return{id:'nickname_shout',
        title:'«¡Vamos, '+nick+'!»',
        desc:`No es «vamos, corredor». Es tu nombre, y no conoces a ninguno.`,
        choices:[
          {text:'Levantar el puño y acelerar (ganas 25 s, −5 energía, +4 Mental)',id:'fist_pump'},
          {text:'Sonreír y mantener el ritmo (+4 Mental, +150 seguidores)',id:'smile_fans'},
        ]
      };
    }},
  // 🥢 BASTÓN PRESTADO — carreras con bastones (>30km), tramo 15%-55%, 1 vez
  lent_pole:{key:'lent_pole',system:'social',
    conds:[{propio:1,label:'Carrera de 30 km o más',ok:e=>e.totalKm>=30,val:e=>e.totalKm+' km'},
      classicPct(0.15,0.55)],
    build:env=>{
      return{id:'lent_pole',
        title:'Un bastón en el suelo',
        desc:`Su dueño va unos metros más adelante, cojeando. Se le ha partido la correa y aún no lo sabe.`,
        choices:[
          {text:'Correr a dárselo (+2 min, +3 Mental, +200 seguidores)',id:'give_pole'},
          {text:'Señalarle el bastón sin parar (sin coste)',id:'point_pole'},
          {text:'Dejárselo en el avituallamiento (+30 s, +1 Mental, +60 seguidores)',id:'carry_pole'},
        ]
      };
    }},
  // 🐕 PERRO FAN — zona rural, 1 vez (modo normal)
  dog_fan:{key:'dog_fan',system:'social',
    conds:[classicPct(0.2,0.75)],
    build:env=>{
      return{id:'dog_fan',
        title:'Un perro te sigue',
        desc:`Un labrador con collar ha salido de una casa. Corre a metro y medio de ti, con la lengua fuera. Lleva ya 400 m.`,
        choices:[
          {text:'Disfrutarlo: un tramo con compañía (+25 s, +5 Mental, +180 seguidores)',id:'enjoy_dog'},
          {text:'Ahuyentarlo y seguir (sin coste)',id:'shoo_dog'},
        ]
      };
    }},
};

// Cuándo encaja cada uno de los de Exprés (v136: eran doce `if`, cada uno con su dado)
const conPiernas=n=>({label:'Menos de '+n+' de piernas',ok:()=>G.runner.legs<n,val:()=>Math.round(G.runner.legs)+' de piernas'});
const EXPRESS_CUANDO={
  xp_final:{peso:()=>2,conds:[classicPct(0.85,1)]},
  xp_last_descent:{conds:[haciaUn('descent'),classicPct(0.65,0.95)]},
  xp_descent:{conds:[haciaUn('descent'),classicPct(0.2,0.75)]},
  xp_rival_wheel:{conds:[conDetras(1),classicPct(0.25,0.7),{label:'Dos tramos o más a ritmo o apretando',ok:()=>(G.paceLog||[]).filter(p=>p==='steady'||p==='push').length>=2,val:()=>(G.paceLog||[]).filter(p=>p==='steady'||p==='push').length+' tramos'}]},
  xp_climb_attack:{conds:[haciaUn('climb'),classicPct(0.2,0.8),conDelante(5)]},
  xp_rival:{conds:[classicPct(0.3,0.8),conDelante(5)]},
  xp_slippery:{conds:[trasUn('descent'),classicPct(0.2,0.75),{label:'Terreno de barro',ok:()=>G.terrainCondition.id==='barro',val:()=>G.terrainCondition.id}]},
  xp_heat_cold:{conds:[enMeses('En verano o en invierno',6,7,8,12,1,2),classicPct(0.15,0.6)]},
  xp_cramp:{conds:[classicPct(0.4,1),conPiernas(35)]},
  xp_double_cramp:{conds:[classicPct(0.45,1),conPiernas(30),{label:'Carga en aviso',ok:()=>nivelCarga()>=1,val:()=>'carga '+(G.bodyLoad||0)}]},
  xp_storm_timed:{conds:[{propio:1,label:'Calor extremo o temporal, sin tormenta aún',ok:()=>climaHoy('calor','temporal')&&!G.stormActive,val:()=>G.clima||G.weather},classicPct(0.25,0.7)]},
  xp_fork:{conds:[classicPct(0.15,0.65)]},
  xn_public_final:{conds:[classicPct(0.8,1)]},
  xn_heat_wave:{conds:[enMeses('En verano',6,7,8),{label:'Sol o calor extremo',ok:()=>G.weather==='soleado'||climaHoy('calor'),val:()=>G.clima||G.weather}]},
  xn_rival_position:{conds:[{label:'El de delante, a un minuto o menos',ok:()=>{const c=computeLiveClass(),i=c.findIndex(x=>x.me);return i>0&&c[i].time-c[i-1].time<=60;},val:()=>(delante()+1)+'.º'}]},
  xn_breathing:{conds:[{propio:1,label:'Carrera en altura',ok:e=>!!e.race.altitude,val:e=>e.race.altitude?'sí':'no'}]},
  xn_fog:{conds:[{propio:1,label:'En altura sin sol, temporal o nevada',ok:e=>(!!e.race.altitude&&G.weather!=='soleado')||climaHoy('temporal','nevada'),val:()=>G.clima||G.weather}]},
  xn_terrain_bump:{conds:[trasUn('descent')]},
  xn_endless_climb:{conds:[trasUn('climb')]},
  xn_sign_down:{conds:[conDetras(2)]},
  xn_runner_fallen:{conds:[classicPct(0.1,1)]},
  xn_goat:{conds:[classicPct(0.05,0.95)]},xn_dog:{conds:[classicPct(0.05,0.95)]},xn_retired_rival:{conds:[classicPct(0.05,0.95)]},
};
// Los que cuentan lo mismo en Clásico y en Exprés se recuerdan juntos: cabras ayer, hoy no hay cabras
const MISMO_TEMA={xn_goat:'trail_blocked',xn_dog:'dog_fan',xn_endless_climb:'endless_climb',xn_runner_fallen:'injured_runner',xn_retired_rival:'injured_runner',xp_fork:'confusing_fork',xp_double_cramp:'xp_cramp'};
const EXPRESS_TOPE={xp:2,xn:2};   // de cada clase, por carrera
const EXPRESS_RELOJ=0.55;   // cuando encaja alguno con reloj, las veces que sale uno de ellos: es lo propio de Exprés
// Si pasa algo en un tramo. Medido para que salgan los mismos que antes: 2,1 por carrera en Clásico y 3,1 en Exprés
const EVENTOS_POR_TRAMO={clasico:0.43,expres:0.7};
const EVENTOS_POR_PUESTO={clasico:0.22,expres:0.22};   // al salir de un avituallamiento (v139)
// Lo que hace falta para que salga, sea de Clásico o de Exprés: {def, marca, clase}
function eventoDeCarrera(id){
  const c=CLASSIC_MID_RACE_EVENTS[id];
  if(c)return {def:c,marca:c.key,clase:null};
  return EXPRESS_CUANDO[id]?{def:EXPRESS_CUANDO[id],marca:id,clase:id.slice(0,2)}:null;
}
const cuentaExpres=clase=>clase==='xp'?'_xpTimedCount':'_xpNarrCount';
function entornoDeCarrera(){const ctx=raceProgressCtx();return ctx&&{...ctx,mental:getEffStat('mental')};}
// Todos los que encajan en este tramo, con su peso. No cambia nada: lo leen el sorteo y el panel de desarrollo
function candidatosEnCarrera(env){
  // env.puesto: sales de un avituallamiento, y ahí solo pasan las cosas de un avituallamiento
  const ya=G.midRaceEventTriggered||{},deAqui=def=>!env.puesto||def.conds.some(k=>k.puesto),ids=Object.keys(CLASSIC_MID_RACE_EVENTS).filter(id=>id!=='storm');
  if(G.gameMode==='expres')ids.push(...Object.keys(EXPRESS_CUANDO));
  return ids.flatMap(id=>{
    const {def,marca,clase}=eventoDeCarrera(id);
    if(ya[marca]||!deAqui(def)||(clase&&(ya[cuentaExpres(clase)]||0)>=EXPRESS_TOPE[clase])||!def.conds.every(k=>k.ok(env))||haceQueSalio('carrera',MISMO_TEMA[id]||id)<=(def.cada||0))return [];
    return [{id:MISMO_TEMA[id]||id,evento:id,peso:(def.peso?def.peso(env):1)*(!clase&&def.conds.some(k=>k.propio)?2:1)}];
  });
}
// Lo prepara para salir: marca que ya salió y elige cómo se cuenta
function montaEvento(id,env){
  const {def,marca,clase}=eventoDeCarrera(id),ya=G.midRaceEventTriggered;
  ya[marca]=true;
  if(clase){const k=cuentaExpres(clase);ya[k]=(ya[k]||0)+1;return {...[...EXPRESS_TIMED_EVENTS,...EXPRESS_NARRATIVE_EVENTS].find(e=>e.id===id)};}
  const formas=MID_TEXTOS[id];
  if(formas)env={...env,texto:sorteaTexto('carrera',id,formas.map((f,n)=>n).filter(n=>!formas[n][2]||formas[n][2](env)))};
  return def.build(def.roll?def.roll(env):env);
}
function checkMidRaceEvents(puesto){
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race)return null;
  if(!G.midRaceEventTriggered)G.midRaceEventTriggered={};
  // DEV: evento armado desde el panel (devmode.js lo construye; sin ?dev=1 no existe)
  const forcedId=window.devTake?.('midRaceEvent');
  if(forcedId){ const f=window.devBuildMidRaceEvent?.(forcedId); if(f)return f; }
  const env={...entornoDeCarrera(),puesto:!!puesto},modo=G.gameMode==='expres'?'expres':'clasico';
  // La tormenta va aparte: su dado es el del tiempo, y se tiró en la salida
  if(!puesto&&!G.midRaceEventTriggered.storm&&CLASSIC_MID_RACE_EVENTS.storm.conds.every(k=>k.ok(env)))return montaEvento('storm',env);
  if(Math.random()>=(puesto?EVENTOS_POR_PUESTO:EVENTOS_POR_TRAMO)[modo])return null;
  let L=candidatosEnCarrera(env);
  // v139: los de un puesto y los de reloj son pocos. Si ninguno es nuevo, mejor nada (o uno sin reloj) que repetir
  const nuevos=L.filter(e=>haceQueSalio('carrera',e.id)>MEMORIA_EVENTOS),reloj=nuevos.filter(e=>e.evento.startsWith('xp_'));
  if(puesto)L=nuevos;
  if(reloj.length&&Math.random()<EXPRESS_RELOJ)L=reloj;
  const e=sorteaEvento('carrera',L);
  return e&&montaEvento(e.evento,env);
}

// Paso 6 de la dirección visual (2026-10-30): tipo Evento, referencia «Evento en carrera»
// (§ 7): tarjeta de momento con la etiqueta de familia y la nota del mental. La familia sale
// del sistema del evento (clima y terreno → Carrera, fatiga y lesiones → Cuerpo, social →
// Gente). Los efectos de cada opción los calcula su resolutor al elegir, así que no se
// pueden enseñar antes como etiquetas sin duplicar esa lógica: queda anotado en el diseño.
const MID_EVENT_FAMILY={clima:'carrera',terreno:'carrera',fatiga:'cuerpo',lesiones:'cuerpo',social:'gente'};
function renderMidRaceEvent(){
  const el=$main();
  const ev=G.midRaceEvent;
  if(!ev){G.screen='segment';render();return;}
  const isTimed=ev.timed&&G.gameMode==='expres';
  const def=CLASSIC_MID_RACE_EVENTS[ev.id]||Object.values(CLASSIC_MID_RACE_EVENTS).find(d=>d.key===ev.id);
  const fam=MID_EVENT_FAMILY[def&&def.system]||'carrera';
  const famLabel={carrera:'Carrera',cuerpo:'Cuerpo',gente:'Gente',dinero:'Dinero'}[fam];
  const race=G.selectedRaces[G.currentRaceIdx];
  el.innerHTML=`<div class="pz">
    <div class="pz-cab-carrera"><div class="pz-cab-fila"><span class="pz-cab-nombre">${esc(race?.name||'')} · tramo ${G.seg+1}/${curSegs().length}</span><span class="pz-cab-dato">${fmt(G.time)}</span></div></div>
    ${raceStats()}
    <div class="pz-tarjeta fam-${fam}" style="border-color:var(--fam);border-width:1.5px">
      <div class="pz-etiqueta fam-${fam}">${icono({carrera:'temporada',cuerpo:'corredor',gente:'personas',dinero:'finanzas'}[fam])}${famLabel} · ${isTimed?'contra el reloj':'evento'}</div>
      ${isTimed?`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <span class="pz-label">El tiempo corre</span><span class="pz-num pz-ojo" style="font-size:20px" id="xp-timer-num">7</span></div>
        <div class="pz-barra" style="margin-bottom:12px"><div id="xp-timer-bar" class="pz-relleno ojo" style="width:100%;transition:width .9s linear"></div></div>`:''}
      <div class="pz-titulo" style="font-size:22px">${ev.title}</div>
      <p class="pz-sub" style="color:var(--ink);line-height:1.6">${ev.desc}</p>
      ${ev.choices.map((c,i)=>`<button class="pz-opcion" onclick="resolveMidRaceEvent('${ev.id}','${c.id}')">${isTimed&&i===(ev.defaultChoice||0)?'<span class="pz-efectos" style="float:right">si se acaba el tiempo</span>':''}${opcionHTML(c.text)}</button>`).join('')}
      <div class="pz-efectos" style="margin-top:6px">El Mental de aquí dura lo que la carrera. Los gestos con los demás dejan +1 para siempre.</div>
    </div>
  </div>`;
  if(isTimed)startExpressTimer(ev.defaultChoice||0);
}
// T83 (v93) — el resolutor de eventos a mitad de carrera, de 406 líneas de
// if/else-if a una tabla de resolutores.
//
// La ficha lo pedía como limpieza («el 70 % son variaciones de tres gestos; con
// T77-T79 hechos, la función se reduce sola»), pero al partirla aparece que NO
// era una cadena: eran DOS cadenas independientes, separadas por el
// `clearExpressTimer()` que dividía los eventos clásicos de los de Exprés. Y la
// segunda cadena termina en el `else` que T36 (v88) añadió para avisar de un
// evId sin rama.
//
// Consecuencia: los OCHO eventos clásicos —storm, injured_runner, friends_cheer,
// hat_blown, sock_adjust, mud_fall, sabotage, lost— se resolvían en la primera
// cadena, caían igualmente en el `else` de la segunda, y ese else SOBRESCRIBÍA
// su narración con «La situación se resuelve sin consecuencias.» y soltaba un
// console.warn. Los efectos mecánicos sí se aplicaban (el tiempo, el clima, el
// chubasquero de la tormenta), pero el jugador leía que no había pasado nada
// justo después de elegir. Con una sola tabla y una sola búsqueda eso no puede
// repetirse: o hay resolutor, o se ejecuta el aviso; nunca los dos.
//
// Cada resolutor recibe (r, mental, choiceId): `r` es G.runner y `mental` el
// getEffStat('mental') que veinte de las ramas leen. Los cuerpos van byte a
// byte como estaban; la extracción se verificó reconstruyendo la cadena
// original desde la tabla y comparándola con la de v92.
function ponTormenta(protegido){
  if(!G.stormActive)G.climaPrevio=G.weather;
  G.stormActive=true;G.stormProtected=protegido;G.weather='tormenta';
  if(G.terrainCondition.id==='seco')G.terrainCondition={...TERRAIN_BUENO,label:'Terreno mojado'};   // la lluvia asienta el polvo
}
const MID_RACE_RESOLVERS={
  // ── Eventos clásicos de carrera ───────────────────────────────────
  storm:(r,mental,choiceId)=>{
    if(choiceId==='shelter'){
      ponTormenta(true);
      G.time+=180; // +3 min
      G.raceEvent='Te pones el chubasquero al abrigo de una roca. +3 min.';
    } else {
      ponTormenta(llevasAbrigo());
      G.raceEvent=G.stormProtected?'La chaqueta de la bolsa aguanta el granizo. No te paras.'
        :'Cruzas sin parar, con el granizo en los brazos. Hasta la meta gastarás mucha más agua.';
    }
  },
  injured_runner:(r,mental,choiceId)=>{
    if(choiceId==='help'){ G.time+=120;fairPlayMental(2);addFollowers(200);G.fairPlayCount=(G.fairPlayCount||0)+1;G._helpingCount=(G._helpingCount||0)+1;G.raceEvent='Esperas allí hasta que llega un voluntario. +2 min, +2 Mental, +200 seguidores.';
    } else if(choiceId==='warn'){ G.time+=20;G.raceEvent='Apuntas el dorsal y avisas en el puesto siguiente. +20 s.';
    } else { raceMental(-3);G.raceEvent='Sigues. A los dos kilómetros todavía le ves la cara. −3 Mental.';
    }
  },
  friends_cheer:(r,mental,choiceId)=>{
    if(choiceId==='sprint'){ G.time=Math.max(0,G.time-40);drain(r,'energy',6);raceMental(4);G.raceEvent='Aceleras, y no miras el pulso hasta la curva siguiente. Ganas 40 s. −6 energía, +4 Mental.';
    } else { raceMental(4);addFollowers(120);G.raceEvent='Levantas la mano y sigues a lo tuyo. +4 Mental, +120 seguidores.';
    }
  },
  hat_blown:(r,mental,choiceId)=>{
    if(choiceId==='get_hat'){
      G.time+=90;
      G.raceEvent='Vuelves a por ella. Te la pones del revés, con las prisas. +1 min 30 s.';
    } else {
      // sin gorra: más hidratación perdida en tramos solares
      drain(G.runner,'hydration',6);
      G.raceEvent='Se queda allí. El sol pica. −6 hidratación.';
    }
  },
  sock_adjust:(r,mental,choiceId)=>{
    if(choiceId==='fix_sock'){
      G.time+=60;
      G.raceEvent='Te descalzas, lo arreglas y vuelves a atarte. +1 min.';
    } else {
      // riesgo de ampolla: piernas pierden algo más al final
      drain(G.runner,'legs',8);
      G.raceEvent='Aguantas el roce y pisas raro. −8 piernas.';
    }
  },
  mud_fall:(r,mental,choiceId)=>{
    if(choiceId==='get_up_fast'){
      drain(G.runner,'legs',5);
      drain(G.runner,'energy',2);
      G.raceEvent='Te levantas en un segundo y sigues. Miras si te ha visto alguien. −5 piernas, −2 energía.';
    } else {
      G.time+=30;
      drain(G.runner,'legs',3);
      G.raceEvent='Mueves la muñeca, la rodilla. Nada roto. +30 s, −3 piernas.';
    }
  },
  sabotage:(r,mental,choiceId)=>{
    if(choiceId==='honest'){
      fairPlayMental(2);addFollowers(80);G.fairPlayCount=(G.fairPlayCount||0)+1;
      G.raceEvent='Os dais las gracias y seguís. +2 Mental, +80 seguidores.';
    } else {
      // Decisión 7 (v126): compensaba siempre. Tres de cada diez veces te ve alguien.
      raceMental(-3);G._sabotageCount=(G._sabotageCount||0)+1;
      if(Math.random()<0.3){G.time+=600;addFollowers(-400);G.raceEvent='Un juez lo ha visto todo. Esta noche lo sabrá todo el mundo. +10 min, −3 Mental, −400 seguidores.';}
      else{G.time=Math.max(0,G.time-300);addFollowers(-150);G.raceEvent='Se van por donde no es. Ganas 5 minutos. −3 Mental, −150 seguidores: alguien sospecha.';}
    }
  },
  lost:(r,mental,choiceId)=>{
    if(choiceId==='gps'){ G.time+=150;G.raceEvent='El GPS te saca de la niebla. +2 min 30 s.';
    } else if(Math.random()*100<mental){ G.time+=80;G.raceEvent='Reconoces una piedra, luego un hito, luego la senda. +1 min 20 s.';
    } else { G.time+=210;drain(r,'energy',4);G.raceEvent='Das la vuelta a la misma loma dos veces. +3 min 30 s, −4 energía.';
    }
  },
  // ── EXPRESS · eventos con temporizador ────────────────────────────
  xp_descent:(r,mental,choiceId)=>{
    if(choiceId==='safe_descent'){sumaPiernas(r,3);G.time+=45;G.raceEvent='Bajas mirando cada piedra. +45 s, +3 piernas.';}
    else{const risk=r.legs<40||r.energy<30;if(risk){drain(r,'legs',8);drain(r,'energy',5);G.raceEvent='Sigues igual, y las piernas no estaban para eso. −8 piernas, −5 energía.';}else{G.time=Math.max(0,G.time-30);G.raceEvent='No tocas el suelo dos veces en el mismo sitio. Ganas 30 s.';}}
  },
  xp_rival:(r,mental,choiceId)=>{
    if(choiceId==='follow_rival'){const ok=r.legs>50&&r.energy>40;if(ok){G.time=Math.max(0,G.time-25);G.raceEvent='Te pegas a él y te lleva. Ganas 25 s.';}else{drain(r,'energy',10);drain(r,'legs',8);G.raceEvent='Le sigues dos curvas. A la tercera ya no está. −10 energía, −8 piernas.';}}
    else{raceMental(2);G.raceEvent='Le dejas ir. Queda mucho. +2 Mental.';}
  },
  xp_cramp:(r,mental,choiceId)=>{
    if(choiceId==='ease_cramp'){sumaPiernas(r,4);G.time+=60;G.raceEvent='Aflojas y el amago se va. +1 min, +4 piernas.';}
    else{const ok=Math.random()<0.45;if(ok){G.time=Math.max(0,G.time-20);G.raceEvent='Aprietas y no pasa nada. Ganas 20 s.';}else{drain(r,'legs',14);G.raceEvent='El músculo se cierra como un puño. −14 piernas.';}}
  },
  xp_final:(r,mental,choiceId)=>{
    if(choiceId==='sprint_finish'){G.time=Math.max(0,G.time-55);drain(r,'energy',15);G.raceEvent='No oyes nada hasta la alfombra. Ganas 55 s. −15 energía.';}
    else{sumaEnergia(r,4);G.raceEvent='Los últimos metros los corres mirando alrededor. +4 energía.';}
  },
  xp_storm_timed:(r,mental,choiceId)=>{
    if(choiceId==='shelter_storm'){ponTormenta(true);G.raceEvent='Te cubres y no aprietas. La tormenta gasta menos.';}
    else{ponTormenta(false);G.time=Math.max(0,G.time-40);drain(r,'hydration',15);G.raceEvent='Corres por delante de la nube. Ganas 40 s. −15 hidratación.';}
  },
  xp_fork:(r,mental,choiceId)=>{
    if(choiceId==='fork_map'){ G.time+=35;G.raceEvent='Miras el mapa. Era la de la izquierda. +35 s.';
    } else if(Math.random()<0.6)G.raceEvent='Era por ahí.';
    else{G.time+=90;drain(r,'energy',6);G.raceEvent='No era. Vuelta atrás. +1 min 30 s, −6 energía.';}
  },
  // ── EXPRESS · 6 nuevos con temporizador ───────────────────────────
  xp_rival_wheel:(r,mental,choiceId)=>{
    if(choiceId==='shake_rival'){drain(r,'energy',10);G.time=Math.max(0,G.time-20);G.raceEvent='Dejas de oírle. Ganas 20 s. −10 energía.';}
    else{raceMental(2);G.raceEvent='Sigues a lo tuyo. Ya se cansará de mirarte la espalda. +2 Mental.';}
  },
  xp_climb_attack:(r,mental,choiceId)=>{
    if(choiceId==='respond_climb'){drain(r,'energy',8);G.time=Math.max(0,G.time-15);G.raceEvent='Os vais los dos. Ganas 15 s. −8 energía.';}
    else{G.raceEvent='Le ves llegar arriba y ponerse a andar.';}
  },
  xp_last_descent:(r,mental,choiceId)=>{
    if(choiceId==='full_descent'){const risk=r.legs<40;if(risk){drain(r,'legs',12);G.raceEvent='Al suelo, a la vista de la meta. −12 piernas.'}else{G.time=Math.max(0,G.time-45);G.raceEvent='Ni un freno. Ganas 45 s.';}}
    else{G.time+=20;G.raceEvent='Bajas frenando. +20 s.';}
  },
  xp_slippery:(r,mental,choiceId)=>{
    if(choiceId==='careful_slip'){G.time+=10;G.raceEvent='Pisas por la hierba. +10 s.';}
    else{const risk=r.legs<40;if(risk){drain(r,'legs',8);G.time+=8;G.raceEvent='El pie se va y lo salvas con la mano. +8 s, −8 piernas.';}else{G.raceEvent='Patinas un metro entero, de pie.';}}},
  xp_heat_cold:(r,mental,choiceId)=>{
    if(choiceId==='adjust_temp'){ G.time+=20;r.hydration=Math.min(100,r.hydration+8);G.raceEvent='Aflojas y bebes. +20 s, +8 hidratación.';
    } else { drain(r,'energy',6);G.raceEvent='Sigues como si nada. −6 energía.';
    }
  },
  xp_double_cramp:(r,mental,choiceId)=>{
    if(choiceId==='stretch_double'){G.time+=25;sumaPiernas(r,6);G.raceEvent='Contra un árbol, primero una y luego la otra. +25 s, +6 piernas.';}
    else{const risk=nivelCarga()>=2;if(risk){drain(r,'legs',20);if(Math.random()<Math.min(0.95,0.3*modeCfg().injuryRiskMult))lesionDeEvento('tendinitis');G.raceEvent='Se cierran los dos a la vez. −20 piernas'+(!G.injuryType?'':' y tendinitis')+'.';}else{G.raceEvent='Aguantan. No sabes cómo.';}}},
  // ── EXPRESS · 12 narrativos ───────────────────────────────────────
  xn_public_final:(r,mental,choiceId)=>{
    if(choiceId==='show_public'){raceMental(10);drain(r,'energy',5);G.raceEvent='Corres más de lo que tenías. +10 Mental, −5 energía.';}
    else{G.raceEvent='Les das las gracias con la mano y sigues.';}
  },
  xn_rival_position:(r,mental,choiceId)=>{
    if(choiceId==='chase_rival'){
      drain(r,'energy',10);
      if(Math.random()<0.55){G.time=Math.max(0,G.time-40);G.raceEvent='Le ves la espalda, luego el dorsal. Ganas 40 s. −10 energía.';}
      else G.raceEvent='No llegas. −10 energía.';
    } else G.raceEvent='Sigues a tu ritmo.';
  },
  xn_heat_wave:(r,mental,choiceId)=>{
    if(choiceId==='drink_more'){ G.time+=20;r.hydration=Math.min(100,r.hydration+10);G.raceEvent='Paras a la sombra y bebes. +20 s, +10 hidratación.';
    } else { drain(r,'hydration',8);G.raceEvent='Sigues al sol. −8 hidratación.';
    }
  },
  xn_breathing:(r,mental,choiceId)=>{
    if(choiceId==='pause_breath'){G.time+=20;raceStat('resistencia',3);G.raceEvent='Las manos en la cabeza, hasta que entra el aire. +20 s, +3 Resistencia hasta la meta.';}
    else{raceStat('resistencia',-5);G.raceEvent='Sigues, y el aire sigue sin llegar. −5 Resistencia hasta la meta.';}
  },
  xn_terrain_bump:(r,mental,choiceId)=>{
    if(choiceId==='check_bump'){G.time+=10;G.raceEvent='Lo giras a los dos lados. Está bien. +10 s.';}
    else{drain(r,'legs',5);G.raceEvent='Lo notas en cada apoyo. −5 piernas.';}
  },
  xn_fog:(r,mental,choiceId)=>{
    if(choiceId==='gps_fog'){G.time+=30;G.raceEvent='Vas despacio, con el GPS en la mano. +30 s.';}
    else{const ok=Math.random()<0.55;if(ok){G.raceEvent='Aparece una baliza donde pensabas.';}else{G.time+=40;drain(r,'energy',5);G.raceEvent='Hierba, hierba, y de pronto un vallado. Media vuelta. +40 s, −5 energía.';}}},
  xn_goat:(r,mental,choiceId)=>{
    if(choiceId==='go_around'){G.time+=10;G.raceEvent='Das la vuelta por la ladera. La cabra sigue masticando. +10 s.';}
    else{const ok=Math.random()<0.6;if(ok){G.time+=5;G.raceEvent='Se aparta sin mirarte. +5 s.'}else{raceMental(-3);G.time+=15;G.raceEvent='Baja la cabeza y da dos pasos hacia ti. +15 s, −3 Mental.';}}},
  xn_dog:(r,mental,choiceId)=>{
    if(choiceId==='enjoy_dog'){ raceMental(6);G.time+=20;addFollowers(150);G.raceEvent='Te acompaña hasta la valla. Alguien lo ha grabado. +20 s, +6 Mental, +150 seguidores.';
    } else { G.raceEvent='Se para, te mira y vuelve con las ovejas.';
    }
  },
  xn_sign_down:(r,mental,choiceId)=>{
    if(choiceId==='fix_sign'){ G.time+=20;fairPlayMental(3);G.fairPlayCount=(G.fairPlayCount||0)+1;G.raceEvent='La enderezas y la calzas con una piedra. +20 s, +3 Mental.';
    } else if(Math.random()<0.65)G.raceEvent='Era por donde pensabas.';
    else{G.time+=30;G.raceEvent='Te equivocas. +30 s para volver.';}
  },
  xn_retired_rival:(r,mental,choiceId)=>{
    if(choiceId==='help_retired'){ G.time+=30;fairPlayMental(4);addFollowers(200);G.fairPlayCount=(G.fairPlayCount||0)+1;G._helpingCount=(G._helpingCount||0)+1;G.raceEvent='Te agachas a su lado. Está bien, solo está vacío. +30 s, +4 Mental, +200 seguidores.';
    } else { G.raceEvent='Pasas y le das ánimos.';
    }
  },
  xn_endless_climb:(r,mental,choiceId)=>{
    if(choiceId==='manage_climb'){G.raceEvent='Paso corto hasta arriba. Llegas con ganas de bajar.';}
    else{drain(r,'energy',18);G.time=Math.max(0,G.time-30);G.raceEvent='Subes con las manos en los muslos, sin levantar la vista. Ganas 30 s. −18 energía.';}
  },
  xn_runner_fallen:(r,mental,choiceId)=>{
    if(choiceId==='help_fallen'){ G.time+=30;fairPlayMental(4);G.fairPlayCount=(G.fairPlayCount||0)+1;G._helpingCount=(G._helpingCount||0)+1;G.raceEvent='Le das la mano y tira de ti. +30 s, +4 Mental.';
    } else { G.time+=5;G.raceEvent='Dice que puede. Sigues. +5 s.';
    }
  },
  // ── 12 eventos de modo normal ─────────────────────────────────────
  slip_nf:(r,mental,choiceId)=>{
    if(choiceId==='ease_slip'){ G.time+=20;drain(r,'legs',1);G.raceEvent='Bajas un punto. El pie ya no se fía. +20 s, −1 piernas.';
    } else { drain(r,'legs',6);G.raceEvent='Sigues igual, y las piernas compensan cada paso. −6 piernas.';
    }
  },
  mid_trap:(r,mental,choiceId)=>{
    if(choiceId==='manage_trap'){ drain(r,'energy',5);G.raceEvent='Otra cumbre falsa. Aflojas y llegas bien a la buena. −5 energía.';
    } else { G.time=Math.max(0,G.time-60);drain(r,'energy',15);G.raceEvent='Empujas cumbre a cumbre. Ganas 1 min y llegas al llano sin aire. −15 energía.';
    }
  },
  heavy_legs:(r,mental,choiceId)=>{
    if(choiceId==='stretch_legs'){ G.time+=60;drain(r,'legs',3);G.raceEvent='Un minuto contra un árbol. Algo ceden. +1 min, −3 piernas.';
    } else if(choiceId==='shuffle_legs'){ drain(r,'legs',8);G.raceEvent='Pasos cortos, muchos. −8 piernas.';
    } else {
      G.time=Math.max(0,G.time-45);drain(r,'legs',15);
      if(nivelCarga()>=2&&Math.random()<Math.min(0.95,0.35*modeCfg().injuryRiskMult)){lesionDeEvento('tendinitis');G.raceEvent='Fuerzas y ganas 45 s. −15 piernas. Algo tira detrás de la rodilla: tendinitis.';}
      else G.raceEvent='Fuerzas y ganas 45 s. −15 piernas.';
    }
  },
  nickname_shout:(r,mental,choiceId)=>{
    if(choiceId==='fist_pump'){ G.time=Math.max(0,G.time-25);raceMental(4);drain(r,'energy',5);G.raceEvent='Levantas el puño y aprietas hasta la curva. Ganas 25 s. −5 energía, +4 Mental.';
    } else { raceMental(4);addFollowers(150);G.raceEvent='Sonríes y sigues. +4 Mental, +150 seguidores.';
    }
  },
  lent_pole:(r,mental,choiceId)=>{
    if(choiceId==='give_pole'){ G.time+=120;fairPlayMental(3);addFollowers(200);G.fairPlayCount=(G.fairPlayCount||0)+1;G._helpingCount=(G._helpingCount||0)+1;G.raceEvent='Le alcanzas y se lo das. Tarda en decir gracias porque no tiene aire. +2 min, +3 Mental, +200 seguidores.';
    } else if(choiceId==='point_pole'){ G.raceEvent='Se lo señalas y sigues. Ya vuelve él.';
    } else { G.time+=30;raceMental(1);addFollowers(60);G.raceEvent='Lo dejas en el avituallamiento, apoyado en la mesa. +30 s, +1 Mental, +60 seguidores.';
    }
  },
  dog_fan:(r,mental,choiceId)=>{
    if(choiceId==='enjoy_dog'){ raceMental(5);G.time+=25;addFollowers(180);G.raceEvent='Cuatrocientos metros más, los dos al trote. Luego se sienta y te mira marchar. +25 s, +5 Mental, +180 seguidores.';
    } else { G.raceEvent='Entiende el gesto y da media vuelta.';
    }
  },
  bad_fall:(r,mental,choiceId)=>{
    if(choiceId==='check_fall'){
      G.time+=120;drain(r,'legs',8);
      G.raceEvent='Te lavas la rodilla con lo que queda en el bidón. Nada roto. +2 min, −8 piernas.';
    } else {
      drain(r,'legs',14);drain(r,'energy',8);
      if(Math.random()<Math.min(0.95,0.25*modeCfg().injuryRiskMult)){lesionDeEvento('tendinitis');G.raceEvent='Te levantas y corres. −14 piernas, −8 energía. La rodilla ya no dobla igual: tendinitis.';}
      else{G.raceEvent='Te levantas y corres. Dos kilómetros después empieza a doler. −14 piernas, −8 energía.';}
    }
  },
  // ── 12 eventos nuevos de modo normal ──────────────────────────────
  endless_climb:(r,mental,choiceId)=>{
    if(choiceId==='manage_climb'){
      drain(r,'energy',8);G.raceEvent='Andas deprisa. El collado estaba detrás de la siguiente curva. −8 energía.';
    } else {
      G.time=Math.max(0,G.time-120);drain(r,'energy',20);G.raceEvent='Llegas arriba sin aire y sin nadie delante. Ganas 2 min. −20 energía.';
    }
  },
  stone_legs:(r,mental,choiceId)=>{
    if(choiceId==='walk_descents'){ G.time+=90;drain(r,'legs',2);G.raceEvent='Andas las bajadas. +1 min 30 s, −2 piernas.';
    } else if(choiceId==='run_descents'){ G.time=Math.max(0,G.time-75);drain(r,'legs',13);G.raceEvent='Bajas corriendo, clavando los bastones. Ganas 1 min 15 s. −13 piernas.';
    } else { G.time+=30;drain(r,'legs',6);G.raceEvent='Más vueltas y menos golpe. +30 s, −6 piernas.';
    }
  },
  empty_aid:(r,mental,choiceId)=>{
    if(choiceId==='ration'){ G.time+=60;drain(r,'hydration',4);G.raceEvent='Bajas el ritmo y guardas saliva. +1 min, −4 hidratación.';
    } else if(choiceId==='stream'){
      r.hydration=Math.min(100,r.hydration+10);
      if(Math.random()<0.4){drain(r,'energy',12);G.raceEvent='Baja fresca. A los 500 m, el estómago protesta. +10 hidratación, −12 energía.';}
      else G.raceEvent='El arroyo baja frío y limpio. +10 hidratación.';
    } else { drain(r,'hydration',10);G.raceEvent='Sigues con la boca seca. −10 hidratación.';
    }
  },
  bad_gel:(r,mental,choiceId)=>{
    if(gelesQuedan()>0)G.gelsUsed=(G.gelsUsed||0)+1;   // se tome o se tire, ese gel ya no está
    if(choiceId==='eat_gel'){
      if(Math.random()<0.33){drain(r,'energy',9);G.raceEvent='Vuelve por donde ha entrado. −9 energía.';}
      else{sumaEnergia(r,9);G.raceEvent='Sabe fatal, pero entra. +9 energía.';}
    } else {r.hydration=Math.min(100,r.hydration+4);G.raceEvent='Lo tiras en el siguiente cubo y bebes hasta quitarte el sabor. +4 hidratación.';}
  },
  trail_blocked:(r,mental,choiceId)=>{
    if(choiceId==='wait_herd'){ G.time+=90;sumaPiernas(r,5);G.raceEvent='El camino se despeja solo. Estiras contra una piedra. +1 min 30 s, +5 piernas.';
    } else if(choiceId==='detour_herd'){ G.time+=20;drain(r,'legs',7);G.raceEvent='Rodeas por la ladera, a media altura y con los tobillos torcidos. +20 s, −7 piernas.';
    } else { raceMental(1);addFollowers(80);if(Math.random()<0.25){G.time+=120;G.raceEvent='Espantada, senda abajo y delante de ti. +2 min, +1 Mental, +80 seguidores: hay vídeo.';}else{G.time+=40;G.raceEvent='Queda el hueco justo, y pasas de lado. +40 s, +1 Mental, +80 seguidores.';}
    }
  },
  confusing_fork:(r,mental,choiceId)=>{
    if(choiceId==='gps_fork'){ G.time+=30;G.raceEvent='GPS. Era la de la derecha. +30 s.';
    } else if(choiceId==='gut_fork'){
      if(Math.random()*100<mental)G.raceEvent='Ni lo piensas. Era por ahí.';
      else{G.time+=150;drain(r,'energy',5);G.raceEvent='A los diez minutos, un muro. Vuelta atrás. +2 min 30 s, −5 energía.';}
    } else { G.time+=60;sumaEnergia(r,6);G.raceEvent='Comes algo mientras llegan. Entre todos sale. +1 min, +6 energía.';
    }
  },
  rival_pass:(r,mental,choiceId)=>{
    if(choiceId==='give_way'){ G.time+=20;fairPlayMental(2);G.fairPlayCount=(G.fairPlayCount||0)+1;G.raceEvent='Te apartas. Levanta la mano al pasar. +20 s, +2 Mental.';
    } else if(choiceId==='hold_pace'){
      if(Math.random()<0.55)G.raceEvent='Aguantas y no puede pasar. En lo ancho se abre y se queda.';
      else{drain(r,'energy',5);G.time+=10;G.raceEvent='Aguantas hasta que pasa igual. +10 s, −5 energía.';}
    } else {
      drain(r,'energy',8);
      if(Math.random()<0.5){G.time=Math.max(0,G.time-45);G.raceEvent='Te lleva a rueda todo el tramo. Ganas 45 s. −8 energía.';}
      else G.raceEvent='Te sueltas a los trescientos metros. −8 energía.';
    }
  },
  temp_change:(r,mental,choiceId)=>{
    if(choiceId==='put_jacket'){
      G.time+=90;r.hydration=Math.min(100,r.hydration+4);
      G.raceEvent='Te lo pones de espaldas al viento. +1 min 30 s, +4 hidratación.';
    } else {
      drain(r,'hydration',5);drain(r,'legs',4);
      G.raceEvent='Aprietas hasta que sudas. −5 hidratación, −4 piernas.';
    }
  },
  crowd_cameras:(r,mental,choiceId)=>{
    if(choiceId==='wave_crowd'){ G.time+=15;raceMental(3);addFollowers(100);G.raceEvent='Chocas manos a los dos lados. +15 s, +3 Mental, +100 seguidores.';
    } else if(choiceId==='show_off'){ G.time=Math.max(0,G.time-50);drain(r,'energy',6);addFollowers(250);G.raceEvent='Aprietas mientras hay cámara. Ganas 50 s. −6 energía, +250 seguidores.';
    } else { sumaEnergia(r,3);G.raceEvent='Miras al suelo y respiras. +3 energía.';
    }
  },
  bottleneck:(r,mental,choiceId)=>{
    if(choiceId==='wait_jam'){ G.time+=90;sumaPiernas(r,6);G.raceEvent='Esperas de pie, con las manos en las rodillas. +1 min 30 s, +6 piernas.';
    } else if(choiceId==='alt_line'){
      if(Math.random()<0.6){drain(r,'legs',5);G.time=Math.max(0,G.time-10);G.raceEvent='La roca aguanta. Ganas 10 s. −5 piernas.';}
      else{drain(r,'legs',8);G.time+=45;G.raceEvent='La roca está húmeda. +45 s, −8 piernas.';}
    } else if(Math.random()<0.55){ G.time+=30;G.raceEvent='Pides paso y alguno se aparta. +30 s.';
    } else { G.time+=90;G.raceEvent='Nadie cede. Esperas a que el sendero se ensanche. +1 min 30 s.';
    }
  },
  hunger_crisis:(r,mental,choiceId)=>{
    if(choiceId==='use_gel_now'){
      const e=energiaGel();
      if(gelesQuedan()>0){G.gelsUsed=(G.gelsUsed||0)+1;sumaEnergia(r,e);}
      G.raceEvent=`El gel hace efecto en dos minutos. +${e} energía.`;
    } else if(choiceId==='slow_hunger'){ G.time+=75;sumaEnergia(r,10);G.raceEvent='Andas hasta que el camino deja de moverse. +1 min 15 s, +10 energía.';
    } else { sumaEnergia(r,5);drain(r,'hydration',6);G.raceEvent='Masticas media barrita con la boca seca. +5 energía, −6 hidratación.';
    }
  },
  frozen_hands:(r,mental,choiceId)=>{
    if(choiceId==='warm_hands'){ G.time+=75;sumaPiernas(r,4);G.raceEvent='Las metes debajo de la camiseta hasta que duelen. Eso es que vuelven. +1 min 15 s, +4 piernas.';
    } else if(choiceId==='no_poles'){ raceStat('velocidad',3);raceStat('subida',-4);   // RC-137 (v120)
      G.raceEvent='Guardas los bastones. En llano corres con más soltura; cuesta arriba los echas de menos. +3 Velocidad, −4 Subida.';
    } else { drain(r,'legs',5);G.raceEvent='Aguantas. Los bastones resbalan y lo pagan las piernas. −5 piernas.';
    }
  },
  ankle_mud:(r,mental,choiceId)=>{
    if(choiceId==='rock_line'){
      G.time+=30;G.raceEvent='Vas saltando de piedra en piedra. +30 s.';
    } else {
      drain(r,'legs',10);G.raceEvent='Cruzas por el medio. Llegas abajo con dos kilos de barro. −10 piernas.';
    }
  },
  false_flat:(r,mental,choiceId)=>{
    if(choiceId==='read_terrain'){ drain(r,'energy',6);G.raceEvent='Miras el reloj: cuatro por ciento. Bajas un punto. −6 energía.';
    } else { G.time=Math.max(0,G.time-45);drain(r,'energy',14);G.raceEvent='Sigues a ritmo de llano, cuesta arriba. Ganas 45 s. −14 energía.';
    }
  },
};
window.resolveMidRaceEvent=(evId,choiceId)=>{
  const r=G.runner;
  // T01 (v81): 'mental' se declaraba solo dentro del bloque else de la rama
  // 'lost', pero la rama 'gut_fork' (confusing_fork) también lo lee ~200 líneas
  // más abajo. Fuera de ámbito → ReferenceError que abortaba la función antes
  // de limpiar G.midRaceEvent y volver a 'segment': partida congelada.
  const mental=getEffStat('mental');
  // Si el temporizador de Exprés seguía corriendo, el jugador respondió a tiempo
  if(_xpReloj){G._xpTimerAnsweredCareer=(G._xpTimerAnsweredCareer||0)+1;G.xpRespuestas={...G.xpRespuestas,bien:(G.xpRespuestas?.bien||0)+1};}
  clearExpressTimer();
  const resolutor=MID_RACE_RESOLVERS[evId];
  if(resolutor) resolutor(r,mental,choiceId);
  else {
    // T36 (v88): evId sin rama. Antes se limpiaba el evento en silencio y el
    // jugador perdía la elección sin enterarse. Ahora se avisa en consola y se
    // narra que no hubo consecuencias, en vez de tragarse la decisión.
    console.warn('resolveMidRaceEvent: evento sin rama →',evId,choiceId);
    G.raceEvent='Sigues.';
  }
  // T13 (v82): aquí había un segundo bloque `else if(evId==='lost')` inalcanzable
  // por partida doble — la cadena if/else if ya resolvía 'lost' mucho antes, y
  // además manejaba choiceId==='wait_gps', un id que no existe entre las opciones
  // del evento (son 'gps' y 'find_trail'). Eliminado.
  G.midRaceEvent=null;
  G.screen='segment';
  render();
};

window.toggleNutTooltip=()=>pliega('nut-tooltip');

// H10 (v95): una lesión que deja seguir corriendo se aplica en el tramo en que
// ocurre, así que abandonar después ya no la evita. Las dos pantallas de abandono
// prometían «llegas mejor a la siguiente» y la carrera siguiente salía como baja
// por lesión, sin que nada lo explicase.
// Por los tramos hechos, que no miden lo mismo: contando tramos, en Tres Ríos ponía el km 39 yendo por el 33
function kmHechos(){return Math.round(curSegs().slice(0,G.seg).reduce((a,s)=>a+s.km,0));}
function injuryThisRace(){
  const race=G.selectedRaces[G.currentRaceIdx];
  const last=(G.injuryHistory||[]).slice(-1)[0];
  if(!race||!last||!G.injuryType||last.year!==G.year||last.race!==race.name)return null;
  return last;
}
window.doAbandon=()=>{
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race){G.screen='seasonBalance';render();return;}
  const kmDone=kmHechos();
  const sponsorPenalty=Object.values(G.sponsors).filter(Boolean).some(sp=>sp.objKey==='finish2'||sp.objKey==='finish3'||sp.objKey==='finish4');
  const inj=injuryThisRace();   // H10 (v95)
  const el=$main();
  // Show confirm screen
  el.innerHTML=`
    ${topBar()}${progBar()}
    <h2 style="margin-top:12px">¿Abandonar la carrera?</h2>
    <p class="sub">${race.name} · km ${kmDone} de ${race.km}</p>
    ${inj?`<div class="warn">Ya te has lesionado en esta carrera (${esc(inj.label)}${inj.km?`, km ${inj.km}`:''}). Abandonar no la evita. ${bajaTexto()}</div>`:''}
    <div class="note">
      <div style="font-weight:600;margin-bottom:6px">Si abandonas ahora</div>
      <div style="font-size:13px;line-height:1.8">
        · La carga baja ${ABANDONO.carga}, y no te llevas la de la carrera
      </div>
    </div>
    <div class="danger">
      <div style="font-weight:600;margin-bottom:6px">Lo que cuesta</div>
      <div style="font-size:13px;line-height:1.8">
        · Sin premio ni puntos de ranking<br>
        ${sponsorPenalty?'· Tu patrocinador cuenta las carreras que terminas<br>':''}
        · Con este, ${abandonoTexto(abandonosRecientes()+1)}<br>
        ${G.club&&G.club.id!=='none'?`· −${ABANDONO.club} de reputación en tu club<br>`:''}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px">
      <button class="main" style="margin-top:0;border-color:var(--neg);color:var(--neg)" onclick="doAbandonConfirmed()">Sí, abandonar</button>
      <button class="main" style="margin-top:0" onclick="render()">Seguir corriendo →</button>
    </div>`;
};

const ABANDONO={carga:8,club:10};
window.doAbandonConfirmed=()=>{
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race){G.screen='seasonBalance';render();return;}
  const inj=injuryThisRace();   // H10 (v95)
  // Revertir modificaciones temporales de carrera (warmup + mental momentum)
  endRaceCleanup();
  // Recover some energy from not finishing
  G.runner.energy=Math.min(60,G.runner.energy+20);
  G.runner.legs=Math.min(60,G.runner.legs+15);
  // Track abandonment
  G.raceAbandonedCount=(G.raceAbandonedCount||0)+1;
  if(!G._abandonsByYear)G._abandonsByYear={};G._abandonsByYear[G.year]=(G._abandonsByYear[G.year]||0)+1;
  if(!G.careerRaceHistory)G.careerRaceHistory={};
    raceHistoryFor(race.id).abandoned++;
  recordDNF(race,'abandono');   // v96: el abandono no dejaba fila en ningún historial
  const conClub=G.club&&G.club.id!=='none';
  if(conClub)changeClubRep(-ABANDONO.club);
  // Small body load reduction (stopped early)
  G.bodyLoad=Math.max(0,G.bodyLoad-ABANDONO.carga);
  // RC-78 (v114): el abandono era un cartel escrito encima de la carrera. Con tocar una pestaña
  // seguías corriendo, y la carrera salía dos veces: «No terminó» y tu puesto, con premio. Ahora es
  // la pantalla de resultado, como el abandono forzado, y se guarda.
  G._raceResult={kind:'retirada',raceName:race.name,km:kmHechos(),
    marcas:abandonoTexto(abandonosRecientes()),club:conClub?ABANDONO.club:0,carga:ABANDONO.carga,
    inj:inj?{label:inj.label}:null,baja:inj?bajaTexto():''};
  G.screen='raceResult';G.activeTab='game';
  autoSave();render();
};

window.useDropbag=id=>{
  const d=DROPBAG_OPTIONS.find(x=>x.id===id);if(!d)return;
  if(!G.dropbagUsed)G.dropbagUsed=[];
  if(G.dropbagUsed.includes(id))return; // T37 (v88): doble clic aplicaba el efecto dos veces
  G.dropbagUsed.push(id);
  const r=G.runner;
  if(d.effect==='energy'||d.effect==='energy_slow'){
    sumaEnergia(r,d.value);
    if(d.effect==='energy_slow'){sumaPiernas(r,piernasDeComer());G.time+=60;}
  }
  if(d.effect==='hydration')r.hydration=Math.min(100,r.hydration+d.value);
  if(d.effect==='legs')sumaPiernas(r,d.value);
  if(d.effect==='weather'&&G.stormActive)G.stormProtected=true;   // RC-29 (v120): si llega después, llevasAbrigo()
  render();
};
window.toggleAid=id=>{
  // T38 (v88): sin esto entraba cualquier id en G.aidSelected y se persistía
  if(!AID_OPTIONS.some(a=>a.id===id))return;
  if(!Array.isArray(G.aidSelected))G.aidSelected=[];
  const idx=G.aidSelected.indexOf(id);
  if(idx>=0){G.aidSelected.splice(idx,1);}
  else if(G.aidSelected.length<2){G.aidSelected.push(id);}
  render();
};
window.confirmAid=()=>{
  const nb=G.sponsors.nutricion?1.2:1.0;
  const ef=aidEff();
  const r=G.runner;
  (G.aidSelected||[]).forEach(id=>{
    const o=AID_OPTIONS.find(a=>a.id===id);if(!o)return;
    if(id==='agua')   r.hydration=Math.min(100,r.hydration+30);
    if(id==='gel')    {sumaEnergia(r,Math.round(20*nb*ef));G.time+=15;}
    if(id==='solido') {sumaEnergia(r,Math.round(35*nb*ef));sumaPiernas(r,piernasDeComer());G.time+=45;}
    if(id==='descanso'){sumaEnergia(r,Math.round(15*ef));r.hydration=Math.min(100,r.hydration+15);G.time+=90;}
  });
  G.rivals.forEach(rv=>rv.time+=Math.round(15+Math.random()*20));
  G.aidSelected=[];
  G.screen='segment';G.raceEvent='';
  // v139: al salir de un puesto también pasan cosas, y solo las de un puesto
  const mre=loDeEstaManana()||checkMidRaceEvents(true);
  if(mre){G.midRaceEvent=mre;G.screen='midRaceEvent';}
  render();
};

// ── CONSECUENCIAS ZONA ROJA ───────────────
function resolveRedZoneConsequence(zeroCount, redZoneMax, stormActive){
  // zeroCount = número de stats que llegaron a 0
  // redZoneMax = máx tramos consecutivos con alguna stat <10
  // Devuelve objeto de consecuencia o null
  const roll=Math.random();
  // RC-88 (v120): lo que dice es lo que pasa, también en Exprés, que no tiene bloques: allí se paga en el entreno
  // (entrenoExpres) y la baja es de una carrera como mucho.
  const xp=G.gameMode==='expres',bajaDe=n=>xp||n===1?'una carrera de baja':n+' carreras de baja';
  if(zeroCount>=3||(zeroCount>=2&&stormActive&&redZoneMax>=3)){
    // EXTREMA
    const opts=[
      {id:'hospitalizacion', label:'Hospitalización',
       desc:`Te despiertas con un gotero. Una semana dentro. Pierdes €150 y son ${bajaDe(2)}.`,
       color:'var(--neg)',
       apply:(G)=>{applyYearBalance(-150);G.injuryRacesLeft=(G.injuryRacesLeft||0)+2;G.postRaceRestWeeks=(G.postRaceRestWeeks||0)+3;addFollowers(1200);},fameBonus:1200},
      {id:'colapso_muscular', label:'Colapso muscular',
       desc:`Orina oscura y las piernas como piedras. Son ${bajaDe(2)} y −8 de Resistencia, que irá volviendo poco a poco.`,
       color:'var(--neg)',
       apply:(G)=>{quitaConSecuela({resistencia:-8});G.injuryRacesLeft=(G.injuryRacesLeft||0)+2;G.postRaceRestWeeks=(G.postRaceRestWeeks||0)+2;addFollowers(900);},fameBonus:900},
    ];
    return opts[Math.floor(roll*opts.length)];
  } else if(zeroCount>=2||(zeroCount>=1&&redZoneMax>=4)||(stormActive&&redZoneMax>=3)){
    // SEVERA
    const opts=[
      {id:'gripe', label:'Gripe',
       desc:`A los dos días, fiebre. Unas semanas en casa: ${bajaDe(1)}${xp?' y el próximo entreno, a la mitad':' y los bloques de este año rinden algo menos'}.`,
       color:'var(--avi)',
       apply:(G)=>{G.injuryRacesLeft=(G.injuryRacesLeft||0)+1;G.postRaceRestWeeks=(G.postRaceRestWeeks||0)+2;addFollowers(500);},fameBonus:500},
      {id:'sobrecarga', label:'Sobrecarga',
       desc:xp?'Las piernas no se sueltan. Hasta fin de temporada, el entrenamiento intenso te da la mitad.':'Las piernas no se sueltan. Este año entrenas un 20 % menos en todo lo que sea de piernas.',
       color:'var(--avi)',
       apply:(G)=>{G.seasonLegsPenalty=(G.seasonLegsPenalty||0)+0.20;addFollowers(350);},fameBonus:350},
      {id:'deshidratacion', label:'Deshidratación severa',
       desc:'Si corres otra este año, la empiezas al 60 % de hidratación.',
       color:'var(--avi)',
       apply:(G)=>{G.nextRaceHydrationStart=60;addFollowers(250);},fameBonus:250},
    ];
    return opts[Math.floor(roll*opts.length)];
  } else if(redZoneMax>=2||(zeroCount>=1)){
    // LEVE
    const opts=[
      {id:'fatiga_residual', label:'Cansancio de fondo',
       desc:'Duermes diez horas y te levantas igual. Si corres otra este año, la empiezas al 65 % de energía y piernas.',
       color:'var(--ink3)',
       apply:(G)=>{G.nextRaceEnergyStart=65;G.nextRaceLegsStart=65;addFollowers(120);},fameBonus:120},
      {id:'descanso_forzado', label:'Semana de descanso obligatorio',
       desc:xp?'El médico te manda parar una semana. El próximo entrenamiento intenso te da la mitad.':'El médico te manda parar una semana. Los bloques de este año rinden un 5 % menos.',
       color:'var(--ink3)',
       apply:(G)=>{G.postRaceRestWeeks=(G.postRaceRestWeeks||0)+1;addFollowers(80);},fameBonus:80},
    ];
    return opts[Math.floor(roll*opts.length)];
  }
  return null;
}

// Paso 6 de la dirección visual (2026-10-30): tipo Momento, referencia «Resultado» (§ 5 y
// § 7): franja según el puesto (podio en teja, fuera del podio gris oscuro, no terminó gris
// claro), la cifra en grande y «lo que te llevas». Se pinta desde G._raceResult. Sin hex.
function renderRaceResult(){
  const el=$main();
  const R=G._raceResult;
  if(!R){el.innerHTML='<div class="pz"><div class="pz-titulo">Resultado</div><p class="pz-sub">Sin datos disponibles</p><button class="pz-btn" onclick="afterRace()">Continuar →</button></div>';return;}
  const capStat=statTxt;
  if(R.kind==='retirada'){
    el.innerHTML=`<div class="pz">
      <div class="pz-franja dnf"><div class="pz-franja-sub" style="margin:0 0 4px">${esc(R.raceName||'')}</div><div class="pz-franja-num" style="font-size:44px">No terminó</div>
        <div class="pz-franja-sub">Abandono en el km ${R.km}</div></div>
      <p class="pz-sub">Le das el dorsal a un voluntario. Te trae una manta.</p>
      <div class="pz-tarjeta pz-estado">
        <div class="pz-linea"><span class="pz-diag menos">Sin premio ni puntos de ranking.</span></div>
        <div class="pz-linea"><span class="pz-diag mas">La carga baja ${R.carga||ABANDONO.carga}: llegas mejor a la siguiente.</span></div>
        ${R.marcas?`<div class="pz-linea"><span class="pz-diag menos">${R.marcas}.</span></div>`:''}
        ${R.club?`<div class="pz-linea"><span class="pz-diag menos">−${R.club} de reputación en tu club.</span></div>`:''}
        ${R.inj?`<div class="pz-linea"><span class="pz-diag menos">Te vas a casa con ${esc(R.inj.label).toLowerCase()}. ${R.baja||''}</span></div>`:''}
      </div>
      <button class="pz-btn" onclick="afterRace()">Continuar →</button>
    </div>`;
    return;
  }
  if(R.kind==='abandono'||R.kind==='baja'){
    el.innerHTML=`<div class="pz">
      <div class="pz-franja dnf"><div class="pz-franja-sub" style="margin:0 0 4px">${esc(R.raceName||'')}</div><div class="pz-franja-num" style="font-size:44px">No terminó</div>
        <div class="pz-franja-sub">${R.kind==='abandono'?`Lesión en el km ${R.km}`:R.sinLesion?'No sales':'De baja: no sales'}</div></div>
      <div class="pz-tarjeta"><div class="injury-type">${R.inj.label||'Lesión'}</div>
        <div class="pz-efectos" style="margin:4px 0">${R.kind==='abandono'?(R.inj.desc||''):'Esta la ves desde el arcén.'}</div>
        ${R.kind==='abandono'?`<div class="pz-diag menos">Con esto no se sigue.</div>`:''}
        ${R.kind==='baja'&&R.fisio?`<div class="pz-diag mas">Con el fisio vas más deprisa.</div>`:''}
        ${R.kind==='baja'?(R.remaining>0?`<div class="pz-diag menos">Aún te quedan ${R.remaining} carrera${R.remaining>1?'s':''} de baja.</div>`:`<div class="pz-diag mas">A la siguiente ya puedes ir${R.sinLesion?', con chubasquero':', con molestias'}.</div>`):''}
      </div>
      <div class="pz-label" style="margin:6px 0">Lo que pierdes</div>
      <div class="pz-tarjeta pz-estado">
        ${R.kind==='abandono'?`<div class="pz-linea"><span class="pz-diag ojo">Sin premio ni puntos de ranking. ${R.baja||''}</span></div>${R.marcas?`<div class="pz-linea"><span class="pz-diag menos">${R.marcas}.</span></div>`:''}`
          :`<div class="pz-linea"><span class="pz-diag ojo">${R.cost>0?`La inscripción (<span class="pz-num">${fmtEur(R.cost)}</span>) y el`:'El'} posible premio de hasta <span class="pz-num">${fmtEur(R.prize||0)}</span>.</span></div>`}
      </div>
      ${R.kind==='abandono'?raceStats():''}
      <button class="pz-btn" onclick="${R.kind==='baja'?'skipInjuredRace()':'afterRace()'}">Continuar →</button>
    </div>`;
    return;
  }
  const podio=R.pos<=3;
  const titulo=['Victoria','Segundo puesto','Tercer puesto'][R.pos-1]||'';
  const inj=R.injury&&R.injury.type?INJURY_TYPES[R.injury.type]:null;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja ${podio?'podio':'fuera'}">
      <svg class="pz-franja-fondo" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 60 L0 40 L40 30 L80 38 L130 14 L170 30 L220 20 L260 34 L300 26 L300 60Z" style="fill:var(--card)"/></svg>
      <div class="pz-franja-sub" style="position:relative;margin:0 0 4px">${esc(R.raceName||'')}${titulo?' · '+titulo:''}</div>
      <div class="pz-franja-num" style="position:relative;font-size:72px">${R.pos}.º</div>
      <div class="pz-franja-sub" style="position:relative">de ${R.total}${R.firstWin?' · primera victoria':''} · ${fmt(R.time)}</div>
    </div>
    ${R.consequence?`<div class="pz-tarjeta"><div class="pz-diag menos" style="font-size:16px"><b>${R.consequence.label}</b></div>
      <div class="pz-efectos">${R.consequence.desc}</div>
      ${R.consequence.fameBonus?`<div class="pz-efectos" style="margin-top:6px"><span class="pz-mas">+${R.consequence.fameBonus}</span> seguidores: te escribe gente que no conoces</div>`:''}</div>`:''}
    ${R.vacio?`<div class="pz-diag menos" style="margin-bottom:10px">Has llegado a cero: ${G.gameMode==='expres'?'el próximo entrenamiento intenso te da la mitad':'el bloque de entreno que tienes a medias rinde la mitad'}.</div>`:''}
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${R.top.map((x,i)=>`<div class="pz-fila" style="${x.me?'font-weight:600':''}"><span class="pz-num" style="width:26px">${i+1}.º</span><span class="pz-fila-txt">${x.flag?`<span title="${esc(x.country||'')}">${x.flag}</span> `:''}${esc(x.name)}${x.me?' ◀':''}</span><span class="pz-fila-dato">${fmt(x.time)}</span></div>`).join('')}
      ${R.pos>5?`<div class="pz-fila" style="font-weight:600"><span class="pz-num" style="width:26px">${R.pos}.º</span><span class="pz-fila-txt">${esc(G.runner.name||'Tú')} ◀</span><span class="pz-fila-dato">${fmt(R.time)}</span></div>`:''}
    </div>
    ${inj?`<div class="pz-tarjeta"><div class="injury-type">${inj.label||'Lesión'}</div><div class="pz-efectos">${inj.desc||''}</div>
      ${R.injury.baja?`<div class="pz-diag ${inj.canRace?'ojo':'menos'}" style="margin-top:4px">${R.injury.baja}</div>`:''}</div>`
      :R.injury&&R.injury.leve?`<div class="pz-diag ojo" style="margin-bottom:10px">Bajas las escaleras de lado. Nada grave.</div>`:''}
    <div class="pz-label" style="margin:6px 0">Lo que te llevas</div>
    <div class="pz-tarjeta" style="display:flex;flex-wrap:wrap;gap:6px">
      ${R.prize>0?`<span class="pz-chip mas">+${fmtEur(R.prize)}</span>`:`<span class="pz-chip" style="background:var(--soft)">Sin premio</span>`}
      ${R.statGains.map(({k,v})=>`<span class="pz-chip mas">${capStat(k)} +${v}</span>`).join('')}
      <span class="pz-chip" style="background:var(--soft)">${R.pos}.º de ${R.total}</span>
      ${R.cat?`<span class="pz-chip" style="background:var(--soft)">${R.cat.label} ${R.cat.pos}.º de ${R.cat.total}</span>`:''}
      <span class="pz-chip" style="background:var(--soft)">Ranking ${R.ranking}.º${(d=>d>0?` · subes ${d}`:d<0?` · bajas ${-d}`:'')(R.rankingAntes?R.rankingAntes-R.ranking:0)}${R.rankingTope?` · con carreras de nivel ${(TIER_LABEL_RACE[R.rankingTope]||R.rankingTope).toLowerCase()} no subes más`:''}</span>
    </div>
    ${raceStats()}
    <button class="pz-btn" style="margin-top:6px" onclick="postRaceContinue()">Continuar →</button>
  </div>`;
}

// ── Calcula posición, premios y stats ganados ──────────
function calcRaceResult(race){
  if(!race)return null; // T40 (v88): índice fuera de rango → TypeError
  // RC-81 (v120): el puesto es el de la última pantalla. La especialidad se restaba aquí, sin decirlo, y a los
  // rivales de la tuya en todas las carreras; ahora va tramo a tramo (multEspecialidad).
  const playerAge=G.runner.age||25;
  const playerCat=getAgeCategory(playerAge);
  const all=[{name:G.runner.name||'Tú',time:G.time,me:true,flag:'',country:'',age:playerAge},
             ...G.rivals.map(rv=>({name:rv.name,time:rv.time,me:false,flag:rv.flag||'',country:rv.country||'',age:rv.age||30}))].sort((a,b)=>a.time-b.time);
  const pos=all.findIndex(x=>x.me)+1;
  const total=all.length;
  const catAll=all.filter(x=>getAgeCategory(x.age).id===playerCat.id);
  const catPos=catAll.findIndex(x=>x.me)+1;
  const catTotal=catAll.length;
  const prize=Math.round(race.prize*(PRIZE_TABLE[pos-1]||0)*(modeCfg().sponsorMult||1));
  // Stat bonuses
  const climbSegs=race.segs.filter(s=>s.type==='climb').length;
  const descentSegs=race.segs.filter(s=>s.type==='descent').length;
  const flatSegs=race.segs.filter(s=>s.type==='flat').length;
  const dom=climbSegs>=descentSegs&&climbSegs>=flatSegs?'subida':descentSegs>=flatSegs?'bajada':race.km>=40?'resistencia':'velocidad';
  const statGains=[];
  if(pos===1)statGains.push({k:dom,v:3});
  else if(pos===2)statGains.push({k:dom,v:2});
  else if(pos===3)statGains.push({k:dom,v:1});
  if(pos<=10)statGains.push({k:'mental',v:1});
  return {pos,total,all,prize,statGains,playerCat,catPos,catTotal};
}

// ── Revierte modificaciones temporales de carrera (warmup + mental momentum) ──
// Llamado desde applyPostRaceTracking (carrera terminada) y desde doAbandonConfirmed (abandono).
// Usa deltas guardados en initRace para revertir exactamente lo que se aplicó (evita drift por clamping).
function endRaceCleanup(){
  // T15 (v89): antes esto deshacía a mano las sumas metidas en runner.stats y
  // dependía de que _warmupApplied/_mentalMomentumApplied sobrevivieran — no lo
  // hacían a una recarga, y ahí es donde el bonus se volvía permanente. Ahora
  // basta con vaciar los modificadores: el stat base nunca se tocó.
  G.raceModifiers=sinModificadores();
  G.rivalIncidents=[];G.rivalRadio=null;   // T32
}

// ── Aplica tracking, nemesis, km, PBs, lesiones, circuitos ──
function applyPostRaceTracking(race,res){
  const {pos,all,prize,statGains,playerCat,catPos,catTotal}=res;
  statGains.forEach(({k,v})=>{G.runner.stats[k]=Math.min(100,G.runner.stats[k]+v);});
  G.lastRaceGains=statGains;

  // CR-40: cuenta stats que tocaron 0 en cualquier tramo, no solo al final (pueden recuperarse antes de meta)
  const zeroCount=Object.values(G.redZoneZeroHits||{}).filter(Boolean).length;
  const zeroedOut=zeroCount>=1;
  if(zeroedOut)G.zeroedOutThisRace=true;
  const consequence=resolveRedZoneConsequence(zeroCount,G.redZoneMax||0,G.stormActive||false);
  if(consequence){G.postRaceConsequence=consequence;consequence.apply(G);}
  G.redZoneStreak=0;G.redZoneMax=0;G.redZoneZeroHits={energy:false,hydration:false,legs:false};

  // Revertir modificaciones temporales de carrera (warmup + mental momentum)
  endRaceCleanup();

  // Rankings
  const antes=G.ranking;
  G.ranking=rankingTras(G.ranking,race.tier,pos,G.gameMode==='expres'?RANKING.entradaExpres:RANKING.entrada,1);
  res.rankingAntes=antes===999?null:antes;
  res.rankingTope=G.ranking===antes&&pos<=5&&antes<=(RANKING.suelo[race.tier]||1)&&race.tier!=='elite'?race.tier:null;   // buen puesto, pero esta carrera ya no da más
  G.specRanking=rankingTras(G.specRanking,race.tier,pos,RANKING.entradaEsp,RANKING.especialidad);

  const enCarrera=injuryThisRace();   // RC-135: la de esta carrera, no la que ya traías
  const fila={id:race.id,name:race.name,time:G.time,pos,dnf:false,dnfReason:null,prize,all,statGains, // T104 (v88): id · T45 (v89): dnf explícito
    catPos,catTotal,catName:playerCat.label,
    injuryType:null,injuryLabel:null,kmAtInjury:null,   // se rellenan abajo, ya con la lesión de después
    zeroedOut,
  };
  G.raceResults.push(fila);animoTrasCarrera(fila);
  // Clasificación Harrigorri por tiempo. RC-16 (v120): comparaba los segundos con 260 minutos
  if(race.id==='mayo'&&G.time<=HARRIGORRI_CORTE){
    G.zegamaQualNext=true;
    showToast('Has bajado el corte de Harrigorri: tienes plaza para el año que viene');
  }
  const grave=(G.injuryHistory||[]).some(i=>(i.type==='fractura'||i.type==='rotura')&&!(i.race===race.name&&i.year===G.year));
  G.careerHistory.push({name:race.name,year:G.year,edad:G.runner.age||25,time:G.time,pos,dnf:false,prize,catPos,catTotal,catName:playerCat.label,ranking:G.ranking,...(grave?{vuelve:true}:{})});
  G.money+=prize;

  // Nemesis tracking
  // RC-87 (v120): se apuntan las dos caras. Solo contaba sus victorias, y el «-0» estaba escrito a mano.
  const myIdx=all.findIndex(a=>a.me);
  if(!G.nemesisLog)G.nemesisLog={};
  all.forEach((x,i)=>{
    if(x.me)return;
    const d=G.nemesisLog[x.name]||(G.nemesisLog[x.name]={wins:0,perdidas:0,gapSum:0,gapCount:0});
    d.ultima=G.time-x.time;
    if(i<myIdx){d.wins++;d.gapSum+=d.ultima;d.gapCount++;}
    else d.perdidas=(d.perdidas||0)+1;
  });
  // El que más te ha ganado; a igualdad, el que lo hace por menos
  const media=d=>d.gapSum/Math.max(1,d.gapCount);
  const top=Object.entries(G.nemesisLog).filter(([,d])=>d.wins>0).sort(([,a],[,b])=>b.wins-a.wins||media(a)-media(b))[0];
  if(top)G.nemesis={name:top[0],flag:RIVALS_POOL.find(r=>r.name===top[0])?.flag||'',wins:top[1].wins,perdidas:top[1].perdidas||0,ultima:Math.round(top[1].ultima||0)};

  // Achievement tracking
  if(pos>=(all.length||1))G._lastPlaceCount=(G._lastPlaceCount||0)+1;
  if(G.stormActive&&G.runner.energy<10)G._stormLowEnergyFinishes=(G._stormLowEnergyFinishes||0)+1;
  if(G.taperBonus&&pos===1)G._wonWithTaper=true;
  // Nemesis defeat tracking
  if(G.nemesis){
    const nemInRace=all.find(x=>x.name===G.nemesis.name);
    if(nemInRace){
      const nemIdx=all.findIndex(x=>x.name===G.nemesis.name);
      if(pos<=nemIdx+1){
        G._nemesisDefeatCount=(G._nemesisDefeatCount||0)+1;
        G._rivalLossStreak=0;
      } else {
        G._rivalLossStreak=(G._rivalLossStreak||0)+1;
      }
    }
  }
  // Exprés: los eventos con reloj de esta carrera (RC-33). Nadie los contaba
  const xr=G.xpRespuestas||{bien:0,tarde:0};
  if(xr.bien>=2&&!xr.tarde){G._xpAllTimedInARace=true;if(pos===1)G._xpPerfectTimedRace=true;}
  if(xr.tarde>=2&&!xr.bien)G._xpNoAnswerRace=true;
  // Km, PBs, tormenta
  G.totalCareerKm=(G.totalCareerKm||0)+race.km;
  G.seasonKm=(G.seasonKm||0)+race.km;
  if(!G.personalBests)G.personalBests={};
  const existingPB=G.personalBests[race.id];
  if(!existingPB||G.time<existingPB.time){
    const isNew=!existingPB;
    G.personalBests[race.id]={time:G.time,year:G.year,pos};
    if(isNew) setTimeout(()=>showToast('Tu primera marca en '+(race.km||'?')+' km: '+fmt(G.time)),600);
    else{setTimeout(()=>showToast('Tu mejor marca aquí: '+fmt(G.time)),600);if(!(G.marcasBatidas||[]).includes(race.id))G.marcasBatidas=[...(G.marcasBatidas||[]),race.id];}
  }
  if(G.stormActive)G.stormSurvivedCount=(G.stormSurvivedCount||0)+1;

  // Lesión post-carrera (calculada ANTES de checkAndUnlockAchievements para que
  // logros como no_injury/hc_perfect/comeback lean G.injuryHistory ya actualizado)
  const specificInjury=getSpecificInjury(G.paceLog||[],getBodyLoad());
  if(specificInjury){
    const injData=INJURY_TYPES[specificInjury];
    G.injuryStatus='moderada';G.injuryType=specificInjury;
    // T46 (v88): con el centinela de "resto de temporada" el descuento de fisio
    // lo convertía en 500 carreras — mismo efecto práctico, número sin sentido.
    // La cuenta vive en injuryRacesBlocked() desde v96, compartida con la ayuda.
    // RC-135 (v120): sin borrar la baja de una hospitalización en la misma carrera
    G.injuryRacesLeft=Math.max(G.injuryRacesLeft||0,injuryRacesBlocked(specificInjury,hasFisio(),racesLeftAfterCurrent()));
    applyInjuryStatPenalty(specificInjury);   // v96: secuela recuperable
    if(!G.injuryHistory)G.injuryHistory=[];
    G.injuryHistory.push({type:specificInjury,label:injData.label,race:race.name,year:G.year,km:race.km});
  } else if(!enCarrera){G.injuryStatus=null;G.injuryType=null;}   // RC-80 (v125): la de hoy no se cura al cruzar la meta
  const lesion=specificInjury?injuryThisRace():enCarrera;
  if(lesion)Object.assign(fila,{injuryType:lesion.type,injuryLabel:lesion.label,kmAtInjury:lesion.km});

  checkAndUnlockAchievements();

  // Circuitos
  G.joinedCircuits.forEach(cid=>{
    const c=CIRCUITS_DB.find(x=>x.id===cid);
    if(c&&c.raceIds.includes(race.id)){
      if(!G.circuitPoints)G.circuitPoints={};
      G.circuitPoints[cid]=(G.circuitPoints[cid]||0)+circuitPoints(pos,all.length);
    }
  });
  const raceFollowers=followersFromRaceResult(pos,race.tier,false);
  addFollowers(raceFollowers);
  if(raceFollowers>0)setTimeout(()=>showToast('+'+fmtMiles(raceFollowers)+' seguidores'),400);
  checkFollowerThresholds();

  // Historial y carga
  if(!G.careerRaceHistory)G.careerRaceHistory={};
    raceHistoryFor(race.id).finished++;
  G.bodyLoad=bodyLoadAfterRace(race.km);
  G.dropbagUsed=[];G.redZoneStreak=0;G.redZoneMax=0;G.redZoneZeroHits={energy:false,hydration:false,legs:false};
  // Reputación de club: sube si top10, baja si posición mala
  if(G.club&&G.club.id!=='none'){
    if(pos===1)changeClubRep(10);
    else if(pos<=3)changeClubRep(6);
    else if(pos<=10)changeClubRep(3);
    else changeClubRep(-2);
  }
}

function finishRace(){
  // Modo desarrollador — "modo dios": fuerza victoria en cualquier carrera de Clásico o
  // Exprés (comparten este final). Ver js/devmode.js. Sin ?dev=1, devGod no existe.
  if(window.devGod?.('clasico')&&G.rivals&&G.rivals.length){
    G.time=Math.max(1,Math.min(...G.rivals.map(r=>r.time))-60);
  }
  G.screen='raceResult';
  const race=G.selectedRaces[G.currentRaceIdx];
  const res=calcRaceResult(race);
  // DS02 (v95): calcRaceResult devuelve null sin carrera (T40) pero aquí se leía
  // res.rivalsAdjusted igual. Con el índice fuera de rango, se cierra la temporada
  // como ya hace renderPreRace.
  if(!res){endSeasonRaces();render();return;}
  applyPostRaceTracking(race,res);
  const {pos,total,all,prize,statGains,playerCat,catPos,catTotal}=res;

  // Paso 6 (dirección visual) · T122/T88: lo que se ve en el resultado se guarda como datos
  // (G._raceResult, persistente) y se pinta en renderRaceResult(): recargar ya no lo pierde.
  const wins=finishedResults(G.careerHistory||[]).filter(r=>r.pos===1).length;
  const pc=G.postRaceConsequence;
  G._raceResult={kind:'final',raceName:race.name,pos,total,time:G.time,
    top:all.slice(0,5).map(x=>({name:x.name,flag:x.flag||'',country:x.country||'',time:x.time,me:!!x.me})),
    prize,statGains:statGains.map(({k,v})=>({k,v})),cat:catTotal>1?{label:playerCat.label,pos:catPos,total:catTotal}:null,
    ranking:G.ranking,rankingAntes:res.rankingAntes,rankingTope:res.rankingTope,firstWin:pos===1&&wins===1,vacio:!!G.raceResults[G.raceResults.length-1]?.zeroedOut,
    consequence:pc?{label:pc.label,desc:pc.desc,fameBonus:pc.fameBonus||0}:null,
    injury:G.injuryType?{type:G.injuryType,baja:bajaTexto()}:G.injuryStatus==='leve'?{leve:true}:null};
  updateFinBar();
  renderRaceResult();
  autoSave();
}
// T74 (v90): estas líneas estaban copiadas en cuatro sitios (race.js:goNextRace,
// render-clasico.js y render-temporada.js). El backlog las marcaba como críticas
// de unificar antes de que
// nadie vuelva a tocar la inicialización de carrera.
//
// OJO — son DOS resets, no uno, y la diferencia es real: goNextRace y el prep
// exprés limpian además la condición del día, los geles, el calentamiento y la
// estrategia de salida; doStartRaces y el paso a preRacePrep NO. Se conserva
// tal cual para que este refactor no cambie nada. Si la divergencia resulta ser
// un descuido, arreglarla es un cambio de comportamiento y va en otra tanda.
function resetRaceFlags(){
  G.preRaceNutrition='pasta';G.dropbagItems=[];G.dropbagUsed=[];
  G.redZoneStreak=0;G.redZoneMax=0;G.redZoneZeroHits={energy:false,hydration:false,legs:false};
  G.manana=null;G._raceInitialized=false;G._recoveryUsed=false;
}
// El día de carrera propiamente dicho: condición del día, material y plan.
function resetRaceDayState(){
  G.dayConditionGenerated=false;G.dayCondition=null;
  G.gelsCarried=0;G.gelsUsed=0;G.warmedUp=false;G.startStrategy=null;
}
// RC-19 (v125): entrenar, descansar y el foco daban lo mismo. Entrenar es para siempre y carga; descansar y el foco, para esta carrera.
const EXPRES_PREP={train:{carga:12},rest:{carga:-14,mental:3},focus:{carga:-4,mental:5,carrera:{subida:4,bajada:4}}};

// T80 (v90): el init de la ficha estaba repetido en tres sitios, siempre
// pegado al ++ de la línea siguiente. Ahora no se puede hacer uno sin el otro.
// T73 (v90): la ficha lo llamaba "botón de abandono duplicado", pero los dos
// botones son distintos de verdad (colores, textos y umbrales propios; el del
// tramo solo aparece por debajo de 30 y el del avituallamiento siempre). Lo que
// sí estaba duplicado es esto: la definición de "estado crítico", con el <10
// escrito dos veces. Cambiar el umbral en un sitio y no en el otro era el bug
// que esperaba.
function runnerCritState(){
  const r=G.runner;
  return {minStat:Math.min(r.energy,r.hydration,r.legs),
          critCount:[r.energy,r.hydration,r.legs].filter(v=>v<10).length};
}

function raceHistoryFor(id){
  if(!G.careerRaceHistory[id])G.careerRaceHistory[id]={finished:0,abandoned:0};
  return G.careerRaceHistory[id];
}

function goNextRace(){
  resetRaceFlags();resetRaceDayState();
  const isExpres=G.gameMode==='expres';
  const nextScreen=isExpres?'expresPreRacePrep':'preRacePrep';
  const balanceScreen=isExpres?'expresSeasonBalance':'seasonBalance';
  // RC-131 (v121): no dejaba rastro ni descansaba. Es una baja como las demás, y cuenta como carrera que pasa
  if(G.skipNext){G.skipNext=false;
    recordDNF(G.selectedRaces[G.currentRaceIdx],'lesion',{injured:true,injuryLabel:'Tendinitis en la rodilla',descanso:true});
    G.bodyLoad=Math.max(0,(G.bodyLoad||0)-15);recoverInjurySequel(INJURY_SEQUEL_RECOVERY.perRace);
    showToast('Te quedas en casa: carga −15');
    G.currentRaceIdx++;
    if(G.currentRaceIdx>=G.selectedRaces.length){endSeasonRaces(balanceScreen);} // T25 (v89)
    else G.screen=nextScreen;
    autoSave();
  }else G.screen=nextScreen;
  render();
}
