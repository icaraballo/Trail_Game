// Equilibrio del Club (v118): juega clubes enteros con las funciones del juego, sin pantalla ni reloj.
//   node tests/simula-club.js [partidas=150]
// No aprueba ni suspende: enseña cifras. Las de referencia están en TG-club § Equilibrio.
const {build,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','CLUB_RACES','CLUB_PERFILES','CLUB_PLAN','CLUB_SPONSORS_POOL','CLUB_STAFF_TYPES','CLUB_OBRAS','CLUB_TIER_FIELD','LS']);
domStub(ctx);for(const f of ['render','autoSave','showToast','updateFinBar'])ctx[f]=()=>{};ctx.scrollTo=()=>{};ctx.confirm=()=>true;
const G=()=>T.getG(),med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),R=()=>ctx.Math.random(),azar=a=>a[Math.floor(R()*a.length)];
const media=r=>med(Object.values(r.stats)),pc=x=>Math.round(x*100)+' %',eur=x=>(x<0?'−':'')+'€'+String(Math.abs(Math.round(x))).replace(/\B(?=(\d{3})+$)/g,'.');

// S: spec, fil, arq · rep (la que se hereda en la Carrera de Vida) · novato (al azar) · nada (no corre) · staff [] · obras []
// · ficha (hasta cuántos) · porCarrera · sinCuidar (no mira el cansancio) · cantera
// v128: grupo (true cuida la cohesión: todos corren y nadie cobra la mitad que otro) · tactica ('ritmo') · gregario (uno va de apoyo)
// · capi (carácter de quien lleva el brazalete) · mitad (false no cambia nada a mitad de año)
function partida(sem,S,anios=15){
  semilla(ctx,sem);T.setG(T.freshState());const g=G();g.gameMode='club';
  const d=g.clubModeData=ctx.initClubModeData('Bot',S.spec||'montanero',S.fil||'montanero',S.arq||'equilibrado');
  if(S.capi)d.plantilla[0].personality=S.capi;
  if(S.rep){d.reputacion=S.rep;d.presupuesto+=S.pone||0;}
  ctx.clubAbreTemporada(d);
  const c=[];let elite=0;
  for(let y=1;y<=anios;y++){
    if(d.pendingEvent){const o=d.pendingEvent.options,puede=o.map((x,i)=>i).filter(i=>!ctx.clubSinFondos(d,o[i].cost));ctx.doClubEvent(S.novato?azar(puede):puede[0]);}
    const colchon=S.novato?0:1500;
    (S.obras||(S.novato||S.nada?[]:['gimnasio','marketingHQ','clinica','residencia'])).forEach(o=>{if(!d.instalaciones[o]&&d.presupuesto>T.CLUB_OBRAS[o].cost+colchon)ctx.doClubBuyInstalacion(o);});
    (S.staff||(S.novato||S.nada?[]:['entrenador','fisio'])).forEach(s=>{const k=T.CLUB_STAFF_TYPES[s].costMonth*12;if(!d.staff[s]&&d.presupuesto>k+colchon*1.5)ctx.doClubHireStaff(s);else if(d.staff[s]&&d.presupuesto<k*0.5)ctx.doClubFireStaff(s);});
    const tope=S.ficha??(S.novato||S.nada?0:5);
    while(d.plantilla.length<Math.min(tope,ctx.clubMax(d))){const x=[...d.mercado].sort((a,b)=>media(b)-media(a))[0];if(!x||d.presupuesto<x.salary*3+colchon)break;const n=d.plantilla.length;ctx.doClubSign(x.id);if(d.plantilla.length===n)break;}
    if(S.cantera)while(d.cantera.length<S.cantera&&d.juveniles.length&&d.presupuesto>400)ctx.doClubSignYouth(d.juveniles[0].id);
    if(!S.nada){
      const libres=ctx.shuffle([...T.CLUB_SPONSORS_POOL]).sort((a,b)=>S.novato?0:ctx.clubSponsorPaga(b,d)-ctx.clubSponsorPaga(a,d));
      libres.forEach(s=>{if(!ctx.clubSponsorNo(s,d)&&!d.clubSponsors.some(x=>x.id===s.id)&&!(s.id==='cs6'&&!S.novato&&d.socios<45)&&!(s.id==='cs2'&&!S.novato&&d.reputacion<15))ctx.doClubAddSponsor(s.id);});
      if(!S.novato)d.plantilla.forEach((r,i)=>ctx.doClubSetRole('plantilla',i,i===0?'capitan':S.gregario&&i===1?'gregario':'especialista'));
      if(S.capi)d.plantilla[0].personality=S.capi;
      if(S.grupo&&ctx.doClubSubeSueldo)d.plantilla.forEach((r,i)=>ctx.doClubSubeSueldo(i));
      const plan={};T.CLUB_PLAN.forEach(a=>{const op=a.options.filter(o=>!ctx.clubSinFondos(d,o.cost)&&!(o.no&&o.no(d)));plan[a.id]=(S.novato?azar(op):op.find(o=>o.id===({training:'intensivo',focus:S.foco||'resultados',budget:d.presupuesto>2500?'invertir':'ahorrar'})[a.id])||op[0]).id;});
      g._monthlySelections=plan;ctx.doClubApplyMonthlyFull();
      const n={};
      [...T.CLUB_RACES].filter(r=>ctx.clubAbierta(r,d)).sort((a,b)=>b.prize-a.prize).forEach(r=>{
        const p=T.CLUB_PERFILES[r.perfil],val=x=>Object.entries(p.pesos).reduce((s,[k,w])=>s+x.stats[k]*w,0)+(p.bono[x.spec]||0);
        const quien=S.novato?ctx.shuffle([...d.plantilla]).slice(0,1):[...d.plantilla].filter(x=>S.sinCuidar||(n[x.id]||0)<ctx.clubAguante(d)).sort((a,b)=>val(b)-val(a)).slice(0,S.porCarrera||3);
        if(S.gregario&&d.plantilla[1]&&!quien.includes(d.plantilla[1])&&(n[d.plantilla[1].id]||0)<ctx.clubAguante(d)&&quien.length<4)quien.push(d.plantilla[1]);
        quien.forEach(x=>{n[x.id]=(n[x.id]||0)+1;ctx.doClubToggleAssign(r.id,x.id);});
      });
      // quien se ha quedado fuera, a una de las gratuitas
      if(S.grupo)d.plantilla.filter(x=>!n[x.id]).forEach(x=>{const r=T.CLUB_RACES.find(r=>ctx.clubAbierta(r,d)&&(d.calAssignments[r.id]||[]).length<4&&!r.cost)||T.CLUB_RACES.find(r=>ctx.clubAbierta(r,d)&&(d.calAssignments[r.id]||[]).length<4);if(r)ctx.doClubToggleAssign(r.id,x.id);});
    }
    ctx.doClubSimulateSeason();
    while(d.curso)sigue(d,S);
    const z=ctx.clubSeasonClosing(d);
    const f={neto:z.netBalance,wins:z.wins,pod:z.podiums,n:z.participaciones,dnf:z.dnfs,obj:d.seasonObjectiveMet?1:0,st:med(d.plantilla.map(media)),edad:med(d.plantilla.map(r=>r.age)),prem:z.totalPrize,spons:z.sponsorIncome,cuotas:z.socioIncome,sueldos:z.wages,staff:z.staffCost};
    ctx.doClubNextSeason();
    if(d.finOferta){elite=y;ctx.doClubTrasElite(false);}
    Object.assign(f,{rep:d.reputacion,soc:d.socios,pres:d.presupuesto,coh:d.cohesion,gente:d.plantilla.length,retira:d.despedidas.length});c.push(f);
    if(d.dissolved||d.fin)break;
  }
  return {c,elite,dis:d.dissolved};
}
// Las paradas de la temporada (v128)
function sigue(d,S){
  const p=d.curso.parada;
  if(p.tipo==='suceso'){   // v141: lo que pasa antes o después de una carrera; quien juega bien, la primera que se pueda pagar
    const L=ctx.montaClub(d).choices.filter(c=>!c.no);ctx.doClubSuceso((S.novato||S.azar?azar(L):L[S.segunda&&L[1]?1:0]).i);return;}
  if(p.tipo==='grande'){ctx.doClubTactica(S.novato?azar(['asegurar','ritmo','arriesgar']):S.tactica||'ritmo');return;}
  // a mitad de año, quien está tocado deja su sitio a quien pueda ocuparlo
  if(!S.novato&&!S.nada&&S.mitad!==false)T.CLUB_RACES.forEach((r,i)=>{if(i<d.curso.paso||!ctx.clubAbierta(r,d))return;
    ctx.clubApuntados(r,d).filter(x=>ctx.clubForma(d,x.id)<0).forEach(x=>{const lleva=y=>T.CLUB_RACES.filter(q=>ctx.clubApuntados(q,d).includes(y)).length;
      const otro=d.plantilla.filter(y=>!ctx.clubApuntados(r,d).includes(y)&&ctx.clubForma(d,y.id)>=0&&lleva(y)<ctx.clubAguante(d)).sort((a,b)=>media(b)-media(a))[0];
      if(otro&&media(otro)>media(x)-5){ctx.doClubToggleAssign(r.id,x.id);ctx.doClubToggleAssign(r.id,otro.id);}});});
  ctx.doClubSigueTemporada();
}
module.exports={partida,ctx,T};
if(require.main===module){
  const N=+process.argv[2]||150,corto=process.argv.includes('corto');   // v128: «corto», una línea por fila
  const fila=(nombre,S)=>{
    const L=[];for(let i=1;i<=N;i++)L.push(partida(i,S));
    const m=(y,k)=>med(L.map(x=>x.c[y-1]).filter(Boolean).map(z=>z[k])),todas=k=>L.flatMap(x=>x.c).reduce((s,z)=>s+z[k],0);
    const E=L.filter(x=>x.elite).map(x=>x.elite).sort((a,b)=>a-b);
    if(corto)console.log(nombre.padEnd(27)+[1,3,5,8].map(y=>`T${y} ${eur(m(y,'neto'))} vic ${m(y,'wins').toFixed(1)}`).join(' | ')+` | caja T15 ${eur(m(15,'pres'))} | Élite ${E.length?`T${E[E.length>>1]} ${pc(E.length/N)}, desde T${E[0]}`:'nunca'} · dis ${pc(L.filter(x=>x.dis).length/N)} · aband ${pc(todas('dnf')/(todas('n')||1))} · obj ${pc(todas('obj')/L.flatMap(x=>x.c).length)} · coh T3 ${Math.round(m(3,'coh'))} T8 ${Math.round(m(8,'coh'))}`);
    else console.log(nombre.padEnd(27)+[1,2,3,5,8,12,15].map(y=>`T${y} ${eur(m(y,'pres'))} (${eur(m(y,'neto'))}) soc ${Math.round(m(y,'soc'))} rep ${Math.round(m(y,'rep'))} vic ${m(y,'wins').toFixed(1)} st ${Math.round(m(y,'st'))}`).join(' | ')
      +` || Élite ${E.length?`T${E[E.length>>1]} (${pc(E.length/N)}, desde T${E[0]})`:'nunca'} · disueltos ${pc(L.filter(x=>x.dis).length/N)} · abandonos ${pc(todas('dnf')/(todas('n')||1))} · objetivos ${pc(todas('obj')/L.flatMap(x=>x.c).length)} · coh T8 ${Math.round(m(8,'coh'))} · edad T8 ${m(8,'edad').toFixed(0)} · retiradas ${(todas('retira')/N).toFixed(1)} · T1 en rojo ${pc(L.filter(x=>x.c[0].neto<0).length/N)}`);
    return L;
  };
  console.log('── Jugando bien, según arquetipo y filosofía ──');
  for(const a of ['equilibrado','cantera','veteranos'])fila(a,{arq:a});
  for(const f of ['tecnico','estrategico','comercial'])fila(f,{fil:f,spec:f==='tecnico'?'tecnico':'mixto'});
  console.log('── Cómo se juega ──');
  fila('novato, al azar',{novato:1});fila('1 corredor por carrera',{porCarrera:1});fila('4 en todas, sin descansar',{porCarrera:4,sinCuidar:1});fila('sin fichar a nadie',{ficha:0});
  fila('no correr nunca',{nada:1});fila('no correr, con prensa',{nada:1,obras:['marketingHQ']});fila('con cantera',{cantera:3});
  console.log('── La cohesión, el carácter y lo que decides mientras corren (v128) ──');
  fila('cuida al grupo',{grupo:1});fila('cuida, y con psicólogo',{grupo:1,staff:['entrenador','fisio','psicologo']});fila('no lo cuida, con psicólogo',{staff:['entrenador','fisio','psicologo']});
  fila('sucesos: al azar',{azar:1});fila('sucesos: la segunda',{segunda:1});
  for(const t of ['asegurar','arriesgar'])fila('grandes: '+t,{tactica:t});
  fila('a mitad de año no cambia',{mitad:false});fila('con un gregario',{gregario:1});fila('gregario y arriesgar',{gregario:1,tactica:'arriesgar'});
  fila('gregario, sin fisio',{gregario:1,staff:[],obras:[]});
  for(const p of ['obediente','rebelde','motivado','quemado','perfeccionista'])fila('capitán '+p,{capi:p});
  console.log('── Lo que compra cada cosa (sin nada más) ──');
  fila('sin staff ni obras',{staff:[],obras:[]});
  for(const s of Object.keys(T.CLUB_STAFF_TYPES))fila('+ '+s,{staff:[s],obras:[]});
  for(const o of Object.keys(T.CLUB_OBRAS))fila('+ '+o,{staff:[],obras:[o],ficha:o==='residencia'?8:5});
  console.log('── Desde la Carrera de Vida (reputación heredada) ──');
  // v128: 10 + la mitad de la de entrenador (60 y 100)
  fila('reputación 40, €5.000',{rep:40,pone:5000});fila('reputación 60, €5.000',{rep:60,pone:5000});
}
