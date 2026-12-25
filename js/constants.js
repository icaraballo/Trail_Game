// Patrón de carga de modos (2026-10-30). Cada modo con
// fichero propio registra aquí sus rutas (MODE_ROUTES.<modo>={ruta:render}) y los campos de G
// que estrena (MODE_STATE.<modo>=()=>({...})). screenRoutes() y freshState() los juntan.
const MODE_ROUTES={};
const MODE_STATE={};

const WORK_OPTIONS=[
  {pct:100,label:'Jornada completa',hours:40,income:190,trainingH:5,carga:5,
   desc:'Máximo dinero. Casi sin tiempo para entrenar, y con las piernas cansadas.'},
  {pct:80, label:'Jornada reducida (80 %)',hours:32,income:150,trainingH:10,carga:2,
   desc:'Buen equilibrio los primeros años.'},
  {pct:60, label:'Media jornada (60 %)',hours:24,income:110,trainingH:16,
   desc:'Justo cubres gastos. Más tiempo de entreno.'},
  {pct:40, label:'Jornada parcial (40 %)',hours:16,income:70,trainingH:22,
   desc:'Pierdes dinero cada mes. Necesitas patrocinadores.'},
  {pct:0,  label:'Profesional (sin trabajo)',hours:0,income:0,trainingH:32,
   desc:'Solo si los patrocinadores y los premios cubren tus gastos.'},
];
// T138 (v91): `total` estaba escrito a mano junto a sus propios sumandos, así
// que tocar cualquiera de los cuatro dejaba el total mintiendo. Ahora se suma.
const FIXED_COSTS=(()=>{const c={rent:60,food:20,transport:8,gear:7};// por mes (escala juego)
  return {...c, total:Object.values(c).reduce((a,b)=>a+b,0)};})();
// H19 (v95): coste MENSUAL del staff de Clásico. Hasta v94 eran €200/€250/€100
// por temporada —el fisio salía a unos €17 al mes—, así que contratarlo no era
// ninguna decisión. CR-57 diseñó la quiebra dando por hecho que eran mensuales.
// Se cobra al cerrar temporada, por adelantado para la que empieza.
const STAFF_COSTS={fisio:60,entrenador:75,suplementos:30};

const SEASON_OBJECTIVES=[
  {
    id:'wins3',
    label:'Ganar 3 carreras',
    desc:'Que se vea que este es tu sitio',
    target:'wins',
    value:3,
    reward:300
  },
  {
    id:'top10',
    label:'Entre los diez primeros',
    desc:'Acabar el año entre los diez primeros del ranking',
    target:'ranking',
    value:10,
    reward:400
  },
  {
    id:'savings1000',
    label:'Ahorrar €1.000',
    desc:'Acabar el año con €1.000 más de los que empezaste',
    target:'money',
    value:1000,
    reward:200
  }
];

// T69 (v93) — agregados de careerHistory, calculados UNA vez por historial.
//
// 38 de los ~150 logros recorrían `G.careerHistory` entero, y varios lo
// recorrían dos y tres veces dentro del mismo check() (perfect_season saca los
// años con un map+Set y después vuelve a filtrar el historial por cada año).
// checkAndUnlockAchievements() los evalúa todos al terminar cada carrera, así
// que el historial se barría más de sesenta veces seguidas. Con 50 carreras y
// varias temporadas eso es trabajo cuadrático por una cifra que no cambia entre
// un check y el siguiente.
//
// Se calcula todo en UNA pasada y se memoiza. La caché se invalida cuando
// cambia el array (referencia distinta: cargar partida, freshState) o su
// longitud (una carrera nueva). Las entradas no se mutan en el sitio en ningún
// punto del código —careerHistory solo recibe push al terminar una carrera en race.js
// y, desde v96, en recordDNF()— así que no hay tercer camino por el que quedarse obsoleta.
//
// v96: careerHistory trae también los DNF (abandono y baja por lesión). No cuentan como
// carrera, victoria ni podio, pero cortan la racha y se apuntan por año en dnfByYear
// (perfect_full exige cero). Sin DNF en el historial, los agregados son los de siempre.
//
// OJO con la fidelidad: se replica lo que hacía cada check, no lo que "debería".
// v126 (RC-33): win_same_2 y win_zegama_3 miran ya temporadas distintas, en cualquier carrera.
let _CAGG=null,_CAGG_REF=null,_CAGG_LEN=-1;
function careerAgg(){
  const h=G.careerHistory||[];
  if(_CAGG&&_CAGG_REF===h&&_CAGG_LEN===h.length)return _CAGG;
  const a={
    n:0, wins:0, podiums:0, maxWinStreak:0, maxSinAbandono:0, hasUltra:false,
    dnfByYear:{},        // año → abandonos y bajas (v96)
    racesByYear:{},      // año → carreras terminadas
    winsByYear:{},       // año → victorias
    winNamesByYear:{},   // año → [nombres ganados]
    winCountByName:{},   // nombre → victorias
    winYearsByName:{},   // nombre → Set de años (los de repetir victoria)
  };
  let racha=0,seguidas=0;
  const porNombre=allRacesByName();
  for(const r of h){
    const y=r.year;
    if(isDNF(r)){racha=0;seguidas=0;a.dnfByYear[y]=(a.dnfByYear[y]||0)+1;continue;}
    a.n++;if(++seguidas>a.maxSinAbandono)a.maxSinAbandono=seguidas;
    a.racesByYear[y]=(a.racesByYear[y]||0)+1;
    if(r.pos<=3)a.podiums++;
    if(!a.hasUltra&&porNombre.get(r.name)?.km>=40)a.hasUltra=true;
    if(r.pos===1){
      a.wins++;
      a.winsByYear[y]=(a.winsByYear[y]||0)+1;
      (a.winNamesByYear[y]||(a.winNamesByYear[y]=[])).push(r.name);
      a.winCountByName[r.name]=(a.winCountByName[r.name]||0)+1;
      (a.winYearsByName[r.name]||(a.winYearsByName[r.name]=new Set())).add(y);
      if(++racha>a.maxWinStreak)a.maxWinStreak=racha;
    } else racha=0;
  }
  _CAGG_REF=h; _CAGG_LEN=h.length;
  return _CAGG=a;
}

// El nombre de una habilidad, como se escribe
function statTxt(k){return k==='nutricion'?'Nutrición':String(k).charAt(0).toUpperCase()+String(k).slice(1);}
// ── CÓMO SE HABLA DE CADA UNO (RC-60 y decisión 10, v126) ─────
// Un texto con {o|a} se escribe una vez: «lesionad{o|a}», «{él|ella}». gen() elige. De quién se habla sale del nombre de pila,
// que es el único sitio donde el juego lo sabe; un nombre nuevo se apunta aquí (tests/historia.js avisa si falta).
const NOMBRES_ELLA=new Set(('Ainhoa Aitana Amaia Ana Andrea Ane Berta Blanca Camille Carla Celia Chiara Claire Clara Claudia Edurne Elena Élodie Elsa Eva Garbiñe Giulia Inés Inês '
  +'Ingrid Irati Irene Iria Itziar Judit June Kate Katrin Kiri Laia Laura Leire Lena Lide Lidia Lucía Maialen Maite Marina Mariona Marta Megan Mireia Miren Miriam Nadja Nahia '
  +'Nekane Nere Nerea Neus Noa Noelia Oihana Olaia Olalla Olga Paula Rocío Rosa Sabrina Saioa Sara Shannon Silvia Sílvia Sofía Tamara Verónica '
  +'Naia Uxue Garazi Alazne Izaro Nora Ainara Elaia Zuriñe Maddi Aina Manon Lucie Inès Elisa Hazel Riley Mia Selina Aiko Yuna Hana Noor Lotte Fien Aroha Isla Maia Freya Poppy').split(' '));
// p: un nombre, o cualquiera con name; un perro lo dice él (sex en Canicross, sexo en La Protectora)
function esElla(p){if(p&&typeof p==='object'){const s=p.sex||p.sexo;if(s)return s==='hembra';p=p.name;}return NOMBRES_ELLA.has(String(p||'').split(' ')[0]);}
function gen(t,p){const ella=p===true||(!!p&&esElla(p));return String(t??'').replace(/\{([^|{}]*)\|([^{}]*)\}/g,(_,m,f)=>ella?f:m);}
// De quien juega: lo elige al crear la partida
function yo(t){return gen(t,G.runner?.genero==='f');}
function etiqueta(o,p){return o&&{...o,label:gen(o.label,p),desc:gen(o.desc,p)};}
function specDe(spec,p){return p===undefined?yo(SPEC_LABEL[spec]||spec):gen(SPEC_LABEL[spec]||spec,p);}

// Temporadas acabadas: la que está en marcha no cuenta (RC-33, v126)
function temporadasHechas(){return Math.max(0,(G.year||1)-1);}
// check: se mira al acabar cada carrera y al pasar de año. Con cierre:true, solo al cerrar la temporada: lo que dice
// «una temporada entera» no se da a mitad de año. Lo que no lleva mode es de Clásico y Exprés (modosDeLogro()).
const ACHIEVEMENTS=[
  // ══ MODO NORMAL — FÁCIL ══════════════════════════════
  {id:'first_race',    rarity:'easy',   label:'Día uno',               desc:'Completar tu primera carrera',                        check:()=>careerAgg().n>=1},
  {id:'runner_5',      rarity:'easy',   label:'Primeros pasos',        desc:'Completar 5 carreras',                                check:()=>careerAgg().n>=5},
  {id:'podium_1',      rarity:'easy',   label:'Al podio',              desc:'Conseguir tu primer podio',                   check:()=>careerAgg().podiums>=1},
  {id:'win_1',         rarity:'easy',   label:'Primera victoria',      desc:'Ganar una carrera',                                   check:()=>careerAgg().wins>=1},
  {id:'first_sponsor', rarity:'easy',   label:'Primer contrato',       desc:'Firmar el primer contrato de patrocinio',             check:()=>Object.values(G.sponsors||{}).some(Boolean)},
  {id:'year_3',        rarity:'easy',   label:'En rodaje',             desc:'Completar 3 temporadas',                             check:()=>temporadasHechas()>=3},
  {id:'top_100',       rarity:'easy',   label:'Entre los cien',      desc:'Alcanzar el puesto 100 del ranking o mejor',                   check:()=>(G.ranking||999)<=100},
  {id:'fame_1k',       rarity:'easy',   label:'Mil personas mirando',      desc:'Llegar a 1.000 seguidores',                           check:()=>(G.followers||0)>=1000},
  {id:'distance_100',  rarity:'easy',   label:'Primeros 100 km',       desc:'Acumular 100 km en carrera',                         check:()=>(G.totalCareerKm||0)>=100},
  {id:'survived_storm',rarity:'easy',   label:'Superviviente',         desc:'Terminar una carrera con tormenta activa',           check:()=>(G.stormSurvivedCount||0)>=1},
  {id:'fair_play',     rarity:'easy',   label:'Fair play',             desc:'Tomar 3 decisiones honestas en carrera',             check:()=>(G.fairPlayCount||0)>=3},
  // ══ MODO NORMAL — MEDIO ══════════════════════════════
  {id:'runner_25',     rarity:'medium', label:'Veinticinco metas',desc:'Completar 25 carreras',                               check:()=>careerAgg().n>=25},
  {id:'podium_3',      rarity:'medium', label:'Tres podios',           desc:'Lograr 3 podios',                            check:()=>careerAgg().podiums>=3},
  {id:'win_5',         rarity:'medium', label:'Victorias en serie',      desc:'Ganar 5 carreras',                                   check:()=>careerAgg().wins>=5},
  {id:'podium_10',     rarity:'medium', label:'Diez veces arriba',            desc:'Lograr 10 podios',                                   check:()=>careerAgg().podiums>=10},
  {id:'distance_500',  rarity:'medium', label:'Ultra leguas',          desc:'Acumular 500 km en carrera',                         check:()=>(G.totalCareerKm||0)>=500},
  {id:'distance_1000', rarity:'medium', label:'Mil kilómetros',        desc:'Acumular 1.000 km a lo largo de tu carrera',         check:()=>(G.totalCareerKm||0)>=1000},
  {id:'ultra_finisher',rarity:'medium', label:'Más allá del maratón',        desc:'Terminar una carrera de 40 km o más',                check:()=>careerAgg().hasUltra},
  {id:'top_50',        rarity:'medium', label:'Entre los cincuenta',        desc:'Llegar al puesto 50 del ranking',                      check:()=>(G.ranking||999)<=50},
  {id:'wealthy',       rarity:'medium', label:'Financieramente estable',desc:'Ahorrar €5.000',                                   check:()=>(G.money||0)>=5000},
  {id:'year_5',        rarity:'medium', label:'Veterano',              desc:'Completar 5 temporadas',                            check:()=>temporadasHechas()>=5},
  {id:'fame_10k',      rarity:'medium', label:'Referente del trail',   desc:'Llegar a 10.000 seguidores',                         check:()=>(G.followers||0)>=10000},
  {id:'sponsor_2',     rarity:'easy', label:'Dos marcas detrás',      desc:'Tener 2 patrocinadores a la vez',        check:()=>Object.values(G.sponsors||{}).filter(Boolean).length>=2},
  {id:'win_3_season',  rarity:'medium', label:'Temporada triunfal',    desc:'Ganar 3 o más carreras en la misma temporada',       check:()=>Object.values(careerAgg().winsByYear).some(v=>v>=3)},
  {id:'no_injury',     cierre:true, rarity:'medium', label:'Cuerpo de hierro',      desc:'Completar una temporada completa sin lesionarse',    check:()=>{const inj=(G.injuryHistory||[]).filter(i=>i.year===G.year).length;return finishedResults(G.raceResults).length>=3&&inj===0;}}, // T45 (v89)
  {id:'no_abandon',    rarity:'medium', label:'Nunca te rindas',       desc:'Terminar 10 carreras consecutivas sin abandono',     check:()=>careerAgg().maxSinAbandono>=10},
  {id:'comeback',      rarity:'medium', label:'El regreso',            desc:'Ganar una carrera después de una lesión grave',      check:()=>(G.careerHistory||[]).some(r=>r.vuelve&&r.pos===1)},
  {id:'record_5',      rarity:'medium', label:'Mis marcas',            desc:'Tener marca propia en 5 carreras distintas', check:()=>Object.keys(G.personalBests||{}).length>=5},
  {id:'year_8',        rarity:'medium', label:'Leyenda local',         desc:'Completar 8 temporadas',                            check:()=>temporadasHechas()>=8},
  {id:'win_same_2',    rarity:'medium', label:'Defensor del título',   desc:'Ganar la misma carrera en 2 temporadas distintas',   check:()=>Object.values(careerAgg().winYearsByName).some(a=>a.size>=2)},
  // ══ MODO NORMAL — DIFÍCIL ════════════════════════════
  {id:'runner_50',     rarity:'hard',   label:'Cincuenta dorsales',    desc:'Completar 50 carreras',                              check:()=>careerAgg().n>=50},
  {id:'win_10',        rarity:'hard',   label:'Costumbre de ganar',       desc:'Ganar 10 carreras',                                  check:()=>careerAgg().wins>=10},
  {id:'podium_20',     rarity:'hard',   label:'Podio habitual',        desc:'Lograr 20 podios',                                   check:()=>careerAgg().podiums>=20},
  {id:'top_10',        rarity:'hard',   label:'Entre los diez',        desc:'Llegar al puesto 10 del ranking',                      check:()=>(G.ranking||999)<=10},
  {id:'spec_top10',    rarity:'hard',   label:'De los diez mejores en lo tuyo',desc:'Llegar al puesto 10 del ranking de tu especialidad',         check:()=>(G.specRanking||999)<=10},
  {id:'rich',          rarity:'hard',   label:'Dormir tranquilo',desc:'Ahorrar €20.000',                                    check:()=>(G.money||0)>=20000},
  {id:'sponsor_4',     rarity:'medium',   label:'De pies a cabeza',desc:'Tener los 4 patrocinadores a la vez',                  check:()=>Object.values(G.sponsors||{}).filter(Boolean).length>=4},
  {id:'perfect_season',cierre:true, rarity:'hard',   label:'Temporada perfecta',   desc:'Ganar todas las carreras de un año (3 como mínimo) y terminarlas', check:()=>{const a=careerAgg();return Object.keys(a.racesByYear).some(yr=>a.racesByYear[yr]>=3&&(a.winsByYear[yr]||0)===a.racesByYear[yr]&&((G._abandonsByYear||{})[yr]||0)===0);}},// T11 (v82): _abandonsByYear[año] solo se crea al abandonar, así que una temporada limpia dejaba la clave en undefined y undefined===0 es falso: el logro era imposible justo al cumplirse.
  {id:'win_20',        rarity:'hard',   label:'Veinte victorias',      desc:'Ganar 20 carreras',                                  check:()=>careerAgg().wins>=20},
  {id:'distance_2000', rarity:'hard',   label:'Dos mil kilómetros',    desc:'Acumular 2.000 km de carrera',                       check:()=>(G.totalCareerKm||0)>=2000},
  {id:'consecutive_3', rarity:'hard',   label:'Racha ganadora',        desc:'Ganar 3 carreras seguidas',                          check:()=>careerAgg().maxWinStreak>=3},
  {id:'win_zegama',    rarity:'hard',   label:'El techo vasco',   desc:'Ganar la Maratón de Harrigorri',                           check:()=>(careerAgg().winCountByName['Maratón de Harrigorri']||0)>=1},
  {id:'year_12',       rarity:'hard',   label:'Doce temporadas',       desc:'Completar 12 temporadas',                           check:()=>temporadasHechas()>=12},
  {id:'followers_50k', rarity:'hard',   label:'Estrella del trail',    desc:'Llegar a 50.000 seguidores',                         check:()=>(G.followers||0)>=50000},
  {id:'distance_5000', rarity:'legendary',   label:'Cinco mil kilómetros',  desc:'Acumular 5.000 km en carrera',                       check:()=>(G.totalCareerKm||0)>=5000},
  {id:'money_50k',     rarity:'legendary',   label:'Cincuenta mil euros',   desc:'Ahorrar €50.000',                                    check:()=>(G.money||0)>=50000},
  {id:'spec_1',        rarity:'hard',   label:'Nadie mejor en lo tuyo',desc:'Llegar al puesto 1 del ranking de tu especialidad',        check:()=>(G.specRanking||999)<=1},
  // ══ MODO NORMAL — LEGENDARIO ═════════════════════════
  {id:'top_1',         rarity:'legendary',label:'Número 1',            desc:'Llegar al puesto 1 del ranking',                    check:()=>(G.ranking||999)<=1},
  {id:'win_30',        rarity:'legendary',label:'Treinta victorias',   desc:'Ganar 30 carreras',                                  check:()=>careerAgg().wins>=30},
  {id:'distance_10k',  rarity:'legendary',label:'Diez mil kilómetros', desc:'Acumular 10.000 km de carrera',                      check:()=>(G.totalCareerKm||0)>=10000},
  {id:'win_zegama_3',  rarity:'legendary',label:'Leyenda de Harrigorri',   desc:'Ganar la Maratón de Harrigorri en 3 temporadas distintas', check:()=>(careerAgg().winYearsByName['Maratón de Harrigorri']||{size:0}).size>=3},
  {id:'no_injury_5y',  rarity:'hard',label:'Indestructible',      desc:'Cinco temporadas seguidas corriendo y sin una lesión',         check:()=>{const ij=new Set((G.injuryHistory||[]).map(i=>i.year)),a=careerAgg();let s=0;for(let y=1;y<=temporadasHechas();y++){s=a.racesByYear[y]&&!ij.has(y)?s+1:0;if(s>=5)return true;}return false;}},
  {id:'perfect_full',  cierre:true, rarity:'legendary',label:'Sin perder una',       desc:'Ganar todas las carreras de una temporada (5 como mínimo)',  check:()=>{const a=careerAgg();return Object.keys(a.racesByYear).some(yr=>a.racesByYear[yr]>=5&&(a.winsByYear[yr]||0)===a.racesByYear[yr]&&!a.dnfByYear[yr]);}}, // v96: con un DNF esa temporada ya no es «invicto»
  // ══ CANICROSS — FÁCIL ════════════════════════════════
  {id:'cn_first_race', rarity:'easy',   mode:'cn',label:'Primera carrera juntos', desc:'Completar la primera carrera de canicross',          check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf).length>=1},
  {id:'cn_bond_50',    rarity:'easy',   mode:'cn',label:'Buen equipo',            desc:'Alcanzar vínculo 50 con tu perro',                   check:()=>(cnActiveDog()?.peakBond||0)>=50},
  {id:'cn_first_season',rarity:'easy',  mode:'cn',label:'Primer invierno juntos', desc:'Completar la primera temporada de canicross',        check:()=>(G.cnSeason||1)>=2},
  // Paso 7 del rediseño de Canicross (§ 7): logros de los sistemas nuevos
  {id:'cn_cuaderno_20', rarity:'medium', mode:'cn',label:'Sabes leerle',            desc:'Apuntar 20 conductas distintas en el cuaderno',            check:()=>Object.keys(G.cnNotebook||{}).length>=20},
  {id:'cn_circuito',    rarity:'hard',   mode:'cn',label:'Campeones del circuito',  desc:'Ganar el circuito de una temporada',                       check:()=>(G.cnCircuitWins||0)>=1},
  {id:'cn_no_forzar',   rarity:'medium', mode:'cn',label:'Sin trampas',             desc:'Ganar una carrera en la que pudiste forzar al perro y no lo hiciste', check:()=>(G.cnWinNoForce||0)>=1},
  {id:'cn_tres_casa',   rarity:'legendary',mode:'cn',label:'La casa llena',         desc:'Retirar tres perros que se quedan contigo',                check:()=>(G.dogs||[]).filter(d=>d.destiny==='casa').length>=3},
  {id:'cn_frio_8',      rarity:'medium', mode:'cn',label:'Bajo cero',               desc:'Correr una carrera a −4 °C o menos',                        check:()=>(G.cnRaceResults||[]).some(r=>r.temp!=null&&r.temp<=-4)},
  {id:'cn_suspendida',  rarity:'easy',   mode:'cn',label:'Hoy no',                  desc:'Que suspendan una carrera por calor',                       check:()=>(G.cnCancelledRaces||[]).some(c=>c.why==='calor')},
  {id:'cn_sync_100',    rarity:'hard',   mode:'cn',label:'Un solo animal',          desc:'Terminar una carrera sin bajar de 95 de sincronía',          check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.minSync!=null&&r.minSync>=95)},
  {id:'cn_exdog_podio', rarity:'legendary',mode:'cn',label:'Lo que le enseñaste',   desc:'Que un perro tuyo, corriendo con otro, suba al podio contra ti', check:()=>(G.cnExDogPodium||0)>=1},
  // La Protectora (v113)
  {id:'pr_primera',    rarity:'easy',   mode:'cn',label:'A casa',                   desc:'La primera adopción de la protectora',                      check:()=>(G.prote?.cont?.familia||0)>=1},
  {id:'pr_queda',      rarity:'medium', mode:'cn',label:'El que no quería nadie',   desc:'Que un perro de la protectora se quede contigo',            check:()=>(G.prote?.cont?.casa||0)>=1},
  {id:'pr_aciertos',   rarity:'hard',   mode:'cn',label:'A la primera',             desc:'Acertar con el primer programa en diez perros',             check:()=>(G.prote?.cont?.aciertos||0)>=10},
  {id:'pr_mayores',    rarity:'hard',   mode:'cn',label:'Nunca es tarde',           desc:'Encontrar familia a tres perros de 9 años o más',           check:()=>(G.prote?.cont?.mayores||0)>=3},
  {id:'pr_podio',      rarity:'hard',   mode:'cn',label:'Llegó roto',               desc:'Que un perro de la protectora suba a un podio',             check:()=>(G.prote?.cont?.podios||0)>=1},
  {id:'pr_ocho',       rarity:'medium', mode:'cn',label:'Ocho cuencos',             desc:'Tener la protectora llena con las ocho plazas',             check:()=>!!G.prote?.lleno},
  {id:'pr_llaves',     rarity:'legendary',mode:'cn',label:'Pasar las llaves',       desc:'Dejar la protectora en otras manos, abierta',               check:()=>G.prote?.fin?.tipo==='llaves'},
  {id:'cn_all_cmds',   rarity:'easy',   mode:'cn',label:'Entiende todo lo que le dices',        desc:'Enseñar las 6 órdenes al perro, al menos el primer nivel',check:()=>{const c=cnActiveDog()?.commands||{};return CN_COMMANDS.every(k=>(Number(c[k.id])||0)>=1);}},
  // ══ CANICROSS — MEDIO ════════════════════════════════
  {id:'cn_win_1',      rarity:'medium', mode:'cn',label:'Primer triunfo juntos',  desc:'Ganar una carrera de canicross',                     check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos===1)},
  {id:'cn_bond_80',    rarity:'medium', mode:'cn',label:'Compenetrados',          desc:'Alcanzar vínculo 80 con tu perro',                   check:()=>(cnActiveDog()?.peakBond||0)>=80},
  {id:'cn_podium_5',   rarity:'medium', mode:'cn',label:'Dúo de podio',           desc:'Conseguir 5 podios en carreras de canicross',        check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos<=3).length>=5},
  {id:'cn_season_3',   rarity:'medium', mode:'cn',label:'Tres inviernos',         desc:'Completar 3 temporadas de canicross',                check:()=>(G.cnSeason||1)>=4},
  {id:'cn_dog_5',      rarity:'medium', mode:'cn',label:'Cinco años a tu lado',desc:'Llegar a vuestra 5.ª temporada juntos',         check:()=>{const d=cnActiveDog();return d?(G.cnSeason||1)-(d.birthSeason||1)+1>=5:false;}},
  {id:'cn_no_dnf',     cierre:true, rarity:'medium', mode:'cn',label:'Temporada limpia',       desc:'Completar una temporada entera sin abandonar ninguna carrera',check:()=>{const ss=[...new Set((G.cnRaceResults||[]).map(r=>r.season))];return ss.some(s=>{const sr=(G.cnRaceResults||[]).filter(r=>r.season===s);return sr.length>=3&&sr.every(r=>!r.dnf);});}},
  // ══ CANICROSS — DIFÍCIL ══════════════════════════════
  {id:'cn_bond_100',   rarity:'hard',   mode:'cn',label:'Alma gemela',            desc:'Alcanzar el vínculo máximo (100) con tu perro',      check:()=>(cnActiveDog()?.peakBond||0)>=100},
  {id:'cn_win_5',      rarity:'hard',   mode:'cn',label:'Cinco victorias juntos', desc:'Ganar 5 carreras de canicross',                      check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length>=5},
  {id:'cn_season_5',   rarity:'hard',   mode:'cn',label:'Cinco inviernos',        desc:'Completar 5 temporadas de canicross',                check:()=>(G.cnSeason||1)>=6},
  {id:'cn_dog_8',      rarity:'hard',   mode:'cn',label:'Leyenda peluda',         desc:'Llegar a vuestra 8.ª temporada juntos',          check:()=>{const d=cnActiveDog();return d?(G.cnSeason||1)-(d.birthSeason||1)+1>=8:false;}},
  // ══ CANICROSS — LEGENDARIO ═══════════════════════════
  {id:'cn_perfect',    cierre:true, rarity:'legendary',mode:'cn',label:'Perfectos',            desc:'Ganar todas las carreras seleccionadas en una temporada (3 como mínimo)',check:()=>{const ss=[...new Set((G.cnRaceResults||[]).map(r=>r.season))];return ss.some(s=>{const sr=(G.cnRaceResults||[]).filter(r=>r.season===s);return sr.length>=3&&sr.every(r=>!r.dnf&&r.pos===1);});}},
  {id:'cn_wins_15',    rarity:'legendary',mode:'cn',label:'Liga perfecta',        desc:'Ganar 15 carreras de canicross en total',             check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length>=15},
  // ══ DIFÍCIL / HARDCORE — EXCLUSIVOS ══════════════════
  {id:'hc_first_win',  rarity:'hard',      excl:true, label:'Victoria en lo duro',       desc:'Ganar una carrera en modo Difícil o Hardcore',           check:()=>['dificil','hardcore'].includes(G.gameMode||'')&&careerAgg().wins>=1},
  {id:'hc_no_injury',  cierre:true, rarity:'hard',      excl:true, label:'Acero en lo duro',          desc:'Completar una temporada sin lesión en Difícil o Hardcore',check:()=>{if(!['dificil','hardcore'].includes(G.gameMode||''))return false;const inj=(G.injuryHistory||[]).filter(i=>i.year===G.year).length;return finishedResults(G.raceResults).length>=3&&inj===0;}}, // T45 (v89)
  {id:'hc_top10',      rarity:'hard',      excl:true, label:'Un diez de verdad',          desc:'Llegar al puesto 10 del ranking jugando en Difícil o Hardcore',  check:()=>['dificil','hardcore'].includes(G.gameMode||'')&&(G.ranking||999)<=10},
  {id:'hc_survive_3',  rarity:'hard',      excl:true, label:'Tres años en lo peor',        desc:'Completar 3 temporadas en modo Hardcore',                check:()=>(G.gameMode||'')==='hardcore'&&temporadasHechas()>=3},
  {id:'hc_perfect',    cierre:true, rarity:'legendary', excl:true, label:'Perfección en el abismo',   desc:'Ganar 3+ carreras sin lesión en una temporada en Hardcore',check:()=>{if((G.gameMode||'')!=='hardcore')return false;const si=(G.injuryHistory||[]).filter(i=>i.year===G.year).length;return (careerAgg().winsByYear[G.year]||0)>=3&&si===0;}},
  // ══ MODO NORMAL — FÁCIL (nuevos) ════════════════════════
  {id:'finish_10',       rarity:'easy',   label:'Ya vas en serio',        desc:'Completar 10 carreras',                                            check:()=>careerAgg().n>=10},
  {id:'first_dnf',       rarity:'easy',   label:'Esto también es el trail',desc:'Abandonar una carrera por primera vez',                           check:()=>(G.raceAbandonedCount||0)>=1},
  {id:'first_pb',        rarity:'easy',   label:'Récord personal',         desc:'Batir tu marca personal por primera vez',                         check:()=>(G.marcasBatidas||[]).length>=1},
  {id:'year_2',          rarity:'easy',   label:'Segunda temporada',       desc:'Completar 2 temporadas',                                          check:()=>temporadasHechas()>=2},
  {id:'first_rival_beat',rarity:'easy',   label:'Cara a cara',             desc:'Llegar por delante de un rival por primera vez',          check:()=>Object.values(G.nemesisLog||{}).some(d=>(d.perdidas||0)>=1)},
  {id:'first_club',      rarity:'easy',   label:'En grupo corres mejor',   desc:'Unirse a cualquier club',                                         check:()=>!!(G.club&&G.club.id!=='none')},
  {id:'first_sponsor_obj',rarity:'easy',  label:'Objetivo cumplido',       desc:'Cumplir el objetivo de un patrocinador por primera vez',               check:()=>!!(G._firstSponsorObjMet)},
  // ══ MODO NORMAL — MEDIO (nuevos) ═════════════════════════
  {id:'top_25',          rarity:'medium', label:'Élite emergente',         desc:'Llegar al puesto 25 del ranking',                                check:()=>(G.ranking||999)<=25},
  {id:'money_10k',       rarity:'medium', label:'Cinco cifras',           desc:'Ahorrar €10.000',                                                check:()=>(G.money||0)>=10000},
  {id:'followers_25k',   rarity:'medium', label:'Referente nacional',      desc:'Llegar a 25.000 seguidores',                                     check:()=>(G.followers||0)>=25000},
  {id:'year_6',          rarity:'medium', label:'Seis temporadas',         desc:'Completar 6 temporadas',                                         check:()=>temporadasHechas()>=6},
  {id:'nemesis_defeat',  rarity:'medium', label:'Cuenta saldada',          desc:'Llegar 3 veces por delante de tu némesis',           check:()=>(G._nemesisDefeatCount||0)>=3},
  {id:'pb_three',        rarity:'medium', label:'Máquina de marcas',       desc:'Batir tu propia marca en 3 carreras distintas',             check:()=>(G.marcasBatidas||[]).length>=3},
  {id:'tapering_win',    rarity:'medium', label:'La descarga perfecta',    desc:'Ganar una carrera después de un bloque de descarga',check:()=>!!(G._wonWithTaper)},
  {id:'five_dnf',        rarity:'medium', label:'El trail da y el trail quita',desc:'Abandonar 5 carreras a lo largo de la carrera',              check:()=>(G.raceAbandonedCount||0)>=5},
  {id:'sponsor_renewal', rarity:'easy', label:'Renovación',              desc:'Volver a firmar con un patrocinador al acabar su contrato, habiéndole cumplido',         check:()=>(G._sponsorRenewals||0)>=1},
  {id:'sponsor_no_penalty',rarity:'medium',label:'Sin penalización',       desc:'Completar una temporada entera sin incumplir ningún objetivo de patrocinador',check:()=>!!(G._cleanSponsorSeason)},
  {id:'club_montana',    rarity:'medium', label:'Alta montaña',            desc:'Unirse al Club de Alta Montaña',                                 check:()=>G.club?.id==='montana'},
  {id:'club_fisio',      rarity:'medium', label:'Fisio incluido',          desc:'Acabar una temporada con el fisio de tu club',                         check:()=>!!(G._clubFisioUsed)},
  {id:'club_loyalty',    rarity:'medium', label:'Leal a los colores',      desc:'Permanecer en el mismo club 3 temporadas seguidas',              check:()=>(G._clubLoyaltyStreak||0)>=3},
  // ══ MODO NORMAL — DIFÍCIL (nuevos) ════════════════════════
  {id:'win_15',          rarity:'hard',   label:'Quince victorias',        desc:'Ganar 15 carreras',                                              check:()=>careerAgg().wins>=15},
  {id:'consecutive_5',   rarity:'hard',   label:'Racha imparable',         desc:'Ganar 5 carreras seguidas',                                      check:()=>careerAgg().maxWinStreak>=5},
  {id:'money_25k',       rarity:'hard',   label:'Con red debajo',   desc:'Ahorrar €25.000',                                               check:()=>(G.money||0)>=25000},
  {id:'year_9',          rarity:'medium',   label:'Nueve temporadas',        desc:'Completar 9 temporadas',                                         check:()=>temporadasHechas()>=9},
  {id:'age_40_podium',   rarity:'hard',   label:'Cuarenta, y al podio',    desc:'Subir al podio con 40 años o más',          check:()=>(G.careerHistory||[]).some(r=>(r.edad||0)>=40&&r.pos<=3)},
  {id:'grand_slam_spec', rarity:'hard',   label:'Grand Slam',              desc:'Ganar las 3 carreras de tu especialidad en el mismo año',        check:()=>{const ids=(SPEC_RACES[G.runner?.specialty]||[]).map(r=>r.name);return Object.values(careerAgg().winNamesByYear).some(ns=>ns.filter(n=>ids.includes(n)).length>=3);}},
  {id:'spec_top5',       rarity:'hard',   label:'Especialista de élite',   desc:'Llegar al puesto 5 del ranking de tu especialidad',            check:()=>(G.specRanking||999)<=5},
  {id:'sponsor_3_active',rarity:'medium',   label:'Tres frentes',            desc:'Tener 3 patrocinadores activos al mismo tiempo',                       check:()=>Object.values(G.sponsors||{}).filter(Boolean).length>=3},
  {id:'sponsor_tier4',   rarity:'hard',   label:'Patrocinio élite',        desc:'Firmar con un patrocinador de nivel Élite',                               check:()=>Object.values(G.sponsors||{}).filter(Boolean).some(s=>(s.tier||0)>=4)},
  {id:'sponsor_all_cats',rarity:'medium',   label:'Cartera completa',        desc:'Cumplir con cuatro patrocinadores en la misma temporada',      check:()=>!!(G._cuatroCumplidos)},
  {id:'sponsor_negotiate',rarity:'hard',  label:'Buena labia',              desc:'Negociar una penalización en lugar de pagarla',                  check:()=>(G._sponsorNegotiations||0)>=1},
  {id:'club_elite',      rarity:'hard',   label:'Élite de élites',         desc:'Unirse al Club Élite Trail',                                    check:()=>G.club?.id==='elite'},
  {id:'club_full_service',rarity:'hard',  label:'Todo incluido',           desc:'Acabar una temporada con fisio y entrenador del club',         check:()=>!!(G._clubFisioUsed&&G._clubEntrenadorUsed)},
  {id:'club_ascent',     rarity:'hard',   label:'Ascenso social',          desc:'Llegar al Club Élite habiendo pasado antes por otro club',        check:()=>!!(G._clubAscent)},
  // ══ MODO NORMAL — LEGENDARIO (nuevos) ═════════════════════
  {id:'win_25',          rarity:'legendary',label:'Veinticinco victorias', desc:'Ganar 25 carreras',                                             check:()=>careerAgg().wins>=25},
  {id:'top_3_world',     rarity:'hard',label:'El podio del mundo',    desc:'Llegar al puesto 3 del ranking',                                check:()=>(G.ranking||999)<=3},
  {id:'km_3000',         rarity:'hard',label:'Tres mil kilómetros',   desc:'Acumular 3.000 km de carrera',                                  check:()=>(G.totalCareerKm||0)>=3000},
  {id:'decade_runner',   rarity:'hard',label:'Una década corriendo',  desc:'Completar 10 temporadas',                                       check:()=>temporadasHechas()>=10},
  {id:'money_100k',      rarity:'legendary',label:'Independencia económica',desc:'Ahorrar €100.000',                                            check:()=>(G.money||0)>=100000},
  {id:'win_after_retire',rarity:'legendary',label:'Última bala',           desc:'Ganar una carrera en tu año de retirada',                       check:()=>!!(G._retireYear&&G._retireYear===G.year&&(careerAgg().winsByYear[G.year]||0)>=1)},
  {id:'ironman_year',    rarity:'medium',label:'Máquina',               desc:'Completar 8 o más carreras en una sola temporada',              check:()=>Object.values(careerAgg().racesByYear).some(v=>v>=8)},
  {id:'own_brand',       rarity:'hard',label:'Tu propia marca',       desc:'Crear tu marca de ropa propia',                                 check:()=>!!(G.ownBrand)},
  {id:'empire',          rarity:'hard',label:'Imperio del trail',     desc:'Tener activa tu marca propia y 3 patrocinadores de nivel Nacional o Élite',check:()=>!!(G.ownBrand)&&Object.values(G.sponsors||{}).filter(s=>s&&(s.tier||0)>=3).length>=3},
  // ══ MODO NORMAL — JOKE ══════════════════════════════════
  {id:'joke_broke',          rarity:'joke',label:'Ruina total',            desc:'Llegar a €0 de dinero',                                          check:()=>(G.money||0)<=0&&careerAgg().n>=1},
  {id:'joke_max_load',       rarity:'joke',label:'Cuerpo de sacrificio',   desc:'Llegar al 100 % de carga en el cuerpo',                              check:()=>(G.bodyLoad||0)>=100},
  {id:'joke_3injuries',      rarity:'joke',label:'Imán de lesiones',       desc:'Sufrir 3 lesiones en la misma temporada',                       check:()=>(G.injuryHistory||[]).filter(i=>i.year===G.year).length>=3},
  {id:'joke_last_place',     rarity:'joke',label:'El farolillo rojo',      desc:'Acabar en el último puesto',                                check:()=>(G._lastPlaceCount||0)>=1},
  {id:'joke_broke_sponsor',  rarity:'joke',label:'Mal cliente',            desc:'Incumplir el objetivo de 3 patrocinadores distintos a lo largo de la carrera',check:()=>(G._distinctPenaltySponsorIds||[]).length>=3},
  {id:'joke_fire_sponsor',   rarity:'joke',label:'Yo lo rompo',            desc:'Romper 2 contratos de patrocinio anticipadamente',              check:()=>(G._sponsorBreaks||0)>=2},
  {id:'joke_no_train',       rarity:'joke',label:'¿Entrenar para qué?',    desc:'Completar una temporada entera sin entrenar de verdad',check:()=>!!(G._noTrainSeasonDone)},
  {id:'joke_storm_finish',   rarity:'joke',label:'Hasta los huesos',  desc:'Terminar una carrera con tormenta activa y energía por debajo del 10 %',check:()=>(G._stormLowEnergyFinishes||0)>=1},
  {id:'joke_sabotage',       rarity:'joke',label:'No me preguntes',        desc:'Tomar 3 decisiones de sabotaje a lo largo de la carrera',       check:()=>(G._sabotageCount||0)>=3},
  {id:'joke_helping',        rarity:'joke',label:'El buen samaritano',     desc:'Ayudar a un corredor lesionado en carrera 3 veces',             check:()=>(G._helpingCount||0)>=3},
  {id:'joke_rival_always_wins',rarity:'joke',label:'Mi némesis me odia',   desc:'Perder contra tu némesis 5 veces seguidas',               check:()=>(G._rivalLossStreak||0)>=5},
  {id:'joke_retire_early',   rarity:'joke',label:'No era para mí',         desc:'Retirarte en el año 1 o 2',                                     check:()=>!!(G._retireYear&&G._retireYear<=2)},
  // ══ MODO EXPRÉS — FÁCIL ══════════════════════════════════
  {id:'xp_first_race',  rarity:'easy',   mode:'expres',label:'Sin tiempo que perder',desc:'Completar tu primera carrera en modo Exprés',              check:()=>(G.gameMode==='expres')&&careerAgg().n>=1},
  {id:'xp_finish',      rarity:'easy',   mode:'expres',label:'Tres de tres',         desc:'Completar las 3 temporadas del modo Exprés',               check:()=>(G.gameMode==='expres')&&temporadasHechas()>=3},
  {id:'xp_timed_response',rarity:'easy', mode:'expres',label:'Reflejos',  desc:'Responder a un evento temporizado antes de que expire',    check:()=>(G._xpTimerAnsweredCareer||0)>=1},
  // ══ MODO EXPRÉS — MEDIO ═══════════════════════════════════
  {id:'xp_win_y1',      rarity:'medium', mode:'expres',label:'Rápido y directo',      desc:'Ganar una carrera en la primera temporada de Exprés',      check:()=>(G.gameMode==='expres')&&(G.year||0)<=1&&(careerAgg().winsByYear[1]||0)>=1},
  {id:'xp_podium_5',    rarity:'medium', mode:'expres',label:'Deprisa y al podio',       desc:'Conseguir 5 podios a lo largo de las 3 temporadas',        check:()=>(G.gameMode==='expres')&&careerAgg().podiums>=5},
  {id:'xp_all_timed',   rarity:'medium', mode:'expres',label:'Siempre alerta',        desc:'Responder a tiempo a todos los eventos con reloj de una carrera (mínimo 2)',check:()=>!!(G._xpAllTimedInARace)},
  {id:'xp_top50',       rarity:'medium', mode:'expres',label:'En tiempo récord',      desc:'Llegar al puesto 50 del ranking antes de terminar las 3 temporadas', check:()=>(G.gameMode==='expres')&&(G.ranking||999)<=50},
  {id:'xp_sponsor',     rarity:'medium', mode:'expres',label:'Patrocinio exprés',       desc:'Firmar un contrato de patrocinio dentro del modo Exprés',  check:()=>(G.gameMode==='expres')&&Object.values(G.sponsors||{}).some(Boolean)},
  // ══ MODO EXPRÉS — DIFÍCIL ══════════════════════════════════
  {id:'xp_win_3',       rarity:'hard',   mode:'expres',label:'Tres victorias en tres años',desc:'Ganar al menos una carrera en cada una de las 3 temporadas',check:()=>(G.gameMode==='expres')&&[1,2,3].every(yr=>(careerAgg().winsByYear[yr]||0)>=1)},
  {id:'xp_top25',       rarity:'hard',   mode:'expres',label:'Meteoro',               desc:'Llegar al puesto 25 del ranking en 3 temporadas',           check:()=>(G.gameMode==='expres')&&(G.ranking||999)<=25},
  {id:'xp_no_dnf',      rarity:'hard',   mode:'expres',label:'Sin fisuras',           desc:'Completar las 3 temporadas sin un solo abandono',           check:()=>(G.gameMode==='expres')&&temporadasHechas()>=3&&(G.raceAbandonedCount||0)===0},
  {id:'xp_timed_perfect',rarity:'hard',  mode:'expres',label:'Instinto puro',         desc:'Ganar una carrera respondiendo a tiempo a todos sus eventos con reloj (mínimo 2)',check:()=>!!(G._xpPerfectTimedRace)},
  // ══ MODO EXPRÉS — LEGENDARIO ═══════════════════════════════
  {id:'xp_top10',       rarity:'hard',mode:'expres',label:'Relámpago',           desc:'Llegar al puesto 10 del ranking en 3 temporadas',     check:()=>(G.gameMode==='expres')&&(G.ranking||999)<=10},
  {id:'xp_win_season',  rarity:'medium',mode:'expres',label:'Temporada perfecta exprés',desc:'Ganar 3 o más carreras en una misma temporada dentro del modo Exprés',check:()=>(G.gameMode==='expres')&&[1,2,3].some(yr=>(careerAgg().winsByYear[yr]||0)>=3)},
  // ══ MODO EXPRÉS — JOKE ══════════════════════════════════
  {id:'joke_xp_slow',        rarity:'joke',mode:'expres',label:'Lentitud o pereza',        desc:'Dejar que se agote el reloj en todos los eventos de una carrera (mínimo 2)',check:()=>!!(G._xpNoAnswerRace)},
  {id:'joke_xp_dnf_y1',      rarity:'joke',mode:'expres',label:'Ni arrancó',          desc:'No terminar una carrera en la primera temporada del modo Exprés',        check:()=>(G.gameMode==='expres')&&(G.year||0)<=1&&(G.raceAbandonedCount||0)>=1},
  {id:'joke_xp_last',        rarity:'joke',mode:'expres',label:'Exprés al revés',    desc:'Terminar las 3 temporadas en el puesto 200 del ranking o peor',     check:()=>(G.gameMode==='expres')&&temporadasHechas()>=3&&(G.ranking||999)>=200},
  {id:'joke_xp_no_sponsor',  rarity:'joke',mode:'expres',label:'Sin nadie detrás',desc:'Completar las 3 temporadas sin firmar ningún patrocinador',     check:()=>(G.gameMode==='expres')&&temporadasHechas()>=3&&!(G._sponsorsFirmados>0)},
  // ══ CANICROSS — FÁCIL (nuevos) ═══════════════════════════
  {id:'cn_first_podium', rarity:'easy',  mode:'cn',label:'Primer podio juntos',       desc:'Conseguir el primer podio en canicross',                   check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos<=3)},
  {id:'cn_vet_visit',    rarity:'easy',  mode:'cn',label:'Como debe ser',                desc:'Llevar al perro al veterinario antes de la temporada',      check:()=>(G.cnVetHistory||[]).length>=1},
  {id:'cn_first_dnf',    rarity:'easy',  mode:'cn',label:'El trail también duele',    desc:'Abandonar una carrera de canicross por primera vez',        check:()=>(G.cnRaceResults||[]).some(r=>r.dnf)},
  {id:'cn_dog_named',    rarity:'easy',  mode:'cn',label:'Tiene nombre',              desc:'Ponerle nombre al perro al inicio de la partida',           check:()=>!!(cnActiveDog()?.name&&cnActiveDog().name.trim())},
  {id:'cn_preseason_full',rarity:'easy', mode:'cn',label:'Pretemporada completa',     desc:'Completar todas las actividades de pretemporada disponibles',check:()=>(G.cnPreseasonDone||[]).length>=4},
  // ══ CANICROSS — MEDIO (nuevos) ════════════════════════════
  {id:'cn_win_3',        rarity:'medium',mode:'cn',label:'Trío victorioso',           desc:'Ganar 3 carreras de canicross',                             check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length>=3},
  {id:'cn_podium_10',    rarity:'medium',mode:'cn',label:'Dúo constante',             desc:'Conseguir 10 podios en total',                              check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos<=3).length>=10},
  {id:'cn_win_streak_3', rarity:'medium',mode:'cn',label:'Racha juntos',              desc:'Ganar 3 carreras seguidas',                                 check:()=>{let s=0;for(const r of(G.cnRaceResults||[])){if(!r.dnf&&r.pos===1){s++;if(s>=3)return true;}else s=0;}return false;}},
  {id:'cn_season_win',   rarity:'medium',mode:'cn',label:'Temporada triunfal',        desc:'Ganar 3 o más carreras en la misma temporada',              check:()=>{const ss=[...new Set((G.cnRaceResults||[]).map(r=>r.season))];return ss.some(s=>(G.cnRaceResults||[]).filter(r=>r.season===s&&!r.dnf&&r.pos===1).length>=3);}},
  {id:'cn_injury_comeback',rarity:'medium',mode:'cn',label:'Se levanta',              desc:'Ganar una carrera después de que el perro se recupere de una lesión',check:()=>!!(G._cnInjuryComeback)},
  {id:'cn_cat_win',      rarity:'medium',mode:'cn',label:'Lo mejor de tu edad',      desc:'Ganar en tu categoría de edad (júnior, sénior o veterano)', check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.catPos===1)},
  {id:'cn_tier3_podium', rarity:'medium',mode:'cn',label:'Liga grande',               desc:'Conseguir un podio en una carrera de nivel Nacional o Élite',    check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos<=3&&(r.tier||0)>=3)},
  {id:'cn_bond_recover', rarity:'medium',mode:'cn',label:'Reconciliados',             desc:'Recuperar por encima de 70 un vínculo que habías dejado caer por debajo de 30',check:()=>!!(G._cnBondRecovered)},
  {id:'cn_season_4',     rarity:'medium',mode:'cn',label:'Cuatro inviernos',          desc:'Completar 4 temporadas de canicross',                       check:()=>(G.cnSeason||1)>=5},
  // ══ CANICROSS — DIFÍCIL (nuevos) ═════════════════════════
  {id:'cn_win_10',       rarity:'hard',  mode:'cn',label:'Diez victorias juntos',     desc:'Ganar 10 carreras de canicross',                            check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length>=10},
  {id:'cn_dog_healthy',  rarity:'hard',  mode:'cn',label:'Perro de hierro',           desc:'Completar 3 temporadas seguidas sin que el perro se lesione',check:()=>(G._cnDogHealthyStreak||0)>=3},
  {id:'cn_perfect_bond', rarity:'hard',  mode:'cn',label:'Perfecta sincronía',        desc:'Ganar una carrera con el vínculo del perro al máximo (100)', check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos===1&&(r.vinculo||0)>=100)},
  {id:'cn_tier4_win',    rarity:'hard',  mode:'cn',label:'Élite canina',              desc:'Ganar una carrera de nivel Élite',                               check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos===1&&r.tier===4)},
  {id:'cn_vet_category', rarity:'hard',  mode:'cn',label:'Cuarenta y cinco, y ganando',         desc:'Ganar una carrera con 45 años o más',      check:()=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos===1&&(r.edad||0)>=45)},
  {id:'cn_season_6',     rarity:'hard',  mode:'cn',label:'Seis inviernos',            desc:'Completar 6 temporadas de canicross',                       check:()=>(G.cnSeason||1)>=7},
  {id:'cn_win_all_tiers',rarity:'hard',  mode:'cn',label:'Sin techo',                 desc:'Ganar una carrera de cada nivel, de Local a Élite',     check:()=>[1,2,3,4].every(t=>(G.cnRaceResults||[]).some(r=>!r.dnf&&r.pos===1&&r.tier===t))},
  // ══ CANICROSS — LEGENDARIO (nuevos) ══════════════════════
  {id:'cn_wins_20',      rarity:'legendary',mode:'cn',label:'Veinte victorias',       desc:'Ganar 20 carreras de canicross en total',                   check:()=>(G.cnRaceResults||[]).filter(r=>!r.dnf&&r.pos===1).length>=20},
  {id:'cn_dog_10',       rarity:'legendary',mode:'cn',label:'Una vida entera',        desc:'Llegar a vuestra 10.ª temporada juntos',               check:()=>{const d=cnActiveDog();return d?(G.cnSeason||1)-(d.birthSeason||1)+1>=10:false;}},
  {id:'cn_season_8',     rarity:'hard',mode:'cn',label:'Ocho inviernos',         desc:'Completar 8 temporadas de canicross',                       check:()=>(G.cnSeason||1)>=9},
  {id:'cn_perfect_3seasons',rarity:'legendary',mode:'cn',label:'Dinastía',            desc:'Ganar todas las carreras en 3 temporadas distintas (mínimo 3 cada una)',check:()=>(G._cnPerfectSeasons||0)>=3},
  {id:'cn_same_dog_win', rarity:'hard',mode:'cn',label:'Toda una vida juntos',   desc:'Ganar una carrera con el mismo perro en vuestra séptima temporada o después',check:()=>(G.cnRaceResults||[]).some(r=>{const d=cnDogById(r.dogId);return !!d&&!r.dnf&&r.pos===1&&(r.season||0)-(d.birthSeason||1)>=6;})},
  // ══ CANICROSS — JOKE ══════════════════════════════════════
  {id:'joke_cn_low_bond',       rarity:'joke',mode:'cn',label:'Nos toleramos',        desc:'Competir en una carrera con el vínculo por debajo de 35',      check:()=>(G._cnLowBondRaced||0)>=1},
  {id:'joke_cn_dog_dnf',        rarity:'joke',mode:'cn',label:'El perro manda',       desc:'Abandonar 3 carreras por causas relacionadas con el perro',  check:()=>(G._cnDogDnfCount||0)>=3},
  {id:'joke_cn_no_cmds',        rarity:'joke',mode:'cn',label:'Improvisados',         desc:'Llegar a la primera carrera sin enseñarle ninguna orden al perro',check:()=>!!(G._cnRacedWithoutCommands)},
  {id:'joke_cn_broke',          rarity:'joke',mode:'cn',label:'Muy caro este perro',  desc:'Llegar a €0 en canicross',                                  check:()=>(G.cnMoney||0)<=0},
  {id:'joke_cn_injury_dog',     rarity:'joke',mode:'cn',label:'Algo haces mal',       desc:'El perro se lesiona en 2 temporadas seguidas',              check:()=>!!(G._cnDogInjury2Consecutive)},
  {id:'joke_cn_ignore_vet',     rarity:'joke',mode:'cn',label:'El vet puede esperar', desc:'Competir toda una temporada sin llevar al perro al veterinario',check:()=>!!(G._cnIgnoredVetSeason)},
  {id:'joke_cn_last',           rarity:'joke',mode:'cn',label:'Últimos pero juntos',  desc:'Acabar en el último puesto en canicross',               check:()=>(G._cnLastPlaceCount||0)>=1},
  {id:'joke_cn_preseason_nothing',rarity:'joke',mode:'cn',label:'Sin preparación',   desc:'Llegar a la primera carrera sin hacer ninguna actividad de pretemporada',check:()=>!!(G._cnPreseasonNothing)},
  // ══ ENTRENADOR — FÁCIL (CR-38, v76) ═══════════════════════
  {id:'coach_first_athlete',rarity:'easy',  mode:'coach',label:'El primero de la lista',         desc:'Empezar a entrenar a tu primer atleta',                 check:()=>!!G.coachAthlete||(G.coachAthleteHistory||[]).length>=1},
  {id:'coach_season_3',  rarity:'easy',  mode:'coach',label:'Tres temporadas guiando',  desc:'Completar 3 temporadas con el mismo atleta',               check:()=>(G.coachAthleteHistory||[]).some((h,_,l)=>l.filter(x=>x.name===h.name).length>=3)},
  {id:'coach_trust_80',  rarity:'easy',  mode:'coach',label:'Confianza plena',          desc:'Alcanzar 80 de confianza con tu atleta',                   check:()=>(G.coachTrust||0)>=80},
  // ══ ENTRENADOR — MEDIA ═════════════════════════════════════
  {id:'coach_wins_10',   rarity:'medium',mode:'coach',label:'Diez victorias en el banquillo',desc:'Sumar 10 victorias entrenando (todos tus atletas)',   check:()=>(G.coachAthleteHistory||[]).reduce((s,h)=>s+(h.wins||0),0)>=10},
  {id:'coach_multi_athlete',rarity:'medium',mode:'coach',label:'Cantera de talentos',   desc:'Entrenar a 3 atletas distintos a lo largo de la carrera',  check:()=>new Set((G.coachAthleteHistory||[]).map(h=>h.name)).size>=3},
  {id:'coach_rep_60',    rarity:'medium',mode:'coach',label:'De fiar',  desc:'Llegar a 60 de reputación de entrenador',                     check:()=>(G.coachReputation||0)>=60},
  // ══ ENTRENADOR — DIFÍCIL ═══════════════════════════════════
  {id:'coach_rep_90',    rarity:'hard',  mode:'coach',label:'Banquillo de élite',      desc:'Llegar a 90 de reputación de entrenador',                     check:()=>(G.coachReputation||0)>=90},
  {id:'coach_club_offer',rarity:'hard',  mode:'coach',label:'Suena el teléfono',       desc:'Recibir la oferta de dirigir un club (en la Carrera de Vida)',             check:()=>!!G._coachClubOfferReceived},
  {id:'coach_beat_nemesis',rarity:'hard',mode:'coach',label:'Ajuste de cuentas',        desc:'Superar a un rival que llevaba dos carreras o más ganándole a tu atleta',check:()=>!!G._coachBeatNemesis},
  // ══ ENTRENADOR — LEGENDARIO ════════════════════════════════
  {id:'coach_5_athletes',rarity:'legendary',mode:'coach',label:'Cinco a lo alto',  desc:'Llevar al podio a 5 atletas distintos',  check:()=>new Set((G.coachAthleteHistory||[]).filter(h=>(h.podiums||0)>0).map(h=>h.name)).size>=5},
  {id:'coach_perfect_season',rarity:'legendary',mode:'coach',label:'Banquillo perfecto',desc:'Ganar todas las carreras de una temporada con tu atleta (3 como mínimo)',check:()=>!!G._coachPerfectSeason},
  {id:'coach_trust_wins',rarity:'legendary',mode:'coach',label:'Vínculo inquebrantable',desc:'Terminar una temporada con confianza 100 y 3 o más victorias',check:()=>(G.coachAthleteHistory||[]).some(h=>h.trust===100&&(h.wins||0)>=3)},
  // ══ CLUB — FÁCIL (CR-38, v76) ══════════════════════════════
  {id:'cm_found',        rarity:'easy',  mode:'club', label:'Nace un club',                 desc:'Fundar tu primer club',                                    check:()=>!!G.clubModeData},
  {id:'cm_socios_20',    rarity:'easy',  mode:'club', label:'Club en crecimiento',       desc:'Alcanzar 20 socios',                                       check:()=>(G.clubModeData?.socios||0)>=20},
  {id:'cm_season_3',     rarity:'easy',  mode:'club', label:'Tres temporadas al frente', desc:'Completar 3 temporadas dirigiendo el club',                check:()=>(G.clubModeData?.historial||[]).length>=3},
  // ══ CLUB — MEDIA ═══════════════════════════════════════════
  {id:'cm_full_roster',  rarity:'medium',mode:'club', label:'Plantilla completa',        desc:'Llenar la plantilla al máximo',                            check:()=>{const d=G.clubModeData;if(!d)return false;const max=d.instalaciones?.residencia?8:6;return (d.plantilla||[]).length>=max;}},
  {id:'cm_all_facilities',rarity:'medium',mode:'club',label:'Infraestructura completa',  desc:'Construir las 4 instalaciones del club',                   check:()=>{const i=G.clubModeData?.instalaciones;return !!i&&Object.values(i).every(Boolean);}},
  {id:'cm_cohesion_80',  rarity:'medium',mode:'club', label:'Vestuario unido',           desc:'Alcanzar 80 de cohesión de grupo',                         check:()=>(G.clubModeData?.cohesion||0)>=80},
  {id:'cm_cantera_promote',rarity:'medium',mode:'club',label:'Cantera que da frutos',    desc:'Promocionar un corredor de cantera a la plantilla titular',check:()=>!!G._clubCanteraPromoted},
  // ══ CLUB — DIFÍCIL ═════════════════════════════════════════
  {id:'cm_rep_75',       rarity:'hard',  mode:'club', label:'Superar a los grandes',     desc:'Superar en reputación al rival de nivel nacional',        check:()=>{const d=G.clubModeData;if(!d)return false;const nac=(d.rivalClubs||[]).find(r=>r.level==='nacional');return !!nac&&(d.reputacion||0)>nac.rep;}},
  {id:'cm_rep_90',       rarity:'hard',  mode:'club', label:'Club de referencia',        desc:'Llegar a 90 de reputación del club',                       check:()=>(G.clubModeData?.reputacion||0)>=90},
  {id:'cm_objective_3',  rarity:'hard',  mode:'club', label:'Objetivos cumplidos',       desc:'Cumplir el objetivo de temporada 3 veces',                 check:()=>(G._clubObjectivesMet||0)>=3},
  // ══ CLUB — LEGENDARIO ══════════════════════════════════════
  {id:'cm_season_10',    rarity:'legendary',mode:'club',label:'Una década al frente',    desc:'Completar 10 temporadas dirigiendo el mismo club',         check:()=>(G.clubModeData?.historial||[]).length>=10},
  {id:'cm_all_rivals',   rarity:'legendary',mode:'club',label:'Todo el territorio',      desc:'Superar en reputación a los 3 clubes rivales a la vez',    check:()=>{const d=G.clubModeData;if(!d||!(d.rivalClubs||[]).length)return false;return d.rivalClubs.every(r=>(d.reputacion||0)>r.rep);}},
  // ══ ULTRATRAIL Y BACKYARD (2026-10-30) ═════════════════════
  // Leen G.ut (la carrera deportiva) y G.by (la tirada en curso). Se comprueban al cerrar cada
  // carrera, temporada, backyard o epílogo (ultratrail.js) y al terminar un backyard (backyard.js).
  {id:'ut_first',     rarity:'easy',     mode:'ut',label:'Otra vida',            desc:'Terminar tu primer ultra en Ultratrail',                      check:()=>(G.ut?.historial||[]).some(h=>h.kind==='finisher')},
  {id:'ut_100k',      rarity:'easy',     mode:'ut',label:'Una noche entera',     desc:'Terminar un 100 km',                                          check:()=>(G.ut?.historial||[]).some(h=>h.kind==='finisher'&&h.tipo==='100k')},
  {id:'ut_voluntario',rarity:'easy',     mode:'ut',label:'Caldo y balizas',      desc:'Ir tres veces de voluntario',                                 check:()=>(G.ut?.visitas||[]).filter(v=>v.tipo==='voluntario').length>=3},
  {id:'by_24',        rarity:'easy',     mode:'ut',label:'Un día entero',        desc:'Completar 24 vueltas en un backyard',                         check:()=>(G.by?.lap||0)>=24||(G.ut?.historial||[]).some(h=>(h.laps||0)>=24)},
  {id:'ut_reco',      rarity:'medium',   mode:'ut',label:'Te lo sabes',          desc:'Conocer de día todos los sectores de una carrera',            check:()=>Object.entries(G.ut?.reco||{}).some(([id,m])=>{const r=ULTRA_RACES.find(x=>x.id===id);return !!r&&[...new Set(r.bloques.map(b=>b.sector))].every(sec=>m[sec]===3);})},
  {id:'ut_proyecto',  rarity:'medium',   mode:'ut',label:'Lo hiciste',           desc:'Terminar tu proyecto personal',                               check:()=>G.ut?.final?.tipo==='proyecto'&&!!G.ut.final.resultado?.ok},
  {id:'by_farol',     rarity:'medium',   mode:'ut',label:'Póker',                desc:'Que cuele sentarte a la vista en un backyard',                 check:()=>(G.by?.farolesColados||0)>=1},
  {id:'ut_100m',      rarity:'hard',     mode:'ut',label:'Hay que dormir',       desc:'Terminar unas 100 millas',                                    check:()=>(G.ut?.historial||[]).some(h=>h.kind==='finisher'&&h.tipo==='100m')},
  {id:'ut_veterania', rarity:'hard',     mode:'ut',label:'Veteranía',            desc:'Llegar a 80 de veteranía',                                    check:()=>(G.ut?.veterania||0)>=80},
  {id:'ut_cuenta',    rarity:'hard',     mode:'ut',label:'Cuentas saldadas',     desc:'Cerrar la cuenta pendiente',                                  check:()=>G.ut?.final?.tipo==='cuenta'&&!!G.ut.final.resultado?.ok},
  {id:'ut_montar',    rarity:'hard',     mode:'ut',label:'Segunda edición',      desc:'Que tu propia carrera tenga segunda edición',                 check:()=>G.ut?.final?.tipo==='montar'&&!!G.ut.final.resultado?.segunda},
  {id:'by_gana',      rarity:'hard',     mode:'ut',label:'Última silla en pie',            desc:'Ganar un backyard',                                           check:()=>G.by?.result?.kind==='gana'||(G.ut?.historial||[]).some(h=>h.id==='backyard'&&h.kind==='gana')},
  {id:'ut_grande',    rarity:'hard',mode:'ut',label:'La grande',            desc:'Terminar Las 100 Millas del Pirineo',                         check:()=>(G.ut?.historial||[]).some(h=>h.kind==='finisher'&&h.id==='millas'&&h.variante!=='acortado')},
  {id:'ut_profesional',rarity:'legendary',mode:'ut',label:'Vivir de esto',       desc:'Llegar a profesional',                                        check:()=>G.ut?.escalon==='profesional'},
  {id:'ut_grande_3',  rarity:'legendary',mode:'ut',label:'Tres veces',           desc:'Terminar la grande tres veces',                               check:()=>(G.ut?.historial||[]).filter(h=>h.kind==='finisher'&&h.id==='millas'&&h.variante!=='acortado').length>=3},
  {id:'by_72',        rarity:'legendary',mode:'ut',label:'Tres días',            desc:'Completar 72 vueltas en un backyard',                         check:()=>(G.by?.lap||0)>=72||(G.ut?.historial||[]).some(h=>(h.laps||0)>=72)},   // eran 100: solo se llegaba sentándose en cada vuelta (RC-15)
  {id:'by_mundial',   rarity:'legendary',mode:'ut',label:'Bestia',               desc:'Ganar un backyard mundial',                                   check:()=>G.by?.result?.kind==='gana'&&G.by.dif==='mundial'},
  {id:'ut_barrera',   rarity:'joke',     mode:'ut',label:'La barrera',           desc:'Quedarte fuera de una barrera horaria',                       check:()=>(G.ut?.historial||[]).some(h=>h.motivo==='barrera')},
  {id:'ut_loteria',   rarity:'joke',     mode:'ut',label:'Lotería',              desc:'Pedir el sorteo cinco años sin entrar',                       check:()=>(G.ut?.sorteos||[]).filter(x=>!x.entro).length>=5},
  {id:'by_silla',     rarity:'joke',     mode:'ut',label:'La silla',             desc:'Sentarte en el corral y no levantarte',                        check:()=>/Te sentaste/.test(G.by?.result?.why||'')},
];

// RC-191 (v125): iba a escalones, y un solo día de vacaciones por trimestre (1,5 h) subía el escalón entero. Ahora cada hora
// cuenta lo suyo. Y por debajo de 5 también: con la jornada completa, la marca y el ascenso no quitaban nada.
// RC-210 (v134, decisión de Iñigo): con jornada completa se ganaba casi lo mismo que con media. Ahora pocas horas rinden menos, y
// trabajar mucho deja carga cada trimestre (`carga`, en WORK_OPTIONS). Medido con simula-clasico.js partidas.
const ENTRENO_POR_HORAS=[[0,0.24],[5,0.36],[10,0.62],[16,0.86],[22,0.94],[32,1.00]];
function trainingEffFromH(h){
  const T=ENTRENO_POR_HORAS,i=T.findIndex(([x])=>h<=x);
  if(i<0)return T[T.length-1][1];
  if(i===0)return T[0][1];
  const [x0,y0]=T[i-1],[x1,y1]=T[i];
  return y0+(y1-y0)*(h-x0)/(x1-x0);
}

// ── T52 (v92) · Un solo esquema de carrera ────────────────────────────────
// El desnivel vivía DOS veces: como cadena escrita a mano en cada carrera
// ('1.200m+') y como la suma de los `gain` de sus tramos, que es lo que de
// verdad se corre. Las dos no coincidían en ocho de las veinticuatro carreras
// —`pinar` anunciaba 1.200m+ y sus tramos suman 600— y no había forma de
// notarlo jugando. Ahora la fuente es una: los tramos. La cadena se genera.
//
// Es también lo que arregla T12 de raíz: aquel evento leía `race.gain`, un
// campo numérico que ninguna carrera tenía porque el desnivel era una cadena.
// Ahora ese número existe y se llama raceGainTotal().
function raceGainTotal(race){
  if(!race||!Array.isArray(race.segs))return 0;
  return race.segs.reduce((a,s)=>a+Math.max(0,s.gain||0),0);
}
// Mismo formato que llevaban las cadenas a mano: 600 → '600m+', 1200 → '1.200m+'.
function fmtGain(n){
  const v=Math.max(0,Math.round(n||0));
  return (v>=1000?Math.floor(v/1000)+'.'+String(v%1000).padStart(3,'0'):String(v))+' m+';
}
// Lo que se pinta. `race.desnivel` sobrevive en los saves antiguos (selectedRaces
// guarda copias de las carreras), pero ya no se lee: si los tramos están, mandan.
// D9 (24-12-2026): el juego pasa en una España reconocible pero inventada. Regiones, Pirineo y País Vasco son de verdad; montes,
// pueblos, ríos, carreras, marcas y personas, no. Cada carrera tiene un solo sitio (location), y se enseña.
function dondeEs(race){return race&&race.location?race.location+' · ':'';}
function raceDesnivel(race){
  if(race&&Array.isArray(race.segs)&&race.segs.length)return fmtGain(raceGainTotal(race));
  return (race&&race.desnivel)||'—';
}

// CLUB_RACES llamaba `dist` a lo que el resto del juego llama `km`. Unificado en
// `km` (T52), pero `clubModeData.seasonResults` guarda copias de esas carreras
// dentro del save, así que los guardados anteriores traen `dist`. migrateState
// los convierte; esto es el cinturón para que ninguna pantalla llegue a pintar
// "undefinedkm" si algún camino se escapa.
function clubRaceKm(race){return (race&&(race.km??race.dist))??0;}

const RACES_DB=[
  {id:'pinar',    name:'Trail de la Sierra Alta',location:'Castilla y León',             type:'20K local',   km:20, cost:30,  prize:60,   reqRanking:999,weather_risk:0.10, month:1, monthName:'Enero',      quarter:1, tier:'local',
   segs:[{name:'Llano Salida',km:4,type:'flat',gain:0,base:1100},{name:'Subida Pinar',km:5,type:'climb',gain:600,base:1900},{name:'Cresta',km:4,type:'flat',gain:0,base:1300,aid:true},{name:'Bajada',km:4,type:'descent',gain:-600,base:1300},{name:'Recta de meta',km:3,type:'flat',gain:0,base:800}]},
  {id:'febrero',  name:'Trail de los Canchos',location:'Madrid',        type:'25K local',km:25, cost:40,  prize:80,   reqRanking:999,weather_risk:0.25, month:2, monthName:'Febrero',     quarter:1, tier:'local',
   segs:[{name:'Salida',km:3,type:'flat',gain:0,base:1200},{name:'Subida Granito',km:7,type:'climb',gain:700,base:2200},{name:'La cuerda',km:2,type:'flat',gain:0,base:1400,aid:true},{name:'Subida a los canchos',km:3,type:'climb',gain:600,base:2400},{name:'Bajada Técnica',km:8,type:'descent',gain:-1250,base:2000,aid:true},{name:'Meta',km:2,type:'flat',gain:-50,base:1000}]},
  {id:'copa',     name:'Copa Regional de Trail',location:'Navarra',  type:'30K regional',km:30, cost:70,  prize:200,  reqRanking:999,weather_risk:0.20, month:3, monthName:'Marzo',       quarter:1, tier:'regional',
   segs:[{name:'Salida',km:4,type:'flat',gain:0,base:1200},{name:'Primera Subida',km:5,type:'climb',gain:600,base:2100},{name:'Collado',km:3,type:'flat',gain:0,base:1100,aid:true},{name:'Bajada',km:4,type:'descent',gain:-600,base:1600},{name:'Ribera',km:5,type:'flat',gain:0,base:1700},{name:'Segundo Repecho',km:5,type:'climb',gain:600,base:2000},{name:'Meta',km:4,type:'descent',gain:-600,base:1200}]},
  {id:'abril',    name:'Trail de Montaña de la Sierra',location:'La Rioja',type:'28K media',   km:28, cost:55,  prize:150,  reqRanking:999,weather_risk:0.15, month:4, monthName:'Abril',       quarter:2, tier:'regional',
   segs:[{name:'Llano Inicio',km:4,type:'flat',gain:0,base:1400},{name:'Subida al pico mayor',km:7,type:'climb',gain:900,base:2500},{name:'Collado',km:2,type:'flat',gain:0,base:1500,aid:true},{name:'Bajada Técnica',km:5,type:'descent',gain:-900,base:2000},{name:'Valle',km:3,type:'flat',gain:0,base:1400,aid:true},{name:'Repecho Final',km:4,type:'climb',gain:700,base:2200},{name:'Descenso Meta',km:3,type:'descent',gain:-700,base:1700}]},
  {id:'mayo',     name:'Maratón de Harrigorri',location:'País Vasco',         type:'42K élite',   km:42, cost:100, prize:500,  reqRanking:20,weather_risk:0.25, month:5, monthName:'Mayo',        quarter:2, tier:'elite',   zegamaSpecial:true,
   segs:[{name:'Salida de la plaza',km:3,type:'flat',gain:0,base:900},{name:'Subida al collado',km:6,type:'climb',gain:700,base:2800},{name:'Cresta de Harrigorri',km:5,type:'climb',gain:800,base:3200,aid:true},{name:'Bajada Técnica',km:5,type:'descent',gain:-1150,base:2400},{name:'Valle de Harrigorri',km:3,type:'flat',gain:0,base:1200,aid:true},{name:'Subida a la cumbre norte',km:8,type:'climb',gain:1000,base:3100},{name:'Collado Zelai',km:3,type:'climb',gain:300,base:1800,aid:true},{name:'Descenso Final',km:7,type:'descent',gain:-1600,base:2200},{name:'Meta en Harrigorri',km:2,type:'flat',gain:-50,base:900}]},
  {id:'junio',    name:'Gran Trail de los Lagos',location:'Pirineo aragonés',         type:'32K nacional',km:32, cost:90,  prize:300,  reqRanking:30,weather_risk:0.20, month:6, monthName:'Junio',       quarter:2, tier:'nacional',
   segs:[{name:'Salida del pueblo',km:4,type:'flat',gain:0,base:1300},{name:'Repecho del bosque',km:4,type:'climb',gain:700,base:2300},{name:'Cresta',km:3,type:'climb',gain:600,base:2000,aid:true},{name:'Bajada',km:4,type:'descent',gain:-900,base:1700},{name:'Los lagos',km:5,type:'flat',gain:0,base:1800,aid:true},{name:'La Pared',km:3,type:'climb',gain:900,base:2600},{name:'Descenso',km:5,type:'descent',gain:-1150,base:1700},{name:'Recta de meta',km:4,type:'flat',gain:-150,base:1100}]},
  {id:'julio',    name:'Maratón Alpino de la Meseta',location:'Castilla y León',type:'42K nacional', km:42, cost:110, prize:450,  reqRanking:25,weather_risk:0.35, month:7, monthName:'Julio',       quarter:3, tier:'nacional',
   segs:[{name:'Salida del puerto',km:5,type:'flat',gain:0,base:1500},{name:'Subida a los Siete Dientes',km:8,type:'climb',gain:900,base:2500},{name:'Collado',km:2,type:'flat',gain:0,base:1800,aid:true},{name:'Bajada Técnica',km:6,type:'descent',gain:-900,base:2000},{name:'Valle del río',km:3,type:'flat',gain:0,base:1500,aid:true},{name:'Subida al pico mayor',km:8,type:'climb',gain:1000,base:2800},{name:'Repecho Final',km:3,type:'climb',gain:700,base:2200,aid:true},{name:'Gran Descenso',km:7,type:'descent',gain:-1700,base:2500}]},
  {id:'agosto',   name:'KV de la Canal · Vertical',location:'Pirineo navarro', type:'12K vertical', km:12, cost:50,  prize:120,  reqRanking:999,weather_risk:0.20, month:8, monthName:'Agosto',      quarter:3, tier:'local',    altitude:true,
   segs:[{name:'Salida del pueblo',km:2,type:'flat',gain:0,base:700},{name:'Rampa Inicial',km:3,type:'climb',gain:300,base:1600},{name:'Subida Vertical',km:5,type:'climb',gain:700,base:3200,aid:true},{name:'Bajada al refugio',km:2,type:'descent',gain:-300,base:1100}]},
  {id:'sierra',   name:'Ultra de los Tres Ríos 55',location:'Pirineo catalán',      type:'55K élite',   km:55, cost:130, prize:700,  reqRanking:15,weather_risk:0.30, month:9, monthName:'Septiembre',  quarter:3, tier:'elite',
   segs:[{name:'Salida del puente',km:4,type:'flat',gain:0,base:1400},{name:'Primer Repecho',km:6,type:'climb',gain:900,base:2800},{name:'El primer río',km:3,type:'flat',gain:0,base:1800,aid:true},{name:'Bajada a las masías',km:5,type:'descent',gain:-900,base:2000},{name:'El segundo río',km:5,type:'flat',gain:0,base:1600,aid:true},{name:'Subida a la horca',km:7,type:'climb',gain:1400,base:3200},{name:'Cresta de la horca',km:3,type:'climb',gain:400,base:2200,aid:true},{name:'Subida Final',km:5,type:'climb',gain:1000,base:2800,aid:true},{name:'Gran Descenso',km:9,type:'descent',gain:-2500,base:2400},{name:'El tercer río y meta',km:8,type:'flat',gain:-300,base:1500}]},
  {id:'octubre',  name:'Trail de la Sierra Blanca',location:'Andalucía',     type:'32K media',   km:32, cost:65,  prize:200,  reqRanking:999,weather_risk:0.25, month:10,monthName:'Octubre',     quarter:4, tier:'regional',
   segs:[{name:'Salida del barrio alto',km:4,type:'flat',gain:0,base:1400},{name:'Subida a la Blanca',km:7,type:'climb',gain:900,base:2800},{name:'Collado',km:3,type:'flat',gain:0,base:1600,aid:true},{name:'Bajada Técnica',km:6,type:'descent',gain:-900,base:2200},{name:'Valle',km:4,type:'flat',gain:0,base:1500,aid:true},{name:'Subida Final',km:5,type:'climb',gain:900,base:2600},{name:'Descenso Meta',km:3,type:'descent',gain:-900,base:1800}]},
  {id:'monteperdido',name:'Trail del Monte Olvidado 50K',location:'Pirineo aragonés',type:'50K élite',km:50,cost:150,prize:800,    reqRanking:20,weather_risk:0.40, month:11,monthName:'Noviembre',   quarter:4, tier:'elite',    altitude:true,
   segs:[{name:'Salida Llano',km:8,type:'flat',gain:0,base:2200},{name:'Primer Repecho',km:6,type:'climb',gain:650,base:2500},{name:'Cresta Alta',km:5,type:'climb',gain:500,base:2200,aid:true},{name:'Bajada Técnica',km:6,type:'descent',gain:-900,base:2000},{name:'Valle del Río',km:8,type:'flat',gain:0,base:2200,aid:true},{name:'La Pared',km:5,type:'climb',gain:750,base:2700},{name:'Descenso Final',km:6,type:'descent',gain:-800,base:1800,aid:true},{name:'Recta de llegada',km:6,type:'flat',gain:-200,base:1200}]},
  {id:'diciembre', name:'San Silvestre de Montaña',location:'Cantabria',type:'15K popular', km:15, cost:20,  prize:40,   reqRanking:999,  weather_risk:0.30, month:12,monthName:'Diciembre',   quarter:4, tier:'local',
   segs:[{name:'Salida',km:3,type:'flat',gain:0,base:900},{name:'Subida',km:4,type:'climb',gain:250,base:1600},{name:'Cresta',km:2,type:'flat',gain:0,base:900,aid:true},{name:'Bajada',km:3,type:'descent',gain:-250,base:1100},{name:'Meta',km:3,type:'flat',gain:0,base:800}]},
];

const TRAINING_BLOCKS=[
  {id:'volumen',name:'Volumen alto',desc:'Largas tiradas, base aeróbica.',detail:'Ideal para ultras y resistencia.',hours:12,
   effects:{resistencia:8,velocidad:-2,subida:3,bajada:0,nutricion:2,mental:1},
   flavor:['Salidas largas antes del amanecer. El cuerpo protesta las primeras semanas, luego entra en ritmo.','Kilómetros y más kilómetros. El fondo se hace despacio.','Tiradas de dos horas. En la última media hora no se piensa en nada.']},
  {id:'velocidad',name:'Trabajo de velocidad',desc:'Series y ritmo, ganas en llano.',detail:'Perfecto para media distancia.',hours:11,
   effects:{resistencia:-2,velocidad:9,subida:0,bajada:2,nutricion:0,mental:1},
   flavor:['Series en pista. La gente del parque te mira raro. A ti ya no te importa.','Repeticiones cortas, muy cortas. Las piernas queman. Miras el reloj y repites.','Series hasta que falta el aire. Andas un minuto. Otra.']},
  {id:'tecnico',name:'Descenso técnico',desc:'Terreno difícil, mejora la bajada.',detail:'Ideal con mucho desnivel negativo.',hours:10,
   effects:{resistencia:0,velocidad:-1,subida:1,bajada:10,nutricion:0,mental:2},
   flavor:['Tres horas bajando el barranco. Las rodillas lo saben. Los pies también.','Piedras, raíces, barro. Cada día eliges antes dónde pisar.','Bajas rápido, te caes una vez, te levantas, bajas más rápido.']},
  {id:'recuperacion',name:'Recuperación activa',desc:'Sin forzar, consolidas lo aprendido.',detail:'Bueno tras lesión o temporada dura.',hours:6,
   effects:{resistencia:1,velocidad:1,subida:1,bajada:1,nutricion:2,mental:3},   // RC-202 (v125): sumaba 17, más que un bloque duro
   flavor:['Sin reloj. Vuelves a casa con ganas de más, y no hay más.','Rodajes suaves al atardecer. Vas hablando todo el camino.','Piernas sueltas. Te adelanta gente a la que no conoces y la dejas ir.']},
  {id:'taper',name:'Descarga',desc:'Bajas el volumen, dejas que el cuerpo se active.',detail:'Solo sube algo la cabeza. Llegas con las piernas listas y ganas de salir.',hours:4,
   effects:{resistencia:0,velocidad:0,subida:0,bajada:0,nutricion:0,mental:2},
   taperBlock:true,
   flavor:['Salidas cortas, muy cortas. Te sobra tarde.','Una semana sin forzar. Subes las escaleras de dos en dos.','Ritmo tranquilo. Lo que no esté hecho ya no se hace.']},
  {id:'cruzado',name:'Entrenamiento cruzado',desc:'Bici, natación o yoga. Mantienes el fondo y el cuerpo descansa de golpes.',detail:'Ideal con carga muy alta o con una lesión: acorta la baja una carrera.',hours:6,
   effects:{resistencia:4,velocidad:0,subida:0,bajada:0,nutricion:2,mental:4},
   crossBlock:true,
   flavor:['Bici por la carretera vieja. Las rodillas no se quejan.','Una hora en la piscina. Sales con hambre y sin agujetas.','Yoga en el salón. Descubres que no te llegas a los pies.']},
];
// Entreno trimestral (2026-11-01, TG-Diseno-Entreno-Trimestral § 6): cuatro bloques al año,
// elegidos en la pretemporada; cada uno se suma al acabar su trimestre. Las cifras de
// TRAINING_BLOCKS siguen siendo las de un año entero: un bloque trimestral suma su parte.
const TRAINING_QUARTER_SCALE=0.25;        // parte del efecto anual (stats y carga) que da un trimestre
const TRAINING_EVENT_PROB=0.25;           // evento de entreno por trimestre aplicado: ~1 por temporada
const TRAINING_MOMENTUM_STREAK=3;         // trimestres seguidos con el mismo bloque que disparan el momentum
const TRAINING_QUARTER_MONTH={1:2,2:5,3:8,4:11}; // mes cuya estación cuenta para el bloque de cada trimestre
const TAPER_BONUS={energy:6,legs:6};      // la descarga, en la primera carrera tras su trimestre

const SPONSORS_DB=[
  // ── TIER 1 — Local (año 1+) ──────────────────────────────────────
  {id:'trailbase',   cat:'zapatillas',name:'TrailBase',         tier:1,reqYear:1,
   bonus:'Comodidad en llano',          statBonus:{velocidad:3},
   objective:'Terminar 2 carreras',     objKey:'finish2',
   salary:50,  duration:1, penaltyPct:0.10},
  {id:'vertix',      cat:'zapatillas',name:'Vértice Trail',      tier:1,reqYear:1,
   bonus:'Agarre en bajadas',           statBonus:{bajada:3},
   objective:'Terminar 3 carreras',     objKey:'finish3',
   salary:40,  duration:1, penaltyPct:0.10},
  {id:'altitudobasic',cat:'ropa',     name:'AltitudoBasic',      tier:1,reqYear:1,
   bonus:'Visibilidad y comodidad',     statBonus:{mental:2},
   objective:'Terminar la temporada',   objKey:'finishSeason',
   salary:45,  duration:1, penaltyPct:0.10},
  {id:'gelstart',    cat:'nutricion', name:'GelStart',            tier:1,reqYear:1,
   bonus:'Geles y comida, un 20 % más eficaces',     statBonus:{nutricion:3},
   objective:'Correr 3 carreras',      objKey:'race3',
   salary:30,  duration:1, penaltyPct:0.10},
  {id:'trailsense',  cat:'tecnologia',name:'TrailSense Basic',    tier:1,reqYear:1,
   bonus:'Datos básicos en carrera',    statBonus:{mental:2},
   objective:'Terminar 2 carreras',     objKey:'finish2',
   salary:25,  duration:1, penaltyPct:0.10},

  // ── TIER 2 — Regional (año 2+) ──────────────────────────────────
  {id:'montanero',   cat:'zapatillas',name:'Montañero Pro',       tier:2,reqYear:2,
   bonus:'Subida más eficiente',        statBonus:{subida:4,bajada:2},
   objective:'Entre los 10 primeros en una carrera',   objKey:'top10',
   salary:90,  duration:2, penaltyPct:0.15},
  {id:'altitudopro', cat:'ropa',      name:'AltitudoPro',         tier:2,reqYear:2,
   bonus:'Termorregulación avanzada',   statBonus:{mental:4,resistencia:2},
   objective:'Correr 4 carreras',      objKey:'race4',
   salary:100, duration:2, penaltyPct:0.15},
  {id:'nutrifit',    cat:'nutricion', name:'NutriFit Sport',       tier:2,reqYear:2,
   bonus:'Geles y comida, un 20 % más eficaces', statBonus:{nutricion:5},
   objective:'Terminar 4 carreras',    objKey:'finish4',
   salary:80,  duration:2, penaltyPct:0.15},
  {id:'gpspro',      cat:'tecnologia',name:'GPS TrailPro',         tier:2,reqYear:2,
   bonus:'Análisis de ruta · datos avanzados',  statBonus:{mental:3,velocidad:2},
   objective:'Entre los 10 primeros en 2 carreras',    objKey:'top10x2',
   salary:75,  duration:2, penaltyPct:0.15},

  // ── TIER 3 — Nacional (año 4+) ──────────────────────────────────
  {id:'summit',      cat:'zapatillas',name:'Summit Elite',         tier:3,reqYear:4,reqRanking:50,
   bonus:'Máximo rendimiento en montaña', statBonus:{subida:5,bajada:4,resistencia:2},
   objective:'Entre los 5 primeros en una carrera regional o superior', objKey:'top5regional',   // A-38 (v121): con ranking 31-50 no hay ninguna nacional abierta
   salary:200, duration:2, penaltyPct:0.20},
  {id:'skyline',     cat:'ropa',      name:'Skyline Race Wear',    tier:3,reqYear:4,reqRanking:50,
   bonus:'Aerodinámica y protección',   statBonus:{velocidad:3,mental:5},
   objective:'Correr 5 carreras',      objKey:'race5',
   salary:180, duration:2, penaltyPct:0.20},
  {id:'pronutrition',cat:'nutricion', name:'ProNutrition Lab',     tier:3,reqYear:4,reqRanking:50,
   bonus:'Protocolo nutricional completo', statBonus:{nutricion:6,resistencia:3},
   objective:'Entre los 10 primeros en 3 carreras',    objKey:'top10x3',
   salary:160, duration:2, penaltyPct:0.20},
  {id:'garmontpro',  cat:'tecnologia',name:'Cumbre Pro GPS',      tier:3,reqYear:4,reqRanking:50,
   bonus:'Análisis biomecánico completo', statBonus:{mental:5,velocidad:3},
   objective:'Entre los 5 primeros en 2 carreras',     objKey:'top5x2',
   salary:150, duration:2, penaltyPct:0.20},

  // ── TIER 4 — Élite (año 6+ · ranking < 20) ──────────────────────
  {id:'vanguard',    cat:'zapatillas',name:'Vanguard Ultra',       tier:4,reqYear:6,reqRanking:20,
   bonus:'Material de élite mundial',   statBonus:{subida:6,bajada:5,velocidad:4},
   objective:'Podio en carrera nacional', objKey:'podioNacional',
   salary:400, duration:3, penaltyPct:0.25},
  {id:'alpinaelite', cat:'ropa',      name:'Alpenor',         tier:4,reqYear:6,reqRanking:20,
   bonus:'Equipamiento profesional',    statBonus:{mental:6,resistencia:4},
   objective:'Entre los 5 primeros en 3 carreras',     objKey:'top5x3',
   salary:350, duration:3, penaltyPct:0.25},
  {id:'labnutrition',cat:'nutricion', name:'Laboratorio Nutri',  tier:4,reqYear:6,reqRanking:20,
   bonus:'Nutrición de alto rendimiento', statBonus:{nutricion:8,resistencia:4},
   objective:'Entre los 10 primeros en 4 carreras',    objKey:'top10x4',
   salary:300, duration:3, penaltyPct:0.25},
  {id:'polarelite',  cat:'tecnologia',name:'Pulso Elite System',   tier:4,reqYear:6,reqRanking:20,
   bonus:'Sistema integrado de rendimiento', statBonus:{mental:6,velocidad:4},
   objective:'Podio en 2 carreras',     objKey:'podiox2',
   salary:280, duration:3, penaltyPct:0.25},
];

const CLUBS=[
  {id:'none',   name:'Sin club',              desc:'Independiente. Sin costes ni beneficios.',                                      cost:0,   statBonus:{},                        hasFisio:false, hasEntrenador:false, minYear:1,
   companions:[]},
  {id:'local',  name:'Club Local Trail',      desc:'Buen ambiente y gente con la que salir.',                                       cost:20,  statBonus:{mental:3},               hasFisio:false, hasEntrenador:false, minYear:1,
   companions:['Mikel','Ane','Josu','Leire','Gorka']},
  {id:'montana',name:'Club de Alta Montaña',  desc:'Entrenas en altura: arriba pierdes un 3 %, no un 10 %.',                          cost:60,  statBonus:{subida:4},               hasFisio:true,  hasEntrenador:false, minYear:1,
   companions:['Ibón','Nekane','Aitor','Miren','Txomin']},
  {id:'elite',  name:'Club Élite Trail',      desc:'Lo mejor del circuito. También entrenas en altura.',   cost:120, statBonus:{subida:5,mental:3},      hasFisio:true,  hasEntrenador:true,  minYear:3,
   companions:['Eneko','Amaia','Urtzi','Nerea','Beñat']},
];

// Nombres de compañero aleatorio al unirse a un club
// Entre carreras de Clásico y Exprés. v137 (RC-216): lo que hace cada opción va en sus campos y el botón se escribe solo
// con ellos (efectosEntre, state.js), así que no puede callarse nada:
//   animo · cost y gana (euros) · seg (seguidores) · carga · bloque (cuánto rinde el entreno en marcha)
//   prox: lo que te llevas a la próxima salida (energia, piernas, agua, y habilidades que duran esa carrera)
//   azar:{p, cuando, si, no}: lo mismo, a suertes; cada lado con su txt, que se cuenta después
// Cuándo encaja: clasico (en Exprés no hay bloques, club ni jornada) · meses (de la próxima carrera) · bajon (solo con el
// ánimo por los suelos) · cargado (con mucha carga sale más: el cuerpo avisa) · si(). Los cuatro primeros son los de siempre, con su effect (handleEv).
const BETWEEN_EVENTS=[
  {id:'injury',clasico:1,cargado:1,title:'Lesión leve',desc:'Tendinitis en la rodilla. Llevas días sin poder entrenar bien.',
   choices:[{text:'Descansar: te pierdes la próxima carrera y su inscripción, y la carga baja 15',effect:'skip'},{text:'Correr igualmente (sales con las piernas al 82 %)',effect:'legs_penalty'}]},
  {id:'interrupted',clasico:1,cargado:1,title:'Entrenamiento interrumpido',desc:'El trabajo y los imprevistos no te dejan completar el bloque que tienes a medias.',
   choices:[{text:'Recuperar lo que puedas: este bloque rinde al 80 %',effect:'train_emergency'},{text:'Dejarlo y descansar: este bloque rinde al 65 % y la carga baja 8',effect:'train_penalty'}]},
  {id:'extreme_weather',clasico:1,title:'Dan mal tiempo',desc:'Para la próxima carrera anuncian el peor día del mes. Esta vez la previsión no falla.',
   choices:[{text:'Mantener el plan: será un día duro, y lo pagarás en energía o en agua',effect:'nothing'},{text:'Cambiar el plan de los trimestres que quedan',effect:'change_block'},{text:'Entrenar una semana en el terreno (€150 · +5 Velocidad, Subida y Bajada en esa carrera)',effect:'special_train',cost:150}]},
  {id:'invite',clasico:1,title:'Invitación especial',desc:'Un organizador te ofrece una plaza gratis en una carrera que no tenías en el calendario.',
   choices:[{text:'Aceptar la plaza y correr una más',effect:'add_race'},{text:'Seguir con el plan',effect:'nothing'}]},

  // ── Imprevistos ──
  {id:'e_zapatillas',title:'Las zapatillas de siempre',desc:'Han dejado de hacer tu modelo. Quedan dos pares en una tienda de otra provincia.',
   choices:[{text:'Comprarlos',cost:120,prox:{bajada:2}},{text:'Probar el modelo nuevo',azar:{p:1/2,cuando:'te va bien',si:{prox:{velocidad:2},txt:'Son ligeras. A la semana ya no te acuerdas de las otras.'},no:{prox:{piernas:-5},txt:'Aprietan justo donde no deben.'}}}]},
  {id:'e_boda',title:'Una boda',desc:'Es el sábado, la víspera de la carrera.',
   choices:[{text:'Quedarte hasta el baile',animo:10,prox:{piernas:-6}},{text:'Irte después de la tarta, y dormir',carga:-4}]},
  {id:'e_catarro',title:'Un catarro en casa',desc:'Ha caído todo el mundo menos tú.',
   choices:[{text:'Dormir en el sofá',prox:{piernas:-4}},{text:'Dormir en tu cama',azar:{p:1/3,cuando:'lo coges',si:{prox:{energia:-12},txt:'Tos, a dos días de la carrera.'},no:{txt:'Ni un estornudo.'}}}]},
  {id:'e_coche',title:'El coche no arranca',desc:'La carrera está a dos horas.',
   choices:[{text:'Llevarlo al taller',cost:90},{text:'Ir con alguien del pueblo que sale a las cuatro',animo:6,prox:{energia:-6}}]},
  {id:'e_papel',clasico:1,title:'Falta un papel',desc:'Te piden el certificado médico, y el tuyo caducó el martes.',
   choices:[{text:'Médico privado: te dice que aflojes',cost:45,carga:-8},{text:'Pedir cita y hacer cola: pierdes entrenos',carga:-10,bloque:0.95}]},
  {id:'e_chavales',title:'Un grupo de chavales',desc:'Quieren que les enseñes a bajar.',
   choices:[{text:'Pasar una tarde con ellos',animo:8,seg:120,carga:3},{text:'Este mes no: te quedas en casa',carga:-5}]},
  {id:'e_tabla',title:'Alguien pregunta por tus tiempos',desc:'Un desconocido ha colgado una tabla con todas tus carreras, y la ha hecho bien.',si:()=>G.year>=2,
   choices:[{text:'Escribirle',seg:150},{text:'Mirarla a solas',animo:6}]},
  {id:'e_bascula',title:'La báscula',desc:'Dos kilos menos, y no lo buscabas.',
   choices:[{text:'Comer',cost:25,prox:{energia:5}},{text:'Dejarlo estar: con menos peso se sube mejor',prox:{subida:3,energia:-8}}]},
  {id:'e_dorsal',title:'Un dorsal de sobra',desc:'Un amigo se ha lesionado y te ofrece el suyo. No está permitido.',
   choices:[{text:'Decirle que lo devuelva',animo:3},{text:'Correr con su nombre, de entreno',carga:6,prox:{velocidad:2},azar:{p:1/5,cuando:'se sabe',si:{seg:-300,txt:'Hay una foto en la que sales tú, con el nombre de otro.'},no:{txt:'Nadie ha mirado la lista.'}}}]},
  {id:'e_recorrido',title:'Cambian el recorrido',desc:'A tu próxima carrera le han metido trescientos metros más de subida.',
   choices:[{text:'Ir a verlos',cost:40,prox:{subida:4}},{text:'Enterarte en carrera'}]},
  {id:'e_escoba',title:'Te piden cerrar una carrera',desc:'Ir detrás del último en una popular, con la escoba a la espalda.',
   choices:[{text:'Hacerlo',animo:10,seg:100,carga:3},{text:'Mejor descansar',carga:-8}]},
  {id:'e_cartel',title:'La foto del cartel',desc:'Una carrera ha puesto tu cara en el cartel del año que viene. Sales con la boca abierta.',si:()=>(G.followers||0)>=300,
   choices:[{text:'Compartirlo',seg:180},{text:'Pedir que pongan otra',animo:6,carga:-3}]},
  {id:'e_ronca',title:'Compañero de habitación',desc:'Ronca. Mucho.',
   choices:[{text:'Pagar otra habitación',cost:55},{text:'Tapones y paciencia',prox:{energia:-6}}]},
  {id:'e_hotel',title:'El hotel se ha equivocado',desc:'No hay reserva. Quedan el polideportivo o el coche.',
   choices:[{text:'El polideportivo',animo:5,prox:{piernas:-4}},{text:'El coche',prox:{energia:-3}},{text:'Buscar algo a esas horas',cost:80}]},
  {id:'e_cena',title:'Una cena rara',desc:'Es típica de allí, y te la han puesto con mucha ilusión.',
   choices:[{text:'Comértela',azar:{p:1/2,cuando:'te sienta bien',si:{prox:{energia:6},txt:'Repites. Nadie te dice qué era.'},no:{prox:{agua:-8},txt:'A las tres de la mañana sabes el nombre de cada ingrediente.'}}},{text:'Sacar tu arroz',animo:-3}]},
  {id:'e_maestro',title:'Tu primer entrenador',desc:'Te lo encuentras en la panadería. Se acuerda de tu primera carrera mejor que tú.',
   choices:[{text:'Quedarte a hablar',animo:10,carga:-3},{text:'Enseñarle el plan: tacha una cosa y apunta otra',prox:{resistencia:2}}]},
  {id:'e_perro_vecina',title:'El perro de la vecina',desc:'Ella está de viaje. Él te mira por la valla cada vez que sales.',
   choices:[{text:'Sacarlo a correr cada mañana',animo:8,carga:3},{text:'Solo paseos',animo:2,carga:-3}]},
  {id:'e_robo',title:'Han abierto el coche',desc:'En el aparcamiento del monte. Se han llevado las zapatillas viejas y han dejado el reloj.',
   choices:[{text:'Denunciar y reponer',cost:70},{text:'Correr con las de entrenar',prox:{piernas:-5}}]},
  {id:'e_por_ti',title:'Empezó a correr por ti',desc:'Te escribe para decírtelo. Hoy hace un año.',si:()=>(G.followers||0)>=300,
   choices:[{text:'Contestarle como se merece',animo:8,carga:-2},{text:'Compartirlo',seg:150}]},
  {id:'e_nieve',title:'Nieve en la puerta',desc:'No se puede salir a la carretera.',meses:[12,1,2,3],
   choices:[{text:'Pala y escaleras',carga:5,prox:{subida:2}},{text:'Un día de sofá',carga:-10}]},
  {id:'e_hora',title:'Han cambiado la hora',desc:'Te presentas al entreno una hora antes. No hay nadie.',meses:[3,4,10,11],
   choices:[{text:'Rodar a solas',carga:4,prox:{resistencia:2}},{text:'Desayunar dos veces',carga:-5,prox:{energia:4}}]},
  {id:'e_fiestas',title:'Las fiestas del pueblo',desc:'Hay carrera de sacos, y te han apuntado.',meses:[6,7,8,9],
   choices:[{text:'Ganarla',seg:120,prox:{piernas:-3}},{text:'Dejar ganar a tu sobrina',animo:8,carga:-3}]},
  {id:'e_reunion',clasico:1,title:'Reunión el lunes',desc:'Con el jefe, a las ocho. La carrera acaba el domingo, a trescientos kilómetros.',si:()=>sueldoDe(currentWorkPct(G.selectedRaces[G.currentRaceIdx]?.quarter||1))>0,
   choices:[{text:'Volver de noche',carga:6},{text:'Pedir el día',cost:50}]},
  {id:'e_tejado',title:'Una colecta',desc:'Para el tejado del refugio.',
   choices:[{text:'Poner dinero',cost:50,seg:200},{text:'Subir las tejas a la espalda',carga:8,prox:{subida:3}}]},

  // ── La gente y la vida ──
  {id:'e_comida',title:'Comida familiar',desc:'Tres platos y dos postres. Tu tía pregunta cuándo vas a dejar esto.',
   choices:[{text:'Repetir y reírte',animo:10,carga:-3},{text:'Explicarle lo de los hidratos',animo:-4,prox:{energia:4}},{text:'Irte a entrenar antes del café: te han visto mirar la hora',animo:-8,prox:{resistencia:2}}]},
  {id:'e_sin_club',clasico:1,title:'Ningún club te convence',desc:'En uno te cronometran hasta el saludo. En otro no habla nadie. En el tercero solo hablan.',si:()=>!G.club||G.club.id==='none',
   choices:[{text:'Seguir a tu aire',animo:-8,prox:{resistencia:2}},{text:'Volver el jueves al que menos te disgustó',animo:-3,carga:3,azar:{p:1/2,cuando:'acaba en una buena tarde',si:{animo:12,txt:'Hoy no han sacado el cronómetro. Os han dado las diez.'},no:{txt:'Han vuelto a hablar. Solo a hablar.'}}}]},
  {id:'e_jueves',clasico:1,title:'El jueves que sí',desc:'Has ido por no quedarte en casa. Al bajar, alguien te guarda sitio en la mesa.',si:()=>(!G.club||G.club.id==='none')&&haceQueSalio('entre','e_sin_club')<=MEMORIA_EVENTOS,
   choices:[{text:'Quedarte',animo:12,cost:12},{text:'Otro día',animo:4,carga:-3}]},
  {id:'e_marca',title:'Te escribe una marca',desc:'Te mandan unas mallas si las sacas en tres fotos.',
   choices:[{text:'Hacerte las fotos',animo:-4,seg:150,gana:40},{text:'Decir que no',animo:3}]},
  {id:'e_silencio',clasico:1,title:'La marca no contesta',desc:'Dijeron «esta semana te decimos algo». Fue hace tres.',si:()=>['zapatillas','ropa','nutricion','tecnologia'].some(k=>!G.sponsors[k]),
   choices:[{text:'Insistir',animo:-3,azar:{p:1/3,cuando:'era que sí',si:{gana:120,txt:'Se habían equivocado de dirección. Te pagan lo prometido.'},no:{txt:'«Esta semana te decimos algo.»'}}},{text:'Darlo por perdido',animo:-6,prox:{mental:2}}]},
  {id:'e_mantel',title:'Comida con el patrocinador',desc:'Mantel, tres tenedores y una presentación de cuarenta páginas.',si:()=>Object.values(G.sponsors||{}).some(Boolean),
   choices:[{text:'Ir',animo:-3,gana:60},{text:'Proponerles una salida al monte: vienen dos, y uno en mocasines',animo:6,carga:3}]},
  {id:'e_sabados',title:'Han dejado de preguntarte',desc:'Tus amigos quedan los sábados, y ya no te avisan.',
   choices:[{text:'Llamar tú: volvéis tarde',animo:10},{text:'Entrenar',animo:-8,prox:{subida:2}}]},
  {id:'e_susto',clasico:1,title:'Un susto en casa',desc:'Dos noches de hospital. Todo bien.',
   choices:[{text:'Quedarte',animo:4,carga:-12,bloque:0.85},{text:'Ir y venir',animo:-6,prox:{energia:-5}}]},
  {id:'e_nevera',title:'Tu sitio en la nevera',desc:'Alguien ha pegado tu dorsal con un imán. No sabías que lo guardaban.',
   choices:[{text:'No decir nada',animo:8},{text:'Darle el siguiente en mano',animo:5,prox:{mental:2}}]},
  {id:'e_nochebuena',title:'Nochebuena',desc:'Sales a correr con las calles vacías, y en todas las ventanas hay luz.',meses:[12],
   choices:[{text:'Alargarlo',animo:6,carga:4,prox:{resistencia:2}},{text:'Volver a pelar gambas',animo:9,prox:{piernas:-2}}]},
  {id:'e_bar_mal',title:'En el bar lo saben todo',desc:'Hoy han decidido que tu última carrera fue un desastre.',si:()=>ultimaCarrera()==='mal',
   choices:[{text:'Entrar y aguantarlo',animo:-3,prox:{mental:2}},{text:'Tomar el café en casa',animo:-5,carga:-4}]},
  {id:'e_bar_bien',title:'Hoy no te dejan pagar',desc:'Los mismos del bar. Dicen que siempre lo supieron.',si:()=>ultimaCarrera()==='podio',
   choices:[{text:'Quedarte un rato',animo:9},{text:'Dar las gracias e irte a dormir',animo:5,carga:-4}]},
  {id:'e_lo_deja',title:'Alguien lo deja',desc:'Empezó contigo. Ha vendido las zapatillas.',si:()=>G.year>=2,
   choices:[{text:'Pedirle que venga a verte correr',animo:6},{text:'Comprarle otro par que guardaba: son de tu número',cost:30,animo:-3,prox:{bajada:2}}]},

  // ── Con el ánimo bajo: todas dejan una puerta abierta ──
  {id:'e_techo',bajon:1,title:'Ha sonado',desc:'El despertador. Llevas diez minutos mirando el techo.',
   choices:[{text:'Cinco minutos y a la calle',animo:7,carga:3},{text:'Hoy no',animo:-2,carga:-6}]},
  {id:'e_los_demas',bajon:1,title:'Lo de los demás',desc:'Todos entrenan más, en sitios más bonitos y con mejor luz.',
   choices:[{text:'Borrar la aplicación un mes',animo:8,seg:-60},{text:'Copiarles el entreno',animo:-4,carga:8,prox:{velocidad:3}}]},
  {id:'e_bocadillo',clasico:1,bajon:1,title:'Sin reloj',desc:'Un amigo te propone subir a comer un bocadillo. Arriba, sin prisa.',
   choices:[{text:'Ir',animo:14,bloque:0.95},{text:'Mejor las series',animo:-3,bloque:1.05}]},
  {id:'e_libreta',bajon:1,title:'Aquella libreta',desc:'Aparece en un cajón. Tu primer entreno: «He corrido 4 km. Casi me muero. Mañana más».',
   choices:[{text:'Leerla entera',animo:10,carga:-3},{text:'Apuntar lo de hoy debajo',animo:6,prox:{mental:2}}]},
  {id:'e_estas_bien',bajon:1,title:'«¿Estás bien?»',desc:'Te lo pregunta quien menos te esperabas.',
   choices:[{text:'Decir la verdad',animo:12,carga:-5},{text:'«Sí, sí», y seguir con el plan',animo:-3,prox:{resistencia:1}}]},
  {id:'e_semana',clasico:1,bajon:1,title:'Una semana de nada',desc:'Tu cabeza la pide. Tu plan, no.',
   choices:[{text:'Cogerla entera',animo:16,carga:-15,bloque:0.85},{text:'Media',animo:7,carga:-6,bloque:0.95}]},
];
// v137 · El ánimo: cómo estás estas semanas (Mental es cómo eres). De 0 a 100, con 60 de normal, y nunca se enseña la cifra:
// cada frase empieza donde cambia algo de verdad (animoMental, animoEntreno). Lo mueven los resultados y lo que te pasa.
const ANIMO={normal:60,bajo:52,vuelve:0.3,sube:0.4,
  resultado:{gana:8,podio:5,bien:1,igual:-5,mal:-15,vacio:-5,abandono:-14,cargado:-6},
  frases:[[85,'Te levantas antes que el despertador','mas'],[70,'Con ganas','mas'],[48,'Como siempre',''],[32,'Te cuesta salir de casa','ojo'],[0,'Hoy no te apetece nada','menos']]};
// Si pasa algo entre dos carreras: en Exprés, la mitad de las veces que en Clásico
const ENTRE_PROB={clasico:0.65,expres:0.33};

// ── EXPRESS: Eventos con contador (7 s) ──────────────────────────
const EXPRESS_TIMED_EVENTS=[
  {id:'xp_descent',timed:true,defaultChoice:0,
   title:'Bajada técnica dudosa',
   desc:'Entras demasiado fuerte en una bajada rota.',
   choices:[
     {text:'Asegurar la trazada (+45 s, +3 piernas)',id:'safe_descent'},
     {text:'Mantener el ritmo (ganas 30 s; si vas sin fuerzas, −8 piernas y −5 energía)',id:'push_descent'},
   ]},
  {id:'xp_rival',timed:true,defaultChoice:1,
   title:'Un rival acelera delante de ti',
   desc:'Llevabas 3 km a su espalda. Ahora se va.',
   choices:[
     {text:'Seguirle (ganas 25 s; si vas justo, −10 energía y −8 piernas)',id:'follow_rival'},
     {text:'Mantener tu plan (+2 Mental)',id:'hold_rival'},
   ]},
  {id:'xp_cramp',timed:true,defaultChoice:0,
   title:'Aviso de calambre',
   desc:'Un amago en el cuádriceps izquierdo.',
   choices:[
     {text:'Bajar un punto (+1 min, +4 piernas)',id:'ease_cramp'},
     {text:'Forzar (casi la mitad de las veces ganas 20 s; si no, −14 piernas)',id:'push_cramp'},
   ]},
  {id:'xp_final',timed:true,defaultChoice:1,
   title:'Último tramo',
   desc:'Ves la meta. Vas al límite.',
   choices:[
     {text:'Rematar (ganas 55 s, −15 energía)',id:'sprint_finish'},
     {text:'Asegurar (+4 energía)',id:'safe_finish'},
   ]},
  {id:'xp_storm_timed',timed:true,defaultChoice:0,
   title:'El cielo se viene abajo',
   desc:'Primero el viento, luego el granizo. Aún puede ir a peor.',
   choices:[
     {text:'Guardar control (la tormenta te gasta menos agua)',id:'shelter_storm'},
     {text:'Apretar ya (ganas 40 s, −15 hidratación y más sed hasta la meta)',id:'push_storm'},
   ]},
  {id:'xp_fork',timed:true,defaultChoice:0,
   title:'Bifurcación mal señalizada',
   desc:'Dos caminos y la marca en el suelo.',
   choices:[
     {text:'Mirar el mapa (+35 s, seguro)',id:'fork_map'},
     {text:'Tirar por la que parece (4 de cada 10 veces no es: +1 min 30 s y −6 energía)',id:'fork_go'},
   ]},
  // ── 6 nuevos timed ──────────────────────────────────────────────
  {id:'xp_rival_wheel',timed:true,defaultChoice:1,
   title:'Rival pegado a tu rueda',
   desc:'Llevas 2 km tirando de él. Le oyes respirar.',
   choices:[
     {text:'Acelerar para soltarle (ganas 20 s, −10 energía)',id:'shake_rival'},
     {text:'Mantener el ritmo (+2 Mental)',id:'keep_pace'},
   ]},
  {id:'xp_climb_attack',timed:true,defaultChoice:1,
   title:'Ataque en subida corta',
   desc:'Un rival pega un tirón justo antes del collado.',
   choices:[
     {text:'Responder (ganas 15 s, −8 energía)',id:'respond_climb'},
     {text:'Dejarle ir (sin coste)',id:'let_go_climb'},
   ]},
  {id:'xp_last_descent',timed:true,defaultChoice:1,
   title:'Último descenso',
   desc:'Polvo, barro y la megafonía de la meta al fondo.',
   choices:[
     {text:'Velocidad máxima (ganas 45 s; con menos de 40 de piernas, te caes: −12 piernas)',id:'full_descent'},
     {text:'Seguro (+20 s)',id:'safe_last_descent'},
   ]},
  {id:'xp_slippery',timed:true,defaultChoice:0,
   title:'Paso resbaladizo',
   desc:'Barro fresco en plena bajada. El pie izquierdo no encuentra dónde agarrarse.',
   choices:[
     {text:'Frenar y buscar trazada (+10 s)',id:'careful_slip'},
     {text:'Aguantar y seguir (con menos de 40 de piernas, −8 piernas y +8 s)',id:'push_slip'},
   ]},
  {id:'xp_heat_cold',timed:true,defaultChoice:0,
   title:'Golpe brusco de temperatura',
   desc:'Al cambiar de ladera ha cambiado el aire. Se te pone la piel de gallina.',
   choices:[
     {text:'Aflojar y beber (+20 s, +8 hidratación)',id:'adjust_temp'},
     {text:'Ignorarlo (−6 energía)',id:'ignore_temp'},
   ]},
  {id:'xp_double_cramp',timed:true,defaultChoice:0,
   title:'Calambre doble',
   desc:'Los dos cuádriceps avisan a la vez. Llevas mucha carga.',
   choices:[
     {text:'Estirar (+25 s, +6 piernas)',id:'stretch_double'},
     {text:'Forzar (si llevas mucha carga: −20 piernas y riesgo de tendinitis)',id:'push_double'},
   ]},
];

// ── EXPRESS NARRATIVE EVENTS (sin timer) ─────────────────────────
const EXPRESS_NARRATIVE_EVENTS=[
  {id:'xn_public_final',
   title:'El público te empuja',
   desc:'Hay animadores justo en el último kilómetro. Te llaman por el dorsal.',
   choices:[
     {text:'Apretar para la galería (+10 Mental, −5 energía)',id:'show_public'},
     {text:'Guardar la compostura (sin coste)',id:'ignore_public'},
   ]},
  {id:'xn_rival_position',
   title:'Tienes a uno a tiro',
   desc:'Un voluntario te canta la diferencia: el de delante va a menos de un minuto.',
   choices:[
     {text:'Ir a por él (−10 energía; la mitad de las veces ganas 40 s)',id:'chase_rival'},
     {text:'Mantener tu ritmo (sin coste)',id:'hold_position'},
   ]},
  {id:'xn_heat_wave',
   title:'Calor inesperado',
   desc:'El sol ha pegado fuerte desde el último collado. El bidón está caliente.',
   choices:[
     {text:'Parar a la sombra y beber (+20 s, +10 hidratación)',id:'drink_more'},
     {text:'Seguir al mismo ritmo (−8 hidratación)',id:'keep_heat'},
   ]},
  {id:'xn_breathing',
   title:'Falta el aire',
   desc:'Desde hace 500 m respiras y no llega.',
   choices:[
     {text:'Parar 20 s a regularte (+20 s, +3 Resistencia hasta la meta)',id:'pause_breath'},
     {text:'Forzar (−5 Resistencia hasta la meta)',id:'push_breath'},
   ]},
  {id:'xn_terrain_bump',
   title:'Una raíz en la bajada',
   desc:'No la has visto. Pierdes el paso, y el tobillo lo nota.',
   choices:[
     {text:'Parar a mirártelo (+10 s)',id:'check_bump'},
     {text:'Seguir sin parar (−5 piernas)',id:'ignore_bump'},
   ]},
  {id:'xn_fog',
   title:'Niebla sobre la cresta',
   desc:'En el collado no se ve la siguiente baliza. El GPS tarda en situarse.',
   choices:[
     {text:'GPS y cautela (+30 s)',id:'gps_fog'},
     {text:'Tirar por intuición (casi la mitad de las veces te desvías: +40 s y −5 energía)',id:'gut_fog'},
   ]},
  {id:'xn_goat',
   title:'Cabra en el sendero',
   desc:'Una cabra con sus crías ocupa el paso y no se mueve.',
   choices:[
     {text:'Rodear por la ladera (+10 s)',id:'go_around'},
     {text:'Espantarla despacio (+5 s; si se asusta, +15 s y −3 Mental)',id:'shoo_goat'},
   ]},
  {id:'xn_dog',
   title:'Te sigue un perro',
   desc:'Un mastín deja el rebaño y se pone a tu lado. Lleva 200 m.',
   choices:[
     {text:'Disfrutarlo (+20 s, +6 Mental, +150 seguidores)',id:'enjoy_dog'},
     {text:'Ahuyentarlo (sin coste)',id:'shoo_dog'},
   ]},
  {id:'xn_sign_down',
   title:'Señal torcida por el viento',
   desc:'La flecha apunta al barranco. Dos corredores vienen detrás de ti.',
   choices:[
     {text:'Corregir la señal y continuar (+20 s, +3 Mental)',id:'fix_sign'},
     {text:'Seguir tu instinto (1 de cada 3 veces te equivocas: +30 s)',id:'ignore_sign'},
   ]},
  {id:'xn_retired_rival',
   title:'Uno que lo deja',
   desc:'Hay un corredor sentado al borde del sendero, con el dorsal en la mano. Venía del pelotón de atrás del todo, doblado.',
   choices:[
     {text:'Parar a ver si está bien (+30 s, +4 Mental, +200 seguidores)',id:'help_retired'},
     {text:'Darle ánimos sin parar (sin coste)',id:'pass_retired'},
   ]},
  {id:'xn_endless_climb',
   title:'La subida que no acaba',
   desc:'El mapa decía 200 m de desnivel. Llevas 300 y el pico no aparece.',
   choices:[
     {text:'Ritmo cómodo hasta arriba (sin coste)',id:'manage_climb'},
     {text:'Empujar (ganas 30 s, −18 energía)',id:'push_climb'},
   ]},
  {id:'xn_runner_fallen',
   title:'Corredor caído delante',
   desc:'El de delante ha tropezado y está en el suelo. Se incorpora, pero con dificultad.',
   choices:[
     {text:'Ayudarle a levantarse (+30 s, +4 Mental)',id:'help_fallen'},
     {text:'Preguntar si puede seguir y continuar (+5 s)',id:'check_fallen'},
   ]},
];

const SPEC_STATS={
  fondista:{resistencia:62,velocidad:48,subida:45,bajada:40,nutricion:52,mental:50},
  montanero:{resistencia:55,velocidad:40,subida:65,bajada:52,nutricion:45,mental:50},
  tecnico:{resistencia:45,velocidad:45,subida:50,bajada:72,nutricion:45,mental:50},
  todoterreno:{resistencia:52,velocidad:50,subida:52,bajada:52,nutricion:48,mental:52},
};

// Ajuste de stats según edad inicial
// Joven (18): velocidad y bajada altas, poca base aeróbica, sin experiencia
// 25: referencia neutra (= SPEC_STATS base)
// Veterano (35): resistencia/mental/nutricion altos, velocidad y subida mermadas
function applyAgeToStats(stats,age){
  const s={...stats};
  if(age<=18){
    s.velocidad   =Math.min(100,s.velocidad+6);
    s.bajada      =Math.min(100,s.bajada+4);   // sin miedo al descenso
    s.resistencia =Math.max(10, s.resistencia-10); // base aeróbica inmadura
    s.nutricion   =Math.max(10, s.nutricion-12);   // no sabe gestionar el esfuerzo
    s.mental      =Math.max(10, s.mental-8);        // inexperiencia
  } else if(age<=22){
    s.velocidad   =Math.min(100,s.velocidad+4);
    s.bajada      =Math.min(100,s.bajada+2);
    s.resistencia =Math.max(10, s.resistencia-6);
    s.nutricion   =Math.max(10, s.nutricion-7);
    s.mental      =Math.max(10, s.mental-4);
  } else if(age<=25){
    // Referencia neutra — SPEC_STATS sin tocar
  } else if(age<=28){
    s.resistencia =Math.min(100,s.resistencia+4); // pico de forma física
    s.mental      =Math.min(100,s.mental+3);
    s.nutricion   =Math.min(100,s.nutricion+3);
    s.velocidad   =Math.min(100,s.velocidad+1);
  } else if(age<=30){
    s.resistencia =Math.min(100,s.resistencia+5);
    s.mental      =Math.min(100,s.mental+6);       // experiencia de carrera
    s.nutricion   =Math.min(100,s.nutricion+5);
    s.velocidad   =Math.max(10, s.velocidad-2);
    s.subida      =Math.max(10, s.subida-1);
  } else { // 35
    s.resistencia =Math.min(100,s.resistencia+7);
    s.mental      =Math.min(100,s.mental+10);      // veterano curtido
    s.nutricion   =Math.min(100,s.nutricion+8);
    s.velocidad   =Math.max(10, s.velocidad-5);
    s.subida      =Math.max(10, s.subida-4);
    s.bajada      =Math.max(10, s.bajada-2);
  }
  return s;
}

// ══════════════════════════════════════
//  CONSTANTES COMPARTIDAS (C4+C5)
// ══════════════════════════════════════
const TRIMESTRES=['','1.er trimestre','2.º trimestre','3.er trimestre','4.º trimestre'];   // RC-152 (v127): sin abreviar, y en un solo sitio
const QUARTERS=[
  {n:1,label:TRIMESTRES[1],months:'Ene · Feb · Mar'},{n:2,label:TRIMESTRES[2],months:'Abr · May · Jun'},
  {n:3,label:TRIMESTRES[3],months:'Jul · Ago · Sep'},{n:4,label:TRIMESTRES[4],months:'Oct · Nov · Dic'},
];
const TIER_LABEL_RACE={local:'Local',regional:'Regional',nacional:'Nacional',elite:'Élite'};
const TIER_LABEL_SPONSOR={1:'Local',2:'Regional',3:'Nacional',4:'Élite'};
const SPEC_LABEL={fondista:'Fondista',montanero:'Montañer{o|a}',tecnico:'Técnic{o|a}',todoterreno:'Todoterreno'};   // se pinta con specDe()

// T54 (v93): había SEIS tablas de etiquetas de modo repartidas por el código y
// ninguna coincidía con otra — render-core (8 con emoji), render-clasico (solo
// emoji), render-clasico otra vez (tres tablas paralelas de fondo/color/texto,
// 5 modos), render-temporada dos veces (5, texto plano) y save.js (8 con
// emoji). Añadir un modo obligaba a acordarse de seis sitios; añadir el modo
// Canicross se olvidó en cuatro de ellos. Fuente única, con las tres formas que
// el código pedía: emoji suelto, texto plano y emoji+texto.
//   bg/fg son los colores de la insignia del encabezado de Clásico. Los tres
// modos que no la tenían (coach, club, canicross) pintaban `background:undefined`
// si alguna vez llegaban ahí; ahora tienen paleta propia.
// v98 · Condición del día de Clásico/Exprés (initRace). Estaba escrita dentro de initRace;
// sale aquí para que el modo dev pueda ofrecerla y armarla. Mismo orden y pesos: el sorteo
// recorre la lista acumulando `w`, así que reordenarla cambiaría qué sale.
const DAY_CONDITIONS=[
  {id:'normal',        w:0.40, icon:'', label:'',             energyMod:0,  legsMod:0, hydMod:0},
  {id:'buena_noche',   w:0.12,  label:'Has dormido toda la noche.',   energyMod:5,  legsMod:0,  hydMod:0},
  {id:'mala_noche',    w:0.12,  label:'Has dormido a ratos. Las piernas no están finas.', energyMod:0, legsMod:-5, hydMod:0},
  {id:'estomago',      w:0.10,  label:'El estómago no está fino esta mañana.',energyMod:0, legsMod:0,  hydMod:-8},
  {id:'piernas_mal',   w:0.10,  label:'Las piernas llevan días sin recuperar del todo.', energyMod:0, legsMod:-8, hydMod:0},
  {id:'dia_especial',  w:0.08,  label:'Te levantas antes que el despertador, y con ganas.',energyMod:7, legsMod:5,  hydMod:0},
  {id:'calor_extra',   w:0.08,  label:'Más calor de lo previsto. Bebe antes de salir.',energyMod:-3,legsMod:0, hydMod:-5},
  {id:'frio_extra',    w:0,     label:'Más frío de lo previsto. Tardarás en entrar en calor.',energyMod:-3,legsMod:-4, hydMod:0},   // sale en lugar del calor cuando toca frío (RC-71)
];

// La ficha de sistema (§ 28 del diseño de Ultratrail): «el jugador tiene que poder jugar sin
// entender el sistema, y entenderlo tiene que hacerle mejor». Una tarjeta que sale UNA vez, la
// primera vez que el sistema entra en juego: tres frases y «Entendido». Todas juntas, en el
// Glosario del menú. Hecha una vez para todos los modos: hoy la usan Ultratrail y el Backyard.

const FICHAS_SISTEMA={
  cl_carga:{modo:'Clásico',titulo:'La carga',frases:['Cada entreno y cada carrera cargan el cuerpo, y la barra dice cuánto llevas.','Pasada la primera raya puedes lesionarte; pasada la segunda, el doble.','Baja con los bloques suaves, con lo que hagas entre carreras y en invierno.']},
  cl_ritmo:{modo:'Clásico',titulo:'El ritmo',frases:['En cada tramo eliges uno: cuanto más rápido, más energía, agua y piernas gastas.','En reserva vas más lento, y la cifra sale en rojo antes de que elijas.','Dos o tres tramos fuertes seguidos se pagan: el siguiente cuesta más.']},
  cl_marcas:{modo:'Clásico',titulo:'Los patrocinadores',frases:['Pagan una vez al año, al cerrarlo.','Cada uno pide un objetivo; si no lo cumples, te descuenta una parte de lo que paga.','Con más seguidores pagan más, y llaman marcas mejores.']},
  cl_animo:{modo:'Clásico',titulo:'El ánimo',frases:['Es cómo estás estas semanas. Lo mueven los resultados, la carga y lo que te pasa entre carreras.','Con ganas, la cabeza aguanta más en carrera y el entreno rinde algo más; sin ellas, al revés.','Vuelve solo a lo de siempre, poco a poco. Y cuando está bajo, siempre hay quien te echa un cable.']},
  xp_preparar:{modo:'Exprés',titulo:'Tres temporadas',frases:['Tres años, cinco carreras en cada uno, sin trabajo y sin pagar inscripciones.','Antes de cada carrera eliges una sola cosa: entrenar, descansar o aprenderte el recorrido.','En carrera, algunas decisiones llevan reloj. Si se acaba, sale la opción marcada.']},
  cn_gestos:{modo:'Canicross',titulo:'Leer al perro',frases:['No hay una barra que diga cómo está: se ve en lo que hace.','Si tu ritmo es el que te está pidiendo, vais a una y la línea va suave; si no, da tirones.','El cuaderno apunta cada gesto y cómo salió. Las conclusiones las sacas tú.']},
  cn_horas:{modo:'Canicross',titulo:'Las horas del mes',frases:['Cada mes repartes las horas: para ti, para el perro, para los dos o para descansar juntos.','Las horas juntos hacen el vínculo; sin él, no podéis competir.','Las órdenes también se aprenden aquí, de una en una.']},
  co_confianza:{modo:'Entrenador',titulo:'La confianza',frases:['Con ella decide cada año si sigue contigo.','Sube con lo que le dices, con estar en sus carreras y con los resultados; baja si aprietas cuando no toca.','Por debajo de 40 al cerrar el año no renueva; si el desgaste es de cabeza, por debajo de 50.']},
  co_forma:{modo:'Entrenador',titulo:'Tu forma de entrenar',frases:['Lo que haces cada año te pone un nombre: hay quien protege, quien busca el podio, quien habla y quien aprieta.','Cada forma ayuda con unos atletas y choca con otros.','Cuentan las dos últimas temporadas, así que puede cambiar.']},
  cm_anio:{modo:'Club',titulo:'El año del club',frases:['Primero el plan y quién corre cada carrera. A mitad de año puedes cambiar lo que queda, y antes de las grandes decides cómo salen.','Sueldos, equipo técnico e inscripciones se pagan juntos, al cerrar el año.','Con cinco temporadas seguidas en números rojos, el club se disuelve.']},
  cm_cohesion:{modo:'Club',titulo:'La cohesión',frases:['Mueve a todo el equipo: un 10 % menos en carrera con 0, un 10 % más con 100.','La suben las victorias, quien lleva el brazalete y parte del plan; cuanto más alta, más cuesta.','La bajan los abandonos y lo que decides: dejar a alguien sin correr, pagar a unos el doble que a otros o fichar a varios de golpe.']},
  cm_caracter:{modo:'Club',titulo:'El carácter',frases:['Cada corredor tiene el suyo, y no cambia.','Decide cómo une al grupo si lleva el brazalete y cuánto cuida de los demás si es gregario.','También cuánto le duele quedarse un año sin correr.']},
  ut_fases:{modo:'Ultratrail',titulo:'El ciclo por fases',frases:['Cada objetivo abre un ciclo hacia él: base, específico y descarga.','Una decisión por fase: el plan y el volumen. Las semanas de en medio corren solas.','Sin objetivo, el tiempo pasa de cuatro en cuatro semanas.']},
  ut_preparaciones:{modo:'Ultratrail',titulo:'Las preparaciones',frases:['No se entrenan números: se entrena contra una forma concreta de romperse.','Son cinco, en semáforo contra lo que pide tu próximo objetivo; al tocarlas, el número.','Lo que te falta en carrera se paga en tiempo, energía, piernas y cabeza. La térmica, solo los días de calor.']},
  ut_carga:{modo:'Ultratrail',titulo:'La carga',frases:['Cada semana de entreno suma carga, y baja sola si no la alimentas.','Por encima de 70 el cuerpo deja de absorber lo que entrenas; al tope, te lesionas.','La descarga sirve para eso: llegar con piernas a la salida.']},
  ut_recuperacion:{modo:'Ultratrail',titulo:'Recuperar',frases:['Después de cada carrera el cuerpo pide semanas, más con los años y las secuelas.','No es un bloqueo: reposo total, entrenamiento cruzado o volver ya.','Volver antes está permitido. Si sale mal, son tres semanas más y una secuela que no se va nunca.']},
  ut_sorteo:{modo:'Ultratrail',titulo:'El sorteo de la grande',frases:['Cada piedra es tu nombre una vez más en la lotería: nunca es seguro.','Si entras se gastan todas; si no, quedan para el año que viene, activas dos años.','Hay otras puertas: la lista de espera, un índice alto o haber ido de voluntario, si llevas cuatro años sin correrla.']},
  ut_reco:{modo:'Ultratrail',titulo:'Conocer el recorrido',frases:['Cada carrera se conoce por sectores: desconocido, visto, reconocido o corrido.','De noche te pierdes justo donde no habías estado.','Se sube yendo a verla, con salidas de reconocimiento o corriéndola de día.']},
  ut_material:{modo:'Ultratrail',titulo:'El material',frases:['La decisión buena es cuánto llevas: ligero es rápido, pero te expone.','La chaqueta es obligatoria en las de noche: sin ella no sales, y si no la llevas puede haber control.','Las zapatillas se gastan: a los 600 km, las piernas lo notan.']},
  ut_barreras:{modo:'Ultratrail',titulo:'Barreras y margen',frases:['Aquí no gana el que corre más: gana el que llega.','Cada parada suma al reloj, y el margen sobre la siguiente barrera baja mientras decides.','Quedarse en una barrera es el resultado más común del deporte, no un abandono.']},
  ut_final:{modo:'Ultratrail',titulo:'El final',frases:['Llega cuando ya no te dejan entrar: el índice no llega y el cuerpo pide meses.','No es un menú: es un acto, con una última carrera a elegir.','La pantalla final no dice si ganaste: dice si lo hiciste.']},
  by_regla:{modo:'Backyard',titulo:'El backyard',frases:['Una vuelta de 6,7 km cada hora en punto: si no estás en la línea al sonar el cencerro, fuera.','Correr rápido no da ventaja: da minutos de descanso, y las piernas se gastan antes.','Gana el último en pie; los demás constan como que no terminaron.']},
  by_corral:{modo:'Backyard',titulo:'El corral',frases:['La cuenta atrás es lo que te queda hasta el cencerro.','Cada acción la gasta: comer, curarte, dormir, o sentarte, que puede ser no levantarse. Con el ánimo bajo se corre más despacio.','Si fijas una rutina, las vueltas se encadenan solas hasta que algo la rompe.']},
  pr_gestos:{modo:'La protectora',titulo:'Leer a un perro',frases:['Nadie sabe qué le pasa: solo ves lo que hace, igual que en carrera.','Si tu cuaderno conoce el gesto, te lo recuerda; y cada perro que se va te dice qué tenía.','Su línea empieza tensa y se va soltando. Si no cambia, igual no era eso.']},
  pr_horas:{modo:'La protectora',titulo:'Las horas y las plazas',frases:['Cada perro lleva un programa al mes, y las horas no dan para todos.','Hacer sitio a uno más es darle un programa peor a otro.','Con dinero se amplía; con buen nombre llegan voluntarios.']},
};
const MODE_LABELS={
  facil:    {label:'Fácil'},
  medio:    {label:'Medio'},
  dificil:  {label:'Difícil'},
  hardcore: {label:'Hardcore'},
  expres:   {label:'Exprés'},
  coach:    {label:'Entrenador'},
  club:     {label:'Club'},
  canicross:{label:'Canicross'},
  backyard: {label:'Backyard'},
  ultra:    {label:'Ultra'},
  ultratrail:{label:'Ultratrail'},
};
const modeInfo     =m=>MODE_LABELS[m]||MODE_LABELS.medio;

const modeLabelOf  =m=>modeInfo(m).label;
const modeLabelFull=modeLabelOf;

// T54 (v93): la fase del arco narrativo también estaba escrita dos veces, y
// divergía: render-clasico decía «Overlap» y save.js «Solapamiento» para la
// misma fase. Se queda la castellana, que es la del resto del juego.
const PHASE_LABEL={
  runner: 'Corredor',
  overlap:'Solapamiento',
  coach:  'Entrenador',
  club:   'Club',
};

// T51 (v93): el terreno neutro estaba escrito solo dentro de getTerrainCondition()
// como valor de salida, así que freshState() no podía declararlo y cada lectura
// de G.terrainCondition se protegía a su manera (sin nada, con `||{...}` y con
// `?.`). Ahora es un dato, freshState() arranca con él y los accesos son directos.
const TERRAIN_BUENO={id:'bueno',label:'Terreno en buen estado',descentMult:1.0,climbMult:1.0};
const SUELOS={
  nieve:{id:'nieve',label:'Nieve',descentMult:1.3,climbMult:1.2},
  barro:{id:'barro',label:'Barro',descentMult:1.2,climbMult:1.1},
  seco: {id:'seco',label:'Polvo seco',descentMult:1.15,climbMult:1.0},
  bueno:TERRAIN_BUENO,
};

// ══════════════════════════════════════
//  CONSTANTES DE BALANCE (E2)
// ══════════════════════════════════════
// Costes base por ritmo: {timeMult, energy, hydration, legs}
// T17 (v88): la rejilla de ritmos de renderSegment tenía estos mismos valores
// copiados a mano en un array inline. Se le añaden label/desc para que la
// interfaz se construya desde aquí y no puedan volver a divergir (causa de T16).
const PACE_COSTS={
  conservar:{tm:1.18, ec:4,  hc:3,  lc:2,  label:'Conservar',  desc:'Ahorra fuerzas'},
  steady:   {tm:1.0,  ec:9,  hc:6,  lc:5,  label:'Ritmo fijo', desc:'Equilibrado'},
  push:     {tm:0.9,  ec:17, hc:11, lc:10, label:'Apretar',    desc:'Rápido pero cuesta'},
  allout:   {tm:0.8,  ec:27, hc:17, lc:16, label:'A tope',     desc:'Máximo esfuerzo'},
};
// T33 (v88): la estrategia de salida vivía duplicada en race.js con dos juegos de
// nombres — earlyMult/lateMult en la tarjeta y earlyTm/lateTm en calcPaceCosts.
// Los valores coincidían y nada habría avisado cuando dejaran de hacerlo.
const RACE_STRATEGIES=[
  {id:'conservador',label:'Conservador',
   desc:'Sales con calma. Guardas fuerzas para el final.',
   detail:'Primer tercio, un 8 % más lento; el último, un 8 % más rápido. Toda la carrera gastas un 15 % menos de energía y piernas.',
   earlyMult:1.08, lateMult:0.92, fatigueMod:-0.15},
  {id:'equilibrado',label:'Equilibrado',
   desc:'El mismo ritmo de principio a fin.',
   detail:'Ni ganas ni pierdes nada por la salida.',
   earlyMult:1.0, lateMult:1.0, fatigueMod:0},
  {id:'atope',label:'A tope',
   desc:'M\u00e1xima velocidad desde la salida. El cuerpo paga despu\u00e9s.',
   detail:'Primer tercio, un 10 % más rápido; el último, un 12 % más lento. Toda la carrera gastas un 30 % más de energía y piernas.',
   earlyMult:0.90, lateMult:1.12, fatigueMod:0.30},
];
const RACE_STRATEGY_BY_ID=Object.fromEntries(RACE_STRATEGIES.map(s=>[s.id,s]));
// Penalización por reservas bajas
const LOW_STAT_PENALTIES={energy:{threshold:30,timeMult:1.15},hydration:{threshold:20,timeMult:1.20},legs:{threshold:25,timeMult:1.18}};
// Multiplicadores clima → hidratación
const WEATHER_HYD_MULT={soleado:1.3};
// RC-71 (v126): «Condiciones extremas» no decía de qué, y con nieve mandaba beber. sed y gasto (de energía) multiplican lo tuyo.
const CLIMA_EXTREMO={
  calor:   {label:'Calor extremo', sed:1.8,gasto:1,   aviso:'<b>Calor extremo.</b> Manda el agua: bebe antes de tener sed.'},
  nevada:  {label:'Nevada',        sed:1.4,gasto:1.3, aviso:'<b>Nieva.</b> El frío gasta un 30 % más de energía, y el aire seco da sed.'},
  temporal:{label:'Temporal',      sed:1.4,gasto:1.3, aviso:'<b>Lluvia y viento.</b> Gastas un 30 % más de energía, y algo más de agua.'},
};
const STORM_HYD_MULT={protected:1.3,exposed:2.0};
// Stat scaling por tipo de terreno
const STAT_SCALE_PER_KM=0.003;
// Correr en tu terreno (RC-81, v120): se aplica tramo a tramo, no en la meta, y solo en las carreras de esa especialidad
const SPEC_TIME_MULT=0.92;
const SPEC_TIME_MULT_RIVAL=0.97;
// Harrigorri por debajo de esto (4h20, en segundos) y tienes plaza el año que viene
const HARRIGORRI_CORTE=4*3600+20*60;
const RESISTANCE_SCALE_PER_KM=0.004;
// RC-12 (v125): el barro, la nieve y el polvo frenan a todos; la altitud, a los rivales la mitad que a ti sin entrenarla
const ALTITUD_RIVALES=0.05;
// Puntos de ranking por posición de carrera
// T130 (v91): tenía una 11ª entrada (un 4) que getRankPts no podía leer nunca
// — corta en pos<=10, o sea índice máximo 9. Fuera; el >10 son 2, como decía.
const RANKING_PTS=[38,27,18,18,18,10,10,10,10,6]; // idx 0=1º, 1=2º... >10=nada
function getRankPts(pos){return RANKING_PTS[pos-1]||0;}
// RC-06 (v125): solo subía, y acabando siempre último eras n.º 1 del mundo en cinco años. Ahora hay que defenderlo:
//   tramos: hasta qué puesto subes, hasta cuál te quedas y cuántos pierdes por detrás. Cuanto más arriba, más cuesta
//   suelo: a dónde puedes llegar con carreras de cada nivel (las nacionales piden estar entre los 30; las de élite, entre los 20)
//   entrada: de dónde se parte en la primera carrera (en Exprés solo hay tres temporadas)
const RANKING={entrada:500,entradaExpres:350,entradaEsp:450,especialidad:1.3,suelo:{local:100,regional:25,nacional:8,elite:1},
  tramos:[{desde:10,entre:10,sube:3,aguanta:5,baja:4,azar:2},{desde:50,entre:3,sube:5,aguanta:10,baja:8,azar:2},{desde:999,entre:1,sube:10,aguanta:10,baja:10,azar:4}]};
function rankingTras(r,tier,pos,entrada,peso){
  const de=r===999?entrada:r,T=RANKING.tramos.find(t=>de<=t.desde),suelo=RANKING.suelo[tier]||1;
  if(pos<=T.sube)return Math.max(Math.min(de,suelo),de-Math.max(1,Math.round(getRankPts(pos)*peso/T.entre)));
  return Math.max(1,Math.min(899,de+(pos>T.aguanta?T.baja:0)+Math.floor(Math.random()*T.azar)));
}
// Tabla de reparto de premios por posición
const PRIZE_TABLE=[1.0,0.5,0.25,0.12,0.07,0.04,0.02,0.01]; // idx 0=1º... >8=0

// Pool amplio de rivales — se mezclan según nivel de carrera
// PUB-04 (v99): eran 18 atletas reales de élite (una de ellas fallecida) a los que el juego
// inventaba retiradas, hijos y piques en carrera. Ahora son ficticios, con el mismo país,
// especialidad y nivel. No usar nombres de personas reales en ningún pool.
const RIVALS_POOL=[
  {name:'Aitor Elizondo',   flag:'🇪🇸',country:'España',        spec:'montanero',  base:0.92, tier:3},
  {name:'Julien Marchetti',flag:'🇫🇷',country:'Francia',       spec:'fondista',   base:0.93, tier:3},
  {name:'Cody Harlan',    flag:'🇺🇸',country:'Estados Unidos', spec:'fondista',   base:0.94, tier:3},
  {name:'Megan Ostrander',flag:'🇺🇸',country:'Estados Unidos',spec:'fondista',  base:0.93, tier:3},
  {name:'Jordi Vilalta',      flag:'🇪🇸',country:'España',        spec:'montanero',  base:0.95, tier:3},
  {name:'Owen Hartley',       flag:'🇬🇧',country:'Reino Unido',   spec:'fondista',   base:0.96, tier:3},
  {name:'Loïc Berthod',     flag:'🇨🇭',country:'Suiza',         spec:'tecnico',    base:0.95, tier:3},
  {name:'Kiri Ashworth',      flag:'🇳🇿',country:'Nueva Zelanda', spec:'todoterreno',base:0.97, tier:2},
  {name:'Sylvain Rouquette',flag:'🇫🇷',country:'Francia',       spec:'fondista',   base:0.97, tier:2},
  {name:'Mireia Folch',      flag:'🇪🇸',country:'España',        spec:'montanero',  base:0.97, tier:2},
  {name:'Chiara Valsecchi', flag:'🇮🇹',country:'Italia',        spec:'tecnico',    base:0.98, tier:2},
  {name:'Tanner Whitfield',    flag:'🇺🇸',country:'Estados Unidos',spec:'tecnico',    base:0.99, tier:2},
  {name:'Bastien Lacroix',flag:'🇫🇷',country:'Francia',      spec:'fondista',   base:0.98, tier:2},
  {name:'Nadja Imhof',    flag:'🇨🇭',country:'Suiza',         spec:'todoterreno',base:0.99, tier:2},
  {name:'Kenta Morishima',  flag:'🇯🇵',country:'Japón',         spec:'fondista',   base:1.01, tier:1},
  {name:'Wout Declercq',flag:'🇧🇪',country:'Bélgica',       spec:'montanero',  base:1.02, tier:1},
  {name:'Hugo Ferrand', flag:'🇫🇷',country:'Francia',       spec:'fondista',   base:1.03, tier:1},
  {name:'Shannon Pryor',  flag:'🇺🇸',country:'Estados Unidos',spec:'fondista',   base:1.01, tier:1},
  // RC-03 (v125): solo había cuatro de este nivel, y las carreras abiertas eran de cinco corredores (el juego dice 15)
  {name:'Ismael Corrales', flag:'🇪🇸',country:'España',       spec:'fondista',   base:1.00, tier:1},
  {name:'Olalla Freijido', flag:'🇪🇸',country:'España',       spec:'montanero',  base:1.015,tier:1},
  {name:'Telmo Barrutia',  flag:'🇪🇸',country:'España',       spec:'tecnico',    base:1.03, tier:1},
  {name:'Rocío Villaescusa',flag:'🇪🇸',country:'España',      spec:'todoterreno',base:1.045,tier:1},
  {name:'Fermín Ostolaza', flag:'🇪🇸',country:'España',       spec:'fondista',   base:1.06, tier:1},
  {name:'Gaël Perrault',   flag:'🇫🇷',country:'Francia',      spec:'montanero',  base:1.00, tier:1},
  {name:'Sabrina Monticelli',flag:'🇮🇹',country:'Italia',     spec:'tecnico',    base:1.015,tier:1},
  {name:'Rhys Callow',     flag:'🇬🇧',country:'Reino Unido',  spec:'todoterreno',base:1.03, tier:1},
  {name:'Eneko Zaldua',    flag:'🇪🇸',country:'España',       spec:'fondista',   base:1.045,tier:1},
  {name:'Blanca Urrutia',  flag:'🇪🇸',country:'España',       spec:'montanero',  base:1.06, tier:1},
  {name:'Damián Cifuentes',flag:'🇪🇸',country:'España',       spec:'tecnico',    base:1.00, tier:1},
  {name:'Lena Aebischer',  flag:'🇨🇭',country:'Suiza',        spec:'todoterreno',base:1.015,tier:1},
];

// ══════════════════════════════════════
//  MODO ENTRENADOR — CONSTANTES
// ══════════════════════════════════════
// RC-74 (v115): a esta edad se corre la última temporada de Clásico.
const EDAD_ULTIMA_TEMPORADA=60;
// RC-36 (v115): lo que pones tú al fundar el club en la Carrera de Vida (Iñigo, 24-12-2026).
const CLUB_INVERSION={parte:0.6,tope:5000};
const CLUB_HERENCIA_REP=0.5;   // RC-206 (v128): parte de tu reputación de entrenador que llega al club. Con 0,7, Élite caía en la 3.ª
// RC-59 (v115): nombres de los hijos de tus rivales, por la bandera del padre o de la madre: [chicos, chicas].
const HIJOS_NOMBRES={
  '🇪🇸':[['Biel','Arnau','Unax'],['Aina','Berta','June']],
  '🇫🇷':[['Théo','Nino','Maël'],['Manon','Lucie','Inès']],
  '🇮🇹':[['Matteo','Pietro','Elia'],['Giulia','Elisa','Marta']],
  '🇺🇸':[['Caleb','Wyatt','Eli'],['Hazel','Riley','June']],
  '🇨🇭':[['Jonas','Nils','Reto'],['Lena','Mia','Selina']],
  '🇯🇵':[['Haruto','Ren','Sota'],['Aiko','Yuna','Hana']],
  '🇧🇪':[['Jasper','Wannes','Lars'],['Noor','Lotte','Fien']],
  '🇳🇿':[['Tane','Finn','Nikau'],['Aroha','Isla','Maia']],
  '🇬🇧':[['Callum','Rory','Alfie'],['Freya','Isla','Poppy']],
};
// RC-74 (v116): los atletas de Entrenador corren su última temporada a esta edad (Iñigo, 24-12-2026).
const EDAD_RETIRO_ATLETA=40;
// RC-201 (v116): reputación que pierdes si un atleta se va enfadado (Iñigo, 24-12-2026)
const COACH_REP_RUPTURA=3;
// RC-14 (v116): un bloque por carrera, y da esta parte de lo que en Clásico da el año entero. El estilo del
// entrenador sube o baja un cuarto lo suyo.
const COACH_ENTRENO={escala:0.4,estilo:0.25};
// RC-110 (v116): lo que quita una lesión vuelve, como en Clásico
const COACH_SECUELA={porCarrera:0.15,invierno:0.5};
// RC-01 y RC-111 (v116): la carrera del atleta. Cifras de partida, medidas en TG-coach § La carrera.
//   gasto: lo que se va de cada depósito en la carrera, [fijo, por km]; el stat que lo cuida lo mueve de ×1,3 (0) a ×0,7 (100)
//   flojo: por debajo de `tope` el tiempo sube hasta `castigo`, y Mental lo alivia igual
//   nivel y abanico: ritmo de los rivales según la carrera, nunca según tu atleta
const COACH_CARRERA={
  rivales:20,ritmo:0.9,abanico:[0.86,0.36],
  nivel:{local:1.035,regional:0.975,nacional:0.92,elite:0.88},
  gasto:{energia:[74,0.75],piernas:[64,0.75],agua:[60,0.5]},
  peso:{energia:{climb:1.4,descent:0.8,flat:1},piernas:{climb:1.2,descent:1.3,flat:0.8}},
  flojo:{energia:{tope:30,castigo:0.3},piernas:{tope:25,castigo:0.3},agua:{tope:20,castigo:0.12}},
  avituallamiento:{agua:15,energia:3},
  ahorro:{gasto:0.75,tiempo:1.025},   // «Baja el ritmo», hasta el siguiente avituallamiento
};
// RC-57 (v116): el pelotón. Nadie repetido y ninguno se llama como un atleta que puedas llevar.
const COACH_PELOTON=['Oriol Puig','Laia Bonell','Xavi Gómez','Sara Mateu','Iker Zubiaurre','Claire Dubois','Marta Soler','Jordi Vidal','Ana Roca',
  'Mikel Etxebarria','Elena Camps','David Muñoz','Neus Planell','Tomàs Mas','Carla Vidal','Raúl Pérez','Sílvia Bové','Marc Pou','Laura Gil',
  'Berta Cañellas','Quim Serradell','Nerea Urbieta','Julen Arregi','Beñat Olaiz','Amaia Legorburu','Rubén Cordero','Lucía Pedrosa','Adrián Valcárcel',
  'Noelia Barrios','Sergio Lobato','Irene Cuadrado','Pablo Requena','Tamara Quintero','Guillem Rocabert','Mariona Estany','Íñigo Basterra',
  'Ainhoa Zugasti','Hodei Arrizabalaga','Andoni Muguruza','Clément Fabrègues','Élodie Garnier','Matteo Brusadin','Giulia Ferraris','Tiago Queirós',
  'Inês Valadares','Stefan Riedl','Katrin Wessel','Duarte Sampaio','Nil Casadesús','Elsa Bragado'];
const COACH_ATHLETE_POOL=[
  {id:'marc',  name:'Marc Vilaregut', flag:'🇪🇸',spec:'montanero',  personality:'rebelde',  age:24,rivalName:'Oriol Puig',
   bio:'Joven promesa del Pirineo. Talento bruto, pero le cuesta acatar consignas.',
   baseStats:{resistencia:55,velocidad:48,subida:68,bajada:55,nutricion:40,mental:45},monthlyFee:200},
  {id:'ana',   name:'Ana Vilaró',     flag:'🇪🇸',spec:'fondista',   personality:'motivado', age:28,rivalName:'Laia Bonell',
   bio:'Resistencia de nacimiento. Lo da todo, y a veces lo paga.',
   baseStats:{resistencia:65,velocidad:52,subida:50,bajada:48,nutricion:55,mental:58},monthlyFee:280},
  {id:'jordi', name:'Jordi Camprubí', flag:'🇪🇸',spec:'tecnico',    personality:'obediente',age:31,rivalName:'Xavi Gómez',
   bio:'Técnico preciso. Hace exactamente lo que le pides, para bien y para mal.',
   baseStats:{resistencia:50,velocidad:50,subida:52,bajada:72,nutricion:52,mental:55},monthlyFee:250},
  {id:'leire', name:'Leire Arana',    flag:'🇪🇸',spec:'todoterreno',personality:'quemado',  age:35,rivalName:'Sara Mateu',
   bio:'Ex-élite del ciclismo. Un motor enorme, y dos años sin pisar el monte.',
   baseStats:{resistencia:62,velocidad:58,subida:56,bajada:54,nutricion:60,mental:35},monthlyFee:320},
  {id:'pau',   name:'Pau Ferrer',     flag:'🇪🇸',spec:'montanero',  personality:'motivado', age:22,rivalName:'Iker Zubiaurre',
   bio:'Salvaje en las subidas. No sabe gestionar el ritmo en llano todavía.',
   baseStats:{resistencia:48,velocidad:45,subida:72,bajada:52,nutricion:38,mental:60},monthlyFee:180},
  {id:'marta', name:'Marta Solà',     flag:'🇪🇸',spec:'fondista',   personality:'obediente',age:29,rivalName:'Claire Dubois',
   bio:'Disciplina de hierro. Pasó años fuera y volvió a Cataluña para dedicarse al trail a tiempo completo.',
   baseStats:{resistencia:60,velocidad:55,subida:50,bajada:50,nutricion:62,mental:60},monthlyFee:260},
  {id:'iker',  name:'Iker Izaguirre', flag:'🇪🇸',spec:'montanero',  personality:'perfeccionista',age:26,rivalName:'Aitor Elizondo',
   bio:'Analiza cada entrenamiento. Necesita saber el porqué de cada decisión, pero cuando confía en ti rinde al límite.',
   baseStats:{resistencia:58,velocidad:52,subida:70,bajada:58,nutricion:65,mental:48},monthlyFee:290},
  {id:'sara',  name:'Sara Torrella',  flag:'🇪🇸',spec:'tecnico',    personality:'quemado',  age:38,rivalName:'Mireia Folch',
   bio:'Leyenda del trail catalán. Tres lesiones graves en cuatro años. Quiere un último ciclo hecho bien.',
   baseStats:{resistencia:70,velocidad:60,subida:62,bajada:74,nutricion:68,mental:28},monthlyFee:380},
  {id:'rafa',  name:'Rafa Montero',   flag:'🇪🇸',spec:'todoterreno',personality:'rebelde',  age:21,rivalName:'Yeray Igual',
   bio:'Recién llegado al trail desde el fútbol. Físico bruto, cabeza a entrenar. Aprende rápido pero no le gustan las normas.',
   baseStats:{resistencia:50,velocidad:62,subida:55,bajada:50,nutricion:30,mental:55},monthlyFee:150},
];
// ── Pool de atletas para el arco narrativo (Carrera de Vida) ──────────────────
const LIFE_ATHLETE_POOL=[
  {id:'txus',  name:'Txus Olaizola',   rivalName:'Eneko Larralde',flag:'🇪🇸', spec:'montanero',   personality:'rebelde',
   age:22, potential:'bruto',
   bio:'Pastoreaba ovejas en el Pirineo navarro hasta los 20 años. Físico excepcional, cero técnica. Nadie le ha dicho todavía lo que puede llegar a ser.',
   baseStats:{resistencia:60,velocidad:48,subida:70,bajada:44,nutricion:32,mental:52}},
  {id:'noa',   name:'Noa Ferragut',    rivalName:'Paula Ventosa',flag:'🇪🇸', spec:'fondista',    personality:'motivado',
   age:21, potential:'prometedor',
   bio:'Campeona de cross universitario. Quiere dar el salto al trail pero no conoce a nadie del mundillo.',
   baseStats:{resistencia:62,velocidad:58,subida:50,bajada:48,nutricion:50,mental:65}},
  {id:'kepa',  name:'Kepa Etxeberria', rivalName:'Gaizka Ormaetxe',flag:'🇪🇸', spec:'todoterreno', personality:'obediente',
   age:23, potential:'talento_oculto',
   bio:'Viene de la bici de montaña. No has visto a un aficionado con esos números, y él no lo sabe.',
   baseStats:{resistencia:55,velocidad:65,subida:62,bajada:56,nutricion:58,mental:48}},
  {id:'celia', name:'Celia Bravo',     rivalName:'Rocío Almansa',flag:'🇪🇸', spec:'tecnico',     personality:'perfeccionista',
   age:24, potential:'prometedor',
   bio:'Trabaja de fisio. Conoce su cuerpo mejor que nadie. Analiza todo, confía en poco. Necesita a alguien que entienda su forma de pensar.',
   baseStats:{resistencia:52,velocidad:50,subida:52,bajada:68,nutricion:64,mental:44}},
  {id:'unai',  name:'Unai Goikoetxea', rivalName:'Joseba Intxausti',flag:'🇪🇸', spec:'montanero',  personality:'quemado',
   age:20, potential:'talento_oculto',
   bio:'Ganó tres carreras juveniles y desapareció. Algo pasó ese último año. Tiene ganas de volver pero no sabe si puede confiar en un entrenador.',
   baseStats:{resistencia:58,velocidad:52,subida:66,bajada:58,nutricion:46,mental:28}},
  {id:'mireia',name:'Mireia Puigdomènech',rivalName:'Judit Carbonell',flag:'🇪🇸',spec:'fondista', personality:'motivado',
   age:21, potential:'bruto',
   bio:'Llega del atletismo de pista. Resistente como pocas, pero el monte le da vértigo todavía. Aprende rápido.',
   baseStats:{resistencia:68,velocidad:60,subida:44,bajada:40,nutricion:52,mental:58}},
];
const LIFE_POTENTIAL_LABEL={
  bruto:         {label:'Talento bruto', desc:'Base física excepcional, sin pulir.'},
  prometedor:    {label:'Prometedor', desc:'De todo un poco, y todo puede ir a más.'},
  talento_oculto:{label:'Talento oculto', desc:'Nadie lo ha visto todavía. Podría sorprenderte.'},
};

const LIFE_EXTRA_ATHLETES=[
  {id:'aritz', name:'Aritz Zubeldia',  rivalName:'Ibon Sagarzazu',flag:'🇪🇸', spec:'montanero',  personality:'perfeccionista',
   age:20, potential:'talento_oculto',
   bio:'Lo descubres en una carrera local. Lleva cuatro meses entrenando. Ya gana a gente con diez años de experiencia.',
   baseStats:{resistencia:52,velocidad:50,subida:68,bajada:50,nutricion:35,mental:55}},
  {id:'laia',  name:'Laia Sistach',    rivalName:'Marina Tudela',flag:'🇪🇸', spec:'fondista',   personality:'motivado',
   age:22, potential:'prometedor',
   bio:'Maratoniana reconvertida. Te llama su agente. De su anterior entrenador, ni palabra.',
   baseStats:{resistencia:66,velocidad:62,subida:46,bajada:44,nutricion:58,mental:60}},
  {id:'bixente',name:'Bixente Larrañaga',rivalName:'Peio Etcheverry',flag:'🇪🇸',spec:'tecnico', personality:'rebelde',
   age:19, potential:'bruto',
   bio:'Su padre corría por el monte en los noventa. El chico tiene el físico pero ninguna de la disciplina.',
   baseStats:{resistencia:58,velocidad:56,subida:58,bajada:70,nutricion:28,mental:48}},
  {id:'sara2', name:'Sara Mas',        rivalName:'Olga Santacana',flag:'🇪🇸', spec:'todoterreno',personality:'obediente',
   age:24, potential:'prometedor',
   bio:'Guardabosques. Pasa más horas en el monte que nadie. Solo necesita que alguien le ponga estructura.',
   baseStats:{resistencia:64,velocidad:52,subida:60,bajada:58,nutricion:55,mental:62}},
];
const PERSONALITY_LABEL={
  rebelde:       {label:'Rebelde',desc:'Cambia tus planes sin avisar. A veces, para bien.'},
  motivado:      {label:'Motivad{o|a}',desc:'Lo da todo, también cuando no toca. Hay que pararle a tiempo.'},
  obediente:     {label:'Obediente',desc:'Hace lo que le dices, ni más ni menos.'},
  quemado:       {label:'Escéptic{o|a}',desc:'Le han prometido muchas cosas ya. Necesita tiempo y que alguien esté ahí.'},
  perfeccionista:{label:'Perfeccionista',desc:'Pregunta por todo. Un fallo le dura una semana; si se fía de ti, crece mucho.'},
};

// ── Estado emocional evolutivo ──────────────────────────────────────────────
// Independiente de la personalidad. Cambia según decisiones, carga y resultados.
const EMOTIONAL_STATES={
  fresco:    {label:'Fresc{o|a}',desc:'Con ganas y sin desgaste.'},
  confiado:  {label:'Confiad{o|a}',desc:'Le están saliendo las cosas. Rinde mejor en carrera.'},
  dudoso:    {label:'Dudos{o|a}',desc:'No lo ve claro. Le hace falta un resultado, o un gesto tuyo.'},
  quemado:   {label:'Quemad{o|a}',desc:'No es el cuerpo, es la cabeza. Con menos de 50 de confianza no renueva.'},
  recuperado:{label:'Recuperad{o|a}',desc:'Ha salido de un bache, y sabe quién estaba.'},
};

// Transiciones: qué condiciones llevan a cada estado
// Se evalúa al fin de carrera y en eventos clave
const TRAINER_STYLES={
  motivador:   {label:'Motivador',
    desc:'Hablas mucho y crees en ellos antes que ellos.',
    trustMod:+4, bodyLoadMod:-3, perfMod:+5,
    trainingBonus:'mental', trainingPenalty:null,
    reactionGood:'Se le ilumina la cara. «Si tú lo dices, puedo.»',
    reactionBad:'Asiente, pero no te está escuchando.'},
  cientifico:  {label:'Científico',
    desc:'Datos, y un porqué para cada bloque.',
    trustMod:+2, bodyLoadMod:-6, perfMod:+3,
    trainingBonus:'resistencia', trainingPenalty:null,
    reactionGood:'«Los números cuadran. Confío en el plan.»',
    reactionBad:'Mira la gráfica y luego a ti. Esperaba otra cosa.'},
  conservador: {label:'Conservador',
    desc:'Menos lesiones. Se mejora más despacio.',
    trustMod:+3, bodyLoadMod:-10, perfMod:-1,
    trainingBonus:null, trainingPenalty:'velocidad',
    reactionGood:'«Contigo no me rompo.»',
    reactionBad:'Acaba el entreno y se queda mirando la cuesta.'},
  agresivo:    {label:'Agresivo',
    desc:'Mucha carga y resultados pronto. También más lesiones.',
    trustMod:-2, bodyLoadMod:+8, perfMod:+8,
    trainingBonus:'velocidad', trainingPenalty:null,
    reactionGood:'«Voy al límite. Pero voy delante.»',
    reactionBad:'Baja la mirada. Empieza a dudar.'},
};

// ── Los rasgos del entrenador (E13; con efecto desde la v117, RC-200, idea de Iñigo) ──────────
// Cómo eres de entrenador lo decide lo que haces (COACH_HUELLA) y se nota en tus atletas, para bien y para mal.
// `bueno` y `malo` son lo que cambia respecto a no tener rasgo; lo aplica y lo pinta coachRasgo() (coach.js).
// `encaja` y `choca` dicen con quién y por qué; `mayores`, lo mismo desde COACH_RASGO.mayor años.
const TRAINER_TRAITS=[
  {id:'protector',  label:'Protector',
   desc:'Primero el cuerpo, luego el puesto.',
   gana:'recuperación, descargas, descansos y calendarios flojos',
   bueno:{lesion:-0.4,secuela:1},malo:{duro:-0.15},
   encaja:{quemado:'Necesitaba a alguien que no le metiera prisa.'},
   choca:{rebelde:'Quiere guerra, y siente que le frenas.',motivado:'Le sobran ganas, y siente que le atas.'},
   mayores:['encaja','A su edad, que cuides el cuerpo se agradece.']},
  {id:'ganador',    label:'Ganador',
   desc:'Tienes olfato para los podios, y se corre para eso.',
   gana:'podios, victorias y carreras nacionales o élite',
   bueno:{tiron:0.3},malo:{cargaCarrera:4,malPuesto:-4},
   encaja:{motivado:'Quiere ganar tanto como tú.',rebelde:'Le pican los retos, y tú se los das.'},
   choca:{quemado:'Ya le exprimieron una vez.',perfeccionista:'Ya se exige bastante sin que nadie le mire el puesto.'}},
  {id:'comunicador',label:'Comunicador',
   desc:'Escuchas antes de mandar.',
   gana:'charlas antes de salir y respuestas que escuchan',
   bueno:{charla:0.5,mental:0.5},malo:{delega:-4,delegaRitmo:0.03},
   encaja:{quemado:'Necesita hablar antes que correr.',perfeccionista:'Quiere saber el porqué de todo, y se lo cuentas.'}},
  {id:'exigente',   label:'Exigente',
   desc:'Empujas. Da resultados, y desgasta.',
   gana:'bloques duros, sobre todo con carga, y lesiones',
   bueno:{duro:0.2},malo:{cargaDuro:4,repite:-4},
   encaja:{obediente:'Le das un plan duro y lo cumple.',perfeccionista:'Tiene el listón donde tú.'},
   choca:{quemado:'No le queda sitio para más presión.'},
   mayores:['choca','A su edad, tanta carga pasa factura.']},
  {id:'equilibrado',label:'Equilibrado',
   desc:'Ni demasiado blando ni demasiado duro.',
   gana:'no pasarte en nada',
   bueno:{colchon:-0.5},malo:{},poco:true},
];
// conf: confianza por carrera según la relación · mitad: lo que queda de la cara mala si encaja, o de la buena si
// choca · nivel: media desde la que pide carreras duras · promesa: lo que cuesta delegar si le dijiste que estarías
const COACH_RASGO={conf:{encaja:2,poco:1,choca:-4},mitad:0.5,mayor:33,nivel:70,promesa:-8};
// Lo que suma cada cosa que haces hacia un rasgo, por temporada de cuatro carreras. Quien no llega a `umbral` en
// ninguno es Equilibrado; el rasgo que ya tienes se conserva con `inercia` menos.
const COACH_HUELLA={umbral:3,inercia:0.5,temporadas:2,duro:0.5,duroCargado:0.5,carga:45,suave:1,suaveCargado:0.3,descarga:0.2,charla:0.75,
  gesto:0.75,podio:1,victoria:0.3,dura:0.3,lesion:1.5,flojo:2};

// RC-73 (v116): según cómo va (el depósito más bajo), y «grupo de cabeza» solo si va entre los cinco primeros
const COACH_NARRATIVES={
  climb:{
    cabeza:['Va en el grupo de cabeza. Subida controlada.','Arriba solo van los buenos, y ahí está.'],
    bien:['Sube con fluidez, respetando el esfuerzo.','Paso corto, brazos sueltos. Sube bien.','Manos en los muslos, sin prisa. Sabe subir.',
      'En lo empinado deja atrás a dos.','Se crece en la rampa más dura.'],
    justo:['La subida empieza a costar, pero mantiene el paso.','Se ve el esfuerzo, pero gestiona el ritmo.','Se para dos segundos a regular la respiración. Luego sigue.',
      'El último tramo de la subida lo hace en silencio total.','La cabeza cae un momento. Luego vuelve a mirar arriba.'],
    vacio:['Pasos muy cortos, la mirada en el suelo.','Pierde terreno en la rampa más dura.','Sube andando, con las manos en las rodillas.',
      'Se para. Respira. Vuelve a andar.'],
  },
  descent:{
    cabeza:['Baja con los de delante, sin ceder un metro.','Descenso limpio, en el grupo de cabeza.'],
    bien:['Bajada técnica. Se mueve con confianza.','Baja sin frenar, mirando lejos.','Suelta los brazos y se deja caer.',
      'Piedras, raíces, barro. Se adapta a todo sin parar.','Las piernas aguantan cada golpe.','Cambia de línea en el último momento y acierta.'],
    justo:['Un par de apoyos dudosos, pero nada grave.','Frena antes de una curva ciega.','Pierde algo de tiempo en el terreno más suelto.',
      'Bajada cautelosa: guarda piernas para el final.'],
    vacio:['Los cuádriceps ya no frenan. Baja a saltitos.','Cada apoyo duele, y se le nota.','Baja agarrándose a lo que puede.'],
  },
  flat:{
    cabeza:['Rueda en el grupo de cabeza. Nadie se mueve.','Los de delante se miran. Va con ellos.'],
    bien:['Ritmo de crucero. Sin alarmas.','Buen paso en llano. El grupo se fragmenta.','Todos los pasos iguales.',
      'Trote suave, respiración acompasada.','Revisa el reloj. Sigue dentro del plan.','Se cruza con espectadores: un gesto de cabeza y sigue.'],
    justo:['Se nota la fatiga acumulada, pero sigue adelante.','Aprovecha el llano para recuperarse antes del siguiente repecho.','Toma un sorbo de agua. Sin perder el paso.',
      'El llano le pesa más de lo que esperaba.'],
    vacio:['Camina en el llano.','Trota, anda, trota. No queda nada en el depósito.','Mira el reloj y aparta la vista.'],
  },
};

// ── Diálogos post-carrera por personalidad ──
const COACH_POST_RACE_DIALOGUES={
  rebelde:{
    great:['«Lo sabía. Solo necesitaba correr a mi ritmo.»','«¿Ves? Cuando me dejas ser, funciono.»','«Bien. Pero la siguiente la hago sin plan.»'],
    good: ['«Podía haber ido más fuerte.»','«Bien, pero la próxima vez confía más en mí.»'],
    bad:  ['«El plan no valía.»','«Hay que cambiar la estrategia. La mía.»','«No vuelvo a hacer eso.»'],
    dnf:  ['«Hoy no era el día. Y lo sabía desde el principio.»'],
    highTrust:{
      great:['«Oye... esta vez el plan tuyo no estuvo mal. Lo admito.»','«¿Sabes qué? Confío en ti. Y hoy se ha notado.»'],
      good: ['«Bien. Creo que estamos encontrando algo juntos.»','«Me gustó la libertad que me diste en los últimos km.»'],
      bad:  ['«No salió, pero sé que lo intentamos bien. Siguiente.»'],
    },
    lowTrust:{
      great:['«Salió bien pero no por tu plan, sino a pesar de él.»','«¿Ves? Yo tenía razón. Siempre tengo razón.»'],
      good: ['«Eso es todo lo que consigo cuando no me escuchas.»'],
      bad:  ['«No me sorprende. Esto pasa cuando no me dejas ser yo.»','«Si hubiera corrido a mi manera, habría ido mejor.»'],
      dnf:  ['«Este abandono es culpa del plan. No mío.»'],
    },
  },
  motivado:{
    great:['«¡Increíble! ¿Cuándo es la siguiente?»','«Esto es lo que quería. ¡Más!»','«¿Lo has visto? ¡Dime que lo has visto!»'],
    good: ['«Sé que puedo más. Siguiente vez vamos a por el podio.»','«Bien... pero me quedé corto en el final.»'],
    bad:  ['«No lo entiendo. Entrené tan duro...»','«Me dejé las piernas en el primer repecho y no pude recuperar.»'],
    dnf:  ['«Me duele haberlo dejado. Me duele mucho.»'],
    highTrust:{
      great:['«¡Lo sabía! ¡Contigo al lado nada es imposible!»','«Tú y yo, a cualquier sitio.»'],
      good: ['«Cada mes voy a más. Y sé por qué.»'],
      bad:  ['«Algo falla, pero sé que juntos lo vamos a resolver. ¡Vamos!»'],
    },
    lowTrust:{
      great:['«Salió bien... aunque no sé muy bien por qué.»','«Bien. Pero te echo en falta.»'],
      good: ['«Me siento sol{o|a} en esto. Necesito más de ti.»','«¿Estás ahí? Parece que entreno sol{o|a}.»'],
      bad:  ['«Esto no puede seguir así. Necesito a alguien que esté.»'],
      dnf:  ['«Abandoné porque no estaba bien mentalmente. Y tú no lo viste.»'],
    },
  },
  obediente:{
    great:['«Gracias. El plan era bueno.»','«Seguí tus instrucciones y funcionó exactamente como dijiste.»'],
    good: ['«¿Lo hice bien? Creo que lo hice bien.»','«¿Qué podría mejorar para la siguiente?»'],
    bad:  ['«Intenté hacer lo que me dijiste. ¿Qué salió mal?»','«Dime qué cambiar y lo hago.»'],
    dnf:  ['«Lo siento. No quería defraudarte.»'],
    highTrust:{
      great:['«No pensaba que esto se me diera bien. Gracias.»','«Hemos trabajado mucho para esto. Vale la pena.»'],
      good: ['«Yo sigo. Tú dime por dónde.»'],
      bad:  ['«Fallé, pero sé que lo analizaremos juntos y aprenderé.»'],
    },
    lowTrust:{
      great:['«Salió bien... pero me gustaría entender mejor qué hacer.»'],
      good: ['«¿Estoy haciendo bien las cosas? A veces no lo sé.»','«Necesito más indicaciones. Me pierdo sin ellas.»'],
      bad:  ['«No sé qué se espera de mí. Necesito más guía.»','«Lo hice lo mejor que pude, pero algo no cuadra.»'],
      dnf:  ['«Perdón. No sé en qué me equivoqué. Ayúdame a entenderlo.»'],
    },
  },
  quemado:{
    great:['«...No me lo esperaba. Hace tiempo que no me sentía así.»','«Quizás no estoy tan acabado.»'],
    good: ['«Pasable.»','«No estuvo mal. Podría haber sido peor.»'],
    bad:  ['«Ya me lo imaginaba.»','«¿Para esto me levanté a las 5 de la mañana?»'],
    dnf:  ['«Mejor. El cuerpo ya no responde como antes.»'],
    highTrust:{
      great:['«No esperaba sentirme bien. Gracias por no rendirte conmigo.»','«Quizás hay algo aún. Seguimos.»'],
      good: ['«Está bien. Me alegra no haberte fallado del todo.»'],
      bad:  ['«Mal resultado, pero me alegra que aún estés ahí.»'],
    },
    lowTrust:{
      great:['«Salió bien. Tampoco hace falta tanto drama.»'],
      good: ['«Podría haber salido peor.»'],
      bad:  ['«¿Ves? Para esto no vale la pena el esfuerzo.»','«Cada vez me pregunto más para qué sigo.»'],
      dnf:  ['«El cuerpo ya no da para esto. Y así es.»'],
    },
  },
  // ── E4: Perfeccionista — personalidad propia ──
  perfeccionista:{
    great:['«El tiempo podía haber sido mejor, pero el resultado es bueno.»','«Salió según el plan. Casi perfectamente.»','«Un podio es un podio. Aunque sé dónde perdí tiempo.»'],
    good: ['«Cometí errores en el km {{km}}. Lo vi venir y no lo corregí a tiempo.»','«Técnicamente bien, pero el ritmo en la subida no fue el óptimo.»','«Hay que revisar la estrategia de hidratación. Dímelo para la próxima.»'],
    bad:  ['«Analicé la carrera: tres decisiones incorrectas. No puede volver a pasar.»','«El plan tenía fallos. Los dos lo sabemos.»','«Necesito datos. ¿Qué salió mal exactamente?»'],
    dnf:  ['«No tenía sentido continuar sin las condiciones mínimas. Lo calculé.»','«Abandonar fue la decisión correcta. Pero no debería haber llegado a eso.»'],
    highTrust:{
      great:['«El análisis es bueno. Y confío en que lo haremos mejor la próxima.»','«Con más datos y tu apoyo, la siguiente puede ser perfecta.»'],
      good: ['«Errores corregibles. Y tengo quien me ayuda a verlos. Eso vale.»'],
      bad:  ['«Mal resultado, pero con tu ayuda encontraremos el fallo. Lo sé.»'],
    },
    lowTrust:{
      great:['«Salió bien a pesar de todo. Pero necesito más análisis de tu parte.»'],
      good: ['«Me dices poco. Si no sé qué falla, no lo arreglo.»','«Un “bien” no me sirve. Dime qué, y en qué kilómetro.»'],
      bad:  ['«No tengo la información que necesito para mejorar. Eso es un problema.»','«Si no analizamos esto en profundidad, volverá a pasar.»'],
      dnf:  ['«Si hubiera tenido mejor información previa, no habría llegado a esto.»'],
    },
  },
};

// ── Objetivos de temporada del atleta (por personalidad) ──
// Solo datos: se evalúan en coachObjectiveMet() y se sortean los que se pueden cumplir y fallar (coach.js).
const COACH_SEASON_OBJECTIVES={
  rebelde:[
    {id:'win_elite',  label:'Ganar una carrera élite o nacional',    reward:+12, penalty:-10,
     desc:'«Quiero ganar algo importante. No carreras de barrio.»'},
    {id:'no_abandon', label:'Terminar todas las carreras sin abandonar',reward:+8, penalty:-6,
     desc:'«Puede que cambie el plan pero no me rindo.»'},
  ],
  motivado:[
    {id:'podio_x2',   label:'Dos podios esta temporada',             reward:+10, penalty:-8,
     desc:'«Quiero al menos dos podios. No uno, dos.»'},
    {id:'top10_all',  label:'Entre los diez primeros en todas las carreras',          reward:+8, penalty:-5,
     desc:'«Si no entro entre los diez, algo ha salido mal.»'},
  ],
  obediente:[
    {id:'finish_all', label:'Terminar todas las carreras del calendario', reward:+6, penalty:-4,
     desc:'«Me has puesto un calendario. Lo cumplo.»'},
    {id:'improve_pb', label:'Mejorar su mejor puesto del año pasado', reward:+8, penalty:-3,
     desc:'«Quiero mejorar. Cada año, un poco mejor.»'},
  ],
  quemado:[
    {id:'no_injury',  label:'Terminar la temporada sin lesiones graves', reward:+10, penalty:-2,
     desc:'«Solo quiero llegar san{o|a} al final. Nada más.»'},
    {id:'two_races',  label:'Completar al menos 2 carreras',          reward:+6, penalty:-3,
     desc:'«Que nadie diga que me rendí antes de empezar.»'},
  ],
  // ── E4: pool propio para la personalidad perfeccionista ──
  perfeccionista:[
    {id:'perf_time',   label:'Batir su tiempo en una carrera que ya haya corrido',  reward:+14, penalty:-8,
     desc:'«No me conformo con la posición. Quiero hacerlo más rápido que la vez anterior.»'},
    {id:'perf_no_dnf', label:'Terminar todas las carreras, sin abandonos', reward:+10, penalty:-10,
     desc:'«Un abandono es un fracaso de planificación. No voy a planificar mal.»'},
    {id:'perf_top5',   label:'Entre los cinco primeros en una carrera regional o mejor', reward:+12, penalty:-7,
     desc:'«Entre los diez no me basta. Quiero ir con los de delante.»'},
  ],
};

// ── Lesiones del atleta ──
const COACH_INJURY_TYPES=[
  {id:'sobrecarga',  label:'Sobrecarga muscular', severity:1, racesOut:1,
   desc:'Contractura en el cuádriceps. Con descanso se va.',
   statPenalty:{resistencia:-8,velocidad:-5}, causeLoad:75},
  {id:'tendinitis',  label:'Tendinitis de Aquiles',severity:1, racesOut:1,
   desc:'El tendón protesta. Entrenos suaves y paciencia.',
   statPenalty:{bajada:-12,velocidad:-6}, causeLoad:80},
  {id:'rotura',      label:'Rotura de fibras',    severity:2, racesOut:2,
   desc:'Rotura parcial en el gemelo. Necesita reposo obligatorio.',
   statPenalty:{resistencia:-15,velocidad:-12,subida:-8}, causeLoad:85},
  {id:'esguince',    label:'Esguince de tobillo',  severity:1, racesOut:1,
   desc:'Torcedura durante el entrenamiento. Dolor al bajar escalones.',
   statPenalty:{bajada:-15,velocidad:-8}, causeLoad:70},
  {id:'fractura_estres',label:'Fractura por estrés',severity:3,racesOut:3,
   desc:'Fractura por estrés en el metatarso. Temporada comprometida.',
   statPenalty:{resistencia:-20,velocidad:-15,subida:-10,bajada:-10}, causeLoad:90},
];

// ── Pool de sponsors para el atleta ──
const COACH_SPONSORS_POOL=[
  {id:'cs_trailbase',  name:'TrailBase',      cat:'zapatillas', tier:1,
   salary:80, coachCut:0.15, duration:1,
   objective:'Terminar 2 carreras', objKey:'finish2'},
  {id:'cs_altitudo',   name:'AltitudoSport',  cat:'ropa',       tier:1,
   salary:60, coachCut:0.15, duration:1,
   objective:'Entre los 15 primeros en alguna carrera', objKey:'top15'},
  {id:'cs_protaltrail',name:'ProtalNutrition', cat:'nutricion',  tier:1,
   salary:70, coachCut:0.20, duration:1,
   objective:'Terminar 3 carreras', objKey:'finish3',
   geles:true},
  {id:'cs_suunto',     name:'Brújula',         cat:'tecnologia', tier:2,
   salary:120, coachCut:0.15, duration:1,
   objective:'Entre los 10 primeros en alguna carrera', objKey:'top10'},
  {id:'cs_salomon',    name:'Sendero',        cat:'zapatillas', tier:2,
   salary:150, coachCut:0.10, duration:1,
   objective:'Podio en alguna carrera', objKey:'podio'},
  {id:'cs_clif',       name:'Barrita Cima',       cat:'nutricion',  tier:2,
   salary:100, coachCut:0.20, duration:1,
   objective:'Entre los 5 primeros en alguna carrera', objKey:'top5',
   geles:true},
];
const COACH_DAY_CONDITIONS=[
  {text:'Ha dormido mal. Las piernas, al 90 % de lo habitual.',energyMod:-3,legsMod:-10},
  {text:'Amanece con las piernas frescas. Buena señal.',energyMod:+4,legsMod:+5},
  {text:'Algo de nervios en el estómago. Normal antes de competir.',energyMod:-2,legsMod:0},
  {text:'Ha dormido 9 horas. Se le nota en la cara.',energyMod:+5,legsMod:+4},
  {text:'El calor ya aprieta antes de salir. Hidratación clave.',energyMod:0,legsMod:0,hydMod:-8},
  {text:'Condiciones perfectas. Sin viento, temperatura ideal.',energyMod:+3,legsMod:+2},
  {text:'Un pequeño dolor en el tibial. Probablemente nada.',energyMod:0,legsMod:-5},
];

// ── Eventos entre carreras ──
const COACH_BETWEEN_EVENTS=[
  {id:'family_stress',prob:0.14,title:'Llamada familiar',
   desc:'{{name}} aparece con cara de preocupación. «Hay un problema en casa. No sé si tengo la cabeza para entrenar esta semana.»',
   choices:[
     {text:'«Tómate el tiempo que necesites. El entreno puede esperar.»',trust:+5,bodyLoad:-5},
     {text:'«Entiendo, pero el deporte ayuda. Sigue adelante.»',trust:+1},
     {text:'«Esto es profesional. No podemos mezclar las cosas.»',trust:-6},
   ]},
  {id:'doubt_crisis',prob:0.12,title:'Crisis de confianza',
   desc:'«No sé si soy lo suficientemente buen{o|a} para esto. Veo los resultados de los demás y me pregunto si tiene sentido seguir.»',
   choices:[
     {text:'«Mira de dónde vienes. Está todo apuntado.»',trust:+6},
     {text:'«Nadie te pide que ganes. Mañana, a las ocho, como siempre.»',trust:+5},
     {text:'«Si tienes dudas, igual esto no es para ti.»',trust:-8},
   ]},
  {id:'equipment_issue',prob:0.10,title:'Problema con el material',
   desc:'«Las zapatillas me están destrozando los pies. Llevo dos semanas con ampollas y no te digo nada para no preocuparte.»',
   choices:[
     {text:'Comprarle unas nuevas',trust:+4,money:-60},
     {text:'«Adapta la técnica. Es temporal.»',trust:+1},
     {text:'«Hay que aguantar. No hay presupuesto ahora.»',trust:-3,bodyLoad:+5},
   ]},
  {id:'rival_obsession',prob:0.13,title:'El rival en la cabeza',
   desc:'«{{rival}} volvió a ganar. {{Lo}} sigo en redes y... la verdad, me pone muy nervios{o|a} comparar.»',
   choices:[
     {text:'«Lo que haga {{rival}} es cosa suya. Enfócate en ti.»',trust:+4},
     {text:'«Pues que te pique. Y a entrenar.»',trust:+2},
     {text:'«Deja de mirarlo una temporada. He visto a gente romperse por eso.»',trust:+5},
   ]},
  {id:'overtraining_signal',prob:0.11,title:'Señales de sobrecarga',
   desc:'«Últimamente duermo fatal y tengo las piernas pesadas todo el día. Pero es normal, ¿no? Es parte del proceso.»',
   choices:[
     {text:'Aflojar esta semana',trust:+6,bodyLoad:-15},
     {text:'«Sí, es normal. Duerme más y ajusta la alimentación.»',trust:+2},
     {text:'«El cuerpo se adapta. Aguanta.»',trust:-2,bodyLoad:+8},
   ]},
  {id:'media_opportunity',prob:0.08,title:'Oferta de entrevista',
   desc:'Un pódcast quiere entrevistar a {{name}}. «¿Merece la pena perder un entreno?»',
   choices:[
     {text:'«Hazla. Que te conozcan.»',trust:+2,reputation:+5},
     {text:'«Esta semana no. El entreno primero.»',trust:+1},
     {text:'«Tú decides. Es tu carrera.»',trust:+3},
   ]},
  {id:'personal_best_ambition',prob:0.09,title:'Ambición de récord',
   desc:'«En la próxima quiero ir a por mi récord. Sé la carga que llevo. Pero necesito saberlo.»',
   choices:[
     {text:'«Con la carga actual, no. Espera a estar fresco.»',trust:+4},
     {text:'«Inténtalo, pero gestiona el ritmo en los primeros km.»',trust:+2,bodyLoad:+6},
     {text:'«Ve a por ello.»',trust:+1,bodyLoad:+10},
   ]},
  {id:'injury_scare',prob:0.09,title:'Susto con una molestia',
   desc:'«Me torcí el tobillo en el último entrenamiento. No es grave, pero me preocupa. ¿Corro la siguiente carrera?»',
   choices:[
     {text:'«Descanso total esta semana. De la carrera hablamos luego.»',trust:+5,bodyLoad:-8,decisionType:'injury_scare_rest',decisionPositive:true},
     {text:'«Ve al fisio. Si da el visto bueno, corres.»',trust:+4},
     {text:'«Es una molestia. Corres y punto.»',trust:-4,bodyLoad:+5},
   ]},
  {id:'fear_after_fall',prob:0.08,title:'Miedo tras una caída',
   desc:'«Tuve una caída fea entrenando en bajada técnica. No me hice nada. Pero ahora llego arriba y no me tiro.»',
   choices:[
     {text:'«Volvemos a la bajada en entrenos controlados. Paso a paso.»',trust:+7,bodyLoad:-5,decisionType:'fear_rehab',decisionPositive:true},
     {text:'«Eso está en tu cabeza. Yo ahí no llego.»',trust:-3},
     {text:'«Evitamos bajadas técnicas este mes. Nos adaptamos.»',trust:+4},
   ]},
  {id:'work_conflict',prob:0.09,title:'Presión laboral',
   desc:'«Me han ofrecido un ascenso en el trabajo. Más dinero y menos tiempo para entrenar. No sé qué hacer.»',
   choices:[
     {text:'«El trail es tu carrera deportiva. Decide tú, sabiendo lo que cuesta.»',trust:+5},
     {text:'«Acepta el ascenso y ajustamos el volumen de entrenamiento.»',trust:+3,bodyLoad:-8},
     {text:'«Ahora no. Primero, correr.»',trust:-4},
   ]},
  {id:'media_pressure',prob:0.07,title:'Presión en redes',
   desc:'«Hay comentarios en Instagram que dicen que soy un fraude. Los leo antes de dormir.»',
   choices:[
     {text:'«Desconecta de las redes este mes. Sin excepciones.»',trust:+6},
     {text:'«Guárdate la rabia para la próxima cuesta.»',trust:+3},
     {text:'«No les hagas caso. Ellos no estaban en la meta.»',trust:+2},
   ]},
  {id:'sponsor_pressure',prob:0.07,title:'Presión del patrocinador',
   desc:'«El patrocinador quiere que publique más. Me paso las tardes con el móvil en vez de entrenar.»',
   choices:[
     {text:'«Negociamos juntos con el patrocinador. Te respaldo.»',trust:+8,decisionType:'sponsor_backup',decisionPositive:true},
     {text:'«Es parte del trato. Tienes que cumplir.»',trust:-5},
     {text:'«Cumple lo firmado y ni una foto más. Que miren las clasificaciones.»',trust:+3},
   ]},
  {id:'relationship_tension',prob:0.06,title:'Tensión personal',
   desc:'«Mi pareja dice que el trail lo ocupa todo. Que no estoy presente. Está en lo cierto, pero no sé cómo equilibrarlo.»',
   choices:[
     {text:'«Esta semana, en casa. El monte no se mueve.»',trust:+5,bodyLoad:-5},
     {text:'«Esto es así. Si quieres estar arriba, algo se queda fuera.»',trust:-3},
     {text:'«Buscamos un equilibrio. Entrenos más cortos, más presencia en casa.»',trust:+4,bodyLoad:-8},
   ]},
  // El desencanto (RC-200, v117): uno por rasgo tuyo. No van por sorteo: salen cuando se cumple lo suyo (COACH_ENTRE_SI),
  // una vez por temporada, y el juego lo avisa antes. Ceder te aleja del rasgo; negarte lo afianza y cuesta.
  {id:'queja_protector',rasgo:'protector',title:'Quiere más',
   desc:'«{{carrera}}. ¿Por qué no me dejas correr ahí? Estoy para eso, y lo sabes.»',
   choices:[
     {text:'«Tienes razón. La corres.»',trust:+6,carreraDura:true,huella:{protector:-2}},
     {text:'«Este año no. Primero, el cuerpo.»',trust:-8,huella:{protector:+2}},
   ]},
  {id:'queja_ganador',rasgo:'ganador',title:'No soy una máquina',
   desc:'«Dos carreras sin podio y ya me miras distinto. No soy una máquina, ¿sabes?»',
   choices:[
     {text:'«Es verdad. Esta semana, a descansar.»',trust:+5,bodyLoad:-15,huella:{ganador:-2}},
     {text:'«El podio está ahí. Aprieta.»',trust:-8,bodyLoad:+5,huella:{ganador:+2}},
   ]},
  {id:'queja_exigente',rasgo:'exigente',title:'Me duele todo',
   desc:'«Me duele todo y solo me pides más.»',
   choices:[
     {text:'«Vale. Esta semana aflojamos.»',trust:+5,bodyLoad:-15,huella:{exigente:-2}},
     {text:'«Si duele, es que funciona.»',trust:-8,bodyLoad:+5,huella:{exigente:+2}},
   ]},
  {id:'queja_comunicador',rasgo:'comunicador',title:'Sin ti no sé correr',
   desc:'«No estabas, y no supe correr. Sin tu voz me pierdo.»',
   choices:[
     {text:'«En la próxima estoy contigo.»',trust:+5,promesa:true,huella:{comunicador:+1}},
     {text:'«Sabes correr sin mí. Fíate de ti.»',trust:-6,stat:{mental:2},huella:{comunicador:-2}},
   ]},
];

// ── Eventos a mitad de carrera ──
const COACH_MID_RACE_EVENTS=[
  {id:'confidence_crash',title:'Crisis de confianza',
   desc:'«No puedo más. Las piernas no van. ¿Sigo?»',
   choices:[
     {text:'«Falta poco. De baliza en baliza.»',trust:+4,legBoost:3},
     {text:'«Baja el ritmo. Llega, aunque sea de noche.»',trust:+3,timeMod:+60,legBoost:10},
     {text:'«Abandona. El cuerpo primero.»',trust:-1,dnf:true},
   ]},
  {id:'rival_block',title:'Pegado al rival',
   desc:'«{{rival}} me lleva bloqueado dos kilómetros en una senda estrecha. No puedo adelantar. ¿Qué hago?»',
   choices:[
     {text:'«Paciencia. Tu momento llega en la bajada.»',trust:+2,timeMod:+25,legBoost:4},
     {text:'«Presiona. Que sienta que estás ahí.»',trust:+1,timeMod:-20},
     {text:'«Ignóralo. Corre tu carrera.»',trust:+2,timeMod:+15},
   ]},
  {id:'shortcut_temptation',title:'Atajo tentador',
   desc:'Una senda sin marcar corta la curva.',
   choices:[
     {text:'«Por ahí no. Por las balizas.»',trust:+6},
     {text:'«Decide tú. Yo no lo vi.»',trust:-3,timeMod:-120,azar:{p:1/4,cuando:'le ven',si:{dnf:'atajo',txt:'Un juez lo ha visto.'},no:{txt:'No lo ha visto nadie.'}}},
   ]},
  {id:'weather_turn',title:'Tormenta repentina',
   desc:'Se cierra el cielo a mitad de carrera. {{name}} te mira.',
   choices:[
     {text:'«Afloja. Primero, llegar de una pieza.»',trust:+3,timeMod:+55},
     {text:'«Ahora. Los demás van a frenar.»',trust:+1,timeMod:-10},
   ]},
  {id:'gel_crisis',title:'Sin energía',
   desc:'«Me quedé sin geles hace tres kilómetros. Me estoy hundiendo.»',
   choices:[
     {text:'«Busca a alguien que te ceda uno.»',trust:+3,timeMod:+45,energyBoost:12},
     {text:'«Afloja y come lo que pilles. Llegas.»',trust:+2,timeMod:+40},
   ]},
  {id:'cramp',title:'Calambre',
   desc:'{{name}} para en seco. Calambre en el gemelo. Te mira para saber qué hacer.',
   choices:[
     {text:'Parar a estirar',trust:+3,timeMod:+120,legBoost:10},
     {text:'Bajar ritmo y soltar la zancada',trust:+1,timeMod:+55,legBoost:5},
     {text:'Aguantar y seguir',trust:-1,timeMod:+20},
   ]},
  {id:'fallen_competitor',title:'Corredor caído',
   desc:'Hay un corredor en el suelo a 10 metros. No parece grave, pero no se levanta.',
   choices:[
     {text:'Parar a ayudar',trust:+7,timeMod:+180,reputation:4},
     {text:'Preguntar si está bien y seguir',trust:+2,timeMod:+30},
     {text:'«Hay avituallamiento cerca, alguien le ayudará.»',trust:-3,timeMod:0},
   ]},
  {id:'nemesis_passes',title:'El rival pasa',
   desc:'«{{rival}} me acaba de pasar. Va fuerte. ¿{{Lo}} sigo?»',
   choices:[
     {text:'«Deja que se vaya. Tu carrera es tuya.»',trust:+3,timeMod:+20},
     {text:'«Aguanta su rueda. No le pierdas de vista.»',trust:+1,timeMod:-15},
     {text:'«Ataca ahora. Es tu momento.»',trust:+1,timeMod:-30,energyCost:12},
   ]},
  {id:'wrong_path',title:'¿Es por aquí?',
   desc:'La baliza señala dos caminos. Otros corredores van por la izquierda. {{name}} duda.',
   choices:[
     {text:'«Izquierda, con el grupo.»',trust:+1},
     {text:'«Derecha. Es la que estudiamos.»',trust:+2,timeMod:-60,azar:{p:1/3,cuando:'no era por ahí',si:{timeMod:+240,txt:'Toca volver.'},no:{txt:'Era por ahí.'}}},
   ]},
];

// ── Mensajes de radio por tramo ──
const COACH_RADIO_MESSAGES=[
  {id:'push',     label:'Empuja',    desc:'Dale más intensidad',        timeMod:-20, energyCost:8},
  {id:'conserve', label:'Conserva', desc:'Guarda energía para después', timeMod:+25, energySave:5},
  {id:'attack',   label:'Ataca',    desc:'Adelanta ahora',     timeMod:-35, energyCost:14},
  {id:'breathe',  label:'Respira',  desc:'Relaja, baja los hombros',    timeMod:+10, energySave:3, trustBoost:1},
  {id:'focus',    label:'Enfoca',   desc:'Solo el siguiente km',        timeMod:-5,  trustBoost:2},
  {id:'silent',   label:'Silencio', desc:'Que decida sin ti',       timeMod:0},
];
const SPEC_RACES={
  fondista:[
    {id:'sf1',name:'Ultra de los Volcanes',location:'Canarias',type:'73K ultra',   km:73,cost:200,prize:1000,reqRanking:10,weather_risk:0.30,month:5,monthName:'Mayo',    quarter:2,tier:'elite',  spec:'fondista',
     segs:[{name:'Salida del llano',km:5,type:'flat',gain:0,base:1500},{name:'Las plataneras',km:5,type:'flat',gain:0,base:1600,aid:true},{name:'Subida Inicial',km:8,type:'climb',gain:900,base:3300},{name:'Cumbre de la ceniza',km:6,type:'climb',gain:800,base:3200,aid:true},{name:'Bajada Técnica',km:8,type:'descent',gain:-1700,base:2600},{name:'Valle Central',km:6,type:'flat',gain:0,base:1900,aid:true},{name:'Subida al roque',km:7,type:'climb',gain:1000,base:3500},{name:'Cresta Alta',km:4,type:'flat',gain:0,base:1800,aid:true},{name:'Subida Final',km:6,type:'climb',gain:1500,base:3500},{name:'Gran Descenso',km:9,type:'descent',gain:-2200,base:2900,aid:true},{name:'Llegada al puerto',km:9,type:'flat',gain:-300,base:2200}]},
    {id:'sf2',name:'Ultra Trail del Sur',location:'Andalucía',  type:'42K fondista',km:42,cost:85, prize:300, reqRanking:999,weather_risk:0.15,month:7,monthName:'Julio',    quarter:3,tier:'regional',spec:'fondista',
     segs:[{name:'Salida del cortijo',km:5,type:'flat',gain:0,base:1200},{name:'Subida Sierra',km:9,type:'climb',gain:700,base:2400,aid:true},{name:'Collado',km:3,type:'flat',gain:0,base:1500},{name:'Bajada',km:7,type:'descent',gain:-700,base:2000},{name:'La rambla',km:4,type:'flat',gain:0,base:1400,aid:true},{name:'Repecho Final',km:7,type:'climb',gain:800,base:2200},{name:'Descenso Meta',km:5,type:'descent',gain:-800,base:1800},{name:'Meta',km:2,type:'flat',gain:0,base:1100}]},
    {id:'sf3',name:'Ultra del Gran Glaciar',location:'Pirineo aragonés',    type:'100K ultra',  km:100,cost:200,prize:1200,reqRanking:15,weather_risk:0.25,month:10,monthName:'Octubre', quarter:4,altitude:true,tier:'elite',spec:'fondista',
     // RC-23 (v125): salía en 5h40, más rápido que el récord de 100 km en llano. Ahora, unas 10 h
     segs:[{name:'Salida del valle',km:8,type:'flat',gain:0,base:2700},{name:'Subida al glaciar 1',km:14,type:'climb',gain:1300,base:5600,aid:true},{name:'Collado 1',km:6,type:'flat',gain:0,base:3600},{name:'Bajada 1',km:10,type:'descent',gain:-1200,base:3950},{name:'Valle Central',km:8,type:'flat',gain:0,base:2700,aid:true},{name:'Subida al glaciar 2',km:14,type:'climb',gain:1700,base:5950},{name:'Collado 2',km:4,type:'flat',gain:0,base:3600,aid:true},{name:'Subida Final',km:10,type:'climb',gain:1500,base:5750,aid:true},{name:'Gran Descenso',km:14,type:'descent',gain:-2900,base:5050},{name:'Meta en el valle',km:12,type:'flat',gain:-400,base:2700}]},
  ],
  montanero:[
    {id:'sm1',name:'Skyrace de Harrigorri',location:'País Vasco',nieve:true,          type:'25K vertical',km:25,cost:80, prize:280, reqRanking:999,weather_risk:0.35,month:3,monthName:'Marzo',    quarter:1,tier:'regional',spec:'montanero',
     segs:[{name:'Salida',km:2,type:'flat',gain:0,base:900},{name:'Subida Continua',km:10,type:'climb',gain:1800,base:5100,aid:true},{name:'Cresta',km:3,type:'flat',gain:0,base:1200},{name:'Bajada Técnica',km:7,type:'descent',gain:-1800,base:2400},{name:'Meta',km:3,type:'flat',gain:0,base:1000}]},
    {id:'sm2',name:'Trail de las Murallas',location:'Cataluña',     type:'50K montaña', km:50,cost:120,prize:600, reqRanking:20,weather_risk:0.30,month:7,monthName:'Julio',    quarter:3,tier:'nacional',spec:'montanero',
     segs:[{name:'Salida',km:4,type:'flat',gain:0,base:1100},{name:'Subida 1',km:9,type:'climb',gain:900,base:2800,aid:true},{name:'Cresta Alta',km:4,type:'flat',gain:0,base:1600},{name:'Bajada Técnica',km:7,type:'descent',gain:-900,base:2400},{name:'Valle',km:5,type:'flat',gain:0,base:1400,aid:true},{name:'Subida 2',km:9,type:'climb',gain:1100,base:3000},{name:'Collado',km:3,type:'flat',gain:0,base:1600,aid:true},{name:'Subida 3',km:6,type:'climb',gain:1000,base:2800},{name:'Bajada al refugio',km:3,type:'descent',gain:-600,base:1900}]},
    {id:'sm3',name:'Travesía de los Glaciares 55',location:'Pirineo aragonés',                type:'55K élite mt',km:55,cost:160,prize:900, reqRanking:12,weather_risk:0.40,month:8,monthName:'Agosto',   quarter:3,altitude:true,tier:'elite',spec:'montanero',
     segs:[{name:'Salida del valle',km:4,type:'flat',gain:0,base:1300},{name:'Subida al lago',km:10,type:'climb',gain:1400,base:4300,aid:true},{name:'El lago',km:4,type:'flat',gain:0,base:1400},{name:'Bajada al pueblo',km:8,type:'descent',gain:-1400,base:2600,aid:true},{name:'Valle de la borda',km:5,type:'flat',gain:0,base:1500,aid:true},{name:'Subida de los vientos',km:9,type:'climb',gain:1300,base:4000},{name:'Cresta del balcón',km:3,type:'flat',gain:0,base:1600,aid:true},{name:'Subida Final',km:5,type:'climb',gain:800,base:2700},{name:'Gran descenso final',km:7,type:'descent',gain:-2100,base:2700}]},
  ],
  tecnico:[
    {id:'st1',name:'Descenso del Valle',location:'Asturias',        type:'18K técnico', km:18,cost:55, prize:160, reqRanking:999, weather_risk:0.20,month:5,monthName:'Mayo',     quarter:2,tier:'regional',spec:'tecnico',
     segs:[{name:'Salida',km:2,type:'flat',gain:0,base:800},{name:'Subida',km:4,type:'climb',gain:400,base:1600},{name:'Cresta',km:2,type:'flat',gain:0,base:900,aid:true},{name:'Bajada Técnica',km:6,type:'descent',gain:-800,base:2000},{name:'Meta',km:4,type:'flat',gain:0,base:1100}]},
    {id:'st2',name:'TransValles del Norte',location:'Cantabria',  type:'30K técnico', km:30,cost:80, prize:260, reqRanking:25,weather_risk:0.25,month:8,monthName:'Agosto',   quarter:3,tier:'nacional',spec:'tecnico',
     segs:[{name:'Salida',km:3,type:'flat',gain:0,base:1000},{name:'Subida',km:5,type:'climb',gain:600,base:2100},{name:'Cresta',km:3,type:'flat',gain:0,base:1100,aid:true},{name:'Bajada Técnica 1',km:5,type:'descent',gain:-700,base:2200},{name:'Puerto',km:4,type:'climb',gain:400,base:1800,aid:true},{name:'Bajada Final',km:6,type:'descent',gain:-900,base:2500},{name:'Meta',km:4,type:'flat',gain:0,base:1100}]},
    {id:'st3',name:'Travesía Técnica de la Cordillera',location:'Asturias',  type:'40K técnico', km:40,cost:110,prize:500, reqRanking:15,weather_risk:0.30,month:11,monthName:'Noviembre',quarter:4,tier:'elite',spec:'tecnico',
     segs:[{name:'Salida',km:4,type:'flat',gain:0,base:1200},{name:'Subida',km:7,type:'climb',gain:700,base:2400},{name:'Alto',km:5,type:'flat',gain:0,base:1400,aid:true},{name:'Bajada 1',km:6,type:'descent',gain:-800,base:2300},{name:'Repecho',km:5,type:'climb',gain:500,base:1900,aid:true},{name:'Descenso Final',km:8,type:'descent',gain:-1100,base:2800},{name:'Meta',km:5,type:'flat',gain:0,base:1100}]},
  ],
  todoterreno:[
    {id:'stt1',name:'Copa Interregional de Trail',location:'Castilla-La Mancha',        type:'28K mixto',   km:28,cost:65, prize:200, reqRanking:999,weather_risk:0.18,month:4,monthName:'Abril',   quarter:2,tier:'regional',spec:'todoterreno',
     segs:[{name:'Salida',km:4,type:'flat',gain:0,base:1200},{name:'Subida',km:6,type:'climb',gain:500,base:2000},{name:'Cresta',km:3,type:'flat',gain:0,base:1100,aid:true},{name:'Bajada',km:6,type:'descent',gain:-700,base:1800},{name:'Llano',km:5,type:'flat',gain:0,base:1300},{name:'Meta',km:4,type:'climb',gain:200,base:1500}]},
    {id:'stt2',name:'Trail de las Alquerías',location:'Comunidad Valenciana',   type:'35K mixto',   km:35,cost:85, prize:320, reqRanking:22,weather_risk:0.22,month:8,monthName:'Agosto',   quarter:3,tier:'nacional',spec:'todoterreno',
     segs:[{name:'Salida',km:5,type:'flat',gain:0,base:1400},{name:'Subida',km:7,type:'climb',gain:600,base:2300},{name:'Alto',km:5,type:'flat',gain:0,base:1500,aid:true},{name:'Bajada',km:7,type:'descent',gain:-900,base:2200},{name:'Valle',km:6,type:'flat',gain:0,base:1600,aid:true},{name:'Meta',km:5,type:'climb',gain:300,base:1800}]},
    {id:'stt3',name:'Gran Travesía del Sur',location:'Andalucía',      type:'50K mixto',   km:50,cost:130,prize:650, reqRanking:15,weather_risk:0.28,month:10,monthName:'Octubre', quarter:4,tier:'elite',spec:'todoterreno',
     segs:[{name:'Salida',km:6,type:'flat',gain:0,base:1700},{name:'Subida Larga',km:8,type:'climb',gain:800,base:3000},{name:'Cima',km:6,type:'flat',gain:0,base:1800,aid:true},{name:'Bajada Técnica',km:8,type:'descent',gain:-900,base:2600},{name:'Llanura',km:7,type:'flat',gain:0,base:1900,aid:true},{name:'Último Puerto',km:6,type:'climb',gain:700,base:2500},{name:'Descenso Meta',km:9,type:'descent',gain:-600,base:2500}]},
  ],
};

// ══════════════════════════════════════
//  CIRCUITOS / LIGAS
// ══════════════════════════════════════
// T141 (v91): ultra_finisher reconstruía RACES_DB + SPEC_RACES y hacía un find
// lineal por cada carrera del historial, en cada evaluación del logro. Se monta
// una vez, perezosamente (SPEC_RACES se declara más abajo que ACHIEVEMENTS).
let _ALL_RACES_BY_NAME=null;
function allRacesByName(){
  if(_ALL_RACES_BY_NAME)return _ALL_RACES_BY_NAME;
  _ALL_RACES_BY_NAME=new Map();
  for(const r of [...RACES_DB,...Object.values(SPEC_RACES||{}).flat()])
    if(!_ALL_RACES_BY_NAME.has(r.name))_ALL_RACES_BY_NAME.set(r.name,r);
  return _ALL_RACES_BY_NAME;
}

// RC-22, RC-35, RC-128 (v121): ganar una carrera son 50 puntos, así que tres dan 150. La Copa pedía 150 (las tres
// victorias, «para el top 3») y Alta Montaña, 180: imposible. Y del premio solo llegaba el dinero.
// 90 está medido: en Medio, con 90 en todo, la Copa sale el 87 % de los años y Alta Montaña, el 26 % (con 120, nunca).
const CIRCUITS_DB=[
  {id:'copa_trail',name:'Copa Trail España',
   desc:'Liga nacional con 3 pruebas clave.',
   prize:'€500 y, la temporada siguiente, las marcas nacionales te fichan aunque te falte año o ranking',
   raceIds:['copa','junio','sierra'],
   pointsForPrize:90,
   reward:{money:500,patrocinio:3}},   // nivel de patrocinador que se abre
  {id:'circuito_montana', // T140 (v92): llevaba ñ, y los ids son claves de objeto que acaban en localStorage
   name:'Circuito de Alta Montaña',
   desc:'3 pruebas de montaña exigentes. Solo para los mejores.',
   prize:'€800 y, la temporada siguiente, plaza sin inscripción en el Trail del Monte Olvidado',
   raceIds:['agosto','sierra','monteperdido'],   // sm2 y sm3 solo existen para montañeros
   pointsForPrize:100,   // v125: eran 90. Con los rivales nuevos salía casi siempre
   reqRanking:25,
   reward:{money:800,plaza:'monteperdido'}},
  {id:'liga_local',name:'Liga Local Trail',
   desc:'Perfecta para el año 1. 3 pruebas accesibles con buena recompensa.',
   prize:'€200 y 500 seguidores',
   raceIds:['pinar','febrero','octubre'],
   pointsForPrize:80,
   reward:{money:200,seguidores:500}},
];

const FAME_ACTIONS=[
  {id:'reel',      label:'Vídeo de un entreno',          icon:'camara',
   desc:'Se graba con el móvil en una piedra. Lo ve poca gente, pero lo ve.',
   hours:2, followers:200, cost:0,  cooldown:1},
  {id:'podcast',   label:'Entrevista en un pódcast',         icon:'microfono',
   desc:'Una hora hablando de zapatillas.',
   hours:2, followers:350, cost:0,  cooldown:2},
  {id:'clinic',    label:'Clase de trail',       icon:'libro',
   desc:'Un sábado enseñando a bajar. Sales con la cabeza en su sitio.',
   hours:5, followers:450, cost:0,  cooldown:3, statBonus:{mental:1}},
  {id:'vlog',      label:'Vídeo de una carrera',          icon:'camara',
   desc:'Da más trabajo. Hace falta haber corrido hace poco.',
   hours:4, followers:600, cost:0,  cooldown:2, reqLastRace:true},
  {id:'solidaria', label:'Carrera solidaria',             icon:'adopcion',
   desc:'Pones €30 y la cara. Este año tus patrocinadores pagan un 5 % más, la hagas una vez o cuatro.',
   hours:6, followers:900, cost:30, cooldown:4, sponsorBonus:0.05},
  {id:'anuncio',   label:'Anuncio de una marca',       icon:'megafono',
   desc:'Un día entero corriendo la misma cuesta. Pagan €150, y hace falta un patrocinador.',
   hours:8, followers:1200, cost:0,  cooldown:3, reqSponsor:true, income:150},
];

// Lo que abre cada nivel de seguidores (RC-30, v121). Es la única tabla: de aquí salen lo que se aplica y el texto que
// lo cuenta (ventajasFama). Antes el texto iba aparte y prometía descuentos, patrocinios y accesos que no existían.
//   sueldo: por cuánto se multiplica lo que pagan las marcas · inscripcion: por cuánto, lo que cuestan las carreras
//   invita: una carrera más de ese nivel cada temporada · patrocinio: ese nivel de marca, desde ese año · libre: sin ranking
const FAME_THRESHOLDS=[
  {followers:200,   label:'Cara conocida',        frase:'Los rivales te reconocen en la salida. De momento, nada más.'},
  {followers:500,   label:'Te conocen en el pueblo',        frase:'Tu nombre suena en los pueblos. De momento, nada más.'},
  {followers:1000,  label:'Te paran por la calle', sueldo:1.10},
  {followers:2500,  label:'Voz del trail',         sueldo:1.15, inscripcion:0.9},
  {followers:5000,  label:'Te conocen en el circuito', sueldo:1.20, invita:'regional'},
  {followers:10000, label:'Referente regional',    sueldo:1.28, invita:'nacional'},
  {followers:15000, label:'Figura nacional',       sueldo:1.35, invita:'nacional', patrocinio:{tier:3,year:3}},
  {followers:25000, label:'Embajador del trail',   sueldo:1.42, invita:'elite'},
  {followers:50000, label:'Te conocen hasta en la tele',     sueldo:1.52, invita:'elite', patrocinio:{tier:4,year:3}},
  {followers:100000,label:'La cara del trail',       sueldo:1.65, libre:true},
];
// ══════════════════════════════════════
//  MODO CLUB — CONSTANTES
// ══════════════════════════════════════
const CLUB_RUNNER_POOL=[
  {id:'cr1', name:'Iker Garmendia',  flag:'🇪🇸', spec:'montanero',  age:24, stats:{resistencia:52,velocidad:44,subida:65,bajada:55}, salary:150, potential:'alto', personality:'motivado', bio:'Joven del Pirineo. Sube como una cabra.'},
  {id:'cr2', name:'Amaia Etxezarreta',flag:'🇪🇸', spec:'fondista',   age:29, stats:{resistencia:68,velocidad:54,subida:50,bajada:48}, salary:180, potential:'medio', personality:'obediente', bio:'Fondo sólido. Gana en los tramos largos.'},
  {id:'cr3', name:'Josu Markiegi',   flag:'🇪🇸', spec:'tecnico',    age:32, stats:{resistencia:55,velocidad:58,subida:52,bajada:70}, salary:200, potential:'bajo', personality:'perfeccionista', bio:'Veterano del circuito. Bajadas de manual.'},
  {id:'cr4', name:'Nere Iturbe',     flag:'🇪🇸', spec:'todoterreno',age:26, stats:{resistencia:60,velocidad:56,subida:58,bajada:58}, salary:170, potential:'alto', personality:'obediente', bio:'Polivalente. Se adapta a cualquier terreno.'},
  {id:'cr5', name:'Unai Lazkano',    flag:'🇪🇸', spec:'montanero',  age:21, stats:{resistencia:44,velocidad:48,subida:60,bajada:50}, salary:100, potential:'alto', personality:'motivado', bio:'Sub-23 con hambre. Poco rodaje, mucho talento.'},
  {id:'cr6', name:'Miren Azpeitia',  flag:'🇪🇸', spec:'fondista',   age:34, stats:{resistencia:70,velocidad:50,subida:48,bajada:46}, salary:190, potential:'bajo', personality:'quemado', bio:'Resistencia bruta. Mejor en ultras largas.'},
  {id:'cr7', name:'Gorka Tellería',  flag:'🇪🇸', spec:'tecnico',    age:28, stats:{resistencia:56,velocidad:62,subida:54,bajada:66}, salary:210, potential:'medio', personality:'perfeccionista', bio:'Ex-ciclista reconvertido. Rápido en llano.'},
  {id:'cr8', name:'Leire Ugarte',    flag:'🇪🇸', spec:'todoterreno',age:31, stats:{resistencia:62,velocidad:55,subida:60,bajada:58}, salary:175, potential:'medio', personality:'obediente', bio:'No falla nunca. La gente la sigue sin que lo pida.'},
  {id:'cr9', name:'Aritz Agirre',    flag:'🇪🇸', spec:'montanero',  age:27, stats:{resistencia:58,velocidad:50,subida:72,bajada:52}, salary:220, potential:'alto', personality:'rebelde', bio:'Cuanto más empinado, más se ríe.'},
  {id:'cr10',name:'Ane Goikoetxea',  flag:'🇪🇸', spec:'fondista',   age:23, stats:{resistencia:50,velocidad:52,subida:46,bajada:50}, salary:120, potential:'alto', personality:'motivado', bio:'Recién llegada al trail. Viene del atletismo de pista.'},
  {id:'cr11',name:'Txomin Elosegi',  flag:'🇪🇸', spec:'tecnico',    age:36, stats:{resistencia:60,velocidad:55,subida:50,bajada:68}, salary:160, potential:'bajo', personality:'quemado', bio:'Lleva media vida en esto y conoce a todo el mundo.'},
  {id:'cr12',name:'Itziar Mendiburu',flag:'🇪🇸', spec:'todoterreno',age:25, stats:{resistencia:55,velocidad:58,subida:62,bajada:60}, salary:155, potential:'alto', personality:'rebelde', bio:'Talento sin pulir. Necesita disciplina de entreno.'},
  // ── Ampliación T115 (v84): de 12 a 30 corredores ─────────────────────────
  // El pool de 12 dejaba sin candidatos el cruce especialidad × arquetipo.
  // Reparto buscado: por cada especialidad, al menos 3 jóvenes de potencial
  // alto (arquetipo Cantera) y 3 de 30+ con potencial bajo/medio (Veteranos).
  // cr1–cr12 se conservan intactos: hay saves con esos ids en plantilla/cantera.
  {id:'cr13',name:'Haritz Zabaleta',   flag:'🇪🇸', spec:'montanero',  age:33, stats:{resistencia:64,velocidad:48,subida:68,bajada:54}, salary:210, potential:'bajo', personality:'quemado', bio:'Quince años de cuestas en las piernas. Ya no sube igual, pero sabe cuándo apretar.'},
  {id:'cr14',name:'Maialen Otxoa',     flag:'🇪🇸', spec:'montanero',  age:31, stats:{resistencia:61,velocidad:52,subida:64,bajada:57}, salary:185, potential:'medio', personality:'perfeccionista', bio:'Llegó tarde al trail desde el esquí de montaña. Nunca pasa frío.'},
  {id:'cr15',name:'Beñat Sarasola',    flag:'🇪🇸', spec:'montanero',  age:35, stats:{resistencia:66,velocidad:45,subida:66,bajada:50}, salary:165, potential:'bajo', personality:'quemado', bio:'Lleva toda la vida en el valle. Conoce cada senda de memoria.'},
  {id:'cr16',name:'Oihana Barandiaran',flag:'🇪🇸', spec:'montanero',  age:22, stats:{resistencia:46,velocidad:47,subida:63,bajada:49}, salary:105, potential:'alto', personality:'motivado', bio:'Sub-23. Ligera como el aire en las rampas, verde en todo lo demás.'},
  {id:'cr17',name:'Julen Zubizarreta', flag:'🇪🇸', spec:'montanero',  age:28, stats:{resistencia:59,velocidad:53,subida:62,bajada:56}, salary:180, potential:'medio', personality:'obediente', bio:'Sin alardes. Siempre está donde tiene que estar.'},
  {id:'cr18',name:'Lide Arruabarrena', flag:'🇪🇸', spec:'fondista',   age:24, stats:{resistencia:57,velocidad:49,subida:47,bajada:48}, salary:130, potential:'alto', personality:'obediente', bio:'Motor diésel. Cuanto más larga la carrera, mejor le va.'},
  {id:'cr19',name:'Ekaitz Loiola',     flag:'🇪🇸', spec:'fondista',   age:22, stats:{resistencia:53,velocidad:51,subida:45,bajada:47}, salary:115, potential:'alto', personality:'motivado', bio:'Viene del cross escolar. Aún no sabe lo que es una ultra.'},
  {id:'cr20',name:'Garbiñe Alkorta',   flag:'🇪🇸', spec:'fondista',   age:33, stats:{resistencia:72,velocidad:48,subida:50,bajada:47}, salary:200, potential:'bajo', personality:'quemado', bio:'Cuatro ultras al año durante una década. El cuerpo empieza a pasar factura.'},
  {id:'cr21',name:'Asier Mendizabal',  flag:'🇪🇸', spec:'fondista',   age:30, stats:{resistencia:69,velocidad:51,subida:52,bajada:49}, salary:195, potential:'medio', personality:'perfeccionista', bio:'Estratega de carrera larga. Nunca sale rápido, nunca se hunde.'},
  {id:'cr22',name:'Nahia Erauskin',    flag:'🇪🇸', spec:'fondista',   age:37, stats:{resistencia:71,velocidad:44,subida:48,bajada:45}, salary:150, potential:'bajo', personality:'quemado', bio:'Referente del club en distancias imposibles. Última temporada, dice.'},
  {id:'cr23',name:'Xabier Larrañaga',  flag:'🇪🇸', spec:'tecnico',    age:23, stats:{resistencia:50,velocidad:58,subida:48,bajada:64}, salary:135, potential:'alto', personality:'rebelde', bio:'Baja sin frenos y sin miedo. Habrá que enseñarle lo segundo.'},
  {id:'cr24',name:'Irati Goñi',        flag:'🇪🇸', spec:'tecnico',    age:25, stats:{resistencia:54,velocidad:60,subida:50,bajada:63}, salary:150, potential:'alto', personality:'perfeccionista', bio:'Trialera reconvertida. Lee el terreno antes de pisarlo.'},
  {id:'cr25',name:'Ander Uribarri',    flag:'🇪🇸', spec:'tecnico',    age:21, stats:{resistencia:45,velocidad:56,subida:46,bajada:60}, salary:100, potential:'alto', personality:'rebelde', bio:'Diez años en bici de montaña. Dos corriendo.'},
  {id:'cr26',name:'Saioa Zelaia',      flag:'🇪🇸', spec:'tecnico',    age:34, stats:{resistencia:58,velocidad:57,subida:51,bajada:69}, salary:190, potential:'bajo', personality:'rebelde', bio:'Descensos de otra época. Las rodillas ya avisan.'},
  {id:'cr27',name:'Peru Etxaniz',      flag:'🇪🇸', spec:'todoterreno',age:22, stats:{resistencia:49,velocidad:52,subida:53,bajada:54}, salary:110, potential:'alto', personality:'motivado', bio:'Sirve para todo y no destaca en nada. Todavía.'},
  {id:'cr28',name:'Amets Larrea',      flag:'🇪🇸', spec:'todoterreno',age:24, stats:{resistencia:54,velocidad:55,subida:56,bajada:55}, salary:145, potential:'alto', personality:'perfeccionista', bio:'Cabeza fría y piernas que obedecen.'},
  {id:'cr29',name:'Ainhoa Berasategi', flag:'🇪🇸', spec:'todoterreno',age:32, stats:{resistencia:63,velocidad:56,subida:59,bajada:59}, salary:205, potential:'medio', personality:'obediente', bio:'Diez temporadas y ni un abandono.'},
  {id:'cr30',name:'Iñaki Olabarria',   flag:'🇪🇸', spec:'todoterreno',age:36, stats:{resistencia:61,velocidad:52,subida:57,bajada:56}, salary:170, potential:'bajo', personality:'obediente', bio:'Ha llevado el brazalete en tres clubes distintos.'},
];

// ── Roles de plantilla (C8) ────────────────────────────────────────────────
// RC-203 (v128): lo que dan el brazalete y el Gregario depende del carácter de quien lo lleva (CLUB_CARACTER).
const CLUB_ROLES={
  capitan:    {label:'Capit{án|ana}',
    desc:'Rinde +4 en carrera, y lo que une al grupo depende de su carácter. Solo hay uno, y es de la plantilla.',
    perfBonus:4},
  promesa:    {label:'Promesa',
    desc:'Progresa un 50 % más rápido. Solo hasta los 25 años.',
    growthBonus:1.5, perfBonus:0},
  especialista:{label:'Especialista',
    desc:'+10 en las carreras que le van (▲ en el calendario), y +6 más si su especialidad es la del club (+3 en un club mixto).',
    perfBonus:10, specBonus:true},
  gregario:   {label:'Gregari{o|a}',
    desc:'Cuida de los demás: los del club que corran a su lado abandonan menos. A cambio, rinde −3.',
    perfBonus:-3},
  normal:     {label:'Corredor{|a}',
    desc:'Sin efecto especial.',
    perfBonus:0},
};
const CLUB_PROMESA_EDAD=26;   // desde esta edad ya no se es promesa
// RC-203 (v128, decisión de Iñigo): los mismos cinco caracteres que en Entrenador (PERSONALITY_LABEL). El
// texto de cada uno se escribe solo desde estas cifras (clubCapitanDice, clubCaracterHtml).
//   capitan: cohesión al año. siempre · siGana y siNo (alguna victoria, o ninguna) · veterano (desde su tercera
//   temporada en el club) · porAbandono (por cada uno) · grupo (lo que rinde de más todo el club)
//   protege: parte del riesgo que quita a los demás, de Gregario · banquillo: cohesión que cuesta que no corra
const CLUB_CARACTER={
  obediente:     {capitan:{siempre:5},                 protege:0.5,  banquillo:3},
  rebelde:       {capitan:{siGana:11,siNo:-5},         protege:0.2,  banquillo:9},
  motivado:      {capitan:{siempre:2,grupo:2},         protege:0.35, banquillo:9},
  quemado:       {capitan:{veterano:10},               protege:0.4,  banquillo:4},
  perfeccionista:{capitan:{siempre:10,porAbandono:-4}, protege:0.35, banquillo:6},
};
const CLUB_VETERANO=2;   // temporadas cumplidas en el club para que se fíe quien es escéptico
// RC-204 (v128): qué mueve la cohesión al acabar la temporada. Ganar une, pero hasta tres victorias, y cuanto
// más unido está el grupo más cuesta subir (de `frena` a 100, cada vez menos). Lo que resta, resta entero.
const CLUB_COHESION={victoria:4,victoriasMax:3,abandono:6,frena:50,
  sueldoParte:0.5,sueldo:3,        // quien cobra menos de la mitad que quien más cobra
  fichajesGratis:1,fichaje:4};     // el segundo fichaje del año, y los siguientes
// RC-198 (v128): lo que decides mientras corren. Antes de cada carrera de estos niveles, cómo salen; y en
// `mes`, una parada para cambiar quién corre lo que queda.
const CLUB_TACTICAS={
  asegurar: {text:'Que lleguen todos', desc:'Sin mirar el puesto.',              rinde:-4, riesgo:0.5, mas:0},
  ritmo:    {text:'A su ritmo',        desc:'Cada cual sabe lo que hace.',        rinde:0,  riesgo:1,   mas:0},
  arriesgar:{text:'A por todas',       desc:'Salir con los de delante y aguantar.',rinde:5,  riesgo:1,   mas:0.15},
};
const CLUB_PARADAS={niveles:['nacional','elite'],mes:8};
// Cómo llega cada uno a la segunda mitad: tras un podio, en racha; tras un abandono, con molestias
const CLUB_FORMA={racha:3,tocado:-8,riesgo:0.05};

// ── Filosofía del club (C9) ────────────────────────────────────────────────
// RC-123 (v118): cada una hace lo que dice, y la Estratégica tiene algo suyo (`aguante`).
const CLUB_FILOSOFIAS={
  montanero:  {label:'Montañero',
    desc:'Los montañeros rinden +5 y todos mejoran en subida. +3 en carreras regionales y nacionales.',
    specBonus:'montanero', raceBonus:['regional','nacional'], sponsorBonus:'material',
    statGrowthKey:'subida', cohesionBonus:2},
  tecnico:    {label:'Técnico',
    desc:'Los técnicos rinden +5 y todos mejoran en bajada. +3 en carreras locales y regionales, y el doble de reportajes.',
    specBonus:'tecnico', raceBonus:['local','regional'], sponsorBonus:'tecnologia',
    statGrowthKey:'bajada', cohesionBonus:0, mediaBonus:2},
  estrategico:{label:'Estratégico',
    desc:'Un 30 % menos de abandonos, cada corredor aguanta dos carreras más al año sin cansarse y +3 de cohesión.',
    specBonus:null, raceBonus:[], sponsorBonus:'nutricion',
    injuryReduction:0.3, aguante:2, cohesionBonus:3},
  comercial:  {label:'Comercial',
    desc:'Cuotas de socios +20 % y sitio para un tercer patrocinador.',
    specBonus:null, raceBonus:[], sponsorBonus:'local',
    socioBonus:1.2, sponsorsMax:3, cohesionBonus:0},
};

// ── Arquetipos de club (T115, v84) ─────────────────────────────────────────
// Antes todos los clubes arrancaban con la misma plantilla, presupuesto y
// cohesión: elegir club no cambiaba nada. Cada arquetipo filtra el pool y fija
// las condiciones de salida.
const CLUB_ARCHETYPES={
  cantera:{     label:'Cantera',
    desc:'Tres jóvenes con poco rodaje y mucho techo. Salarios bajos y presupuesto holgado, pero los resultados tardan.',
    ageMax:26, potential:['alto'],           presupuesto:1100, socios:8,  cohesion:45},
  veteranos:{   label:'Veteranos',
    desc:'Tres corredores hechos. Compiten desde el primer día, pero cobran más y se te van en tres o cuatro temporadas.',
    ageMin:30, potential:['bajo','medio'],   presupuesto:600,  socios:12, cohesion:60},
  equilibrado:{ label:'Equilibrado',
    desc:'Gente de todas las edades.',
    potential:null,                          presupuesto:800,  socios:8,  cohesion:50},
};

// ── Equipo técnico (C11) ────────────────────────────────────────────────────
const CLUB_STAFF_TYPES={
  fisio:      {label:'Fisioterapeuta',icon:'cruz',costMonth:200,
    desc:'Un 40 % menos de abandonos, y cada corredor aguanta una carrera más al año sin cansarse.',
    injuryReduction:0.4, aguante:1},
  entrenador: {label:'Entrenador',   icon:'entrenador',costMonth:300,
    desc:'Quien está en edad de mejorar progresa un 30 % más rápido, y todos rinden +3 en carrera.',
    growthBonus:1.3, perfBonus:3},
  marketing:  {label:'Prensa',       icon:'megafono',costMonth:150,
    desc:'+3 socios al mes. Menos cuanto más grande es el club.',
    sociosPerMonth:3},
  psicologo:  {label:'Psicólogo',    icon:'charla',costMonth:180,
    desc:'+8 de cohesión por temporada, la mitad de conflictos, y lo que le duele al grupo resta la mitad.',
    cohesionBonus:8, menosConflictos:0.5, alivio:0.5},
};
// Obras del club: una vez y para siempre
const CLUB_OBRAS={
  gimnasio:   {icon:'pesas',label:'Gimnasio',    cost:500, desc:'Todos rinden +4 en carrera', perfBonus:4},   // RC-205 (v128): el doble
  clinica:    {icon:'cruz',label:'Clínica',     cost:800, desc:'Un 60 % menos de abandonos, y quien no termina una carrera no arrastra molestias', injuryReduction:0.6, cura:true},
  residencia: {icon:'casa',label:'Residencia',  cost:1200,desc:'Sitio para 8 corredores en vez de 6'},
  marketingHQ:{icon:'megafono',label:'Oficina de prensa',cost:600, desc:'+3 socios al mes. Menos cuanto más grande es el club', sociosPerMonth:3},
};

// ── Pool de patrocinadores de club (C13) ───────────────────────────────────
const CLUB_SPONSORS_POOL=[
  {id:'cs1',name:'TrailShop Local',    cat:'material',  tier:1, monthlyIncome:150,
   objective:'Tres puestos entre los 10 primeros', objKey:'top10x3', duration:1},
  {id:'cs2',name:'Turismo Activo',     cat:'turismo',   tier:1, monthlyIncome:120,
   objective:'Cinco participaciones', objKey:'part5',   duration:1},
  {id:'cs3',name:'NutriTrail',         cat:'nutricion', tier:1, monthlyIncome:100,
   objective:'Ningún abandono',       objKey:'no_dnf',  duration:1},
  {id:'cs4',name:'Brújula Club',        cat:'tecnologia',tier:2, monthlyIncome:280,
   objective:'Un podio',              objKey:'podio1',  duration:2},
  {id:'cs5',name:'Sendero Team',       cat:'material',  tier:2, monthlyIncome:350,
   objective:'Entre los 5 primeros en carrera nacional o élite',objKey:'top5nat',duration:2},
  {id:'cs6',name:'Diputación Foral',   cat:'local',     tier:2, monthlyIncome:400,
   objective:'50 socios o más',       objKey:'socios50',duration:2},
];
// RC-122 (v118): cuántos caben, lo que paga de más el que encaja con tu filosofía y lo que espera el que rescinde
const CLUB_SPONSOR_REGLAS={max:2,repTier2:40,afin:1.2,espera:1};

// v96 · Economía del Club (decisión del 2026-09-15). Cifras medidas con tests/simula-club.js: se
// tocan aquí, nunca en la lógica. RC-07 (v118): la cuota es NETA, lo que queda al club de cada socio
// (con €25 se ganaba dinero desde el primer año y sobraban cientos de miles).
const CLUB_SOCIO_FEE=10;                          // €/socio/mes, ya quitados los gastos
const CLUB_SOCIOS_SOFT_CAP=120;                   // los socios que dan los resultados se reducen al acercarse: a 60, la mitad
const CLUB_SOCIOS_TECHO_MKT=180;                  // RC-25 (v118): lo mismo para los de marketing y la oficina de prensa
const CLUB_SPONSOR_SPLIT={base:0.6,failRep:3};    // 60 % al simular; el 40 % restante solo si se cumple el objetivo
const CLUB_RED_SEASONS_MAX=5;                     // temporadas seguidas cerrando en negativo hasta disolverse
// RC-07 (v118): carreras al año sin cansarse y lo que rinde de menos cada una de más
const CLUB_CANSANCIO={gratis:4,porCarrera:3};
// RC-24 (v118): riesgo de no terminar. Nadie abandonaba nunca: fisio, clínica y «menos lesiones» no servían.
const CLUB_ABANDONO={base:0.02,porKm:0.0008,cansancio:0.03,edad:36,porEdad:0.02,max:0.4};
// RC-07 (v118): reputación por resultados. Cada carrera cuenta una vez, por tu mejor puesto, y su nivel
// tiene techo: ganar la del pueblo no te hace nacional.
const CLUB_REP={gana:3,podio:2,top10:1,techo:{local:25,regional:50,nacional:78,elite:100},max:8};
const CLUB_PLANTILLA={max:6,conResidencia:8,cantera:3,min:2};
// RC-68 (v118): desde los 38 puede avisar de que es su última temporada; a los 42, seguro
const CLUB_RETIRO={38:0.25,39:0.4,40:0.6,41:0.8,42:1};
const CLUB_DECLIVE_EDAD=33;
// RC-74 (v118): el club se despide al llegar a Élite o al acabar esta temporada (Iñigo, 24-12-2026)
const CLUB_ULTIMA_TEMPORADA=15;

// Quien llega al mercado de fichajes sin estar en la lista de arriba (RC-125, v118). Nombres inventados.
const CLUB_NOMBRES={
  nombre:['Eneko','Naia','Ibai','Uxue','Jokin','Garazi','Mattin','Alazne','Telmo','Izaro','Nora','Oihan','Ainara','Bixente','Elaia','Zuriñe','Lander','Maddi'],
  apellido:['Urkiza','Larrondo','Bidegain','Sagastume','Etxegoien','Zabalegi','Garaizar','Berrueta','Ibargoien','Lizaso','Zelaieta','Olaskoaga','Arretxe','Mendiola','Txoperena','Gaztelurrutia'],
};
const CLUB_BIOS={
  montanero:['Sube al monte antes de ir a trabajar.','Donde los demás andan, sigue corriendo.'],
  fondista:['Las carreras cortas le aburren.','Nunca parece tener prisa, y casi nunca se para.'],
  tecnico:['Cuanto peor está el suelo, mejor le va.','Aprendió a bajar persiguiendo ovejas.'],
  todoterreno:['No se queja del recorrido, sea cual sea.','Corre lo que le pongan.'],
};

// ── Cantera juvenil — pool de jóvenes fichables (C12) ────────────────────
const CLUB_YOUTH_POOL=[
  {id:'y1',name:'Mikel Iturbe',   flag:'🇪🇸',spec:'montanero',  age:18,stats:{resistencia:38,velocidad:40,subida:52,bajada:42},salary:60, potential:'alto', personality:'motivado', bio:'Primo de Nere Iturbe. Ganó el campeonato juvenil de Navarra con las zapatillas de ella.'},
  {id:'y2',name:'June Garmendia', flag:'🇪🇸',spec:'fondista',   age:19,stats:{resistencia:45,velocidad:38,subida:40,bajada:38},salary:70, potential:'alto', personality:'motivado', bio:'La hermana pequeña de Iker Garmendia. Viene del cross, y le gana en llano desde los quince.'},
  {id:'y3',name:'Ander Zubiaurre',flag:'🇪🇸',spec:'tecnico',    age:17,stats:{resistencia:35,velocidad:44,subida:38,bajada:55},salary:50, potential:'alto', personality:'rebelde', bio:'Natural en la bajada. Nadie le enseñó.'},
  {id:'y4',name:'Irati Aizpurua', flag:'🇪🇸',spec:'todoterreno',age:20,stats:{resistencia:42,velocidad:42,subida:44,bajada:44},salary:80, potential:'alto', personality:'obediente', bio:'Polivalente. Acabó tercera en su primera carrera senior.'},
  {id:'y5',name:'Oier Etxabe',    flag:'🇪🇸',spec:'montanero',  age:18,stats:{resistencia:36,velocidad:38,subida:58,bajada:40},salary:55, potential:'alto', personality:'perfeccionista', bio:'Escalador nato. Sube como un motor.'},
];

// ── Objetivos de temporada del club (C18) ─────────────────────────────────
// RC-67 (v118): se miran con las cifras del cierre (`f`, de clubSeasonClosing), no antes de pagar
// sueldos y sumar socios. `cabe` dice si tiene sentido pedirlo este año: ni regalado ni imposible.
const CLUB_OBJECTIVES=[
  {id:'subir_nivel',  label:'Subir de nivel de club',
   desc:'Reputación y socios para el siguiente nivel.',
   cabe:d=>{const n=clubSiguienteNivel(d);return !!n&&n.repReq-d.reputacion<=12&&n.sociosReq-d.socios<=15;},
   check:(f,d)=>CLUB_LEVELS.indexOf(clubNivel(f))>(d.nivelInicio??0),   // con el que empezó el año: correr ya sube la reputación
   reward:{rep:6,socios:8}, penalty:{rep:-2}},
  {id:'ganar_circuito',label:'Ganar una carrera',
   desc:'Alguien del club, en el primer puesto.',
   cabe:()=>true,
   check:f=>f.wins>0,
   reward:{rep:4,socios:6}, penalty:{rep:-1}},
  {id:'tres_podios',  label:'Tres podios en la temporada',
   desc:'Contando los de todos sus corredores.',
   cabe:()=>true,
   check:f=>f.podiums>=3,
   reward:{rep:4,socios:5}, penalty:{rep:-2}},
  {id:'socios_30',    label:'Llegar a 30 socios',
   desc:'Contados al cerrar la temporada.',
   cabe:d=>d.socios>=15&&d.socios<30,
   check:f=>f.socios>=30,
   reward:{rep:3,socios:8}, penalty:{rep:-1}},
  {id:'socios_80',    label:'Llegar a 80 socios',
   desc:'Contados al cerrar la temporada.',
   cabe:d=>d.socios>=58&&d.socios<80,
   check:f=>f.socios>=80,
   reward:{rep:4,socios:10}, penalty:{rep:-2}},
  {id:'no_abandono',  label:'Temporada sin abandonos',
   desc:'Al menos cuatro participaciones, y que lleguen todos.',
   cabe:()=>true,
   check:f=>f.participaciones>=4&&f.dnfs===0,
   reward:{rep:3,cohesion:10}, penalty:{rep:-1,cohesion:-5}},
  {id:'presupuesto',  label:'Cerrar en positivo',
   desc:'Con el año pagado, que el presupuesto quede por encima de cero.',
   cabe:d=>d.presupuesto<6000,
   check:f=>f.presupuesto>0,
   reward:{rep:3,socios:3}, penalty:{rep:-3}},
];

// El nivel pide las dos cosas, reputación y socios (v118): los socios no se heredan ni se compran.
const CLUB_LEVELS=[
  {id:'local',    label:'Club Local',    icon:'casa', sociosReq:0,   repReq:0},
  {id:'regional', label:'Club Regional', icon:'temporada', sociosReq:25,  repReq:40},
  {id:'nacional', label:'Club Nacional', icon:'medalla', sociosReq:60,  repReq:70},
  {id:'elite',    label:'Club Élite',    icon:'reputacion', sociosReq:100, repReq:90},
];
// Los tres de siempre. `tope`: hasta dónde llega cada uno (RC-120, v118: el nacional se iba a 100 y no
// se le podía superar). `level` es el nivel con el que empezaron: lo usan los logros.
const CLUB_RIVALES=[
  {name:'Club Montaña Oria',    rep:20,socios:15, level:'local',    tope:55},
  {name:'Pirineos Trail Team',  rep:45,socios:55, level:'regional', tope:75},
  {name:'Euskadi Trail Elite',  rep:75,socios:120,level:'nacional', tope:92},
];
const CLUB_RIVAL_VENTAJA=15;   // reputación de más que tiene que sacarte para intentar llevarse a alguien

// ── Incidentes de rivales (T32, v85) ───────────────────────────────────────
// Los rivales no resuelven eventos como el jugador: sufren incidentes con un
// delta de tiempo y una línea de narración. Deltas positivos = pierden tiempo.
// Los negativos existen para que el pelotón no sea solo un saco de penalización.
// `donde`: el tramo en que puede pasar (tipo de terreno, o 'aid' si acaba en avituallamiento). RC-136 (v120)
const RIVAL_INCIDENTS=[
  {id:'lost',   delta:[90,240], txt:n=>`${n} se ha despistado en una bifurcación`},
  {id:'fall',   delta:[60,150], donde:'descent',txt:n=>`${n} se ha caído en la bajada`},
  {id:'cramp',  delta:[45,120], txt:n=>`${n} se para con calambres`},
  {id:'aid',    delta:[30,80],  donde:'aid',txt:n=>`${n} pierde tiempo en el avituallamiento`},
  {id:'gear',   delta:[25,70],  txt:n=>`${n} se para a recolocarse el material`},
  {id:'help',   delta:[60,120], txt:n=>`${n} se para a ayudar a un corredor`},
  {id:'attack', delta:[-70,-25],txt:n=>`${n} ataca y abre hueco`},
  {id:'surge',  delta:[-50,-20],donde:'climb',txt:n=>`${n} aprieta en la subida`},
];

// ── Fuerza del campo por tier de carrera de club (T21, v83) ────────────────
// Sustituye a la fórmula lineal antigua, en la que ganar en élite era
// aritméticamente imposible con el tope de perf en 98.
// mean = rendimiento del rival medio de ese tier.
// k    = dispersión del campo. Cuanto más bajo, más apretado está el nivel y
//        más hay que destacar para ganar.
const CLUB_TIER_FIELD={
  local:    {rivals:18,  mean:52, k:9},
  regional: {rivals:35,  mean:62, k:7},
  nacional: {rivals:70,  mean:70, k:5.5},
  elite:    {rivals:110, mean:78, k:4},
};

// RC-119 (v118): por orden de fecha, que es como se corren. `perfil` manda en qué piernas pesan y a
// quién favorece: la bajada pesaba igual en un kilómetro vertical que en todo lo demás.
const CLUB_PERFILES={
  vertical:{label:'Vertical',pesos:{resistencia:0.3, velocidad:0.15,subida:0.5, bajada:0.05},bono:{montanero:4,todoterreno:1}},
  tecnica: {label:'Técnica', pesos:{resistencia:0.25,velocidad:0.2, subida:0.2, bajada:0.35},bono:{tecnico:4,todoterreno:2}},
  larga:   {label:'Larga',   pesos:{resistencia:0.5, velocidad:0.1, subida:0.25,bajada:0.15},bono:{fondista:4,montanero:1,todoterreno:1}},
  mixta:   {label:'Mixta',   pesos:{resistencia:0.35,velocidad:0.2, subida:0.25,bajada:0.2}, bono:{todoterreno:4,montanero:1,fondista:1,tecnico:1}},
};
const CLUB_RACES=[
  {id:'clr1', name:'Trail Local de Primavera',location:'Navarra',  km:  21, month:4, cost:0,  tier:'local',    perfil:'mixta',    prize:300,  repReq:0,  sociosReq:0,  desc:'Carrera de club. Ambiente familiar.'},
  {id:'clr10',name:'Maratón de Harrigorri Open',location:'País Vasco',      km:  42, month:5, cost:150,tier:'elite',    perfil:'tecnica',  prize:2500, repReq:80, sociosReq:80, desc:'La carrera más mítica del País Vasco. Pocas plazas de club.'},
  {id:'clr2', name:'Circuito del Norte de Trail',location:'Navarra',      km:  28, month:5, cost:80, tier:'regional', perfil:'tecnica',  prize:600,  repReq:15, sociosReq:0,  desc:'Circuito con varios clubes del norte.'},
  {id:'clr3', name:'Vertical de la Cruz',location:'País Vasco',       km:  12, month:6, cost:60, tier:'regional', perfil:'vertical', prize:400,  repReq:15, sociosReq:0,  desc:'Vertical de referencia. Sube sin parar.'},
  {id:'clr9', name:'Campeonato Nacional de Trail',location:'Itinerante',km:  60,month:6, cost:200,tier:'elite',    perfil:'larga',    prize:3000, repReq:70, sociosReq:60, desc:'Lo más alto del trail nacional.'},
  {id:'clr4', name:'Ultra de la Sierra Verde',location:'Navarra',              km:  50, month:7, cost:120,tier:'nacional',  perfil:'larga',    prize:1200, repReq:45, sociosReq:30, desc:'Ultra exigente. No todos los que salen llegan.'},
  {id:'clr5', name:'Vuelta al Pico Agudo',location:'País Vasco',        km:  35, month:8, cost:90, tier:'regional', perfil:'mixta',    prize:700,  repReq:25, sociosReq:15, desc:'Un clásico de los de aquí. Mucho desnivel.'},
  {id:'clr6', name:'Copa de Clubes Trail',location:'País Vasco', km:  42, month:9, cost:0,  tier:'regional', perfil:'larga',    prize:800,  repReq:30, sociosReq:20, desc:'La que se corre contra los clubes de al lado. La misma que corrías tú.'},
  {id:'clr7', name:'Maratón de Montaña',location:'Pirineo navarro',       km:  44, month:10,cost:100,tier:'nacional',  perfil:'mixta',    prize:1500, repReq:45, sociosReq:30, desc:'Nacional. Se nota quién ha entrenado en verano.'},
  {id:'clr8', name:'Kilómetro Vertical Otoño',location:'País Vasco',  km:  8,  month:11,cost:50, tier:'local',    perfil:'vertical', prize:200,  repReq:0,  sociosReq:0,  desc:'Cierre de temporada. Corto pero letal.'},
];

// ── Eventos del club ───────────────────────────────────────────────────────
// RC-69 (v118): todo lo que hace una opción está en sus campos y la pantalla los pinta todos. Quién es
// se decide al crear el evento (clubPreparaEvento): {quien}, {otro}, {nuevo}, {edad} y {patro}.
//   repDelta · sociosDelta · cohesionDelta · cost · income · sueldo (€/mes a {quien}) · seVa ({quien} se
//   va) · entra ({nuevo} ficha) · dejaPatro ({patro} se va) · recorte (parte del staff que no se paga este
//   año) · abre (carrera que se puede correr este año aunque no llegues)
// `pide`: lo que hace falta para que venga a cuento. `tipo`: conflicto (el psicólogo los reduce) y
// medios (la filosofía Técnica atrae el doble).
const CLUB_EVENTS=[
  {id:'cle1', title:'Un socio organiza un taller de nutrición para el club',
   options:[{text:'Apoyarlo y pagar la comida',repDelta:2,sociosDelta:3,cohesionDelta:3,cost:60},{text:'Dejarle hacer sin implicarte',sociosDelta:1}]},
  {id:'cle2', title:'El ayuntamiento os cede un local para entrenar, si lo arregláis',
   options:[{text:'Aceptar y acondicionarlo',repDelta:4,cost:200,sociosDelta:5},{text:'Rechazarlo: ahora no hay recursos',repDelta:-1}]},
  {id:'cle3', title:'{nuevo}, de {edad} años, quiere correr con vosotros', pide:'sitio',
   options:[{text:'Ficharle',repDelta:1,entra:true},{text:'Decirle que ahora no hay hueco'}]},
  {id:'cle4', title:'Hay tensión entre {quien} y {otro}', tipo:'conflicto', pide:'dos',
   options:[{text:'Llevártelos a cenar y mediar',repDelta:1,cohesionDelta:6,cost:70},{text:'Que lo arreglen entre ellos',cohesionDelta:-5,sociosDelta:-1}]},
  {id:'cle5', title:'Os invitan a una carrera benéfica',
   options:[{text:'Ir y pagar los dorsales del club',repDelta:3,sociosDelta:4,cost:80},{text:'No podéis permitíroslo este año',repDelta:-1}]},
  {id:'cle6', title:'Una tienda del pueblo quiere su logo en vuestra camiseta',
   options:[{text:'Aceptar',repDelta:1,income:300},{text:'Dejar la camiseta limpia',repDelta:2}]},
  {id:'cle7', title:'Una revista de trail quiere hacer un reportaje sobre el club', tipo:'medios',
   options:[{text:'Abrirles la puerta',repDelta:4,sociosDelta:6,cohesionDelta:-2},{text:'Aún no estáis para fotos',cohesionDelta:2}]},
  {id:'cle8', title:'{quien} tiene una oferta de otro club', tipo:'conflicto', pide:'sobra',
   options:[{text:'Subirle el sueldo para que se quede',repDelta:1,sueldo:50},{text:'Dejarle ir',repDelta:-2,seVa:true}]},

  // Cohesión baja
  {id:'cle_tension1', title:'{quien} y {otro} han dejado de hablarse', tipo:'conflicto', pide:'dos', maxCohesion:34,
   options:[
     {text:'Reunión de equipo, con alguien de fuera',repDelta:1,cohesionDelta:12,cost:150},
     {text:'Esperar a que se les pase',cohesionDelta:-5},
   ]},
  {id:'cle_tension2', title:'El ambiente en los entrenos es muy malo. Nadie habla.', tipo:'conflicto', maxCohesion:34,
   options:[
     {text:'Llevaros a todos un fin de semana al monte',repDelta:2,cohesionDelta:15,cost:200},
     {text:'Seguir como si nada: aquí se viene a correr',repDelta:-1,cohesionDelta:-3},
   ]},
  {id:'cle_tension3', title:'{quien} dice que así no corre más', tipo:'conflicto', pide:'sobra', maxCohesion:30,
   options:[
     {text:'Escuchar, y pagarle unos días fuera',repDelta:1,cohesionDelta:10,cost:120},
     {text:'Decirle que es su responsabilidad presentarse',repDelta:-2,cohesionDelta:-4,seVa:true},
   ]},

  // Cohesión alta
  {id:'cle_buena1', title:'El buen ambiente se comenta: {nuevo}, de {edad} años, pregunta si hay sitio', pide:'sitio', minCohesion:70,
   options:[
     {text:'Que venga',repDelta:2,entra:true},
     {text:'Ahora mismo no hay hueco'},
   ]},
  {id:'cle_buena2', title:'Un medio deportivo quiere contar cómo os lleváis tan bien', tipo:'medios', minCohesion:70,
   options:[
     {text:'Aceptar',repDelta:5,sociosDelta:8},
     {text:'Preferís pasar desapercibidos',cohesionDelta:2},
   ]},

  // Reputación alta
  {id:'cle_rep1', title:'La federación os invita este año al Campeonato Nacional de Trail', pide:'sin_nacional', minRep:50,
   options:[
     {text:'Aceptar la plaza',repDelta:3,cost:300,abre:'clr9'},
     {text:'Todavía no estáis para eso',repDelta:-1},
   ]},
  {id:'cle_rep2', title:'Una empresa tecnológica quiere usar vuestra imagen este año', minRep:55,
   options:[
     {text:'Firmar',repDelta:1,income:600},
     {text:'Decir que no: el club no es un anuncio',cohesionDelta:4},
   ]},

  // Sin dinero
  {id:'cle_crisis1', title:'El club no llega a fin de mes', maxPresupuesto:500,
   options:[
     {text:'Organizar una carrera popular: os deja a todos reventados',repDelta:2,income:800,sociosDelta:3,cohesionDelta:-6},
     {text:'Pedir ayuda al ayuntamiento',income:400},
     {text:'Recortar el sueldo del equipo técnico este año',repDelta:-1,cohesionDelta:-4,recorte:0.4},
   ]},
  {id:'cle_crisis2', title:'{patro} amenaza con marcharse si no hay resultados', pide:'patro', maxPresupuesto:600,
   options:[
     {text:'Prometer resultados y apretar a la plantilla',cohesionDelta:-3},
     {text:'Dejarles ir',repDelta:-1,cohesionDelta:3,dejaPatro:true},
   ]},
];
// Clona el esquema completo de una carrera real de RACES_DB (segs, km, desnivel,
// weather_risk, tier, etc.) para evitar mantener a mano un segundo dataset de
// tramos que pueda desincronizarse del esquema real (CR-07).
const EXCLUSIVE_CLUB_RACE=(()=>{
  // T139 (v91): si el id desaparece de RACES_DB, el spread de un undefined dejaba
  // la carrera exclusiva sin tramos, sin km y sin desnivel, y el fallo solo se veía
  // al entrar en ella. Mejor que se note al cargar.
  const template=RACES_DB.find(r=>r.id==='julio'); // Maratón Alpino de la Meseta, 42K nacional
  if(!template)console.error('EXCLUSIVE_CLUB_RACE: no existe la carrera plantilla «julio» en RACES_DB');
  return {
    ...template,
    id:'copa_clubes',
    name:'Copa de Clubes Trail',location:'País Vasco',tier:'regional',
    type:'42K exclusiva',
    desc:'Carrera exclusiva para miembros con alta reputación en su club. Van los mejores, y no se paga inscripción.',
    month:9,monthName:'Septiembre',quarter:3,
    cost:0,prize:300,reqRanking:999,
  };
})();
const TRAINING_EVENTS_POOL=[
  {id:'revelation', prob:0.12, type:'good',
   title:'Algo hace clic',
   desc:'Semanas con lo mismo y hoy, sin saber por qué, sale solo.',
   effMult:1.4},
  {id:'plateau',    prob:0.14, type:'bad',
   title:'Estancamiento',
   desc:'Otra vez el mismo bloque, y los mismos tiempos.',
   effMult:0.6, racha:2},   // A-40 (v121): pide repetir bloque
  {id:'group_run',  prob:0.15, type:'good',
   title:'Entreno en grupo',
   desc:'Te cruzas con tres corredores locales y entrenáis juntos. Nadie quiere ser el primero en aflojar.',
   effMult:1.3},
  {id:'veteran',    prob:0.10, type:'good',
   title:'Consejo de un veterano',
   desc:'En la tirada larga te cruzas con un corredor experimentado. Entrena una hora contigo y te enseña a mirar dos pasos por delante.',
   statBonus:{bajada:2}, effMult:1.0},
  {id:'heat_week',  prob:0.10, type:'bad',
   title:'Semana de calor extremo',
   desc:'A las ocho ya hace calor. Entrenas igual, y rinde menos.',
   effMult:0.7, trimestres:[2,3]},   // A-40 (v121): salía en enero
  {id:'minor_tweak',prob:0.10, type:'bad',
   title:'Molestia en el entreno',
   desc:'Un pinchazo en una serie. Paras dos días: baja la carga y el bloque rinde menos.',
   effMult:0.8, loadMod:-6},
  {id:'flow_state', prob:0.09, type:'good',
   title:'Una semana buena',
   desc:'Todo sale a la primera. No preguntas por qué.',
   effMult:1.25},
  {id:'illness',    prob:0.08, type:'bad',
   title:'Virus pasajero',
   desc:'Un resfriado a mitad del bloque te corta el ritmo. Dos días en cama, el resto recuperándote.',
   effMult:0.5},
  {id:'gear_test',  prob:0.07, type:'good',
   title:'Zapatillas de prueba',
   desc:'Una marca te manda un par, sin compromiso. Agarran.',
   statBonus:{velocidad:1,bajada:1}, effMult:1.0},
  {id:'bad_weather_week',prob:0.05,type:'bad',
   title:'Semana de lluvia continua',
   desc:'Llueve sin parar. Las zapatillas no se secan de un día para otro.',
   effMult:0.75},
];

// ══════════════════════════════════════
//  EVENTOS ECONÓMICOS MENSUALES
// ══════════════════════════════════════
const MONTHLY_EVENTS_POOL=[
  {id:'surplus',  title:'Te han sobrado €50 este mes',  options:[
    {text:'Ahorrar',                effect:'save',     value:50},
    {text:'Calcetines técnicos: cuestan €30', effect:'gear',    value:20, statBonus:{bajada:1}},
    {text:'Un masaje: cuesta €40', effect:'massage', value:10, loadRedux:8},
    {text:'Una caja de geles: cuesta €25', effect:'gels',    value:25, statBonus:{nutricion:1}},
  ]},
  {id:'bonus',    title:'Te llega un premio de €80 de una carrera antigua', options:[
    {text:'Ahorrar',                effect:'save',     value:80},
    {text:'Un estudio de la pisada: cuesta €60', effect:'gait', value:20, statBonus:{velocidad:1}},
    {text:'Una semana en altura: cuesta los €80', effect:'altitude', value:0, statBonus:{subida:2,resistencia:1}},
  ]},
  {id:'expense',  title:'Se te ha roto material y toca reponer', options:[
    {text:'Material básico',   effect:'basic',   value:-30},
    {text:'Material técnico', effect:'tech',    value:-80, statBonus:{velocidad:1}},
  ]},

  // ── 10 NUEVOS EVENTOS ──────────────────────────────────────
  {id:'rival_run', title:'Te cruzas con un rival conocido entrenando en el monte', options:[
    {text:'Salir a correr juntos: aprieta más que tú', value:0, statBonus:{subida:2}, loadAdd:6},
    {text:'Charlar un rato y seguir tu plan',              value:0, statBonus:{mental:2}},
    {text:'Levantar la mano y seguir',                             value:0},
  ]},
  {id:'bad_weather', title:'Semana de temporal: no se puede salir al monte', options:[
    {text:'Rocódromo y gimnasio',    value:-30, statBonus:{resistencia:1}},
    {text:'Descansar, qué remedio',     value:0,   loadRedux:14},
    {text:'Salir bajo la lluvia', value:0, statBonus:{resistencia:2,mental:-2}},
  ]},
  {id:'local_media', title:'La radio del pueblo quiere entrevistarte', options:[
    {text:'Dar la entrevista', value:0, statBonus:{mental:3}, followers:150},
    {text:'Decir que no y salir a entrenar',           value:0, statBonus:{velocidad:1}},
  ]},
  {id:'friend_race', title:'Un amigo te arrastra a una popular del pueblo el domingo', options:[
    {text:'Correrla, sin mirar el reloj',  value:-15, statBonus:{velocidad:2}, loadAdd:8},
    {text:'Ir a animar',                    value:0,   statBonus:{mental:2}},
    {text:'Seguir con el plan',                             value:0},
  ]},
  {id:'volunteer',  title:'El club necesita voluntarios para una carrera local', requiresClub:true, options:[
    {text:'Echar una mano',  value:0, statBonus:{mental:4}},
    {text:'Este fin de semana no puedes',               value:0},
  ]},
  {id:'medical_check', title:'La federación te pide una revisión médica', options:[
    {text:'La básica, que es gratis',                                  value:0},
    {text:'La completa: te mandan aflojar',                 value:-60, loadRedux:15},
  ]},
  {id:'training_camp', title:'Una semana de entreno en el Pirineo: quedan dos plazas', options:[
    {text:'Apuntarse',   value:-110, statBonus:{subida:4,resistencia:2}},
    {text:'Este mes no',                value:0},
  ]},
  {id:'gear_deal', title:'Rebajas de material: 48 horas', options:[
    {text:'Zapatillas de montaña',              value:-40,  statBonus:{bajada:1}},
    {text:'Mochila de agua',        value:-55,  statBonus:{resistencia:1,nutricion:1}},
    {text:'No te hace falta',             value:0},
  ]},
  {id:'strained_ankle', title:'Un tobillo tocado al bajar por la canal', options:[
    {text:'Parar unos días',           value:0, loadRedux:10},
    {text:'Seguir entrenando, con cuidado',    value:0, loadAdd:8},
  ]},
  {id:'podium_party', title:'Cena en el club: un compañero ha subido al podio', requiresClub:true, options:[
    {text:'Ir, y volver tarde',  value:0, statBonus:{mental:3}, loadAdd:5},
    {text:'Quedarte en casa',    value:0, loadRedux:5},
  ]},
  // ── Eventos extra positivos ──
  {id:'old_friend', title:'Te encuentras con un antiguo compañero de club', options:[
    {text:'Salir a correr juntos como antes', value:0, statBonus:{mental:3,velocidad:1}, loadAdd:6},
    {text:'Tomar algo y ponerse al día',   value:0, statBonus:{mental:4}},
  ]},
  {id:'local_win', title:'Ganas la popular del pueblo sin tenerla en el plan', options:[
    {text:'Aceptar el trofeo y la camiseta',  value:10, statBonus:{mental:3}, followers:100},
    {text:'Dárselo al segundo, que es de allí', value:0,  statBonus:{mental:5}},
  ]},
  {id:'trail_doc', title:'Un canal de trail quiere grabarte entrenando', options:[
    {text:'Dejar que vengan',   value:0, statBonus:{mental:2}, followers:250},
    {text:'Hoy no',      value:0},
  ]},
  {id:'good_sleep', title:'Una semana floja, y el cuerpo lo agradece', options:[
    {text:'Alargarla unos días',       value:0, loadRedux:12},
    {text:'Meter una sesión más',  value:0, statBonus:{velocidad:2}, loadAdd:8},
  ]},
  {id:'club_sponsor', title:'El club consigue un pequeño patrocinador y hay dinero extra', requiresClub:true, options:[
    {text:'Quedarte tu parte',             value:40},
    {text:'Donarlo al fondo de material', value:0, statBonus:{mental:3}},
  ]},
  {id:'mountain_hike', title:'Fin de semana de monte con la familia, andando', options:[
    {text:'Desconectar del todo',            value:0, statBonus:{mental:5}, loadRedux:8},
    {text:'Llevarlos por un tramo de la próxima carrera', value:0, statBonus:{bajada:1,subida:1}},
  ]},
  {id:'physio_advice', title:'Tu fisio te ha visto algo en la pisada', requiresFisio:true, options:[
    {text:'Hacer los ejercicios que te manda', value:0, statBonus:{resistencia:1}, loadRedux:10},
    {text:'Pedirle una sesión entera', value:-35, loadRedux:18},
  ]},
  {id:'challenge_accepted', title:'Un seguidor te reta a batir su tiempo en una cuesta', options:[
    {text:'Aceptar el reto',   value:0, statBonus:{velocidad:2}, loadAdd:10, followers:150},
    {text:'Dejarlo estar',          value:0},
  ]},
  // ── Eventos de club con reputación ──
  {id:'club_president',  title:'El presidente del club quiere que corras la Copa de Clubes el año que viene', requiresClub:true, options:[
    {text:'Aceptar: te guardan plaza en septiembre, sin inscripción',  value:0, statBonus:{mental:2}, clubRepDelta:12, addChampionship:true},
    {text:'Decirle que no te encaja',               value:0, clubRepDelta:-8},
  ]},
  {id:'companion_advice', title:'Tu compañero de club te pide consejo antes de su primera ultra', requiresClub:true, options:[
    {text:'Dedicarle una tarde entera', value:0, statBonus:{mental:4}, clubRepDelta:10},
    {text:'Dos mensajes por el móvil',        value:0, statBonus:{mental:2}, clubRepDelta:4},
    {text:'Ahora no tienes tiempo',                                      value:0, clubRepDelta:-3},
  ]},
  {id:'club_gear_discount', title:'El club ha conseguido un descuento en material', requiresClub:true, options:[
    {text:'Unas zapatillas nuevas', value:-25, statBonus:{bajada:2}, clubRepDelta:5},
    {text:'Las tuyas aún aguantan',                            value:0},
  ]},
  {id:'club_conflict', title:'Dos del club han discutido y te piden que medies', requiresClub:true, options:[
    {text:'Sentarte con los dos',   value:0, statBonus:{mental:3}, clubRepDelta:12},
    {text:'Quedarte al margen',                value:0, clubRepDelta:-2},
    {text:'Darle la razón a uno', value:0, clubRepDelta:-6},
  ]},
  {id:'companion_race', title:'Tu compañero de club corre su primera carrera contigo este fin de semana', requiresClub:true, options:[
    {text:'Correr a su ritmo los primeros km',     value:0, statBonus:{mental:5}, clubRepDelta:8, loadAdd:4},
    {text:'Salir a tu ritmo',                value:0},
  ]},
  {id:'club_training_camp', title:'El club organiza una semana de entreno en la sierra', requiresClub:true, options:[
    {text:'Ir la semana entera', value:-30, statBonus:{subida:3,mental:4}, clubRepDelta:10, loadAdd:12},
    {text:'Ir solo el fin de semana',                value:-10, statBonus:{mental:2}, clubRepDelta:5, loadAdd:5},
    {text:'Esta vez no puedes',                                                    value:0, clubRepDelta:-2},
  ]},
  // ── Eventos de trabajo (2b) ──────────
  {id:'work_audit', title:'Semana de auditoría en el trabajo', requiresWork:true, options:[
    {text:'Quedarte hasta que haga falta',  value:0, loadAdd:15},
    {text:'Pedirte un día sin sueldo', value:-20},
  ]},
  {id:'work_overtime', title:'Tu jefe te ofrece horas extra este mes', requiresWork:true, options:[
    {text:'Aceptar', value:40, loadAdd:18},
    {text:'Decirle que no', value:0},
  ]},
  {id:'work_congrats', title:'Tu empresa ha tenido un buen trimestre, y reparte', requiresWork:true, options:[
    {text:'Guardarlo', value:30},
    {text:'Invertirlo en material técnico', value:10, statBonus:{bajada:1}},
  ]},
];

// RC-10 (v125): costaba €2.500 y daba €300 al mes (600 con empleado): se pagaba en nueve meses y desde ahí sobraba el dinero.
// `bruto` es lo que da con empleado, antes de pagarle.
const MARCA={coste:2500,solo:90,bruto:840,empleado:700};
const PRE_RACE_NUTRITION=[
  // RC-11 (v125): legsBonus. La energía sobra casi siempre; lo que decide son las piernas
  {id:'pasta',    label:'Pasta / arroz',          energyBonus:8,  legsBonus:3, reqYear:1, cost:5,
   desc:'Lo de siempre, en el restaurante del hotel.'},
  {id:'ayuno',    label:'Salir en ayunas',       energyBonus:-5, reqYear:1, cost:0,
   desc:'Sin desayuno. Sales con 5 menos de energía, pero gastas un 10 % menos en carrera (a ritmo Conservar no se nota). A cambio, un 8 % más de sed.'},
  {id:'nada',     label:'Lo que haya',          energyBonus:0,  reqYear:1, cost:0,
   desc:'Cenas lo que hay en casa. Ni suma ni resta.'},
  {id:'pro',      label:'Cena y desayuno medidos',           energyBonus:15, legsBonus:6, reqYear:3, cost:0,   // RC-176 (v119): año 3 y patrocinador de nutrición, siempre
   desc:'Todo pesado la víspera. Sales por encima de lo normal (el tope es 110).',
   reqNutSponsor:true,
   yearCosts:{3:15, 4:20, 5:25, 6:30}},
];

const DROPBAG_OPTIONS=[
  {id:'geles',   label:'Tres geles más',    desc:'+25 energía en el avituallamiento', effect:'energy', value:25, cost:0},
  {id:'agua',    label:'Bidón extra',         desc:'+30 hidratación en el avituallamiento',        effect:'hydration', value:30, cost:0},
  {id:'ropa',    label:'Chaqueta',desc:'Con ella puesta, una tormenta no te obliga a parar para protegerte, y el frío no te frena', effect:'weather', value:0, cost:0},
  {id:'zapatillas',label:'Zapatillas de cambio',desc:'+10 piernas en el avituallamiento',            effect:'legs', value:10, cost:0},
  {id:'comida',  label:'Comida de verdad',  desc:'+40 energía y algo de piernas (según tu Nutrición), pero +1 min en el avituallamiento',effect:'energy_slow', value:40, cost:0},
];
// T46 (v88): 999 era un centinela sin nombre — "resto de temporada", no 999
// carreras. Se lee en race.js (aplicación de lesión y descuento de fisio) y en
// devmode.js. Cualquier lógica que compare injuryRacesLeft debe contemplarlo.
const INJURY_BLOCK_SEASON=999;
const INJURY_TYPES={
  tendinitis:{
    label:'Tendinitis',
    desc:'Inflamación en el tendón. Puedes correr, pero saldrás tocando fondo.',
    statPenalty:{bajada:-5,velocidad:-2},
    canRace:true,
    racesBlocked:0,
    nextRaceStats:{energy:75,legs:65,hydration:80},
    fisioDiscount:0.5,
  },
  rotura:{
    label:'Rotura de fibras',
    desc:'Rotura muscular grave. Toca parar.',
    statPenalty:{velocidad:-6,resistencia:-4,mental:-2},
    canRace:false,
    racesBlocked:2,
    nextRaceStats:{energy:70,legs:58,hydration:80},   // RC-80 (v125): eran 55/45/70 y no se usaban. Ya te has perdido dos carreras
    fisioDiscount:0.4,
  },
  fractura:{
    label:'Fractura de estrés',
    desc:'Un hueso no se entrena. Puede que se te vaya la temporada.',
    statPenalty:{resistencia:-9,subida:-5,mental:-4,velocidad:-3},
    canRace:false,
    racesBlocked:INJURY_BLOCK_SEASON, // T46 (v88): centinela = resto de temporada, no 999 carreras
    nextRaceStats:{energy:60,legs:50,hydration:75},
    fisioDiscount:0.3,
  },
};

// ══════════════════════════════════════
const SCREENS_WITH_TABS=['seasonStart','calendar','sponsors','training','betweenRace','seasonBalance','betweenManage','manana','preRace','preRacePrep','segment','aid','raceResult','expresSeasonStart','expresCalendar','expresSponsors','expresPrep','expresPreRacePrep','expresSeasonBalance','coachHome','coachTraining','coachCalendar','coachTrainingReaction','coachEvent','coachPreRace','coachManana','coachSponsors','clubSetup','canicrossHub','canicrossSeasonBalance','proteHub'];
const RACE_SCREENS=['manana','preRace','segment','aid','raceResult','midRaceEvent'];

// ── CANICROSS ──────────────────────────────────────────
// Rediseño de Canicross, paso 2 (TG-Diseno-Canicross § 4.12): perfiles FIJOS escritos a mano,
// una identidad por carrera que se puede aprender (antes cnGenerateSegs() los generaba en cada
// salida, todos con la misma secuencia). `month` es el mes del calendario (10…3), como antes;
// el diseño usaba el índice 0-5, que es CN_MONTHS.indexOf(month). Nuevos y aún sin usar:
// `refPace` (s/km del trazado, paso 3), `tempBase` (°C, paso 5) y `surface` por tramo
// (pista · tierra · piedra · hierba · barro · nieve; pasos 5 y 8 del diseño).
const CN_MONTHS=[10,11,12,1,2,3];
const CN_MONTH_NAMES={10:'Octubre',11:'Noviembre',12:'Diciembre',1:'Enero',2:'Febrero',3:'Marzo'};
const CANICROSS_RACES=[
  {id:'cn_otono',      name:'Popular de Otoño',               location:'Navarra',   km:6,  month:10, monthName:'Octubre',   tier:1, prize:100, cost:15, refPace:228, tempBase:13,
    segs:[{km:1.5,type:'flat',gain:5,surface:'pista',name:'Salida entre hayas'},{km:1.6,type:'climb',gain:70,surface:'tierra',name:'Cuesta del hayedo'},
          {km:1.4,type:'descent',gain:-60,surface:'hierba',name:'Prado de bajada'},{km:1.5,type:'flat',gain:-15,surface:'pista',name:'Recta del molino'}]},
  {id:'cn_bienvenida', name:'Canicross de Bienvenida',        location:'Asturias',  km:7,  month:10, monthName:'Octubre',   tier:1, prize:120, cost:20, refPace:232, tempBase:12,
    segs:[{km:1.8,type:'flat',gain:10,surface:'tierra',name:'Senda del río'},{km:1.5,type:'climb',gain:85,surface:'barro',name:'Repecho embarrado'},
          {km:1.2,type:'flat',gain:5,surface:'hierba',name:'Campa de las vacas'},{km:1.2,type:'descent',gain:-80,surface:'tierra',name:'Bajada del castañar'},
          {km:1.3,type:'flat',gain:-20,surface:'pista',name:'Meta en el pueblo'}]},
  {id:'cn_forestal',   name:'Trofeo Forestal',                location:'Soria',     km:8,  month:11, monthName:'Noviembre', tier:1, prize:140, cost:20, refPace:226, tempBase:7,
    segs:[{km:2.0,type:'flat',gain:5,surface:'pista',name:'Pista del pinar'},{km:1.6,type:'climb',gain:70,surface:'tierra',name:'Subida de las setas'},
          {km:1.8,type:'flat',gain:10,surface:'tierra',name:'Cortafuegos'},{km:1.4,type:'descent',gain:-65,surface:'piedra',name:'Pedregal'},
          {km:1.2,type:'flat',gain:-20,surface:'pista',name:'Recta del aserradero'}]},
  {id:'cn_nocturna',   name:'Nocturna de Linternas',          location:'Cantabria', km:9,  month:11, monthName:'Noviembre', tier:2, prize:200, cost:30, refPace:240, tempBase:6,
    segs:[{km:1.6,type:'flat',gain:0,surface:'pista',name:'Salida con frontales'},{km:2.0,type:'climb',gain:120,surface:'tierra',name:'Subida a oscuras'},
          {km:1.5,type:'flat',gain:10,surface:'hierba',name:'Collado de las linternas',aid:true},{km:2.1,type:'descent',gain:-110,surface:'barro',name:'Bajada resbaladiza'},
          {km:1.8,type:'flat',gain:-20,surface:'pista',name:'Recta iluminada'}]},
  {id:'cn_montseny',   name:'Canicross del Macizo',         location:'Cataluña',  km:7,  month:12, monthName:'Diciembre', tier:1, prize:130, cost:20, refPace:234, tempBase:4,
    segs:[{km:1.4,type:'flat',gain:5,surface:'tierra',name:'Salida del encinar'},{km:1.8,type:'climb',gain:95,surface:'piedra',name:'Subida de la riera'},
          {km:1.6,type:'descent',gain:-70,surface:'tierra',name:'Bajada del castañar'},{km:2.2,type:'flat',gain:-30,surface:'pista',name:'Pista de vuelta'}]},
  {id:'cn_tramuntana', name:'Canicross de la Sierra del Norte',  location:'Mallorca',  km:10, month:12, monthName:'Diciembre', tier:2, prize:220, cost:35, refPace:244, tempBase:10,
    segs:[{km:1.8,type:'flat',gain:10,surface:'pista',name:'Salida del olivar'},{km:2.2,type:'climb',gain:150,surface:'piedra',name:'Camí de pedra en sec'},
          {km:1.6,type:'flat',gain:10,surface:'piedra',name:'Bancales',aid:true},{km:2.0,type:'descent',gain:-130,surface:'piedra',name:'Bajada de la costera'},
          {km:2.4,type:'flat',gain:-40,surface:'tierra',name:'Recta del torrente'}]},
  {id:'cn_guadarrama', name:'Canicross de la Sierra Fría',           location:'Madrid',    km:8,  month:1,  monthName:'Enero',     tier:1, prize:150, cost:25, refPace:236, tempBase:2,
    segs:[{km:1.6,type:'flat',gain:0,surface:'pista',name:'Salida por la pista'},{km:1.8,type:'climb',gain:95,surface:'tierra',name:'Repecho de los canchos'},
          {km:1.4,type:'flat',gain:10,surface:'tierra',name:'Llano del pinar'},{km:1.7,type:'descent',gain:-80,surface:'piedra',name:'Bajada suelta'},
          {km:1.5,type:'flat',gain:-25,surface:'pista',name:'Recta de meta'}]},
  {id:'cn_volcanic',   name:'Canicross de los Volcanes',             location:'Cataluña',  km:7,  month:1,  monthName:'Enero',     tier:1, prize:120, cost:20, refPace:230, tempBase:4,
    segs:[{km:1.5,type:'flat',gain:5,surface:'tierra',name:'El hayedo'},{km:1.4,type:'climb',gain:80,surface:'tierra',name:'El cráter'},
          {km:1.3,type:'descent',gain:-70,surface:'tierra',name:'Bajada de greda'},{km:2.8,type:'flat',gain:-15,surface:'pista',name:'Vuelta por los campos'}]},
  {id:'cn_moncayo',    name:'Canicross del Monte Cano',              location:'Zaragoza',  km:9,  month:2,  monthName:'Febrero',   tier:2, prize:200, cost:30, refPace:246, tempBase:1,
    segs:[{km:1.5,type:'flat',gain:10,surface:'pista',name:'Salida del santuario'},{km:2.2,type:'climb',gain:160,surface:'nieve',name:'Subida al collado'},
          {km:1.4,type:'flat',gain:10,surface:'nieve',name:'Hayedo de arriba',aid:true},{km:2.0,type:'descent',gain:-140,surface:'piedra',name:'Bajada de las canales'},
          {km:1.9,type:'flat',gain:-40,surface:'tierra',name:'Recta del agua'}]},
  {id:'cn_copa',       name:'Copa Nacional de Canicross',       location:'Itinerante',km:10, month:2,  monthName:'Febrero',   tier:3, prize:400, cost:50, refPace:238, tempBase:5,
    segs:[{km:2.0,type:'flat',gain:5,surface:'pista',name:'Salida rápida'},{km:1.8,type:'climb',gain:110,surface:'tierra',name:'Muro de la Copa'},
          {km:2.2,type:'flat',gain:10,surface:'hierba',name:'Circuito de praderas',aid:true},{km:1.8,type:'descent',gain:-100,surface:'tierra',name:'Bajada técnica'},
          {km:2.2,type:'flat',gain:-25,surface:'pista',name:'Recta final'}]},
  {id:'cn_benasque',   name:'Canicross del Valle Alto',    location:'Huesca',    km:12, month:3,  monthName:'Marzo',     tier:3, prize:300, cost:40, refPace:252, tempBase:3,
    segs:[{km:2.0,type:'flat',gain:10,surface:'pista',name:'Salida del valle'},{km:2.4,type:'climb',gain:180,surface:'nieve',name:'Subida a la cabaña'},
          {km:2.0,type:'flat',gain:15,surface:'nieve',name:'Llano de la cabaña',aid:true},{km:2.2,type:'descent',gain:-170,surface:'piedra',name:'Bajada de la morrena'},
          {km:1.6,type:'climb',gain:60,surface:'tierra',name:'Último repecho'},{km:1.8,type:'flat',gain:-50,surface:'pista',name:'Recta del río'}]},
  {id:'cn_campeonato', name:'Campeonato Nacional de Canicross', location:'Itinerante',km:12, month:3,  monthName:'Marzo',     tier:4, prize:600, cost:60, refPace:242, tempBase:8,
    segs:[{km:2.2,type:'flat',gain:5,surface:'pista',name:'Salida del campeonato'},{km:2.0,type:'climb',gain:120,surface:'tierra',name:'Primera subida'},
          {km:1.8,type:'descent',gain:-90,surface:'piedra',name:'Bajada rota'},{km:2.2,type:'flat',gain:10,surface:'hierba',name:'Pradera central',aid:true},
          {km:1.8,type:'climb',gain:95,surface:'barro',name:'Repecho del barro'},{km:2.0,type:'descent',gain:-140,surface:'pista',name:'Bajada a meta'}]},
];

// Rediseño de Canicross, paso 3 (TG-Diseno-Canicross § 4.7 y § 5.2). Equipos rivales que
// PERSISTEN: mismo nombre, misma edad y su nivel evoluciona entre temporadas (G.cnRivals).
// Personas inventadas (v99: nada de personas reales). `level` en la escala absoluta 0-100,
// la misma que cnTeamLevel() del jugador. `style`: salidor · remontador · tecnico · regular.
const CN_RIVAL_TEAMS=[
  {id:'r_aguirre',  human:'Elena Aguirre',     dog:'Nala',   level:58, style:'remontador', age:34, dogAge:4, tiers:[1,2,3]},
  {id:'r_lasa',     human:'Unai Lasa',         dog:'Txuri',  level:44, style:'regular',    age:27, dogAge:3, tiers:[1,2]},
  {id:'r_moreno',   human:'Carla Moreno',      dog:'Kira',   level:63, style:'salidor',    age:31, dogAge:5, tiers:[2,3,4]},
  {id:'r_benet',    human:'Pau Benet',         dog:'Llamp',  level:39, style:'tecnico',    age:45, dogAge:6, tiers:[1,2]},
  {id:'r_quiroga',  human:'Iria Quiroga',      dog:'Breixo', level:70, style:'regular',    age:29, dogAge:3, tiers:[3,4]},
  {id:'r_salcedo',  human:'Rubén Salcedo',     dog:'Draco',  level:52, style:'salidor',    age:38, dogAge:4, tiers:[1,2,3]},
  {id:'r_vidal',    human:'Marta Vidal',       dog:'Lola',   level:33, style:'regular',    age:52, dogAge:7, tiers:[1]},
  {id:'r_etxeberria',human:'Ander Etxeberria', dog:'Beltza', level:76, style:'remontador', age:33, dogAge:4, tiers:[3,4]},
  {id:'r_navas',    human:'Lucía Navas',       dog:'Coco',   level:41, style:'tecnico',    age:24, dogAge:2, tiers:[1,2]},
  {id:'r_robles',   human:'Diego Robles',      dog:'Rayo',   level:48, style:'remontador', age:41, dogAge:5, tiers:[1,2]},
  {id:'r_ferrer',   human:'Noa Ferrer',        dog:'Koda',   level:66, style:'salidor',    age:28, dogAge:3, tiers:[2,3,4]},
  {id:'r_pallares', human:'Sergi Pallarès',    dog:'Nyx',    level:36, style:'regular',    age:57, dogAge:6, tiers:[1]},
  {id:'r_ortega',   human:'Sofía Ortega',      dog:'Hera',   level:55, style:'tecnico',    age:36, dogAge:4, tiers:[2,3]},
  {id:'r_garmendia',human:'Iker Zabalgoitia',  dog:'Zeus',   level:61, style:'regular',    age:30, dogAge:5, tiers:[2,3]},
  {id:'r_castro',   human:'Andrea Castro',     dog:'Luna',   level:29, style:'salidor',    age:19, dogAge:2, tiers:[1]},
  {id:'r_mendez',   human:'Tomás Méndez',      dog:'Figo',   level:80, style:'regular',    age:35, dogAge:4, tiers:[4]},
  {id:'r_soler',    human:'Clara Soler',       dog:'Ares',   level:73, style:'remontador', age:42, dogAge:5, tiers:[3,4]},
  {id:'r_iglesias', human:'Hugo Iglesias',     dog:'Bolt',   level:46, style:'tecnico',    age:48, dogAge:4, tiers:[1,2]},
  {id:'r_arregui',  human:'Maite Arregui',     dog:'Itzal',  level:57, style:'regular',    age:44, dogAge:6, tiers:[2,3]},
  {id:'r_campos',   human:'Álex Campos',       dog:'Thor',   level:68, style:'tecnico',    age:26, dogAge:3, tiers:[3,4]},
  {id:'r_bravo',    human:'Rocío Bravo',       dog:'Kala',   level:50, style:'remontador', age:39, dogAge:5, tiers:[1,2,3]},
  {id:'r_lorente',  human:'Javier Lorente',    dog:'Max',    level:84, style:'salidor',    age:32, dogAge:4, tiers:[4]},
];
// Nivel de los rivales de relleno por tier (§ 5.2): media, desviación, rango y tamaño del campo.
const CN_TIER_LEVELS={
  1:{mean:38,sd:12,min:15,max:75,n:[8,12]},
  2:{mean:50,sd:11,min:25,max:85,n:[12,18]},
  3:{mean:62,sd:9, min:35,max:92,n:[18,26]},
  4:{mean:72,sd:7, min:45,max:97,n:[26,36]},
};
// Multiplicadores de tiempo por terreno y superficie (§ 5.2).
const CN_TERRAIN_MULT={climb:1.15,descent:0.88,flat:1.00};
const CN_SURFACE_MULT={pista:1.00,tierra:1.02,hierba:1.03,piedra:1.06,barro:1.12,nieve:1.09};

// Rediseño de Canicross, paso 4 (TG-Diseno-Canicross § 4.1-4.5): el perro no tiene barra,
// tiene gestos. Cada conducta es una frase SECA (el juego describe, el jugador concluye: nada
// de «parece», «está cansado», «quiere») y unas causas internas que la pueden producir; cada
// causa puede llevar su propio `wants`, que es lo que hace ambiguas a algunas frases.
// Claves de causa: mood, fatigue, temp ('>12', '<5'…), temperament, terrain, surface, tier,
// injury, rivalNear, mismatch, aid, mojado. `distraction:true` marca las que «Deja» puede cortar.
const CN_BEHAVIOURS=[
  // ── Antes de la salida (14) ──
  {id:'pre_tira_salida', when:'pre', wants:'apretar',  text:'[DOG] tira del arnés en la línea de salida y no aparta la vista del frente.', causes:[{mood:'>65'},{temperament:'competitivo'}]},
  {id:'pre_bosteza',     when:'pre', wants:'conservar',text:'[DOG] bosteza dos veces seguidas mientras esperáis.', causes:[{mood:'<40'},{fatigue:'>40'}]},
  {id:'pre_olfatea',     when:'pre', wants:'mantener', text:'[DOG] olfatea el suelo de la zona de salida, sin prisa.', causes:[{temperament:'olfateador'},{mood:'<60',fatigue:'<30'}]},
  {id:'pre_pegado',      when:'pre', wants:'conservar',text:'[DOG] se queda pegado a tu pierna y no se separa.', causes:[{temperament:'miedoso',tier:'>2'},{temperament:'pegajoso'}]},
  {id:'pre_ladra',       when:'pre', wants:'apretar',  text:'[DOG] ladra a los perros de al lado.', causes:[{temperament:'competitivo'},{temperament:'tirador'}]},
  {id:'pre_tiembla',     when:'pre', wants:'conservar',text:'[DOG] tiembla un poco y se sienta sobre tus pies.', causes:[{temperament:'friolero',temp:'<6'},{temp:'<1'}]},
  {id:'pre_jadea',       when:'pre', wants:'conservar',text:'[DOG] jadea antes de empezar, con la lengua fuera.', causes:[{temp:'>11'},{fatigue:'>60'}]},
  {id:'pre_cola_alta',   when:'pre', wants:'apretar',  text:'[DOG] lleva la cola alta y no para de moverse.', causes:[{mood:'>70'}]},
  {id:'pre_tumbado',     when:'pre', wants:'conservar',text:'[DOG] se tumba en cuanto os paráis un momento.', causes:[{fatigue:'>50'}]},
  {id:'pre_mira_cajon',  when:'pre', wants:'apretar',  text:'[DOG] mira fijo al equipo que tenéis delante en el cajón.', causes:[{temperament:'competitivo'},{mood:'>60',tier:'>2'}]},
  {id:'pre_tranquilo',   when:'pre', wants:'mantener', text:'[DOG] espera de pie, sin moverse, con las orejas hacia ti.', causes:[{mood:'>39',fatigue:'<40'}]},
  {id:'pre_lame_pata',   when:'pre', wants:'conservar',text:'[DOG] se lame una pata delantera.', causes:[{injury:true}]},
  {id:'pre_sacude',      when:'pre', wants:'mantener', text:'[DOG] se sacude de arriba abajo, como quitándose algo de encima.', causes:[{mood:'>55',wants:'mantener'},{fatigue:'>35',wants:'conservar'}]},
  {id:'pre_estira',      when:'pre', wants:'mantener', text:'[DOG] se estira hacia delante y luego hacia atrás.', causes:[{fatigue:'<35'}]},
  // ── En el tramo (18) ──
  {id:'tira_sin_mirar',  when:'seg', wants:'apretar',  text:'[DOG] tira del arnés y mira al frente. No se gira.', causes:[{mood:'>70',fatigue:'<30'},{temperament:'competitivo'}]},
  {id:'linea_floja',     when:'seg', wants:'conservar',text:'[DOG] se queda medio metro por detrás. La línea va floja.', causes:[{fatigue:'>45'},{mood:'<35'}]},
  {id:'distraido_olor',  when:'seg', wants:'conservar',text:'[DOG] se distrae con el olor del monte y gira la cabeza.', distraction:true, causes:[{temperament:'olfateador'},{mood:'<45'}]},
  {id:'jadeo_ancho',     when:'seg', wants:'conservar',text:'[DOG] jadea con la boca muy abierta y la lengua ancha.', causes:[{temp:'>12'},{fatigue:'>60',terrain:'climb'}]},
  {id:'levanta_pata',    when:'seg', wants:'conservar',text:'[DOG] levanta una pata del suelo cuando os paráis un segundo.', causes:[{injury:true},{surface:'piedra',temperament:'tirador'}]},
  {id:'clavado',         when:'seg', wants:'mantener', text:'[DOG] va clavado a tu ritmo, ni delante ni detrás.', causes:[{mood:'>39',fatigue:'<45'}]},
  {id:'mira_reojo',      when:'seg', wants:'apretar',  text:'[DOG] mira de reojo al equipo que os adelanta.', causes:[{rivalNear:true}]},
  {id:'sacude_arrancar', when:'seg', wants:'mantener', text:'[DOG] se sacude al empezar el tramo.', causes:[{mood:'>60',wants:'mantener'},{fatigue:'>40',wants:'conservar'}]},
  {id:'cuesta_tira',     when:'seg', wants:'apretar',  text:'En la cuesta, [DOG] baja la cabeza y tira con todo el cuerpo.', causes:[{terrain:'climb',mood:'>55'},{terrain:'climb',temperament:'tirador'}]},
  {id:'bajada_frena',    when:'seg', wants:'conservar',text:'En la bajada, [DOG] frena con las patas delanteras.', causes:[{terrain:'descent',temperament:'miedoso'},{terrain:'descent',fatigue:'>40'}]},
  {id:'bajada_suelto',   when:'seg', wants:'apretar',  text:'En la bajada, [DOG] se lanza y la línea se tensa de golpe.', causes:[{terrain:'descent',mood:'>60'}]},
  {id:'orejas_atras',    when:'seg', wants:'conservar',text:'[DOG] lleva las orejas hacia atrás y la cola baja.', causes:[{temperament:'miedoso',tier:'>2'},{mismatch:true,mood:'<50'}]},
  {id:'busca_mirada',    when:'seg', wants:'mantener', text:'[DOG] gira la cabeza para mirarte cada pocos pasos.', causes:[{mismatch:true},{temperament:'pegajoso'}]},
  {id:'trote_corto',     when:'seg', wants:'conservar',text:'[DOG] acorta el paso y cambia a un trote corto.', causes:[{fatigue:'>55'}]},
  {id:'zigzag',          when:'seg', wants:'mantener', text:'[DOG] va en zigzag de un lado al otro del camino.', distraction:true, causes:[{temperament:'olfateador'},{mood:'>80'}]},
  {id:'bebe_charco',     when:'seg', wants:'conservar',text:'[DOG] se va hacia el agua y baja la cabeza.', distraction:true, causes:[{temp:'>10',mojado:true},{aid:true}]},
  {id:'acelera_solo',    when:'seg', wants:'apretar',  text:'[DOG] acelera sin que se lo pidas al oír a otro perro detrás.', causes:[{rivalNear:true,mood:'>45'},{rivalNear:true,temperament:'competitivo'}]},
  {id:'nieve_salta',     when:'seg', wants:'mantener', text:'[DOG] da saltos en la nieve y muerde el suelo.', distraction:true, causes:[{surface:'nieve',mood:'>50'}]},
];
// Rasgos ocultos (§ 4.2): 1 o 2 por perro, nunca en una ficha; se descubren en el cuaderno.
const CN_TEMPERAMENTS=['cabezota','miedoso','olfateador','competitivo','tirador','pegajoso','estoico','friolero'];
// Seis comandos con dominio 0-3 (§ 4.5). `valida`: la intención que la orden hace suya.
const CN_COMMANDS=[
  {id:'forward', label:'Adelante',  desc:'Arrancar o atacar. Si sale bien, el tramo es un 4 % más rápido.', valida:'apretar'},
  {id:'hold',    label:'Aguanta',   desc:'Contener. Si sale bien, el tramo cansa un 30 % menos.',          valida:'mantener'},
  {id:'easy',    label:'Despacio',  desc:'Frenar al que tira demasiado. Si sale bien, +6 de sincronía.',    valida:'conservar'},
  {id:'left',    label:'Izquierda', desc:'Trazar en bajadas y curvas: un 6 % más rápido en la bajada.',     valida:null},
  {id:'leaveit', label:'Deja',      desc:'Ignorar una distracción sin perder tiempo.',                      valida:null},
  {id:'water',   label:'Agua',      desc:'Beber en el avituallamiento: −12 de fatiga.',                     valida:null},
];
// Las tres intenciones (§ 4.4). time: multiplicador del tramo; legs: piernas del corredor;
// fatigue: fatiga del perro en el tramo, antes de terreno y resistencia.
const CN_INTENTS=[
  {id:'conservar', label:'Conservar', desc:'Por debajo de vuestro ritmo.', time:1.10, legs:5,  fatigue:4},
  {id:'mantener',  label:'Mantener',  desc:'Vuestro ritmo.',               time:1.00, legs:10, fatigue:8},
  {id:'apretar',   label:'Apretar',   desc:'Por encima, gastando.',        time:0.92, legs:17, fatigue:14},
];

// Rediseño de Canicross, paso 5 (TG-Diseno-Canicross § 4.6 y § 4.8). Confort térmico por raza
// (°C) y sensibilidad por grado fuera de él; `friolero` lo desplaza +4.
const CN_COMFORT={
  husky:   {min:-12,max:6, heat:1.8,cold:1.0},
  malinois:{min:-6, max:14,heat:1.0,cold:1.0},
  vizsla:  {min:-2, max:16,heat:1.0,cold:1.6},
  mestizo: {min:-8, max:14,heat:1.0,cold:1.0},
};
const CN_WINTER_SHIFT={frio:-4,normal:0,suave:5};
const CN_WINTER_LABEL={frio:'Invierno frío',normal:'Invierno normal',suave:'Invierno suave'};
// Por encima de esta temperatura la organización suspende la prueba (regla de la federación).
const CN_HEAT_CANCEL=16;
// Salud cotidiana, separada de las lesiones. `text`: cómo lo ves (sin decir qué es).
// `days`: duración; `obed`: obediencia; `stamina`: resistencia efectiva; `mood`: ánimo al empezar.
const CN_CONDITIONS=[
  {id:'gastro',      name:'Gastroenteritis',       days:[3,6],  obed:-0.15, text:'[DOG] no ha tocado la comida.'},
  {id:'tos',         name:'Tos de las perreras',   days:[7,12], stamina:-25,text:'[DOG] tose seco al levantarse.'},
  {id:'almohadilla', name:'Almohadilla agrietada', days:[4,8],  injuryRisk:true, text:'[DOG] se lame la pata trasera cuando cree que no le miras.'},
  {id:'garrapata',   name:'Garrapata',             days:[1,2],  mood:-10,   text:'[DOG] se rasca el cuello contra el sofá.'},
  {id:'celo',        name:'Celo',                  days:[14,21],obed:-0.20, onlyFemale:true, text:'[DOG] está inquieta y marca en cada parada.'},
  {id:'decaimiento', name:'Decaimiento',           days:[2,5],  mood:-25,   text:'[DOG] no se ha levantado a recibirte.'},
];
// El tiempo por tramo: lo que cambia cuando llueve o nieva (temperatura y suelo).
const CN_WEATHER_LABEL={seco:'Seco',lluvia:'Lluvia',nieve:'Nieve'};

// Rediseño de Canicross, paso 6 (TG-Diseno-Canicross § 4.9-4.11).
// Reparto de horas del mes: lo que da cada hora. `mes`: lo que se recupera solo de un mes a otro. Con −10 había
// que descansar casi siempre y cualquier reparto acababa igual (RC-28, v122): se mide con tests/simula-canicross.js.
const CN_HOURS_TOTAL=40;
const CN_HOURS_RATES={
  solo:    {resistencia:0.135,velocidad:0.09,subida:0.045,bajada:0.045,bond:-0.125},
  perro:   {speed:0.15,stamina:0.12,fatigue:0.5,cmd:1.0},
  juntos:  {sync:0.30,bond:0.22,cmd:1.5,speed:0.06,resistencia:0.06,fatigue:0.35},
  descanso:{fatigue:-1.4,mood:0.9,health:0.25,bond:0.08},
  mes:     {fatigue:-14},
};
// Lesiones del perro: cómo se llaman y cuántos meses de baja son (se corre una vez al mes)
const CN_LESIONES={almohadillas:{label:'Almohadillas rozadas',meses:1},luxacion:{label:'Luxación',meses:2},golpe_calor:{label:'Golpe de calor',meses:1}};
const CN_VET={basic:{label:'Revisión básica',coste:50,meses:1},complete:{label:'Tratamiento completo',coste:120,meses:12,salud:15}};
// Con esta edad ya no se compite (RC-140, v122): se podía correr con un perro de 26 años
const CN_EDAD_TOPE=12;
const CN_HOURS_LABEL={solo:'Tú sol{o|a}',perro:'{El perro solo|La perra sola}',juntos:'Los dos juntos',descanso:'Descanso juntos'};
// Horas acumuladas en un comando para cada nivel de dominio
const CN_CMD_LEVEL_HOURS=[10,25,50];
// Equipación que no es mejor sino distinta: se elige antes de cada carrera (§ 4.10).
const CN_EQUIP={
  harness:[
    {id:'h_basic',      name:'Arnés corto básico', price:35,  start:true, desc:'Nada destaca, nada penaliza.'},
    {id:'h_xback',      name:'X-Back competición', price:120, desc:'En llano y carreras de 10 km o más, un 4 % más rápido. En bajada pierdes control (−5 de sincronía).'},
    {id:'h_freemotion', name:'Arnés de tiro libre', price:95,  desc:'En bajadas y curvas, +6 de sincronía. En llano aprovecha peor la tracción (+3 % de tiempo).'},
  ],
  line:[
    {id:'l_medium', name:'Línea media',             price:30, start:true, desc:'Equilibrada.'},
    {id:'l_short',  name:'Línea corta',             price:30, desc:'En las salidas con mucha gente (Nacional y Élite), +5 de sincronía. En llano, +3 % de tiempo. Con un perro que no tira, arranca peor.'},
    {id:'l_long',   name:'Línea larga amortiguada', price:55, desc:'En llano con un perro que tira, un 3 % más rápido. En bajada técnica, −4 de sincronía; con un perro que tira mucho te desestabiliza.'},
  ],
  belt:[
    {id:'b_basic', name:'Cinturón simple',          price:25,  start:true, desc:'Lo justo.'},
    {id:'b_hip',   name:'Arnés de cadera completo', price:140, desc:'Protege tu espalda: +3 de sincronía en cada carrera.'},
  ],
};
// Consumibles: de aquí sale la presión económica leve. Se eligen en la precarrera.
const CN_CONSUMABLES=[
  {id:'booties',      name:'Escarpines',              price:18, desc:'Nieve o piedra: sin ellos, riesgo real de almohadillas.'},
  {id:'coat',         name:'Abrigo del perro',        price:12, desc:'Si hace más frío del que lleva bien, no lo nota.'},
  {id:'coolvest',     name:'Chaleco refrigerante',    price:22, desc:'Con calor, la penalización por temperatura se queda en la mitad.'},
  {id:'recovery',     name:'Comida de recuperación',  price:10, desc:'Después de la carrera, −12 de fatiga.'},
  {id:'electrolytes', name:'Electrolitos',            price:8,  desc:'Para cuidarle la mañana de la carrera.'},
];
// Mini-patrocinio por temporada, ligado a los seguidores (§ 4.11)
const CN_SPONSOR_BASE=120;
const CN_SPONSOR_PER_FOLLOWER=0.15;
const CN_SPONSOR_CAP=700;
// Circuito (§ 4.12): puntúan las carreras de tier 2 o más
const CN_CIRCUIT_POINTS=[25,18,15,12,10,8,6,4,2,1];
// Destinos al retirarse (§ 4.13)
const CN_DESTINY_TEXT={
  casa:'[DOG] se queda contigo. Ya no corre, pero viene a la salida, y quien llega nuevo no le quita ojo.',
  familia:'[DOG] vive ahora con una pareja mayor que pasea despacio. Te mandan fotos en el sofá.',
  deportivo:'[DOG] sigue corriendo, con otra persona. Puede que os crucéis en una clasificación.',
  frio:'[DOG] ha dado más de lo que tenía. Una familia de acogida viene a por su manta.',
  desconocido:'No llegasteis a conoceros. [DOG] se va con una familia de acogida y no mira atrás.',
};
// Por debajo de este saldo aparece la pantalla de estrechez (no hay game over)
const CN_BROKE_LINE=-200;

// CANICROSS_TRAINING_BLOCKS: sustituido por el reparto de horas (paso 6, CN_HOURS_RATES).
