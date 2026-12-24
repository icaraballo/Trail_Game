// ── js/club.js ──────────────────────────────────────────────
// Modo Club (gestión de club como mánager): G.clubModeData.
// Extraído de js/coach.js el 2026-09-04 (split club.js/coach.js).
// No confundir con el sistema de club de Clásico (G.club/CLUBS,
// bonus de entrenamiento), que vive en js/render-clasico.js y js/state.js.
// v118 (tanda 5 de la revisión de la v113): primero las cuentas, sin pantalla; después lo que pasa en
// una temporada; al final, las pantallas. Las cifras están en constants.js y se miden con
// tests/simula-club.js.

// ── Cuentas ────────────────────────────────────────────────────────────────
// El nivel pide reputación y socios (v118). Vale para el club y para las cifras de un cierre.
function clubNivel(d){return [...CLUB_LEVELS].reverse().find(l=>(d.reputacion??0)>=l.repReq&&(d.socios??0)>=l.sociosReq)||CLUB_LEVELS[0];}
function clubSiguienteNivel(d){return CLUB_LEVELS[CLUB_LEVELS.indexOf(clubNivel(d))+1]||null;}
function clubFil(d){return CLUB_FILOSOFIAS[d.filosofia]||{};}
function clubMax(d){return d.instalaciones&&d.instalaciones.residencia?CLUB_PLANTILLA.conResidencia:CLUB_PLANTILLA.max;}
function clubTodos(d){return [...(d.plantilla||[]),...(d.cantera||[])];}
const entre=(v,min,max)=>Math.max(min,Math.min(max,v));

// Los que hoy tendría apuntados cada carrera: sin quien se ha ido y solo si está abierta (RC-69, v118)
function clubAbierta(race,d){return d.abreExtra===race.id||((race.repReq||0)<=(d.reputacion??0)&&(race.sociosReq||0)<=(d.socios??0));}
function clubApuntados(race,d){
  if(!clubAbierta(race,d))return [];
  const ids=(d.calAssignments||{})[race.id]||[];
  return clubTodos(d).filter(r=>ids.includes(r.id));
}
function clubInscripciones(d){return CLUB_RACES.reduce((s,r)=>s+(r.cost||0)*clubApuntados(r,d).length,0);}

// RC-07 (v118): correrlo todo cansa. Carreras que cada uno aguanta al año sin rendir menos.
function clubAguante(d){return CLUB_CANSANCIO.gratis+(d.staff&&d.staff.fisio?CLUB_STAFF_TYPES.fisio.aguante:0)+(clubFil(d).aguante||0);}
// Cuántas lleva cada uno antes de esta, por fecha
function clubLleva(d,raceId){
  const n={};
  for(const r of CLUB_RACES){if(r.id===raceId)break;clubApuntados(r,d).forEach(x=>{n[x.id]=(n[x.id]||0)+1;});}
  return n;
}
function clubCansancio(d,llevadas){return Math.max(0,(llevadas||0)+1-clubAguante(d));}

function clubLeVa(runner,race){return ((CLUB_PERFILES[race.perfil]||CLUB_PERFILES.mixta).bono[runner.spec]||0)>=4;}
// Rendimiento de un corredor en una carrera, sin el azar del día
function clubRendimiento(runner,race,d,llevadas){
  const s=runner.stats,p=CLUB_PERFILES[race.perfil]||CLUB_PERFILES.mixta;
  let base=Object.entries(p.pesos).reduce((a,[k,w])=>a+(s[k]||0)*w,0);
  // C8 Rol
  const role=CLUB_ROLES[runner.role||'normal']||CLUB_ROLES.normal;
  base+=p.bono[runner.spec]||0;
  // v118: el Especialista, solo donde es especialista. Daba +10 en todo y hacerlos a todos era lo único
  // sensato. El +6 en un club mixto no salía nunca (D-27).
  if(!role.specBonus)base+=role.perfBonus||0;
  else if(clubLeVa(runner,race))base+=role.perfBonus+(d.specialty==='mixto'?3:runner.spec===d.specialty?6:0);
  base+=d._monthlyFocusBonus||0;   // plan de la temporada: «Resultados»
  // C9 Filosofía
  const fil=clubFil(d);
  if(fil.specBonus&&runner.spec===fil.specBonus)base+=5;
  if(fil.raceBonus&&fil.raceBonus.includes(race.tier))base+=3;
  // C6 Cohesión: ±10 % (RC-32, v118: con 0 contaba como 50)
  base*=1+((d.cohesion??50)-50)/500;
  if(d.staff&&d.staff.entrenador)base+=CLUB_STAFF_TYPES.entrenador.perfBonus;
  if(d.instalaciones&&d.instalaciones.gimnasio)base+=CLUB_OBRAS.gimnasio.perfBonus;
  return base-clubCansancio(d,llevadas)*CLUB_CANSANCIO.porCarrera;
}
// RC-24 (v118): riesgo de no terminar, el mismo que enseña el calendario
function clubRiesgo(runner,race,d,llevadas){
  const A=CLUB_ABANDONO;
  const r=A.base+race.km*A.porKm+clubCansancio(d,llevadas)*A.cansancio+(runner.age>=A.edad?A.porEdad:0);
  const menos=(1-(d.staff&&d.staff.fisio?CLUB_STAFF_TYPES.fisio.injuryReduction:0))
    *(1-(d.instalaciones&&d.instalaciones.clinica?CLUB_OBRAS.clinica.injuryReduction:0))*(1-(clubFil(d).injuryReduction||0));
  return Math.min(A.max,r)*menos;
}

// Una carrera con todos los del club a la vez. RC-07 (v118): el pelotón es el mismo para todos, así que
// quedan en puestos distintos, y la carrera paga un premio al club: el de su mejor puesto.
// El modelo de cada rival es el de T21 (v83): fuerza media y dispersión según el nivel.
function clubCorre(race,runners,d,llevan){
  const field=CLUB_TIER_FIELD[race.tier||'local']||CLUB_TIER_FIELD.local;
  const dios=!!window.devGod?.('club');   // modo desarrollador, ver js/devmode.js
  const rivales=[];
  for(let i=0;i<field.rivals;i++){const u=entre(Math.random(),1e-6,1-1e-6);rivales.push(field.mean+field.k*Math.log(u/(1-u)));}
  const res=runners.map(runner=>{
    const n=(llevan||{})[runner.id]||0;
    const perf=dios?98:entre(clubRendimiento(runner,race,d,n)+Math.random()*16-8,10,98);
    let dnf=!dios&&Math.random()<clubRiesgo(runner,race,d,n);
    // DEV: abandono armado desde el panel. Gana al modo dios si están los dos.
    const devDnf=window.devPeek?.('clubDnf');
    if(devDnf!==undefined&&(devDnf==='*'||devDnf===runner.id)){window.devTake('clubDnf');dnf=true;}
    return {race,runner,perf,dnf,pos:99,prize:0,rivals:field.rivals};
  });
  const llegan=res.filter(r=>!r.dnf).sort((a,b)=>b.perf-a.perf);
  llegan.forEach((r,i)=>{r.pos=1+i+(dios?0:rivales.filter(x=>x>r.perf).length);});
  if(llegan[0]){const p=llegan[0].pos;llegan[0].prize=Math.round((race.prize||0)*(p===1?1:p===2?0.6:p===3?0.4:0));}
  // La fuerza se guarda redondeada: para comparar ya no hace falta
  res.forEach(r=>{r.perf=Math.round(r.perf);r.de=field.rivals+runners.length;});
  return res;
}
// Un corredor solo
function simClubRace(runner,race,clubData){return clubCorre(race,[runner],clubData||G.clubModeData||{})[0];}

// Reputación que dan los resultados: cada carrera una vez, por el mejor puesto, y con el techo de su nivel
function clubRepResultados(results,repInicial){
  let rep=repInicial,suma=0;
  const mejor={};
  results.filter(r=>!r.dnf).forEach(r=>{if(!mejor[r.race.id]||r.pos<mejor[r.race.id].pos)mejor[r.race.id]=r;});
  Object.values(mejor).forEach(r=>{
    const pts=r.pos===1?CLUB_REP.gana:r.pos<=3?CLUB_REP.podio:r.pos<=10?CLUB_REP.top10:0;
    const v=Math.max(0,Math.min(pts,(CLUB_REP.techo[r.race.tier]??100)-rep,CLUB_REP.max-suma));
    rep+=v;suma+=v;
  });
  return suma;
}

// v111: potencial de quien entra en la plantilla sin tenerlo (el atleta de Carrera de Vida). Los
// atletas de vida traen otra escala; los de Entrenador, ninguna: se saca de la edad. Y nunca por
// debajo de lo que ya corre, que el techo de cada potencial (88 y 82) le quitaría puntos.
const CLUB_POTENTIALS=['alto','medio','bajo'];
const CLUB_TOPE={alto:95,medio:88,bajo:82};
function clubPotentialOf(a){
  const top=Math.max(0,...Object.values(a.stats||a.currentStats||a.baseStats||{}).map(v=>Number(v)||0));
  if(CLUB_POTENTIALS.includes(a.potential))return a.potential;
  if(a.potential==='bruto'||a.potential==='talento_oculto'||top>88)return 'alto';
  if(a.potential==='prometedor'||top>82)return 'medio';
  const edad=Number(a.age)||26;
  return edad<=24?'alto':edad<=31?'medio':'bajo';
}
// D-31 (v118): el mismo techo en todas partes. Los entrenos llegaban a 95 y el cierre los recortaba.
function clubSube(r,k,n){r.stats[k]=entre((r.stats[k]??40)+n,10,Math.max(CLUB_TOPE[r.potential]||88,n>0?r.stats[k]??40:0));}

function clubMonthlyWage(){
  const d=G.clubModeData;if(!d)return 0;
  return clubTodos(d).reduce((s,r)=>s+(r.currentSalary||r.salary),0);   // v118: los canteranos también cobran
}
function clubStaffAnual(d){
  const mes=Object.keys(d.staff||{}).reduce((s,k)=>s+(CLUB_STAFF_TYPES[k]?CLUB_STAFF_TYPES[k].costMonth:0),0);
  return Math.round(mes*12*(1-(d.recorteStaff||0)));
}
function clubCuotas(d){return Math.round(d.socios*CLUB_SOCIO_FEE*12*(clubFil(d).socioBonus||1));}
// RC-25 (v118): los de marketing y la oficina de prensa también se frenan
function clubSociosMarketing(d){
  const mes=(d.staff&&d.staff.marketing?CLUB_STAFF_TYPES.marketing.sociosPerMonth:0)+(d.instalaciones&&d.instalaciones.marketingHQ?CLUB_OBRAS.marketingHQ.sociosPerMonth:0);
  return Math.round(mes*12*Math.max(0,1-d.socios/CLUB_SOCIOS_TECHO_MKT));
}
// Previsión del año con lo que hay hoy: la usan el hub y la barra de arriba (RC-39, v115)
function clubPrevision(d){
  const sueldos=clubMonthlyWage()*12,staff=clubStaffAnual(d),cuotas=clubCuotas(d),inscripciones=clubInscripciones(d);
  const patrocinio=Math.round((d.clubSponsors||[]).reduce((s,sp)=>s+(sp.monthlyIncome||0),0)*12*CLUB_SPONSOR_SPLIT.base);   // v96: previsión con el 60 % fijo
  return {sueldos,staff,patrocinio,cuotas,inscripciones,neto:cuotas+patrocinio-sueldos-staff-inscripciones};
}

// v96 · Recompensa o penalización del objetivo de temporada (CLUB_OBJECTIVES): la enseña el balance y
// la aplica el cierre, una sola vez.
function clubObjectiveDeltas(d){
  const obj=d&&d.seasonObjective;
  if(!obj)return {rep:0,socios:0,cohesion:0};
  const r=(d.seasonObjectiveMet===true?obj.reward:obj.penalty)||{};
  return {rep:r.rep||0,socios:r.socios||0,cohesion:r.cohesion||0};
}
// v98 · Las cuentas del cierre, fuera de la pantalla y sin tocar nada. RC-124 (v118): dan también cómo
// queda el club (`fin`), y lo mismo enseña el balance que aplica doClubNextSeason().
// Lo que se paga es lo que había al simular (d.cuentas, RC-64).
function clubSeasonClosing(d){
  const results=d.seasonResults||[],cta=d.cuentas||{};
  const llegan=results.filter(r=>!r.dnf);
  const podiums=llegan.filter(r=>r.pos<=3).length,top10=llegan.filter(r=>r.pos<=10).length,wins=llegan.filter(r=>r.pos===1).length;
  const dnfs=results.length-llegan.length;
  const totalPrize=results.reduce((s,r)=>s+(r.prize||0),0);
  const sponsorIncome=(d.sponsorOutcomes||[]).reduce((s,o)=>s+(o.base||0)+(o.bonus||0),0);
  const raceCosts=results.reduce((s,r)=>s+(r.race?.cost||0),0);
  const wages=cta.sueldos??clubMonthlyWage()*12,staffCost=cta.staff??clubStaffAnual(d),socioIncome=clubCuotas(d);
  // v96: premios, inscripciones y sponsors ya entraron al simular. netBalance es el año entero, para
  // enseñarlo; closing es lo que queda por aplicar.
  const netBalance=socioIncome+totalPrize+sponsorIncome-raceCosts-wages-staffCost;
  const closing=socioIncome-wages-staffCost;
  const socioGain=Math.round((podiums*2.5+top10+(d.reputacion/20))*Math.max(0,1-d.socios/CLUB_SOCIOS_SOFT_CAP));   // v96: techo blando
  const socioLoss=results.length===0?3:0,socioMkt=clubSociosMarketing(d);
  // Antes del objetivo: es con lo que se mira si se cumple
  const socios=entre(d.socios+socioGain-socioLoss+socioMkt,3,999),presupuesto=d.presupuesto+closing;
  const obj=clubObjectiveDeltas(d),rojo=presupuesto<0;
  return {participaciones:results.length,carreras:new Set(results.map(r=>r.race.id)).size,podiums,top10,wins,dnfs,totalPrize,staffCost,sponsorIncome,raceCosts,wages,
    socioIncome,netBalance,closing,socioGain,socioLoss,socioMkt,socios,reputacion:d.reputacion,presupuesto,obj,rojo,
    fin:{socios:entre(socios+obj.socios,3,999),reputacion:entre(d.reputacion+obj.rep,0,100),presupuesto,cohesion:entre(d.cohesion+obj.cohesion-(rojo?10:0),0,100)}};
}
// RC-67 (v118): el objetivo se mira con las cifras del cierre. La función se busca por su id (RC-40, v114).
function clubObjetivoCumplido(d){
  const def=d.seasonObjective&&CLUB_OBJECTIVES.find(o=>o.id===d.seasonObjective.id);
  return !!(def&&def.check(clubSeasonClosing({...d,seasonObjective:null}),d));
}

// ── Gente ──────────────────────────────────────────────────────────────────
// Se va del club por el motivo que sea: sale de la plantilla o de la cantera, del calendario, y no
// vuelve al mercado. RC-68 y RC-69 (v118): volvía más joven, y quien se iba seguía apuntado y pagando.
function clubQuita(d,id){
  const r=clubTodos(d).find(x=>x.id===id);if(!r)return null;
  d.plantilla=d.plantilla.filter(x=>x.id!==id);d.cantera=(d.cantera||[]).filter(x=>x.id!==id);
  Object.keys(d.calAssignments||{}).forEach(k=>{d.calAssignments[k]=(d.calAssignments[k]||[]).filter(x=>x!==id);});
  d.fuera=[...(d.fuera||[]),{id:r.id,name:r.name}];
  return r;
}
// D-34 (v118): hay dos Ander y dos Irati, y en el calendario salía solo el nombre
function clubNombre(r,d){
  const [n,...resto]=r.name.split(' ');
  return clubTodos(d).some(x=>x.id!==r.id&&x.name.split(' ')[0]===n)&&resto.length?`${n} ${resto[0][0]}.`:n;
}
const azarDe=a=>a[Math.floor(Math.random()*a.length)];
// Alguien nuevo, con nombre inventado que no se repita. Un club conocido atrae a gente mejor.
function clubGenera(d,{min,max,pot,spec}){
  const usados=new Set([...CLUB_RUNNER_POOL,...CLUB_YOUTH_POOL,...clubTodos(d),...(d.mercado||[]),...(d.juveniles||[]),...(d.fuera||[])].map(x=>x.name));
  let name='';for(let i=0;i<60&&(!name||usados.has(name));i++)name=azarDe(CLUB_NOMBRES.nombre)+' '+azarDe(CLUB_NOMBRES.apellido);
  const age=min+Math.floor(Math.random()*(max-min+1)),sp=spec||azarDe(['montanero','fondista','tecnico','todoterreno']);
  const potential=pot||(age<=25?'alto':age<=31?'medio':'bajo');
  const nivel=(age<=20?41:age<=26?51:57)+(age<=20?0:(d.reputacion??0)/9);
  const suyo={montanero:{subida:10,resistencia:1,velocidad:-5,bajada:-1},fondista:{resistencia:10,velocidad:-1,subida:-4,bajada:-5},tecnico:{bajada:10,velocidad:3,subida:-4,resistencia:-2},todoterreno:{}}[sp];
  const stats={};for(const k of ['resistencia','velocidad','subida','bajada'])stats[k]=entre(Math.round(nivel+(suyo[k]||0)+Math.random()*6-3),25,CLUB_TOPE[potential]-4);
  const media=Object.values(stats).reduce((a,b)=>a+b,0)/4;
  return {id:'n_'+name.toLowerCase().replace(/[^a-zñ]/g,'_'),name,flag:'🇪🇸',spec:sp,age,stats,potential,salary:Math.max(50,Math.round((media-36)*8/5)*5),bio:azarDe(CLUB_BIOS[sp])};
}
// RC-125 (v118): cuatro distintos cada temporada, y cumplen años mientras esperan. Eran siempre los
// primeros de la lista. La lista se guarda: recargar no la cambia.
function clubMercado(d){
  const t=(d.temporada||1)-1,fuera=new Set([...clubTodos(d),...(d.fuera||[])].map(x=>x.id));
  const pool=shuffle(CLUB_RUNNER_POOL.filter(r=>!fuera.has(r.id)&&r.age+t<=35)).slice(0,t<4?3:t<8?2:1).map(r=>{
    const mejora=Math.min(t,Math.max(0,28-r.age))*(r.potential==='alto'?2:r.potential==='medio'?1:0);
    const stats={};Object.keys(r.stats).forEach(k=>{stats[k]=Math.min(CLUB_TOPE[r.potential]-4,r.stats[k]+mejora);});
    return {...r,stats,age:r.age+t,salary:r.salary+mejora*6,bio:t>1?azarDe(CLUB_BIOS[r.spec]):r.bio};
  });
  const L=[...pool];
  while(L.length<4)L.push(clubGenera({...d,mercado:L},L.length%2?{min:21,max:25}:{min:26,max:31}));
  return L;
}
function clubJuveniles(d){
  const t=(d.temporada||1)-1,fuera=new Set([...clubTodos(d),...(d.fuera||[])].map(x=>x.id));
  const L=shuffle(CLUB_YOUTH_POOL.filter(r=>!fuera.has(r.id)&&r.age+t<=20)).slice(0,2).map(r=>({...r,stats:{...r.stats},age:r.age+t}));
  while(L.length<3)L.push(clubGenera({...d,juveniles:L},{min:17,max:19,pot:'alto'}));
  return L;
}
function clubFicha(d,r,role){return {...r,stats:{...r.stats},currentSalary:r.salary,role:role||'normal'};}

function initClubModeData(name,specialty,filosofia,archetype){
  const fil=filosofia||'montanero';
  // T115 (v84): el arquetipo filtra el pool por edad y potencial, y el sorteo
  // aleatorio evita que dos partidas con la misma especialidad sean idénticas
  // (antes: slice(0,3), siempre los mismos tres corredores).
  const arqId=CLUB_ARCHETYPES[archetype]?archetype:'equilibrado';
  const arq=CLUB_ARCHETYPES[arqId];
  const pick=(pool,n)=>shuffle([...pool]).slice(0,n);
  const fitsArq=r=>
    (arq.ageMax==null   || r.age<=arq.ageMax)&&
    (arq.ageMin==null   || r.age>=arq.ageMin)&&
    (arq.potential==null|| arq.potential.includes(r.potential));
  const caben=CLUB_RUNNER_POOL.filter(r=>(specialty==='mixto'||r.spec===specialty)&&fitsArq(r));
  // D-25 (v118): Cantera y Veteranos con especialidad tenían tres candidatos justos: siempre los mismos
  if(caben.length<=4&&specialty!=='mixto'){
    const nuevos=[];
    for(let i=0;i<3;i++)nuevos.push(clubGenera({plantilla:nuevos},{min:arq.ageMin||20,max:arq.ageMax||35,pot:arq.potential?azarDe(arq.potential):null,spec:specialty}));
    caben.push(...nuevos);
  }
  let sel=pick(caben,3);
  // Si no hay tres, se relaja primero la especialidad y solo después el arquetipo
  if(sel.length<3){
    const relax=CLUB_RUNNER_POOL.filter(r=>!sel.includes(r)&&fitsArq(r));
    sel=[...sel,...pick(relax,3-sel.length)];
  }
  const plantilla=sel.map(r=>clubFicha(null,r));
  // Asignar capitán al primero por defecto
  if(plantilla.length>0)plantilla[0].role='capitan';
  return{
    name, specialty, filosofia:fil, archetype:arqId,
    socios:arq.socios, reputacion:10, presupuesto:arq.presupuesto, temporada:1,
    cohesion:arq.cohesion,          // C6 moral grupal
    plantilla,
    calAssignments:{},              // C5+C10: {raceId:[runnerId,...]}
    seasonResults:[], pendingEvent:null,
    historial:[],
    instalaciones:{gimnasio:false,clinica:false,residencia:false,marketingHQ:false}, // C15
    staff:{},                       // C11: {fisio:true, entrenador:true, ...}
    clubSponsors:[],                // C13
    cantera:[],                     // C12
    seasonObjective:null,           // C18
    seasonObjectiveMet:null,
    rivalClubs:CLUB_RIVALES.map(r=>({...r})), // C14
    _monthlyFocusBonus:0,           // plan de la temporada, «Resultados»: +4 en carrera hasta el cierre
    seasonSimulated:false,
    redSeasons:0,                   // v96: temporadas seguidas cerrando con presupuesto negativo
    dissolved:false,                // v96: el club se disolvió tras CLUB_RED_SEASONS_MAX en rojo
    monthlyDecisionDone:false,      // v96: un plan por temporada
    sponsorOutcomes:[],             // v96: objetivo de cada sponsor, evaluado al simular
    // v118
    cuentas:null,                   // sueldos y staff del año, apuntados al simular (RC-64)
    mercado:[],juveniles:[],        // a quién se puede fichar esta temporada (RC-125)
    fuera:[],                       // quien se ha ido: no vuelve al mercado (RC-68)
    esperaSponsor:{},               // {id: temporada en la que se le puede volver a llamar} (RC-122)
    abreExtra:null,recorteStaff:0,  // lo que un evento cambia solo este año
    nivelInicio:0,                  // con qué nivel empezó la temporada (objetivo «Subir de nivel»)
    noticias:[],despedidas:[],      // lo que ha pasado al cerrar, para el hub, y quién se retira
    leyendas:[],ascensos:0,         // para el final: quién se retiró en el club y cuántos subieron de la cantera
    fin:null,finOferta:false,       // RC-74: 'elite' o 'quince' cuando el club se despide
  };
}
// Lo que se prepara al empezar cada temporada
function clubAbreTemporada(d){
  d.nivelInicio=CLUB_LEVELS.indexOf(clubNivel(d));
  d.mercado=clubMercado(d);d.juveniles=clubJuveniles(d);
  if(!d.pendingEvent)generateClubEvent();
  generateClubObjective();
}

function generateClubObjective(){
  const d=G.clubModeData;if(!d)return;
  const o=azarDe(CLUB_OBJECTIVES.filter(x=>x.cabe(d)));
  // Sin sus funciones, que al guardar se pierden (RC-40)
  d.seasonObjective={id:o.id,label:o.label,desc:o.desc,reward:o.reward,penalty:o.penalty};
  if(o.id==='subir_nivel'){const n=clubSiguienteNivel(d);d.seasonObjective.desc=`${n.label}: ${n.repReq} de reputación y ${n.sociosReq} socios.`;}
  d.seasonObjectiveMet=null;
}

// ── Eventos ────────────────────────────────────────────────────────────────
// RC-66 (v114): lo que no cuesta nada se puede hacer también en números rojos.
function clubSinFondos(d,coste){return (coste||0)>0&&coste>(d.presupuesto||0);}
// RC-65 y RC-69 (v118): a quién le pasa se decide aquí, con nombre, y se guarda en el evento. Devuelve
// null si no viene a cuento (nadie de sobra, sin sitio, sin patrocinadores…).
function clubPreparaEvento(def,d){
  const ev={id:def.id,quien:null,nuevo:null,patro:null},n={};
  const [a,b]=shuffle([...d.plantilla]);
  if(def.pide==='sitio'){if(d.plantilla.length>=clubMax(d))return null;ev.nuevo=clubGenera(d,{min:19,max:23,pot:'alto'});n.nuevo=ev.nuevo.name;n.edad=ev.nuevo.age;}
  if(def.pide==='dos'){if(!b)return null;ev.quien=a.id;n.quien=clubNombre(a,d);n.otro=clubNombre(b,d);}
  if(def.pide==='sobra'){if(d.plantilla.length<=CLUB_PLANTILLA.min)return null;ev.quien=a.id;n.quien=a.name;}
  if(def.pide==='patro'){const p=azarDe(d.clubSponsors||[]);if(!p)return null;ev.patro=p.id;n.patro=p.name;}
  if(def.pide==='sin_nacional'&&clubAbierta(CLUB_RACES.find(r=>r.id==='clr9'),d))return null;
  const pon=t=>t.replace(/\{(\w+)\}/g,(m,k)=>n[k]??m);
  ev.title=pon(def.title);
  ev.options=def.options.filter(o=>!o.recorte||Object.keys(d.staff||{}).length>0).map(o=>({...o,text:pon(o.text)}));
  return ev;
}
function generateClubEvent(){
  const d=G.clubModeData;if(!d||d.pendingEvent)return;
  if(Math.random()>=0.65)return;
  const coh=d.cohesion??50,rep=d.reputacion??0,presup=d.presupuesto??0;
  const peso=e=>e.tipo==='conflicto'&&d.staff&&d.staff.psicologo?CLUB_STAFF_TYPES.psicologo.menosConflictos:e.tipo==='medios'?clubFil(d).mediaBonus||1:1;
  let pool=CLUB_EVENTS.filter(e=>coh>=(e.minCohesion??0)&&coh<=(e.maxCohesion??100)&&rep>=(e.minRep??0)&&presup<=(e.maxPresupuesto??Infinity));
  while(pool.length){
    let x=Math.random()*pool.reduce((s,e)=>s+peso(e),0),def=pool[pool.length-1];
    for(const e of pool){x-=peso(e);if(x<0){def=e;break;}}
    const ev=clubPreparaEvento(def,d);
    if(ev){d.pendingEvent=ev;return;}
    pool=pool.filter(e=>e!==def);
  }
}
// Todo lo que hace una opción, dicho antes de tocarla (RC-69, v118)
function clubEfectos(o,ev,d){
  const q=clubTodos(d).find(r=>r.id===ev.quien),nom=q?esc(clubNombre(q,d)):'',p=(d.clubSponsors||[]).find(s=>s.id===ev.patro);
  const v=(x,t)=>x>0?`<span class="pz-mas">+${x} ${t}</span>`:x<0?`<span class="pz-menos">−${-x} ${t}</span>`:'';
  const L=[v(o.repDelta,'de reputación'),v(o.sociosDelta,Math.abs(o.sociosDelta)===1?'socio':'socios'),v(o.cohesionDelta,'de cohesión'),
    o.cost?`<span class="pz-menos">${fmtEur(-o.cost)}</span>`:'',o.income?`<span class="pz-mas">${fmtEur(o.income,true)}</span>`:'',
    o.sueldo?`<span class="pz-menos">+€${o.sueldo}/mes a ${nom}</span>`:'',
    o.seVa===true?`<span class="pz-menos">${nom} se va</span>`:o.seVa?`<span class="pz-menos">${Math.round(o.seVa*100)} % de que ${nom} se vaya</span>`:'',
    o.entra&&ev.nuevo?`<span class="pz-mas">entra en la plantilla</span> · <span class="pz-menos">€${ev.nuevo.salary}/mes</span>`:'',
    o.dejaPatro&&p?`<span class="pz-menos">pierdes €${p.monthlyIncome}/mes</span>`:'',
    o.recorte?`<span class="pz-mas">el staff cuesta un ${Math.round(o.recorte*100)} % menos este año</span>`:'',
    o.abre?`<span class="pz-mas">se abre esa carrera este año</span>`:''].filter(Boolean);
  return L.length?L.join(' · '):'Sin efecto';
}
window.doClubEvent=idx=>{
  const d=G.clubModeData;if(!d||!d.pendingEvent)return;
  const ev=d.pendingEvent,opt=ev.options[idx];if(!opt)return;
  if(clubSinFondos(d,opt.cost)){showToast('Sin fondos para esa opción');return;}
  let aviso='Decidido';
  if(opt.repDelta)d.reputacion=entre((d.reputacion??0)+opt.repDelta,0,100);
  if(opt.sociosDelta)d.socios=entre((d.socios??8)+opt.sociosDelta,3,999);
  if(opt.cohesionDelta)d.cohesion=entre((d.cohesion??50)+opt.cohesionDelta,0,100);
  // RC-42 (v114): sin suelo en 0. Con él, cualquier evento con dinero borraba la deuda entera.
  d.presupuesto=(d.presupuesto||0)-Math.round(opt.cost||0)+Math.round(opt.income||0);
  if(opt.entra&&ev.nuevo&&d.plantilla.length<clubMax(d)){d.plantilla.push(clubFicha(d,ev.nuevo));aviso=`${ev.nuevo.name} se une al club`;}
  if(opt.abre)d.abreExtra=opt.abre;
  if(opt.recorte)d.recorteStaff=opt.recorte;
  if(opt.dejaPatro)d.clubSponsors=(d.clubSponsors||[]).filter(s=>s.id!==ev.patro);
  const r=clubTodos(d).find(x=>x.id===ev.quien);
  if(r&&opt.sueldo){r.currentSalary=(r.currentSalary||r.salary)+opt.sueldo;aviso=`${r.name}: +€${opt.sueldo}/mes`;}
  if(r&&opt.seVa){
    if(opt.seVa===true||Math.random()<opt.seVa){clubQuita(d,r.id);aviso=`${r.name} deja el club`;}
    else aviso=`${r.name} se queda`;
  }
  showToast(aviso);
  d.pendingEvent=null;
  G.screen='clubHub';autoSave();render();
};

// ── La temporada ───────────────────────────────────────────────────────────
// RC-64 (v118): con la temporada corrida solo queda cerrarla. Se podía despedir al staff antes de pagarle.
function clubCorrida(d){
  if(!d.seasonSimulated)return false;
  showToast('La temporada ya está corrida: queda cerrar el balance');
  return true;
}
// v96 · Objetivos de los sponsors del club, con los resultados de verdad.
function clubSponsorObjectiveMet(sp,results,d){
  const devMet=window.devPeek?.('clubSponsorMet');   // DEV: resultado armado desde el panel
  if(devMet!==undefined)return devMet;
  const fin=(results||[]).filter(r=>!r.dnf);
  switch(sp.objKey){
    case 'top10x3': return fin.filter(r=>r.pos<=10).length>=3;
    case 'part5':   return (results||[]).length>=5;
    case 'no_dnf':  return (results||[]).length>0&&results.every(r=>!r.dnf);
    case 'podio1':  return fin.some(r=>r.pos<=3);
    case 'top5nat': return fin.some(r=>r.pos<=5&&['nacional','elite'].includes(r.race?.tier));
    case 'socios50':return (d.socios||0)>=50;
    default:        return true;
  }
}
window.doClubSimulateSeason=()=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  // RC-69 (v118): no contestar salía siempre a cuenta
  if(d.pendingEvent){showToast('Antes hay algo que contestar');G.screen='clubEvent';render();return;}
  const results=[],llevan={};
  // Se corren por fecha; el cansancio cuenta las que lleva cada uno
  CLUB_RACES.forEach(race=>{
    const van=clubApuntados(race,d);if(!van.length)return;
    d.presupuesto-=(race.cost||0)*van.length;
    clubCorre(race,van,d,llevan).forEach(r=>{d.presupuesto+=r.prize;results.push(r);llevan[r.runner.id]=(llevan[r.runner.id]||0)+1;});
  });
  const repAntes=d.reputacion??0;
  d.seasonResults=results;d.seasonSimulated=true;
  d.cuentas={sueldos:clubMonthlyWage()*12,staff:clubStaffAnual(d)};
  d.reputacion=entre(repAntes+clubRepResultados(results,repAntes),0,100);

  // C6 Cohesión: sube con victorias, baja con DNFs
  const wins=results.filter(r=>r.pos===1&&!r.dnf).length;
  const dnfs=results.filter(r=>r.dnf).length;
  const capBonus=d.plantilla.some(r=>r.role==='capitan')?CLUB_ROLES.capitan.cohesionBonus:0;
  const staffPsi=d.staff&&d.staff.psicologo?CLUB_STAFF_TYPES.psicologo.cohesionBonus:0;
  d.cohesion=entre((d.cohesion??50)+wins*4-dnfs*6+capBonus+(clubFil(d).cohesionBonus||0)+staffPsi,0,100);

  // v96 · Sponsors con objetivo: se cobra el 60 % del contrato de la temporada y el
  // objetivo se evalúa con los resultados reales. Si se cumple entra el 40 % restante;
  // si no, −3 de reputación y el sponsor rescinde al cerrar (doClubNextSeason).
  d.sponsorOutcomes=(d.clubSponsors||[]).map(sp=>{
    const total=(sp.monthlyIncome||0)*12;
    const met=clubSponsorObjectiveMet(sp,results,d);
    const base=Math.round(total*CLUB_SPONSOR_SPLIT.base);
    const bonus=met?total-base:0;
    d.presupuesto+=base+bonus;
    if(!met)d.reputacion=Math.max(0,(d.reputacion||0)-CLUB_SPONSOR_SPLIT.failRep);
    return {id:sp.id,name:sp.name,objective:sp.objective,met,base,bonus};
  });
  window.devTake?.('clubSponsorMet');
  d.cuentas.reputacion=d.reputacion-repAntes;   // lo que han dado (o quitado) resultados y patrocinadores
  d.seasonObjectiveMet=d.seasonObjective?clubObjetivoCumplido(d):null;   // C18, con las cifras del cierre

  checkAndUnlockAchievements(); // CR-38 (v76)
  G.screen='clubSimulate';
  G._clubSimIdx=0;
  autoSave();   // v114: después de poner la pantalla, o se recargaba en el hub con los resultados sin ver
  render();
};

// C7 — Progresión según potencial y edad, y el cuerpo desde los 33 (RC-68, v118)
function clubCreceUno(r,d){
  const joven=r.age<=22,cantera=(d.cantera||[]).includes(r);   // RC-41 (v114): ser de la cantera es estar en ella
  const base=r.age>30?0:Math.max(0,(r.potential==='alto'?(joven?4:3):r.potential==='medio'?2:0)-(r.age>27?1:0));
  const coef=(cantera||joven||(r.role==='promesa'&&r.age<CLUB_PROMESA_EDAD)?CLUB_ROLES.promesa.growthBonus:1)*(d.staff&&d.staff.entrenador?CLUB_STAFF_TYPES.entrenador.growthBonus:1);
  const fil=clubFil(d);
  Object.keys(r.stats).forEach(k=>{
    let delta=Math.round(Math.floor(Math.random()*(base+1))*coef);
    if(k===fil.statGrowthKey&&r.age<CLUB_DECLIVE_EDAD)delta+=1;   // Filosofía: extra en el stat clave
    if(r.age>=CLUB_DECLIVE_EDAD)delta-=Math.floor(Math.random()*(r.age-CLUB_DECLIVE_EDAD+2)*0.7);
    clubSube(r,k,delta);
  });
}
window.doClubNextSeason=()=>{
  const d=G.clubModeData;if(!d||d.dissolved||d.fin)return;
  const c=clubSeasonClosing(d),results=d.seasonResults||[],nota=(t,cl)=>d.noticias.push({t,cl:cl||''});
  d.noticias=[];d.despedidas=[];d.fuera=d.fuera||[];d.esperaSponsor=d.esperaSponsor||{};
  // CR-38 (v76): contador acumulado de objetivos cumplidos — logro cm_objective_3
  if(d.seasonObjectiveMet===true)G._clubObjectivesMet=(G._clubObjectivesMet||0)+1;
  // v96: el objetivo se aplica aquí, una sola vez (antes, al pintar el balance)
  Object.assign(d,c.fin);
  d.historial.push({temporada:d.temporada,socios:d.socios,reputacion:d.reputacion,presupuesto:d.presupuesto,cohesion:d.cohesion,wins:c.wins,podiums:c.podiums});
  if(G.carreraVida&&G.lifecyclePhase==='club'){G.year++;G.runner.age=(G.runner.age||25)+1;}   // RC-56 (v115)

  // v96 · Sponsors: el que falló su objetivo rescinde; a los evaluados que cumplieron les
  // baja una temporada de contrato, y al acabar vuelven a la lista de disponibles.
  d.clubSponsors=(d.clubSponsors||[]).filter(sp=>{
    const o=(d.sponsorOutcomes||[]).find(x=>x.id===sp.id);
    if(!o)return true;
    if(!o.met){d.esperaSponsor[sp.id]=d.temporada+1+CLUB_SPONSOR_REGLAS.espera;nota(`${sp.name} rescinde: no se cumplió su objetivo`,'menos');return false;}
    sp.seasonsLeft=(sp.seasonsLeft||sp.duration||1)-1;
    if(sp.seasonsLeft<=0){nota(`Termina el contrato con ${sp.name}. Puedes volver a firmarlo`);return false;}
    return true;
  });
  // v96 · Quiebra en cinco temporadas (decisión del 2026-09-15). Cuenta el presupuesto
  // FINAL negativo en temporadas seguidas, no el neto del año: un club que empieza con
  // capital puede perder dinero sin estar en rojo. cada una: −10 cohesión · 3.ª: fuera
  // el staff · 4.ª: se va el corredor más caro · 5.ª: el club se disuelve. Una temporada
  // cerrada en positivo pone el contador a cero.
  if(c.rojo){
    d.redSeasons=(d.redSeasons||0)+1;
    if(d.redSeasons>=CLUB_RED_SEASONS_MAX){d.dissolved=true;G.screen='clubDissolved';checkAndUnlockAchievements();autoSave();render();return;}
    nota(`Números rojos (${d.redSeasons} de ${CLUB_RED_SEASONS_MAX}): ${d.redSeasons<3?'los sueldos llegan tarde':'el vestuario lo nota'}. −10 de cohesión`,'menos');
    if(d.redSeasons>=3&&Object.keys(d.staff||{}).length){d.staff={};nota('No hay para pagar al staff: se van todos','menos');}
    if(d.redSeasons===4&&d.plantilla.length>1){
      const caro=d.plantilla.reduce((a,b)=>(b.currentSalary||b.salary)>(a.currentSalary||a.salary)?b:a);
      clubQuita(d,caro.id);nota(`${caro.name}, el sueldo más alto, se va del club`,'menos');
    }
  } else d.redSeasons=0;

  // Un año más para todos
  clubTodos(d).forEach(r=>{
    r.age=(r.age||20)+1;r.seasonsInClub=(r.seasonsInClub||0)+1;
    const suyos=results.filter(x=>x.runner&&x.runner.id===r.id);   // C1: historial de corredor
    r.careerWins=(r.careerWins||0)+suyos.filter(x=>x.pos===1&&!x.dnf).length;
    r.careerPodiums=(r.careerPodiums||0)+suyos.filter(x=>x.pos<=3&&!x.dnf).length;
    r.careerDnfs=(r.careerDnfs||0)+suyos.filter(x=>x.dnf).length;
    clubCreceUno(r,d);
    if(r.role==='promesa'&&r.age>=CLUB_PROMESA_EDAD){r.role='normal';nota(`${r.name} cumple ${r.age}: ya no es una promesa`);}
  });
  // RC-68 (v118): quien lo avisó, se retira; y quien puede, avisa. Corren un año sabiendo que es el último.
  d.plantilla.filter(r=>r.ultima).forEach(r=>{
    clubQuita(d,r.id);
    const adios={name:r.name,flag:r.flag,age:r.age,temporadas:r.seasonsInClub,wins:r.careerWins,podiums:r.careerPodiums,capitan:r.role==='capitan'};
    d.despedidas.push(adios);d.leyendas=[...(d.leyendas||[]),adios];
  });
  d.plantilla.forEach(r=>{if(!r.ultima&&Math.random()<(CLUB_RETIRO[Math.min(42,r.age+1)]||0)){r.ultima=true;nota(`${r.name}, ${r.age} años: esta será su última temporada`,'ojo');}});
  // Cantera: sube quien vale y tiene sitio; a los 24 sin subir, busca otro club
  [...(d.cantera||[])].filter(r=>r.age>=22).forEach(r=>{
    const media=Object.values(r.stats).reduce((s,v)=>s+v,0)/Object.values(r.stats).length;
    if(media>=55&&d.plantilla.length<clubMax(d)){
      d.cantera=d.cantera.filter(x=>x.id!==r.id);
      d.plantilla.push({...r,role:'normal'});d.ascensos=(d.ascensos||0)+1;
      G._clubCanteraPromoted=true; // CR-38 (v76): logro cm_cantera_promote
      nota(`${r.name} sube de la cantera a la plantilla`,'mas');
    }else if(r.age>=24){clubQuita(d,r.id);nota(`${r.name} deja la cantera: ${media>=55?'no había sitio en la plantilla':'no ha dado el salto'}`,'menos');}
    else if(media>=55)nota(`${r.name} ya vale para la plantilla, pero no hay sitio`,'ojo');
  });

  // C14 — Los rivales crecen, cada uno hasta donde da (RC-120, v118)
  (d.rivalClubs||[]).forEach(r=>{
    r.rep=Math.min(r.tope||92,(r.rep||20)+Math.floor(Math.random()*4)+1);
    r.socios=Math.min(500,(r.socios||10)+Math.floor(Math.random()*8)+3);
  });

  d.temporada++;
  Object.assign(d,{calAssignments:{},seasonResults:[],seasonSimulated:false,cuentas:null,sponsorOutcomes:[],monthlyDecisionDone:false,_monthlyFocusBonus:0,
    abreExtra:null,recorteStaff:0,pendingEvent:null,seasonObjective:null,seasonObjectiveMet:null});
  G._monthlySelections={};
  // Nadie se queda sin poder correr por falta de gente
  while(d.plantilla.length<CLUB_PLANTILLA.min){
    const r=clubGenera(d,{min:19,max:23,pot:'medio'});r.salary=60;d.plantilla.push(clubFicha(d,r));
    nota(`Faltaba gente, y ${r.name} se apunta casi gratis`,'mas');
  }

  if(!d.plantilla.some(r=>r.role==='capitan'))nota('El club no tiene capitán: se elige en Plantilla','ojo');

  // C14 — ¿Algún rival intenta llevarse a alguien?
  const rival=(d.rivalClubs||[]).find(r=>r.rep>d.reputacion+CLUB_RIVAL_VENTAJA);
  const deseado=d.plantilla.filter(r=>r.potential==='alto'&&!r.ultima)[0];
  if(rival&&deseado&&d.plantilla.length>CLUB_PLANTILLA.min&&Math.random()<0.3){
    d.pendingEvent={id:'rival',quien:deseado.id,title:`${rival.name} quiere llevarse a ${deseado.name}`,options:[
      {text:'Renovarle con mejor sueldo',repDelta:1,sueldo:Math.max(10,Math.round((deseado.currentSalary||deseado.salary)*0.2/10)*10)},
      {text:'Dejarle ir: no se puede retener a nadie a cualquier precio',repDelta:-2,seVa:true}]};
  }
  // C2: revisión salarial — corredores con ≥1 temporada en el club
  if(!d.pendingEvent){
    const r=azarDe(d.plantilla.filter(x=>(x.seasonsInClub||0)>=1&&(x.careerPodiums||0)>0&&!x.ultima));
    if(r&&Math.random()<0.4){
      const sube=Math.max(10,Math.round((r.currentSalary||r.salary)*0.2/10)*10);
      d.pendingEvent={id:'sueldo',quien:r.id,title:`${clubNombre(r,d)} pide una revisión salarial`,
        body:`Lleva ${r.seasonsInClub} temporada${r.seasonsInClub>1?'s':''} en el club y ha conseguido ${r.careerPodiums} podio${r.careerPodiums>1?'s':''}. Pide €${sube} más al mes.`,
        options:[{text:'Aceptar',repDelta:1,cohesionDelta:4,sueldo:sube},{text:'Dejarlo en la mitad',sueldo:Math.round(sube/2)},
          {text:'Rechazarlo: el presupuesto no da para más',repDelta:-1,cohesionDelta:-6,seVa:d.plantilla.length>CLUB_PLANTILLA.min?(r.potential==='alto'?0.5:0.2):0}]};
    }
  }
  clubAbreTemporada(d);
  // RC-74 (v118): el club se despide al llegar a Élite, si quieres, o al acabar la 15.ª
  if(d.historial.length>=CLUB_ULTIMA_TEMPORADA)d.fin='quince';
  else if(clubNivel(d).id==='elite'&&!d.eliteVista){d.eliteVista=true;d.finOferta=true;}
  checkAndUnlockAchievements(); // CR-38 (v76): logros de Club — antes no se comprobaban nunca en este modo
  G.screen=d.despedidas.length?'clubDespedida':clubTrasCierre(d);autoSave();render();
};
function clubTrasCierre(d){return d.fin||d.finOferta?'clubFinal':'clubHub';}
window.doClubSigue=()=>{const d=G.clubModeData;if(!d)return;G.screen=clubTrasCierre(d);autoSave();render();window.scrollTo(0,0);};
// En Élite se elige: dejarlo ahí o seguir hasta la 15.ª
window.doClubTrasElite=cierra=>{
  const d=G.clubModeData;if(!d||!d.finOferta)return;
  d.finOferta=false;if(cierra)d.fin='elite';
  doClubSigue();
};

// ── Lo que decides ─────────────────────────────────────────────────────────
window.doClubSetRole=(pool,idx,role)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  const arr=pool==='cantera'?d.cantera:d.plantilla,r=arr&&arr[idx];
  if(!r)return;
  const no=clubRolNo(r,role,pool==='cantera');if(no){showToast(no);return;}
  // Solo un capitán a la vez
  if(role==='capitan')clubTodos(d).forEach(x=>{if(x.role==='capitan')x.role='normal';});
  r.role=role;
  showToast(`${clubNombre(r,d)}: ${gen(CLUB_ROLES[role].label,r)}`);
  autoSave();render();
};
// RC-70 (v118): por qué no puede tener ese rol, o ''
function clubRolNo(r,role,esCantera){
  if(role==='promesa'&&r.age>=CLUB_PROMESA_EDAD)return `Promesa, solo hasta los ${CLUB_PROMESA_EDAD-1} años`;
  if(role==='capitan'&&esCantera)return 'El capitán es de la plantilla';
  return '';
}
window.doClubBuyInstalacion=id=>{
  const d=G.clubModeData,o=CLUB_OBRAS[id];if(!d||!o||clubCorrida(d)||d.instalaciones[id])return;
  if(d.presupuesto<o.cost){showToast('Presupuesto insuficiente');return;}
  d.instalaciones[id]=true;
  d.presupuesto-=o.cost;
  showToast(`${o.label}: en marcha`);
  autoSave();render();
};
window.doClubSign=id=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  const r=(d.mercado||[]).find(x=>x.id===id)||CLUB_RUNNER_POOL.find(x=>x.id===id);   // la lista entera, para el panel dev
  if(!r||clubTodos(d).some(x=>x.id===id))return;
  if(d.plantilla.length>=clubMax(d)){showToast(`Plantilla completa: ${clubMax(d)} como mucho`);return;}
  if(d.presupuesto<r.salary*3){showToast('Presupuesto insuficiente');return;}   // v96: la guarda solo estaba en la tarjeta
  d.plantilla.push(clubFicha(d,r));d.mercado=(d.mercado||[]).filter(x=>x.id!==id);
  d.presupuesto-=r.salary*3;
  showToast(`${r.name}, al club. Fichaje: €${r.salary*3}`);
  autoSave();render();
};
window.doClubSignYouth=id=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  const r=(d.juveniles||[]).find(x=>x.id===id)||CLUB_YOUTH_POOL.find(x=>x.id===id);
  if(!r||clubTodos(d).some(x=>x.id===id))return;
  if(!d.cantera)d.cantera=[];
  if(d.cantera.length>=CLUB_PLANTILLA.cantera){showToast(`Cantera completa: ${CLUB_PLANTILLA.cantera} como mucho`);return;}
  if(d.presupuesto<r.salary*2){showToast('Presupuesto insuficiente');return;}   // v96
  d.cantera.push(clubFicha(d,r,'promesa'));d.juveniles=(d.juveniles||[]).filter(x=>x.id!==id);
  d.presupuesto-=r.salary*2;
  showToast(`${r.name}, a la cantera. Fichaje: €${r.salary*2}`);
  autoSave();render();
};
window.doClubRelease=(idx,pool)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  const r=(pool==='cantera'?d.cantera:d.plantilla)[idx];if(!r)return;
  if(pool!=='cantera'&&d.plantilla.length<=CLUB_PLANTILLA.min){showToast(`Hacen falta al menos ${CLUB_PLANTILLA.min} corredores`);return;}
  if(!permiso('suelta-corredor',{titulo:`¿Dejar marchar a ${r.name}?`,texto:'No volverá.',boton:'Dejar marchar'},()=>doClubRelease(idx,pool)))return;
  clubQuita(d,r.id);
  showToast(`${r.name} deja el club`);
  autoSave();render();
};
window.doClubToggleAssign=(raceId,runnerId)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  if(!d.calAssignments)d.calAssignments={};
  if(!d.calAssignments[raceId])d.calAssignments[raceId]=[];
  const arr=d.calAssignments[raceId];
  const idx=arr.indexOf(runnerId);
  if(idx>=0)arr.splice(idx,1);
  else if(arr.length<4)arr.push(runnerId);
  else{showToast('Máximo 4 corredores por carrera');return;}
  autoSave();render();
};
window.doClubHireStaff=id=>{
  const d=G.clubModeData,st=CLUB_STAFF_TYPES[id];if(!d||!st||clubCorrida(d))return;
  if(d.presupuesto<st.costMonth*3){showToast('Presupuesto insuficiente');return;}
  if(!d.staff)d.staff={};
  d.staff[id]=true;
  showToast(`${st.label}: con vosotros`);
  autoSave();render();
};
window.doClubFireStaff=(id)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  if(d.staff)delete d.staff[id];
  showToast(`${CLUB_STAFF_TYPES[id].label}: fuera del club`);
  autoSave();render();
};
// RC-122 (v118): el tope es uno y no depende del orden en que firmas
function clubSponsorsMax(d){return clubFil(d).sponsorsMax||CLUB_SPONSOR_REGLAS.max;}
function clubSponsorPaga(sp,d){return Math.round(sp.monthlyIncome*(clubFil(d).sponsorBonus===sp.cat?CLUB_SPONSOR_REGLAS.afin:1));}
function clubSponsorNo(sp,d){
  if((d.clubSponsors||[]).length>=clubSponsorsMax(d))return `Ya tienes ${clubSponsorsMax(d)}`;
  if(sp.tier===2&&d.reputacion<CLUB_SPONSOR_REGLAS.repTier2)return `Reputación ${CLUB_SPONSOR_REGLAS.repTier2} (tienes ${d.reputacion})`;
  if(((d.esperaSponsor||{})[sp.id]||0)>d.temporada)return 'Rescindió la temporada pasada: vuelve a llamar el año que viene';
  return '';
}
window.doClubAddSponsor=(id)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  const sp=CLUB_SPONSORS_POOL.find(s=>s.id===id);if(!sp)return;
  if(!d.clubSponsors)d.clubSponsors=[];
  if(d.clubSponsors.some(s=>s.id===id))return;
  const no=clubSponsorNo(sp,d);if(no){showToast(no);return;}
  d.clubSponsors.push({...sp,monthlyIncome:clubSponsorPaga(sp,d),seasonsLeft:sp.duration||1});   // v96: el contrato dura lo que dice
  showToast(`${sp.name}: contrato firmado`);
  autoSave();render();
};
window.doClubRemoveSponsor=(id)=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  d.clubSponsors=(d.clubSponsors||[]).filter(s=>s.id!==id);
  showToast('Contrato rescindido');
  autoSave();render();
};

// ── Plan de la temporada (C16) ─────────────────────────────────────────────
// D-30 (v118): había dos sitios para elegir casi lo mismo, el «foco del mes» del hub y la «decisión
// mensual», y los dos eran de temporada. Queda uno. Los efectos y sus textos, juntos.
const clubEntrena=(d,n)=>d.plantilla.forEach(r=>Object.keys(r.stats).forEach(k=>clubSube(r,k,r.age>=CLUB_DECLIVE_EDAD?Math.min(1,n):n)));
const CLUB_STAT_SPEC={montanero:'subida',fondista:'resistencia',tecnico:'bajada'};
const CLUB_PLAN=[
  {id:'training',label:'Entrenamiento',options:[
    {id:'intensivo',  emoji:'🔥',text:'Intensivo',   desc:'+2 en todo a la plantilla (+1 desde los 33 años)',hace:d=>clubEntrena(d,2)},
    {id:'conservador',emoji:'🛡',text:'Conservador', desc:'+8 de cohesión',hace:d=>{d.cohesion=entre(d.cohesion+8,0,100);}},
    // RC-123 (v118): miraba la filosofía, y con dos de las cuatro no hacía nada
    {id:'tecnico',    emoji:'⚡',text:'Específico',  desc:'+5 a cada uno en lo suyo y +2 de cohesión',hace:d=>{
      d.plantilla.forEach(r=>clubSube(r,CLUB_STAT_SPEC[r.spec]||Object.keys(r.stats).reduce((a,b)=>r.stats[b]<r.stats[a]?b:a),5));d.cohesion=entre(d.cohesion+2,0,100);}},
  ]},
  {id:'focus',label:'En qué se centra el club',options:[
    {id:'resultados', emoji:'🏆',text:'Resultados',  desc:'+4 en carrera toda la temporada',hace:d=>{d._monthlyFocusBonus=4;}},
    {id:'marketing',  emoji:'📣',text:'Darse a conocer',desc:'+6 socios y +1 de reputación',hace:d=>{d.socios=entre(d.socios+6,3,999);d.reputacion=entre(d.reputacion+1,0,100);}},
    {id:'formacion',  emoji:'🌱',text:'Formación',   desc:'+4 en todo a la cantera',no:d=>(d.cantera||[]).length?'':'No tienes a nadie en la cantera',hace:d=>d.cantera.forEach(r=>Object.keys(r.stats).forEach(k=>clubSube(r,k,4)))},
  ]},
  {id:'budget',label:'Dinero',options:[
    {id:'invertir',   emoji:'💶',text:'Invertir en la plantilla',desc:'+1 en todo a la plantilla y +2 de cohesión',cost:300,hace:d=>{clubEntrena(d,1);d.cohesion=entre(d.cohesion+2,0,100);}},
    {id:'ahorrar',    emoji:'🏦',text:'Apretarse el cinturón',desc:'+€300',hace:d=>{d.presupuesto+=300;}},
    {id:'evento',     emoji:'🎪',text:'Fiesta del club',desc:'+6 de cohesión y +2 socios',cost:100,hace:d=>{d.cohesion=entre(d.cohesion+6,0,100);d.socios=entre(d.socios+2,3,999);}},
  ]},
];
// v96: tocar la opción ya elegida la desmarca.
window.clubToggleMonthlySel=(decId,optId)=>{
  const sel=G._monthlySelections||{};
  if(sel[decId]===optId)delete sel[decId];else sel[decId]=optId;
  G._monthlySelections=sel;
  render();
};
window.doClubApplyMonthlyFull=()=>{
  const d=G.clubModeData;if(!d||clubCorrida(d))return;
  if(d.monthlyDecisionDone){showToast('El plan de esta temporada ya está decidido');return;}   // v96: se confirmaba sin límite y cada vez volvía a sumar
  const sel=G._monthlySelections||{},elegidas=CLUB_PLAN.map(a=>a.options.find(o=>o.id===sel[a.id])).filter(Boolean);
  // BUG-15 (v96): se comprueba todo antes de aplicar nada
  const mal=elegidas.find(o=>clubSinFondos(d,o.cost)||(o.no&&o.no(d)));
  if(mal){showToast(mal.no&&mal.no(d)||`Sin fondos para «${mal.text}» (€${mal.cost}): elige otra`);return;}
  elegidas.forEach(o=>{d.presupuesto-=o.cost||0;o.hace(d);});
  G._monthlySelections={};
  d.monthlyDecisionDone=true;
  showToast('Plan en marcha');
  G.screen='clubHub';autoSave();render();
};

// ── Pantallas ──────────────────────────────────────────────────────────────
// Piezas que se repiten (paso 6 de la dirección visual): sin hex y sin cambiar la partida al pintar.
const clubCab=(t,sub)=>`<div style="display:flex;align-items:center;justify-content:space-between"><div class="pz-titulo" style="margin:0">${t}</div><button class="pz-btn sec" style="width:auto;padding:6px 12px;margin:0" onclick="G.screen='clubHub';render()">← Hub</button></div>${sub?`<p class="pz-sub">${sub}</p>`:''}`;
const clubFila=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
const clubEuros=(t,v)=>clubFila(t,fmtEur(v,true),v>=0?'pz-mas':'pz-menos');
const plural=(n,uno,varios)=>`${n} ${n===1?uno:varios}`;

function renderClubCreate(){
  const el=$main();
  hideChrome();
  const name=G._clubNameDraft||'';
  const spec=G._clubSpecDraft||'mixto';
  const fil=G._clubFilDraft||'montanero';
  const arq=G._clubArqDraft||'equilibrado',A=CLUB_ARCHETYPES[arq];
  // RC-36 y RC-108 (v115): en la Carrera de Vida, tu dinero y tus atletas entran en la cuenta
  const vida=!!G._clubFromLife,pones=vida?clubInversionVida():0,guino=!!G._clubUnlockedHint&&!vida;
  const tuyos=vida?coachAtletasVivos().slice().sort((a,b)=>(b.coachTrust||0)-(a.coachTrust||0)).map(s=>s.coachAthlete):[];
  const specs=[
    {id:'montanero', label:'🏔️ Montaña',   desc:'Mejor en subidas y carreras verticales'},
    {id:'fondista',  label:'🏃 Fondo',      desc:'Resistencia. Mejor en las largas'},
    {id:'tecnico',   label:'⚡ Técnico',    desc:'Mejor cuanto más difícil es el terreno'},
    {id:'mixto',     label:'🌐 Mixto',      desc:'Sin especialidad: plantilla variada'},
  ];
  // Paso 6 de la dirección visual (2026-10-30): tipo Formulario: arquetipo y filosofía como
  // opciones en tarjeta y el resumen de con qué empiezas. Sin hex.
  const op=(sel,click,emoji,label,desc)=>`<button class="pz-opcion${sel?' sel':''}" style="display:flex;gap:10px;align-items:flex-start" onclick="${click}">${emoji?`<span style="font-size:18px;line-height:1.2">${emoji}</span>`:''}<span><b>${label}</b><div class="pz-efectos">${desc}</div></span></button>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">🏕️ Club · fundación</div>
    <div class="pz-titulo">Crear tu club</div>
    <p class="pz-sub">${vida?'Lo que has construido entrenando entra contigo, y tu reputación en el banquillo te acompaña. Elige cómo quieres que sea el club.':guino?'Con tu experiencia corriendo y entrenando, el club ya nace con algo de credibilidad.':'Define el nombre, especialidad y filosofía del club.'}</p>
    ${vida?`<div class="pz-diag" style="margin-bottom:12px">Pones <span class="pz-num">${fmtEur(pones)}</span> de tus ahorros, que van enteros al presupuesto.${tuyos.length?` Capitanía: ${esc(tuyos[0].name)}, tu atleta con más confianza.`:''}${tuyos.length>1?` También ${tuyos.length===2?'entra':'entran'} ${tuyos.slice(1).map(a=>esc(a.name)).join(' y ')}.`:''}</div>`:''}
    ${guino?`<div class="pz-diag mas" style="margin-bottom:12px">Tu historial habla por ti: un 15 % más de presupuesto y reputación 13 en lugar de 10.</div>`:''}
    <label class="pz-label" for="club-name-inp" style="display:block;margin-bottom:6px">Nombre del club</label>
    <input id="club-name-inp" type="text" aria-label="Nombre del club" placeholder="Ej: Gorbea Trail Club, Txindoki Runners..." maxlength="32" value="${esc(name)}" oninput="G._clubNameDraft=cleanSavedText(this.value);"/>
    <div class="pz-label" style="margin-bottom:6px">Especialidad de la plantilla</div>
    ${specs.map(x=>op(spec===x.id,`G._clubSpecDraft='${x.id}';render()`,'',x.label,x.desc)).join('')}
    <div class="pz-label" style="margin:14px 0 6px">Filosofía del club</div>
    ${Object.entries(CLUB_FILOSOFIAS).map(([id,f])=>op(fil===id,`G._clubFilDraft='${id}';render()`,f.emoji,f.label,f.desc)).join('')}
    <div class="pz-label" style="margin:14px 0 6px">Arquetipo de plantilla</div>
    ${Object.entries(CLUB_ARCHETYPES).map(([id,a])=>op(arq===id,`G._clubArqDraft='${id}';render()`,a.emoji,a.label,a.desc)).join('')}
    <div class="pz-tarjeta pz-estado" style="margin-top:8px"><div class="pz-linea"><span class="pz-efectos">Empiezas con <b>${3+tuyos.length}</b> corredores, <span class="pz-num">${A.socios}</span> socios, <span class="pz-num">${fmtEur(guino?Math.round(A.presupuesto*1.15):A.presupuesto+pones)}</span> de presupuesto y cohesión <span class="pz-num">${A.cohesion}/100</span>.</span></div></div>
    <button class="pz-btn" onclick="doClubCreate()">Fundar el club →</button>
    <button class="pz-btn sec" onclick="G.screen=G._clubFromLife?'clubOffer':'modeSelect';render()">← Volver</button>
  </div>`;
}

window.doClubCreate=()=>{
  const nameEl=document.getElementById('club-name-inp');
  const name=cleanSavedText(nameEl?nameEl.value:G._clubNameDraft||'').trim()||'Mi Club Trail';
  const spec=G._clubSpecDraft||'mixto';
  const fil=G._clubFilDraft||'montanero';
  const arqSel=G._clubArqDraft||'equilibrado';
  G.clubModeData=initClubModeData(name,spec,fil,arqSel);
  const desdeVida=!!G._clubFromLife;   // v96: fundación desde la oferta de Carrera de Vida
  G._clubFromLife=false;
  if(desdeVida)applyLifeClubFounding();
  // Guiño narrativo si el modo está desbloqueado: presupuesto +15% y reputación inicial +3
  else if(G._clubUnlockedHint){
    G.clubModeData.presupuesto=Math.round(G.clubModeData.presupuesto*1.15);
    G.clubModeData.reputacion=Math.min(100,(G.clubModeData.reputacion??10)+3);
    G._clubUnlockedHint=false;
  }
  G._clubNameDraft=null;G._clubSpecDraft=null;G._clubFilDraft=null;G._clubArqDraft=null;
  clubAbreTemporada(G.clubModeData);
  checkAndUnlockAchievements();   // logro «Fundador»: en el Club suelto no salía hasta simular la temporada
  G.screen=desdeVida?'clubIntro':'clubHub';autoSave();render();
};

// BUG-13 (v96): la cohesión subía y bajaba sin que nada lo explicase. Las cifras de staff,
// capitán y filosofía salen de las constantes; las de victorias y abandonos son las de
// doClubSimulateSeason (wins*4-dnfs*6), que fija un test.
function clubCohesionTipHtml(){
  const d=G.clubModeData||{};
  const fil=d.filosofia?CLUB_FILOSOFIAS[d.filosofia]:null;
  return [
    '<strong>Al correr la temporada</strong>',
    '+4 por cada victoria · −6 por cada abandono',
    `+${CLUB_ROLES.capitan.cohesionBonus} si tienes capitán · +${CLUB_STAFF_TYPES.psicologo.cohesionBonus} con psicólogo`+(fil?` · ${fil.cohesionBonus>0?'+'+fil.cohesionBonus:'±0'} por tu filosofía (${fil.label})`:''),
    '<strong>Plan de la temporada</strong>',
    'Conservador +8 · Específico +2 · Invertir +2 · Fiesta del club +6',
    '<strong>Al cerrar la temporada</strong>',
    '−10 por cada temporada que cierras en números rojos',
    'y lo que marquen el objetivo de temporada y los eventos',
    '<br>La cohesión mueve el rendimiento de todo el equipo: −10 % con 0 y +10 % con 100.',
  ].join('<br>');
}
function renderClubHub(){
  const el=$main();
  hideChrome();
  const d=G.clubModeData;
  if(!d){G.screen='clubCreate';render();return;}
  if(d.dissolved){G.screen='clubDissolved';render();return;}
  if(d.fin||d.finOferta){G.screen='clubFinal';render();return;}
  const lvl=clubNivel(d),sig=clubSiguienteNivel(d);
  const fil=d.filosofia?CLUB_FILOSOFIAS[d.filosofia]:null;
  const P=clubPrevision(d);
  const conEquipo=CLUB_RACES.filter(r=>clubApuntados(r,d).length).length;   // solo las abiertas y con gente que sigue
  const obj=d.seasonObjective,ev=d.pendingEvent;
  // Paso 6 de la dirección visual (2026-10-30): tipo Hub de modo, la referencia del lienzo
  // («Cerrada»): barra propia del modo, estado clave, el evento pendiente resaltado, la decisión
  // del periodo y la navegación en lista. Acento rosa por data-modo. Sin hex.
  const nav=(ico,txt,sub,click,dim)=>`<div class="pz-fila navega" style="${dim?'color:var(--ink3)':''}" onclick="${click}"><span style="font-size:18px">${ico}</span><span class="pz-fila-txt"><b>${txt}</b>${sub?`<div class="pz-efectos">${sub}</div>`:''}</span></div>`;
  const falta=sig?[d.reputacion<sig.repReq?`reputación ${sig.repReq}`:'',d.socios<sig.sociosReq?`${sig.sociosReq} socios`:''].filter(Boolean).join(' y '):'';
  const pasos=d.seasonSimulated?`<button class="pz-btn" onclick="G.screen='clubSeasonEnd';render()">Ver balance de temporada →</button>`
    :`${d.monthlyDecisionDone?'':`<button class="pz-btn" onclick="G.screen='clubMonthly';render()">Decidir el plan de la temporada →</button>`}
      <button class="pz-btn ${conEquipo||!d.monthlyDecisionDone?'sec':''}" onclick="G.screen='clubCalendar';render()">${conEquipo?'Cambiar quién corre cada carrera':'Asignar equipo a las carreras →'}</button>
      ${conEquipo?(ev?`<div class="pz-diag ojo">Antes de correr la temporada hay algo que contestar.</div>`:`<button class="pz-btn ${d.monthlyDecisionDone?'':'sec'}" onclick="doClubSimulateSeason()">Correr la temporada →</button>`):''}`;
  el.innerHTML=`<div class="pz">
    <div class="pz-tarjeta" style="background:var(--acc-t);border-color:var(--acc)">
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:30px">${lvl.icon}</span>
        <span class="pz-fila-txt"><div class="pz-titulo" style="margin:0;font-size:22px">${esc(d.name)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><span class="pz-chip" style="background:var(--card);margin:0">${lvl.label}</span>${fil?`<span class="pz-chip" style="background:var(--card);margin:0">${fil.emoji} ${fil.label}</span>`:''}</div></span>
        <span style="text-align:right"><div class="pz-label" style="color:var(--ink2)">Temporada</div><div class="pz-num" style="font-size:24px">${d.temporada}</div></span>
      </div>
      ${sig?`<div class="pz-efectos" style="margin-top:8px">Para ser ${sig.label}: ${falta||'cerrar la temporada así'}.</div>`:''}
    </div>
    ${d._coachingHistory?`<div class="pz-diag" style="margin-bottom:10px">Antes del club: <b class="pz-num">${d._coachingHistory.years}</b> años entrenando · <b class="pz-num">${d._coachingHistory.coachReputation}/100</b> de reputación</div>`:''}
    <div class="pz-tarjeta" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">
      ${[['Socios',fmtMiles(d.socios)],['Reputación',d.reputacion],['Presupuesto',fmtEur(d.presupuesto)],['Cohesión',d.cohesion+'/100']].map(([l,v])=>`<div><div class="pz-label">${l}</div><div class="pz-num" style="font-size:18px">${v}</div></div>`).join('')}
      <div style="grid-column:1/-1;margin-top:6px;text-align:left">
        <div style="display:flex;justify-content:space-between" class="pz-efectos"><span>Cohesión <button class="tip-btn" onclick="showTip('Qué mueve la cohesión',clubCohesionTipHtml())">ⓘ</button></span><span class="pz-num">${d.cohesion}/100</span></div>
        <div class="pz-barra" style="margin-top:4px"><div class="pz-relleno${d.cohesion<40?' menos':d.cohesion<70?' ojo':''}" style="width:${d.cohesion}%;${d.cohesion>=70?'background:var(--gente)':''}"></div><div class="pz-umbral" style="left:40%"></div><div class="pz-umbral" style="left:70%"></div></div>
      </div>
    </div>
    ${(d.noticias||[]).length&&!d.seasonSimulated?`<div class="pz-tarjeta"><div class="pz-label">Desde la temporada pasada</div>${d.noticias.map(n=>`<div class="pz-diag ${n.cl}">${esc(n.t)}</div>`).join('')}</div>`:''}
    ${ev?`<div class="pz-tarjeta fam-gente" style="border-color:var(--fam);border-width:1.5px;cursor:pointer" onclick="G.screen='clubEvent';render()">
      <div class="pz-etiqueta fam-gente">📣 Te toca contestar</div>
      <div style="display:flex;align-items:center;gap:8px"><b class="pz-fila-txt">${esc(ev.title)}</b><span>→</span></div>
    </div>`:''}
    ${obj?`<div class="pz-tarjeta"><div class="pz-label">Objetivo de temporada</div><b>${obj.label}</b><div class="pz-efectos">${obj.desc}</div>
      <div class="pz-efectos">Si sale: ${clubPremio(obj.reward)} · si no: ${clubPremio(obj.penalty)}</div>
      ${d.seasonObjectiveMet===true?'<div class="pz-diag mas">Cumplido</div>':d.seasonObjectiveMet===false?'<div class="pz-diag menos">No cumplido</div>':'<div class="pz-diag">En juego</div>'}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">El año, tal como está</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${clubEuros('Cuotas de socios',P.cuotas)}
      ${P.patrocinio>0?clubEuros('Patrocinadores (la parte fija)',P.patrocinio):''}
      ${clubEuros('Sueldos de los corredores',-P.sueldos)}
      ${P.staff>0?clubEuros('Staff',-P.staff):''}
      ${P.inscripciones>0?clubEuros('Inscripciones',-P.inscripciones):''}
      <div class="pz-fila" style="font-weight:600"><span class="pz-fila-txt">Sin contar premios</span><span class="pz-fila-dato ${P.neto>=0?'pz-mas':'pz-menos'}" style="font-size:18px">${fmtEur(P.neto,true)}</span></div>
      ${(d.redSeasons||0)>0?`<div class="pz-fila"><span class="pz-diag menos">Números rojos: ${d.redSeasons} de ${CLUB_RED_SEASONS_MAX} temporadas seguidas. ${d.redSeasons>=CLUB_RED_SEASONS_MAX-1?'Si cierras otra en negativo, el club se disuelve.':'Cada temporada en rojo resta 10 de cohesión; a la 3.ª se despide el staff y a la 4.ª se va el corredor más caro.'}</span></div>`:''}
    </div>
    <div class="pz-diag" style="margin-bottom:10px">${d.seasonSimulated
      ?`Temporada corrida: ${plural((d.seasonResults||[]).length,'participación','participaciones')}. Queda cerrar el balance.`
      :conEquipo?`${plural(conEquipo,'carrera','carreras')} con equipo.`:'Nadie apuntado todavía a ninguna carrera.'}</div>
    ${pasos}
    <div class="pz-tarjeta" style="padding:2px 14px;margin-top:12px">
      ${d.seasonSimulated?'':nav('👥','Plantilla ('+d.plantilla.length+' de '+clubMax(d)+')',d.cantera&&d.cantera.length>0?'Cantera: '+d.cantera.length:'',"G.screen='clubPlantilla';render()")
      +nav('🧑‍⚕️','Staff técnico',plural(Object.keys(d.staff||{}).length,'persona','personas'),"G.screen='clubStaff';render()")
      +nav('🤝','Patrocinadores',`${(d.clubSponsors||[]).length} de ${clubSponsorsMax(d)}`,"G.screen='clubSponsors';render()")
      +nav('📅','Plan de la temporada',d.monthlyDecisionDone?'Decidido':'Sin decidir',"G.screen='clubMonthly';render()")}
      ${nav('⚔️','Clubes rivales','',"G.screen='clubRivals';render()")}
      ${nav('←','Menú principal','','backToMainMenu()',true)}
    </div>
  </div>`;
}
// «+4 rep · +6 socios», de un objetivo
function clubPremio(p){return [['rep','de reputación'],['socios','socios'],['cohesion','de cohesión']].filter(([k])=>p&&p[k]).map(([k,t])=>`<span class="${p[k]>0?'pz-mas':'pz-menos'}">${p[k]>0?'+':'−'}${Math.abs(p[k])} ${t}</span>`).join(', ')||'nada';}

function renderClubPlantilla(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  const fil=clubFil(d),wages=clubMonthlyWage();
  // Paso 6 de la dirección visual (2026-10-30): tipo Lista: corredores en tarjeta con sus cifras;
  // potencial, rol y etiquetas como chips neutros (el color de cada rol ya no se usa). Sin hex.
  const chip=(t,st)=>`<span class="pz-chip" style="margin:0;${st||'background:var(--soft)'}">${t}</span>`;
  const potSt={alto:'background:var(--tier-nacional);color:var(--card)',medio:'background:var(--tier-regional);color:var(--ink)',bajo:'border:1px solid var(--line2)'};
  const stats=r=>`<div class="pz-efectos" style="margin-top:2px">${['Res','Vel','Sub','Baj'].map((k,ki)=>k+' <span class="pz-num" style="color:var(--ink)">'+r.stats[['resistencia','velocidad','subida','bajada'][ki]]+'</span>').join(' · ')}</div>`;
  const runnerCard=(r,i,isCantera)=>{
    const role=etiqueta(CLUB_ROLES[r.role||'normal'],r);
    const specMatch=fil.specBonus&&r.spec===fil.specBonus;
    const tags=[];
    if(r.ultima)tags.push('Última temporada');
    if((r.careerWins||0)>=1)tags.push(plural(r.careerWins,'victoria','victorias'));
    else if((r.careerPodiums||0)>=1)tags.push(plural(r.careerPodiums,'podio','podios'));
    if(r.age>=CLUB_DECLIVE_EDAD&&!r.ultima)tags.push('El cuerpo empieza a pesar');
    if((r.careerDnfs||0)>=3)tags.push(`${r.careerDnfs} abandonos`);
    if(r.seasonsInClub===1&&(r.careerPodiums||0)>0&&r.age<CLUB_PROMESA_EDAD)tags.push('Promesa confirmada 🌱');
    // I-28 (v118): la frase con la que llegó envejece; al tercer año cuenta lo que ha hecho aquí
    const frase=(r.seasonsInClub||0)<3?r.bio:`${r.seasonsInClub} temporadas en el club.`;
    return`<div class="pz-tarjeta" style="${specMatch?'border-color:var(--acc)':''}">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:22px">${r.flag}</span>
        <span class="pz-fila-txt">
          <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><b>${esc(r.name)}</b>${chip('Potencial '+r.potential,potSt[r.potential])}${isCantera?chip('🌱 Cantera'):''}${specMatch?chip('Encaja con la filosofía','border:1px solid var(--acc)'):''}</span>
          <div class="pz-efectos">${r.age} años · ${specDe(r.spec,r)} · <span class="pz-num">€${r.currentSalary||r.salary}/mes</span></div>
          ${stats(r)}
          <div class="pz-efectos" style="font-style:italic;margin-top:2px">${esc(frase||'')}</div>
          ${tags.length?`<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${tags.map(t=>chip(t)).join('')}</div>`:''}
        </span>
        ${isCantera||d.plantilla.length>CLUB_PLANTILLA.min?`<button class="pz-btn sec" style="width:auto;flex:none;padding:5px 10px;margin:0;font-size:13px" onclick="doClubRelease(${i},'${isCantera?'cantera':'plantilla'}')">Liberar</button>`:''}
      </div>
      <div style="display:flex;gap:5px;margin-top:8px;flex-wrap:wrap">
        ${Object.entries(CLUB_ROLES).filter(([rid])=>!clubRolNo(r,rid,isCantera)).map(([rid,rl])=>`<button class="pz-chip${(r.role||'normal')===rid?' sel':''}" onclick="doClubSetRole('${isCantera?'cantera':'plantilla'}',${i},'${rid}')" style="cursor:pointer;margin:0;${(r.role||'normal')===rid?'border:2px solid var(--acc);background:var(--card)':'border:1px solid var(--line2);background:var(--card)'}">${rl.emoji} ${gen(rl.label,r)}</button>`).join('')}
      </div>
      <div class="pz-efectos" style="margin-top:5px"><b>${role.label}:</b> ${role.desc}</div>
    </div>`;
  };
  const fichable=(r,coste,click,etiq,no)=>{const motivo=no||(d.presupuesto>=coste?'':'Sin fondos');
    return `<div class="pz-fila${motivo?'':' navega'}" style="${motivo?'color:var(--ink3)':'cursor:pointer'}" ${motivo?'':`onclick="${click}"`}><span style="font-size:20px">${r.flag}</span>
      <span class="pz-fila-txt"><b>${esc(r.name)}</b> ${etiq}<div class="pz-efectos">${r.age} años · ${specDe(r.spec,r)} · €${r.salary}/mes · fichaje €${coste}</div>${stats(r)}${r.bio?`<div class="pz-efectos" style="font-style:italic">${esc(r.bio)}</div>`:''}${motivo?motivoHTML(motivo):''}</span></div>`;};
  const lleno=d.plantilla.length>=clubMax(d),cantLlena=(d.cantera||[]).length>=CLUB_PLANTILLA.cantera;
  el.innerHTML=`<div class="pz">
    ${clubCab('Plantilla',`Sueldos <span class="pz-num">€${fmtMiles(wages)}/mes</span> · €${fmtMiles(wages*12)}/año, que se pagan al cerrar la temporada · presupuesto <span class="pz-num">${fmtEur(d.presupuesto)}</span>`)}
    <div class="pz-label" style="margin:6px 0">Obras del club</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${Object.entries(CLUB_OBRAS).map(([id,o])=>{const owned=d.instalaciones&&d.instalaciones[id],pobre=d.presupuesto<o.cost;
        return`<div class="pz-fila"><span style="font-size:16px">${o.emoji}</span><span class="pz-fila-txt"><b>${o.label}</b><div class="pz-efectos">${o.desc}</div></span>
          ${owned?'<span class="pz-diag mas">Hecha</span>':`<button class="pz-btn sec" style="width:auto;padding:5px 10px;margin:0" ${pobre?'disabled':''} onclick="doClubBuyInstalacion('${id}')">${fmtEur(o.cost)}</button>`}</div>`;
      }).join('')}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Corredores (${d.plantilla.length} de ${clubMax(d)})</div>
    ${d.plantilla.map((r,i)=>runnerCard(r,i,false)).join('')}
    ${(d.cantera||[]).length>0?`<div class="pz-label" style="margin:14px 0 6px">Cantera (${d.cantera.length} de ${CLUB_PLANTILLA.cantera})</div><p class="pz-efectos" style="margin-bottom:6px">Suben a la plantilla desde los 22 años, si llegan a 55 de media y hay sitio.</p>${d.cantera.map((r,i)=>runnerCard(r,i,true)).join('')}`:''}
    ${(d.mercado||[]).length>0?`<div class="pz-label" style="margin:14px 0 6px">Quién busca club este año</div>
      <div class="pz-tarjeta" style="padding:2px 14px">${d.mercado.map(r=>fichable(r,r.salary*3,`doClubSign('${r.id}')`,chip('Potencial '+r.potential,potSt[r.potential]),lleno?`Plantilla completa (${clubMax(d)})`:'')).join('')}</div>`:''}
    ${(d.juveniles||[]).length>0?`<div class="pz-label" style="margin:14px 0 6px">🌱 Jóvenes para la cantera</div>
      <p class="pz-efectos" style="margin-bottom:6px">Crecen un 50 % más rápido, pero al principio rinden menos.</p>
      <div class="pz-tarjeta" style="padding:2px 14px">${d.juveniles.map(r=>fichable(r,r.salary*2,`doClubSignYouth('${r.id}')`,'',cantLlena?`Cantera completa (${CLUB_PLANTILLA.cantera})`:'')).join('')}</div>`:''}
  </div>`;
}

// Paso 6 de la dirección visual (2026-10-30): tipo Lista: una tarjeta por carrera con su nivel
// en grises y los corredores como chips que se marcan con el acento; bloqueadas con motivo.
function renderClubCalendar(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  const M=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const abiertas=CLUB_RACES.filter(r=>clubAbierta(r,d)),cerradas=CLUB_RACES.filter(r=>!clubAbierta(r,d));
  const total={};abiertas.forEach(r=>clubApuntados(r,d).forEach(x=>{total[x.id]=(total[x.id]||0)+1;}));
  const aguante=clubAguante(d),pasados=clubTodos(d).filter(r=>(total[r.id]||0)>aguante);
  el.innerHTML=`<div class="pz">
    ${clubCab('Calendario',`Hasta 4 por carrera; paga el premio de vuestro mejor puesto. Cada corredor aguanta ${aguante} carreras al año: desde la siguiente rinde ${CLUB_CANSANCIO.porCarrera} menos por cada una y abandona más.`)}
    ${pasados.length?`<div class="pz-diag ojo" style="margin-bottom:10px">Cargados de más: ${pasados.map(r=>`${esc(clubNombre(r,d))} (${total[r.id]})`).join(', ')}.</div>`:''}
    ${abiertas.map(race=>{
      const van=clubApuntados(race,d),ids=van.map(r=>r.id),lleva=clubLleva(d,race.id),p=CLUB_PERFILES[race.perfil];
      const cansados=van.filter(r=>clubCansancio(d,lleva[r.id]));
      const lista=van.length?[`Riesgo de no llegar: ${van.map(r=>`${esc(clubNombre(r,d))} ${Math.round(clubRiesgo(r,race,d,lleva[r.id])*100)} %`).join(', ')}`,cansados.length?`Con cansancio: ${cansados.map(r=>esc(clubNombre(r,d))).join(', ')}`:''].filter(Boolean):[];
      return`<div class="pz-tarjeta" style="${van.length?'border-color:var(--acc)':''}">
        <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px">
          <span class="pz-fila-txt"><span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${esc(race.name)}</b>${nivelTag(race.tier)}<span class="pz-chip" style="margin:0;border:1px solid var(--line2)">${p.label}</span></span>
            <div class="pz-efectos">${M[race.month-1]} · ${race.km} km · ${race.cost>0?`€${race.cost} por corredor`:'gratuita'} · premio <span class="pz-num">${fmtEur(race.prize)}</span></div>
            <div class="pz-efectos">${race.desc}</div></span>
          <span class="pz-num">${van.length}/4</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px">
          ${clubTodos(d).map(r=>{const isSel=ids.includes(r.id),role=etiqueta(CLUB_ROLES[r.role||'normal'],r),va=clubLeVa(r,race);
            return`<button class="pz-chip" onclick="doClubToggleAssign('${race.id}','${r.id}')" style="cursor:pointer;margin:0;${isSel?'border:2px solid var(--acc);background:var(--card);color:var(--ink)':'border:1px solid var(--line2);background:var(--card);color:var(--ink2)'}">${role.emoji} ${esc(clubNombre(r,d))}${va?' ▲':''}</button>`;}).join('')}
        </div>
        ${lista.length?`<div class="pz-efectos" style="margin-top:6px">${lista.join('<br>')}</div>`:''}
      </div>`;}).join('')}
    <p class="pz-efectos">▲ El recorrido le va.</p>
    ${cerradas.length>0?`<div class="pz-label" style="margin:14px 0 6px">Todavía no</div>
      ${cerradas.map(race=>`<div class="pz-opcion pz-bloqueado"><b>${esc(race.name)}</b> ${nivelTag(race.tier)}${motivoHTML([race.repReq>d.reputacion?`Reputación ${race.repReq} (tienes ${d.reputacion})`:'',race.sociosReq>d.socios?`${race.sociosReq} socios (tienes ${d.socios})`:''].filter(Boolean).join(' · '))}</div>`).join('')}`:''}
    <button class="pz-btn" style="margin-top:10px" onclick="G.screen='clubHub';render()">← Volver al hub</button>
  </div>`;
}

// Paso 6 de la dirección visual (2026-10-30): tipo En directo para el Club, con el puesto en grande y
// franja según el puesto. v118: carrera a carrera y por fecha, no corredor a corredor.
function renderClubSimulate(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  hideChrome();
  const results=d.seasonResults||[];
  const ids=[...new Set(results.map(r=>r.race.id))],idx=G._clubSimIdx||0;
  if(idx>=ids.length){
    el.innerHTML=`<div class="pz"><div class="pz-franja transicion"><div class="pz-franja-num" style="font-size:40px">Temporada corrida</div><div class="pz-franja-sub">Queda echar cuentas</div></div>
      <button class="pz-btn" onclick="G.screen='clubSeasonEnd';render()">Ver balance de temporada →</button></div>`;
    return;
  }
  const van=results.filter(r=>r.race.id===ids[idx]).sort((a,b)=>(a.dnf?999:a.pos)-(b.dnf?999:b.pos)),m=van[0];
  const premio=van.reduce((s,r)=>s+(r.prize||0),0);
  el.innerHTML=`<div class="pz">
    <div style="display:flex;justify-content:space-between" class="pz-efectos"><span>Carrera ${idx+1} de ${ids.length}</span><span>${esc(d.name)}</span></div>
    <div class="pz-barra" style="margin:6px 0 14px"><div class="pz-relleno" style="width:${Math.round((idx/ids.length)*100)}%;background:var(--acc)"></div></div>
    <div class="pz-franja ${m.dnf?'dnf':m.pos<=3?'podio':'fuera'}">
      <div class="pz-franja-sub" style="margin:0 0 4px">${esc(m.race.name)} · ${clubRaceKm(m.race)} km</div>
      <div class="pz-franja-num"${m.dnf?' style="font-size:36px"':''}>${m.dnf?'Nadie llega a meta':m.pos+'.º'}</div>
      <div class="pz-franja-sub">${m.dnf?'Los vuestros se quedan por el camino':`de ${m.de||m.rivals+1} · ${esc(m.runner.name)}`}</div>
    </div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${van.map(r=>clubFila(`${esc(r.runner.flag)} ${esc(r.runner.name)}`,r.dnf?'No terminó':r.pos+'.º',r.dnf?'pz-menos':r.pos<=3?'pz-mas':'')).join('')}
      ${premio>0?clubFila('Premio para el club',fmtEur(premio,true),'pz-mas'):''}
    </div>
    <button class="pz-btn" onclick="G._clubSimIdx=${idx+1};render()">${idx+1<ids.length?'Siguiente carrera →':'Terminar la temporada →'}</button>
    ${idx+1<ids.length?`<button class="pz-btn sec" onclick="G.screen='clubSeasonEnd';render()">Ir al balance</button>`:''}
  </div>`;
}

// ── STAFF TÉCNICO (C11) ────────────────────────────────────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión: el staff como opciones con su coste.
function renderClubStaff(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  hideChrome();
  el.innerHTML=`<div class="pz">
    ${clubCab('Staff técnico',`Se paga el año entero al cerrar la temporada, y para contratar hay que tener tres meses en caja. Presupuesto: <span class="pz-num">${fmtEur(d.presupuesto)}</span>.`)}
    ${Object.entries(CLUB_STAFF_TYPES).map(([id,st])=>{const hired=d.staff&&d.staff[id],pobre=d.presupuesto<st.costMonth*3;
      return`<div class="pz-tarjeta" style="${hired?'border-color:var(--acc);border-width:1.5px':''}">
        <div style="display:flex;align-items:flex-start;gap:10px"><span style="font-size:22px">${st.emoji}</span>
          <span class="pz-fila-txt"><b>${st.label}</b>${hired?' <span class="pz-chip mas" style="margin:0">En el club</span>':''}<div class="pz-efectos">${st.desc}</div></span>
          <span class="pz-num" style="text-align:right">€${st.costMonth}/mes<div class="pz-efectos">€${fmtMiles(st.costMonth*12)}/año</div></span></div>
        ${hired?`<button class="pz-btn sec" style="margin-top:8px" onclick="doClubFireStaff('${id}')">Despedir</button>`
          :pobre?motivoHTML(`Hacen falta €${st.costMonth*3} en caja`):`<button class="pz-btn sec" style="margin-top:8px" onclick="doClubHireStaff('${id}')">Contratar</button>`}
      </div>`;}).join('')}
  </div>`;
}

// ── PATROCINIO DE CLUB (C13) ───────────────────────────────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión; el objetivo del sponsor como efecto en línea.
function renderClubSponsors(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  hideChrome();
  const firmados=d.clubSponsors||[],libres=CLUB_SPONSORS_POOL.filter(x=>!firmados.some(s=>s.id===x.id));
  const pct=Math.round(CLUB_SPONSOR_SPLIT.base*100),anios=n=>plural(n,'temporada','temporadas');
  el.innerHTML=`<div class="pz">
    ${clubCab('Patrocinadores',`Pagan el ${pct} % del año pase lo que pase y el ${100-pct} % restante si se cumple su objetivo. Si no se cumple, se van, pierdes ${CLUB_SPONSOR_SPLIT.failRep} de reputación y tardan un año en volver a llamar.`)}
    <div class="pz-label" style="margin:6px 0">Firmados: ${firmados.length} de ${clubSponsorsMax(d)}</div>
    ${firmados.map(sp=>`<div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px">
        <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(sp.name)}</b><span class="pz-num">€${sp.monthlyIncome}/mes</span></div>
        <div class="pz-efectos">Objetivo: ${sp.objective} · ${(sp.seasonsLeft||1)===1?'queda':'quedan'} ${anios(sp.seasonsLeft||1)}</div>
        <button class="pz-btn sec" style="margin-top:8px" onclick="doClubRemoveSponsor('${sp.id}')">Rescindir contrato</button>
      </div>`).join('')||'<div class="pz-diag">Ninguno todavía.</div>'}
    <div class="pz-label" style="margin:14px 0 6px">Los demás</div>
    ${libres.map(sp=>{const no=clubSponsorNo(sp,d),paga=clubSponsorPaga(sp,d);
      return `<button class="pz-opcion${no?' pz-bloqueado':''}" ${no?'':`onclick="doClubAddSponsor('${sp.id}')"`}><span style="float:right" class="pz-num">€${paga}/mes</span><b>${esc(sp.name)}</b><div class="pz-efectos">Objetivo: ${sp.objective} · ${anios(sp.duration||1)}${paga>sp.monthlyIncome?' · <span class="pz-mas">encaja con vuestra filosofía y paga un 20 % más</span>':''}</div>${no?motivoHTML(no):''}</button>`;}).join('')}
  </div>`;
}

// ── CLUBES RIVALES (C14) ───────────────────────────────────────────────────
function renderClubRivals(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  hideChrome();
  // Paso 6 de la dirección visual (2026-10-30): tipo Lista; tu club con el acento, y quién va por
  // delante como diagnóstico (punto ámbar), no como color de borde.
  // RC-120 (v118): las cifras son las de verdad; aquí se inflaban con la temporada.
  el.innerHTML=`<div class="pz">
    ${clubCab('Clubes rivales')}
    <div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px;margin-top:12px">
      <div class="pz-label">Tu club</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${esc(d.name)}</b><span class="pz-chip" style="margin:0;background:var(--acc-t)">${clubNivel(d).label}</span></div>
      <div class="pz-efectos">Reputación ${d.reputacion}/100 · ${d.socios} socios</div>
    </div>
    ${(d.rivalClubs||[]).map(r=>{const isAhead=r.rep>d.reputacion;
      return`<div class="pz-tarjeta">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${esc(r.name)}</b><span class="pz-diag ${isAhead?'ojo':'mas'}" style="margin:0">${isAhead?'Por delante':'Por detrás'}</span></div>
        <div class="pz-efectos">Reputación ${r.rep}/100 · ${r.socios} socios · ${clubNivel({reputacion:r.rep,socios:r.socios}).label}</div>
      </div>`;}).join('')}
    ${consejoHTML('club_rivales','Los rivales también crecen.',`Si uno te saca más de ${CLUB_RIVAL_VENTAJA} puntos de reputación, puede intentar llevarse a quien tengas con potencial alto.`)}
  </div>`;
}

// ── PLAN DE LA TEMPORADA (C16) ─────────────────────────────────────────────
function renderClubMonthly(){
  const el=$main();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  hideChrome();
  const sel=G._monthlySelections||{},hecho=d.monthlyDecisionDone;
  const allChosen=CLUB_PLAN.every(a=>sel[a.id]);
  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión, una pz-opcion por opción; lo que no se
  // puede, con su motivo.
  el.innerHTML=`<div class="pz">
    ${clubCab('Plan de la temporada',hecho?'<b>El plan de esta temporada ya está decidido.</b> El siguiente, el año que viene.':'Una opción de cada, una vez por temporada. Nada se aplica hasta confirmar; toca lo elegido para quitarlo.')}
    ${CLUB_PLAN.map(a=>`
      <div class="pz-label" style="margin:12px 0 6px">${a.label}</div>
      ${a.options.map(opt=>{
        const isSel=sel[a.id]===opt.id;
        const no=hecho||isSel?'':opt.no&&opt.no(d)||(clubSinFondos(d,opt.cost)?'Sin fondos':'');   // BUG-15 (v96)
        const cerrada=no||hecho;   // v114: con la decisión tomada se podían seguir tocando, sin que hicieran nada
        return`<button class="pz-opcion${isSel?' sel':''}${cerrada?' pz-bloqueado':''}" ${cerrada?'':`onclick="clubToggleMonthlySel('${a.id}','${opt.id}')"`}>
          <b>${opt.emoji} ${opt.text}</b><div class="pz-efectos">${opt.desc}${opt.cost?` · −€${opt.cost}`:''}</div>${no?motivoHTML(no):''}
        </button>`;
      }).join('')}`).join('')}
    ${hecho?`<button class="pz-btn" style="margin-top:12px" onclick="G.screen='clubHub';render()">← Volver al hub</button>`
      :`<button class="pz-btn" style="margin-top:12px" ${allChosen?'':'disabled'} onclick="doClubApplyMonthlyFull()">${allChosen?'Confirmar el plan →':'Elige una opción de cada'}</button>`}
  </div>`;
}

// RC-126 (v118): la crónica dice lo que ha pasado, con sus números
function clubCronica(d,c){
  const n=esc(d.name);
  if(!c.participaciones)return 'Este año no habéis corrido. El club ha seguido abierto, que no es poco.';
  if(c.wins>=2)return `Un año para recordar: ${n} ha ganado ${c.wins} de las ${c.carreras} carreras a las que ha ido.`;
  if(c.wins===1)return c.podiums>1?`Una victoria y ${plural(c.podiums-1,'podio más','podios más')}. El trabajo empieza a dar frutos.`:'Una victoria. Hay años enteros que se recuerdan por una sola mañana.';
  if(c.podiums>=2)return `Sin victorias, pero con ${c.podiums} podios. El nivel está ahí.`;
  if(c.podiums===1)return 'Un podio, y muchas mañanas de madrugar para conseguirlo.';
  if(c.dnfs>=2)return `Un año irregular: ${c.dnfs} abandonos pesan más que cualquier puesto.`;
  if(d.cohesion>=70)return 'Resultados discretos, pero nadie falta a un entreno.';
  if(d.cohesion<35)return 'El grupo está roto, y en carrera se nota.';
  return 'Un año de los que no salen en las fotos. Tocaba correrlo.';
}
function renderClubSeasonEnd(){
  const el=$main();
  hideChrome();
  const d=G.clubModeData;if(!d){G.screen='clubHub';render();return;}
  const results=d.seasonResults||[],c=clubSeasonClosing(d),f=c.fin,obj=d.seasonObjective,objMet=d.seasonObjectiveMet===true;
  // v96: esta pantalla solo ENSEÑA. Lo aplica doClubNextSeason(), con las mismas cuentas
  const llegan=results.filter(r=>!r.dnf).sort((a,b)=>a.pos-b.pos);
  const mejor=llegan[0],revelacion=llegan.find(r=>r.pos<=10&&!(r.runner.careerPodiums>0)&&r.runner.id!==mejor.runner.id);
  const mote=[mejor?`Lo mejor: <b>${esc(clubNombre(mejor.runner,d))}</b>, ${mejor.pos}.º en ${esc(mejor.race.name)}`:'',revelacion?`Sorpresa: <b>${esc(clubNombre(revelacion.runner,d))}</b>, ${revelacion.pos}.º en ${esc(revelacion.race.name)}`:''].filter(Boolean).join('<br>');
  const rDin=(d.cuentas||{}).reputacion||0,deCohObj=c.obj.cohesion-(c.rojo?10:0);
  const antes=clubNivel({reputacion:d.reputacion,socios:d.socios}),luego=clubNivel(f);
  // Paso 6 de la dirección visual (2026-10-30): tipo Resumen: franja de cierre, la crónica, el
  // objetivo como diagnóstico, cifras y filas de economía. Temporadas en rojo: punto rojo.
  el.innerHTML=`<div class="pz">
    <div class="pz-franja cierre">
      <div class="pz-franja-sub" style="margin:0 0 4px">${esc(d.name)}</div>
      <div class="pz-franja-num" style="font-size:40px">Temporada ${d.temporada}</div>
    </div>
    <div class="pz-tarjeta">
      <p style="margin:0 0 6px;font-style:italic">«${clubCronica(d,c)}»</p>
      ${mote?`<div class="pz-efectos">${mote}</div>`:''}
    </div>
    ${obj?`<div class="pz-diag ${objMet?'mas':'menos'}"><b>Objetivo de temporada${objMet?' cumplido':' no cumplido'}:</b> ${obj.label} · ${clubPremio(objMet?obj.reward:obj.penalty)}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Resultados</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">
      ${[['Carreras',c.carreras],['Victorias',c.wins],['Podios',c.podiums],['Abandonos',c.dnfs]].map(([l,v])=>`<div class="pz-tarjeta" style="margin:0;padding:8px 4px"><div class="pz-efectos">${l}</div><div class="pz-num" style="font-size:20px">${v}</div></div>`).join('')}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Dinero</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${clubEuros('Cuotas de socios',c.socioIncome)}
      ${c.totalPrize?clubEuros('Premios en carrera',c.totalPrize):''}
      ${(d.sponsorOutcomes||[]).map(o=>clubEuros(`${esc(o.name)} · ${esc(o.objective||'')}: ${o.met?'cumplido':'no cumplido, se va'}`,(o.base||0)+(o.bonus||0))).join('')}
      ${c.raceCosts>0?clubEuros('Inscripciones',-c.raceCosts):''}
      ${clubEuros('Sueldos de los corredores',-c.wages)}
      ${c.staffCost>0?clubEuros('Staff',-c.staffCost):''}
      ${clubFila('<b>El año</b>',`<b>${fmtEur(c.netBalance,true)}</b>`,c.netBalance>=0?'pz-mas':'pz-menos')}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Cómo queda el club</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${clubFila('Presupuesto',`<b>${fmtEur(f.presupuesto)}</b>`,f.presupuesto<0?'pz-menos':'')}
      ${clubFila(`Socios<div class="pz-efectos">${[c.socioGain?`${c.socioGain} por los resultados`:'',c.socioMkt?`${c.socioMkt} por la prensa`:'',c.socioLoss?`−${c.socioLoss} por no correr`:'',c.obj.socios?`${c.obj.socios} por el objetivo`:''].filter(Boolean).join(' · ')||'Sin cambios'}</div>`,`${d.socios} → <b>${f.socios}</b>`)}
      ${clubFila(`Reputación<div class="pz-efectos">${[rDin?`${rDin>0?'+':'−'}${Math.abs(rDin)} por resultados y patrocinadores`:'',c.obj.rep?`${c.obj.rep>0?'+':'−'}${Math.abs(c.obj.rep)} por el objetivo`:''].filter(Boolean).join(' · ')||'Sin cambios'}</div>`,`${entre(d.reputacion-rDin,0,100)} → <b>${f.reputacion}</b>`)}
      ${clubFila(`Cohesión${deCohObj?`<div class="pz-efectos">${[c.obj.cohesion?`${c.obj.cohesion>0?'+':'−'}${Math.abs(c.obj.cohesion)} por el objetivo`:'',c.rojo?'−10 por los números rojos':''].filter(Boolean).join(' · ')}</div>`:''}`,`${deCohObj?`${d.cohesion} → `:''}<b>${f.cohesion}/100</b>`)}
    </div>
    ${luego!==antes&&CLUB_LEVELS.indexOf(luego)>(d.nivelInicio??0)?`<div class="pz-diag mas"><b>${luego.icon} Ya sois ${luego.label}.</b></div>`:''}
    ${c.rojo?`<div class="pz-diag menos"><b>Cierras en números rojos:</b> ${(d.redSeasons||0)+1} de ${CLUB_RED_SEASONS_MAX} temporadas seguidas.</div>`:''}
    <button class="pz-btn" style="margin-top:12px" onclick="doClubNextSeason()">${d.temporada>=CLUB_ULTIMA_TEMPORADA?'Cerrar la última temporada →':`Temporada ${d.temporada+1} →`}</button>
    <button class="pz-btn sec" onclick="backToMainMenu()">← Menú principal</button>
  </div>`;
}

// RC-68 (v118): quien se retira tiene su momento
function renderClubDespedida(){
  const el=$main();hideChrome();
  const d=G.clubModeData;if(!d||!(d.despedidas||[]).length){G.screen='clubHub';render();return;}
  const cuenta=r=>[plural(r.temporadas||1,'temporada','temporadas'),r.wins?plural(r.wins,'victoria','victorias'):'',r.podiums?plural(r.podiums,'podio','podios'):''].filter(Boolean).join(' · ');
  const frase=r=>r.wins>=3?'En el club se hablará de sus carreras mucho después de que nadie recuerde los tiempos.'
    :r.podiums>=1?'Se lleva algún trofeo pequeño y deja un hueco grande.'
    :r.temporadas>=4?'Nunca subió a un podio y no faltó casi ningún domingo. De eso está hecho un club.'
    :'Ha estado poco tiempo. El suficiente para que se le eche de menos.';
  el.innerHTML=`<div class="pz">
    <div class="pz-franja transicion"><div class="pz-franja-sub" style="margin:0 0 4px">Fin de la temporada ${d.temporada-1}</div><div class="pz-franja-num" style="font-size:34px">${d.despedidas.length>1?'Cuelgan las zapatillas':'Cuelga las zapatillas'}</div></div>
    ${d.despedidas.map(r=>`<div class="pz-tarjeta"><div style="display:flex;gap:10px;align-items:center"><span style="font-size:26px">${r.flag}</span><span><b>${esc(r.name)}</b><div class="pz-efectos">${r.age} años${r.capitan?' · capitanía del club':''} · ${cuenta(r)}</div></span></div>
      <p style="margin:8px 0 0;font-style:italic;line-height:1.55">${frase(r)}</p></div>`).join('')}
    <button class="pz-btn" onclick="doClubSigue()">Seguir →</button>
  </div>`;
}

// v96 · Fin del Modo Club por quiebra: cinco temporadas seguidas cerrando en rojo.
// Paso 6 de la dirección visual (2026-10-30): tipo Momento negativo.
function renderClubDissolved(){
  const el=$main();
  hideChrome();
  const d=G.clubModeData;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja negativo">
      <div class="pz-franja-sub" style="margin:0 0 4px">🏚️ ${esc(d?.name||'Tu club')}${d?` · ${plural((d.historial||[]).length,'temporada','temporadas')}`:''}</div>
      <div class="pz-franja-num" style="font-size:36px">El club se disuelve</div>
    </div>
    <div class="pz-diag menos">${CLUB_RED_SEASONS_MAX} temporadas seguidas en números rojos. La junta no encuentra más
      dinero y el club cierra${d?` con una deuda de <b>${fmtEur(Math.abs(Math.min(0,d.presupuesto)))}</b>`:''}.</div>
    <button class="pz-btn" style="margin-top:12px" onclick="backToMainMenu()">← Menú principal</button>
  </div>`;
}

// RC-74 e I-30 (v118): el final del Club. Al llegar a Élite se ofrece, y a la 15.ª temporada llega.
// Tipo Cierre: quién fuiste antes, qué deja el club y su historia año a año.
function renderClubFinal(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const d=G.clubModeData;if(!d||!(d.fin||d.finOferta)){G.screen='clubHub';render();return;}
  const H=d.historial||[],lvl=clubNivel(d),n=H.length,wins=H.reduce((s,h)=>s+h.wins,0),podios=H.reduce((s,h)=>s+h.podiums,0);
  const elite=lvl.id==='elite',ini=CLUB_ARCHETYPES[d.archetype]?.socios||8;
  const texto=elite?`Empezasteis con ${ini} socios. Hoy sois ${d.socios}, y cuando el club se apunta a una carrera los demás miran quién viene.`
    :lvl.id==='nacional'?`No llegó a Élite. Se quedó en la puerta, corriendo contra los mejores del país, con ${d.socios} socios que antes no estaban.`
    :lvl.id==='regional'?`Un club de los que sostienen este deporte: ${d.socios} socios, carreras de las de siempre y alguien que abre el local cada tarde.`
    :`Sigue siendo un club de pueblo. ${plural(d.socios,'socio','socios')}, y cada domingo sale alguien a correr porque existe.`;
  const gente=[...(d.leyendas||[]),...clubTodos(d).map(r=>({name:r.name,wins:r.careerWins||0,podiums:r.careerPodiums||0,temporadas:r.seasonsInClub||0,sigue:true}))]
    .filter(r=>r.temporadas>0).sort((a,b)=>b.wins-a.wins||b.podiums-a.podiums||b.temporadas-a.temporadas).slice(0,3);
  const corre=finishedResults(G.careerHistory||[]),vida=G.carreraVida&&d._coachingHistory;
  const cifra=(l,v)=>`<div><div class="pz-label">${l}</div><div class="pz-num" style="font-size:22px">${v}</div></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja cierre" style="padding-top:30px">
      <svg class="pz-franja-fondo" viewBox="0 0 300 80" preserveAspectRatio="none" style="height:80%;opacity:.3"><path d="M0 80 L0 60 L50 38 L90 52 L140 20 L190 44 L240 26 L300 40 L300 80Z" style="fill:var(--line2)"/><path d="M0 70 L60 62 L120 48 L180 40 L240 30 L292 22" style="fill:none;stroke:var(--acc);stroke-width:2.5"/><circle cx="292" cy="22" r="4" style="fill:var(--acc)"/></svg>
      <div class="pz-franja-sub" style="position:relative;margin:0 0 2px">${d.fin==='quince'?`${n} temporadas`:`Temporada ${n}`} · ${lvl.label}</div>
      <div class="pz-franja-num" style="position:relative;font-size:36px">${esc(d.name)}</div>
      ${vida?`<div class="pz-franja-sub" style="position:relative">${esc(G.runner.name||'')} · ${G.runner.age} años</div>`:''}
    </div>
    <div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px"><div style="font-size:17px;line-height:1.5">${texto}</div>
      ${d.fin==='quince'?`<p style="margin:8px 0 0;line-height:1.5">${CLUB_ULTIMA_TEMPORADA} años son muchos. Dejas las llaves a gente que llegó cuando ya estaba todo montado.</p>`:d.fin?'<p style="margin:8px 0 0;line-height:1.5">Lo dejas aquí, arriba. El lunes abre el local otra persona.</p>':''}</div>
    ${vida?`<div class="pz-label" style="margin:6px 0">Antes de esto</div>
    <div class="pz-tarjeta"><div class="pz-diag"><b>Corriste.</b> ${corre.length?`${plural(corre.length,'carrera terminada','carreras terminadas')}, ${plural(corre.filter(r=>r.pos===1).length,'victoria','victorias')}.`:'Poco, pero lo bastante para saber de qué va.'}</div>
      <div class="pz-diag"><b>Entrenaste.</b> ${plural(d._coachingHistory.years,'año','años')}, y llegaste a ${d._coachingHistory.coachReputation}/100 de reputación.</div>
      <div class="pz-diag"><b>Y montaste un club.</b></div></div>`:''}
    <div class="pz-label" style="margin:6px 0">Lo que deja</div>
    <div class="pz-tarjeta" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
      ${[['Temporadas',n],['Victorias',wins],['Podios',podios],['Socios',d.socios],['Reputación',d.reputacion],['De la cantera',d.ascensos||0]].map(([l,v])=>cifra(l,v)).join('')}
    </div>
    ${gente.length?`<div class="pz-label" style="margin:6px 0">Nombres propios</div>
    <div class="pz-tarjeta" style="padding:2px 14px">${gente.map(r=>clubFila(`<b>${esc(r.name)}</b><div class="pz-efectos">${plural(r.temporadas,'temporada','temporadas')}${r.sigue?'':' · se retiró aquí'}</div>`,r.wins?plural(r.wins,'victoria','victorias'):r.podiums?plural(r.podiums,'podio','podios'):'—')).join('')}</div>`:''}
    <div class="pz-label" style="margin:6px 0">Año a año</div>
    <div class="pz-tarjeta" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr>${['Temp.','Reput.','Socios','Victorias','Dinero'].map((x,i)=>`<th class="pz-label" style="text-align:${i?'right':'left'};padding:4px 2px">${x}</th>`).join('')}</tr>
      ${H.map(h=>`<tr>${[h.temporada,h.reputacion,h.socios,h.wins,fmtEur(h.presupuesto)].map((x,i)=>`<td class="pz-num" style="text-align:${i?'right':'left'};padding:4px 2px;border-top:1px solid var(--line)">${x}</td>`).join('')}</tr>`).join('')}</table></div>
    ${d.fin?`<button class="pz-btn" style="margin-top:12px" onclick="backToMainMenu()">← Menú principal</button>`
      :`<button class="pz-btn" style="margin-top:12px" onclick="doClubTrasElite(true)">Dejarlo aquí, en lo más alto</button>
        <button class="pz-btn sec" onclick="doClubTrasElite(false)">Seguir hasta la temporada ${CLUB_ULTIMA_TEMPORADA}</button>`}
  </div>`;
}

// Paso 6 de la dirección visual (2026-10-30): tipo Evento, familia gente; cada opción con todos sus
// efectos en línea (+ verde, − rojo).
function renderClubEvent(){
  const el=$main();
  const d=G.clubModeData;if(!d||!d.pendingEvent){G.screen='clubHub';render();return;}
  const ev=d.pendingEvent;
  el.innerHTML=`<div class="pz">
    <span class="pz-etiqueta fam-gente">📣 Evento del club</span>
    <div class="pz-titulo">${esc(ev.title)}</div>
    ${ev.body?`<p class="pz-sub">${esc(ev.body)}</p>`:''}
    ${ev.nuevo?`<div class="pz-diag" style="margin-bottom:10px">${specDe(ev.nuevo.spec,ev.nuevo)} · potencial ${ev.nuevo.potential} · ${['Res','Vel','Sub','Baj'].map((k,i)=>k+' '+ev.nuevo.stats[['resistencia','velocidad','subida','bajada'][i]]).join(' · ')}</div>`:''}
    ${ev.options.map((opt,i)=>{const sinFondos=clubSinFondos(d,opt.cost);return`<button class="pz-opcion sin-check${sinFondos?' pz-bloqueado':''}" ${sinFondos?'':`onclick="doClubEvent(${i})"`}>
      <b>${esc(opt.text)}</b>
      <div class="pz-efectos">${clubEfectos(opt,ev,d)}</div>${sinFondos?motivoHTML('Sin fondos'):''}
    </button>`;}).join('')}
    <button class="pz-btn sec" onclick="G.screen='clubHub';render()">← Pensarlo</button>
  </div>`;
}
