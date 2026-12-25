// Equilibrio de Clásico y Exprés (v125): corre carreras y temporadas enteras con las funciones del juego, sin pantalla ni reloj.
//   node tests/simula-clasico.js [todo|carreras|stats|partidas|expres|ligas|logros] [cuántas]
//   TG_JS=<copia de js/> node tests/simula-clasico.js …   otra copia, para comparar
// No aprueba ni suspende: enseña cifras. Las de referencia están en TG-race § Dificultad.
const {build,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','SPONSORS_DB','TRAINING_BLOCKS','FAME_ACTIONS','CLUBS','CIRCUITS_DB','STAFF_COSTS','WORK_OPTIONS','LOW_STAT_PENALTIES','ACHIEVEMENTS']);
domStub(ctx);for(const f of ['render','renderRaceResult','updateFinBar','autoSave','showToast'])ctx[f]=()=>{};ctx.scrollTo=()=>{};
const G=()=>T.getG(),med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),R=()=>ctx.Math.random(),pc=x=>String(Math.round(x*100));
const todas=[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()],carrera=id=>({...todas.find(r=>r.id===id)});
const STATS=['resistencia','velocidad','subida','bajada','nutricion','mental'];

// ── Una carrera ────────────────────────
const raya=k=>ctx.umbralReserva?ctx.umbralReserva(k):T.LOW_STAT_PENALTIES[k].threshold;
// Reparte lo que tiene entre los tramos que quedan sin pasar de la reserva; `m` es el margen que se deja
const reparte=m=>()=>{
  const g=G(),segs=ctx.curSegs(),r=g.runner,quedan=segs.length-g.seg,aids=segs.slice(g.seg,-1).filter(s=>s.aid).length;
  const come=ctx.piernasDeComer?ctx.piernasDeComer():0;
  const hay={energy:r.energy-raya('energy')-m+aids*40,hydration:r.hydration-raya('hydration')-m+aids*24,legs:r.legs-raya('legs')-m+aids*come};
  for(const p of ['allout','push','steady']){const c=ctx.calcPaceCosts(p,segs[g.seg],[...g.paceLog,p]),q={energy:c.ec,hydration:c.hc,legs:c.lc};
    if(Object.keys(q).every(k=>r[k]-q[k]>=raya(k)+m&&q[k]*quedan*0.92<=hay[k]))return p;}
  return quedan===1?'push':'conservar';
};
const alAzar=()=>['conservar','steady','steady','push','push','allout'][Math.floor(R()*6)];
const aTope=()=>{const r=G().runner;return Math.min(r.energy,r.legs,r.hydration)>34?'allout':'push';};
// S: ritmo, eventos (false = ninguno), cena, geles, calentar, bolsa, salida · tras(g): retoques ya en la salida
function corre(S={}){
  const g=G(),n=g.raceResults.length,race=g.selectedRaces[g.currentRaceIdx];let p=0;
  Object.assign(g,{preRaceNutrition:S.cena||'nada',gelsCarried:S.geles??2,gelsUsed:0,warmedUp:!!S.calentar,startStrategy:S.salida||'equilibrado',dropbagItems:race.km>=40?S.bolsa||[]:[],dropbagUsed:[],_raceInitialized:false});
  ctx.initRace();if(S.tras)S.tras(g);
  if(ctx.sorteaManana&&S.eventos!==false){const e=g.manana=ctx.sorteaManana(g.gameMode==='expres'?'expres':'clasico');if(e){const L=e.choices.map((c,i)=>i).filter(i=>!e.choices[i].cost||g.money>=e.choices[i].cost);ctx.eligeManana(L[Math.floor(R()*L.length)]);}}
  g.screen='segment';
  while(g.raceResults.length===n&&p++<120){
    if(g.screen==='midRaceEvent'){const e=g.midRaceEvent;if(S.eventos===false)g.midRaceEvent=null;else ctx.resolveMidRaceEvent(e.id,e.choices[Math.floor(R()*e.choices.length)].id);if(g.raceResults.length===n)g.screen='segment';continue;}
    if(g.screen==='aid'){const r=g.runner,s=[];(g.dropbagItems||[]).forEach(id=>{if(g.seg===ctx.tramoDeLaBolsa())ctx.useDropbag(id);});
      if(100-r.hydration>=12)s.push('agua');if(100-r.energy>=30||race.km>=28&&r.legs<=92)s.push('solido');else if(100-r.energy>=12)s.push('gel');g.aidSelected=s;ctx.confirmAid();continue;}
    if(ctx.gelesQuedan()>0&&g.runner.energy<60)ctx.doUseGel();
    ctx.doPace((S.ritmo||reparte(0))());
  }
  return g.raceResults[g.raceResults.length-1];
}
const nueva=(id,modo,stats,ranking,year,o={})=>{const g=T.freshState();T.setG(g);Object.assign(g,{gameMode:modo,money:5000,year,ranking,selectedRaces:[carrera(id)],dayConditionGenerated:true},o);g.runner.name='Bot';g.runner.specialty='todoterreno';
  STATS.forEach(k=>g.runner.stats[k]=typeof stats==='number'?stats:stats[k]);return g;};
// gana / podio / entre los diez, en %
function ganar(id,modo,stats,ranking,year,N,S={}){let a=0,b=0,c=0;for(let i=1;i<=N;i++){semilla(ctx,i);nueva(id,modo,stats,ranking,year);const r=corre({calentar:1,cena:'pasta',...S});if(!r.dnf){a+=r.pos===1;b+=r.pos<=3;c+=r.pos<=10;}}return [a,b,c].map(x=>pc(x/N)).join('/');}

// ── Una partida ────────────────────────
const PERFIL={
  novato:{ritmo:alAzar,n:4,jornada:80,entreno:'azar',rec:'rest',cena:'pasta'},
  normal:{n:5,entreno:['volumen','velocidad','tecnico','recuperacion'],rec:'rest',fama:1,staff:1,cena:'pasta',calentar:1},
  bueno:{n:7,entreno:['velocidad','volumen','tecnico','velocidad'],rec:'session',fama:1,staff:1,club:1,cena:'pasta',calentar:1,bolsa:['zapatillas','agua']},
  temerario:{ritmo:aTope,n:8,jornada:60,entreno:['velocidad','velocidad','velocidad','velocidad']},
};
function partida(quien,modo,sem,anios){
  const P=typeof quien==='string'?PERFIL[quien]:quien,c=[];semilla(ctx,sem);T.setG(T.freshState());const g=G();g.gameMode=modo;g.runner.name='Bot';g.runner.specialty=['fondista','montanero','tecnico','todoterreno'][sem%4];g.runner.age=25;ctx.doStart();
  for(let y=1;y<=anios&&!g.careerEnded;y++){
    // la jornada más corta con la que se llega a fin de mes
    const pct=P.jornada||[0,40,60,80,100].find(x=>(x||ctx.monthlySponsorIncome()>=95)&&ctx.netoConJornada(x)*12+g.money*0.35>150)||100;
    if(!g.forcedFullTime)for(const q of [1,2,3,4]){ctx.setWorkQ(q,pct);if(P.vacas)ctx.setVacQ(q,P.vacas);}
    ctx.selectYearObjective(y===1?'wins3':'savings1000');
    if(P.club&&y>=3&&ctx.netoConJornada(pct)>40)g.club={...T.CLUBS.find(x=>x.id==='montana')};
    if(P.n>=5)g.joinedCircuits=T.CIRCUITS_DB.filter(x=>!x.reqRanking||g.ranking<=x.reqRanking).map(x=>x.id);
    const abre=[...T.RACES_DB,...ctx.getSpecRaces()].filter(r=>ctx.canAccessRace(r)).map(r=>[r,r.prize*0.7-r.cost+(r.spec?60:0)+R()*80]).sort((a,b)=>b[1]-a[1]);
    for(const [r] of abre)if(g.selectedRaces.length<P.n&&g.selectedRaces.reduce((a,x)=>a+x.cost,0)+r.cost<=g.money*0.7)ctx.apuntaCarrera(r);
    g._pendingSponsors={};for(const cat of ['zapatillas','ropa','nutricion','tecnologia'])if(!g.sponsors[cat]){const o=T.SPONSORS_DB.filter(s=>s.cat===cat&&!ctx.sponsorNo(s)&&(/finish|race|top10$/.test(s.objKey)||g.ranking<30)).sort((a,b)=>b.salary-a.salary)[0];if(o)ctx.selectSponsor(cat,o.id);}
    ctx.confirmSponsors();[...(g.sponsorPenalties||[])].forEach(p=>ctx.negotiatePenalty(p.id));
    for(const q of [1,2,3,4])ctx.selectTraining(q,P.entreno==='azar'?T.TRAINING_BLOCKS[Math.floor(R()*6)].id:P.entreno[q-1]);
    if(P.fama)for(const a of T.FAME_ACTIONS)if(ctx.availableFameHours()>=a.hours&&!a.reqLastRace&&!a.reqSponsor)ctx.doFameAction(a.id);
    const les=g.injuryHistory.length;let p=0;ctx.doStartRaces();
    while(g.screen!=='seasonBalance'&&p++<200){
      if(g.screen==='preRacePrep'){const r=g.selectedRaces[g.currentRaceIdx];corre({ritmo:P.ritmo,cena:P.cena,geles:P.ritmo?0:2,calentar:P.calentar,bolsa:P.bolsa,salida:r.km>40&&!P.ritmo?'conservador':'equilibrado'});g.screen='raceResult';}
      else if(g.screen==='raceResult'){const u=g._raceResult?.kind;if(u==='final')ctx.postRaceContinue();else ctx.afterRace();}
      else if(g.screen==='betweenManage'){if(P.rec)ctx.doRecovery(P.rec==='session'&&g.bodyLoad>ctx.getLoadThresholdsByMode().warningLevel1&&g.money>120?'session':'rest');ctx.afterRace();}
      else if(g.screen==='betweenRace'){const e=g.pendingEvent;let i=Math.floor(R()*e.choices.length);if(e.choices[i].effect==='change_block')i=0;ctx.handleEv(e.id,i);}
      else g.screen='preRacePrep';
    }
    (g.monthlyEvents||[]).forEach((e,i)=>{if(!e.resolved)ctx.resolveMonthlyEvent(i,Math.floor(R()*e.options.length));});
    if(P.staff)for(const id of ['entrenador','fisio'])if(!ctx.loPoneElClub(id)&&!!g.spending[id]!==(g.money+ctx.seasonYearNet()-(g.spending[id]?0:T.STAFF_COSTS[id]*12)>500))ctx.toggleSpend(id);
    if(P.staff&&ctx.canLaunchBrand()&&g.money>3000)ctx.doLaunchBrand();if(g.ownBrand&&!g.ownBrand.hasEmployee&&g.year-g.ownBrand.launched>=2)ctx.doHireEmployee();
    const f=g.raceResults.filter(r=>!r.dnf),s=g.runner.stats;
    const fila={n:g.raceResults.length,gana:f.filter(r=>r.pos===1).length,pod:f.filter(r=>r.pos<=3).length,pos:med(f.map(r=>r.pos)),dnf:g.raceResults.length-f.length,rk:g.ranking,les:g.injuryHistory.length-les,carga:g.bodyLoad,
      util:(s.velocidad+s.subida+s.bajada)/3,...s,ligas:Object.fromEntries(g.joinedCircuits.map(id=>[id,(g.circuitPoints[id]||0)>=T.CIRCUITS_DB.find(x=>x.id===id).pointsForPrize]))};
    ctx.doNextYear(ctx.seasonYearNet());fila.din=g.money-g.debt;fila.seg=g.followers;fila.veto=Object.values(g.sponsorFallos||{}).filter(x=>x.hasta>g.year).length;c.push(fila);g.screen='workSetup';
  }
  return c;
}
function filas(nombre,quien,modo,N,A=15){const L=[];for(let i=1;i<=N;i++)L.push(partida(quien,modo,i,A));const m=(y,k)=>med(L.map(x=>x[y-1]).filter(Boolean).map(z=>z[k]));
  const t=L.flat();
  console.log(nombre.padEnd(20)+[1,2,3,4,6,10,15].filter(y=>y<=A).map(y=>`a${y} ${m(y,'gana').toFixed(1)}·${m(y,'pod').toFixed(1)}/${m(y,'n').toFixed(1)} ${m(y,'pos').toFixed(0)}.º #${Math.round(m(y,'rk'))} st${Math.round(m(y,'util'))} €${Math.round(m(y,'din'))}`).join(' | ')
    +` || lesiones ${med(t.map(z=>z.les)).toFixed(2)} · sin acabar ${med(t.map(z=>z.dnf)).toFixed(2)} · carga ${Math.round(med(t.map(z=>z.carga)))} · quiebra ${L.filter(x=>x.length<A).length}`);return L;}

// Una partida de Exprés de `anios` temporadas
function partidaExpres(sem,S={},anios=3){semilla(ctx,sem);T.setG(T.freshState());const g=G();g.gameMode='expres';g.runner.name='Bot';g.runner.specialty=['fondista','montanero','tecnico','todoterreno'][sem%4];g.runner.age=25;ctx.doStart();const c=[];
  for(let y=1;y<=anios;y++){[...T.RACES_DB,...ctx.getSpecRaces()].filter(r=>ctx.canAccessRace(r)).sort((a,b)=>b.prize-a.prize).slice(0,5).forEach(r=>ctx.toggleExpresRace(r.id));
    const s=ctx.getExpressSponsors().sort((a,b)=>b.salary-a.salary)[0];g._expressSponsorPool=[s];ctx.selectExpressSponsor(s.id,s.cat);let p=0;g.screen='expresPrep';const les=g.injuryHistory.length;
    while(g.screen!=='expresSeasonBalance'&&p++<90){if(g.screen==='betweenRace'){const e=g.pendingEvent;ctx.handleEv(e.id,Math.floor(R()*e.choices.length));continue;}if(g.screen==='expresPrep')ctx.doExpresPrep(S.prep||(g.bodyLoad>55?'rest':'train'));
      if(g.screen==='raceResult'){ctx.afterRace();continue;}corre({ritmo:S.ritmo,geles:0,cena:'pasta'});g.screen='raceResult';}
    const f=g.raceResults.filter(r=>!r.dnf);c.push({g:f.filter(r=>r.pos===1).length,p:f.filter(r=>r.pos<=3).length,rk:g.ranking,les:g.injuryHistory.length-les});ctx.doNextYear(ctx.seasonYearNet());}
  return c;}

const MODOS=['facil','medio','dificil','hardcore'];
const PRUEBAS={
  carreras(N=100){
    console.log('── Primer año, con 52 en todo: gana/podio/top 10, jugando bien · ritmos al azar ──');
    for(const m of MODOS)console.log(m.padEnd(9)+['pinar','febrero','copa','abril','agosto','octubre','diciembre'].map(c=>`${c} ${ganar(c,m,52,450,1,N)} · ${ganar(c,m,52,450,1,N,{ritmo:alAzar,calentar:0})}`).join(' | '));
    console.log('\n── Nacionales y élite, jugando bien, con 65 · 80 · 95 en todo ──');
    for(const m of MODOS)console.log(m.padEnd(9)+[['junio',28,4],['julio',22,4],['mayo',15,6],['sierra',12,8],['monteperdido',12,8]].map(([c,k,y])=>`${c} año ${y}: ${[65,80,95].map(s=>ganar(c,m,s,k,y,N)).join(' · ')}`).join(' | '));
  },
  stats(N=150){
    // «jugando lo mejor posible»: la mejor de varias formas de repartir
    const quieto=f=>g=>{g.weather='nublado';g.tormentaKm=null;g.terrainCondition={id:'bueno',climbMult:1,descentMult:1};if(f)f(g);};
    const tiempo=(id,st,S={},o={})=>Math.min(...[-10,-4,2,8].map(mg=>{const L=[];for(let i=1;i<=N;i++){semilla(ctx,i);nueva(id,'medio',st,300,3,o);const r=corre({eventos:false,ritmo:reparte(mg),...S,tras:quieto(S.tras)});if(!r.dnf)L.push(r.time);}return med(L);}));
    const st=o=>({...Object.fromEntries(STATS.map(k=>[k,60])),...o}),IDS=['pinar','copa','julio','sierra'],base=Object.fromEntries(IDS.map(c=>[c,tiempo(c,st())]));
    const fila=(n,f)=>console.log(n.padEnd(20)+IDS.map(c=>`${c} ${Math.round(f(c)-base[c])} s`).join(' | '));
    console.log('── Lo que cambia el tiempo, con 60 en todo ──');
    STATS.forEach(k=>fila(k+' +20',c=>tiempo(c,st({[k]:80}))));
    fila('calentar',c=>tiempo(c,st(),{calentar:1}));fila('pasta',c=>tiempo(c,st(),{cena:'pasta'}));fila('ayuno',c=>tiempo(c,st(),{cena:'ayuno'}));fila('protocolo pro',c=>tiempo(c,st(),{cena:'pro'},{year:3,sponsors:{...T.freshState().sponsors,nutricion:{statBonus:{}}}}));
    fila('descarga',c=>tiempo(c,st(),{},{taperBonus:true}));fila('volver de rotura',c=>tiempo(c,st(),{},{nextRaceEnergyStart:55,nextRaceLegsStart:45,nextRaceHydrationStart:70}));fila('con tendinitis',c=>tiempo(c,st(),{},{injuryType:'tendinitis'}));
  },
  partidas(N=40){
    console.log('── 15 temporadas: victorias·podios/carreras, puesto medio, ranking, stats de correr y ahorros ──');
    for(const m of MODOS)for(const p of Object.keys(PERFIL))filas(m+' '+p,p,m,N);
    console.log('\n── Medio, normal, cambiando una cosa ──');
    const X=(n,o)=>filas(n,{...PERFIL.normal,...o},'medio',N);X('igual',{});X('solo recuperación',{entreno:Array(4).fill('recuperacion')});X('solo volumen',{entreno:Array(4).fill('volumen')});X('jornada completa',{jornada:100});X('completa y 1 día',{jornada:100,vacas:1});X('sin staff ni marca',{staff:0});X('sin descansar',{rec:null});
  },
  ligas(N=150){
    console.log('── Ligas: de cada cien años, cuántos se ganan, con todo a … ──');
    for(const m of MODOS)console.log(m.padEnd(9)+[60,75,85,90,97].map(s=>`${s}: `+T.CIRCUITS_DB.map(c=>{let g=0;for(let i=1;i<=N;i++){semilla(ctx,i);let p=0;for(const id of c.raceIds){nueva(id,m,s,20,6);const r=corre({calentar:1,cena:'pasta'});if(!r.dnf)p+=ctx.circuitPoints(r.pos,r.all.length);}g+=p>=c.pointsForPrize;}return c.id.split('_')[0]+' '+pc(g/N);}).join(', ')).join(' | '));
  },
  // De cada cien partidas de 15 años, en cuántas sale cada logro y en qué año (el de en medio)
  logros(N=30){
    const {T:T2}={T},R={easy:'fácil',medium:'medio',hard:'difícil',legendary:'legendario',joke:'secreto'},cuenta={};let tot=0;
    for(const m of ['medio','dificil','hardcore'])for(const p of ['novato','normal','bueno'])for(let i=1;i<=N;i++){partida(p,m,i,15);tot++;const g=G();for(const id of g.unlockedAchievements||[])(cuenta[id]=cuenta[id]||{}),((cuenta[id][m]=cuenta[id][m]||[]).push(g.achievementMeta[id].year));}
    console.log('── Logros de Clásico · % de partidas (año) en Medio, Difícil y Hardcore ──');
    const mediana=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
    for(const a of T2.ACHIEVEMENTS.filter(a=>!a.mode)){const c=cuenta[a.id]||{};console.log(R[a.rarity].padEnd(11)+a.label.padEnd(30)+['medio','dificil','hardcore'].map(m=>c[m]?(Math.round(c[m].length/(3*N)*100)+' % (a'+mediana(c[m])+')').padEnd(14):'—'.padEnd(14)).join(''));}
  },
  expres(N=150){
    console.log('── Exprés: victorias·podios de cinco, por temporada ──');
    for(const [n,S] of [['entrena o descansa',{}],['siempre entrena',{prep:'train'}],['siempre descansa',{prep:'rest'}],['siempre foco',{prep:'focus'}],['ritmos al azar',{ritmo:alAzar}]]){const L=[];for(let i=1;i<=N;i++)L.push(partidaExpres(i,S));
      console.log(n.padEnd(20)+[0,1,2].map(y=>`T${y+1} ${med(L.map(x=>x[y].g)).toFixed(1)}·${med(L.map(x=>x[y].p)).toFixed(1)} #${Math.round(med(L.map(x=>x[y].rk)))} les ${med(L.map(x=>x[y].les)).toFixed(2)}`).join(' | '));}
  },
};
if(require.main===module){const q=process.argv[2]||'todo',N=+process.argv[3]||undefined;for(const k of q==='todo'?Object.keys(PRUEBAS):q.split(',')){PRUEBAS[k](N);console.log('');}}
module.exports={T,ctx,corre,nueva,ganar,partida,partidaExpres,reparte,alAzar,PERFIL};
