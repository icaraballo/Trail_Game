// Modo Canicross — las pantallas. La lógica vive en canicross.js.
// Patrón de carga de modos (2026-10-30): cada modo son dos
// ficheros —lógica y pantallas— y registra sus rutas en MODE_ROUTES (aquí, al final) y sus
// campos de G en MODE_STATE (en el de lógica). screenRoutes() y freshState() los juntan, así
// que un modo nuevo no toca la lista central de render-core.js ni el bloque de state.js.

// ── Piezas del modo ───────────────────────────────────
// Una barra con su nombre y su cifra, y una cifra suelta con su nombre debajo (v130)
function cnBarra(l,v,color){const n=Math.round(v);return `<div class="cn-barra"><span>${l}</span><div class="pz-barra"><div class="pz-relleno" style="width:${n}%;background:var(--${color||'acc'})"></div></div><span class="pz-num">${n}</span></div>`;}
// Cómo está el perro, en dos frases: ni barra ni cifra (v131). La cifra sale solo donde falta vínculo para correr
function cnComoEsta(d){return [['Vínculo',cnFraseVinculo(d.bond)],['Salud',cnFraseSalud(d)]].map(([l,[txt,clase]])=>`<div class="pz-diag ${clase}"><b>${l}.</b> ${txt}.</div>`).join('');}
function cnDato(l,v,clase){return `<div><div class="pz-num${clase?' '+clase:''}">${v}</div><div class="pz-label">${l}</div></div>`;}

function renderCnCreateDog(){
  const el=$main();
  const breed=G._cnDogBreed;
  const origin=G._cnAdoptionOrigin;
  const originData=CN_ADOPTION_ORIGINS.find(o=>o.id===origin);
  const bondPreview=originData?originData.bondStart:0;
  const cambia=m=>[['Velocidad',m.speed],['Resistencia',m.stamina]].filter(x=>x[1]).map(([l,n])=>`${l} <span class="${n>0?'pz-mas':'pz-menos'}">${masMenos(n)}</span>`).join(' · ')||'Ni gana ni pierde';

  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">${icono('perro')}Canicross · tu compañero</div>
    <div class="pz-titulo">¿Con quién vas a correr?</div>
    <p class="pz-sub">Un nombre, de dónde viene y su raza.</p>

    <label class="pz-label" for="dogname" style="display:block;margin-bottom:6px">Nombre del perro</label>
    <input id="dogname" type="text" aria-label="Nombre de tu perro" placeholder="Txuri, Luna, Thor…" maxlength="20" value="${esc(G._cnDogName||'')}" style="margin-bottom:16px"/>

    <div class="pz-label" style="margin-bottom:6px">Cómo llegó a ti</div>
    <div style="margin-bottom:16px">
      ${CN_ADOPTION_ORIGINS.map(o=>`<button class="pz-opcion cn-icono${origin===o.id?' sel':''}" onclick="cnSelectOrigin('${o.id}')">${icono(o.icon)}<span><b>${o.label}</b><div class="pz-efectos">${o.desc}</div><div class="pz-efectos"><b>${o.note}</b></div></span></button>`).join('')}
    </div>

    <div class="pz-label" style="margin-bottom:6px">Raza</div>
    <div class="cn-razas">
      ${Object.entries(CN_BREED_MODS).map(([id,m])=>`<button class="pz-opcion sin-check${breed===id?' sel':''}" onclick="cnSelectBreed('${id}')"><b>${m.label}</b><div class="pz-efectos">${m.desc}</div><div class="pz-efectos">${cambia(m)}</div>${m.sinEntreno?`<div class="pz-efectos">Un mes con menos de ${CN_ENTRENO_MIN} h de entreno: <span class="pz-menos">−${m.sinEntreno}</span> de vínculo</div>`:''}</button>`).join('')}
    </div>

    ${breed&&origin?(()=>{
      const m=CN_BREED_MODS[breed];
      const spd=50+(m.speed||0)+(originData.speed||0);const sta=50+(m.stamina||0)+(originData.stamina||0),ed=originData.edad||1;
      return`<div class="pz-tarjeta">
        <div class="pz-label" style="margin-bottom:6px">Cómo empieza · ${ed===1?'1 año':ed+' años'}</div>
        ${cnBarra('Velocidad',spd)}${cnBarra('Resistencia',sta)}
        <div class="pz-diag ojo" style="margin-top:6px"><b>Vínculo.</b> ${cnFraseVinculo(bondPreview)[0]}.</div>
        ${origin==='retirado'?`<div class="pz-diag mas" style="margin-top:6px">Ya conoce la orden «Adelante»</div>`:''}
      </div>`;
    })():`<div class="pz-diag" style="margin-bottom:12px">Elige de dónde viene y su raza, y verás cómo empieza.</div>`}

    <div class="pz-diag" style="margin-bottom:14px">Necesitas <b>${cnRaceThreshold()} de vínculo</b> para correr esta temporada. ${G.cnEmpezada?`Ya es ${CN_MONTH_NAMES[cnMonth()].toLowerCase()}: tendréis unos días para conoceros.`:'Habrá una pretemporada de septiembre para construirlo.'}</div>
    <button class="pz-btn" onclick="doCreateDog()" ${!breed||!origin?'disabled':''}>Continuar →</button>
    <button class="pz-btn sec" onclick="backToMainMenu()">← Volver al menú</button>
  </div>`;
  setTimeout(()=>{
    const i=document.getElementById('dogname');
    if(i){i.oninput=e=>{G._cnDogName=cleanSavedText(e.target.value);};if(G._cnDogName)i.value=G._cnDogName;}
  },0);
}

// ── PRETEMPORADA ──────────────────────────────────────
function renderCanicrossPreseason(){
  const el=$main();
  const d=cnActiveDog();
  if(!d){G.screen='canicrossHub';render();return;}
  const done=G.cnPreseasonDone||[];
  const allDone=CN_PRESEASON_ACTS.every(a=>done.includes(a.id));
  const pide=cnRaceThreshold(),llega=d.bond>=pide;
  // RC-44: quien llega con la temporada empezada no vuelve a septiembre
  const tarde=!!G.cnEmpezada,mes=CN_MONTH_NAMES[cnMonth()];
  const viene={cachorro:'Cachorro propio',rescate:'De protectora',retirado:'De corredor retirado'}[d.adoptionOrigin]||'';

  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">${icono('calendario')}Canicross · ${tarde?mes.toLowerCase():'septiembre'}</div>
    <div class="pz-titulo">${tarde?`Los primeros días · ${mes}`:'Pretemporada · Septiembre'}</div>
    <p class="pz-sub">${tarde?`La temporada ya está en marcha. Tenéis unos días para conoceros antes de correr.`:`Se corre de octubre a marzo. Tienes un mes para preparar a ${esc(d.name)}.`}</p>
    ${!tarde&&(G.cnNoticias||[]).length?`<div style="margin-bottom:12px">${G.cnNoticias.map(n=>`<div class="pz-diag">${esc(n)}</div>`).join('')}</div>`:''}

    <div class="pz-tarjeta">
      <div class="cn-cab"><b>${esc(d.name)}</b><span class="pz-efectos">${viene}</span></div>
      ${cnComoEsta(d)}
      <div class="pz-diag ${llega?'mas':'ojo'}">${llega?'Os conocéis lo bastante para competir':`Para competir hacen falta ${pide} de vínculo · os faltan ${pide-d.bond}`}</div>
    </div>

    <div class="pz-label" style="margin-bottom:6px">${tarde?'Para empezar con buen pie':'Qué hacéis este mes'}</div>
    ${CN_PRESEASON_ACTS.map(a=>{
      const isDone=done.includes(a.id);
      const da=[a.bondBonus?`Vínculo <span class="pz-mas">+${a.bondBonus}</span>`:'',a.healthBonus?`Salud <span class="pz-mas">+${a.healthBonus}</span>`:'',a.mentalBonus?'Tu Mental sube: te hará más caso':'',a.teachFirst?'Enseña «Adelante»':''].filter(Boolean).join(' · ');
      return`<button class="pz-opcion cn-icono${isDone?' sel':''}" ${isDone?'disabled':`onclick="cnDoPreseasonAct('${a.id}')"`}>${icono(a.icon)}<span><b>${a.label}</b><div class="pz-efectos">${a.desc}</div>${da?`<div class="pz-efectos">${da}</div>`:''}</span></button>`;
    }).join('')}

    ${done.length>0&&!allDone?`<div class="pz-diag" style="margin:4px 0 12px">${done.length} de ${CN_PRESEASON_ACTS.length} hechas. Puedes seguir cuando quieras.</div>`:''}
    ${allDone?`<div class="pz-diag mas" style="margin:4px 0 12px">Todo hecho. Ya podéis empezar.</div>`:''}

    <button class="pz-btn" onclick="G.screen='canicrossTrainingSetup';render()">
      ${tarde?`Seguir en ${mes.toLowerCase()} →`:allDone?'Empezar temporada →':'Saltar pretemporada y empezar →'}
    </button>
  </div>`;
}

// ── TAB: CORREDOR ─────────────────────────────────────
function renderCnCorredorTab(){
  const el=$main();
  const d=cnActiveDog();
  const races=G.cnSelectedRaces||[];
  // RC-138: la carrera que dejaste a medio preparar se puede retomar siempre
  const canRace=cnCanRace()||races.some(r=>cnAMedias(r.id));
  const doneIds=cnDoneIds();   // paso 5: también las suspendidas o no corridas
  const curMonth=cnMonth();
  const MONTHS=CN_MONTHS;
  const MONTH_NAMES=CN_MONTH_NAMES;
  const mIdx=m=>MONTHS.indexOf(m);
  const isPastMonth=m=>mIdx(m)<mIdx(curMonth);
  // v96 (CR-75): una carrera de marzo sin correr —vínculo bajo, perro lesionado o «Saltar
  // este mes»— o una temporada sin carreras dejaban la temporada sin cierre. El reloj nuevo
  // nace con ello: avanzar desde marzo lleva cnMonthIdx a 6 y la temporada se puede cerrar.
  const marchDone=cnSeasonOver();
  const pendingRaces=races.filter(r=>!doneIds.includes(r.id)&&!isPastMonth(r.month)&&!marchDone);
  const allRaceDone=marchDone||(races.length>0&&pendingRaces.length===0);

  // El año, mes a mes: una fila por mes y, abierta, lo de esa carrera
  const filaMes=m=>{
    const race=races.find(r=>r.month===m),isCurrent=m===curMonth&&!marchDone,isPast=marchDone||mIdx(m)<mIdx(curMonth);
    const isOpen=(G.cnOpenMonths||[]).includes(m),done=race&&doneIds.includes(race.id);
    const result=done?(G.cnRaceResults||[]).find(res=>res.raceId===race.id&&res.season===G.cnSeason):null;
    const overdue=isPast&&race&&!done,calor=race&&(cnCancelled(race.id)||{}).why==='calor';
    const dato=done&&!result?`<span class="pz-efectos">${calor?'Suspendida':'No corrió'}</span>`
      :done?`<span class="pz-fila-dato${result?.dnf?' pz-menos':''}">${result?.dnf?'No terminó':(result?.pos||'?')+'.º'}</span>`
      :overdue?'<span class="pz-efectos">Pasó</span>':isCurrent&&race?'<span class="pz-chip mas" style="margin:0">Ahora</span>':'';
    return `<div class="pz-tarjeta cn-mes${isCurrent?' ahora':''}">
      <div class="pz-fila${race?' navega':''}" ${race?`onclick="cnToggleMonth(${m})"`:''}>
        <span class="pz-fila-txt"><b>${MONTH_NAMES[m]}</b> <span class="pz-efectos">· ${race?`${esc(race.name)} · ${race.km} km`:'Sin carrera'}</span></span>${dato}
      </div>
      ${race&&isOpen?`<div class="cn-mes-det">
        <div class="pz-efectos">${nivelTag(race.tier,TIER_LABEL_SPONSOR[race.tier])} ${esc(race.location)}${done?'':' · '+cnTempTxt(race)}</div>
        <div class="pz-efectos">Inscripción ${fmtEur(race.cost)} · premio al ganador ${fmtEur(race.prize)}</div>
        ${done&&!result?`<div class="pz-diag">${calor?'Suspendida por calor: se perdió la inscripción.':'No corristeis: se perdió la inscripción.'}</div>`
          :done?`<div class="pz-diag ${result?.dnf?'menos':'mas'}">${result?.dnf?'No terminasteis':(result?.pos||'?')+'.º'}${(result?.prize||0)>0?` · <span class="pz-mas">${fmtEur(result.prize,true)}</span>`:''}</div>`
          :overdue?`<div class="pz-diag">Ya pasó: no se puede correr</div>`
          :!isCurrent?`<div class="pz-diag">Se corre en ${MONTH_NAMES[m].toLowerCase()}. La inscripción se paga ese mes.</div>`
          :canRace?''
          :d&&d.bond<cnRaceThreshold()?`<div class="pz-diag ojo">Aún no os conocéis lo bastante (${d.bond} de ${cnRaceThreshold()} de vínculo)</div>`
          :`<div class="pz-diag ojo">El perro no puede correr ahora</div>`}
      </div>`:''}
    </div>`;
  };

  // Un solo botón principal: correr, cerrar la temporada o avanzar, lo que toque
  const botones=(()=>{
    const raceThisMonth=pendingRaces.find(r=>r.month===curMonth),cerrar=allRaceDone?`<button class="pz-btn" onclick="G.screen='canicrossSeasonBalance';render()">Cerrar temporada ${G.cnSeason} →</button>`:'';
    if(raceThisMonth&&canRace)return`<button class="pz-btn" onclick="cnStartRace(${races.indexOf(raceThisMonth)})">Correr ${esc(raceThisMonth.name)} →</button>
      <button class="pz-btn sec" onclick="cnAdvanceWeek()">Saltar este mes sin correr · pierdes los ${fmtEur(raceThisMonth.cost)}</button>`;
    if(marchDone)return cerrar;   // v96: marzo terminado
    // RC-139: si no podéis correr la de este mes, se dice lo que cuesta
    const perdida=raceThisMonth?`<div class="pz-diag ojo" style="margin-bottom:8px">${esc(raceThisMonth.name)}: no podéis correr${d&&d.injury?', '+esc(d.name)+' está de baja':d&&d.bond<cnRaceThreshold()?`, falta vínculo (${d.bond} de ${cnRaceThreshold()})`:''}. Al cerrar el mes se pierde la inscripción (${fmtEur(raceThisMonth.cost)}).</div>`:'';
    const nextM=CN_MONTHS[(Number(G.cnMonthIdx)||0)+1];
    return perdida+cerrar+`<button class="pz-btn${cerrar?' sec':''}" onclick="cnAdvanceWeek()">${nextM?'Avanzar a '+MONTH_NAMES[nextM].toLowerCase():'Terminar marzo'} →</button>`;
  })();

  const horas=(()=>{
    // Paso 6: el mes es un reparto de horas
    const p=G.cnHoursPlan||{},used=cnHoursUsed(),total=Number(G.cnHoursTotal)||CN_HOURS_TOTAL;
    if(marchDone)return'';
    return`<div class="pz-tarjeta">
      <div class="cn-cab"><span class="pz-label">Horas de ${MONTH_NAMES[curMonth].toLowerCase()}</span><span class="pz-num">${used} / ${total} h</span></div>
      <div class="pz-efectos" style="margin:6px 0 8px">${used?['solo','perro','juntos','descanso'].filter(k=>p[k]).map(k=>cnReparto(k)+' '+p[k]+' h').join(' · ')+' · orden: '+cnCommandLabel(G.cnHoursCmd):'Sin repartir'}</div>
      <button class="pz-btn sec" onclick="G.screen='canicrossTrainingSetup';render()">${used?'Cambiar el reparto':'Repartir las horas'}</button>
    </div>`;
  })();

  const logros=(()=>{
    const unlocked=G.unlockedAchievements||[],cnAchs=ACHIEVEMENTS.filter(a=>a.mode==='cn');
    const hechos=cnAchs.filter(a=>unlocked.includes(a.id)),pend=cnAchs.find(a=>!unlocked.includes(a.id));
    const nivel={easy:['local','Fácil'],medium:['regional','Medio'],hard:['nacional','Difícil'],legendary:['elite','Legendario']};   // la escala de grises de los niveles
    return`<div class="pz-tarjeta" style="margin-top:12px">
      <div class="cn-cab"><span class="pz-label">Logros de Canicross · ${hechos.length} de ${cnAchs.length}</span><button class="enlace-toque" onclick="abrirLogros()">Ver todos →</button></div>
      ${hechos.slice(-3).reverse().map(a=>`<div class="pz-fila">${icono('trofeo')}<span class="pz-fila-txt"><b>${esc(a.label)}</b> ${nivel[a.rarity]?nivelTag(...nivel[a.rarity]):''}<div class="pz-efectos">${esc(a.desc)}</div></span></div>`).join('')}
      ${pend?`<div class="pz-fila">${icono('candado')}<span class="pz-fila-txt pz-efectos">Siguiente: <b>${esc(pend.label)}</b>. ${esc(pend.desc)}</span></div>`:''}
    </div>`;
  })();

  el.innerHTML=`<div class="pz">
    <div class="cn-cab" style="margin-bottom:8px"><div class="pz-titulo">${esc(G.runner.name||'Corredor')}</div><span class="pz-efectos">Temporada ${G.cnSeason||1}</span></div>
    <div class="pz-tarjeta cn-datos">${cnDato('Presupuesto',fmtEur(G.cnMoney||0),(G.cnMoney||0)<0?'pz-menos':'')}${cnDato('Mes',marchDone?'Terminada':MONTH_NAMES[curMonth])}${cnDato('Carreras',races.length)}</div>
    ${(G.cnMoney||0)<CN_BROKE_LINE?`<div class="pz-tarjeta"><span class="pz-diag menos">Vas en números rojos: <span class="pz-num">${fmtEur(G.cnMoney||0)}</span></span><button class="pz-btn sec" style="margin-top:8px" onclick="G.screen='canicrossQuiebra';render()">Ver qué hacer</button></div>`:''}
    ${horas}
    ${botones}

    <div class="pz-label" style="margin:18px 0 6px">La temporada, mes a mes</div>
    ${races.length>0?MONTHS.map(filaMes).join(''):`<div class="pz-tarjeta" style="padding:2px 14px"><div class="pz-fila navega" onclick="switchTab('calendar')">${icono('calendario')}<span class="pz-fila-txt"><b>Elegir carreras</b><div class="pz-efectos">Aún no tienes ninguna. Se corre de octubre a marzo.</div></span></div></div>`}

    <div class="pz-tarjeta" style="margin-top:12px">
      <div class="pz-label" style="margin-bottom:6px">Tus habilidades</div>
      ${Object.entries(G.runner.stats||{}).filter(([k])=>k!=='nutricion').map(([k,v])=>cnBarra(statTxt(k),v)).join('')}
      <div class="pz-efectos" style="margin-top:6px">Mental no te hace más rápido: ayuda a que te haga caso cuando le das una orden.</div>
    </div>
    ${logros}
  </div>`;
}

// ── TAB: PERRO ────────────────────────────────────────
function renderCnPerroTab(){
  const el=$main();
  const d=cnActiveDog();
  if(!d){el.innerHTML=`<div class="pz"><div class="pz-diag">Ahora mismo no tienes perro.</div></div>`;return;}

  const isOld=d.age>=6;
  const fin=cnFinDeCarrera(d),quedan=d.displasia?d.displasia.hasta-(G.cnSeason||1):null;
  const cmds=cnCommandsList();
  const breedInfo=CN_BREED_MODS[d.breed]||CN_BREED_MODS.mestizo;
  const s=cnComputeDogStats();
  // Lo que hay que saber de él hoy, en líneas y en una sola tarjeta
  const avisos=[
    d.retired?'':fin?`<div class="pz-diag ojo">${fin==='edad'?`Es su última temporada: con ${CN_EDAD_TOPE} años ya no se compite.`:'La cadera no da para más: es su última temporada.'}</div>`
      :isOld?`<div class="pz-diag ojo">${esc(d.name)} ya nota el paso del tiempo (${d.age} años). Cada año rinde algo menos, y con ${CN_EDAD_TOPE} ya no se compite.</div>`:'',
    d.displasia&&!d.retired?`<div class="pz-diag ojo">Displasia de cadera, ${d.displasia.tratada?'en tratamiento':'sin tratar: −5 de salud cada mes'}.${quedan>0?` Podrá correr ${quedan===1?'una temporada más':quedan+' temporadas más'} después de esta.`:''}</div>`:'',
    d.injury?`<div class="pz-diag menos">Lesión: <b>${(CN_LESIONES[d.injury]||{}).label||d.injury}</b> · ${cnMesesTxt(d.injuryRaces)}${d.injuryMes===(Number(G.cnMonthIdx)||0)&&!cnSeasonOver()?', a partir del que viene':''}<div class="pz-efectos">Se cura con el tiempo; el veterinario lo acorta. De abril a septiembre se cura todo.</div></div>`:'',
    !d.injury&&d.bond<cnRaceThreshold()?`<div class="pz-diag ojo">Para competir hacen falta ${cnRaceThreshold()} de vínculo, y tenéis <b>${d.bond}</b>. Pasad horas juntos.</div>`:'',
    !d.injury&&!d.retired&&d.bond>=cnRaceThreshold()&&d.bond<cnRaceThreshold()+8?`<div class="pz-diag ojo">Os llega para competir, por poco. Un mes con pocas horas juntos y puede dejar de llegar.</div>`:'',
  ].join('');
  const vet=(id,txt,da)=>`<button class="pz-btn sec cn-dos-lineas" onclick="cnCallVet('${id}')" ${!d.injury?'disabled':''}>${txt}<span class="pz-efectos">${fmtEur(CN_VET[id].coste)} · ${da}</span></button>`;

  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">${esc(d.name)}</div>
    <p class="pz-sub">${breedInfo.label} · ${cnDogAgeLabel()} · ${d.retired?gen('Retirad{o|a}',d):'En activo'}</p>

    ${d.condition?`<div class="pz-tarjeta"><div class="pz-label">Estos días</div><div style="font-size:15px">${cnReplaceVars((cnConditionDef(d)||{}).text||'')}</div></div>`:''}
    ${avisos?`<div class="pz-tarjeta">${avisos}</div>`:''}

    <button class="pz-btn sec" style="margin-bottom:12px" onclick="G.screen='canicrossNotebook';render()">Abrir el cuaderno · ${Object.keys(G.cnNotebook||{}).length} conductas</button>
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">Cómo está</div>
      ${cnComoEsta(d)}
      <div style="margin-top:8px">${cnBarra('Velocidad',d.speed)}${cnBarra('Resistencia',d.stamina)}</div>
    </div>

    <div class="pz-tarjeta">
      <div class="pz-label">Órdenes que conoce</div>
      ${cmds.map(c=>`<div class="pz-fila"><span class="pz-fila-txt">${c.label}</span><span class="${c.learned?'pz-fila-dato':'pz-efectos'}">${c.learned?'Aprendida':'Pendiente'}</span></div>`).join('')}
      <div class="pz-efectos" style="margin-top:8px">${cmds.every(c=>c.learned)?esc(d.name)+' las conoce todas.':`Cada orden se aprende con ${CN_CMD_LEVEL_HOURS[0]} horas de entreno: elígela en el reparto del mes.`}</div>
    </div>

    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:8px">Lo que habéis hecho juntos</div>
      <div class="cn-datos">${cnDato('Carreras',d.races||0)}${cnDato('Victorias',s.victories)}${cnDato('Podios',s.podiums)}${cnDato('Kilómetros',fmtMiles(d.kmTogether||0))}${cnDato('Temporadas',cnTemporadasJuntos(d))}${cnDato('Mejor tiempo',s.bestTime?fmt(s.bestTime):'—')}</div>
    </div>

    ${!d.retired?`
    <div class="pz-label" style="margin:4px 0 6px">Veterinario</div>
    <div class="ut-dos" style="margin-bottom:8px">${vet('basic','Revisión básica','un mes menos de baja')}${vet('complete','Tratamiento completo',`cura ya, +${CN_VET.complete.salud} de salud`)}</div>
    ${d.injury?'':`<div class="pz-efectos" style="margin-bottom:12px">Trata lesiones, y ahora no tiene ninguna.</div>`}
    ${((d.age||1)>=8||(d.health==null?100:d.health)<35)?`<div class="pz-diag ojo" style="margin:8px 0">${esc(d.name)} tiene ${d.age} años${cnSalud(d)<40?gen(' y está gastad{o|a}',d):''}: quizá sea el momento de dejarlo.</div>`:''}
    ${(G.cnSeason||1)>1?`<button class="pz-btn sec" onclick="cnPideRetiro()">Retirar a ${esc(d.name)}</button>`:''}
    `:`<div class="pz-diag" style="margin-bottom:8px">${esc(d.name)} ya no compite.</div><button class="pz-btn" onclick="cnNewDogAfterRetirement()">Adoptar otro perro →</button>`}
  </div>`;
}

// ── TAB: EQUIPO ───────────────────────────────────────
function renderCnEquipoTab(){
  // Paso 6 (§ 4.10): lo duradero no es mejor, es distinto; los consumibles se gastan.
  const el=$main();
  // v111: si no te llega, el precio se ve pero no se puede pulsar
  const comprar=(precio,click)=>{const ok=(G.cnMoney||0)>=precio;
    return `<button class="pz-btn sec" style="width:auto;padding:8px 12px" ${ok?`onclick="${click}"`:'disabled title="No te llega el dinero"'}>${fmtEur(precio)}</button>`;};
  const sec=(t,cat)=>`<div class="pz-label" style="margin:12px 0 6px">${t}</div><div class="pz-tarjeta">${CN_EQUIP[cat].map(it=>{
    const own=(G.cnOwned[cat]||[]).includes(it.id);
    return`<div class="pz-fila"><span class="pz-fila-txt"><b>${esc(it.name)}</b><div class="pz-efectos">${esc(it.desc)}</div></span>
      ${own?`<span class="pz-efectos">${G.cnEquipped[cat]===it.id?'Puesto':'Tuyo'}</span>`:comprar(it.price,`cnBuyEquip('${cat}','${it.id}')`)}</div>`;}).join('')}</div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('equipo')}Dinero · equipación</div>
    <div class="pz-titulo">Equipo</div>
    <p class="pz-sub">Tienes <span class="pz-num">${fmtEur(G.cnMoney||0)}</span>. Lo que llevas se elige antes de cada carrera.</p>
    ${sec('Arneses','harness')}${sec('Líneas','line')}${sec('Cinturones','belt')}
    <div class="pz-label" style="margin:12px 0 6px">Consumibles</div>
    <div class="pz-tarjeta">${CN_CONSUMABLES.map(c=>`<div class="pz-fila"><span class="pz-fila-txt"><b>${c.name}</b> <span class="pz-efectos">· tienes ${Number(G.cnConsumables[c.id])||0}</span><div class="pz-efectos">${esc(c.desc)}</div></span>
      ${comprar(c.price,`cnBuyConsumable('${c.id}')`)}</div>`).join('')}</div>
  </div>`;
}

// ── EL MES: REPARTO DE HORAS (paso 6 · § 4.9) ─────────────────────────────
// Pantalla nueva con las piezas del sistema visual (stepper, opción, fila).
function renderCanicrossTrainingSetup(){
  const el=$main();
  const d=cnActiveDog();
  const p=G.cnHoursPlan||{},total=Number(G.cnHoursTotal)||CN_HOURS_TOTAL,used=cnHoursUsed();
  const R=CN_HOURS_RATES;
  const da={solo:'Tu resistencia y velocidad. El vínculo baja un poco.',perro:'Velocidad y resistencia del perro, y la orden que entrene. Le cansa.',
    juntos:'Vínculo, sincronía de salida y la orden (rinde ×1,5). Le cansa algo menos.',descanso:'Le baja la fatiga, sube el ánimo y algo de salud.'};
  const cmdRow=c=>{const h=Math.round((d&&d.cmdHours&&d.cmdHours[c.id])||0);const lv=Number((d&&d.commands||{})[c.id])||0;const next=CN_CMD_LEVEL_HOURS[lv];
    return`<button class="pz-opcion${G.cnHoursCmd===c.id?' sel':''}" onclick="cnSetHoursCmd('${c.id}')"><b>${c.label}</b> <span class="pz-efectos">· nivel ${lv}${next?' · '+h+' / '+next+' h':' · dominado'}</span><div class="pz-efectos">${esc(c.desc)}</div></button>`;};
  const pocoJuntos=(Number(p.juntos)||0)+(Number(p.descanso)||0)<8;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-cuerpo">${icono('calendario')}Cuerpo · ${CN_MONTH_NAMES[cnMonth()]||''}</div>
    <div class="pz-titulo">El mes, en horas</div>
    <p class="pz-sub">Tienes ${total} h este mes. Quedan <span class="pz-num">${total-used}</span>.</p>
    ${fichaHTML('cn_horas')}
    <div class="pz-tarjeta">
      ${['solo','perro','juntos','descanso'].map(k=>`<div class="pz-fila"><span class="pz-fila-txt"><b>${cnReparto(k)}</b><div class="pz-efectos">${da[k]}</div></span>
        <span class="pz-stepper"><button onclick="cnSetHours('${k}',-2)" ${(p[k]||0)<=0?'disabled':''}>−</button><span class="pz-stepper-n">${p[k]||0}</span><button onclick="cnSetHours('${k}',2)" ${used>=total?'disabled':''}>+</button></span></div>`).join('')}
    </div>
    ${pocoJuntos?`<div class="pz-diag ojo" style="margin-bottom:12px">Con menos de 8 h juntos o descansando, ${d?esc(d.name):'el perro'} lo nota: el vínculo baja.</div>`:''}
    ${d&&(CN_BREED_MODS[d.breed]||{}).sinEntreno&&!d.injury&&!d.condition&&used>0&&(Number(p.perro)||0)+(Number(p.juntos)||0)<CN_ENTRENO_MIN?`<div class="pz-diag ojo" style="margin-bottom:12px">Un malinois necesita al menos ${CN_ENTRENO_MIN} h de entreno, solo o contigo. Si no, −${CN_BREED_MODS[d.breed].sinEntreno} de vínculo.</div>`:''}
    <div class="pz-label" style="margin:6px 0">La orden que entrenáis</div>
    ${CN_COMMANDS.map(cmdRow).join('')}
    ${cnHomeDogs().length?`<div class="pz-diag mas">El veterano de casa ayuda: la orden se aprende un 25 % antes.</div>`:''}
    <button class="pz-btn" style="margin-top:12px" onclick="${(G.cnSelectedRaces||[]).length?"G.screen='canicrossHub';G.activeTab='game';render()":"G.screen='canicrossCalendarSetup';render()"}">${(G.cnSelectedRaces||[]).length?'Hecho':'Ver calendario'}</button>
  </div>`;
  void R;
}

// ── SETUP: CALENDARIO DE TEMPORADA ────────────────────
// El calendario es uno: al empezar la temporada (inicio) lleva a la primera pantalla del año; en su pestaña, solo se confirma.
function cnCalendarioHTML(inicio){
  const sel=G.cnSelectedRaces||[],selIds=sel.map(r=>r.id);
  const doneIds=cnDoneIds();   // paso 5: también las suspendidas o no corridas
  const spent=cnInscripciones().pendiente;   // RC-139: lo ya pagado no se cuenta otra vez
  const budget=G.cnMoney||0;
  const pct=budget>0?Math.min(100,Math.round(spent/budget*100)):0;
  const openMonths=G.cnOpenSeasonMonths||[];   // §0.4 del diseño: no se rellena al pintar (lo pone el arranque)

  const fila=r=>{
    const isSel=selIds.includes(r.id),isDone=doneIds.includes(r.id);
    const noMoney=!isSel&&(spent+(r.cost||0)>budget);
    const otro=!isSel&&sel.find(x=>x.month===r.month);   // B4: una por mes
    const maxed=!isSel&&!otro&&selIds.length>=6;
    const clic=!isDone&&!maxed&&!otro&&!noMoney;
    const motivo=isDone?'Ya ha pasado esta temporada':G.cnFirme===r.id?'Inscripción cerrada: si no corréis, se pierde':otro?`Ya tienes «${esc(otro.name)}» este mes`:maxed?'Ya tienes seis':noMoney?'No te llega':'';
    return `<div class="pz-fila" style="align-items:flex-start;border:none;border-top:1px solid var(--line);${clic?'cursor:pointer':''}" ${clic?`onclick="cnToggleRace('${r.id}')"`:''}>
      <input type="checkbox" class="pz-casilla" style="pointer-events:none;margin-top:2px" ${isSel?'checked':''} ${clic?'':'disabled'} tabindex="-1" aria-hidden="true">
      <span class="pz-fila-txt"><span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><b>${esc(r.name)}</b>${nivelTag(r.tier,TIER_LABEL_SPONSOR[r.tier]||'')}</span>
        <div class="pz-efectos">${esc(r.location)} · ${r.km} km${isDone?'':' · '+cnTempTxt(r)}</div>
        ${motivo?motivoHTML(motivo):''}</span>
      <span style="text-align:right"><div class="pz-num">${fmtEur(r.prize)}</div><div class="pz-efectos">${fmtEur(r.cost)} inscr.</div></span>
    </div>`;
  };

  return `<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('calendario')}Carrera · temporada ${G.cnSeason||1}</div>
    <div class="pz-titulo">Calendario de temporada</div>
    <p class="pz-sub">De octubre a marzo, una carrera al mes. Llevas ${sel.length} de 6.</p>
    <div class="pz-tarjeta">
      <div class="cn-cab" style="margin-bottom:6px"><span class="pz-label">Inscripciones</span>
        <span><span class="pz-num" style="font-size:18px;color:var(--dinero)">${fmtEur(spent)}</span> <span class="pz-efectos">de ${fmtEur(budget)} · ${pct} %</span></span></div>
      <div class="pz-barra"><div class="pz-relleno${pct>85?' menos':''}" style="width:${pct}%;${pct>85?'':'background:var(--dinero)'}"></div><div class="pz-umbral" style="left:85%"></div></div>
    </div>
    ${CN_MONTHS.map(m=>{
      const races=CANICROSS_RACES.filter(r=>r.month===m);if(!races.length)return'';
      const mia=races.find(r=>selIds.includes(r.id));
      return `<div class="pz-tarjeta cn-mes${mia?' ahora':''}">
        <div class="pz-fila navega" onclick="cnToggleSeasonMonth(${m})"><span class="pz-fila-txt"><b>${CN_MONTH_NAMES[m]}</b> <span class="pz-efectos">· ${mia?esc(mia.name):plural(races.length,'carrera','carreras')}</span></span>${mia?'<span class="pz-fila-dato">✓</span>':''}</div>
        ${openMonths.includes(m)?`<div class="cn-mes-det">${races.map(fila).join('')}</div>`:''}
      </div>`;}).join('')}
    ${sel.length===0?`<div class="pz-efectos" style="margin:8px 0 12px">Sin carreras. Puedes ${inicio?'empezar':'seguir'} igual y apuntarte más tarde.</div>`:''}
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:12px">
      ${inicio?`<button class="pz-btn sec" onclick="G.screen='canicrossTrainingSetup';render()">← Entreno</button><button class="pz-btn" onclick="cnConfirmCalendar()">Empezar la temporada →</button>`
        :`<button class="pz-btn sec" onclick="G.activeTab='game';render()">← Volver</button><button class="pz-btn" onclick="cnConfirmCalendar()">Confirmar →</button>`}
    </div>
  </div>`;
}
function renderCanicrossCalendarSetup(){$main().innerHTML=cnCalendarioHTML(true);}

// ── TAB: CALENDARIO ───────────────────────────────────
function renderCnCalendarioTab(){$main().innerHTML=cnCalendarioHTML(false);}

// ── TAB: FINANZAS ─────────────────────────────────────
function renderCnFinanzasTab(){
  const el=$main();
  const seasonResults=(G.cnRaceResults||[]).filter(r=>r.season===G.cnSeason);
  const prizeTotal=seasonResults.reduce((a,r)=>a+(r.prize||0),0);
  const insc=cnInscripciones();
  const F=(txt,v,clase)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${clase||''}">${v}</span></div>`;
  const sec=(t,filas)=>filas?`<div class="pz-label" style="margin:12px 0 6px">${t}</div><div class="pz-tarjeta" style="padding:2px 14px">${filas}</div>`:'';

  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · temporada ${G.cnSeason||1}</div>
    <div class="pz-titulo" style="margin-bottom:12px">Finanzas</div>
    <div class="pz-tarjeta"><div class="pz-label">Lo que tienes</div><div class="pz-num ${(G.cnMoney||0)<0?'pz-menos':''}" style="font-size:30px">${fmtEur(G.cnMoney||0)}</div></div>
    ${sec('Esta temporada',F('Premios cobrados',fmtEur(prizeTotal,true),prizeTotal>0?'pz-mas':'')
      +F('Inscripciones pagadas',fmtEur(-insc.pagado),insc.pagado?'pz-menos':'')
      +(insc.pendiente?F('Por pagar, cuando llegue su mes',fmtEur(insc.pendiente)):'')
      +F('Patrocinio al cerrar la temporada',fmtEur(cnSponsorIncome(),true),'pz-mas'))}
    ${sec('Cada mes',F('Manutención'+(G.cnMinCare?' mínima':'')+' del perro',fmtEur(-cnMonthlyDogCost()),'pz-menos'))}
    ${sec('Veterinario',(G.cnVetHistory||[]).map(v=>F(`${v.type==='revision'?'Revisión de pretemporada':(CN_VET[v.type]||{}).label||esc(String(v.type))} · temporada ${v.season||1}`,fmtEur(-v.cost),'pz-menos')).join(''))}
    ${sec('Resultados',seasonResults.map(r=>F(esc(r.raceName||''),`${r.dnf?'No terminó':(r.pos||'—')+'.º'}${(r.prize||0)>0?` · <span class="pz-mas">${fmtEur(r.prize,true)}</span>`:''}`)).join(''))}
  </div>`;
}

function cnLiveClassPanel(rs){
  if(!rs||!rs.rivals?.length||rs.currentSeg===0)return'';
  const myTime=(rs.time||0)+(rs.timePenalty||0);
  const myAge=G.runner.age||28;
  const myCat=cnGetCategory(myAge);

  // Paso 3: cada rival lleva sus parciales; quien ha abandonado sale de la tabla.
  const nem=cnNemesisId();
  const all=[
    {name:G.runner.name||'Tú',time:myTime,me:true,age:myAge},
    ...rs.rivals.map(r=>({name:r.name+(r.id===nem?' · némesis':'')+(r.incident&&r.incident.seg<rs.currentSeg&&r.incident.type!=='abandona'?(r.incident.type==='revienta'?' · ha reventado':' · problema con el perro'):''),
      time:cnRivalTime(r,rs.currentSeg),me:false,age:r.age||30})).filter(x=>Number.isFinite(x.time))
  ].sort((a,b)=>a.time-b.time);


  const myPos=all.findIndex(x=>x.me);
  const start=Math.max(0,myPos-2);
  const slice=all.slice(start,Math.min(all.length,start+5));

  // Category ranking
  const catAll=all.filter(r=>cnGetCategory(r.age).id===myCat.id);
  const myCatPos=catAll.findIndex(x=>x.me);
  const catStart=Math.max(0,myCatPos-1);
  const catSlice=catAll.slice(catStart,Math.min(catAll.length,catStart+3));

  return`<div class="live-class" style="margin-bottom:6px">
    <div class="live-class-title">General · ${myPos+1}.º de ${all.length}</div>
    ${slice.map((r,i)=>{
      const absPos=start+i;
      const gap=r.me?'—':r.time<myTime?'−'+fmt(myTime-r.time):'+'+fmt(r.time-myTime);
      return`<div class="live-row ${r.me?'me':''}">
        <span class="live-pos" style="color:${absPos===0?'var(--avi)':'var(--ink3)'}">${absPos+1}.º</span>
        <span class="live-name">${esc(r.name)}${r.me?' ◀':''}</span>
        <span class="live-gap">${gap}</span>
      </div>`;
    }).join('')}
  </div>
  <div class="live-class" style="margin-bottom:10px">
    <div class="live-class-title">${myCat.label} · ${myCatPos+1}.º de ${catAll.length}</div>
    ${catSlice.map((r,i)=>{
      const absPos=catStart+i;
      const gap=r.me?'—':r.time<myTime?'−'+fmt(myTime-r.time):'+'+fmt(r.time-myTime);
      return`<div class="live-row ${r.me?'me':''}">
        <span class="live-pos" style="color:${absPos===0?'var(--avi)':'var(--ink3)'}">${absPos+1}.º</span>
        <span class="live-name">${esc(r.name)}${r.me?' ◀':''}</span>
        <span class="live-gap">${gap}</span>
      </div>`;
    }).join('')}
  </div>`;
}

// ── RACE SCREENS ──────────────────────────────────────
function renderCanicrossPreRace(){
  const el=$main();
  const race=(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx];
  if(!race){G.screen='canicrossHub';G.activeTab='game';render();return;}
  const d=cnActiveDog();

  const pre=G.cnRaceState&&G.cnRaceState.preBehaviour;   // paso 4: lo que hace el perro en la salida
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('perro')}Carrera · ${CN_MONTH_NAMES[race.month].toLowerCase()}</div>
    <div class="pz-titulo">Antes de salir</div>
    <p class="pz-sub">${esc(race.name)} · ${race.km} km · ${esc(race.location)}</p>
    ${G.cnRaceState&&G.cnRaceState.tempReal!=null?(()=>{
      // Paso 5: el día, en una tarjeta de estado
      const rs=G.cnRaceState,tl=rs.weatherTimeline||[],cambio=tl.findIndex(w=>w!=='seco');
      const dev=d?cnTempDev(d,rs.tempReal):0;
      return`<div class="pz-tarjeta pz pz-estado">
        <div class="pz-linea"><span class="pz-num" style="font-size:20px">${rs.tempReal} °C</span><span class="pz-efectos">${CN_WINTER_LABEL[G.cnSeasonWinter]||''}</span></div>
        <div class="pz-linea"><span class="pz-efectos">${cambio<0?'Seco toda la carrera':CN_WEATHER_LABEL[tl[cambio]]+' desde el tramo '+(cambio+1)}</span></div>
        ${d&&dev>0?`<div class="pz-linea"><span class="pz-diag ojo">Fuera de lo que mejor lleva ${esc(d.name)} (${String(cnComfort(d).min).replace('-','−')} a ${cnComfort(d).max} °C)</span></div>`:''}
        ${G.cnRaceState.forced?`<div class="pz-linea"><span class="pz-diag menos">Hoy corre con un antiinflamatorio</span></div>`:''}
      </div>`;
    })():''}
    ${pre?`${fichaHTML('cn_gestos')}<div class="pz-tarjeta pz" style="border-color:var(--acc)"><div class="pz-etiqueta acento">${icono('perro')}En la salida</div><div style="font-size:16px;line-height:1.45">${cnBehaviourText(pre.id)}</div></div>`:''}

    ${d?`<div class="pz-tarjeta">${cnComoEsta(d)}</div>`:''}

    ${(()=>{
      // Paso 6: la equipación se elige para esta carrera y los consumibles se gastan al salir
      const eq=G.cnEquipped||{},rs=G.cnRaceState||{},pack=rs.pack||{};
      const sel=cat=>(G.cnOwned[cat]||[]).map(id=>{const it=CN_EQUIP[cat].find(x=>x.id===id)||{};
        return`<button class="pz-opcion${eq[cat]===id?' sel':''}" onclick="cnSelectEquip('${cat}','${id}')"><b>${esc(it.name||id)}</b><div class="pz-efectos">${esc(it.desc||'')}</div></button>`;}).join('');
      return`<div class="pz">
        <div class="pz-label" style="margin:6px 0">Arnés</div>${sel('harness')}
        <div class="pz-label" style="margin:6px 0">Línea</div>${sel('line')}
        <div class="pz-label" style="margin:6px 0">Cinturón</div>${sel('belt')}
        <div class="pz-label" style="margin:10px 0 6px">Llevas</div>
        <div class="pz-tarjeta">${CN_CONSUMABLES.filter(c=>c.id!=='electrolytes').map(c=>{const n=Number(G.cnConsumables[c.id])||0;
          return`<label class="pz-fila" style="cursor:pointer"><input type="checkbox" class="pz-casilla" ${pack[c.id]?'checked':''} ${n||pack[c.id]?'':'disabled'} onchange="cnTogglePack('${c.id}')"><span class="pz-fila-txt"><b>${c.name}</b><div class="pz-efectos">${esc(c.desc)}</div></span><span class="pz-fila-dato">${n}</span></label>`;}).join('')}</div>
      </div>`;
    })()}

    ${(()=>{
      const rs=G.cnRaceState,ojo=[];
      const h=rs?(rs.segs||[]).map((_,i)=>cnSegSurface(rs,i)):[],n=h.filter(x=>x==='nieve').length,b=h.filter(x=>x==='barro').length;
      if(n)ojo.push(`${n} ${n===1?'tramo':'tramos'} con nieve`);if(b)ojo.push(`${b} con barro`);
      const obj=rs?.segs?.length?{id:'cn_pre',km:rs.km,segs:rs.segs}:null;
      return`<div class="pz-tarjeta">
        <div class="cn-cab"><span class="pz-label">La carrera</span>${nivelTag(race.tier,TIER_LABEL_SPONSOR[race.tier])}</div>
        ${obj?`<div id="prof-wrap-cn-pre" style="margin-top:8px">${profSvg(obj,-1,'preview',0,'cn-pre')}</div>
        <div id="prof-info-cn-pre" data-sel="-1" style="min-height:20px">${profSegInfo(obj,null,'preview',0)}</div>
        ${profLeyenda(false)}`:''}
        <div class="pz-efectos" style="margin-top:8px">Inscripción ${fmtEur(race.cost)} · premio al ganador ${fmtEur(race.prize)} · ${plural(rs?.rivals?.length||0,'equipo rival','equipos rivales')}</div>
        ${ojo.length?`<div class="pz-diag ojo">${ojo.join(' · ')}</div>`:''}
        ${rs&&(rs.segs||[]).some(s=>s.aid)?`<div class="pz-diag">Hay un avituallamiento: ahí vale la orden «Agua»</div>`:''}
      </div>`;
    })()}

    <button class="pz-btn" onclick="cnGoToRace()">A la salida →</button>
    <button class="pz-btn sec" onclick="G.screen='canicrossHub';G.activeTab='game';render()">← Volver</button></div>`;
  const rs=G.cnRaceState;
  if(rs?.segs?.length){
    const cnRaceObj={id:'cn_pre',km:rs.km,segs:rs.segs};
    attachProfHandlers(cnRaceObj,'cn-pre','preview',0);
  }
}

function renderCanicrossSegment(){
  const el=$main();
  const rs=G.cnRaceState;
  if(!rs||rs.done){G.screen='canicrossHub';G.activeTab='game';render();return;}
  const race=(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx];
  if(!race){G.screen='canicrossHub';G.activeTab='game';render();return;}
  const d=cnActiveDog();
  const seg=rs.segs?.[rs.currentSeg];
  const kmDone=Math.round((race.km||8)*rs.currentSeg/rs.numSegs*10)/10;
  const kmLeft=Math.round(((race.km||8)-kmDone)*10)/10;
  const pct=Math.round(rs.currentSeg/rs.numSegs*100);
  const isLastSeg=rs.currentSeg+1>=rs.numSegs;
  const ev=rs.pendingEvent;
  const curBond=Math.max(0,Math.min(100,(rs.dogBond||0)+(rs.bondDelta||0)));

  // Un suceso: tarjeta con el borde de su color y qué es, en una etiqueta
  const cnSuceso=(e,dentro)=>{const [clase,color,que]={pos:['mas','pos','A favor'],neg:['menos','neg','En contra'],special:['ojo','avi-bar','Algo pasa'],rare:['','acc','No se ve todos los días']}[e.eventType]||['','line2','Algo pasa'];
    return `<div class="pz-tarjeta" style="border-color:var(--${color})"><span class="pz-chip ${clase}" style="${clase?'':'background:var(--acc-t);'}margin:0 0 6px">${que}</span><div style="font-size:15px;line-height:1.45">${cnReplaceVars(e.text||'',e.km)}</div>${dentro||''}</div>`;};
  // Lo que hiciste, cómo acabó y lo que cambió (v138)
  const cnQuePaso=x=>{const t=[x.hiciste?`<b>${esc(x.hiciste)}.</b>`:'',x.dice?esc(x.dice):'',x.hecho?esc(x.hecho.charAt(0).toUpperCase()+x.hecho.slice(1)):''].filter(Boolean).join(' ');return t?`<div class="pz-efectos" style="margin-top:6px">${t}</div>`:'';};

  // (aquí se calculaban segTypeLabel/Col/Bg — la etiqueta y los colores del tipo
  //  de tramo — y no se pintaban. Borrados en v92: profSegInfo() ya los muestra
  //  más abajo, con las mismas etiquetas y los mismos colores. No era interfaz
  //  que faltase, era un resto de antes de usar profSegInfo.)


  const lastLogEntry=rs.eventLog?.length>0&&!ev&&rs.eventLog[rs.eventLog.length-1].seg===rs.currentSeg-1?rs.eventLog[rs.eventLog.length-1]:null;
  // Paso 4: qué pasó en el tramo anterior, en una línea (sin números del perro)
  const lc=rs.lastCross;
  const crossTxt=lc&&rs.currentSeg>0?({coincide:'Ibais a lo mismo. La línea va tensa y suave.',coincideOrden:lc.fits&&lc.obeys?'Ibais a lo mismo, y hace caso a «'+cnCommandLabel(lc.cmd)+'».':'Ibais a lo mismo; la orden sobraba.',
    difiere:'No ibais a lo mismo. La línea da tirones.',ordenAcertada:esc(d?.name||'El perro')+' hace caso a «'+cnCommandLabel(lc.cmd)+'».',
    ordenFallida:esc(d?.name||'El perro')+' no hace caso a «'+cnCommandLabel(lc.cmd)+'». Lo has forzado.'})[lc.caso]:'';

  el.innerHTML=`<div class="pz">
    <div class="pz-cab-carrera">
      <div class="pz-cab-fila"><span class="pz-cab-nombre">${esc(race.name)}</span><span class="pz-cab-nombre">${rs.tempReal!=null?`${cnSegTemp(rs,rs.currentSeg)} °C · ${CN_WEATHER_LABEL[(rs.weatherTimeline||[])[rs.currentSeg]]||''}`:''}</span></div>
      <div class="pz-cab-fila" style="margin:4px 0 8px"><span class="pz-cab-dato">Tramo ${rs.currentSeg+1} de ${rs.numSegs}${isLastSeg?' · <span class="pz-ojo">el último</span>':''}</span><span class="pz-cab-dato">${fmt((rs.time||0)+(rs.timePenalty||0))}</span></div>
      <div class="pz-barra"><div class="pz-relleno" style="width:${pct}%;background:var(--acc)"></div></div>
      <div class="pz-cab-fila" style="margin-top:4px"><span class="pz-cab-nombre">${String(kmDone).replace('.',',')} km hechos</span><span class="pz-cab-nombre">quedan ${String(kmLeft).replace('.',',')} km</span></div>
    </div>

    ${(()=>{
      // Paso 4: la sincronía es la barra central; sustituye a «Salud» y «Energía» del perro.
      // Lo del perro no se enseña como número: lo dice su conducta, justo debajo.
      const sync=Math.round(rs.sync||0),legs=Math.round(Math.max(0,rs.runnerEnergy||0));
      const cls=v=>v<30?'menos':v<50?'ojo':'';
      return`<div class="pz-tarjeta pz" style="margin-bottom:10px">
        ${cnSyncGraph(sync)}
        <div class="pz-cab-fila" style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px"><span class="pz-label">Sincronía</span><span class="pz-num" style="font-size:22px">${sync}</span></div>
        <div class="pz-barra"><div class="pz-relleno ${cls(sync)}" style="width:${sync}%"></div><div class="pz-umbral" style="left:50%"></div></div>
        <div style="display:flex;justify-content:space-between;margin-top:10px" class="pz-efectos"><span>Tus piernas <span class="pz-num ${legs<40?'pz-ojo':''}">${legs}</span></span><span>${cnFraseVinculo(curBond)[0]}</span></div>
      </div>`;
    })()}
    ${rs.behaviour&&!rs.paceChosen&&!ev?`<div class="pz-tarjeta pz" style="margin-bottom:10px;border-color:var(--acc)">
      <div class="pz-etiqueta acento">${icono('perro')}Tramo ${rs.currentSeg+1}</div>
      <div style="font-size:16px;line-height:1.45">${cnBehaviourText(rs.behaviour.id)}</div>
    </div>`:''}

    ${seg&&seg.aid&&!rs.paceChosen&&!ev?`<div class="pz-diag" style="margin:0 2px 10px">Hay avituallamiento en este tramo.${(Number((d&&d.commands||{}).water)||0)>=1?'':` ${esc(d?.name||'El perro')} aún no sabe «Agua».`}</div>`:''}
    ${crossTxt?`<div class="pz-diag ${lc.caso==='coincide'||lc.caso==='ordenAcertada'?'mas':lc.caso==='coincideOrden'?'':'menos'}" style="margin:0 2px 10px">${crossTxt}</div>`:''}
    ${cnLiveClassPanel(rs)}

    ${(()=>{
      if(!rs.segs?.length)return'';
      const cnRaceObj={id:'cn_race',km:rs.km,segs:rs.segs};
      return`<div class="pz-tarjeta" style="margin-bottom:10px;padding:10px 10px 6px">
        <div id="prof-wrap-cn-race">${profSvg(cnRaceObj,rs.currentSeg,'race',rs.currentSeg,'cn-race')}</div>
        <div id="prof-info-cn-race" data-sel="${rs.currentSeg}" style="min-height:20px">${profSegInfo(cnRaceObj,rs.currentSeg,'race',rs.currentSeg)}</div>
      </div>`;
    })()}

    ${lastLogEntry?cnSuceso(lastLogEntry.event||{},cnQuePaso(lastLogEntry)):''}
    ${ev?cnSuceso(ev,`<div style="margin-top:10px">${(ev.options||[]).map((opt,i)=>`<button class="pz-opcion" onclick="cnMakeDecision(${i})">${opcionHTML(esc(opt.label))}</button>`).join('')}</div>`):''}

    ${!rs.paceChosen&&!ev?(()=>{
      // Paso 4: intención (obligatoria) y orden (opcional). La orden se lee al pulsar la intención.
      const raceDef=CANICROSS_RACES.find(x=>x.id===rs.raceId)||rs;
      const lvl=cnTeamLevel();
      const cmds=cnCommandsList().filter(c=>c.level>=1);
      const dots=n=>'●'.repeat(n)+'○'.repeat(3-n);
      return`<div class="pz">
        <div class="pz-label" style="margin:4px 0 6px">Orden (opcional)</div>
        ${cmds.length?`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
          <label class="pz-chip" style="border:1px solid var(--line2);cursor:pointer"><input type="radio" name="cncmd" value="" checked> Ninguna</label>
          ${cmds.map(c=>`<label class="pz-chip" style="border:1px solid var(--line2);cursor:pointer" title="${esc(c.desc)}"><input type="radio" name="cncmd" value="${c.id}"> ${c.label} <span style="color:var(--ink3)">${dots(c.level)}</span></label>`).join('')}
        </div>`:`<div class="pz-sub">${esc(d?.name||'El perro')} aún no conoce ninguna orden. Cada una se aprende con ${CN_CMD_LEVEL_HOURS[0]} horas de entreno, en el reparto del mes.</div>`}
        <div class="pz-label" style="margin-bottom:6px">Intención</div>
        ${CN_INTENTS.map(it=>{
          const tm=Math.round(cnSegTime(raceDef,seg||{km:(rs.km||8)/rs.numSegs,type:'flat'},lvl,it.time)*cnImpulso(rs)/(0.85+0.003*(rs.sync||0)));
          return`<button class="pz-opcion" onclick="cnDecide('${it.id}')"><b>${it.label}</b> <span class="pz-efectos">· ${it.desc}</span><div class="pz-efectos" style="margin-top:3px">~${fmt(tm)} · piernas −${cnCostePiernas(it,seg||{})}</div></button>`;
        }).join('')}
      </div>`;
    })():''}


    ${(rs.bondDelta||0)!==0?`<div class="pz-efectos" style="text-align:center;margin-top:10px">Vínculo en esta carrera: <span class="${rs.bondDelta>=0?'pz-mas':'pz-menos'}">${masMenos(rs.bondDelta)}</span></div>`:''}
  </div>`;
  if(rs.segs?.length){
    const cnRaceObj={id:'cn_race',km:rs.km,segs:rs.segs};
    attachProfHandlers(cnRaceObj,'cn-race','race',rs.currentSeg);
  }
}

function renderCanicrossPostRace(){
  const el=$main();
  const rs=G.cnRaceState;
  if(!rs||!rs.done){G.screen='canicrossHub';G.activeTab='game';render();return;}
  const d=cnActiveDog();
  const doneIds=cnDoneIds();   // paso 5: también las suspendidas o no corridas
  const seasonDone=!(G.cnSelectedRaces||[]).some(r=>!doneIds.includes(r.id));
  const podio=rs.finalPos&&rs.finalPos<=3;

  el.innerHTML=`<div class="pz">
    ${rs.retired?`<div class="pz-franja dnf"><div class="pz-franja-sub" style="margin:0 0 4px">${esc(rs.raceName||'')}</div><div class="pz-franja-num" style="font-size:44px">No terminasteis</div></div>`
      :`<div class="pz-franja ${podio?'podio':'fuera'}"><div class="pz-franja-sub" style="margin:0 0 4px">${esc(rs.raceName||'')}</div><div class="pz-franja-num">${rs.finalPos?rs.finalPos+'.º':'—'}</div><div class="pz-franja-sub">de ${(rs.rivals||[]).length+1} · ${fmt(rs.finalTime||0)}</div></div>
    <div class="pz-tarjeta cn-datos">${cnDato(rs.finalCat||'Categoría',(rs.finalCatPos?rs.finalCatPos+'.º':'—')+` <span class="pz-efectos">de ${rs.finalCatTotal||'—'}</span>`)}${cnDato('Premio',fmtEur(rs.finalPrize||0,true),(rs.finalPrize||0)>0?'pz-mas':'')}${cnDato('Vínculo',rs.bondDelta?masMenos(rs.bondDelta):'0',!rs.bondDelta?'':rs.bondDelta>0?'pz-mas':'pz-menos')}</div>`}

    ${(()=>{
      // Paso 3 (§ 4.7): el némesis tiene línea propia. Pieza nueva: tokens, sin hex.
      const nid=cnNemesisId();const nr=nid&&(rs.rivals||[]).find(x=>x.id===nid);
      if(!nr||rs.retired)return'';
      const t=cnRivalTime(nr);
      const txt=!Number.isFinite(t)?'abandonó':t<(rs.finalTime||0)?'llegó '+fmt((rs.finalTime||0)-t)+' antes que tú':'llegó '+fmt(t-(rs.finalTime||0))+' después que tú';
      return`<div class="pz-tarjeta"><div class="pz-label">Tu némesis</div><div class="pz-efectos"><b>${esc(nr.name)}</b> ${txt}.</div></div>`;
    })()}

    ${d?`<div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">Cómo queda ${esc(d.name)}</div>
      ${cnComoEsta(d)}
      ${rs.empeora?`<div class="pz-diag ojo" style="margin-top:6px">Lo que tenía ha ido a peor: −10 de salud.</div>`:''}
      ${d.injury?`<div class="pz-diag menos" style="margin-top:6px">Lesión: ${(CN_LESIONES[d.injury]||{}).label||d.injury} · ${cnMesesTxt(d.injuryRaces)}</div>`:''}
    </div>`:''}

    ${rs.eventLog&&rs.eventLog.length>0?`<div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:4px">Lo que pasó</div>
      ${rs.eventLog.slice(-4).map(e=>`<div class="pz-diag ${{pos:'mas',neg:'menos'}[(e.event||{}).eventType]||''}">${cnReplaceVars((e.event||{}).text||'',(e.event||{}).km)}${e.dice?' '+esc(e.dice):''}</div>`).join('')}
    </div>`:''}

    ${seasonDone?
      `<button class="pz-btn" onclick="G.screen='canicrossSeasonBalance';render()">Cerrar temporada ${G.cnSeason} →</button>`:
      `<button class="pz-btn" onclick="G.screen='canicrossHub';G.activeTab='game';render()">Continuar temporada →</button>`}
  </div>`;
}

function renderCnSeasonBalance(){
  const el=$main();
  const results=(G.cnRaceResults||[]).filter(r=>r.season===G.cnSeason);
  const d=cnActiveDog();
  const totalPrize=results.reduce((a,r)=>a+(r.prize||0),0);
  const wins=results.filter(r=>r.pos===1).length;
  const podiums=results.filter(r=>r.pos&&r.pos<=3).length;
  const bondGain=results.reduce((a,r)=>a+(r.bondDelta||0),0);

  el.innerHTML=`<div class="pz">
    <div class="pz-franja cierre"><div class="pz-franja-num" style="font-size:44px">Temporada ${G.cnSeason||1}</div><div class="pz-franja-sub">${esc(G.runner.name||'Corredor')}${d?' y '+esc(d.name):''}</div></div>
    <div class="pz-tarjeta cn-datos">${cnDato('Carreras',results.length)}${cnDato('Victorias',wins)}${cnDato('Podios',podiums)}</div>

    <div class="pz-tarjeta" style="padding:2px 14px">
      <div class="pz-fila"><span class="pz-fila-txt">Premios cobrados</span><span class="pz-fila-dato pz-mas">${fmtEur(totalPrize,true)}</span></div>
      <div class="pz-fila"><span class="pz-fila-txt">Patrocinio, al empezar la siguiente</span><span class="pz-fila-dato pz-mas">${fmtEur(cnSponsorIncome(),true)}</span></div>
      <div class="pz-fila"><span class="pz-fila-txt"><b>Lo que tienes</b></span><span class="pz-fila-dato ${(G.cnMoney||0)>=0?'':'pz-menos'}">${fmtEur(G.cnMoney||0)}</span></div>
    </div>

    ${(()=>{
      // Paso 7: el circuito de la temporada
      const st=cnCircuitStanding();if(!(G.cnCircuitPoints||0)&&st.length<2)return'';
      const yo=st.findIndex(x=>x.me);
      return`<div class="pz-tarjeta"><div class="pz-label">Circuito</div>
        ${st.slice(0,3).map((x,i)=>`<div class="pz-fila"><span class="pz-num">${i+1}.º</span><span class="pz-fila-txt">${x.me?'<b>Tú</b>':esc(x.name)}</span><span class="pz-fila-dato">${x.pts} pts</span></div>`).join('')}
        ${yo>2?`<div class="pz-fila"><span class="pz-num">${yo+1}.º</span><span class="pz-fila-txt"><b>Tú</b></span><span class="pz-fila-dato">${st[yo].pts} pts</span></div>`:''}
      </div>`;
    })()}
    ${d?`<div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">Cómo acaba ${esc(d.name)}</div>
      ${cnComoEsta(d)}
      <div style="margin-top:8px">${cnBarra('Velocidad',d.speed)}${cnBarra('Resistencia',d.stamina)}</div>
      <div class="pz-efectos" style="margin-top:8px">Vínculo en las carreras de este año: ${bondGain?masMenos(bondGain):0}. Kilómetros juntos, ${fmtMiles(d.kmTogether||0)}.</div>
      ${d.retired?'':cnFinDeCarrera(d)?`<div class="pz-diag ojo" style="margin-top:6px">${cnFinDeCarrera(d)==='edad'?`Cumple ${CN_EDAD_TOPE} años: ya no se compite. Al cerrar, se retira.`:'La cadera no da para más. Al cerrar, se retira.'}</div>`
        :(d.age||1)>=5?`<div class="pz-diag ojo" style="margin-top:6px">${esc(d.name)} tendrá ${(d.age||1)+1} años la próxima temporada.</div>`:''}
    </div>`:''}
    <p class="pz-sub">De abril a septiembre no hay carreras ni cuentas que hacer. Se descansa, y se cura lo que haya.</p>

    <button class="pz-btn" onclick="cnEndSeason()">Comenzar temporada ${(G.cnSeason||1)+1} →</button>
  </div>`;
}

function cnTemporadasJuntos(d){return d.seasonsWithYou||Math.max(1,(G.cnSeason||1)-(d.birthSeason||1)+1);}
function renderCnDogRetirement(){
  // Paso 7 (§ 4.13-4.14): el retiro dice el destino, y puede abrir el tuyo
  hideChrome();
  const d=cnDogs().slice().reverse().find(x=>x.retired&&x.id===G.activeDogId)||cnActiveDog();if(!d)return;
  const seasons=cnTemporadasJuntos(d);
  const tuyo=cnRunnerCanRetire();
  const proteVieja=cnDogs().find(x=>x.adoptionOrigin==='rescate');
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja cierre"><div class="pz-franja-num" style="font-size:44px">${esc(d.name)}</div>
      <div class="pz-franja-sub">${seasons} temporada${seasons!==1?'s':''} · ${d.races||0} carreras · ${d.kmTogether||0} km juntos</div></div>
    <p class="pz-sub" style="font-size:16px;color:var(--ink)">${{displasia:'La cadera no le deja correr más. ',edad:`Con ${CN_EDAD_TOPE} años ya no se compite. `}[d.porque]||''}${cnDestinyText(d)}</p>
    <div class="pz-tarjeta pz-estado"><div class="pz-linea"><span class="pz-efectos">En vuestro mejor momento: <b>${cnFraseVinculo(d.peakBond||0)[0].toLowerCase()}</b></span></div></div>
    ${tuyo?`<div class="pz-consejo">${icono('corredor')}<div><b>Has acompañado a ${cnDogs().filter(x=>x.retired).length} perros de principio a fin.</b> Sabes leerlos mejor que la mayoría.${proteVieja?' En la protectora de la que sacaste a '+esc(proteVieja.name)+' hay perros que nadie sabe leer.':''}</div></div>`:''}
    <button class="pz-btn" onclick="cnNewDogAfterRetirement()">Buscar un nuevo compañero</button>
    ${tuyo?`<button class="pz-btn sec" onclick="cnRunnerRetire()">Retirarte tú también</button>`:''}
  </div>`;
}

function renderCnDisplasia(){
  const el=$main();
  const d=cnActiveDog();if(!d)return;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-cuerpo">${icono('perro')}Cuerpo · veterinario</div>
    <div class="pz-titulo">Displasia de cadera</div>
    <p class="pz-sub">Pone la radiografía de ${esc(d.name)} contra la luz y tarda en hablar.</p>
    <button class="pz-opcion" onclick="cnResolveDislasia('treat')"><b>Tratarle</b><div class="pz-efectos">€300. Podrá correr dos temporadas más, pero pierde un <span class="pz-menos">15 %</span> de velocidad y de resistencia.</div></button>
    <button class="pz-opcion" onclick="cnResolveDislasia('retire')"><b>Que deje de correr</b><div class="pz-efectos">Deja de competir hoy. La temporada se cierra y buscas compañero para la siguiente.</div></button>
    <button class="pz-opcion" onclick="cnResolveDislasia('ignore')"><b>Seguir como si nada</b><div class="pz-efectos">Una temporada más, a pleno rendimiento. Pierde <span class="pz-menos">5</span> de salud cada mes y nota que no le cuidas (<span class="pz-menos">−5</span> de vínculo).</div></button>
  </div>`;
}

// ── PARTIDA DE ANTES DEL REDISEÑO ─────────────────────────────────────────
// migrateState() trae aquí una partida de Canicross guardada con una revisión menor que
// CN_REV. No se intenta jugar: el modo se está reescribiendo y su ficha ya avisaba.
// Pantalla nueva: nace con la dirección visual (piezas pz-*, tokens, sin hex).
function renderCnAntigua(){
  hideChrome();
  const nombre=(G.runner&&G.runner.name)?esc(G.runner.name):'';
  $main().innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">${icono('perro')}Canicross · en obras</div>
    <div class="pz-titulo">Esta partida es de antes del rediseño</div>
    <p class="pz-sub">Canicross se está reescribiendo entero y sus partidas guardadas no pasan a la versión nueva${nombre?` (la de ${nombre} tampoco)`:''}. La ficha del modo lo avisaba.</p>
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea"><span class="pz-diag">Tus otras partidas y tus logros siguen igual.</span></div>
      <div class="pz-linea"><span class="pz-diag">Esta ranura no se borra sola: si ya no la quieres, bórrala en Partidas.</span></div>
    </div>
    <button class="pz-btn" onclick="cnAntiguaNueva()">Empezar una de Canicross nueva</button>
    <button class="pz-btn sec" onclick="cnAntiguaVolver()">Volver a partidas</button>
  </div>`;
}

// ── LA MAÑANA DE LA CARRERA (paso 5 · § 4.8) ─────────────────────────────────
// Pantalla nueva con las piezas del sistema visual. Tres casos: suspendida por calor, el
// perro no se levanta (sin decisión) y una condición de salud con cuatro salidas.
function renderCnRaceMorning(){
  hideChrome();
  const rs=G.cnRaceState,d=cnActiveDog();
  if(!rs||!rs.morning||!d){G.screen='canicrossHub';G.activeTab='game';render();return;}
  const race=(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx]||{};
  const m=rs.morning.type;
  const cab=`<div class="pz-etiqueta acento">${icono('perro')}${esc(race.name||'')} · ${rs.tempReal} °C</div>`;
  let body='';
  if(m==='calor'){
    body=`<div class="pz-titulo">Prueba suspendida por calor</div>
      <p class="pz-sub">Hoy hace ${rs.tempReal} °C. Por encima de ${CN_HEAT_CANCEL} °C la organización suspende la carrera: con ese calor un perro corriendo puede sufrir un golpe de calor. Es una protección para ellos, no un castigo.</p>
      <div class="pz-tarjeta pz-estado"><div class="pz-linea"><span class="pz-diag">La inscripción (${fmtEur(race.cost||0)}) no se devuelve.</span></div></div>
      <button class="pz-btn" onclick="cnMorningChoice('volver')">Volver</button>`;
  }else if(m==='negativa'){
    body=`<div class="pz-titulo">${cnReplaceVars('Le pones el arnés. [DOG] no se levanta.')}</div>
      <p class="pz-sub">Hoy no corréis.</p>
      <button class="pz-btn sec" onclick="cnMorningChoice('volver')">Volver a casa</button>`;
  }else{
    const c=cnConditionDef(d)||{text:''};
    // RC-139: decía €15, cobraba 8 y no dejaba usar un sobre que ya tuvieras
    const sobre=Number((G.cnConsumables||{}).electrolytes)>0,precio=CN_CONSUMABLES.find(x=>x.id==='electrolytes').price;
    const puedeForzar=(G.cnMoney||0)>=35,puedeCuidar=sobre||(G.cnMoney||0)>=precio;
    body=`<div class="pz-titulo">La mañana de la carrera</div>
      <p class="pz-sub" style="font-size:16px;color:var(--ink)">${cnReplaceVars(c.text)}</p>
      <button class="pz-opcion" onclick="cnMorningChoice('nocorrer')"><b>No correr</b><div class="pz-efectos">Pierdes la inscripción (${fmtEur(race.cost||0)}). ${esc(d.name)} se recupera en casa.</div></button>
      <button class="pz-opcion${puedeCuidar?'':' pz-bloqueado'}" ${puedeCuidar?`onclick="cnMorningChoice('cuidado')"`:''}><b>Cuidarle</b><div class="pz-efectos">Comida blanda, vendaje y electrolitos: ${sobre?'gastas un sobre de los que tienes':'€'+precio}. Suele aliviar; a veces no basta. Después corréis.</div>${puedeCuidar?'':'<div class="pz-motivo">Te faltan €'+(precio-(G.cnMoney||0))+'</div>'}</button>
      <button class="pz-opcion" onclick="cnMorningChoice('salir')"><b>Salir igual</b><div class="pz-efectos">Corréis con lo que tenga. Puede empeorar: <span class="pz-menos">−10</span> de salud.</div></button>
      <button class="pz-opcion${puedeForzar?'':' pz-bloqueado'}" ${puedeForzar?`onclick="cnMorningChoice('forzar')"`:''}><b>Forzar</b><div class="pz-efectos">Un antiinflamatorio: €35. Hoy no se le nota, pero <span class="pz-menos">−8</span> de vínculo siempre, y si algo sale mal la lesión es peor.</div>${puedeForzar?'':'<div class="pz-motivo">Te faltan €'+(35-(G.cnMoney||0))+'</div>'}</button>`;
  }
  $main().innerHTML=`<div class="pz">${cab}${body}</div>`;
}

// ── ESTRECHEZ (paso 6 · § 4.11) ─────────────────────────────────────────────
function renderCnQuiebra(){
  hideChrome();
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja negativo"><div class="pz-franja-num">${fmtEur(G.cnMoney||0)}</div><div class="pz-franja-sub">Por debajo de ${fmtEur(CN_BROKE_LINE)}: así no llegáis a marzo</div></div>
    <p class="pz-sub">No se acaba nada: toca apretarse. Elige una.</p>
    <button class="pz-opcion" onclick="cnBrokeChoice('inscripciones')"><b>Renunciar a las inscripciones que quedan</b><div class="pz-efectos">No pagas las carreras que faltan; tampoco las corres.</div></button>
    <button class="pz-opcion" onclick="cnBrokeChoice('vender')"><b>Vender la equipación</b><div class="pz-efectos">A mitad de precio. Te quedas con lo básico.</div></button>
    <button class="pz-opcion" onclick="cnBrokeChoice('minima')"><b>Manutención mínima</b><div class="pz-efectos">€20 al mes hasta fin de temporada. Al perro le cuesta <span class="pz-menos">−5</span> de salud cada mes.</div></button>
    <button class="pz-btn sec" style="margin-top:8px" onclick="G.screen='canicrossHub';G.activeTab='game';render()">Seguir así</button>
  </div>`;
}

// ── LAS SEÑAS DEL MODO (paso 7 · § 8.2) ─────────────────────────────────────
// 1. Franja del compañero, arriba en las pantallas de Canicross (la pone triggerFade).
function cnCompanionStrip(){
  if(!G.canicrossMode||typeof G.screen!=='string'||!G.screen.startsWith('canicross'))return '';
  if(['canicrossCreateDog','canicrossAntigua','canicrossEpilogo','canicrossDogRetirement'].includes(G.screen))return '';
  const d=cnActiveDog();if(!d||d.retired)return '';
  const m=cnMood(d.mood);
  // cara de ánimo: icono, nunca número
  const boca=m>=60?'M8 14.5c1.2 1.6 2.6 2.3 4 2.3s2.8-.7 4-2.3':m>=35?'M8.5 15.5h7':'M8 16.5c1.2-1.4 2.6-2 4-2s2.8.6 4 2';
  const estado=d.injury?'De baja':d.condition?'Algo le pasa':'En forma';
  const casa=cnHomeDogs()[0];
  return `<div class="cn-franja pz"><svg class="ico" viewBox="0 0 24 24" aria-label="Ánimo"><circle cx="12" cy="12" r="8.5"/><circle cx="9.3" cy="10" r=".6"/><circle cx="14.7" cy="10" r=".6"/><path d="${boca}"/></svg>
    <b>${esc(d.name)}</b><span class="pz-efectos">· ${estado}</span>${casa?`<span class="pz-efectos" style="margin-left:auto">en casa: ${esc(casa.name)}</span>`:''}</div>`;
}

// 2. El gráfico de dos líneas: la cadencia del perro y la tuya; desfasadas y con la línea
// tensa cuando la sincronía baja. No hace falta mirar el número.
function cnSyncGraph(sync){
  const W=300,H=64,ph=(100-sync)*0.018,amp=6;
  const wave=(y,off)=>{let p='';for(let x=0;x<=W;x+=6){const yy=y+Math.sin(x/16+off)*amp;p+=(x?'L':'M')+x+' '+yy.toFixed(1);}return p;};
  const sag=-18*(sync/100);   // de floja (−18) a recta (0)
  const col=sync>=60?'var(--pos)':sync>=35?'var(--avi-bar)':'var(--neg)';
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;margin-bottom:6px" aria-hidden="true">
    <path d="${wave(14,0)}" style="fill:none;stroke:var(--acc);stroke-width:2"/>
    <path d="${wave(50,ph)}" style="fill:none;stroke:var(--ink2);stroke-width:2"/>
    <path d="M136 20 Q ${(150+sag*2).toFixed(1)} ${(32-sag).toFixed(1)} 164 44" style="fill:none;stroke:${col};stroke-width:${sync>=60?1.75:2.75};stroke-linecap:round"/>
  </svg>`;
}

function cnNotebookCorrelation(n){
  const ctx=n.ctx||[],out=n.out||[];
  const temps=ctx.map(c=>c.temp).filter(t=>t!=null);
  const ter={climb:0,descent:0,flat:0};ctx.forEach(c=>{if(ter[c.terrain]!=null)ter[c.terrain]++;});
  const parts=[];
  if(temps.length)parts.push(`Las ${ctx.length} veces, entre ${Math.min(...temps)} y ${Math.max(...temps)} °C.`);
  const t=Object.entries(ter).filter(([,v])=>v).map(([k,v])=>v+' en '+({climb:'subida',descent:'bajada',flat:'llano'}[k]));
  if(t.length)parts.push(t.join(', ')+'.');
  ['conservar','mantener','apretar'].forEach(k=>{
    const o=out.filter(x=>String(x.chose).startsWith(k));if(!o.length)return;
    const b=o.filter(x=>x.result==='good').length;
    parts.push(`Las ${o.length} veces que elegiste ${k}: ${b} salió bien, ${o.length-b} no.`);
  });
  return parts.join(' ');
}

function renderCnNotebook(){
  const d=cnActiveDog();
  const ents=Object.entries(G.cnNotebook||{}).filter(([,n])=>n.seen>0||n.note).sort((a,b)=>b[1].seen-a[1].seen);
  $main().innerHTML=`<div class="pz">
    <div class="pz-titulo">Tu cuaderno</div>
    <p class="pz-sub">Lo que has visto hacer a ${cnDogs().length>1?'tus perros':d?esc(d.name):'tu perro'} y cómo salió. El cuaderno no saca conclusiones: las sacas tú.</p>
    <div class="cn-cuaderno">
      ${ents.length?ents.map(([id,n])=>{
        const ctx=n.ctx||[];
        const det=n.seen>=4?`<div class="cn-cuaderno-ctx">${cnNotebookCorrelation(n)}</div>`
          :n.seen>=2?`<div class="cn-cuaderno-ctx">${ctx.map(c=>`Temporada ${c.season}, a ${c.temp} °C${c.terrain?' · '+({climb:'subida',descent:'bajada',flat:'llano'}[c.terrain]):''}`).join(' · ')}</div>`
          :n.seen===1?`<div class="cn-cuaderno-ctx">Temporada ${(ctx[0]||{}).season||G.cnSeason}</div>`:'';
        return`<div class="cn-cuaderno-entrada"><div>${cnBehaviourText(id)} <span class="cn-cuaderno-ctx">(${n.seen} ${n.seen===1?'vez':'veces'})</span></div>${det}
          ${n.about?`<div class="cn-cuaderno-ctx">Escrito sobre ${esc(n.about)}:</div>`:''}
          <textarea class="cn-cuaderno-nota" maxlength="280" placeholder="Tu nota…" aria-label="Tu nota sobre este gesto" onchange="cnSaveNote('${id}',this.value)">${esc(n.note||'')}</textarea></div>`;
      }).join(''):'<div class="cn-cuaderno-ctx">Aún no has apuntado nada. Corred juntos.</div>'}
    </div>
    <button class="pz-btn sec" style="margin-top:12px" onclick="G.screen='canicrossHub';G.activeTab='runner';render()">Volver</button>
  </div>`;
}

function cnReparto(k){return k==='perro'?gen(CN_HOURS_LABEL[k],cnActiveDog()):yo(CN_HOURS_LABEL[k]);}
// «Se retira gastado» salía también con salud 100 y poco vínculo (E-29)
function cnDestinyText(x){
  if(x.yaNoCorre)return esc(x.name)+' corrió con otra persona hasta los diez años. Ahora duerme mucho.';
  const k=x.destiny==='frio'&&cnSalud(x)>=40&&(x.forcedRaces||0)<2?'desconocido':x.destiny;
  return (CN_DESTINY_TEXT[k]||'').replace(/\[DOG\]/g,esc(x.name));
}

// ── EPÍLOGO (paso 7 · § 4.14) ─────────────────────────────────────────────
// El final de tu carrera: todos tus perros y qué fue de cada uno. Y la puerta de la Protectora.
function renderCnEpilogo(){
  hideChrome();
  const perros=cnDogs();
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja cierre"><div class="pz-franja-num" style="font-size:40px">${esc(G.runner.name||'Tú')}</div>
      <div class="pz-franja-sub">${G.cnSeason||1} temporadas · ${perros.length} perro${perros.length!==1?'s':''} · ${perros.reduce((a,x)=>a+(x.kmTogether||0),0)} km</div></div>
    ${perros.map(x=>`<div class="pz-tarjeta"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:17px">${esc(x.name)}</b><span class="pz-efectos">${(CN_BREED_MODS[x.breed]||{}).label||''}</span></div>
      <div class="pz-efectos" style="margin:4px 0">${x.seasonsWithYou||1} temporada${(x.seasonsWithYou||1)!==1?'s':''} contigo · ${x.races||0} carreras · ${x.kmTogether||0} km · en vuestro mejor momento, ${cnFraseVinculo(x.peakBond||0)[0].toLowerCase()}</div>
      <div>${x.destiny?cnDestinyText(x):esc(x.name)+' sigue contigo.'}</div></div>`).join('')}
    <div class="pz-consejo" style="margin-top:14px">${icono('casa')}<div><b>La protectora del valle busca a alguien.</b> ${(()=>{const r=perros.find(x=>x.adoptionOrigin==='rescate');return r?`Es la misma de la que sacaste a ${esc(r.name)}.`:'Hay dos perros, sitio para otros dos y nadie que sepa leerlos.';})()} No se corre. Se mira.</div></div>
    <button class="pz-btn" onclick="${G.prote?"G.screen='proteHub';G.activeTab='game';render()":'prAbrir()'}">Coger las llaves →</button>
    <button class="pz-btn sec" onclick="backToMainMenu()">Volver al menú</button>
  </div>`;
}

// Rutas del modo (las junta screenRoutes() en render-core.js)
MODE_ROUTES.canicross={
  canicrossCreateDog:renderCnCreateDog,
  canicrossPreseason:renderCanicrossPreseason,
  canicrossTrainingSetup:renderCanicrossTrainingSetup,
  canicrossCalendarSetup:renderCanicrossCalendarSetup,
  canicrossHub:renderCnCorredorTab,
  canicrossPreRace:renderCanicrossPreRace,
  canicrossSegment:renderCanicrossSegment,
  canicrossPostRace:renderCanicrossPostRace,
  canicrossSeasonBalance:renderCnSeasonBalance,
  canicrossDogRetirement:renderCnDogRetirement,
  canicrossDisplasia:renderCnDisplasia,
  canicrossAntigua:renderCnAntigua,
  canicrossRaceMorning:renderCnRaceMorning,
  canicrossQuiebra:renderCnQuiebra,
  canicrossNotebook:renderCnNotebook,
  canicrossEpilogo:renderCnEpilogo,
};
