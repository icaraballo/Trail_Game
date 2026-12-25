function assignClubCompanion(club){
  if(!club||club.id==='none'||!club.companions?.length) return null; // T41 (v88): club migrado sin companions → TypeError
  return club.companions[Math.floor(Math.random()*club.companions.length)];
}
function freshState(){
  const s={
    screen:'saveScreen',year:1,ranking:999,specRanking:999,money:300,
    gameMode:'medio',
    runner:{genero:'m',name:'',specialty:'fondista',energy:100,hydration:100,legs:100,age:25,
      stats:{resistencia:50,velocidad:50,subida:50,bajada:50,nutricion:50,mental:50}},
    workPct:100,
    workByQuarter:{1:100,2:100,3:100,4:100},
    currentQuarter:1,
    vacDaysTotal:15,
    vacByQuarter:{1:0,2:0,3:0,4:0},
    // T15 (v89): modificadores TEMPORALES de carrera (calentamiento + momentum
    // mental). Antes se sumaban dentro de runner.stats y se restaban al acabar,
    // con un guard (_warmupApplied) que no sobrevivía a una recarga: si algo
    // guardaba con el bonus puesto, se volvía permanente (la clase entera de
    // bug de C2). Ahora getEffStat() los suma al vuelo y endRaceCleanup() los
    // pone a cero. Se persisten a propósito —son estado de la carrera en curso,
    // como G.seg o G.time— pero nunca tocan el stat base.
    raceModifiers:sinModificadores(),
    // Entreno trimestral (2026-11-01): un bloque por trimestre, elegidos en la pretemporada.
    trainingPlan:{1:null,2:null,3:null,4:null},       // id de TRAINING_BLOCKS por trimestre
    trainingApplied:{1:false,2:false,3:false,4:false}, // trimestres ya sumados esta temporada
    trainingCarry:{},            // décimas de stat que quedan por sumar (un trimestre da ~¼ de punto en algunos stats)
    trainingLog:{},              // lo que dio cada trimestre esta temporada: {q:{block,event,deltas:{k:[antes,después]}}}
    trainingNews:[],             // trimestres sumados al empezar esta carrera (la previa los enseña)
    selectedRaces:[],sponsors:{zapatillas:null,ropa:null,nutricion:null,tecnologia:null},
    club:CLUBS[0],clubReputation:0,clubCompanion:null,trainingEff:1.0,
    spending:{fisio:false,entrenador:false,suplementos:false},
    currentRaceIdx:0,raceResults:[],careerHistory:[],
    time:0,seg:0,raceEvent:'',
    rivals:[],clima:null,rivalFichas:{},weather:'soleado', // T14 (v82): liveClass eliminado — siempre vacío y se serializaba en cada guardado; ahora se calcula al vuelo con computeLiveClass()
    rivalIncidents:[],rivalRadio:null,   // T32
    debt:0,forcedFullTime:false,careerEnded:null,   // T29
    debtInterestTotal:0,   // T29b — total de intereses pagados en la carrera
    pendingEvent:null,skipNext:false,legsPenalty:false,aidSelected:[],
    activeTab:'game',
    lastRaceGains:[],
    bodyLoad:0,
    injuryStatus:null,injuryType:null,
    injuryRacesLeft:0,injuryHistory:[],
    injurySequel:{},             // v96: {stat: puntos pendientes de recuperar} tras una lesión
    raceAbandonedCount:0,
    preRaceNutrition:null,dropbagItems:[],
    careerRaceHistory:{},
    monthlyEvents:[],
    sponsorPenalties:[],
    followers:0,
    fameActionsThisSeason:{},
    fameHoursUsed:0,
    joinedCircuits:[],
    premiosLiga:null,            // {year, patrocinio, plaza}: lo que dan las ligas la temporada siguiente (v121)
    circuitPoints:{},
    circuitCompleted:[],
    openQuarters:{cal:[],mid:[],tab:[]},
    _saveSlot:null,
    runName:'',
    seasonDiary:[],
    midRaceEvent:null,
    midRaceEventTriggered:{},
    memoria:{},                  // v136: {lista:{vez, vistos:{id:vez en que salió}, textos:{id:[formas ya contadas]}}}
    stormActive:false,
    tormentaKm:null,climaPrevio:null,   // RC-82 (v125): dónde te espera la tormenta (o no) y el tiempo que hacía antes
    sponsorFallos:{},                   // RC-103 (v125): {marca:{n:fallos seguidos, hasta:año en que vuelve}}
    stormProtected:false,
    redZoneStreak:0,
    redZoneMax:0,
    redZoneZeroHits:{energy:false,hydration:false,legs:false},
    postRaceConsequence:null,
    totalCareerKm:0,
    seasonKm:0,
    fairPlayCount:0,
    stormSurvivedCount:0,
    fatBurning:false,
    trainingMomentum:null,
    taperBonus:false,rutaVista:false,
    personalBests:{},
    dayCondition:null,        // condición del día generada en initRace()
    trainingEvent:null,
    startStrategy:null,       // 'conservador'|'equilibrado'|'atope'
    nemesis:null,             // {name,flag,wins,perdidas,ultima} · ultima: segundos que te sacó (negativo, se los sacaste tú)
    animo:ANIMO.normal,       // v137: de 0 a 100, 60 de normal. Se cuenta con frases (animoFrase), nunca con la cifra
    proxima:{},               // v137: lo que te llevas a la próxima salida {energia,piernas,agua, y habilidades de esa carrera}
    proximaHoy:'',            // v137: lo que te has traído a la de hoy, ya dicho, para la previa
    manana:null,mananaHoy:'',luego:[],   // v139: lo que pasa antes de salir, lo que hiciste (para la previa) y lo que se paga en carrera
    huboEntre:false,          // v139: si estas semanas ya ha pasado algo, esa mañana no
    gelsCarried:0,            // geles en bolsillo al inicio de carrera
    gelsUsed:0,               // geles usados
    warmedUp:false,           // calentamiento hecho esta carrera
    _raceInitialized:false,   // guard para initRace()
    // ── T48 (v93) · los 17 campos que se guardaban en disco sin valor por defecto ──
    // Se escribían durante la partida y viajaban dentro del save, pero no
    // existían aquí: tras migrateState() un guardado antiguo los dejaba
    // `undefined` y cada lector se protegía a su manera (`||`, `??`, `?.`) o no
    // se protegía en absoluto. Los valores de abajo son EXACTAMENTE los que hoy
    // producen esas protecciones, así que declararlos no cambia nada — solo
    // quita la trampa. Es la misma familia de T02/T03.
    terrainCondition:{...TERRAIN_BUENO}, // T51: neutro; race.js ya no necesita guardas
    achievementMeta:{},          // {achId:{difficulty,year}} — en qué modo/año se logró
    dropbagUsed:[],              // ids de la bolsa de avituallamiento ya consumidos
    zeroedOutThisRace:false,     // llegó a 0 en alguna barra → media eficacia de entreno
    preDegradMult:1.0,           // multiplicador de degradación previo a la carrera
    nextRaceEnergyStart:null,    // null = arrancar al 100 %; número = % forzado
    nextRaceLegsStart:null,
    nextRaceHydrationStart:null, // se lee con `?? 100`, así que null equivale a 100
    // ⚠ Estos dos se ESCRIBEN y nadie los lee (ver CR de T48 y Bugs-Activos):
    // las secuelas que dicen guardar no se aplican en ninguna parte.
    postRaceRestWeeks:0,         // semanas de descanso obligado tras una secuela
    seasonLegsPenalty:0,         // penalización de piernas arrastrada toda la temporada
    // ── Tanda B/C — campos antes lazy-init ──
    unlockedAchievements:[],     // logros desbloqueados (acumulado partida)
    nemesisLog:{},               // {rivalName: {wins (suyas), perdidas (tuyas), gapSum, gapCount, ultima}}
    dayConditionGenerated:false, // flag: condición del día ya generada esta carrera
    paceLog:[],                  // registro de pace por segmento
    seasonPhase:0,               // v119: 0 planificando, 1 corriendo, 2 con todas las carreras hechas
    porTrimestre:{club:{},marca:{}}, // v119: lo que ya se debe o se ha ganado de cada trimestre pasado (€/mes)
    yearStartMoney:0,            // v119: ahorros menos deuda al empezar el año (objetivo «Ahorrar»)
    copaInvitedYear:null,        // v119: año en que el club te guarda plaza en la Copa de Clubes
    jornadaAvisada:false,        // v119: ya se te dijo que podías vivir con el 80 % de jornada
    extremeForecast:false,       // v119: la próxima carrera tiene previsión de mal tiempo
    specialPrep:false,           // v119: entrenamiento especial pagado para la próxima carrera
    yearObjective:null,          // objetivo de temporada activo
    _yearObjectiveRewardPaid:false, // T03 (v81): ya estaba en PERSISTENT_UNDERSCORE_KEYS
                                 // pero sin declarar aquí. Sin valor por defecto tras
                                 // migrateState, un save antiguo lo deja undefined y
                                 // render-clasico.js vuelve a pagar el objetivo del año.
    _expressSponsorPool:null,    // pool de sponsors generado para esta temporada Express
    // ── Modo Entrenador ──────────────────
    coachPool:null,           // 3 atletas presentados al inicio
    coachAthlete:null,        // atleta seleccionado {id,name,flag,spec,personality,age,bio,baseStats,currentStats,monthlyFee}
    coachReputation:0,        // 0-100 reputación como entrenador
    coachTrainerStyle:null,   // estilo elegido: 'motivador'|'cientifico'|'conservador'|'agresivo'
    coachTrait:null,          // tu rasgo (TRAINER_TRAITS): se decide al cerrar cada temporada; tuyo, no del atleta (v117)
    coachHuella:[],           // v117: [{name,season,puntos:{rasgo:n},antes,ahora}] de las últimas temporadas cerradas
    coachCuenta:{},           // v117: {rasgo: puntos} por lo que decides esta temporada con este atleta
    coachDuros:0,             // v117: bloques duros seguidos
    coachPromesa:false,       // v117: le dijiste que en la próxima estarías
    coachManana:null,         // v141: {id} de lo que pasa antes de la salida (eventos-equipo.js)
    coachSinBloque:false,     // v141: el próximo bloque no cuenta (exámenes)
    coachProx:{},             // v141: {mental} de más en la próxima carrera
    _lastRaceResult:null,     // datos de la última carrera para pantalla post-carrera
    coachSeason:1,            // temporada con el atleta actual
    coachTemporadas:0,        // v116: años que llevas de entrenador, con quien sea (Carrera de Vida)
    coachYear:null,           // Carrera de Vida (v115): año en que corre esa temporada; null = el año en curso
    coachTrust:60,            // 0-100 confianza del atleta
    coachEarnings:0,          // lo cobrado con este atleta
    coachEarningsIni:0,       // v116: lo que llevaba cobrado al empezar la temporada
    coachLiquidada:false,     // v116: temporada ya cobrada y objetivo ya contado
    coachSelectedRaces:[],    // carreras elegidas para la temporada
    coachRaceIdx:0,           // índice de la próxima carrera
    coachRaceResults:[],      // resultados de carreras esta temporada
    coachAthleteHistory:[],   // historial de atletas entrenados
    coachBodyLoad:0,          // carga corporal del atleta
    coachRaceData:null,       // datos de la carrera en curso (pre-simulada)
    coachRaceAnimIdx:0,       // índice de animación (segmento mostrado)
    coachRaceAidPaused:false, // pausado en avituallamiento
    coachLastTraining:null,   // último bloque propuesto + reacción del atleta
    // ── Coach — relación viva (tandas 1-3) ──
    coachNemesis:null,           // {name, wins} rival recurrente del atleta
    coachPendingEvent:null,      // evento entre carreras pendiente de resolver
    coachLastDialogue:null,      // diálogo post-carrera generado
    coachDayCondition:null,      // condición del día de carrera {text,energyMod,legsMod}
    coachRaceEventPending:null,  // evento a mitad de carrera pendiente
    coachEventLog:[],            // historial de eventos resueltos esta temporada
    coachEmotionalState:'fresco',// estado emocional del atleta (fresco/confiado/dudoso/quemado/recuperado)
    coachDecisionLog:[],         // memoria de decisiones clave [{type,label,positive,season}]
    // ── Coach v24 ──
    coachGels:3,                 // geles asignados pre-carrera
    coachGelsUsed:0,             // geles usados en carrera
    coachRadioUsed:{},           // {segIdx: instrucción usada}
    coachAidExtras:{},           // {aidNum: acción usada en avituallamiento}
    coachPreRaceBlock:null,      // bloque de última hora pre-carrera
    // ── Coach opciones A ──
    coachSeasonObjective:null,
    coachInjury:null,
    coachInjurySequel:{},     // v116: {stat: puntos que faltan por volver} tras una lesión
    coachSponsors:[],
    coachSponsorPool:null,
    coachRadioWindowOpen:false,  // ventana de radio abierta (sobrevive render)
    coachTrainingSelected:null,  // bloque seleccionado pendiente de confirmar
    _coachSlotNotifs:[],         // notificaciones pendientes de este slot
    // ── Multi-atleta ─────────────────────
    coachRoster:[],              // [{...slotState}] — slots guardados
    coachActiveIdx:0,            // índice de slot activo
    // ── Modo Club ────────────────────────
    clubModeData:null,           // objeto completo del club (ver initClubModeData)
    // ── Tienda propia ──
    ownBrand:null,               // null | {launched:year, hasEmployee:bool, employeeYear:null|year}
    // ── Clasificación Harrigorri ──
    zegamaQual:false,            // true = acceso garantizado a Harrigorri esta temporada (tiempo del año anterior)
    zegamaQualNext:false,        // true = terminó Harrigorri bajo el corte este año → pasa a zegamaQual el año siguiente
    // ── Carrera de Vida ──────────────────
    carreraVida:false,           // interruptor maestro del modo Carrera de Vida
    lifecyclePhase:'runner',     // 'runner' → 'overlap' → 'coach' → 'club'
    lifeAthlete:null,            // atleta del arco narrativo {id,name,age,specialty,personality,potential,bio,currentStats}
    lifePendingAthletes:[],      // pool de atletas rechazados (vuelven más adelante)
    lifeAthleteHours:0,          // horas semanales dedicadas al atleta en fase overlap
    overlapRunnerScreen:null,    // v96: pantalla del corredor a la que se vuelve desde Entrenador
    rivalRetirements:{},         // {nombre: {year, child}} — rivales retirados, uno por año como mucho (v115)
    pendingLifeAthleteOffer:null,// atleta pendiente de aceptar/rechazar en la pantalla de oferta
    rivalChildren:[],            // [{name, flag, chica, parentName, parentWins, debut}] — debut: año desde el que corre (v115)
    _clubOfferSeen:false,        // ya se mostró la oferta del club (no repetir)
    _clubOfferDelay:0,           // temporada a partir de la cual vuelve a intentarlo tras rechazo
    // ── Sistema de trabajo ───────────────
    workBonus:0,                 // €/mes extra por ascenso laboral aceptado
    trainingHPenalty:0,          // h/sem de entreno perdidas por ascenso laboral
    workSeasonCount:{pct:100,seasons:0}, // tracking de temporadas consecutivas en la misma jornada
    workPromotionsUsed:[],       // jornadas donde ya se ofreció el ascenso (array de pct)
    // ── Sponsors provisionales ───────────
    _pendingSponsors:{},         // selecciones provisionales antes de confirmar
    // ── Reputación / Horas ───────────────
    repInvitations:[],           // invitaciones a carreras por seguidores esta temporada
    _thresholdsSeen:[],          // thresholds cruzados (para no repetir toasts)
    _workTipSeen:false,          // ya se mostró el tip de trabajo año 1 Q1
    // ── Achievement tracking ──────────────────────────────────────
    _nemesisDefeatCount:0,
    _firstSponsorObjMet:false,
    _wonWithTaper:false,
    _sponsorRenewals:0,
    _sponsorsFirmados:0,
    _cuatroCumplidos:false,
    sponsorsAcabados:{},         // id → año en que acabó su contrato, cumplido
    marcasBatidas:[],            // carreras en las que has bajado tu propia marca
    _cleanSponsorSeason:false,
    _clubFisioUsed:false,
    _clubEntrenadorUsed:false,
    _clubLoyaltyStreak:0,
    _clubLoyaltyId:'',
    _clubAscent:false,
    _sponsorNegotiations:0,
    _sponsorBreaks:0,
    _distinctPenaltySponsorIds:[],
    _abandonsByYear:{},
    _lastPlaceCount:0,
    _sabotageCount:0,
    _helpingCount:0,
    _stormLowEnergyFinishes:0,
    _noTrainSeasonDone:false,
    _seasonTrainingDone:false,
    _retireYear:null,
    _rivalLossStreak:0,
    // T49 (v93): estos cinco SÍ persisten —están en PERSISTENT_UNDERSCORE_KEYS
    // de save.js y los leen logros reales— pero no estaban declarados aquí, que
    // es exactamente el agujero de T02/T03. _clubObjectivesMet es un contador
    // acumulado, así que sin valor por defecto un save antiguo lo dejaba
    // undefined y `undefined+1` es NaN.
    _coachClubOfferReceived:false,
    _coachBeatNemesis:false,
    _coachPerfectSeason:false,
    _clubCanteraPromoted:false,
    _clubObjectivesMet:0,
    // ── Express tracking ─────────────────────────────────────────
    _xpTimerAnsweredCareer:0,
    xpRespuestas:{bien:0,tarde:0},   // eventos con reloj de la carrera en marcha
    _xpAllTimedInARace:false,
    _xpNoAnswerRace:false,
    _xpPerfectTimedRace:false,
    // ── Canicross tracking ────────────────────────────────────────
    _cnInjuryComeback:false,
    _cnBondRecovered:false,
    _cnLowBondRaced:0,
    _cnDogDnfCount:0,
    _cnDogHealthyStreak:0,
    _cnDogHealthyPrev:true,
    _cnDogInjury2Consecutive:false,
    _cnPerfectSeasons:0,
    _cnRacedWithoutCommands:false,
    _cnLastPlaceCount:0,
    _cnPreseasonNothing:false,
    _cnIgnoredVetSeason:false,
    _cnVetThisSeason:false,
    // ── T49 (v93) · los 46 campos `_` transitorios ───────────────────────────
    // No se guardan (serializableState() los descarta por no estar en
    // PERSISTENT_UNDERSCORE_KEYS) y por eso nadie los había declarado. El
    // problema no era el guardado sino la INVISIBILIDAD: eran 46 campos de
    // estado vivo que solo existían dentro del `onclick` que los creaba, sin un
    // sitio donde mirar qué hay en G. Los valores son los mismos que hoy
    // producen sus guardas (`||`, `??`), así que declararlos no cambia nada.
    // Se reordenan por dueño; el nombre del fichero es el que los escribe.
    // render-core / render-clasico — navegación y filtros de la pantalla de logros
    _achF:null,                  // {mode,rarity,status,tab} filtros activos
    _achPrev:null,               // pantalla desde la que se entró a logros
    _achPrevTab:null,            // pestaña a la que volver
    _prevScreen:null,            // pantalla previa a abrir el guardado
    _saveFailed:false,           // el último autoSave() no cupo en localStorage
    _saveFailedWhy:null,         // por qué (LS.lastErr): lleno, bloqueado u otra pestaña
    // race — estado de la carrera en curso
    _raceResult:null,            // T122 (paso 6 visual): datos de la pantalla de resultado; persiste (T88)
    _recoveryUsed:false,         // ya se usó la recuperación de esta carrera
    // state — Exprés y deuda
    _xpTimerVal:7,               // segundos que quedan en el temporizador
    _debtCrisisPending:false,    // crisis de deuda pendiente de mostrar
    _screenAfterCrisis:null,     // DS20 (v95): adónde lleva «Seguir adelante» desde la crisis
    // coach
    _pendingTrainerStyle:null,   // estilo elegido antes de confirmar
    _prevCoachRep:null,          // reputación previa, para animar el delta
    _skipMaturityThisSeason:false, // T114: la renovación entusiasta ya subió stats
    _taperUsedThisRace:false,
    _slot1Celebrated:false,      // ya se celebró desbloquear el 2.º/3.º atleta
    _slot2Celebrated:false,
    _coachUnlockedHint:false,
    // club — borradores de la pantalla de creación
    _clubNameDraft:null,
    _clubSpecDraft:null,
    _clubFilDraft:null,
    _clubArqDraft:null,_clubFromLife:false,
    _clubSimIdx:0,               // índice de la simulación de jornada
    _monthlySelections:null,     // {decisionId:opcionId} del consejo mensual
    _clubPrev:null,              // pantalla desde la que se entró a elegir club
    _clubPrevTab:null,           // pestaña a la que volver
    _clubUnlockedHint:false,
    _glosPrev:null,              // a qué pantalla vuelve el Glosario (render-core)
  };
  // Patrón de carga de modos (2026-10-30): cada modo declara sus campos en MODE_STATE desde
  // su fichero de lógica (canicross.js…). Aquí se juntan; content.js los ve igual.
  Object.values(MODE_STATE).forEach(f=>Object.assign(s,f()));
  return s;
}
// Antes de cargar los modos: index.html vuelve a llamar a freshState() justo antes del
// primer render, cuando ya se han registrado todos.
let G=freshState();
// T22 (v89): «jornada actual» tenía CUATRO fuentes de verdad que divergían en
// cuanto cambiabas de jornada entre trimestres: G.workPct, G.workByQuarter[1],
// G.workByQuarter[currentQuarter] y, desde v86, G.forcedFullTime. Esta es la
// única que debe leerse. El orden importa: la vuelta forzosa por deuda manda
// sobre todo lo demás, o el jugador la esquivaría cambiando de trimestre.
// T45 (v89): «no terminó» se escribía de TRES formas — pos:0 (Clásico),
// pos:null (Canicross) y pos:999 con dnf:true (Entrenador) — y ninguna lectura
// las distinguía. En JavaScript `0 <= 10` y `null <= 10` son ciertos, así que
// `races.filter(r=>r.pos<=10)` contaba los abandonos y las bajas por lesión
// como top-10 para los objetivos de sponsor, y `races.length` los contaba como
// carreras terminadas. Ahora los tres modos usan la forma de Canicross, que ya
// era la correcta y la que usan bien sus 20 logros: `dnf` manda, `pos` es null.
//
// Un DNF no es «acabar último»: es NO ESTAR CLASIFICADO. No cuenta como carrera
// terminada, no da posición y no entra en ningún recuento de resultados.
function isDNF(r){
  if(!r)return true;
  if(r.dnf===true)return true;
  if(r.dnf===false&&r.pos>0)return false;
  // Formas antiguas, por si un resultado se cuela sin pasar por migrateState
  return r.pos==null||r.pos<=0||r.pos>=999;
}
function finishedResults(list){return (list||[]).filter(r=>!isDNF(r));}
function dnfLabel(r){
  const reason=r?.dnfReason;
  if(reason==='lesion')  return 'No corrió, de baja';
  if(reason==='abandono')return 'No terminó, por abandono';
  return 'No terminó, por lesión';
}

function currentWorkPct(quarter){
  if(G.forcedFullTime)return 100;
  const q=quarter||G.currentQuarter||1;
  const byQ=G.workByQuarter?.[q];
  if(Number.isFinite(byQ))return byQ;
  return Number.isFinite(G.workPct)?G.workPct:100;
}
// Único camino de escritura. Mantiene G.workPct como espejo del trimestre en
// curso, que es lo único para lo que sigue existiendo.
function setWorkPct(pct,quarter){
  const q=quarter||G.currentQuarter||1;
  if(!G.workByQuarter)G.workByQuarter={1:100,2:100,3:100,4:100};
  G.workByQuarter[q]=pct;
  G.workPct=currentWorkPct();
}
// T22 (v89): workIncomeMult es la escala por dificultad del sueldo. RC-84 (v119): lo que se enseña y lo que
// se cobra salen de aquí. El ascenso solo se paga si trabajas.
function sueldoDe(pct){
  const base=WORK_OPTIONS.find(o=>o.pct===pct)?.income||0;
  return base>0?Math.round((base+(G.workBonus||0))*(modeCfg().workIncomeMult||1)):0;
}
function monthlyWorkIncome(quarter){return sueldoDe(currentWorkPct(quarter));}

// ── EL AÑO DE CLÁSICO POR TRIMESTRES (v119: RC-05, RC-50, RC-99, RC-106) ──
// El sueldo, el club y la marca se cobraban doce veces según lo que hubiera el último día.
function temporadaEmpezada(){return (G.seasonPhase||0)>0||(G.raceResults||[]).length>0||(G.currentRaceIdx||0)>0;}
// 0 antes de empezar, 1 a 4 el de la carrera en curso, 5 con todas corridas
function trimestreAhora(){
  if(G.seasonPhase===2)return 5;
  if(!temporadaEmpezada())return 0;
  return G.selectedRaces[G.currentRaceIdx]?.quarter||5;
}
// Antes de cambiar de club o de marca: los trimestres pasados se quedan como estaban, y el que está en
// curso, con `enCurso`.
function congelaTrimestres(clave,antes,enCurso){
  const q=trimestreAhora();if(!q)return;
  if(!G.porTrimestre)G.porTrimestre={club:{},marca:{}};
  const c=G.porTrimestre[clave]||(G.porTrimestre[clave]={});
  for(let i=1;i<=4&&i<q;i++)if(c[i]==null)c[i]=antes;
  if(q<=4)c[q]=Math.max(c[q]??antes,enCurso);
}
const sumaTrimestres=f=>[1,2,3,4].reduce((a,q)=>a+3*f(q),0);
function clubAnual(){return sumaTrimestres(q=>G.porTrimestre?.club?.[q]??monthlyClubCost());}
function marcaAnual(){return sumaTrimestres(q=>G.porTrimestre?.marca?.[q]??monthlyBrandIncome());}
// Lo que cuesta cambiar de jornada de un trimestre al siguiente. Se comparaba con lo último que habías
// tocado, y ni se cobraba ni quitaba entreno (RC-05, A-37).
function cambioJornada(q,pct){
  if(q<2||G.gameMode==='expres')return null;
  const antes=currentWorkPct(q-1),dif=Math.abs((pct??currentWorkPct(q))-antes);
  return dif>=40?{amount:sueldoDe(antes),trainingEff:0.65}:dif>=20?{amount:0,trainingEff:0.80}:null;
}
// La cuenta del año, línea a línea: la pinta el balance y la liquida el cierre. `cierre` es lo que falta
// por entrar o salir; los premios ya se cobraron en cada meta (RC-04), así que solo cuentan en `resultado`.
// Quien se retira no paga el staff de una temporada que no va a correr.
function cuentaAnual(retiro){
  const premios=(G.raceResults||[]).reduce((a,r)=>a+(r.prize||0),0);
  // RC-90 (v121): sin temporada siguiente en la que cobrarla, la multa va en esta cuenta. En Exprés, siempre
  const multas=multasYa(retiro)?-multasDelAnio().reduce((a,m)=>a+m.amount,0):0;
  const L=G.gameMode==='expres'?{patrocinio:sponsorAnnual(),multas}:{multas,
    trabajo:sumaTrimestres(monthlyWorkIncome),patrocinio:sponsorAnnual(),marca:marcaAnual(),
    fijos:-FIXED_COSTS.total*12,club:-clubAnual(),
    inscripciones:-(G.selectedRaces||[]).reduce((a,r)=>a+(r.cost||0),0),
    staff:retiro||esUltimaTemporada()?0:-monthlyStaffCost()*12,
    jornada:-[2,3,4].reduce((a,q)=>a+(cambioJornada(q)?.amount||0),0)};
  const cierre=Object.values(L).reduce((a,b)=>a+b,0);
  return {...L,premios,cierre,resultado:cierre+premios};
}
// Los contratos cuyo objetivo no se ha cumplido, con lo que cuesta
function multasDelAnio(){
  return Object.values(G.sponsors||{}).filter(sp=>sp&&!checkSponsorObjective(sp)).map(sp=>({id:sp.id,name:sp.name,cat:sp.cat,amount:Math.round(sp.salary*(sp.penaltyPct||0.15))}));
}
function multasYa(retiro){return G.gameMode==='expres'||!!retiro||esUltimaTemporada();}
function circuitosGanados(){
  return (G.joinedCircuits||[]).map(id=>CIRCUITS_DB.find(c=>c.id===id)).filter(c=>c&&(G.circuitPoints?.[c.id]||0)>=c.pointsForPrize&&!(G.circuitCompleted||[]).includes(c.id));
}
// Cómo quedas al cerrar el año, sin tocar nada. La enseña el balance y la aplica cierraCuentasDelAnio():
// antes la pantalla prometía €2.140 y quedaban €1.605 (RC-106).
// Deuda (T29b): el cierre paga el 25 % de tu saldo y el resto crece con intereses; con la vuelta forzosa va
// todo a la deuda y sin intereses. Y si el staff de la temporada que viene es lo que te lleva a la crisis,
// no se contrata ni se cobra.
function cuentasDelCierre(yearNet,retiro){
  const cfg=modeCfg().bankruptcy||{soft:500,hard:null,interest:0.12,minPay:0.25};
  let m=G.money||0,d=G.debt||0;
  const mete=x=>{m+=x;if(m<0){d-=m;m=0;}};
  const circuitos=circuitosGanados().reduce((a,c)=>a+c.reward.money,0);
  mete(yearNet+circuitos);
  const ob=G._yearObjectiveRewardPaid?null:checkYearObjectiveMet(m-d-(G.yearStartMoney||0));
  const objetivo=ob?.met?ob.reward:0;mete(objetivo);
  const vencidas=(G.sponsorPenalties||[]).filter(p=>p.year!=null&&p.year<G.year).reduce((a,p)=>a+p.amount,0);mete(-vencidas);
  let pago=0,interes=0,staffFuera=0;
  if(!retiro&&d>0){
    if(G.forcedFullTime)pago=Math.min(d,m);
    else{
      const cuota=()=>{pago=Math.min(d,Math.floor(m*(cfg.minPay??0.25)));interes=Math.round((d-pago)*(cfg.interest??0.12));};
      cuota();
      const staff=G.gameMode==='expres'?0:monthlyStaffCost()*12;
      if(staff>0&&d-pago+interes>=cfg.soft){staffFuera=staff;d-=staff;if(d<0){m-=d;d=0;}cuota();}
    }
    m-=pago;d=Math.min(9999999,d-pago+interes);
  }
  return {dinero:m,deuda:d,circuitos,objetivo,vencidas,pago,interes,staffFuera};
}
// quarter: el de un bloque de entreno concreto; sin él, el trimestre en curso.
function curWorkOpt(quarter){
  return WORK_OPTIONS.find(o=>o.pct===currentWorkPct(quarter))||WORK_OPTIONS[0];
}
// ── LO QUE DAN LOS SEGUIDORES (RC-30, v121) ──
function nivelesFama(){return FAME_THRESHOLDS.filter(t=>(G.followers||0)>=t.followers);}
function followersSponsorMult(){return nivelesFama().reduce((a,t)=>t.sueldo||a,1);}
function descuentoInscripcion(){return nivelesFama().reduce((a,t)=>t.inscripcion||a,1);}
// Lo que cuesta apuntarse. Si ya la tienes en el calendario, lo que pagaste; si te han invitado, lo de la invitación.
function costeCarrera(r){
  const ya=(G.selectedRaces||[]).find(s=>s.id===r.id);if(ya)return ya.cost||0;
  const inv=(G.repInvitations||[]).find(i=>i.id===r.id);
  return Math.round(((inv||r).cost||0)*descuentoInscripcion());
}
// Lo que dan esos niveles juntos: los que ya tienes, o solo el próximo. Sale de la misma tabla que se aplica.
function ventajasFama(niveles){
  if(!niveles.length)return [];
  const pct=x=>Math.round((x-1)*100),ult=k=>niveles.reduce((a,t)=>t[k]||a,null),out=[];
  if(ult('sueldo'))out.push(`Tus patrocinadores pagan un ${pct(ult('sueldo'))} % más`);
  if(ult('inscripcion'))out.push(`Las inscripciones te cuestan un ${-pct(ult('inscripcion'))} % menos`);
  const n=t=>niveles.filter(x=>x.invita===t).length;
  const inv=[['regional','regional','regionales'],['nacional','nacional','nacionales'],['elite','de élite','de élite']].filter(([t])=>n(t)).map(([t,uno,mas])=>n(t)+' '+(n(t)>1?mas:uno));
  if(inv.length)out.push('Cada temporada te invitan sin mirar tu ranking: '+inv.join(', '));
  niveles.filter(t=>t.patrocinio).forEach(t=>out.push(`Marcas de nivel ${TIER_LABEL_SPONSOR[t.patrocinio.tier].toLowerCase()} desde el año ${t.patrocinio.year}`));
  if(ult('libre'))out.push('Puedes correr cualquier carrera, tengas el ranking que tengas');
  return out.length?out:[niveles[niveles.length-1].frase];
}
// ── LO QUE PAGAN LAS MARCAS ──
// RC-86 (v121): los abandonos de esta temporada y la anterior. Se avisaba de que «reducen sus ofertas» y cobrabas lo
// mismo; y contaba toda la vida, así que el aviso no se iba nunca.
function abandonosRecientes(){const a=G._abandonsByYear||{};return (a[G.year]||0)+(a[G.year-1]||0);}
function abandonoSponsorMult(n){return n>=3?0.8:n>=1?0.95:1;}
function solidariaMult(){return 1+((G.fameActionsThisSeason||{}).solidaria?FAME_ACTIONS.find(a=>a.id==='solidaria').sponsorBonus:0);}
function sponsorsMult(){return followersSponsorMult()*abandonoSponsorMult(abandonosRecientes())*solidariaMult();}
function abandonoTexto(n){return n>0?`${n} abandono${n>1?'s':''} en dos temporadas: tus patrocinadores pagan un ${Math.round((1-abandonoSponsorMult(n))*100)} % menos`:'';}
// Por qué no puedes firmar con una marca, o '' si puedes. La fama adelanta el año, y la Copa Trail abre las nacionales.
// RC-103 (v125): fallar costaba del 10 al 25 % y el contrato seguía: lo mejor era firmar el que más paga y olvidarse. A la
// segunda seguida la marca se va, y no vuelve en tres temporadas.
function apuntaFalloSponsor(sp,falla){
  if(!G.sponsorFallos)G.sponsorFallos={};
  if(!falla){delete G.sponsorFallos[sp.id];return false;}
  const seVa=(G.sponsorFallos[sp.id]?.n||0)>=1;
  G.sponsorFallos[sp.id]=seVa?{n:0,hasta:G.year+4}:{n:1};
  return seVa;
}
function sponsorVetado(s){const f=G.sponsorFallos?.[s.id];return !!(f&&f.hasta&&G.year<f.hasta);}
function sponsorAviso(sp){return G.sponsorFallos?.[sp.id]?.n?'Ya le fallaste el año pasado: si vuelves a fallar, se va tres temporadas':'';}
function sponsorNo(s){
  if(sponsorVetado(s))return 'Les fallaste dos años seguidos: no vuelven hasta el año '+G.sponsorFallos[s.id].hasta;
  if((premioLiga('patrocinio')||0)>=s.tier)return '';
  const fama=FAME_THRESHOLDS.find(t=>t.patrocinio?.tier===s.tier),desde=fama&&(G.followers||0)>=fama.followers?Math.min(s.reqYear,fama.patrocinio.year):s.reqYear||1;
  if(G.year>=desde&&(!s.reqRanking||G.ranking<=s.reqRanking))return '';
  return [G.year<desde?'Disponible desde el año '+desde+(fama&&desde>fama.patrocinio.year?` (el ${fama.patrocinio.year} con ${fmtMiles(fama.followers)} seguidores)`:''):'',
    s.reqRanking&&G.ranking>s.reqRanking?'Ranking #'+s.reqRanking:''].filter(Boolean).join(' · ');
}
function statsSponsorHTML(s){return Object.entries(s.statBonus||{}).map(([k,v])=>statTxt(k)+' <span class="pz-mas">+'+v+'</span>').join(' · ');}
// Lo que las ligas del año pasado te dan este (RC-35, v121)
function premioLiga(que){return G.premiosLiga&&G.premiosLiga.year===G.year?G.premiosLiga[que]:null;}
// RC-84 (v119): lo que paga de verdad cada marca, con tu dificultad y tus seguidores
function sponsorPaga(sp){return Math.round((sp?.salary||0)*(modeCfg().sponsorMult||1)*sponsorsMult());}
// RC-198 (v133, decisión de Iñigo): el contrato es al año y el sueldo al mes, y así las marcas parecían ridículas. Todo al mes, junto:
// lo que pagan las firmadas y las que estás eligiendo, el sueldo medio del año y lo que se va
function mesDeMarcas(){
  const nuevas=Object.entries(G._pendingSponsors||{}).filter(([cat,s])=>s&&!G.sponsors[cat]).map(x=>x[1]);
  const marcas=Math.round((sponsorAnnual()+nuevas.reduce((a,s)=>a+sponsorPaga(s),0))/12);
  return {marcas,nuevas:nuevas.length,sueldo:Math.round(cuentaAnual().trabajo/12),gastos:FIXED_COSTS.total+monthlyClubCost()+monthlyStaffCost()};
}
function premioMax(r){return Math.round((r?.prize||0)*PRIZE_TABLE[0]*(modeCfg().sponsorMult||1));}
function monthlySponsorIncome(){return Math.round(Object.values(G.sponsors).filter(Boolean).reduce((a,s)=>a+(s.salary||0),0)/12*(modeCfg().sponsorMult||1)*sponsorsMult());}
function followersFromRaceResult(pos,tier,dnf){
  if(dnf)return 0;
  const tierMult={local:1,regional:1.6,nacional:2.6,elite:4}[tier]||1;
  let base=0;
  if(pos===1)      base=900;
  else if(pos===2) base=650;
  else if(pos===3) base=500;
  else if(pos<=5)  base=350;
  else if(pos<=10) base=220;
  else if(pos<=20) base=120;
  else             base=60;
  return Math.round(base*tierMult);
}
const REP_DECAY={
    season_inactive:0.10,
    injury_long:0.08,
    no_races:0.20,
    bad_result:0.05,
};
// RC-104 (v125): los seguidores que se van al cerrar el año, y por qué. Se iba un 10 % sin que nadie lo dijera.
function recorteSeguidores(){
  const acciones=Object.values(G.fameActionsThisSeason||{}).reduce((a,v)=>a+v,0);
  const causa=finishedResults(G.raceResults).length===0?'no_races':acciones===0?'season_inactive':null;   // T45 (v89): solo las terminadas
  if(!causa)return null;
  const f=G.followers||0;
  return {causa,pct:Math.round(REP_DECAY[causa]*100),pierde:f-Math.round(f*(1-REP_DECAY[causa]))};
}
function applyRepDecay(cause){
  const pct=REP_DECAY[cause]||0;
  const before=G.followers||0;
  G.followers=Math.max(0,Math.round(before*(1-pct)));
  const lost=before-G.followers;
  if(lost>200)setTimeout(()=>showToast('−'+fmtMiles(lost)+' seguidores'),400);
}
// T71 (v90): eran cinco bloques `if` casi idénticos donde solo cambiaban el
// umbral, el tier y el filtro. Dos de los cinco excluían las carreras ya
// invitadas y tres no — pero eso daba igual, porque un tier no se repite hasta
// su propio escalón (el segundo nacional y el segundo élite eran justo los dos
// que sí lo llevaban). Aplicarlo a los cinco es equivalente y quita el caso
// especial. Verificado comparando la salida contra la versión anterior con
// shuffle determinista, sobre todos los umbrales y varios calendarios.
const REP_INVITE_TIERS=FAME_THRESHOLDS.filter(t=>t.invita).map(t=>({min:t.followers,tier:t.invita}));
// `f`: los que tenías al acabar el año, antes del recorte. Avisaba de una invitación y el recorte se la llevaba (RC-104, v125)
function calcRepInvitations(f=G.followers||0){
  const invites=[];
  // La plaza del Circuito de Alta Montaña es una invitación más, y no se paga (RC-35, v121)
  const plaza=RACES_DB.find(r=>r.id===premioLiga('plaza'));
  if(plaza)invites.push({...plaza,cost:0,inviteType:'liga'});
  for(const nivel of REP_INVITE_TIERS){
    if(f<nivel.min)continue;
    const libres=RACES_DB.filter(r=>r.tier===nivel.tier
      &&!G.selectedRaces.find(s=>s.id===r.id)
      &&!invites.find(i=>i.id===r.id));
    if(libres.length)invites.push({...shuffle(libres)[0],inviteType:nivel.tier});
  }
  G.repInvitations=invites;
}
// T107 (v93): el aviso nombraba una carrera que no era la del umbral cruzado.
// Hacía `.find(i=>['regional','nacional','elite'].includes(i.inviteType))`, o
// sea: cogía la PRIMERA invitación de la lista, que es siempre la del escalón
// más bajo. Cruzar los 50.000 anunciaba la regional de los 5.000.
//
// Al arreglarlo aparece el motivo de fondo, que la ficha no veía:
// calcRepInvitations() solo se llama desde doNextYear(), así que a mitad de
// temporada la invitación del umbral recién cruzado TODAVÍA NO EXISTE — no es
// que se nombrase la equivocada, es que no había ninguna que nombrar. Por eso
// el aviso ya no promete una carrera concreta: anuncia el nivel conseguido y
// dice cuándo llega. Mover la generación a mitad de temporada sería cambio de
// balance (adelanta una carrera de tier alto), y eso se decide jugando.
//
// De paso desaparece la séptima tabla duplicada: `invThresholds` repetía a mano
// los cinco `min` de REP_INVITE_TIERS.
function checkFollowerThresholds(){
  const f=G.followers||0;
  if(!G._thresholdsSeen)G._thresholdsSeen=[];
  for(const nivel of REP_INVITE_TIERS){
    if(f<nivel.min||G._thresholdsSeen.includes(nivel.min))continue;
    G._thresholdsSeen.push(nivel.min);
    const tier=TIER_LABEL_RACE[nivel.tier]||nivel.tier;
    setTimeout(()=>showToast('Ya te conocen: el año que viene te invitan a una carrera de nivel '+tier.toLowerCase()),1200);
  }
}
function monthlyClubCost(){return G.club?.cost||0;}
// H15-bis (v95): la fase Entrenador existe por dos caminos. Entrenador suelto pone
// G.gameMode='coach'; Carrera de Vida deja gameMode con la dificultad de Clásico y
// marca lifecyclePhase='coach'. Las pestañas preguntaban solo por lo primero, así
// que en Carrera de Vida enseñaban el calendario y el corredor de Clásico (CR-29).
function isCoachPhase(){return G.gameMode==='coach'||(!!G.carreraVida&&G.lifecyclePhase==='coach');}
// BUG-08 (v96): lo que se pinta. En el solapamiento isCoachPhase() es falso aunque estés en el
// lado Entrenador, y las pestañas Calendario, Atleta y Reputación pintaban al corredor.
function coachViewActive(){
  return isCoachPhase()||(!!G.carreraVida&&G.lifecyclePhase==='overlap'&&typeof G.screen==='string'&&G.screen.startsWith('coach'));
}
// Secuelas de zona roja (v95, decisión de Bugs-Activos): escribían postRaceRestWeeks
// y seasonLegsPenalty y nadie los leía. Clásico no tiene semanas —el bloque se aplica
// una vez por temporada—, así que se traducen a eficacia y duran la temporada.
// Descanso: −5 % por semana acumulada, con suelo en −30 %. Sobrecarga: ×0,8 en piernas.
function restWeeksEffMult(){return Math.max(0.7,1-0.05*(G.postRaceRestWeeks||0));}
function legsTrainingMult(k){
  if(!(G.seasonLegsPenalty>0)||!['subida','bajada','velocidad'].includes(k))return 1;
  return Math.max(0.5,1-G.seasonLegsPenalty);
}
// DS08 (v95): la regla de acceso a una carrera estaba escrita en cinco sitios y no
// decía lo mismo: solo la pestaña Calendario contaba las invitaciones por
// reputación y añadía «año 1: solo carreras abiertas». Esa regla sobraba —la
// pantalla de selección ya dejaba apuntarse— y las invitaciones salían bloqueadas
// en las demás vistas. addRepInvitation ya evita duplicados.
function canAccessRace(r){
  if(!r)return false;
  if(nivelesFama().some(t=>t.libre))return true;   // RC-30 (v121)
  if(r.zegamaSpecial)return G.ranking<=20||!!G.zegamaQual;
  if((G.repInvitations||[]).some(i=>i.id===r.id))return true;
  return r.reqRanking>=G.ranking||r.reqRanking===999;
}
function monthlyBrandIncome(){
  if(!G.ownBrand) return 0;
  return G.ownBrand.hasEmployee?MARCA.bruto-MARCA.empleado:MARCA.solo;
}
function brandHoursPerWeek(){
  // Horas de entrenamiento consumidas por la marca (sin empleado)
  if(!G.ownBrand || G.ownBrand.hasEmployee) return 0;
  return 6;
}
// T127 (v93): el nivel de 100.000 seguidores promete en su texto «marca propia
// se desbloquea antes» (FOLLOWER_LEVELS, constants.js) y la condición no miraba
// los seguidores por ninguna parte: solo ranking y año. Promesa rota en la
// interfaz. Se conecta la condición, que es lo que la interfaz ya decía.
function canLaunchBrand(){
  return !G.ownBrand && (G.ranking<=30 || G.year>=3 || (G.followers||0)>=100000);
}

// ── REPUTACIÓN DE CLUB ──────────────────
function changeClubRep(delta){
  if(!G.club||G.club.id==='none') return;
  G.clubReputation=Math.max(0,Math.min(100,(G.clubReputation||0)+delta));
}
function clubRepLabel(){
  const r=G.clubReputation||0;
  if(r>=80) return {text:'Tu foto está en el local',color:'var(--ink)'};
  if(r>=60) return {text:'Te preguntan por dónde ir',color:'var(--ink)'};
  if(r>=40) return {text:'Vienes casi siempre',color:'var(--ink2)'};
  if(r>=20) return {text:'Ya saben tu nombre',color:'var(--ink3)'};
  return {text:'Recién llegado',color:'var(--ink3)'};
}

function monthlyStaffCost(){
  const sp=G.spending||{};
  return Object.keys(STAFF_COSTS).reduce((a,k)=>a+(sp[k]?STAFF_COSTS[k]:0),0);
}
function netoConJornada(pct){
  return sueldoDe(pct)+monthlySponsorIncome()+monthlyBrandIncome()-FIXED_COSTS.total-monthlyClubCost()-monthlyStaffCost();
}
function monthlyNet(){
  if(G.gameMode==='expres')return monthlySponsorIncome();
  return netoConJornada(currentWorkPct());
}
// H19 (v95): el resultado del año que doNextYear() liquida. Vivía escrito dentro
// de renderSeasonBalance(), así que los atajos del modo dev no podían calcularlo
// y cerraban temporada con doNextYear(0): la economía no se movía nunca y la
// sesión 3 del playtest no podía llegar a la deuda. Y le faltaba la marca propia,
// que Finanzas pintaba como ingreso y el cierre no cobraba.
function seasonYearNet(retiro){return cuentaAnual(retiro).cierre;}
// T27 (v88): el anual ignoraba followersSponsorMult(), que el mensual sí aplica.
// Con 100.000 seguidores el desfase era del 65 % a favor del mensual.
function sponsorAnnual(){return Math.round(Object.values(G.sponsors).filter(Boolean).reduce((a,s)=>a+(s.salary||0),0)*(modeCfg().sponsorMult||1)*sponsorsMult());}
function curSegs(){return G.selectedRaces[G.currentRaceIdx]?.segs||[];}
function checkSponsorObjective(sp){
  if(!sp)return true;
  // T45 (v89): esto leía G.raceResults en crudo, así que un abandono (pos:0) o
  // una baja por lesión pasaban el filtro `r.pos<=10` y contaban como top-10, y
  // `races.length` los contaba como carreras terminadas. Solo cuentan las que
  // tienen clasificación.
  const races=finishedResults(G.raceResults);
  const finished=races.length,corridas=(G.raceResults||[]).filter(r=>!r.injured).length;
  const top10=races.filter(r=>r.pos<=10).length;
  const top5=races.filter(r=>r.pos<=5).length;
  const podio=races.filter(r=>r.pos<=3).length;
  // T104 (v88): se cruzaba por nombre. Dos carreras homónimas, o un rename en los
  // datos, y los objetivos de sponsor dejaban de contar. Los ids existen; se usan.
  // El fallback por nombre cubre los resultados guardados antes de v88.
  const deNivel=(...tiers)=>races.filter(r=>{
    const rd=(G.selectedRaces||[]).find(x=>r.id!=null?x.id===r.id:x.name===r.name);
    return rd&&tiers.includes(rd.tier);
  });
  switch(sp.objKey){
    case'finish2':      return finished>=2;
    case'finish3':      return finished>=3;
    case'finish4':      return finished>=4;
    case'finishSeason': return finished>=1;
    // RC-103 (v125): corridas, aunque no las acabaras. Se cumplía al apuntarte
    case'race3':        return corridas>=3;
    case'race4':        return corridas>=4;
    case'race5':        return corridas>=5;
    case'top10':        return top10>=1;
    case'top10x2':      return top10>=2;
    case'top10x3':      return top10>=3;
    case'top10x4':      return top10>=4;
    case'top5x2':       return top5>=2;
    case'top5x3':       return top5>=3;
    case'top5regional': return deNivel('regional','nacional','elite').some(r=>r.pos<=5);
    case'podioNacional':return deNivel('nacional','elite').some(r=>r.pos<=3);
    case'podiox2':      return podio>=2;
    default:            return true;
  }
}
function getSpecRaces(){return SPEC_RACES[G.runner.specialty]||[];}
// RC-100 (v119): la Copa de Clubes se corre. Con 75 de reputación en tu club, o si el presidente te la pide.
function copaAbierta(){
  return G.copaInvitedYear===G.year||(!!G.club&&G.club.id!=='none'&&(G.clubReputation||0)>=75)||(G.selectedRaces||[]).some(r=>r.id===EXCLUSIVE_CLUB_RACE.id);
}
// Todas las que puedes ver este año. Una carrera se busca siempre aquí.
function carrerasDelAnio(){return [...RACES_DB,...(copaAbierta()?[EXCLUSIVE_CLUB_RACE]:[]),...getSpecRaces()];}
// Una sola puerta para apuntarse (RC-46, RC-47, RC-129): el calendario, a mitad de año, las invitaciones y la
// plaza gratis. Devuelve el motivo si no se puede. Lo ya corrido no se mueve y el orden es siempre el del año.
function carreraPorDelante(r){
  if(G.seasonPhase===2)return false;
  if(!temporadaEmpezada())return true;
  const cur=G.selectedRaces[G.currentRaceIdx];
  return !!cur&&r.month>cur.month;
}
function apuntaCarrera(race){
  if(G.selectedRaces.some(r=>r.id===race.id))return 'Ya la tienes en el calendario';
  if(!carreraPorDelante(race))return 'Esa carrera ya ha pasado';
  const cost=costeCarrera(race);
  if(cost>0&&G.selectedRaces.reduce((a,r)=>a+(r.cost||0),0)+cost>(G.money||0))return 'No te llega para la inscripción';
  let i=temporadaEmpezada()?G.currentRaceIdx+1:0;
  while(i<G.selectedRaces.length&&G.selectedRaces[i].month<=race.month)i++;
  G.selectedRaces.splice(i,0,{...race,cost});
  return null;
}
function quitaCarrera(id){
  const i=G.selectedRaces.findIndex(r=>r.id===id);
  if(i<0||temporadaEmpezada()&&i<=G.currentRaceIdx)return false;
  G.selectedRaces.splice(i,1);return true;
}
function isInCircuit(raceId){return G.joinedCircuits.some(cid=>CIRCUITS_DB.find(c=>c.id===cid)?.raceIds.includes(raceId));}
function fameLevel(){
  const f=G.followers||0;
  for(let i=FAME_THRESHOLDS.length-1;i>=0;i--){if(f>=FAME_THRESHOLDS[i].followers)return FAME_THRESHOLDS[i];}
  return null;
}
function vacDaysUsed(){return Object.values(G.vacByQuarter||{}).reduce((a,v)=>a+(v?.amount||v||0),0);}
function vacDaysLeft(){return (G.vacDaysTotal||15)-vacDaysUsed();}
// T43 (v88): con la forma {amount} esto devolvía NaN. migrateState ya normaliza
// los saves antiguos; esta guarda cubre lo que se cree en caliente.
function vacTrainingHBonus(q){const v=G.vacByQuarter?.[q];const n=(v&&typeof v==='object')?Number(v.amount):Number(v);return (Number.isFinite(n)?n:0)*1.5;}
// tierDiffMult por modo: escala la desviación desde el neutro (medio) del
// spread local↔élite proporcionalmente a la dificultad — mismo criterio que
// injuryRiskMult/fatigueMult/rivalMult, para que elegir una carrera de tier
// alto pese más cuanto más difícil es el modo (CR-33, v73).
// RC-03 (v125): eran 0,15 y 0,08 para compensar pelotones de cinco. Con quince no hace falta frenarlos.
const _TDM_BASE={local:-0.02, regional:0.01, nacional:-0.03, elite:-0.06}; // desviación desde 1.0 en medio
const _TDM_SCALE={facil:0.7, medio:1.0, dificil:1.3, hardcore:1.6, expres:0.85};
function _tierDiffMultFor(mode){
  const scale=_TDM_SCALE[mode]??1.0;
  const out={};
  for(const tier in _TDM_BASE)out[tier]=Math.round((1+_TDM_BASE[tier]*scale)*100)/100;
  return out;
}
// trainingMult (facil/dificil/hardcore) espeja la progresión ya validada de
// T22 (v89): workIncomeMult sale de sponsorMult con los mismos valores — el
// sueldo del trabajo no debe escalar con tus patrocinadores. Mismo balance.
// sponsorMult en esta misma tabla — antes solo Exprés lo usaba (CR-37, v75).
// T62 (v90): se llama al menos siete veces por tramo y cada llamada reconstruía
// los cinco objetos de configuración más cinco _tierDiffMultFor. Todo lo que
// hay dentro son constantes literales y _tierDiffMultFor es pura (solo lee
// _TDM_SCALE/_TDM_BASE), así que el resultado por modo no cambia nunca en toda
// la partida. OJO: ahora el objeto se comparte entre llamadas — nadie debe
// mutar lo que devuelve modeCfg(); si hace falta cambiar el balance se toca
// aquí, en la tabla, como dice la nota de T29b sobre minPay.
const _MODE_CFG_CACHE={};
// T77/T78 (v90): 95 repeticiones de las mismas dos operaciones con clamp
// (26 legs, 31 energy, 5 hydration + expresiones, y 25 subidas de stat).
//
// Toman el objeto explícitamente en vez de asumir G.runner, al revés de lo que
// pedía la ficha: en race.js `r` es el corredor en unos ámbitos y un rival o un
// resultado en otros, y pasarlo hace que la sustitución sea local y no dependa
// de razonar sobre qué hay en `r` en cada sitio. La transformación se verificó
// aplicándole la inversa: reproduce race.js y canicross.js byte a byte.
//
// Hacen EXACTAMENTE lo que hacía la línea que sustituyen. En particular drain
// no mete un `||0` de cortesía: si el campo llega undefined el resultado sigue
// siendo NaN igual que antes, porque tapar eso aquí sería cambiar comportamiento
// y escondería el bug de quien no inicializó el campo.
// Lo que sube o baja solo durante una carrera (calentamiento, racha, eventos). Lo suma getEffStat().
function sinModificadores(){return {mental:0,velocidad:0,subida:0,bajada:0,resistencia:0};}
// Comer nunca te baja la energía: con el protocolo pro se sale a 110 y un gel la dejaba en 100
function sumaEnergia(r,n){r.energy=Math.max(r.energy,Math.min(100,r.energy+n));}
function sumaPiernas(r,n){r.legs=Math.max(r.legs,Math.min(100,r.legs+n));}
// RC-08 (v125): Resistencia, Nutrición y Mental no cambiaban un segundo. Con 50 se gasta lo normal; con 100, un 30 % menos; con 10, un
// 24 % más. La usan Clásico (piernas con Resistencia, castigos por ir vacío con Mental) y Entrenador.
function cuidaStat(v){return 1.3-0.006*(v??50);}
// Nutrición: comer sólido devuelve también piernas, más cuanto mejor comes (con 50, 4; con 80, 10)
function piernasDeComer(){return Math.max(0,Math.round((getEffStat('nutricion')-30)/5));}
// Mental: por debajo de aquí vas en reserva y frenas. Con la cabeza fuerte aguantas más abajo (con 50, lo normal; con 100, 10 menos)
function umbralReserva(k){return Math.round(LOW_STAT_PENALTIES[k].threshold-(getEffStat('mental')-50)*0.2);}
function drain(o,k,n){o[k]=Math.max(0,o[k]-n);return o[k];}
function bumpStat(o,k,n){o.stats[k]=Math.min(100,(o.stats[k]||50)+n);return o.stats[k];}
// T79 (v93): `G.followers=(G.followers||0)+n` estaba escrito 21 veces (la ficha
// decía ~12) y una vigesimosegunda con el signo cambiado y un suelo:
// `Math.max(0,(G.followers||0)-150)`. El helper lleva el suelo siempre, que en
// las 21 sumas es un no-op (n>0 y followers>=0) y en la resta hace justo lo que
// hacía la línea. La caída porcentual de applyRepDecay() se queda aparte: no es
// un delta, es una proporción, y ya tiene su propio aviso.
function addFollowers(n){G.followers=Math.max(0,(G.followers||0)+n);return G.followers;}

function modeCfg(mode){
  const m=mode||G.gameMode||'medio';
  if(_MODE_CFG_CACHE[m])return _MODE_CFG_CACHE[m];
  return _MODE_CFG_CACHE[m]=_buildModeCfg(m);
}
// rivalAnual (RC-02, v125): lo que aprietan los rivales cada año, con su tope. Multiplica. Se sumaba al final y, con el extra por
// ranking, en Difícil y Hardcore desde el año 4 eras último seguro hasta con 100 en todo.
function _buildModeCfg(m){
  return {
    facil:    {injuryRiskMult:0.4, fatigueMult:0.7, rivalMult:1.04, rivalAnual:{paso:0,tope:0}, startMoney:550, sponsorMult:1.2, workIncomeMult:1.2, trainingMult:1.2, maxYears:99, tierDiffMult:_tierDiffMultFor('facil'),
               fisio:{floor:0.35, onset:75, decay:0.008, cap:0.85}, bankruptcy:{soft:700, hard:null, interest:0.08, minPay:0.25}},
    medio:    {injuryRiskMult:1.0, fatigueMult:1.0, rivalMult:0.985, rivalAnual:{paso:-0.004,tope:-0.02}, startMoney:300, sponsorMult:1.0, workIncomeMult:1.0, trainingMult:1.0, maxYears:99, tierDiffMult:_tierDiffMultFor('medio'),
               fisio:{floor:0.45, onset:65, decay:0.012, cap:0.90}, bankruptcy:{soft:500, hard:null, interest:0.12, minPay:0.25}},
    dificil:  {injuryRiskMult:1.6, fatigueMult:1.3, rivalMult:1.00, rivalAnual:{paso:-0.006,tope:-0.03}, startMoney:180, sponsorMult:0.85,workIncomeMult:0.85, trainingMult:0.85, maxYears:99, tierDiffMult:_tierDiffMultFor('dificil'),
               fisio:{floor:0.55, onset:55, decay:0.016, cap:0.95}, bankruptcy:{soft:400, hard:2500,interest:0.18, minPay:0.25}},
    hardcore: {injuryRiskMult:2.2, fatigueMult:1.6, rivalMult:0.99, rivalAnual:{paso:-0.008,tope:-0.04}, startMoney:150, sponsorMult:0.7, workIncomeMult:0.7, trainingMult:0.7, maxYears:99, tierDiffMult:_tierDiffMultFor('hardcore'),
               fisio:{floor:0.62, onset:50, decay:0.014, cap:1.00}, bankruptcy:{soft:300, hard:1800,interest:0.25, minPay:0.25}},
    expres:   {injuryRiskMult:0.6, fatigueMult:0.8, rivalMult:0.98, rivalAnual:{paso:-0.015,tope:-0.03}, startMoney:500, sponsorMult:1.1, workIncomeMult:1.1, trainingMult:1.5, maxYears:3, tierDiffMult:_tierDiffMultFor('expres'),
               fisio:{floor:0.40, onset:70, decay:0.010, cap:0.88}, bankruptcy:{soft:600, hard:null, interest:0.10, minPay:0.25}},
  }[m]||{injuryRiskMult:1.0,fatigueMult:1.0,rivalMult:0.985,rivalAnual:{paso:-0.004,tope:-0.02},startMoney:300,sponsorMult:1.0,workIncomeMult:1.0,trainingMult:1.0,maxYears:99,tierDiffMult:_tierDiffMultFor('medio'),
         fisio:{floor:0.45,onset:65,decay:0.012,cap:0.90}, bankruptcy:{soft:500,hard:null,interest:0.12,minPay:0.25}};
}
// T29 (v86): única puerta de entrada de dinero involuntario (cierre de
// temporada y penalizaciones vencidas). Las compras voluntarias siguen
// clampadas con Math.max(0,…) en sus propios sitios: no puedes endeudarte
// comprando, solo por no llegar a fin de temporada.
// v119: también lo que se debe sí o sí a mitad de año (el hospital, la multa de un patrocinador). La
// amortización y los intereses van una sola vez por temporada, en cuentasDelCierre().
function applyYearBalance(delta){
  const net=(G.money||0)+delta;
  if(net<0){ G.debt=Math.min(9999999,(G.debt||0)+Math.abs(net)); G.money=0; }
  else G.money=net;
}

// T29b: amortización voluntaria. Disponible en Finanzas y entre carreras, para
// que la deuda sea una decisión recurrente y no un descuento automático.
window.doPayDebt=(amount)=>{
  if((G.debt||0)<=0){showToast('No debes nada');return;}
  const want=(amount==='all')?Math.min(G.debt,G.money||0):Math.min(Number(amount)||0,G.debt,G.money||0);
  if(want<=0){showToast('No tienes con qué pagarla');return;}
  G.debt-=want; G.money-=want;
  if(G.debt<=0){
    G.debt=0;
    showToast('Deuda saldada');
    checkDebtEscalation();   // libera forcedFullTime si estaba activo
  } else {
    showToast(`−${fmtEur(want)} · quedan ${fmtEur(G.debt)}`);
  }
  autoSave();render();
};

// T29 (v86): tres escalones. Nadie debería perder una partida sin haber
// ignorado antes dos avisos claros.
//   1 · Números rojos  — deuda visible y −3 mental por temporada (estrés). Se dice en debtPanel() y en el balance.
//   2 · Vuelta forzosa — jornada al 100% y staff cancelado hasta saldar.
//   3 · Retiro forzoso — solo Difícil/Hardcore, y solo si YA estás en el
//       escalón 2: si trabajas a tope y sigues hundiéndote, no hay salida.
const DEUDA_MENTAL=3;
function checkDebtEscalation(){
  const cfg=modeCfg().bankruptcy||{soft:500,hard:null};

  if((G.debt||0)>0){
    G.runner.stats.mental=Math.max(25,(G.runner.stats.mental||50)-DEUDA_MENTAL);
  } else {
    if(G.forcedFullTime){
      G.forcedFullTime=false;
      if(typeof showToast==='function')showToast('Deuda saldada: vuelves a elegir tu jornada');
    }
    return;
  }

  // Escalón 3 antes que el 2: si ya estabas forzado y has superado el techo,
  // se acabó, y no tiene sentido volver a lanzar la pantalla del escalón 2.
  if(cfg.hard!=null && G.forcedFullTime && G.debt>=cfg.hard){
    G.careerEnded='bankruptcy';
    G.screen='careerEnd';
    return;
  }

  if(G.debt>=cfg.soft && !G.forcedFullTime){
    G.forcedFullTime=true;
    // T22 (v89): currentWorkPct() ya devuelve 100 con forcedFullTime; estas dos
    // líneas son redundantes a propósito, para que G.workByQuarter no mienta si
    // alguien lo inspecciona directamente.
    G.workPct=100;
    G.workByQuarter={1:100,2:100,3:100,4:100};
    // Si no puedes pagar al fisio, el fisio se va. Sin esto la deuda no tiene
    // suelo: seguirías pagando €550/mes de staff mientras te hundes.
    G.spending={fisio:false,entrenador:false,suplementos:false};
    // doNextYear() sigue ejecutándose tras esta llamada y fija G.screen='workSetup'
    // al final, así que además de la pantalla se deja una marca transitoria que
    // ese cierre de temporada consume. No va en PERSISTENT_UNDERSCORE_KEYS.
    G.screen='debtCrisis';
    G._debtCrisisPending=true;
  }
}

// RC-132 (v119): las horas libres de todo el año salían del trimestre que tuvieras abierto. Es la media de los cuatro.
function fameHoursYear(){
  return Math.round([1,2,3,4].reduce((a,q)=>a+Math.max(0,(curWorkOpt(q)?.trainingH||5)+vacTrainingHBonus(q)-trainingHoursOf(q)),0)/4);
}
function availableFameHours(){return Math.max(0,fameHoursYear()-(G.fameHoursUsed||0));}
function getExpressSponsors(){
  // Returns 2 sponsor candidates appropriate to current year
  const year=G.year||1;
  const tier=year<=1?1:year<=2?2:2;
  const pool=SPONSORS_DB.filter(s=>(s.tier===tier||(year>=2&&s.tier===1))&&!sponsorVetado(s));
  // Una por categoría: el bucle de abajo ya fuerza la variedad con picked.find
  const picked=[];
  const shuffled=shuffle(pool);
  for(const s of shuffled){
    if(!picked.find(p=>p.cat===s.cat))picked.push(s);
    if(picked.length>=2)break;
  }
  // fallback: just first 2
  if(picked.length<2){for(const s of shuffled){if(!picked.includes(s))picked.push(s);if(picked.length>=2)break;}}
  return picked.slice(0,2);
}

// El mando del reloj, fuera de la partida: dentro, cargar otra con él en marcha lo dejaba suelto (RC-155, v124)
let _xpReloj=null;
function startExpressTimer(defaultChoiceIdx){
  clearExpressTimer();
  G._xpTimerVal=7;
  _xpReloj=setInterval(()=>{
    if(relojParado())return;
    G._xpTimerVal=(G._xpTimerVal||7)-1;
    const bar=document.getElementById('xp-timer-bar');
    const num=document.getElementById('xp-timer-num');
    if(bar)bar.style.width=(G._xpTimerVal/7*100)+'%';
    if(num)num.textContent=G._xpTimerVal;
    if(G._xpTimerVal<=0){
      clearExpressTimer();
      G.xpRespuestas={...G.xpRespuestas,tarde:(G.xpRespuestas?.tarde||0)+1};
      // T34 (v88): si defaultChoiceIdx no existía no se resolvía nada y el
      // jugador se quedaba encallado en la pantalla del evento sin contador.
      // Ahora cae a la primera opción válida y, si no hay ninguna, cierra el
      // evento y devuelve al tramo en vez de dejar la partida muerta.
      const ev=G.midRaceEvent;
      if(!ev){return;}
      const choices=Array.isArray(ev.choices)?ev.choices:[];
      const pick=choices[defaultChoiceIdx]||choices[0];
      if(pick&&pick.id!=null){
        resolveMidRaceEvent(ev.id,pick.id);
      } else {
        console.warn('startExpressTimer: evento sin opciones válidas →',ev.id);
        G.midRaceEvent=null;G.screen='segment';render();
      }
    }
  },1000);
}

function clearExpressTimer(){
  if(_xpReloj){clearInterval(_xpReloj);_xpReloj=null;}
}
function getBodyLoad(){return Math.max(0,Math.min(100,Math.round(G.bodyLoad||0)));}
function hasFisio(){return G.spending.fisio||G.club?.hasFisio;}
// T46 · bajas por lesión: una sola cuenta para el juego, el modo dev y los textos de
// ayuda (v96). La ayuda decía «Fractura: 4 carreras (2 con fisio)» escrito a mano.
// La fractura (racesBlocked = INJURY_BLOCK_SEASON) bloquea las carreras que quedan en
// la temporada; con fisio, su fisioDiscount de esas, redondeando arriba y mínimo una.
// Ya no se guarda el 999 en injuryRacesLeft: se cuenta al lesionarse. racesLeft son las
// carreras del calendario posteriores a la lesión.
function injuryRacesBlocked(type,withFisio,racesLeft){
  const inj=INJURY_TYPES[type];if(!inj)return 0;
  const b=inj.racesBlocked||0;
  const disc=inj.fisioDiscount||0.5;
  if(b===INJURY_BLOCK_SEASON){
    const left=Math.max(0,racesLeft||0);
    return (withFisio&&left>0)?Math.max(1,Math.ceil(left*disc)):left;
  }
  return withFisio?Math.max(0,Math.round(b*disc)):b;
}
// Con una lesión a cuestas se sale como ella diga: la cena, el calentamiento, la descarga y la racha no cambian nada.
// RC-80 (v125): con fisio, dos quintos menos de daño. Lo decía la pantalla y no pasaba.
function comoSales(tipo){
  const s=INJURY_TYPES[tipo]?.nextRaceStats;if(!s)return null;
  const f=x=>hasFisio()?Math.round(100-(100-x)*0.6):x;
  return {energy:f(s.energy),legs:f(s.legs),hydration:f(s.hydration)};
}
function saleTocado(){return G.injuryType?comoSales(G.injuryType):null;}
// RC-34 (v120): lo que te vas a perder de verdad, con el fisio, Exprés (una como mucho) y lo que quede de calendario
function bajaTexto(){
  const quedan=racesLeftAfterCurrent(),n=Math.min(G.injuryRacesLeft||0,quedan,G.gameMode==='expres'?1:Infinity);
  if(!quedan)return 'No te quedan carreras este año: no te pierdes ninguna.';
  if(!n)return 'Puedes correr la siguiente, pero saldrás con molestias.';
  return n>=quedan?(n===1?'Te pierdes la carrera que queda este año.':`Te pierdes las ${n} carreras que quedan este año.`)
    :n===1?'Te pierdes la próxima carrera.':`Te pierdes las próximas ${n} carreras.`;
}
// Por qué estás de baja: una hospitalización o una gripe no son una lesión, y salían como «Lesión»
function motivoBaja(){
  const inj=INJURY_TYPES[G.injuryType];
  return inj&&!inj.canRace?inj.label:(G.postRaceConsequence?.label||inj?.label||'Lesión');
}
// Carreras del calendario que quedan después de la que se está corriendo.
function racesLeftAfterCurrent(){return Math.max(0,(G.selectedRaces||[]).length-(G.currentRaceIdx||0)-1);}
function injuryBlockText(type){
  const inj=INJURY_TYPES[type];if(!inj)return '';
  if(inj.racesBlocked===INJURY_BLOCK_SEASON)
    return 'baja el resto de la temporada (con fisio, el '+Math.round((inj.fisioDiscount||0.5)*100)+' % de las carreras que queden)';
  const sin=injuryRacesBlocked(type,false);
  if(sin===0)return 'corres, pero sales con menos';
  const con=injuryRacesBlocked(type,true);
  const n=x=>x+' carrera'+(x!==1?'s':'');
  return n(sin)+' de baja'+(con<sin?' ('+(con>0?n(con):'ninguna')+' con fisio)':'');
}
// v96 · Secuela recuperable (decisión del 2026-09-15). Los stats que quita una lesión
// eran permanentes. Ahora lo perdido se apunta en G.injurySequel y vuelve poco a poco:
// un 15 % de lo pendiente por cada carrera que pasa (salvo con la carga en aviso 2), la
// mitad en pretemporada y un extra con cada acción de recuperación entre carreras; todo
// ×1,5 con fisio. No pasa por statCapMult: es devolver lo que era tuyo, no entrenar.
// Cifras de partida: se miden jugando y se tocan aquí, nunca en la lógica.
const INJURY_SEQUEL_RECOVERY={perRace:0.15,preseason:0.5,fisioMult:1.5,session:0.10,massage:0.06,rest:0.04};
function applyInjuryStatPenalty(type){quitaConSecuela(INJURY_TYPES[type]?.statPenalty);}
// {resistencia:-8}: lo quita y lo apunta para que vuelva
function quitaConSecuela(quita){
  if(!quita)return;
  if(!G.injurySequel||typeof G.injurySequel!=='object')G.injurySequel={};
  Object.entries(quita).forEach(([k,v])=>{
    const before=G.runner.stats[k]||50;
    const after=Math.max(10,before+v);
    G.runner.stats[k]=after;
    if(before>after)G.injurySequel[k]=(G.injurySequel[k]||0)+(before-after);
  });
}
function recoverInjurySequel(frac){
  if(!G.injurySequel||typeof G.injurySequel!=='object'||!(frac>0))return 0;
  return devuelveSecuela(G.injurySequel,G.runner.stats,Math.min(1,frac*(hasFisio()?INJURY_SEQUEL_RECOVERY.fisioMult:1)));
}
// Devuelve a `stats` la parte `f` de lo que queda en la secuela `s`. También la usa Entrenador (v116).
function devuelveSecuela(s,stats,f){
  let total=0;
  Object.keys(s).forEach(k=>{
    const pend=s[k]||0;
    if(pend>0){
      const give=Math.min(pend,Math.max(1,Math.round(pend*f)));
      stats[k]=Math.min(100,(stats[k]||50)+give);
      s[k]=pend-give;total+=give;
    }
    if(!(s[k]>0))delete s[k];
  });
  return total;
}
function injurySequelText(){
  return Object.entries(G.injurySequel||{}).filter(([,v])=>v>0).map(([k,v])=>`${k} −${v}`).join(' · ');
}
// v96 · Un DNF de Clásico/Exprés se apunta en los dos historiales con la forma de T45.
// Solo la baja por lesión dejaba fila: el abandono, voluntario o forzado, no aparecía ni
// en el balance de temporada ni en la carrera deportiva. `extra` añade campos a la fila
// de raceResults (la baja lleva injured e injuryLabel).
function recordDNF(race,reason,extra){
  if(!race)return;
  G.raceResults.push({id:race.id,name:race.name||'',time:0,pos:null,dnf:true,dnfReason:reason,prize:0,all:[],statGains:[],...(extra||{})});
  if(!Array.isArray(G.careerHistory))G.careerHistory=[];
  G.careerHistory.push({name:race.name||'',year:G.year,time:0,pos:null,dnf:true,dnfReason:reason,prize:0,ranking:G.ranking});
  animoTrasCarrera(G.raceResults[G.raceResults.length-1]);
}
// T18 (v83): el fisio ya no da inmunidad. Protege bien con el cuerpo fresco y
// pierde efecto conforme sube la carga corporal, hasta dejar de cubrirte en los
// modos duros. Los cuatro puntos de riesgo de lesión de race.js usan esta única
// función: antes había tres tratamientos distintos (×0,35, ×0,45 e inmunidad).
// Enlaza con las sesiones puntuales de «Entre carreras»: bajar carga recupera
// cobertura sin tocar el contrato.
function fisioInjuryMult(load){
  if(!hasFisio())return 1;
  const f=modeCfg().fisio||{floor:0.45,onset:65,decay:0.012,cap:0.90};
  const L=Number.isFinite(load)?load:getBodyLoad();
  return Math.min(f.cap, f.floor + Math.max(0, L - f.onset) * f.decay);
}
function hasClubEntrenador(){return G.spending.entrenador||G.club?.hasEntrenador;}

// Umbrales de carga corporal dinámicos por dificultad (más lesión-riesgo = umbrales más bajos)
function getLoadThresholdsByMode(){
  const mult=modeCfg().injuryRiskMult;
  if(mult<=0.4)return {warningLevel1:70,warningLevel2:85,criticalLevel:95};   // Fácil
  if(mult<=0.6)return {warningLevel1:65,warningLevel2:80,criticalLevel:90};   // Exprés
  if(mult<=1.0)return {warningLevel1:55,warningLevel2:70,criticalLevel:85};   // Medio/Coach
  if(mult<=1.6)return {warningLevel1:45,warningLevel2:60,criticalLevel:75};   // Difícil
  return {warningLevel1:35,warningLevel2:50,criticalLevel:65};                // Hardcore
}

// RC-102 (v125): en qué aviso estás, de 0 a 3. De aquí salen los avisos y también el riesgo: en Hardcore gritaba «cuerpo al
// límite» con 65 y el riesgo empezaba en 70, igual que en Fácil.
function nivelCarga(load){
  const t=getLoadThresholdsByMode(),L=Number.isFinite(load)?load:getBodyLoad();
  return L>=t.criticalLevel?3:L>=t.warningLevel2?2:L>=t.warningLevel1?1:0;
}
// RC-09 (v125): no bajaba nunca de un año a otro, y todo el que no pagaba una sesión en cada carrera vivía a 90-99
const INVIERNO_CARGA=0.6;
function cargaTrasInvierno(){return Math.round((G.bodyLoad||0)*INVIERNO_CARGA);}
// Color de aviso según carga actual + dificultad
function getLoadWarningColor(load){
  const t=getLoadThresholdsByMode();
  if(load<t.warningLevel1)return null;
  const mode=G.gameMode||'medio';
  const palette={
    // Paso 6 (2026-10-30): con tokens; los matices por dificultad se perdían en dos ámbar y dos rojos
    facil:    {n1:'var(--avi)', n2:'var(--avi)'},
    expres:   {n1:'var(--avi)', n2:'var(--avi)'},
    medio:    {n1:'var(--avi)', n2:'var(--neg)'},
    coach:    {n1:'var(--avi)', n2:'var(--neg)'},
    dificil:  {n1:'var(--avi)', n2:'var(--neg)'},
    hardcore: {n1:'var(--neg)', n2:'var(--neg)'},
  };
  const p=palette[mode]||palette.medio;
  return load>=t.warningLevel2?p.n2:p.n1;
}

// Mensaje de aviso escalado por dificultad — {msg, color}
function getLoadWarningMsg(load){
  const t=getLoadThresholdsByMode();
  if(load<t.warningLevel1)return {msg:'',color:null};
  const mode=G.gameMode||'medio';
  const color=getLoadWarningColor(load);
  const messages={
    facil:    {n1:'Las piernas pesan un poco.', n2:'Llevas mucha carga. Conviene un respiro.', crit:'Llevas demasiada carga: puedes lesionarte.'},
    expres:   {n1:'Las piernas pesan un poco.', n2:'Llevas mucha carga. Conviene un respiro.', crit:'Llevas demasiada carga: puedes lesionarte.'},
    medio:    {n1:'Las piernas pesan. Sin descanso irá a más.', n2:'Llevas mucha carga: puedes lesionarte.', crit:'Llevas demasiada carga: es fácil que te lesiones.'},
    coach:    {n1:'Las piernas pesan. Sin descanso irá a más.', n2:'Llevas mucha carga: puedes lesionarte.', crit:'Llevas demasiada carga: es fácil que te lesiones.'},
    dificil:  {n1:'Llevas carga, y empieza a haber riesgo.', n2:'Llevas mucha carga: es fácil que te lesiones.', crit:'Llevas demasiada carga: vas camino de lesionarte.'},
    hardcore: {n1:'Llevas carga. Mira cada tramo.', n2:'Llevas mucha carga: es fácil que te lesiones.', crit:'Llevas demasiada carga: vas camino de lesionarte. Se puede abandonar.'},
  };
  const m=messages[mode]||messages.medio;
  const msg=load>=t.criticalLevel?m.crit:(load>=t.warningLevel2?m.n2:m.n1);
  return {msg,color};
}

// Señales pasivas según nivel de carga
function bodyLoadHint(){
  const load=getBodyLoad();
  const fisio=hasFisio();
  const t=getLoadThresholdsByMode();
  if(load>=t.criticalLevel)return {type:'danger',msg:'Llevas demasiada carga. Lo próximo que hagas puede romperte.'};
  if(load>=t.warningLevel2&&!fisio)return {type:'warn',msg:'Semanas de mucha carga, y sin fisio. Un respiro no vendría mal.'};
  if(load>=t.warningLevel2&&fisio)return {type:'warn',msg:'Llevas mucha carga. El fisio ayuda, pero no hace milagros.'};
  if(load>=t.warningLevel1)return {type:'hint',msg:'Algo de carga. Nada que no quite una noche larga.'};
  if(load>=t.warningLevel1-15)return {type:'hint',msg:'Vas bien. Ni cansancio ni agujetas.'};
  return null;
}

// Las cifras son las de un año entero de bloque; un trimestre suma su parte
// (TRAINING_QUARTER_SCALE), también la rebaja del fisio.
// Lo que deja la jornada de ese trimestre (RC-210, v134). En Exprés no se trabaja
function cargaJornada(q){return G.gameMode==='expres'?0:curWorkOpt(q)?.carga||0;}
function bodyLoadAfterTraining(blockId,q){
  const deltas={volumen:18,velocidad:12,tecnico:10,recuperacion:-12,taper:-18,cruzado:4};
  const base=deltas[blockId]||0;
  // Con edad, la recuperación activa es menos efectiva
  const aged=base<0?base*(1-agingDeg()*0.5):base;
  return Math.max(0,Math.min(100,Math.round((G.bodyLoad||0)+(aged-(hasFisio()?5:0))*TRAINING_QUARTER_SCALE+(q?cargaJornada(q):0))));
}

// ── Entreno trimestral (2026-11-01, TG-Diseno-Entreno-Trimestral § 6) ──
// Un bloque por trimestre en G.trainingPlan, elegidos en la pretemporada. Cada uno se
// suma al acabar su trimestre: initRace() aplica los de los trimestres anteriores al
// de la carrera y applyTraining(), al cerrar la temporada, los que queden.
function trainingBlockOf(q){return TRAINING_BLOCKS.find(b=>b.id===G.trainingPlan?.[q])||null;}
function trainingPlanComplete(){return QUARTERS.every(q=>trainingBlockOf(q.n));}
function trainingHoursOf(q){return trainingBlockOf(q)?.hours||8;}
// Un trimestre ya sumado, o el de la carrera en curso, no se cambia.
function trainingQuarterLocked(q){
  if(G.trainingApplied?.[q])return true;
  if(!(G.raceResults.length>0||G.currentRaceIdx>0))return false;
  const cur=G.selectedRaces[G.currentRaceIdx]?.quarter||5;
  return q<=cur;
}
// El primer trimestre sin sumar es el que se lleva el ×0,5 de haber llegado a cero.
function trainingNextQuarter(){return QUARTERS.find(q=>!G.trainingApplied?.[q.n])?.n||null;}
function trainingQuarterEff(q){
  const se=getSeasonEffects(TRAINING_QUARTER_MONTH[q]);
  const zero=G.zeroedOutThisRace&&q===trainingNextQuarter()?0.5:1;
  return effForWork(q)*(1+se.trainingMod)*(modeCfg().trainingMult||1.0)*(1-agingDeg()*0.6)*zero;
}
// Lo que sumará cada stat un bloque en el trimestre q, sin el evento aleatorio (no se
// puede saber). Con decimales: un trimestre da poco y el resto se guarda en trainingCarry.
function trainingBlockGains(b,q){
  const eff=trainingQuarterEff(q)*(b.crossBlock&&G.injuryType?1.3:1);
  const fx=b.taperBlock?{mental:2}:b.effects;
  const out={};
  Object.entries(fx).forEach(([k,v])=>{
    if(!v)return;
    const capLegs=b.taperBlock?1:statCapMult(G.runner.stats[k])*legsTrainingMult(k);
    out[k]=v*TRAINING_QUARTER_SCALE*eff*capLegs;
  });
  return out;
}
// Trimestres seguidos con el bloque id si se elige para q (contando q y lo ya entrenado).
function trainingStreak(q,id){
  const m=G.trainingMomentum;
  let n=1;
  for(let i=q-1;i>=1;i--){
    if(G.trainingApplied?.[i])return n+(m&&m.blockId===id?m.count:0);
    if(G.trainingPlan?.[i]!==id)return n;
    n++;
  }
  return n+(m&&m.blockId===id?m.count:0);
}
function applyQuarterBlock(q){
  if(!G.trainingApplied)G.trainingApplied={1:false,2:false,3:false,4:false};
  if(G.trainingApplied[q])return;
  const b=trainingBlockOf(q);
  if(!b){G.trainingApplied[q]=true;G.bodyLoad=Math.min(100,(G.bodyLoad||0)+cargaJornada(q));return;}
  const m=G.trainingMomentum;
  G.trainingMomentum=m&&m.blockId===b.id?{blockId:b.id,count:m.count+1}:{blockId:b.id,count:1};
  const gains=trainingBlockGains(b,q);   // antes de marcarlo: lleva el ×0,5 si toca
  G.trainingApplied[q]=true;
  G.zeroedOutThisRace=false;
  G.trainingEff=1;   // RC-131 (v121): «este bloque» es este; castigaba todos los que quedaban del año
  const tev=G.trainingEvent||getTrainingEvent(b.id,q);
  G.trainingEvent=null;
  const before={...G.runner.stats};
  if(tev){
    if(tev.statBonus)Object.entries(tev.statBonus).forEach(([k,v])=>{G.runner.stats[k]=Math.max(10,Math.min(100,(G.runner.stats[k]||50)+v));});
    if(tev.loadMod)G.bodyLoad=Math.max(0,Math.min(100,(G.bodyLoad||0)+tev.loadMod));
  }
  if(!G.trainingCarry)G.trainingCarry={};
  Object.entries(gains).forEach(([k,v])=>{
    const raw=v*(tev?.effMult||1)+(G.trainingCarry[k]||0);
    const n=Math.round(raw);
    G.trainingCarry[k]=raw-n;
    G.runner.stats[k]=Math.max(10,Math.min(100,G.runner.stats[k]+n));
  });
  G.bodyLoad=bodyLoadAfterTraining(b.id,q);
  if(b.crossBlock&&G.injuryType&&G.injuryRacesLeft>0)G.injuryRacesLeft=Math.max(0,G.injuryRacesLeft-1);
  if(b.taperBlock)G.taperBonus=true;
  const deltas={};
  Object.keys(G.runner.stats).forEach(k=>{if(G.runner.stats[k]!==before[k])deltas[k]=[before[k],G.runner.stats[k]];});
  if(!G.trainingLog)G.trainingLog={};
  G.trainingLog[q]={block:b.id,event:tev?.id||null,deltas};
  if(G.lifecyclePhase==='overlap')G.trainingLog[q].horasAtleta=horasAtleta(q);   // v116: cuentan las de cada trimestre
  (G.trainingNews=G.trainingNews||[]).push(q);
}
function applyTrainingUpTo(q){for(let i=1;i<q;i++)applyQuarterBlock(i);}
// «Tu bloque de Q1 (Volumen alto): Resistencia 55 → 57 · …», para la previa y el balance.
function trainingDeltasText(log){
  const d=Object.entries(log?.deltas||{}).map(([k,[a,b]])=>`${statTxt(k)} ${a} → ${b}`);
  return d.length?d.join(' · '):'todo sigue igual';
}

// DS01 (v95): lo que suma una carrera a la carga corporal, sin mirar de quién es.
// Entrenador lo usa sobre la carga del atleta; bodyLoadAfterRace, sobre la del corredor.
function raceLoadGain(raceKm){return raceKm>=50?22:raceKm>=35?16:raceKm>=28?12:8;}
function bodyLoadAfterRace(raceKm){
  const add=raceLoadGain(raceKm);
  const fisioRedux=hasFisio()?6:0;
  const agingExtra=Math.round(agingDeg()*10); // hasta +5 extra pts a los 54
  return Math.max(0,Math.min(100,(G.bodyLoad||0)+add+agingExtra-fisioRedux));
}

// ══════════════════════════════════════
//  CLIMA Y ESTACIONES
// ══════════════════════════════════════
function getSeason(month){
  if([12,1,2].includes(month))return 'invierno';
  if([3,4,5].includes(month))return 'primavera';
  if([6,7,8].includes(month))return 'verano';
  return 'otoño';
}

function getSeasonEffects(month){
  const s=getSeason(month);
  return {
    invierno:{label:'Invierno',trainingMod:-0.08,note:'Con frío y nieve, el entreno rinde un 8 % menos.'},
    primavera:{label:'Primavera',trainingMod:0.05,note:'Con este tiempo, el entreno rinde un 5 % más.'},
    verano:{label:'Verano',trainingMod:0.0,note:'Hace calor: en carrera se bebe más.'},
    otoño:{label:'Otoño',trainingMod:-0.03,note:'Se hace de noche antes: el entreno rinde un 3 % menos.'},
  }[s];
}
// ── EL ÁNIMO (v137, RC-216) ─────────────────────────────────────
// Sustituye a la racha escondida (de −5 a +5 de Mental por las cuatro últimas carreras), que no movía nada de lo que te pasa.
const acota=(v,a,b)=>Math.max(a,Math.min(b,v));
function animoHoy(){const n=Number(G.animo);return Number.isFinite(n)?n:ANIMO.normal;}
function cambiaAnimo(n){G.animo=acota(animoHoy()+(n||0),0,100);}
function animoFrase(){const [,txt,clase]=ANIMO.frases.find(x=>animoHoy()>=x[0]);return {txt,clase};}
// En carrera, de −6 a +6 de Mental; en el entreno en marcha, hasta un 5 % arriba o abajo
function animoMental(){return Math.round(acota((animoHoy()-ANIMO.normal)*0.2,-6,6));}
function animoEntreno(){return 1+acota((animoHoy()-ANIMO.normal)/30,-1,1)*0.05;}
// Vuelve solo a lo normal, un poco en cada carrera; y el resultado lo mueve
function animoVuelve(parte){G.animo=animoHoy()+(ANIMO.normal-animoHoy())*parte;}
function comoFue(r){
  if(!r)return null;
  if(isDNF(r))return r.dnfReason==='abandono'?'abandono':'lesion';
  const n=r.all?.length||15;
  return r.pos===1?'gana':r.pos<=3&&n>=8?'podio':r.pos<=Math.ceil(n/2)?'bien':r.pos>Math.ceil(n*0.7)?'mal':'igual';
}
// Un bajón nunca es una caída sin salida: desde abajo se vuelve antes, lo malo pesa menos cuanto peor estás, y a la
// tercera carrera mala seguida, un tercio: ya no es noticia
function animoTrasCarrera(r){
  const antes=animoHoy(),n=(ANIMO.resultado[comoFue(r)]||0)+(r.zeroedOut?ANIMO.resultado.vacio:0)+(!isDNF(r)&&nivelCarga()>=2?ANIMO.resultado.cargado:0);
  animoVuelve(antes<ANIMO.normal?ANIMO.sube:ANIMO.vuelve);
  const seguidas=(G.raceResults||[]).slice(-3),harto=seguidas.length===3&&seguidas.every(x=>comoFue(x)==='mal');
  cambiaAnimo(n<0?n*acota((antes-20)/40,0.15,1)*(harto?1/3:1):n);
}
function ultimaCarrera(){const c=comoFue((G.raceResults||[]).slice(-1)[0]);return ['mal','abandono'].includes(c)?'mal':['gana','podio'].includes(c)?'podio':c;}
function animoHTML(){const f=animoFrase();
  return `<div class="pz-linea" style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span class="pz-label">Ánimo <button class="tip-btn" onclick="showTip('Ánimo','Cómo estás estas semanas. Lo mueven los resultados y lo que te pasa entre carreras; correr con mucha carga lo baja. Vuelve solo a lo de siempre.<br><br>En carrera te da o te quita algo de <strong>Mental</strong>, y con ganas el entreno rinde algo más.')">ⓘ</button></span><span class="pz-diag ${f.clase}" style="text-align:right"><b>${f.txt}</b></span></div>`;}

// ── LO QUE PASA ENTRE CARRERAS (v137) ───────────────────────────
const RESERVA_TXT={energia:'energía',piernas:'piernas',agua:'hidratación'};
function animoTxt(n){const a=Math.abs(n);return (n>0?'te anima':'te desanima')+(a>=12?' mucho':a<=4?' un poco':'');}
function proximaTxt(p){
  const L=Object.entries(p||{}).filter(([,v])=>v),res=L.filter(([k])=>RESERVA_TXT[k]).map(([k,v])=>masMenos(v)+' '+RESERVA_TXT[k]),hab=L.filter(([k])=>!RESERVA_TXT[k]).map(([k,v])=>masMenos(v)+' '+statTxt(k));
  return [res.length?'sales con '+res.join(' y '):'',hab.length?hab.join(' y ')+' en la próxima':''].filter(Boolean).join(', ');
}
// Todo lo que hace una opción, en palabras: lo escribe el botón
function efectosEntre(o){
  const L=[o.animo?animoTxt(o.animo):'',o.cost?'−'+fmtEur(o.cost):'',o.gana?'+'+fmtEur(o.gana):'',o.seg?masMenos(o.seg)+' seguidores':'',o.carga?'carga '+masMenos(o.carga):'',
    o.bloque?'este bloque rinde al '+Math.round(o.bloque*100)+' %':'',proximaTxt(o.prox)].filter(Boolean);
  if(o.azar){const a=o.azar,si=efectosEntre(a.si),no=efectosEntre(a.no);L.push(vecesDe(a.p)+' '+a.cuando+(si?': '+si:'')+(no?'; si no, '+no:''));}
  return L.join(', ');
}
// El evento, listo para guardar y pintar
function montaEntre(id){
  const e=BETWEEN_EVENTS.find(x=>x.id===id);if(!e)return null;
  return {id:e.id,title:e.title,desc:e.desc,choices:e.choices.map(c=>c.effect?{...c}:{...c,text:`${c.text} (${efectosEntre(c)||'sin coste'})`})};
}
function candidatosEntre(){
  const xp=G.gameMode==='expres',mes=G.selectedRaces[G.currentRaceIdx]?.month,bajo=animoHoy()<ANIMO.bajo;
  return BETWEEN_EVENTS.filter(e=>!(xp&&e.clasico)&&(!e.meses||e.meses.includes(mes))&&(!e.bajon||bajo)&&(!e.si||e.si()))
    .map(e=>({id:e.id,peso:e.cargado&&nivelCarga()>=1?8:e.bajon?4:e.meses||e.si||e.choices[0].effect?2:1}));
}
// Lo que hace una opción. Devuelve lo que se cuenta si iba a suertes
function aplicaEntre(o){
  if(o.animo)cambiaAnimo(o.animo);
  if(o.gana)G.money=(G.money||0)+o.gana;
  if(o.seg)addFollowers(o.seg);
  if(o.carga)G.bodyLoad=acota((G.bodyLoad||0)+o.carga,0,100);
  if(o.bloque)G.trainingEff=o.bloque<1?Math.min(G.trainingEff,o.bloque):G.trainingEff*o.bloque;
  if(o.prox){if(!G.proxima)G.proxima={};for(const [k,v] of Object.entries(o.prox))G.proxima[k]=(G.proxima[k]||0)+v;}
  if(!o.azar)return null;
  const sale=Math.random()<o.azar.p?o.azar.si:o.azar.no,ef=efectosEntre(sale);
  aplicaEntre(sale);
  return sale.txt+(ef?' '+ef.charAt(0).toUpperCase()+ef.slice(1)+'.':'');
}

// ── LA MEMORIA DE LOS EVENTOS (v136, RC-216) ─────────────────────
// Cada lista de eventos («carrera», «entre», «canicross»…) lleva su cuenta de veces: carreras, huecos o años. Lo que ha
// salido no vuelve en las MEMORIA_EVENTOS siguientes; si no queda nada nuevo que encaje, vuelve algo de lo más antiguo.
// Así añadir eventos hace que se repitan menos, no que salgan más: si pasa algo lo decide otro dado, antes.
const MEMORIA_EVENTOS=12;
const MEMORIA_ESPERA={carrera:3,ultra:3,backyard:1,entrenador:3,entrenador_salida:3,club_carrera:9,club_frase:25};   // y ni aun así vuelve lo de las tres últimas carreras: mejor un tramo sin nada
function memoriaDe(lista){
  if(!G.memoria||typeof G.memoria!=='object')G.memoria={};
  const m=G.memoria[lista];
  if(!m||!m.vistos||!m.textos)G.memoria[lista]={vez:Number(m&&m.vez)||0,vistos:{},textos:{}};
  return G.memoria[lista];
}
// Empieza otra carrera (o hueco, o año) de esa lista
function pasaVez(lista){memoriaDe(lista).vez++;}
// Hace cuántas veces salió: 0 es en esta misma, Infinity es nunca. Solo mira.
function haceQueSalio(lista,id){const m=(G.memoria||{})[lista],v=m&&m.vistos&&m.vistos[id];return v==null?Infinity:(m.vez||0)-v;}
function recuerdaEvento(lista,id){const m=memoriaDe(lista);m.vistos[id]=m.vez;}
// De los que encajan, los que tocan. lista: [{id, peso}]; id es con el que se recuerda. Solo mira: lo usa también el panel.
function eventosQueTocan(lista,encajan){
  const hace=e=>haceQueSalio(lista,e.id),libres=encajan.filter(e=>hace(e)>(MEMORIA_ESPERA[lista]||0)),nuevos=libres.filter(e=>hace(e)>MEMORIA_EVENTOS);
  if(nuevos.length)return nuevos;
  // El tercio más antiguo, y no el más antiguo a secas: con pocas opciones saldrían siempre en el mismo orden
  return libres.sort((a,b)=>hace(b)-hace(a)).slice(0,Math.ceil(libres.length/3));
}
function eligeEvento(L){
  let x=Math.random()*L.reduce((s,e)=>s+(e.peso??1),0);
  for(const e of L){x-=e.peso??1;if(x<0)return e;}
  return L[L.length-1]||null;
}
function sorteaEvento(lista,encajan){
  const e=eligeEvento(eventosQueTocan(lista,encajan));
  if(e)recuerdaEvento(lista,e.id);
  return e;
}
// Qué forma de contarlo toca: ninguna se repite hasta que han salido todas. caben: los números de las que encajan hoy
function sorteaTexto(lista,id,caben){
  const m=memoriaDe(lista);let ya=m.textos[id]||[],L=caben.filter(n=>!ya.includes(n));
  if(!L.length){const ultima=ya[ya.length-1];ya=[];L=caben.length>1?caben.filter(n=>n!==ultima):caben;}
  const n=L[Math.floor(Math.random()*L.length)];
  m.textos[id]=[...ya,n];
  return n;
}
function getTrainingEvent(blockId,q){
  const ft=window.devTake?.('trainingEvent');   // DEV: evento armado desde el panel
  if(ft)return TRAINING_EVENTS_POOL.find(e=>e.id===ft)||null;
  // ~1 por temporada: se tira el dado en cada trimestre aplicado
  if(Math.random()>TRAINING_EVENT_PROB) return null;
  // Momentum: con TRAINING_MOMENTUM_STREAK trimestres seguidos del mismo bloque (contando
  // este, y cruzando temporadas), sube la probabilidad de revelación o estancamiento
  const momentum=G.trainingMomentum;
  let pool=[...TRAINING_EVENTS_POOL];
  if(momentum&&momentum.blockId===blockId&&momentum.count>=TRAINING_MOMENTUM_STREAK){
    pool=pool.map(e=>({...e,prob:e.id==='revelation'?e.prob*2.2:e.id==='plateau'?e.prob*2.0:e.prob}));
  }
  const total=pool.reduce((a,e)=>a+e.prob,0);
  let r=Math.random()*total;
  // A-40 (v121): el calor extremo salía en enero y «mismo estímulo», la primera vez. Si no viene a cuento, no pasa nada
  const cabe=e=>!(q&&e.trimestres&&!e.trimestres.includes(q))&&!(q&&e.racha&&!(momentum?.blockId===blockId&&momentum.count>=e.racha));
  for(const ev of pool){if((r-=ev.prob)<=0)return cabe(ev)?ev:null;}
  return null;
}
function seasonWeatherMultiplier(month){
  const s=getSeason(month);
  if(s==='verano')return 1.4;
  if(s==='invierno')return 0.8;
  return 1.0;
}
function generateMonthlyEvents(){
  // T26 (v88): esto hacía G.monthlyEvents=[] y se llevaba por delante los eventos
  // que el jugador no había atendido — incluidos los económicos, que son los que
  // más pesan. Ahora los pendientes sobreviven y los nuevos se añaden detrás.
  // El de ascenso laboral no se duplica: se comprueba antes de volver a crearlo.
  const pending=(G.monthlyEvents||[]).filter(e=>e&&!e.resolved);
  G.monthlyEvents=pending;
  const hasClub=G.club&&G.club.id!=='none';
  const curPct=currentWorkPct(4),hasWork=sueldoDe(curPct)>0;   // se cierra el año: el último trimestre (v119)
  const pool=MONTHLY_EVENTS_POOL.filter(e=>(!e.requiresClub||hasClub)&&(!e.requiresWork||hasWork)&&(!e.requiresFisio||hasFisio()));
  pasaVez('mensual');
  if(Math.random()<0.6){const e=sorteaEvento('mensual',pool);if(e)G.monthlyEvents.push({...e,resolved:false});}
  // 2a: Evento de ascenso laboral si lleva 3+ temporadas en la misma jornada
  if(hasWork&&G.gameMode!=='expres'){
    if(!G.workSeasonCount)G.workSeasonCount={pct:curPct,seasons:0};
    if(G.workSeasonCount.pct===curPct&&G.workSeasonCount.seasons>=3){
      if(!(G.workPromotionsUsed||[]).includes(curPct)&&!pending.some(e=>e._isPromotion)){ // T26 (v88): sin duplicar el pendiente
        G.monthlyEvents.push({
          id:'work_promotion',
          title:'Tu empresa te ofrece un ascenso',
          options:[
            {text:`Aceptar (+${fmtEur(Math.round(20*(modeCfg().workIncomeMult||1)))}/mes, −2 h/sem de entreno)`,effect:'work_promotion_accept',value:0},
            {text:'Decir que no',effect:'nothing',value:0},
          ],
          resolved:false,
          _isPromotion:true,
          _promotionPct:curPct,
        });
      }
    }
  }
}
function getNutritionCost(id){
  const n=PRE_RACE_NUTRITION.find(x=>x.id===id);
  if(!n)return 0;
  // Base cost (pasta) + year-scaling cost (proto pro)
  const base=n.cost||0;
  if(!n.yearCosts)return base;
  const yr=Math.min(G.year, Math.max(...Object.keys(n.yearCosts).map(Number)));
  return base+(n.yearCosts[yr]||n.yearCosts[Object.keys(n.yearCosts)[0]]||0);
}

function isNutritionAvailable(n){
  if(n.id!=='nada'&&saleTocado())return {ok:false,reason:'Con la lesión no cambia cómo sales'};
  if(G.year<n.reqYear)return {ok:false,reason:`Desde el año ${n.reqYear}`};
  // RC-176 (v119): pedía una cosa distinta cada año, y se abría en el 4, se cerraba en el 5 y volvía en el 6
  if(n.reqNutSponsor&&!G.sponsors?.nutricion)return {ok:false,reason:'Hace falta un patrocinador de nutrición'};
  return {ok:true,reason:''};
}
// RC-98 (v119): con €0 no se cena ni se compran geles
function puedePagar(x){return x<=0||(G.money||0)>=x;}
function cenaPosible(){
  const n=PRE_RACE_NUTRITION.find(x=>x.id===(G.preRaceNutrition||'pasta'));
  return n&&isNutritionAvailable(n).ok&&puedePagar(getNutritionCost(n.id))?n.id:'nada';
}
function gelesPosibles(){return Math.max(0,Math.min(G.gelsCarried||0,Math.floor(((G.money||0)-getNutritionCost(cenaPosible()))/2)));}
// Lo que llevas ahorrado este año si todo sigue igual hasta el cierre
function ahorroDelAnio(){return (G.money||0)+seasonYearNet()-(G.debt||0)-(G.yearStartMoney||0);}
function objetivoYaHecho(o){return o.target==='ranking'&&G.ranking<=o.value;}
function checkYearObjectiveMet(ahorro){
  if(!G.yearObjective)return null;
  const obj=SEASON_OBJECTIVES.find(o=>o.id===G.yearObjective);
  if(!obj)return null;
  let met=false;
  switch(obj.target){
    case'wins':
      const myWins=G.careerHistory.filter(h=>h.year===G.year&&h.pos===1).length;
      met=myWins>=obj.value;
      return {met,label:obj.label,actual:myWins,target:obj.value,reward:obj.reward};
    case'ranking':
      met=G.ranking<=obj.value;
      return {met,label:obj.label,actual:G.ranking,target:obj.value,reward:obj.reward,alReves:true};   // RC-133: cuanto más bajo, mejor
    case'money':{
      const a=Math.round(ahorro??ahorroDelAnio());
      return {met:a>=obj.value,label:obj.label,actual:a,target:obj.value,reward:obj.reward};}
    default:
      return null;
  }
}

// RC-31 (v121): el ranking que tenías al acabar cada carrera. Se inventaba: partía de «tu puesto de hoy + 100» y le
// restaba puntos hasta en los abandonos, y acababa en un puesto que no era el tuyo.
function getRankingHistory(){
  return (G.careerHistory||[]).filter(r=>Number.isFinite(r.ranking)&&r.ranking<900).map(r=>({race:String(r.name||'').substring(0,12),ranking:r.ranking}));
}
function rankingTxt(){return G.ranking<900?G.ranking+'.º':'—';}   // 999 = sin ranking

// T126 (v93): `current` acumulaba el negativo de verdad pero se pintaba
// Math.max(0,current), así que una economía en caída libre se dibujaba como una
// línea que baja y se PEGA al cero y ahí se queda plana. Justo la trayectoria
// que el jugador necesita ver, tapada. Relacionado con T29: desde v86 la
// quiebra existe, el dinero puede ser negativo y la gráfica seguía sin poder
// representarlo. Ahora devuelve el número real; el suelo de cero se quita
// también en renderSavingsChart(), que lo repetía en su eje.
function getSavingsProjection(){
  const c=cuentaAnual(),monthly=Math.round((c.cierre-(c.inscripciones||0))/12);   // v119: la media del año, no la del trimestre abierto
  const months=12;
  const projection=[];
  let current=G.money;
  projection.push({month:'Hoy',money:current});
  for(let m=1;m<=months;m++){
    current+=monthly;
    projection.push({month:`M${m}`,money:current});
  }
  return projection;
}
