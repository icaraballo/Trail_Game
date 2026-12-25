// ══════════════════════════════════════════════════════════════════
//  PANEL DE DESARROLLO, LOS MANDOS (v135) — solo con ?dev=1
//   §1 Campos que se editan, por modo · §2 Qué ha cambiado, en llano · §3 Mandos de carrera
//   §4 Logros: cumplirlos poniendo lo que piden · §5 Eventos: sacarlos y comparar sus opciones
//   §6 Órdenes escritas
//  No pinta nada: eso es devpanel.js. Usa devescenas.js (la copia, los pasos y las escenas).
// ══════════════════════════════════════════════════════════════════

// ══ §1 CAMPOS ══════════════════════════════════════════════════════
// {sec, txt, k: ruta de G, min, max, tipo: num|sel|bool|txt, opts, lee, pon, si, alias}
const DEV_HAB=['resistencia','velocidad','subida','bajada','nutricion','mental'];
const devHab=(base,sec='Habilidades',ks=DEV_HAB)=>ks.map(k=>({sec,k:base+'.'+k,txt:statTxt(k),min:0,max:100}));
const devModosClasico=[['facil','Fácil'],['medio','Medio'],['dificil','Difícil'],['hardcore','Hardcore']];
const devEspecialidades=()=>Object.keys(SPEC_LABEL).map(k=>[k,yo(SPEC_LABEL[k])]);
const DEV_CORREDOR=[
  ...devHab('runner.stats'),
  {sec:'Quién eres',k:'runner.name',txt:'Nombre',tipo:'txt'},
  {sec:'Quién eres',k:'runner.genero',txt:'Género',tipo:'sel',opts:()=>[['m','Corredor'],['f','Corredora']]},
  {sec:'Quién eres',k:'runner.age',txt:'Edad',min:16,max:80,alias:'años'},
  {sec:'Quién eres',k:'runner.specialty',txt:'Especialidad',tipo:'sel',opts:devEspecialidades},
];
// Las carreras de un historial: subir añade las que faltan; bajar quita las últimas que cuentan
function devPonCarreras(que,n){
  const h=G.careerHistory=[...(G.careerHistory||[])],es={n:r=>!isDNF(r),wins:r=>!isDNF(r)&&r.pos===1,podiums:r=>!isDNF(r)&&r.pos<=3}[que];
  let hay=h.filter(es).length;n=Math.max(0,Math.round(n));
  while(hay<n&&h.length<2000){h.push(devCarreraHecha({pos:que==='wins'?1:que==='podiums'?2:8}));hay++;}
  while(hay>n){for(let i=h.length-1;i>=0;i--)if(es(h[i])){h.splice(i,1);break;}hay--;}
}
function devCarreraHecha(o={}){const r=o.race||RACES_DB[0];return {name:r.name,year:G.year||1,edad:G.runner.age||25,time:7200,pos:1,dnf:false,prize:0,catPos:1,catTotal:5,catName:'',ranking:G.ranking||999,...o,race:undefined};}
const DEV_CAMPOS={
  clasico:[...DEV_CORREDOR,
    {sec:'Quién eres',k:'ranking',txt:'Ranking',min:1,max:999},{sec:'Quién eres',k:'specRanking',txt:'Ranking de especialidad',min:1,max:999},
    {sec:'Quién eres',k:'followers',txt:'Seguidores',min:0,alias:'fama'},
    {sec:'Quién eres',k:'gameMode',txt:'Dificultad',tipo:'sel',opts:()=>devModosClasico,si:()=>G.gameMode!=='expres'},
    {sec:'Quién eres',k:'year',txt:'Año',min:1,max:60,nota:'Solo cambia el número. Para vivir los años, «Adelantar»'},
    {sec:'Dinero',k:'money',txt:'Dinero',min:0,alias:'euros €'},{sec:'Dinero',k:'debt',txt:'Deuda',min:0},
    {sec:'Dinero',k:'forcedFullTime',txt:'Jornada obligada',tipo:'bool'},
    {sec:'Lo que llevas',k:'totalCareerKm',txt:'Kilómetros',min:0,alias:'km'},
    {sec:'Lo que llevas',k:'*n',txt:'Carreras',min:0,max:1500,lee:()=>careerAgg().n,pon:v=>devPonCarreras('n',v)},
    {sec:'Lo que llevas',k:'*wins',txt:'Victorias',min:0,max:1500,lee:()=>careerAgg().wins,pon:v=>devPonCarreras('wins',v)},
    {sec:'Lo que llevas',k:'*podiums',txt:'Podios',min:0,max:1500,lee:()=>careerAgg().podiums,pon:v=>devPonCarreras('podiums',v)},
    {sec:'Lo que llevas',k:'raceAbandonedCount',txt:'Abandonos',min:0},{sec:'Lo que llevas',k:'stormSurvivedCount',txt:'Tormentas',min:0},
    {sec:'Lo que llevas',k:'fairPlayCount',txt:'Gestos honestos',min:0},{sec:'Lo que llevas',k:'clubReputation',txt:'Nombre en el club',min:0,max:100},
    {sec:'El cuerpo',k:'runner.energy',txt:'Energía',min:0,max:130},{sec:'El cuerpo',k:'runner.hydration',txt:'Hidratación',min:0,max:130,alias:'agua'},
    {sec:'El cuerpo',k:'runner.legs',txt:'Piernas',min:0,max:130},{sec:'El cuerpo',k:'bodyLoad',txt:'Carga',min:0,max:100},
    {sec:'El cuerpo',k:'injuryRacesLeft',txt:'Carreras de baja',min:0,max:20,si:()=>!!G.injuryType},{sec:'El cuerpo',k:'gelsCarried',txt:'Geles',min:0,max:10}],
  coach:[
    ...devHab('coachAthlete.currentStats','Habilidades de tu atleta'),
    {sec:'Tu atleta',k:'coachAthlete.age',txt:'Edad',min:16,max:60},{sec:'Tu atleta',k:'coachTrust',txt:'Confianza',min:0,max:100},
    {sec:'Tu atleta',k:'coachBodyLoad',txt:'Carga',min:0,max:100},
    {sec:'Tu atleta',k:'coachAthlete.personality',txt:'Carácter',tipo:'sel',opts:()=>[...new Set([...COACH_ATHLETE_POOL,...LIFE_ATHLETE_POOL].map(a=>a.personality))].map(p=>[p,p])},
    {sec:'Tú',k:'coachReputation',txt:'Reputación',min:0,max:100},{sec:'Tú',k:'coachEarnings',txt:'Dinero ganado',min:0,alias:'dinero'},
    {sec:'Tú',k:'coachSeason',txt:'Temporada',min:1,max:40},{sec:'Tú',k:'coachGels',txt:'Geles',min:0,max:10}],
  club:[
    {sec:'El club',k:'clubModeData.presupuesto',txt:'Presupuesto',alias:'dinero'},{sec:'El club',k:'clubModeData.socios',txt:'Socios',min:3,max:2000},
    {sec:'El club',k:'clubModeData.reputacion',txt:'Reputación',min:0,max:100},{sec:'El club',k:'clubModeData.cohesion',txt:'Cohesión',min:0,max:100},
    {sec:'El club',k:'clubModeData.temporada',txt:'Temporada',min:1,max:15},{sec:'El club',k:'clubModeData.redSeasons',txt:'Temporadas en rojo',min:0,max:4}],
  canicross:[
    {sec:'El perro',k:'dog.name',txt:'Nombre',tipo:'txt'},{sec:'El perro',k:'dog.bond',txt:'Vínculo',min:0,max:100},{sec:'El perro',k:'dog.health',txt:'Salud',min:0,max:100},
    {sec:'El perro',k:'dog.speed',txt:'Velocidad del perro',min:0,max:100},{sec:'El perro',k:'dog.stamina',txt:'Resistencia del perro',min:0,max:100},
    {sec:'El perro',k:'dog.mood',txt:'Humor',min:0,max:100},{sec:'El perro',k:'dog.fatigue',txt:'Cansancio',min:0,max:100},{sec:'El perro',k:'dog.age',txt:'Edad del perro',min:1,max:15},
    {sec:'Vosotros',k:'cnMoney',txt:'Dinero'},{sec:'Vosotros',k:'cnSeason',txt:'Temporada',min:1,max:40},{sec:'Vosotros',k:'followers',txt:'Seguidores',min:0},
    {sec:'Vosotros',k:'*cnwins',txt:'Victorias',min:0,max:300,lee:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length,pon:v=>devPonCn(v)},
    ...DEV_CORREDOR],
  protectora:[
    {sec:'La casa',k:'cnMoney',txt:'Dinero'},{sec:'La casa',k:'prote.repu',txt:'Buen nombre',min:0,max:100,alias:'reputación'},{sec:'La casa',k:'followers',txt:'Seguidores',min:0},
    {sec:'La casa',k:'prote.anio',txt:'Año',min:1,max:40},{sec:'La casa',k:'prote.mes',txt:'Mes',min:1,max:12},{sec:'La casa',k:'prote.horasExtra',txt:'Horas de más',min:-40,max:40},
    {sec:'La casa',k:'prote.rojo',txt:'Meses en rojo',min:0,max:3},{sec:'La casa',k:'runner.age',txt:'Tu edad',min:18,max:90}],
  ultratrail:[
    {sec:'Preparación',k:'ut.prep.base',txt:'Base',min:0,max:100},{sec:'Preparación',k:'ut.prep.encaje',txt:'Encaje',min:0,max:100},{sec:'Preparación',k:'ut.prep.estomago',txt:'Estómago',min:0,max:100},
    {sec:'Preparación',k:'ut.prep.nocturna',txt:'Nocturna',min:0,max:100},{sec:'Preparación',k:'ut.prep.termica',txt:'Térmica',min:0,max:100},
    {sec:'Tu vida',k:'ut.dinero',txt:'Dinero',min:0},{sec:'Tu vida',k:'ut.veterania',txt:'Veteranía',min:0,max:100},{sec:'Tu vida',k:'ut.carga',txt:'Carga',min:0,max:100},
    {sec:'Tu vida',k:'ut.temporada',txt:'Temporada',min:1,max:40},{sec:'Tu vida',k:'ut.semana',txt:'Semana',min:1,max:52},
    {sec:'Tu vida',k:'ut.escalon',txt:'Trabajo',tipo:'sel',opts:()=>Object.entries(UT_ESCALONES).map(([k,e])=>[k,e.label])},
    {sec:'Tu vida',k:'ut.material.zapatillasKm',txt:'Km de zapatillas',min:0},
    ...DEV_CORREDOR],
  ultra:[...devHab('runner.stats')],
  backyard:[
    {sec:'Tú',k:'by.piernas',txt:'Piernas',min:0,max:100},{sec:'Tú',k:'by.energia',txt:'Energía',min:0,max:100},{sec:'Tú',k:'by.lucidez',txt:'Lucidez',min:0,max:100},
    {sec:'Tú',k:'by.animo',txt:'Ánimo',min:0,max:100},{sec:'Tú',k:'by.pies',txt:'Ampollas',min:0,max:3},{sec:'Tú',k:'by.lap',txt:'Vueltas',min:0,max:200}],
};
DEV_CAMPOS.expres=DEV_CAMPOS.clasico;
const DEV_EN_ULTRA=[
  {sec:'En carrera',k:'runner.energy',txt:'Energía',min:0,max:100},{sec:'En carrera',k:'runner.hydration',txt:'Hidratación',min:0,max:100,alias:'agua'},{sec:'En carrera',k:'runner.legs',txt:'Piernas',min:0,max:100},
  {sec:'En carrera',k:'ut.carrera.lucidez',txt:'Lucidez',min:0,max:100},{sec:'En carrera',k:'ut.carrera.pies',txt:'Ampollas',min:0,max:3}];
// Los de ahora mismo: solo los que existen en esta partida
function devCampos(){
  if(!partidaViva()&&!G.by)return [];
  const m=devModo(),l=[...((m==='ultra'||m==='ultratrail')&&ultraCarrera()&&!ultraCarrera().fin?DEV_EN_ULTRA:[]),...(DEV_CAMPOS[m]||[])];
  if(m==='club')G.clubModeData.plantilla.forEach((r,i)=>{
    const sec=r.name;l.push({sec,k:`clubModeData.plantilla.${i}.age`,txt:'Edad',min:16,max:60});
    Object.keys(r.stats).forEach(k=>l.push({sec,k:`clubModeData.plantilla.${i}.stats.${k}`,txt:statTxt(k),min:0,max:100}));
    l.push({sec,k:`clubModeData.plantilla.${i}.personality`,txt:'Carácter',tipo:'sel',opts:()=>Object.entries(CLUB_CARACTER).map(([k,c])=>[k,gen(c.label||k,r)])});
  });
  if(m==='protectora')prAcogidos().forEach(d=>{const i=G.prote.perros.indexOf(d);l.push({sec:'Los perros',k:`prote.perros.${i}.suelto`,txt:d.name+', confianza',min:0,max:100});});
  if(G.carreraVida&&m==='coach')l.push({sec:'Tú',k:'runner.age',txt:'Tu edad',min:18,max:90});
  return l.filter(f=>(!f.si||f.si())&&(f.lee||devGetPath(G,f.k)!==undefined));
}
const devLee=f=>f.lee?f.lee():devGetPath(G,f.k);
function devValor(f,raw){
  if(f.tipo==='txt')return cleanSavedText(String(raw)).slice(0,40);
  if(f.tipo==='bool')return raw===true||raw==='true'||/^s[ií]$/i.test(raw);
  if(f.tipo==='sel'){const o=f.opts().find(([v,t])=>String(v)===String(raw)||devNorm(t)===devNorm(raw));if(!o)throw new Error('«'+raw+'» no vale. Puede ser: '+f.opts().map(x=>x[1]).join(', '));return o[0];}
  // 5.000 y 5000 son cinco mil; 2,5 son dos y medio
  const s=String(raw).trim().replace(/[€%\s]|\.?[ºª]$/g,'').replace(/−/g,'-').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.');
  if(s===''||!Number.isFinite(Number(s)))throw new Error('«'+raw+'» no es un número');
  let n=Number(s);
  if(f.min!=null)n=Math.max(f.min,n);if(f.max!=null)n=Math.min(f.max,n);
  return n;
}
// Cambia un dato y deja que el juego reaccione. Devuelve los logros que han saltado
function devEdita(f,raw){
  const v=devValor(f,raw);
  if(f.pon)f.pon(v);else devSetPath(G,f.k,v);
  if(f.k==='dog.bond'){const d=cnActiveDog();d.peakBond=Math.max(d.peakBond||0,v);}
  return devReacciona();
}
function devReacciona(cierre){
  if(['clasico','expres','canicross'].includes(devModo())&&typeof checkFollowerThresholds==='function')checkFollowerThresholds();
  return checkAndUnlockAchievements(!!cierre)||[];
}
function devPonCn(n,extra={}){
  const h=G.cnRaceResults=[...(G.cnRaceResults||[])],es=r=>!r.dnf&&r.pos===1;let hay=h.filter(es).length;
  while(hay<n&&h.length<1000){h.push(devCnHecha(extra));hay++;}
  while(hay>n){for(let i=h.length-1;i>=0;i--)if(es(h[i])){h.splice(i,1);break;}hay--;}
}
function devCnHecha(o={}){const r=CANICROSS_RACES.find(x=>x.tier===(o.tier||1))||CANICROSS_RACES[0];return {raceId:r.id,raceName:r.name,season:G.cnSeason||1,dogId:cnActiveDog()?.id,pos:1,time:2400,dnf:false,dnfReason:null,bondDelta:1,prize:0,km:r.km||6,tier:r.tier||1,catPos:1,edad:G.runner.age||30,vinculo:60,temp:8,minSync:70,...o};}

// Perfiles de corredor: los de siempre y los que guardes
function devPerfiles(){
  const l=devLSGet('dev_perfiles',[]);
  return [...Object.keys(SPEC_STATS).map(k=>({nombre:yo(SPEC_LABEL[k]||k),st:SPEC_STATS[k],esp:k})),{nombre:'Todo a 100',st:Object.fromEntries(DEV_HAB.map(k=>[k,100]))},{nombre:'Todo a 30',st:Object.fromEntries(DEV_HAB.map(k=>[k,30]))},...(Array.isArray(l)?l.map(x=>({...x,mio:true})):[])];
}
function devStatsDe(){const m=devModo();return m==='coach'?G.coachAthlete?.currentStats:m==='club'?G.clubModeData.plantilla[0]?.stats:m==='backyard'?null:G.runner.stats;}
function devPonPerfil(p){const s=devStatsDe();if(!s)throw new Error('Aquí no hay habilidades que cambiar');Object.keys(s).forEach(k=>{if(p.st[k]!=null)s[k]=p.st[k];});if(p.esp&&s===G.runner.stats)G.runner.specialty=p.esp;}
function devGuardaPerfil(nombre){
  const s=devStatsDe();nombre=String(nombre||'').trim().slice(0,30);if(!s||!nombre)throw new Error('Ponle un nombre al perfil');
  const l=devLSGet('dev_perfiles',[]).filter(p=>p.nombre!==nombre);l.push({nombre,st:{...s}});devLSSet('dev_perfiles',l);return nombre;
}
function devBorraPerfil(nombre){devLSSet('dev_perfiles',devLSGet('dev_perfiles',[]).filter(p=>p.nombre!==nombre));}

// ══ §2 QUÉ HA CAMBIADO, EN LLANO ═══════════════════════════════════
const devSeg=v=>typeof v==='number'?fmt(Math.abs(Math.round(v))):v;
// [expresión sobre la ruta, texto (o función), tipo: ''|euros|tiempo|malo (subir es peor)|no (no se enseña)]
const DEV_LLANO=[
  [/^(screen|activeTab|currentQuarter|seasonPhase|raceEvent|coachRaceAnimIdx|rivalRadio|rivalIncidents|clima$|midRaceEvent|pendingEvent|cnRaceState|coachRaceData|coachRaceEventPending|coachPendingEvent|aidSelected|paceLog|seasonDiary|careerRaceHistory|raceResults|coachEventLog|coachDecisionLog|runName|achievementMeta|unlockedAchievements|trainingLog|monthlyEvents|climaPrevio|rutaVista|coachLastDialogue|coachLastTraining|lastRaceGains|dayCondition|selectedRaces|rivalFichas|nemesisLog|trainingApplied|trainingPlan|cnNotebook|yearStartMoney|porTrimestre|ut\.(diario|calendario|movs|carrera\.log)|by\.(log|rivals)|clubModeData\.(calAssignments|noticias|rivalClubs|mercado|juveniles|cuentas)|prote\.(diario|movs|ultimos|puerta))/,'','no'],
  [/^money$|^cnMoney$|^ut\.dinero$/,'Dinero','euros'],[/^clubModeData\.presupuesto$/,'Presupuesto','euros'],[/^coachEarnings$/,'Dinero ganado','euros'],
  [/^debt$/,'Deuda','eurosmalo'],[/^time$/,'Tiempo','tiempo'],[/^followers$/,'Seguidores',''],[/^ranking$/,'Ranking','puesto'],[/^specRanking$/,'Ranking de especialidad','puesto'],
  [/^runner\.stats\.(\w+)$/,m=>statTxt(m[1]),''],[/^runner\.energy$/,'Energía',''],[/^runner\.hydration$/,'Hidratación',''],[/^runner\.legs$/,'Piernas',''],[/^runner\.age$/,'Edad',''],
  [/^bodyLoad$|^coachBodyLoad$|^ut\.carga$/,'Carga','malo'],[/^animo$/,'Ánimo',''],[/^injuryType$/,'Lesión',v=>INJURY_TYPES[v]?.label||(v?v:'ninguna')],[/^injuryRacesLeft$/,'Carreras de baja','malo'],
  [/^totalCareerKm$/,'Kilómetros',''],[/^careerHistory/,'Carreras en el historial',''],[/^raceAbandonedCount$/,'Abandonos','malo'],[/^fairPlayCount$/,'Gestos honestos',''],
  [/^stormActive$/,'Tormenta',''],[/^stormProtected$/,'Chubasquero puesto',''],[/^year$|^coachSeason$|^cnSeason$|temporada$|^prote\.anio$/,'Temporada',''],
  [/^coachReputation$|^clubModeData\.reputacion$|^prote\.repu$/,'Reputación',''],[/^coachTrust$/,'Confianza',''],[/^coachAthlete\.currentStats\.(\w+)$/,m=>statTxt(m[1])+' (atleta)',''],
  [/^clubReputation$/,'Nombre en el club',''],[/^clubModeData\.cohesion$/,'Cohesión',''],[/^clubModeData\.socios$/,'Socios',''],
  [/^clubModeData\.plantilla\.(\d+)\.stats\.(\w+)$/,m=>(G.clubModeData?.plantilla[m[1]]?.name||'Corredor')+', '+m[2],''],
  [/^dogs\.\d+\.bond$|^dog\.bond$/,'Vínculo',''],[/^dogs\.\d+\.health$|^dog\.health$/,'Salud del perro',''],[/^dogs\.\d+\.mood$/,'Humor del perro',''],[/^dogs\.\d+\.fatigue$/,'Cansancio del perro','malo'],
  [/^dogs\.\d+\.speed$/,'Velocidad del perro',''],[/^dogs\.\d+\.stamina$/,'Resistencia del perro',''],[/^dogs\.\d+\.age$/,'Edad del perro',''],[/^dogs\.\d+\.injuryRaces$/,'Meses de baja del perro','malo'],
  [/^gelsCarried$|^coachGels$/,'Geles',''],[/^nemesis\.(wins|perdidas)$/,m=>m[1]==='wins'?'Némesis: te ha ganado':'Némesis: le has ganado',''],
  [/^ut\.prep\.(\w+)$/,m=>UT_PREPS.find(p=>p[0]===m[1])?.[1]||m[1],''],[/^ut\.veterania$/,'Veteranía',''],[/^ut\.semana$/,'Semana',''],[/^ut\.carrera\.lucidez$|^by\.lucidez$/,'Lucidez',''],[/^ut\.carrera\.pies$|^by\.pies$/,'Ampollas','malo'],
  [/^by\.piernas$/,'Piernas',''],[/^by\.energia$/,'Energía',''],[/^by\.animo$/,'Ánimo',''],[/^by\.lap$/,'Vueltas',''],[/^prote\.horasExtra$/,'Horas de más este mes',''],[/^prote\.perros\.(\d+)\.suelto$/,m=>(G.prote?.perros[m[1]]?.name||'Un perro')+', confianza',''],
  [/^gameMode$/,'Modo',v=>modeLabelOf(v)||v],[/^carreraVida$|^lifecyclePhase$/,'Carrera de Vida',''],
];
const devSiNo=v=>v===true?'sí':v===false?'no':v==null?'nada':v;
function devNumTxt(v){if(typeof v!=='number')return String(devSiNo(v));const a=Math.abs(v);return (v<0?'−':'')+(Number.isInteger(v)?fmtMiles(a):String(Math.round(a*10)/10).replace('.',','));}
// Lista de {txt, valor, bien: true|false|null} con lo que entiende una persona, y cuántos datos internos más
function devLlano(diff){
  const out=[];let internos=0;const vistos=new Set();
  for(const [k,a,b] of diff){
    const r=DEV_LLANO.find(x=>x[0].test(k));
    if(!r){internos++;continue;}
    const [re,t,tipo]=r;if(tipo==='no'){internos++;continue;}
    const txt=typeof t==='function'?t(k.match(re)):t;if(vistos.has(txt))continue;vistos.add(txt);
    const d=typeof a==='number'&&typeof b==='number'?b-a:null;let valor,bien=null;
    if(typeof tipo==='function')valor=tipo(a)+' → '+tipo(b);
    else if(tipo==='tiempo'){if(d==null||Math.round(d)===0)continue;valor=(d>0?'+':'−')+devSeg(d);bien=d<0;}
    else if(tipo.startsWith('euros')){valor=fmtEur(a||0)+' → '+fmtEur(b||0);if(d!=null){valor+=` (${fmtEur(d,true)})`;bien=tipo==='eurosmalo'?d<0:d>0;}}
    else{if(d!=null&&Math.abs(d)<0.05){internos++;continue;}valor=devNumTxt(a)+' → '+devNumTxt(b);if(d!=null){if(tipo!=='puesto')valor+=` (${d>0?'+':'−'}${devNumTxt(Math.abs(d))})`;bien=tipo==='malo'||tipo==='puesto'?d<0:d>0;}}
    out.push({txt,valor,bien});
  }
  return {lista:out,internos};
}

// ══ §3 MANDOS DE CARRERA ═══════════════════════════════════════════
// Cómo vas ahora: {pos, total} o null si no hay carrera
function devPuesto(){
  const m=devModo();
  if(m==='coach'){const d=G.coachRaceData;if(!d||G.screen!=='coachRace')return null;const i=Math.max(0,Math.min(d.segments.length,G.coachRaceAnimIdx)-1);return {pos:d.segments[i].puesto,total:(d.rivals||[]).length+1};}
  if(m==='canicross'){const rs=G.cnRaceState;if(!rs||rs.done||G.screen!=='canicrossSegment')return null;const t=rs.rivals.map(r=>cnRivalTime(r,rs.currentSeg)).filter(Number.isFinite);return {pos:t.filter(x=>x<rs.time+(rs.timePenalty||0)).length+1,total:t.length+1};}
  if(m==='ultratrail'||m==='ultra'){const c=ultraCarrera();if(!c||c.fin||!/^ut(Bloque|Bolsa|Evento)$/.test(G.screen))return null;return {pos:c.rivales.filter(r=>!r.out&&r.time<G.time).length+1,total:c.rivales.filter(r=>!r.out).length+1};}
  if(m==='clasico'||m==='expres'){if(!devEnCarrera())return null;return {pos:G.rivals.filter(r=>r.time<G.time).length+1,total:G.rivals.length+1};}
  return null;
}
// Ponerte en un puesto sin acabar la carrera
function devPonPuesto(n){
  const p=devPuesto();if(!p)throw new Error('No hay carrera en marcha');
  const m=devModo();n=Math.max(1,Math.min(Math.round(n),p.total));
  if(m==='coach'){const d=G.coachRaceData,s=d.segments[Math.max(0,G.coachRaceAnimIdx-1)];s.dT+=devTiempoPara(n,d.rivals.map(r=>r.time*s.parte))-s.cumTime;coachRecalcula(d);return;}
  if(m==='canicross'){const rs=G.cnRaceState;if(!rs.currentSeg)throw new Error('Corre antes el primer tramo: en la salida vais todos a la vez');rs.time=devTiempoPara(n,rs.rivals.map(r=>cnRivalTime(r,rs.currentSeg)))-(rs.timePenalty||0);return;}
  if(m==='ultratrail'||m==='ultra'){const c=ultraCarrera();if(!c.bloque)throw new Error('Corre antes el primer tramo: en la salida vais todos a la vez');G.time=devTiempoPara(n,c.rivales.filter(r=>!r.out).map(r=>r.time));return;}
  if(!G.seg)throw new Error('Corre antes el primer tramo: en la salida vais todos a la vez');
  G.time=Math.round(devTiempoPara(n,G.rivals.map(r=>r.time)));
}
// Si no hay carrera en marcha, juega hasta la próxima
function devACarrera(){
  if(devPuesto())return;
  const m=devModo(),s={clasico:'segment',expres:'segment',coach:'coachRace',canicross:'canicrossSegment',ultratrail:'utBloque',ultra:'utBloque',backyard:'byCorral'}[m];
  if(!s)throw new Error(m==='club'?'En el club las carreras se corren al cerrar el calendario: usa «Hasta el balance»':'En este modo no hay carreras tuyas');
  if(G.screen===s)return;
  devAvanza(()=>G.screen===s,{que:'llegar a la próxima carrera'});
}
function devNoTermina(){
  const m=devModo();devACarrera();
  if(m==='coach')return coachAbandona('evento');
  if(m==='canicross'){const rs=G.cnRaceState;rs.pendingEvent=null;rs.retired=true;return cnFinishRace();}
  if(m==='ultratrail'||m==='ultra'){ultraRetirarse();G.screen='utFin';return;}
  if(m==='backyard')return devAcabaEn(99);
  G.midRaceEvent=null;clearExpressTimer();doAbandonConfirmed();
}
// Hasta el balance del año
const DEV_BALANCE={clasico:'seasonBalance',expres:'expresSeasonBalance',coach:'coachSeasonEnd',club:'clubSeasonEnd',canicross:'canicrossSeasonBalance',ultratrail:'utTemporada'};
function devAlBalance(fin){const m=devModo(),s=DEV_BALANCE[m];if(!s)throw new Error('Este modo no tiene balance');devAvanza(()=>G.screen===s,{que:'llegar al balance',fin});}
// «Canicross, temporada 5»: con tu partida si ya es de ese modo y vas antes; si no, una nueva
const DEV_MODO_NUEVO={clasico:'medio',expres:'expres',coach:'coach',club:'club',canicross:'canicross',ultratrail:'ultratrail',protectora:'protectora',ultra:'ultra',backyard:'backyard'};
// Entrenador sin atleta o Canicross sin perro no dan para nada: se elige uno
function devConQuien(){
  const m=devModo();
  if(m==='coach'&&!G.coachAthlete)devAvanza(()=>G.screen==='coachHome'&&!!G.coachAthlete,{que:'tener atleta'});
  if(m==='canicross'&&!cnActiveDog())devAvanza(()=>!!cnActiveDog(),{que:'tener perro'});
}
function devAModo(m,anio,fin='normal'){
  if(devModo()!==m||!partidaViva()||anio<devAnio()){
    if(m==='protectora')devPrNueva();else devNueva(DEV_MODO_NUEVO[m],{vida:m==='clasico'});
    if(m!=='protectora')devCallado(render);
    devConQuien();
  }
  if(anio>1&&(m==='ultra'||m==='backyard'))throw new Error('El '+DEV_MODO_TXT[m]+' es una carrera suelta: no tiene temporadas');
  if(anio>devAnio())devPasaTemporadas(anio-devAnio(),fin);
}
const DEV_CLIMAS={clasico:()=>[['soleado','Sol'],['nublado','Nublado'],...Object.entries(CLIMA_EXTREMO).map(([k,c])=>[k,c.label])],ultra:()=>Object.entries(ULTRA_TIEMPO).map(([k,c])=>[k,c.label])};
function devClima(k){
  const m=devModo();
  if(m==='ultra'||m==='ultratrail'){const c=ultraCarrera();if(!c)throw new Error('No hay carrera');c.tiempo=k;return;}
  if(!devEnCarrera()&&G.screen!=='preRace'){devArm('weather',CLIMA_EXTREMO[k]?'extremo':k);return;}
  G.clima=CLIMA_EXTREMO[k]?k:null;G.weather=G.clima?'extremo':k;
}

// ══ §4 LOGROS ══════════════════════════════════════════════════════
// Qué hacer para cumplir cada uno: poner lo que pide y que el juego lo dé solo. Lo que no está aquí lo resuelve
// devCumpleNumero() leyendo la condición («G.followers >= 1000»). Si ninguno puede, se dice.
const devMarcas=n=>{const l=SPONSORS_DB.slice().sort((a,b)=>(b.tier||0)-(a.tier||0));const cats=['zapatillas','ropa','nutricion','tecnologia'];cats.slice(0,n).forEach(c=>{const s=l.find(x=>x.cat===c);if(s)G.sponsors={...G.sponsors,[c]:{...s}};});};
const devGanaEnAnios=(anios,porAnio,name)=>{const h=G.careerHistory=[...(G.careerHistory||[])];anios.forEach(y=>{for(let i=0;i<porAnio;i++)h.push(devCarreraHecha({year:y,name:name||RACES_DB[i%RACES_DB.length].name}));});};
const devLesionesAnio=n=>{G.injuryHistory=Array.from({length:n},()=>({type:'tendinitis',label:'Tendinitis',race:'',year:G.year,km:0}));};
const devAnioLimpio=(n,pos=1)=>{devLesionesAnio(0);G.raceAbandonedCount=0;G._abandonsByYear={};G.careerHistory=(G.careerHistory||[]).filter(r=>r.year!==G.year);G.raceResults=[];for(let i=0;i<n;i++){const r=devCarreraHecha({pos,name:RACES_DB[i].name});G.careerHistory.push(r);G.raceResults.push({...r,id:RACES_DB[i].id});}};
const devCnAnio=(n,o={})=>{G.cnRaceResults=(G.cnRaceResults||[]).filter(r=>r.season!==(G.cnSeason||1));for(let i=0;i<n;i++)G.cnRaceResults.push(devCnHecha(o));};
const devCnPon=(n,o)=>{G.cnRaceResults=[...(G.cnRaceResults||[])];for(let i=0;i<n;i++)G.cnRaceResults.push(devCnHecha(o));};
const devAtletas=(n,o={})=>{G.coachAthleteHistory=[...(G.coachAthleteHistory||[])];for(let i=0;i<n;i++)G.coachAthleteHistory.push({name:COACH_ATHLETE_POOL[i%COACH_ATHLETE_POOL.length].name,season:i+1,wins:1,podiums:2,trust:80,races:4,...o});};
const devUltraHecha=(o={})=>{const r=ULTRA_RACES.find(x=>x.id===o.id)||ULTRA_RACES.find(x=>x.tipo===o.tipo)||ULTRA_RACES[0];G.ut.historial.push({t:G.ut.temporada,id:r.id,name:r.name,tipo:r.tipo,kind:'finisher',motivo:null,pos:12,finishers:40,tiempo:r.km*600,km:r.km,indice:60,variante:null,...o});};
const devHastaAnio=y=>{if(G.year<y)G.year=y;};
const devExpres=()=>{if(G.gameMode!=='expres')throw new Error('Es un logro de Exprés');};
const DEV_CUMPLE={
  first_sponsor:()=>devMarcas(1),sponsor_2:()=>devMarcas(2),sponsor_3_active:()=>devMarcas(3),sponsor_4:()=>devMarcas(4),sponsor_tier4:()=>devMarcas(4),xp_sponsor:()=>devMarcas(1),
  ultra_finisher:()=>{G.careerHistory=[...(G.careerHistory||[]),devCarreraHecha({name:RACES_DB.find(r=>r.km>=42).name,pos:9})];},
  win_3_season:()=>devGanaEnAnios([G.year],3),no_injury:()=>devAnioLimpio(3,4),no_abandon:()=>devAnioLimpio(10,6),
  comeback:()=>{G.careerHistory=[...(G.careerHistory||[]),devCarreraHecha({vuelve:true})];},
  record_5:()=>{G.personalBests={...G.personalBests};RACES_DB.slice(0,5).forEach(r=>{G.personalBests[r.id]={time:7200,year:G.year};});},
  win_same_2:()=>{devHastaAnio(2);devGanaEnAnios([G.year-1,G.year],1,RACES_DB[0].name);},perfect_season:()=>devAnioLimpio(3),perfect_full:()=>devAnioLimpio(5),
  consecutive_3:()=>devAnioLimpio(3),consecutive_5:()=>devAnioLimpio(5),win_zegama:()=>devGanaEnAnios([G.year],1,'Maratón de Harrigorri'),
  win_zegama_3:()=>{devHastaAnio(3);devGanaEnAnios([G.year-2,G.year-1,G.year],1,'Maratón de Harrigorri');},
  no_injury_5y:()=>{devHastaAnio(6);G.injuryHistory=[];devGanaEnAnios([1,2,3,4,5].map(i=>G.year-i),1);},
  hc_first_win:()=>{G.gameMode='dificil';devPonCarreras('wins',Math.max(1,careerAgg().wins));},hc_no_injury:()=>{G.gameMode='dificil';devAnioLimpio(5,3);},hc_top10:()=>{G.gameMode='dificil';G.ranking=9;},
  hc_survive_3:()=>{G.gameMode='hardcore';devHastaAnio(4);},hc_perfect:()=>{G.gameMode='hardcore';devAnioLimpio(5);},
  first_pb:()=>{G.marcasBatidas=[RACES_DB[0].id];},pb_three:()=>{G.marcasBatidas=RACES_DB.slice(0,3).map(r=>r.id);},
  first_rival_beat:()=>{const n=RIVALS_POOL[0].name;G.nemesisLog={...G.nemesisLog,[n]:{wins:3,perdidas:1,gapSum:60,gapCount:4,ultima:-20}};},
  first_club:()=>{G.club={...CLUBS.find(c=>c.id!=='none')};},club_montana:()=>{G.club={...CLUBS.find(c=>c.id==='montana')};},club_elite:()=>{G.club={...CLUBS.find(c=>c.id==='elite')};},
  club_full_service:()=>{G._clubFisioUsed=G._clubEntrenadorUsed=true;},
  age_40_podium:()=>{G.runner.age=Math.max(41,G.runner.age);G.careerHistory=[...(G.careerHistory||[]),devCarreraHecha({pos:2})];},
  grand_slam_spec:()=>{G.careerHistory=[...(G.careerHistory||[])];(SPEC_RACES[G.runner.specialty]||[]).slice(0,3).forEach(r=>G.careerHistory.push(devCarreraHecha({name:r.name})));},
  win_after_retire:()=>{G._retireYear=G.year;devGanaEnAnios([G.year],1);},ironman_year:()=>devGanaEnAnios([G.year],8),
  own_brand:()=>{G.ownBrand=G.ownBrand||{level:1,employees:0,since:G.year};},empire:()=>{G.ownBrand=G.ownBrand||{level:1,employees:0,since:G.year};devMarcas(4);},
  joke_broke:()=>{devPonCarreras('n',Math.max(1,careerAgg().n));G.money=0;},joke_3injuries:()=>devLesionesAnio(3),joke_broke_sponsor:()=>{G._distinctPenaltySponsorIds=SPONSORS_DB.slice(0,3).map(s=>s.id);},
  joke_retire_early:()=>{G._retireYear=2;},
  xp_first_race:()=>{devExpres();devPonCarreras('n',Math.max(1,careerAgg().n));},xp_win_y1:()=>{devExpres();G.year=1;devGanaEnAnios([1],1);},xp_podium_5:()=>{devExpres();devPonCarreras('podiums',5);},
  xp_top50:()=>{G.ranking=50;},xp_top25:()=>{G.ranking=25;},xp_top10:()=>{G.ranking=10;},xp_win_3:()=>{G.year=3;devGanaEnAnios([1,2,3],1);},xp_no_dnf:()=>{G.year=4;G.raceAbandonedCount=0;},
  xp_win_season:()=>devGanaEnAnios([Math.min(3,G.year)],3),joke_xp_dnf_y1:()=>{G.year=1;G.raceAbandonedCount=1;},joke_xp_last:()=>{G.year=4;G.ranking=300;},joke_xp_no_sponsor:()=>{G.year=4;G._sponsorsFirmados=0;},
  cn_first_race:()=>devCnPon(1,{pos:8}),cn_win_1:()=>devCnPon(1),cn_cuaderno_20:()=>{G.cnNotebook={...G.cnNotebook};CN_BEHAVIOURS.slice(0,22).forEach(b=>{G.cnNotebook[b.id]=G.cnNotebook[b.id]||{n:1};});},
  cn_tres_casa:()=>devCnPerros(3,'casa'),cn_frio_8:()=>devCnPon(1,{temp:-6}),cn_suspendida:()=>{G.cnCancelledRaces=[...(G.cnCancelledRaces||[]),{raceId:CANICROSS_RACES[0].id,season:G.cnSeason,why:'calor'}];},
  cn_sync_100:()=>devCnPon(1,{minSync:97}),cn_all_cmds:()=>{const d=cnActiveDog();CN_COMMANDS.forEach(c=>{d.commands[c.id]=Math.max(1,Number(d.commands[c.id])||0);});},
  cn_podium_5:()=>devCnPon(5,{pos:3}),cn_podium_10:()=>devCnPon(10,{pos:3}),cn_first_podium:()=>devCnPon(1,{pos:3}),cn_first_dnf:()=>devCnPon(1,{pos:null,dnf:true,dnfReason:'abandono'}),
  cn_no_dnf:()=>devCnAnio(6,{pos:5}),cn_perfect:()=>devCnAnio(6),cn_win_streak_3:()=>devCnPon(3),cn_season_win:()=>devCnPon(3),cn_cat_win:()=>devCnPon(1,{pos:4,catPos:1}),
  cn_tier3_podium:()=>devCnPon(1,{pos:3,tier:3}),cn_perfect_bond:()=>devCnPon(1,{vinculo:100}),cn_tier4_win:()=>devCnPon(1,{tier:4}),cn_vet_category:()=>devCnPon(1,{edad:46}),
  cn_win_all_tiers:()=>[1,2,3,4].forEach(t=>devCnPon(1,{tier:t})),cn_same_dog_win:()=>{G.cnSeason=Math.max(G.cnSeason,(cnActiveDog().birthSeason||1)+6);devCnPon(1);},
  cn_vet_visit:()=>{G.cnVetHistory=[...(G.cnVetHistory||[]),{type:'basic',season:G.cnSeason,cost:60}];},cn_preseason_full:()=>{G.cnPreseasonDone=CN_PRESEASON_ACTS.map(a=>a.id);},
  cn_dog_named:()=>{const d=cnActiveDog();if(!d.name)d.name='Txuri';},
  pr_ocho:()=>{G.prote.lleno=true;},pr_llaves:()=>{G.prote.fin={tipo:'llaves',a:G.prote.anio,m:G.prote.mes,recolocados:[]};},
  coach_first_athlete:()=>{},coach_season_3:()=>devAtletas(3,{name:COACH_ATHLETE_POOL[0].name}),coach_wins_10:()=>devAtletas(1,{wins:10}),coach_multi_athlete:()=>devAtletas(3),coach_5_athletes:()=>devAtletas(5),coach_trust_wins:()=>devAtletas(1,{trust:100,wins:3}),
  cm_season_3:()=>{G.clubModeData.historial=devHistorialClub(3);},cm_season_10:()=>{G.clubModeData.historial=devHistorialClub(10);},
  cm_full_roster:()=>{const d=G.clubModeData;while(d.plantilla.length<8)d.plantilla.push({...clubGenera(d,{min:20,max:30,pot:'medio'}),role:'normal'});},
  cm_all_facilities:()=>{const i=G.clubModeData.instalaciones;Object.keys(i).forEach(k=>{i[k]=true;});},cm_rep_75:()=>{G.clubModeData.reputacion=99;},cm_all_rivals:()=>{G.clubModeData.reputacion=100;G.clubModeData.rivalClubs.forEach(r=>{r.rep=Math.min(r.rep,95);});},
  ut_first:()=>devUltraHecha(),ut_100k:()=>devUltraHecha({tipo:'100k'}),ut_100m:()=>devUltraHecha({tipo:'100m'}),ut_grande:()=>devUltraHecha({id:'millas'}),ut_grande_3:()=>[1,2,3].forEach(()=>devUltraHecha({id:'millas'})),
  ut_barrera:()=>devUltraHecha({kind:'dnf',motivo:'barrera',pos:null}),ut_voluntario:()=>{for(let i=0;i<3;i++)G.ut.visitas.push({tipo:'voluntario',id:ULTRA_RACES[i].id,t:i+1});},
  by_24:()=>devUltraHecha({id:'backyard',tipo:'backyard',laps:24,kind:'cae'}),by_72:()=>devUltraHecha({id:'backyard',tipo:'backyard',laps:72,kind:'cae'}),by_gana:()=>devUltraHecha({id:'backyard',tipo:'backyard',laps:40,kind:'gana'}),
  ut_reco:()=>{const r=ULTRA_RACES[0];utSectores(r).forEach(s=>utSubirReco(r.id,s,3));},ut_loteria:()=>{for(let i=0;i<5;i++)G.ut.sorteos.push({t:i+1,id:ULTRA_RACES.find(r=>r.major).id,entro:false});},
  ut_veterania:()=>{G.ut.veterania=80;},ut_profesional:()=>{G.ut.escalon='profesional';},
  ut_proyecto:()=>{G.ut.final={tipo:'proyecto',hecho:true,proyecto:{id:'cimas',label:'Las cimas de tu valle',log:[]},resultado:{ok:true,txt:'95 km en 3 días.'}};},
  ut_cuenta:()=>{G.ut.final={tipo:'cuenta',hecho:true,resultado:{ok:true,txt:'Esta vez sí.'}};},ut_montar:()=>{G.ut.final={tipo:'montar',hecho:true,carrera:{name:'Tu carrera',km:60,dplus:3000},resultado:{ok:true,segunda:true,inscritos:300,finishers:220,puntos:3,tiempo:'sol',dicen:[]}};},
  by_farol:()=>{devByAqui();G.by.farolesColados=1;},by_mundial:()=>{devByAqui();G.by.dif='mundial';G.by.result={kind:'gana',laps:60,why:''};},by_silla:()=>{devByAqui();G.by.result={kind:'cae',laps:20,why:'Te sentaste.'};},
};
function devByAqui(){if(!G.by){byStart({corredor:BY_CORREDORES[0].id,dificultad:'local'});}}
function devCnPerros(n,destino){for(let i=0;i<n;i++){const act=G.activeDogId,d=cnAddDog(cnInitDog(['Botas','Luna','Kai'][i%3],'mestizo'));Object.assign(d,{retired:true,status:destino,destiny:destino,retiredSeason:G.cnSeason,birthSeason:1});if(act!=null)G.activeDogId=act;}}
// «(G.followers||0)>=1000», «!!(G._wonWithTaper)», «temporadasHechas()>=5», «careerAgg().wins>=10»…
function devCumpleNumero(a){
  const s=String(a.check).replace(/^\(\)=>/,'');let m,hizo=false;
  const pon=(k,v)=>{const ps=k.replace(/\?/g,'').split('.');let o=G;for(let i=0;i<ps.length-1;i++){if(o[ps[i]]==null)o[ps[i]]={};o=o[ps[i]];}o[ps[ps.length-1]]=v;hizo=true;};
  const re=/\(?G\.([\w.?]+)(?:\|\|\w+)?\)?(>=|<=|>|<)(\d+)/g;
  while((m=re.exec(s)))pon(m[1],m[2]==='>'?Number(m[3])+1:m[2]==='<'?Number(m[3])-1:Number(m[3]));
  if((m=s.match(/^!!\(?G\.([\w.]+)\)?$/)))pon(m[1],true);
  if((m=s.match(/temporadasHechas\(\)>=(\d+)/))){devHastaAnio(Number(m[1])+1);hizo=true;}
  if((m=s.match(/careerAgg\(\)\.(n|wins|podiums)>=(\d+)/))){devPonCarreras(m[1],Number(m[2]));hizo=true;}
  if((m=s.match(/cnRaceResults\|\|\[\]\)\.filter\(r=>!r\.dnf&&r\.pos===1\)\.length>=(\d+)/))){devPonCn(Number(m[1]));hizo=true;}
  if((m=s.match(/cnActiveDog\(\)\?\.peakBond\|\|0\)>=(\d+)/))){const d=cnActiveDog();d.bond=Math.max(d.bond,Number(m[1]));d.peakBond=Math.max(d.peakBond||0,d.bond);hizo=true;}
  if((m=s.match(/birthSeason\|\|1\)\+1>=(\d+)/))){G.cnSeason=Math.max(G.cnSeason,(cnActiveDog().birthSeason||1)+Number(m[1])-1);hizo=true;}
  return hizo;
}
const DEV_LOGRO_MODO={'':'clasico',expres:'expres',coach:'coach',club:'club',cn:'canicross',ut:'ultratrail'};
const devLogroModo=a=>/^pr_/.test(a.id)?'protectora':DEV_LOGRO_MODO[a.mode||''];
// Cumple un logro: si es de otro modo, monta antes una partida de ese modo. Devuelve los que han saltado
function devCumple(id){
  const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)throw new Error('Ese logro no existe');
  const m=devLogroModo(a);
  if(devModo()!==m||!partidaViva())devParaLogro(m);
  if(['canicross','protectora'].includes(m)&&!cnActiveDog()&&m==='canicross'){devAvanza(()=>!!cnActiveDog(),{que:'tener perro'});}
  if(m==='coach'&&!G.coachAthlete)devAvanza(()=>!!G.coachAthlete&&G.screen==='coachHome',{que:'tener atleta'});
  if(m==='protectora')G.canicrossMode=true;
  G.unlockedAchievements=(G.unlockedAchievements||[]).filter(x=>x!==id);
  const ga=LS.json('globalAchs',{});delete ga[id];LS.set('globalAchs',JSON.stringify(ga));
  if(DEV_CUMPLE[id])DEV_CUMPLE[id]();else devCumpleNumero(a);
  if(!a.check())throw new Error('No sé cumplir «'+a.label+'» solo con números: usa «Dármelo»');
  const n=checkAndUnlockAchievements(true);
  if(!n.some(x=>x.id===id))throw new Error('Pide lo que tiene, y aun así «'+a.label+'» no ha saltado: puede ser un fallo del juego');
  return n;
}
function devParaLogro(m){
  if(m==='protectora')devPrNueva(1);
  else if(m==='clasico')devClasicoEn('seasonStart');
  else if(m==='canicross')devCn('canicrossHub');
  else if(m==='coach')devCoach();
  else devNueva(DEV_MODO_NUEVO[m]);
}
// Darlo o quitarlo a mano
function devDaLogro(id,si){
  const ga=LS.json('globalAchs',{});
  G.unlockedAchievements=(G.unlockedAchievements||[]).filter(x=>x!==id);G.achievementMeta=G.achievementMeta||{};
  if(si){const meta={difficulty:G.gameMode||'medio',year:anioDeLogro()};G.unlockedAchievements.push(id);G.achievementMeta[id]=meta;ga[id]=ga[id]||meta;}
  else{delete ga[id];delete G.achievementMeta[id];}
  LS.set('globalAchs',JSON.stringify(ga));
}

// ══ §5 EVENTOS ═════════════════════════════════════════════════════
// Por grupo (los de DEV_EVENT_GROUPS, más La Protectora): en qué modo, cómo preparar el sitio, sacar, leer y contestar
const devMidOpc=()=>(G.midRaceEvent?.choices||[]).map(c=>c.text||c.label);
const DEV_SACA={
  mid:{txt:'En carrera',m:['clasico'],va:()=>devIrATramo(),saca:id=>devLaunchMid(id),opc:devMidOpc,contesta:i=>resolveMidRaceEvent(G.midRaceEvent.id,G.midRaceEvent.choices[i].id)},
  xpTimed:{txt:'En carrera, con reloj',m:['expres'],va:()=>devIrATramo(),saca:id=>devLaunchMid(id),opc:devMidOpc,contesta:i=>resolveMidRaceEvent(G.midRaceEvent.id,G.midRaceEvent.choices[i].id)},
  xpNarr:{txt:'En carrera',m:['expres'],va:()=>devIrATramo(),saca:id=>devLaunchMid(id),opc:devMidOpc,contesta:i=>resolveMidRaceEvent(G.midRaceEvent.id,G.midRaceEvent.choices[i].id)},
  between:{txt:'Entre carreras',m:['clasico','expres'],va:()=>{if(G.gameMode==='expres'){if(G.screen!=='expresPrep')devAvanza(()=>G.screen==='expresPrep',{que:'llegar a la preparación'});return;}if(!['preRacePrep','betweenRace','betweenManage'].includes(G.screen))devAvanza(()=>G.screen==='betweenManage',{que:'acabar una carrera'});},
    saca:id=>{G.pendingEvent=montaEntre(id);G.screen='betweenRace';},opc:()=>(G.pendingEvent?.choices||[]).map(c=>c.text||c.label),contesta:i=>handleEv(G.pendingEvent.id,i)},
  manana:{txt:'Antes de la salida',m:['clasico','expres'],va:()=>{const p=G.gameMode==='expres'?'expresPreRacePrep':'preRacePrep';if(![p,'manana'].includes(G.screen))devAvanza(()=>G.screen===p,{que:'preparar una carrera'});},
    saca:id=>devSacaManana(id),opc:()=>(G.manana?.choices||[]).map(c=>c.text),contesta:i=>eligeManana(i)},
  mananaCn:{txt:'Antes de la salida',m:['canicross'],va:()=>{if(!['canicrossPreRace','manana'].includes(G.screen))devAvanza(()=>G.screen==='canicrossPreRace'||G.screen==='manana',{que:'preparar una carrera'});},
    saca:id=>devSacaManana(id),opc:()=>(G.manana?.choices||[]).map(c=>c.text),contesta:i=>eligeManana(i)},
  training:{txt:'Entreno',m:['clasico'],va:()=>{if(!(G.screen==='training'&&trainingNextQuarter()))devClasicoEn('training');for(const q of [1,2,3,4])if(!trainingQuarterLocked(q)&&!trainingBlockOf(q))selectTraining(q,'volumen');},
    saca:id=>{G.trainingEvent={...TRAINING_EVENTS_POOL.find(e=>e.id===id)};G.screen='training';},opc:()=>[]},
  monthly:{txt:'En el balance',m:['clasico'],va:()=>{},saca:id=>{devLaunchMonthly(id);},opc:()=>((G.monthlyEvents||[]).find(e=>!e.resolved)?.options||[]).map(o=>o.text||o.label),contesta:i=>resolveMonthlyEvent(G.monthlyEvents.findIndex(e=>!e.resolved),i)},
  coachMid:{txt:'En carrera',m:['coach'],va:()=>{if(G.screen!=='coachRace'||!G.coachRaceData)devAvanza(()=>G.screen==='coachRace',{que:'llegar a una carrera'});G.coachRaceAnimIdx=Math.max(2,G.coachRaceAnimIdx||0);},
    saca:id=>{clearCoachRaceTimer();G.coachRaceEventPending={...COACH_MID_RACE_EVENTS.find(e=>e.id===id)};G.screen='coachRace';},opc:()=>(G.coachRaceEventPending?.choices||[]).map(c=>c.text||c.label),contesta:i=>doCoachMidRaceEvent(i)},
  coachBetween:{txt:'Entre carreras',m:['coach'],va:()=>{if(!G.coachAthlete||!G.coachSelectedRaces?.length)devAvanza(()=>G.screen==='coachHome'&&G.coachAthlete&&G.coachSelectedRaces?.length,{que:'tener atleta y calendario'});},
    saca:id=>{G.coachPendingEvent={...COACH_BETWEEN_EVENTS.find(e=>e.id===id)};G.screen='coachEvent';},opc:()=>(G.coachPendingEvent?.choices||[]).map(c=>c.text||c.label),contesta:i=>doCoachEventChoice(i)},
  coachSalida:{txt:'Antes de la salida',m:['coach'],va:()=>{if(!['coachPreRace','coachManana'].includes(G.screen))devAvanza(()=>G.screen==='coachPreRace',{que:'llegar a la previa'});},
    saca:id=>{G.coachManana={id};G.screen='coachManana';},opc:()=>{const e=coachSalidaDe();return e?e.choices.map(c=>coachOpcionTxt(c,e.choices.length)):[];},contesta:i=>eligeCoachManana(i)},
  clubAntes:{txt:'Antes de la salida',m:['club'],va:()=>devClubEnMarcha(),saca:id=>devSacaSucesoClub(id),opc:()=>devOpcClub(true),contesta:i=>doClubSuceso(i)},
  clubDespues:{txt:'Después de la carrera',m:['club'],va:()=>devClubEnMarcha(),saca:id=>devSacaSucesoClub(id),opc:()=>devOpcClub(false),contesta:i=>doClubSuceso(i)},
  club:{txt:'En el club',m:['club'],va:()=>{},saca:id=>devSacaClub(id),opc:()=>(G.clubModeData?.pendingEvent?.options||[]).map(o=>o.text),contesta:i=>doClubEvent(i)},
  cn:{txt:'En carrera',m:['canicross'],va:()=>{const rs=G.cnRaceState;if(!(G.screen==='canicrossSegment'&&rs&&!rs.done))devAvanza(()=>G.screen==='canicrossSegment',{que:'salir a correr'});rs&&(rs.pendingEvent=null);},saca:id=>devSacaCn(id),
    opc:()=>(G.cnRaceState?.pendingEvent?.options||[]).map(o=>o.label||o.text),contesta:i=>cnMakeDecision(i)},
  ultraEvento:{txt:'En carrera',m:['ultratrail','ultra'],va:()=>devAUltra(),saca:id=>devSacaUltra(id),opc:()=>devOpcUltra(false),contesta:i=>utElige(montaUltra(ultraCarrera().evento.id).choices[i].i)},
  ultraSalida:{txt:'Antes de la salida',m:['ultratrail','ultra'],va:()=>devAUltra(),saca:id=>devSacaUltra(id),opc:()=>devOpcUltra(true),contesta:i=>utElige(montaUltra(ultraCarrera().evento.id).choices[i].i)},
  byVuelta:{txt:'En la vuelta',m:['backyard'],va:()=>devABackyard(),saca:id=>devSacaBy(id,'vuelta'),opc:()=>devOpcBy('vuelta'),contesta:i=>byElige(montaBy(G.by.evento).choices[i].i)},
  byCorral:{txt:'En el corral',m:['backyard'],va:()=>devABackyard(),saca:id=>devSacaBy(id,'corral'),opc:()=>devOpcBy('corral'),contesta:i=>byElige(montaBy(G.by.evento).choices[i].i)},
  bySalida:{txt:'Antes de la salida',m:['backyard'],va:()=>devABackyard(),saca:id=>devSacaBy(id,'salida'),opc:()=>devOpcBy('salida'),contesta:i=>byElige(montaBy(G.by.evento).choices[i].i)},
  utEntre:{txt:'Entre semanas',m:['ultratrail'],va:()=>{if(!G.ut||!G.ut.prep)devAvanza(()=>G.screen==='utHub',{que:'tener corredor'});},saca:id=>{G.ut.evento={id};G.screen='utEntre';},opc:()=>G.ut&&G.ut.evento?montaUt(G.ut.evento.id).choices.map(c=>c.text):[],contesta:i=>utEntreElige(montaUt(G.ut.evento.id).choices[i].i)},
  prote:{txt:'En la casa',m:['protectora'],va:()=>{},saca:id=>{G.prote.evento=id;G.screen='proteEvento';},opc:()=>(PR_EVENTOS.find(e=>e.id===G.prote?.evento)?.op||[]).map(o=>o.l),contesta:i=>prEventoElegir(i)},
};
// La ultra y el backyard (v140): llegar hasta donde cabe, sacarlo y leer sus opciones
function devAUltra(){if(ultraCarrera())ultraCarrera().evento=null;if(!ultraCarrera()||ultraCarrera().fin||!/^ut(Bloque|Bolsa)$/.test(G.screen)){if(ultraCarrera()&&!ultraCarrera().fin)G.screen='utBloque';else devACarrera();}if(!ultraCarrera().bloque)devAvanza(()=>G.screen==='utBloque'&&ultraCarrera().bloque>=1,{que:'correr el primer bloque'});}
function devABackyard(){if(G.by)G.by.evento=null;if(!G.by||G.by.result)devACarrera();else if(G.by.phase!=='corral'){if(G.by.phase==='bell')G.screen='byBell';devACarrera();}}
function devSacaUltra(id){ultraCarrera().evento={id:id.replace('ultra:','')};G.screen='utEvento';}
function devSacaBy(id,donde){
  const b=G.by,x=id.replace('by:',''),quedan={b_cinco:5,b_una_mas:3,b_dormido:3,b_risa:2,b_equipo:2,b_musica:2}[x];
  if(quedan){byVivos().slice(quedan-1).forEach(r=>{r.out=true;r.outLap=b.lap;});byMaterializar();}
  b.phase={salida:'bell',vuelta:'loop',corral:'corral'}[donde];if(donde==='corral')b.corral=Math.max(8,b.corral);else if(donde==='vuelta')b.lastLap=Math.min(b.lastLap,54);
  b.evento=bySuceso(x,donde);G.screen='byEvento';
}
const devOpcUltra=salida=>{const e=ultraCarrera()&&ultraCarrera().evento;return e&&(e.id in SALIDA_ULTRA)===salida?montaUltra(e.id).choices.map(c=>c.text):[];};
const devOpcBy=donde=>{const e=G.by&&G.by.evento;return e&&e.donde===donde?montaBy(e).choices.map(c=>c.text):[];};
// v141: lo que pasa en las carreras del club. Se vuelve al principio del año, con gente apuntada, y se busca un resultado donde quepa
const devOpcClub=antes=>{const s=G.clubModeData?.curso?.suceso;return s&&!!EVENTOS_CLUB[s.id][2].antes===antes?montaClub(G.clubModeData).choices.map(c=>c.text+' ('+c.ef.replace(/<[^>]*>/g,'')+')'):[];};
function devClubEnMarcha(){
  if(G.clubModeData.seasonSimulated)devAvanza(()=>!G.clubModeData.seasonSimulated&&G.screen==='clubHub',{que:'cerrar el año'});
  const d=G.clubModeData;if(d.curso)return;
  if(d.pendingEvent)devClubDecide();
  DEV_PASO.clubCalendar();
  if(!d.curso)throw new Error('La temporada se ha corrido entera');
}
function devSacaSucesoClub(id){
  const d=G.clubModeData,c=d.curso,race=CLUB_RACES[0];
  while(d.plantilla.length<4)d.plantilla.push(clubFicha(d,clubGenera(d,{min:22,max:30,pot:'medio'})));
  const [a,b,x]=d.plantilla.map(r=>r.id);
  Object.assign(c,{paso:0,mitad:false,llevan:{},toca:{},antes:{},hoy:null,juntos:null});d.seasonResults=[];G._clubSimIdx=0;
  d.calAssignments={};CLUB_RACES.forEach((r,i)=>{if(clubAbierta(r,d))d.calAssignments[r.id]=i?[a,b]:[a,b,x];});
  if(id==='ca_despide')d.plantilla[2].ultima=true;
  if(id==='ca_tambor')d.socios=Math.max(20,d.socios);
  if(id==='cd_copian')d.temporada=Math.max(3,d.temporada);
  if(id==='cd_marca'&&!(d.clubSponsors||[]).length)d.clubSponsors=[{...CLUB_SPONSORS_POOL[0],seasonsLeft:1}];
  const antes=!!EVENTOS_CLUB[id][2].antes,van=clubApuntados(race,d);let y=null;
  for(const pos of antes?[null]:[[1,2,14],[5,9,17],[3,12,0],[2,8,15]]){
    if(pos){
      const R=clubCorre(race,van,d,{});R.forEach((r,i)=>{r.dnf=!pos[i];r.pos=pos[i]||99;});clubPagaPremio(race,R);
      d.seasonResults=R;van.forEach(r=>{c.llevan[r.id]=1;});
    }
    const e=clubEntorno(d,race);y=candidatosClub(e,antes).find(z=>z.id===id);
    if(y){c.suceso=clubSucesoDe(y,e);break;}
  }
  if(!y)throw new Error('Ese suceso no cabe en este club, ni ayudándole');
  if(antes)c.antes[race.id]=true;else{c.paso=1;d.presupuesto+=d.seasonResults.reduce((s,r)=>s+r.prize,0);G._clubSimIdx=1;}
  c.parada={tipo:'suceso',race:race.id};G.screen='clubParada';
}
function devIrATramo(){
  if(!devEnCarrera())devAvanza(()=>G.screen==='segment',{que:'salir a correr'});
  G.midRaceEvent=null;clearExpressTimer();G.screen='segment';
  if(!G.seg)devAvanza(()=>G.screen==='segment'&&G.seg>=1,{que:'correr el primer tramo'});
}
function devSacaClub(id){
  const d=G.clubModeData,def=CLUB_EVENTS.find(e=>e.id===id);let ev=clubPreparaEvento(def,d);
  if(!ev){   // le falta algo: se le pone
    if(def.pide==='sitio')d.plantilla=d.plantilla.slice(0,Math.max(2,clubMax(d)-1));
    if(def.pide==='dos'||def.pide==='sobra')while(d.plantilla.length<5)d.plantilla.push({...clubGenera(d,{min:20,max:30,pot:'medio'}),role:'normal'});
    if(def.pide==='patro')d.clubSponsors=[...(d.clubSponsors||[]),{...CLUB_SPONSORS_POOL[0]}];
    if(def.pide==='sin_nacional')d.reputacion=Math.min(d.reputacion,20);
    ev=clubPreparaEvento(def,d);
  }
  if(!ev)throw new Error('Ese evento no viene a cuento en este club, ni ayudándole');
  d.pendingEvent=ev;G.screen='clubEvent';
}
function devSacaCn(id){
  const rs=G.cnRaceState,x=devCnPool().find(e=>e.id===id);
  const ev={...cnMontaEvento(x,rs),eventType:x._t,km:2+rs.currentSeg};
  if(ev.decision){rs.pendingEvent=ev;}else rs.eventLog.push({seg:rs.currentSeg,event:ev,resolved:true,...cnApplyEventAuto(ev,rs)});
  G.screen='canicrossSegment';
}
const DEV_GRUPO_PROTE={id:'prote',label:'La Protectora',items:()=>PR_EVENTOS.map(e=>({id:e.id,title:e.titulo}))};
function devGrupos(){return [...DEV_EVENT_GROUPS,DEV_GRUPO_PROTE].map(g=>({...g,s:DEV_SACA[g.id]}));}
// Todos: {gid, id, titulo, modo, donde}
let DEV_LISTA_EV=null;
function devEventos(){return DEV_LISTA_EV||(DEV_LISTA_EV=devGrupos().flatMap(g=>g.items().map(e=>({gid:g.id,id:e.id,titulo:gen(devPlain(e.title).replace(/\{\w+\}/g,'alguien')),modo:g.s.m[0],donde:g.s.txt}))));}
const devEventoQueSale=()=>{for(const [gid,s] of Object.entries(DEV_SACA)){try{const o=s.opc();if(o.length&&s.contesta&&devEventoVisible(gid))return {gid,opc:o};}catch(e){/* ese modo no está */}}return null;};
function devEventoVisible(gid){return {mid:'midRaceEvent',xpTimed:'midRaceEvent',xpNarr:'midRaceEvent',between:'betweenRace',manana:'manana',mananaCn:'manana',monthly:'seasonBalance',coachMid:'coachRace',coachBetween:'coachEvent',ultraEvento:'utEvento',ultraSalida:'utEvento',byVuelta:'byEvento',byCorral:'byEvento',bySalida:'byEvento',utEntre:'utEntre',coachSalida:'coachManana',clubAntes:'clubParada',clubDespues:'clubParada',club:'clubEvent',cn:'canicrossSegment',prote:'proteEvento'}[gid]===G.screen;}
// Saca un evento ahora. Si no estás en su modo, monta una partida de ese modo
function devSacaEvento(gid,id){
  const s=DEV_SACA[gid];
  if(!s.m.includes(devModo())||!partidaViva())devParaLogro(s.m[0]);
  s.va();DEV.forced[gid+':'+id]=true;s.saca(id);
}
// Prueba todas las opciones desde el mismo punto. Devuelve [{txt, lista, dicho, error}] y deja la partida como estaba
function devCompara(){
  const e=devEventoQueSale();if(!e)throw new Error('No hay ningún evento en pantalla: saca uno primero');
  const f=devFoto(),out=[];
  e.opc.forEach((txt,i)=>{
    devPonFoto(f);const antes=devFlat(G),n=DEVC.dicho.length,r={txt:devPlain(txt)};
    try{devCallado(()=>DEV_SACA[e.gid].contesta(i));Object.assign(r,devLlano(devDiffList(antes,devFlat(G))));r.dicho=[...new Set([...DEVC.dicho.slice(n),G.raceEvent&&G.raceEvent!==f.g.raceEvent?devPlain(G.raceEvent):''].filter(Boolean))];}
    catch(x){r.error=x.message;r.lista=[];r.dicho=[];}
    out.push(r);
  });
  devPonFoto(f);return out;
}

// ══ §6 ÓRDENES ESCRITAS ════════════════════════════════════════════
const devNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[«»"'.,;:!?¿¡()]/g,' ').replace(/\s+/g,' ').trim();
const DEV_VACIAS=new Set('de del la el los las un una en a al que quiero ponme pon poner me mi con y por favor dame dale hazme haz lo se'.split(' '));
const devPalabras=s=>devNorm(s).split(' ').filter(p=>p&&!DEV_VACIAS.has(p));
// Cuánto se parece lo escrito a un texto: todas las palabras tienen que estar (por el principio)
function devParecido(q,txt){
  const ps=devPalabras(q),t=devPalabras(txt);if(!ps.length)return 0;
  let n=0;for(const p of ps){if(t.includes(p))n+=2;else if(p.length>2&&t.some(x=>x.startsWith(p)||(x.length>3&&p.startsWith(x))))n+=1.4;else return 0;}
  return n/ps.length+(ps.length/Math.max(ps.length,t.length));
}
const DEV_NOMBRE_MODO=[['clasico','clasico'],['expres','expres'],['entrenador','coach'],['club','club'],['canicross','canicross'],['perro','canicross'],['protectora','protectora'],['ultratrail','ultratrail'],['ultra suelta','ultra'],['backyard','backyard']];
// Lista de {txt, hace, peso}: lo que el panel cree que quieres, lo mejor primero
function devEntiende(q){
  const n=devNorm(q),out=[],mete=(peso,txt,hace)=>out.push({peso,txt,hace});if(!n)return out;
  // El número se lee del texto original: 5.000 son cinco mil
  const crudo=(String(q).match(/-?\d[\d.,]*/)||[])[0],num=crudo!=null?devValor({},crudo.replace(/[.,]$/,'')):null;
  const modo=DEV_NOMBRE_MODO.find(([p])=>new RegExp('\\b'+p+'\\b').test(n)),hay=partidaViva();
  const fin=/\bganando\b/.test(n)?'ganar':/\bperdiendo\b/.test(n)?'perder':'normal';
  if(/\b(temporadas?|anos?)\b/.test(n)&&num!=null&&!/\bedad\b/.test(n)){
    const pasa=/\b(pasa|pasar|adelanta|adelantar|avanza|avanzar|simula|mas)\b/.test(n)||/\d+ (temporadas|anos)/.test(n);
    if(modo&&!pasa)mete(9,`${DEV_MODO_TXT[modo[1]]}, año ${num}`,()=>devAModo(modo[1],num,fin));
    else if(hay&&pasa)mete(9,`Pasar ${num} ${num===1?'temporada':'temporadas'}`,()=>devPasaTemporadas(num,fin));
    else if(hay&&num>devAnio())mete(9,`Ir al año ${num}`,()=>devAModo(devModo(),num,fin));
    else if(hay)mete(8,`Empezar otra y llegar al año ${num}`,()=>devAModo(devModo(),num,fin));
  }else if(modo&&devPalabras(q).length===devPalabras(modo[0]).length)mete(6,`Empezar una partida de ${DEV_MODO_TXT[modo[1]]}`,()=>devAModo(modo[1],1));
  if(hay){
    if(/\b(primero|primera|1o)\b/.test(n))mete(7,'Ponerte 1.º',()=>{devACarrera();devPonPuesto(1);});
    if(/\bultim[oa]\b/.test(n))mete(7,'Ponerte último',()=>{devACarrera();devPonPuesto(999);});
    if(/\b(puesto|posicion)\b/.test(n)&&num)mete(8,`Ponerte ${num}.º`,()=>{devACarrera();devPonPuesto(num);});
    if(/\b(acab|termin)\w* .*\d/.test(n)&&num)mete(8,`Acabar la carrera ${num}.º`,()=>{devACarrera();devAcabaEn(num);});
    if(/^(ganar?|gano|gana la carrera|ganar la carrera)$/.test(n))mete(9,'Ganar la carrera',()=>{devACarrera();devAcabaEn(1);});
    if(/^(perder?|pierdo|perder la carrera)$/.test(n))mete(9,'Perder la carrera',()=>{devACarrera();devAcabaEn(999);});
    if(/\b(abandon\w*|no terminar?|retirar(me|se) de la carrera|dnf)\b/.test(n))mete(8,'No terminar la carrera',()=>devNoTermina());
    if(/\b(siguiente|proxima) carrera\b/.test(n))mete(9,'Jugar hasta la próxima carrera',()=>devACarrera());
    if(/\bbalance\b/.test(n))mete(6,'Jugar hasta el balance del año',()=>devAlBalance());
    if(/\b(cura\w*|sin lesion|quita\w* (la )?lesion)\b/.test(n))mete(9,'Quitar la lesión',()=>devLesiona(null));
    else if(/\b(lesion\w*|tendinitis|rotura|fractura|almohadillas|luxacion|tobillo|baja)\b/.test(n)){
      const l=devLesiones(),dicha=l.filter(x=>devPalabras(x.txt).some(p=>p.length>3&&n.includes(p.slice(0,6))));
      (dicha.length?dicha:l).forEach((x,i)=>mete(dicha.length?9:7-i*0.1,'Lesión: '+x.txt,()=>devLesiona(x.id)));
    }
    // «subida 90», «sube 10 la subida», «dinero 3000»
    if(num!=null){
      const resto=n.replace(/-?\d+/g,' ').replace(/\b(sube|subir|suma|sumar|mas|baja|bajar|resta|quita|menos|km)\b/g,p=>p==='km'?'km':' ');
      const suma=/^\s*(sube|suma|dame|mas)\b/.test(n)?1:/^\s*(baja|resta|quita|menos)\b/.test(n)?-1:0;
      devCampos().filter(f=>!f.tipo).forEach(f=>{const p=devParecido(resto,f.txt+' '+(f.alias||''));if(!p)return;
        const v=suma?devLee(f)+suma*num:num;mete(6+p,`${f.sec&&devModo()==='club'?f.sec+' · ':''}${f.txt}: ${devNumTxt(devLee(f))} → ${devNumTxt(devValor(f,String(v)))}`,()=>devEdita(f,String(v)));});
    }else devCampos().filter(f=>f.tipo==='sel').forEach(f=>f.opts().forEach(([v,t])=>{const p=devParecido(q,f.txt+' '+t);if(p&&devParecido(q,t))mete(4+p,`${f.txt}: ${t}`,()=>devEdita(f,v));}));
  }
  const sin=q.replace(/\b(evento|logro|ll[eé]vame a?|ve a|ir a)\b/gi,' '),esEv=/\bevento\b/.test(n),esLo=/\blogro\b/.test(n);
  const mio=devModo();
  if(!esLo)devEventos().forEach(e=>{const p=devParecido(sin,e.titulo+' '+(modo||esEv?DEV_MODO_TXT[e.modo]:''));if(p)mete(p+(esEv?6:3)+(hay&&e.modo===mio?1:0),`Evento: ${e.titulo} · ${DEV_MODO_TXT[e.modo]}`,()=>devSacaEvento(e.gid,e.id));});
  if(!esEv&&!esLo)DEV_ESCENAS.forEach(e=>{const t=e.txt+' '+(e.sub||'')+' '+devEscenaModo(e.m);const p=devParecido(sin,t);if(p)mete(p+2.6+(devParecido(sin,e.txt)?0.6:0)+(hay&&e.m===mio?0.8:0),`Llévame a: ${e.txt} · ${devEscenaModo(e.m)}`,()=>devEscena(e.id));});
  if(!esEv)ACHIEVEMENTS.forEach(a=>{const p=devParecido(sin,gen(a.label));if(p)mete(p+(esLo?6:2),`Logro: ${gen(a.label)}`,()=>devCumple(a.id));});
  const ya=new Set();
  return out.sort((a,b)=>b.peso-a.peso).filter(x=>!ya.has(x.txt)&&ya.add(x.txt));
}
const devEscenaModo=m=>m==='vida'?'Carrera de Vida':m==='comun'?'De todos':DEV_MODO_TXT[m];
