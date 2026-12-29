// Dificultad de Clásico y Exprés (v125): una comprobación por cada RC de la tanda 6 de la revisión de la v113.
//   node tests/dificultad.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/dificultad.js   otra copia (para ver que lo viejo falla)
// Las cifras de equilibrio las enseña tests/simula-clasico.js; aquí van las que no pueden romperse, con margen.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','SPONSORS_DB','CLUBS','RIVALS_POOL','INJURY_TYPES','TRAINING_BLOCKS','PRE_RACE_NUTRITION','CLASSIC_MID_RACE_EVENTS','LIFE_ATHLETE_POOL']);
const t=scorer();semilla(ctx,125);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x)),med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
const html=()=>pinta(()=>ctx.render()),limpio=h=>h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),texto=()=>limpio(html());
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;ctx.setTimeout=f=>{f();return 0;};
const corre=codigo=>require('vm').runInContext(codigo,ctx);
const botones=()=>[...html().matchAll(/<(button|div|label)\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].filter(m=>!/\bdisabled\b/.test(m[2])).map(m=>({t:limpio(m[4]).trim(),c:m[3]}));
const pulsa=re=>{const b=botones().find(x=>re.test(x.t));if(!b)return false;corre(b.c);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const todas=()=>[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()],carrera=id=>copia(todas().find(r=>r.id===id));
const corredor=({runner,stats,...o}={})=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,ranking:400,yearStartMoney:3000},o);
  g.runner.name='Ane';g.runner.specialty='todoterreno';Object.assign(g.runner,runner);Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=typeof stats==='object'?stats[k]??60:stats??60);T.setG(g);avisos.length=0;return g;};
const enSalida=(id,o={})=>{const g=corredor({selectedRaces:[carrera(id),carrera('diciembre')],seasonPhase:1,preRaceNutrition:'nada',startStrategy:'equilibrado',dayConditionGenerated:true,...o});ctx.initRace();g.screen='segment';return g;};
const enMeta=(pos,o={},id='pinar')=>{const g=enSalida(id,o);g.seg=g.selectedRaces[0].segs.length;g.time=10000;g.rivals.forEach((r,i)=>{r.time=i<pos-1?5000+i:20000+i;});ctx.finishRace();return g;};
const sinLesion=f=>{const a=ctx.getSpecificInjury;ctx.getSpecificInjury=()=>null;try{return f();}finally{ctx.getSpecificInjury=a;}};
const MODOS=['facil','medio','dificil','hardcore'];

console.log('\n── RC-02 · En Difícil y Hardcore se puede competir siempre ──');
{
  // el tiempo de cada rival, frente al tuyo con 95 en todo y a ritmo de apretar
  const yo=m=>{const g=enSalida('sierra',{gameMode:m,year:8,ranking:12,stats:95});g.weather='nublado';return med(g.selectedRaces[0].segs.map(s=>ctx.calcPaceCosts('push',s,['push']).tm));};
  const ellos=(m,year,ranking=12,parte=0)=>{const v=[];for(let i=0;i<60;i++){const g=enSalida('sierra',{gameMode:m,year,ranking});v.push(...g.rivals.map(r=>r.mult));}v.sort((a,b)=>a-b);return parte?v[Math.floor(v.length*parte)]:med(v);};
  for(const m of ['dificil','hardcore'])caso(m+' · con 95 en todo, un tercio del pelotón va por detrás en el año 8', ()=>{const a=yo(m),b=ellos(m,8,12,0.66);return [a<b,a.toFixed(3)+' '+b.toFixed(3)];});
  caso('cada año aprietan algo más, con un tope del 5 %', ()=>{const mal=MODOS.filter(m=>{const a=ellos(m,1),b=ellos(m,20);return b>a+0.01||b<a*0.94;});return [!mal.length,mal.join()];});
  caso('llegar al top 10 no es un castigo: menos de un 7 %', ()=>{const a=ellos('hardcore',5,60),b=ellos('hardcore',5,8);return [b>a*0.93,(b/a).toFixed(3)];});
}

console.log('\n── RC-03 · Las carreras abiertas tienen quince corredores ──');
{
  caso('en todas las carreras y en todas las dificultades', ()=>{const mal=[];for(const r of todas())for(const m of MODOS){const g=enSalida('pinar',{gameMode:m,selectedRaces:[copia(r)]});if(g.rivals.length!==14)mal.push(r.id+' '+g.rivals.length);}return [!mal.length,mal.slice(0,5).join()];});
  caso('y ninguno repetido', ()=>{const g=enSalida('pinar');return new Set(g.rivals.map(r=>r.name)).size===14;});
  const S=require('./simula-clasico.js');
  const gana=(id,m)=>S.ganar(id,m,52,450,1,120).split('/').map(Number);
  caso('Medio, primer año jugando bien: se gana cerca de una de cada tres, y hay podio', ()=>{const v=['pinar','febrero','copa','abril','octubre'].map(id=>gana(id,'medio')),g=med(v.map(x=>x[0])),p=med(v.map(x=>x[1]));return [g>=15&&g<=60&&p>=65,g+' '+p];});
  caso('y cada dificultad cuesta más que la anterior', ()=>{const v=MODOS.map(m=>med(['pinar','copa','abril'].map(id=>gana(id,m)[0])));return [v[0]>v[1]&&v[1]>v[2]&&v[2]>v[3],v.map(Math.round).join(' ')];});
  caso('Hardcore, élite, con 95: entre los diez casi siempre y ganar casi nunca', ()=>{const [g,p,d]=S.ganar('mayo','hardcore',95,15,6,120).split('/').map(Number);return [g<=3&&p<=12&&d>=75,[g,p,d].join('/')];});
}

console.log('\n── RC-06 · El ranking significa algo ──');
{
  const anios=(pos,n,tier,desde=999)=>{let g;const id={local:'pinar',regional:'copa',nacional:'junio',elite:'sierra'}[tier];let r=desde;for(let i=0;i<n;i++){g=sinLesion(()=>enMeta(pos,{ranking:r},id));r=g.ranking;}return r;};
  caso('acabando siempre último, cada año estás peor', ()=>{const a=anios(15,5,'local'),b=anios(15,30,'local');return [a>=500&&b>a&&b<900,a+' '+b];});
  caso('ganando solo locales no pasas del 100', ()=>{const a=anios(1,40,'local');return [a===100,a];});
  caso('ganando regionales llegas a las nacionales, que piden 30', ()=>{const a=anios(1,40,'regional');return [a<=30&&a>10,a];});
  caso('n.º 1 se es ganando élite', ()=>{const a=anios(1,60,'elite');return [a===1,a];});
  caso('y se pierde quedando séptimo', ()=>{let r=1;r=anios(12,3,'elite',1);return [r>10,r];});
  caso('el resultado dice cuánto subes', ()=>{sinLesion(()=>enMeta(1,{ranking:300}));const x=texto();return [/Ranking 262\.º · subes 38/.test(x),x.slice(-400)];});
  caso('y si la carrera ya no te sube, lo dice', ()=>{sinLesion(()=>enMeta(2,{ranking:86}));const x=texto();return [/Ranking 86\.º · con carreras de nivel local no subes más/.test(x),x.slice(-300)];});
  caso('y cuánto bajas', ()=>{sinLesion(()=>enMeta(15,{ranking:300}));return /· bajas 1\d/.test(texto());});
}

console.log('\n── RC-08 · Resistencia, Nutrición y Mental sirven ──');
{
  const costes=(k,v,o={})=>{const g=enSalida('julio',{stats:{[k]:v}});Object.assign(g,{weather:'nublado'});Object.assign(g.runner,o);return g.selectedRaces[0].segs.map(s=>ctx.calcPaceCosts('push',s,['push']));};
  caso('Resistencia: menos piernas en todos los tramos', ()=>{const a=costes('resistencia',50),b=costes('resistencia',80);return [a.every((x,i)=>b[i].lc<x.lc*0.88),a[0].lc+' '+b[0].lc];});
  caso('Nutrición: la comida sólida devuelve más piernas', ()=>{const come=v=>{const g=enSalida('julio',{stats:{nutricion:v}});g.runner.legs=40;g.screen='aid';g.aidSelected=['solido'];ctx.confirmAid();return g.runner.legs-40;};return [come(50)>=3&&come(80)>=come(50)+4,come(50)+' '+come(80)];});
  caso('y el avituallamiento lo dice, con su cifra', ()=>{const g=enSalida('julio',{stats:{nutricion:80}});g.screen='aid';g.seg=3;return /Comida sólida \+45 s \+35 energía · \+10 piernas/.test(texto());});
  caso('Mental: con las piernas a 20, frenas menos', ()=>{const a=costes('mental',50,{legs:20})[0].tm,b=costes('mental',90,{legs:20})[0].tm;return [b<a*0.95,a+' '+b];});
  caso('y a 5 también', ()=>{const a=costes('mental',50,{legs:5})[0].tm,b=costes('mental',90,{legs:5})[0].tm;return [b<a*0.97,a+' '+b];});
  caso('la tarjeta de ritmo marca en rojo con esa misma raya', ()=>{const rojos=v=>{const g=enSalida('julio',{stats:{mental:v}});g.runner.legs=28;return (html().match(/Piernas<\/span><span class="pz-num pz-menos"/g)||[]).length;};return [rojos(90)<rojos(30),rojos(90)+' '+rojos(30)];});
}

console.log('\n── RC-09, RC-51 · La carga baja en invierno, y descansar es una vez ──');
{
  const cierra=o=>{const g=corredor({screen:'seasonBalance',seasonPhase:2,...o});ctx.doNextYear(ctx.seasonYearNet());return g;};
  caso('el invierno se lleva cuatro de cada diez puntos', ()=>{const g=cierra({bodyLoad:80});return [G().bodyLoad===48,G().bodyLoad];});
  caso('y el balance lo dice con la cifra que es', ()=>{corredor({screen:'seasonBalance',seasonPhase:2,bodyLoad:80});return /Carga El invierno descansa −32/.test(texto());});
  caso('entrenando sin correr ya no se llega a 100', ()=>{let g=corredor({});for(let y=0;y<10;y++){g=G();g.trainingPlan={1:'velocidad',2:'tecnico',3:'volumen',4:'velocidad'};ctx.applyTrainingUpTo(5);ctx.doNextYear(0);}return [G().bodyLoad<60,G().bodyLoad];});
  caso('volver al resumen no rearma el descanso', ()=>{const g=sinLesion(()=>enMeta(3,{bodyLoad:70}));ctx.postRaceContinue();ctx.doRecovery('rest');const a=g.bodyLoad;pulsa(/Ver la carrera/);pulsa(/^Continuar/);ctx.doRecovery('rest');return [g.bodyLoad===a&&/ya la has usado/.test(texto()),a+' '+g.bodyLoad];});
  caso('en la carrera siguiente, sí se puede', ()=>{const g=sinLesion(()=>enMeta(3,{bodyLoad:70}));ctx.postRaceContinue();ctx.doRecovery('rest');ctx.afterRace();return g._recoveryUsed===false;});
}

console.log('\n── RC-209 · Los tiempos son de montaña ──');
{
  // minutos por kilómetro, contando cada 100 m de subida como uno más
  const ritmo=r=>r.segs.reduce((a,s)=>a+s.base,0)/60/r.segs.reduce((a,s)=>a+s.km+Math.max(0,s.gain||0)/100,0);
  const raras=[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()].map(r=>[r.id,+ritmo(r).toFixed(2)]).filter(([,x])=>x<3.85||x>5.1);
  t('ninguna carrera va a menos de 3,85 ni a más de 5,1 min por kilómetro', !raras.length, raras.join(' · '));
}

console.log('\n── RC-211 · A los rivales les pesan los años ──');
{
  // el mismo pelotón y el mismo azar: la mitad de los populares tiene 30 años, y la otra, los que se digan
  const mult=edad=>{semilla(ctx,9);const g=corredor({selectedRaces:[{...T.RACES_DB.find(r=>r.id==='pinar')}],year:5,ranking:400});
    g.rivalFichas=Object.fromEntries(T.RIVALS_POOL.map((r,i)=>[r.name,{nace:5-(i%2?edad:30),rk:300+i,anio:5,vict:0}]));ctx.initRace();
    const m=x=>x.reduce((a,r)=>a+r.mult,0)/x.length;return [m(g.rivals.filter(r=>r.age===edad)),m(g.rivals.filter(r=>r.age===30))];};
  caso('con 41, ni se nota', ()=>{const a=mult(41)[0],b=mult(35)[0];return [Math.abs(a-b)<1e-9,a+' '+b];});
  caso('con 50 van más lentos, y con 58, más', ()=>{const a=mult(41)[0],b=mult(50)[0],c=mult(58)[0];return [b>a*1.02&&c>b*1.02,[a,b,c].join()];});
  caso('y los jóvenes del mismo pelotón, algo más rápidos', ()=>{const a=mult(41)[1],b=mult(58)[1];return [b<a&&b>a*0.93,a+' '+b];});
}

console.log('\n── RC-210 · La jornada pesa (v134) ──');
{
  const anio=(j,o={})=>{const g=corredor({bodyLoad:20,workByQuarter:j,trainingPlan:{1:'velocidad',2:'velocidad',3:'velocidad',4:'velocidad'},...o});ctx.getTrainingEvent=()=>null;ctx.applyTrainingUpTo(5);return g.bodyLoad;},todo=p=>({1:p,2:p,3:p,4:p});
  const real=ctx.getTrainingEvent;
  caso('trabajar mucho deja carga cada trimestre; media jornada, ninguna', ()=>{const v=[100,80,60,40].map(p=>anio(todo(p)));return [v[0]-v[2]===20&&v[1]-v[2]===8&&v[2]===v[3],v.join()];});
  caso('cuenta la jornada de cada trimestre, no la del que tengas abierto', ()=>{const a=anio({1:100,2:60,3:60,4:60},{currentQuarter:4}),b=anio(todo(60));return [a-b===5,a+' '+b];});
  caso('sin bloque elegido, el trabajo cansa igual', ()=>{const g=corredor({bodyLoad:20,workByQuarter:todo(100),trainingPlan:{}});ctx.applyTrainingUpTo(2);return [g.bodyLoad===25,g.bodyLoad];});
  caso('en Exprés no se trabaja', ()=>[anio(todo(100),{gameMode:'expres'})===anio(todo(60),{gameMode:'expres'}),'']);
  caso('se dice antes de elegir, en la jornada y en el entreno', ()=>{corredor({screen:'workSetup'});const x=texto();corredor({screen:'training',workByQuarter:todo(100)});const y=texto();return [/Cansancio del trabajo: \+5 de carga/.test(x)&&/no te deja carga/.test(x)&&/con 5 del trabajo/.test(y),y.slice(0,400)];});
  ctx.getTrainingEvent=real;
}

console.log('\n── RC-10 · La marca propia no regala el dinero ──');
{
  caso('tarda más de dos años en pagarse', ()=>{corredor({ownBrand:{launched:1,hasEmployee:false}});const m=ctx.monthlyBrandIncome();return [m>0&&2500/m>24,m];});
  caso('con empleado da algo más', ()=>{corredor({ownBrand:{launched:1,hasEmployee:false}});const a=ctx.monthlyBrandIncome();G().ownBrand.hasEmployee=true;const b=ctx.monthlyBrandIncome();return [b>a&&b<a*2,a+' '+b];});
  caso('Finanzas enseña esas cifras', ()=>{corredor({activeTab:'finances',screen:'seasonStart',money:3000,year:4});const a=/\+€90\/mes/.test(texto());G().ownBrand={launched:1,hasEmployee:false};const b=/Ingresos de la marca \+€90/.test(texto());G().ownBrand.hasEmployee=true;return [a&&b&&/Neto de la marca \+€140/.test(texto()),a+' '+b];});
  caso('y con jornada completa, sus 6 h cuestan entreno', ()=>{corredor({});const a=ctx.effForWork(1,100);G().ownBrand={launched:1,hasEmployee:false};return ctx.effForWork(1,100)<a-0.1;});
}

console.log('\n── RC-11 · Prepararse cuenta ──');
{
  const sale=o=>{const g=enSalida('julio',o);return [g.runner.energy,g.runner.legs];};
  caso('la descarga: +6 y +6', ()=>{const a=sale({taperBonus:true});return [a.join()==='106,106',a.join()];});
  caso('la pasta da energía y piernas', ()=>{const a=sale({preRaceNutrition:'pasta'});return [a.join()==='108,103',a.join()];});
  caso('el protocolo pro, más; y nunca de 110', ()=>{const a=sale({preRaceNutrition:'pro',year:3,sponsors:{...T.freshState().sponsors,nutricion:{statBonus:{}}},taperBonus:true});return [a.join()==='110,110',a.join()];});
  caso('un buen día se nota', ()=>{const g=enSalida('julio',{dayCondition:{id:'dia_especial',energyMod:7,legsMod:5,hydMod:0,label:'x',icon:'x'}});return [g.runner.legs===105,g.runner.legs];});
  caso('nada que cure te baja de donde sales', ()=>{const g=enSalida('julio',{taperBonus:true});g.dropbagItems=['zapatillas'];ctx.useDropbag('zapatillas');return g.runner.legs===106;});
  caso('y recargar en la salida no te lo quita', ()=>{const g=enSalida('julio',{taperBonus:true,preRaceNutrition:'pasta'}),a=[g.runner.energy,g.runner.legs].join();g.screen='preRace';ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);const b=[G().runner.energy,G().runner.legs].join();return [a===b&&a==='110,109',a+' → '+b];});
  caso('la cena dice lo que da', ()=>{corredor({selectedRaces:[carrera('julio')],screen:'preRacePrep'});return /Energía \+8 · Piernas \+3 · €5/.test(texto());});
  caso('el consejo del calentamiento va al derecho', ()=>{const x=id=>{corredor({selectedRaces:[carrera(id)],screen:'preRacePrep'});return texto();};return /En una carrera así de larga compensa/.test(x('sierra'))&&/se nota poco/.test(x('pinar'));});
}

console.log('\n── RC-12 · El suelo frena a todos ──');
{
  const tramo=(tipo,suelo,id='julio')=>{let s=0;for(let i=0;i<30;i++){const g=enSalida(id);g.terrainCondition=suelo;g.seg=g.selectedRaces[0].segs.findIndex(x=>x.type===tipo);const b=g.selectedRaces[0].segs[g.seg].base;g.rivalIncidents=[];const a=g.rivals.map(r=>r.time),m=g.rivals.map(r=>r.mult);ctx.doPace('steady');s+=med(g.rivals.map((r,k)=>(r.time-a[k])/b/m[k]));}return s/30;};
  const bueno={id:'bueno',climbMult:1,descentMult:1},nieve={id:'nieve',climbMult:1.2,descentMult:1.3};
  caso('con nieve, los rivales suben un 20 % más lentos y bajan un 30 %', ()=>{const a=tramo('climb',nieve)/tramo('climb',bueno),b=tramo('descent',nieve)/tramo('descent',bueno);return [Math.abs(a-1.2)<.02&&Math.abs(b-1.3)<.02,a.toFixed(2)+' '+b.toFixed(2)];});
  caso('en altitud, un 5 % subiendo', ()=>{const a=tramo('climb',bueno,'monteperdido')/tramo('climb',bueno);return [Math.abs(a-1.05)<.02,a.toFixed(3)];});
  caso('y la previa lo dice', ()=>{const g=enSalida('monteperdido');g.terrainCondition={...nieve,label:'Nieve',icon:'❄'};g.screen='preRace';const x=texto();return /Todos vais mucho más despacio/.test(x)&&/Los rivales, un 5 %/.test(x);});
}

console.log('\n── RC-19 · Exprés: tres formas de preparar la carrera ──');
{
  const prepara=x=>{const g=corredor({gameMode:'expres',selectedRaces:[carrera('julio')],screen:'expresPrep',preRaceNutrition:'nada',bodyLoad:40});const s={...g.runner.stats};ctx.doExpresPrep(x);g.preRaceNutrition='nada';g.dayConditionGenerated=true;ctx.initRace();return {piernas:g.runner.legs,sube:ctx.getEffStat('subida'),res:g.runner.stats.resistencia-s.resistencia,carga:g.bodyLoad,g};};
  caso('entrenar es para siempre; descansar, piernas; el foco, la ruta', ()=>{const a=prepara('train'),b=prepara('rest'),c=prepara('focus');return [a.res===6&&a.piernas===100&&b.piernas===106&&b.res===0&&c.sube===64&&a.sube===60,[a.res,b.piernas,c.sube].join()];});
  caso('lo de la ruta dura una carrera', ()=>{const {g}=prepara('focus');ctx.endRaceCleanup();return ctx.getEffStat('subida')===60&&g.runner.stats.subida===60&&!g.rutaVista;});
  caso('y los botones lo dicen', ()=>{corredor({gameMode:'expres',selectedRaces:[carrera('julio')],screen:'expresPrep'});const x=texto();return /energía \+6 y piernas \+6/.test(x)&&/Subida y Bajada \+4/.test(x);});
}

console.log('\n── RC-23 · Cien kilómetros de montaña no se corren en 5h40 ──');
caso('entre 9 y 12 h y media, sin entreno de altura', ()=>{const h=v=>{enSalida('sf3',{stats:v}).terrainCondition={id:'bueno',climbMult:1,descentMult:1};return carrera('sf3').segs.reduce((a,s)=>a+s.base*ctx.calcPaceCosts('steady',s,['steady']).tm,0)/3600;};return [h(80)>9&&h(50)<12.5,h(80).toFixed(1)+' '+h(50).toFixed(1)];});

console.log('\n── RC-80 · Una lesión te deja tocado ──');
{
  const cae=(f,o={})=>{const g=enSalida('pinar',{selectedRaces:['pinar','abril','agosto','octubre'].map(carrera),...o});g.midRaceEvent=T.CLASSIC_MID_RACE_EVENTS.bad_fall.build();g.screen='midRaceEvent';
    const m=ctx.Math.random;ctx.Math.random=()=>0;try{ctx.resolveMidRaceEvent('bad_fall','run_fall');}finally{ctx.Math.random=m;}return f(g);};
  const meta=g=>{g.seg=5;g.time=9000;sinLesion(()=>ctx.finishRace());return g;};
  caso('la tendinitis que te haces corriendo sigue ahí al cruzar la meta', ()=>cae(g=>{meta(g);return g.injuryType==='tendinitis';}));
  caso('quita stats, y queda en el historial y en la fila de hoy', ()=>cae(g=>{const a=g.runner.stats.bajada;meta(g);return [a===55&&g.injuryHistory.length===1&&g.raceResults[0].injuryType==='tendinitis',a+' '+g.injuryHistory.length];}));
  caso('a la siguiente sales tocado, y después se cura', ()=>cae(g=>{meta(g);ctx.afterRace();g.preRaceNutrition='nada';ctx.initRace();const l=g.runner.legs;meta(g);return [l===65&&g.injuryType===null,l+' '+g.injuryType];}));
  caso('abandonar no es peor que terminar', ()=>cae(g=>{ctx.doAbandonConfirmed();ctx.afterRace();g.preRaceNutrition='nada';ctx.initRace();return [g.runner.legs===65,g.runner.legs];}));
  const vuelta=(tipo,o={})=>{const g=enSalida('pinar',{selectedRaces:['pinar','febrero','abril','agosto','octubre'].map(carrera),...o});g.seg=5;g.time=9000;const a=ctx.getSpecificInjury;ctx.getSpecificInjury=()=>tipo;try{ctx.finishRace();}finally{ctx.getSpecificInjury=a;}ctx.afterRace();while(g._raceResult?.kind==='baja'&&g.screen==='raceResult')ctx.skipInjuredRace();return g;};
  caso('tras la baja de una rotura no sales al cien por cien', ()=>{const g=vuelta('rotura');g.screen='preRacePrep';const x=texto();g.preRaceNutrition='nada';g.dayConditionGenerated=true;g.dayCondition=null;ctx.initRace();return [g.runner.legs===58&&g.runner.energy===70&&/Aún no estás del todo/.test(x)&&/piernas 58 %/.test(x),[g.runner.energy,g.runner.legs].join()];});
  caso('el fisio reduce el impacto de verdad', ()=>{corredor({injuryType:'tendinitis'});const a=ctx.saleTocado().legs;G().spending.fisio=true;const b=ctx.saleTocado().legs;G().selectedRaces=[carrera('pinar')];G().screen='preRacePrep';return [b>a&&texto().includes('Piernas '+b+' %'),a+' '+b];});
}

console.log('\n── RC-82 · La tormenta sale lo que se anuncia, y siempre empeora ──');
{
  caso('Harrigorri y los Glaciares: el riesgo que dicen', ()=>{const mal=[];for(const id of ['mayo','sm3','monteperdido']){let n=0;const N=700,r=carrera(id);for(let i=0;i<N;i++){const g=enSalida(id);while(g.seg<r.segs.length-1){const e=(g.midRaceEventTriggered={...Object.fromEntries(Object.values(T.CLASSIC_MID_RACE_EVENTS).filter(x=>x.key!=='storm').map(x=>[x.key,true])),storm:g.midRaceEventTriggered.storm},g.seg++,ctx.checkMidRaceEvents());if(e&&e.id==='storm'){n++;break;}}}
    if(n/N>r.weather_risk+0.05||n/N<r.weather_risk-0.12)mal.push(id+' '+(n/N).toFixed(2)+' de '+r.weather_risk);}return [!mal.length,mal.join(' · ')];});
  const sed=(clima,op)=>{const g=enSalida('sm3');g.weather=clima;g.clima=null;if(op)ctx.resolveMidRaceEvent('storm',op);return ctx.calcPaceCosts('push',g.selectedRaces[0].segs[0],['push']).hc;};
  caso('con cualquier tiempo, bebes más; y a cuerpo, más todavía', ()=>{const v=['nublado','soleado','extremo'].map(c=>[sed(c),sed(c,'shelter'),sed(c,'push_through')]);return [v.every(([a,b,c])=>b>a&&c>b),JSON.stringify(v)];});
  caso('en Exprés también', ()=>{const f=op=>{const g=enSalida('sm3',{gameMode:'expres'});g.weather='extremo';const s=()=>ctx.calcPaceCosts('push',g.selectedRaces[0].segs[0],['push']).hc,a=s();ctx.resolveMidRaceEvent('xp_storm_timed',op);return s()>a;};return f('shelter_storm');});
  caso('el tiempo de antes se guarda con la partida', ()=>{const g=enSalida('sm3');g.weather='extremo';ctx.resolveMidRaceEvent('storm','shelter');const a=ctx.calcPaceCosts('push',g.selectedRaces[0].segs[0],['push']).hc;ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return ctx.calcPaceCosts('push',G().selectedRaces[0].segs[0],['push']).hc===a;});
}

console.log('\n── RC-102 · Los avisos de carga y el riesgo son lo mismo ──');
{
  const riesgo=(m,load)=>{corredor({gameMode:m,selectedRaces:[carrera('pinar')]});let n=0;for(let i=0;i<1500;i++)if(ctx.getSpecificInjury([],load))n++;return n/1500;};
  caso('sin aviso rojo no hay riesgo, y con él sí, en todos los modos', ()=>{const mal=[];for(const m of [...MODOS,'expres']){corredor({gameMode:m});const l=ctx.getLoadThresholdsByMode(),a=riesgo(m,l.warningLevel2-1),b=riesgo(m,l.warningLevel2),c=riesgo(m,l.criticalLevel);if(a!==0||!(b>0)||!(c>b))mal.push(m+' '+[a,b,c].map(x=>x.toFixed(2)));}return [!mal.length,mal.join(' · ')];});
  caso('la barra marca la raya de tu dificultad', ()=>MODOS.every(m=>{corredor({gameMode:m,screen:'training',selectedRaces:[carrera('pinar')]});const l=ctx.getLoadThresholdsByMode();return html().includes('left:'+l.warningLevel2+'%')&&html().includes(l.warningLevel2+' %</strong>');}));
  caso('la ayuda ya no dice que el invierno no la quita', ()=>{corredor({screen:'training'});return !/no baja sola/.test(html());});
}

console.log('\n── RC-103 · Fallar a una marca tiene consecuencias ──');
{
  const falla=(n,o={})=>{corredor({sponsors:{...T.freshState().sponsors,ropa:{...copia(T.SPONSORS_DB.find(s=>s.id==='altitudopro')),duration:9}},...o});for(let i=0;i<n;i++)ctx.doNextYear(0);return G();};
  caso('un año, te multan y sigue; dos seguidos, se va', ()=>!!falla(1).sponsors.ropa&&!falla(2).sponsors.ropa);
  caso('avisa antes', ()=>{falla(1);G().screen='sponsors';return /si vuelves a fallar, se va tres temporadas/.test(texto());});
  caso('y no vuelve en tres temporadas', ()=>{const g=falla(2),s=T.SPONSORS_DB.find(x=>x.id==='altitudopro'),y=g.year,v=[0,1,2,3].map(k=>{g.year=y+k;return !!ctx.sponsorNo(s);});return [v.join()==='true,true,true,false',v.join()];});
  caso('cumplir en medio borra la cuenta', ()=>{falla(1);G().raceResults=[1,2,3,4].map(i=>({id:'x'+i,name:'x',pos:5,time:9000,dnf:false,prize:0,all:[]}));ctx.doNextYear(0);ctx.doNextYear(0);return !!G().sponsors.ropa;});
  caso('«Correr 4+» pide correrlas', ()=>{const s=T.SPONSORS_DB.find(x=>x.objKey==='race4');const g=corredor({selectedRaces:['pinar','copa','abril','octubre'].map(carrera)});const a=ctx.checkSponsorObjective(s);g.selectedRaces.forEach((r,i)=>ctx.recordDNF(r,i?'abandono':'lesion',i?{}:{injured:true}));const b=ctx.checkSponsorObjective(s);g.raceResults[0].injured=false;return [!a&&!b&&ctx.checkSponsorObjective(s),a+' '+b];});
}

console.log('\n── RC-104 · Los seguidores que se van, se dicen ──');
{
  const fin=[{id:'pinar',name:'x',pos:5,time:9000,dnf:false,prize:0,all:[]}];
  caso('el balance lo avisa con la cifra que es', ()=>{corredor({screen:'seasonBalance',seasonPhase:2,followers:5200,raceResults:fin});const x=texto();ctx.doNextYear(ctx.seasonYearNet());return [/Seguidores En todo el año no te has dejado ver: se va el 10 % −520/.test(x)&&G().followers===4680,G().followers+' '+x.slice(-900,-500)];});
  caso('la invitación prometida llega', ()=>{corredor({screen:'seasonBalance',seasonPhase:2,followers:5200,raceResults:fin});ctx.doNextYear(ctx.seasonYearNet());return [G().repInvitations.length===1&&G().repInvitations[0].tier==='regional',G().repInvitations.length];});
  caso('Reputación dice cómo evitarlo, y con una acción se evita', ()=>{corredor({activeTab:'fame',followers:5200,raceResults:fin});const g=G(),b=ctx.recorteSeguidores();g.fameActionsThisSeason={reel:1};return !!b&&ctx.recorteSeguidores()===null;});
}

console.log('\n── RC-191, RC-202, RC-207 · Entreno ──');
{
  caso('cada día de vacaciones suma, y ninguno es un escalón entero', ()=>{corredor({});const v=[0,1,2,3,4,5].map(n=>{G().vacByQuarter={1:n,2:0,3:0,4:0};return ctx.effForWork(1,100);});const pasos=v.slice(1).map((x,i)=>x-v[i]);return [pasos.every(p=>p>0.02&&p<0.09),pasos.map(p=>p.toFixed(3)).join()];});
  caso('cada jornada rinde lo suyo (RC-210, v134)', ()=>{corredor({});const v=[100,80,60,40,0].map(p=>ctx.effForWork(1,p).toFixed(2)).join();return [v==='0.36,0.62,0.86,0.94,1.00',v];});
  const suma=id=>Object.values(T.TRAINING_BLOCKS.find(b=>b.id===id).effects).reduce((a,b)=>a+b,0);
  caso('la recuperación entrena menos que cualquier bloque duro', ()=>{const v=['recuperacion','volumen','velocidad','tecnico'].map(suma);return [v.slice(1).every(x=>x>v[0]),v.join()];});
  const solapa=(horas,pct)=>{const a=copia(T.LIFE_ATHLETE_POOL[0]);a.currentStats={...a.baseStats};return corredor({carreraVida:true,lifecyclePhase:'overlap',lifeAthlete:a,lifeAthleteHours:horas,workByQuarter:{1:pct,2:pct,3:pct,4:pct},selectedRaces:[carrera('pinar')],screen:'training'});};
  caso('con 5 h de entreno no le puedes dar 10 a tu atleta', ()=>{const g=solapa(0,100);ctx.setAthleteHours(10);return [g.lifeAthleteHours===0&&/Solo tienes 5 h/.test(avisos.join())&&/Solo tienes 5 h"/.test(html()),g.lifeAthleteHours];});
  caso('con 16, sí', ()=>{const g=solapa(0,60);ctx.setAthleteHours(10);return g.lifeAthleteHours===10;});
  caso('y si luego trabajas más, cuentan las que tienes', ()=>{solapa(10,100);return [ctx.horasAtleta()===5&&ctx.coachHorasEff()===0.85,ctx.coachHorasEff()];});
}
t.done('LA DIFICULTAD CUADRA');
