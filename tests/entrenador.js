// Entrenador (v116 y v117): una comprobación por cada RC de las tandas 4 y 4b de la revisión de la v113, con las funciones del
// juego y pulsando los botones que pinta cada pantalla.
//   node tests/entrenador.js                 el juego del repo
//   TG_JS=<carpeta> node tests/entrenador.js otra copia de js/ (para ver que lo viejo falla)
// El equilibrio (cuánto se gana y cuándo) se mide aparte: tests/simula-entrenador.js
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','COACH_ATHLETE_POOL','LIFE_ATHLETE_POOL','LIFE_EXTRA_ATHLETES','RIVALS_POOL','COACH_INJURY_TYPES','COACH_SPONSORS_POOL',
  'COACH_MID_RACE_EVENTS','COACH_BETWEEN_EVENTS','COACH_POST_RACE_DIALOGUES','TRAINER_STYLES','coachBuildRaceData','coachObjectiveMet','generateCoachSeasonObjective','checkClubOffer','TRAINER_TRAITS']);
const t=scorer();semilla(ctx,116);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),texto=()=>html().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
ctx.coachPasaSalida=()=>null;   // v141: lo que pasa antes de la salida se mira en tests/eventos-equipo.js
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));
let preguntas=0;ctx.confirm=()=>{preguntas++;return true;};
const botones=()=>[...html().matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(m=>({on:(m[1].match(/onclick="([^"]*)"/)||[])[1],t:m[2].replace(/<[^>]*>/g,'')}));
const pulsa=re=>{const b=botones().find(b=>b.on&&re.test(b.t));if(!b)return false;require('vm').runInContext(b.on,ctx);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,extra);};
const med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),suma=o=>Object.values(o).reduce((a,b)=>a+b,0);

const STATS=['resistencia','velocidad','subida','bajada','nutricion','mental'];
const atleta=(i,v)=>{const a=T.COACH_ATHLETE_POOL[i];return {...copia(a),currentStats:v==null?{...a.baseStats}:Object.fromEntries(STATS.map(k=>[k,v]))};};
const carr=id=>copia(T.RACES_DB.find(r=>r.id===id));
const hueco=(a,o={})=>{const f=T.freshState(),s={};for(const k of ctx.coachSlotKeys())s[k]=copia(f[k]??null);return Object.assign(s,{coachAthlete:a,coachTrust:60},o);};
const partida=(o={})=>{for(const k in mem)delete mem[k];preguntas=0;avisos.length=0;const g=T.freshState();
  Object.assign(g,{_saveSlot:0,gameMode:'coach',coachAthlete:atleta(5),coachTrainerStyle:'cientifico',coachReputation:20,screen:'coachHome',coachSelectedRaces:[carr('pinar'),carr('copa'),carr('junio')]},o);
  g.runner.name='Ane';T.setG(g);return g;};
// Corre la carrera que toca sin decidir nada
const corre=()=>{const g=G();g.coachPendingEvent=null;ctx.doCoachStartRace();g.coachGels=0;ctx.doCoachLaunchRace();ctx.doCoachSkipRace();ctx.doCoachRaceFinish();return g.coachRaceResults[g.coachRaceResults.length-1];};
// Puesto medio, tiempo medio, energía al llegar y abandonos con unos stats, en `n` salidas
const mide=(id,stats,n=200,o={})=>{const P=[],E=[],M=[];for(let i=1;i<=n;i++){semilla(ctx,i);partida({coachSelectedRaces:[carr(id)],coachTrainerStyle:null,...o});Object.assign(G().coachAthlete.currentStats,typeof stats==='number'?Object.fromEntries(STATS.map(k=>[k,stats])):stats);
  const d=T.coachBuildRaceData(carr(id));P.push(d.finalPos);M.push(d.totalTime);E.push(d.segments[d.segments.length-1].energy);}return {pos:med(P),t:med(M),e:med(E)};};

console.log('\n── RC-01 · El puesto depende de tu atleta ──');
{
  const a=mide('copa',45),b=mide('copa',70),c=mide('copa',95);
  t('entrenar te sube en la clasificación', a.pos-b.pos>3&&b.pos-c.pos>3, [a,b,c].map(x=>x.pos.toFixed(1)).join(' → '));
  t('ni siempre primero ni siempre último', b.pos>3&&b.pos<18, b.pos.toFixed(1));
  const nac=mide('julio',95),loc=mide('pinar',95);
  t('una nacional es más dura que una local', nac.pos>loc.pos+0.5, `${loc.pos.toFixed(1)} y ${nac.pos.toFixed(1)}`);
  caso('en la temporada 10 corren los mismos que en la primera', ()=>{partida();const x=T.coachBuildRaceData(carr('copa')).totalParticipants;partida({coachSeason:10});return [T.coachBuildRaceData(carr('copa')).totalParticipants===x];});
  // lo que haces en carrera cambia el puesto
  let cambia=0;for(let i=1;i<=60;i++){semilla(ctx,i);const g=partida({coachSelectedRaces:[carr('julio')]});g.coachGels=3;const d=g.coachRaceData=T.coachBuildRaceData(carr('julio')),antes=d.finalPos;
    d.segments.forEach((s,k)=>{g.coachRaceAnimIdx=k+1;g.coachAidExtras=g.coachAidExtras||{};if(s.isAid)ctx.doCoachGiveGel(s.aidNum);});if(d.finalPos<antes)cambia++;}
  t('los geles pueden ganar puestos', cambia>10, cambia+' de 60');
  caso('y el puesto que ves es el que se apunta', ()=>{partida();ctx.doCoachStartRace();ctx.doCoachLaunchRace();ctx.doCoachSkipRace();const p=G().coachRaceData.finalPos;ctx.doCoachRaceFinish();return G().coachRaceResults[0].pos===p;});
}

console.log('\n── RC-111 · Llega como ha entrenado ──');
{
  const f=o=>mide('julio',{...Object.fromEntries(STATS.map(k=>[k,55])),...o});
  const base=f({}),nut=f({nutricion:95}),men=f({mental:95}),res=f({resistencia:95});
  t('Nutrición: llega con más energía', nut.e>base.e+8, `${base.e.toFixed(0)} y ${nut.e.toFixed(0)}`);
  t('y más rápido; con Mental y Resistencia, también', nut.t<base.t-60&&men.t<base.t-30&&res.t<base.t-60, [base,nut,men,res].map(x=>Math.round(x.t)).join());
  t('nadie está a cero en el km 15 de un maratón', (()=>{partida({coachTrainerStyle:null});const d=T.coachBuildRaceData(carr('julio'));let km=0;return d.segments.every(s=>{km+=s.km;return km>18||s.energy>20;});})());
  // el riesgo es de verdad y se dice
  let cae=0;const N=300;for(let i=1;i<=N;i++){semilla(ctx,i);partida({coachSelectedRaces:[carr('mayo')],coachAthlete:atleta(0,15)});if(corre().dnf)cae++;}
  t('quien va vacío puede no llegar', cae>N*0.05&&cae<N*0.7, cae+' de '+N);
  cae=0;for(let i=1;i<=N;i++){semilla(ctx,i);partida({coachSelectedRaces:[carr('pinar')],coachAthlete:atleta(0,75)});if(corre().dnf)cae++;}
  t('quien va bien, llega', cae===0, cae);
  caso('el avituallamiento dice cuánto riesgo hay', ()=>{semilla(ctx,3);const g=partida({coachSelectedRaces:[carr('mayo')],coachAthlete:atleta(0,15)});ctx.doCoachStartRace();ctx.doCoachLaunchRace();const d=g.coachRaceData,i=d.segments.filter(s=>s.isAid).pop().idx;g.coachRaceAnimIdx=i+1;g.coachRaceAidPaused=true;return [/no termina [1-9]\d? de cada 100 veces/.test(texto()),texto().slice(0,200)];});
  const calor=()=>{let a=0,b=0;for(let i=1;i<=80;i++){semilla(ctx,i);partida({coachDayCondition:{text:'x',energyMod:0,legsMod:0}});a+=T.coachBuildRaceData(carr('julio')).totalTime;semilla(ctx,i);partida({coachDayCondition:{text:'x',energyMod:0,legsMod:0,hydMod:-8}});b+=T.coachBuildRaceData(carr('julio')).totalTime;}return b-a;};
  t('el calor se nota', calor()>80*20, Math.round(calor()/80)+' s');
}

console.log('\n── RC-57 · El pelotón ──');
{
  let rep=0,mio=0,sinRival=0;for(let i=1;i<=200;i++){semilla(ctx,i);const g=partida({coachAthlete:atleta(i%9),coachSeason:1+i%12});const n=T.coachBuildRaceData(carr('copa')).rivals.map(r=>r.name);
    if(new Set(n).size!==n.length)rep++;if(n.includes(g.coachAthlete.name))mio++;if(!n.includes(g.coachAthlete.rivalName))sinRival++;}
  t('ningún nombre repetido', rep===0, rep+' de 200');
  t('tu atleta no corre contra sí mismo', mio===0, mio);
  t('su rival está siempre', sinRival===0, sinRival);
  t('en la Carrera de Vida el rival tiene nombre', [...T.LIFE_ATHLETE_POOL,...T.LIFE_EXTRA_ATHLETES].every(a=>/\S+ \S+/.test(a.rivalName||'')));
  const todos=[...T.COACH_ATHLETE_POOL,...T.LIFE_ATHLETE_POOL,...T.LIFE_EXTRA_ATHLETES],fichables=todos.map(a=>a.name);
  let choca=false;for(let i=1;i<=60;i++){semilla(ctx,i);partida();if(T.coachBuildRaceData(carr('copa')).rivals.some(r=>fichables.includes(r.name)))choca=true;}
  t('nadie del pelotón se puede fichar', !choca);
  // la cuenta con el rival es la de verdad (C-37)
  let bien=true;for(let i=1;i<=80;i++){semilla(ctx,i);const g=partida({coachSelectedRaces:[carr('copa')]});ctx.doCoachStartRace();ctx.doCoachLaunchRace();ctx.doCoachSkipRace();const d=g.coachRaceData,rv=d.rivals.find(r=>r.name===g.coachAthlete.rivalName),antes=d.dnfEn==null&&!!rv&&rv.time<d.totalTime;ctx.doCoachRaceFinish();if(!!(g.coachNemesis&&g.coachNemesis.wins>0)!==antes)bien=false;}
  t('«por delante de tu atleta» solo si llegó antes', bien);
}

console.log('\n── RC-13 y RC-113 · Lesión y calendario ──');
{
  const rotura=()=>copia(T.COACH_INJURY_TYPES.find(x=>x.id==='rotura'));
  let g=partida();ctx.applyCoachInjury(rotura());
  caso('lesionado, hay un botón para saltarse la carrera', ()=>pulsa(/Saltar la carrera/)&&g.coachRaceIdx===1&&g.coachInjury.racesLeft===1);
  caso('y al acabar la baja vuelve a correr', ()=>pulsa(/Saltar la carrera/)&&g.coachInjury===null&&/Ir a la carrera/.test(texto()));
  caso('una baja no es un abandono', ()=>T.coachObjectiveMet({id:'perf_no_dnf'},[...g.coachRaceResults,{pos:4,dnf:false}])===true&&!/DNF/.test(texto()));
  g=partida();corre();corre();g.coachPendingEvent=null;const antes=g.coachSelectedRaces.map(r=>r.id).join();
  ctx.doCoachToggleRace('febrero');t('con marzo corrido no se añade febrero', g.coachSelectedRaces.map(r=>r.id).join()===antes, g.coachSelectedRaces.map(r=>r.id).join());
  ctx.doCoachToggleRace('copa');t('ni se quita una ya corrida', g.coachSelectedRaces.map(r=>r.id).join()===antes);
  ctx.doCoachToggleRace('octubre');t('lo que queda por delante, sí', g.coachSelectedRaces.map(r=>r.id).join()==='pinar,copa,junio,octubre', g.coachSelectedRaces.map(r=>r.id).join());
  g.screen='coachCalendar';caso('y la pantalla lo dice', ()=>/ese mes ya pasó/.test(texto())&&/ya corrida/.test(texto()));
}

console.log('\n── RC-14 · Un entreno por carrera ──');
{
  semilla(ctx,5);const g=partida(),ini=suma(g.coachAthlete.currentStats);
  for(let i=0;i<10;i++)ctx.doCoachTraining('volumen');
  const uno=suma(g.coachAthlete.currentStats)-ini;
  t('diez toques valen por uno', uno>0&&uno<=8, uno);
  g.screen='coachHome';caso('la pantalla lo explica', ()=>/Entreno hecho/.test(texto())&&!/Proponer bloque/.test(texto()));
  corre();g.coachPendingEvent=null;g.screen='coachHome';caso('y tras la carrera se puede otra vez', ()=>/Proponer bloque/.test(texto()));
  // lo que se anuncia es lo que da
  let real=0;const N=300;for(let i=1;i<=N;i++){semilla(ctx,i);const x=partida({coachTrainerStyle:'agresivo'}),v=x.coachAthlete.currentStats.velocidad;for(let k=0;k<4;k++){x.coachRaceIdx=k;ctx.doCoachTraining('velocidad');}real+=x.coachAthlete.currentStats.velocidad-v;}
  caso('la cifra del botón es la que da', ()=>{partida({coachTrainerStyle:'agresivo',screen:'coachTraining'});const m=texto().match(/\+(\d+(?:,\d)?) Velocidad/),dice=Number(m[1].replace(',','.'));return [Math.abs(real/N/4-dice)<0.15,`dice ${dice}, da ${(real/N/4).toFixed(2)}`];});
  caso('el estilo se nota en lo suyo (C-11)', ()=>{const n=e=>{partida({coachTrainerStyle:e,screen:'coachTraining'});return texto().match(/\+(\d+(?:,\d)?) Velocidad/)[1];};return [n('agresivo')!==n('cientifico')&&n('conservador')!==n('cientifico'),[n('agresivo'),n('cientifico'),n('conservador')].join()];});
  caso('lo recomendado existe (C-11)', ()=>T.RACES_DB.every(r=>{partida({coachSelectedRaces:[copia(r)],screen:'coachTraining'});const h=texto();return /Recomendado/.test(h)&&!/Subida específica/.test(h);}));
  caso('si no viene a entrenar, no se cansa (C-27)', ()=>{let ok=true,faltas=0;for(let i=1;i<=80;i++){semilla(ctx,i);const x=partida({coachAthlete:atleta(3),coachBodyLoad:20});ctx.doCoachTraining('volumen');if(x.coachLastTraining.effMult===0){faltas++;if(x.coachBodyLoad!==20)ok=false;}}return [ok&&faltas>5,faltas+' faltas'];});
}

console.log('\n── RC-110 · Lo que quita una lesión, vuelve ──');
{
  const g=partida({coachAthlete:atleta(5,70),coachTrust:70}),ini=suma(g.coachAthlete.currentStats);
  ctx.applyCoachInjury(copia(T.COACH_INJURY_TYPES.find(x=>x.id==='fractura_estres')));
  t('una fractura quita 55 puntos', ini-suma(g.coachAthlete.currentStats)===55);
  t('y el aviso lo dice', /Resistencia −20/.test(avisos.join()), avisos.join());
  g.screen='coachHome';caso('la ficha también', ()=>/Secuela/.test(texto()));
  const tras=suma(g.coachAthlete.currentStats);g.coachAthlete.age=26;g.coachRaceIdx=3;ctx.doCoachNextSeason();
  t('en invierno vuelve la mitad', suma(G().coachAthlete.currentStats)-tras>=26, suma(G().coachAthlete.currentStats)-tras);
  for(let y=0;y<2;y++){for(let i=0;i<3;i++){G().coachSelectedRaces=['pinar','copa','junio'].map(carr);G().coachInjury=null;G().coachBodyLoad=0;corre();}G().coachTrust=70;ctx.doCoachNextSeason();}
  t('y en dos años, casi todo', suma(G().coachAthlete.currentStats)>=ini-4, `${suma(G().coachAthlete.currentStats)} de ${ini}`);
}

console.log('\n── RC-112 · Decirle su posición ──');
{
  semilla(ctx,9);const g=partida({coachAthlete:atleta(1),coachTrust:50});ctx.doCoachStartRace();ctx.doCoachLaunchRace();const d=g.coachRaceData,i=d.segments.findIndex(s=>s.isAid);
  g.coachRaceAnimIdx=i+1;g.coachRaceAidPaused=true;const t0=d.totalTime;for(let k=0;k<30;k++)ctx.doCoachTacticInfo(1);
  t('treinta toques valen por uno', g.coachTrust<=52&&t0-d.totalTime<=20.01, `confianza ${g.coachTrust}, ${Math.round(t0-d.totalTime)} s`);
  caso('y enseña el puesto y la diferencia', ()=>[/Se lo dices: Va (\d+\.º, a [\d:h m]+.* de \S+ \S+|en cabeza)/.test(texto()),texto().match(/Se lo dices.{0,60}/)?.[0]]);
}

console.log('\n── RC-73 · El balance dice lo que ha pasado ──');
{
  const cierra=(res,o={})=>{partida({coachRaceResults:res.map(p=>p?{pos:p,dnf:false,prize:0,coachCut:0,raceName:'X',tier:'local'}:{pos:null,dnf:true,dnfReason:'agotado',prize:0,coachCut:0,raceName:'X'}),coachRaceIdx:res.length,coachTrust:65,...o});G().screen='coachSeasonEnd';return texto();};
  caso('tres victorias no son «una victoria»', ()=>{const x=cierra([1,1,1,4]);return [/Tres victorias/.test(x)&&!/Una victoria/i.test(x),x.slice(0,300)];});
  caso('ganarlo todo se dice', ()=>/ganado todo/.test(cierra([1,1,1,1])));
  caso('un podio es un podio', ()=>{const x=cierra([3,12,14]);return /Un podio/.test(x)&&!/Varios/.test(x);});
  caso('dos victorias y otro podio', ()=>/Dos victorias y otro podio/.test(cierra([1,1,3])));
  caso('sin acercarse, no es «extraordinaria» por mucha confianza', ()=>!/extraordinaria/i.test(cierra([20,18],{coachTrust:95,coachDecisionLog:[{type:'a',positive:true,season:1},{type:'b',positive:true,season:1}]})));
  caso('la narración va con el estado: vacío no es «sin alarmas»', ()=>{let mal=0;for(let i=1;i<=200;i++){semilla(ctx,i);partida({coachAthlete:atleta(0,20)});T.coachBuildRaceData(carr('mayo')).segments.forEach(s=>{if(Math.min(s.energy,s.legs)<15&&/Sin alarmas|están finos|grupo de cabeza|Vuela|Trote suave/.test(s.narrative))mal++;});}return [mal===0,mal];});
  caso('«grupo de cabeza» solo entre los cinco primeros', ()=>{let mal=0;for(let i=1;i<=200;i++){semilla(ctx,i);partida({coachAthlete:atleta(0,60)});T.coachBuildRaceData(carr('copa')).segments.forEach(s=>{if(/grupo de cabeza/.test(s.narrative)&&!(s.puesto<=5))mal++;});}return [mal===0,mal];});
  caso('los textos de abandono salen', ()=>{semilla(ctx,4);const g=partida({coachAthlete:atleta(1)});ctx.doCoachStartRace();ctx.doCoachLaunchRace();g.coachRaceAnimIdx=3;g.coachRaceAidPaused=true;ctx.doCoachAidAdvice('abandonar');const p=T.COACH_POST_RACE_DIALOGUES.motivado;return [[...p.dnf,...(p.lowTrust.dnf||[])].includes(g.coachLastDialogue)&&/No terminó/.test(texto()),g.coachLastDialogue];});
}

console.log('\n── RC-74 · Se retiran a los 40 ──');
{
  let g=partida({coachAthlete:{...atleta(7),age:39},coachRaceIdx:3});
  ctx.doCoachNextSeason();t('a los 39 hay otra', G().coachAthlete?.age===40);
  caso('y se avisa de que es la última', ()=>/Última temporada/.test(texto()));
  g=G();g.coachSelectedRaces=[carr('pinar')];g.coachRaceIdx=1;g.coachRaceResults=[{pos:2,dnf:false,prize:0,coachCut:0,raceName:'X',tier:'local'}];g.coachTrust=80;
  caso('el balance es una despedida, con lo que hicisteis', ()=>{const v=pulsa(/Ver balance/);const x=texto();return [v&&/se retira con 40 años/.test(x)&&/2 temporadas contigo/.test(x)&&!/Renovar/.test(x),x.slice(0,400)];});
  caso('y toca buscar a alguien', ()=>pulsa(/buscar atleta/)&&G().screen==='coachSelect'&&G().coachAthlete===null);
  t('en el historial consta que se retiró', G().coachAthleteHistory.slice(-1)[0].motivo==='retirada');
  let vuelve=false;for(let i=0;i<60;i++){partida({coachAthlete:atleta(0),coachAthleteHistory:[{name:'Sara Torrella',motivo:'retirada',season:3}]});ctx.doCoachNewAthlete();if(G().coachPool.some(a=>a.name==='Sara Torrella'))vuelve=true;}
  t('y no vuelve como candidata', !vuelve);
  // en la Carrera de Vida, también el atleta al que no atiendes
  g=partida({gameMode:'medio',carreraVida:true,lifecyclePhase:'coach',year:13,coachReputation:45,coachActiveIdx:0,coachYear:13,coachAthlete:atleta(0)});
  g.coachRoster=[hueco(atleta(0),{coachYear:13,coachTrainerStyle:'motivador'}),hueco({...atleta(7),age:39},{coachYear:13,coachTrainerStyle:'motivador'})];
  for(let i=0;i<4;i++){G().coachTrust=70;ctx.doCoachNextSeason();if(G().screen==='lifeAthleteOffer')ctx.rejectLifeAthlete();if(G().screen==='clubOffer')ctx.rejectClubOffer();}
  ctx.saveCoachSlot();t('a quien no atiendes también le llega la edad', !G().coachRoster[1].coachAthlete&&G().coachAthleteHistory.some(h=>h.name==='Sara Torrella'&&h.motivo==='retirada'));
}

console.log('\n── Delegar es peor que dirigir ──');
{
  let gana=0,cd=0,cr=0,rd=0,rr=0;const N=200;
  for(let i=1;i<=N;i++){semilla(ctx,i);let g=partida({coachAthlete:atleta(5,98),coachTrust:55});g.coachSelectedRaces=[carr('pinar')];ctx.doCoachStartRace();ctx.doCoachDelegateRace();if(g.coachRaceResults[0].pos===1)gana++;cd+=g.coachTrust;rd+=g.coachReputation;
    semilla(ctx,i);g=partida({coachAthlete:atleta(5,98),coachTrust:55});g.coachSelectedRaces=[carr('pinar')];corre();cr+=g.coachTrust;rr+=g.coachReputation;}
  t('delegando no se gana', gana===0, gana);
  t('y se gana menos confianza y menos nombre', cr-cd>2*N&&rr-rd>2*N, `confianza +${(cr/N-55).toFixed(1)} y +${(cd/N-55).toFixed(1)}`);
  caso('el premio es el de su puesto', ()=>{semilla(ctx,2);const g=partida({coachAthlete:atleta(5,98)});g.coachSelectedRaces=[carr('copa')];ctx.doCoachStartRace();ctx.doCoachDelegateRace();const r=g.coachRaceResults[0];return [r.prize===Math.round(200*[1,.5,.25,.12,.07,.04,.02,.01][r.pos-1]),`${r.pos}.º, €${r.prize}`];});
}

console.log('\n── RC-114 · Lo que no cuadraba ──');
{
  // objetivos de cada atleta con lo suyo
  let g=partida({coachSeason:3,coachAthlete:atleta(2)});g.coachAthleteHistory=[{name:'Jordi Camprubí',season:2,wins:0,podiums:1,bestPos:2,trust:70},{name:'Ana Vilaró',season:4,wins:0,podiums:0,bestPos:15,trust:70}];
  let mal=0;for(let i=0;i<200;i++){T.generateCoachSeasonObjective();const o=g.coachSeasonObjective;if(o.prevBest!==2||o.id==='first_podio')mal++;}
  t('el objetivo se compara con su propio año pasado', mal===0, mal+' de 200');
  mal=0;for(const [i,id] of [[6,'perf_time'],[2,'improve_pb']])for(let k=0;k<80;k++){partida({coachAthlete:atleta(i)});T.generateCoachSeasonObjective();if(G().coachSeasonObjective.id===id)mal++;}
  t('el primer año no se pide mejorar lo que no hay', mal===0, mal);
  partida({coachSeason:2,coachAthlete:atleta(2)});G().coachAthleteHistory=[{name:'Jordi Camprubí',season:1,wins:1,podiums:1,bestPos:1,trust:70}];mal=0;for(let k=0;k<80;k++){T.generateCoachSeasonObjective();if(G().coachSeasonObjective.id==='improve_pb')mal++;}
  t('ni mejorar una victoria', mal===0, mal);
  t('abandonar en todas no es «top 10 en todas»', T.coachObjectiveMet({id:'top10_all'},[{pos:null,dnf:true},{pos:null,dnf:true}])===false);
  caso('«batir su tiempo» mira el tiempo', ()=>T.coachObjectiveMet({id:'perf_time'},[{pos:1,dnf:false}])===false&&T.coachObjectiveMet({id:'perf_time'},[{pos:19,dnf:false,marca:true}])===true);
  caso('y la marca se guarda de un año a otro', ()=>{semilla(ctx,8);const x=partida({coachSelectedRaces:[carr('pinar')],coachAthlete:atleta(5,50)});corre();x.coachTrust=70;ctx.doCoachNextSeason();Object.keys(G().coachAthlete.currentStats).forEach(k=>G().coachAthlete.currentStats[k]=90);G().coachSelectedRaces=[carr('pinar')];return corre().marca===true;});
  caso('una lesión grave ya curada sigue contando (RC-114)', ()=>{const x=partida({coachSeasonObjective:{id:'no_injury',reward:10,penalty:-2}});ctx.applyCoachInjury(copia(T.COACH_INJURY_TYPES.find(y=>y.id==='rotura')));x.coachInjury=null;return T.coachObjectiveMet(x.coachSeasonObjective,[{pos:3,dnf:false}])===false;});
  // avituallamiento
  const aid=(v,adv)=>{semilla(ctx,6);const x=partida({coachAthlete:atleta(5,v),coachTrust:50,coachSelectedRaces:[carr('julio')]});ctx.doCoachStartRace();ctx.doCoachLaunchRace();const l=x.coachRaceData.segments.filter(s=>s.isAid);x.coachRaceAnimIdx=l[v>50?0:l.length-1].idx+1;x.coachRaceAidPaused=true;const c=x.coachTrust,t1=x.coachRaceData.totalTime;ctx.doCoachAidAdvice(adv);return {conf:x.coachTrust-c,rep:x.coachReputation,dt:(x.coachRaceData?.totalTime||0)-t1,carga:x.coachBodyLoad};};
  t('seguir cuando va bien no resta confianza', aid(90,'mantener').conf===0, aid(90,'mantener').conf);
  t('abandonar no suma', aid(15,'abandonar').conf<0, aid(15,'abandonar').conf);
  t('bajar el ritmo cambia la carrera', Math.abs(aid(90,'bajar').dt)>10, Math.round(aid(90,'bajar').dt)+' s');
  // eventos
  caso('el evento de carrera sale en las doce', ()=>{const sin=T.RACES_DB.filter(r=>{partida();return !T.coachBuildRaceData(copia(r)).segments.some(s=>s.isMidEvent&&!s.isAid);});return [sin.length===0,sin.map(r=>r.id).join()];});
  caso('«me quedé sin geles», solo sin geles', ()=>{for(let i=1;i<=200;i++){semilla(ctx,i);partida({coachGels:3});const d=T.coachBuildRaceData(carr('copa'));d.segments.forEach((s,k)=>ctx.coachEventoEn?.(d,k));if(d.segments.some(s=>s.midEvent?.id==='gel_crisis'))return false;}return true;});
  caso('el atajo puede acabar en descalificación, y a veces cuela', ()=>{let cae=0;for(let i=1;i<=100;i++){semilla(ctx,i);const x=partida();ctx.doCoachStartRace();ctx.doCoachLaunchRace();x.coachRaceAnimIdx=3;x.coachRaceEventPending=T.COACH_MID_RACE_EVENTS.find(e=>e.id==='shortcut_temptation');ctx.doCoachMidRaceEvent(1);if(x.coachRaceData.dnfEn!=null)cae++;}return [cae>8&&cae<50,cae];});
  caso('el rebelde que ignora, ignora', ()=>{let ig=0,mal=0;for(let i=1;i<=200;i++){semilla(ctx,i);const x=partida({coachAthlete:atleta(0)});ctx.doCoachStartRace();ctx.doCoachLaunchRace();x.coachRaceAnimIdx=1;const a=x.coachRaceData.totalTime;ctx.doCoachRadio(2);if(x.coachRadioUsed[0]==='No te ha hecho caso'){ig++;if(x.coachRaceData.totalTime!==a)mal++;}}return [ig>20&&mal===0,`${ig} veces, ${mal} mal`];});
  caso('sin patrocinador no hay presión del patrocinador (C-40)', ()=>{for(let i=1;i<=400;i++){semilla(ctx,i);const x=partida({coachBodyLoad:0});ctx.generateCoachBetweenEvent();if(['sponsor_pressure','overtraining_signal'].includes(x.coachPendingEvent?.id))return false;}return true;});
  caso('tras la última carrera no queda nada colgando (C-26)', ()=>{for(let i=1;i<=60;i++){semilla(ctx,i);const x=partida({coachSelectedRaces:[carr('pinar')]});ctx.doCoachStartRace();ctx.doCoachLaunchRace();ctx.doCoachSkipRace();ctx.doCoachRaceFinish();if(x.coachPendingEvent)return false;}return true;});
  caso('al cruzar la meta no comenta la carrera anterior', ()=>{const x=partida({coachLastDialogue:'"LA DE ANTES"'});ctx.doCoachStartRace();ctx.doCoachLaunchRace();ctx.doCoachSkipRace();return !/LA DE ANTES/.test(texto());});
  // candidatos
  let ya=0;for(let i=0;i<150;i++){const x=partida({coachActiveIdx:0,coachReputation:45,coachAthlete:atleta(0)});x.coachRoster=[hueco(atleta(0)),hueco(atleta(1))];x.coachAthleteHistory=T.COACH_ATHLETE_POOL.slice(2).map(a=>({name:a.name,season:1}));ctx.doCoachNewAthlete();if(x.coachPool.some(a=>a.name==='Ana Vilaró'))ya++;}
  t('no te ofrecen a quien ya llevas', ya===0, ya+' de 150');
  t('y siempre hay tres', G().coachPool.length===3&&new Set(G().coachPool.map(a=>a.id)).size===3);
  // el año de entrenador, no el del atleta
  g=partida({gameMode:'medio',carreraVida:true,lifecyclePhase:'coach',year:20,coachReputation:80,coachSeason:2});
  for(let i=0;i<3;i++){G().coachTrust=70;ctx.doCoachNewAthlete();ctx.doCoachSelect(G().coachPool[0].id);}
  G().coachReputation=80;T.checkClubOffer();caso('la oferta de club cuenta todos tus años', ()=>[G().screen==='clubOffer'&&/Temporada 4 en el banquillo/.test(texto()),G().screen]);
  // el cuerpo, a su edad
  const oferta=edad=>{const x=partida({gameMode:'medio',carreraVida:true,lifecyclePhase:'runner',year:14,coachAthlete:null,screen:'lifeAthleteOffer',pendingLifeAthleteOffer:copia(T.LIFE_ATHLETE_POOL[0])});x.runner.age=edad;return texto();};
  t('«ya no te levantas igual» no sale con 27 años', !/Ya no te levantas igual/.test(oferta(27))&&/Ya no te levantas igual/.test(oferta(38)));
  // el botón de cambiar de lado
  g=partida({gameMode:'medio',carreraVida:true,lifecyclePhase:'overlap',lifeAthlete:copia(T.LIFE_ATHLETE_POOL[0]),screen:'coachEvent',coachPendingEvent:copia(T.COACH_BETWEEN_EVENTS[0])});
  ctx.switchOverlapMode();t('hablar con tu atleta no es estar corriendo', preguntas===0&&g.coachRaceResults.length===0, preguntas+' preguntas');
  g=partida({gameMode:'medio',carreraVida:true,lifecyclePhase:'overlap',lifeAthlete:copia(T.LIFE_ATHLETE_POOL[0])});ctx.doCoachStartRace();ctx.doCoachLaunchRace();g.coachRaceAnimIdx=2;ctx.switchOverlapMode();
  t('en plena carrera pregunta y cuenta un abandono, uno', preguntas===1&&g.coachRaceResults.length===1&&g.coachRaceIdx===1&&g.coachRaceData===null);
  // guardado
  const disco=()=>JSON.parse(mem.save_slot_0||'{"state":{}}').state||{};
  g=partida();ctx.doCoachTraining('volumen');t('entrenar se guarda', !!disco().coachLastTraining);
  g=partida({coachSelectedRaces:[]});ctx.doCoachToggleRace('pinar');t('planificar se guarda', (disco().coachSelectedRaces||[]).length===1);
  g=partida();ctx.doCoachStartRace();ctx.doCoachLaunchRace();g.coachRaceAnimIdx=3;g.coachRaceAidPaused=true;ctx.doCoachAidAdvice('abandonar');t('abandonar se guarda', (disco().coachRaceResults||[]).length===1);
  g=partida();ctx.doCoachStartRace();ctx.doCoachLaunchRace();const pt=g.coachRaceData.finalPos;T.setG(T.freshState());ctx.loadSlot(0);
  t('recargar en plena carrera no la vuelve a sortear', G().screen==='coachRace'&&G().coachRaceData?.finalPos===pt, G().screen);
  g=partida({screen:'coachRace',coachRaceData:{race:carr('pinar'),segments:[],finalPos:3}});ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);
  t('una carrera a medias de antes de la v116 se vuelve a empezar', G().screen==='coachHome'&&G().coachRaceData===null&&G().coachRaceIdx===0, G().screen);
  // la condición del día
  g=partida();ctx.doCoachStartRace();const dc=JSON.stringify(g.coachDayCondition);let igual=true;for(let i=0;i<10;i++){pulsa(/← Volver al hub/);ctx.doCoachStartRace();if(JSON.stringify(g.coachDayCondition)!==dc)igual=false;}
  t('salir y entrar no cambia cómo ha dormido (C-34)', igual);
}

console.log('\n── RC-201 · Si se va enfadado, se sabe ──');
{
  const vete=(conf,edad,o={})=>{partida({coachReputation:42,coachTrust:conf,coachAthlete:{...atleta(0),age:edad},...o});ctx.doCoachNewAthlete();return G().coachReputation;};
  t('una ruptura quita 3 de reputación', vete(20,25)===39, vete(20,25));
  t('cambiar tú, o que se retire, no', vete(70,25)===42&&vete(20,40)===42);
  t('nunca por debajo de cero', vete(20,25,{coachReputation:1})===0);
  caso('el balance lo avisa antes', ()=>{partida({coachTrust:20,screen:'coachSeasonEnd'});return /−3 de reputación/.test(texto());});
  caso('por debajo de 40, el segundo atleta sigue contigo', ()=>{const g=partida({coachReputation:39,coachActiveIdx:0,coachAthlete:atleta(0),screen:'coachHub'});g.coachRoster=[hueco(atleta(0)),hueco(atleta(1))];return pulsa(/Ana Vilaró/)&&G().coachAthlete.name==='Ana Vilaró';});
}

console.log('\n── RC-196 · La agencia, cuando hay algo que elegir (v132) ──');
{
  const con=(rep,otros=[],o={})=>{const g=partida({coachReputation:rep,coachActiveIdx:0,...o});g.coachRoster=[hueco(g.coachAthlete),...otros];return g;};
  const elige=rep=>{partida({coachAthlete:null,coachReputation:rep,coachSelectedRaces:[],screen:'coachSelect'});G().coachRoster=[];G().coachPool=[atleta(0),atleta(1)];ctx.doCoachSelect(atleta(0).id);return G().screen;};
  caso('eliges a tu primer atleta y vas a su pantalla', ()=>[elige(10)==='coachHome'&&/Planificar carreras/.test(texto()),G().screen]);
  caso('con sitio para otro, a la agencia', ()=>[elige(45)==='coachHub',G().screen]);
  caso('delegar con uno solo te deja con él, y te cuenta qué ha dicho', ()=>{con(10);semilla(ctx,4);ctx.doCoachDelegateRace();const x=texto();return [G().screen==='coachHome'&&/De la carrera que delegaste: .{8}/.test(x),G().screen+' '+x.slice(0,300)];});
  caso('con dos atletas, a la agencia', ()=>{con(45,[hueco(atleta(1))]);ctx.doCoachDelegateRace();return [G().screen==='coachHub',G().screen];});
  caso('en su pantalla se sabe que cabe otro', ()=>{con(45);const a=/sitio para otro/.test(texto());con(20);const b=/sitio para otro/.test(texto());con(45,[hueco(atleta(1))]);return [a&&!b&&!/sitio para otro/.test(texto()),''];});
  caso('y a la agencia se llega siempre, y se vuelve', ()=>{con(10);const n=G().coachAthlete.name;return [pulsa(/← Tu agencia/)&&G().screen==='coachHub'&&pulsa(new RegExp(n))&&G().screen==='coachHome',G().screen];});
}

console.log('\n── RC-174 y dinero ──');
{
  semilla(ctx,3);let g=partida({coachAthlete:{...atleta(5,100),age:26},coachRaceIdx:3,coachTrust:90});ctx.doCoachRenewEnthusiastic();
  t('renovar mejorando no baja de 100 a 98', Object.values(G().coachAthlete.currentStats).every(v=>v===100), Object.values(G().coachAthlete.currentStats).join());
  let sale=0;for(let i=0;i<400;i++){g=partida({coachSeason:2,coachAthlete:atleta(6)});g.coachAthleteHistory=[{name:'Iker Izaguirre',season:1,wins:0,podiums:0,bestPos:9,dnfs:3,trust:70}];T.generateCoachSeasonObjective();if(g.coachSeasonObjective.id==='no_dnf_season')sale++;}
  partida();for(let i=0;i<2;i++)G().coachRaceResults.push({pos:null,dnf:true,dnfReason:'agotado'});ctx.doCoachNextSeason();
  t('«sin abandonos» puede salir: el historial los guarda', sale>0&&G().coachAthleteHistory[0].dnfs===2, [sale,G().coachAthleteHistory[0].dnfs].join());
  // C-36: la renovación buena ya no rejuvenece
  g=partida({coachAthlete:{...atleta(7,90),age:36},coachTrust:90});let v0=0,v1=0;for(let i=1;i<=200;i++){semilla(ctx,i);partida({coachAthlete:{...atleta(7,80),age:36},coachTrust:90});ctx.doCoachRenewEnthusiastic();v0+=G().coachAthlete.currentStats.velocidad;v1+=G().coachAthlete.currentStats.subida;}
  t('con 36 años, la velocidad cae también renovando a gusto', v1-v0>200, ((v1-v0)/200).toFixed(1));
  // una sola cuenta
  semilla(ctx,12);g=partida({coachSponsors:[copia(T.COACH_SPONSORS_POOL[0]),copia(T.COACH_SPONSORS_POOL[3])],coachEarnings:500,coachEarningsIni:500});
  for(let i=0;i<3;i++){g.coachInjury=null;corre();}g.coachPendingEvent=null;const pre=g.coachEarnings,com=g.coachRaceResults.reduce((a,r)=>a+r.coachCut,0);
  g.screen='coachHome';caso('ver el balance paga lo que falta del año', ()=>pulsa(/Ver balance/)&&G().screen==='coachSeasonEnd');
  const pat=(m)=>m,p1=80*.15,p2=120*.15,fin=g.coachRaceResults.filter(r=>!r.dnf),top10=fin.some(r=>r.pos<=10);
  const toca=500+12*260+com+Math.round(p1*(fin.length>=2?1:.6))+Math.round(pat(p2)*(top10?1:.6));
  t('doce meses, tu parte de los premios y los patrocinadores según cumplan, una vez', g.coachEarnings===toca&&pre<toca, `${g.coachEarnings} y tocaban ${toca}`);
  caso('«El año» es lo que ha entrado', ()=>{const m=texto().match(/El año \+?€([\d.]+)/);return [Number(m[1].replace('.',''))===toca-500,m&&m[1]];});
  caso('volver a mirarlo no paga ni suma confianza otra vez', ()=>{const conf=g.coachTrust;html();ctx.doCoachVerBalance();return g.coachEarnings===toca&&g.coachTrust===conf;});
  g.coachTrust=70;ctx.doCoachNextSeason();t('ni renovar', G().coachEarnings===toca&&G().coachEarningsIni===toca);
  // palmarés
  g=partida({coachSeason:5,coachActiveIdx:0,screen:'coachHub'});g.coachAthleteHistory=[1,2,3,4].map(s=>({name:'Marta Solà',season:s,wins:0,podiums:0,bestPos:9,trust:60,completed:true}));
  g.activeTab='game';caso('cinco temporadas con uno es un atleta (C-33)', ()=>{const x=pinta(()=>ctx.renderCoachRepTab()).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');return [/Atletas 1 Temporadas 5/.test(x),x.match(/Atletas.{0,30}/)?.[0]];});
}
console.log('\n── RC-200 · Los rasgos: cómo se ganan ──');
{
  // Una temporada de cuatro carreras decidiendo siempre lo mismo
  const temporada=(o,pasa=true)=>{const g=G();g.coachSelectedRaces=['pinar','copa','junio','octubre'].map(carr);
    for(let k=0;k<4;k++){g.coachPendingEvent=null;g.coachInjury=null;if(o.carga!=null)g.coachBodyLoad=o.carga;if(o.bloque)ctx.doCoachTraining(o.bloque);
      ctx.doCoachStartRace();g.coachPreRaceBlock=o.ajuste||'nothing';ctx.doCoachLaunchRace();ctx.doCoachSkipRace();if(o.puesto){g.coachRaceData.finalPos=o.puesto;g.coachRaceData.dnfEn=null;}ctx.doCoachRaceFinish();}
    ctx.doCoachVerBalance();const r=g.coachTrait;if(pasa){g.coachTrust=75;ctx.doCoachNextSeason();}return r;};
  const nace=o=>{semilla(ctx,21);partida({coachAthlete:atleta(5,55)});return temporada(o);};
  const SUAVE={bloque:'recuperacion',ajuste:'taper_race',carga:0,puesto:8},DURO={bloque:'volumen',carga:50,puesto:8};
  t('de entrada no tienes ninguno', partida().coachTrait===null&&!ctx.coachRasgo().t);
  t('solo recuperación y descargas: Protector', nace(SUAVE)==='protector', G().coachTrait);
  t('solo bloques duros con carga: Exigente', nace(DURO)==='exigente', G().coachTrait);
  t('hablar antes de cada carrera: Comunicador', nace({ajuste:'mental_talk',carga:0,puesto:8})==='comunicador', G().coachTrait);
  t('podios: Ganador', nace({carga:0,puesto:2})==='ganador', G().coachTrait);
  t('nada en especial: Equilibrado', nace({carga:0,puesto:8})==='equilibrado', G().coachTrait);
  t('descansar cuando va cargado no te hace Protector', nace({bloque:'recuperacion',carga:80,puesto:8})==='equilibrado', G().coachTrait);
  caso('y puede cambiar (C-43)', ()=>{nace(SUAVE);const a=G().coachTrait;temporada(DURO);temporada(DURO);return [a==='protector'&&G().coachTrait==='exigente',a+' → '+G().coachTrait];});
  caso('es tuyo: cambiar de atleta no lo cambia', ()=>{const g=partida({coachActiveIdx:0,coachReputation:45,coachAthlete:atleta(0)});g.coachRoster=[hueco(atleta(0)),{...hueco(atleta(1)),coachTrait:'exigente'}];g.coachTrait='ganador';ctx.switchCoachSlot(1);return G().coachAthlete.name==='Ana Vilaró'&&G().coachTrait==='ganador';});
  caso('lo que haces con cada atleta, en cambio, se apunta aparte', ()=>{const g=partida({coachActiveIdx:0,coachReputation:45});g.coachRoster=[hueco(atleta(5)),hueco(atleta(1))];ctx.doCoachTraining('volumen');ctx.switchCoachSlot(1);const otro=JSON.stringify(G().coachCuenta);ctx.switchCoachSlot(0);return [otro==='{}'&&G().coachCuenta.exigente>0,otro];});
  caso('el balance lo cuenta', ()=>{semilla(ctx,21);partida({coachAthlete:atleta(5,55)});temporada({carga:0,puesto:2},false);return /Ya se sabe qué entrenador eres: Ganador/.test(texto());});
  caso('mirarlo dos veces no cuenta dos veces', ()=>{html();ctx.doCoachVerBalance();return G().coachHuella.length===1;});
  caso('se guarda', ()=>{ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return G().coachTrait==='ganador'&&G().coachHuella.length===1;});
}

console.log('\n── RC-200 · Lo que hacen ──');
{
  const con=(r,o={})=>{const g=partida(o);g.coachTrait=r;return g;};
  // Un atleta de cada carácter, joven y con la misma forma
  const de=(p,edad=25,v=55)=>({...atleta(T.COACH_ATHLETE_POOL.findIndex(a=>a.personality===p),v),age:edad});
  const ra=(r,p,edad)=>{con(r,{coachAthlete:de(p,edad)});return ctx.coachRasgo();};
  const mapa=['protector','ganador','comunicador','exigente','equilibrado'].map(r=>['rebelde','motivado','obediente','quemado','perfeccionista'].map(p=>({encaja:'+',choca:'-',poco:'='}[ra(r,p).rel]||'.')).join('')).join(' ');
  t('con quién encaja (+) y choca (-) cada uno, como en el diseño', mapa==='--.+. ++.-- ...++ ..+-+ =====', mapa);
  t('desde los 33 cambia con Protector y con Exigente', ra('protector','rebelde',33).rel==='encaja'&&ra('exigente','obediente',33).rel==='choca'&&ra('ganador','motivado',33).rel==='encaja');
  t('encajar deja lo malo a la mitad; chocar, lo bueno', ra('exigente','perfeccionista').ef.cargaDuro===2&&ra('exigente','perfeccionista').ef.duro===0.2&&ra('exigente','quemado').ef.duro===0.1&&ra('exigente','quemado').ef.cargaDuro===4);
  const cierra=(r,p,pos,o={},x={})=>{semilla(ctx,2);const g=con(r,{coachAthlete:de(p),coachTrust:60,coachTrainerStyle:null,...o});ctx.cierraCarreraAtleta(carr('copa'),{pos,time:9000,...x});return g;};
  const conf=(...a)=>cierra(...a).coachTrust;
  // Protector
  const lesiones=r=>{let n=0;for(let i=1;i<=400;i++){semilla(ctx,i);const g=con(r,{coachAthlete:de('obediente'),coachBodyLoad:80});ctx.cierraCarreraAtleta(carr('copa'),{pos:12,time:9000});if(g.coachInjury)n++;}return n;};
  const l0=lesiones(null),l1=lesiones('protector');t('Protector: menos lesiones', l1<l0*0.75&&l1>0, l0+' y '+l1);
  const vuelve=r=>20-cierra(r,'obediente',12,{coachInjurySequel:{subida:20}}).coachInjurySequel.subida;
  t('y la secuela vuelve el doble de rápido', vuelve('protector')===2*vuelve(null), vuelve(null)+' y '+vuelve('protector'));
  const sube=(r,b)=>{con(r,{coachAthlete:de('obediente')});return ctx.coachEfectosBloque({id:b,effects:{resistencia:10}})[0][1];};
  t('pero los bloques duros dan menos, y los suaves igual', sube('protector','volumen')<sube(null,'volumen')&&sube('protector','recuperacion')===sube(null,'recuperacion'));
  // Exigente
  t('Exigente: los bloques duros dan más', sube('exigente','volumen')>sube(null,'volumen'));
  const carga=r=>{const g=con(r,{coachAthlete:de('motivado')});g.coachRaceResults=[{pos:3,dnf:false}];ctx.doCoachTraining('velocidad');return g.coachBodyLoad;};
  t('y cargan más', carga('exigente')===16&&carga(null)===12, carga(null)+' y '+carga('exigente'));
  caso('lo mismo que dice el botón', ()=>{con('exigente',{coachAthlete:de('motivado'),screen:'coachTraining'});return /\+16 carga/.test(texto());});
  const dos=(r,b2='velocidad')=>{const g=con(r,{coachAthlete:de('motivado'),coachTrust:60});ctx.doCoachTraining('volumen');g.coachRaceIdx=1;const a=g.coachTrust;g.screen='coachTraining';const av=/Otro seguido le cuesta 4/.test(texto());ctx.doCoachTraining(b2);return {d:g.coachTrust-a,av};};
  t('dos duros seguidos cuestan confianza, y avisa antes', dos('exigente').d===dos(null).d-4&&dos('exigente').av&&!dos(null).av, dos(null).d+' y '+dos('exigente').d);
  t('uno suave después, no', dos('exigente','recuperacion').d===dos(null,'recuperacion').d);
  // Ganador
  t('Ganador: cada carrera carga más', cierra('ganador','obediente',5).coachBodyLoad===cierra(null,'obediente',5).coachBodyLoad+4);
  t('un mal puesto cuesta más, y uno bueno no', conf('ganador','obediente',14)===conf(null,'obediente',14)-4&&conf('ganador','obediente',5)===conf(null,'obediente',5));
  const tiron=(r,pos)=>{const g=con(r,{coachAthlete:de('obediente')});g.coachRaceResults=[{pos,dnf:false}];ctx.doCoachTraining('volumen');return g.coachLastTraining.effMult;};
  t('y tras un podio se entrena mejor', tiron('ganador',2)===1.3&&tiron('ganador',7)===1&&tiron(null,2)===1, tiron('ganador',2));
  // Comunicador
  const charla=r=>{const g=con(r,{coachAthlete:de('obediente'),coachTrust:40,coachPreRaceBlock:'mental_talk'});ctx.aplicaAjusteSalida();return g.coachTrust-40;};
  t('Comunicador: hablar da más', charla(null)===6&&charla('comunicador')===9, charla(null)+' y '+charla('comunicador'));
  caso('Mental sube solo, un punto cada dos carreras', ()=>{const g=con('comunicador',{coachAthlete:de('obediente'),coachSelectedRaces:['pinar','copa','junio','octubre'].map(carr)}),a=g.coachAthlete.currentStats.mental;for(let i=0;i<4;i++){g.coachBodyLoad=0;ctx.cierraCarreraAtleta(carr('copa'),{pos:12,time:9000});}return [g.coachAthlete.currentStats.mental-a===2,g.coachAthlete.currentStats.mental-a];});
  t('pero delegar cuesta', conf('comunicador','obediente',12,{},{delegada:true})===56&&conf(null,'obediente',12,{},{delegada:true})===60);
  // Equilibrado
  t('Equilibrado: un mal resultado duele la mitad', conf(null,'obediente',18)===56&&conf('equilibrado','obediente',18)===59, conf(null,'obediente',18)+' y '+conf('equilibrado','obediente',18));
  // La relación
  t('encajar suma y chocar resta en cada carrera', conf('ganador','motivado',9)>conf(null,'motivado',9)&&conf('ganador','quemado',9)===conf(null,'quemado',9)-4);
  caso('una baja por lesión no cuenta', ()=>{const g=con('ganador',{coachAthlete:de('quemado'),coachTrust:60});ctx.applyCoachInjury(copia(T.COACH_INJURY_TYPES[0]));const a=g.coachTrust;ctx.doCoachSaltarCarrera();return g.coachTrust===a;});
  caso('el resumen de la carrera lo enseña', ()=>{cierra('ganador','quemado',9);G().screen='coachPostRace';return /Por tu forma de entrenar −4 confianza/.test(texto());});
  // Lo que se lee
  caso('la ficha del atleta lo dice todo', ()=>T.TRAINER_TRAITS.every(x=>{con(x.id,{coachAthlete:de('obediente')});const h=pinta(()=>ctx.renderCoachAthleteTab()).replace(/<[^>]*>/g,' '),r=ctx.coachRasgo();return h.includes(x.label)&&[...r.bien,...r.mal].every(y=>h.includes(y))&&!/undefined|NaN/.test(h);}));
  caso('y la de Reputación, con qué se gana cada uno', ()=>{con(null);const h=pinta(()=>ctx.renderCoachRepTab()).replace(/<[^>]*>/g,' ');return T.TRAINER_TRAITS.every(x=>h.includes(x.gana))&&/Aún no se sabe/.test(h);});
  caso('al elegir atleta se ve con quién encajas', ()=>{con('ganador',{coachAthlete:null,screen:'coachSelect',coachPool:[0,2,6].map(i=>atleta(i))});const x=texto();return [(x.match(/Encaja con tu forma/g)||[]).length===1&&(x.match(/Choca con tu forma/g)||[]).length===1,x.slice(0,300)];});
}

console.log('\n── RC-200 · El desencanto ──');
{
  const F=v=>({...atleta(5,v),age:25}),con=(r,o={})=>{const g=partida({coachAthlete:F(72),coachSeason:2,coachTrust:60,...o});g.coachTrait=r;return g;};
  const FLOJO=T.RACES_DB.filter(r=>!['nacional','elite'].includes(r.tier)).slice(0,4).map(r=>r.id),flojo=()=>FLOJO.map(carr);
  const tras=(g,x={})=>{semilla(ctx,3);ctx.cierraCarreraAtleta(g.coachSelectedRaces[g.coachRaceIdx],{pos:9,time:9000,...x});return g.coachPendingEvent?.id;};
  // Protector
  let g=con('protector',{coachSelectedRaces:flojo()});
  g.screen='coachHome';caso('Protector: con nivel y sin carreras duras, se ve venir', ()=>/te lo va a decir/.test(texto())&&/Choca con tu forma/.test(texto()));
  g.screen='coachCalendar';caso('el calendario también lo avisa', ()=>/chocáis/.test(texto()));
  t('y lo dice', tras(g)==='queja_protector', g.coachPendingEvent?.id);
  g.screen='coachEvent';caso('con el nombre de la carrera, la que entra y la que sale', ()=>[/(Gran Trail|Maratón|Ultra|Trail) [^.]*\. ¿Por qué no me dejas correr ahí/.test(texto())&&/entra .* en lugar de/.test(texto()),texto().slice(0,300)]);
  caso('ceder la mete en el calendario, y da confianza', ()=>{const a=g.coachTrust,corrida=g.coachSelectedRaces[0].id;ctx.doCoachEventChoice(0);const l=g.coachSelectedRaces;return [l.length===4&&l.some(r=>ctx.coachEsDura(r))&&l[0].id===corrida&&l.every((r,i)=>!i||r.month>l[i-1].month)&&g.coachTrust>a&&g.coachCuenta.protector<0,l.map(r=>r.id).join()];});
  t('y dejáis de chocar', ctx.coachRasgo().rel==='', ctx.coachRasgo().por);
  caso('negarse cuesta 8 y te afianza', ()=>{g=con('protector',{coachSelectedRaces:flojo()});tras(g);const a=g.coachTrust;ctx.doCoachEventChoice(1);return [a-g.coachTrust===8&&g.coachCuenta.protector>0,a-g.coachTrust];});
  t('una vez por temporada', tras(g)!=='queja_protector');
  t('con una nacional en el calendario, nada', tras(con('protector'))!=='queja_protector');
  t('y sin nivel, tampoco', tras(con('protector',{coachAthlete:F(55),coachSelectedRaces:flojo()}))!=='queja_protector');
  caso('con dos carreras el año se le hace corto, y ceder añade otra', ()=>{g=con('protector',{coachAthlete:F(55),coachSelectedRaces:['pinar','copa'].map(carr)});const q=tras(g);ctx.doCoachEventChoice(0);return [q==='queja_protector'&&g.coachSelectedRaces.length===3,q];});
  // Ganador
  const gan=(carga,p1,p2)=>{const x=con('ganador');x.coachBodyLoad=carga;tras(x,{pos:p1});x.coachPendingEvent=null;x.coachInjury=null;x.coachBodyLoad=carga;return [tras(x,{pos:p2}),x];};
  t('Ganador: dos sin podio y con carga', gan(65,8,9)[0]==='queja_ganador');
  t('con un podio, o descansado, no', gan(65,2,9)[0]!=='queja_ganador'&&gan(0,8,9)[0]!=='queja_ganador');
  caso('ceder le descansa', ()=>{const x=gan(65,8,9)[1],a=x.coachBodyLoad;ctx.doCoachEventChoice(0);return a-x.coachBodyLoad===15;});
  // Exigente
  const exi=b2=>{const x=con('exigente',{coachBodyLoad:50});ctx.doCoachTraining('volumen');tras(x);x.coachPendingEvent=null;x.coachInjury=null;x.coachBodyLoad=60;ctx.doCoachTraining(b2);return tras(x);};
  t('Exigente: dos bloques duros seguidos con carga', exi('velocidad')==='queja_exigente');
  t('con uno suave en medio, no', exi('recuperacion')!=='queja_exigente');
  // Comunicador
  g=con('comunicador');t('Comunicador: tras delegar', tras(g,{delegada:true})==='queja_comunicador', g.coachPendingEvent?.id);
  caso('prometer que estarás se cobra si no estás, y se avisa', ()=>{ctx.doCoachEventChoice(0);const dice=g.coachPromesa===true;ctx.doCoachStartRace();const avisa=/Le dijiste que estarías/.test(texto()),a=g.coachTrust;ctx.cierraCarreraAtleta(g.coachSelectedRaces[1],{pos:12,time:9000,delegada:true});return [dice&&avisa&&a-g.coachTrust===12&&g.coachPromesa===false,a-g.coachTrust];});
  caso('enseñarle a correr sin ti sube Mental', ()=>{g=con('comunicador');tras(g,{delegada:true});const a=g.coachAthlete.currentStats.mental;ctx.doCoachEventChoice(1);return g.coachAthlete.currentStats.mental===a+2&&g.coachCuenta.comunicador<0;});
  t('sin rasgo, o Equilibrado, no sale ninguna', ['equilibrado',null].every(r=>{for(let i=1;i<=150;i++){const x=con(r,{coachSelectedRaces:flojo(),coachBodyLoad:70,coachDuros:2});semilla(ctx,i);x.coachRaceResults=[1,2].map(()=>({pos:9,dnf:false,delegated:true}));ctx.generateCoachBetweenEvent();if(/^queja_/.test(x.coachPendingEvent?.id||''))return false;}return true;}));
}
t.done('ENTRENADOR CUADRA');
