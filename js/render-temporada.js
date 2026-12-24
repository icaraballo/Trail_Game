// ═══════════════════════════════════════════════════════════════════════════
//  RENDER · CIERRE DE TEMPORADA Y ARCO NARRATIVO
// ═══════════════════════════════════════════════════════════════════════════
// T53 (v92) · tercera de las tres piezas de render.js. Ver render-core.js.
//
// Lo que ocurre cuando una temporada se acaba y la carrera deportiva avanza:
//   · el balance de temporada, sus gráficas y doNextYear()
//   · envejecimiento, degradación, retirada y retirada de rivales
//   · la deuda y el final de partida por quiebra
//   · el arco de Carrera de Vida: oferta de atleta, salto a Entrenador, oferta
//     de club, el hub de solapamiento y el diario
//
// Es la parte que menos se toca y la que más historia tiene, por eso va suelta.

// ── SEASON BALANCE ─────────────────────
function renderSeasonBalance(){
  const el=$main();
  // La misma cuenta que se liquida al cerrar (cuentaAnual y cuentasDelCierre, state.js)
  const A=cuentaAnual(),yearNet=A.resultado,cc=cuentasDelCierre(A.cierre);
  const ultima=esUltimaTemporada();
  // Paso 6 de la dirección visual (2026-10-30): tipo Resumen, referencia «Finanzas» (§ 1): la
  // tarjeta principal con el resultado del año y su diagnóstico con punto, filas y total.
  // Entreno trimestral (2026-11-01): «Q1 Volumen alto · Resistencia 55 → 57» por trimestre.
  const F=(txt,v)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${v>=0?'pz-mas':'pz-menos'}">${fmtEur(v,true)}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta fam-dinero">${icono('finanzas')}Dinero · año ${G.year} completado</div>
    <div class="pz-titulo">Balance de la temporada ${G.year}</div>
    <p class="pz-sub">${esc(G.runner.name)}</p>
    <div class="pz-tarjeta">
      <div class="pz-label">Resultado del año</div>
      <div class="pz-num ${yearNet>=0?'pz-mas':'pz-menos'}" style="font-size:40px;line-height:1.1">${fmtEur(yearNet,true)}</div>
      <div class="pz-diag ${yearNet>=0?'mas':'menos'}">Ahorros tras el cierre: <span class="pz-num">${fmtEur(cc.dinero)}</span>${cc.deuda>0?` · deuda <span class="pz-num pz-menos">${fmtEur(-cc.deuda)}</span>`:''}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
        <div><div class="pz-label">Km de la temporada</div><div class="pz-num" style="font-size:20px">${G.seasonKm||0} km</div></div>
        <div><div class="pz-label">Km de toda la carrera</div><div class="pz-num" style="font-size:20px">${G.totalCareerKm||0} km</div></div>
      </div>
    </div>
    ${G.joinedCircuits.length>0?`<div class="pz-label" style="margin:14px 0 6px">Circuitos</div>
      ${G.joinedCircuits.map(cid=>{const c=CIRCUITS_DB.find(x=>x.id===cid);if(!c)return '';
        const pts=G.circuitPoints[cid]||0;const completed=G.circuitCompleted.includes(cid)||pts>=c.pointsForPrize;
        return `<div class="pz-tarjeta"><div style="display:flex;justify-content:space-between"><b>${c.name}</b><span class="pz-num">${pts} / ${c.pointsForPrize}</span></div>
          ${completed?`<div class="pz-diag mas">🏆 Circuito completado: ${c.prize}.</div>`:`<div class="pz-efectos">Faltan ${c.pointsForPrize-pts} puntos para el premio</div>`}</div>`;}).join('')}`:''}

    <div class="pz-label" style="margin:14px 0 6px">Carreras</div>
    ${G.raceResults.length===0?'<p class="pz-efectos" style="margin-bottom:14px">Sin carreras completadas.</p>':
      `<div class="pz-tarjeta" style="padding:2px 14px">${G.raceResults.map(r=>{
        if(isDNF(r))return `<div class="pz-fila" style="align-items:flex-start"><span class="pz-num pz-menos" style="width:30px">DNF</span><span class="pz-fila-txt">${r.name}<div class="pz-efectos">${r.dnfReason==='lesion'?(r.injuryLabel||'Lesión')+(r.descanso?' — te quedaste en casa':' — baja forzada'):dnfLabel(r)+' — sin clasificación'} · €0</div></span><span class="pz-efectos">${r.dnfReason==='lesion'?'No participó':'No clasificado'}</span></div>`;
        return `<div class="pz-fila" style="align-items:flex-start"><span class="pz-num" style="width:30px">${r.pos}.º</span><span class="pz-fila-txt">${r.name}
          ${r.catPos&&r.catTotal>1?`<div class="pz-efectos">${r.catName} ${r.catPos}.º / ${r.catTotal}</div>`:''}
          ${r.injuryType?`<div class="pz-diag menos" style="font-size:12.5px">${r.injuryLabel||r.injuryType}${r.kmAtInjury?' (km '+r.kmAtInjury+')':''} · stats: ${Object.entries(INJURY_TYPES[r.injuryType]?.statPenalty||{}).map(([k,v])=>v+' '+k).join(', ')}</div>`:''}</span>
          <span style="text-align:right"><div class="pz-num">${fmt(r.time)}</div><div class="pz-mas">+€${r.prize}</div></span></div>`;}).join('')}</div>`}

    <div class="pz-label" style="margin:14px 0 6px">Cuenta anual</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${A.trabajo>0?F('Trabajo ('+[...new Set([1,2,3,4].map(q=>currentWorkPct(q)))].join(' → ')+' %)',A.trabajo):''}
      ${A.patrocinio>0?F('Patrocinios',A.patrocinio):''}
      ${A.premios>0?F('Premios de carrera (ya cobrados)',A.premios):''}
      ${A.marca>0?F('Tu marca 👟',A.marca):''}
      ${F('Gastos fijos de vida',A.fijos)}
      ${A.club<0?F('Club'+(G.club&&G.club.id!=='none'?' ('+esc(G.club.name)+')':''),A.club):''}
      ${A.inscripciones<0?F('Inscripciones y viajes',A.inscripciones):''}
      ${ultima?'':[['fisio','Fisioterapeuta'],['entrenador','Entrenador'],['suplementos','Suplementos']].map(([k,l])=>G.spending[k]?F(l+' (la temporada que viene)',-STAFF_COSTS[k]*12):'').join('')}
      ${A.jornada<0?F('Cambios bruscos de jornada',A.jornada):''}
      ${A.multas<0?F('Objetivos de patrocinador sin cumplir',A.multas):''}
      <div class="pz-fila" style="font-weight:600"><span class="pz-fila-txt">Resultado del año</span><span class="pz-fila-dato ${yearNet>=0?'pz-mas':'pz-menos'}" style="font-size:18px">${fmtEur(yearNet,true)}</span></div>
    </div>
    ${alCerrarHTML(cc)}

    ${Object.keys(G.trainingLog||{}).length?`<div class="pz-label" style="margin:14px 0 6px">Entreno del año</div>
    <div class="pz-tarjeta" style="padding:2px 14px">${QUARTERS.filter(q=>G.trainingLog[q.n]).map(q=>{const lg=G.trainingLog[q.n];const ev=lg.event?TRAINING_EVENTS_POOL.find(e=>e.id===lg.event):null;
      return `<div class="pz-fila" style="align-items:flex-start"><span class="pz-num" style="width:30px">${q.label}</span><span class="pz-fila-txt">${TRAINING_BLOCKS.find(b=>b.id===lg.block)?.name||lg.block}<div class="pz-efectos">${trainingDeltasText(lg)}${ev?' · '+ev.icon+' '+ev.title:''}</div></span></div>`;}).join('')}</div>`:''}

    <div class="pz-tarjeta"><div class="pz-label" style="margin-bottom:8px">Stats tras el entrenamiento</div>
      ${Object.entries(G.runner.stats).map(([k,v])=>srow(statTxt(k),v)).join('')}</div>

    ${ultima?'':`<div class="pz-label" style="margin:14px 0 6px">¿En qué inviertes para la próxima temporada?</div>
    <p class="pz-efectos" style="margin-bottom:8px">El staff se paga ahora, por la temporada que empieza.</p>
    <div class="pz-tarjeta" style="padding:2px 14px">
    ${[['fisio','Fisioterapeuta','Reduce riesgo de lesión. Recuperación más rápida.'],['entrenador','Entrenador personal','Bloques de entrenamiento +20% efectivos.'],['suplementos','Suplementos y nutrición','+3 Nutrición.']].map(([id,l,d])=>{const club=loPoneElClub(id);return `
      <label class="pz-fila" style="cursor:pointer"><input type="checkbox" class="pz-casilla" ${G.spending[id]?'checked':club?'disabled':''} onchange="toggleSpend('${id}')"><span class="pz-fila-txt"><b>${l}</b><div class="pz-efectos">${d}</div>${club?motivoHTML(G.spending[id]?'Ya lo pone tu club: lo pagas dos veces':'Ya lo pone tu club'):''}</span><span class="pz-fila-dato">€${STAFF_COSTS[id]}/mes</span></label>`;}).join('')}
    </div>`}

    ${ultima?'':eventoDelMesHTML()}
    ${ultima?`<div class="pz-diag" style="margin-top:14px"><b>Tu última temporada.</b> A los ${G.runner.age} años cuelgas el dorsal. El monte sigue ahí; lo que se acaba es competir.</div>
    <button class="pz-btn" style="margin-top:10px" onclick="doRetire()">Colgar el dorsal →</button>`
    :`<button class="pz-btn" style="margin-top:14px" onclick="doNextYear(${A.cierre})">${G.gameMode==='expres'&&G.year>=modeCfg().maxYears?'Ver resumen final →':`Temporada ${G.year+1} →`}</button>`}
    ${!ultima&&(G.runner.age||25)>=42&&G.gameMode!=='expres'?`<button class="pz-btn sec" onclick="pideRetiro()">Retirarse — ver resumen de carrera</button>`:''}
    ${G.carreraVida&&G.lifecyclePhase==='overlap'&&(G.runner.age||25)<42?`<button class="pz-btn sec" onclick="pideRetiro()">Dejar la competición — pasar al banquillo</button>`:''}
    ${G.gameMode==='expres'&&G.year>=2?`<button class="pz-btn sec" onclick="doRetire()">Retiro anticipado — ver resumen</button>`:''}
  </div>`;
}

// Lo que se liquida aparte al cerrar el año: ligas, objetivo, multas vencidas y deuda (v119)
function alCerrarHTML(cc){
  // RC-09 y RC-104 (v125): lo que no es dinero también se dice
  const sigue=!esUltimaTemporada()&&G.year<modeCfg().maxYears,carga=getBodyLoad(),rec=sigue?recorteSeguidores():null;
  const N=(txt,sub,v,cls)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}<div class="pz-efectos">${sub}</div></span><span class="pz-fila-dato ${cls}">${v}</span></div>`;
  const resto=(sigue&&carga>0?N('Carga corporal','El invierno descansa','−'+(carga-cargaTrasInvierno()),'pz-mas'):'')
    +(rec&&rec.pierde>0?N('Seguidores',rec.causa==='no_races'?`No has acabado ninguna carrera: se va el ${rec.pct} %`:`Sin ninguna acción de fama en el año se va el ${rec.pct} %`,'−'+fmtMiles(rec.pierde),'pz-menos'):'');
  const F=(txt,v)=>`<div class="pz-fila"><span class="pz-fila-txt">${txt}</span><span class="pz-fila-dato ${v>=0?'pz-mas':'pz-menos'}">${fmtEur(v,true)}</span></div>`;
  const x=[cc.circuitos?F('Premio de liga',cc.circuitos):'',cc.objetivo?F('Objetivo de temporada',cc.objetivo):'',cc.vencidas?F('Penalizaciones vencidas',-cc.vencidas):'',
    cc.staffFuera?F('No te llega para el staff: se cancela',cc.staffFuera):'',cc.pago?F('Va a pagar deuda',-cc.pago):'',cc.interes?F('Intereses de la deuda',-cc.interes):'',
    cc.deuda>0&&!esUltimaTemporada()&&G.year<modeCfg().maxYears?`<div class="pz-fila"><span class="pz-fila-txt">El estrés de cerrar con deuda</span><span class="pz-fila-dato pz-menos">Mental −${DEUDA_MENTAL}</span></div>`:'',resto].join('');
  return x?`<div class="pz-label" style="margin:14px 0 6px">Al cerrar el año</div><div class="pz-tarjeta" style="padding:2px 14px">${x}</div>`:'';
}
// RC-85 (v119): el primero sin contestar (si había otro delante, no salía), con todo lo que hace cada opción
function eventoDelMesHTML(){
  const n=(G.monthlyEvents||[]).findIndex(e=>e&&!e.resolved);if(n<0)return '';
  const ev=G.monthlyEvents[n];
  const ef=o=>[o.value?`<span class="${o.value>0?'pz-mas':'pz-menos'}">${fmtEur(o.value,true)}</span>`:'',
    ...Object.entries(o.statBonus||{}).map(([k,v])=>`${statTxt(k)} <span class="${v>0?'pz-mas':'pz-menos'}">${v>0?'+':'−'}${Math.abs(v)}</span>`),
    o.loadRedux?`Carga <span class="pz-mas">−${o.loadRedux}</span>`:'',o.loadAdd?`Carga <span class="pz-menos">+${o.loadAdd}</span>`:'',
    o.followers?`<span class="pz-mas">+${o.followers}</span> seguidores`:'',
    o.clubRepDelta?`Reputación en el club <span class="${o.clubRepDelta>0?'pz-mas':'pz-menos'}">${o.clubRepDelta>0?'+':'−'}${Math.abs(o.clubRepDelta)}</span>`:''].filter(Boolean).join(' · ')||'Sin efectos';
  return `<div class="pz-tarjeta">
      <div class="pz-etiqueta acento">Evento del mes</div>
      <b>${ev.title}</b>
      <p class="pz-efectos" style="margin:2px 0 8px">Puedes dejarlo para la temporada que viene.</p>
      ${ev.options.map((o,i)=>{const caro=o.value<0&&!puedePagar(-o.value);return `<button class="pz-opcion${caro?' pz-bloqueado':''}" ${caro?'disabled':''} onclick="resolveMonthlyEvent(${n},${i})"><b>${o.text}</b><div class="pz-efectos">${ef(o)}</div>${caro?motivoHTML('Sin presupuesto'):''}</button>`;}).join('')}
    </div>`;
}

function renderRankingChart(){
  const hist=getRankingHistory();
  if(!hist.length)return '';
  const maxRank=Math.max(...hist.map(h=>h.ranking),100);
  const minRank=Math.min(...hist.map(h=>h.ranking),1);
  const w=320,h=140,padL=38,padR=10,padT=16,padB=26;
  const graphW=w-padL-padR,graphH=h-padT-padB;
  const tx=(i)=>padL+(i/(hist.length-1||1))*graphW;
  const ty=(r)=>padT+((r-minRank)/(maxRank-minRank||1))*graphH;
  const points=hist.map((d,i)=>`${tx(i).toFixed(1)},${ty(d.ranking).toFixed(1)}`).join(' ');
  // Y axis ticks
  const yTicks=[maxRank,Math.round((maxRank+minRank)/2),minRank];
  const yTicksHtml=yTicks.map(v=>`<text x="${padL-4}" y="${(ty(v)+4).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--ink3)">#${v}</text>`).join('');
  // X axis labels (first and last race)
  const xTicksHtml=`
    <text x="${padL}" y="${h-6}" text-anchor="start" font-size="10" style="fill:var(--ink3)">${esc(hist[0].race)}</text>
    ${hist.length>1?`<text x="${tx(hist.length-1).toFixed(1)}" y="${h-6}" text-anchor="end" font-size="10" style="fill:var(--ink3)">${esc(hist[hist.length-1].race)}</text>`:''}`;
  // Dot on last point
  const lastX=tx(hist.length-1),lastY=ty(hist[hist.length-1].ranking);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;border-radius:8px;background:var(--soft)">
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT+graphH}" style="stroke:var(--line)" stroke-width="0.5"/>
    <line x1="${padL}" y1="${padT+graphH}" x2="${padL+graphW}" y2="${padT+graphH}" style="stroke:var(--line)" stroke-width="0.5"/>
    ${yTicksHtml}
    ${xTicksHtml}
    <polyline points="${points}" fill="none" style="stroke:var(--acc)" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.5" style="fill:var(--acc)"/>
    <text x="${padL}" y="${padT-3}" font-size="11" style="fill:var(--ink2)" font-weight="600">Evolución ranking</text>
  </svg>`;
}

function renderSavingsChart(){
  const proj=getSavingsProjection();
  const maxMoney=Math.max(...proj.map(p=>p.money),1000);
  // T126 (v93): esto era Math.max(0, min) — el eje tenía su propio suelo de
  // cero, además del de getSavingsProjection(). Con los dos puestos, una
  // proyección negativa se dibujaba plana sobre el eje. Sin ellos, la línea baja
  // de cero y se ve la caída; con proyección positiva el mínimo es el mismo de
  // antes, así que la escala habitual no cambia.
  const minMoney=Math.min(...proj.map(p=>p.money));
  const color=proj[proj.length-1].money>G.money?'var(--pos)':'var(--neg)';
  const w=320,h=140,padL=52,padR=10,padT=16,padB=26;
  const graphW=w-padL-padR,graphH=h-padT-padB;
  const tx=(i)=>padL+(i/(proj.length-1||1))*graphW;
  const ty=(v)=>padT+graphH-((v-minMoney)/(maxMoney-minMoney||1))*graphH;
  const points=proj.map((d,i)=>`${tx(i).toFixed(1)},${ty(d.money).toFixed(1)}`).join(' ');
  // Y axis ticks
  const yMid=Math.round((maxMoney+minMoney)/2);
  // T126: el signo va delante del €, y el umbral del «k» mira el valor absoluto
  // para que −2.400 salga como −€2.4k y no como €-2400.
  const fmtEur=v=>(v<0?'−€':'€')+(Math.abs(v)>=1000?(Math.abs(v)/1000).toFixed(1)+'k':Math.abs(v));
  const yTicksHtml=[maxMoney,yMid,minMoney].map(v=>`<text x="${padL-4}" y="${(ty(v)+4).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--ink3)">${fmtEur(v)}</text>`).join('');
  // X ticks: hoy y mes 12
  const xTicksHtml=`
    <text x="${padL}" y="${h-6}" text-anchor="middle" font-size="10" style="fill:var(--ink3)">Hoy</text>
    <text x="${tx(proj.length-1).toFixed(1)}" y="${h-6}" text-anchor="middle" font-size="10" style="fill:var(--ink3)">+12m</text>`;
  const lastX=tx(proj.length-1),lastY=ty(proj[proj.length-1].money);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;border-radius:8px;background:var(--soft)">
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT+graphH}" style="stroke:var(--line)" stroke-width="0.5"/>
    <line x1="${padL}" y1="${padT+graphH}" x2="${padL+graphW}" y2="${padT+graphH}" style="stroke:var(--line)" stroke-width="0.5"/>
    ${yTicksHtml}
    ${xTicksHtml}
    ${minMoney<0?`<line x1="${padL}" y1="${ty(0).toFixed(1)}" x2="${padL+graphW}" y2="${ty(0).toFixed(1)}" style="stroke:var(--neg)" stroke-width="0.8" stroke-dasharray="3 3"/>`:''}
    <polyline points="${points}" fill="none" style="stroke:${color}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3.5" style="fill:${color}"/>
    <text x="${padL}" y="${padT-3}" font-size="11" style="fill:var(--ink2)" font-weight="600">Proyección ahorros</text>
  </svg>`;
}
window.resolveMonthlyEvent=(evIdx,optIdx)=>{
  const ev=G.monthlyEvents[evIdx],opt=ev?.options[optIdx];if(!opt||ev.resolved)return;
  if(opt.value<0&&!puedePagar(-opt.value)){showToast('Sin presupuesto');return;}   // RC-98 (v119)
  G.money+=opt.value;
  if(opt.followers){addFollowers(opt.followers);checkFollowerThresholds();}
  if(opt.statBonus)Object.entries(opt.statBonus).forEach(([k,v])=>{G.runner.stats[k]=Math.min(100,(G.runner.stats[k]||0)+v);});
  if(opt.loadRedux)G.bodyLoad=Math.max(0,G.bodyLoad-opt.loadRedux);
  if(opt.loadAdd)G.bodyLoad=Math.min(100,G.bodyLoad+(opt.loadAdd||0));
  // 2a: Gestión del ascenso laboral
  if(ev._isPromotion){
    if(!G.workPromotionsUsed)G.workPromotionsUsed=[];
    G.workPromotionsUsed.push(ev._promotionPct);
    if(opt.effect==='work_promotion_accept'){
      G.workBonus=(G.workBonus||0)+20;
      G.trainingHPenalty=(G.trainingHPenalty||0)+2;
      showToast(`Ascenso aceptado — +€${Math.round(20*(modeCfg().workIncomeMult||1))}/mes · −2h/sem de entrenamiento`);
    }
  }
  if(opt.clubRepDelta)changeClubRep(opt.clubRepDelta);
  if(opt.addChampionship)G.copaInvitedYear=G.year+1;   // RC-85 (v119): se apuntaba al calendario que se borraba al cerrar el año
  ev.resolved=true;
  // Toast feedback
  const parts=[];
  if(opt.value>0)parts.push(`+€${opt.value}`);
  if(opt.value<0)parts.push(`€${opt.value}`);
  if(opt.statBonus){
    Object.entries(opt.statBonus).forEach(([k,v])=>{
      const label=statTxt(k);
      parts.push(v>0?`+${v} ${label}`:`${v} ${label}`);
    });
  }
  if(opt.followers)parts.push('+'+opt.followers+' seguidores');
  if(opt.addChampionship)parts.push('Plaza en la Copa de Clubes');
  if(opt.loadRedux)parts.push(`Carga -${opt.loadRedux}`);
  if(opt.loadAdd)parts.push(`Carga +${opt.loadAdd}`);
  if(opt.clubRepDelta)parts.push(opt.clubRepDelta>0?`Rep +${opt.clubRepDelta}`:`Rep ${opt.clubRepDelta}`);
  if(parts.length)showToast(parts.join(' · '));
  autoSave();render();
};
// ══════════════════════════════════════
//  TIENDA PROPIA
// ══════════════════════════════════════
window.doLaunchBrand=()=>{
  if(G.money<MARCA.coste){showToast(`Necesitas ${fmtEur(MARCA.coste)} para lanzar tu marca`);return;}
  if(!permiso('marca',{titulo:'¿Lanzar tu propia marca de ropa?',texto:'Cuesta '+fmtEur(MARCA.coste)+'.\nDa €'+MARCA.solo+' al mes desde el trimestre siguiente, y te quita 6 h de entreno a la semana.\nA los 2 años podrás contratar un empleado para recuperar esas horas.',boton:'Lanzarla'},doLaunchBrand))return;
  G.money-=MARCA.coste;
  congelaTrimestres('marca',0,0);   // RC-106 (v119): pagaba el año entero el día que la lanzabas
  G.ownBrand={launched:G.year,hasEmployee:false,employeeYear:null};
  showToast(`¡Marca lanzada! 👟 +€${MARCA.solo}/mes · −6h entrenamiento/semana`);
  autoSave();render();
};
window.doHireEmployee=()=>{
  if(!G.ownBrand||G.ownBrand.hasEmployee)return;
  if(!permiso('empleado',{titulo:'¿Contratar un empleado?',texto:'Cuesta €'+MARCA.empleado+' al mes, que salen de lo que da la marca: te quedan €'+(MARCA.bruto-MARCA.empleado)+' al mes.\nRecuperas 6 h de entreno a la semana.',boton:'Contratar'},doHireEmployee))return;
  congelaTrimestres('marca',monthlyBrandIncome(),0);
  G.ownBrand.hasEmployee=true;
  G.ownBrand.employeeYear=G.year;
  showToast(`Empleado contratado 👟 — ingresos netos €${MARCA.bruto-MARCA.empleado}/mes · sin coste de horas`);
  autoSave();render();
};

// RC-74 (v115): la temporada de los 60 es la última
function esUltimaTemporada(){return G.gameMode!=='expres'&&(G.runner.age||25)>=EDAD_ULTIMA_TEMPORADA;}
// RC-37 (v115): retirarse se saltaba todo esto, así que la última temporada ni se cobraba ni salía en el diario.
function cierraCuentasDelAnio(yearNet,retiro){
  (G.sponsorPenalties||[]).forEach(p=>{if(p.year==null)p.year=G.year;}); // saves anteriores a v63
  const cc=cuentasDelCierre(yearNet,retiro);   // antes de tocar nada: es lo que enseña el balance
  checkAndUnlockAchievements();
  generateDiaryEntry(yearNet+cuentaAnual(retiro).premios);
  // 2a: Actualizar contador de temporadas en la misma jornada laboral
  const _curPct=currentWorkPct(4);   // la del último trimestre (v119)
  if(!G.workSeasonCount)G.workSeasonCount={pct:_curPct,seasons:0};
  if(G.workSeasonCount.pct!==_curPct){G.workSeasonCount={pct:_curPct,seasons:1};}
  else G.workSeasonCount.seasons++;

  if(!G.sponsorPenalties)G.sponsorPenalties=[];
  // Las que se cobran en esta misma cuenta (cuentaAnual) no se apuntan para el año que viene
  const multas=multasDelAnio(),ya=multasYa(retiro),contratos=Object.values(G.sponsors||{}).filter(Boolean).length;
  Object.keys(G.sponsors).forEach(cat=>{
    const sp=G.sponsors[cat];if(!sp)return;
    const multa=multas.find(m=>m.id===sp.id);
    if(!multa&&!G._firstSponsorObjMet)G._firstSponsorObjMet=true;
    if(multa){
      if(!ya)G.sponsorPenalties.push({id:sp.id+'_'+G.year,name:sp.name,amount:multa.amount,cat,year:G.year});
      // tracking logro 'joke_broke_sponsor' — sponsors distintos incumplidos
      if(!G._distinctPenaltySponsorIds)G._distinctPenaltySponsorIds=[];
      if(!G._distinctPenaltySponsorIds.includes(sp.id))G._distinctPenaltySponsorIds.push(sp.id);
    }
    const seVa=apuntaFalloSponsor(sp,!!multa);   // RC-103 (v125)
    if(seVa)setTimeout(()=>showToast(`${sp.name} se va: dos años sin cumplir`),1000);
    sp.duration=(sp.duration||1)-1;
    if(sp.duration<=0||seVa){G.sponsors[cat]=null;if(!multa)G.sponsorsAcabados={...G.sponsorsAcabados,[sp.id]:G.year};}   // con quien se puede renovar
  });
  // v119: todo el dinero del cierre, de una vez y con la cuenta que enseña el balance
  if(!G.circuitCompleted)G.circuitCompleted=[];
  const ligas=circuitosGanados();ligas.forEach(c=>G.circuitCompleted.push(c.id));
  G.money=cc.dinero;G.debt=cc.deuda;
  G.debtInterestTotal=(G.debtInterestTotal||0)+cc.interes;
  G.sponsorPenalties=G.sponsorPenalties.filter(p=>p.year>=G.year);
  if(cc.staffFuera)G.spending={fisio:false,entrenador:false,suplementos:false};
  if(cc.objetivo){G._yearObjectiveRewardPaid=true;setTimeout(()=>showToast(`✓ Objetivo cumplido: +€${cc.objetivo}`),400);}
  if(cc.vencidas)setTimeout(()=>showToast(`Penalizaciones vencidas cobradas: −€${cc.vencidas}`),600);
  if(cc.pago||cc.interes)setTimeout(()=>showToast(`Deuda: −€${cc.pago} amortizado · +€${cc.interes} de intereses`),800);

  // ── Achievement tracking: temporada sin entrenamiento ──
  // En Clásico, cuatro trimestres de recuperación; en Exprés, no elegir «Entrenar» ni una vez. Salía a quien entrenaba (RC-33)
  const bloques=Object.values(G.trainingLog||{}).filter(Boolean);
  if(finishedResults(G.raceResults).length&&(G.gameMode==='expres'?!G._seasonTrainingDone:bloques.length===4&&bloques.every(b=>b.block==='recuperacion')))G._noTrainSeasonDone=true;
  G._seasonTrainingDone=false;
  // ── Achievement tracking: temporada sin penalización de sponsor ──
  if(!multas.length&&contratos){G._cleanSponsorSeason=true;if(contratos>=4)G._cuatroCumplidos=true;}
  // ── Achievement tracking: club loyalty ──
  {const club=G.club?.id&&G.club.id!=='none'?G.club.id:'',antes=G._clubLoyaltyId;
  G._clubLoyaltyStreak=!club?0:antes===club?(G._clubLoyaltyStreak||0)+1:1;   // no tener club contaba como ser leal
  if(club==='elite'&&antes&&antes!=='elite')G._clubAscent=true;
  if(club)G._clubLoyaltyId=club;
  if(G.club?.hasFisio)G._clubFisioUsed=true;
  if(G.club?.hasFisio&&G.club.hasEntrenador)G._clubEntrenadorUsed=true;}
  // Envejecer
  // ── Decaimiento de reputación al fin de temporada ──
  const conSeguidores=G.followers||0,recorte=recorteSeguidores();
  if(recorte)applyRepDecay(recorte.causa);
  if((G.injuryRacesLeft||0)>=4)applyRepDecay('injury_long');
  // RC-35 (v121): lo demás que prometen las ligas. Los seguidores, ahora; la marca y la plaza, la temporada que viene
  const suma=ligas.reduce((a,c)=>a+(c.reward.seguidores||0),0);
  if(suma){addFollowers(suma);checkFollowerThresholds();}
  const patrocinio=ligas.map(c=>c.reward.patrocinio).find(Boolean)||null,plaza=ligas.map(c=>c.reward.plaza).find(Boolean)||null;
  G.premiosLiga=patrocinio||plaza?{year:G.year+1,patrocinio,plaza}:null;
  checkAndUnlockAchievements(true);   // con el año ya cerrado: lo que se decide aquí no se miraba hasta la carrera siguiente
  return Math.max(conSeguidores,G.followers||0);   // con los que se reparten las invitaciones (RC-104, v125)
}
window.doNextYear=yearNet=>{
  if(esUltimaTemporada()){doRetire();return;}
  if(!confirmaRezagados(G.year+1,false,()=>doNextYear(yearNet)))return;   // RC-56 (v115)
  const seguidores=cierraCuentasDelAnio(yearNet);

  G.bodyLoad=cargaTrasInvierno();   // RC-09 (v125)
  G.runner.age=(G.runner.age||25)+1;
  applyAgingPenalties();

  G.year++;
  checkAndUnlockAchievements();   // los de «completar N temporadas»
  pasaAnioAtletas(G.year-1,G.runner.age-1);

  // Fin de modo Exprés (temporadas según modeCfg().maxYears)
  if(G.gameMode==='expres'&&G.year>modeCfg().maxYears){G.screen='retirement';render();return;}

  // RC-130 (v119): la bajaba cada año aunque te dejara en negativo. Ahora se dice una vez y decides tú.
  if(G.year>=3&&G.ranking<200&&G.gameMode!=='expres'&&!G.jornadaAvisada&&currentWorkPct(4)>80&&!G.forcedFullTime&&netoConJornada(80)>=0){
    G.jornadaAvisada=true;
    showToast('Con lo que ganas ya podrías vivir con la jornada al 80 % y entrenar el doble de horas');
  }
  // Traspasar clasificación Harrigorri
  G.zegamaQual=G.zegamaQualNext;G.zegamaQualNext=false;
  // Entreno trimestral: el plan del año pasado se queda como propuesta; el momentum y una
  // descarga de Q4 aún sin usar pasan a la temporada nueva.
  G.selectedRaces=[];G.trainingApplied={1:false,2:false,3:false,4:false};G.trainingLog={};G.trainingNews=[];G.raceResults=[];G.currentRaceIdx=0;G.trainingEff=1.0; // T25 (v89)
  G.activeTab='game';G.lastRaceGains=[];
  {const p=currentWorkPct(4);G.workByQuarter={1:p,2:p,3:p,4:p};G.workPct=p;}   // se sigue con la jornada con la que acabaste (v119)
  G.seasonPhase=0;G.porTrimestre={club:{},marca:{}};G.extremeForecast=false;G.specialPrep=false;
  G.yearObjective=null;G._yearObjectiveRewardPaid=false;   // RC-133 (v119): se elige cada temporada
  G.yearStartMoney=G.money-(G.debt||0);
  G.currentQuarter=1;G.fameActionsThisSeason={};G.fameHoursUsed=0;
  // Calcular invitaciones por reputación para la nueva temporada (tras resetear selectedRaces)
  calcRepInvitations(seguidores);
  G.circuitPoints={};G.circuitCompleted=[];G.vacByQuarter={1:0,2:0,3:0,4:0};
  G.seasonKm=0;
  G.postRaceRestWeeks=0;G.seasonLegsPenalty=0;   // secuelas de zona roja: duran la temporada (v95)
  // RC-88 (v120): y el invierno cura lo demás. Acababas en diciembre y pagabas en enero
  G.nextRaceEnergyStart=null;G.nextRaceLegsStart=null;G.nextRaceHydrationStart=null;
  G.postRaceConsequence=null;G.zeroedOutThisRace=false;
  // v96 · la pretemporada cura: la baja y el estado de lesión no pasan a la temporada
  // siguiente (con el 999, una fractura bloqueaba también todas las posteriores, y la
  // primera carrera del año no comprobaba la baja). Lo que queda es la secuela de stats,
  // que en pretemporada recupera la mitad de lo pendiente.
  G.injuryRacesLeft=0;G.injuryType=null;G.injuryStatus=null;
  recoverInjurySequel(INJURY_SEQUEL_RECOVERY.preseason);
  G.fatBurning=false;
  G.dayConditionGenerated=false;G.dayCondition=null;
  G.gelsCarried=0;G.gelsUsed=0;G.warmedUp=false;G.startStrategy=null;
  G.screen=G.gameMode==='expres'?'expresSeasonStart':'workSetup';
  G._expressSponsorPool=null;
  // Arco narrativo — comprobar oferta de atleta (solo carrera normal, fase runner)
  if(G.carreraVida&&G.lifecyclePhase==='runner'&&G.gameMode!=='expres'){
    const offer=checkFirstAthleteOffer();
    if(offer){G.pendingLifeAthleteOffer=offer;G.screen='lifeAthleteOffer';}
  }
  // Carrera de Vida en fase Entrenador: retiros, atleta extra y oferta de club se comprueban al
  // cerrar la temporada de Entrenador (doCoachNextSeason). Aquí estaban y no se llegaba nunca.
  // DS20 (v95): la crisis pisaba la pantalla que tocaba (workSetup o una oferta de
  // Carrera de Vida) y su botón mandaba al calendario vacío del año nuevo.
  const _nextScreen=G.screen;
  checkDebtEscalation();   // el pago y los intereses ya van en cuentasDelCierre() (v119)
  // T29 (v86): la quiebra manda sobre cualquier pantalla de cierre de temporada.
  if(G.careerEnded)G.screen='careerEnd';
  else if(G._debtCrisisPending){G._debtCrisisPending=false;G._screenAfterCrisis=_nextScreen;G.screen='debtCrisis';}
  autoSave();render();
};

// ══════════════════════════════════════
//  CARRERA DE VIDA — CV-2: OFERTA DEL ATLETA
// ══════════════════════════════════════
// El atleta del que habla el juego en la Carrera de Vida: el que estás entrenando (RC-108, v115). Se leía
// siempre G.lifeAthlete, el primero que aceptaste, aunque se hubiera ido hacía años. null = no llevas a nadie.
function atletaVida(){
  if(G.coachAthlete)return G.coachAthlete;
  const s=(G.coachRoster||[]).find(x=>x&&x.coachAthlete);
  if(s)return s.coachAthlete;
  return (G.coachPool||[]).length?null:G.lifeAthlete;   // con candidatos a la vista, el anterior ya se marchó
}
// Al pasar el corredor de año en el solapamiento: las horas que dedicaste y el año del atleta.
function pasaAnioAtletas(anio,edad){
  if(!(G.carreraVida&&G.lifecyclePhase==='overlap'))return;
  // C-19 (v116): la media de las horas de cada trimestre. Contaban solo las del último momento.
  const hq=Object.values(G.trainingLog||{}).map(l=>l&&l.horasAtleta).filter(Number.isFinite);
  const a=atletaVida(),h=hq.length?Math.round(hq.reduce((x,y)=>x+y,0)/hq.length):horasAtleta();
  if(a&&h>0){
    const gain=lifeAthleteSeasonGain(h);
    const sube=x=>{const st=x.currentStats||(x.currentStats={...x.baseStats});picks.forEach(k=>{st[k]=Math.min(100,(st[k]||50)+1);});};
    const picks=shuffle(Object.keys(a.currentStats||a.baseStats)).slice(0,gain);
    sube(a);
    // v96: tras guardar y cargar, G.lifeAthlete y el que entrenas son dos objetos
    if(G.lifeAthlete&&G.lifeAthlete.id===a.id&&G.lifeAthlete!==a&&G.lifeAthlete.currentStats!==a.currentStats)sube(G.lifeAthlete);
    G.seasonDiary=G.seasonDiary||[];
    G.seasonDiary.push({
      year:anio, age:edad,
      text:`${a.name.split(' ')[0]}: ${h} h a la semana de media. ${gain===3?'Progresa bien.':gain===2?'Va mejorando.':'Poco tiempo, pero algo es algo.'}`,
      highlight:'Atleta a tu cargo',
    });
  }
  G.lifeAthleteHours=0;
  // Sin haber pisado el lado Entrenador no hay temporadas que cerrar, pero el año le pasa igual
  if(a&&a===G.lifeAthlete)a.age=(a.age||22)+1;
  pasaAnioRezagados(G.year);
}
function checkFirstAthleteOffer(){
  if(G.lifeAthlete)return null; // ya tiene atleta
  const yr=G.year; // ya incrementado
  // Umbrales por dificultad: [primeraOferta, probPorAño, garantizado]
  const cfg={
    facil:   {first:12, prob:0.30, sure:15},
    medio:   {first:10, prob:0.30, sure:13},
    dificil: {first:7,  prob:0.40, sure:10},
    hardcore:{first:5,  prob:0.50, sure:8},
  }[G.gameMode||'medio']||{first:10,prob:0.30,sure:13};
  if(yr < cfg.first) return null;
  const prob = yr >= cfg.sure ? 1.00 : cfg.prob;
  if(Math.random()>prob)return null;

  // Elegir atleta que no haya sido rechazado antes
  const rejectedIds=(G.lifePendingAthletes||[]).map(a=>a.id);
  const available=LIFE_ATHLETE_POOL.filter(a=>!rejectedIds.includes(a.id));
  if(!available.length)return null;
  const pick=available[Math.floor(Math.random()*available.length)];
  return {...pick, currentStats:{...pick.baseStats}};
}

function renderLifeAthleteOffer(){
  const el=$main();
  if(!el)return;
  hideChrome();
  const a=G.pendingLifeAthleteOffer;
  if(!a){G.screen=G.lifecyclePhase==='coach'?'coachHome':'workSetup';render();return;}

  const isUrgent=false; // filosofía: el juego informa, el jugador decide — sin presión
  const enCoach=G.lifecyclePhase==='coach';   // v96: la oferta también llega siendo ya entrenador
  const slotLibre=enCoach?coachFreeSlotIdx():-1;
  const retirada=!!a.desdeRetirada;   // RC-38 (v115): te has retirado sin atleta y buscas uno
  const potData=LIFE_POTENTIAL_LABEL[a.potential]||{label:a.potential,desc:''};
  const persData=etiqueta(PERSONALITY_LABEL[a.personality],a)||{label:a.personality,emoji:'⚫',desc:''};
  const specLabel=specDe(a.spec,a);

  const introTexts={
    txus: `Después de la carrera, un chico con zapatillas viejas y calcetines de lana te espera en la zona de meta. Te ha visto correr. No sabe muy bien cómo pedirte lo que quiere pedirte.`,
    noa:  `La encuentras en la salida recogiendo dorsal para una carrera en la que no tienes nada que hacer. Te reconoce, se pone roja. Lleva semanas queriendo hablar contigo.`,
    kepa: `Un amigo en común te manda un vídeo: alguien subiendo un puerto en bici a un ritmo que no tiene sentido. Al día siguiente ese alguien te escribe por Instagram.`,
    celia:`Te la presentan en una charla de prevención de lesiones donde hablabas tú. Al terminar espera a que todo el mundo se vaya y te hace tres preguntas muy precisas.`,
    unai: `Su madre te llama. No él. Su madre. Te dice que su hijo necesita a alguien que entienda lo que pasó hace tres años. Tú no sabes lo que pasó.`,
    mireia:`Aparece en el entrenamiento de tu club local con una zapatilla de pista en cada pie. Dice que le han dicho que aquí entrenan corredores de monte.`,
  };
  const intro=introTexts[a.id]||`Alguien busca quien le entrene. Alguien que sepa lo que es correr de verdad.`;

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento: llega sin aviso; franja con el
  // acento de Entrenador (es la puerta a ese modo), ficha del atleta y stats con tokens.
  const chip=t=>`<span class="pz-chip" style="margin:0;background:var(--soft)">${t}</span>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja" style="background:var(--fill-entrenador)">
      <div class="pz-franja-sub" style="margin:0 0 4px">Año ${G.year}</div>
      <div class="pz-franja-num" style="font-size:34px">${retirada?'Alguien a quien entrenar':'Un momento inesperado'}</div>
    </div>
    ${isUrgent?`<div class="pz-diag ojo">Llevas tiempo rechazando a gente. Este puede ser distinto.</div>`:''}
    <p style="font-style:italic;line-height:1.6">«${intro}»</p>
    <div class="pz-tarjeta">
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:28px">${a.flag}</span>
        <span class="pz-fila-txt"><span class="pz-titulo" style="font-size:22px;margin:0">${esc(a.name)}</span><div class="pz-efectos">${a.age} años · ${specLabel}</div></span>
      </div>
      <p style="margin:8px 0;color:var(--ink2)">${esc(a.bio)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${chip(potData.label)}${chip(persData.emoji+' '+persData.label)}</div>
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Stats iniciales</div>
    <div class="pz-tarjeta">
      ${['resistencia','velocidad','subida','bajada','nutricion','mental'].map(st=>`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
        <span class="pz-efectos" style="width:84px">${st.charAt(0).toUpperCase()+st.slice(1)}</span>
        <div class="pz-barra" style="flex:1"><div class="pz-relleno" style="width:${a.baseStats[st]}%;background:var(--acc-entrenador)"></div></div>
        <span class="pz-num" style="width:26px;text-align:right">${a.baseStats[st]}</span></div>`).join('')}
    </div>
    <div class="pz-diag ${enCoach&&slotLibre<0?'ojo':''}">${enCoach?(slotLibre>=0?`Entraría en tu hueco ${slotLibre+1} de entrenamiento, junto a los atletas que ya llevas.`:'No tienes hueco libre: el 2.º se abre con reputación 40 y el 3.º con 70. Puedes decir que no; quizá vuelva a cruzarse contigo.'):retirada?'Ya no compites: aceptar es pasar al banquillo, con todo tu tiempo.':'Aceptar implica dedicar horas a esta persona durante tus propias temporadas. No es gratis. Pero puede que merezca la pena.'}</div>
    ${enCoach&&slotLibre<0?'':`<button class="pz-btn" style="margin-top:12px;background:var(--acc-entrenador);border-color:var(--acc-entrenador)" onclick="acceptLifeAthlete()">Acepto — quiero trabajar con ${esc(a.name.split(' ')[0])} →</button>`}
    ${(()=>{
      const limitYear={facil:15,medio:13,dificil:10,hardcore:8}[G.gameMode||'medio']||13;
      if(retirada)return `<button class="pz-btn sec" onclick="rejectLifeAthlete()">← Volver al resumen de tu carrera</button>`;
      const forced=!enCoach&&G.year>=limitYear&&(G.runner.age||25)>=35;   // con 27 años no lo pide el cuerpo
      return forced
        ? `<div class="pz-diag ojo" style="margin-top:10px">El cuerpo te lo pide. Ha llegado el momento de pasar el testigo.</div>`
        : `<button class="pz-btn sec" onclick="rejectLifeAthlete()">Ahora no — puede que aparezca alguien más adelante</button>`;
    })()}
  </div>`;
}

window.acceptLifeAthlete=()=>{
  const a=G.pendingLifeAthleteOffer;
  if(!a)return;
  // v96 · Siendo ya entrenador, el atleta entra en un hueco libre con el fichaje de Entrenador.
  // Antes esto ponía lifecyclePhase='overlap': devolvía la partida a la fase de solapamiento.
  if(G.carreraVida&&G.lifecyclePhase==='coach'){
    const idx=coachFreeSlotIdx();
    if(idx<0){showToast('No tienes hueco libre para otro atleta');return;}
    G.pendingLifeAthleteOffer=null;
    addCoachSlot(idx);                   // guarda el slot actual y deja el nuevo vacío
    G.coachPool=[{...a,currentStats:{...(a.currentStats||a.baseStats)}}];
    showToast(`${a.name.split(' ')[0]} se une a tu equipo de entrenamiento.`);
    doCoachSelect(a.id);
    return;
  }
  G.lifeAthlete=cloneSlotValue(a);
  if(a.desdeRetirada){   // RC-38 (v115): te devolvía a correr
    G.pendingLifeAthleteOffer=null;G.coachPool=null;
    G.coachReputation=Math.min(100,(G.coachReputation||0)+10);
    confirmLifeCoachTransition();return;
  }
  G.lifecyclePhase='overlap';
  G.pendingLifeAthleteOffer=null;
  G.coachReputation=(G.coachReputation||0)+10;
  showToast(`${a.name.split(' ')[0]} confía en ti: +10 de reputación en el banquillo`);
  G.screen='overlapHub';
  autoSave();render();
};

window.rejectLifeAthlete=()=>{
  const a=G.pendingLifeAthleteOffer;
  if(!a)return;
  if(a.desdeRetirada){G.screen='lifeRetirement';autoSave();render();return;}   // sigue esperando: no se sortea otro
  if(!G.lifePendingAthletes)G.lifePendingAthletes=[];
  G.lifePendingAthletes.push({...a});
  G.lifeAthleteOfferCount=(G.lifeAthleteOfferCount||0)+1;
  G.pendingLifeAthleteOffer=null;
  const enCoach=G.lifecyclePhase==='coach';   // v96: siendo entrenador, de vuelta a tu hub
  showToast(enCoach?'Sigues con tus atletas. Quizás vuelva a cruzarse contigo.':'Sigues con tus carreras. Quizás llegue alguien más adelante.');
  G.screen=enCoach?'coachHome':'workSetup';
  autoSave();render();
};
function renderOverlapHub(){
  const el=$main();
  if(!el)return;
  hideChrome();
  const a=atletaVida();
  const athleteName=a?esc(a.name):'Sin atleta';
  const athleteFirst=a?esc(a.name.split(' ')[0]):'el atleta';
  // Paso 6 de la dirección visual (2026-10-30): tipo Hub de modo con dos acentos: corredor (teja)
  // y entrenador (azul pizarra), cada uno en su opción.
  const lado=(onc,acc,ico,tit,txt)=>`<button class="pz-opcion sin-check" style="margin:0;border-top:4px solid var(${acc});padding:16px 14px" ${onc}>
    <div style="font-size:26px;margin-bottom:6px">${ico}</div><b>${tit}</b><div class="pz-efectos" style="margin-top:2px">${txt}</div></button>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-label">Año ${G.year} · Solapamiento</div>
    <div class="pz-titulo">¿Qué haces hoy?</div>
    <p class="pz-sub">Puedes seguir con tu carrera o gestionar a ${athleteFirst}. Tú decides.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 16px">
      ${lado('onclick="goToRunnerFromOverlap()"','--acc-clasico','🏃','Seguir corriendo',`Temporada ${G.year} · ${esc(G.runner?.specialty||'')}<br>${G.selectedRaces?.length?G.selectedRaces.length+' carrera'+(G.selectedRaces.length!==1?'s':'')+' en calendario':'Sin carreras aún'}`)}
      ${lado('onclick="goToCoachFromOverlap()"','--acc-entrenador','📋','Entrenador',`${athleteName}<br>${a?`${a.age} años · ${esc(a.spec)}`:'Pendiente de asignar'}`)}
    </div>
    ${horasAtleta()>0?`<div class="pz-diag mas">Esta temporada dedicas <b>${horasAtleta()} h a la semana</b> a ${athleteFirst}: tu entrenamiento rinde al ${Math.round(lifeAthleteEffMult(horasAtleta())*100)} % y, al cerrar la temporada, ${athleteFirst} ganará +1 en ${lifeAthleteSeasonGain(G.lifeAthleteHours)} stat${lifeAthleteSeasonGain(G.lifeAthleteHours)>1?'s':''}.</div>`:`<div class="pz-diag">Aún no has dedicado horas a ${athleteFirst} esta temporada. Puedes hacerlo desde el bloque de entrenamiento.</div>`}
    <div class="pz-diag">🏁 Cuando cierres esta temporada, en el balance podrás <b>dejar la competición</b> y entrenar a ${athleteFirst} a tiempo completo.</div>
  </div>`;
}

// RC-108 y RC-109 (v115): entrar en el lado Entrenador, desde el solapamiento o al retirarte. Respeta a los
// atletas que ya llevas y, la primera vez, estrena al tuyo como cualquier fichaje.
function preparaLadoEntrenador(){
  if(!G.coachAthlete){
    const i=(G.coachRoster||[]).findIndex(s=>s&&s.coachAthlete);
    if(i>=0)loadCoachSlot(i);
    else estrenaAtleta(atletaVida());
  }
  if(!Number.isFinite(G.coachYear))G.coachYear=G.year;
}
window.goToCoachFromOverlap=()=>{
  if(!atletaVida()){
    if((G.coachPool||[]).length){G.screen='coachSelect';render();return;}
    showToast('Sin atleta asignado todavía');return;
  }
  preparaLadoEntrenador();
  if(!Array.isArray(G.coachRoster))G.coachRoster=[];
  if(!Array.isArray(G.coachSelectedRaces))G.coachSelectedRaces=[];
  if(!Array.isArray(G.coachRaceResults))G.coachRaceResults=[];
  if(G.coachRaceIdx==null)G.coachRaceIdx=0;
  if(G.coachSeason==null)G.coachSeason=1;
  G.screen=!G.coachTrainerStyle?'coachStyleSelect':G.coachRaceData?'coachRace':'coachHome';   // RC-109: el estilo no se preguntaba nunca · v116: la carrera a medias sigue
  G.activeTab='game';render();reanudaCarreraAtleta();
};

window.switchOverlapMode=()=>{
  if(!(G.carreraVida&&G.lifecyclePhase==='overlap'&&G.lifeAthlete))return;
  const onCoachSide=G.screen.startsWith('coach');
  const midRace=onCoachSide
    ?G.screen==='coachRace'&&!!G.coachRaceData
    :['segment','aid','midRaceEvent'].includes(G.screen);
  if(midRace){
    if(!permiso('lado',{titulo:'¿Abandonar la carrera?',texto:'Si cambias de lado ahora, cuenta como abandono.',boton:'Abandonar'},switchOverlapMode))return;
    if(onCoachSide)coachAbandona('cambio');
    else{doAbandonConfirmed();afterRace();}
  }
  if(onCoachSide){goToRunnerFromOverlap();return;}
  if(G.screen!=='overlapHub')G.overlapRunnerScreen=G.screen;
  goToCoachFromOverlap();
  autoSave();
};

// v96 · Solapamiento: la pantalla del corredor a la que se vuelve desde Entrenador.
// Antes se volvía siempre a 'workSetup', el arranque de temporada, y desde ahí
// «¡Empezar temporada!» vaciaba raceResults y ponía currentRaceIdx a 0: con la
// temporada a medias, las carreras ya corridas se volvían a correr y careerHistory
// las contaba dos veces. Se guarda la pantalla al salir (overlapRunnerScreen se
// persiste, y loadSlot() la rellena al mandar al hub) y, si no hay ninguna válida,
// se deduce del estado de la temporada.
function overlapRunnerScreen(){
  const s=G.overlapRunnerScreen;
  if(s&&!s.startsWith('coach')&&!['segment','aid','midRaceEvent','overlapHub'].includes(s))return s;
  const done=(G.raceResults||[]).length,idx=G.currentRaceIdx||0;
  if(done>idx)return 'raceResult';   // la carrera en curso ya tiene resultado: falta afterRace()
  if(done>0||idx>0)return G.pendingEvent?'betweenRace':'preRacePrep';
  return 'workSetup';
}
window.goToRunnerFromOverlap=()=>{
  G.screen=overlapRunnerScreen();
  G.overlapRunnerScreen=null;
  autoSave();render();
};

// Lo que queda al retirarte. Con catorce últimos puestos decía «llegaste a las puertas de la élite» (I-56)
function legadoTxt(wins,carreras){
  const podios=careerAgg().podiums;
  return wins>=10?`${wins} victorias. En los pueblos de carrera te van a parar por la calle.`
    :wins>=2?`${wins} victorias, y te acuerdas de todas.`
    :wins===1?'Ganaste una vez. Con una basta para contarlo.'
    :podios>0?`Ganar, no ganaste. Al podio subiste ${plural(podios,'vez','veces')}.`
    :carreras>=15?`${carreras} metas, y ninguna por delante de casi nadie. Volverías a empezar.`
    :carreras>0?'Pocas carreras. Las suficientes para saber lo que es.':'No llegaste a cruzar una meta. El monte sigue ahí.';
}
function generateDiaryEntry(yearNet){
  // T45 (v89): `wins` no filtraba DNF — inofensivo con pos:0, pero ahora los
  // tres recuentos salen de la misma función y no pueden divergir.
  const _fin=finishedResults(G.raceResults);
  const racesRun=_fin.length;
  const wins=_fin.filter(r=>r.pos===1).length;
  const best=_fin.slice().sort((a,b)=>a.pos-b.pos)[0];
  const injuries=(G.injuryHistory||[]).filter(i=>i.year===G.year);
  const sin=(G.raceResults||[]).filter(isDNF).length,sinTxt=sin===1?'Una salida y ninguna meta.':`${sin} salidas y ninguna meta.`;
  const sentences=[];

  if(G.year===1)sentences.push('La primera temporada.');
  if(racesRun===0)sentences.push(sin?sinTxt:'Ni un dorsal en todo el año.');
  else if(wins>1)sentences.push(`${racesRun} carreras y ${wins} victorias.`);
  else sentences.push(`${plural(racesRun,'carrera terminada','carreras terminadas')}${sin?` y ${plural(sin,'sin terminar','sin terminar')}`:''}.`);

  if(best){
    if(best.pos===1)sentences.push(`Victoria en ${best.name}.`);
    else if(best.pos<=3)sentences.push(`Podio en ${best.name} (${best.pos}.º).`);
    else if(best.pos<=10)sentences.push(`Entre los diez en ${best.name} (${best.pos}.º).`);
    else sentences.push(`Lo mejor, ${best.name}: ${best.pos}.º.`);
  }

  if(injuries.length>0)sentences.push(`La ${injuries[0].label.toLowerCase()} en ${injuries[0].race} fue el golpe más duro.`);
  else if(racesRun>0)sentences.push('Ni una lesión.');

  if(yearNet>500)sentences.push(`En el banco, ${fmtEur(yearNet,true)}.`);
  else if(yearNet<-300)sentences.push(`En el banco, ${fmtEur(yearNet)}.`);

  const ad=agingDeg();
  if(ad>=0.16)sentences.push(`A los ${G.runner.age} años el cuerpo ya avisa — hay que escucharlo.`);
  else if(ad>0)sentences.push(`Con ${G.runner.age} años el monte se gana igual, pero cuesta un poco más.`);

  if(!G.seasonDiary)G.seasonDiary=[];
  G.seasonDiary.push({
    year:G.year, age:(G.runner.age||25),
    text:sentences.join(' '),
    highlight:best?`${best.pos}.º · ${best.name}`:sin?'Sin llegar a meta':'Sin carreras',
    yearNet, races:racesRun, wins, injuries:injuries.length
  });
}

// ══════════════════════════════════════
//  SISTEMA DE EDAD Y RETIRADA
// ══════════════════════════════════════
function applyAgingPenalties(){
  const age=G.runner.age||25;
  if(age<42)return;
  const degradStats=['resistencia','velocidad','subida','bajada'];
  const pick=()=>degradStats[Math.floor(Math.random()*degradStats.length)];
  const count=age>=46?2:1;
  // Multiplicador post-límite: el cuerpo se degrada más rápido tras el año límite
  let mult=1;
  if(G.carreraVida&&G.lifecyclePhase==='overlap'){
    const limitYear={facil:15,medio:13,dificil:10,hardcore:8}[G.gameMode||'medio']||13;
    const seasonsOver=G.year-limitYear;
    if(seasonsOver>=5)mult=4.0;
    else if(seasonsOver>=3)mult=2.5;
    else if(seasonsOver>=1)mult=1.5;
  }
  const totalHits=Math.round(count*mult);
  for(let i=0;i<totalHits;i++){
    const k=pick();
    G.runner.stats[k]=Math.max(10,(G.runner.stats[k]||50)-1);
  }
  // Aviso pasivo si la degradación ya es notable
  if(mult>=2.5){
    const msgs=['Las bajadas ya no salen solas.','El cuerpo tarda más en recuperar.','Necesitas el doble de tiempo para recuperarte.','Las piernas ya no responden igual.'];
    showToast(msgs[Math.floor(Math.random()*msgs.length)]);
  }
}

// Factor de degradación por edad: 0.0 a ~0.50 (4% por año desde los 42)
function agingDeg(){
  const age=G.runner.age||25;
  return Math.max(0,Math.min(0.50,(age-42)*0.04));
}

// Categorías de edad estándar en trail running español
function getAgeCategory(age){
  if(age<23) return {id:'sub23',   label:'Sub-23'};
  if(age<40) return {id:'senior',  label:'Sénior'};
  if(age<50) return {id:'master_a',label:'Máster A (M40)'};
  if(age<60) return {id:'master_b',label:'Máster B (M50)'};
  return      {id:'master_c',      label:'Máster C (M60+)'};
}

// C-29 (v116): cierra el año y no tiene vuelta atrás, así que se pregunta
window.pideRetiro=()=>pregunta({titulo:'¿Lo dejas?',texto:'Se cierra esta temporada y ya no podrás volver a competir.',boton:'Dejarlo'},()=>doRetire());
window.doRetire=()=>{
  const vida=G.carreraVida&&(G.lifecyclePhase==='runner'||G.lifecyclePhase==='overlap');
  if(vida&&!confirmaRezagados(G.year+1,false,doRetire))return;
  G._retireYear=G.year;
  cierraCuentasDelAnio(seasonYearNet(true),true);   // RC-37 (v115): la última temporada también cuenta
  // RC-106 (v119): la deuda te seguía de entrenador, donde ya no se podía pagar
  if(vida&&(G.debt||0)>0){
    const pago=Math.min(G.debt,G.money||0),resto=G.debt-pago;G.money-=pago;G.debt=0;G.forcedFullTime=false;
    showToast(`Dejas saldada tu deuda: −€${pago}${resto?`. Los €${resto} que faltan los pagas vendiendo material`:''}`);
  }
  G.year++;checkAndUnlockAchievements();   // la edad sube al empezar de entrenador (confirmLifeCoachTransition)
  pasaAnioAtletas(G.year-1,G.runner.age||25);
  G.screen=vida?'lifeRetirement':'retirement';G.activeTab='game';
  autoSave();render();
};

function checkClubOffer(){
  if(!G.carreraVida||G.lifecyclePhase!=='coach')return;
  if(G._clubOfferSeen)return;
  if((G.coachReputation||0)<60)return;
  if(coachAnios()<3)return;   // RC-114 (v116): contaba solo los años con el último atleta
  if(G._clubOfferDelay&&coachAnios()<G._clubOfferDelay)return;
  G._coachClubOfferReceived=true; // CR-38 (v76): logro coach_club_offer
  checkAndUnlockAchievements();
  G.screen='clubOffer';
}

// RC-36 (v115): lo que pones es lo que llega al club. Se quitaba el 60 % y el club nacía con lo de siempre.
function clubInversionVida(){return Math.min(CLUB_INVERSION.tope,Math.round(Math.max(0,G.money||0)*CLUB_INVERSION.parte));}
function renderClubOffer(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const isReturn=(G._clubOfferDelay>0); // segunda vez que aparece
  const cost=clubInversionVida();
  const athlete=G.coachAthlete;
  const athleteName=athlete?esc(athlete.name.split(' ')[0]):'tu atleta';

  const introText=isReturn
    ? `La oferta vuelve. Siguen creyendo en ti. La inversión inicial no ha cambiado — si acaso, la oportunidad es más clara que antes.`
    : `Suena el teléfono un martes por la mañana. Al otro lado, gente de un valle del Pirineo. Quieren montar un club de trail y no saben por dónde se empieza. Llevan tiempo viéndote trabajar con ${athleteName}. Lo pondrían todo en tus manos.`;

  const coachSeasons=coachAnios();
  const rosterCount=(G.coachRoster||[]).filter(s=>s&&s.coachAthlete).length;

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento; llega sin aviso y es decisión
  // cerrada: franja con el acento del Club (rosa) aunque el chasis siga en Entrenador.
  const fila=(t,v,cl)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${cl||''}">${v}</span></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja" style="background:var(--acc-club)">
      <div class="pz-franja-sub" style="margin:0 0 4px">Temporada ${coachSeasons} en el banquillo</div>
      <div class="pz-franja-num" style="font-size:34px">Una llamada inesperada</div>
    </div>
    <p style="font-style:italic;line-height:1.6">«${introText}»</p>
    <div class="pz-label" style="margin:14px 0 6px">La propuesta</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${fila(`Lo que pones tú (el ${Math.round(CLUB_INVERSION.parte*100)} % de tus ahorros, hasta ${fmtEur(CLUB_INVERSION.tope)})`,`−${fmtEur(cost)}`,'pz-menos')}
      ${fila('Tus ahorros actuales',fmtEur(G.money||0))}
      ${fila('Después de la inversión',`<b>${fmtEur(Math.max(0,(G.money||0)-cost))}</b>`)}
      ${fila('Reputación en el banquillo',`${G.coachReputation||0}/100`)}
      ${rosterCount>1?fila('Atletas en cartera',rosterCount):''}
    </div>
    <div class="pz-diag">Lo que pones va entero al presupuesto del club. El resto de tus ahorros es tuyo y el club no lo toca.</div>
    <div class="pz-diag mas"><b>Lo que ganas:</b> un club con tu forma de hacer las cosas: tres corredores para empezar, fichajes, patrocinadores y, si va bien, instalaciones.</div>
    <div class="pz-diag ojo"><b>Lo que dejas:</b> la gestión uno a uno. ${rosterCount>1?'Tus atletas entran contigo en la plantilla':`${athleteName} entra contigo en la plantilla`}; el club es otra escala.</div>
    <button class="pz-btn" style="margin-top:12px;background:var(--acc-club);border-color:var(--acc-club)" onclick="confirmClubOffer()">Acepto — monto el club →</button>
    <button class="pz-btn sec" onclick="rejectClubOffer()">Ahora no — sigo solo con mis atletas</button>
  </div>`;
}

// v96 · Aceptar la oferta lleva a la fundación completa —nombre, especialidad, filosofía y
// arquetipo—, precargada. Antes el club nacía con filosofía montañero y arquetipo equilibrado
// fijos. La fundación la cierra doClubCreate(), que llama a applyLifeClubFounding().
window.confirmClubOffer=()=>{
  const athlete=G.coachAthlete;
  G._clubFromLife=true;
  G._clubNameDraft=`Club Trail ${G.runner?.name?.split(' ').slice(-1)[0]||'Monte Olvidado'}`;
  G._clubSpecDraft=['montanero','fondista','tecnico'].includes(athlete?.spec)?athlete.spec:'mixto';   // «todoterreno» no es especialidad de club
  G._clubFilDraft='montanero';G._clubArqDraft='equilibrado';
  G.screen='clubCreate';
  autoSave();render();
};

// Lo propio de fundar el club desde Carrera de Vida, sobre el clubModeData recién creado.
function applyLifeClubFounding(){
  const cost=clubInversionVida();
  G.money=Math.max(0,(G.money||0)-cost);
  G.clubModeData.presupuesto+=cost;
  G.lifecyclePhase='club';
  G._clubOfferSeen=true;
  saveCoachSlot();
  // RC-108 (v115): entran todos los que llevas, con el de más confianza de capitán. Solo entraba el que
  // tuvieras abierto y los demás desaparecían sin una palabra.
  const tuyos=(G.coachRoster||[]).filter(s=>s&&s.coachAthlete).sort((a,b)=>(b.coachTrust||0)-(a.coachTrust||0)).map(s=>s.coachAthlete);
  // Heredar trayectoria como entrenador como bonus de reputación de club (70% de coachReputation)
  const coachingYears=coachAnios();
  const coachRep=(G.coachReputation||0);
  const repSeeding=Math.floor(coachRep*0.7);
  G.clubModeData.reputacion=Math.min(100,10+repSeeding);
  G.clubModeData._coachingHistory={years:coachingYears,coachReputation:coachRep};
  // Tus atletas pasan a la plantilla; capitán, uno solo (el arquetipo ya traía el suyo)
  if(tuyos.length){
    G.clubModeData.plantilla.forEach(r=>{if(r.role==='capitan')r.role='normal';});
    G.clubModeData.plantilla.unshift(...tuyos.map((a,i)=>({
      id:a.id||'life_athlete_'+i,
      name:a.name, flag:a.flag||'🇪🇸', spec:a.spec||'fondista',
      stats:{...((a.currentStats||a.baseStats)||{})},
      salary:a.monthlyFee||200, currentSalary:a.monthlyFee||200, role:i===0?'capitan':'normal',
      age:a.age||26, potential:clubPotentialOf(a), bio:a.bio||'Te eligió para que le entrenaras. Ahora estrena tu club.',
    })));
  }
  // Desbloquear modo club en localStorage
  try{
    const ul=LS.json('unlocked',{});
    ul.club=true;
    LS.set('unlocked',JSON.stringify(ul));
  }catch(e){}
  showToast('El club nace. Una nueva etapa empieza.');
}

function renderClubIntro(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';

  const d=G.clubModeData;
  const clubName=d?d.name:'Tu Club';
  const clubSpec=d?d.specialty:'mixto';
  const clubFil=d?d.filosofia:'montanero';

  // Historial de coaching
  const coachingYears=(d&&d._coachingHistory?d._coachingHistory.years:coachAnios());
  const coachRep=(d&&d._coachingHistory?d._coachingHistory.coachReputation:G.coachReputation||0);

  const specLabel={montanero:'🏔️ Montaña',fondista:'🏃 Fondo',tecnico:'⚡ Técnico',mixto:'🌐 Mixto'}[clubSpec]||clubSpec;
  const filData=d?CLUB_FILOSOFIAS[clubFil]:null;
  const conTigo=d?d.plantilla.slice(1).filter(r=>(G.coachRoster||[]).some(s=>s&&s.coachAthlete&&s.coachAthlete.id===r.id)):[];

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento: franja rosa y dos tarjetas de datos.
  el.innerHTML=`<div class="pz">
    <div class="pz-franja" style="background:var(--acc-club)">
      <div class="pz-franja-sub" style="margin:0 0 4px">🏕️ Año ${G.year} · Una nueva era empieza</div>
      <div class="pz-franja-num" style="font-size:38px">Nace un club</div>
    </div>
    <div class="pz-label" style="margin:12px 0 6px">Tu historial como entrenador</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center">
      <div class="pz-tarjeta" style="margin:0"><div class="pz-efectos">Años entrenando</div><div class="pz-num" style="font-size:22px">${coachingYears}</div></div>
      <div class="pz-tarjeta" style="margin:0"><div class="pz-efectos">Reputación alcanzada</div><div class="pz-num" style="font-size:22px">${coachRep}/100</div></div>
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Tu club</div>
    <div class="pz-tarjeta" style="border-left:3px solid var(--acc-club)">
      <b>${esc(clubName)}</b>
      <div class="pz-efectos">Especialidad: <b>${specLabel}</b>${filData?` · Filosofía: <b>${filData.label}</b>`:''}</div>
      <div style="margin-top:6px">${filData?filData.desc:'Gestión flexible del club.'}</div>
      ${d?`<div class="pz-efectos" style="margin-top:6px">Presupuesto: <span class="pz-num">${fmtEur(d.presupuesto)}</span> · Capitanía: <b>${esc(d.plantilla[0].name)}</b>${conTigo.length?` · Contigo desde antes: ${conTigo.map(r=>esc(r.name)).join(', ')}`:''}</div>`:''}
    </div>
    <p style="line-height:1.6"><b>Tu experiencia como entrenador te ha preparado para esto.</b> Ahora gestionas un equipo completo. Plantilla, sponsors, instalaciones, objetivos. El monte te enseñó como corredor. Tus atletas te enseñaron como entrenador. Ahora el club es tuyo.</p>
    <button class="pz-btn" style="background:var(--acc-club);border-color:var(--acc-club)" onclick="G.screen='clubHub';G.activeTab='game';autoSave();render()">Fundar el club →</button>
  </div>`;
}

window.rejectClubOffer=()=>{
  G._clubFromLife=false;   // por si volvió atrás desde la fundación
  G._clubOfferDelay=coachAnios()+2;
  showToast('Les dices que no de momento. Volverán a llamar.');
  G.screen='coachHome';
  autoSave();render();
};

// RC-59 (v115): uno por año como mucho, antes los que más te ganaron, y nunca el rival de un atleta tuyo.
// Se iba uno de cada cuatro cada temporada, con hijos ya adultos, de nombre vasco y bandera del padre.
function checkRivalRetirements(){
  if(!G.carreraVida||G.lifecyclePhase!=='coach')return;
  if(!G.rivalRetirements)G.rivalRetirements={};
  if(!G.rivalChildren)G.rivalChildren=[];
  if(Math.random()>0.5)return;
  const deLosTuyos=coachAtletasVivos().map(s=>s.coachAthlete.rivalName);
  const quedan=RIVALS_POOL.filter(r=>r.tier<=2&&!G.rivalRetirements[r.name]&&!deLosTuyos.includes(r.name));
  if(!quedan.length)return;
  const ganadas=r=>(G.nemesisLog&&G.nemesisLog[r.name]&&G.nemesisLog[r.name].wins)||0;
  const r=shuffle(quedan).sort((a,b)=>ganadas(b)-ganadas(a))[0];
  const chica=Math.random()<0.5,nombres=(HIJOS_NOMBRES[r.flag]||HIJOS_NOMBRES['🇪🇸'])[chica?1:0];
  const nombre=nombres[Math.floor(Math.random()*nombres.length)];
  const child={
    name:`${nombre} ${r.name.split(' ').slice(-1)[0]}`,flag:r.flag,chica,
    parentName:r.name,parentWins:ganadas(r),
    debut:G.year+2+Math.floor(Math.random()*3),   // empieza a entrenar ahora; correrá dentro de unos años
  };
  G.rivalRetirements[r.name]={year:G.year,child};
  G.rivalChildren.push(child);
  G.seasonDiary=G.seasonDiary||[];
  G.seasonDiary.push({
    year:G.year, age:G.runner.age||25,
    text:`${r.name} cuelga las zapatillas. Su ${chica?'hija':'hijo'} ${nombre} empieza a entrenar.`,
    highlight:'Relevo generacional',
  });
}

function checkLifeExtraAthlete(){
  if(!G.carreraVida||G.lifecyclePhase!=='coach')return;
  if((G.coachSeason||1)%2!==0)return; // cada 2 temporadas
  if(Math.random()>0.40)return;
  const usedIds=[
    ...(G.coachAthleteHistory||[]).map(a=>a.id),
    G.coachAthlete?.id,
    ...(G.coachRoster||[]).map(s=>s&&s.coachAthlete&&s.coachAthlete.id),   // v96: tampoco los de otros huecos
  ].filter(Boolean);
  const usedNames=(G.coachAthleteHistory||[]).map(a=>a.name);   // el historial guarda el nombre, no el id
  const available=LIFE_EXTRA_ATHLETES.filter(a=>!usedIds.includes(a.id)&&!usedNames.includes(a.name));
  if(!available.length)return;
  const pick=available[Math.floor(Math.random()*available.length)];
  G.pendingLifeAthleteOffer={...pick,currentStats:{...pick.baseStats}};
  G.screen='lifeAthleteOffer';
}

// ══════════════════════════════════════
//  CARRERA DE VIDA — CV-4: TRANSICIÓN AL RETIRO
function renderLifeRetirement(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';

  const totalRaces=finishedResults(G.careerHistory).length;   // v96: sin los DNF
  const totalWins=finishedResults(G.careerHistory).filter(r=>r.pos===1).length;
  const totalPodiums=finishedResults(G.careerHistory).filter(r=>r.pos<=3).length;
  const totalPrize=G.careerHistory.reduce((a,r)=>a+(r.prize||0),0);
  const yearsActive=G.year-1;
  const age=G.runner.age||25;
  const name=esc(G.runner.name||yo('{El corredor|La corredora}'));
  const modeLabel=modeLabelOf(G.gameMode);   // T54 (v93)

  let legacy=legadoTxt(totalWins,totalRaces);

  const a=atletaVida();
  const athleteFirst=a?esc(a.name.split(' ')[0]):null;

  // Texto narrativo de transición según si tiene atleta o no
  const cuerpo=age>=38?'El cuerpo ha dado todo lo que tenía.':age>=30?'Podrías seguir, pero has decidido que es ahora.':'Lo dejas pronto, con piernas para muchos años más.';   // RC-114 (v116)
  const transitionText=a
    ? `${cuerpo} ${athleteFirst} compite dentro de pocas semanas. Todavía tienes trabajo pendiente, pero de otro tipo.`
    : `${cuerpo} Hay gente joven ahí fuera que necesita a alguien que entienda lo que es correr de verdad. Alguien como tú.`;

  const btnText=a
    ? yo(`Continuar como entrenador{|a} de ${athleteFirst} →`)
    : yo('Buscar un atleta y continuar como entrenador{|a} →');

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento de cierre: franja oscura, cifras de
  // la trayectoria y el paso a Entrenador con su acento.
  const cifra=(l,v)=>`<div class="pz-tarjeta" style="margin:0;padding:8px 4px;text-align:center"><div class="pz-efectos">${l}</div><div class="pz-num" style="font-size:20px">${v}</div></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja cierre">
      <div class="pz-franja-sub" style="margin:0 0 4px">🏔 ${name} · ${age} años · ${modeLabel}</div>
      <div class="pz-franja-num" style="font-size:34px">Fin de la carrera deportiva</div>
    </div>
    <div class="pz-label" style="margin:12px 0 6px">Trayectoria completa</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
      ${[['Temporadas',yearsActive],['Ranking final',rankingTxt()],['Carreras',totalRaces],['Victorias',totalWins],['Podios',totalPodiums],['Premios',fmtEur(totalPrize)]].map(([l,v])=>cifra(l,v)).join('')}
    </div>
    <p style="margin:14px 0"><b>Legado:</b> ${legacy}</p>
    <p style="font-style:italic;line-height:1.6;border-left:3px solid var(--acc-entrenador);padding-left:12px">«${transitionText}»</p>
    ${a?`<div class="pz-tarjeta" style="display:flex;align-items:center;gap:12px;border-color:var(--acc-entrenador)">
      <span style="font-size:24px">${a.flag}</span>
      <span><b>${esc(a.name)}</b><div class="pz-efectos">${a.age} años · ${specDe(a.spec,a)} · ${LIFE_POTENTIAL_LABEL[a.potential]?.label||''}</div></span>
    </div>`:''}
    <button class="pz-btn" style="margin-top:8px;background:var(--acc-entrenador);border-color:var(--acc-entrenador)" onclick="confirmLifeCoachTransition()">${btnText}</button>
    <button class="pz-btn sec" onclick="G.screen='retirement';autoSave();render()">Terminar aquí — ver tu historia</button>
    <button class="pz-btn sec" onclick="backToMainMenu()">Nueva partida desde cero</button>
  </div>`;
}

// La fama de corredor abre puertas como entrenador (CR-24)
function repPorFama(){
  const tiene=id=>(G.unlockedAchievements||[]).includes(id);
  return (tiene('fame_1k')?10:0)+(tiene('fame_10k')?15:0)+(tiene('followers_25k')?20:0)+(tiene('followers_50k')?25:0);
}
window.confirmLifeCoachTransition=()=>{
  // Sin atleta: se elige uno. La oferta lleva la marca de que vienes de retirarte (RC-38, v115)
  if(!atletaVida()){
    if(!G.pendingLifeAthleteOffer?.desdeRetirada){
      const available=LIFE_ATHLETE_POOL.filter(a=>
        !(G.lifePendingAthletes||[]).map(x=>x.id).includes(a.id)&&!(G.coachAthleteHistory||[]).some(h=>h.name===a.name)
      );
      const pick=available.length?available[Math.floor(Math.random()*available.length)]:LIFE_ATHLETE_POOL[0];
      G.pendingLifeAthleteOffer={...pick,currentStats:{...pick.baseStats},desdeRetirada:true};
    }
    G.screen='lifeAthleteOffer';autoSave();render();return;
  }
  // Tiene atleta — transición directa a entrenador
  G.lifecyclePhase='coach';
  G.runner.age=(G.runner.age||25)+1;   // empieza el año siguiente (RC-56, v115)
  preparaLadoEntrenador();

  // v115: la confianza, la carga y la temporada del atleta se quedan como estaban. Se ponían a 60 y a cero.
  G.coachReputation=Math.min(100,(G.coachReputation||0)+repPorFama());
  G.coachSeason=G.coachSeason||1;
  // Desbloquear modo entrenador en localStorage
  try{
    const ul=LS.json('unlocked',{});
    ul.coach=true;
    LS.set('unlocked',JSON.stringify(ul));
  }catch(e){}
  showToast(`${G.coachAthlete.name.split(' ')[0]} te espera. Empieza una nueva etapa.`);
  G.screen='coachIntro';
  autoSave();render();
};

function renderCoachIntro(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';

  const a=atletaVida();
  const directo=!!G.lifeAthlete?.desdeRetirada;   // sin solapamiento
  const athleteName=a?esc(a.name.split(' ')[0]):'tu atleta';
  const athleteAge=a?a.age:'joven';
  const athleteSpec=a?a.spec:'todoterreno';

  // Legado de Clásico
  const totalRaces=finishedResults(G.careerHistory).length;   // v96: sin los DNF
  const totalWins=finishedResults(G.careerHistory).filter(r=>r.pos===1).length;
  const topRanking=G.ranking||999;
  const totalPrize=(G.careerHistory||[]).reduce((a,r)=>a+(r.prize||0),0);
  const yearsActive=G.year-1;
  // RC-109 (v115): lo que cambia al dejar de correr, dicho. Antes desaparecía sin una línea.
  const fama=repPorFama(),pat=Object.values(G.sponsors||{}).filter(Boolean).length;
  const llevas=[`Reputación en el banquillo: <b class="pz-num">${G.coachReputation||0}/100</b>${fama?` (<span class="pz-mas">+${fama}</span> por lo que corriste)`:''}`,
    `La confianza de ${athleteName}: <b class="pz-num">${G.coachTrust}/100</b>`,`Tus ahorros: <b class="pz-num">${fmtEur(G.money||0)}</b>`];
  const dejas=['El sueldo y la jornada de siempre',pat?(pat===1?'Tu patrocinador':`Tus ${pat} patrocinadores`):'',G.ownBrand?'Tu marca de ropa':'',
    G.club&&G.club.id!=='none'?`Tu sitio en ${esc(G.club.name)}`:'',(G.debt||0)>0?`Una deuda de ${fmtEur(G.debt)}`:''].filter(Boolean);

  // Paso 6 de la dirección visual (2026-10-30): tipo Momento: transición narrativa con franja del
  // acento de Entrenador, el legado en cifras y el atleta.
  const cifra=(l,v,ancho)=>`<div class="pz-tarjeta" style="margin:0;padding:8px 4px;text-align:center${ancho?';grid-column:1/-1':''}"><div class="pz-efectos">${l}</div><div class="pz-num" style="font-size:20px">${v}</div></div>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja" style="background:var(--fill-entrenador)">
      <div class="pz-franja-sub" style="margin:0 0 4px">📋 Año ${G.year} · Tu próximo capítulo comienza</div>
      <div class="pz-franja-num" style="font-size:34px">${yo('Ahora, entrenador{|a}')}</div>
    </div>
    <div class="pz-label" style="margin:12px 0 6px">Lo que corriste</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      ${cifra('Temporadas',yearsActive)}${cifra('Carreras',totalRaces)}${cifra('Victorias',totalWins)}${cifra('Ranking mejor',topRanking+'.º')}${cifra('Premios ganados',fmtEur(totalPrize),true)}
    </div>
    <div class="pz-label" style="margin:14px 0 6px">Tu atleta</div>
    <div class="pz-tarjeta" style="display:flex;align-items:center;gap:12px;border-left:3px solid var(--acc-entrenador)">
      <span style="font-size:26px">${a?a.flag:'🇪🇸'}</span>
      <span><b>${athleteName}</b><div class="pz-efectos">${athleteAge} años · ${athleteSpec}</div></span>
    </div>
    <div class="pz-diag mas"><b>Lo que te llevas</b>${llevas.map(x=>`<div>${x}</div>`).join('')}</div>
    <div class="pz-diag"><b>Lo que dejas</b>${dejas.map(x=>`<div>${x}</div>`).join('')}</div>
    <p style="line-height:1.6"><b>${directo?`${athleteName} no sabe todavía qué esperar de ti.`:`${athleteName} ya te conoce de cuando aún competías.`}</b> Ahora empieza una nueva etapa: ${gen('{lo|la}',a)} guiarás tú. Entrenamientos, carreras, su desarrollo. El monte te enseñó. Ahora es tu turno de enseñar.</p>
    <button class="pz-btn" style="background:var(--acc-entrenador);border-color:var(--acc-entrenador)" onclick="G.screen=G.coachTrainerStyle?'coachHome':'coachStyleSelect';G.activeTab='game';autoSave();render()">Al banquillo →</button>
  </div>`;
}

// T29b (v87): panel de deuda con amortización voluntaria. Se pinta en «Entre
// carreras» y en Finanzas para que la deuda sea una decisión recurrente.
function debtPanel(){
  if((G.debt||0)<=0)return '';
  const cfg=modeCfg().bankruptcy||{interest:0.12,minPay:0.25};
  const frozen=!!G.forcedFullTime;
  const nextInt=frozen?0:Math.round(G.debt*(cfg.interest||0.12));
  // Paso 6 de la dirección visual (2026-10-30): la deuda como tarjeta de estado con la cifra y
  // un diagnóstico, y la amortización como botones secundarios. Sin hex.
  const btn=(lbl,val,dis)=>`<button class="pz-btn sec" style="margin:0" ${dis?'disabled':''} onclick="doPayDebt(${val})">${lbl}</button>`;
  // RC-134 (v121): el −3 de Mental pasaba sin decirlo
  return `<div class="pz-tarjeta pz">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="pz-label">Deuda pendiente</span><span class="pz-num pz-menos" style="font-size:22px">${fmtEur(-G.debt)}</span></div>
      <div class="pz-diag ${frozen?'ojo':'menos'}">${frozen
          ?'Intereses congelados mientras estés a jornada completa. Todo lo que ganes va aquí.'
          :`Al cerrar la temporada se amortiza el ${Math.round((cfg.minPay??0.25)*100)} % de tu saldo y el resto genera <span class="pz-num">€${nextInt}</span> de intereses (${Math.round((cfg.interest||0.12)*100)} %).`}</div>
      <div class="pz-diag menos">Cada temporada que cierres con deuda te quita ${DEUDA_MENTAL} de Mental.</div>
      ${frozen?'':`<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px">
        ${btn('−€100',100,(G.money||0)<100)}
        ${btn('−€500',500,(G.money||0)<500)}
        ${btn('Todo',"'all'",(G.money||0)<=0)}
      </div>`}
    </div>`;
}

// T29 (v86) — escalón 2: vuelta forzosa a jornada completa.
// Paso 6 de la dirección visual (2026-10-30): tipo Momento negativo, referencia «Crisis de
// deuda» (§ 5 y § 7): franja oscura con la cifra, qué cambia desde hoy, el texto y el aviso
// en ámbar (antes iba en caja verde: hallazgo de la revisión visual). Sin hex.
function renderDebtCrisis(){
  const el=$main();
  hideChrome();
  const cfg=modeCfg().bankruptcy||{soft:500,hard:null};
  el.innerHTML=`<div class="pz">
    <div class="pz-franja negativo">
      <svg class="pz-franja-fondo" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 12 L60 18 L110 14 L160 30 L210 38 L260 50 L300 56" style="fill:none;stroke:var(--card);stroke-width:2"/></svg>
      <div class="pz-franja-sub" style="position:relative;margin:0 0 4px">No llegas · temporada ${G.year}</div>
      <div class="pz-franja-num" style="position:relative">${fmtEur(-(G.debt||0))}</div>
      <div class="pz-franja-sub" style="position:relative">de deuda</div>
    </div>
    <div class="pz-label" style="margin:6px 0">Qué cambia desde hoy</div>
    <div class="pz-tarjeta pz-estado">
      <div class="pz-linea"><span class="pz-diag menos">Vuelves a jornada completa</span></div>
      <div class="pz-linea"><span class="pz-diag menos">Te quedas sin staff, y no se te cobra</span></div>
      <div class="pz-linea"><span class="pz-diag">Cada euro que entre irá a la deuda; cuando esté saldada, vuelves a elegir jornada</span></div>
    </div>
    <p class="pz-sub" style="color:var(--ink);line-height:1.6">El alquiler no espera. Vuelves al turno de siempre y entrenas con lo que sobra, que es poco. Cada euro que entre irá a la deuda antes que a tu bolsillo. Cuando esté saldada, volverás a elegir tu jornada.</p>
    ${cfg.hard!=null?`<div class="pz-diag ojo" style="margin-bottom:14px"><span>Si la deuda llega a <b class="pz-num">€${cfg.hard}</b> estando ya a jornada completa, la carrera deportiva se acaba.</span></div>`:''}
    <button class="pz-btn" onclick="G.screen=G._screenAfterCrisis||'workSetup';G._screenAfterCrisis=null;render()">Seguir adelante →</button>
  </div>`;
}

// T29 (v86) — escalón 3: la partida queda visitable pero no jugable.
function renderCareerEnd(){
  const el=$main();
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';
  const hist=finishedResults(G.careerHistory);   // v96: sin los DNF
  const totalWins=hist.filter(r=>r.pos===1).length;
  const totalPodiums=hist.filter(r=>r.pos<=3).length;
  const modeLabel=modeLabelOf(G.gameMode);   // T54 (v93)
  const motivo=G.careerEnded==='bankruptcy'
    ?'Las deudas pudieron con el proyecto. Trabajando a jornada completa y sin margen para entrenar, no había forma de remontar.'
    :'La carrera deportiva ha terminado.';
  // Paso 6 de la dirección visual (2026-10-30): variante por quiebra del Cierre: franja oscura
  // del momento negativo con la deuda y la trayectoria del cierre. Sin hex.
  el.innerHTML=`<div class="pz">
    <div class="pz-franja negativo">
      <svg class="pz-franja-fondo" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 12 L70 20 L130 18 L180 34 L240 44 L300 58" style="fill:none;stroke:var(--card);stroke-width:2"/></svg>
      <div class="pz-franja-sub" style="position:relative;margin:0 0 4px">Se acabó · ${esc(G.runner.name||yo('{El corredor|La corredora}'))} · ${G.runner.age||25} años · ${modeLabel}</div>
      <div class="pz-franja-num" style="position:relative">${fmtEur(-(G.debt||0))}</div>
      <div class="pz-franja-sub" style="position:relative">de deuda final</div>
    </div>
    <p class="pz-sub" style="color:var(--ink);line-height:1.6">${motivo}</p>
    ${G.debtInterestTotal>0?`<div class="pz-diag ojo" style="margin-bottom:12px">Intereses pagados a lo largo de la carrera: <span class="pz-num">€${G.debtInterestTotal}</span>.</div>`:''}
    <div class="pz-label" style="margin:6px 0">Trayectoria</div>
    <div class="pz-tarjeta" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
      ${[['Temporadas',Math.max(0,G.year-1)],['Ranking final',rankingTxt()],['Carreras',hist.length],['Victorias',totalWins],['Podios',totalPodiums],['Km totales',Math.round(G.totalCareerKm||0)+' km']].map(([l,v])=>`<div><div class="pz-label">${l}</div><div class="pz-num" style="font-size:22px">${v}</div></div>`).join('')}
    </div>
    <button class="pz-btn" onclick="backToMainMenu()">← Menú principal</button>
  </div>`;
}

function renderRetirement(){
  const el=$main();
  // hide persistent UI
  hideChrome();
  const fb=document.getElementById('fin-bar');if(fb)fb.style.display='none';

  const totalRaces=finishedResults(G.careerHistory).length;   // v96: sin los DNF
  const totalWins=finishedResults(G.careerHistory).filter(r=>r.pos===1).length;
  const totalPodiums=finishedResults(G.careerHistory).filter(r=>r.pos<=3).length;
  const totalPrize=G.careerHistory.reduce((a,r)=>a+(r.prize||0),0);
  const yearsActive=G.year-1;
  const age=G.runner.age||25;
  const name=esc(G.runner.name||yo('{El corredor|La corredora}'));

  let legacy=legadoTxt(totalWins,totalRaces);
  if(age>=EDAD_ULTIMA_TEMPORADA&&G.gameMode!=='expres')legacy+=` Competir hasta los ${age} no está en ninguna clasificación, y casi nadie puede contarlo.`;   // RC-74

  const modeLabel=modeLabelOf(G.gameMode);   // T54 (v93)

  // Paso 6 de la dirección visual (2026-10-30): tipo Cierre, referencia «Fin de carrera» (§ 5
  // y § 7): portada de montaña con la línea llegando al final, legado destacado, trayectoria
  // en cifras y el diario como línea de tiempo. Sin hex.
  el.innerHTML=`<div class="pz">
    <div class="pz-franja cierre" style="padding-top:30px">
      <svg class="pz-franja-fondo" viewBox="0 0 300 80" preserveAspectRatio="none" style="height:80%;opacity:.3"><path d="M0 80 L0 60 L50 38 L90 52 L140 20 L190 44 L240 26 L300 40 L300 80Z" style="fill:var(--line2)"/><path d="M0 70 L60 62 L120 48 L180 40 L240 30 L292 22" style="fill:none;stroke:var(--carrera-t);stroke-width:2.5"/><circle cx="292" cy="22" r="4" style="fill:var(--carrera-t)"/></svg>
      <div class="pz-franja-sub" style="position:relative;margin:0 0 2px">Fin de carrera</div>
      <div class="pz-franja-num" style="position:relative;font-size:40px">${name}</div>
      <div class="pz-franja-sub" style="position:relative">${age} años · ${modeLabel}</div>
    </div>
    <div class="pz-tarjeta" style="border-color:var(--acc);border-width:1.5px"><div class="pz-label">Legado</div><div style="font-size:17px;line-height:1.5;margin-top:4px">${legacy}</div></div>
    <div class="pz-label" style="margin:6px 0">Trayectoria</div>
    <div class="pz-tarjeta" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
      ${[['Temporadas',yearsActive],['Ranking final',rankingTxt()],['Carreras',totalRaces],['Victorias',totalWins],['Podios',totalPodiums],['Premios',fmtEur(totalPrize)]].map(([l,v])=>`<div><div class="pz-label">${l}</div><div class="pz-num" style="font-size:24px">${v}</div></div>`).join('')}
    </div>
    ${(G.seasonDiary||[]).length>0?`<div class="pz-label" style="margin:6px 0">📓 Diario</div>
    <div class="pz-tarjeta" style="padding-left:24px;position:relative">
      <div style="position:absolute;left:14px;top:18px;bottom:18px;width:2px;background:var(--line)"></div>
      ${G.seasonDiary.slice(-5).reverse().map(e=>`<div style="position:relative;padding:6px 0 12px">
        <span style="position:absolute;left:-14px;top:12px;width:8px;height:8px;border-radius:50%;background:var(--acc)"></span>
        <div style="display:flex;justify-content:space-between;gap:8px"><span class="pz-label">Año ${e.year} · ${e.age} años</span><span class="pz-num" style="font-size:14px">${e.highlight}</span></div>
        <div class="pz-efectos" style="line-height:1.55;margin-top:2px">${esc(e.text||'')}</div>
      </div>`).join('')}
    </div>`:''}
    <button class="pz-btn" onclick="G=freshState();render()">Nueva partida →</button>
    ${G.carreraVida&&['runner','overlap'].includes(G.lifecyclePhase)?`<button class="pz-btn sec" onclick="G.screen='lifeRetirement';autoSave();render()">← Volver: aún puedes seguir en el banquillo</button>`:''}
  </div>`;
}

// ══════════════════════════════════════
//  FLUJO POST-CARRERA
// ══════════════════════════════════════
// Continuar desde pantalla de resultado: en modo normal va a gestión, en exprés avanza directamente
window.postRaceContinue=()=>{
  if(G.gameMode==='expres'){afterRace();return;}
  // RC-51 (v125): aquí se rearmaba la recuperación: yendo a «← Ver resumen» y volviendo, descansabas gratis sin fin
  G.screen='betweenManage';render();
};
// ══════════════════════════════════════
//  MODO ENTRENADOR — RENDER & LOGIC
// ══════════════════════════════════════
window.afterRace=()=>{
  // Lo que dieron los bloques lo enseña la próxima previa; los sumados estando de baja esperan a que vuelvas
  if(G._raceResult?.kind!=='baja')G.trainingNews=[];
  G.taperBonus=false;   // la descarga vale para una sola carrera
  // v96 · secuela: cada carrera que pasa (corrida, abandonada o de baja) devuelve un 15 %
  // de lo pendiente, salvo si llegas con la carga corporal en aviso 2.
  if(getBodyLoad()<getLoadThresholdsByMode().warningLevel2)recoverInjurySequel(INJURY_SEQUEL_RECOVERY.perRace);
  G.currentRaceIdx++;
  const isExpres=G.gameMode==='expres';
  if(G.currentRaceIdx>=G.selectedRaces.length){endSeasonRaces(isExpres?'expresSeasonBalance':'seasonBalance');render();return;} // T25 (v89)
  // In Express, cap injury blocking at 1 race
  if(isExpres&&(G.injuryRacesLeft||0)>1)G.injuryRacesLeft=1;
  // De baja también se entrena: los trimestres ya acabados se suman, y el cruzado acorta la baja. Solo se
  // sumaban al salir a correr, así que no la acortaba nunca (v120)
  if((G.injuryRacesLeft||0)>0)applyTrainingUpTo(G.selectedRaces[G.currentRaceIdx].quarter||1);
  // Handle injury race blocking
  if((G.injuryRacesLeft||0)>0){
    G.injuryRacesLeft--;
    const race=G.selectedRaces[G.currentRaceIdx];
    const motivo=motivoBaja();
    const remaining=G.injuryRacesLeft;
    recordDNF(race,'lesion',{injured:true,injuryLabel:motivo}); // T104 (v88): id · T45 (v89): forma única de DNF · v96: también en careerHistory
    // Paso 6 (dirección visual) · T122: el resultado como datos
    G._raceResult={kind:'baja',raceName:race?.name||'Próxima carrera',inj:{label:motivo},
      fisio:hasFisio(),remaining,cost:race?.cost||0,prize:premioMax(race)};
    G.screen='raceResult';
    render();autoSave();
    return;
  }
  if(G.injuryType&&INJURY_TYPES[G.injuryType]?.canRace===false){
    applyInjuryToRaceStart();
    G.injuryType=null;G.injuryStatus=null;G.injuryRacesLeft=0;
  } else if(G.injuryType&&INJURY_TYPES[G.injuryType]?.canRace===true){
    applyInjuryToRaceStart();
  }
  // T74 (v95): aquí solo se llamaba a resetRaceFlags(). Con evento entre carreras
  // da igual, porque handleEv acaba en goNextRace(), que limpia las dos cosas; pero
  // sin evento (35 % de las veces) se iba directo a la preparación y la carrera
  // siguiente heredaba la condición del día —no se volvía a generar—, los geles,
  // el calentamiento y la estrategia de salida de la anterior.
  resetRaceFlags();resetRaceDayState();
  if(isExpres){G.pendingEvent=null;G.screen='expresPrep';render();return;}
  const hasFisioVal=G.spending.fisio||G.club?.hasFisio;
  // DEV: evento armado desde el panel. Con él no se tira el dado, así que la secuencia
  // aleatoria solo cambia cuando hay algo armado.
  const fb=window.devTake?.('betweenEvent');
  const forcedBetween=fb?BETWEEN_EVENTS.find(e=>e.id===fb):null;
  if(forcedBetween||Math.random()<0.65){
    const ev={...(forcedBetween||BETWEEN_EVENTS[Math.floor(Math.random()*BETWEEN_EVENTS.length)])};
    // T18: el fisio solo neutraliza el susto si el cuerpo está por debajo del
    // umbral en el que deja de cubrir. Cargado, el evento se resuelve normal.
    if(ev.id==='injury'&&hasFisioVal&&getBodyLoad()<(modeCfg().fisio?.onset??65)){
      ev.desc='Sientes algo en la rodilla pero el fisio te trata a tiempo.';
      ev.choices=[{text:'Perfecto, a por la siguiente',effect:'nothing'}];
    }
    G.pendingEvent=ev;G.screen='betweenRace';
  }else{G.pendingEvent=null;G.screen='preRacePrep';}
  render();
};
