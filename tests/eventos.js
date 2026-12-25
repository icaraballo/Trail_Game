// Los eventos no se repiten (v136, RC-216): la memoria, el sorteo y las varias formas de contar lo mismo.
//   node tests/eventos.js
// Las cifras de aquí son topes flojos, para que salte si algo se rompe; las buenas las enseña tests/simula-eventos.js.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','EXPRESS_CUANDO','MID_TEXTOS','MISMO_TEMA','MEMORIA_EVENTOS','BETWEEN_EVENTS','MONTHLY_EVENTS_POOL','ANIMO','ENTRE_PROB','SPONSORS_DB','CLUBS','CN_EVENTS_POS','CN_EVENTS_NEG','CN_EVENTS_SPECIAL','CN_EVENTS_RARE','CANICROSS_RACES','CN_MONTHS','CN_REV','MANANA','MANANA_CN','MANANA_PROB','EVENTOS_CARRERA','EVENTOS_EXPRES','INJURY_TYPES']);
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
  mira('Clásico: menos de 1 de cada 20 con algo de las tres anteriores, y 2 por carrera',c.carrera,3,{repite:0.03,de:1.8,a:2.5,tope:0.1});
  mira('Clásico, entre carreras: nunca el mismo dos veces seguidas',c.entre,1,{repite:0,de:1,a:1,tope:0.3});
  mira('Exprés: menos de 1 de cada 20 repite de la anterior, y 3 por carrera',JUEGA.expres(60),1,{repite:0.03,de:2.7,a:3.5,tope:0.13});
  mira('Canicross: nada de las tres anteriores, y ninguno en más de 1 de cada 9',JUEGA.canicross(12),3,{repite:0.03,de:2.4,a:3.1,tope:0.11});
  const e=JUEGA.entrenador(12);
  mira('Entrenador: uno o dos por carrera, y ninguno de las tres anteriores',e.carrera,3,{repite:0,de:1.3,a:1.65,tope:0.1});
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
console.log('\n── Canicross (v138) ──');
{
  const CLASES={pos:T.CN_EVENTS_POS,neg:T.CN_EVENTS_NEG,special:T.CN_EVENTS_SPECIAL,rare:T.CN_EVENTS_RARE},TODOS=Object.values(CLASES).flat(),nuevos=TODOS.filter(e=>/^cn_/.test(e.id));
  // En carrera con Txuri, en el tramo i de una carrera, con un equipo a `dif` segundos (en positivo, por delante)
  const en=(id='cn_guadarrama',i=1,o={},perro={},dif=5)=>{const g=T.freshState();Object.assign(g,{gameMode:'canicross',canicrossMode:true,cnSeason:3,cnEmpezada:true,screen:'canicrossSegment',activeTab:'game',followers:500,_saveSlot:0});g.runner.name='Ane';T.setG(g);
    Object.assign(ctx.cnAddDog(ctx.cnInitDog('Txuri',perro.breed||'mestizo')),{bond:60,health:80,age:4,temperament:['estoico'],sex:'macho',races:5},perro);
    const def=T.CANICROSS_RACES.find(r=>r.id===id),segs=copia(def.segs);g.cnSelectedRaces=[def];g.cnMonthIdx=T.CN_MONTHS.indexOf(def.month);
    g.cnRaceState={raceId:id,raceName:def.name,season:3,km:def.km,tier:def.tier,month:def.month,numSegs:segs.length,segs,rivals:[{id:'x',name:'Iria · Lur',age:30,splits:segs.map((_,k)=>k?300:300-dif)}],basePace:240,currentSeg:i,time:300*(i+1),timePenalty:0,bondDelta:0,dogBond:g.dogs[0].bond,runnerEnergy:60,impulso:null,
      eventLog:[],retired:false,injuryPending:null,done:false,sync:55,mood:60,fatigueGained:20,behaviour:{id:'clavado',wants:'mantener'},tempReal:4,weatherTimeline:segs.map(()=>'seco'),pack:{},packUsed:true,...o};return g;};
  const foto=()=>{const g=G(),r=g.cnRaceState;return {timeLoss:r.timePenalty,piernas:r.runnerEnergy,bondMod:r.bondDelta,syncMod:r.sync,fatiga:r.fatigueGained,salud:g.dogs[0].health,mentalMod:g.runner.stats.mental,seguidores:g.followers,ritmo:JSON.stringify(r.impulso),descalzo:r.pack.booties,lesion:r.injuryPending};};
  const NUM=['timeLoss','piernas','bondMod','syncMod','fatiga','salud','mentalMod','seguidores'];
  // Cada manera de acabar que tiene una opción: [dado, vínculo, sabe la orden, lo que hace esa rama]
  const lados=o=>o.azar?[[0,60,0,o.azar.si],[0.999,60,0,o.azar.no]]:o.segun?[[0.999,60,1,o.segun.si],[0.999,30,0,o.segun.no]]:[[0.999,60,0,{}]];
  const bien=(antes,o,x,dado)=>{const d=foto(),mal=NUM.filter(k=>d[k]-antes[k]!==(o[k]||0)+(x[k]||0));const r=o.ritmo||x.ritmo;
    if(d.ritmo!==JSON.stringify(r||null))mal.push('ritmo');if((d.lesion||null)!==(x.lesion||(o.injuryRisk&&dado<0.4?(o.injurySevere?'luxacion':'almohadillas'):null)))mal.push('lesión');if(d.descalzo!==(o.descalzo?false:antes.descalzo))mal.push('escarpines');return mal;};
  const dicho=(txt,o)=>NUM.filter(k=>o[k]&&!new RegExp('(^|\\D)'+(k==='timeLoss'&&Math.abs(o[k])>=60?Math.abs(o[k])/60+' min':Math.abs(o[k]))+'(\\D|$)').test(txt));

  caso('son 44 nuevos y los 14 de siempre, sin repetir nombre con otro modo', ()=>[nuevos.length===44&&TODOS.length===58&&new Set(TODOS.map(e=>e.id)).size===58&&![...T.BETWEEN_EVENTS,...T.MONTHLY_EVENTS_POOL].some(e=>/^cn_/.test(e.id)),nuevos.length+' '+TODOS.length]);
  caso('cada opción hace lo que dice su botón, y nada más', ()=>{const mal=[];
    for(const e of TODOS)(e.options||[]).forEach((o,i)=>{for(const [dado,bond,sabe,x] of lados(o)){const g=en('cn_campeonato',1,{pack:{booties:true}},{bond});g.dogs[0].commands={easy:sabe,leaveit:sabe};g.cnRaceState.pendingEvent=ctx.cnMontaEvento(e,g.cnRaceState);
      const b=g.cnRaceState.pendingEvent.options[i].label,a=foto(),sig=ctx.cnNextSegment,fin=ctx.cnFinishRace;ctx.cnNextSegment=ctx.cnFinishRace=()=>{};try{conDado(dado,()=>ctx.cnMakeDecision(i));}finally{ctx.cnNextSegment=sig;ctx.cnFinishRace=fin;}
      const m=[...bien(a,o,x,dado),...dicho(b,o),...dicho(b,x)];if(o.retire&&!g.cnRaceState.retired)m.push('retira');if((x.lesion&&!/almohadillas rozadas/.test(b))||(o.injuryRisk&&!/riesgo de lesión/.test(b))||(o.descalzo&&!/sin escarpines/.test(b))||(o.ritmo&&!/más rápido/.test(b))||/undefined|NaN|[{}]|\[|\(\)/.test(b))m.push('botón');
      if(m.length)mal.push(e.id+'/'+i+' '+m.join('+')+': '+b);}});
    return [!mal.length,mal.slice(0,4).join(' · ')];});
  caso('y los que no se deciden hacen lo que cuentan', ()=>{const mal=[];for(const e of TODOS.filter(e=>!e.options)){const g=en('cn_campeonato',1);const a=foto(),r=ctx.cnApplyEventAuto(ctx.cnMontaEvento(e,g.cnRaceState),g.cnRaceState),m=[...bien(a,e,{},0.99),...dicho(r.hecho,e)];if(m.length)mal.push(e.id+' '+m.join('+')+': '+r.hecho);}return [!mal.length,mal.slice(0,4).join(' · ')];});
  caso('ninguna opción es peor en todo que otra', ()=>{const v=(o,sabe)=>{const s=(x,p=1)=>({t:-(x.timeLoss||0)*p,f:-(x.fatiga||0)*p,l:-((x.lesion||x.injuryRisk?1:0)+(x.injurySevere?1:0)+(x.descalzo?1:0)+(x.retire?3:0))*p,r:(x.ritmo?1:0)*p,...Object.fromEntries(['piernas','bondMod','syncMod','salud','mentalMod','seguidores'].map(k=>[k,(x[k]||0)*p]))});
      const a=s(o);for(const [x,p] of o.azar?[[o.azar.si,o.azar.p],[o.azar.no,1-o.azar.p]]:o.segun?[[sabe?o.segun.si:o.segun.no,1]]:[]){const b=s(x,p);for(const k in a)a[k]+=b[k];}return a;};
    const mal=TODOS.filter(e=>e.options).flatMap(e=>[true,false].flatMap(sabe=>e.options.flatMap((o,i)=>e.options.filter((q,j)=>j!==i&&Object.keys(v(o,sabe)).every(k=>v(o,sabe)[k]<=v(q,sabe)[k])).map(()=>e.id+': '+o.l+(sabe?' (sabe)':'')))));return [!mal.length,mal.join(' · ')];});
  caso('todos pueden salir', ()=>{const vis=new Set();
    for(const r of T.CANICROSS_RACES)r.segs.forEach((_,i)=>{for(const [o,p,dif] of [[{},{},5],[{sync:80},{bond:90,breed:'husky'},-5],[{sync:30,tempReal:14},{breed:'vizsla'},5],[{weatherTimeline:r.segs.map((_,k)=>k<i?'seco':'nieve'),tempReal:0,pack:{booties:true}},{breed:'malinois'},5],[{weatherTimeline:r.segs.map(()=>'lluvia'),fatigueGained:60},{commands:{leaveit:1}},5]]){
      const g=en(r.id,i,o,p,dif);g.dogs.unshift({id:99,name:'Lur',retired:true,destiny:'familia',status:'adoptado'});g.cnRaceResults=[{raceId:r.id,season:1,dogId:g.activeDogId,pos:4}];ctx.cnCandidatos(g.cnRaceState).forEach(e=>vis.add(e.id));}});
    const f=TODOS.map(e=>e.id).filter(id=>!vis.has(id));return [!f.length,f.join()];});
  caso('siempre hay de sobra: en cada tramo, ocho o más', ()=>{let min=99,donde='';for(const r of T.CANICROSS_RACES)r.segs.forEach((_,i)=>{const n=ctx.cnCandidatos(en(r.id,i,{},{},99).cnRaceState).length;if(n<min){min=n;donde=r.id+' '+i;}});return [min>=8,min+' en '+donde];});
  caso('en el último tramo nada cuesta piernas ni sincronía: saldría gratis', ()=>{const mal=[];for(const r of T.CANICROSS_RACES)for(const e of ctx.cnCandidatos(en(r.id,r.segs.length-1,{sync:80,tempReal:13},{bond:90}).cnRaceState))if(/piernas|syncMod|ritmo/.test(JSON.stringify(e)))mal.push(e.id);return [!mal.length,[...new Set(mal)].join()];});
  caso('cojear pide un motivo: piedra, nieve, cansancio o una lesión de este año', ()=>{const c=(...a)=>ctx.cnCandidatos(en(...a).cnRaceState).filter(e=>/^coj/.test(e.id)).length;const v=[c('cn_otono',1),c('cn_otono',1,{fatigueGained:60}),c('cn_guadarrama',3),c('cn_otono',1,{},{injuryT:3}),c('cn_otono',1,{},{injuryT:2}),c('cn_guadarrama',3,{eventLog:[{event:{id:'cojera'}}]})];return [v.join()==='0,2,2,2,0,0',v.join()];});
  caso('«Deja» corta una distracción, no una espiga', ()=>{const sale=id=>{const g=en('cn_otono',1,{skipDistraction:true});ctx.window.devTake=()=>id;try{ctx.cnDecide('mantener','');}finally{ctx.window.devTake=undefined;}return !!g.cnRaceState.pendingEvent;};const v=[sale('cn_conejo'),sale('ardilla'),sale('cn_espiga')];return [v.join()==='false,false,true',v.join()];});
  caso('«Se fía de ti» se lee en carrera, y es lo que mira el mosquetón', ()=>{const f=b=>{const g=en('cn_otono',1,{},{bond:b});return [ctx.cnSeFia(g.cnRaceState),ctx.cnFraseVinculo(b)[0]].join();};return [f(50)==='true,Se fía de ti'&&/^false/.test(f(49))&&!/Se fía/.test(f(49)),f(49)+' '+f(50)];});
  caso('el botón de una orden dice si la sabe', ()=>{const f=n=>{const g=en('cn_otono',2);g.dogs[0].commands={easy:n};return ctx.cnMontaEvento(TODOS.find(e=>e.id==='cn_talones'),g.cnRaceState).options[0].label;};return [f(1)==='Pedirle «Despacio» (la sabe: +5 sincronía)'&&f(0)==='Pedirle «Despacio» (aún no la sabe: +10 s)',f(1)+' · '+f(0)];});
  caso('después se cuenta qué hiciste y cómo acabó, en carrera y al final', ()=>{const g=en('cn_otono',1);g.cnRaceState.pendingEvent={...ctx.cnMontaEvento(TODOS.find(e=>e.id==='cn_mosqueton'),g.cnRaceState),eventType:'neg'};ctx.cnMakeDecision(0);const a=pinta(render).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');g.cnRaceState.done=true;g.cnRaceState.finalPos=2;g.screen='canicrossPostRace';const b=pinta(render);return [/Txuri corre diez metros por delante, suelto\. Llamarle\. Vuelve, y se pone a tu lado\. \+6 vínculo/.test(a)&&/Vuelve, y se pone a tu lado/.test(b),a.slice(a.indexOf('mosquet')-40,a.indexOf('mosquet')+200)];});
  caso('la hembra se escribe en femenino, y el que vive con la familia, con su nombre', ()=>{const g=en('cn_otono',1,{},{sex:'hembra'});g.dogs.unshift({id:99,name:'Lur',retired:true,destiny:'familia'});const f=id=>ctx.cnReplaceVars(TODOS.find(e=>e.id===id).text,3);return [/suelta\.$/.test(f('cn_mosqueton'))&&/Vaya perra/.test(f('cn_palmada'))&&/vive con Lur/.test(f('cn_familia'))&&/^Llamarla /.test(ctx.cnMontaEvento(TODOS.find(e=>e.id==='cn_mosqueton'),g.cnRaceState).options[0].label),f('cn_mosqueton')];});
  caso('del perro, lo que hace: nunca lo que siente ni lo que quiere', ()=>{const x=JSON.stringify(TODOS).match(/\b(quier\w+|sient\w+|parece\w*|feliz|content\w+|asustad\w+|miedo|triste\w*|alegr\w+|nervios\w+|orgullos\w+)\b/gi);return [!x,(x||[]).join()];});
  caso('la partida se guarda con uno a medias', ()=>{const g=en('cn_otono',1);g.cnRev=T.CN_REV;g.cnRaceState.pendingEvent={...ctx.cnMontaEvento(TODOS.find(e=>e.id==='cn_nudo'),g.cnRaceState),eventType:'neg'};const a=JSON.stringify(g.cnRaceState.pendingEvent);ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [JSON.stringify(G().cnRaceState?.pendingEvent)===a,JSON.stringify(G().cnRaceState?.pendingEvent)];});
}
console.log('\n── En carrera, Clásico y Exprés (v139) ──');
{
  const C=T.CLASSIC_MID_RACE_EVENTS,todas=[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()],club=T.CLUBS[1],ropa=T.SPONSORS_DB.find(s=>s.cat==='ropa');
  caso('80 nuevos en Clásico y 12 en Exprés', ()=>[Object.keys(T.EVENTOS_CARRERA).length===80&&Object.keys(T.EVENTOS_EXPRES).length===12&&Object.keys(C).length===109,Object.keys(T.EVENTOS_CARRERA).length+' '+Object.keys(T.EVENTOS_EXPRES).length]);
  caso('todos pueden salir', ()=>{const vis=new Set();
    for(const r of todas)for(const x of [{},{terrainCondition:{id:'barro'},weather:'extremo',clima:'temporal'},{weather:'soleado',terrainCondition:{id:'seco'}}]){
      const g=enSalida(r.id,{gameMode:'expres',gelsCarried:3,club,nemesis:{name:'x',wins:3},year:3});g.sponsors.ropa=ropa;g.injuryHistory=[{race:r.name,year:1,type:'rotura'}];g.careerHistory=[{name:r.name,year:1,pos:1}];g.gelsCarried=3;g.gelsUsed=1;g.nemesis.name=g.rivals[0].name;
      Object.assign(g,{weather:'nublado',clima:null,terrainCondition:{id:'bueno'}},x);g.runner.legs=28;g.bodyLoad=80;g.paceLog=['push','push','push'];g.rivals.forEach((v,k)=>{v.time=k<7?970:1030;});g.time=1000;
      for(let s=1;s<r.segs.length;s++){g.seg=s;const p=!!r.segs[s-1].aid;ctx.candidatosEnCarrera({...ctx.entornoDeCarrera(),puesto:p}).forEach(e=>vis.add(e.evento));}}
    const f=[...Object.keys(T.EVENTOS_CARRERA),...Object.keys(T.EVENTOS_EXPRES)].filter(id=>!vis.has(id));return [!f.length,f.join()];});
  caso('al salir de un puesto, solo lo de un puesto; y en el tramo, nada de eso', ()=>{const g=enSalida('sierra',{gameMode:'expres'});g.seg=3;const f=p=>ctx.candidatosEnCarrera({...ctx.entornoDeCarrera(),puesto:p}).map(e=>e.evento),a=f(true),b=f(false),de=/^c_(picadura|roce|jamon|caldo|sin_agua|nina|vas_doce|control)$|^xp_vaso$/;return [a.length>=3&&a.every(x=>de.test(x))&&b.length>10&&!b.some(x=>de.test(x)),a.join()+' / '+b.filter(x=>de.test(x)).join()];});
  caso('el avituallamiento lleva a uno de ellos, y de ahí a la carrera', ()=>{const g=enSalida('sierra');g.seg=3;g.screen='aid';g.time=5000;conDado(0.01,()=>ctx.confirmAid());const id=g.midRaceEvent?.id,a=g.screen;if(!id)return [false,a];ctx.resolveMidRaceEvent(id,'a');return [a==='midRaceEvent'&&g.screen==='segment'&&g.raceEvent.length>5,a+' '+g.raceEvent];});
  caso('un momento se lee y se sigue, sin tocar nada', ()=>{const g=enSalida('sierra');g.seg=2;const a=JSON.stringify([g.runner,g.time,g.followers]);const e=ctx.montaEvento('c_buitres',ctx.entornoDeCarrera());ctx.resolveMidRaceEvent('c_buitres',e.choices[0].id);return [e.choices.length===1&&e.choices[0].text==='Seguir'&&JSON.stringify([g.runner,g.time,g.followers])===a,JSON.stringify(e.choices)];});
  caso('el rival y el compañero, por su nombre', ()=>{const g=enSalida('sierra',{club});g.nemesis={name:g.rivals[2].name,wins:3};const a=C.c_rival_sentado.build(),b=C.c_companero.build();return [a.title.startsWith(g.rivals[2].name)&&club.companions.includes(b.title.split(' ')[0]),a.title+' · '+b.title];});
  caso('ayudar a tu compañero se sabe en el club', ()=>{const g=enSalida('sierra',{club,clubReputation:40});g.seg=4;ctx.resolveMidRaceEvent('c_companero','a');return [g.clubReputation===44&&/en el club se sabe/.test(g.raceEvent),g.raceEvent];});
  caso('«Lo que queda es bajar»: vale lo que venga', ()=>{const f=s=>{const g=enSalida('sierra');g.seg=s;const a=ctx.getEffStat('mental');ctx.resolveMidRaceEvent('c_es_bajar','a');return ctx.getEffStat('mental')-a;};return [f(3)===4&&f(1)===-3,f(3)+' '+f(1)];});
}

console.log('\n── La mañana de la carrera (v139) ──');
{
  const M=T.MANANA,en=(o={},id='sierra')=>{const g=enSalida(id,{money:500,...o});g.terrainCondition={id:'barro',descentMult:1.2,climbMult:1.1};g.screen='manana';g.time=0;return g;};
  const HAB=['mental','velocidad','bajada'],foto=()=>{const g=G();return {tiempo:g.time,energia:g.runner.energy,agua:g.runner.hydration,piernas:g.runner.legs,seg:g.followers,animo:g.animo,cost:-g.money,...Object.fromEntries(HAB.map(k=>[k,g.raceModifiers[k]]))};};
  const ramas=o=>o.azar?[[0,o.azar.si],[0.999,o.azar.no]]:[[0.5,{}]];
  const callado=f=>{const av=ctx.avisa;ctx.avisa=()=>{};try{return f();}finally{ctx.avisa=av;}};
  caso('son 19, y 8 en Canicross', ()=>[M.length===19&&T.MANANA_CN.length===8&&new Set([...M,...T.MANANA_CN].map(e=>e.id)).size===27,M.length+' '+T.MANANA_CN.length]);
  caso('cada opción hace lo que dice su botón, y nada más', ()=>{const mal=[];
    for(const e of M)e.ops.forEach(([,o],i)=>{for(const [d,x] of ramas(o)){const g=en({animo:50});Object.assign(g.runner,{energy:60,hydration:60,legs:60});g.manana=ctx.montaManana(e.id);const b=g.manana.choices[i].text,a=foto();callado(()=>conDado(d,()=>ctx.eligeManana(i)));const z=foto(),m=[];
      if(o.nocorre||x.nocorre){if(g.screen!=='raceResult'||!g.raceResults[0].dnf||!/no corres, y pierdes la inscripción/.test(b))m.push('no corre');}
      else{for(const k in a)if(z[k]-a[k]!==(o[k]||0)+(x[k]||0))m.push(k+' '+(z[k]-a[k]));if(g.screen!=='preRace'||g.manana)m.push('pantalla');}
      const l=o.luego||x.luego;if(!!l!==(g.luego.length===1))m.push('luego');
      for(const y of [o,x,l||{}])for(const k of ['energia','agua','piernas','seg','cost',...HAB])if(y[k]&&!new RegExp('(^|\\D)'+Math.abs(y[k])+'(\\D|$)').test(b))m.push('no dice '+k);
      for(const y of [o,x,l||{}])if(y.tiempo&&!b.includes(ctx.fmt(Math.abs(y.tiempo))))m.push('no dice el tiempo');
      if((o.animo||0)+(x.animo||0)>0&&!/te anima/.test(b))m.push('ánimo');if(/undefined|NaN|[{}]|\(\)/.test(b))m.push('botón');
      if(m.length)mal.push(e.id+'/'+i+' '+m.join('+')+': '+b);}});
    return [!mal.length,mal.slice(0,4).join(' · ')];});
  caso('ninguna opción es peor en todo que otra', ()=>{const K=['energia','agua','piernas','seg','animo','mental','velocidad','bajada'];const v=o=>{const s=(x,p=1)=>{const l=x.luego||{};return {t:-((x.tiempo||0)+(l.tiempo||0)+(l.evento?75:0))*p,din:-(x.cost||0)*p,no:-(x.nocorre?1:0)*p,...Object.fromEntries(K.map(k=>[k,((x[k]||0)+(l[k]||0))*p]))};};
      const a=s(o);if(o.azar)for(const [x,p] of [[o.azar.si,o.azar.p],[o.azar.no,1-o.azar.p]]){const b=s(x,p);for(const k in a)a[k]+=b[k];}return a;};
    const mal=M.flatMap(e=>e.ops.flatMap(([l,o],i)=>e.ops.filter((q,j)=>j!==i&&Object.keys(v(o)).every(k=>v(o)[k]<=v(q[1])[k])).map(()=>e.id+': '+l)));return [!mal.length,mal.join(' · ')];});
  caso('siempre hay una opción que no cuesta dinero', ()=>{const f=M.filter(e=>!e.ops.some(([,o])=>!o.cost)).map(e=>e.id);return [!f.length,f.join()];});
  caso('todos pueden salir', ()=>{const vis=new Set();for(const [id,x] of [['sierra',{weather:'nublado'}],['diciembre',{weather:'nublado'}]]){Object.assign(en({},id),x);ctx.candidatosManana().forEach(e=>vis.add(e.id));}const f=M.map(e=>e.id).filter(id=>!vis.has(id));return [!f.length,f.join()];});
  const L=JUEGA2();function JUEGA2(){return require('./simula-eventos.js').JUEGA.clasico(6).manana;}
  caso('en una de cada tres carreras, y sin repetirse', ()=>{const m=require('./simula-eventos.js').mide(L,3);return [m.porCarrera>0.26&&m.porCarrera<0.4&&m.repite<0.02,m.porCarrera.toFixed(2)+' '+m.repite];});
  caso('si estas semanas ya ha pasado algo, esa mañana no', ()=>{const g=en({huboEntre:true});const a=conDado(0.01,()=>ctx.sorteaManana('clasico')),b=conDado(0.01,()=>ctx.sorteaManana('clasico'));return [a===null&&!!b&&!g.huboEntre,JSON.stringify([a,b&&b.id])];});
  caso('sale entre la preparación y la previa, una vez, y «Volver» no la repite', ()=>{const g=enSalida('sierra',{money:500});g._raceInitialized=false;g.screen='preRacePrep';conDado(0.01,()=>ctx.goPreRace());const a=g.screen;const i=g.manana.choices.findIndex(c=>!c.cost);callado(()=>ctx.eligeManana(i));const b=g.screen;conDado(0.01,()=>ctx.goPreRace());return [a==='manana'&&(b==='preRace'||b==='raceResult')&&g.screen!=='manana',[a,b,g.screen].join()];});
  caso('se lee en la previa, y no se adelanta lo que está por ver', ()=>{const f=(id,i,d)=>{const g=en();g.manana=ctx.montaManana(id);callado(()=>conDado(d,()=>ctx.eligeManana(i)));return pinta(render).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');};const a=f('s_calcetines',0,0.5),b=f('s_guantes',1,0);return [/Esta mañana · Correr con ellos\. Desde la mitad, −8 piernas\./.test(a)&&/Esta mañana · Con ellos puestos\./.test(b)&&!/45 s/.test(b),a.slice(a.indexOf('Esta mañana')-5,a.indexOf('Esta mañana')+120)];});
  caso('los calcetines, a la mitad; y solo una vez', ()=>{const g=en();g.manana=ctx.montaManana('s_calcetines');ctx.eligeManana(0);g.runner.legs=60;const f=s=>{g.seg=s;g.raceEvent='';ctx.loDeEstaManana();return g.runner.legs;};const v=[f(2),f(8),f(9)];return [v.join()==='60,52,52'&&!g.luego.length,v.join()];});
  caso('aguantarse en la salida lleva a la cola del baño', ()=>{const g=en();g.manana=ctx.montaManana('s_bano');callado(()=>conDado(0.99,()=>ctx.eligeManana(2)));g.seg=1;const e=ctx.loDeEstaManana();return [e&&e.id==='c_bano'&&ctx.loDeEstaManana()===null,e&&e.id];});
  caso('sin chubasquero no se sale: ni lesión, ni la carrera siguiente perdida', ()=>{const g=en();g.selectedRaces.push(carrera('diciembre'));g.manana=ctx.montaManana('s_material');callado(()=>conDado(0.99,()=>ctx.eligeManana(2)));const x=pinta(render).replace(/<[^>]*>/g,' ');const a=g.raceResults.length===1&&!g.injuryType&&!g.injuryRacesLeft&&/No te dejaron salir/.test(x)&&/con chubasquero/.test(x)&&!/molestias/.test(x);conDado(0.99,()=>ctx.afterRace());return [a&&g.currentRaceIdx===1&&g.raceResults.length===1,x.slice(0,300)];});
  caso('una multa no te deja en números rojos', ()=>{const g=en({money:20});g.manana=ctx.montaManana('s_aparcar');callado(()=>conDado(0,()=>ctx.eligeManana(1)));return [g.money===0,g.money];});
  caso('la partida se guarda con la mañana a medias', ()=>{const g=en();g.manana=ctx.montaManana('s_donde');g.luego=[{desde:0.5,piernas:-8}];ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [G().manana?.choices.length===3&&G().luego[0].piernas===-8,JSON.stringify(G().manana)];});
  caso('en Canicross, también: lo que dice el botón es lo que pasa', ()=>{const mal=[];for(const e of T.MANANA_CN)e.options.forEach((o,i)=>{for(const [d,x] of ramas(o)){const g=T.freshState();Object.assign(g,{gameMode:'canicross',canicrossMode:true,cnSeason:2,cnMoney:200,cnMonthIdx:0});g.runner.name='Ane';T.setG(g);ctx.cnAddDog(ctx.cnInitDog('Txuri','mestizo'));const def=T.CANICROSS_RACES[0];g.cnSelectedRaces=[def];g.cnCurrentRaceIdx=0;
      g.cnRaceState={raceId:def.id,segs:copia(def.segs),currentSeg:0,timePenalty:0,bondDelta:0,runnerEnergy:60,sync:50,rivals:[],eventLog:[]};g.manana=ctx.montaManana(e.id);const b=g.manana.choices[i].text;callado(()=>conDado(d,()=>ctx.eligeManana(i)));const r=g.cnRaceState,s=k=>(o[k]||0)+(x[k]||0);
      if(r.timePenalty!==s('timeLoss')||r.runnerEnergy-60!==s('piernas')||r.bondDelta!==s('bondMod')||r.sync-50!==s('syncMod')||200-g.cnMoney!==s('cost')||g.screen!=='canicrossPreRace'||/undefined|NaN|\[|[{}]/.test(b+g.manana)||[o,x].some(y=>Object.values(y).some(v=>typeof v==='number'&&!b.includes(v>=60&&y.timeLoss===v?'1 min':String(Math.abs(v))))))mal.push(e.id+'/'+i+': '+b);}});return [!mal.length,mal.join(' · ')];});
}
t.done('LOS EVENTOS NO SE REPITEN');
