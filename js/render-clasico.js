// ═══════════════════════════════════════════════════════════════════════════
//  RENDER · CLÁSICO Y EXPRÉS — las pantallas de jugar una temporada
// ═══════════════════════════════════════════════════════════════════════════
// T53 (v92) · segunda de las tres piezas de render.js. Ver render-core.js.
//
// Todo lo que el corredor toca DURANTE la temporada:
//   · las cuatro pestañas (calendario, finanzas, corredor, fama)
//   · el arranque: jornada laboral, club, inicio de temporada
//   · elegir carreras, patrocinadores, bloque de entrenamiento y circuitos
//   · la preparación de carrera y lo que pasa entre una carrera y la siguiente
//   · el modo Exprés entero, que es una variante de este mismo ciclo
//
// El cierre de temporada y el arco narrativo NO están aquí: van en
// render-temporada.js.

// ── Club de Clásico (bonus de entrenamiento) — no confundir con G.clubModeData ──
// Movido aquí desde js/coach.js el 2026-09-04 (split club.js/coach.js); usa clubRepLabel()/changeClubRep()/assignClubCompanion() de este mismo archivo/state.js.
function renderClubSetup(){
  const el=$main();
  const currentClub=G.club||CLUBS[0];
  const rep=G.clubReputation||0;
  const repInfo=clubRepLabel();
  const companion=G.clubCompanion;

  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión: el club actual como tarjeta de
  // estado (reputación con el umbral de la Copa) y los clubes como opciones. Sin hex.
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-gente">${icono('corredor')}Gente · club</div>
    <div class="pz-titulo">Elige tu club</div>
    <p class="pz-sub">Con quién sales los domingos, y quién te arregla cuando algo duele.</p>
    ${currentClub.id!=='none'?`<div class="pz-tarjeta pz-estado">
      <div class="pz-linea"><span class="pz-fila-txt"><span class="pz-label">Club actual</span><div><b>${esc(currentClub.name)}</b>${companion?` <span class="pz-efectos">· tu compañero: ${esc(companion)}</span>`:''}</div></span></div>
      <div class="pz-linea" style="display:block">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px"><span class="pz-label">Reputación</span><span class="pz-num">${repInfo.text}</span></div>
        <div class="pz-barra"><div class="pz-relleno" style="width:${rep}%;background:var(--gente)"></div><div class="pz-umbral" style="left:75%"></div></div>
        <div class="pz-efectos" style="margin-top:4px">${rep>=75?'<span class="pz-mas">✓</span> La Copa de Clubes está en tu calendario: septiembre, sin inscripción':'A 75 se abre la Copa de Clubes: septiembre, sin inscripción'}</div>
      </div>
    </div>`:''}
    ${trimestreAhora()>0?`<p class="pz-efectos" style="margin-bottom:8px">${trimestreAhora()===5?'El año ya está pagado con el club que tenías: el cambio cuenta para la temporada que viene.':'La cuota va por trimestres: los que ya han pasado se quedan como estaban.'}</p>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Los que hay</div>
    ${CLUBS.filter(c=>c.id==='none'||(c.minYear||1)<=G.year).map(c=>{
      const isActive=currentClub.id===c.id;
      const bonuses=Object.entries(c.statBonus).map(([k,v])=>`${statTxt(k)} <span class="pz-mas">+${v}</span>`).join(' · ');
      const perks=[c.hasFisio?'Fisio incluido':'',c.hasEntrenador?'Entrenador incluido: los bloques rinden un 20 % más':''].filter(Boolean);
      return `<div class="pz-opcion${isActive?' sel':''}" ${isActive?'':`onclick="selectClub('${c.id}')"`}>
        <span style="float:right;text-align:right">${c.cost>0?`<span class="pz-num" style="font-size:16px">${fmtEur(c.cost)}/mes</span><div class="pz-efectos">${fmtEur(c.cost*12)}/año</div>`:'<span class="pz-efectos">Gratis</span>'}</span>
        <b>${c.name}</b>${isActive?' <span class="pz-chip" style="background:var(--soft);margin:0">Actual</span>':''}
        <div class="pz-efectos">${c.desc}</div>
        ${bonuses?`<div class="pz-efectos" style="margin-top:4px">${bonuses}</div>`:''}
        ${perks.length?`<div class="pz-efectos">${perks.join(' · ')}</div>`:''}
      </div>`;}).join('')}
    <button class="pz-btn sec" style="margin-top:4px" onclick="cerrarClub()">← Volver</button>
  </div>`;
}
// RC-49 (v114): «Unirse a un club» cambiaba la pantalla de debajo sin moverte de la pestaña, y su
// «Volver» iba siempre al arranque de temporada: en carrera, la perdías. Se vuelve a donde estabas.
window.abrirClub=()=>{
  if(G.gameMode==='expres')return;   // RC-105 (v119): en Exprés no hay club, y daba fisio gratis
  if(RACE_SCREENS.includes(G.screen)){showToast('En carrera no se cambia de club');return;}
  if(G.screen!=='clubSetup'){G._clubPrev=G.screen;G._clubPrevTab=G.activeTab;}
  G.screen='clubSetup';G.activeTab='game';render();
};
window.cerrarClub=()=>{
  G.screen=G._clubPrev||'seasonStart';G.activeTab=G._clubPrevTab||'game';
  G._clubPrev=null;G._clubPrevTab=null;render();
};

window.selectClub=id=>{
  const club=CLUBS.find(c=>c.id===id);
  if(!club)return;
  if((club.minYear||1)>G.year){showToast('Disponible a partir del año '+club.minYear);return;}
  const prev=G.club||CLUBS[0];
  if(prev.id!=='none'&&prev.id!==id&&id!=='none'){
    G.clubReputation=Math.max(0,(G.clubReputation||0)-20);
  } else if(id==='none'){
    G.clubReputation=0;
  }
  if(prev.id!==id)congelaTrimestres('club',prev.cost||0,club.cost||0);   // RC-99 (v119): ni un año gratis ni doce meses por uno
  G.club=club;
  G.clubCompanion=assignClubCompanion(club);
  const msg=id==='none'?'Corres sin club':
    G.clubCompanion?`Te unes a ${club.name}. Tu compañero: ${G.clubCompanion}`:`Te unes a ${club.name}`;
  showToast(msg);
  render();
};
// ── CALENDAR TAB ───────────────────────
// NOTA-04 (v96): «📩 Invitación» solo salía en la pestaña del calendario, y no distinguía
// la del organizador (evento entre carreras) de la que abre la reputación (umbral de
// seguidores). Mismo distintivo en la pestaña, la selección de inicio y la de mitad de temporada.
function inviteBadge(r){
  const ev=(G.selectedRaces||[]).some(s=>s.id===r.id&&s._invite);
  const rep=(G.repInvitations||[]).find(i=>i.id===r.id);
  if(!ev&&!rep)return '';
  return `<span class="pz-chip mas" style="margin:0">${ev?'Invitación del organizador':rep.inviteType==='liga'?'Premio de liga':'Invitación por reputación'}</span>`;
}
// Paso 6 de la dirección visual (2026-10-30): pestaña Calendario, tipo Lista (solo lectura):
// trimestres en tarjeta, carreras en filas con casilla y nivel en grises. Sin hex.
function renderCalendarTab(){
  const el=$main();
  const selIds=G.selectedRaces.map(r=>r.id);
  const specRaces=getSpecRaces();
  const qLabel=TRIMESTRES;
  const canAccess=canAccessRace;   // DS08 (v95)
  function circuitBadge(raceId){
    for(const cid of G.joinedCircuits){
      const c=CIRCUITS_DB.find(x=>x.id===cid);
      if(c&&c.raceIds.includes(raceId))return `<span class="pz-chip" style="background:var(--soft);margin:0">Liga · ~${circuitPoints(3,15)} pts</span>`;
    }
    return '';
  }
  function calRaceRow(r){
    const isSel=selIds.includes(r.id);
    const isLocked=!canAccess(r);
    const isInvited=!!(G.repInvitations||[]).find(i=>i.id===r.id);
    return `<div class="pz-fila${isLocked?' pz-bloqueado':''}" style="align-items:flex-start;border:none;border-top:1px solid var(--line)">
      <input type="checkbox" class="pz-casilla" style="pointer-events:none;margin-top:2px" ${isSel?'checked':''} disabled tabindex="-1" aria-hidden="true">
      <span class="pz-fila-txt"><span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><b>${esc(r.name)}</b>${nivelTag(r.tier)}${circuitBadge(r.id)}${r.spec?`<span class="pz-chip" style="margin:0;border:1px solid var(--acc)">★ ${r.spec}</span>`:''}${inviteBadge(r)}</span>
        <div class="pz-efectos">${dondeEs(r)}${r.monthName} · ${r.type} · ${raceDesnivel(r)}${isInvited?' · te han invitado':''}</div>
        ${isLocked?motivoHTML('Pide estar entre los '+r.reqRanking+' primeros del ranking'):''}</span>
    </div>${botonRecorrido(r)}`;
  }
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('calendario')}Carrera · temporada ${G.year}</div>
    <div class="pz-titulo">Calendario ${G.year}</div>
    <p class="pz-sub">Tu temporada de un vistazo.</p>
    ${ESCENA.espana(G.openQuarters?.tab||[])}
    ${G.joinedCircuits.length>0?`<div class="pz-diag" style="margin-bottom:12px">Las carreras con «Liga» suman puntos</div>`:''}
    ${QUARTERS.map(q=>{
      const spec=specRaces.filter(r=>r.quarter===q.n);
      const common=carrerasDelAnio().filter(r=>r.quarter===q.n&&!spec.includes(r));
      const allQ=[...common,...spec];
      const qSel=allQ.filter(r=>selIds.includes(r.id)).length;
      const hasLeague=allQ.some(r=>G.joinedCircuits.some(cid=>CIRCUITS_DB.find(c=>c.id===cid)?.raceIds.includes(r.id)));
      const isOpen=(G.openQuarters?.tab||[]).includes(q.n);
      return `<div class="pz-tarjeta" style="padding:0;overflow:hidden">
        <div class="pz-fila navega" style="padding:12px 14px;border:none;${qSel>0?'box-shadow:inset 3px 0 0 var(--acc)':''}" onclick="toggleQTab(${q.n})">
          <span class="pz-fila-txt"><b>${qLabel[q.n]}</b> <span class="pz-efectos">· ${q.months}</span></span>
          ${hasLeague?icono('trofeo'):''}${qSel>0?`<span class="pz-fila-dato">${qSel} ✓</span>`:''}
        </div>
        ${isOpen?`<div style="padding:0 14px 8px" onclick="event.stopPropagation()">
          ${common.map(r=>calRaceRow(r)).join('')}
          ${spec.length>0?`<div class="pz-label" style="padding:10px 0 2px">★ Específicas de tu especialidad</div>${spec.map(r=>calRaceRow(r)).join('')}`:''}
        </div>`:''}
      </div>`;}).join('')}
    ${trainingPlanComplete()?`<div class="pz-tarjeta"><div class="pz-label">Plan de entrenamiento</div>${QUARTERS.map(q=>`<div class="pz-efectos"><span class="pz-num">${q.label}</span> ${trainingBlockOf(q.n).name}${G.trainingApplied?.[q.n]?' ✓':''}</div>`).join('')}</div>`
      :`<div class="pz-efectos" style="text-align:center;padding:12px 0">El entreno está por elegir</div>`}
  </div>`;
}

window.toggleQTab=q=>{
  if(!G.openQuarters)G.openQuarters={cal:[],mid:[],tab:[]};
  const arr=G.openQuarters.tab;
  const idx=arr.indexOf(q);
  if(idx>=0)arr.splice(idx,1);else arr.push(q);
  render();
};

// ── FINANCES TAB ───────────────────────
function renderFinancesTab(){
  const el=$main();
  const wo=WORK_OPTIONS.find(o=>o.pct===currentWorkPct())||WORK_OPTIONS[0]; // T22 (v89)
  const workM=monthlyWorkIncome();
  const sponsorM=monthlySponsorIncome();
  const brandM=monthlyBrandIncome();
  const clubM=monthlyClubCost();
  const staffM=monthlyStaffCost();   // H19 (v95): va dentro de monthlyNet()
  const netM=monthlyNet();
  const A=cuentaAnual(),cc=cuentasDelCierre(A.cierre);   // v119: la misma cuenta que el balance
  const netAfterRaces=A.cierre,savingsEnd=cc.dinero;
  const savingsPct=Math.min(100,Math.round(savingsEnd/(G.money+Math.abs(netAfterRaces)+1)*100));

  // Paso 6 de la dirección visual (2026-10-30): tipo Resumen, referencia «Finanzas» (§ 7):
  // ahorros y proyección arriba, con su diagnóstico; las cuentas en filas. Sin hex.
  const F=(txt,v)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${v>=0?'pz-mas':'pz-menos'}">${fmtEur(v,true)}</span></div>`;
  const T=(txt,v)=>`<div class="pz-fila" style="font-weight:600"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${v>=0?'pz-mas':'pz-menos'}" style="font-size:18px">${fmtEur(v,true)}</span></div>`;
  const fin=savingsEnd;
  const brandEligible=canLaunchBrand()&&G.gameMode!=='expres';
  const canHireEmployee=G.ownBrand&&!G.ownBrand.hasEmployee&&(G.year>=G.ownBrand.launched+2);
  let brandSection='';
  if(G.ownBrand){
    const yearsActive=G.year-G.ownBrand.launched;
    brandSection=`<div class="pz-label" style="margin:14px 0 6px">Tu marca de ropa</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${G.ownBrand.hasEmployee?F('Ingresos brutos de la marca',MARCA.bruto)+F('Coste del empleado',-MARCA.empleado)+T('Neto de la marca',MARCA.bruto-MARCA.empleado)
        :F('Ingresos de la marca',MARCA.solo)}
      <div class="pz-fila"><span class="pz-diag ${G.ownBrand.hasEmployee?'mas':'ojo'}">${G.ownBrand.hasEmployee?'Lo lleva otra persona: no te quita horas':'Te quita 6 h de entreno a la semana'}</span></div>
      ${!G.ownBrand.hasEmployee?(canHireEmployee?`<div style="padding:8px 0"><button class="pz-btn sec" onclick="doHireEmployee()">Contratar a alguien por ${fmtEur(MARCA.empleado)}/mes y recuperar esas horas</button></div>`:`<div class="pz-fila">${motivoHTML('Podrás contratar a alguien desde el año '+(G.ownBrand.launched+2))}</div>`):''}
      <div class="pz-efectos" style="padding:6px 0 10px">Marca lanzada el año ${G.ownBrand.launched} · ${yearsActive} temporada${yearsActive!==1?'s':''} activa${yearsActive!==1?'s':''}</div>
    </div>`;
  } else if(brandEligible){
    brandSection=`<div class="pz-opcion${G.money>=MARCA.coste?'':' pz-bloqueado'}" style="margin-top:14px" ${G.money>=MARCA.coste?'onclick="doLaunchBrand()"':''}>
      <b>Lanzar tu propia marca</b>
      <div class="pz-efectos">Pones <span class="pz-num">${fmtEur(MARCA.coste)}</span> y da <span class="pz-mas">+${fmtEur(MARCA.solo)}/mes</span> desde el trimestre siguiente. Te quita 6 h de entreno a la semana.</div>
      <div class="pz-efectos">A los 2 años puedes contratar un empleado (${fmtEur(MARCA.empleado)}/mes: te quedan ${fmtEur(MARCA.bruto-MARCA.empleado)}) y recuperar esas horas.</div>
      ${G.money>=MARCA.coste?'':motivoHTML('Te faltan €'+(MARCA.coste-G.money))}
    </div>`;
  }
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · temporada ${G.year}</div>
    <div class="pz-titulo">Finanzas</div>
    <p class="pz-sub">${esc(G.runner.name||'Corredor')}</p>
    <div class="pz-tarjeta">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div><div class="pz-label">Ahorros</div><div class="pz-num" style="font-size:30px">${fmtEur(G.money)}</div></div>
        <div><div class="pz-label">Al cerrar la temporada</div><div class="pz-num ${fin>=G.money?'pz-mas':'pz-menos'}" style="font-size:30px">${fmtEur(fin)}</div>${cc.deuda>0?`<div class="pz-efectos">y <span class="pz-menos">${fmtEur(-cc.deuda)}</span> de deuda</div>`:''}</div>
      </div>
      <div class="pz-barra" style="margin:10px 0 8px"><div class="pz-relleno${netAfterRaces<0?' menos':''}" style="width:${Math.min(100,savingsPct)}%;${netAfterRaces>=0?'background:var(--dinero)':''}"></div></div>
      ${netAfterRaces<0?`<div class="pz-diag menos">Tal como está, este año pierdes <span class="pz-num">${fmtEur(Math.abs(netAfterRaces))}</span>. Se arregla trabajando más o gastando menos.</div>`
        :netM>=0?`<div class="pz-diag mas">Este año sobra. Si quieres entrenar más, puedes trabajar menos.</div>`
        :`<div class="pz-diag ojo">El mes sale en negativo; el año, no.</div>`}
    </div>
    ${debtPanel()}
    <div class="pz-label" style="margin:14px 0 6px">Cada mes, en el ${TRIMESTRES[G.currentQuarter||1]}</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${workM>0?F(`Trabajo (${wo.label})`,workM):''}
      ${sponsorM>0?F('Patrocinadores',sponsorM):''}
      ${brandM>0?F('Tu marca',brandM):''}
      ${F('Gastos fijos de vida',-FIXED_COSTS.total)}
      ${clubM>0?F(`Club (${esc(G.club?.name||'')})`,-clubM):''}
      ${staffM>0?F('Fisio, entrenador y suplementos',-staffM):''}
      ${T('Te queda al mes',netM)}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">El año, tal como está</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${A.trabajo>0?F('Trabajo',A.trabajo):''}
      ${A.patrocinio>0?F('Patrocinadores',A.patrocinio):''}
      ${A.marca>0?F('Tu marca (neto)',A.marca):''}
      ${F('Gastos fijos (12 meses)',A.fijos)}
      ${A.club<0?F('Club',A.club):''}
      ${A.jornada<0?F('Cambios bruscos de jornada',A.jornada):''}
      ${A.multas<0?F('Objetivos de patrocinador sin cumplir',A.multas):''}
      ${A.inscripciones<0?F('Inscripciones',A.inscripciones):''}
      ${A.staff<0?F('Fisio, entrenador y suplementos (el año que viene)',A.staff):''}
      ${T('Queda por cobrar y pagar',netAfterRaces)}
      ${A.premios>0?`<div class="pz-efectos" style="padding:4px 0 10px">Los premios (<span class="pz-mas">+${fmtEur(A.premios)}</span>) ya están en tus ahorros.</div>`:''}
    </div>
    ${brandSection}
  </div>`;
}

// ── RUNNER TAB ─────────────────────────
function renderRunnerTab(){
  const el=$main();
  const load=getBodyLoad();const lt=getLoadThresholdsByMode();
  const r=G.runner;
  const activeSponsorList=Object.entries(G.sponsors).filter(([,v])=>v);
  const _fin=finishedResults(G.careerHistory);   // v96: careerHistory trae también los DNF
  const totalRaces=_fin.length;
  const wins=_fin.filter(h=>h.pos===1).length;
  const podiums=_fin.filter(h=>h.pos<=3).length;
  el.innerHTML=`
    <div class="runner-header">
      <div class="runner-avatar">${icono('corredor')}</div>
      <div>
        <h2 style="margin-bottom:4px">${esc(r.name||'Corredor')}</h2>
        <div style="font-size:13px;color:var(--ink3);margin-bottom:6px">${specDe(r.specialty)} · Año ${G.year}${r.age?' · '+r.age+' años':''}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="rank-badge rank-global">Ranking ${G.ranking<900?G.ranking+'.º':'—'}</span>
          <span class="rank-badge rank-spec">${specDe(r.specialty)} ${G.specRanking<900?G.specRanking+'.º':'—'}</span>
          <button class="btn-logros" onclick="abrirLogros()" title="Ver logros" aria-label="Ver logros">${icono('medalla')}</button>
        </div>
      </div>
    </div>
    ${(()=>{const ad=agingDeg();if(ad<=0)return '';const pct=Math.round(ad*100);if(pct>=32)return `<div class="danger">Cada carrera cuesta más, y lo que comes por el camino te devuelve menos. Los de veinte ya no te conocen.</div>`;if(pct>=16)return `<div class="warn">Con ${r.age} años te cansas antes y te recuperas después. Los rivales se alejan un poco más.</div>`;return `<div class="hint">A los ${r.age} años empiezas a notar el lunes la carrera del domingo.</div>`;})()}

    <div class="card" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:12px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.5px">Carga</span>
        <span style="font-size:14px;font-weight:700;color:${load>=lt.warningLevel2?'var(--neg)':load>=lt.warningLevel1?'var(--avi)':'var(--pos)'}">${load} %</span>
      </div>
      <div class="load-bar-track"><div class="bar-fill" style="width:${load}%;background:${load>=lt.warningLevel2?'var(--neg)':load>=lt.warningLevel1?'var(--avi-bar)':'var(--cuerpo)'}"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink3);margin-top:4px">
        <span>0 %</span><span style="color:var(--avi)">riesgo desde el ${lt.warningLevel2} %</span><span style="color:var(--neg)">el doble desde el ${lt.criticalLevel} %</span>
      </div>
      ${(()=>{const w=getLoadWarningMsg(load);return w.msg?`<div style="font-size:12px;color:${w.color};margin-top:6px">${w.msg}</div>`:`<div style="font-size:12px;color:var(--pos);margin-top:6px">✓ Poca carga</div>`;})()}
    </div>

    <div class="card">
      <div class="sec-title">Habilidades</div>
      ${G.lastRaceGains&&G.lastRaceGains.length>0?`
        <div style="background:var(--soft);border-radius:var(--border-radius-md);padding:9px 12px;margin-bottom:12px">
          <div style="font-size:12px;font-weight:600;color:var(--pos-i);margin-bottom:5px">Ganado en la última carrera</div>
          <div style="font-size:13px;color:var(--pos)">${G.lastRaceGains.map(({k,v})=>'+'+v+' '+statTxt(k)).join(' &nbsp;·&nbsp; ')}</div>
        </div>`:''}
      ${Object.entries(r.stats).map(([k,v])=>{
        const eff=getEffStat(k);
        const bonus=eff-v;
        const label=statTxt(k);
        return `<div class="bar-row">
          <span class="bar-label">${label}</span>
          <div class="bar-track" style="flex:1">
            <div class="bar-fill" style="width:${Math.min(100,eff)}%;background:${eff>=70?'var(--pos)':eff>=50?'var(--cuerpo)':eff>=35?'var(--avi-bar)':'var(--neg)'}"></div>
          </div>
          <span class="bar-pct">${Math.round(v)}${bonus>0?'<span style="font-size:12px;color:var(--pos)"> +'+Math.round(bonus)+'</span>':''}</span>
        </div>`;}).join('')}
      <div style="font-size:12px;color:var(--ink3);margin-top:8px">En verde, lo que suman tus patrocinadores y tu club.<br><b>Velocidad</b>, <b>Subida</b> y <b>Bajada</b>: tu ritmo en cada terreno. <b>Resistencia</b>: gastas menos piernas. <b>Nutrición</b>: la comida sólida te devuelve más piernas. <b>Mental</b>: aguantas más antes de frenar cuando vas sin reservas.</div>
    </div>

    <div class="card">
      <div class="sec-title">Lo que llevas</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center">
        <div><div style="font-size:22px;font-weight:700">${totalRaces}</div><div style="font-size:12px;color:var(--ink3)">Carreras</div></div>
        <div><div style="font-size:22px;font-weight:700;color:var(--avi)">${wins}</div><div style="font-size:12px;color:var(--ink3)">Victorias</div></div>
        <div><div style="font-size:22px;font-weight:700;color:var(--pos)">${podiums}</div><div style="font-size:12px;color:var(--ink3)">Podios</div></div>
      </div>
    </div>

    ${G.yearObjective?`<div class="card">
      <div class="sec-title">Objetivo de temporada</div>
      ${(()=>{
        const obj=checkYearObjectiveMet();
        if(!obj)return '';
        const pct=obj.met?100:Math.max(0,Math.min(100,Math.round((obj.alReves?obj.target/obj.actual:obj.actual/obj.target)*100)));   // RC-133 (v119)
        const color=obj.met?'var(--pos)':'var(--avi-bar)';
        return `<div style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span style="font-size:13px;font-weight:600">${obj.label}</span>
            <span style="font-size:12px;color:var(--ink3)">${obj.alReves?(obj.actual<900?'vas '+obj.actual+'.º':'sin ranking'):obj.target>=100?fmtEur(obj.actual)+' de '+fmtEur(obj.target)+' a este paso':obj.actual+'/'+obj.target}</span>
          </div>
          <div style="height:6px;background:var(--trk);border-radius:3px;overflow:hidden">
            <div style="height:100%;width:${pct}%;background:${color};border-radius:3px;transition:width .3s"></div>
          </div>
          ${obj.met?`<div style="font-size:12px;color:var(--pos);font-weight:600;margin-top:6px">✓ Cumplido · +${fmtEur(obj.reward)}</div>`:`<div style="font-size:12px;color:var(--avi);margin-top:6px">En ello</div>`}
        </div>`;
      })()}
    </div>`:''}

    ${injurySequelText()?`<div class="note" style="margin-bottom:12px"><strong>Lo que te dejó la lesión</strong>: ${injurySequelText()}. Se recupera con cada carrera (si llegas a la siguiente con menos del ${lt.warningLevel2} % de carga), en pretemporada y con las sesiones de recuperación; el fisio lo acelera.</div>`:''}
    ${getRankingHistory().length>0?`<div class="card">
      <div class="sec-title">Tu ranking, carrera a carrera</div>
      ${renderRankingChart()}
      <div style="font-size:12px;color:var(--ink3);margin-top:8px">Subes quedando entre los diez primeros, y bajas desde el 11.º. Cuanto más arriba, más cuesta: entre los 50 hay que quedar entre los cinco, y entre los 10, en el podio. Con carreras locales no pasas del ${RANKING.suelo.local}.º; con regionales, del ${RANKING.suelo.regional}.º; con nacionales, del ${RANKING.suelo.nacional}.º.</div>
    </div>`:''}

    <div class="card">
      <div class="sec-title">Tus ahorros</div>
      ${renderSavingsChart()}
    </div>

    ${(()=>{
      const RARITY={easy:{c:'var(--ink2)',bg:'var(--soft)',l:'Fácil'},medium:{c:'var(--ink)',bg:'var(--tier-regional)',l:'Medio'},hard:{c:'var(--card)',bg:'var(--tier-nacional)',l:'Difícil'},legendary:{c:'var(--card)',bg:'var(--tier-elite)',l:'Legendario'}};   // la escala de grises de los tiers
      const rb=a=>{const r=RARITY[a.rarity]||{c:'var(--ink3)',bg:'var(--soft)',l:''};return`<span style="font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;background:${r.bg};color:${r.c}">${r.l}</span>`;};
      const meta=G.achievementMeta||{};
      const unlocked=G.unlockedAchievements||[];
      const modos=modosDeLogro(),normalAchs=ACHIEVEMENTS.filter(a=>modos.includes(a.mode||''));
      const unlockedNormal=unlocked.map(id=>normalAchs.find(a=>a.id===id)).filter(Boolean);   // en el orden en que llegaron
      const pendingNormal=normalAchs.filter(a=>!unlocked.includes(a.id));
      const recent=unlockedNormal.slice(-3).reverse();
      return`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:${recent.length>0?'10px':'0'}">
        <div class="sec-title" style="margin-bottom:0">Logros (${unlockedNormal.length}/${normalAchs.length})</div>
        <button class="secondary" style="font-size:11px;padding:3px 10px" onclick="abrirLogros()">Ver todos →</button>
      </div>
      ${recent.map(ach=>`<div style="padding:7px 0;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:8px">
        <span style="font-size:17px">${icono('trofeo')}</span>
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:1px"><span style="font-size:13px;font-weight:600">${esc(ach.label)}</span>${rb(ach)}${meta[ach.id]?`<span style="font-size:11px;color:var(--ink3)">${MODE_LABELS[meta[ach.id].difficulty]?modeLabelOf(meta[ach.id].difficulty):''}</span>`:''}</div>
          <div style="font-size:12px;color:var(--ink3)">${esc(ach.desc)}</div>
        </div>
      </div>`).join('')}
      ${pendingNormal.length>0?`<div style="padding:7px 0;opacity:0.5;display:flex;align-items:center;gap:8px">
        <span style="font-size:17px;opacity:0.5">${icono('candado')}</span>
        <div style="font-size:12px;color:var(--ink3)">Siguiente: <strong>${esc(pendingNormal[0].label)}</strong>. ${esc(pendingNormal[0].desc)}</div>
      </div>`:''}
    </div>`;
    })()}

    ${activeSponsorList.length>0?`<div class="card">
      <div style="font-size:12px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Tus patrocinadores</div>
      ${activeSponsorList.map(([cat,sp])=>{
        const met=checkSponsorObjective(sp);
        const penalty=Math.round(sp.salary*(sp.penaltyPct||0.15));
        const tierLabel=TIER_LABEL_SPONSOR;
        return `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px">
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
                <span style="font-weight:600;font-size:14px">${sp.name}</span>
                ${nivelTag(sp.tier,tierLabel[sp.tier]||'')}
              </div>
              <div style="font-size:12px;color:var(--ink3)">${sp.bonus} · ${statsSponsorHTML(sp)}</div>
            </div>
            <div class="right-col">
              <div style="font-size:13px;font-weight:600;color:var(--pos)">+${fmtEur(sponsorPaga(sp))}/año</div>
              <div style="font-size:12px;color:var(--ink3)">${alMes(sp)}</div>
              <div style="font-size:12px;color:var(--ink3)">${sp.duration===1?'acaba este año':'quedan '+sp.duration+' temporadas'}</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:6px;background:${met?'var(--soft)':'var(--avi-t)'}">
            <div style="flex:1">
              <div style="font-size:12px;font-weight:600;color:${met?'var(--pos-i)':'var(--avi)'}">${met?'✓ Objetivo cumplido':'Objetivo pendiente'}</div>
              <div style="font-size:12px;color:${met?'var(--pos)':'var(--ink3)'};margin-top:1px">${sp.objective}</div>
            </div>
            ${!met?`<div style="font-size:12px;color:var(--neg);font-weight:600;flex-shrink:0;margin-left:8px;margin-right:8px">−${fmtEur(penalty)} si falla</div>`:''}
            <button class="secondary" style="font-size:11px;padding:3px 8px;flex-shrink:0;color:var(--neg);border-color:var(--neg);background:var(--card)" onclick="breakSponsorContract('${cat}')">Romper</button>
          </div>
        </div>`;}).join('')}
    </div>`:''}

    ${G.sponsorPenalties&&G.sponsorPenalties.length>0?`<div class="card" style="border-color:var(--line2)">
      <div style="font-size:12px;font-weight:700;color:var(--neg);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Penalizaciones pendientes</div>
      ${G.sponsorPenalties.map(p=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)">
        <div style="font-size:13px;color:var(--color-text-primary)">${p.name}</div>
        <div style="display:flex;align-items:center;gap:6px">
          <span style="font-size:13px;font-weight:600;color:var(--neg)">−${fmtEur(p.amount)}</span>
          <button class="secondary" style="font-size:12px;padding:3px 10px" ${puedePagar(p.amount)?'':'disabled title="No te llega"'} onclick="payPenalty('${p.id}')">Pagar</button>
          <button class="secondary" style="font-size:12px;padding:3px 10px;border-color:var(--avi-bar);color:var(--avi)" onclick="negotiatePenalty('${p.id}')">Negociar</button>
        </div>
      </div>`).join('')}
      <div style="font-size:12px;color:var(--ink3);margin-top:8px">Si negocias y aceptan (${Math.round(penaltyNegotiationChance()*100)} de cada 100 veces, con tus seguidores y tu ranking), se queda en el 40 %. Si se niegan, la debes entera y pierdes seguidores. Lo que no tengas pasa a deuda. Lo que no resuelvas se cobra solo al cerrar la temporada que viene.</div>
    </div>`:''}

    ${G.club&&G.club.id!=='none'?(()=>{
      const rep=G.clubReputation||0;
      const repInfo=clubRepLabel();
      const companion=G.clubCompanion;
      const bonuses=Object.entries(G.club.statBonus).map(([k,v])=>`+${v} ${statTxt(k)}`).join(', ');
      const enCarrera=RACE_SCREENS.includes(G.screen);
      return `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px">
          <div style="font-size:12px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.5px">Tu club</div>
          ${enCarrera?'':'<button class="enlace-toque" onclick="abrirClub()">Cambiar →</button>'}
        </div>
        <div class="card-title">${G.club.name}</div>
        <div class="card-sub">${G.club.desc}</div>
        ${bonuses?`<div style="font-size:12px;color:var(--pos);margin-top:4px">${bonuses}</div>`:''}
        ${companion?`<div style="font-size:12px;color:var(--ink3);margin-top:4px">Compañero: <strong>${companion}</strong></div>`:''}
        <div style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <span style="font-size:12px;color:var(--ink3)">Reputación en el club</span>
            <span style="font-size:13px;font-weight:700;color:${repInfo.color}">${repInfo.text}</span>
          </div>
          <div class="load-bar-track"><div class="bar-fill" style="width:${rep}%;background:${rep>=60?'var(--carrera)':rep>=30?'var(--carrera)':'var(--ink3)'}"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink3);margin-top:3px">
            <span>0</span><span style="color:var(--pos)">75: Copa de Clubes</span><span>100</span>
          </div>
        </div>
      </div>`;
    })():G.gameMode==='expres'?'':`<div class="card" style="text-align:center;padding:16px">
      <div style="font-size:13px;color:var(--ink3);margin-bottom:8px">Corres sin club</div>
      ${RACE_SCREENS.includes(G.screen)?'':'<button class="enlace-toque" onclick="abrirClub()">Unirse a un club →</button>'}
    </div>`}

    ${G.careerHistory.length>0?`<div class="card">
      <div style="font-size:12px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Historial de carreras</div>
      ${G.careerHistory.slice().reverse().slice(0,10).map(h=>`<div class="history-row">
        <div>
          <div style="font-weight:500">${h.name}</div>
          <div style="font-size:12px;color:var(--ink3);margin-top:1px">Año ${h.year} · ${h.dnf?dnfLabel(h):fmt(h.time)}</div>
          ${h.catPos&&h.catTotal>1?`<div style="margin-top:3px"><span style="font-size:11px;background:var(--soft);color:var(--ink);border-radius:4px;padding:1px 6px;font-weight:600">${h.catName} ${h.catPos}.º</span></div>`:''}
        </div>
        <div style="text-align:right">
          ${h.dnf?`<div style="font-size:14px;font-weight:700;color:var(--neg)">—</div>`:`<div style="font-size:14px;font-weight:700;color:${h.pos===1?'var(--avi)':h.pos<=3?'var(--pos)':'var(--ink3)'}">${h.pos}.º</div>`}
          ${h.prize>0?`<div style="font-size:12px;color:var(--pos)">+${fmtEur(h.prize)}</div>`:''}
        </div>
      </div>`).join('')}
    </div>`:`<div style="text-align:center;font-size:13px;color:var(--ink3);padding:20px 0">Aún no has terminado ninguna carrera.</div>`}
    ${(G.seasonDiary||[]).length>0?`<div class="card" style="margin-top:4px">
      <div style="font-size:12px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Diario del corredor</div>
      ${G.seasonDiary.slice().reverse().slice(0,5).map(e=>`<div style="padding:9px 0;border-bottom:1px solid var(--line)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
          <span style="font-size:12px;font-weight:600;color:var(--ink3)">Año ${e.year} · ${e.age} años</span>
          <span style="font-size:12px;color:var(--avi);font-weight:600">${e.highlight}</span>
        </div>
        <div style="font-size:13px;color:var(--ink2);line-height:1.6">${esc(e.text||'')}</div>
      </div>`).join('')}
    </div>`:''}`;
}

// ══════════════════════════════════════════════════════════════════
//  EXPRESS MODE SCREENS
// ══════════════════════════════════════════════════════════════════

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
// RC-133 (v119): se elige cada temporada, y no se ofrece lo que ya tienes
function objetivosHTML(titulo){
  const cur=SEASON_OBJECTIVES.find(o=>o.id===G.yearObjective);
  if(temporadaEmpezada())return cur?`<div class="pz-diag" style="margin-bottom:12px">Objetivo: <b>${cur.label}</b></div>`:'';
  return `<div class="pz-label" style="margin:14px 0 6px">${titulo}</div>
    ${SEASON_OBJECTIVES.map(o=>{const ya=objetivoYaHecho(o);
      return `<button class="pz-opcion${cur===o?' sel':''}${ya?' pz-bloqueado':''}" ${ya?'disabled':`onclick="selectYearObjective('${o.id}')"`}><b>${o.label}</b><div class="pz-efectos">${o.desc} · premio <span class="pz-mas">+${fmtEur(o.reward)}</span></div>${ya?motivoHTML('Ya estás ahí'):''}</button>`;}).join('')}`;
}
function renderExpresSeasonStart(){
  const el=$main();
  const load=getBodyLoad();const lt=getLoadThresholdsByMode();
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">Carrera Exprés · temporada ${G.year}/3</div>
    <div style="display:flex;gap:4px;margin:0 0 12px">${[1,2,3].map(y=>`<div style="flex:1;height:5px;border-radius:3px;background:${G.year>y?'var(--acc)':G.year===y?'var(--acc-t)':'var(--trk)'}"></div>`).join('')}</div>
    <div class="pz-titulo">${esc(G.runner.name||'Corredor')}</div>
    <p class="pz-sub">${specDe(G.runner.specialty)} · ${G.runner.age||25} años · ${G.ranking<900?'ranking, '+G.ranking+'.º':'sin ranking'}</p>
    <div class="pz-tarjeta" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
      <div><div class="pz-label">Ahorros</div><div class="pz-num" style="font-size:20px">${fmtEur(G.money)}</div></div>
      <div><div class="pz-label">Carga</div><div class="pz-num ${load>=lt.warningLevel2?'pz-menos':load>=lt.warningLevel1?'pz-ojo':''}" style="font-size:20px">${load} %</div></div>
      <div><div class="pz-label">Carreras</div><div class="pz-num" style="font-size:20px">${G.raceResults?.length||0}</div></div>
    </div>
    <div class="pz-tarjeta"><div class="pz-label" style="margin-bottom:8px">Habilidades</div>${Object.entries(G.runner.stats).map(([k,v])=>srow(statTxt(k),v)).join('')}</div>
    ${fichaHTML('xp_preparar')}
    ${objetivosHTML('Objetivo de temporada')}
    <button class="pz-btn" onclick="G.screen='expresCalendar';render()">Elegir carreras →</button>
  </div>`;
}

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
function renderExpresCalendar(){
  const el=$main();
  const selIds=G.selectedRaces.map(r=>r.id);
  const canAccess=canAccessRace;   // DS08 (v95)
  const allRaces=[...RACES_DB,...getSpecRaces()];
  const MAX=5;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">Exprés · temporada ${G.year}/3</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="pz-titulo">Elige 5 carreras</div><span class="pz-num" style="font-size:20px">${selIds.length}/${MAX}</span></div>
    <p class="pz-sub">Sin coste de inscripción.</p>
    ${ESCENA.espana([])}
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${allRaces.map(r=>{
        const sel=selIds.includes(r.id);
        const locked=!canAccess(r);
        const full=!sel&&selIds.length>=MAX;
        const clic=!(locked||full);
        const zegamaBadge=r.zegamaSpecial&&!locked&&G.zegamaQual?'<div class="pz-diag mas" style="font-size:12.5px">✓ Plaza por tiempo</div>':r.zegamaSpecial&&!locked&&G.ranking<=20?'<div class="pz-diag mas" style="font-size:12.5px">✓ Invitación por ranking</div>':'';
        return `<div class="pz-fila${locked?' pz-bloqueado':''}" style="cursor:${clic?'pointer':'default'};align-items:flex-start;${full&&!sel?'color:var(--ink3)':''}" ${clic?`onclick="window.toggleExpresRace('${r.id}')"`:''}>
          <input type="checkbox" class="pz-casilla" style="pointer-events:none;margin-top:2px" ${sel?'checked':''} ${clic?'':'disabled'} tabindex="-1" aria-hidden="true">
          <span class="pz-fila-txt"><span style="display:flex;gap:5px;align-items:center;flex-wrap:wrap"><b>${esc(r.name)}</b>${nivelTag(r.tier)}</span>
            <div class="pz-efectos">${dondeEs(r)}${r.km} km · ${r.type} · ${r.monthName}</div>
            ${locked?motivoHTML(r.zegamaSpecial?'Para los 20 primeros del ranking, o con plaza por tiempo':'Ranking #'+r.reqRanking):zegamaBadge}</span>
        </div>${botonRecorrido(r)}`;}).join('')}
    </div>
    <button class="pz-btn" onclick="G.screen='expresSponsors';render()" ${selIds.length<MAX?'disabled':''}>Continuar →</button>
    <button class="pz-btn sec" onclick="G.screen='expresSeasonStart';render()">← Volver</button>
  </div>`;
}

window.toggleExpresRace=id=>{
  const all=[...RACES_DB,...getSpecRaces()];
  const race=all.find(r=>r.id===id);if(!race||temporadaEmpezada())return;
  const idx=G.selectedRaces.findIndex(r=>r.id===id);
  if(idx>=0){G.selectedRaces.splice(idx,1);}
  else if(G.selectedRaces.length<5){G.selectedRaces.push({...race,cost:0});G.selectedRaces.sort((a,b)=>a.month-b.month);}   // RC-47 (v119): en el orden del año
  render();
};

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
function renderExpresSponsors(){
  const el=$main();
  if(!G._expressSponsorPool){G._expressSponsorPool=getExpressSponsors();}
  const pool=G._expressSponsorPool;
  const curSponsors=Object.values(G.sponsors).filter(Boolean);
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · temporada ${G.year}/3</div>
    <div class="pz-titulo">Un patrocinador para este año</div>
    <p class="pz-sub">Uno, o ninguno.</p>
    ${sponsorsMultHTML()}
    ${curSponsors.length>0?`<div class="pz-diag" style="margin-bottom:10px">Ya tienes patrocinador. Puedes cambiarlo o seguir.</div>`:''}
    ${pool.map(sp=>{
      const isCur=Object.values(G.sponsors).some(x=>x?.id===sp.id);
      return `<button class="pz-opcion${isCur?' sel':''}" onclick="selectExpressSponsor('${sp.id}','${sp.cat}')">
        <span style="float:right;text-align:right"><span class="pz-num" style="font-size:17px">${fmtEur(sponsorPaga(sp))}</span><div class="pz-efectos">/año</div></span>
        <b>${sp.name}</b><div class="pz-efectos">${sp.bonus}</div>
        <div class="pz-efectos">${statsSponsorHTML(sp)}</div>
        <div class="pz-efectos">${sp.objective} · si fallas, <span class="pz-menos">−${fmtEur(Math.round(sp.salary*sp.penaltyPct))}</span></div>
      </button>`;}).join('')}
    <button class="pz-btn sec" onclick="G._expressSponsorPool=null;G.screen='expresPrep';render()">Sin patrocinador esta temporada</button>
  </div>`;
}

window.selectExpressSponsor=(spId,cat)=>{
  const sp=SPONSORS_DB.find(s=>s.id===spId);if(!sp)return;
  // Remove any existing sponsor in same cat
  firmaSponsor(cat,{...sp,duration:1});
  // RC-18 (v119): sus puntos los suma getEffStat() mientras dura el contrato. Aquí se sumaban otra vez, y para siempre.
  G._expressSponsorPool=null;
  G.screen='expresPrep';render();
};

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
function renderExpresPrep(){
  const el=$main();
  const nextRace=G.selectedRaces[G.currentRaceIdx];
  const load=getBodyLoad();
  const lt=getLoadThresholdsByMode();
  const hint=bodyLoadHint();
  const racesLeft=G.selectedRaces.length-G.currentRaceIdx;
  const dc={warn:'ojo',danger:'menos',hint:'',note:'mas'};
  const op=(id,t,d,ef)=>`<button class="pz-opcion" style="display:flex;gap:12px;align-items:flex-start" onclick="doExpresPrep('${id}')"><span><b>${t}</b><div class="pz-efectos">${d}</div><div class="pz-efectos" style="margin-top:4px">${ef}</div></span></button>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-cuerpo">${icono('corredor')}Cuerpo · ${racesLeft} carrera${racesLeft!==1?'s':''} restante${racesLeft!==1?'s':''}</div>
    <div class="pz-titulo">Preparación</div>
    <p class="pz-sub">${nextRace?'Próxima: <b>'+esc(nextRace.name)+'</b> · '+nextRace.km+' km':'Última carrera de la temporada'}</p>
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea" style="display:block">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px"><span class="pz-label">Carga</span><span class="pz-num ${load>=lt.warningLevel2?'pz-menos':load>=lt.warningLevel1?'pz-ojo':''}" style="font-size:18px">${load} %</span></div>
        <div class="pz-barra"><div class="pz-relleno${load>=lt.warningLevel2?' menos':load>=lt.warningLevel1?' ojo':''}" style="width:${Math.min(100,load)}%"></div><div class="pz-umbral" style="left:${lt.warningLevel2}%"></div></div>
      </div>
      ${hint?`<div class="pz-linea"><span class="pz-diag ${dc[hint.type]||''}">${hint.msg}</span></div>`:''}
      ${animoHTML()}
      ${proximaTxt(G.proxima)?`<div class="pz-linea"><span class="pz-diag"><b>De estas semanas:</b> ${proximaTxt(G.proxima)}</span></div>`:''}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">¿Cómo preparas la carrera?</div>
    ${op('train','Entrenar fuerte','Dos semanas de lo tuyo, sin mirar el reloj de casa.',`${statTxt(statPrincipal())} <span class="pz-mas">+${entrenoExpres()}</span>${entrenoExpres()<6?' (la mitad: vienes con molestias)':''} · carga <span class="pz-menos">+12</span>`)}
    ${op('rest','Descansar','Rodar suave y dormir. El día de la carrera tienes prisa por salir.',`Mental <span class="pz-mas">+${EXPRES_PREP.rest.mental}</span> · carga <span class="pz-mas">−14</span> · en esta carrera, energía <span class="pz-mas">+${TAPER_BONUS.energy}</span> y piernas <span class="pz-mas">+${TAPER_BONUS.legs}</span>`)}
    ${op('focus','Aprenderte el recorrido','Cada subida y cada bajada, de memoria.',`Mental <span class="pz-mas">+${EXPRES_PREP.focus.mental}</span> · carga <span class="pz-mas">−4</span> · en esta carrera, Subida y Bajada <span class="pz-mas">+${EXPRES_PREP.focus.carrera.subida}</span>`)}
  </div>`;
}

// RC-88 (v120): Exprés no tiene bloques, así que las secuelas de la zona roja no hacían nada. La sobrecarga dura
// hasta fin de temporada; las semanas de descanso y haber llegado a cero, hasta la próxima preparación.
function statPrincipal(){return {fondista:'resistencia',montanero:'subida',tecnico:'bajada',todoterreno:'resistencia'}[G.runner.specialty]||'resistencia';}
function entrenoExpres(){return G.seasonLegsPenalty>0||G.postRaceRestWeeks>0||G.zeroedOutThisRace?3:6;}
window.doExpresPrep=choice=>{
  const stat=G.runner.stats;
  if(choice==='train'){
    G._seasonTrainingDone=true;   // logro «¿Entrenar para qué?»
    // Boost main specialty stat
    const mainStat=statPrincipal();
    const gana=entrenoExpres();
    stat[mainStat]=Math.min(100,(stat[mainStat]||50)+gana);
    G.bodyLoad=Math.min(100,(G.bodyLoad||0)+EXPRES_PREP.train.carga);
    showToast('Entrenas. +'+gana+' '+statTxt(mainStat)+' · carga +12');
  } else if(choice==='rest'){
    stat.mental=Math.min(100,(stat.mental||50)+EXPRES_PREP.rest.mental);
    G.bodyLoad=Math.max(0,(G.bodyLoad||0)+EXPRES_PREP.rest.carga);G.taperBonus=true;
    showToast('Descansas. +'+EXPRES_PREP.rest.mental+' Mental · carga −14');
  } else {
    stat.mental=Math.min(100,(stat.mental||50)+EXPRES_PREP.focus.mental);
    G.bodyLoad=Math.max(0,(G.bodyLoad||0)+EXPRES_PREP.focus.carga);G.rutaVista=true;
    showToast('Te lo sabes. +'+EXPRES_PREP.focus.mental+' Mental · carga −4');
  }
  G.postRaceRestWeeks=0;G.zeroedOutThisRace=false;
  G.seasonPhase=1;
  // Go to simplified pre-race prep
  resetRaceFlags();resetRaceDayState();
  G.screen='expresPreRacePrep';render();
};

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
function renderExpresPreRacePrep(){
  const el=$main();
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race){G.screen='preRace';render();return;}
  const altPenalty=getAltitudePenalty(race);
  const sel=cenaPosible();
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">Exprés · carrera ${G.currentRaceIdx+1}/${G.selectedRaces.length}</div>
    <div class="pz-titulo">${esc(race.name)}</div>
    <p class="pz-sub">${dondeEs(race)}${race.km} km · ${race.type} · ${race.monthName}</p>
    ${altPenalty>0||G.injuryType?`<div class="pz-tarjeta pz-estado">
      ${altPenalty>0?`<div class="pz-linea"><span class="pz-diag ojo">${altitudTexto(altPenalty)}</span></div>`:''}
      ${G.injuryType?`<div class="pz-linea"><span class="pz-diag menos">Llegas con ${INJURY_TYPES[G.injuryType]?.label||'lesión'}: sales con menos energía y menos piernas.</span></div>`:''}
    </div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">La cena de la víspera</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      ${PRE_RACE_NUTRITION.slice(0,2).map(n=>{const isSel=sel===n.id;const cost=getNutritionCost(n.id),av=isNutritionAvailable(n),caro=!av.ok||!puedePagar(cost);
        return `<button class="pz-opcion${isSel?' sel':''}${caro?' pz-bloqueado':''}" ${caro?'disabled':''} onclick="setPreNutrition('${n.id}')"><b>${n.label}</b><div class="pz-efectos">${n.desc}</div><div class="pz-efectos">Energía <span class="${n.energyBonus>0?'pz-mas':'pz-menos'}">${n.energyBonus>0?'+':'−'}${Math.abs(n.energyBonus)}</span>${n.legsBonus?` · Piernas <span class="pz-mas">+${n.legsBonus}</span>`:''}${cost>0?' · €'+cost:''}</div>${caro?motivoHTML(av.ok?'No te llega':av.reason):''}</button>`;}).join('')}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Estrategia de salida</div>
    ${RACE_STRATEGIES.map(x=>`<button class="pz-opcion${(G.startStrategy||'equilibrado')===x.id?' sel':''}" onclick="G.startStrategy='${x.id}';render()"><b>${x.label}</b><div class="pz-efectos">${x.detail}</div></button>`).join('')}
    <p class="pz-efectos" style="margin:8px 0 0">Al confirmar ves el día que hace, y esto ya no se cambia.</p>
    <button class="pz-btn" style="margin-top:6px" onclick="goPreRace()">Confirmar y ver el día →</button>
  </div>`;
}

// Paso 6 de la dirección visual (2026-10-30): Exprés con las piezas de Clásico y su acento
// (mostaza, por data-modo). Sin hex.
function renderExpresSeasonBalance(){
  const el=$main();
  const A=cuentaAnual(),cc=cuentasDelCierre(A.cierre);
  const sponsorIncome=A.patrocinio,raceIncome=A.premios,yearNet=A.resultado;
  const F=(txt,v)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${v>=0?'pz-mas':'pz-menos'}">${fmtEur(v,true)}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">Fin de la temporada ${G.year}/${modeCfg().maxYears}${G.year>=modeCfg().maxYears?' · la última':''}</div>
    <div class="pz-titulo">Balance de temporada</div>
    <p class="pz-sub">${esc(G.runner.name||'Corredor')} · ${G.ranking<900?'ranking, '+G.ranking+'.º':'sin ranking'}</p>
    <div class="pz-tarjeta"><div class="pz-label">Resultado del año</div><div class="pz-num ${yearNet>=0?'pz-mas':'pz-menos'}" style="font-size:40px;line-height:1.1">${fmtEur(yearNet,true)}</div></div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${G.raceResults.length===0?'<p class="pz-efectos" style="padding:10px 0">Este año no has corrido.</p>':G.raceResults.map(r=>isDNF(r)
        ?`<div class="pz-fila"><span class="pz-num pz-menos" style="width:30px">—</span><span class="pz-fila-txt">${r.name}</span><span class="pz-efectos">${dnfLabel(r)}</span></div>`
        :`<div class="pz-fila"><span class="pz-num" style="width:30px">${r.pos}.º</span><span class="pz-fila-txt">${r.name}</span><span class="pz-mas">+${fmtEur(r.prize)}</span></div>`).join('')}
    </div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${sponsorIncome>0?F('Patrocinadores',sponsorIncome):''}
      ${raceIncome>0?F('Premios de carrera',raceIncome):''}
      ${A.multas<0?F('Objetivo de patrocinador sin cumplir',A.multas):''}
      <div class="pz-fila" style="font-weight:600"><span class="pz-fila-txt">Resultado del año</span><span class="pz-fila-dato ${yearNet>=0?'pz-mas':'pz-menos'}">${fmtEur(yearNet,true)}</span></div>
    </div>
    <div class="pz-tarjeta"><div class="pz-label" style="margin-bottom:8px">Habilidades</div>${Object.entries(G.runner.stats).map(([k,v])=>srow(statTxt(k),v)).join('')}</div>
    ${alCerrarHTML(cc)}
    <button class="pz-btn" onclick="doNextYear(${A.cierre})">${G.year>=modeCfg().maxYears?'Ver tu historia →':'Temporada '+(G.year+1)+' →'}</button>
    ${G.year>=2?`<button class="pz-btn sec" onclick="doRetire()">Dejarlo aquí</button>`:''}
  </div>`;
}

// ── WORK SETUP (TRIMESTRAL) ────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Jornada»
// (TG-Direccion-Visual § 7): consejo plegable, el sueldo en negro y solo el neto en color,
// y lo bloqueado con su motivo. Sin hex.
function renderWorkSetup(){
  const el=$main();
  const q=G.currentQuarter||1;
  const qLabel=TRIMESTRES;
  const canQuit=netoConJornada(0)>=0;   // RC-106 (v119): cuentan la marca y los patrocinadores contra todos tus gastos
  const curPct=G.workByQuarter[q];
  const qRaces=G.selectedRaces.filter(r=>r.quarter===q);
  const vacQ=G.vacByQuarter?.[q]||0;
  const vacLeft=vacDaysLeft();
  const vacBonus=vacTrainingHBonus(q);
  const wo=WORK_OPTIONS.find(o=>o.pct===curPct)||WORK_OPTIONS[0];
  const totalTrainingH=wo.trainingH+vacBonus;

  if(G.year===1&&q===1&&!G._workTipSeen){G._workTipSeen=true;}
  const pen=cambioJornada(q);
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · ${qLabel[q]}</div>
    <div class="pz-titulo">Jornada laboral</div>
    <p class="pz-sub">${esc(G.runner.name||'Corredor')}${G.carreraVida?` · <span class="pz-chip" style="background:var(--soft)">Carrera de Vida · Año ${G.year} · ${{runner:'Corredor',overlap:'Solapamiento',coach:'Entrenador',club:'Club'}[G.lifecyclePhase||'runner']}</span>`:''}</p>
    ${consejoHTML('jornada','Las horas que no trabajas son para entrenar.','Las que sobran del entreno, para que te conozcan.')}
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea"><span class="pz-fila-txt">Alquiler, comida y transporte</span><span class="pz-num">${fmtEur(-FIXED_COSTS.total)}/mes</span></div>
      ${qRaces.length>0?`<div class="pz-linea"><span class="pz-diag">Este trimestre tienes ${qRaces.length} carrera${qRaces.length>1?'s':''}: ${qRaces.map(r=>esc(r.name)).join(', ')}. Quizá convenga trabajar menos, o coger vacaciones.</span></div>`:''}
      ${pen?`<div class="pz-linea"><span class="pz-diag ojo">Mucho cambio respecto al ${TRIMESTRES[q-1]}: ${pen.amount>0?'pierdes '+fmtEur(pen.amount)+' y ':''}este trimestre el entreno rinde al ${Math.round(pen.trainingEff*100)} %.</span></div>`:''}
    </div>
    <div class="pz-label" style="margin:14px 0 8px">¿Cuánto trabajas este trimestre?</div>
    ${WORK_OPTIONS.map(wo2=>{
      const paga=sueldoDe(wo2.pct),net=netoConJornada(wo2.pct);   // RC-84 (v119): lo que se cobra
      const eff=Math.round(effForWork(q,wo2.pct)*100);
      // T29 (v86): en el escalón 2 solo queda disponible la jornada completa
      const debtLocked=!!G.forcedFullTime&&wo2.pct!==100;
      const isLocked=(wo2.pct===0&&!canQuit)||debtLocked;
      const sel=curPct===wo2.pct;
      return `<div class="pz-opcion${sel?' sel':''}${isLocked?' pz-bloqueado':''}" ${isLocked?'':`onclick="setWorkQ(${q},${wo2.pct})"`}>
        <b>${wo2.label}</b><div class="pz-efectos">${wo2.desc}</div>
        ${debtLocked?motivoHTML(`Hasta que saldes la deuda (${fmtEur(G.debt||0)})`)
          :isLocked?motivoHTML(`Sin sueldo te faltan ${fmtEur(-net)}/mes`):''}
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px">
          <div><div class="pz-label">Trabajo</div><div class="pz-num" style="font-size:16px">${paga>0?'€'+paga+'/mes':'—'}</div></div>
          <div><div class="pz-label">Neto</div><div class="${net>=0?'pz-mas':'pz-menos'}" style="font-size:16px">${fmtEur(net,true)}/mes</div></div>
          <div><div class="pz-label">Entreno</div><div class="pz-num" style="font-size:16px">${wo2.trainingH} h/sem</div></div>
        </div>
        <div style="display:flex;justify-content:space-between;margin:8px 0 4px" class="pz-efectos"><span>Lo que rinde el entreno</span><span class="pz-num">${eff} %</span></div>
        <div class="pz-barra"><div class="pz-relleno" style="width:${eff}%"></div></div>
        <div class="pz-efectos" style="margin-top:6px">${wo2.carga?`Cansancio del trabajo: <span class="pz-ojo">+${wo2.carga}</span> de carga este trimestre`:'El trabajo no te deja carga'}</div>
      </div>`;}).join('')}

    <div class="pz-tarjeta" style="margin-top:8px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
        <b>Vacaciones este trimestre</b><span class="pz-efectos">${vacDaysUsed()} / ${G.vacDaysTotal||15} días usados este año</span>
      </div>
      <div style="display:flex;justify-content:center;margin-bottom:8px">
        <span class="pz-stepper"><button onclick="setVacQ(${q},${Math.max(0,vacQ-1)})" ${vacQ<=0?'disabled':''}>−</button><span class="pz-stepper-n">${vacQ}</span><button onclick="setVacQ(${q},${Math.min(vacLeft+vacQ,vacQ+1)})" ${vacLeft<=0?'disabled':''}>+</button></span>
      </div>
      ${vacQ>0?`<div class="pz-efectos" style="text-align:center">Entreno extra <span class="pz-mas">+${vacBonus} h/sem</span> · total <span class="pz-num">${totalTrainingH} h/sem</span> · te quedan ${vacLeft} días este año</div>`
        :`<div class="pz-efectos" style="text-align:center">Cada día de vacaciones añade 1,5 h/sem de entrenamiento este trimestre. Te quedan ${vacLeft} días este año.</div>`}
    </div>

    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:8px">
      <button class="pz-btn sec" onclick="jornadaTodoElAnio(${q})">Igual todo el año</button>
      <button class="pz-btn" onclick="G.screen='seasonStart';autoSave();render()">Confirmar el ${TRIMESTRES[q]} →</button>
    </div>
    ${temporadaEmpezada()?'':`<div class="pz-label" style="margin:16px 0 6px">Los otros trimestres</div>
      <div class="pz-tarjeta" style="padding:2px 14px">${[1,2,3,4].filter(n=>n!==q).map(n=>{
        const wo2=WORK_OPTIONS.find(o=>o.pct===G.workByQuarter[n]);
        const vac2=G.vacByQuarter?.[n]||0;
        return `<div class="pz-fila navega" onclick="G.currentQuarter=${n};render()"><span class="pz-num">${TRIMESTRES[n]}</span><span class="pz-fila-txt">${wo2?.label||'—'}</span><span class="pz-fila-dato">${wo2?.trainingH||5} h/sem${vac2>0?' + '+vac2+' d':''}</span></div>`;}).join('')}</div>`}
  </div>`;
}

window.jornadaTodoElAnio=q=>{
  const pct=currentWorkPct(q);
  if(!temporadaEmpezada()){[1,2,3,4].forEach(n=>setWorkPct(pct,n));showToast('Jornada de todo el año: '+(WORK_OPTIONS.find(o=>o.pct===pct)?.label||''));}
  G.screen='seasonStart';autoSave();render();
};
window.setVacQ=(q,days)=>{
  if(temporadaEmpezada())return;
  if(!G.vacByQuarter)G.vacByQuarter={1:0,2:0,3:0,4:0};
  const max=(G.vacDaysTotal||15)-vacDaysUsed()+(G.vacByQuarter[q]||0);
  G.vacByQuarter[q]=Math.max(0,Math.min(max,days));
  render();
};

// ── SEASON START ───────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Hub de modo (§ 1): estado clave, la
// decisión del periodo (objetivo de temporada) y la navegación en lista. Sin hex.
function renderSeasonStart(){
  const el=$main();
  const wo=WORK_OPTIONS.find(o=>o.pct===currentWorkPct()); // T22 (v89)
  const net=monthlyNet();
  const nav=(icon,txt,sub,click)=>`<div class="pz-fila navega" onclick="${click}">${icono(icon)}<span class="pz-fila-txt"><b>${txt}</b>${sub?`<div class="pz-efectos">${sub}</div>`:''}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('temporada')}${modeLabelOf(G.gameMode)}${G.gameMode==='expres'?' · año '+G.year+'/3':''}${G.carreraVida?' · '+(PHASE_LABEL[G.lifecyclePhase]||PHASE_LABEL.runner):''}</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="pz-titulo">Temporada ${G.year}</div><span class="pz-efectos">${G.ranking<900?'Ranking <span class="pz-num">'+G.ranking+'.º</span>':'Sin ranking'}</span></div>
    <p class="pz-sub">${esc(G.runner.name||yo('Corredor{|a}'))} · ${specDe(G.runner.specialty)}${G.runner.age?' · '+G.runner.age+' años':''}</p>

    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
        <div><div class="pz-label">Ahorros</div><div class="pz-num" style="font-size:20px">${fmtEur(G.money)}</div></div>
        <div><div class="pz-label">Al mes te queda</div><div class="${net>=0?'pz-mas':'pz-menos'}" style="font-size:20px">${fmtEur(net,true)}</div></div>
        <div><div class="pz-label">Entreno</div><div class="pz-num" style="font-size:20px">${wo?.trainingH||5} h/sem</div></div>
      </div>
      <div class="pz-linea">${currentWorkPct()===100?`<span class="pz-diag ojo">Con la jornada completa quedan ${wo?.trainingH} h a la semana: los bloques rinden al ${Math.round(effForWork()*100)} %, y el trabajo deja ${cargaJornada(G.currentQuarter||1)} de carga cada trimestre.</span>`:
        currentWorkPct()===0?`<span class="pz-diag mas">Vives de esto. Entrenas todo lo que quieres, y el alquiler lo pagan las marcas.</span>`:
        `<span class="pz-diag">${wo?.label}: ${wo?.trainingH} h de entreno a la semana, y los bloques rinden al ${Math.round(effForWork()*100)} %.</span>`}</div>
    </div>

    ${objetivosHTML('Elige tu objetivo de temporada')}

    <div class="pz-label" style="margin:14px 0 6px">Jornada por trimestre</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${[1,2,3,4].map(q=>{
        const wo2=WORK_OPTIONS.find(o=>o.pct===G.workByQuarter[q]);
        const qRaces=G.selectedRaces.filter(r=>r.quarter===q);
        return `<div class="pz-fila navega" onclick="G.currentQuarter=${q};G.screen='workSetup';render()"><span class="pz-num">${TRIMESTRES[q]}</span><span class="pz-fila-txt">${wo2?.label||'—'}${qRaces.length>0?` <span class="pz-efectos">· ${qRaces.length} carrera${qRaces.length>1?'s':''}</span>`:''}${(c=>c?`<div class="pz-diag ojo" style="font-size:12.5px">Cambio de jornada:${c.amount>0?' −€'+c.amount+' y':''} el entreno rinde al ${Math.round(c.trainingEff*100)} %</div>`:'')(cambioJornada(q))}</span><span class="pz-fila-dato">${wo2?.trainingH||5} h/sem</span></div>`;}).join('')}
    </div>

    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:8px">Tus habilidades</div>
      ${Object.entries(G.runner.stats).map(([k,v])=>srow(statTxt(k),v)).join('')}
    </div>

    <div class="pz-tarjeta" style="padding:2px 14px">
      ${nav('calendario','Tu jornada','',"G.currentQuarter=1;G.screen='workSetup';render()")}
      ${nav('personas',G.club&&G.club.id!=='none'?'Club: '+esc(G.club.name):'Unirse a un club','','abrirClub()')}
      ${nav('trofeo','Circuitos y ligas','',"G.screen='circuits';render()")}
    </div>
    <button class="pz-btn" onclick="G.screen='calendar';autoSave();render()">Elegir carreras →</button>
  </div>`;
}

// ── CALENDAR ───────────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Lista, referencia «Calendario» (§ 7):
// presupuesto en morado y en euros, trimestres en tarjeta, carreras en filas con casilla y el
// nivel en escala de grises. Sin hex.
function renderCalendar(){
  const el=$main();
  const canAccess=canAccessRace;   // DS08 (v95)
  const selIds=G.selectedRaces.map(r=>r.id);
  const spent=G.selectedRaces.reduce((a,r)=>a+r.cost,0);
  const budget=G.money;
  const pct=Math.min(100,Math.round(spent/Math.max(1,budget)*100));
  const specRaces=getSpecRaces();
  const myLabel=specDe(G.runner.specialty||'');

  function raceCard(r,isSpec){
    const sel=selIds.includes(r.id);
    const locked=!canAccess(r);
    const cost=costeCarrera(r),noMoney=!sel&&(spent+cost>budget);
    const inCirc=isInCircuit(r.id);
    const circPts=inCirc?circuitPoints(3,15):0;
    const clic=!locked&&!(noMoney&&!sel);
    return `<div class="pz-fila${clic?' navega-no':''}${locked?' pz-bloqueado':''}" style="${clic?'cursor:pointer':''};align-items:flex-start;border:none;border-top:1px solid var(--line)" ${clic?'onclick="toggleRace(\''+r.id+'\')"':''}>
      <input type="checkbox" class="pz-casilla" style="pointer-events:none;margin-top:2px" ${sel?'checked':''} ${clic?'':'disabled'} tabindex="-1" aria-hidden="true">
      <span class="pz-fila-txt">
        <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><b>${esc(r.name)}</b>${nivelTag(r.tier)}${inviteBadge(r)}
          ${isSpec?`<span class="pz-chip" style="margin:0;border:1px solid var(--acc);color:var(--ink)">★ ${myLabel}</span>`:''}
          ${inCirc?`<span class="pz-chip" style="margin:0;background:var(--soft)">Liga · ~${circPts} pts</span>`:''}</span>
        <div class="pz-efectos">${dondeEs(r)}${r.monthName} · ${r.type} · ${raceDesnivel(r)}${isSpec?` · <span class="pz-mas">${Math.round((1-SPEC_TIME_MULT)*100)} % más rápido</span> por ser ${myLabel.toLowerCase()}`:''}</div>
        ${locked?motivoHTML(r.zegamaSpecial?'Invitan a los 20 primeros del ranking, o a quien haya bajado allí de 4 h 20 min':'Pide estar entre los '+r.reqRanking+' primeros del ranking'):''}
        ${noMoney&&!sel?motivoHTML('No te llega'):''}
      </span>
      <span style="text-align:right"><div class="pz-num">${fmtEur(premioMax(r))}</div><div class="pz-efectos">${cost>0?'€'+cost+' inscr.':'sin inscripción'}</div></span>
    </div>${botonRecorrido(r)}`;
  }

  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('calendario')}Carrera · temporada ${G.year}</div>
    <div class="pz-titulo">Calendario anual</div>
    <p class="pz-sub">Comunes y específicas de ${myLabel}. En rojo, las tuyas; el número es el mes.</p>
    ${ESCENA.espana(G.openQuarters?.cal||[])}
    <div class="pz-tarjeta">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
        <span class="pz-label">Inscripciones <button class="tip-btn" onclick="showTip('Inscripciones','La parte de tus ahorros que se va en inscripciones.<br><br>Desde el 85 % se pone en rojo: queda poco por si algo se rompe.')">ⓘ</button></span>
        <span><span class="pz-num" style="font-size:18px;color:var(--dinero)">${fmtEur(spent)}</span> <span class="pz-efectos">de ${fmtEur(budget)} · ${pct} %</span></span>
      </div>
      <div class="pz-barra"><div class="pz-relleno${pct>85?' menos':''}" style="width:${pct}%;${pct>85?'':'background:var(--dinero)'}"></div><div class="pz-umbral" style="left:85%"></div></div>
    </div>
    ${G.joinedCircuits.length>0?`<div class="pz-diag mas" style="margin-bottom:12px"><span><b>Corres en:</b> ${G.joinedCircuits.map(cid=>esc(CIRCUITS_DB.find(c=>c.id===cid)?.name||cid)).join(', ')}. Sus carreras llevan «Liga».</span></div>`:
    `<div class="pz-tarjeta" style="padding:2px 14px"><div class="pz-fila navega" onclick="G.screen='circuits';render()">${icono('trofeo')}<span class="pz-fila-txt"><b>Ligas y circuitos</b><div class="pz-efectos">Tres carreras y un premio aparte</div></span></div></div>`}
    ${QUARTERS.map(q=>{
      const spec=specRaces.filter(r=>r.quarter===q.n);
      const common=carrerasDelAnio().filter(r=>r.quarter===q.n&&!spec.includes(r));
      const qSel=[...common,...spec].filter(r=>selIds.includes(r.id)).length;
      const qLabel=TRIMESTRES;
      const isOpen=(G.openQuarters?.cal||[]).includes(q.n);
      return `<div class="pz-tarjeta" style="padding:0;overflow:hidden">
          <div class="pz-fila navega" style="padding:12px 14px;border:none;${qSel>0?'box-shadow:inset 3px 0 0 var(--acc)':''}" onclick="toggleQ(${q.n})">
            <span class="pz-fila-txt"><b>${qLabel[q.n]}</b> <span class="pz-efectos">· ${q.months}</span></span>
            ${qSel>0?`<span class="pz-fila-dato">${qSel} ✓</span>`:''}
          </div>
          ${isOpen?`<div style="padding:0 14px 8px" onclick="event.stopPropagation()">
            ${common.map(r=>raceCard(r,false)).join('')}
            ${spec.length>0?`
              <div class="spec-toggle" data-pliega="spec-races-${q.n}" onclick="event.stopPropagation();toggleSpecQ(${q.n})" style="margin-top:8px">
                <span style="color:var(--acc)">★</span>
                <span style="flex:1">Carreras de ${myLabel.toLowerCase()} (${spec.length})</span>
                <span class="spec-arrow" aria-hidden="true">▶</span>
              </div>
              <div class="spec-races" id="spec-races-${q.n}">
                ${spec.map(r=>raceCard(r,true)).join('')}
              </div>`:''}
          </div>`:''}
        </div>`;}).join('')}
    <div class="pz-efectos" style="margin:8px 0 12px">
      ${G.selectedRaces.length===0?'Sin carreras. Puedes seguir igual.':G.selectedRaces.length+' carrera'+(G.selectedRaces.length>1?'s':'')+' seleccionada'+(G.selectedRaces.length>1?'s':'')+'.'}
    </div>
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px">
      <button class="pz-btn sec" onclick="G.screen='seasonStart';autoSave();render()">← Volver</button>
      <button class="pz-btn" onclick="G.screen='sponsors';autoSave();render()">Patrocinadores →</button>
    </div>
  </div>`;
}

window.toggleQ=q=>{
  if(!G.openQuarters)G.openQuarters={cal:[],mid:[],tab:[]};
  const arr=G.openQuarters.cal;
  const idx=arr.indexOf(q);
  if(idx>=0)arr.splice(idx,1);else arr.push(q);
  render();
};
window.toggleSpecQ=q=>pliega('spec-races-'+q);

// ── SPONSORS ───────────────────────────
// Por qué te pagan más o menos de lo que marca el contrato (RC-86, v121)
function sponsorsMultHTML(){
  const f=followersSponsorMult(),n=abandonosRecientes(),s=solidariaMult();
  const x=[f>1?`<div class="pz-diag mas">+${Math.round((f-1)*100)} % por tus seguidores</div>`:'',s>1?`<div class="pz-diag mas">+${Math.round((s-1)*100)} % por la carrera solidaria</div>`:'',
    n?`<div class="pz-diag menos">−${Math.round((1-abandonoSponsorMult(n))*100)} % por ${n} abandono${n>1?'s':''} en dos temporadas</div>`:''].join('');
  return x?`<div class="pz-tarjeta"><div class="pz-label" style="margin-bottom:4px">Lo que mueve tus contratos</div>${x}</div>`:'';
}
function alMes(sp){return fmtEur(Math.round(sponsorPaga(sp)/12))+' al mes';}
function mesDeMarcasHTML(){
  const m=mesDeMarcas(),pct=Math.round(m.marcas/Math.max(1,m.gastos)*100);
  const fila=(t,v,c)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${c}">${fmtEur(v,true)}</span></div>`;
  return `<div class="pz-tarjeta"><div class="pz-label">Tu mes</div>
    ${fila(m.nuevas?'Las marcas, con las que vas a firmar':'Las marcas',m.marcas,m.marcas?'pz-mas':'')}${fila('Tu sueldo',m.sueldo,m.sueldo?'pz-mas':'')}${fila('Tus gastos',-m.gastos,'pz-menos')}
    <div class="pz-diag ${pct>=100?'mas':''}" style="margin-top:8px">${pct>=100?'Las marcas solas pagan tus gastos: podrías vivir sin trabajar.':m.marcas?`Las marcas pagan un ${pct} % de tus gastos.`:'Sin marcas, todo sale de tu sueldo y de los premios.'}</div></div>`;
}
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Entreno» (§ 2): una
// opción por categoría; objetivo y penalización como efectos en línea; tier en escala de
// grises; bloqueados con su motivo. Sin hex.
function renderSponsors(){
  const el=$main();
  const cats=['zapatillas','ropa','nutricion','tecnologia'];
  const catLabel={zapatillas:'Zapatillas',ropa:'Ropa',nutricion:'Nutrición',tecnologia:'Tecnología'};
  const tierLabel=TIER_LABEL_SPONSOR;
  const avail=SPONSORS_DB.filter(s=>!sponsorNo(s));
  const locked=SPONSORS_DB.filter(s=>!avail.includes(s));
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · año ${G.year}</div>
    <div class="pz-titulo">Patrocinadores <button class="tip-btn" onclick="showTip('Patrocinadores','Cada patrocinador tiene un <strong>objetivo</strong> que se mira al cerrar cada temporada (puestos o carreras terminadas). Si no lo cumples pagas una <strong>penalización</strong> del porcentaje indicado sobre tu salario anual. Si fallas dos años seguidos, la marca se va y no vuelve en tres temporadas.<br><br>Romper el contrato antes de tiempo cuesta el <strong>40 % del valor restante</strong>. Los contratos de varios años pagan más pero el compromiso es mayor.')">ⓘ</button></div>
    <p class="pz-sub">Ahora mismo, <span class="pz-mas">+${fmtEur(sponsorAnnual())}/año</span></p>
    ${premioLiga('patrocinio')?'<div class="pz-diag mas" style="margin-bottom:10px">Ganaste la Copa Trail España: esta temporada las marcas nacionales te fichan aunque te falte año o ranking.</div>':''}
    ${mesDeMarcasHTML()}
    ${sponsorsMultHTML()}
    ${fichaHTML('cl_marcas')}

    ${G.sponsorPenalties&&G.sponsorPenalties.length>0?`<div class="pz-tarjeta">
      <div class="pz-diag menos" style="margin-bottom:6px"><b>Lo que debes por no cumplir</b></div>
      ${G.sponsorPenalties.map(p=>`<div class="pz-fila"><span class="pz-fila-txt">${esc(p.name)}</span><span class="pz-menos">−${fmtEur(p.amount)}</span>
        <button class="pz-btn sec" style="width:auto;padding:6px 10px" ${puedePagar(p.amount)?'':'disabled title="No te llega"'} onclick="payPenalty('${p.id}')">Pagar</button>
        <button class="pz-btn sec" style="width:auto;padding:6px 10px" onclick="negotiatePenalty('${p.id}')">Negociar</button></div>`).join('')}
      <div class="pz-efectos" style="margin-top:6px">Si negocias y aceptan (${Math.round(penaltyNegotiationChance()*100)} de cada 100 veces, con tus seguidores y tu ranking), se queda en el 40 %. Si se niegan, la debes entera y pierdes seguidores. Lo que no tengas pasa a deuda. Si lo dejas estar, se cobra solo al cerrar la temporada que viene.</div>
    </div>`:''}

    ${cats.map(cat=>{
      const offers=avail.filter(s=>s.cat===cat);
      const cur=G.sponsors[cat];
      const lockedOffers=locked.filter(s=>s.cat===cat).slice(0,2);
      const objMet=cur?checkSponsorObjective(cur):null;
      return `<div class="pz-label" style="margin:16px 0 6px">${catLabel[cat]}</div>
        ${cur?`<div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
            <div class="pz-fila-txt">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${esc(cur.name)}</b>${nivelTag(cur.tier,tierLabel[cur.tier]||'?')}</div>
              <div class="pz-efectos"><span class="pz-mas">+${fmtEur(sponsorPaga(cur))}</span> al año · ${alMes(cur)}</div>
              <div class="pz-diag ${objMet?'mas':'ojo'}">${objMet?'Objetivo cumplido':'Objetivo pendiente'}: ${cur.objective}</div>
              <div class="pz-efectos">${cur.duration} temporada${cur.duration!==1?'s':''} restante${cur.duration!==1?'s':''}${!objMet?` · si no cumples, <span class="pz-menos">−${fmtEur(Math.round(cur.salary*cur.penaltyPct))}</span>`:''}</div>
              ${!objMet&&sponsorAviso(cur)?`<div class="pz-diag menos">${sponsorAviso(cur)}</div>`:''}
              <div class="pz-efectos">${statsSponsorHTML(cur)}</div>
            </div>
            <button class="pz-btn sec" style="width:auto;flex-shrink:0;padding:6px 10px;line-height:1.3" onclick="breakSponsorContract('${cat}')">Romper<br><span class="pz-menos" style="font-size:12px">−${fmtEur(Math.round(cur.salary*cur.duration*0.4))}</span></button>
          </div>
        </div>
        ${offers.filter(x=>x.id!==cur.id).length>0?`<div class="pz-efectos" style="margin-bottom:6px">Otras ofertas (rompe el contrato para cambiar):</div>
        ${offers.filter(x=>x.id!==cur.id).map(x=>`<div class="pz-opcion pz-bloqueado"><span style="float:right" class="pz-num">${fmtEur(sponsorPaga(x))}/año</span><b>${x.name}</b> ${nivelTag(x.tier,tierLabel[x.tier])}${x.tier>cur.tier?' <span class="pz-chip mas" style="margin:0">Mejora</span>':''}<div class="pz-efectos">${alMes(x)}</div></div>`).join('')}`:''}`:''}
        ${!cur?offers.map(x=>{
          const isPending=G._pendingSponsors?.[cat]?.id===x.id;
          return `<button class="pz-opcion${isPending?' sel':''}" onclick="selectSponsor('${cat}','${x.id}')">
            <span style="float:right;text-align:right"><span class="pz-num" style="font-size:17px">${fmtEur(sponsorPaga(x))}</span><div class="pz-efectos">/año</div><div class="pz-efectos">${alMes(x)}</div></span>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${x.name}</b>${nivelTag(x.tier,tierLabel[x.tier])}</div>
            <div class="pz-efectos">${x.bonus} · ${statsSponsorHTML(x)}</div>
            <div class="pz-efectos">Objetivo: ${x.objective}${x.duration>1?` · contrato de ${x.duration} temporadas`:''} · si fallas, <span class="pz-menos">−${fmtEur(Math.round(x.salary*x.penaltyPct))}</span></div>
            ${sponsorAviso(x)?`<div class="pz-diag menos">${sponsorAviso(x)}</div>`:''}
          </button>`;}).join(''):''}
        ${lockedOffers.slice(0,1).map(x=>`<div class="pz-opcion pz-bloqueado"><b>${x.name}</b> ${nivelTag(x.tier,tierLabel[x.tier])}${motivoHTML(sponsorNo(x))}</div>`).join('')}
        ${offers.length===0&&lockedOffers.length===0?`<div class="pz-efectos">Sin ofertas esta temporada.</div>`:''}`;}).join('')}
    ${Object.keys(G._pendingSponsors||{}).length>0?`
    <div class="pz-diag ojo" style="margin:12px 0"><span><b>Falta firmar.</b> Toca uno elegido para quitarlo.</span></div>
    <button class="pz-btn" onclick="confirmSponsors()">Firmar</button>`:''}
    <button class="pz-btn sec" onclick="G._pendingSponsors={};G.screen='training';autoSave();render()">Elegir el entreno →</button>
  </div>`;
}

window.payPenalty=id=>{
  if(!G.sponsorPenalties)return;
  const idx=G.sponsorPenalties.findIndex(p=>p.id===id);
  if(idx<0)return;
  const p=G.sponsorPenalties[idx];
  // RC-98 (v119): con €0 se borraba sin pagarla. Si no llega, sigue pendiente y al vencer se cobra o pasa a deuda.
  if(!puedePagar(p.amount)){showToast('No te llega: sigue pendiente');return;}
  G.money-=p.amount;
  G.sponsorPenalties.splice(idx,1);
  checkAndUnlockAchievements();
  autoSave();
  render();
};

// ── NEGOCIACIÓN DE PENALIZACIONES ──────
// Probabilidad de que el sponsor acepte rebajar la penalización.
// Tu peso mediático (seguidores) y tu ranking son los argumentos:
// sin reputación no tienes nada que ofrecerles a cambio.
function penaltyNegotiationChance(){
  const f=G.followers||0;
  const repBonus  = f>=25000?0.30 : f>=10000?0.20 : f>=2500?0.10 : 0;
  const rankBonus = G.ranking<=10?0.20 : G.ranking<=50?0.10 : 0;
  return Math.min(0.85, 0.25+repBonus+rankBonus);
}
window.negotiatePenalty=id=>{
  if(!G.sponsorPenalties)return;
  const idx=G.sponsorPenalties.findIndex(p=>p.id===id);
  if(idx<0)return;
  const p=G.sponsorPenalties[idx];
  const ok=Math.random()<penaltyNegotiationChance();
  if(ok){
    const reducida=Math.round(p.amount*0.4);
    applyYearBalance(-reducida);
    G.sponsorPenalties.splice(idx,1);
    G._sponsorNegotiations=(G._sponsorNegotiations||0)+1; // tracking logro 'sponsor_negotiate'
    showToast(`${p.name} acepta: −${fmtEur(reducida)} en vez de −${fmtEur(p.amount)}`);
  } else {
    applyYearBalance(-p.amount);
    G.sponsorPenalties.splice(idx,1);
    applyRepDecay('bad_result');
    showToast(`${p.name} no cede: son los ${fmtEur(p.amount)} completos.`);
  }
  checkAndUnlockAchievements();
  autoSave();
  render();
};

// ── TRAINING ───────────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Entreno» (§ 7):
// versión limpia (sin etiquetas de color ni minibarras), tarjeta de estado con la carga, el
// frío y la próxima carrera desplegable, y la frase real del bloque. Sin hex.
// Entreno trimestral (2026-11-01): el plan del año, un bloque por trimestre. Cada trimestre
// es una fila con su jornada y sus carreras; al tocarla se abren los bloques con lo que
// sumarían allí (jornada, estación, edad, modo y techo del trimestre). A mitad de
// temporada (evento «cambiar bloque») solo se tocan los trimestres que no han empezado.
let trainingOpenQ=null;
function trainingGainsHTML(b,q){
  const g=trainingBlockGains(b,q);
  const parts=Object.entries(g).map(([k,v])=>{
    const r=Math.abs(v)>=1?String(Math.round(Math.abs(v))):Math.abs(v).toFixed(1).replace('.',',');
    return `${statTxt(k)} <span class="${v>0?'pz-mas':'pz-menos'}">${v>0?'+':'−'}${r}</span>`;
  });
  return parts.join(' · ');
}
function renderTraining(){
  const el=$main();
  const started=G.raceResults.length>0||G.currentRaceIdx>0;
  const nextRace=G.selectedRaces[G.currentRaceIdx];
  const hint=bodyLoadHint();
  const load=getBodyLoad();
  const lt=getLoadThresholdsByMode();
  const diagCls={warn:'ojo',danger:'menos',note:'mas',hint:''};
  if(trainingOpenQ&&trainingQuarterLocked(trainingOpenQ))trainingOpenQ=null;
  if(trainingOpenQ===null)trainingOpenQ=QUARTERS.find(q=>!trainingQuarterLocked(q.n)&&!trainingBlockOf(q.n))?.n||null;
  const quarterRow=q=>{
    const b=trainingBlockOf(q.n);
    const locked=trainingQuarterLocked(q.n);
    const open=trainingOpenQ===q.n&&!locked;
    const wo=curWorkOpt(q.n);
    const nR=G.selectedRaces.filter(r=>r.quarter===q.n).length;
    const estado=G.trainingApplied?.[q.n]?'hecho':locked?'en curso':'';
    const streak=b?trainingStreak(q.n,b.id):0;
    const later=G.selectedRaces.find(r=>r.quarter>q.n);
    const opcion=bk=>{
      const sel=b&&b.id===bk.id;
      const dLoad=Math.round(bodyLoadAfterTraining(bk.id,q.n)-(G.bodyLoad||0)),deTrabajo=cargaJornada(q.n);
      const repH=Math.max(0,(wo?.trainingH||5)+vacTrainingHBonus(q.n)-(bk.hours||8));
      const sk=trainingStreak(q.n,bk.id);
      const taperHint=!bk.taperBlock?'':later?`<div class="pz-diag mas">+${TAPER_BONUS.energy} energía y +${TAPER_BONUS.legs} piernas en tu primera carrera después (${esc(later.name)}).</div>`:
        q.n===4?`<div class="pz-diag">Se notará en la primera carrera del año que viene.</div>`:`<div class="pz-diag">Después de este trimestre no te quedan carreras: servirá de poco.</div>`;
      const momWarn=sk>=TRAINING_MOMENTUM_STREAK?`<div class="pz-diag ojo">${sk}.º trimestre seguido con este bloque: el cuerpo puede dar un salto, o estancarse.</div>`:'';
      const flavor=sel&&bk.flavor&&bk.flavor.length?`<div class="pz-efectos" style="font-style:italic;margin-top:6px">${bk.flavor[0]}</div>`:'';
      return `<div class="pz-opcion${sel?' sel':''}" onclick="selectTraining(${q.n},'${bk.id}')">
          <b>${bk.name}</b> <span class="pz-efectos">· ${bk.hours||8} h/sem · quedan ${repH} h para que te conozcan</span>
          <div class="pz-efectos" style="margin:2px 0 6px">${bk.desc} ${bk.detail}</div>
          <div class="pz-efectos" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>${trainingGainsHTML(bk,q.n)||'No sube nada'}</span><span>carga <span class="${dLoad>0?'pz-ojo':'pz-mas'}">${dLoad?masMenos(dLoad):0}</span>${deTrabajo?`, con ${deTrabajo} del trabajo`:''}</span></div>
          ${taperHint}${momWarn}${flavor}
        </div>`;
    };
    return `<div class="pz-tarjeta" style="padding:0;overflow:hidden">
      <div class="pz-fila${locked?'':' navega'}" style="padding:12px 14px;border:none" ${locked?'':`onclick="toggleTrainingQ(${q.n})"`}>
        <span class="pz-num">${q.label}</span>
        <span class="pz-fila-txt"><b>${b?b.name:'Por elegir'}</b>
          <div class="pz-efectos">${q.months} · ${wo?.label||'—'} · ${nR?nR+' carrera'+(nR>1?'s':''):'sin carreras'}</div>
          ${b&&!open?`<div class="pz-efectos">${trainingGainsHTML(b,q.n)||'No sube nada'}</div>`:''}
          ${b&&!open&&!locked&&streak>=TRAINING_MOMENTUM_STREAK?`<div class="pz-diag ojo">${streak}.º trimestre seguido con este bloque</div>`:''}</span>
        ${estado?`<span class="pz-fila-dato">${estado}</span>`:''}
      </div>
      ${open?`<div style="padding:0 14px 10px" onclick="event.stopPropagation()">${TRAINING_BLOCKS.map(opcion).join('')}</div>`:''}
    </div>`;
  };
  const listo=trainingPlanComplete();
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-cuerpo">${icono('corredor')}Cuerpo · temporada ${G.year}</div>
    <div class="pz-titulo">El entreno del año</div>
    <p class="pz-sub">Un bloque por trimestre${started?' · cambias los que no han empezado':''}</p>
    ${fichaHTML('cl_carga')}
    ${consejoHTML('bloque_trimestral','Cada bloque se suma al acabar su trimestre:','las carreras del trimestre siguiente ya lo llevan, y el del último se nota el año que viene. Las cifras ya cuentan tu jornada, la estación y tu edad.')}
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea" style="display:block">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
          <span class="pz-label">Carga <button class="tip-btn" onclick="showTip('Carga','Lo que llevas encima de entrenar y de correr. Por encima del <strong>${lt.warningLevel2} %</strong> puedes lesionarte al acabar cualquier carrera, y desde el <strong>${lt.criticalLevel} %</strong> el doble, y el fisio ya no da abasto. Cuanto más difícil es el modo, antes llega.<br><br>Baja con los bloques suaves (descarga, recuperación), con la recuperación entre carreras y en invierno, que quita cuatro de cada diez puntos.')">ⓘ</button></span>
          <span class="pz-num ${load>=lt.warningLevel2?'pz-menos':load>=lt.warningLevel1?'pz-ojo':''}" style="font-size:18px">${load} %</span>
        </div>
        <div class="pz-barra"><div class="pz-relleno${load>=lt.warningLevel2?' menos':load>=lt.warningLevel1?' ojo':''}" style="width:${Math.min(100,load)}%"></div><div class="pz-umbral" style="left:${lt.warningLevel2}%"></div><div class="pz-umbral" style="left:${lt.criticalLevel}%"></div></div>
      </div>
      ${G.zeroedOutThisRace&&G.postRaceConsequence?`<div class="pz-linea"><span class="pz-diag menos">Aún arrastras la última carrera: <b>${G.postRaceConsequence.label.toLowerCase()}</b>. ${G.postRaceConsequence.id==='descanso_forzado'?`Los bloques de esta temporada rinden un ${Math.round((1-restWeeksEffMult())*100)} % menos, y el próximo, la mitad.`:G.postRaceConsequence.id==='sobrecarga'?'Subida, bajada y velocidad entrenan al 80 % esta temporada, y el próximo bloque rinde la mitad.':'Se va pasando.'}</span></div>`:''}
      ${hint?`<div class="pz-linea"><span class="pz-diag ${diagCls[hint.type]||''}">${hint.msg}</span></div>`:''}
      ${animoHTML()}
      <div class="pz-linea" style="display:block">
        <button class="pz-btn sec" data-pliega="nr-panel" data-textos="Ver próxima carrera ↓|Ocultar ↑" onclick="toggleNR()">Ver próxima carrera ↓</button>
        <div id="nr-panel" class="plegable" style="margin-top:10px">
          ${nextRace?racePreviewCard(nextRace,'preview',0):'<p class="pz-efectos">No hay ninguna carrera elegida.</p>'}
        </div>
      </div>
    </div>
    <div style="margin-bottom:16px">
      ${QUARTERS.map(quarterRow).join('')}
    </div>
    ${G.trainingEvent?`<div class="pz-diag" style="margin-bottom:12px"><b>${G.trainingEvent.title}.</b> ${G.trainingEvent.desc}</div>`:''}
    ${G.carreraVida&&G.lifecyclePhase==='overlap'&&G.lifeAthlete?renderAthleteHoursBlock():''}
    <button class="pz-btn" onclick="doStartRaces()" ${!listo?'disabled':''}>${!listo?'Elige el bloque de cada trimestre':started?'Seguir con la temporada →':'Empezar la temporada →'}</button>
  </div>`;
  // T106 (v93): esto era un `<script>` interpolado dentro del innerHTML. El
  // navegador NO ejecuta los <script> insertados por innerHTML, así que el
  // perfil de «Ver próxima carrera» nunca ha tenido manejadores: tocar un tramo
  // no hacía nada, y como el panel arranca plegado nadie lo notaba. Es
  // justamente el punto ciego que ni el linter ni content.js ven. Ahora se
  // engancha como en todas las demás pantallas, después de pintar.
  if(nextRace)attachProfHandlers(nextRace,nextRace.id+'preview','preview',0);
}
window.toggleTrainingQ=q=>{trainingOpenQ=trainingOpenQ===q?0:q;render();};

// ── Bloque de horas al atleta (fase overlap) ──────────────────────────────────
function renderAthleteHoursBlock(){
  const a=atletaVida();   // RC-108 (v115)
  if(!a)return '';
  const first=esc(a.name.split(' ')[0]);
  const libres=horasEntreno(),h=horasAtleta();   // RC-207 (v125)
  const effPct=Math.round(lifeAthleteEffMult(h)*100);
  const opts=[0,2,5,10];
  return `
    <div style="border-top:1px solid var(--line);margin:16px 0 14px;padding-top:14px">
      <div style="font-size:12px;font-weight:600;color:var(--ink3);margin-bottom:8px">Horas a la semana para ${first}</div>
      <div style="display:flex;gap:8px;margin-bottom:10px">
        ${opts.map(v=>{
          const sel=h===v;
          return `<button type="button" aria-pressed="${sel}" ${v>libres?`disabled title="Solo tienes ${Math.floor(libres)} h"`:''} onclick="setAthleteHours(${v})" style="${v>libres?'opacity:.45;':''}font-family:inherit;min-height:40px;flex:1;text-align:center;padding:8px 4px;border-radius:8px;border:1.5px solid ${sel?'var(--acc-entrenador)':'var(--line)'};background:${sel?'var(--acc-entrenador-t)':'var(--card)'};cursor:pointer;font-size:13px;font-weight:${sel?'600':'400'};color:${sel?'var(--acc-entrenador)':'var(--ink2)'};transition:all .15s">${v} h</button>`;
        }).join('')}
      </div>
      ${h>0?`<div style="font-size:12px;color:var(--avi)">${h} h menos para ti: tu entreno rinde al <strong>${effPct} %</strong>. Los suyos, al ${Math.round(coachHorasEff()*100)} %. Al cerrar la temporada, +1 en ${lifeAthleteSeasonGain(h)} habilidad${lifeAthleteSeasonGain(h)>1?'es':''} (cuenta la media del año)</div>`
           :`<div style="font-size:12px;color:var(--ink3)">${libres<10?`Tienes ${Math.floor(libres)} h a la semana en total. `:''}Sin horas para ${first}, tú entrenas al 100 % y lo suyo rinde la mitad</div>`}
    </div>`;
}
// Mejora del atleta al cerrar la temporada según las horas semanales: +1 en 1, 2 o 3 stats.
function lifeAthleteSeasonGain(h){return h<=0?0:h>=10?3:h>=5?2:1;}
function lifeAthleteEffMult(h){
  // 0h=100%, 2h=90%, 5h=75%, 10h=60%
  if(h<=0)return 1.0;
  if(h<=2)return 0.90;
  if(h<=5)return 0.75;
  return 0.60;
}
window.setAthleteHours=h=>{
  if(h>horasEntreno()){showToast(`Solo tienes ${Math.floor(horasEntreno())} h a la semana para entrenar`);return;}
  G.lifeAthleteHours=h;
  const at=atletaVida(),first=at?esc(at.name.split(' ')[0]):'el atleta';
  if(h>0)showToast(`${h} h a la semana para ${first}`);
  else showToast('Todas las horas, para ti');
  // DS06 (v95): buscaba [data-athlete-hours] para repintar solo este bloque, pero
  // el bloque nunca llevó ese atributo y siempre caía en render(). Y menos mal: la
  // «Efectividad» de la cabecera y lo que sube cada bloque dependen de estas
  // horas, y un repintado parcial los habría dejado desfasados. Se repinta entero
  // conservando el scroll, que era lo que se buscaba.
  const y=window.scrollY||0;
  render();
  if(window.scrollTo)window.scrollTo(0,y);
};
// ── PRE-RACE PREP (Tanda 7) ────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Preparación» (§ 7):
// interruptor de calentamiento y el gasto total de la preparación. Sin hex.
function renderPreRacePrep(){
  const el=$main();
  const race=G.selectedRaces[G.currentRaceIdx];
  if(!race){G.screen='preRace';render();return;}
  const isUltra=race.km>=40;
  const rep=getReputationBonus(race.id);
  const abandon=abandonoTexto(abandonosRecientes());
  const altPenalty=getAltitudePenalty(race);
  const sel=cenaPosible(),geles=gelesPosibles();   // RC-98 (v119): solo lo que puedes pagar
  const bag=G.dropbagItems||[];
  const gastoNut=getNutritionCost(sel)||0, gastoGeles=geles*2;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('temporada')}Carrera · la noche antes</div>
    <div class="pz-titulo">La víspera</div>
    <p class="pz-sub">${esc(race.name)} · ${race.type}</p>
    <div class="pz-tarjeta pz-estado">
      ${animoHTML()}
      ${proximaTxt(G.proxima)?`<div class="pz-linea"><span class="pz-diag"><b>De estas semanas:</b> ${proximaTxt(G.proxima)}</span></div>`:''}
      ${rep?`<div class="pz-linea"><span class="pz-diag mas"><b>${rep.label}.</b> +${rep.statBonus.mental} Mental en esta carrera</span></div>`:''}
      ${abandon?`<div class="pz-linea"><span class="pz-diag ojo">${abandon}</span></div>`:''}
      ${altPenalty>0?`<div class="pz-linea"><span class="pz-diag ojo">${altitudTexto(altPenalty)}</span></div>`:''}
    </div>
    ${G.injuryType?`<div class="pz-tarjeta">
      <div class="injury-type" style="font-size:15px">${INJURY_TYPES[G.injuryType]?.label||'Lesión'}: llegas con molestias <button class="tip-btn" onclick="showTip('Tipos de lesión','${['tendinitis','rotura','fractura'].map(k=>`<strong>${INJURY_TYPES[k].label}</strong>: ${injuryBlockText(k)}.`).join('<br>')}<br><br>Lo que quita vuelve poco a poco. El <strong>fisio</strong> acorta las bajas y lo acelera. Casi siempre vienen de llevar mucha carga.')">ⓘ</button></div>
      <div class="pz-efectos" style="margin-top:4px">Sales con energía <span class="pz-num">${saleTocado()?.energy} %</span> · Piernas <span class="pz-num">${saleTocado()?.legs} %</span> · Hidratación <span class="pz-num">${saleTocado()?.hydration} %</span></div>
      ${hasFisio()?`<div class="pz-diag mas">Con el fisio duele menos.</div>`:'<div class="pz-diag menos">Sin fisio, lo notas entero. Mejor salir con calma.</div>'}
    </div>`:''}

    ${!G.injuryType&&[G.nextRaceEnergyStart,G.nextRaceLegsStart,G.nextRaceHydrationStart].some(x=>x!=null&&x<100)?`<div class="pz-tarjeta">
      <b>Aún no estás del todo</b><div class="pz-efectos" style="margin-top:4px">Sales como mucho con energía <span class="pz-num">${G.nextRaceEnergyStart??100} %</span> · piernas <span class="pz-num">${G.nextRaceLegsStart??100} %</span> · hidratación <span class="pz-num">${G.nextRaceHydrationStart??100} %</span>. La cena y la descarga suman algo.</div>
    </div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">La cena <button class="tip-btn" onclick="showTip('La cena','Decide la <strong>energía</strong> y las <strong>piernas</strong> con las que sales. La cena medida pide estar en el año 3 y tener un patrocinador de nutrición.<br><br>Si sales con una lesión, la energía de salida la marca ella, comas lo que comas.')">ⓘ</button></div>
    ${PRE_RACE_NUTRITION.map(n=>{
      const cost=getNutritionCost(n.id);
      let avail=isNutritionAvailable(n);if(avail.ok&&!puedePagar(cost))avail={ok:false,reason:'No te llega'};
      const isSel=sel===n.id;
      return `<div class="pz-opcion${isSel?' sel':''}${!avail.ok?' pz-bloqueado':''}" ${avail.ok?`onclick="setPreNutrition('${n.id}')"`:''}>
        <b>${n.label}</b><div class="pz-efectos">${n.desc}</div>
        ${!avail.ok?motivoHTML(avail.reason):''}
        <div class="pz-efectos" style="margin-top:4px">${n.energyBonus>0?`Energía <span class="pz-mas">+${n.energyBonus}</span>`:n.energyBonus<0?`Energía <span class="pz-menos">−${Math.abs(n.energyBonus)}</span>`:'Ni suma ni resta'}${n.legsBonus?` · Piernas <span class="pz-mas">+${n.legsBonus}</span>`:''}${cost>0?` · <span class="pz-num">${fmtEur(cost)}</span>`:''}</div>
      </div>`;}).join('')}

    ${isUltra?`
    <div class="pz-label" style="margin:14px 0 6px">Bolsa de vida <button class="tip-btn" onclick="showTip('Bolsa de vida','En las carreras de 40 km o más. Metes hasta <strong>dos cosas</strong> y te esperan en el avituallamiento del centro.<br><br>Cada una se usa <strong>una sola vez</strong>.')">ⓘ</button></div>
    <p class="pz-efectos" style="margin-bottom:8px">Dos cosas como mucho. Te esperan a mitad de carrera.</p>
    <div class="pz-tarjeta" style="padding:2px 14px">${DROPBAG_OPTIONS.map(d=>{
      const isSel=bag.includes(d.id);
      const maxed=!isSel&&bag.length>=2;
      return `<label class="pz-fila" style="cursor:${maxed?'default':'pointer'};${maxed?'color:var(--ink3)':''}"><input type="checkbox" class="pz-casilla" ${isSel?'checked':''} ${maxed?'disabled':''} onchange="toggleDropbag('${d.id}')"><span class="pz-fila-txt"><b>${d.label}</b><div class="pz-efectos">${d.desc}</div></span></label>`;}).join('')}</div>`:''}

    <div class="pz-label" style="margin:14px 0 6px">Geles en el bolsillo <button class="tip-btn" onclick="showTip('Geles en carrera','Se toman en cualquier tramo, sin esperar al avituallamiento.<br><br>Cada uno da <strong>+18 energía</strong> (+22 con un patrocinador de nutrición) y cuesta <strong>€2</strong>. Caben 5.<br><br>Por debajo de 20 km, con uno sobra. En las largas, se agradecen al final.')">ⓘ</button></div>
    <div class="pz-tarjeta" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <span class="pz-efectos">€2 cada uno · <span class="pz-mas">+${geles*18}</span> energía en total</span>
      <span class="pz-stepper"><button onclick="G.gelsCarried=${Math.max(0,geles-1)};render()" ${geles<=0?'disabled':''}>−</button><span class="pz-stepper-n">${geles}</span><button onclick="G.gelsCarried=${Math.min(5,geles+1)};render()" ${geles>=5||!puedePagar(gastoNut+(geles+1)*2)?'disabled':''}>+</button></span>
    </div>
    ${geles>0?`<div class="pz-diag" style="margin:-4px 0 12px">En carrera tendrás un botón para tomártelos.</div>`:''}

    <div class="pz-label" style="margin:14px 0 6px">Calentamiento <button class="tip-btn" onclick="showTip('Calentamiento','Veinte minutos antes de la salida: −5 de energía, y +4 Velocidad y +3 Subida toda la carrera.<br><br>Cuanto más larga es la carrera, más compensa.')">ⓘ</button></div>
    ${saleTocado()?`<div class="pz-tarjeta"><span class="pz-efectos">Con la lesión no puedes calentar: sales como sales.</span></div>`:`<label class="pz-tarjeta" style="display:flex;align-items:center;gap:12px;cursor:pointer">
      <span class="pz-fila-txt"><b>Calentar 20 minutos</b><div class="pz-efectos">Energía <span class="pz-menos">−5</span> · Velocidad <span class="pz-mas">+4</span> · Subida <span class="pz-mas">+3</span> durante la carrera</div>
        ${race.km>25?`<div class="pz-diag mas">En una carrera así de larga compensa</div>`:`<div class="pz-diag">En una tan corta se nota poco</div>`}</span>
      <input type="checkbox" class="pz-interruptor" ${G.warmedUp?'checked':''} onchange="G.warmedUp=this.checked;render()">
    </label>`}

    <div class="pz-tarjeta pz-estado"><div class="pz-linea"><span class="pz-fila-txt"><b>Lo que te gastas</b><div class="pz-efectos">Cena ${fmtEur(gastoNut)} · geles ${fmtEur(gastoGeles)}</div></span><span class="pz-num" style="font-size:20px">${fmtEur(-(gastoNut+gastoGeles))}</span></div></div>

    <p class="pz-efectos" style="margin:8px 0 0">Al confirmar ves el día que hace, y esto ya no se cambia.</p>
    <button class="pz-btn" style="margin-top:4px" onclick="goPreRace()">Confirmar y ver el día →</button>
  </div>`;
}
window.setPreNutrition=id=>{if(!puedePagar(getNutritionCost(id)))return;G.preRaceNutrition=id;render();};
window.toggleDropbag=id=>{
  if(!G.dropbagItems)G.dropbagItems=[];
  const idx=G.dropbagItems.indexOf(id);
  if(idx>=0)G.dropbagItems.splice(idx,1);
  else if(G.dropbagItems.length<2)G.dropbagItems.push(id);
  render();
};

// ══════════════════════════════════════
//  CONDICIÓN DEL DÍA DE CARRERA
// ══════════════════════════════════════
// Paso 6 de la dirección visual (2026-10-30): tipo Lista, como el calendario, con las ya
// corridas marcadas y sin poder tocarlas. Sin hex.
function renderMidSeasonCalendar(){
  const el=$main();
  // Hechas son las que quedan detrás en el calendario, se corrieran o no (v119)
  const doneIds=G.selectedRaces.slice(0,G.currentRaceIdx+1).map(r=>r.id);
  const selIds=G.selectedRaces.map(r=>r.id);
  const spent=G.selectedRaces.reduce((a,r)=>a+r.cost,0);
  const canAccess=canAccessRace;   // DS08 (v95)
  const qLabel=TRIMESTRES;
  function raceRow(r){
    const isDone=doneIds.includes(r.id),pasada=!isDone&&!carreraPorDelante(r);
    const isSel=selIds.includes(r.id);
    const locked=!canAccess(r);
    const cost=costeCarrera(r),noMoney=!isSel&&(spent+cost>G.money);
    if(isDone)return `<div class="pz-fila" style="color:var(--ink3);border-top:1px solid var(--line);border-bottom:none"><input type="checkbox" class="pz-casilla" checked disabled tabindex="-1" aria-hidden="true"><span class="pz-fila-txt"><s>${esc(r.name)}</s><div class="pz-efectos">${r.monthName} · ya pasó</div></span><span class="pz-diag mas">hecha</span></div>`;
    const clic=isSel||!(locked||pasada||noMoney);
    return `<div class="pz-fila${clic?'':' pz-bloqueado'}" style="cursor:${clic?'pointer':'default'};align-items:flex-start;border:none;border-top:1px solid var(--line)" ${clic?`onclick="toggleRaceMid('${r.id}')"`:''}>
      <input type="checkbox" class="pz-casilla" style="pointer-events:none;margin-top:2px" ${isSel?'checked':''} ${clic?'':'disabled'} tabindex="-1" aria-hidden="true">
      <span class="pz-fila-txt"><span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap"><b>${esc(r.name)}</b>${nivelTag(r.tier)}${inviteBadge(r)}</span>
        <div class="pz-efectos">${dondeEs(r)}${r.monthName} · ${r.type} · ${raceDesnivel(r)}</div>
        ${isSel?'':pasada?motivoHTML('Ya ha pasado este año'):locked?motivoHTML(r.zegamaSpecial?'Invitan a los 20 primeros del ranking, o a quien haya bajado allí de 4 h 20 min':'Pide estar entre los '+r.reqRanking+' primeros del ranking'):noMoney?motivoHTML('No te llega'):''}</span>
      <span style="text-align:right"><div class="pz-num">${fmtEur(premioMax(r))}</div><div class="pz-efectos">${cost>0?'€'+cost+' inscr.':'sin inscripción'}</div></span>
    </div>${botonRecorrido(r)}`;
  }
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('calendario')}Carrera · a mitad de temporada</div>
    <div class="pz-titulo">Cambiar el calendario</div>
    <p class="pz-sub">Solo se tocan las de los meses que quedan.</p>
    ${ESCENA.espana(G.openQuarters?.mid||[])}
    ${QUARTERS.map(q=>{
      const specRaces=getSpecRaces().filter(r=>r.quarter===q.n);
      const races=carrerasDelAnio().filter(r=>r.quarter===q.n&&!specRaces.includes(r));
      const allQ=[...races,...specRaces];
      const qSel=allQ.filter(r=>selIds.includes(r.id)).length;
      const qDone=allQ.filter(r=>doneIds.includes(r.id)).length;
      const isOpen=(G.openQuarters?.mid||[]).includes(q.n);
      return `<div class="pz-tarjeta" style="padding:0;overflow:hidden">
        <div class="pz-fila navega" style="padding:12px 14px;border:none;${qSel>0?'box-shadow:inset 3px 0 0 var(--acc)':''}" onclick="toggleQMid(${q.n})">
          <span class="pz-fila-txt"><b>${qLabel[q.n]}</b> <span class="pz-efectos">· ${q.months}</span></span>
          <span class="pz-efectos">${qDone>0?qDone+' hecha'+(qDone>1?'s':''):''}${qDone>0&&qSel>qDone?' · ':''}${qSel>qDone?(qSel-qDone)+' pendiente'+(qSel-qDone>1?'s':''):''}</span>
        </div>
        ${isOpen?`<div style="padding:0 14px 8px" onclick="event.stopPropagation()">
          ${races.map(r=>raceRow(r)).join('')}
          ${specRaces.length>0?`<div class="pz-label" style="padding:10px 0 2px">★ Específicas de tu especialidad</div>${specRaces.map(r=>raceRow(r)).join('')}`:''}
        </div>`:''}
      </div>`;}).join('')}
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:14px">
      <button class="pz-btn sec" onclick="G.screen='betweenManage';render()">← Volver</button>
      <button class="pz-btn" onclick="afterRace()">Confirmar →</button>
    </div>
  </div>`;
}

window.toggleQMid=q=>{
  if(!G.openQuarters)G.openQuarters={cal:[],mid:[],tab:[]};
  const arr=G.openQuarters.mid;
  const idx=arr.indexOf(q);
  if(idx>=0)arr.splice(idx,1);else arr.push(q);
  render();
};

// RC-46 (v119): dejaba añadir un mes ya pasado, que se colaba delante de la recién corrida: esa se corría dos
// veces y la nueva, ninguna. Y las de tu especialidad no respondían al toque.
window.toggleRaceMid=id=>{
  if(!quitaCarrera(id)){
    const race=carrerasDelAnio().find(r=>r.id===id);if(!race||!canAccessRace(race))return;
    const no=apuntaCarrera(race);if(no){showToast(no);return;}
  }
  render();
};

// ── CIRCUITS ───────────────────────────
// Paso 6 de la dirección visual (2026-10-30): tipo Lista; los puntos de liga como cifra, no
// como color. Sin hex (el color propio de cada circuito ya no se usa).
function renderCircuits(){
  const el=$main();
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-carrera">${icono('reputacion')}Carrera · ligas</div>
    <div class="pz-titulo">Circuitos y ligas</div>
    <p class="pz-sub">Tres carreras, una clasificación y un premio al cerrar el año. Ganar da ${circuitPoints(1,15)} puntos; el segundo, ${circuitPoints(2,15)}; el tercero, ${circuitPoints(3,15)}; hasta el quinto, ${circuitPoints(5,15)}.</p>
    ${CIRCUITS_DB.map(c=>{
      const joined=G.joinedCircuits.includes(c.id);
      const locked=c.reqRanking&&G.ranking>c.reqRanking;
      const pts=G.circuitPoints[c.id]||0;
      const rs=c.raceIds.map(id=>RACES_DB.find(x=>x.id===id));
      // RC-128 (v121): dejaba unirse sin decir que con las que puedes correr no llegas
      const abiertas=rs.filter(canAccessRace).length,tope=abiertas*circuitPoints(1,15);
      const pct=Math.min(100,Math.round(pts/c.pointsForPrize*100));
      return `<div class="pz-opcion${joined?' sel':''}${locked?' pz-bloqueado':''}" ${locked?'':`onclick="toggleCircuit('${c.id}')"`}>
        <b>${c.name}</b>${joined?' <span class="pz-chip mas" style="margin:0 0 0 4px">Unido</span>':''}
        <div class="pz-efectos">${c.desc}</div>
        ${locked?motivoHTML('Pide estar entre los '+c.reqRanking+' primeros del ranking'):''}
        <div class="pz-efectos" style="margin-top:6px">Carreras: ${rs.map(r=>esc(r.name)+(canAccessRace(r)?'':` (para los ${r.reqRanking} primeros del ranking)`)).join(' · ')}</div>
        <div class="pz-efectos">Premio, con ${c.pointsForPrize} puntos: ${c.prize}.</div>
        ${temporadaEmpezada()||abiertas===rs.length?'':`<div class="pz-diag ${tope<c.pointsForPrize?'ojo':''}">Hoy puedes correr ${abiertas} de las ${rs.length}: ${tope} puntos como mucho.${tope<c.pointsForPrize?' Para el premio tienes que subir en el ranking durante el año.':''}</div>`}
        ${joined?`<div style="display:flex;justify-content:space-between;margin:8px 0 4px" class="pz-efectos"><span>Puntos</span><span class="pz-num" style="color:var(--ink)">${pts} / ${c.pointsForPrize}</span></div>
        <div class="pz-barra"><div class="pz-relleno" style="width:${pct}%;background:var(--carrera)"></div></div>`:''}
      </div>`;}).join('')}
    <button class="pz-btn sec" style="margin-top:8px" onclick="G.screen='seasonStart';autoSave();render()">← Volver</button>
  </div>`;
}
window.toggleCircuit=id=>{
  if(temporadaEmpezada()){showToast('Con la temporada empezada no se cambian las ligas');return;}
  const idx=G.joinedCircuits.indexOf(id);
  if(idx>=0)G.joinedCircuits.splice(idx,1);
  else G.joinedCircuits.push(id);
  render();
};

// ── FAME TAB ───────────────────────────
function renderFameTab(){
  const el=$main();
  const f=G.followers||0;
  const level=fameLevel();
  const nextLevel=FAME_THRESHOLDS.find(t=>t.followers>f),ventajas=ventajasFama(nivelesFama());
  const availH=availableFameHours();
  const hasRecentRace=G.raceResults.length>0;
  const hasSponsor=Object.values(G.sponsors).some(Boolean);
  // Paso 6 de la dirección visual (2026-10-30): pestaña Reputación, tipo Lista (§ 7): las
  // acciones en filas con coste, seguidores, usos y el motivo si no se puede. Sin hex.
  const repH=fameHoursYear();
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-gente">${icono('reputacion')}Gente</div>
    <div class="pz-titulo">Seguidores</div>
    <p class="pz-sub">${esc(G.runner.name||'Corredor')}</p>
    <div class="pz-tarjeta">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div><div class="pz-label">Tienes</div><div class="pz-num" style="font-size:28px">${fmtMiles(f)}</div></div>
        <div><div class="pz-label">Eres</div><div style="font-weight:600;font-size:16px">${level?level.label:'Nadie, de momento'}</div></div>
      </div>
      <div class="pz-barra" style="margin:10px 0 6px"><div class="pz-relleno" style="width:${nextLevel?Math.min(100,Math.round(f/nextLevel.followers*100)):100}%;background:var(--gente)"></div></div>
      ${nextLevel?`<div class="pz-efectos">Lo siguiente, <b>${nextLevel.label}</b>: faltan <span class="pz-num">${fmtMiles(nextLevel.followers-f)}</span> seguidores${nextLevel.frase?'':'. '+ventajasFama([nextLevel]).join('. ')}.</div>`:''}
      ${ventajas.length?`<div class="pz-label" style="margin:10px 0 4px">Lo que te da</div>${ventajas.map(v=>`<div class="pz-diag${level.frase?'':' mas'}">${v}</div>`).join('')}`:''}
    </div>
    <div class="pz-tarjeta pz-estado">
      ${(()=>{const r=recorteSeguidores();return r&&r.pierde>0&&!esUltimaTemporada()?`<div class="pz-linea"><span class="pz-diag ojo">Al cerrar el año se irán ${fmtMiles(r.pierde)} seguidores (el ${r.pct} %)${r.causa==='no_races'?' si no acabas ninguna carrera':': no has hecho ninguna acción. Con una basta'}.</span></div>`:'';})()}
      <div class="pz-linea"><span class="pz-fila-txt">Horas libres<div class="pz-efectos">Lo que dejan libre el trabajo y el entreno, de media en los cuatro trimestres: ${repH} h · usadas ${G.fameHoursUsed||0} h</div></span><span class="pz-num ${availH<=2?'pz-menos':availH<=5?'pz-ojo':''}" style="font-size:20px;white-space:nowrap">${availH} h</span></div>
      ${availH<=2?`<div class="pz-linea"><span class="pz-diag ojo">Pocas horas libres. Salen de trabajar menos, de las vacaciones o de un bloque de entreno más corto.</span></div>`:''}
    </div>
    ${(G.repInvitations||[]).length>0?`<div class="pz-label" style="margin:14px 0 6px">Invitaciones esta temporada</div>
      <div class="pz-tarjeta" style="padding:2px 14px">${G.repInvitations.map(r=>{const ya=G.selectedRaces.some(s=>s.id===r.id),pasada=!ya&&!carreraPorDelante(r);
        return `<div class="pz-fila"><span class="pz-fila-txt"><b>${esc(r.name)}</b><div class="pz-efectos">${TIER_LABEL_RACE[r.tier]||''} · ${r.monthName||''} · ${costeCarrera(r)>0?'inscripción €'+costeCarrera(r):'sin inscripción'}${r.inviteType==='liga'?' · premio de liga':''}</div>${pasada?motivoHTML('Ya ha pasado este año'):''}</span>${ya?'<span class="pz-diag mas">En tu calendario</span>':pasada?'':`<button class="pz-btn sec" style="width:auto;padding:6px 12px" onclick="addRepInvitation('${r.id}')">Añadir</button>`}</div>`;}).join('')}</div>`:''}
    <div class="pz-label" style="margin:14px 0 6px">Acciones</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
    ${FAME_ACTIONS.map(a=>{
      const done=G.fameActionsThisSeason[a.id]||0;
      const onCooldown=done>=a.cooldown;
      const noHours=availH<a.hours;
      const noSponsor=a.reqSponsor&&!hasSponsor;
      const noRace=a.reqLastRace&&!hasRecentRace;
      const caro=!puedePagar(a.cost);
      const disabled=onCooldown||noHours||noSponsor||noRace||caro;
      const reason=onCooldown?'Este año, ni una más':noSponsor?'Necesitas un patrocinador':noRace?'Primero, corre alguna carrera':noHours?'No te quedan horas':caro?'No te llega':'';
      return `<div class="pz-fila${disabled?'':' navega'}" style="align-items:flex-start;${disabled?'color:var(--ink3)':'cursor:pointer'}" ${disabled?'':`onclick="doFameAction('${a.id}')"`}>
        ${icono(a.icon)}
        <span class="pz-fila-txt"><b>${a.label}</b><div class="pz-efectos">${a.desc}</div>
          <div class="pz-efectos">${a.hours} h · <span class="pz-mas">+${a.followers}</span> seguidores${a.income?` · <span class="pz-mas">+${fmtEur(a.income)}</span>`:''}${a.cost?` · <span class="pz-menos">−${fmtEur(a.cost)}</span>`:''} · ${done} de ${a.cooldown} este año</div>
          ${reason?motivoHTML(reason):''}</span>
      </div>`;}).join('')}
    </div>
  </div>`;
}
window.doFameAction=id=>{
  const a=FAME_ACTIONS.find(x=>x.id===id);if(!a)return;
  const availH=availableFameHours();
  if(availH<a.hours){showToast('No te quedan horas');return;}
  if(!puedePagar(a.cost)){showToast('No te llega');return;}
  G.money-=a.cost;   // RC-86 (v121): la carrera solidaria llevaba €30 en los datos y no los cobraba
  G.fameHoursUsed=(G.fameHoursUsed||0)+a.hours;
  addFollowers(a.followers);
  G.fameActionsThisSeason[id]=(G.fameActionsThisSeason[id]||0)+1;
  if(a.income)G.money+=a.income;
  if(a.statBonus)Object.entries(a.statBonus).forEach(([k,v])=>{G.runner.stats[k]=Math.min(100,(G.runner.stats[k]||0)+v);});
  showToast('+'+fmtMiles(a.followers)+' seguidores');
  checkFollowerThresholds();
  render();
};
window.addRepInvitation=id=>{
  const inv=(G.repInvitations||[]).find(r=>r.id===id);
  if(!inv)return;
  // RC-129 (v119): iba al final del año aunque fuera de marzo, sin mirar el dinero, y ya no se podía quitar.
  // La invitación sigue siendo tuya: la carrera se quita y se vuelve a poner desde el calendario.
  const no=apuntaCarrera(inv);if(no){showToast(no);return;}
  showToast(inv.name+', al calendario');
  autoSave();render();
};
// ── BETWEEN RACE MANAGEMENT ────────────
// ── CLUB SETUP ─────────────────────────
function renderBetweenManage(){
  const el=$main();
  const load=getBodyLoad();
  const lt=getLoadThresholdsByMode();
  const nextRace=G.selectedRaces[G.currentRaceIdx+1];   // RC-45 (v119): el índice sube en afterRace()
  const hasFisioContract=G.spending.fisio||G.club?.hasFisio;
  const FISIO_OPTIONS=[
    {id:'session',label:'Sesión de fisio',cost:40,loadRedux:15,desc:'Media hora en la camilla'},
    {id:'massage',label:'Masaje',cost:25,loadRedux:8,desc:'Más barato, y se nota menos'},
    {id:'rest',label:'Estirar en casa',cost:0,loadRedux:5,desc:'Una esterilla y media hora'},
  ];
  // Paso 6 de la dirección visual (2026-10-30): tipo Decisión, referencia «Entreno»: la
  // recuperación como opciones y «otras opciones» como navegación en lista. Sin hex.
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-cuerpo">${icono('corredor')}Cuerpo · ${Math.min(G.currentRaceIdx+1,G.selectedRaces.length)} de ${G.selectedRaces.length} carreras</div>
    <div class="pz-titulo">Entre carreras</div>
    <p class="pz-sub">${nextRace?'Próxima: '+esc(nextRace.name)+' · '+nextRace.monthName:'No quedan carreras este año'}</p>
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea" style="display:block">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px"><span class="pz-label">Carga</span><span class="pz-num ${load>=lt.warningLevel2?'pz-menos':load>=lt.warningLevel1?'pz-ojo':''}" style="font-size:18px">${load} %</span></div>
        <div class="pz-barra"><div class="pz-relleno${load>=lt.warningLevel2?' menos':load>=lt.warningLevel1?' ojo':''}" style="width:${Math.min(100,load)}%"></div><div class="pz-umbral" style="left:${lt.warningLevel2}%"></div></div>
      </div>
      ${load>=lt.warningLevel2?`<div class="pz-linea"><span class="pz-diag menos">Llevas mucha carga. Conviene quitarte algo antes de la próxima.</span></div>`:
        load>=lt.warningLevel1?`<div class="pz-linea"><span class="pz-diag ojo">Empiezas a llevar carga. Una sesión vendría bien.</span></div>`:''}
      ${animoHTML()}
      ${hasFisioContract?(()=>{const cov=Math.round((1-fisioInjuryMult(load))*100);const sat=load>=lt.warningLevel1;
        return `<div class="pz-linea"><span class="pz-diag ${sat?'ojo':'mas'}">Tu fisio te quita hoy un <b>${cov} %</b> del riesgo de lesión. ${sat?'Con tanta carga no da abasto: una sesión más la baja.':'Estas sesiones van aparte.'}</span></div>`;})():''}
    </div>
    ${fichaHTML('cl_animo')}
    ${debtPanel()}
    <div class="pz-label" style="margin:14px 0 6px">Recuperación</div>
    ${FISIO_OPTIONS.map(o=>{
      const cantAfford=o.cost>0&&o.cost>G.money;
      const alreadyUsed=!!G._recoveryUsed;
      const disabled=cantAfford||alreadyUsed;
      const reason=alreadyUsed?'Una por carrera: ya la has usado':cantAfford?'No te llega':'';
      return `<div class="pz-opcion${disabled?' pz-bloqueado':''}" ${disabled?'':`onclick="doRecovery('${o.id}')"`}>
        <span style="float:right;text-align:right">${o.cost>0?`<span class="pz-num">${fmtEur(o.cost)}</span>`:'<span class="pz-efectos">Gratis</span>'}</span>
        <b>${o.label}</b><div class="pz-efectos">${o.desc} · carga <span class="pz-mas">−${o.loadRedux} %</span></div>
        ${reason?motivoHTML(reason):''}
      </div>`;}).join('')}
    <div class="pz-label" style="margin:14px 0 6px">Otras opciones</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      <div class="pz-fila navega" onclick="G.screen='midSeasonCalendar';render()">${icono('calendario')}<span class="pz-fila-txt"><b>Cambiar el calendario</b><div class="pz-efectos">Las carreras que quedan</div></span></div>
      <div class="pz-fila navega" onclick="abrirClub()">${icono('personas')}<span class="pz-fila-txt"><b>${G.club&&G.club.id!=='none'?'Club: '+esc(G.club.name):'Unirse a un club'}</b><div class="pz-efectos">${G.club&&G.club.id!=='none'?'Ver cómo te va o cambiar':'Ahora corres sin club'}</div></span></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px">
      ${G._raceResult?`<button class="pz-btn sec" onclick="G.screen='raceResult';render()">← Ver la carrera</button>`:'<div></div>'}
      <button class="pz-btn" onclick="afterRace()">${nextRace?'Siguiente carrera →':'Cerrar la temporada →'}</button>
    </div>
  </div>`;
}
window.doRecovery=id=>{
  if(G._recoveryUsed){showToast('Una por carrera: ya la has usado');return;}
  const opts={session:{cost:40,loadRedux:15},massage:{cost:25,loadRedux:8},rest:{cost:0,loadRedux:5}};
  const o=opts[id];if(!o)return;
  if(o.cost>G.money){showToast('No te llega');return;}
  G.money-=o.cost;
  G.bodyLoad=Math.max(0,G.bodyLoad-o.loadRedux);
  G._recoveryUsed=true;
  const _rec=recoverInjurySequel(INJURY_SEQUEL_RECOVERY[id]);   // v96: también recupera secuela de lesión
  showToast(`Carga −${o.loadRedux} %${o.cost>0?' · −€'+o.cost:''}${_rec?' · recuperas '+_rec+' de lo que quitó la lesión':''}`);
  render();
};
// Paso 6: pantalla puente con un evento entre carreras; tipo Evento (tarjeta de momento).
function renderBetweenRace(){
  const el=$main();const ev=G.pendingEvent;
  if(!ev){goNextRace();return;}
  el.innerHTML=`<div class="pz"><div class="pz-tarjeta">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="pz-etiqueta acento" style="margin:0">Entre carreras</span><span class="pz-efectos">${animoFrase().txt}</span></div>
    <div class="pz-titulo" style="font-size:22px;margin-top:8px">${ev.title}</div>
    <p class="pz-sub" style="color:var(--ink);line-height:1.6">${ev.desc}</p>
    ${ev.choices.map((c,i)=>{const caro=!puedePagar(c.cost||0);return `<button class="pz-opcion${caro?' pz-bloqueado':''}" ${caro?'disabled':''} onclick="handleEv('${ev.id}',${i})">${opcionHTML(c.text)}${caro?motivoHTML('No te llega'):''}</button>`;}).join('')}
  </div></div>`;
}

// ══════════════════════════════════════
//  ACCIONES
// ══════════════════════════════════════
window.selSpec=id=>{G.runner.specialty=id;G.runner.stats=applyAgeToStats({...SPEC_STATS[id]},G.runner.age||25);render();};
window.setWorkQ=(q,pct)=>{
  if(!WORK_OPTIONS.some(o=>o.pct===pct)||temporadaEmpezada())return;   // RC-50 (v119)
  setWorkPct(pct,q); // T22 (v89): un solo camino de escritura
  render();
};
window.doStart=()=>{
  if(!(G.runner.name||'').trim())G.runner.name='Corredor';
  G.runner.stats=applyAgeToStats({...SPEC_STATS[G.runner.specialty]},G.runner.age||25);
  G.money=G.yearStartMoney=modeCfg().startMoney;
  G.activeTab='game';
  if(G.gameMode==='expres'){
    // Exprés: sin jornada laboral, va al flujo exprés
    G.workByQuarter={1:60,2:60,3:60,4:60};G.workPct=60; // T22 (v89)
    G._expressSponsorPool=null;
    G.screen='expresSeasonStart';
  } else {
    G.screen='workSetup';
  }
  // H1 (v95): la partida no se guardaba hasta terminar la primera carrera. Recargar
  // durante la preparación (jornada, calendario, patrocinios, entrenamiento) la
  // devolvía al principio. Ahora cada paso adelante autoguarda.
  autoSave();
  render();
};
window.toggleRace=id=>{
  if(temporadaEmpezada()){showToast('Con la temporada empezada, el calendario se cambia entre carreras');return;}   // RC-50 (v119)
  if(!quitaCarrera(id)){
    const race=carrerasDelAnio().find(r=>r.id===id);if(!race)return;
    const no=apuntaCarrera(race);if(no){showToast(no);return;}
  }
  render();
};
window.selectYearObjective=(objId)=>{
  const o=SEASON_OBJECTIVES.find(x=>x.id===objId);
  if(!o||temporadaEmpezada()||objetivoYaHecho(o))return;
  G.yearObjective=objId;
  G._yearObjectiveRewardPaid=false;
  showToast(`Objetivo elegido: ${SEASON_OBJECTIVES.find(o=>o.id===objId)?.label||''}`);
  autoSave();
  render();
};

window.selectSponsor=(cat,spId)=>{
  const sp=SPONSORS_DB.find(s=>s.id===spId);
  if(!sp||sponsorNo(sp))return;
  const cur=G.sponsors[cat];
  if(cur){
    if(cur.id===spId){showToast('Ya es tu patrocinador');return;}
    showToast(`Primero rompe el contrato con ${cur.name}`);return;
  }
  if(!G._pendingSponsors)G._pendingSponsors={};
  // Toggle: si ya está pendiente lo deselecciona, si no lo selecciona
  if(G._pendingSponsors[cat]?.id===spId){
    delete G._pendingSponsors[cat];
  } else {
    G._pendingSponsors[cat]={...sp};
  }
  render();
};
// Una sola firma para Clásico y Exprés: cuenta contratos y renovaciones (RC-33, v126)
function firmaSponsor(cat,sp){
  G.sponsors[cat]=sp;G._sponsorsFirmados=(G._sponsorsFirmados||0)+1;
  const antes=(G.sponsorsAcabados||{})[sp.id];
  if(antes&&antes>=G.year-1)G._sponsorRenewals=(G._sponsorRenewals||0)+1;
}
window.confirmSponsors=()=>{
  if(!G._pendingSponsors)return;
  if(temporadaEmpezada()){G._pendingSponsors={};showToast('Los contratos se firman antes de empezar la temporada');render();return;}   // RC-50 (v119)
  let count=0;
  Object.entries(G._pendingSponsors).forEach(([cat,sp])=>{
    if(!G.sponsors[cat]){
      firmaSponsor(cat,{...sp});
      count++;
    }
  });
  G._pendingSponsors={};
  if(count>0)showToast(count>1?`${count} contratos firmados`:'Contrato firmado');
  autoSave();render();
};
window.breakSponsorContract=(cat)=>{
  const sp=G.sponsors[cat];
  if(!sp)return;
  const totalValue=sp.salary*sp.duration;
  const penaltyAmount=Math.round(totalValue*0.4);
  const llega=puedePagar(penaltyAmount);
  pregunta({titulo:`¿Romper el contrato con ${sp.name}?`,
    html:`Le ${sp.duration===1?'queda <strong>1 temporada</strong>':`quedan <strong>${sp.duration} temporadas</strong>`}, que valen <strong>${fmtEur(totalValue)}</strong>.
      Penalización (40 %): <strong style="color:var(--neg)">−${fmtEur(penaltyAmount)}</strong>
      Pierdes <strong>${esc(sp.bonus)}</strong> y lo que te quedaba por cobrar.`,
    boton:llega?'Romper: €'+penaltyAmount:'No te llega: €'+penaltyAmount,bloqueado:!llega},()=>confirmBreakSponsor(cat));
};
window.confirmBreakSponsor=(cat)=>{
  const sp=G.sponsors[cat];
  if(!sp)return;
  const totalValue=sp.salary*sp.duration;
  const penaltyAmount=Math.round(totalValue*0.4);
  if(!puedePagar(penaltyAmount)){showToast('No te llega para romper el contrato');render();return;}   // RC-98 (v119)
  G.money-=penaltyAmount;
  const spName=sp.name;
  G.sponsors[cat]=null;
  G._sponsorBreaks=(G._sponsorBreaks||0)+1;   // tracking logro 'joke_fire_sponsor'
  showToast(`Rompes con ${spName}. −${fmtEur(penaltyAmount)}`);
  checkAndUnlockAchievements();
  autoSave();
  render();
};
// Entreno trimestral (2026-11-01): elige el bloque de un trimestre y abre el siguiente por elegir.
window.selectTraining=(q,id)=>{
  const b=TRAINING_BLOCKS.find(x=>x.id===id);
  if(!b||trainingQuarterLocked(q))return;
  if(!G.trainingPlan)G.trainingPlan={1:null,2:null,3:null,4:null};
  G.trainingPlan[q]=id;
  if(b.flavor&&b.flavor.length)showToast(b.flavor[Math.floor(Math.random()*b.flavor.length)]);
  trainingOpenQ=null;
  autoSave();render();
};
window.toggleNR=()=>pliega('nr-panel');
window.doStartRaces=()=>{
  if(!trainingPlanComplete())return;
  // v96: con la temporada ya empezada esto no es empezar, es volver a la pantalla
  // de entrenamiento a mitad de temporada —el evento «cambiar bloque» lleva ahí, y
  // hasta v95 también el cambio de modo del solapamiento—. Vaciar raceResults y
  // currentRaceIdx repetía las carreras ya corridas y las duplicaba en careerHistory.
  if(G.raceResults.length>0||G.currentRaceIdx>0){goNextRace();autoSave();return;}
  G.raceResults=[];G.currentRaceIdx=0;G.seasonPhase=1;
  resetRaceFlags();
  if(G.selectedRaces.length===0){
    endSeasonRaces('seasonBalance'); // T25 (v89)
  } else {
    G.screen='preRacePrep';
  }
  autoSave();   // H1 (v95)
  render();
};

// ── Calcula costes y multiplicador de tiempo para un ritmo ──
// 5b: Mejora marginal decreciente por encima del techo suave según modo
function statCapMult(currentVal){
  const softCap={facil:90,medio:85,dificil:80,hardcore:75,expres:85}[G.gameMode||'medio']||75;
  if(currentVal<softCap)return 1.0;
  return Math.max(0.05,1.0-(currentVal-softCap)*0.09);
}
// T25 (v89): esta función no era idempotente y se llamaba desde CINCO sitios,
// uno de ellos renderPreRace() — una función de render. Cualquier repintado con
// el índice de carrera fuera de rango reaplicaba el bloque entero.
// Entreno trimestral (2026-11-01): al cerrar la temporada suma los trimestres que
// queden (siempre el Q4; los demás los suma initRace() al cambiar de trimestre).
// Cada trimestre se marca en G.trainingApplied, así que llamarla otra vez no hace nada.
function applyTraining(){
  if(!QUARTERS.some(q=>trainingBlockOf(q.n)))return;
  if(QUARTERS.every(q=>G.trainingApplied?.[q.n]))return;
  QUARTERS.forEach(q=>applyQuarterBlock(q.n));
  G.trainingEff=1.0;
  generateMonthlyEvents();
}

// H19 (v95): cobraba el coste en G.money al activarlo y el balance lo volvía a
// restar en ese mismo cierre, así que el primer año se pagaba dos veces (y
// desactivarlo devolvía dinero en cualquier momento). Ahora solo lo cobra
// seasonYearNet(), por adelantado, y no deja contratar si eso te lleva a números
// rojos: endeudarse comprando sigue sin estar permitido (T29). Con la jornada
// forzosa tampoco: la crisis acaba de cancelar el staff.
// RC-83 (v121): el entrenador del Club Élite no entrenaba. Ahora sí, así que pagar otro aparte no suma nada
function loPoneElClub(id){return id==='fisio'?!!G.club?.hasFisio:id==='entrenador'?!!G.club?.hasEntrenador:false;}
window.toggleSpend=id=>{
  if(G.spending[id]){G.spending[id]=false;render();return;}
  if(loPoneElClub(id)){showToast('Ya lo pone tu club');return;}
  if(G.forcedFullTime){showToast('Con deuda no puedes contratar a nadie');return;}
  const cost=(STAFF_COSTS[id]||0)*12;
  if(cost>(G.money||0)+seasonYearNet()){avisa('No te llega','Contratarlo te dejaría en números rojos al cerrar la temporada.');return;}
  G.spending[id]=true;
  render();
};

// T04 (v82): aquí había un G.currentRaceIdx++ propio ANTES de llamar a
// afterRace(), que incrementa por su cuenta. Con el incremento que afterRace()
// ya había hecho al registrar la baja, cada lesión avanzaba el índice tres
// veces en lugar de dos y una carrera del calendario se evaporaba: no se corría,
// no se registraba y no aparecía en ningún sitio, con la inscripción ya pagada.
// Traza con [A,B,C,D] y lesión de 2 carreras al terminar A: se marcaba B de baja,
// luego D, y C desaparecía. afterRace() se basta para todo — avanza el índice,
// comprueba fin de temporada y decide la pantalla siguiente.
window.skipInjuredRace=()=>{ afterRace(); };

window.handleEv=(evId,choiceIdx)=>{
  const ev=G.pendingEvent;if(!ev)return goNextRace();
  // T35 (v88): choiceIdx fuera de rango → TypeError al leer .effect
  const choice=(Array.isArray(ev.choices)?ev.choices:[])[choiceIdx];
  if(!choice){G.pendingEvent=null;return goNextRace();}
  if(!puedePagar(choice.cost||0)){showToast('No te llega');return;}   // RC-98 (v119)
  G.money-=choice.cost||0;
  if(!choice.effect){   // v137: lo que hace va en sus campos
    const cuenta=aplicaEntre(choice);
    G.pendingEvent=null;
    if(cuenta)avisa(ev.title,cuenta);
    if(G.gameMode==='expres'){G.screen='expresPrep';autoSave();render();}else goNextRace();
    return;
  }
  if(ev.id==='extreme_weather')G.extremeForecast=true;   // lo anunciado se cumple, elijas lo que elijas (v119)
  switch(choice.effect){
    case'skip':G.skipNext=true;break;case'legs_penalty':G.legsPenalty=true;break;
    case'train_emergency':G.trainingEff=Math.min(G.trainingEff,0.8);break;
    case'train_penalty':G.trainingEff=Math.min(G.trainingEff,0.65);G.bodyLoad=Math.max(0,(G.bodyLoad||0)-8);break;
    case'special_train':G.specialPrep=true;break;   // RC-20 (v119): se nota en la salida (initRace)
    case'change_block':G.pendingEvent=null;G.screen='training';render();return;
    // T109 + T110 (v93) — la misma línea escondía dos bugs.
    // T109: `extras[0]` con RACES_DB ordenado por mes es SIEMPRE la carrera del
    // mes libre más temprano (casi siempre `pinar`, enero). La «invitación
    // especial» ofrecía la misma carrera en todas las partidas.
    // T110: `splice(G.currentRaceIdx,0,…)` inserta EN el índice actual, y
    // goNextRace() no incrementa currentRaceIdx — ya apunta a la carrera que
    // ibas a correr. Resultado: la extra se colaba delante y desplazaba la
    // carrera para la que ya te habías preparado.
    // Ahora: sorteo entre las que aún caben en lo que queda de temporada e
    // inserción por MES, detrás de la actual. Se excluye la Harrigorri
    // (`zegamaSpecial`): tiene su propia vía de clasificación (G.zegamaQual) y
    // regalarla en un evento aleatorio se saltaría ese sistema entero.
    case'add_race':{
      const mesActual=G.selectedRaces[G.currentRaceIdx]?.month??0;
      const extras=RACES_DB.filter(r=>!r.zegamaSpecial&&r.month>mesActual
        &&!G.selectedRaces.find(s=>s.id===r.id));
      if(extras.length>0){
        const nueva={...shuffle(extras)[0],_invite:true,cost:0};   // RC-21 (v119): la plaza es gratis de verdad.   // NOTA-04 (v96): para distinguirla en los calendarios
        let i=G.currentRaceIdx+1;
        while(i<G.selectedRaces.length&&G.selectedRaces[i].month<=nueva.month)i++;
        G.selectedRaces.splice(i,0,nueva);
      }else{
        // DS11 (v95): sin carreras libres, aceptar no hacía nada y no lo decía.
        showToast('No quedan carreras libres: la invitación se queda en nada');
      }
      break;
    }
    default:break;
  }
  G.pendingEvent=null;goNextRace();
};
