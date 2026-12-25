// Canicross y La Protectora (v122): una comprobación por cada RC de la tanda 7 de la revisión de la v113, pulsando los
// botones que pinta cada pantalla.
//   node tests/canicross.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/canicross.js   otra copia (para ver que lo viejo falla)
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','CANICROSS_RACES','CN_EVENTS_POS','CN_EVENTS_NEG','CN_EVENTS_RARE','CN_EVENTS_SPECIAL','CN_CONSUMABLES','CN_REV','CN_MONTHS','CN_BEHAVIOURS',
  'PR_CASOS','PR_GESTOS','PR_SENALES','PR_EVENTOS','serializableState','sanitizeState','migrateState','ACHIEVEMENTS']);
const t=scorer();semilla(ctx,122);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const limpio=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),html=()=>pinta(()=>ctx.render()),texto=()=>limpio(html());
const avisos=[];let pregunta='',digo=true;ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=x=>{pregunta=String(x);return digo;};ctx.setTimeout=f=>{f();return 0;};
const pulsa=re=>{const b=[...html().matchAll(/<(button|div|label)\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].find(m=>re.test(limpio(m[4]))&&!/\bdisabled\b/.test(m[2]));
  if(!b)return false;require('vm').runInContext(b[3],ctx);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const conAzar=(v,f)=>{const M=ctx.Math;ctx.Math=Object.assign(Object.create(M),{random:()=>v});try{return f();}finally{ctx.Math=M;}};
const carrera=id=>T.CANICROSS_RACES.find(r=>r.id===id),evento=id=>[...T.CN_EVENTS_POS,...T.CN_EVENTS_NEG,...T.CN_EVENTS_RARE,...T.CN_EVENTS_SPECIAL].find(e=>e.id===id);
// Una partida de Canicross en el hub, con un perro que puede correr
function partida(o={},dog={}){
  const g=Object.assign(T.freshState(),{gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:500,cnSeason:2,screen:'canicrossHub',activeTab:'game',cnEmpezada:true},o);
  g.runner.name='Ane';g.runner.age=30;T.setG(g);avisos.length=0;
  if(dog!==null)Object.assign(ctx.cnAddDog(ctx.cnInitDog('Txuri',dog.breed||'mestizo')),{bond:60,peakBond:60,age:3,temperament:['estoico'],sex:'macho'},dog);
  return g;
}
const apunta=(...ids)=>{G().cnSelectedRaces=ids.map(carrera);};
const mes=(p={solo:0,perro:6,juntos:14,descanso:20})=>{G().cnHoursPlan={...p};ctx.cnAdvanceWeek();};
// En carrera, en el tramo `i`, sin nada pendiente
function enCarrera(id,i=0,o={}){
  const g=partida({},o.dog);apunta(id);g.cnMonthIdx=T.CN_MONTHS.indexOf(carrera(id).month);
  conAzar(0.5,()=>ctx.cnStartRace(0));const rs=g.cnRaceState;rs.morning=null;Object.assign(rs,{currentSeg:i,sync:80,weatherTimeline:rs.segs.map(()=>'seco')},o.rs);g.screen='canicrossSegment';return rs;
}

console.log('\n── RC-92 · La baja se cuenta en meses ──');
{
  const lesion=(tipo,n)=>{const g=partida({cnMonthIdx:0});apunta('cn_otono');const d=g.dogs[0];ctx.cnStartRace(0);g.cnRaceState.morning=null;g.cnRaceState.injuryPending=tipo;g.cnRaceState.pack={booties:1};d.condition=null;ctx.cnFinishRace();
    const out=[];for(let i=0;i<n;i++){d.condition=null;d.bond=80;mes();out.push(ctx.cnCanRace());}return out.join();};
  caso('unas almohadillas en octubre: noviembre no, diciembre sí', ()=>{const r=lesion('almohadillas',3);return [r==='false,true,true',r];});
  caso('una luxación: dos meses, no dos años', ()=>{const r=lesion('luxacion',4);return [r==='false,false,true,true',r];});
  const herido=(tipo,n)=>partida({cnMonthIdx:1},{injury:tipo,injuryRaces:n,injuryMes:0,health:60});
  caso('la revisión básica quita un mes', ()=>{const g=herido('luxacion',2);ctx.cnCallVet('basic');const a=g.dogs[0].injuryRaces;ctx.cnCallVet('basic');return [a===1&&g.dogs[0].injury===null&&g.cnMoney===400,a+' '+g.dogs[0].injury];});
  caso('el tratamiento completo lo cura del todo y le sienta bien', ()=>{const g=herido('luxacion',2);ctx.cnCallVet('complete');return [g.dogs[0].injury===null&&ctx.cnCanRace()&&g.dogs[0].health>60,JSON.stringify(g.dogs[0].injuryRaces)];});
  caso('sin nada que curar, el veterinario no cobra', ()=>{const g=partida();ctx.cnCallVet('complete');return [g.cnMoney===500,g.cnMoney];});
  caso('el verano lo cura todo', ()=>{const g=herido('luxacion',2);g.dogs[0].condition={id:'tos',daysLeft:9,severity:2};ctx.cnDoSeasonTransition();return g.dogs[0].injury===null&&g.dogs[0].condition===null;});
  caso('«Perro de hierro» no cuenta una temporada con lesión, aunque ya esté curado', ()=>{const g=partida({_cnDogHealthyStreak:2,cnMonthIdx:0});apunta('cn_otono');ctx.cnStartRace(0);g.cnRaceState.morning=null;g.cnRaceState.injuryPending='almohadillas';ctx.cnFinishRace();g.dogs[0].injury=null;ctx.cnDoSeasonTransition();return [g._cnDogHealthyStreak===0,g._cnDogHealthyStreak];});
  caso('se nombra la lesión, no su código', ()=>{const g=partida({cnMonthIdx:0});apunta('cn_otono');ctx.cnStartRace(0);g.cnRaceState.morning=null;g.cnRaceState.injuryPending='golpe_calor';ctx.cnFinishRace();const x=texto();return [/Golpe de calor · 1 mes de baja/.test(x)&&!/golpe_calor/.test(x),x.slice(0,300)];});
}

console.log('\n── RC-44 y RC-75 · Displasia, retiro y edad ──');
{
  const cierra=(opt,o={},d={})=>{const g=partida({cnMonthIdx:6,cnSeason:4,screen:'canicrossDisplasia',_cnDislasiaEvent:true,...o},{age:5,health:90,...d});ctx.cnResolveDislasia(opt);return g;};
  caso('retirarle cierra la temporada: el nuevo empieza en octubre', ()=>{const g=cierra('retire');const a=[g.cnSeason,g.cnMonthIdx,g.screen].join();ctx.cnNewDogAfterRetirement();return [a==='5,0,canicrossDogRetirement'&&g.dogs[0].retired&&g.cnMoney>500,a];});
  caso('retirarle tú con marzo terminado, también', ()=>{const g=partida({cnMonthIdx:6});ctx.cnRetireDog();return [g.cnSeason===3&&g.cnMonthIdx===0&&g.screen==='canicrossDogRetirement',g.cnSeason+' '+g.screen];});
  caso('ignorarla quita 5 de salud cada mes', ()=>{const g=cierra('ignore');const d=g.dogs[0],a=d.health;for(let i=0;i<3;i++){d.condition=null;G().cnHoursPlan={solo:40,perro:0,juntos:0,descanso:0};ctx.cnAdvanceWeek();}return [a-d.health===15,a+' → '+d.health];});
  caso('y solo deja una temporada más', ()=>{const g=cierra('ignore');g.cnMonthIdx=6;ctx.cnEndSeason();return [g.dogs[0].retired&&g.screen==='canicrossDogRetirement'&&/cadera/.test(texto()),g.screen];});
  caso('tratarla deja dos', ()=>{const g=cierra('treat');g.cnMonthIdx=6;ctx.cnEndSeason();const una=g.dogs[0].retired;g.cnMonthIdx=6;ctx.cnEndSeason();return [!una&&g.dogs[0].retired,una+' '+g.dogs[0].retired];});
  caso('la pantalla lo dice con esas cifras, y en castellano', ()=>{partida({screen:'canicrossDisplasia'});const x=texto();return [/dos temporadas más/.test(x)&&/5 de salud cada mes/.test(x)&&!/Health|Stats/.test(x),x];});
  caso('con doce años ya no se compite', ()=>{const g=partida({cnMonthIdx:6},{age:11,health:95});ctx.cnEndSeason();return [g.dogs[0].retired&&g.dogs[0].age===12&&/12 años/.test(texto()),g.dogs[0].age];});
  caso('y se avisa la temporada antes', ()=>{partida({activeTab:'runner'},{age:11});const x=texto();return [/última temporada/.test(x),x.slice(0,200)];});
  caso('adoptar en enero no vuelve a «Septiembre»', ()=>{const g=partida({cnMonthIdx:3});ctx.cnRetireDog();g.screen='canicrossPreseason';ctx.cnAddDog(ctx.cnInitDog('Lur','mestizo'));const x=texto();return [!/Septiembre/.test(x)&&/Enero/.test(x),x.slice(0,160)];});
  caso('antes de retirarle, dice qué va a ser de él', ()=>{partida({activeTab:'runner'},{age:4,health:90});digo=false;pulsa(/^ ?Retirar a/);digo=true;return [/seguirá corriendo/.test(pregunta)&&!G().dogs[0].retired,pregunta];});
  caso('el que se queda en casa cumple años', ()=>{const g=partida();const a=g.dogs[0];a.retired=true;a.status='casa';const e=a.age;ctx.cnAddDog(ctx.cnInitDog('Lur','mestizo'));ctx.cnDoSeasonTransition();return [a.age===e+1,a.age];});
  caso('«se retira gastado» no sale con el perro sano', ()=>{const g=partida({},{retired:true,destiny:'frio',status:'adoptado',health:100,peakBond:20});g.screen='canicrossDogRetirement';const x=texto();return [!/gastado|más de lo que tenía/.test(x)&&/No llegasteis a conoceros/.test(x),x];});
  caso('el de un corredor retirado llega con cuatro años y entrenado', ()=>{const g=partida({},null);const real=ctx.document.getElementById;Object.assign(g,{_cnDogBreed:'mestizo',_cnAdoptionOrigin:'retirado'});ctx.document.getElementById=id=>id==='dogname'?{value:'Lur'}:real(id);ctx.doCreateDog();ctx.document.getElementById=real;const d=g.dogs[0];return [d.age===4&&d.stamina>50,d.age+' '+d.stamina];});
  caso('pide el vínculo que de verdad hace falta', ()=>{partida({cnSeason:4,screen:'canicrossCreateDog'},null);const x=texto();return [/Necesitas 30 de vínculo/.test(x),x.slice(-200)];});
}

console.log('\n── RC-93 · Cada perro, lo suyo ──');
{
  const g=partida();const a=g.dogs[0];g.cnRaceResults=[{season:1,pos:1,time:1100,dogId:a.id,raceId:'x'},{season:1,pos:3,time:1200,dogId:a.id,raceId:'y'}];
  caso('el anterior conserva sus victorias', ()=>ctx.cnComputeDogStats().victories===1);
  caso('el nuevo empieza de cero', ()=>{ctx.cnAddDog(ctx.cnInitDog('Lur','mestizo'));const s=ctx.cnComputeDogStats();return [s.victories===0&&s.podiums===0&&s.bestTime===null,JSON.stringify(s)];});
  caso('cada carrera apunta quién la corrió', ()=>{const g=partida({cnMonthIdx:0});apunta('cn_otono');ctx.cnStartRace(0);ctx.cnFinishRace();return g.cnRaceResults[0].dogId===g.dogs[0].id;});
  caso('«Toda una vida juntos» pide el mismo perro', ()=>{const L=T.ACHIEVEMENTS.find(x=>x.id==='cn_same_dog_win'),g=partida({cnSeason:8});g.dogs[0].birthSeason=7;g.cnRaceResults=[{season:8,pos:1,dogId:g.dogs[0].id}];const no=L.check();g.dogs[0].birthSeason=1;return [!no&&L.check(),no];});
}

console.log('\n── RC-94 · Lo que se promete, pasa ──');
{
  caso('el malinois que no entrena pierde 12 de vínculo; los demás, no', ()=>{const f=b=>{const g=partida({},{breed:b,bond:60});g.cnHoursPlan={solo:20,perro:0,juntos:0,descanso:20};ctx.cnApplyMonthHours();return g.dogs[0].bond;};const m=f('malinois'),h=f('husky');return [h-m===12,m+' '+h];});
  caso('de baja no se le tiene en cuenta', ()=>{const g=partida({},{breed:'malinois',injury:'luxacion',injuryRaces:2});g.cnHoursPlan={solo:0,perro:0,juntos:0,descanso:40};const a=g.dogs[0].bond;ctx.cnApplyMonthHours();return [g.dogs[0].bond>=a,g.dogs[0].bond];});
  const tramo=(id)=>{const rs=enCarrera('cn_guadarrama',1);if(id)ctx.cnApplyEventAuto(evento(id),rs);const a=rs.time||0;rs.behaviour={id:'clavado',wants:'mantener'};conAzar(0.99,()=>ctx.cnDecide('mantener',''));return (rs.time||0)-a;};
  caso('«Lleváis el mismo ritmo» hace más rápido el tramo que viene', ()=>{const n=tramo(),r=tramo('ritmo');return [r<n*0.98,n+' → '+r];});
  caso('«Se adelanta a lo que vas a hacer», también', ()=>{const n=tramo(),r=tramo('autopilot');return [r<n*0.97,n+' → '+r];});
  caso('«te arrastra cuesta arriba» te descansa las piernas', ()=>{const rs=enCarrera('cn_guadarrama',1,{rs:{runnerEnergy:50}});ctx.cnApplyEventAuto(evento('cuesta'),rs);return [rs.runnerEnergy===60,rs.runnerEnergy];});
  caso('en cada pregunta, ninguna opción es peor en todo', ()=>{const mal=[...T.CN_EVENTS_NEG,...T.CN_EVENTS_SPECIAL].filter(e=>e.options&&!e.options.some(o=>o.injuryRisk)).filter(e=>{const [a,b]=e.options,p=(x,y)=>(x.bondMod||0)<=(y.bondMod||0)&&(x.timeLoss||0)>=(y.timeLoss||0);return p(a,b)||p(b,a);});return [!mal.length,mal.map(e=>e.id).join()];});
  caso('y el botón dice los segundos que cuesta', ()=>{const mal=[...T.CN_EVENTS_NEG,...T.CN_EVENTS_SPECIAL].flatMap(e=>e.options||[]).filter(o=>o.timeLoss&&!/\+\d+ (s|min)/.test(o.label));return [!mal.length,mal.map(o=>o.label).join(' | ')];});
  caso('Mental ayuda a que obedezca', ()=>{const rs=enCarrera('cn_guadarrama',0,{dog:{bond:40}}),d=G().dogs[0],s=G().runner.stats;s.mental=40;const a=ctx.cnObedience(d,rs,'forward');s.mental=90;return [ctx.cnObedience(d,rs,'forward')>a+0.05,a];});
  caso('y se ve en tu pestaña', ()=>{partida();return /Mental/.test(texto());});
  caso('diez temporadas de pretemporada no la llevan a 100', ()=>{const g=partida();g.runner.stats.mental=50;for(let i=0;i<12;i++){g.cnPreseasonDone=[];['salida','social'].forEach(ctx.cnDoPreseasonAct);}return [g.runner.stats.mental<95&&g.runner.stats.mental>70,g.runner.stats.mental];});
}

console.log('\n── RC-75 · Los eventos miran dónde estáis ──');
{
  const sale=(rs,n=1500)=>{const v={};for(let i=0;i<n;i++){rs.eventLog=[];ctx.pasaVez?.('canicross');const e=ctx.cnPickEvent.length&&T.CN_EVENTS_POS[1].si?ctx.cnPickEvent(rs):ctx.cnPickEvent(rs.month);if(e)v[e.id]=(v[e.id]||0)+1;}return v;};
  caso('en llano y sin nieve no sale ni la cuesta ni la nieve', ()=>{const v=sale(enCarrera('cn_volcanic',0));return [!v.cuesta&&!v.nieve&&v.mirada>0,JSON.stringify(v)];});
  caso('en la subida nevada salen las dos', ()=>{const v=sale(enCarrera('cn_moncayo',1,{rs:{tempReal:0}}));return [v.cuesta>0&&v.nieve>0,JSON.stringify(v)];});
  caso('yendo a una no sale «no vais a una»', ()=>{const v=sale(enCarrera('cn_guadarrama',2)),w=sale(enCarrera('cn_guadarrama',2,{rs:{sync:30}}));return [!v.dessinc&&w.dessinc>0,v.dessinc+' '+w.dessinc];});
  caso('«Izquierda» arregla la sincronía, no regala 100 segundos', ()=>{const rs=enCarrera('cn_guadarrama',2,{rs:{sync:30}});G().dogs[0].commands.left=1;ctx.window.devTake=()=>'dessinc';rs.behaviour={id:'clavado',wants:'mantener'};ctx.cnDecide('mantener','');ctx.window.devTake=undefined;const o=rs.pendingEvent.options[0],p=rs.timePenalty||0,s=rs.sync;ctx.cnMakeDecision(0);return [o.timeLoss>0&&rs.timePenalty>p&&rs.sync>s,JSON.stringify(o)];});
  caso('el kilómetro es el del tramo y no cambia al repintar', ()=>{const rs=enCarrera('cn_campeonato',3);ctx.window.devTake=()=>'coj_grave';rs.behaviour={id:'clavado',wants:'mantener'};ctx.cnDecide('mantener','');ctx.window.devTake=undefined;const km=()=>Number((texto().match(/cojea en el km (\d+)/)||[])[1]),l=[km(),km(),km(),km(),km()];return [l.every(x=>x===l[0])&&l[0]>=6&&l[0]<=8,l.join()];});
  caso('con 5 °C o más, la subida nevada es barro', ()=>{const rs=enCarrera('cn_moncayo',1);rs.tempReal=7;const a=ctx.cnSegSurface(rs,1);rs.tempReal=1;return [a==='barro'&&ctx.cnSegSurface(rs,1)==='nieve',a];});
  caso('la precarrera dice el suelo que hay, no «posible nieve»', ()=>{const rs=enCarrera('cn_guadarrama',0);G().screen='canicrossPreRace';return [!/posibles eventos/.test(texto()),''];});
  caso('no manda a un entreno que ya no existe', ()=>{partida({activeTab:'runner'});const a=texto();enCarrera('cn_guadarrama',0);const b=texto();return [!/Adiestramiento»|"Adiestramiento"/.test(a+b)&&/10 horas/.test(a)&&/10 horas/.test(b),a.slice(400,700)];});
  caso('agotado, el perro no pide apretar', ()=>{const rs=enCarrera('cn_guadarrama',1,{dog:{temperament:['tirador','competitivo'],mood:90,fatigue:0}});rs.mood=90;const q=f=>{rs.fatigueGained=f;let n=0;for(let i=0;i<300;i++)if(ctx.cnPickBehaviour(rs,'seg').wants==='apretar')n++;return n;};const f=q(5),a=q(80);return [f>50&&a===0,f+' '+a];});
  caso('no ve charcos en seco', ()=>{const rs=enCarrera('cn_otono',0,{rs:{tempReal:14}});let n=0;for(let i=0;i<400;i++)if(ctx.cnPickBehaviour(rs,'seg').id==='bebe_charco')n++;return [n===0,n];});
}

console.log('\n── RC-28 y RC-189 · Agua, horas y comida ──');
{
  caso('las carreras de 9 km o más tienen un avituallamiento', ()=>{const mal=T.CANICROSS_RACES.filter(r=>(r.km>=9)!==(r.segs.filter(s=>s.aid).length===1));return [!mal.length,mal.map(r=>r.name).join()];});
  caso('ahí «Agua» quita 12 de fatiga', ()=>{const f=c=>{const rs=enCarrera('cn_copa',2,{rs:{fatigueGained:30}});Object.assign(G().dogs[0].commands,{water:1});rs.behaviour={id:'clavado',wants:'mantener'};conAzar(0.05,()=>ctx.cnDecide('mantener',c));return rs.fatigueGained;};const a=f(''),b=f('water');return [Math.abs(a-b-12)<0.2,a+' '+b];});
  caso('y la pantalla avisa de que lo hay', ()=>{enCarrera('cn_copa',2);return /Hay avituallamiento/.test(texto());});
  caso('la comida quita 12 de fatiga, y lo dice', ()=>{const f=p=>{const g=partida({cnMonthIdx:0},{fatigue:20});apunta('cn_otono');ctx.cnStartRace(0);Object.assign(g.cnRaceState,{morning:null,fatigueGained:40,pack:p,injuryPending:null});ctx.cnFinishRace();return g.dogs[0].fatigue;};const d=f({})-f({recovery:1});return [d===12&&/−12/.test(T.CN_CONSUMABLES.find(c=>c.id==='recovery').desc),d];});
  caso('entrenar o descansar se nota en un año', ()=>{const f=p=>{let s=0;for(let k=0;k<60;k++){const g=partida({},{age:3});for(let i=0;i<6;i++){g.cnHoursPlan=p;ctx.cnApplyMonthHours();}s+=g.dogs[0].speed;}return s/60;};const a=f({solo:0,perro:20,juntos:0,descanso:20}),b=f({solo:0,perro:0,juntos:8,descanso:32});return [a-b>=10,a.toFixed(1)+' '+b.toFixed(1)];});
}

console.log('\n── RC-58 · Rivales sin repetir ──');
caso('en el Campeonato no hay dos equipos iguales, ni dos perros con el mismo nombre', ()=>{let mal=0;for(let i=0;i<60;i++){partida({},{});const l=ctx.cnGenerateRivals(carrera('cn_campeonato')),p=l.map(r=>r.name.split(' · ')[1]);if(new Set(p).size!==p.length)mal++;}return [mal===0,mal+' de 60'];});
caso('y ninguno se llama como el tuyo', ()=>{let mal=0;for(let i=0;i<30;i++){partida();ctx.cnGenerateRivals(carrera('cn_otono'));if(ctx.cnRival('r_lasa',1).dog==='Txuri')mal++;}return [mal===0,mal];});
caso('nadie corre con más de 65 años: le releva alguien de casa', ()=>{const g=partida();ctx.cnGenerateRivals(carrera('cn_otono'));for(let i=0;i<30;i++)ctx.cnAgeRivals();const v=Object.values(g.cnRivals);return [v.every(r=>r.age<=65)&&/ Vidal$/.test(g.cnRivals.r_vidal.human),Math.max(...v.map(r=>r.age))];});

console.log('\n── RC-138 y RC-139 · La mañana y la inscripción ──');
{
  caso('en octubre no se corre la de noviembre (RC-214)', ()=>{const g=partida({cnMonthIdx:0,cnOpenMonths:[11]});apunta('cn_otono','cn_forestal');const x=texto();ctx.cnStartRace(1);const a=g.screen;ctx.cnStartRace(0);return [a==='canicrossHub'&&/Se corre en noviembre/.test(x)&&g.screen!=='canicrossHub',a+' '+g.screen];});
  caso('volver de la precarrera no cambia el día ni los rivales', ()=>{const g=partida({cnMonthIdx:3});apunta('cn_guadarrama');ctx.cnStartRace(0);g.cnRaceState.morning=null;const f=()=>JSON.stringify([g.cnRaceState.tempReal,g.cnRaceState.rivals,g.cnRaceState.weatherTimeline]),a=f(),n=JSON.stringify(g.cnNotebook);g.screen='canicrossHub';ctx.cnStartRace(0);return [f()===a&&JSON.stringify(g.cnNotebook)===n&&g.screen==='canicrossPreRace',''];});
  caso('el cinturón que te pones cuenta en esa carrera', ()=>{const f=b=>{const g=partida({cnMonthIdx:3});apunta('cn_guadarrama');conAzar(0.5,()=>ctx.cnStartRace(0));g.cnRaceState.morning=null;g.cnOwned.belt=['b_basic','b_hip'];ctx.cnSelectEquip('belt',b);ctx.cnGoToRace();return g.cnRaceState.sync;};return [f('b_hip')-f('b_basic')===3,''];});
  caso('no presentarse cuesta la inscripción, y se dice', ()=>{const g=partida({cnMonthIdx:3}),h=partida({cnMonthIdx:3});mes();const sin=h.cnMoney;T.setG(g);apunta('cn_guadarrama');avisos.length=0;mes();return [sin-g.cnMoney===25&&avisos.some(a=>/Sierra Fría.*€25/.test(a)),sin+' '+g.cnMoney];});
  caso('hasta que llega su mes, desapuntarse es gratis; después, está cerrada', ()=>{const g=partida({cnMonthIdx:0});ctx.cnToggleRace('cn_otono');ctx.cnToggleRace('cn_forestal');ctx.cnConfirmCalendar();ctx.cnToggleRace('cn_otono');const cerrada=g.cnSelectedRaces.length===2;ctx.cnToggleRace('cn_forestal');return [cerrada&&g.cnSelectedRaces.length===1&&avisos.some(a=>/cerrada/.test(a)),g.cnSelectedRaces.length];});
  caso('renunciar en la estrechez sí ahorra', ()=>{const g=partida({cnMonthIdx:0,cnMoney:-300});apunta('cn_otono','cn_forestal');ctx.cnBrokeChoice('inscripciones');const a=g.cnMoney;mes();return [a-g.cnMoney===40,a-g.cnMoney];});
  caso('Finanzas cuenta como pagado solo lo pagado', ()=>{partida({cnMonthIdx:1,activeTab:'finances'});apunta('cn_otono','cn_forestal');G().cnRaceResults=[{raceId:'cn_otono',season:2,pos:4,dogId:1}];const x=texto();return [/Inscripciones pagadas −€15/.test(x)&&/€20/.test(x),x.slice(0,250)];});
  caso('y el calendario no cuenta otra vez lo ya pagado', ()=>{const g=partida({cnMonthIdx:3,cnMoney:30,activeTab:'calendar',cnOpenSeasonMonths:[2]});apunta('cn_otono','cn_forestal');g.cnCancelledRaces=['cn_otono','cn_forestal'].map(raceId=>({raceId,season:2,why:'baja'}));const x=texto();return [/Monte Cano[^€]*€200/.test(x)&&!/Sin presupuesto.*Copa|Monte Cano[^€]*Sin presupuesto/.test(x),x.slice(0,400)];});
  const manana=(o={},c={})=>{const g=partida({cnMonthIdx:3,...o},{condition:{id:'tos',daysLeft:9,severity:1}});Object.assign(g.cnConsumables,c);apunta('cn_guadarrama');conAzar(0.5,()=>ctx.cnStartRace(0));return g;};
  caso('«Cuidarle» dice lo que cobra', ()=>{const g=manana();const x=texto(),a=g.cnMoney;pulsa(/^ ?Cuidarle/);return [a-g.cnMoney===8&&/€8/.test(x)&&!/€15\b/.test(x),a-g.cnMoney];});
  caso('y con un sobre en casa se puede aunque no haya dinero', ()=>{const g=manana({cnMoney:0},{electrolytes:1});const ok=pulsa(/^ ?Cuidarle/);return [ok&&g.cnConsumables.electrolytes===0&&g.cnMoney===0,ok];});
  caso('salir igual y que empeore cuesta salud', ()=>{const g=manana({}, {});g.cnRaceState.morning=null;const f=v=>{const d=g.dogs[0];d.health=80;d.condition={id:'tos',daysLeft:9,severity:1};g.cnRaceState.done=false;g.cnRaceState.fatigueGained=0;conAzar(v,()=>ctx.cnFinishRace());return d.health;};const b=f(0.9),m=f(0.3);return [b-m===10,b+' '+m];});
  caso('un perro a 0 de salud no revive al cuidarle', ()=>{const g=partida({},{health:0});ctx.cnDoPreseasonAct('salida');return [g.dogs[0].health===5,g.dogs[0].health];});
  caso('ni tus piernas a 0 vuelven a 100', ()=>{const rs=enCarrera('cn_guadarrama',2,{rs:{runnerEnergy:0}});rs.behaviour={id:'clavado',wants:'mantener'};conAzar(0.99,()=>ctx.cnDecide('mantener',''));return [rs.runnerEnergy===0,rs.runnerEnergy];});
  caso('las piernas que dice el botón son las que gasta', ()=>{const rs=enCarrera('cn_guadarrama',1);const n=Number((texto().match(/Mantener[^−]*piernas −(\d+)/)||[])[1]);rs.behaviour={id:'clavado',wants:'mantener'};conAzar(0.99,()=>ctx.cnDecide('mantener',''));return [100-rs.runnerEnergy===n,n+' '+(100-rs.runnerEnergy)];});
  caso('las carreras van de octubre a marzo', ()=>{const g=partida({cnMonthIdx:0});apunta('cn_guadarrama','cn_otono','cn_copa');ctx.cnConfirmCalendar();return [g.cnSelectedRaces[0].id==='cn_otono',g.cnSelectedRaces.map(r=>r.month).join()];});
}

// ── La Protectora ──────────────────────
const abre=(o={})=>{const g=partida({cnSeason:8,followers:5000,cnMoney:3000,cnPhase:'fin',...o},{retired:true,status:'casa',destiny:'casa',age:9});ctx.prAbrir();return g;};
const mete=(id,o={})=>{const p=G().prote,d=ctx.prCrearPerro(T.PR_CASOS.find(c=>c.id===id));ctx.prMeter(d);Object.assign(d,o);if(!d.gestos.length)ctx.prVerGesto(d);return d;};
const cierraMes=()=>{const p=G().prote;p.evento=null;p.parte=null;p.fin=null;G().cnMoney=Math.max(3000,G().cnMoney);ctx.prCerrarMes();};
console.log('\n── RC-95 · Mirar sirve ──');
{
  const unica=id=>T.PR_GESTOS.find(g=>g.id===id).causas.length===1;
  caso('un mes mirándole enseña gestos que no engañan, también de lo segundo', ()=>{let mal=0;for(let i=0;i<60;i++){const g=abre();g.prote.perros=[];const d=mete('viudo',{causa:'duelo',causa2:'dolor',gestos:[],avance:{},programa:'observar'});cierraMes();const v=d.gestos.slice(-3);const de=c=>v.some(x=>unica(x.id)&&T.PR_GESTOS.find(y=>y.id===x.id).causas[0]===c);if(!de('duelo')||!de('dolor'))mal++;}return [mal===0,mal+' de 60'];});
  caso('y lo que empiezas después cunde más', ()=>{abre();const f=m=>{let s=0;for(let i=0;i<300;i++){const d=mete('gorra',{causa:'miedo',causa2:null,grav:2,suelto:20,avance:{},meses:0,programa:'calma',mirado:m});s+=ctx.prAplicarPrograma(d);}return s/300;};const a=f(false),b=f(true);return [b>a*1.4,a.toFixed(1)+' '+b.toFixed(1)];});
  caso('a quien ya está bien se le ve bien', ()=>{const g=abre();g.prote.perros=[];const d=mete('viudo',{causa:'duelo',causa2:null,suelto:90,avance:{duelo:80},programa:'basico'});let mal=0;for(let i=0;i<20;i++){d.programa='basico';d.estado='acogido';cierraMes();const x=(g.prote.parte.perros.find(q=>q.id===d.id)||{}).txt||'';if(!T.PR_SENALES.some(s=>ctx.prTxt(s,d)===x))mal++;}G().screen='proteHub';G().prote.evento=null;return [mal===0,mal+' de 20'];});
  caso('uno de tres patas no va a competir', ()=>{abre();return !ctx.prPuedeDeporte(mete('trespatas',{causa:'miedo',edad:3,fis:80,suelto:95}))&&ctx.prPuedeDeporte(mete('deporte',{causa:'energia',edad:3,fis:80,suelto:95}));});
  caso('correr da forma, y la ficha dice si le falta', ()=>{const g=abre();const d=mete('terraza',{causa:'energia',edad:3,fis:40,programa:'trabajo'});G()._prFicha=d.id;G().screen='proteFicha';const x=texto();for(let i=0;i<8;i++)ctx.prAplicarPrograma(d);return [/Le falta forma/.test(x)&&d.fis>=50,d.fis];});
}

console.log('\n── RC-76 · Las frases saben lo que pasó ──');
{
  const llaves=si=>{const g=abre();const p=g.prote;p.anio=4;p.evento='voluntario';ctx.prEventoElegir(si?0:1);p.evento=null;ctx.prLlaves();return texto();};
  caso('las llaves se las queda ella solo si le enseñaste', ()=>{const a=llaves(true),b=llaves(false);return [/dieciséis años/.test(a)&&!/dieciséis/.test(b)&&/veterinaria/.test(b),b.slice(0,200)];});
  caso('y no vuelve a llamar otra de dieciséis años', ()=>{const g=abre(),p=g.prote;p.evento='voluntario';ctx.prEventoElegir(0);let n=0;for(let i=0;i<150;i++){p.perros=[];cierraMes();if(p.evento==='voluntario')n++;}return [n===0,n];});
  caso('el epílogo no promete quince perros', ()=>{const g=partida({screen:'canicrossEpilogo',cnPhase:'fin'},{retired:true,destiny:'casa'});const x=texto();return [!/quince/.test(x)&&/dos perros/.test(x),x.slice(-200)];});
  caso('el regalo de Navidad llega en verano', ()=>{const g=abre();let mal=0;for(let i=0;i<150;i++){cierraMes();g.prote.puerta.forEach(d=>{if(d.caso==='navidad'&&![7,8,9].includes(g.prote.mes))mal++;});g.prote.perros=[];}return [mal===0,mal];});
  caso('las historias cuadran con la edad y el sexo', ()=>{abre();const c=id=>T.PR_CASOS.find(x=>x.id===id);let mal=0;for(let i=0;i<40;i++)if(ctx.prCrearPerro(c('criadero')).sexo!=='hembra')mal++;return [mal===0&&!/Doce años|febrero/.test(c('viudo').hist)&&/galga/.test(ctx.prTxt(c('galgo').hist,{sexo:'hembra',name:'x'})),mal];});
  caso('al cerrar no los mandan a la tuya', ()=>{const g=abre();ctx.prCierre('cierre');const x=texto();return [!/del valle/.test(x),x.slice(0,300)];});
  caso('y si no queda nadie dentro, no dice que cada uno tiene sitio', ()=>{const g=abre();g.prote.perros=[];ctx.prCierre('cierre');return !/cada uno tiene sitio/.test(texto());});
  caso('si le buscaste familia a tu perro, no dice que viniste sin él', ()=>{const g=abre();ctx.prTuPerroFamilia();G().screen='proteHub';G().activeTab='runner';g.prote.evento=null;const x=texto();return [!/Has venido sin perro/.test(x)&&/Txuri vive/.test(x),x.slice(0,200)];});
  caso('la primera devolución no es «una vez más»', ()=>{abre();const d=mete('camada',{devuelto:1});G()._prFicha=d.id;G().screen='proteFicha';return !/una vez más/.test(texto());});
  caso('un perro que colocaste deja de correr a los diez, no se convierte en otro', ()=>{const g=abre();g.prote.perros=[];const d=mete('deporte',{name:'Argi',edad:5,fis:80,suelto:90});g.prote.ofertas=[{id:999,perro:d.id,tipo:'deporte',quien:'Ana Ruiz',dinero:300}];ctx.prAdoptar(999);const nombres=new Set();let dicho=false;
    for(let i=0;i<84;i++){cierraMes();(g.prote.parte.resultados||[]).forEach(r=>nombres.add(r.perro));if(g.prote.parte.lineas.some(l=>/Argi ya no corre/.test(l)))dicho=true;g.prote.puerta=[];}
    g.prote.evento=null;g.screen='proteHub';g.activeTab='runner';return [[...nombres].join()==='Argi'&&dicho&&!g.cnRivals['pr_'+d.id]&&/Corrió con Ana Ruiz/.test(texto()),[...nombres].join()+' '+dicho];});
  caso('y corre una carrera al mes', ()=>{const g=abre();const d=mete('deporte',{edad:3,fis:60,suelto:90});g.prote.ofertas=[{id:998,perro:d.id,tipo:'deporte',quien:'Ana Ruiz',dinero:300}];ctx.prAdoptar(998);let mal=0;for(let i=0;i<40;i++){cierraMes();if(g.prote.parte.resultados.filter(r=>r.id==='pr_'+d.id).length>1)mal++;}return [mal===0,mal];});
}

console.log('\n── RC-140, RC-141 y RC-190 · Entrar, arreglar y las cuentas ──');
{
  caso('desde el menú llegas con tus años, y tu perro con los suyos', ()=>{const g=partida({followers:900,cnSeason:6},{age:7,peakBond:80,health:80});g.runner.age=31;ctx.cnRetireDogAs(g.dogs[0],false);T.setG(T.freshState());ctx.prDesdeMenu();const h=G();for(let i=0;i<12;i++)cierraMes();return [h.runner.age===32&&h.dogs[0].age===8,h.runner.age+' '+h.dogs[0].age];});
  caso('y te cruzas con el que siguió corriendo', ()=>{delete mem.pr_legado;const g=partida({cnSeason:6},{age:4,health:90});ctx.cnRetireDogAs(g.dogs[0],true);T.setG(T.freshState());ctx.prDesdeMenu();return [!!G().cnRivals.dog_1&&G().cnRivals.dog_1.dog==='Txuri',JSON.stringify(Object.keys(G().cnRivals))];});
  caso('una carrera corta de otro no pisa la larga', ()=>{delete mem.pr_legado;const g=partida({followers:40000,cnSeason:9},{retired:true,status:'casa',destiny:'casa'});ctx.cnRetireDogAs(ctx.cnAddDog(ctx.cnInitDog('Lur','husky')),false);const h=partida({followers:0},{});h.runner.name='Otra';ctx.cnRetireDogAs(h.dogs[0],false);return [ctx.prLegado().perros.length===2,ctx.prLegado().perros.length];});
  caso('el tejado arreglado no vuelve a gotear', ()=>{const g=abre(),p=g.prote;p.evento='gotera';ctx.prEventoElegir(0);let n=0;for(let i=0;i<200;i++){p.perros=[];cierraMes();if(p.evento==='gotera')n++;}return [n===0,n];});
  caso('y sigue arreglado al recargar', ()=>{const g=abre();g.prote.evento='gotera';ctx.prEventoElegir(0);const v=T.sanitizeState(T.migrateState(copia(T.serializableState())));return [(v.prote.hechos||[]).includes('gotera'),JSON.stringify(v.prote.hechos)];});
  caso('tu nombre se ve, y para qué sirve', ()=>{const g=abre();g.prote.repu=22;g.activeTab='finances';g.screen='proteHub';g.prote.evento=null;const x=texto();return [/Tu nombre/.test(x)&&/22 de 100/.test(x)&&/voluntarios/.test(x),x.slice(0,300)];});
  caso('cada suceso dice lo que mueve', ()=>{const g=abre();const mal=T.PR_EVENTOS.filter(e=>{g.prote.evento=e.id;g.screen='proteEvento';const x=texto();return e.op.some(o=>o.r&&!/de nombre/.test(x))||e.op.some(o=>o.s&&!/a los perros/.test(x));});return [!mal.length,mal.map(e=>e.id).join()];});
  caso('si un programa se cae por falta de horas, se dice', ()=>{const g=abre();g.prote.perros=[];g.prote.obras=['cheniles1'];for(let i=0;i<3;i++)mete('gorra',{programa:'calma'});g.prote.evento='caldera';avisos.length=0;ctx.prEventoElegir(1);return [avisos.some(a=>/solo con cuidados/.test(a)),avisos.join(' | ')];});
  caso('con 30.000 seguidores no hay más socios que con 12.000', ()=>{const g=abre();g.followers=12000;const a=ctx.prSocios();g.followers=30000;const b=ctx.prSocios();g.followers=5000;return [a===b&&ctx.prSocios()<a,a+' '+b];});
}

console.log('\n── Y lo de siempre ──');
console.log('\n── Leer al perro sin nota (v131) ──');
{
  const todas=[['canicrossHub','game'],['canicrossHub','runner'],['canicrossPreseason'],['canicrossSeasonBalance']];
  caso('ninguna pantalla puntúa el vínculo ni la salud', ()=>{const mal=[];
    for(const [s,tab] of todas){partida({screen:s,activeTab:tab||'game'},{bond:63,health:71,peakBond:67});const x=texto();if(/\b(63|71|67)\b/.test(x))mal.push(s+' '+x.match(/.{20}\b(63|71|67)\b.{10}/)?.[0]);}
    for(const s of ['canicrossDogRetirement','canicrossEpilogo']){partida({screen:s,cnPhase:'fin'},{bond:63,health:71,peakBond:67,retired:true,destiny:'casa',status:'casa'});if(/\b(63|71|67)\b/.test(texto()))mal.push(s);}
    const rs=enCarrera('cn_copa',2);rs.dogBond=63;rs.bondDelta=0;G().dogs[0].health=71;if(/Vínculo \d/.test(texto()))mal.push('carrera');G().screen='canicrossPreRace';if(/Vínculo \d|Salud \d/.test(texto()))mal.push('previa');
    return [!mal.length,mal.join(' | ')];});
  caso('la frase cambia donde cambia algo', ()=>{const v=b=>{partida({cnSeason:2,activeTab:'runner'},{bond:b});return (texto().match(/Vínculo\. ([^.]+)\./)||[])[1];},s=h=>{partida({activeTab:'runner'},{health:h});return (texto().match(/Salud\. ([^.]+)\./)||[])[1];};
    const V=[29,30,38,50,70,90].map(v),S=[39,40,55,70,85].map(s);return [new Set(V).size===6&&new Set(S).size===5&&v(29)===v(5)&&s(39)===s(10),V.join('/')+' '+S.join('/')];});
  caso('si no llega para correr, dice cuánto falta, con su cifra', ()=>{partida({cnSeason:2,activeTab:'runner'},{bond:24});return /hacen falta 30 de vínculo, y tenéis 24/.test(texto());});
  caso('y si llega por poco, avisa', ()=>{partida({cnSeason:2,activeTab:'runner'},{bond:32});return /por poco/.test(texto());});
  caso('a una perra, en femenino', ()=>{const g=partida({activeTab:'runner'},{health:20});g.dogs[0].sex='hembra';return [/Está gastada/.test(texto())&&!/\{o\|a\}/.test(texto()),''];});
}
caso('ninguna pantalla lleva piezas de antes (v130)', ()=>{const f=require('./_bundle').sources()['canicross-render.js'],m=f.match(/<h2|class="(card|bar-row|stat-grid|stat|hint|note|warn|danger|main|secondary|spec|sub|race-card|quarter-[a-z]+|fin-[a-z]+|sec-title[a-z-]*|event-box|finish-time)[ "]/g)||[];return [!m.length,[...new Set(m)].join(' ')];});
caso('pintar no cambia la partida', ()=>{const mal=[];[['canicrossHub','game'],['canicrossHub','runner'],['canicrossHub','calendar'],['canicrossHub','finances'],['canicrossPreseason'],['canicrossTrainingSetup'],['canicrossSeasonBalance'],['canicrossCalendarSetup']].forEach(([s,tab])=>{const g=partida({cnMonthIdx:1,screen:s,activeTab:tab||'game',cnNoticias:['Argi ya no corre.']},{displasia:{tratada:false,hasta:3},injury:'luxacion',injuryRaces:2,injuryMes:1});apunta('cn_forestal');const a=JSON.stringify(g);const x=texto();if(JSON.stringify(g)!==a||/undefined|NaN|null/.test(x))mal.push(s+' '+tab);});return [!mal.length,mal.join()];});
caso('una carrera a medias se guarda y sigue igual', ()=>{const rs=enCarrera('cn_copa',2);rs.behaviour={id:'clavado',wants:'mantener'};const v=T.sanitizeState(T.migrateState(copia(T.serializableState())));return JSON.stringify(v.cnRaceState)===JSON.stringify(copia(rs));});
t.done('CANICROSS Y LA PROTECTORA CUMPLEN');
