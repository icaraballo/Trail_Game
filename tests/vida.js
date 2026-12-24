// La Carrera de Vida de punta a punta (v115): corredor → solapamiento → entrenador → club. Una comprobación
// por cada RC de la tanda 3 de la revisión de la v113, pulsando los botones que pinta cada pantalla.
//   node tests/vida.js                 el juego del repo
//   TG_JS=<carpeta> node tests/vida.js otra copia de js/ (para ver que lo viejo falla)
const fs=require('fs'),path=require('path');
const {build,scorer,domStub,semilla,sources}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','SAVE_KEY','LIFE_ATHLETE_POOL','COACH_ATHLETE_POOL','RIVALS_POOL','RACES_DB','CLUB_ARCHETYPES','coachBuildRaceData',
  'seasonYearNet','sponsorAnnual','checkRivalRetirements']);
const t=scorer();semilla(ctx,115);ctx.scrollTo=()=>{};
const mem={};
T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),nodos={},porId=ctx.document.getElementById;
ctx.document.getElementById=id=>id==='main'?porId(id):nodos[id]||(nodos[id]=porId(id));   // la barra de arriba se puede leer
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),texto=()=>html().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));
let preguntas=0,respuesta=true;ctx.confirm=()=>{preguntas++;return respuesta;};
const pulsa=re=>{const b=[...html().matchAll(/<button\b[^>]*onclick="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].find(m=>re.test(m[2].replace(/<[^>]*>/g,'')));
  if(!b)return false;require('vm').runInContext(b[1],ctx);return true;};
const recarga=()=>{ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return G();};
// Una comprobación que revienta con el código viejo cuenta como fallo, no para la prueba
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,extra);};

const vida=i=>{const a=T.LIFE_ATHLETE_POOL[i];return {...copia(a),currentStats:{...a.baseStats}};};
const pupilo=i=>{const a=T.COACH_ATHLETE_POOL[i];return {...copia(a),currentStats:{...a.baseStats}};};
const partida=(o={})=>{for(const k in mem)delete mem[k];preguntas=0;respuesta=true;avisos.length=0;
  const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',carreraVida:true,lifecyclePhase:'runner',money:4000,year:12,screen:'seasonBalance'});
  g.runner.name='Ane';g.runner.age=42;Object.assign(g,o);T.setG(g);return g;};
const carrera=(pos,prize)=>({id:'x'+pos,name:'Carrera de prueba',pos,prize,time:9000,all:[]});
// Un hueco de la agencia con su atleta
const hueco=(a,o={})=>{const f=T.freshState(),s={};for(const k of ctx.coachSlotKeys())s[k]=copia(f[k]??null);return Object.assign(s,{coachAthlete:a,coachTrust:60},o);};
const estilo=()=>{if(G().screen==='coachStyleSelect'){G()._pendingTrainerStyle='motivador';ctx.doConfirmTrainerStyle();}};
// Juega la temporada del atleta que tengas abierto y la cierra
const temporada=()=>{const g=G();estilo();g.coachPendingEvent=null;g.coachInjury=null;g.coachSelectedRaces=T.RACES_DB.slice(0,2).map(copia);g.coachRaceIdx=0;
  for(let i=0;i<2;i++){g.coachInjury=null;g.coachPendingEvent=null;ctx.doCoachDelegateRace();}
  g.coachTrust=Math.max(g.coachTrust,60);ctx.doCoachNextSeason();};

console.log('\n── RC-37 · La última temporada existe ──');
{
  let g=partida({raceResults:[carrera(1,300),carrera(4,50)]});const neto=T.seasonYearNet();
  ctx.doRetire();g=G();
  t('se cobra el año', g.money===4000+neto, `${g.money} y tocaban ${4000+neto}`);
  t('sale en el diario', g.seasonDiary.length===1&&g.seasonDiary[0].year===12);
  caso('«Temporadas» cuenta las doce', ()=>/Temporadas\s*12\b/.test(texto()));
  caso('y al recargar sigue ahí, sin cobrar otra vez', ()=>{const m=G().money;recarga();return [G().screen==='lifeRetirement'&&G().money===m,G().screen];});
  partida({gameMode:'expres',carreraVida:false,year:2,raceResults:[carrera(1,300)]});ctx.doRetire();
  caso('Exprés, retiro anticipado: dos temporadas', ()=>/Temporadas\s*2\b/.test(texto())&&G().seasonDiary.length===1);
}

console.log('\n── RC-38 · Retirarse sin atleta lleva a Entrenador ──');
{
  partida();ctx.doRetire();pulsa(/Buscar a quién entrenar/);
  t('sale la oferta', G().screen==='lifeAthleteOffer');
  caso('sin «Ahora no»', ()=>!/Ahora no/.test(texto()));
  const id=G().pendingLifeAthleteOffer.id;
  caso('se puede volver al resumen, y sigue siendo la misma persona', ()=>pulsa(/← Volver/)&&G().screen==='lifeRetirement'&&pulsa(/Buscar a quién entrenar/)&&G().pendingLifeAthleteOffer.id===id);
  recarga();pulsa(/^ ?Entrenar a /);
  t('aceptar te hace entrenador', G().lifecyclePhase==='coach'&&G().screen==='coachIntro', G().lifecyclePhase+' '+G().screen);
  t('y empieza el año siguiente, con un año más', G().year===13&&G().runner.age===43, [G().year,G().runner.age].join());
  // el club acaba llamando (C-02: se quedaba en el solapamiento y no llamaba nunca)
  caso('con reputación, el club llama', ()=>{pulsa(/Comenzar/);estilo();G().coachReputation=80;let n=0;while(G().screen!=='clubOffer'&&n++<6){if(G().screen==='lifeAthleteOffer')ctx.rejectLifeAthlete();temporada();}return [G().screen==='clubOffer',n+' temporadas'];});
}

console.log('\n── RC-108 · Tus atletas no se borran ──');
{
  const dos=()=>{const g=partida({lifecyclePhase:'overlap',lifeAthlete:vida(0),coachReputation:45,coachTrainerStyle:'motivador',coachActiveIdx:1,coachAthlete:pupilo(6),coachTrust:88,coachBodyLoad:30});
    g.coachRoster=[hueco(vida(0),{coachTrainerStyle:'motivador',coachTrust:70}),hueco(pupilo(6),{coachTrainerStyle:'motivador',coachTrust:88})];return g;};
  dos();ctx.doRetire();ctx.confirmLifeCoachTransition();ctx.saveCoachSlot();
  const nombres=()=>G().coachRoster.filter(s=>s&&s.coachAthlete).map(s=>s.coachAthlete.name);
  t('dos atletas antes, los mismos dos después', nombres().join()===[T.LIFE_ATHLETE_POOL[0].name,T.COACH_ATHLETE_POOL[6].name].join(), nombres().join());
  t('la confianza ganada se queda (RC-109)', G().coachTrust===88, G().coachTrust);
  // el primero se fue y fichaste a otro
  const g=partida({lifecyclePhase:'overlap',lifeAthlete:vida(0),coachTrainerStyle:'motivador',coachAthlete:pupilo(8),coachPool:[pupilo(8)]});
  g.coachAthleteHistory=[{name:vida(0).name,season:2,completed:false}];
  ctx.doRetire();
  caso('la retirada habla de quien entrenas hoy', ()=>/banquillo con Rafa/.test(texto())&&!/Txus/.test(texto()));
  ctx.confirmLifeCoachTransition();
  t('y es quien sigue contigo', G().coachAthlete.name===pupilo(8).name, G().coachAthlete.name);
  // se fue y aún no has elegido: no vuelve
  partida({lifecyclePhase:'overlap',lifeAthlete:vida(0),coachAthlete:null,coachPool:[pupilo(8),pupilo(1),pupilo(2)],screen:'overlapHub'});
  ctx.goToCoachFromOverlap();
  t('si se marchó y no has elegido a otro, eliges: no vuelve solo', G().screen==='coachSelect'&&!G().coachAthlete, G().screen);
  // fundar
  const f=partida({lifecyclePhase:'coach',coachReputation:80,coachSeason:4,coachTrainerStyle:'motivador',coachActiveIdx:2,coachAthlete:pupilo(1),coachTrust:55,lifeAthlete:vida(0),screen:'clubOffer'});
  f.coachRoster=[hueco(vida(0),{coachTrust:90}),hueco(pupilo(2),{coachTrust:70}),hueco(pupilo(1),{coachTrust:55})];
  ctx.confirmClubOffer();
  caso('la fundación los nombra y cuenta seis', ()=>{const x=texto();return /Empiezas con 6 corredores/.test(x)&&/Jordi Camprubí/.test(x);});
  ctx.doClubCreate();const p=G().clubModeData.plantilla;
  t('al club entran los tres', p.length===6&&[vida(0),pupilo(2),pupilo(1)].every(a=>p.some(r=>r.name===a.name)), p.map(r=>r.name).join());
  t('capitán, uno: el de más confianza', p.filter(r=>r.role==='capitan').length===1&&p[0].name===vida(0).name&&p[0].role==='capitan');
}

console.log('\n── RC-109 · El estilo se pregunta y el primer año está completo ──');
{
  partida({lifecyclePhase:'overlap',lifeAthlete:vida(1),screen:'overlapHub'});ctx.goToCoachFromOverlap();
  t('la primera vez pregunta cómo entrenas', G().screen==='coachStyleSelect', G().screen);
  caso('«← Volver» lleva a tu temporada, no a una lista vacía', ()=>pulsa(/← Volver/)&&!G().screen.startsWith('coach'));
  ctx.goToCoachFromOverlap();estilo();
  t('elegido, a tu atleta', G().screen==='coachHome'&&G().coachTrainerStyle==='motivador');
  t('hay objetivo y patrocinadores', !!G().coachSeasonObjective&&(G().coachSponsorPool||[]).length>0);
  ctx.goToRunnerFromOverlap();ctx.goToCoachFromOverlap();
  t('no se vuelve a preguntar', G().screen==='coachHome');
  partida({lifecyclePhase:'overlap',lifeAthlete:vida(1)});ctx.doRetire();ctx.confirmLifeCoachTransition();
  caso('al retirarte se dice lo que te llevas y lo que dejas', ()=>/Lo que te llevas/.test(texto())&&/Lo que dejas/.test(texto()));
  pulsa(/Al banquillo/);
  t('y si no lo habías elegido, se pregunta', G().screen==='coachStyleSelect', G().screen);
}

console.log('\n── RC-56 · El tiempo pasa ──');
{
  partida({lifecyclePhase:'coach',year:13,coachTrainerStyle:'motivador',coachAthlete:vida(0),coachActiveIdx:0});G().runner.age=43;
  for(let i=0;i<4;i++){temporada();if(G().screen==='lifeAthleteOffer')ctx.rejectLifeAthlete();if(G().screen==='clubOffer')ctx.rejectClubOffer();}
  t('cuatro temporadas de entrenador, cuatro años', G().year===17&&G().runner.age===47, [G().year,G().runner.age].join());
  t('los mismos que tu atleta', G().coachAthlete.age===26, G().coachAthlete.age);
  // dos atletas: un año, no dos
  let g=partida({lifecyclePhase:'coach',year:13,coachReputation:45,coachTrainerStyle:'motivador',coachActiveIdx:0,coachAthlete:vida(0),coachYear:13});
  g.coachRoster=[hueco(vida(0),{coachYear:13,coachTrainerStyle:'motivador'}),hueco(pupilo(2),{coachYear:13,coachTrainerStyle:'motivador'})];
  const sigue=()=>{if(G().screen==='lifeAthleteOffer')ctx.rejectLifeAthlete();if(G().screen==='clubOffer')ctx.rejectClubOffer();};
  temporada();sigue();const uno=G().year;ctx.switchCoachSlot(1);temporada();sigue();
  t('con dos atletas, cerrar los dos es un solo año', uno===14&&G().year===14, [uno,G().year].join());
  // uno abandonado dos años: cumple igual
  const edad=()=>{ctx.saveCoachSlot();return G().coachRoster.map(s=>s.coachAthlete.age);};
  const [e0,e1]=edad();ctx.switchCoachSlot(0);for(let i=0;i<4;i++){temporada();sigue();}
  const [f0,f1]=edad();
  t('un atleta al que no atiendes también cumple años', f0-e0===4&&f1-e1===3, `${f0-e0} y ${f1-e1}`);
  // y si lo suyo estaba a medias, se pregunta
  G().coachRoster[1].coachSelectedRaces=[copia(T.RACES_DB[0])];const antes=[G().year,G().coachSeason].join();preguntas=0;respuesta=false;
  temporada();
  t('con otra temporada a medias pregunta, y decir que no deja todo como estaba', preguntas===1&&[G().year,G().coachSeason].join()===antes, preguntas+' preguntas');
  respuesta=true;
  // solapamiento: una temporada de atleta por año de corredor
  partida({lifecyclePhase:'overlap',year:12,lifeAthlete:vida(0),screen:'overlapHub'});ctx.goToCoachFromOverlap();estilo();temporada();
  t('en el solapamiento cerrar la del atleta no pasa tu año', G().year===12);
  caso('la siguiente espera a la tuya', ()=>/cuando cierres la de tus carreras/.test(texto())&&!/Planificar carreras/.test(texto()));
  ctx.doNextYear(0);ctx.goToCoachFromOverlap();
  caso('y al pasar de año se abre', ()=>G().year===13&&/Planificar carreras/.test(texto()));
  // nunca pisas el lado Entrenador
  partida({lifecyclePhase:'overlap',year:12,lifeAthlete:vida(0)});for(let i=0;i<3;i++)ctx.doNextYear(0);
  caso('tres años corriendo son tres años para tu atleta', ()=>{G().screen='overlapHub';return [/25 años/.test(texto()),G().lifeAthlete.age];});
  // club
  g=partida({lifecyclePhase:'coach',year:20,coachReputation:80,coachAthlete:pupilo(1),coachTrainerStyle:'motivador'});ctx.confirmClubOffer();ctx.doClubCreate();
  G().clubModeData.presupuesto=9000;ctx.doClubNextSeason(0,0,0);ctx.doClubNextSeason(0,0,0);
  t('en el club también', G().year===22&&G().runner.age===44, [G().year,G().runner.age].join());
}

console.log('\n── RC-36 · Lo que inviertes llega al club ──');
for(const [ahorros,pone] of [[100000,5000],[2000,1200],[0,0]]){
  partida({lifecyclePhase:'coach',coachReputation:80,coachAthlete:pupilo(1),coachTrainerStyle:'motivador',money:ahorros,screen:'clubOffer'});
  ctx.confirmClubOffer();ctx.doClubCreate();const d=G().clubModeData,base=T.CLUB_ARCHETYPES[d.archetype].presupuesto;
  t(`con €${ahorros}: pones €${pone} y el club empieza con eso más lo suyo`, G().money===ahorros-pone&&d.presupuesto===base+pone, `quedan ${G().money}, club ${d.presupuesto} (base ${base})`);
}

console.log('\n── RC-39 · La barra enseña tu dinero de ahora ──');
{
  const barra=()=>{html();return ['fb-money','fb-rank','fb-year'].map(i=>nodos[i]?.textContent);};
  partida({gameMode:'club',carreraVida:false,money:300});ctx.doClubCreate();G().clubModeData.presupuesto=50000;
  caso('Club: el presupuesto', ()=>[barra()[0]==='€50.000',barra().join()]);
  G().clubModeData.presupuesto=-120;caso('y en rojo si debe', ()=>barra()[0]==='−€120'&&/red/.test(nodos['fb-money'].className));
  partida({gameMode:'coach',carreraVida:false,money:300,coachAthlete:pupilo(1),coachEarnings:840,coachReputation:33,screen:'coachHome'});
  caso('Entrenador: lo ganado y la reputación', ()=>{const b=barra();return [b[0]==='€840'&&String(b[1])==='33',b.join()];});
  G().activeTab='finances';
  caso('y su pestaña Finanzas es la suya', ()=>{const x=texto();return /€840/.test(x)&&!/jornada/i.test(x)&&!/Gastos fijos/.test(x);});
  partida({lifecyclePhase:'coach',year:14,coachAthlete:pupilo(1),coachTrainerStyle:'motivador',money:9000,screen:'coachHome'});
  caso('en la Carrera de Vida sale el año de verdad', ()=>[/^14/.test(barra()[2]),barra().join()]);
  partida({money:4321});caso('de corredor, como siempre', ()=>barra()[0]==='€4.321');
}

console.log('\n── RC-59 · Los hijos de tus rivales ──');
{
  let hijos=[],max=0;
  for(let i=0;i<60;i++){const g=partida({lifecyclePhase:'coach',year:12,coachAthlete:pupilo(7),coachTrainerStyle:'motivador',nemesisLog:{'Kenta Morishima':{wins:4,gapSum:1,gapCount:1}}});
    for(let y=0;y<4;y++){const n=g.rivalChildren.length;T.checkRivalRetirements();max=Math.max(max,g.rivalChildren.length-n);g.year++;}hijos.push(...g.rivalChildren);}
  t('se retira uno por año como mucho', max===1, max);
  t('hay hijos e hijas', hijos.some(h=>h.chica===true)&&hijos.some(h=>h.chica===false));
  t('ninguno extranjero con nombre vasco', !hijos.some(h=>h.flag!=='🇪🇸'&&/^(Iker|Jon|Mikel|Ander|Unai|Gorka|Aitor)\b/.test(h.name)));
  t('«te ganó N veces» es lo que pasó', hijos.every(h=>h.parentWins===(h.parentName==='Kenta Morishima'?4:0)), hijos.map(h=>h.parentWins).slice(0,8).join());
  t('no se retira el rival de tu atleta', !hijos.some(h=>h.parentName===pupilo(7).rivalName));
  // RC-211 (v129): se va antes el mayor, y nadie de veintitantos
  {const L=[];for(let i=0;i<60;i++){const g=partida({lifecyclePhase:'coach',year:12,coachAthlete:pupilo(7),coachTrainerStyle:'motivador'});T.checkRivalRetirements();const n=Object.keys(g.rivalRetirements)[0];if(!n)continue;
    const edad=k=>12-(g.rivalFichas?.[k]?.nace??12),max=Math.max(...T.RIVALS_POOL.filter(r=>r.tier<=2&&r.name!==pupilo(7).rivalName).map(r=>edad(r.name)));L.push([edad(n),max,g.seasonDiary.some(d=>d.text.includes('a los '+edad(n)+' años'))]);}
  t('se retira el mayor, y el diario dice su edad', L.length>10&&L.every(([a,m,d])=>a===m&&a>=38&&d), JSON.stringify(L.slice(0,4)));}
  t('tardan en debutar', hijos.every(h=>h.debut>=14));
  const g=partida({lifecyclePhase:'coach',year:20,coachAthlete:pupilo(1),coachTrainerStyle:'motivador',screen:'coachPreRace'});
  g.rivalChildren=[{name:'Aiko Morishima',flag:'🇯🇵',chica:true,parentName:'Kenta Morishima',parentWins:0,debut:20}];g.coachSelectedRaces=[copia(T.RACES_DB[0])];
  caso('la precarrera la presenta bien', ()=>/Aiko Morishima corre hoy Hija de Kenta Morishima, de tus años de corredor\. Ahora corre ella/.test(texto()));
  t('y está en el pelotón', T.coachBuildRaceData(g.coachSelectedRaces[0]).rivals.some(r=>r.name==='Aiko Morishima'));
  g.year=19;caso('antes de debutar, no corre', ()=>!/corre hoy/.test(texto()));
}

console.log('\n── RC-74 · Clásico se acaba a los 60 ──');
{
  const g=partida({year:26});g.runner.age=59;
  caso('a los 59 hay otra temporada', ()=>/Temporada 27/.test(texto()));
  ctx.doNextYear(0);const h=G();h.screen='seasonBalance';
  caso('la de los 60 es la última, y lo dice', ()=>h.runner.age===60&&/última temporada/.test(texto())&&!/Temporada 28/.test(texto()));
  pulsa(/Colgar el dorsal/);
  caso('se puede terminar ahí, con el diario', ()=>pulsa(/Dejarlo del todo/)&&G().screen==='retirement'&&/Diario/.test(texto()));
  recarga();
  caso('recargar no te devuelve a correr', ()=>[G().screen==='retirement',G().screen]);
  caso('y aún se puede seguir como entrenador', ()=>pulsa(/← Volver/)&&pulsa(/Buscar a quién entrenar/)&&G().screen==='lifeAthleteOffer');
}

console.log('\n── RC-188 · El botón Corredor/Entrenador en el móvil ──');
{
  const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  t('en pantallas estrechas va dentro de la columna', /@media \(max-width:860px\)\{\s*#mode-switch-tab\{position:static/.test(index));
  t('y está dentro de #app, debajo de la barra', index.indexOf('id="mode-switch-tab"')>index.indexOf('id="fin-bar"')&&index.indexOf('id="mode-switch-tab"')<index.indexOf('id="main"'));
  t('es un botón', /<button type="button" class="msw-btn/.test(sources()['render-core.js']));
}
t.done('LA CARRERA DE VIDA LLEGA AL FINAL');
