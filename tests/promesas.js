// Clásico y Exprés: lo que se promete, pasa (v121). Una comprobación por cada RC de la tercera parte de la tanda 2 de
// la revisión de la v113, pulsando los botones que pinta cada pantalla.
//   node tests/promesas.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/promesas.js   otra copia (para ver que lo viejo falla)
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','RACES_DB','SPEC_RACES','CLUBS','SPONSORS_DB','CIRCUITS_DB','BETWEEN_EVENTS','TRAINING_BLOCKS','FAME_THRESHOLDS']);
const t=scorer();semilla(ctx,121);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const limpio=h=>h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),html=()=>pinta(()=>ctx.render()),texto=()=>limpio(html());
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;
const pulsa=re=>{const b=[...html().matchAll(/<(button|div|label)\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)].find(m=>re.test(limpio(m[4]))&&!/\bdisabled\b/.test(m[2]));
  if(!b)return false;require('vm').runInContext(b[3],ctx);return true;};
// Lo que revienta con el código viejo cuenta como fallo, no para la prueba
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const carrera=id=>copia([...T.RACES_DB,...Object.values(T.SPEC_RACES).flat()].find(r=>r.id===id)),club=id=>T.CLUBS.find(c=>c.id===id),marca=id=>copia(T.SPONSORS_DB.find(s=>s.id===id));
const liga=id=>T.CIRCUITS_DB.find(c=>c.id===id),evento=id=>copia(T.BETWEEN_EVENTS.find(e=>e.id===id));
const plan=()=>{const b=T.TRAINING_BLOCKS[0].id;return {1:b,2:b,3:b,4:b};};
const corredor=({runner,...o}={},stats=60)=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,ranking:400,screen:'seasonStart',yearStartMoney:3000,trainingPlan:plan()},o);
  g.runner.name='Ane';Object.assign(g.runner,runner);Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=stats);T.setG(g);avisos.length=0;return g;};
const res=(id,pos)=>({id,name:carrera(id).name,pos,prize:0,time:9000,dnf:false,all:[]});
const cerrado=(o={})=>corredor({seasonPhase:2,screen:'seasonBalance',...o});
const cierra=()=>{ctx.doNextYear(ctx.seasonYearNet());return G();};
// Corre la que toca: ritmo fijo, agua y gel, y la primera opción de cada evento
const corre=()=>{const g=G(),n=g.raceResults.length;let p=0;ctx.resetRaceFlags();ctx.initRace();g.screen='segment';
  while(g.raceResults.length===n&&p++<120){if(g.screen==='midRaceEvent'){const e=g.midRaceEvent;ctx.resolveMidRaceEvent(e.id,e.choices[0].id);if(g.screen==='midRaceEvent')g.screen='segment';}
    else if(g.screen==='aid'){g.aidSelected=['agua','gel'];ctx.confirmAid();}else ctx.doPace('steady');}
  return g.raceResults[g.raceResults.length-1];};

console.log('\n── RC-22, 35, 128 · Las ligas ──');
{
  const ganada=(id,pts,o={})=>cerrado({joinedCircuits:[id],circuitPoints:{[id]:pts},...o});
  caso('las tres carreras de cada liga existen para todas las especialidades', ()=>{const m=T.CIRCUITS_DB.filter(c=>c.raceIds.some(id=>!T.RACES_DB.some(r=>r.id===id)));return [!m.length,m.map(c=>c.id).join()];});
  caso('el premio se puede ganar, y no hacen falta las tres victorias', ()=>{const m=T.CIRCUITS_DB.filter(c=>c.pointsForPrize>ctx.circuitPoints(1,15)*2+ctx.circuitPoints(3,15));return [!m.length,m.map(c=>c.id+' pide '+c.pointsForPrize).join()];});
  caso('la Copa Trail, con una victoria y un segundo', ()=>{ganada('copa_trail',90);return ctx.circuitosGanados().length===1;});
  caso('antes de unirte dice con cuántas puedes y si no llegas', ()=>{corredor({screen:'circuits',ranking:400});const x=texto();return [/Hoy puedes correr 1 de las 3: 50 puntos como mucho/.test(x)&&/subir en el ranking/.test(x),x.slice(0,700)];});
  caso('y no asusta a quien puede con todas', ()=>{corredor({screen:'circuits',ranking:10});const x=texto();return /Copa Trail/.test(x)&&/Ganar da 50 puntos/.test(x)&&!/Hoy puedes correr/.test(x);});
  caso('la Copa Trail abre las marcas nacionales al año siguiente, y solo ese', ()=>{ganada('copa_trail',100);cierra();G().screen='sponsors';
    const x=texto(),b=pulsa(/Summit Elite/)&&G()._pendingSponsors.zapatillas?.id==='summit';ctx.confirmSponsors();const f=G().sponsors.zapatillas?.id;G().sponsors.zapatillas=null;G().joinedCircuits=[];
    G().seasonPhase=2;cierra();G().screen='sponsors';ctx.selectSponsor('zapatillas','summit');return [b&&f==='summit'&&/Copa Trail España/.test(x)&&!G()._pendingSponsors?.zapatillas,[b,f].join()];});
  caso('no abre las de élite', ()=>{ganada('copa_trail',100);cierra();ctx.selectSponsor('zapatillas','vanguard');return !G()._pendingSponsors?.zapatillas;});
  caso('Alta Montaña da la plaza del Monte Olvidado, sin ranking y sin pagarla', ()=>{ganada('circuito_montana',130);cierra();
    G().screen='calendar';G().openQuarters={cal:[4],mid:[],tab:[]};const a=ctx.seasonYearNet(),v=/Monte Olvidado 50K[^€]*Premio de liga/.test(texto()),p=pulsa(/Monte Olvidado/);
    return [v&&p&&G().selectedRaces[0]?.id==='monteperdido'&&ctx.seasonYearNet()===a,[v,p,G().selectedRaces.length,ctx.seasonYearNet()-a].join()];});
  caso('y se guarda', ()=>{ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return G().premiosLiga?.plaza==='monteperdido'&&G().premiosLiga.year===G().year;});
  caso('la Liga Local da 500 seguidores', ()=>{const f=o=>{cerrado({followers:0,raceResults:[res('pinar',9)],...o});cierra();return G().followers;};const d=f({joinedCircuits:['liga_local'],circuitPoints:{liga_local:90}})-f({});return [d===500,d];});
  caso('el balance dice todo lo que has ganado', ()=>{ganada('copa_trail',100);return /Circuito completado: €500 y, la temporada siguiente, las marcas nacionales/.test(texto());});
}

console.log('\n── RC-30 · Los seguidores dan lo que dicen ──');
{
  const cal={screen:'calendar',openQuarters:{cal:[1],mid:[],tab:[]}};
  const cuesta=f=>{corredor({followers:f});ctx.toggleRace('copa');return G().selectedRaces[0].cost;};
  caso('desde 2.500, las inscripciones cuestan un 10 % menos', ()=>{const v=[2499,2500].map(cuesta);return [v.join()==='70,63',v.join()];});
  caso('y la pantalla enseña lo que se paga', ()=>{corredor({followers:3000,...cal});const x=texto();ctx.toggleRace('copa');const y=texto();return [[x,y].every(z=>/Copa Regional de Trail.*?€63 inscr/.test(z)),x.slice(500,1100)];});
  caso('lo que pagaste no cambia si luego creces', ()=>{corredor({followers:0});ctx.toggleRace('copa');Object.assign(G(),cal,{followers:9000});return /Copa Regional de Trail.*?€70 inscr/.test(texto());});
  caso('las invitaciones también llevan el descuento', ()=>{corredor({followers:30000,repInvitations:[{...carrera('junio'),inviteType:'elite'}]});ctx.addRepInvitation('junio');return [G().selectedRaces[0]?.cost===81,G().selectedRaces[0]?.cost];});
  const firma=(f,y,id,rk)=>{corredor({followers:f,year:y,ranking:rk,screen:'sponsors'});return pulsa(new RegExp('^ ?€\\d+ /año €\\d+ al mes '+marca(id).name))&&G()._pendingSponsors?.[marca(id).cat]?.id===id;};
  caso('con 15.000, las marcas nacionales llegan en el año 3', ()=>{const v=[firma(15000,3,'summit',40),firma(14999,3,'summit',40),firma(15000,2,'summit',40),firma(15000,3,'summit',60)];return [v.join()==='true,false,false,false',v.join()];});
  caso('con 50.000, las de élite desde el año 3; sin ellos, el 6', ()=>{const v=[firma(50000,3,'vanguard',15),firma(49999,5,'vanguard',15),firma(0,6,'vanguard',15)];return [v.join()==='true,false,true',v.join()];});
  caso('y lo bloqueado dice cómo se abre', ()=>{corredor({year:2,ranking:400,screen:'sponsors'});const x=texto();return [/Summit Elite Nacional .*?Disponible desde el año 4 \(el 3 con 15\.000 seguidores\) · Ranking #50/.test(x),x.slice(600,1200)];});
  caso('con 100.000 se corre cualquier carrera', ()=>{const v=f=>{corredor({followers:f,ranking:900});return T.RACES_DB.every(ctx.canAccessRace);};return v(100000)&&!v(99999);});
  caso('la pantalla promete justo lo que se aplica, en los diez niveles', ()=>{const mal=T.FAME_THRESHOLDS.filter(n=>{corredor({followers:n.followers,activeTab:'fame'});
      const x=texto().split('Horas para')[0].split('Lo que te da')[1],p=Math.round((ctx.followersSponsorMult()-1)*100),libre=T.RACES_DB.every(ctx.canAccessRace);
      ctx.calcRepInvitations();const inv=G().repInvitations.length,dice=[...x.matchAll(/(\d) (regional|nacional|de élite)/g)].reduce((a,z)=>a+ +z[1],0);G().repInvitations=[];
      return x.includes(`pagan un ${p} % más`)!==p>0||dice!==inv||/inscripciones te cuestan un 10 % menos/.test(x)!==(ctx.costeCarrera(carrera('mayo'))===90)||/cualquier carrera/.test(x)!==libre;});
    return [!mal.length&&T.FAME_THRESHOLDS.length===10,mal.map(n=>n.followers).join()];});
}

console.log('\n── RC-31 · La gráfica del ranking es la tuya ──');
{
  caso('cada carrera apunta tu ranking, y la gráfica acaba en el tuyo', ()=>{const g=corredor({ranking:200,selectedRaces:['pinar','abril'].map(carrera)});corre();const a=g.ranking;g.injuryRacesLeft=0;g.currentRaceIdx=1;corre();const h=ctx.getRankingHistory();return [h.length===2&&h[0].ranking===a&&h[1].ranking===g.ranking,JSON.stringify(h)+' '+g.ranking];});
  caso('abandonar no te mejora', ()=>{const g=corredor({ranking:200,selectedRaces:[carrera('pinar')]});ctx.initRace();ctx.doAbandonConfirmed();const h=ctx.getRankingHistory();return [h.length===1&&h[0].ranking===200,JSON.stringify(h)];});
  caso('sin ranking no se pinta nada, y con un solo punto no revienta', ()=>{corredor({ranking:999,careerHistory:[{name:'A',year:1,time:0,dnf:true,ranking:999}],activeTab:'runner'});const a=texto();G().careerHistory.push({name:'B',year:1,time:9000,pos:3,ranking:380});const b=html();return !/Tu ranking, carrera a carrera/.test(a)&&/Tu ranking, carrera a carrera/.test(b)&&!/NaN|undefined/.test(b);});
}

console.log('\n── RC-83 · El entrenador del Club Élite entrena ──');
{
  caso('los bloques rinden igual que pagándolo aparte', ()=>{const e=o=>{corredor({year:4,...o});return ctx.effForWork(1);};const v=[e({}),e({club:club('elite')}),e({spending:{entrenador:true}}),e({club:club('elite'),spending:{entrenador:true}})];return [Math.abs(v[1]/v[0]-1.2)<1e-9&&v[1]===v[2]&&v[2]===v[3],v.join()];});
  caso('no te deja pagar dos veces lo que pone el club', ()=>{cerrado({year:4,club:club('elite')});const x=texto();ctx.toggleSpend('entrenador');ctx.toggleSpend('fisio');return /Entrenador Los bloques[^€]*Ya lo pone tu club/.test(x)&&!G().spending.entrenador&&!G().spending.fisio;});
  caso('si ya lo pagabas, lo puedes quitar', ()=>{cerrado({year:4,club:club('elite'),spending:{entrenador:true}});const x=texto();ctx.toggleSpend('entrenador');return /lo pagas dos veces/.test(x)&&!G().spending.entrenador;});
  caso('los clubes no prometen dorsales ni rivales que no existen', ()=>!T.CLUBS.some(c=>/dorsales VIP|Rivales más duros|Entrenas mejor/.test(c.desc)));
}

console.log('\n── RC-86 · Las marcas miran tus abandonos ──');
{
  const paga=o=>{corredor({year:5,sponsors:{ropa:{...marca('altitudopro'),duration:9}},...o});return ctx.sponsorAnnual();};
  const libre={workByQuarter:{1:0,2:0,3:0,4:0}};
  caso('con uno, un 5 % menos; con tres, un 20 %', ()=>{const v=[0,1,2,3,6].map(n=>paga({_abandonsByYear:{5:n}}));return [v.join()==='100,95,95,80,80',v.join()];});
  caso('cuentan esta temporada y la anterior: luego se olvidan', ()=>{const v=[{4:3},{4:1,5:2},{3:3}].map(a=>paga({_abandonsByYear:a,raceAbandonedCount:3}));return [v.join()==='80,80,100',v.join()];});
  caso('lo que se enseña es lo que se cobra', ()=>{paga({_abandonsByYear:{5:3},screen:'sponsors'});const x=texto();return [/Ahora mismo, \+€80\/año/.test(x)&&/−20 % por 3 abandonos en dos temporadas/.test(x)&&ctx.monthlySponsorIncome()===Math.round(80/12),x.slice(0,400)];});
  caso('abandonar lo dice antes y después, con lo del club', ()=>{const g=corredor({club:club('local'),clubReputation:50,_abandonsByYear:{2:2},selectedRaces:[carrera('pinar')]});ctx.initRace();g.screen='segment';g.bodyLoad=30;
    const antes=limpio(pinta(()=>ctx.doAbandon()));ctx.doAbandonConfirmed();const d=texto();
    return [[antes,d].every(x=>/3 abandonos en dos temporadas: tus patrocinadores pagan un 20 % menos/.test(x)&&/−10 de reputación en tu club/.test(x)&&/carga(?: corporal)? baja 8/.test(x))&&g.clubReputation===40&&g.bodyLoad===22,antes.slice(-500)+' || '+d];});
  caso('en la preparación se avisa de lo mismo, y ser veterano no promete marcas', ()=>{corredor({_abandonsByYear:{2:1},careerRaceHistory:{pinar:{finished:3,abandoned:0}},selectedRaces:[carrera('pinar')],screen:'preRacePrep'});const x=texto();return /1 abandono en dos temporadas: tus patrocinadores pagan un 5 % menos/.test(x)&&/La has terminado 3 veces/.test(x)&&!/lo valoran/.test(x);});
  caso('la carrera solidaria cuesta €30 y sube un 5 % los contratos, una vez', ()=>{const a=paga({followers:2500,...libre}),d=G().money;ctx.doFameAction('solidaria');const b=ctx.sponsorAnnual();ctx.doFameAction('solidaria');const c=ctx.sponsorAnnual();return [a===115&&b===121&&c===121&&d-G().money===60,[a,b,c,d-G().money].join()];});
  caso('sin €30 no se hace', ()=>{paga({money:10,...libre});const f=G().followers;ctx.doFameAction('solidaria');return G().followers===f&&G().money===10;});
}

console.log('\n── RC-90 · Exprés ──');
{
  caso('la portada no promete ganancias ×1,5', ()=>{corredor({screen:'modeSelect'});const a=texto();corredor({gameMode:'expres',screen:'setup'});const b=texto();return !/×1\.5|×1,5/.test(a+b)&&/sin pagar inscripciones/.test(a);});
  const falla=o=>({...marca('altitudopro'),objKey:'finish4',...o});
  const xp=o=>corredor({gameMode:'expres',year:1,money:500,seasonPhase:2,screen:'expresSeasonBalance',selectedRaces:[carrera('pinar')],raceResults:[res('pinar',9)],sponsors:{ropa:falla({duration:1})},...o});
  const total=()=>{const m=texto().match(/Resultado del año ([+−])€([\d.]+)/);return (m[1]==='+'?1:-1)*m[2].replace('.','');};
  caso('la multa sale en el balance y se cobra ese año', ()=>{xp();const x=texto(),r=total();cierra();return [/Objetivo de patrocinador sin cumplir −€15/.test(x)&&G().money===500+r&&G().sponsorPenalties.length===0,[r,G().money,JSON.stringify(G().sponsorPenalties)].join(' ')];});
  caso('también la de la tercera temporada', ()=>{xp({year:3});const r=total();cierra();return [G().money===500+r&&r===110-15,[r,G().money].join()];});
  caso('y retirándose antes', ()=>{xp({year:2});ctx.doRetire();return [G().money===500+110-15,G().money];});
  caso('cumplido, no hay multa', ()=>{xp({sponsors:{ropa:falla({duration:1,objKey:'top10'})}});return !/sin cumplir/.test(texto())&&total()===110;});
  caso('de baja no dice que pierdes una inscripción que es gratis', ()=>{corredor({gameMode:'expres',selectedRaces:['pinar','abril','octubre'].map(id=>({...carrera(id),cost:0})),injuryRacesLeft:1,injuryType:'rotura',screen:'raceResult'});ctx.afterRace();const x=texto();return [!/inscripción/.test(x)&&/posible premio/.test(x),x];});
  caso('en Clásico la multa sigue pendiente, para pagarla o negociarla', ()=>{cerrado({sponsors:{ropa:falla({duration:2})}});const a=G().money+ctx.seasonYearNet();cierra();return [G().money===a&&G().sponsorPenalties[0]?.amount===15,G().money-a];});
  caso('salvo en la última temporada, que se cobra y se dice', ()=>{cerrado({runner:{age:60},sponsors:{ropa:falla({duration:2})}});const x=texto(),m=+x.match(/Ahorros tras el cierre: €([\d.]+)/)[1].replace('.','');ctx.doRetire();return [/Objetivos de patrocinador sin cumplir −€15/.test(x)&&G().money===m,m+' '+G().money];});
}

console.log('\n── RC-131 · Dos eventos entre carreras ──');
{
  const enMedio=(id,o={})=>corredor({selectedRaces:['pinar','abril','octubre'].map(carrera),raceResults:[res('pinar',3)],currentRaceIdx:1,seasonPhase:1,bodyLoad:40,pendingEvent:evento(id),screen:'betweenRace',...o});
  const rinde=()=>[1,2,3,4].map(q=>Math.round(ctx.effForWork(q)*1000));
  caso('«este bloque» es solo este', ()=>{enMedio('interrupted');const a=rinde();ctx.handleEv('interrupted',0);const b=rinde();return [Math.abs(b[0]/a[0]-.8)<.01&&b.slice(1).join()===a.slice(1).join(),a+' → '+b];});
  caso('y al acabar el trimestre, ya está', ()=>{ctx.initRace();const b=rinde();return [G().trainingApplied[1]&&G().trainingEff===1&&new Set(b).size===1,G().trainingEff+' '+b];});
  caso('dejarlo rinde menos y descansa', ()=>{enMedio('interrupted');const a=rinde();ctx.handleEv('interrupted',1);return [Math.abs(rinde()[0]/a[0]-.65)<.01&&G().bodyLoad===32,G().bodyLoad];});
  caso('los botones lo dicen', ()=>{const c=evento('interrupted').choices.map(x=>x.text).join();return /este bloque rinde al 80 %/.test(c)&&/65 % y la carga baja 8/.test(c)&&/inscripción, y la carga baja 15/.test(evento('injury').choices[0].text);});
  caso('descansar descansa, cura y deja rastro', ()=>{enMedio('injury',{injurySequel:{velocidad:10}});ctx.handleEv('injury',0);const g=G(),f=g.raceResults[1];return [g.bodyLoad===25&&g.currentRaceIdx===2&&f.id==='abril'&&f.dnfReason==='lesion'&&g.careerHistory.length===1&&g.injurySequel.velocidad<10&&g.screen==='preRacePrep',JSON.stringify([g.bodyLoad,g.currentRaceIdx,f,g.injurySequel])];});
  caso('y el balance lo cuenta', ()=>{G().seasonPhase=2;G().screen='seasonBalance';return /Tendinitis en la rodilla: te quedaste en casa/.test(texto());});
  caso('pero no como abandono', ()=>G().raceResults.length===2&&ctx.abandonosRecientes()===0&&G().raceAbandonedCount===0);
}

console.log('\n── RC-134 · Lo que pasa, se cuenta ──');
{
  caso('las marcas dicen los puntos que suman', ()=>{corredor({screen:'sponsors',sponsors:{ropa:marca('altitudobasic')}});const x=texto();return [/TrailBase Local ?Comodidad en llano · Velocidad \+3/.test(x)&&/AltitudoBasic.*?Mental \+2/.test(x),x.slice(0,600)];});
  caso('cerrar con deuda avisa de los −3 de Mental, y son 3', ()=>{cerrado({money:0,debt:5000,forcedFullTime:true});const x=texto(),m=G().runner.stats.mental;cierra();return [/Cerrar el año con deuda Mental −3/.test(x)&&m-G().runner.stats.mental===3,m-G().runner.stats.mental];});
  caso('sin deuda, ni aviso ni castigo', ()=>{cerrado({});const x=texto(),m=G().runner.stats.mental;cierra();return !/cerrar con deuda/.test(x)&&G().runner.stats.mental===m;});
  caso('en Finanzas también', ()=>{corredor({debt:400,activeTab:'finances'});return /te quita 3 de Mental/.test(texto());});
  const llega=cero=>{const g=corredor({selectedRaces:[carrera('pinar')]});ctx.initRace();g.time=9000;g.redZoneZeroHits={energy:cero,hydration:false,legs:false};ctx.finishRace();return /bloque de entreno que tienes a medias rinde la mitad/.test(texto());};
  caso('llegar a cero avisa del próximo bloque, y solo entonces', ()=>llega(true)&&!llega(false));
  caso('la secuela dice cuándo no se recupera', ()=>{corredor({activeTab:'runner',injurySequel:{velocidad:4}});return /menos del 70 % de carga/.test(texto());});
}

console.log('\n── A-38, A-40 · Los menores ──');
{
  const summit=()=>T.SPONSORS_DB.find(x=>x.id==='summit');
  caso('A-38 · lo que pide Summit se puede cumplir con el ranking que pide', ()=>{corredor({ranking:summit().reqRanking,selectedRaces:[carrera('copa')],raceResults:[res('copa',4)]});return ctx.canAccessRace(carrera('copa'))&&ctx.checkSponsorObjective(summit());});
  caso('A-38 · pero no con una local', ()=>{corredor({selectedRaces:[carrera('pinar')],raceResults:[res('pinar',1)]});return !ctx.checkSponsorObjective(summit());});
  const salen=(q,n)=>{corredor({trainingMomentum:{blockId:'volumen',count:n}});const v=new Set();for(let i=0;i<3000;i++){const e=ctx.getTrainingEvent('volumen',q);if(e)v.add(e.id);}return v;};
  caso('A-40 · el calor extremo no sale en invierno, y en verano sí', ()=>!salen(1,1).has('heat_week')&&!salen(4,1).has('heat_week')&&salen(3,1).has('heat_week'));
  caso('A-40 · el estancamiento pide repetir bloque', ()=>!salen(2,1).has('plateau')&&salen(2,2).has('plateau'));
  caso('A-40 · la descarga no dice que no sube nada', ()=>!/Ningún stat/.test(T.TRAINING_BLOCKS.find(b=>b.id==='taper').detail));
  caso('A-40 · Canchos es local en todas partes', ()=>/local/.test(carrera('febrero').type));
  caso('A-40 · un primer año sin correr no es «completo»', ()=>{cerrado({year:1});cierra();return [!/completa/.test(G().seasonDiary[0].text),G().seasonDiary[0].text];});
  caso('A-40 · sin ranking, la retirada pone una raya', ()=>['retirement','lifeRetirement'].every(s=>{corredor({ranking:999,screen:s,runner:{age:45}});const x=texto();return /Ranking final —/.test(x)&&!/999/.test(x);}));
}
t.done('LO PROMETIDO PASA');
