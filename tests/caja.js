// Libro de caja (v114, RC-173): una temporada entera de cada modo con las funciones de verdad y azar con
// semilla. Lo que hay al final tiene que ser lo que había, más cada entrada y menos cada gasto, una sola
// vez cada uno; y nada que cueste dinero puede salir sin tenerlo.
//   node tests/caja.js
// Las cuentas se hacen aquí aparte, sin llamar a las del juego: si las dos coinciden, cuadra.
// `pend` es un descuadre que ya se conoce, con su RC: no rompe, pero en cuanto se arregle pide que se
// convierta en una comprobación normal.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','WORK_OPTIONS','FIXED_COSTS','STAFF_COSTS','CLUBS','SPONSORS_DB','MONTHLY_EVENTS_POOL',
  'CLUB_RACES','CLUB_STAFF_TYPES','CLUB_SOCIO_FEE','CLUB_FILOSOFIAS','COACH_ATHLETE_POOL','CANICROSS_RACES','CN_REV','CN_EQUIP','CN_CONSUMABLES',
  'UT_MATERIAL','PR_OBRAS']);
const t=scorer();domStub(ctx);ctx.scrollTo=()=>{};ctx.confirm=()=>true;
let conocidos=0;
const pend=(rc,nombre,cuadra,extra='')=>{
  if(cuadra)t(`${rc} · ${nombre}: ya cuadra, cámbialo de pend() a t()`,false);
  else{conocidos++;console.log(`  ⏳ ${rc} · ${nombre}`+(extra!==''?'  → '+extra:''));}
};
const setG=o=>{const g=T.freshState();Object.assign(g,o);T.setG(g);return g;};
const G=()=>T.getG(),suma=(l,f)=>l.reduce((a,x)=>a+(f(x)||0),0);
for(const f of ['render','renderRaceResult','updateFinBar','showToast'])ctx[f]=()=>{};   // aquí no se pinta nada

// ── Clásico ────────────────────────────
// Corre la carrera que toca: ritmo fijo, agua y gel en cada puesto, y la primera opción de cada evento.
function corre(){
  const g=G(),n=g.raceResults.length;let pasos=0;
  ctx.resetRaceFlags();ctx.initRace();g.screen='segment';
  while(g.raceResults.length===n&&pasos++<120){
    if(g.screen==='midRaceEvent'){const e=g.midRaceEvent;ctx.resolveMidRaceEvent(e.id,e.choices[0].id);if(g.screen==='midRaceEvent')g.screen='segment';}
    else if(g.screen==='aid'){g.aidSelected=['agua','gel'];ctx.confirmAid();}
    else ctx.doPace('steady');
  }
  return g.raceResults[g.raceResults.length-1];
}
const clasico=(o={},stats=70)=>{const g=setG({gameMode:'medio',money:5000,year:2,screen:'segment',ranking:400,...o});g.runner.name='Ane';
  Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=stats);return g;};
const sueldo=(pct,mult=1)=>Math.round(T.WORK_OPTIONS.find(w=>w.pct===pct).income*mult);

console.log('\n── Clásico · una temporada entera ──');
{
  semilla(ctx,21);
  const carreras=['pinar','abril'].map(id=>T.RACES_DB.find(r=>r.id===id)).filter(Boolean);
  const g=clasico({selectedRaces:(carreras.length===2?carreras:T.RACES_DB.slice(0,2)).map(r=>({...r})),preRaceNutrition:'pasta'});
  g.workByQuarter={1:60,2:60,3:60,4:60};g.workPct=60;g.spending={...g.spending,fisio:true};
  const cat=Object.keys(T.SPONSORS_DB)[0],sp=T.SPONSORS_DB[cat]?.[0]||T.SPONSORS_DB[0];
  g.sponsors={...g.sponsors,[sp.cat||cat]:{...sp,duration:2}};
  const inscripciones=suma(g.selectedRaces,r=>r.cost),ini=g.money;
  const res=[];let extras=0;
  for(let i=0;i<2;i++){const antes=g.money;g.preRaceNutrition='pasta';g.gelsCarried=2;const r=corre();res.push(r);
    extras+=g.money-antes-(r.prize||0);                      // cena y geles
    t(`la carrera ${i+1} se corre entera y tiene puesto`, r&&(r.dnf||r.pos>=1&&r.time>0), JSON.stringify(r&&{pos:r.pos,dnf:r.dnf}));
    if(g.currentRaceIdx<1)g.currentRaceIdx++;g.injuryRacesLeft=0;}
  t('en la salida se pagan la cena (€5) y los geles (€2 cada uno), una vez', extras===-2*(5+4), extras);
  const premios=suma(res,r=>r.prize);
  t('hay premio que cobrar (si no, la cuenta no prueba nada)', premios>0, premios);
  g.yearObjective=null;const patrocinio=Math.round(sp.salary*ctx.followersSponsorMult());   // sube con los seguidores
  ctx.doNextYear(ctx.seasonYearNet());
  const esperado=ini+extras+premios+sueldo(60)*12+patrocinio-T.FIXED_COSTS.total*12-T.STAFF_COSTS.fisio*12-inscripciones;
  const dif=g.money-g.debt-esperado;
  t('quitando los premios, cada euro entra o sale una sola vez', dif===0||dif===premios, `descuadre €${dif}, premios €${premios}`);
  pend('RC-04','el premio se cobra una sola vez',dif===0,`€${premios} de más`);
}

console.log('\n── Clásico · sueldo y club por trimestres ──');
{
  const neto=q=>{const g=clasico();g.workByQuarter={1:100,2:0,3:0,4:0};g.currentQuarter=q;return ctx.seasonYearNet();};
  pend('RC-05','el sueldo del año no depende del trimestre abierto',neto(1)===neto(4),`€${neto(1)} o €${neto(4)}`);
  const elite=T.CLUBS.find(c=>c.id==='elite');let g=clasico({club:elite});const con=ctx.seasonYearNet();ctx.selectClub('none');
  pend('RC-99','darse de baja del club el último día no devuelve el año',ctx.seasonYearNet()<con+elite.cost*12,`+€${ctx.seasonYearNet()-con}`);
}

console.log('\n── Clásico · con €0 nada de pago sale gratis ──');
{
  let g=clasico({money:0,sponsorPenalties:[{id:'x',name:'X',amount:100,year:2}]});ctx.payPenalty('x');
  pend('RC-98','una penalización de €100 no se borra sin pagarla',g.sponsorPenalties.length===1||g.debt===100);
  g=clasico({money:0,selectedRaces:[{...T.RACES_DB[0]}],gelsCarried:5,preRaceNutrition:'pasta'});ctx.initRace();
  pend('RC-98','los geles de la salida no se regalan',g.gelsCarried===0);
  const gratis=T.MONTHLY_EVENTS_POOL.flatMap(e=>e.options.map((o,i)=>({e,o,i}))).filter(x=>x.o.value<0).filter(({e,i})=>{
    const g=clasico({money:0,monthlyEvents:[JSON.parse(JSON.stringify(e))]});ctx.resolveMonthlyEvent(0,i);return g.money===0&&g.debt===0&&g.monthlyEvents[0].resolved;});
  pend('RC-98','los eventos del mes de pago se bloquean',gratis.length===0,gratis.length+' opciones gratis');
  g=clasico({money:200,debt:0});ctx.applyYearBalance(-500);
  t('lo que falta al cerrar el año pasa a deuda, sin perderse nada', g.money===0&&g.debt===300);
  ctx.applyYearBalance(1000);ctx.doPayDebt('all');
  t('pagar la deuda descuenta lo mismo del saldo', g.money-g.debt===700, `${g.money} − ${g.debt}`);
}

// ── Club ───────────────────────────────
console.log('\n── Club · una temporada entera ──');
{
  const club=n=>{semilla(ctx,n);const g=setG({gameMode:'club',screen:'clubHub'});const d=g.clubModeData=ctx.initClubModeData('Club','montanero','montanero','equilibrado');
    d.presupuesto=3000;d.reputacion=60;d.socios=60;d.staff={entrenador:true,fisio:true};d.seasonObjective=null;
    d.plantilla.forEach(r=>Object.keys(r.stats).forEach(k=>r.stats[k]=88));
    T.CLUB_RACES.forEach(c=>d.calAssignments[c.id]=d.plantilla.map(r=>r.id));return d;};
  let d=club(31);const ini=d.presupuesto;ctx.doClubSimulateSeason();
  const premios=suma(d.seasonResults,r=>r.dnf?0:r.prize),inscrip=suma(d.seasonResults,r=>r.race.cost);
  const nominas=suma(d.plantilla,r=>r.currentSalary||r.salary)*12,staff=suma(Object.keys(d.staff),k=>T.CLUB_STAFF_TYPES[k].costMonth)*12;
  const cuotas=Math.round(d.socios*T.CLUB_SOCIO_FEE*12*(T.CLUB_FILOSOFIAS[d.filosofia]?.socioBonus||1));
  t('la temporada tiene carreras y premios', d.seasonResults.length>10&&premios>0, d.seasonResults.length);
  t('al simular solo entran premios y salen inscripciones', d.presupuesto===ini+premios-inscrip, `${d.presupuesto} y tocaban ${ini+premios-inscrip}`);
  ctx.doClubNextSeason();
  t('al cerrar entran las cuotas y salen sueldos y staff, una vez', G().clubModeData.presupuesto===ini+premios-inscrip+cuotas-nominas-staff, `${G().clubModeData.presupuesto} y tocaban ${ini+premios-inscrip+cuotas-nominas-staff}`);
  d=club(31);ctx.doClubSimulateSeason();
  const porCarrera={};d.seasonResults.forEach(r=>{if(r.pos===1&&!r.dnf)porCarrera[r.race.id]=(porCarrera[r.race.id]||0)+1;});
  const dobles=Object.values(porCarrera).filter(n=>n>1).length;
  t('cada carrera la gana uno solo (RC-07)', dobles===0, dobles+' carreras con varios ganadores del club');
  const antes=ctx.clubSeasonClosing(d).closing;d.staff={};
  t('despedir al staff después de la temporada no ahorra su año (RC-64)', ctx.clubSeasonClosing(d).closing===antes, `+€${ctx.clubSeasonClosing(d).closing-antes}`);
  // v118: el plan, las obras, los fichajes y los eventos mueven lo que dicen y no salen sin dinero
  d=club(33);d.pendingEvent=null;ctx.clubAbreTemporada(d);d.pendingEvent=null;const p0=d.presupuesto,f=d.mercado[0],j=d.juveniles[0];
  ctx.doClubSign(f.id);ctx.doClubSignYouth(j.id);ctx.doClubBuyInstalacion('gimnasio');G()._monthlySelections={training:'intensivo',focus:'resultados',budget:'invertir'};ctx.doClubApplyMonthlyFull();
  t('fichar, cantera, obra y plan cuestan lo que dicen', d.presupuesto===p0-f.salary*3-j.salary*2-500-300, `${d.presupuesto} y tocaban ${p0-f.salary*3-j.salary*2-800}`);
  d=club(34);ctx.clubAbreTemporada(d);d.pendingEvent=null;d.presupuesto=0;const g0=JSON.stringify([d.plantilla.length,d.instalaciones,d.staff]);d.staff={entrenador:true,fisio:true};
  ctx.doClubSign(d.mercado[0].id);ctx.doClubSignYouth(d.juveniles[0].id);ctx.doClubBuyInstalacion('clinica');ctx.doClubHireStaff('marketing');
  t('con €0 no se ficha, ni se construye, ni se contrata', d.presupuesto===0&&d.cantera.length===0&&JSON.stringify([d.plantilla.length,d.instalaciones,d.staff])===g0);
}

// ── Entrenador ─────────────────────────
console.log('\n── Entrenador ──');
{
  semilla(ctx,41);const a=T.COACH_ATHLETE_POOL[0],g=setG({gameMode:'coach',screen:'coachHome',coachAthlete:{...a,currentStats:{...a.baseStats}},coachEarnings:0});
  g.coachSelectedRaces=T.RACES_DB.slice(0,3).map(r=>({...r}));g.coachRaceIdx=0;
  let bien=true,n=0;
  for(let i=0;i<3;i++){const antes=g.coachEarnings;g.coachPendingEvent=null;g.coachInjury=null;ctx.doCoachDelegateRace();const r=g.coachRaceResults[g.coachRaceResults.length-1];
    if(!r||g.coachRaceResults.length!==i+1)break;n++;if(g.coachEarnings-antes!==r.coachCut+(a.monthlyFee||250))bien=false;}
  t('cada carrera delegada paga una vez los honorarios y tu parte', n===3&&bien, n+' carreras');
  g.coachEarnings=0;t('sin dinero no se paga un evento que cuesta', ctx.coachPuedePagar({money:-60})===false&&ctx.coachPuedePagar({money:0})===true);
}

// ── Canicross ──────────────────────────
console.log('\n── Canicross · una temporada entera ──');
{
  semilla(ctx,51);const g=setG({gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:500,cnSeason:1,followers:800,screen:'canicrossHub'});g.runner.name='Ane';
  const d=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));d.bond=d.peakBond=70;d.age=2;
  let meses=0;for(let i=0;i<6;i++){meses+=ctx.cnMonthlyDogCost();ctx.cnEndMonth();}
  t('seis meses, seis manutenciones', g.cnMoney===500-meses&&ctx.cnSeasonOver(), `${g.cnMoney} y tocaban ${500-meses}`);
  const antes=g.cnMoney,pat=ctx.cnSponsorIncome();ctx.cnEndSeason();
  t('al cerrar entra el patrocinio, una vez', g.cnMoney===antes+pat&&g.cnSeason===2, `${g.cnMoney-antes} y tocaban ${pat}`);
  const f0=T.freshState();g.cnMoney=0;Object.entries(T.CN_EQUIP).forEach(([c,l])=>Array.isArray(l)&&l.forEach(x=>!x.start&&ctx.cnBuyEquip(c,x.id)));T.CN_CONSUMABLES.forEach(c=>ctx.cnBuyConsumable(c.id));ctx.cnCallVet('basic');ctx.cnCallVet('complete');
  t('con €0 no se compra nada ni viene el veterinario', g.cnMoney===0&&JSON.stringify([g.cnConsumables,g.cnOwned])===JSON.stringify([f0.cnConsumables,f0.cnOwned]));
}

// ── Ultratrail ─────────────────────────
console.log('\n── Ultratrail · una temporada entera ──');
{
  semilla(ctx,61);const g=setG({});ctx.utNueva({nombre:'Ane',perfil:'rodador',edad:30});const u=g.ut,ini=u.dinero;
  const mov=[];const real=ctx.utMov;ctx.utMov=(txt,v)=>{mov.push([txt,v]);return real(txt,v);};
  const libre=u.calendario.find(c=>!ctx.utNoPuedeInscribirse(c.id)&&c.id!=='backyard');
  if(libre)ctx.utInscribirse(libre.id);
  let n=0;while(u.semana<52&&n++<120){const s=u.semana,c=ctx.utCiclo();if(['base','especifico','afinado'].includes(c.fase))ctx.utHacerFase(null,'normal','normal');else ctx.utAvanzar();
    if(u.semana===s){const o=ctx.utObjetivoHoy();if(o){const p=u.planes.find(x=>x.id===o.id);p.hecho=true;}u.semana++;}}
  ctx.utMov=real;
  t('la temporada pasa y mueve dinero', u.semana>=52&&mov.length>3, `semana ${u.semana}, ${mov.length} apuntes`);
  t('el saldo es la suma de los apuntes', u.dinero===ini+suma(mov,x=>x[1]), `${u.dinero} y tocaban ${ini+suma(mov,x=>x[1])}`);
  t('la inscripción se paga una vez', !libre||mov.filter(x=>/^Inscripción/.test(x[0])).length===1);
  u.dinero=0;const mat={...u.material};T.UT_MATERIAL.forEach(m=>ctx.utComprar(m.id));
  t('con €0 no se compra material', u.dinero===0&&JSON.stringify(mat)===JSON.stringify(u.material));
}

// ── La Protectora ──────────────────────
console.log('\n── La Protectora ──');
{
  semilla(ctx,71);const g=setG({gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:800,followers:1500,cnSeason:6});g.runner.name='Ane';g.runner.age=46;
  const d=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));d.retired=true;d.status='casa';
  ctx.prAbrir();const ini=g.cnMoney,mov=[],real=ctx.prMov;ctx.prMov=(a,b)=>{mov.push([a,b]);return real(a,b);};
  g.cnMoney=0;T.PR_OBRAS.forEach(o=>ctx.prObra(o.id));
  t('con €0 no se hace ninguna obra', g.cnMoney===0&&g.prote.obras.length===0);g.cnMoney=ini;
  let n=0;for(let i=0;i<12&&!g.prote.fin;i++){g.prote.evento=null;g.prote.parte=null;ctx.prCerrarMes();n++;}
  ctx.prMov=real;
  t('doce meses: el saldo es la suma de los apuntes', n>0&&mov.length>10&&Math.abs(g.cnMoney-ini-suma(mov,x=>x[1]))<1e-6, `${mov.length} apuntes, ${g.cnMoney} y tocaban ${ini+suma(mov,x=>x[1])}`);
}

console.log(`\n  ${conocidos} descuadres conocidos pendientes de su tanda`);
t.done('LA CAJA CUADRA');
