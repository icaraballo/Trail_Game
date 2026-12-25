// Historia, nombres y logros (v126): una comprobación por cada RC de la tanda 9a de la revisión de la v113.
//   node tests/historia.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/historia.js   otra copia (para ver que lo viejo falla)
const {build,scorer,domStub,semilla,sources}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','ACHIEVEMENTS','RACES_DB','SPEC_RACES','EXCLUSIVE_CLUB_RACE','ULTRA_RACES','CLUB_RACES','CLUB_EVENTS','RIVALS_POOL','COACH_PELOTON','COACH_ATHLETE_POOL','LIFE_ATHLETE_POOL','LIFE_EXTRA_ATHLETES',
  'CLUB_RUNNER_POOL','CLUB_YOUTH_POOL','CLUB_NOMBRES','CLUBS','BY_NOMBRES','BY_CORREDORES','ULTRA_CORREDORES','CN_RIVAL_TEAMS','CN_FILL_HUMANS','HIJOS_NOMBRES','CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','SPONSORS_DB','MODE_STATE']);
const t=scorer();semilla(ctx,126);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const texto=()=>pinta(()=>ctx.render()).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;ctx.setTimeout=f=>{f();return 0;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};
const todas=()=>[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat(),T.EXCLUSIVE_CLUB_RACE],carrera=id=>copia(todas().find(r=>r.id===id));
const corredor=({runner,...o}={})=>{const g=T.freshState();Object.assign(g,{_saveSlot:0,gameMode:'medio',money:3000,year:2,ranking:400,yearStartMoney:3000},o);
  g.runner.name='Ane';g.runner.specialty='todoterreno';Object.assign(g.runner,runner);Object.keys(g.runner.stats).forEach(k=>g.runner.stats[k]=60);T.setG(g);avisos.length=0;return g;};
const enSalida=(id,o={})=>{const g=corredor({selectedRaces:[carrera(id),carrera('diciembre')],seasonPhase:1,preRaceNutrition:'nada',startStrategy:'equilibrado',...o});ctx.initRace();g.screen='segment';return g;};
const enMeta=(pos,o={},id='pinar',tiempo=10000)=>{const g=enSalida(id,o);g.seg=g.selectedRaces[0].segs.length;g.time=tiempo;g.rivals.forEach((r,i)=>{r.time=i<pos-1?tiempo-500+i:tiempo+1000+i;});const a=ctx.getSpecificInjury;ctx.getSpecificInjury=()=>null;try{ctx.finishRace();}finally{ctx.getSpecificInjury=a;}return g;};
const tiene=id=>(G().unlockedAchievements||[]).includes(id);
const cierra=()=>ctx.doNextYear(ctx.seasonYearNet());
const fila=(year,pos,o={})=>({name:'Trail de la Sierra Alta',year,pos,time:9000,dnf:false,prize:0,edad:25+year,...o});

console.log('\n── RC-33, RC-178, RC-179 · Los logros miden lo que dicen ──');
{
  caso('los contadores que leen, alguien los escribe', ()=>{const src=Object.entries(sources()).filter(([f])=>!/save|^dev|state/.test(f)).map(([,s])=>s).join('\n'),mal=[...new Set([...src.matchAll(/check:\(\)=>[^\n]*?G\.(_\w+)/g)].map(m=>m[1]))].filter(k=>!new RegExp('G\\.'+k+'\\s*(=[^=]|\\+\\+)').test(src));return [!mal.length,mal.join()];});
  caso('«una temporada entera» no se da a mitad de año', ()=>{const g=enMeta(1,{raceResults:[{pos:1,dnf:false},{pos:1,dnf:false}],careerHistory:[fila(2,1),fila(2,1)]});const antes=tiene('perfect_season')||tiene('no_injury');g.trainingLog={};cierra();return [!antes&&tiene('perfect_season')&&tiene('no_injury'),antes+' '+g.unlockedAchievements];});
  caso('«completar 3 temporadas», al acabar la 3.ª', ()=>{corredor({year:3,careerHistory:[fila(3,8)]});ctx.checkAndUnlockAchievements();const a=tiene('year_3');cierra();return !a&&tiene('year_3');});
  caso('la primera carrera no es un récord batido; la segunda, si mejoras, sí', ()=>{enMeta(9);const a=tiene('first_pb');const pb=copia(G().personalBests);enMeta(9,{personalBests:pb},'pinar',9000);return !a&&tiene('first_pb');});
  caso('no tener club no es ser leal a unos colores', ()=>{corredor({year:1});for(let i=0;i<5;i++)cierra();const a=tiene('club_loyalty');corredor({year:1,club:{...T.CLUBS[1]}});for(let i=0;i<3;i++)cierra();return !a&&tiene('club_loyalty');});
  caso('el fisio del club es el del club', ()=>{corredor({club:{...T.CLUBS.find(c=>c.id==='montana')}});cierra();const a=tiene('club_fisio');corredor({});G().money=9000;ctx.toggleSpend('fisio');cierra();return a&&!tiene('club_fisio');});
  caso('en Fácil salen los seis que no salían', ()=>{corredor({gameMode:'facil',money:60000,totalCareerKm:5000,ranking:1,specRanking:1,year:13,careerHistory:Array.from({length:30},(_,i)=>fila(1+i%12,1))});ctx.checkAndUnlockAchievements();const f=['year_12','distance_5000','money_50k','spec_1','top_1','win_30'].filter(x=>!tiene(x));return [!f.length,f.join()];});
  caso('Ultratrail no da logros de Clásico, ni Canicross', ()=>{const v=['ultratrail','canicross'].map(m=>{corredor({gameMode:m,canicrossMode:m==='canicross',year:12,followers:20000,ut:{temporada:12,historial:[]}});ctx.checkAndUnlockAchievements(true);return G().unlockedAchievements.filter(id=>{const a=T.ACHIEVEMENTS.find(x=>x.id===id);return !a.mode;});}).flat();return [!v.length,v.join()];});
  caso('ayudar al lesionado cuenta; ceder el paso, no', ()=>{enSalida('sierra');for(let i=0;i<3;i++)ctx.resolveMidRaceEvent('rival_pass','give_way');const a=(G()._helpingCount||0);for(let i=0;i<3;i++)ctx.resolveMidRaceEvent('injured_runner','help');return [a===0&&G()._helpingCount===3,a+' '+G()._helpingCount];});
  caso('«Nunca te rindas»: diez seguidas, aunque un día abandonaras', ()=>{corredor({careerHistory:[{name:'x',year:1,dnf:true,pos:0},...Array.from({length:10},()=>fila(2,8))],raceAbandonedCount:1});ctx.checkAndUnlockAchievements();return tiene('no_abandon');});
  caso('«El regreso» es ganar después de la lesión, no antes', ()=>{const les=[{type:'rotura',race:'Otra',year:2}];corredor({careerHistory:[fila(1,1)],injuryHistory:les});ctx.checkAndUnlockAchievements();const a=tiene('comeback');enMeta(1,{injuryHistory:les});return !a&&tiene('comeback');});
  caso('«Renovación»: firmar otra vez con quien cumpliste', ()=>{corredor({year:3,sponsorsAcabados:{x1:2}});ctx.firmaSponsor('ropa',{id:'x1',duration:1});return G()._sponsorRenewals===1;});
  caso('el año del logro es el del modo', ()=>{corredor({gameMode:'canicross',canicrossMode:true,cnSeason:5});ctx.checkAndUnlockAchievements();const m=Object.values(G().achievementMeta);return [m.length&&m.every(x=>x.year===5),JSON.stringify(m)];});
  caso('en el navegador queda la dificultad más alta', ()=>{T.LS.del('globalAchs');corredor({gameMode:'facil',followers:2000});ctx.checkAndUnlockAchievements();corredor({gameMode:'hardcore',followers:2000});avisos.length=0;ctx.checkAndUnlockAchievements();return [T.LS.json('globalAchs',{}).fame_1k.difficulty==='hardcore'&&!avisos.some(x=>/Logro/.test(x)),avisos.join()];});
  caso('Entrenador y Club tienen su pestaña', ()=>{corredor({screen:'achievements'});const x=texto();return /Entrenador/.test(x)&&/Club/.test(x);});
  caso('Exprés: responder a tiempo a todo se apunta, y dejarlo pasar también', ()=>{enMeta(1,{gameMode:'expres'});const g=enSalida('pinar',{gameMode:'expres'});g.xpRespuestas={bien:2,tarde:0};g.seg=5;g.time=100;g.rivals.forEach((x,i)=>{x.time=500+i;});ctx.finishRace();const a=tiene('xp_all_timed')&&tiene('xp_timed_perfect');const h=enSalida('pinar',{gameMode:'expres'});h.xpRespuestas={bien:0,tarde:2};h.seg=5;h.time=100;ctx.finishRace();return a&&tiene('joke_xp_slow');});
}

console.log('\n── RC-48 · Cada rival, su edad y su ranking ──');
{
  caso('la misma persona, la misma edad en todo el año, y un año más al siguiente', ()=>{const g=enSalida('junio',{ranking:20});const v={};for(let y=0;y<3;y++){for(let i=0;i<6;i++){g._raceInitialized=false;ctx.initRace();g.rivals.forEach(r=>{(v[r.name]=v[r.name]||{})[g.year]=[...(v[r.name][g.year]||[]),r.age];});}g.year++;}
    const mal=Object.values(v).filter(x=>{const e=Object.entries(x);return e.some(([,l])=>new Set(l).size>1)||e.some(([y,l],i)=>i&&l[0]-e[i-1][1][0]!==y-e[i-1][0]);});return [!mal.length,JSON.stringify(mal[0])];});
  caso('su ranking se mueve, pero no salta', ()=>{const g=enSalida('junio',{ranking:20});let mal=0,n=0;const a={};for(let i=0;i<20;i++){g._raceInitialized=false;ctx.initRace();g.rivals.forEach(r=>{if(a[r.name]){n++;if(Math.abs(a[r.name]-r.ranking)>Math.max(12,a[r.name]*0.1))mal++;}a[r.name]=r.ranking;});if(new Set(g.rivals.map(r=>r.ranking)).size!==14||g.rivals.some(r=>r.ranking===g.ranking))mal+=100;}return [mal<=n*0.03,mal+' de '+n];});
}

console.log('\n── RC-71 · Tiempo, suelo, mes y sitio ──');
{
  const dias=(id,n=500)=>{const L=[];for(let i=0;i<n;i++){const g=enSalida(id);L.push({w:g.weather,c:g.clima,s:g.terrainCondition.id,d:g.dayCondition?.id});}return L;};
  const D=Object.fromEntries(todas().map(r=>[r.id,dias(r.id,150)]));
  const mal=f=>Object.entries(D).filter(([id,L])=>L.some(x=>f(x,todas().find(r=>r.id===id)))).map(([id])=>id);
  caso('nunca sol con nieve ni con barro', ()=>{const m=mal(x=>x.w==='soleado'&&['nieve','barro'].includes(x.s));return [!m.length,m.join()];});
  caso('ni nieve en verano ni calor en invierno', ()=>{const m=mal((x,r)=>([6,7,8].includes(r.month)&&x.s==='nieve')||([12,1,2].includes(r.month)&&(x.c==='calor'||x.d==='calor_extra')));return [!m.length,m.join()];});
  caso('en noviembre, a gran altura, nieva', ()=>{const n=D.monteperdido.filter(x=>x.s==='nieve').length/150;return [n>0.15&&n<0.7,n];});
  caso('un día extremo dice de qué', ()=>{const m=mal(x=>x.w==='extremo'&&!['calor','nevada','temporal'].includes(x.c));const g=enSalida('febrero',{});Object.assign(g,{weather:'extremo',clima:'nevada',screen:'preRace'});const x=texto();return [!m.length&&/Nieva/.test(x)&&!/hidratación crítica/.test(x),m.join()+x.slice(0,300)];});
  caso('y el porcentaje que dice es el que gasta', ()=>{const g=enSalida('sierra');const ec=c=>{Object.assign(g,{weather:c?'extremo':'nublado',clima:c});return ctx.calcPaceCosts('allout',g.selectedRaces[0].segs[1],['allout']).ec;};const a=ec(null),b=ec('temporal');Object.assign(g,{screen:'preRace'});const p=+texto().match(/[Gg]astas un (\d+) %/)[1];return [Math.abs(b/a-1-p/100)<0.03,(b/a).toFixed(2)+' '+p];});
  // Los eventos, en su tramo: se corren carreras enteras y se mira dónde sale cada uno
  const S=require('./simula-clasico.js'),vis={};
  const pide={endless_climb:e=>e.antes==='climb',xn_endless_climb:e=>e.antes==='climb',xp_slippery:e=>e.antes==='descent',xp_last_descent:e=>e.sigue==='descent',xp_climb_attack:e=>e.sigue==='climb'&&e.yo>0,xn_terrain_bump:e=>e.antes==='descent',ankle_mud:e=>e.antes==='descent',
    xn_public_final:e=>e.pct>=0.8,xp_rival:e=>e.yo>0,xn_rival_position:e=>e.yo>0,frozen_hands:e=>![6,7,8].includes(e.mes),temp_change:e=>![5,6,7,8,9].includes(e.mes),rival_pass:e=>e.yo<e.n-1};
  const real=S.ctx.checkMidRaceEvents,fuera={};
  S.ctx.checkMidRaceEvents=(...a)=>{const ev=real(...a);if(ev){const g=S.T.getG(),segs=g.selectedRaces[g.currentRaceIdx].segs,c=S.ctx.computeLiveClass(),e={antes:segs[g.seg-1]?.type,sigue:segs[g.seg]?.type,pct:segs.slice(0,g.seg).reduce((a,s)=>a+s.km,0)/g.selectedRaces[0].km,mes:g.selectedRaces[0].month,yo:c.findIndex(x=>x.me),n:c.length};
    vis[ev.id]=(vis[ev.id]||0)+1;if(pide[ev.id]&&!pide[ev.id](e))fuera[ev.id]=(fuera[ev.id]||0)+1;}return ev;};
  for(const m of ['medio','expres'])for(const r of todas().filter(x=>x.id!=='copa_clubes'))for(let i=1;i<=25;i++){semilla(S.ctx,i);S.nueva(r.id,m,60,60,3,{followers:900,bodyLoad:i%3?30:80});S.corre({});}
  S.ctx.checkMidRaceEvents=real;
  caso('ningún evento sale donde no puede pasar', ()=>[!Object.keys(fuera).length,JSON.stringify(fuera)]);
  // los que piden club, marca, rival o haber ganado aquí se miran en tests/eventos.js
  const PIDEN=/^c_(rival_sentado|companero|equipos|camiseta|aqui_rompiste|aqui_ganaste)$/;
  caso('y todos siguen saliendo alguna vez', ()=>{const f=[...Object.keys(T.CLASSIC_MID_RACE_EVENTS),...T.EXPRESS_TIMED_EVENTS.map(e=>e.id),...T.EXPRESS_NARRATIVE_EVENTS.map(e=>e.id)].filter(id=>!vis[id]&&!PIDEN.test(id));return [f.length<=5,f.join()+' · '+JSON.stringify(vis)];});
}

console.log('\n── RC-96 y decisión 7 · Cada opción gana en algo ──');
{
  // Se ejecuta cada opción muchas veces y se compara de media: ninguna puede ser peor o igual en todo que otra
  const ejes=(g,a)=>({tiempo:a.time-g.time,energia:g.runner.energy-a.e,agua:g.runner.hydration-a.h,piernas:g.runner.legs-a.l,seguidores:(g.followers-a.f)/20,mental:ctx.getEffStat('mental')-a.m,velocidad:ctx.getEffStat('velocidad')-a.v,subida:ctx.getEffStat('subida')-a.s,bajada:ctx.getEffStat('bajada')-a.b,gel:-(g.gelsUsed||0)*5,fondo:ctx.getEffStat('resistencia')-a.r,seco:g.stormProtected?3:0,sano:g.injuryType?-20:0,fama:(g._sabotageCount?-1:0)});
  const media=(ev,op,o)=>{const S={};const N=120;for(let i=0;i<N;i++){const g=enSalida('sierra',{gameMode:/^x[pn]_/.test(ev.id)?'expres':'medio',followers:1000,bodyLoad:o.carga});Object.assign(g.runner,{energy:o.r,hydration:o.r,legs:o.r});if(o.mental)g.runner.stats.mental=o.mental;g.time=10000;g.gelsCarried=3;g.gelsUsed=0;g.weather='nublado';g.injuryType=null;g.seg=i%2;   // lo que viene, llano o subida
      const a={time:g.time,e:g.runner.energy,h:g.runner.hydration,l:g.runner.legs,f:g.followers,m:ctx.getEffStat('mental'),v:ctx.getEffStat('velocidad'),s:ctx.getEffStat('subida'),b:ctx.getEffStat('bajada'),r:ctx.getEffStat('resistencia')};ctx.resolveMidRaceEvent(ev.id,op.id);for(const [k,v] of Object.entries(ejes(g,a)))S[k]=(S[k]||0)+v/N;}return S;};
  enSalida('sierra');G().gelsCarried=3;
  const eventos=[...Object.values(T.CLASSIC_MID_RACE_EVENTS).map(c=>c.build(c.scenarios?{scenario:c.scenarios[0]}:undefined)),...T.EXPRESS_TIMED_EVENTS,...T.EXPRESS_NARRATIVE_EVENTS];
  const malas=[];
  for(const ev of eventos){const M=ev.choices.map(op=>[media(ev,op,{r:60,carga:30}),media(ev,op,{r:32,carga:85}),media(ev,op,{r:60,carga:30,mental:95})]);
    ev.choices.forEach((op,i)=>{const peor=(x,y)=>Object.keys(x).every(k=>x[k]<=y[k]+0.35);   // en ninguno de los tres estados: con fuerzas, sin ellas y con la cabeza a 95
      ev.choices.forEach((q,j)=>{if(i!==j&&M[i].every((x,k)=>peor(x,M[j][k])))malas.push(ev.id+': '+op.id+' < '+q.id);});});}
  caso('en carrera, ninguna es peor en todo que otra', ()=>[!malas.length,malas.join(' · ')]);
  caso('en el Club, tampoco', ()=>{const v=o=>({rep:o.repDelta||0,soc:o.sociosDelta||0,coh:o.cohesionDelta||0,din:(o.income||0)-(o.cost||0)-(o.sueldo||0)*12+(o.recorte||0)*2000,gente:(o.entra?1:0)-(o.seVa?1:0),sueldo:o.entra?-1:0,patro:o.dejaPatro?-1:0,abre:o.abre?1:0});
    const m=T.CLUB_EVENTS.flatMap(e=>e.options.flatMap((o,i)=>e.options.filter((q,j)=>j!==i&&Object.keys(v(o)).every(k=>v(o)[k]<=v(q)[k])).map(()=>e.id+': '+o.text)));return [!m.length,m.join(' · ')];});
  caso('engañar: te pillan tres de cada diez veces, y sale mal', ()=>{let p=0,mal=0;const N=1500;for(let i=0;i<N;i++){const g=enSalida('pinar',{followers:1000});g.time=9000;ctx.resolveMidRaceEvent('sabotage','deceive');const d=g.time-9000,f=g.followers-1000;if(d===600&&f===-400)p++;else if(d!==-300||f!==-150)mal++;}return [!mal&&p/N>0.26&&p/N<0.34,p/N+' '+mal];});
}

console.log('\n── RC-60 y decisión 10 · A cada quien, lo suyo ──');
{
  const EL=new Set('Adrián Aitor Alberto Álex Amets Ander Andoni Andrei Aritz Asier Bastien Beñat Bixente Carlos Clément Cody Damián Dani David Diego Duarte Ekaitz Eneko Erik Fermín Gaël Gaizka Gorka Guillem Haritz Hodei Hugo Ibon Ibón Iker Iñaki Íñigo Ismael Javi Javier Joan Jon Jonas Jordi Joseba Josu Julen Julien Kenta Kepa Loïc Lucas Manu Marc Martín Matteo Mikel Nil Oier Oriol Owen Pablo Patxi Pau Pedro Peio Peru Pol Quim Rafa Raúl Rhys Rubén Rui Sergi Sergio Stefan Sylvain Tanner Telmo Tiago Tom Tomás Tomàs Txomin Txus Unai Urtzi Wout Xabier Xavi Yeray Ibai Jokin Mattin Oihan Lander Biel Arnau Unax Théo Nino Maël Pietro Elia Caleb Wyatt Eli Nils Reto Haruto Ren Sota Jasper Wannes Lars Tane Finn Nikau Callum Rory Alfie'.split(' '));
  const gente=[...T.RIVALS_POOL,...T.COACH_ATHLETE_POOL,...T.LIFE_ATHLETE_POOL,...T.LIFE_EXTRA_ATHLETES,...T.CLUB_RUNNER_POOL,...T.CLUB_YOUTH_POOL,...T.BY_CORREDORES,...T.ULTRA_CORREDORES].flatMap(x=>[x.name,x.rivalName]).concat(T.COACH_PELOTON,T.BY_NOMBRES.map(x=>x[0]),T.CN_RIVAL_TEAMS.map(x=>x.human),T.CN_FILL_HUMANS,T.CLUB_NOMBRES.nombre,T.CLUBS.flatMap(c=>c.companions),Object.values(T.HIJOS_NOMBRES).flat(2)).filter(Boolean);
  caso('de todos los nombres se sabe si es él o ella', ()=>{const mal=[...new Set(gente.map(n=>n.split(' ')[0]))].filter(n=>ctx.esElla(n)===EL.has(n));return [!mal.length,'apuntar en NOMBRES_ELLA (constants.js) o en EL (aquí): '+mal.join()];});
  caso('una atleta, en femenino; un atleta, en masculino', ()=>{const v=id=>{T.setG(T.freshState());Object.assign(G(),{gameMode:'coach',coachPool:copia(T.COACH_ATHLETE_POOL)});G().runner.name='Bo';ctx.doCoachSelect(id);G().screen='coachHome';G().coachEmotionalState='quemado';return texto();};const a=v('leire'),b=v('jordi');return [/Quemada/.test(a)&&!/Quemado|lesionado/.test(a)&&/Quemado/.test(b)&&!/Quemada/.test(b),a.slice(0,400)];});
  caso('se pregunta al crear la partida, y se guarda', ()=>{corredor({screen:'intro'});const x=texto();G().runner.genero='f';ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [/Corredora/.test(x)&&G().runner.genero==='f',x.slice(0,200)];});
  caso('y se nota: «Montañera», «Entrenadora novata»', ()=>{const v=g=>{corredor({runner:{genero:g}});G().runner.specialty='montanero';G().screen='seasonStart';const a=texto();T.setG(T.freshState());G().runner.genero=g;G().gameMode='coach';ctx.renderCoachHub&&(G().screen='coachHub');return a+texto();};const f=v('f'),m=v('m');return [/Montañera/.test(f)&&/Entrenadora novata/.test(f)&&/Montañero/.test(m)&&/Entrenador novato/.test(m)&&!/montanero/.test(f+m),f.slice(0,300)];});
  caso('una perra, con sus cosas', ()=>ctx.gen('sol{o|a}',{name:'Lur',sex:'hembra'})==='sola'&&ctx.gen('{él|ella}',{name:'Lur',sexo:'macho'})==='él');
  caso('ninguna frase le habla en masculino a quien juega', ()=>{const src=Object.entries(sources()).filter(([f])=>!/^dev|novedades/.test(f)).map(([,s])=>s).join('\n');const m=src.match(/(llegas|sales|saldrás|vienes|vas|te notas) (tocado|fresco|cansado|cargado|entero|vacío|sereno|suelto|tranquilo|solo)\b|a ti mismo|contigo mismo|Ya estás inscrito/gi);return [!m,(m||[]).join(' · ')];});
}

console.log('\n── RC-61 a 63, RC-142 a 146, decisiones 9 y 12 · El mundo ──');
{
  const clas=todas(),src=Object.entries(sources()).filter(([f])=>f!=='save.js').map(([,s])=>s).join('\n');
  caso('cada carrera tiene un sitio, y se enseña', ()=>{const m=[...clas,...T.ULTRA_RACES,...T.CLUB_RACES].filter(r=>!r.location).map(r=>r.id);corredor({screen:'calendar',openQuarters:{cal:[1],mid:[],tab:[]}});const x=texto();return [!m.length&&/Castilla y León · Enero/.test(x),m.join()+x.slice(0,300)];});
  caso('ningún monte, pueblo ni río de verdad', ()=>{const m=src.match(/Monte Perdido|Pedraforca|Bagà|Berguedà|Gisclareny|Llobregat|Veleta|Aridane|Cumbre Vieja|Almanzora|Cogolludo|Fageda|Croscat|Ésera|Goierri|Sierra de Leire|Montagne/g);return [!m,(m||[]).join()];});
  caso('quien sale y llega al mismo pueblo, llega a la misma altura', ()=>{const arriba=['agosto','sm2','st1','st2','st3'],m=clas.filter(r=>!arriba.includes(r.id)).filter(r=>r.segs.reduce((a,s)=>a+s.gain,0)!==0).map(r=>r.id);return [!m.length,m.join()];});
  caso('y ninguna bajada es un precipicio', ()=>{const m=clas.flatMap(r=>r.segs.filter(s=>-s.gain/s.km>350).map(s=>r.id+' '+s.name));return [!m.length,m.join()];});
  caso('un nombre completo, una sola persona', ()=>{const L=[T.CLUB_RUNNER_POOL.map(x=>x.name),T.CLUB_YOUTH_POOL.map(x=>x.name),T.CN_RIVAL_TEAMS.map(x=>x.human),T.BY_CORREDORES.map(x=>x.name),T.BY_NOMBRES.map(x=>x[0]),T.COACH_ATHLETE_POOL.map(x=>x.name),T.LIFE_ATHLETE_POOL.map(x=>x.name),T.LIFE_EXTRA_ATHLETES.map(x=>x.name),T.ULTRA_CORREDORES.map(x=>x.name),T.RIVALS_POOL.map(x=>x.name)].flat(),m=L.filter((n,i)=>L.indexOf(n)!==i);return [!m.length,m.join()];});
  caso('ni gente ni marcas conocidas', ()=>{const m=src.match(/Puigcercós|Marc Puig\b|Freemotion|Vertix|Lab Nutrition|Alpina Elite/g);return [!m,(m||[]).join()];});
  caso('«Maratón» es de 42, «Ultra» pasa de ahí', ()=>{const m=[...clas,...T.CLUB_RACES,...T.ULTRA_RACES].filter(r=>/Marat[oó]n|Marathon/.test(r.name)&&(r.km<42||r.km>45)||/^Ultra /.test(r.name)&&r.km<42).map(r=>r.name+' '+r.km);return [!m.length,m.join()];});
  caso('nadie sube a un nivel que su nombre no dice', ()=>{const m=clas.filter(r=>/Nacional/.test(r.name)&&r.tier!=='nacional'&&r.tier!=='elite');return [!m.length,m.map(r=>r.name).join()];});
}
t.done('LA HISTORIA CUADRA');
