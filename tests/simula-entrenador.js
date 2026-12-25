// Equilibrio de Entrenador (v116): juega temporadas enteras con las funciones del juego, sin pantalla ni reloj.
//   node tests/simula-entrenador.js [partidas=150] [temporadas=12]
// No aprueba ni suspende: enseña cifras. Las de referencia están en TG-coach § La carrera.
const {build,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','RACES_DB','COACH_ATHLETE_POOL','LIFE_ATHLETE_POOL','coachBuildRaceData','LS']);
domStub(ctx);for(const f of ['render','autoSave','showToast','startCoachRaceAnim','updateFinBar'])ctx[f]=()=>{};ctx.scrollTo=()=>{};
const G=()=>T.getG(),med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),R=()=>ctx.Math.random();
const n1=x=>x.toFixed(1),pc=x=>Math.round(x*100)+' %';

// Corre la carrera que toca decidiendo de verdad: S.manos = da geles, afloja si va vacío y anima; sin manos, la deja correr
function dirige(S){
  ctx.doCoachStartRace();const g=G();
  g.coachGels=S.manos?g.coachSelectedRaces[g.coachRaceIdx].segs.filter(s=>s.aid).length:0;
  g.coachPreRaceBlock=S.manos?(S.habla||g.coachTrust<60?'mental_talk':'taper_race'):'nothing';
  ctx.doCoachLaunchRace();
  if(g.coachManana){const L=ctx.coachSalidaDe().choices.map((c,i)=>i).filter(i=>ctx.coachSalidaPuede(ctx.coachSalidaDe().choices[i]));ctx.eligeCoachManana(L[S.azar?Math.floor(R()*L.length):0]);}   // v141
  const d=g.coachRaceData;if(!d)return;
  if(!S.manos)ctx.doCoachSkipRace();
  else while(!ctx.coachCarreraAcabada(d)){
    const s=d.segments[g.coachRaceAnimIdx++],ev=ctx.coachEventoEn?ctx.coachCarreraAcabada(d)?null:ctx.coachEventoEn(d,g.coachRaceAnimIdx-1):s.isMidEvent&&s.midEvent;   // v141: se decide al llegar
    if(ev){g.coachRaceEventPending=ev;ctx.doCoachMidRaceEvent(S.azar?Math.floor(R()*ev.choices.length):0);if(!g.coachRaceData)return;if(d.dnfEn!=null)break;}
    if(s.isAid&&g.coachRaceAnimIdx<d.segments.length){g.coachRaceAidPaused=true;ctx.doCoachGiveGel(s.aidNum);ctx.doCoachTacticInfo(s.aidNum);if(s.legs<25)ctx.doCoachSocksChange();ctx.doCoachAidAdvice(ctx.coachVaVacio(s)?'bajar':'mantener');}
    else if(g.coachRaceAnimIdx<d.segments.length)ctx.doCoachRadio(S.ataca&&s.energy>40?2:4);
  }
  if(g.coachRaceData)ctx.doCoachRaceFinish();
}
function partida(sem,S,anios){
  semilla(ctx,sem);T.setG(T.freshState());const g=G();g.gameMode='coach';g.coachPool=ctx.shuffle([...T.COACH_ATHLETE_POOL]).slice(0,3);
  // S.pers: siempre atletas con esa personalidad; S.rasgo: tu rasgo, fijo (sin él, el que salga de lo que haces)
  const ficha=()=>{if(S.pers)g.coachPool=ctx.shuffle([...T.COACH_ATHLETE_POOL,...T.LIFE_ATHLETE_POOL].filter(a=>a.personality===S.pers&&a.age<33)).slice(0,1).map(a=>({...a,currentStats:{...a.baseStats}}));ctx.doCoachSelect(g.coachPool[0].id);};
  if(S.rasgo)g.coachTrait=S.rasgo;ficha();g._pendingTrainerStyle=S.estilo||'cientifico';ctx.doConfirmTrainerStyle();g.coachReputation=5;
  const c=[];
  for(let y=1;y<=anios;y++){
    const av=T.RACES_DB.filter(r=>!(g.coachSeason===1&&(r.tier==='elite'||r.reqRanking<25)));
    // un calendario razonable: carreras de su nivel, repartidas
    const st=med(Object.values(g.coachAthlete.currentStats)),nivel=st<62?['local','regional']:st<75?['regional','nacional','local']:['nacional','elite','regional'];
    g.coachSelectedRaces=[];ctx.shuffle(av.filter(r=>nivel.includes(r.tier))).slice(0,4).forEach(r=>ctx.doCoachToggleRace(r.id));
    let les=0,p=0;(g.coachSponsorPool||[]).slice(0,2).forEach(s=>ctx.doCoachAcceptSponsor(s.id));
    while(g.coachRaceIdx<g.coachSelectedRaces.length&&p++<20){
      if(g.coachPendingEvent)ctx.doCoachEventChoice(S.niega&&g.coachPendingEvent.rasgo?1:S.manos&&!S.azar?0:Math.floor(R()*g.coachPendingEvent.choices.length));
      if(S.entrena!==0){const r=g.coachSelectedRaces[g.coachRaceIdx];ctx.doCoachTraining(S.solo||(g.coachBodyLoad>(S.tope||50)?'recuperacion':ctx.coachBloqueRecomendado(r)));}
      if(g.coachInjury&&g.coachInjury.racesLeft>0){les++;ctx.doCoachSaltarCarrera();continue;}
      if(S.delega){ctx.doCoachStartRace();ctx.doCoachDelegateRace();}else dirige(S);
    }
    ctx.liquidaTemporada();if(S.rasgo)g.coachTrait=S.rasgo;const rs=g.coachRaceResults,f=rs.filter(r=>!r.dnf);
    c.push({rep:g.coachReputation,conf:g.coachTrust,st:med(Object.values(g.coachAthlete.currentStats)),pos:f.length?med(f.map(r=>r.pos)):21,pod:f.filter(r=>r.pos<=3).length,gana:f.filter(r=>r.pos===1).length,
      dnf:rs.filter(r=>r.dnf&&!r.baja).length,les,din:g.coachEarnings-g.coachEarningsIni,carga:g.coachBodyLoad,rasgo:g.coachTrait,quejas:(g.coachEventLog||[]).filter(e=>/^queja_/.test(e.evtId)).length,rompe:g.coachTrust<ctx.coachUmbralRuptura()?1:0});
    if(ctx.coachSeRetira()||g.coachTrust<ctx.coachUmbralRuptura()){ctx.doCoachNewAthlete();ficha();}
    else{const log=g.coachDecisionLog.filter(d=>d.season>=g.coachSeason-1);
      if(g.coachTrust>=70&&log.filter(d=>d.positive).length>=2&&!log.some(d=>!d.positive))ctx.doCoachRenewEnthusiastic();else ctx.doCoachNextSeason();}
  }
  return c;
}
if(require.main===module){
  const N=+process.argv[2]||150,A=+process.argv[3]||12;
  console.log('── Una carrera según sus stats (sin tocar nada · con la mano del entrenador): puesto de 21 · podio · no llega ──');
  for(const id of ['pinar','copa','junio','julio','sierra'])console.log(id.padEnd(8)+[40,55,70,85,98].map(v=>{
    const f=S=>{const pos=[];let pod=0,dnf=0;for(let i=1;i<=300;i++){semilla(ctx,i);const g=T.freshState();T.setG(g);g.gameMode='coach';const a=T.COACH_ATHLETE_POOL[5];g.coachAthlete={...a,currentStats:Object.fromEntries(Object.keys(a.baseStats).map(k=>[k,v]))};
      g.coachSelectedRaces=[T.RACES_DB.find(r=>r.id===id)];dirige(S);const r=g.coachRaceResults[0];if(r.dnf)dnf++;else{pos.push(r.pos);if(r.pos<=3)pod++;}}return `${n1(med(pos)).padStart(4)} ${String(Math.round(pod/3)).padStart(3)} % ${String(Math.round(dnf/3)).padStart(2)} %`;};
    return `${v}: ${f({})} · ${f({manos:1})}`;}).join(' | '));
  const fila=(nombre,S)=>{const L=[];for(let i=1;i<=N;i++)L.push(partida(i,S,A));const m=(y,k)=>med(L.map(x=>x[y-1][k]));
    const llega=r=>{const q=L.map(x=>x.findIndex(z=>z.rep>=r)+1).filter(Boolean);return q.length?`T${n1(med(q))} (${pc(q.length/N)})`:'nunca';};
    console.log(nombre.padEnd(26)+[1,3,5,8,12].filter(y=>y<=A).map(y=>`T${y} rep ${Math.round(m(y,'rep'))} st ${Math.round(m(y,'st'))} pto ${n1(m(y,'pos'))} pod ${m(y,'pod').toFixed(2)} conf ${Math.round(m(y,'conf'))}`).join(' | ')
      +` || rep 40 ${llega(40)} · 60 ${llega(60)} · 70 ${llega(70)} || por temporada: gana ${med(L.flat().map(z=>z.gana)).toFixed(2)} no llega ${med(L.flat().map(z=>z.dnf)).toFixed(2)} lesiones ${med(L.flat().map(z=>z.les)).toFixed(2)} rupturas ${pc(med(L.flat().map(z=>z.rompe)))} carga ${Math.round(med(L.flat().map(z=>z.carga)))} €${Math.round(med(L.flat().map(z=>z.din)))} quejas ${med(L.flat().map(z=>z.quejas)).toFixed(2)}`);
    if(S.rasgo)return;const r={};L.flat().forEach(z=>{r[z.rasgo]=(r[z.rasgo]||0)+1;});
    console.log(' '.repeat(26)+'rasgo que sale: '+Object.entries(r).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+pc(v/L.flat().length)).join(' · '));};
  console.log(`\n── ${A} temporadas, ${N} partidas por fila ──`);
  fila('dirigir y entrenar',{manos:1});fila('dirigir sin entrenar',{manos:1,entrena:0});fila('dirigir, y contestar al azar',{manos:1,azar:1});fila('entrenar, carrera sola',{});fila('delegar siempre',{delega:1});
  for(const e of ['motivador','conservador','agresivo'])fila('dirigir, '+e,{manos:1,estilo:e});
  fila('atacar por radio',{manos:1,ataca:1});fila('solo volumen',{manos:1,solo:'volumen'});fila('solo recuperación',{manos:1,solo:'recuperacion'});fila('hablar siempre',{manos:1,habla:1});
  // RC-200 (v117): cada rasgo, con cualquiera, con quien encaja y con quien choca. Ninguno debe ganar siempre
  console.log(`\n── Los rasgos ──`);
  for(const [r,si,no] of [['protector','quemado','motivado'],['ganador','motivado','perfeccionista'],['comunicador','perfeccionista',null],['exigente','obediente','quemado'],['equilibrado','obediente',null]]){
    fila(r,{manos:1,rasgo:r});fila('  con '+si,{manos:1,rasgo:r,pers:si});if(no){fila('  con '+no,{manos:1,rasgo:r,pers:no});fila('  y se niega',{manos:1,rasgo:r,pers:no,niega:1});fila('  dejándole correr',{rasgo:r,pers:no,niega:1});}}
  fila('comunicador que delega',{delega:1,rasgo:'comunicador'});
}
module.exports={partida,dirige,T,ctx};
