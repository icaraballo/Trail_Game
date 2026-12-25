// Cuánto se repiten los eventos (v136, RC-216): juega partidas enteras de cada modo y apunta lo que sale en cada carrera.
//   node tests/simula-eventos.js [clasico|expres|canicross|entrenador|club|ultra|backyard|todo] [partidas=60]
//   TG_JS=<copia de js/> node tests/simula-eventos.js …   otra copia, para comparar
// No aprueba ni suspende: enseña cifras. Las de referencia están en TG-race § El sorteo de eventos.
// Quien quiera las cifras sin leerlas (tests/eventos.js) usa mide().
const {semilla}=require('./_bundle');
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
    const S=require('./simula-entrenador.js'),{ctx,T}=S,carrera=[],entre=[],salida=[];let p,q,w;
    const lanza=ctx.doCoachLaunchRace,gen=ctx.generateCoachBetweenEvent,en=ctx.coachEventoEn;
    ctx.doCoachLaunchRace=()=>{p.push([]);w.push([]);lanza();const g=T.getG();if(g.coachManana)w.at(-1).push(g.coachManana.id);if(!en&&g.coachRaceData)p.at(-1).push(...g.coachRaceData.segments.filter(s=>s.midEvent).map(s=>s.midEvent.id));};
    if(en)ctx.coachEventoEn=(d,i)=>{const e=en(d,i);if(e)p.at(-1).push(e.id);return e;};
    ctx.generateCoachBetweenEvent=()=>{gen();const e=T.getG().coachPendingEvent;q.push(e?[e.id]:[]);};
    for(let i=1;i<=N;i++){p=[];q=[];w=[];S.partida(i,{manos:1},12);carrera.push(p);entre.push(q);salida.push(w);}
    if(en)ctx.coachEventoEn=en;
    ctx.doCoachLaunchRace=lanza;ctx.generateCoachBetweenEvent=gen;return {carrera,entre,salida};
  },
  club(N){
    const S=require('./simula-club.js'),{ctx,T}=S,L=[];let p;
    const gen=ctx.generateClubEvent;
    ctx.generateClubEvent=()=>{gen();const e=T.getG().clubModeData?.pendingEvent;p.push(e?[e.id]:[]);};
    for(let i=1;i<=N;i++){p=[];S.partida(i,{});L.push(p);}
    ctx.generateClubEvent=gen;return L;
  },
  // Quince años de club (v141): lo que hay que decidir y las frases, carrera a carrera
  clubCarrera(N,S0={}){
    const S=require('./simula-club.js'),{ctx,T}=S,decide=[],frases=[];let p,q;
    const av=ctx.recuerdaEvento,corre=ctx.clubCorre,pasa=ctx.clubPasaAlgo,sort=ctx.sorteaEvento;
    ctx.clubPasaAlgo=(d,r,antes)=>{const antesDe=d.curso.antes[r.id];const x=pasa(d,r,antes);if(antes&&!antesDe){p.push([]);q.push([]);}if(x)p.at(-1).push(d.curso.suceso.id);return x;};
    ctx.sorteaEvento=(l,L)=>{const e=sort(l,L);if(l==='club_frase'&&e)q.at(-1).push(e.id);return e;};
    for(let i=1;i<=N;i++){p=[];q=[];S.partida(i,S0);decide.push(p);frases.push(q);}
    void T;void av;void corre;ctx.clubPasaAlgo=pasa;ctx.sorteaEvento=sort;return {decide,frases};
  },
  // Vidas enteras de Ultratrail (v140): en carrera, antes de salir y entre semanas
  ultra(N){
    const S=require('./simula-ultratrail.js'),{ctx,T}=S,carrera=[],salida=[],entre=[];let p,q,w;
    const pasa=ctx.ultraPasaAlgo,ut=ctx.utPasaAlgo,ini=ctx.ultraStart,nt=ctx.utNuevaTemporada;
    ctx.ultraStart=(...a)=>{p.push([]);q.push([]);return ini(...a);};ctx.utNuevaTemporada=(...a)=>{w.push([]);return nt(...a);};
    ctx.ultraPasaAlgo=s=>{const e=pasa(s);if(e)(s?q:p).at(-1).push(e.id);return e;};ctx.utPasaAlgo=()=>{const e=ut();if(e)w.at(-1).push(e.id);return e;};
    for(let i=1;i<=N;i++){p=[];q=[];w=[[]];S.vida(i,{ritmo:i%2?'fijo':'lee'});carrera.push(p);salida.push(q);entre.push(w);}
    void T;ctx.ultraPasaAlgo=pasa;ctx.utPasaAlgo=ut;ctx.ultraStart=ini;ctx.utNuevaTemporada=nt;return {carrera,salida,entre};
  },
  // Ocho tiradas seguidas por persona, de local a mundial
  backyard(N){
    const S=require('./simula-ultratrail.js'),{ctx,T}=S,L=[],salida=[],vueltas=[];let p,q;const pasa=ctx.byPasaAlgo;
    ctx.byPasaAlgo=d=>{const e=pasa(d);if(e)(d==='salida'?q:p).at(-1).push(e.id);return e;};
    for(let i=1;i<=N;i++){semilla(ctx,i);T.setG(T.freshState());p=[];q=[];for(let k=0;k<8;k++){p.push([]);q.push([]);vueltas.push(S.tirada({animo:1},['local','nacional','internacional','mundial'][k%4],['liebre','metronomo','veterano','mental'][(i+k)%4]).laps);}L.push(p);salida.push(q);}
    ctx.byPasaAlgo=pasa;return {L,salida,vueltas};
  },
};
const ENSENA={
  clasico(N){const r=JUEGA.clasico(N);dice('Clásico, en carrera',r.carrera,3);dice('Clásico, entre carreras',r.entre,1,'eventos');if(r.manana[0].length)dice('Clásico, antes de salir',r.manana,3);},
  expres(N){dice('Exprés, en carrera',JUEGA.expres(N*4),1);},
  canicross(N){dice('Canicross',JUEGA.canicross(N),1);},
  entrenador(N){const r=JUEGA.entrenador(N);dice('Entrenador, en carrera',r.carrera,3);dice('Entrenador, antes de salir',r.salida,3);dice('Entrenador, entre carreras',r.entre,3,'huecos');},
  club(N){dice('Club, uno al año',JUEGA.club(N),3,'años');const r=JUEGA.clubCarrera(N);dice('Club, algo que decidir',r.decide,9);dice('Club, la frase',r.frases,9);},
  ultra(N){const r=JUEGA.ultra(N);dice('Ultra, en carrera',r.carrera,3);dice('Ultra, antes de salir',r.salida,3);dice('Ultratrail, entre semanas',r.entre,1,'temporadas');},
  backyard(N){const r=JUEGA.backyard(N),m=dice('Backyard',r.L,1,'tiradas');dice('Backyard, antes de salir',r.salida,3,'tiradas');console.log(' '.repeat(29)+'uno cada '+n1(r.vueltas.reduce((a,b)=>a+b,0)/(m.porCarrera*m.carreras))+' vueltas');},
};
module.exports={JUEGA,mide};
if(require.main===module){const q=process.argv[2]||'todo',N=+process.argv[3]||60;for(const k of q==='todo'?Object.keys(ENSENA):q.split(','))ENSENA[k](N);}
