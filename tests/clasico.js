// Clásico y Exprés: el dinero y el calendario (v119). Una comprobación por cada RC de la primera parte de la
// tanda 2 de la revisión de la v113, pulsando los botones que pinta cada pantalla.
//   node tests/clasico.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/clasico.js   otra copia (para ver que lo viejo falla)
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','WORK_OPTIONS','FIXED_COSTS','STAFF_COSTS','CLUBS','SPONSORS_DB','CIRCUITS_DB','MONTHLY_EVENTS_POOL',
  'BETWEEN_EVENTS','SPEC_RACES','PRE_RACE_NUTRITION','TUTORIAL_CARDS','EXCLUSIVE_CLUB_RACE','SEASON_OBJECTIVES','TRAINING_BLOCKS']);
const t=scorer();semilla(ctx,119);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),limpio=h=>h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),texto=()=>limpio(html());
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;
// Pulsa lo primero que encaje y no esté bloqueado, como lo haría el navegador
const pulsa=re=>{const b=[...html().matchAll(/<(button|div|label)\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].find(m=>re.test(limpio(m[4]))&&!/\bdisabled\b/.test(m[2]));
  if(!b)return false;require('vm').runInContext(b[3],ctx);return true;};
// Lo que revienta con el código viejo cuenta como fallo, no para la prueba
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const carrera=id=>copia([...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()].find(r=>r.id===id));
const club=id=>T.CLUBS.find(c=>c.id===id);
const corredor=({runner,...o}={},stats=60)=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,ranking:400,screen:'seasonStart',yearStartMoney:3000},o);
  g.runner.name='Ane';Object.assign(g.runner,runner);Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=stats);T.setG(g);avisos.length=0;return g;};
const res=(id,pos,prize=0)=>({id,name:carrera(id).name,pos,prize,time:9000,dnf:false,all:[]});
// En mitad del año: corridas las `n` primeras, y todavía en «Entre carreras» tras la última
const aMitad=(ids,n,o={},stats)=>corredor({selectedRaces:ids.map(carrera),raceResults:ids.slice(0,n).map(i=>res(i,3)),currentRaceIdx:n-1,screen:'betweenManage',seasonPhase:1,...o},stats);
const cerrado=(o={})=>corredor({seasonPhase:2,screen:'seasonBalance',...o});
const cierra=()=>{ctx.doNextYear(ctx.seasonYearNet());return G();};
// Lo que el balance dice que te va a quedar
const promete=()=>{const m=texto().match(/Ahorros tras el cierre:\s*€([\d.]+)(?:\s*· deuda\s*−€([\d.]+))?/);return m?[+m[1].replace(/\./g,''),+(m[2]||'0').replace(/\./g,'')]:[NaN,NaN];};

console.log('\n── RC-04, 05, 99 · Cada euro, una vez y cuando toca ──');
{
  caso('RC-04 · el premio se cobra en la meta y no otra vez al cerrar', ()=>{cerrado({raceResults:[res('pinar',1,200)]});const c0=ctx.seasonYearNet();cerrado({});return [c0===ctx.seasonYearNet(),c0-ctx.seasonYearNet()];});
  caso('RC-04 · pero sí cuenta en el resultado del año', ()=>{cerrado({raceResults:[res('pinar',1,200)]});const x=texto();return [/Premios de carrera \(ya cobrados\) \+€200/.test(x),x.slice(0,900)];});
  caso('RC-05 · el sueldo es la suma de los cuatro trimestres', ()=>{const v=[1,2,3,4].map(q=>{cerrado({workByQuarter:{1:100,2:100,3:80,4:80},currentQuarter:q});return ctx.seasonYearNet();});
    return [v.every(x=>x===3*(190+190+150+150)-T.FIXED_COSTS.total*12),v.join()];});
  caso('RC-05 · el cambio brusco de jornada cuesta lo que avisa', ()=>{cerrado({workByQuarter:{1:100,2:100,3:60,4:60}});const x=ctx.seasonYearNet();return [x===3*(190+190+110+110)-190-T.FIXED_COSTS.total*12&&/Cambios bruscos de jornada −€190/.test(texto()),x];});
  caso('RC-05 · y quita el entreno que avisa, solo ese trimestre', ()=>{corredor({workByQuarter:{1:100,2:60,3:60,4:60}});const e=[2,3].map(q=>ctx.effForWork(q));return [Math.abs(e[0]/e[1]-0.65)<1e-9,e.join()];});
  caso('A-37 · volver a dejarlo igual quita la penalización', ()=>{corredor();ctx.setWorkQ(2,40);ctx.setWorkQ(2,40);const a=!!ctx.cambioJornada(2);ctx.setWorkQ(2,100);return a&&!ctx.cambioJornada(2)&&!ctx.cambioJornada(3);});
  caso('RC-99 · dejar el club el último día no devuelve el año', ()=>{cerrado({club:club('elite')});const a=ctx.seasonYearNet();ctx.selectClub('none');return [ctx.seasonYearNet()===a,ctx.seasonYearNet()-a];});
  caso('RC-99 · apuntarse en octubre no cuesta doce meses', ()=>{aMitad(['pinar','octubre'],2);const a=ctx.seasonYearNet();ctx.selectClub('montana');return [a-ctx.seasonYearNet()===3*60,a-ctx.seasonYearNet()];});
  caso('RC-99 · con el año cerrado, el club nuevo empieza a contar al siguiente', ()=>{cerrado({});const a=ctx.seasonYearNet();ctx.selectClub('montana');const b=ctx.seasonYearNet();cierra();return [a===b&&ctx.clubAnual()===720,[a,b,ctx.clubAnual()].join()];});
  caso('RC-99 · antes de empezar, cambiar de club es gratis', ()=>{corredor({club:club('elite')});ctx.selectClub('none');return ctx.clubAnual()===0;});
  caso('RC-106 · la marca lanzada en el balance no paga ese año', ()=>{cerrado({money:4000});const a=ctx.seasonYearNet();ctx.doLaunchBrand();return [ctx.seasonYearNet()===a&&G().money===1500,ctx.seasonYearNet()-a];});
  caso('RC-106 · y lanzada en abril paga desde julio', ()=>{aMitad(['pinar','abril','octubre'],2,{money:4000,year:3});const a=ctx.seasonYearNet();ctx.doLaunchBrand();return [ctx.seasonYearNet()-a===540,ctx.seasonYearNet()-a];});
}

console.log('\n── RC-84 · Las cifras que se enseñan son las que se cobran ──');
{
  for(const [modo,m] of [['facil',1.2],['dificil',.85],['hardcore',.7]]){
    caso(`jornada en ${modo}`, ()=>{corredor({gameMode:modo,screen:'workSetup'});const x=texto(),s=Math.round(190*m);return [x.includes(`€${s}/mes`)&&!x.includes('€190/mes'),x.slice(400,900)];});
    caso(`premio de carrera en ${modo}`, ()=>{corredor({gameMode:modo,screen:'calendar',openQuarters:{cal:[1],mid:[],tab:[]}});const p=Math.round(200*ctx.modeCfg().sponsorMult);const x=texto();return [new RegExp(`Copa Regional de Trail.*?€${p} €70 inscr`).test(x),x.slice(500,1200)];});
  }
  caso('patrocinadores, con tu dificultad y tus seguidores', ()=>{corredor({gameMode:'hardcore',followers:3000,screen:'sponsors'});const s=T.SPONSORS_DB[0],v=Math.round(s.salary*.7*1.15);const x=texto();return [new RegExp('€'+v+' /año €'+Math.round(v/12)+' al mes '+s.name).test(x),v+' '+x.slice(300,600)];});
  caso('el ascenso no se paga si no trabajas', ()=>{corredor({workBonus:60,workByQuarter:{1:0,2:0,3:0,4:0}});return [ctx.monthlyWorkIncome()===0,ctx.monthlyWorkIncome()];});
  caso('el neto de cada jornada cuenta marca, club y staff', ()=>{corredor({screen:'workSetup',ownBrand:{launched:1,hasEmployee:false},club:club('montana'),spending:{fisio:true}});const n=190+90-95-60-60;return [texto().includes(`+€${n}/mes`),n];});
  caso('RC-106 · con €600 al mes de tu marca puedes dejar el trabajo', ()=>{corredor({screen:'workSetup',ownBrand:{launched:1,hasEmployee:true}});return pulsa(/Profesional/)&&G().workByQuarter[1]===0;});
  caso('RC-106 · y sin ingresos, no; te dice cuánto falta', ()=>{corredor({screen:'workSetup'});return [!pulsa(/Profesional/)&&/te faltan €95\/mes/.test(texto()),'']; });
}

console.log('\n── RC-98 · Con €0 no se compra nada, y lo que se debe se debe ──');
{
  const multa={id:'x',name:'Marca',amount:100,year:2};
  caso('pagar una multa sin dinero no la borra', ()=>{corredor({money:0,sponsorPenalties:[{...multa}]});ctx.payPenalty('x');return G().sponsorPenalties.length===1&&G().debt===0;});
  caso('negociarla sin dinero la deja en deuda', ()=>{corredor({money:0,sponsorPenalties:[{...multa}]});ctx.negotiatePenalty('x');return [G().sponsorPenalties.length===0&&[40,100].includes(G().debt),G().debt];});
  caso('«Tu mes» junta marcas, sueldo y gastos, y cuenta lo que estás eligiendo (RC-198, v133)', ()=>{const s=i=>T.SPONSORS_DB.find(x=>x.id===i),uno=T.SPONSORS_DB.find(x=>x.cat==='ropa'&&x.tier===4),dos=T.SPONSORS_DB.find(x=>x.cat==='zapatillas'&&x.tier===4);
    corredor({screen:'sponsors',year:6,ranking:5,sponsors:{ropa:{...uno,duration:2}}});const a=ctx.mesDeMarcas(),x=texto();ctx.selectSponsor('zapatillas',dos.id);const b=ctx.mesDeMarcas(),y=texto();
    return [a.marcas===Math.round(ctx.sponsorAnnual()/12)&&a.sueldo===190&&a.gastos===95&&/Las marcas [+]€\d+ Tu sueldo [+]€190 Tus gastos −€95/.test(x)&&b.marcas>a.marcas&&b.nuevas===1&&/con las que vas a firmar/.test(y),JSON.stringify([a,b])+x.slice(300,500)];});
  caso('y dice cuándo se puede vivir de ellas', ()=>{const L=Object.fromEntries(['zapatillas','ropa','nutricion','tecnologia'].map(k=>[k,{...T.SPONSORS_DB.filter(x=>x.cat===k).sort((p,q)=>q.salary-p.salary)[0],duration:2}]));
    corredor({screen:'sponsors',year:8,sponsors:L});const x=texto();corredor({screen:'sponsors',sponsors:{ropa:L.ropa}});const y=texto();return [/podrías vivir sin trabajar/.test(x)&&/pagan un \d+ % de tus gastos/.test(y),x.slice(300,520)];});
  caso('romper un contrato sin dinero no se puede', ()=>{corredor({money:0,sponsors:{ropa:{...T.SPONSORS_DB[0],duration:2}}});ctx.confirmBreakSponsor('ropa');return !!G().sponsors.ropa;});
  caso('la cena y los geles se quedan en la tienda', ()=>{const g=corredor({money:0,screen:'preRacePrep',selectedRaces:[carrera('pinar')],gelsCarried:3,preRaceNutrition:'pasta'});const x=html();ctx.initRace();return [/No te llega/.test(x)&&g.gelsCarried===0&&g.preRaceNutrition==='nada'&&g.money===0,g.preRaceNutrition+' '+g.gelsCarried];});
  caso('con €7 llega para la cena y un gel, no para cinco', ()=>{const g=corredor({money:7,selectedRaces:[carrera('pinar')],gelsCarried:5,preRaceNutrition:'pasta'});ctx.initRace();return [g.gelsCarried===1&&g.money===0,g.gelsCarried+' '+g.money];});
  caso('los eventos del mes de pago salen bloqueados', ()=>{cerrado({money:0,monthlyEvents:[copia(T.MONTHLY_EVENTS_POOL.find(e=>e.id==='training_camp'))]});const s=G().runner.stats.subida;const b=pulsa(/Apuntarse/);ctx.resolveMonthlyEvent(0,0);return !b&&G().runner.stats.subida===s&&!G().monthlyEvents[0].resolved;});
}

console.log('\n── RC-20, 21, 85 · Lo que se promete llega ──');
{
  const evento=id=>copia(T.BETWEEN_EVENTS.find(e=>e.id===id));
  caso('RC-20 · los €150 del entrenamiento especial se notan en la salida', ()=>{const g=aMitad(['pinar','abril'],1,{currentRaceIdx:1,pendingEvent:evento('extreme_weather'),screen:'betweenRace'});const v=ctx.getEffStat('subida');pulsa(/€150/);const pago=3000-g.money;ctx.initRace();const d=ctx.getEffStat('subida')-v-(g.mentalMomentum*0);
    ctx.endRaceCleanup();return [pago===150&&d===5&&ctx.getEffStat('subida')===v,pago+' '+d];});
  caso('RC-20 · y el mal tiempo anunciado llega', ()=>{let n=0;for(let i=0;i<20;i++){const g=aMitad(['pinar','abril'],1,{currentRaceIdx:1,pendingEvent:evento('extreme_weather'),screen:'betweenRace'});ctx.handleEv('extreme_weather',0);ctx.initRace();if(g.weather==='extremo')n++;}return [n===20,n];});
  caso('RC-20 · sin €150 no se ofrece', ()=>{aMitad(['pinar','abril'],1,{money:100,currentRaceIdx:1,pendingEvent:evento('extreme_weather'),screen:'betweenRace'});return !pulsa(/€150/);});
  caso('RC-21 · la plaza gratis es gratis', ()=>{aMitad(['pinar','octubre'],1,{currentRaceIdx:1,pendingEvent:evento('invite'),screen:'betweenRace'});aMitad(['pinar','abril'],1,{pendingEvent:evento('invite'),screen:'betweenRace'});const a=ctx.seasonYearNet();ctx.handleEv('invite',0);return [G().selectedRaces.length===3&&ctx.seasonYearNet()===a,a-ctx.seasonYearNet()];});
  caso('RC-85 · «Te han sobrado €50»: gastes en lo que gastes, no pierdes dinero', ()=>['surplus','bonus'].every(id=>T.MONTHLY_EVENTS_POOL.find(e=>e.id===id).options.every(o=>o.value>=0)));
  caso('RC-85 · los seguidores que enseña cada opción llegan', ()=>{const x=T.MONTHLY_EVENTS_POOL.flatMap((e,k)=>e.options.map((o,i)=>[e,o,i])).filter(([,o])=>o.followers);
    const mal=x.filter(([e,,i])=>{cerrado({followers:500,monthlyEvents:[copia(e)]});const h=texto();ctx.resolveMonthlyEvent(0,i);return G().followers<=500||!/\+\d+ seguidores/.test(h);});return [x.length===4&&!mal.length,mal.map(m=>m[0].id).join()];});
  caso('RC-85 · sin club ni fisio no hay eventos de club ni de fisio', ()=>{const v=new Set();for(let i=0;i<900;i++){cerrado({});ctx.generateMonthlyEvents();G().monthlyEvents.forEach(e=>v.add(e.title));}const m=[...v].filter(x=>/^(El club|Tu fisio|Cena en el club|Dos del club)/.test(x));return [v.size>10&&!m.length,m.join()];});
  caso('A-28 · con uno contestado delante, sale el siguiente', ()=>{const [a,b]=T.MONTHLY_EVENTS_POOL;cerrado({monthlyEvents:[{...copia(a),resolved:true},copia(b)]});return texto().includes(b.title)&&pulsa(/Ahorrar/)&&G().monthlyEvents[1].resolved;});
  caso('RC-85 · cada opción enseña la carga, y lo que quita va en rojo', ()=>{cerrado({monthlyEvents:[copia(T.MONTHLY_EVENTS_POOL.find(e=>e.id==='bad_weather'))]});const h=html();return /Carga <span class="pz-mas">−14/.test(h)&&/Mental <span class="pz-menos">−2/.test(h);});
}

console.log('\n── RC-85, RC-100 · La Copa de Clubes se corre ──');
{
  const ev=()=>copia(T.MONTHLY_EVENTS_POOL.find(e=>e.id==='club_president'));
  caso('la que aceptas al presidente está en el calendario del año siguiente', ()=>{cerrado({club:club('local'),clubReputation:20,monthlyEvents:[ev()]});pulsa(/Aceptar/);cierra();G().screen='calendar';G().openQuarters={cal:[3],mid:[],tab:[]};
    const v=/Copa de Clubes Trail/.test(texto());pulsa(/Copa de Clubes Trail/);return [v&&G().selectedRaces.map(r=>r.id).join()==='copa_clubes'&&G().selectedRaces[0].cost===0,G().selectedRaces.map(r=>r.id).join()];});
  caso('solo ese año', ()=>{cierra();G().screen='calendar';G().openQuarters={cal:[3],mid:[],tab:[]};return !/Copa de Clubes Trail/.test(texto());});
  caso('RC-100 · con 75 de reputación también se abre; con 74, no', ()=>{const v=n=>{corredor({club:club('local'),clubReputation:n,screen:'calendar',openQuarters:{cal:[3],mid:[],tab:[]}});return /Copa de Clubes Trail/.test(texto());};return v(75)&&!v(74);});
  caso('y se corre contra gente de nivel', ()=>{const g=corredor({club:club('local'),clubReputation:80,selectedRaces:[copia(T.EXCLUSIVE_CLUB_RACE)]});ctx.initRace();return [g.rivals.length===14,g.rivals.length];});
}

console.log('\n── RC-106 · El balance dice lo que te va a quedar ──');
{
  const liga=T.CIRCUITS_DB[0];
  const casos={
    'un año normal':{},
    'con deuda':{debt:900},
    'con liga, objetivo, multa vencida y deuda':{debt:400,joinedCircuits:[liga.id],circuitPoints:{[liga.id]:999},yearObjective:'savings1000',yearStartMoney:0,sponsorPenalties:[{id:'a',name:'A',amount:80,year:1}]},
    'en números rojos':{money:50,workByQuarter:{1:40,2:40,3:40,4:40}},
    'con la jornada forzosa':{money:500,debt:900,forcedFullTime:true},
    'y con el staff que te hunde':{money:0,debt:300,workByQuarter:{1:60,2:60,3:60,4:60},spending:{fisio:true,entrenador:true}},
  };
  for(const [n,o] of Object.entries(casos))caso(n, ()=>{cerrado(copia(o));const [m,d]=promete();cierra();return [G().money===m&&G().debt===d,`dice ${m}/${d} y quedan ${G().money}/${G().debt}`];});
  caso('la crisis no te cobra el staff que te quita', ()=>{cerrado(copia(casos['y con el staff que te hunde']));const x=ctx.seasonYearNet();cierra();return [G().debt+0<300-x-1000&&!G().spending.fisio,G().debt+' '+x];});
  caso('quien se retira no paga el staff del año que viene', ()=>{cerrado({runner:{age:45},spending:{fisio:true}});ctx.doRetire();return [G().money===3000+(190-95)*12,G().money];});
  caso('la deuda no te sigue de entrenador', ()=>{cerrado({carreraVida:true,lifecyclePhase:'runner',runner:{age:45},money:100,debt:5000,forcedFullTime:true});ctx.doRetire();return [G().debt===0&&!G().forcedFullTime&&avisos.some(a=>/deuda/.test(a)),G().debt];});
  caso('Finanzas dice lo mismo que el balance', ()=>{cerrado({debt:900});const [m]=promete();G().activeTab='finances';const x=texto();return [x.includes('Al cerrar la temporada €'+ctx.fmtMiles(m)),m+' '+x.slice(0,300)];});
}

console.log('\n── RC-130, 132, 133 · Jornada, horas y objetivos ──');
{
  caso('RC-130 · nadie te baja la jornada: se dice una vez', ()=>{cerrado({year:4,ranking:90,sponsors:{ropa:{...T.SPONSORS_DB[0],duration:9}}});cierra();const a=avisos.filter(x=>/80 %/.test(x)).length,p=G().workByQuarter[1];G().seasonPhase=2;cierra();return [p===100&&G().workByQuarter[1]===100&&a===1&&avisos.filter(x=>/80 %/.test(x)).length===1,p+' '+a];});
  caso('se sigue con la jornada con la que acabaste, no con la de la pantalla abierta', ()=>{cerrado({workByQuarter:{1:100,2:100,3:80,4:80},currentQuarter:1});cierra();return [G().workByQuarter[1]===80,G().workByQuarter[1]];});
  caso('RC-132 · las horas de reputación no dependen del trimestre abierto', ()=>{const v=[1,2,3,4].map(q=>{corredor({workByQuarter:{1:100,2:100,3:40,4:40},currentQuarter:q});return ctx.availableFameHours();});return [new Set(v).size===1&&v[0]>0,v.join()];});
  caso('RC-133 · «Ahorrar €1.000» mide lo de este año', ()=>{const g=corredor({money:9000,yearStartMoney:9000,yearObjective:'savings1000',workByQuarter:{1:60,2:60,3:60,4:60}});const a=ctx.checkYearObjectiveMet().met;g.workByQuarter={1:100,2:100,3:100,4:100};return [!a&&ctx.checkYearObjectiveMet().met,ctx.checkYearObjectiveMet().actual];});
  caso('RC-133 · el objetivo se elige cada temporada', ()=>{cerrado({yearObjective:'wins3'});cierra();G().screen='seasonStart';return G().yearObjective===null&&/Elige tu objetivo/.test(texto())&&pulsa(/Ahorrar/)&&G().yearObjective==='savings1000';});
  caso('RC-133 · si ya eres top 10, no te pagan por serlo', ()=>{corredor({ranking:8});ctx.selectYearObjective('top10');return G().yearObjective!=='top10';});
  caso('RC-133 · yendo el 999, la barra de «Entre los diez» no está llena', ()=>{corredor({ranking:300,yearObjective:'top10',activeTab:'runner'});const m=html().match(/Entre los diez primeros[\s\S]*?height:100%;width:(\d+)%/);return [m&&+m[1]<10,m&&m[1]];});
}

console.log('\n── RC-45, 46, 47, 129 · El calendario va por meses ──');
{
  const ids=()=>G().selectedRaces.map(r=>r.id).join();
  caso('RC-45 · «Próxima» es la que viene', ()=>{aMitad(['pinar','abril','octubre'],1);const x=texto();return [/1 de 3 carreras/.test(x)&&x.includes('Próxima: '+carrera('abril').name),x.slice(0,200)];});
  caso('RC-45 · tras la última, se cierra la temporada', ()=>{aMitad(['pinar','abril'],2);return /No quedan carreras/.test(texto())&&pulsa(/Cerrar la temporada/)&&G().screen==='seasonBalance';});
  caso('RC-46 · un mes ya pasado no se puede añadir', ()=>{aMitad(['pinar','abril','octubre'],2,{screen:'midSeasonCalendar',openQuarters:{cal:[],mid:[1,2,3,4],tab:[]}});const b=pulsa(/Trail de los Canchos/);ctx.toggleRaceMid('febrero');return [!b&&ids()==='pinar,abril,octubre',ids()];});
  caso('RC-46 · uno que viene entra en su sitio y se corre lo siguiente', ()=>{aMitad(['pinar','abril','octubre'],2,{screen:'midSeasonCalendar'});ctx.toggleRaceMid('agosto');const a=ids();ctx.afterRace();return [a==='pinar,abril,agosto,octubre'&&G().selectedRaces[G().currentRaceIdx].id==='agosto',a];});
  caso('RC-46 · la que ya has corrido no se quita', ()=>{aMitad(['pinar','abril'],2,{screen:'midSeasonCalendar'});ctx.toggleRaceMid('abril');return ids()==='pinar,abril';});
  caso('A-05 · las de tu especialidad responden al toque', ()=>{aMitad(['pinar'],1,{runner:{specialty:'montanero'},screen:'midSeasonCalendar'});const s=T.SPEC_RACES.montanero.find(r=>r.month>1&&r.reqRanking===999);ctx.toggleRaceMid(s.id);const a=ids();ctx.toggleRaceMid(s.id);return [a==='pinar,'+s.id&&ids()==='pinar',a];});
  caso('RC-47 · Exprés las corre en el orden del año', ()=>{corredor({gameMode:'expres',screen:'expresCalendar'});['octubre','abril','pinar'].forEach(ctx.toggleExpresRace);return [ids()==='pinar,abril,octubre',ids()];});
  const inv=id=>({repInvitations:[{...carrera(id),inviteType:'elite'}],followers:30000});
  caso('RC-47 · una invitación de mayo va en mayo', ()=>{corredor({selectedRaces:['pinar','octubre'].map(carrera),...inv('junio')});ctx.addRepInvitation('junio');return [ids()==='pinar,junio,octubre',ids()];});
  caso('RC-129 · se puede quitar y volver a poner', ()=>{G().screen='calendar';G().openQuarters={cal:[2],mid:[],tab:[]};const q=pulsa(/Gran Trail de los Lagos/),a=ids();pulsa(/Gran Trail de los Lagos/);return [q&&a==='pinar,octubre'&&ids()==='pinar,junio,octubre',a+' '+ids()];});
  caso('RC-129 · sin dinero, con el año cerrado o pasado el mes, no', ()=>{corredor({money:20,...inv('junio')});ctx.addRepInvitation('junio');const a=ids();cerrado(inv('junio'));ctx.addRepInvitation('junio');const b=ids();aMitad(['pinar','octubre'],2,inv('junio'));ctx.addRepInvitation('junio');return [a===''&&b===''&&ids()==='pinar,octubre',[a,b,ids()].join(' | ')];});
}

console.log('\n── RC-50, RC-97 · Planificar antes, y todo a la vista ──');
{
  caso('RC-50 · con el año empezado no se deshace lo planificado', ()=>{const sp=T.SPONSORS_DB[0];const g=aMitad(['pinar','abril'],1,{_pendingSponsors:{[sp.cat]:{...sp}}});ctx.toggleRace('pinar');ctx.confirmSponsors();ctx.setWorkQ(1,60);ctx.toggleCircuit(T.CIRCUITS_DB[0].id);
    return [g.selectedRaces.length===2&&!g.sponsors[sp.cat]&&g.workByQuarter[1]===100&&!g.joinedCircuits.length,JSON.stringify([g.selectedRaces.length,g.sponsors,g.workByQuarter,g.joinedCircuits])];});
  caso('RC-97 · de la jornada se pasa al objetivo, el club y los trimestres', ()=>{corredor({screen:'workSetup'});pulsa(/Confirmar/);const x=texto();return [G().screen==='seasonStart'&&/Elige tu objetivo/.test(x)&&/4\.º trimestre/.test(x),G().screen];});
  caso('RC-97 · «Igual todo el año» es todo el año', ()=>{corredor({screen:'workSetup'});pulsa(/Media jornada/);pulsa(/Igual todo el año/);return [Object.values(G().workByQuarter).join()==='60,60,60,60'&&G().screen==='seasonStart',Object.values(G().workByQuarter).join()];});
  caso('RC-97 · desde el primer trimestre se llega a los demás', ()=>{corredor({screen:'workSetup'});return /Los otros trimestres/.test(texto())&&pulsa(/^ ?3\.er trimestre /)&&G().currentQuarter===3;});
  caso('y la temporada empieza y acaba con los botones', ()=>{corredor({screen:'workSetup',trainingPlan:{1:'volumen',2:'volumen',3:'volumen',4:'volumen'}});const b=T.TRAINING_BLOCKS[0].id;G().trainingPlan={1:b,2:b,3:b,4:b};
    const paso=[/Confirmar/,/Elegir carreras/,/Patrocinadores/,/Elegir el entreno/,/Empezar la temporada/].map(pulsa);return [paso.every(Boolean)&&G().screen==='seasonBalance'&&G().seasonPhase===2&&(cierra(),G().seasonPhase===0),paso.join()+' '+G().screen];});
}

console.log('\n── RC-18, 176, 177 · Exprés, protocolo pro y tutorial ──');
{
  caso('RC-18 · Exprés: el patrocinador suma una vez y se va con el contrato', ()=>{const s=T.SPONSORS_DB.find(x=>x.statBonus.velocidad),v=s.statBonus.velocidad;const g=corredor({gameMode:'expres'});ctx.selectExpressSponsor(s.id,s.cat);const d=ctx.getEffStat('velocidad')-60;g.sponsors[s.cat]=null;return [d===v&&ctx.getEffStat('velocidad')===60,d+' y tocaban '+v];});
  caso('RC-18 · y su balance cuadra', ()=>{corredor({gameMode:'expres',year:1,seasonPhase:2,screen:'expresSeasonBalance',raceResults:[res('pinar',1,300)],selectedRaces:[carrera('pinar')]});pulsa(/Temporada 2/);return [G().money===3000&&G().year===2,G().money];});
  caso('RC-105 · en Exprés no hay club que dé fisio gratis', ()=>{corredor({gameMode:'expres',screen:'expresSeasonStart',activeTab:'runner'});const x=texto();ctx.abrirClub();return !/Unirse a un club|Sin club/.test(x)&&G().screen==='expresSeasonStart';});
  caso('RC-105 · ni un trabajo en Finanzas', ()=>{corredor({gameMode:'expres',screen:'expresSeasonStart',activeTab:'finances'});html();ctx.updateTabNav();return G().activeTab==='game';});
  caso('RC-20 · lo del entrenamiento especial no se pierde al recargar', ()=>{corredor({selectedRaces:[carrera('pinar')],specialPrep:true});ctx.initRace();ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [G().raceModifiers.bajada===5,G().raceModifiers.bajada];});
  caso('RC-176 · el protocolo pro no se abre y se cierra', ()=>{const n=T.PRE_RACE_NUTRITION.find(x=>x.id==='pro');const v=y=>{corredor({year:y,ranking:200,sponsors:{nutricion:T.SPONSORS_DB.find(s=>s.cat==='nutricion')}});return ctx.isNutritionAvailable(n).ok;};const l=[2,3,4,5,6,7,12].map(v);return [l.join()==='false,true,true,true,true,true,true',l.join()];});
  caso('RC-177 · el tutorial cuenta el juego de hoy', ()=>{const x=T.TUTORIAL_CARDS.map(c=>c.text).join(' ');return !/antes de cada carrera<|100% aparece una lesión|parcialmente entre temporadas|daña tu reputación/.test(x);});
}
t.done('CLÁSICO CUADRA');
