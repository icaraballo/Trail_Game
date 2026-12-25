// Los eventos no se repiten (v136, RC-216): la memoria, el sorteo y las varias formas de contar lo mismo.
//   node tests/eventos.js
// Las cifras de aquí son topes flojos, para que salte si algo se rompe; las buenas las enseña tests/simula-eventos.js.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','EXPRESS_CUANDO','MID_TEXTOS','MISMO_TEMA','MEMORIA_EVENTOS','BETWEEN_EVENTS','MONTHLY_EVENTS_POOL','ANIMO','ENTRE_PROB','SPONSORS_DB','CLUBS']);
const t=scorer();semilla(ctx,136);const pinta=domStub(ctx),render=ctx.render;for(const f of ['render','showToast'])ctx[f]=()=>{};ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x)),pc=x=>Math.round(x*100)+' %';
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const carrera=id=>copia([...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()].find(r=>r.id===id));
const enSalida=(id,o={})=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,followers:900,preRaceNutrition:'nada',selectedRaces:[carrera(id)]},o);g.runner.name='Ane';T.setG(g);ctx.initRace();g.screen='segment';return g;};
const nueva=()=>{T.setG(T.freshState());return G();};
const lista=n=>Array.from({length:n},(_,i)=>({id:'e'+i}));
const conDado=(v,f)=>{const r=ctx.Math.random;ctx.Math.random=()=>v;try{return f();}finally{ctx.Math.random=r;}};

console.log('\n── La memoria ──');
{
  caso('con de sobra, nada vuelve en doce veces', ()=>{nueva();const L=lista(20),ult={};let mal=0;for(let v=1;v<=300;v++){ctx.pasaVez('x');const e=ctx.sorteaEvento('x',L);if(ult[e.id]&&v-ult[e.id]<=T.MEMORIA_EVENTOS)mal++;ult[e.id]=v;}return [!mal&&Object.keys(ult).length===20,mal];});
  caso('en la misma carrera, nunca dos veces lo mismo', ()=>{nueva();ctx.pasaVez('x');const L=lista(3),v=[1,2,3,4].map(()=>ctx.sorteaEvento('x',L)?.id);return [new Set(v.slice(0,3)).size===3&&v[3]===undefined,v.join()];});
  caso('si no queda nada nuevo, vuelve de lo más antiguo', ()=>{nueva();const L=lista(6),ult={};let mal=0;for(let v=1;v<=200;v++){ctx.pasaVez('x');const e=ctx.sorteaEvento('x',L);if(ult[e.id]&&v-ult[e.id]<4)mal++;ult[e.id]=v;}return [!mal,mal];});
  caso('y no siempre en el mismo orden', ()=>{nueva();const L=lista(4),v=[];for(let i=0;i<60;i++){ctx.pasaVez('x');v.push(ctx.sorteaEvento('x',L).id);}let igual=0;for(let i=4;i<60;i++)if(v[i]===v[i-4])igual++;return [igual<45,igual+' de 56'];});
  caso('en carrera, mejor nada que lo de las tres últimas', ()=>{nueva();const L=[{id:'a'}],v=[];for(let i=0;i<8;i++){ctx.pasaVez('carrera');v.push(ctx.sorteaEvento('carrera',L)?1:0);}return [v.join('')==='10001000',v.join('')];});
  caso('lo que más pesa sale más', ()=>{let a=0;for(let i=0;i<2000;i++){nueva();ctx.pasaVez('x');if(ctx.sorteaEvento('x',[{id:'a',peso:3},{id:'b',peso:1}]).id==='a')a++;}return [a>1400&&a<1600,a];});
  caso('se guarda en la partida', ()=>{const g=enSalida('sierra');for(let i=0;i<5;i++){ctx.pasaVez('carrera');ctx.sorteaEvento('carrera',lista(9));}ctx.sorteaTexto('carrera','friends_cheer',[0,1,2]);const a=JSON.stringify(g.memoria);ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [JSON.stringify(G().memoria)===a&&a.length>60,JSON.stringify(G().memoria)];});
  caso('una partida sin ella, o con ella rota, sigue', ()=>['',null,{carrera:null},{carrera:{vez:3}}].every(m=>{nueva().memoria=m;ctx.pasaVez('carrera');return ctx.haceQueSalio('carrera','a')===Infinity&&ctx.sorteaEvento('carrera',lista(2))&&G().memoria.carrera.vez>=1;}));
  caso('el panel pregunta y no cambia nada', ()=>{const g=enSalida('sierra',{gameMode:'expres'});g.seg=5;const a=JSON.stringify(g);const L=ctx.devEligibleNow();return [L.length>5&&JSON.stringify(G())===a&&L.every(e=>e.title&&e.sys),L.length];});
}

console.log('\n── Varias formas de contarlo ──');
{
  const formas=Object.entries(T.MID_TEXTOS);
  caso('ocho eventos, y «Han venido a verte», de ocho maneras', ()=>[formas.length===8&&T.MID_TEXTOS.friends_cheer.length===8&&formas.every(([,L])=>L.length>=3),formas.map(([k,L])=>k+' '+L.length).join()]);
  caso('todas se leen enteras y ninguna es igual a otra', ()=>{enSalida('sierra').seg=4;const v=formas.flatMap(([id,L])=>L.map((f,n)=>{const e=T.CLASSIC_MID_RACE_EVENTS[id].build({...ctx.entornoDeCarrera(),texto:n});return e.title+' · '+e.desc;}));return [new Set(v).size===v.length&&!v.some(x=>/[{}]|undefined|NaN/.test(x)),v.find(x=>/[{}]|undefined|NaN/.test(x))];});
  caso('las opciones no cambian con la forma', ()=>{enSalida('sierra');return formas.every(([id,L])=>new Set(L.map((f,n)=>JSON.stringify(T.CLASSIC_MID_RACE_EVENTS[id].build({texto:n}).choices))).size===1);});
  caso('ninguna vuelve hasta que han salido todas', ()=>{nueva();let mal=0;for(let r=0;r<5;r++){const v=[];for(let i=0;i<8;i++)v.push(ctx.sorteaTexto('carrera','x',[0,1,2,3,4,5,6,7]));if(new Set(v).size!==8)mal++;}return [!mal,mal];});
  caso('ni dos veces seguidas al empezar otra ronda', ()=>{nueva();let ant=null,mal=0;for(let i=0;i<300;i++){const n=ctx.sorteaTexto('carrera','x',[0,1,2]);if(n===ant)mal++;ant=n;}return [!mal,mal];});
  caso('el bidón, solo donde pudo quedarse', ()=>{const g=enSalida('sierra'),[,b,m]=T.MID_TEXTOS.empty_aid,e=s=>{g.seg=s;return ctx.entornoDeCarrera();},segs=g.selectedRaces[0].segs,p=segs.findIndex(s=>s.aid),q=segs.findIndex(s=>s.type==='descent'),k=segs.findIndex(s=>s.type==='climb');return !m[2](e(p))&&m[2](e(p+1))&&b[2](e(q+1))&&!b[2](e(k+1));});
  caso('sin trabajo no vienen los del trabajo', ()=>{const g=enSalida('sierra'),f=T.MID_TEXTOS.friends_cheer[1][2],j=x=>({1:x,2:x,3:x,4:x});g.workByQuarter=j(100);const a=f();g.workByQuarter=j(0);const b=f();g.gameMode='expres';g.workByQuarter=j(100);return [a&&!b&&!f(),[a,b,f()].join()];});
}

console.log('\n── El sorteo de cada modo ──');
{
  caso('primero si pasa algo: con el dado alto, nada', ()=>{const g=enSalida('sierra');g.seg=4;g.tormentaKm=null;return conDado(0.95,()=>ctx.checkMidRaceEvents())===null;});
  caso('la tormenta va aparte: llega aunque el dado diga que no', ()=>{const g=enSalida('sierra');g.seg=5;g.tormentaKm=1;return conDado(0.95,()=>ctx.checkMidRaceEvents())?.id==='storm';});
  caso('lo propio de aquí pesa el doble', ()=>{const g=enSalida('sierra');Object.assign(g,{tormentaKm:null,terrainCondition:{id:'barro'},seg:4});const L=ctx.candidatosEnCarrera(ctx.entornoDeCarrera()),p=id=>L.find(e=>e.evento===id)?.peso;return [p('mud_fall')===2&&p('dog_fan')===1,JSON.stringify(L.map(e=>[e.evento,e.peso]))];});
  caso('todos los de Exprés tienen cuándo, y no sobra ninguno', ()=>{const a=[...T.EXPRESS_TIMED_EVENTS,...T.EXPRESS_NARRATIVE_EVENTS].map(e=>e.id).sort().join(),b=Object.keys(T.EXPRESS_CUANDO).sort().join();return a===b;});
  caso('lo que cuenta lo mismo se recuerda junto', ()=>{const g=enSalida('sierra',{gameMode:'expres'});g.seg=4;ctx.recuerdaEvento('carrera',T.MISMO_TEMA.xn_goat);const L=ctx.eventosQueTocan('carrera',ctx.candidatosEnCarrera(ctx.entornoDeCarrera())).map(e=>e.evento);return !L.includes('xn_goat')&&!L.includes('trail_blocked')&&L.length>0;});
  // Partidas enteras: lo que se repite y lo que sale por carrera
  const {JUEGA,mide}=require('./simula-eventos.js');
  const mira=(nombre,L,v,{repite,de,a,tope},fuera)=>caso(nombre, ()=>{const m=mide(L,v);
    return [m.repite<=repite&&m.porCarrera>=de&&m.porCarrera<=a&&m.top[0].parte<=tope&&!(fuera&&fuera(m)),`repite ${pc(m.repite)} · ${m.porCarrera.toFixed(2)} por vez · ${m.top[0].id} ${pc(m.top[0].parte)}`];});
  const c=JUEGA.clasico(8);
  mira('Clásico: menos de 1 de cada 20 con algo de las tres anteriores, y 2 por carrera',c.carrera,3,{repite:0.05,de:1.8,a:2.6,tope:0.22});
  mira('Clásico, entre carreras: nunca el mismo dos veces seguidas',c.entre,1,{repite:0,de:1,a:1,tope:0.3});
  mira('Exprés: menos de 1 de cada 20 repite de la anterior, y 3 por carrera',JUEGA.expres(60),1,{repite:0.05,de:2.7,a:3.5,tope:0.25});
  mira('Canicross: menos de 1 de cada 10 repite de la anterior',JUEGA.canicross(12),1,{repite:0.1,de:2.4,a:3.1,tope:0.35});
  const e=JUEGA.entrenador(12);
  mira('Entrenador: uno por carrera, y ninguno de las tres anteriores',e.carrera,3,{repite:0.05,de:0.95,a:1.05,tope:0.2});
  mira('Entrenador, entre carreras: siete de cada diez veces',e.entre,3,{repite:0.05,de:0.6,a:0.8,tope:0.12});
  mira('Club: tampoco',JUEGA.club(12),3,{repite:0.05,de:0.5,a:0.8,tope:0.2});
  caso('en el cierre del año, tampoco el de otro año', ()=>{const g=nueva(),ant={};g.gameMode='medio';let mal=0,n=0;for(let y=1;y<=15;y++){g.monthlyEvents=[];ctx.generateMonthlyEvents();for(const x of g.monthlyEvents){if(x._isPromotion)continue;n++;if(ant[x.id]&&y-ant[x.id]<=T.MEMORIA_EVENTOS)mal++;ant[x.id]=y;}}return [n>3&&!mal,mal+' de '+n];});
}

console.log('\n── El ánimo ──');
{
  const con=a=>{const g=nueva();g.gameMode='medio';g.animo=a;return g;},R=(pos,o={})=>({pos,dnf:false,all:Array(15).fill(0),...o});
  const corre=(...L)=>{for(const r of L){G().raceResults.push(r);ctx.animoTrasCarrera(r);}return G().animo;};
  caso('en carrera, de −6 a +6; en el entreno, un 5 % como mucho', ()=>{const v=[0,30,60,90,100].map(a=>{con(a);return [ctx.animoMental(),+ctx.animoEntreno().toFixed(3)].join('/');});return [v.join(' ')==='-6/0.95 -6/0.95 0/1 6/1.05 6/1.05',v.join(' ')];});
  caso('cada frase dice algo distinto, y ninguna es una cifra', ()=>{const v=T.ANIMO.frases.map(([a])=>{con(a);return ctx.animoFrase().txt;});return new Set(v).size===5&&!v.some(x=>/\d/.test(x));});
  caso('ganar anima y el último puesto desanima', ()=>{con(60);const a=corre(R(1));con(60);const b=corre(R(15));con(60);const x=corre(R(null,{dnf:true,dnfReason:'abandono',pos:null}));return [a>60&&b<52&&x<52,[a,b,x].join()];});
  caso('estar de baja no desanima: solo pasa el tiempo', ()=>{con(80);const a=corre(R(null,{dnf:true,dnfReason:'lesion',pos:null}));return [a<80&&a>60,a];});
  caso('correr con mucha carga, un poco', ()=>{con(60).bodyLoad=95;const a=corre(R(5));con(60).bodyLoad=10;return a<corre(R(5));});
  caso('perdiendo siempre se sale del bajón', ()=>{let sale=0,min=100;for(let i=0;i<30;i++){const g=con(60);let r=0;for(let y=0;y<15;y++){g.raceResults=[];for(let k=0;k<6;k++){corre(R(14));ctx.pasaVez('entre');if(ctx.Math.random()<0.65){const e=ctx.sorteaEvento('entre',ctx.candidatosEntre()),m=e&&ctx.montaEntre(e.id),o=m&&m.choices.filter(x=>!x.effect).sort((a,b)=>(b.animo||0)-(a.animo||0))[0];if(o)ctx.aplicaEntre(o);}min=Math.min(min,g.animo);if(g.animo<T.ANIMO.bajo)r=1;else if(r){sale++;r=0;}}ctx.animoVuelve(0.5);}}return [sale/30>5&&min>20,(sale/30).toFixed(1)+' veces · mínimo '+min.toFixed(0)];});
  caso('se ve entre carreras, en la víspera, en Exprés y al planificar, sin la cifra', ()=>{const mal=[];for(const [s,modo] of [['betweenManage','medio'],['preRacePrep','medio'],['expresPrep','expres'],['training','medio']]){const g=enSalida('abril',{gameMode:modo});g.selectedRaces=[carrera('abril'),carrera('octubre')];g.animo=37;g.screen=s;const a=JSON.stringify(g),x=pinta(render).replace(/<[^>]*>/g,' ');if(!/Te cuesta salir de casa/.test(x)||/\b37\b/.test(x)||JSON.stringify(G())!==a)mal.push(s);}return [!mal.length,mal.join()];});
  caso('y en la previa, con lo que hace', ()=>{const g=enSalida('abril',{animo:90});g.screen='preRace';const x=pinta(render);return /Te levantas antes que el despertador\.<\/b> \+6 Mental/.test(x);});
  caso('el invierno lo deja a medio camino', ()=>{con(40);ctx.animoVuelve(0.5);return G().animo===50;});
}

console.log('\n── Lo que pasa entre carreras ──');
{
  const E=T.BETWEEN_EVENTS,nuevos=E.filter(e=>!e.choices[0].effect);
  const en=(o={})=>{const g=enSalida('abril',{gameMode:'medio',bodyLoad:40,followers:1000,...o});g.selectedRaces=[carrera('pinar'),carrera('abril')];g.currentRaceIdx=1;g.raceResults=o.raceResults||[];g.screen='betweenRace';g.proxima={};g.trainingEff=1;return g;};
  const lados=o=>o.azar?[[0,{...o.azar.si}],[0.999,{...o.azar.no}]]:[[0.5,{}]];
  caso('son 43 nuevos, y los cuatro de siempre', ()=>[nuevos.length===43&&E.length===47&&new Set(E.map(e=>e.id)).size===47,nuevos.length+' '+E.length]);
  caso('cada opción hace lo que dice su botón, y nada más', ()=>{const mal=[];
    for(const e of nuevos)e.choices.forEach((o,i)=>{for(const [dado,x] of lados(o)){const g=en({animo:50});g.pendingEvent=ctx.montaEntre(e.id);const d=g.pendingEvent.choices[i].text,a={m:g.money,s:g.followers,c:g.bodyLoad};
      const goNext=ctx.goNextRace;ctx.goNextRace=()=>{};try{conDado(dado,()=>ctx.handleEv(e.id,i));}finally{ctx.goNextRace=goNext;}
      const sum=k=>(o[k]||0)+(x[k]||0),px={};for(const p of [o.prox,x.prox])for(const [k,v] of Object.entries(p||{}))px[k]=(px[k]||0)+v;
      const ok=g.money-a.m===sum('gana')-(o.cost||0)&&g.followers-a.s===sum('seg')&&g.bodyLoad-a.c===Math.max(-40,sum('carga'))&&g.animo-50===sum('animo')&&Math.abs(g.trainingEff-(o.bloque||1))<1e-9&&JSON.stringify(g.proxima)===JSON.stringify(px)&&g.pendingEvent===null;
      const nums=[o.cost,sum('gana'),Math.abs(sum('seg')),Math.abs(sum('carga')),o.bloque&&Math.round(o.bloque*100),...Object.values(px).map(Math.abs)].filter(Boolean);
      if(!ok||nums.some(n=>!new RegExp('(^|\\D)'+n+'(\\D|$)').test(d))||(sum('animo')>0&&!/te anima/.test(d))||(sum('animo')<0&&!/te desanima/.test(d))||/undefined|NaN/.test(d))mal.push(e.id+'/'+i+': '+d);}});
    return [!mal.length,mal.slice(0,4).join(' · ')];});
  caso('ninguna opción es peor en todo que otra', ()=>{const v=o=>{const s=(x,p=1)=>({animo:(x.animo||0)*p,din:((x.gana||0)-(x.cost||0))*p,seg:(x.seg||0)*p,des:-(x.carga||0)*p,blq:((x.bloque||1)-1)*p,...Object.fromEntries(['energia','piernas','agua','velocidad','subida','bajada','resistencia','mental'].map(k=>[k,(x.prox?.[k]||0)*p]))});
      const a=s(o);if(o.azar)for(const [x,p] of [[o.azar.si,o.azar.p],[o.azar.no,1-o.azar.p]]){const b=s(x,p);for(const k in a)a[k]+=b[k];}return a;};
    const mal=nuevos.flatMap(e=>e.choices.flatMap((o,i)=>e.choices.filter((q,j)=>j!==i&&Object.keys(v(o)).every(k=>v(o)[k]<=v(q)[k])).map(()=>e.id+': '+o.text)));return [!mal.length,mal.join(' · ')];});
  caso('todos pueden salir', ()=>{const vis=new Set(),sit=[];
    for(const mes of ['febrero','abril','julio','octubre','diciembre'])for(const o of [{},{animo:30},{raceResults:[{pos:15,dnf:false,all:Array(15).fill(0)}]},{raceResults:[{pos:1,dnf:false,all:Array(15).fill(0)}]},{sponsors:{ropa:T.SPONSORS_DB.find(s=>s.cat==='ropa')}}])sit.push([mes,o]);
    for(const [mes,o] of sit){const g=en(o);g.selectedRaces[1]=carrera(mes);ctx.recuerdaEvento('entre','e_sin_club');ctx.candidatosEntre().forEach(e=>vis.add(e.id));}
    const f=E.map(e=>e.id).filter(id=>!vis.has(id));return [!f.length,f.join()];});
  caso('el jueves, solo después de no encontrar club', ()=>{en();const a=ctx.candidatosEntre().some(e=>e.id==='e_jueves');ctx.recuerdaEvento('entre','e_sin_club');const b=ctx.candidatosEntre().some(e=>e.id==='e_jueves');G().club=T.CLUBS[1];return !a&&b&&!ctx.candidatosEntre().some(e=>/e_jueves|e_sin_club/.test(e.id));});
  caso('los del bajón, solo en el bajón', ()=>{const n=a=>{en({animo:a});return ctx.candidatosEntre().filter(e=>E.find(x=>x.id===e.id).bajon).length;};return [n(60)===0&&n(40)===6,n(60)+' '+n(40)];});
  caso('en Exprés, ni bloques ni club ni jornada', ()=>{en({gameMode:'expres',animo:30});ctx.recuerdaEvento('entre','e_sin_club');const L=ctx.candidatosEntre().map(e=>E.find(x=>x.id===e.id));return [L.length>=15&&!L.some(e=>e.clasico||/bloque|jornada|club/i.test(JSON.stringify(e.choices)+e.desc)),L.filter(e=>/bloque|jornada|club/i.test(JSON.stringify(e.choices)+e.desc)).map(e=>e.id).join()];});
  caso('y después, a preparar la carrera', ()=>{const g=en({gameMode:'expres'});g.pendingEvent=ctx.montaEntre('e_boda');ctx.handleEv('e_boda',0);return g.screen==='expresPrep'&&g.proxima.piernas===-6;});
  caso('lo que te llevas llega a la salida, una vez', ()=>{const sal=p=>{const g=en();g.animo=60;g.dayConditionGenerated=true;g.dayCondition=null;g.proxima=p;g._raceInitialized=false;ctx.initRace();return [g.runner.energy,g.runner.legs,g.runner.hydration,g.raceModifiers.subida,Object.keys(g.proxima).length,g.proximaHoy];};const a=sal({}),b=sal({energia:-6,piernas:-4,agua:-8,subida:3});return [a[0]-b[0]===6&&a[1]-b[1]===4&&a[2]-b[2]===8&&b[3]-a[3]===3&&b[4]===0&&/−6 energía/.test(b[5])&&!a[5],JSON.stringify([a,b])];});
  caso('y se dice en la víspera y en la previa', ()=>{const g=en();g.proxima={piernas:-6,subida:3};g.screen='preRacePrep';const a=pinta(render);g._raceInitialized=false;ctx.initRace();g.screen='preRace';const b=pinta(render);return [/De estas semanas:<\/b> sales con −6 piernas, \+3 Subida/.test(a)&&/De estas semanas<\/b> · −6 piernas, \+3 Subida/.test(b),g.proximaHoy];});
  caso('lo que iba a suertes se cuenta', ()=>{const v=[],av=ctx.avisa;ctx.avisa=(a,b)=>v.push(a+' '+b);try{for(const d of [0,0.99]){const g=en();g.pendingEvent=ctx.montaEntre('e_catarro');conDado(d,()=>ctx.handleEv('e_catarro',1));}}finally{ctx.avisa=av;}return [/−12 energía/.test(v[0])&&/Ni un estornudo/.test(v[1]),v.join(' | ')];});
  caso('sin dinero, lo que cuesta no se puede', ()=>{const g=en({money:10});g.pendingEvent=ctx.montaEntre('e_robo');ctx.handleEv('e_robo',0);return g.money===10&&g.pendingEvent;});
  caso('ninguno repite un título de los del cierre del año', ()=>{const m=new Set(T.MONTHLY_EVENTS_POOL.map(e=>e.title));return !E.some(e=>m.has(e.title));});
  caso('la partida se guarda con el evento a medias', ()=>{const g=en();g.pendingEvent=ctx.montaEntre('e_comida');g.proxima={piernas:-2};g.animo=44;ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return G().pendingEvent.choices.length===3&&G().proxima.piernas===-2&&G().animo===44;});
}
t.done('LOS EVENTOS NO SE REPITEN');
