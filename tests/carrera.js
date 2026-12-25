// La carrera de Clásico y Exprés (v120): una comprobación por cada RC de la segunda parte de la tanda 2 de la revisión
// de la v113, pulsando los botones que pinta cada pantalla. Y la prueba 3 de RC-173: cada opción de evento se
// ejecuta muchas veces y el botón tiene que decir todo lo que hace.
//   node tests/carrera.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/carrera.js   otra copia (para ver que lo viejo falla)
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','EXCLUSIVE_CLUB_RACE','RIVALS_POOL','RIVAL_INCIDENTS','INJURY_TYPES','RACE_STRATEGIES','PACE_COSTS',
  'CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','MID_RACE_RESOLVERS','SPONSORS_DB','CLUBS','TRAINING_BLOCKS']);
const t=scorer();semilla(ctx,120);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),limpio=h=>h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),texto=()=>limpio(html());
ctx.sorteaManana=()=>null;   // la mañana de la carrera se prueba en tests/eventos.js
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;
const corre=codigo=>require('vm').runInContext(codigo,ctx);
const botones=()=>[...html().matchAll(/<(button|div|label)\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].filter(m=>!/\bdisabled\b/.test(m[2])).map(m=>({t:limpio(m[4]).trim(),c:m[3]}));
const pulsa=re=>{const b=botones().find(x=>re.test(x.t));if(!b)return false;corre(b.c);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const todas=()=>[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat(),T.EXCLUSIVE_CLUB_RACE];
const carrera=id=>copia(todas().find(r=>r.id===id));
const corredor=({runner,...o}={},stats=60)=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,ranking:400,yearStartMoney:3000},o);
  g.runner.name='Ane';Object.assign(g.runner,runner);Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=stats);T.setG(g);avisos.length=0;return g;};
// En la salida de una carrera, con el día ya sorteado y sin sobresaltos
const enSalida=(id,o={},stats)=>{const {tras,...resto}=o;const g=corredor({selectedRaces:[carrera(id),carrera('diciembre')],seasonPhase:1,preRaceNutrition:'nada',startStrategy:'equilibrado',...resto},stats);
  ctx.initRace();Object.assign(g,{weather:'nublado',screen:'segment',rivalIncidents:[],dayCondition:null});g.runner.legs=100;g.runner.hydration=100;Object.assign(g,tras||{});return g;};
const sinSorpresas=f=>{const a=ctx.checkMidRaceEvents,b=ctx.checkSegInjury,c=ctx.getSpecificInjury;ctx.checkMidRaceEvents=()=>null;ctx.checkSegInjury=()=>({descentFall:false,midRaceInjury:null});ctx.getSpecificInjury=()=>null;
  try{return f();}finally{ctx.checkMidRaceEvents=a;ctx.checkSegInjury=b;ctx.getSpecificInjury=c;}};
const hastaLaBolsa=()=>{for(let i=0;i<40&&G().screen!=='raceResult';i++){if(G().screen==='aid'){if(/bolsa de vida está aquí/.test(texto()))return true;ctx.confirmAid();}else ctx.doPace('conservar');}return false;};

console.log('\n── RC-16 · Harrigorri se puede clasificar por tiempo ──');
{
  const meta=h=>{const g=enSalida('mayo');g.time=Math.round(h*3600);g.seg=g.selectedRaces[0].segs.length;ctx.finishRace();return g.zegamaQualNext;};
  caso('en 4h15 tienes plaza el año que viene; en 4h25, no', ()=>[sinSorpresas(()=>meta(4.25)&&!meta(4.42)),'']);
}

console.log('\n── RC-17, B-26 · La salida hace lo que dice ──');
{
  caso('Exprés: «A tope» llega al motor', ()=>{corredor({gameMode:'expres',selectedRaces:[carrera('pinar')],screen:'expresPreRacePrep'});const b=pulsa(/^A tope/);return [b&&T.RACE_STRATEGIES.some(s=>s.id===G().startStrategy),G().startStrategy];});
  caso('y se nota: más rápido al salir, más caro siempre', ()=>{const s=x=>{enSalida('pinar',{startStrategy:x});return ctx.calcPaceCosts('push',G().selectedRaces[0].segs[0],['push']);};const a=s(G()&&'atope'),e=s('equilibrado');return a.tm<e.tm&&a.ec>e.ec&&a.lc>e.lc;});
  caso('las cifras del texto son las del motor', ()=>{const mal=T.RACE_STRATEGIES.filter(x=>x.fatigueMod).filter(x=>{const n=[Math.abs(x.earlyMult-1),Math.abs(x.lateMult-1),Math.abs(x.fatigueMod)].map(v=>Math.round(v*100)+' %');return !n.every(y=>x.detail.includes(y));});return [!mal.length,mal.map(x=>x.id).join()];});
}

console.log('\n── RC-29, RC-77 · La bolsa ──');
{
  const conBolsa=(...items)=>enSalida('mayo',{dropbagItems:items});
  const usar=()=>(html().match(/useDropbag\('/g)||[]).length;
  caso('beber agua no la hace desaparecer, y se usan las dos cosas', ()=>sinSorpresas(()=>{conBolsa('zapatillas','agua');if(!hastaLaBolsa())return [false,'no llega'];const n=[usar()];ctx.toggleAid('agua');n.push(usar());ctx.useDropbag('zapatillas');n.push(usar());ctx.useDropbag('agua');n.push(usar());return [n.join()==='2,2,1,0',n.join()];}));
  caso('en el siguiente avituallamiento ya no está', ()=>sinSorpresas(()=>{conBolsa('zapatillas');hastaLaBolsa();ctx.confirmAid();let mas=0;for(let i=0;i<20&&G().screen!=='raceResult';i++){if(G().screen==='aid'){mas+=usar();ctx.confirmAid();}else ctx.doPace('conservar');}return mas===0;}));
  caso('hay bolsa en todas las carreras que dejan prepararla', ()=>{const mal=todas().filter(r=>r.km>=40).filter(r=>{enSalida('mayo',{selectedRaces:[copia(r)],dropbagItems:['agua']});return ctx.tramoDeLaBolsa()<0;});return [!mal.length,mal.map(r=>r.id).join()];});
  caso('pintar el avituallamiento no cambia la partida', ()=>sinSorpresas(()=>{conBolsa('agua');hastaLaBolsa();const a=JSON.stringify(G());html();html();return JSON.stringify(G())===a;}));
  caso('las zapatillas dan lo que dicen', ()=>{conBolsa('zapatillas');G().runner.legs=50;const x=limpio(html());ctx.useDropbag('zapatillas');G().screen='preRacePrep';return [G().runner.legs===60&&/Zapatillas de cambio \+10 piernas/.test(texto()),G().runner.legs];});
  const sed=()=>ctx.calcPaceCosts('push',G().selectedRaces[0].segs[1],['push']).hc;
  caso('la chaqueta protege de la tormenta que ya hay', ()=>{conBolsa('ropa');Object.assign(G(),{stormActive:true,stormProtected:false});const a=sed();ctx.useDropbag('ropa');return [sed()<a,a+' '+sed()];});
  caso('y de la que venga, sin parar', ()=>{const g=conBolsa('ropa');ctx.useDropbag('ropa');g.midRaceEvent=T.CLASSIC_MID_RACE_EVENTS.storm.build();g.screen='midRaceEvent';const t0=g.time,b=pulsa(/chaqueta puesta/);return [b&&g.time===t0&&g.stormActive&&g.stormProtected,b+' '+g.time+' '+g.stormProtected];});
  caso('con ella puesta no hay frío que te pare', ()=>{const g=conBolsa('ropa');Object.assign(g,{weather:'extremo',clima:'temporal',seg:4});const w=()=>['frozen_hands','temp_change'].map(id=>T.CLASSIC_MID_RACE_EVENTS[id].conds.every(k=>k.ok({pct:.5})));g.selectedRaces[0].month=1;const a=w();ctx.useDropbag('ropa');return [a.every(Boolean)&&!w().some(Boolean),a+' '+w()];});
}

console.log('\n── RC-34, RC-135 · Lesiones: lo que te pierdes y dónde fue ──');
{
  const enMeta=(tipo,o={},quedan=3)=>{const g=enSalida('pinar',{selectedRaces:[carrera('pinar'),...['abril','agosto','octubre','diciembre'].slice(0,quedan).map(carrera)],...o});g.seg=5;g.time=9000;const a=ctx.getSpecificInjury;ctx.getSpecificInjury=()=>tipo;try{ctx.finishRace();}finally{ctx.getSpecificInjury=a;}return g;};
  caso('la rotura dice las carreras que son', ()=>{enMeta('rotura');const x=texto();return [/Te pierdes las próximas 2 carreras/.test(x)&&!/temporada/.test(x.split('Lo que te llevas')[0]),x.slice(0,900)];});
  caso('con fisio, una; y si solo queda una, esa', ()=>{enMeta('rotura',{spending:{fisio:true}});const a=/Te pierdes la próxima carrera\./.test(texto());enMeta('rotura',{},1);const x=texto();return [a&&/la carrera que queda este año/.test(x),x.slice(0,500)];});
  caso('la tendinitis deja correr la siguiente', ()=>{enMeta('tendinitis');return /Puedes correr la siguiente, pero saldrás con molestias/.test(texto());});
  caso('y lo que dice se cumple', ()=>['rotura','fractura'].every(tipo=>[1,2,3,4].every(q=>{const g=enMeta(tipo,{},q);const x=texto().match(/Te pierdes (?:las próximas |las )?(la próxima|la carrera|\d)/),n=/\d/.test(x[1])?+x[1]:1;let bajas=0;ctx.afterRace();while(G()._raceResult?.kind==='baja'&&G().screen==='raceResult'){bajas++;ctx.skipInjuredRace();}return bajas===n;})));
  caso('el abandono forzado, también', ()=>{enSalida('pinar',{selectedRaces:['pinar','abril','agosto','octubre'].map(carrera)});const a=ctx.checkSegInjury;ctx.checkSegInjury=()=>({descentFall:false,midRaceInjury:'rotura'});ctx.doPace('steady');ctx.checkSegInjury=a;const x=texto();return [/Te pierdes las próximas 2 carreras/.test(x)&&!/undefined/.test(x),x.slice(0,600)];});
  caso('B-26 · el kilómetro es el que llevas, no el tramo', ()=>{const g=enSalida('sierra');g.seg=7;ctx.doAbandonConfirmed();return [G()._raceResult.km===33,G()._raceResult.km];});
  caso('RC-135 · la lesión de hoy sale en la fila de hoy', ()=>{const f=enMeta('rotura').raceResults[0];return f.injuryType==='rotura'&&f.injuryLabel==='Rotura de fibras';});
  caso('RC-135 · y la que traías, no', ()=>{const f=enMeta(null,{injuryType:'tendinitis',injuryHistory:[{type:'tendinitis',label:'Tendinitis',race:'Otra',year:2}]}).raceResults[0];return [f.injuryType===null,f.injuryType];});
  caso('RC-135 · una lesión leve no borra la hospitalización', ()=>{const m=ctx.Math.random;const g=enSalida('pinar',{selectedRaces:['pinar','abril','agosto','octubre'].map(carrera)});g.seg=5;g.time=9000;g.redZoneZeroHits={energy:true,hydration:true,legs:true};const a=ctx.getSpecificInjury,b=ctx.resolveRedZoneConsequence;ctx.getSpecificInjury=()=>'tendinitis';ctx.resolveRedZoneConsequence=(...x)=>{ctx.Math.random=()=>0;try{return b(...x);}finally{ctx.Math.random=m;}};ctx.finishRace();ctx.getSpecificInjury=a;ctx.resolveRedZoneConsequence=b;
    const n=g.injuryRacesLeft;ctx.afterRace();return [n===2&&/Hospitalización/.test(texto()),n+' '+texto().slice(0,200)];});
  caso('A-17 · el entrenamiento cruzado acorta la baja', ()=>{const bajas=plan=>{const g=enMeta('rotura');g.trainingPlan={1:plan,2:plan,3:plan,4:plan};let n=0;ctx.afterRace();while(g._raceResult?.kind==='baja'&&g.screen==='raceResult'){n++;ctx.skipInjuredRace();}return n;};const a=bajas('volumen'),b=bajas('cruzado');return [a===2&&b===1,a+' '+b];});
  caso('A-17 · y lo entrenado de baja se cuenta al volver', ()=>{const g=enMeta('rotura');g.trainingPlan={1:'volumen',2:'volumen',3:'volumen',4:'volumen'};ctx.afterRace();while(g._raceResult?.kind==='baja'&&g.screen==='raceResult')ctx.skipInjuredRace();ctx.initRace();return [g.trainingNews.join()==='1,2,3',g.trainingNews.join()];});
}

console.log('\n── RC-72 · Exprés: lo de una carrera dura una carrera ──');
for(const [ev,op,d] of [['xn_breathing','push_breath',-5],['xn_breathing','pause_breath',3]])
  caso(op, ()=>{const g=enSalida('pinar',{gameMode:'expres'});ctx.resolveMidRaceEvent(ev,op);const enC=ctx.getEffStat('resistencia')-60;ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);const rec=ctx.getEffStat('resistencia')-60;ctx.endRaceCleanup();return [enC===d&&rec===d&&ctx.getEffStat('resistencia')===60&&G().runner.stats.resistencia===60,[enC,rec,G().runner.stats.resistencia].join()];});

console.log('\n── RC-79 · Visto el día, la preparación está hecha ──');
for(const [modo,prep] of [['medio','preRacePrep'],['expres','expresPreRacePrep']])
  caso(modo+' · del briefing no se vuelve a preparar', ()=>{corredor({gameMode:modo,selectedRaces:[carrera('pinar')],screen:prep,preRaceNutrition:'nada'});const a=/ya no se cambia/.test(texto())&&pulsa(/^Confirmar/);return [a&&G().screen==='preRace'&&!botones().some(b=>/Preparación|PreRacePrep|preRacePrep/.test(b.t+b.c)),botones().map(b=>b.t).join('|')];});

console.log('\n── RC-81 · El puesto de la última pantalla es el que te dan ──');
{
  const especialidades=['fondista','montanero','tecnico','todoterreno'];
  caso('en cualquier carrera y con cualquier especialidad', ()=>{let mal=0,n=0;for(const e of especialidades)for(const id of ['pinar','octubre',T.SPEC_RACES[e][0].id])for(let i=0;i<12;i++){sinSorpresas(()=>{
      const g=enSalida(id,{runner:{specialty:e}}),segs=g.selectedRaces[0].segs.length,f=ctx.finishRace;let visto=null;
      ctx.finishRace=()=>{visto=ctx.computeLiveClass().findIndex(x=>x.me)+1;};   // lo que se ve justo antes de la meta
      try{while(g.seg<segs){if(g.screen==='aid')ctx.confirmAid();else ctx.doPace('steady');}}finally{ctx.finishRace=f;}
      const t0=g.time;n++;ctx.finishRace();if(g._raceResult.pos!==visto||g._raceResult.time!==t0)mal++;
    });}
    return [n===144&&mal===0,mal+' de '+n];});
  caso('tu especialidad te da el 8 % en su carrera y nada en las demás', ()=>{const tm=(id,e)=>{enSalida(id,{runner:{specialty:e},tras:{terrainCondition:{id:'bueno',descentMult:1,climbMult:1}}});return ctx.calcPaceCosts('steady',G().selectedRaces[0].segs[0],['steady']).tm;};const a=tm('sf2','fondista')/tm('sf2','tecnico'),b=tm('octubre','fondista')/tm('octubre','tecnico');return [Math.abs(a-0.92)<1e-9&&b===1,a+' '+b];});
  caso('a los rivales, solo en la suya', ()=>{const gana=id=>{const g=enSalida(id,{runner:{specialty:'fondista'}});g.rivals=[{name:'A',spec:'fondista',mult:1,time:0},{name:'B',spec:'tecnico',mult:1,time:0}];let a=0,b=0;const s=g.selectedRaces[0].segs[0];for(let i=0;i<400;i++){g.seg=0;g.rivals.forEach(r=>r.time=0);sinSorpresas(()=>ctx.doPace('conservar'));a+=g.rivals[0].time;b+=g.rivals[1].time;g.screen='segment';}return a/b;};const x=gana('sf2'),y=gana('octubre');return [Math.abs(x-0.97)<.004&&Math.abs(y-1)<.004,x+' '+y];});
  caso('se dice antes de salir, y con la cifra buena', ()=>{enSalida('sf2',{runner:{specialty:'fondista'},tras:{screen:'preRace'}});const a=/Es tu terreno\. Vas un 8 % más rápido/.test(texto());corredor({runner:{specialty:'fondista'},screen:'calendar',openQuarters:{cal:[1,2,3,4],mid:[],tab:[]}});const x=texto();return [a&&/8 % más rápido/.test(x)&&!/\+15 %/.test(x),a+' '+x.slice(0,300)];});
}

console.log('\n── RC-87 · La némesis, con las dos caras ──');
{
  // Cada resultado: segundos que te saca (negativo, le ganas)
  const serie=(...d)=>{const g=corredor({selectedRaces:[carrera('pinar')]});for(const x of d){Object.assign(g,{time:9000,seg:5,paceLog:[],rivals:[{name:'Kenta Morishima',flag:'🇯🇵',spec:'fondista',time:9000-x,age:30,ranking:200}],redZoneZeroHits:null});sinSorpresas(()=>ctx.finishRace());}return g;};
  const dice=g=>{Object.assign(g,{_raceInitialized:true,screen:'preRace',terrainCondition:{id:'bueno',label:'',icon:''}});return texto().match(/Kenta Morishima está en esta carrera\.?([^.]*\.)/)?.[1].replace(' ;',';').trim();};
  caso('cuenta las tuyas y dice la última, no la media', ()=>{const x=dice(serie(300,100,-50,200));return [x==='Te gana 3-1; la última vez te sacó 3 min 20 s.',x];});
  caso('si vas por delante, lo dice', ()=>{const x=dice(serie(300,100,-50,-60,-90));return [x==='Le ganas 3-2; la última vez le sacaste 1 min 30 s.',x];});
  caso('y tiene bandera aunque no corriera la última', ()=>{const g=serie(300,100);g.rivals=[{name:'Wout Declercq',flag:'🇧🇪',spec:'montanero',time:9999,age:30}];g.time=9000;sinSorpresas(()=>ctx.finishRace());return g.nemesis.name==='Kenta Morishima'&&g.nemesis.flag==='🇯🇵';});
}

console.log('\n── RC-88 · Llegar vacío: lo que dice, y hasta el invierno ──');
{
  const consecuencia=(id,o={})=>{const g=enSalida('pinar',o);for(let i=0;i<400;i++){for(const [z,m] of [[3,1],[2,1],[1,1]]){const c=ctx.resolveRedZoneConsequence(z,m,false);if(c&&c.id===id){g.postRaceConsequence=c;c.apply(g);return [g,c];}}}throw Error('no sale '+id);};
  caso('el colapso quita 8 de Resistencia, y vuelven', ()=>{const [g,c]=consecuencia('colapso_muscular');const a=g.runner.stats.resistencia;for(let i=0;i<40;i++)ctx.recoverInjurySequel(.15);return [a===52&&/−8 de Resistencia/.test(c.desc)&&g.runner.stats.resistencia===60,a+' '+g.runner.stats.resistencia];});
  caso('nada cruza el invierno', ()=>{const g=enSalida('diciembre',{selectedRaces:[carrera('diciembre')]});Object.assign(g,{nextRaceEnergyStart:65,nextRaceLegsStart:65,nextRaceHydrationStart:60,zeroedOutThisRace:true,postRaceConsequence:{id:'x',label:'x'},seasonPhase:2,screen:'seasonBalance'});ctx.doNextYear(0);ctx.resetRaceFlags();G().selectedRaces=[carrera('pinar')];G().preRaceNutrition='nada';G().dayConditionGenerated=true;ctx.initRace();return [G().runner.energy===100&&G().runner.legs===100&&G().runner.hydration===100&&!G().zeroedOutThisRace,[G().runner.energy,G().runner.legs,G().runner.hydration].join()];});
  const entrena=g=>{g.screen='expresPrep';const x=limpio(html()).match(/Entrenar fuerte .*?\+(\d)/)[1],a=g.runner.stats.resistencia;ctx.doExpresPrep('train');return [+x,g.runner.stats.resistencia-a].join();};
  caso('Exprés: el descanso obligado cuesta medio entreno, una vez', ()=>{const [g]=consecuencia('descanso_forzado',{gameMode:'expres',runner:{specialty:'fondista'}});const v=[entrena(g),entrena(g)];return [v.join('|')==='3,3|6,6',v.join('|')];});
  caso('Exprés: la sobrecarga, toda la temporada', ()=>{const [g]=consecuencia('sobrecarga',{gameMode:'expres',runner:{specialty:'fondista'}});const v=[entrena(g),entrena(g)];return [v.join('|')==='3,3|3,3',v.join('|')];});
  caso('y en Exprés no se habla de bloques', ()=>{const v=new Set();enSalida('pinar',{gameMode:'expres'});for(let i=0;i<300;i++)for(const [z,m] of [[3,1],[2,1],[1,1]])v.add(ctx.resolveRedZoneConsequence(z,m,false).desc);const mal=[...v].filter(x=>/bloque|2 carreras/.test(x));return [v.size===7&&!mal.length,mal.join(' | ')];});
}

console.log('\n── RC-89 · La tarjeta de ritmo dice lo que vas a gastar ──');
{
  const lee=()=>[...html().matchAll(/doPace\('(\w+)'\)">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/g)].map(m=>{const x=limpio(m[2]),n=k=>+(x.match(new RegExp(k+' −(\\d+(?:,\\d)?)'))||[])[1]?.replace(',','.');return {id:m[1],e:n('Energía'),h:n('Hidratación'),l:n('Piernas'),min:+(x.match(/~(\d+) min/)||[])[1]};});
  const prueba=(nombre,o,stats)=>caso(nombre, ()=>{let mal=[];for(const id of Object.keys(T.PACE_COSTS)){const g=enSalida('octubre',copia({...o,seg:1}),stats);g.seg=1;g.paceLog=['push','push'];const c=lee().find(x=>x.id===id),a={...g.runner},t0=g.time;sinSorpresas(()=>ctx.doPace(id));const r=[a.energy-g.runner.energy,a.hydration-g.runner.hydration,Math.round((a.legs-g.runner.legs)*10)/10,Math.round((g.time-t0)/60)];if(!c||[c.e,c.h,c.l,c.min].join()!==r.join())mal.push(id+': dice '+(c&&[c.e,c.h,c.l,c.min])+' y es '+r);}return [!mal.length,mal.join(' · ')];});
  prueba('Medio',{});prueba('Hardcore, con 80 de stats',{gameMode:'hardcore'},80);prueba('Fácil, saliendo a tope',{gameMode:'facil',startStrategy:'atope'});prueba('Exprés',{gameMode:'expres'});
  prueba('con nieve, calor, 50 años y en ayunas',{preRaceNutrition:'ayuno',runner:{age:50},tras:{weather:'soleado',terrainCondition:{id:'nieve',descentMult:1.3,climbMult:1.2}}});
  caso('y avisa en rojo de lo que te deja en reserva', ()=>{const g=enSalida('octubre');g.runner.legs=30;const x=html();return /Piernas<\/span><span class="pz-num pz-menos">−9,4/.test(x)&&/Piernas<\/span><span class="pz-num ">−1,9/.test(x);});
}

console.log('\n── RC-136 · La radio cuenta lo que pasa donde pasa ──');
{
  caso('caídas en bajadas, ataques en subidas, puestos en puestos', ()=>{let n=0;const mal={};for(const r of todas())for(let i=0;i<60;i++){enSalida('pinar',{selectedRaces:[copia(r)]});const segs=r.segs;for(const x of ctx.planRivalIncidents()){n++;const s=segs[x.seg-1],ok={fall:s.type==='descent',surge:s.type==='climb',aid:!!s.aid}[x.type]??true;if(!ok)mal[x.type]=(mal[x.type]||0)+1;}}return [n>3000&&!Object.keys(mal).length,n+' '+JSON.stringify(mal)];});
  caso('y ningún rival gana o pierde tiempo en silencio', ()=>{let mudos=0,n=0;for(let i=0;i<150;i++){const g=enSalida('sierra');g.rivalIncidents=ctx.planRivalIncidents();for(let k=1;k<g.selectedRaces[0].segs.length;k++){g.seg=k;g.rivalRadio=null;const a=g.rivals.map(r=>r.time);g.rivals.forEach((r,j)=>{r.time=a[j]=1000+j;});g.time=1003;ctx.applyRivalIncidents();const d=g.rivals.reduce((s,r,j)=>s+Math.abs(r.time-a[j]),0);if(d){n++;if(!g.rivalRadio||Math.abs(g.rivalRadio.delta)!==d)mudos++;}}}return [n>300&&!mudos,mudos+' de '+n];});
}

console.log('\n── RC-137 · Cada botón dice todo lo que hace ──');
{
  // La prueba 3 de RC-173. Se ejecuta cada opción muchas veces, fresco y tocado, y se mira qué cambia. El botón
  // tiene que nombrar lo que quita o da, con su cifra.
  const vis={};
  const mide=(ev,op,o)=>{const g=enSalida('sierra',copia({gameMode:/^x[pn]_/.test(ev.id)?'expres':'medio',followers:1000,gelsCarried:3,...o}));Object.assign(g.runner,o.tras?.runnerNow||{energy:60,hydration:60,legs:60});g.time=10000;g.gelsCarried=3;g.weather='nublado';if(o.bodyLoad)g.bodyLoad=o.bodyLoad;
    const e=['mental','velocidad','subida','bajada','resistencia'],a={...g.runner,f:g.followers,gel:g.gelsUsed||0,s:Object.fromEntries(e.map(k=>[k,ctx.getEffStat(k)])),p:{...g.runner.stats}};
    const c=T.CLASSIC_MID_RACE_EVENTS[ev.id],dice=(c&&!c.scenarios?c.build().choices.find(x=>x.id===op.id):op).text;   // hay botones que cambian con la carga
    ctx.resolveMidRaceEvent(ev.id,op.id);const r=g.runner;
    if(g.injuryType)Object.entries(g.injurySequel||{}).forEach(([k,v])=>{r.stats[k]+=v;});   // v125: lo que quita la tendinitis es la tendinitis, y vuelve
    return {energía:r.energy-a.energy,hidratación:r.hydration-a.hydration,piernas:r.legs-a.legs,tiempo:g.time-10000,seguidores:g.followers-a.f,gel:(g.gelsUsed||0)-a.gel,lesión:g.injuryType?1:0,
      ...Object.fromEntries(e.map(k=>[k[0].toUpperCase()+k.slice(1),ctx.getEffStat(k)-a.s[k]])),fijo:e.reduce((s,k)=>s+Math.abs(r.stats[k]-a.p[k]),0),txt:g.raceEvent,dice};};
  // «+1 min 30 s», «45 s», «2 min»… en segundos
  const tiempos=x=>{const v=[];let r=x;r=r.replace(/(\d+):(\d\d)( min)?/g,(m,a,b)=>{v.push(+a*60+ +b);return '';});r=r.replace(/(\d+) min (\d+) s\b/g,(m,a,b)=>{v.push(+a*60+ +b);return '';});r=r.replace(/(\d+) min/g,(m,a)=>{v.push(a*60);return '';});r.replace(/(\d+) s\b/g,(m,a)=>{v.push(+a);return '';});return v;};
  const eventos=()=>[...Object.keys(T.CLASSIC_MID_RACE_EVENTS).flatMap(id=>{const c=T.CLASSIC_MID_RACE_EVENTS[id];return c.scenarios?c.scenarios.map(s=>c.build({scenario:s})):[c.build()];}),...T.EXPRESS_TIMED_EVENTS,...T.EXPRESS_NARRATIVE_EVENTS];
  enSalida('sierra',{gelsCarried:3,followers:900});G().gelsCarried=3;
  const mudo={},callan=[],mienten=[],permanentes=[],signo=[];let n=0;
  for(const ev of eventos())for(const op of ev.choices){n++;
    for(const o of [{bodyLoad:30},{bodyLoad:85,tras:{runnerNow:{energy:28,hydration:40,legs:30}}}])for(let i=0;i<40;i++){
      const d=mide(ev,op,o),dice=d.dice,k0=ev.id+'/'+op.id;
      for(const k of ['energía','hidratación','piernas','seguidores','Mental','Velocidad','Subida','Bajada','Resistencia','lesión','gel']){if(!d[k])continue;
        const pal={lesión:/tendinitis/,gel:/gel|Tomártelo/}[k]||new RegExp(k),k1=k0+':'+k;
        if(!pal.test(dice)){vis[k1]=d[k];continue;}
        if(k!=='lesión'&&k!=='gel'&&!new RegExp('\\b'+Math.abs(d[k])+'\\b').test(dice)&&!(k==='piernas'&&30+d[k]<=0))vis[k1+' '+d[k]]=1;}
      if(d.tiempo){const v=tiempos(dice);if(!v.includes(Math.abs(d.tiempo)))vis[k0+':tiempo '+d.tiempo]=1;else if((d.tiempo<0)!==/ganas/.test(dice.slice(0,dice.search(/;/)<0?undefined:dice.search(/;/)))&&!/;/.test(dice))signo.push(k0);}
      // v127: y el desenlace cuenta lo que ha pasado, con su cifra (los topes de 0 y 100 aparte)
      for(const k of ['energía','hidratación','piernas','seguidores','Mental','Velocidad','Subida','Bajada','Resistencia'])if(d[k]&&!(k==='piernas'&&30+d[k]<=0)&&!new RegExp((d[k]>0?'\\+':'−')+Math.abs(d[k])+' '+k).test(d.txt))mudo[k0+':'+k+' '+d[k]]=1;
      if(d.tiempo&&!tiempos(d.txt).includes(Math.abs(d.tiempo)))mudo[k0+':tiempo '+d.tiempo]=1;
      if(d.fijo>1)permanentes.push(k0);
      if(/undefined|NaN/.test(d.txt||''))mienten.push(k0);
    }}
  t('las '+n+' opciones dicen lo que quitan y lo que dan',n>=290&&!Object.keys(vis).length,Object.keys(vis).join(' · '));
  t('y el desenlace cuenta lo que ha pasado',!Object.keys(mudo).length,Object.keys(mudo).join(' · '));
  t('si ganas tiempo lo dice, y si lo pierdes también',!signo.length,[...new Set(signo)].join(', '));
  t('nada es para siempre, salvo el +1 por deportividad',!permanentes.length,[...new Set(permanentes)].join(', '));
  t('ningún resultado sale roto',!mienten.length,mienten.join());
  const textos=eventos().flatMap(e=>[e.title,e.desc,...e.choices.map(c=>c.text)]).join('\n');
  t('sin nombres del código ni medias palabras',!/bodyLoad|\+ritmo|popularidad|una fecha o/.test(textos),(textos.match(/.*(bodyLoad|popularidad).*/)||[])[0]);
  caso('guardar los bastones es lo que dice', ()=>{enSalida('sierra');ctx.resolveMidRaceEvent('frozen_hands','no_poles');return ctx.getEffStat('velocidad')===63&&ctx.getEffStat('subida')===56&&ctx.getEffStat('mental')===60;});
  caso('sin geles, no hay gel que tomarse ni que sepa raro', ()=>{const g=enSalida('sierra');const a=T.CLASSIC_MID_RACE_EVENTS.hunger_crisis.build().choices.map(c=>c.id).join(),b=T.CLASSIC_MID_RACE_EVENTS.bad_gel.conds.every(k=>k.ok({pct:.5}));g.gelsCarried=1;return [a==='slow_hunger,snack_bar'&&!b&&T.CLASSIC_MID_RACE_EVENTS.hunger_crisis.build().choices.length===3&&T.CLASSIC_MID_RACE_EVENTS.bad_gel.conds.every(k=>k.ok({pct:.5})),a+' '+b];});
  caso('engañar resta Mental esa carrera, y nada más', ()=>{enSalida('sierra');ctx.resolveMidRaceEvent('sabotage','deceive');const a=ctx.getEffStat('mental');ctx.endRaceCleanup();return a===57&&ctx.getEffStat('mental')===60;});
}

console.log('\n── B-24, B-26 · Los menores de la carrera ──');
{
  const tras=(...p)=>{const g=corredor({bodyLoad:20});for(const [pos,n] of p){const f={pos,dnf:false,all:Array(n).fill({})};g.raceResults.push(f);ctx.animoTrasCarrera(f);}return ctx.animoMental();};
  caso('ánimo: dos últimos puestos lo bajan, dos victorias lo suben, y quedar 3.º de 5 no es un podio', ()=>{const v=[tras([14,15],[15,15]),tras([1,15],[1,15]),tras([3,5]),tras([3,15])];return [v[0]<=-3&&v[1]>=2&&v[2]===0&&v[3]===1,v.join()];});
  caso('el ayuno no suma: «−5», sin «+-»', ()=>{enSalida('pinar',{preRaceNutrition:'ayuno',tras:{screen:'preRace'}});const x=texto();return [/ayunas: energía −5/.test(x)&&!/\+-|\+0/.test(x),x.slice(0,600)];});
  caso('con entrenamiento de altura no dice que te falta', ()=>{enSalida('agosto',{club:T.CLUBS.find(c=>c.id==='montana'),tras:{screen:'preRace'}});const x=texto();return [/subes un 3 % más lento, y eso que entrenas arriba/.test(x)&&!/sin entrenamiento específico/.test(x),x.slice(0,600)];});
  caso('lesionado, ni se cobra la cena ni se promete el calentamiento', ()=>{const g=corredor({selectedRaces:[carrera('pinar')],injuryType:'tendinitis',preRaceNutrition:'pasta',warmedUp:true,taperBonus:true,screen:'preRacePrep'});const p=texto();ctx.goPreRace();const x=texto();return [g.money===3000&&!/Calentamiento hecho|tapering|Nutrición previa/.test(x)&&/Sales con tendinitis/.test(x)&&/no puedes calentar/.test(p),g.money+' '+x.slice(0,700)];});
  caso('con el protocolo pro, un gel no te baja la energía', ()=>{const g=enSalida('pinar',{gelsCarried:1});g.gelsCarried=1;g.runner.energy=110;ctx.doUseGel();return [g.runner.energy===110,g.runner.energy];});
  caso('con los años, el avituallamiento dice lo que da', ()=>{const g=enSalida('pinar',{runner:{age:52}});g.runner.energy=20;g.screen='aid';const n=+texto().match(/Comida sólida \+(\d+) energía/)[1];ctx.toggleAid('solido');ctx.confirmAid();return [n<35&&g.runner.energy===20+n,n+' '+g.runner.energy];});
  caso('no se dibuja un avituallamiento en la meta', ()=>!todas().some(r=>r.segs[r.segs.length-1].aid));
}
t.done('LA CARRERA CUADRA');
