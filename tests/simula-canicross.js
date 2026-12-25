// node tests/simula-canicross.js [partidas] [fila] — juega Canicross doce temporadas con criterios distintos, cambiando una
// sola cosa cada vez, para calibrar sus números. No entra en npm run check.
//   TG_JS=<copia de js/> node tests/simula-canicross.js   mide otra copia
// Las filas «horas» corren siempre el mismo calendario: si no, quien entrena mal se va a carreras más fáciles y gana igual.
// Cada temporada: pretemporada, seis meses, la carrera que pega con tu nivel, y las horas repartidas como lo haría una
// persona: el descanso justo para llegar fresco a la siguiente y lo demás, según el plan de la fila.
const {build,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','CANICROSS_RACES','CN_COMMANDS','CN_HOURS_RATES','CN_EVENTS_NEG','cnActiveDog','cnTeamLevel','cnDogPerf','cnRunnerPerf','cnCanRace','cnMonth']);
domStub(ctx);ctx.scrollTo=()=>{};ctx.confirm=()=>true;ctx.render=()=>{};ctx.autoSave=()=>{};ctx.showToast=()=>{};ctx.checkAndUnlockAchievements=()=>{};
const N=Number(process.argv[2]||60),SOLO=process.argv[3]||'',ANIOS=12,R=()=>ctx.Math.random();
const PLAN={equilibrado:{solo:1,perro:1,juntos:1},perro:{solo:0,perro:1,juntos:0},juntos:{solo:0,perro:0,juntos:1},solo:{solo:1,perro:0,juntos:0},descansar:null};
const RAZAS=['husky','malinois','vizsla','mestizo'],G=()=>T.getG(),med=l=>l.reduce((a,b)=>a+b,0)/(l.length||1);
function adopta(S){
  const g=G();g._cnDogBreed=S.raza||RAZAS[Math.floor(R()*4)];g._cnAdoptionOrigin=S.origen||'rescate';
  const real=ctx.document.getElementById;ctx.document.getElementById=id=>id==='dogname'?{value:'Botas'}:real(id);ctx.doCreateDog();ctx.document.getElementById=real;
}
function reparte(S,d){
  const plan=PLAN[S.horas||'equilibrado'],par=x=>Math.max(0,2*Math.round(x/2));
  if(!plan||d.injury)return {solo:0,perro:0,juntos:8,descanso:32};
  const rt=T.CN_HOURS_RATES,solo=rt.mes?rt.mes.fatigue:-10,tot=plan.solo+plan.perro+plan.juntos;
  const cansa=(plan.perro*rt.perro.fatigue+plan.juntos*rt.juntos.fatigue)/tot,h=Math.max(0,Math.min(36,(25-d.fatigue-solo+56)/(cansa+1.4)));
  const p={solo:par(h*plan.solo/tot),perro:par(h*plan.perro/tot),juntos:par(h*plan.juntos/tot)};
  while(p.solo+p.perro+p.juntos>36)Object.keys(p).forEach(k=>{if(p[k]>0)p[k]-=2;});
  return {...p,descanso:40-p.solo-p.perro-p.juntos};
}
function corre(S,idx,cu){
  const g=G(),d=T.cnActiveDog();ctx.cnStartRace(idx);let rs=g.cnRaceState;
  if(rs&&rs.morning){ctx.cnMorningChoice(rs.morning.type==='condicion'?S.manana||'cuidado':'volver');rs=g.cnRaceState;}
  if(!rs||rs.morning)return;
  if(g.manana)ctx.eligeManana(Math.floor(R()*g.manana.choices.length));   // v139: lo que pasa antes de salir
  (S.lleva||[]).forEach(id=>{ctx.cnBuyConsumable(id);ctx.cnTogglePack(id);});ctx.cnGoToRace();
  for(let p=0;p<40&&!rs.done;p++){
    if(rs.pendingEvent){const o=rs.pendingEvent.options,i=S.opcion==='tiempo'?o.reduce((b,x,k)=>(x.timeLoss||0)<(o[b].timeLoss||0)?k:b,0):o.findIndex(x=>!x.injuryRisk&&!x.retire);ctx.cnMakeDecision(Math.max(0,i));continue;}
    const w=rs.behaviour?rs.behaviour.wants:'mantener',lee=S.lee==null?0.6:S.lee,seg=rs.segs[rs.currentSeg]||{};
    const it=typeof lee==='string'?lee==='azar'?['conservar','mantener','apretar'][Math.floor(R()*3)]:lee:R()<lee?w:'mantener';
    let c='';if(S.orden==='sitio')c=seg.aid&&d.commands.water>=1?'water':seg.type==='descent'&&d.commands.left>=1?'left':'';
    const antes=rs.fatigueGained||0;ctx.cnDecide(it,c);
    const x=rs.lastCross||{};cu.tramos++;if(x.caso==='coincide'||x.caso==='coincideOrden')cu.acierto++;
    if(c){cu.ordenes++;if(x.obeys&&x.fits)cu.obedece++;}void antes;
  }
}
function partida(sem,S){
  semilla(ctx,sem);T.setG(T.freshState());const g=G();g.runner.name='Bot';g.runner.specialty='todoterreno';g.runner.age=25;g.gameMode='canicross';ctx.doStartCanicross();adopta(S);
  const c=[],cu={tramos:0,acierto:0,ordenes:0,obedece:0,perros:1,horas:0,meses:0};
  for(let y=1;y<=ANIOS;y++){
    ['salida','vet','adiest','social'].forEach(a=>ctx.cnDoPreseasonAct(a));
    const n0=g.cnRaceResults.length,lv=T.cnTeamLevel(),lim=S.fijo||(lv>74?4:lv>62?3:lv>50?2:1);
    [10,11,12,1,2,3].forEach(m=>{const op=T.CANICROSS_RACES.filter(r=>r.month===m).sort((a,b)=>b.tier-a.tier);ctx.cnToggleRace((op.find(r=>r.tier<=lim)||op[op.length-1]).id);});ctx.cnConfirmCalendar();
    for(let k=0;k<6;k++){
      const d=T.cnActiveDog(),i=g.cnSelectedRaces.findIndex(r=>r.month===T.cnMonth());
      if(i>=0&&T.cnCanRace())corre(S,i,cu);;
      if(d.injury&&g.cnMoney>200)ctx.cnCallVet(d.injuryRaces>1?'complete':'basic');
      g.cnHoursPlan=reparte(S,d);cu.horas+=40-g.cnHoursPlan.descanso;cu.meses++;
      g.cnHoursCmd=S.orden==='sitio'?((d.commands.water||0)<2?'water':'left'):(T.CN_COMMANDS.find(x=>(d.commands[x.id]||0)<2)||{id:'forward'}).id;
      ctx.cnAdvanceWeek();if(g.screen==='canicrossQuiebra')ctx.cnBrokeChoice('minima');
    }
    const d=T.cnActiveDog(),rr=g.cnRaceResults.slice(n0);
    const f={nivel:T.cnTeamLevel(),yo:T.cnRunnerPerf(),perro:T.cnDogPerf(d),gana:rr.filter(r=>r.pos===1).length,podio:rr.filter(r=>r.pos&&r.pos<=3).length,n:rr.length,puesto:med(rr.filter(r=>r.pos).map(r=>r.pos)),salud:d.health,vinc:d.bond};
    ctx.cnEndSeason();if(g.screen==='canicrossDisplasia'){ctx.cnResolveDislasia(S.displasia||(g.cnMoney>=300?'treat':'retire'));if(g.screen==='canicrossDogRetirement'&&g.cnMonthIdx===6){ctx.cnEndSeason();}}
    const e=T.cnActiveDog();if(e.retired||e.age>=9){if(!e.retired)ctx.cnRetireDog();ctx.cnNewDogAfterRetirement();adopta(S);cu.perros++;}
    f.dinero=g.cnMoney;c.push(f);
  }
  return {c,cu,seg:g.followers,mental:g.runner.stats.mental};
}
function fila(n,S){
  if(SOLO&&!n.includes(SOLO))return;
  const L=[];for(let i=1;i<=N;i++)L.push(partida(i,S));
  const m=(y,k)=>med(L.map(x=>x.c[y-1][k])),todo=k=>med(L.map(x=>med(x.c.map(y=>y[k])))),cu=k=>med(L.map(x=>x.cu[k])),v=(ys,k,d=0)=>ys.map(y=>m(y,k).toFixed(d)).join('/');
  console.log(n.padEnd(24),'|',v([1,3,6,12],'nivel').padEnd(12),'('+m(12,'yo').toFixed(0)+')','|',v([1,3,6,12],'gana',1),'· media',todo('gana').toFixed(2),'|',todo('podio').toFixed(2),'|',todo('n').toFixed(1),'|',v([1,5,12],'dinero').padEnd(15),'|',v([3,6,12],'puesto',1).padEnd(13),'|',(cu('horas')/cu('meses')).toFixed(0),'|',(cu('acierto')/cu('tramos')*100).toFixed(0)+'%',todo('salud').toFixed(0),todo('vinc').toFixed(0),cu('perros').toFixed(1),cu('ordenes')?'· órdenes que salen '+(cu('obedece')/cu('ordenes')*100).toFixed(0)+'%':'','· Mental',med(L.map(x=>x.mental)).toFixed(0));
}
if(require.main===module){
console.log('fila                     | nivel T1/T3/T6/T12 (tú T12) | victorias T1/T3/T6/T12 | podios | corre | dinero T1/T5/T12 | puesto medio | h de entreno | acierto  salud vínculo perros');
fila('lee siempre',{lee:1});fila('lee 6 de cada 10',{});fila('siempre mantener',{lee:'mantener'});fila('siempre apretar',{lee:'apretar'});fila('al azar',{lee:'azar'});
Object.keys(PLAN).forEach(h=>fila('horas: '+h+', tier 2',{horas:h,fijo:2}));
RAZAS.forEach(r=>fila('raza: '+r,{raza:r}));['cachorro','rescate','retirado'].forEach(o=>fila('origen: '+o,{origen:o}));
fila('comida siempre',{lleva:['recovery']});fila('escarpines siempre',{lleva:['booties']});fila('agua e izquierda',{orden:'sitio'});fila('siempre lo más rápido',{opcion:'tiempo'});
['treat','ignore','retire'].forEach(x=>fila('displasia: '+x,{displasia:x}));
}
module.exports={partida,T,ctx,ANIOS};
