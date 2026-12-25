// Que no se pierda la partida (v114). Una comprobación por cada RC de la tanda 1 de la revisión de la
// v113. Van con el almacenamiento de verdad (en memoria), los botones que pinta cada pantalla y azar
// con semilla: así un rojo sale siempre o no sale.
//   node tests/partida.js                 el juego del repo
//   TG_JS=<carpeta> node tests/partida.js otra copia de js/ (para ver que lo viejo falla)
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','SAVE_KEY','SAVE_VERSION','GAME_BUILD','CLUB_OBJECTIVES','CLUB_EVENTS','CLUB_RUNNER_POOL','CLUB_RACES','RACES_DB',
  'COACH_ATHLETE_POOL','PR_CASOS','CN_REV','ULTRA_RACES','UT_BACKYARD','ACHIEVEMENTS']);
const t=scorer();semilla(ctx,114);ctx.scrollTo=()=>{};
const mem={};
T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),limpia=()=>{for(const k in mem)delete mem[k];};
const setG=o=>{const g=T.freshState();Object.assign(g,o);T.setG(g);return g;};
const G=()=>T.getG();
const html=()=>pinta(()=>ctx.render());
const disco=i=>mem[T.SAVE_KEY+i]?JSON.parse(mem[T.SAVE_KEY+i]).state:{runner:{},raceResults:[],by:{}};
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));
let preguntas=0,respuesta=true;ctx.confirm=()=>{preguntas++;return respuesta;};
// Pulsa el botón cuyo texto encaja, como lo haría el navegador
const pulsa=re=>{const h=html(),b=[...h.matchAll(/<(button|div)\b[^>]*onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].find(m=>re.test(m[3].replace(/<[^>]*>/g,'')));
  if(!b)return false;ctx.eval?ctx.eval(b[2]):require('vm').runInContext(b[2],ctx);return true;};
const corredor=(o={})=>{const g=setG({_saveSlot:0,gameMode:'medio',carreraVida:true,lifecyclePhase:'runner',money:4000,year:6,screen:'seasonStart',...o});g.runner.name='Ane';return g;};
const atleta=i=>{const a=T.COACH_ATHLETE_POOL[i];return {...a,currentStats:{...a.baseStats}};};

console.log('\n── RC-101 · Mirar los logros ──');
{
  limpia();corredor({activeTab:'runner'});ctx.autoSave();
  t('la pestaña Corredor tiene «Ver todos»', pulsa(/Ver todos/)&&G().screen==='achievements');
  t('y «Volver» te devuelve donde estabas', pulsa(/← Volver/)&&G().screen==='seasonStart'&&G().activeTab==='runner'&&G().money===4000, G().screen);
  setG({screen:'canicrossHub'});
  const fuente=require('./_bundle').sources();
  t('ningún botón abre los logros sin apuntar de dónde viene', Object.entries(fuente).filter(([k])=>!/^dev/.test(k)).map(([,s])=>s).join('').split("G.screen='achievements'").length-1===1);
}

console.log('\n── RC-49 · «Unirse a un club» ──');
{
  limpia();const g=corredor({activeTab:'runner',screen:'segment',selectedRaces:[{...T.RACES_DB[0]}]});g.runner.name='Ane';
  t('corriendo no se ofrece', !/Unirse a un club|Cambiar →/.test(html()));
  ctx.abrirClub?.();t('ni abriéndolo a mano se pierde la carrera', G().screen==='segment');
  for(const s of ['betweenRace','seasonBalance','betweenManage','seasonStart']){
    corredor({activeTab:'runner',screen:s,selectedRaces:[{...T.RACES_DB[0]}]});
    const abre=pulsa(/Unirse a un club/),dentro=G().screen==='clubSetup'&&G().activeTab==='game',sale=pulsa(/← Volver/);
    t(`desde ${s}: se ve la pantalla y se vuelve ahí`, abre&&dentro&&sale&&G().screen===s&&G().activeTab==='runner', G().screen);
  }
}

console.log('\n── RC-107 · «Volver» al elegir atleta ──');
{
  limpia();let g=corredor({money:102970,lifecyclePhase:'coach',coachReputation:45,screen:'coachHub',coachAthlete:atleta(0),coachActiveIdx:0,coachTrainerStyle:'x'});
  ctx.saveCoachSlot();ctx.autoSave();ctx.addCoachSlot(1);
  t('«Añadir atleta» presenta candidatos', g.screen==='coachSelect'&&g.coachAthlete===null);
  t('«Volver» va a la agencia, con el atleta que llevabas', pulsa(/← Volver/)&&G().screen==='coachHub'&&G().coachAthlete?.name===T.COACH_ATHLETE_POOL[0].name&&G().money===102970, G().screen);
  // Y si alguien llegara a la portada con la partida viva, empezar otra no la pisa
  G().screen='modeSelect';G().gameMode='medio';const antes=mem.save_slot_0;
  ctx.confirmMode();ctx.doStart();
  t('empezar otra desde la portada no toca la ranura de la primera', mem.save_slot_0===antes&&disco(0).money===102970);
  t('la nueva va a otra ranura y empieza de cero', G()._saveSlot===1&&disco(1).money===300&&!disco(1).coachAthlete);
}

console.log('\n── RC-43 · La Protectora no pisa Canicross ──');
{
  limpia();let g=setG({_saveSlot:0,gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:380,cnSeason:2,screen:'canicrossHub'});g.runner.name='Ane';g.runner.age=26;
  const d=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));d.age=9;ctx.cnRetireDogAs(d,false);
  g.screen='canicrossCreateDog';ctx.autoSave();
  t('en crear perro, «Volver al menú» cierra la partida', pulsa(/Volver al menú/)&&!G().runner.name&&G()._saveSlot==null);
  G().screen='modeSelect';G().gameMode='protectora';ctx.confirmMode();
  t('La Protectora se abre en otra ranura', G().screen==='proteHub'&&G()._saveSlot===1);
  t('tu partida de Canicross sigue igual', disco(0).cnMoney===380&&disco(0).cnSeason===2&&disco(0).runner.age===26&&!disco(0).prote);
}

console.log('\n── RC-147 · Jugar sin ranura ──');
{
  limpia();setG({});ctx.closeSaveScreen();
  t('«Volver» en la primera pantalla lleva a elegir modo', G().screen==='modeSelect');
  G().gameMode='medio';ctx.confirmMode();G().runner.name='Ane';ctx.doStart();
  t('la partida coge la primera ranura y se guarda', G()._saveSlot===0&&disco(0)?.runner.name==='Ane');
  limpia();for(let i=0;i<5;i++)mem[T.SAVE_KEY+i]='{"v":"x"}';
  setG({screen:'modeSelect',gameMode:'medio'});respuesta=false;preguntas=0;ctx.confirmMode();
  t('con las cinco ocupadas, pregunta; y si no quieres, a las ranuras', preguntas===1&&G().screen==='saveScreen'&&G()._saveSlot==null);
  respuesta=true;setG({screen:'modeSelect',gameMode:'backyard'});ctx.confirmMode();
  t('el Backyard suelto no gasta ranura', G()._saveSlot==null);
}

console.log('\n── RC-78 · Abandonar ──');
{
  const lista=()=>{limpia();const g=corredor({year:1,selectedRaces:[{...T.RACES_DB[0]},{...T.RACES_DB[1]}],currentRaceIdx:0,preRaceNutrition:'nada',startStrategy:'equilibrado',warmedUp:true});ctx.initRace();g.screen='segment';g.seg=1;return g;};
  let g=lista();ctx.doAbandonConfirmed();
  t('abandonar es una pantalla, no un cartel', g.screen==='raceResult'&&/No terminó/.test(html())&&!/undefined|NaN/.test(html()));
  ctx.switchTab?.('calendar');ctx.switchTab?.('game');
  t('tocar una pestaña y volver no te devuelve a la carrera', G().screen==='raceResult'&&/No terminó/.test(html()));
  t('queda guardado', disco(0).screen==='raceResult'&&disco(0).raceResults.length===1&&disco(0).raceResults[0].dnf===true);
  t('«Continuar» pasa a la siguiente, una sola vez', pulsa(/Continuar/)&&G().currentRaceIdx===1&&G().raceResults.length===1);
  g=lista();g.screen='aid';g.runner.hydration=20;let h=pinta(()=>ctx.doAbandon());
  const seguir=/onclick="([^"]*)">Seguir corriendo/.exec(h);require('vm').runInContext(seguir[1],ctx);
  t('si te arrepientes en el avituallamiento, sigues en él', G().screen==='aid');
  // Abandono forzado: una lesión con la que no se puede seguir
  g=lista();g.raceModifiers={mental:0,velocidad:4,subida:3};
  const real=ctx.checkSegInjury;ctx.checkSegInjury=()=>({midRaceInjury:'fractura',descentFall:false});ctx.doPace('steady');ctx.checkSegInjury=real;
  t('el abandono forzado se guarda y suelta el calentamiento', G().screen==='raceResult'&&disco(0)?.screen==='raceResult'&&disco(0).injuryType==='fractura'&&G().raceModifiers.velocidad===0, G().screen);
}

console.log('\n── RC-40, 41, 42 y 66 · Club ──');
{
  const club=(o={})=>{limpia();const g=setG({gameMode:'club',_saveSlot:0,screen:'clubHub'});g.clubModeData=ctx.initClubModeData('Club','montanero','montanero','equilibrado');Object.assign(g.clubModeData,o);return g;};
  const recarga=()=>{ctx.autoSave();ctx.loadSlot(0);return G().clubModeData;};
  const casos=T.CLUB_OBJECTIVES.map(o=>{
    const r=[];for(const re of [false,true]){semilla(ctx,7);const g=club({presupuesto:5000,socios:90,reputacion:40});g.clubModeData.seasonObjective=o;
      if(re)recarga();const d=G().clubModeData;d.plantilla.forEach(x=>Object.keys(x.stats).forEach(k=>x.stats[k]=95));T.CLUB_RACES.forEach(c=>d.calAssignments[c.id]=d.plantilla.map(x=>x.id));semilla(ctx,8);try{ctx.doClubSimulateSeason();ctx.doClubHastaElFinal?.();}catch(e){r.push(e.message);continue;}r.push(d.seasonObjectiveMet);}
    return {id:o.id,r};});
  t('cada objetivo da lo mismo recargando que sin recargar', casos.every(c=>c.r[0]===c.r[1]), JSON.stringify(casos.filter(c=>c.r[0]!==c.r[1])));
  t('y se cumplen los que dependen de correr', ['ganar_circuito','tres_podios'].every(id=>casos.find(c=>c.id===id).r[1]===true), JSON.stringify(casos));
  semilla(ctx,3);let g=club({presupuesto:9000});const d=()=>G().clubModeData;d().plantilla.forEach(r=>{r.role='promesa';r.age=30;Object.keys(r.stats).forEach(k=>r.stats[k]=80);});
  const n0=d().plantilla.length;for(let i=0;i<4;i++){d().pendingEvent=null;ctx.doClubNextSeason(0,0,0);d().pendingEvent=null;}
  t('un «Promesa» de la plantilla no se clona', d().plantilla.length===n0&&new Set(d().plantilla.map(r=>r.id)).size===n0, n0+' → '+d().plantilla.length);
  g=club();const c=T.CLUB_RUNNER_POOL.find(r=>!d().plantilla.some(p=>p.id===r.id));d().cantera=[{...c,stats:Object.fromEntries(Object.keys(c.stats).map(k=>[k,75])),age:23,role:'promesa',currentSalary:60}];
  const n1=d().plantilla.length;ctx.doClubNextSeason(0,0,0);
  t('quien está en la cantera sí sube, y sale de ella', d().plantilla.length===n1+1&&d().cantera.length===0);
  const conDinero=T.CLUB_EVENTS.flatMap(e=>e.options.map((o,i)=>({e,o,i}))).filter(x=>x.o.cost||x.o.income);
  t('ningún evento borra la deuda', conDinero.every(({e,o,i})=>{g=club({presupuesto:-6000,pendingEvent:{...e}});ctx.doClubEvent(i);return d().presupuesto===(o.cost?-6000:-6000+o.income);}));
  t('todo evento tiene una salida sin dinero', T.CLUB_EVENTS.every(e=>e.options.some(o=>!o.cost)));
  g=club({presupuesto:-1,pendingEvent:{...T.CLUB_EVENTS.find(e=>e.options.some(o=>o.cost))}});g.screen='clubEvent';
  t('lo que no puedes pagar sale con candado y su motivo', /pz-bloqueado/.test(html())&&/Sin fondos/.test(html()));
  g=club({presupuesto:-1});g.screen='clubMonthly';const h=html();
  t('con €1 de deuda solo se bloquea lo que cuesta dinero (y Formación, sin cantera)', h.split('pz-bloqueado').length-1===3, (h.split('pz-bloqueado').length-1)+' bloqueadas');
  g._monthlySelections={training:'conservador',focus:'marketing',budget:'ahorrar'};ctx.doClubApplyMonthlyFull();
  t('y la decisión gratis se aplica', d().monthlyDecisionDone===true&&d().presupuesto===299, d().presupuesto);
}

console.log('\n── RC-91 · Canicross sin dinero ──');
{
  limpia();const g=setG({_saveSlot:0,gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:-130,cnSeason:3,screen:'canicrossCalendarSetup'});g.runner.name='Ane';
  const d=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));d.bond=60;
  t('se puede empezar la temporada sin carreras', pulsa(/Empezar la temporada/)&&G().screen==='canicrossHub');
  t('y el hub se pinta', html().length>800&&!/undefined|NaN/.test(html()));
}

console.log('\n── RC-118 · Una partida preparada no ejecuta nada ──');
{
  const veneno=['x&#39;);PWN();//','x&apos;);PWN();//','x\\','x&lpar;'];
  t('se limpia lo que cierra un texto dentro de un botón', veneno.every(v=>!/&[#\w]|\\/.test(ctx.cleanSavedText(v))));
  t('un nombre con « & » no cambia', ctx.cleanSavedText('Elena & Nala')==='Elena & Nala');
  limpia();let g=setG({gameMode:'coach',_saveSlot:0,screen:'coachSelect'});g.runner.name='Ane';g.coachPool=[{...atleta(0),id:veneno[0]}];g.currentQuarter='1,PWN()';g.raceResults=[{pos:1,prize:'PWN()'}];
  const s=ctx.sanitizeState(ctx.serializableState());
  t('los números que van sueltos en un botón son números', s.currentQuarter===1&&s.raceResults[0].prize===0);
  // Como el navegador: primero deshace las entidades del atributo y luego lo ejecuta
  Object.assign(G(),s);let pwn=0;ctx.PWN=()=>{pwn++;};
  const click=[...html().matchAll(/onclick="([^"]*)"/g)].map(m=>m[1].replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&'));
  click.forEach(c=>{try{require('vm').runInContext(c,ctx);}catch(e){}});
  t('elegir atleta no ejecuta lo que traiga el id', click.length>0&&pwn===0, pwn+' ejecuciones');
  g=setG({prote:{perros:[],puerta:[],sig:1,anio:1,mes:4,ultimos:[]}});const p=ctx.prCrearPerro(T.PR_CASOS[0]);
  const pr={v:1,perros:[{...p,id:'PWN()'},{...p,id:7}]};
  t('en La Protectora, un perro sin número de id se descarta', ctx.prValida(JSON.parse(JSON.stringify(pr))).perros.map(x=>x.id).join()==='7');
}

console.log('\n── RC-145, 180, 181 y 183 · Cargar e importar ──');
{
  limpia();let g=corredor({_saveSlot:0,year:60});g.runner.name='Salomon Ruiz';g.runner.age=84;ctx.autoSave();ctx.loadSlot(0);
  t('nadie te cambia el nombre', G().runner.name==='Salomon Ruiz', G().runner.name);
  t('el año 60 y los 84 años siguen ahí', G().year===60&&G().runner.age===84, G().year+' · '+G().runner.age);
  t('una partida de antes de la v107 sí traduce los nombres viejos', ctx.migrateState({...T.freshState(),_build:100,clubCompanion:'Suunto'}).clubCompanion==='Brújula');
  const txt=T.SAVE_VERSION+'::'+Buffer.from(JSON.stringify({...ctx.serializableState(),_build:T.GAME_BUILD})).toString('base64');
  const set=T.LS.set;T.LS.set=()=>false;
  t('sin sitio, importar lo dice y no culpa al texto', ctx.importFromText(txt,1)===false&&ctx.importFromText.lastError==='No cabe');T.LS.set=set;
  t('y con sitio, entra', ctx.importFromText(txt,1)===true&&disco(1).year===60);
  const f=require('./_bundle').sources();
  t('ningún aviso escribe «&amp;»', Object.entries(f).filter(([k])=>!/^dev/.test(k)).every(([,s])=>!/showToast\([^;]*\besc\(/.test(s)));
}

console.log('\n── RC-148 · Dos pestañas ──');
{
  limpia();corredor({year:5});ctx.autoSave();
  const t0=JSON.parse(mem.save_slot_0);mem.save_slot_0=JSON.stringify({...t0,ts:t0.ts+5000,state:{...t0.state,year:8}});   // la otra pestaña
  avisos.length=0;ctx.autoSave();
  t('la que va por detrás no pisa a la otra', disco(0).year===8);
  t('lo dice, y el icono se queda en rojo', G()._saveFailed===true&&avisos.some(a=>/otra pestaña/.test(a)));
  ctx.loadSlot(0);G().money=1234;ctx.autoSave();
  t('al recargar sigue con la última y vuelve a guardar', G().year===8&&disco(0).money===1234&&!G()._saveFailed);
}

console.log('\n── RC-172 · Los logros viajan con la partida ──');
{
  limpia();const ids=T.ACHIEVEMENTS.slice(0,3).map(a=>a.id);const g=corredor();g.unlockedAchievements=[...ids];g.achievementMeta={[ids[0]]:{difficulty:'dificil',year:3}};
  ctx.autoSave();delete mem.globalAchs;ctx.loadSlot(0);
  const ga=JSON.parse(mem.globalAchs||'{}');
  t('al cargar en otro navegador aparecen', ids.every(i=>ga[i])&&ga[ids[0]].year===3, Object.keys(ga).length+' de 3');
}

console.log('\n── RC-184 · Recargar no cambia nada ──');
{
  limpia();const g=corredor({gameMode:'expres',carreraVida:false,screen:'expresSponsors'});html();const pool=JSON.stringify(g._expressSponsorPool.map(s=>s.id));
  ctx.autoSave();semilla(ctx,999);ctx.loadSlot(0);html();
  t('en Exprés salen los mismos patrocinadores', JSON.stringify(G()._expressSponsorPool.map(s=>s.id))===pool);
}

console.log('\n── RC-156 · Backyard dentro de Ultratrail ──');
{
  const en=()=>{limpia();semilla(ctx,5);const g=setG({_saveSlot:0});ctx.utNueva({nombre:'Ane',perfil:'rodador',edad:30});ctx.utAceptarBackyard();g.ut.semana=T.UT_BACKYARD.semana;ctx.utEmpezarBackyard();g.screen='byBell';ctx.autoSave();return g;};
  let g=en();ctx.byBotonNoSalgo();
  t('no salir queda guardado con su final', disco(0).screen==='byEnd'&&!!disco(0).by.result);
  g=en();g.by.piernas=1;g.by.energia=1;g.by.lucidez=1;g.by.pies=4;for(let i=0;i<6&&!g.by.result;i++)ctx.byBotonSalir(),g.by.result||ctx.byEntrarCorral();
  t('perder la vuelta, también', !!g.by.result&&disco(0).screen==='byEnd'&&!!disco(0).by.result);
  g=en();ctx.byBotonSalir();if(!g.by.result){ctx.byEntrarCorral();g.screen='byCorral';ctx.byALaLinea();
    t('en la línea se guarda la línea, no el corral', disco(0).screen==='byBell'&&disco(0).by.phase===g.by.phase, disco(0).screen);}
}

console.log('\n── RC-160 · Una carrera montada por ti ──');
{
  limpia();const mia={...JSON.parse(JSON.stringify(T.ULTRA_RACES[0])),id:'propia_abc',name:'La mía',propia:true,aparicion:'anual',major:false};
  mem.ut_propias=JSON.stringify([mia]);let g=setG({_saveSlot:0});semilla(ctx,2);ctx.utNueva({nombre:'Ane',perfil:'rodador',edad:30});g.screen='utHub';
  t('sale en el calendario y viaja dentro de la partida', g.ut.calendario.some(c=>c.id==='propia_abc')&&g.ut.propias?.some(r=>r.id==='propia_abc'));
  g.ut.calendario.find(c=>c.id==='propia_abc').cancelada=false;g.ut.dinero=5000;ctx.utInscribirse('propia_abc');ctx.autoSave();
  delete mem.ut_propias;ctx.loadSlot(0);
  const abre=s=>{G().screen=s;try{return html().length>300;}catch(e){return e.message;}};
  t('en otro móvil, sin la clave suelta, todo se abre', ['utHub','utObjetivos','utFinanzas'].every(s=>abre(s)===true), ['utHub','utObjetivos','utFinanzas'].map(abre).join(' · '));
  const roto=JSON.parse(mem.save_slot_0);delete roto.state.ut.propias;roto.ts++;mem.save_slot_0=JSON.stringify(roto);ctx.loadSlot(0);
  t('y si la carrera ya no está en ningún sitio, la partida se abre sin ella', ['utHub','utObjetivos','utFinanzas'].every(s=>abre(s)===true)&&!G().ut.calendario.some(c=>c.id==='propia_abc'));
}

t.done('LA PARTIDA NO SE PIERDE');
