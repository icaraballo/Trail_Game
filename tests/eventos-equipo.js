// Lo que pasa con tu atleta y con tu club (v141, RC-216 tanda 6).
//   node tests/eventos-equipo.js
// Cada opción se ejecuta y se compara con lo que decía su botón. Las cifras de repetición las enseña tests/simula-eventos.js.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','COACH_ATHLETE_POOL','LIFE_ATHLETE_POOL','COACH_MID_RACE_EVENTS','COACH_BETWEEN_EVENTS','COACH_SALIDA_EVENTS','COACH_ENTRE_SI','EVENTOS_COACH','SALIDA_COACH','ENTRE_COACH',
  'EVENTOS_CLUB','FRASES_CLUB','CLUB_RACES','CLUB_FORMA','CLUB_SPONSORS_POOL','PERSONALITY_LABEL']);
const t=scorer();semilla(ctx,141);ctx.scrollTo=()=>{};ctx.showToast=()=>{};
const avisos=[];ctx.alert=x=>avisos.push(String(x));
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),render=ctx.render,G=()=>T.getG(),D=()=>G().clubModeData,copia=x=>JSON.parse(JSON.stringify(x));
const limpio=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),html=()=>pinta(render),texto=()=>limpio(html());
const pulsa=re=>{const b=[...html().matchAll(/<button\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].find(m=>re.test(limpio(m[3]))&&!/\bdisabled\b/.test(m[1]));if(!b)return false;require('vm').runInContext(b[2],ctx);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.stack.split('\n').slice(0,3).join(' ');}t(nombre,ok,ok?'':extra);};
const conDado=(v,f)=>{const r=ctx.Math.random;ctx.Math.random=()=>v;try{return f();}finally{ctx.Math.random=r;}};
const conPasa=(n,v,f)=>{const a=ctx[n];ctx[n]=v;try{return f();}finally{ctx[n]=a;}};
const num=(b,v)=>new RegExp('(^|\\D)'+Math.abs(v)+'(\\D|$)').test(b);
const ramas=o=>o.azar?[[0,o.azar.si],[0.9999,o.azar.no]]:[[0.5,{}]];
const ROTO=/undefined|NaN|[{}]|\(\)|null/;
const STATS=['resistencia','velocidad','subida','bajada','nutricion','mental'];
const carr=id=>copia(T.RACES_DB.find(r=>r.id===id));

// ── Entrenador: en la previa de una carrera, con la confianza a 50, que suma y resta entero
function coach(o={},a=5,v=60){
  for(const k in mem)delete mem[k];avisos.length=0;const g=T.freshState();
  const at={...copia(T.COACH_ATHLETE_POOL[a]),currentStats:Object.fromEntries(STATS.map(k=>[k,v])),...(o.atleta||{})};delete o.atleta;
  Object.assign(g,{_saveSlot:0,gameMode:'coach',coachAthlete:at,coachTrainerStyle:'cientifico',coachReputation:20,coachTrust:50,coachEarnings:500,coachBodyLoad:40,screen:'coachPreRace',coachSelectedRaces:[carr('julio'),carr('octubre')],coachDayCondition:{text:'Un día.',energyMod:0,legsMod:0}},o);
  T.setG(g);return g;
}
// Y en marcha, tres tramos después
function enCarrera(o={},a){const g=coach(o,a);ctx.coachSale();g.coachRaceAnimIdx=4;g.coachRaceData.segments.forEach(s=>{s.isMidEvent=false;s.midEvent=null;});return g;}
const CO=[...T.COACH_MID_RACE_EVENTS],NUEVOS=new Set(Object.keys(T.EVENTOS_COACH));

console.log('\n── Entrenador: el botón dice lo que hace ──');
caso('26 en carrera, 12 antes de salir y 12 entre carreras', ()=>{const v=[T.EVENTOS_COACH,T.SALIDA_COACH,T.ENTRE_COACH].map(x=>Object.keys(x).length);return [v.join()==='26,12,12'&&CO.length===35,v.join()+' '+CO.length];});
caso('en carrera, cada opción hace lo que dice y nada más; también los nueve de antes', ()=>{const mal=[];let n=0;
  for(const e of CO)e.choices.forEach((c,i)=>{for(const [d,x] of ramas(c)){n++;
    const g=enCarrera();g.coachRaceEventPending=e;const s=g.coachRaceData.segments[3],data=g.coachRaceData,foto=()=>({trust:g.coachTrust,rep:g.coachReputation,dT:s.dT,dE:s.dE,dL:s.dL});
    const b=ctx.coachOpcionTxt(c,e.choices.length),a=foto();conDado(d,()=>ctx.doCoachMidRaceEvent(i));const p=[];
    if(c.dnf){if(g.coachRaceData||!/no termina/.test(b))p.push('no termina');}
    else{const z=foto(),es=k=>(c[k]||0)+(x[k]||0);
      // la confianza cuesta más cuanto más alta: en dos pasos puede bailar un punto
      if(Math.abs(z.trust-a.trust-es('trust'))>1)p.push('confianza '+(z.trust-a.trust));
      if(z.rep-a.rep!==es('reputation'))p.push('rep');if(z.dT-a.dT!==es('timeMod'))p.push('tiempo');if(z.dL-a.dL!==es('legBoost'))p.push('piernas');if(z.dE-a.dE!==es('energyBoost')-es('energyCost'))p.push('energía');
      if((data.dnfEn!=null)!==!!x.dnf)p.push('descalifica');if(!s.evMsg||ROTO.test(s.evMsg))p.push('no se cuenta: '+s.evMsg);if(g.coachRaceEventPending)p.push('sigue pendiente');}
    for(const y of [c,x]){for(const k of ['trust','legBoost','energyBoost','energyCost','reputation'])if(y[k]&&!num(b,y[k]))p.push('no dice '+k);if(y.timeMod&&!b.includes(ctx.fmt(Math.abs(y.timeMod))))p.push('no dice el tiempo');if(y.dnf==='atajo'&&!/descalificación/.test(b))p.push('no dice la descalificación');}
    if(ROTO.test(b+ctx.coachEventText(e.title)+ctx.coachEventText(e.desc)))p.push('texto');
    if(p.length)mal.push(e.id+'/'+i+' '+p.join('+')+': '+b);}});
  return [!mal.length&&n>75,n+' '+mal.slice(0,5).join(' · ')];});
caso('antes de salir, también', ()=>{const mal=[];let n=0;
  for(const e of T.COACH_SALIDA_EVENTS)e.choices.forEach((c,i)=>{for(const [d,x] of ramas(c)){n++;
    let hoy=null;const g=coach({coachManana:{id:e.id},screen:'coachManana'}),a={t:g.coachTrust,r:g.coachReputation,e:g.coachEarnings,l:g.coachBodyLoad},b=ctx.coachOpcionTxt(c,e.choices.length),p=[];
    conPasa('coachSale',h=>{hoy=h;},()=>conDado(d,()=>ctx.eligeCoachManana(i)));const es=k=>(c[k]||0)+(x[k]||0);
    if(g.coachTrust-a.t!==es('trust'))p.push('confianza');if(g.coachReputation-a.r!==es('reputation'))p.push('rep');
    if(c.casa){if(hoy||g.coachRaceResults.length!==1||!g.coachRaceResults[0].baja||g.coachBodyLoad-a.l!==es('bodyLoad')||g.coachRaceIdx!==1||g.coachInjury)p.push('casa');}
    else{if(g.coachEarnings-a.e!==es('money'))p.push('dinero');if(!hoy||hoy.energia!==es('energyBoost')||hoy.piernas!==es('legBoost')||hoy.tiempo!==es('timeMod'))p.push('hoy '+JSON.stringify(hoy));}
    for(const y of [c,x]){for(const k of ['trust','legBoost','energyBoost','reputation','money','bodyLoad'])if(y[k]&&!num(b,y[k]))p.push('no dice '+k);if(y.timeMod&&!b.includes(ctx.fmt(Math.abs(y.timeMod))))p.push('no dice el tiempo');}
    if(c.casa&&!/no corre/.test(b))p.push('no dice que no corre');if(ROTO.test(b+ctx.coachEventText(e.title+e.desc)))p.push('texto');
    if(p.length)mal.push(e.id+'/'+i+' '+p.join('+')+': '+b);}});
  return [!mal.length&&n>25,n+' '+mal.slice(0,5).join(' · ')];});
caso('lo de antes de salir se nota en cómo sale, y se lee', ()=>{const f=h=>{semilla(ctx,5);const g=coach();ctx.coachSale(h);const d=g.coachRaceData;g.coachRaceAnimIdx=1;return {e:d.sale.energia,l:d.sale.piernas,t:d.segments[0].cumTime,x:texto()};};
  const a=f(),b=f({energia:0,piernas:-8,tiempo:20,dicho:'Una prueba.'});return [b.l===a.l-8&&b.t-a.t>=20&&/Una prueba\./.test(b.x),JSON.stringify([a.l,b.l,a.t,b.t])];});
caso('entre carreras: lo que dice es lo que cambia', ()=>{const mal=[];
  for(const e of T.COACH_BETWEEN_EVENTS.filter(x=>x.id in T.ENTRE_COACH))e.choices.forEach((c,i)=>{const g=coach({coachPendingEvent:e,screen:'coachEvent',coachRaceIdx:1}),a=[g.coachTrust,g.coachBodyLoad,g.coachEarnings,g.coachReputation];
    const b=limpio(html().match(/<button class="pz-opcion[\s\S]*?<\/button>/g)[i]),p=[];ctx.doCoachEventChoice(i);
    [['trust',g.coachTrust-a[0]],['bodyLoad',g.coachBodyLoad-a[1]],['money',g.coachEarnings-a[2]],['reputation',g.coachReputation-a[3]]].forEach(([k,v])=>{if(v!==(c[k]||0))p.push(k+' '+v);if(c[k]&&!num(b,c[k]))p.push('no dice '+k);});
    if(!!c.sinBloque!==g.coachSinBloque||(c.sinBloque&&!/bloque no cuenta/.test(b)))p.push('bloque');if((c.prox?.mental||0)!==(g.coachProx.mental||0)||(c.prox&&!/Mental en la próxima/.test(b)))p.push('próxima');
    if(ROTO.test(b))p.push('texto');if(p.length)mal.push(e.id+'/'+i+' '+p.join('+')+': '+b);});return [!mal.length,mal.join(' · ')];});
caso('los exámenes: el bloque siguiente no cuenta, y solo ese', ()=>{const g=coach({coachSinBloque:true,coachBodyLoad:20,screen:'coachTraining'}),s=JSON.stringify(g.coachAthlete.currentStats);ctx.doCoachTraining('volumen');const a=JSON.stringify(g.coachAthlete.currentStats)===s&&g.coachBodyLoad===20,x=texto();g.coachRaceIdx=1;ctx.doCoachTraining('volumen');return [a&&/No ha entrenado/.test(x)&&g.coachBodyLoad>20,x.slice(0,200)];});
caso('el Mental de más, en la próxima carrera y ya', ()=>{const g=coach({coachProx:{mental:5}});ctx.coachSale();const a=g.coachRaceData.st.mental;ctx.doCoachSkipRace();ctx.doCoachRaceFinish();g.coachRaceIdx=1;g.coachPendingEvent=null;ctx.coachSale();return [a===65&&g.coachRaceData.st.mental===Math.min(100,g.coachAthlete.currentStats.mental),a+' '+g.coachRaceData.st.mental];});
caso('con la confianza al máximo, lo dice', ()=>{coach({coachTrust:100});return /ya está al máximo/.test(ctx.coachOpcionTxt(CO.find(e=>e.id==='a_cara').choices[0],2));});

// De media, lo que cuesta en negativo y lo que se gana en positivo: ninguna opción es peor en todo que otra
const peores=(lista,malo)=>{const vale=o=>{const s={},suma=(x,p)=>{for(const [k,v] of Object.entries(x||{})){if(typeof v==='number')s[k]=(s[k]||0)+v*p*(malo.includes(k)?-1:1);else if(v===true||typeof v==='string'&&k==='dnf')s[k]=(s[k]||0)-p;}if(x&&x.prox)s.mental=(s.mental||0)+x.prox.mental;};suma(o,1);if(o.azar){suma(o.azar.si,o.azar.p);suma(o.azar.no,1-o.azar.p);}return s;};
  const mal=[];for(const [id,ops] of lista)ops.forEach((a,i)=>ops.forEach((b,j)=>{if(i===j)return;const x=vale(a),y=vale(b);if([...new Set([...Object.keys(x),...Object.keys(y)])].every(k=>(x[k]||0)<=(y[k]||0)))mal.push(id+': '+(a.text||i));}));return mal;};
caso('ninguna opción es peor en todo que otra', ()=>{const m=peores([...CO.map(e=>[e.id,e.choices]),...T.COACH_SALIDA_EVENTS.map(e=>[e.id,e.choices]),...T.COACH_BETWEEN_EVENTS.filter(e=>e.id in T.ENTRE_COACH).map(e=>[e.id,e.choices])],['timeMod','bodyLoad','energyCost','casa','sinBloque']).filter(x=>!/^confidence_crash: «Abandona/.test(x));return [!m.length,m.join(' · ')];});
caso('sin dinero siempre queda una salida', ()=>{const mal=[...T.COACH_SALIDA_EVENTS,...T.COACH_BETWEEN_EVENTS].filter(e=>e.choices.every(c=>c.money<0)).map(e=>e.id);coach({coachEarnings:0,coachManana:{id:'am_calcetines'},screen:'coachManana'});return [!mal.length&&/No te llega/.test(texto())&&!pulsa(/Comprar unos/)&&!!G().coachManana,mal.join()];});

console.log('\n── Entrenador: dónde y cuándo ──');
caso('todos pueden salir', ()=>{const vis=new Set();
  for(const [a,at] of T.COACH_ATHLETE_POOL.entries())for(const r of T.RACES_DB)for(const v of [45,75,98])for(const gel of [0,3]){const g=coach({coachSelectedRaces:[copia(r)],coachSeason:3,coachGels:gel,atleta:{ganadas:{[r.id]:1}}},a,v);void at;ctx.coachSale();const d=g.coachRaceData;d.rivals.find(x=>x.name===g.coachAthlete.rivalName).time=d.totalTime*1.01;
    d.segments.forEach((s,i)=>{if(s.isAid||i>=d.segments.length-1)return;for(let k=0;k<6;k++){s.isMidEvent=true;s.midEvent=null;const e=ctx.coachEventoEn(d,i);if(e)vis.add(e.id);}});}
  const f=CO.map(e=>e.id).filter(id=>!vis.has(id));return [!f.length,f.join()];});
caso('entre carreras, también', ()=>{const vis=new Set();for(const edad of [20,30])for(const carga of [10,30,60])for(let i=0;i<150;i++){const g=coach({coachBodyLoad:carga,coachRaceIdx:1,coachRaceResults:[{pos:5}],atleta:{age:edad}});ctx.generateCoachBetweenEvent();if(g.coachPendingEvent)vis.add(g.coachPendingEvent.id);}const f=Object.keys(T.ENTRE_COACH).filter(id=>!vis.has(id));return [!f.length,f.join()];});
caso('cada personalidad, lo suyo', ()=>{const S={rebelde:'a_plan',obediente:'a_hueco',quemado:'a_seguro',perfeccionista:'a_parciales',motivado:'a_ya'},mal=[];
  for(const [i,a] of T.COACH_ATHLETE_POOL.entries())for(const [p,id] of Object.entries(S)){const g=coach({},i,95);ctx.coachSale();const d=g.coachRaceData,s=d.segments[2];s.puesto=3;if(vm(`COACH_EVENTO_SI.${id}`)(d,2,s)!==(p===a.personality))mal.push(a.personality+' '+id);}return [!mal.length,mal.join()];});
function vm(c){return require('vm').runInContext(c,ctx);}
caso('uno o dos por carrera, en tramos distintos, sin avituallamiento y nunca al final', ()=>{let uno=0,dos=0,mal=0;for(const r of T.RACES_DB)for(let i=0;i<40;i++){const g=coach({coachSelectedRaces:[copia(r)]});ctx.coachSale();const S=g.coachRaceData.segments.filter(s=>s.isMidEvent);if(S.some(s=>s.isAid||s.idx===g.coachRaceData.segments.length-1))mal++;if(S.length===1)uno++;else if(S.length===2)dos++;else mal++;}return [!mal&&uno>150&&dos>150,[uno,dos,mal].join()];});
caso('lo que gana le cabe', ()=>{const g=enCarrera(),s=g.coachRaceData.segments[3];const e=CO.find(x=>x.id==='a_zapatillas');s.legs=98;const a=ctx.coachCabe(e,s);s.legs=60;return !a&&ctx.coachCabe(e,s);});
caso('«aquí ganó», donde ganó otro año', ()=>{const g=coach();ctx.coachSale();ctx.doCoachSkipRace();const d=g.coachRaceData;d.finalPos=1;d.dnfEn=null;ctx.doCoachRaceFinish();const si=y=>{g.coachSeason=y;return vm('COACH_EVENTO_SI.a_gano')({race:{id:'julio'}});};return [g.coachAthlete.ganadas.julio===1&&!si(1)&&si(2),JSON.stringify(g.coachAthlete.ganadas)];});

console.log('\n── Entrenador, jugándolo ──');
caso('«A la salida» lleva a lo de antes, y de ahí a la carrera, una vez', ()=>{const g=coach();conPasa('coachPasaSalida',()=>{g.coachManana={id:'am_tiembla'};return g.coachManana;},()=>pulsa(/A la salida/));const a=g.screen,x=texto();const ok=pulsa(/Contarle tu primera carrera/);g.coachRaceAnimIdx=1;const y=texto();return [a==='coachManana'&&/Antes de la salida/.test(x)&&/\+2 confianza, \+3 energía/i.test(x)&&ok&&g.screen==='coachRace'&&!g.coachManana&&/Le cuentas la mala\. \+2 confianza, \+3 energía\./.test(y),a+' '+g.screen+' '+y.slice(0,400)];});
caso('en una de cada tres, y si delegas no pasa nada', ()=>{let n=0;for(let i=0;i<900;i++){coach();if(ctx.coachPasaSalida())n++;}const g=coach();conDado(0,()=>pulsa(/^ ?Delegar/));return [n>250&&n<350&&!g.coachManana&&g.coachRaceResults.length===1,n+' '+g.coachRaceResults.length];});
caso('volver a casa: no corre, lo dice, y sigue la temporada', ()=>{const g=coach({coachManana:{id:'am_coche'},screen:'coachManana'});pulsa(/Nos volvemos a casa/);return [g.screen==='coachHome'&&g.coachRaceIdx===1&&/No corre/i.test(avisos.join())&&!/NaN|undefined/.test(texto()),g.screen+' '+avisos.join()];});
caso('lo de antes, a medias: se guarda, y no se esquiva saliendo', ()=>{const g=coach({coachManana:{id:'am_estreno'},screen:'coachManana'});const a=texto();ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);const b=texto();G().screen='coachHome';ctx.doCoachStartRace();void g;return [a===b&&G().screen==='coachManana',G().screen+' '+b.slice(0,200)];});
caso('en carrera: se para, se lee, se contesta y se cuenta en su tramo', ()=>{const g=enCarrera();const s=g.coachRaceData.segments[3];s.isMidEvent=true;g.coachRaceData.forzado='a_padres';g.coachRaceEventPending=ctx.coachEventoEn(g.coachRaceData,3);g.screen='coachRace';const x=texto();pulsa(/Ponerles en la curva buena/);const y=texto();return [/Han venido sus padres/.test(x)&&/Marta, tampoco/.test(x)&&/\+5 confianza, \+15 s/i.test(x)&&/Se para a darles un beso\. \+5 confianza, \+15 s\./.test(y),x.slice(-500)+' / '+y.slice(-500)];});
caso('con uno en pantalla, la partida se guarda y se abre igual', ()=>{const g=enCarrera();g.coachRaceData.segments[3].isMidEvent=true;g.coachRaceData.forzado='a_carton';g.coachRaceEventPending=ctx.coachEventoEn(g.coachRaceData,3);g.screen='coachRace';const a=texto();ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [G().coachRaceEventPending?.id==='a_carton'&&texto()===a,texto().slice(-300)];});
caso('el segundo se decide al llegar, con la carrera como va', ()=>{const g=enCarrera();const s=g.coachRaceData.segments[2];s.isMidEvent=true;const antes=s.midEvent;const e=ctx.coachEventoEn(g.coachRaceData,2);return !antes&&!!e&&ctx.coachEventoEn(g.coachRaceData,2)===e;});

// ── Club ────────────────────────────────
const corredor=(id,v,o={})=>({id,name:o.name||{a:'Ane Urkiza',b:'Beñat Larrondo',c:'Itziar Lizaso',d:'Telmo Ibargoien'}[id]||id,flag:'🇪🇸',spec:'todoterreno',age:27,potential:'medio',personality:'obediente',salary:100,currentSalary:100,role:'normal',bio:'',seasonsInClub:2,stats:{resistencia:v,velocidad:v,subida:v,bajada:v},...o});
function club(o={},v=70){
  for(const k in mem)delete mem[k];avisos.length=0;const g=T.freshState();Object.assign(g,{gameMode:'club',_saveSlot:0,screen:'clubHub'});T.setG(g);
  const d=g.clubModeData=ctx.initClubModeData('Mi club','montanero','comercial','equilibrado');
  Object.assign(d,{reputacion:50,socios:50,cohesion:50,presupuesto:20000,plantilla:['a','b','c','d'].map(x=>corredor(x,v)),pendingEvent:null},o);
  d.curso={paso:0,mitad:false,llevan:{},forma:{},tacticas:{},parada:null,suceso:null,antes:{},toca:{},hoy:null,juntos:null,solos:false,rep:d.reputacion,socios:d.socios};d.cuentas={sueldos:0,staff:0};
  return d;
}
const CL=Object.entries(T.EVENTOS_CLUB),saca=(id,o,v)=>{const d=club(o,v);ctx.devSacaSucesoClub(id);return d;};
console.log('\n── Club: el botón dice lo que hace ──');
caso('12 antes de salir, 21 después y más de cincuenta frases', ()=>{const a=CL.filter(([,e])=>e[2].antes).length,f=Object.keys(T.FRASES_CLUB).length;return [a===12&&CL.length===33&&f>=50,a+' '+CL.length+' '+f];});
caso('cada opción hace lo que dice, y nada más', ()=>{const mal=[];let n=0;
  for(const [id,[,,,ops]] of CL)ops.forEach(([,o],i)=>{for(const [dado,x] of ramas(o)){n++;semilla(ctx,n);
    const d=saca(id),s=copia(d.curso.suceso),m=ctx.montaClub(d),b=limpio(m.choices[i].ef),p=[];const R=()=>d.seasonResults.filter(r=>r.race.id===s.race);
    const premios=()=>R().reduce((a,r)=>a+r.prize,0),a={r:d.reputacion,s:d.socios,c:d.cohesion,e:d.presupuesto,pr:premios()},es=k=>(o[k]||0)+(x[k]||0),apuntado=q=>!!q&&(d.calAssignments[q]||[]).includes(s.quien);
    const antes={hoy:apuntado(s.race),sig:apuntado(s.sig),otra:apuntado(s.otra),pos:R().find(r=>r.runner.id===s.quien)?.pos};
    conPasa('clubAvanza',()=>{},()=>conDado(dado,()=>ctx.doClubSuceso(i)));
    if(d.reputacion-a.r!==es('repDelta'))p.push('rep '+(d.reputacion-a.r));if(d.socios-a.s!==es('sociosDelta'))p.push('socios');if(d.cohesion-a.c!==es('cohesionDelta'))p.push('cohesión '+(d.cohesion-a.c));
    const dinero=es('income')-es('cost');if(d.presupuesto-a.e!==dinero+premios()-a.pr)p.push('dinero '+(d.presupuesto-a.e));if((d.cuentas.sucesos||0)!==dinero)p.push('al balance '+d.cuentas.sucesos);
    if((d.curso.hoy?.rinde||0)!==es('rinde'))p.push('rinde');if(!!d.curso.juntos!==!!o.juntos)p.push('juntos');if(!!d.curso.toca[s.quien]!==!!(o.tocado||x.tocado))p.push('molestias');
    if((antes.hoy&&!apuntado(s.race))!==!!o.nocorre)p.push('no corre');if((antes.sig&&!apuntado(s.sig))!==!!o.descansa)p.push('descansa');if((!antes.otra&&apuntado(s.otra))!==!!o.apunta)p.push('apunta');if((d.reserva||[]).length!==(o.juvenil?1:0))p.push('juvenil');
    if(o.mitad&&(premios()!==Math.round(a.pr/2)||!a.pr))p.push('mitad '+premios());if(o.quitaPuesto){const r=R().find(z=>z.runner.id===s.quien);if(r.pos!==r.de||r.prize||!r.fuera)p.push('puesto');}else if(R().find(r=>r.runner.id===s.quien)?.pos!==antes.pos)p.push('puesto de más');
    for(const y of [o,x])for(const k of ['repDelta','sociosDelta','cohesionDelta','cost','income','rinde'])if(y[k]&&!num(b,y[k]))p.push('no dice '+k);
    for(const [k,re] of [['nocorre',/no corre/],['juntos',/ni el puesto ni el premio/],['descansa',/se salta/],['apunta',/ corre /],['juvenil',/juveniles/],['quitaPuesto',/pierde el puesto/],['mitad',/se queda €/]])if(o[k]&&!re.test(b))p.push('no dice '+k);
    if((o.tocado||x.tocado)&&!/con molestias/.test(b))p.push('no dice molestias');
    if(ROTO.test(b+m.title+m.desc+m.choices[i].text+avisos.join())||[['quien',/{quien}/],['otro',/{otro}/]].some(([k,re])=>re.test(JSON.stringify(T.EVENTOS_CLUB[id]))&&!s[k]))p.push('texto '+m.title+' '+m.desc+' '+avisos.join());if(d.curso.suceso)p.push('sigue pendiente');
    if(p.length)mal.push(id+'/'+i+' '+p.join('+')+': '+b);}});
  return [!mal.length&&n>70,n+' '+mal.slice(0,5).join(' · ')];});
caso('ninguna opción es peor en todo que otra', ()=>{const signo={nocorre:-1,tocado:-1,descansa:-1,quitaPuesto:-1,juntos:-1,mitad:-1,juvenil:1,apunta:-1};const m=peores(CL.map(([id,e])=>[id,e[3].map(([text,o])=>{const y=x=>x&&Object.fromEntries(Object.entries(x).map(([k,v])=>[k,k in signo?signo[k]:v]));return {...y(o),text,...(o.azar?{azar:{...o.azar,si:y(o.azar.si),no:y(o.azar.no)}}:{})};})]),['cost']);return [!m.length,m.join(' · ')];});
caso('en números rojos siempre queda una salida', ()=>{const mal=CL.filter(([,e])=>e[3].every(([,o])=>o.cost>0)).map(([id])=>id);const d=saca('ca_camisetas',{presupuesto:-500});const x=texto();ctx.doClubSuceso(1);return [!mal.length&&/Sin fondos/.test(x)&&!!d.curso.suceso,mal.join()+x.slice(0,300)];});

console.log('\n── Club: dónde y cuándo ──');
caso('todos pueden salir', ()=>{const f=CL.map(([id])=>id).filter(id=>{try{saca(id);return D().curso.suceso?.id!==id;}catch(e){return true;}});return [!f.length,f.join()];});
caso('y todas las frases, con su nombre', ()=>{const vis=new Set(),mal=[];
  for(const race of T.CLUB_RACES)for(const pos of [[1,2,30],[5,6,33],[3,18,0],[0,0,0],[25,26,34]])for(const p of Object.keys(T.PERSONALITY_LABEL)){const d=club({});d.plantilla.forEach((r,i)=>{r.personality=p;r.role=i===0?'capitan':'normal';r.age=[20,36,28,30][i];r.seasonsInClub=i===2?0:2;});
    d.calAssignments[race.id]=['a','b','c'];d.reputacion=99;d.socios=200;const van=ctx.clubApuntados(race,d),R=ctx.clubCorre(race,van,d,{});R.forEach((r,i)=>{r.dnf=!pos[i];r.pos=pos[i]?Math.min(pos[i],r.de):99;});ctx.clubPagaPremio(race,R);d.seasonResults=R;van.forEach((r,i)=>{d.curso.llevan[r.id]=i===1?5:1;});
    const e=ctx.clubEntorno(d,race);ctx.clubEncajan(T.FRASES_CLUB,e,x=>x[1]).forEach(x=>{vis.add(x.id);const y=ctx.clubNombra(d,ctx.clubReparte(x,e),e)(T.FRASES_CLUB[x.id][0]);if(ROTO.test(y)||/alguien/.test(y))mal.push(x.id+': '+y);});}
  const f=Object.keys(T.FRASES_CLUB).filter(id=>!vis.has(id));return [!f.length&&!mal.length,f.join()+' '+[...new Set(mal)].slice(0,4).join(' · ')];});
caso('«la última» solo de quien se retira y ya no corre más', ()=>{const f=(ultima,mas)=>{const d=club();d.plantilla[2].ultima=ultima;const [r1,r2]=T.CLUB_RACES.filter(r=>ctx.clubAbierta(r,d));d.calAssignments={[r1.id]:['a','c'],[r2.id]:mas?['c']:['a']};return ctx.candidatosClub(ctx.clubEntorno(d,r1),true).some(x=>x.id==='ca_despide');};return f(true,false)&&!f(true,true)&&!f(false,false);});

console.log('\n── Club, jugándolo ──');
const todas=(d,ids)=>T.CLUB_RACES.forEach(r=>{d.calAssignments[r.id]=[...(ids||['a','b','c'])];});
const empieza=(o,v)=>{const d=club(o,v);d.curso=null;todas(d);ctx.doClubSimulateSeason();return d;};
caso('la temporada se para, se decide y sigue por donde iba', ()=>{let d;conPasa('clubPasaAlgo',(d2,r,antes)=>{if(antes||r.id!=='clr2'||d2.curso.solos)return false;const e=ctx.clubEntorno(d2,r);d2.curso.suceso=ctx.clubSucesoDe(ctx.candidatosClub(e,false).find(x=>x.id==='cd_perro'),e);d2.curso.parada={tipo:'suceso',race:r.id};return true;},()=>{d=empieza();ctx.doClubSimSigue(true);});
  const a=[G().screen,d.seasonResults.length,d.curso.paso],x=texto();const ok=conPasa('clubPasaAlgo',()=>false,()=>pulsa(/Que viaje con vosotros/));return [a[0]==='clubParada'&&a[1]===6&&/Después de la carrera/.test(x)&&/Un perro en la furgoneta/.test(x)&&ok&&d.seasonResults.length>6&&new Set(d.seasonResults.map(r=>r.race.id+r.runner.id)).size===d.seasonResults.length,a.join()+' '+d.seasonResults.length+' '+x.slice(0,300)];});
caso('antes de una grande, primero lo que pasa y después cómo salen', ()=>{const d=club({reputacion:85,socios:90});d.curso=null;todas(d);let n=0;conPasa('clubPasaAlgo',(d2,r,antes)=>{if(!antes||r.id!=='clr10'||d2.curso.antes.clr10)return false;n++;d2.curso.antes.clr10=true;const e=ctx.clubEntorno(d2,r);d2.curso.suceso=ctx.clubSucesoDe(ctx.candidatosClub(e,true).find(x=>x.id==='ca_charla'),e);d2.curso.parada={tipo:'suceso',race:r.id};return true;},()=>{ctx.doClubSimulateSeason();ctx.doClubSimSigue(true);const x=d.curso.parada.tipo;pulsa(/Recordarles a qué/);T.ok=[x,d.curso.parada.tipo,d.curso.hoy.rinde,/Cómo salen/.test(texto())];});return [n===1&&T.ok.join()==='suceso,grande,2,true',n+' '+T.ok.join()];});
caso('lo que rinden hoy es solo hoy', ()=>{const d=club();d.curso.hoy={race:'clr1',rinde:-2};const r=d.plantilla[0],f=id=>ctx.clubRendimiento(r,T.CLUB_RACES.find(x=>x.id===id),d,0),a=f('clr1'),b=f('clr2');d.curso.hoy=null;return Math.abs(a-(f('clr1')-2*1))<1e-9&&b===f('clr2');});
caso('las molestias se pagan en la próxima que corra, y en ninguna más', ()=>{const d=club();todas(d);d.curso.toca.a=true;const a=ctx.clubForma(d,'a');conPasa('clubPasaAlgo',()=>false,()=>ctx.clubAvanza(d));return [a===T.CLUB_FORMA.tocado&&!d.curso.toca.a,a];});
caso('avisar al juez: pierde el puesto, y el premio pasa al siguiente de los vuestros', ()=>{const d=club();const race=T.CLUB_RACES[0];d.calAssignments[race.id]=['a','b'];const R=ctx.clubCorre(race,ctx.clubApuntados(race,d),d,{});Object.assign(R[0],{pos:1,dnf:false});Object.assign(R[1],{pos:3,dnf:false});ctx.clubPagaPremio(race,R);d.seasonResults=R;d.presupuesto=1000;d.curso.suceso={id:'cd_atajo',race:race.id,quien:'a',otro:'b'};const a=R[0].prize;conPasa('clubAvanza',()=>{},()=>ctx.doClubSuceso(0));
  return [a===300&&R[0].prize===0&&R[1].pos===2&&R[1].prize===180&&d.presupuesto===880,JSON.stringify([a,R[0].pos,R[1].pos,R[1].prize,d.presupuesto])];});
caso('correrla juntos: llegan todos, y no cuenta para nada', ()=>{const d=club();d.calAssignments.clr1=['a','b','c'];d.curso.juntos='clr1';conPasa('clubPasaAlgo',()=>false,()=>ctx.clubAvanza(d));const R=d.seasonResults.filter(r=>r.race.id==='clr1');G().screen='clubSimulate';G()._clubSimIdx=0;const x=texto();return [R.length===3&&R.every(r=>!r.dnf&&!r.prize&&r.pos===r.de)&&/Juntos/.test(x)&&!R.some(r=>r.frase),x.slice(0,300)];});
caso('perder un punto no cierra la carrera a la que ya ibais', ()=>{const d=club({reputacion:45,socios:30}),r=T.CLUB_RACES.find(x=>x.id==='clr4');d.reputacion=44;const a=ctx.clubAbierta(r,d);d.curso=null;return a&&!ctx.clubAbierta(r,d);});
caso('el chaval de la bicicleta sale en los juveniles del año siguiente, una vez', ()=>{const d=saca('cd_chaval');ctx.doClubSuceso(1);const n=d.reserva[0].name;ctx.clubAbreTemporada(d);const a=d.juveniles.some(r=>r.name===n&&r.age===17);ctx.clubAbreTemporada(d);return a&&!d.juveniles.some(r=>r.name===n);});
caso('cada carrera lleva su frase, o algo que decidir', ()=>{let con=0,n=0,dec=0;for(let i=1;i<=12;i++){semilla(ctx,i);const d=empieza();let p=0;while(d.curso&&p++<40){const x=d.curso.parada;if(x.tipo==='suceso'){if(d.seasonResults.some(r=>r.race.id===x.race))dec++;ctx.doClubSuceso(ctx.montaClub(d).choices.find(c=>!c.no).i);}else if(x.tipo==='grande')ctx.doClubTactica('ritmo');else ctx.doClubSigueTemporada();}
    const ids=[...new Set(d.seasonResults.map(r=>r.race.id))];n+=ids.length;con+=ids.filter(id=>d.seasonResults.some(r=>r.race.id===id&&r.frase)).length;}return [n>60&&con+dec>=n-1&&dec>5,`${con} frases y ${dec} decisiones en ${n}`];});
caso('y se lee en su pantalla', ()=>{const d=conPasa('clubPasaAlgo',()=>false,()=>empieza());G()._clubSimIdx=0;const f=d.seasonResults.find(r=>r.race.id==='clr1'&&r.frase).frase;return [texto().includes(f),f];});
caso('«que sigan sin mí»: nada que decidir', ()=>{const d=conPasa('clubPasaAlgo',()=>false,()=>empieza());conDado(0.01,()=>ctx.doClubHastaElFinal());return d.seasonSimulated&&!d.curso;});
caso('el balance dice lo que costaron los imprevistos, y cuadra', ()=>{const d=conPasa('clubPasaAlgo',()=>false,()=>{const x=empieza();ctx.doClubHastaElFinal();return x;});const a=ctx.clubSeasonClosing(d).netBalance;d.cuentas.sucesos=-90;G().screen='clubSeasonEnd';const x=texto();return [ctx.clubSeasonClosing(d).netBalance===a-90&&/Imprevistos en las carreras −€90/.test(x),x.slice(0,700)];});
caso('con uno a medias, la partida se guarda y se abre igual', ()=>{const f=id=>{saca(id);const a=texto();ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);const b=texto();const m=conPasa('clubPasaAlgo',()=>false,()=>{ctx.doClubSuceso(0);return !D().curso?.suceso;});return a===b&&m;};return [f('ca_fiebre')&&f('cd_atajo'),texto().slice(0,300)];});
caso('una temporada a medias de antes de la v141 sigue', ()=>{const d=club();todas(d);d.curso={paso:2,mitad:false,llevan:{},forma:{},tacticas:{},parada:null};ctx.clubAvanza(d);return !!d.curso||d.seasonSimulated;});

console.log('\n── Que no se repitan ──');
{
  const S=require('./simula-eventos.js'),C=S.JUEGA.entrenador(12),K=S.JUEGA.clubCarrera(8),pc=x=>Math.round(x*100)+' %';
  const mira=(n,L,v,de,a,tope)=>{const m=S.mide(L,v);caso(`${n} (${m.porCarrera.toFixed(2)} por carrera; el más visto, ${pc(m.top[0].parte)})`, ()=>[m.repite===0&&m.porCarrera>=de&&m.porCarrera<=a&&m.top[0].parte<=tope,m.repite+' '+m.top[0].id]);};
  mira('Entrenador, en carrera: nada de las tres anteriores',C.carrera,3,1.3,1.65,0.09);
  mira('antes de salir: una de cada tres',C.salida,3,0.26,0.42,0.06);
  mira('Club, algo que decidir: una de cada tres, y nada de las nueve anteriores',K.decide,9,0.28,0.42,0.06);
  mira('la frase, en las demás: nada de las veinticinco anteriores',K.frases,25,0.6,0.85,0.06);
}
t.done('LO QUE PASA CON TU ATLETA Y CON TU CLUB');
