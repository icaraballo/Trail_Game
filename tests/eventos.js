// Los eventos no se repiten (v136, RC-216): la memoria, el sorteo y las varias formas de contar lo mismo.
//   node tests/eventos.js
// Las cifras de aquí son topes flojos, para que salte si algo se rompe; las buenas las enseña tests/simula-eventos.js.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','EXPRESS_CUANDO','MID_TEXTOS','MISMO_TEMA','MEMORIA_EVENTOS']);
const t=scorer();semilla(ctx,136);domStub(ctx);for(const f of ['render','showToast'])ctx[f]=()=>{};ctx.scrollTo=()=>{};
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
t.done('LOS EVENTOS NO SE REPITEN');
