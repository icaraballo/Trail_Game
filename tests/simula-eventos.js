// Cuánto se repiten los eventos (v136, RC-216): juega partidas enteras de cada modo y apunta lo que sale en cada carrera.
//   node tests/simula-eventos.js [clasico|expres|canicross|entrenador|club|todo] [partidas=60]
//   TG_JS=<copia de js/> node tests/simula-eventos.js …   otra copia, para comparar
// No aprueba ni suspende: enseña cifras. Las de referencia están en TG-race § El sorteo de eventos.
// Quien quiera las cifras sin leerlas (tests/eventos.js) usa mide().
const n1=x=>x.toFixed(1),pc=x=>Math.round(x*100)+' %';

// L: partidas; cada una, una lista de carreras; cada carrera, los ids que han salido, en orden.
// v: «repite» mira si alguno salió en las v anteriores. La tormenta no cuenta: va con el tiempo, no con el sorteo.
function mide(L,v,fuera=['storm']){
  const P=L.map(p=>p.map(c=>c.filter(id=>!fuera.includes(id)))),C=P.flat(),en={};
  let mira=0,repite=0;
  for(const p of P)p.forEach((c,i)=>{
    new Set(c).forEach(id=>{en[id]=(en[id]||0)+1;});
    if(!i)return;
    mira++;const antes=new Set(p.slice(Math.max(0,i-v),i).flat());if(c.some(id=>antes.has(id)))repite++;
  });
  const top=Object.entries(en).sort((a,b)=>b[1]-a[1]).map(([id,n])=>({id,parte:n/C.length,porPartida:n/L.length}));
  return {carreras:C.length,porCarrera:C.reduce((s,c)=>s+c.length,0)/(C.length||1),repite:repite/(mira||1),top,distintos:top.length,conDos:C.filter(c=>c.length>=2).length/(C.length||1)};
}
function dice(nombre,L,v,que='carreras'){
  const m=mide(L,v);
  console.log(`${nombre.padEnd(28)} ${m.carreras} ${que} · ${n1(m.porCarrera)} por vez · con algo de las ${v} anteriores ${pc(m.repite)} · salen ${m.distintos} distintos`);
  console.log(' '.repeat(29)+'más vistos: '+m.top.slice(0,7).map(x=>`${x.id} ${pc(x.parte)} (${n1(x.porPartida)} por partida)`).join(' · '));
  console.log(' '.repeat(29)+'menos vistos: '+m.top.slice(-5).map(x=>`${x.id} ${(x.parte*100).toFixed(1)} %`).join(' · '));
  return m;
}

const JUEGA={
  // Quince años de Clásico: en carrera y entre carreras
  clasico(N,perfiles=['normal','bueno','novato'],modo='medio'){
    const S=require('./simula-clasico.js'),{ctx,T}=S,carrera=[],entre=[],manana=[];let p,q,w;const sm=ctx.sorteaManana;
    if(sm)ctx.sorteaManana=m=>{const e=sm(m);w.push(e?[e.id]:[]);return e;};
    const mre=ctx.checkMidRaceEvents,ini=ctx.initRace,hev=ctx.handleEv,ini2=()=>{if(!T.getG()._raceInitialized)p.push([]);return ini();};
    ctx.checkMidRaceEvents=(...a)=>{const e=mre(...a);if(e)p[p.length-1].push(e.id);return e;};ctx.initRace=ini2;
    ctx.handleEv=(id,i)=>{q.push([id]);return hev(id,i);};
    for(const quien of perfiles)for(let i=1;i<=N;i++){p=[];q=[];w=[];S.partida(quien,modo,i,15);carrera.push(p);entre.push(q);manana.push(w);}
    if(sm)ctx.sorteaManana=sm;
    ctx.checkMidRaceEvents=mre;ctx.initRace=ini;ctx.handleEv=hev;return {carrera,entre,manana};
  },
  expres(N){
    const S=require('./simula-clasico.js'),{ctx,T}=S,L=[];let p;
    const mre=ctx.checkMidRaceEvents,ini=ctx.initRace;
    ctx.checkMidRaceEvents=(...a)=>{const e=mre(...a);if(e)p[p.length-1].push(e.id);return e;};ctx.initRace=()=>{if(!T.getG()._raceInitialized)p.push([]);return ini();};
    for(let i=1;i<=N;i++){p=[];S.partidaExpres(i);L.push(p);}
    ctx.checkMidRaceEvents=mre;ctx.initRace=ini;return L;
  },
  canicross(N){
    const S=require('./simula-canicross.js'),{ctx,T}=S,L=[];let p;
    const pick=ctx.cnPickEvent,go=ctx.cnGoToRace;
    ctx.cnPickEvent=rs=>{const e=pick(rs);if(e)p[p.length-1].push(e.id);return e;};ctx.cnGoToRace=()=>{p.push([]);return go();};void T;
    for(let i=1;i<=N;i++){p=[];S.partida(i,{});L.push(p);}
    ctx.cnPickEvent=pick;ctx.cnGoToRace=go;return L;
  },
  entrenador(N){
    const S=require('./simula-entrenador.js'),{ctx,T}=S,carrera=[],entre=[];let p,q;
    const lanza=ctx.doCoachLaunchRace,gen=ctx.generateCoachBetweenEvent;
    ctx.doCoachLaunchRace=()=>{lanza();const d=T.getG().coachRaceData;if(d)p.push(d.segments.filter(s=>s.midEvent).map(s=>s.midEvent.id));};
    ctx.generateCoachBetweenEvent=()=>{gen();const e=T.getG().coachPendingEvent;q.push(e?[e.id]:[]);};
    for(let i=1;i<=N;i++){p=[];q=[];S.partida(i,{manos:1},12);carrera.push(p);entre.push(q);}
    ctx.doCoachLaunchRace=lanza;ctx.generateCoachBetweenEvent=gen;return {carrera,entre};
  },
  club(N){
    const S=require('./simula-club.js'),{ctx,T}=S,L=[];let p;
    const gen=ctx.generateClubEvent;
    ctx.generateClubEvent=()=>{gen();const e=T.getG().clubModeData?.pendingEvent;p.push(e?[e.id]:[]);};
    for(let i=1;i<=N;i++){p=[];S.partida(i,{});L.push(p);}
    ctx.generateClubEvent=gen;return L;
  },
};
const ENSENA={
  clasico(N){const r=JUEGA.clasico(N);dice('Clásico, en carrera',r.carrera,3);dice('Clásico, entre carreras',r.entre,1,'eventos');if(r.manana[0].length)dice('Clásico, antes de salir',r.manana,3);},
  expres(N){dice('Exprés, en carrera',JUEGA.expres(N*4),1);},
  canicross(N){dice('Canicross',JUEGA.canicross(N),1);},
  entrenador(N){const r=JUEGA.entrenador(N);dice('Entrenador, en carrera',r.carrera,3);dice('Entrenador, entre carreras',r.entre,3,'huecos');},
  club(N){dice('Club, uno al año',JUEGA.club(N),3,'años');},
};
module.exports={JUEGA,mide};
if(require.main===module){const q=process.argv[2]||'todo',N=+process.argv[3]||60;for(const k of q==='todo'?Object.keys(ENSENA):q.split(','))ENSENA[k](N);}
