// ═══════════════════════════════════════════════════════════════════════════
//  RENDER · NÚCLEO — chasis compartido por los cinco modos
// ═══════════════════════════════════════════════════════════════════════════
// T53 (v92): render.js había llegado a 4.252 líneas y 143 declaraciones de nivel
// raíz, con once responsabilidades dentro. Era donde acababa el código de
// cualquier pantalla nueva por pura gravedad. Partido en tres por tema.
//
// Aquí vive lo que usan TODOS los modos:
//   · utilidades de formato y de pintado (fmt, esc, topBar, progBar, raceStats…)
//   · el chrome: barra de finanzas, pestañas, avisos, overlays y tutorial
//   · el router — render() y la tabla de rutas
//   · las pantallas comunes: logros, ranuras de guardado, selección de modo, intro
//
// Los tres ficheros comparten un único ámbito global, como todos los .js del
// proyecto: no hay módulos ni bundler, así que partir el fichero no cambia qué
// ve cada función. Lo único que importa es el orden de carga de index.html, y
// dentro de estos tres no hay ninguna sentencia de nivel raíz que dependa de
// otra (solo tres declaraciones, y las tres son literales).

// RC-33 (v126): cada logro, en su modo. Pasar temporadas en Ultratrail daba «Una década corriendo».
function modosDeLogro(){
  if(G.canicrossMode||G.gameMode==='canicross')return ['cn'];
  if(['backyard','ultra','ultratrail'].includes(G.gameMode))return ['ut'];
  if(G.gameMode==='coach')return ['coach'];
  if(G.gameMode==='club')return ['club'];
  if(G.gameMode==='expres')return ['','expres'];
  if(G.carreraVida)return {overlap:['','coach'],coach:['coach'],club:['club']}[G.lifecyclePhase]||[''];
  return [''];
}
// RC-179: la temporada del modo que juegas. Ponía «año 1» en todos los que no son Clásico
function anioDeLogro(){
  if(prEnFase())return G.prote.anio||1;
  if(G.canicrossMode||G.gameMode==='canicross')return G.cnSeason||1;
  if(G.gameMode==='ultratrail'&&G.ut)return G.ut.temporada||1;
  if(G.gameMode==='coach')return coachAnios()||1;
  if(G.gameMode==='club')return G.clubModeData?.temporada||1;
  return G.year||1;
}
const DIF_ORDEN=['facil','medio','dificil','hardcore'];
// cierre: se está cerrando la temporada, así que también se miran los de «una temporada entera»
function checkAndUnlockAchievements(cierre){
  if(!G.unlockedAchievements)G.unlockedAchievements=[];
  if(!G.achievementMeta)G.achievementMeta={};
  const modos=modosDeLogro(),meta={difficulty:G.gameMode||'medio',year:anioDeLogro()};
  const hoy=ACHIEVEMENTS.filter(a=>modos.includes(a.mode||'')&&(!a.cierre||cierre===true)&&!G.unlockedAchievements.includes(a.id)&&a.check());
  if(!hoy.length)return hoy;
  hoy.forEach(a=>{G.unlockedAchievements.push(a.id);G.achievementMeta[a.id]={...meta};});
  // En el navegador queda la vez más difícil. Y solo se avisa de los que no tenías ya de otra partida (G-25)
  const ga=LS.json('globalAchs',{}),nuevos=hoy.filter(a=>!ga[a.id]),dif=DIF_ORDEN.indexOf(meta.difficulty);
  hoy.forEach(a=>{const ya=ga[a.id];if(!ya||(DIF_ORDEN.includes(ya.difficulty)&&dif>DIF_ORDEN.indexOf(ya.difficulty)))ga[a.id]={...meta};});
  LS.set('globalAchs',JSON.stringify(ga));
  if(nuevos.length>3)showToast(`${nuevos.length} logros nuevos`);
  else nuevos.forEach(a=>showToast(`Logro: ${a.label}`));
  return hoy;
}
// RC-101 (v114): una sola puerta a los logros, que apunta de dónde vienes. «Ver todos» no lo hacía, y su
// «Volver» te dejaba en la portada con la partida viva debajo.
window.abrirLogros=()=>{
  if(G.screen!=='achievements'){G._achPrev=G.screen;G._achPrevTab=G.activeTab;}
  G.screen='achievements';render();
};
const ACH_ICONO={'':'corredor',expres:'rayo',coach:'entrenador',club:'bandera',cn:'perro',ut:'temporada'};
function renderAchievements(){
  const el=$main();
  if(!G._achF)G._achF={mode:'all',rarity:'all',status:'all',tab:'all'};
  if(!G._achF.tab)G._achF.tab='all';
  const f=G._achF;
  const globalAchs=LS.json('globalAchs',{});
  // Paso 6 de la dirección visual (2026-10-30): tipo Lista (§ 2 Comunes): la rareza como escala
  // de grises (más rara, más oscura), no como colores; filtros como chips. Sin hex.
  const RARITY={easy:{l:'Fácil',st:'border:1px solid var(--line2);color:var(--ink2)'},medium:{l:'Medio',st:'background:var(--tier-regional);color:var(--ink)'},
    hard:{l:'Difícil',st:'background:var(--tier-nacional);color:var(--card)'},legendary:{l:'Legendario',st:'background:var(--tier-elite);color:var(--card)'},joke:{l:'Secreto',st:'border:1px dashed var(--line2);color:var(--ink2)'}};
  const rb=a=>{const r=RARITY[a.rarity]||{l:'',st:''};return`<span class="pz-chip" style="${r.st};margin:0">${r.l}</span>`;};
  const totalUnlocked=ACHIEVEMENTS.filter(a=>globalAchs[a.id]).length;   // en el navegador quedan ids de logros que ya no existen
  let list=ACHIEVEMENTS.filter(a=>{
    if(f.tab==='normal'&&a.mode)return false;
    if(f.tab!=='all'&&f.tab!=='normal'&&a.mode!==f.tab)return false;
    if(f.rarity!=='all'&&a.rarity!==f.rarity)return false;
    const isUnlocked=!!globalAchs[a.id];
    if(f.status==='unlocked'&&!isUnlocked)return false;
    if(f.status==='pending'&&isUnlocked)return false;
    return true;
  });
  const chip=(label,field,val)=>`<button class="pz-chip" onclick="G._achF.${field}='${val}';render()" style="cursor:pointer;margin:0;${f[field]===val?'background:var(--ink);color:var(--card);border:1px solid var(--ink)':'background:var(--card);border:1px solid var(--line2);color:var(--ink2)'}">${label}</button>`;
  const tabBtn=(label,val)=>{const active=f.tab===val;return`<button onclick="G._achF.tab='${val}';render()" style="flex:1 0 22%;padding:10px 6px;border:none;border-bottom:2.5px solid ${active?'var(--acc)':'transparent'};background:transparent;color:${active?'var(--ink)':'var(--ink3)'};font:inherit;font-size:14px;font-weight:${active?'600':'500'};cursor:pointer">${label}</button>`;};
  el.innerHTML=`<div class="pz">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div><div class="pz-titulo" style="margin:0">Logros</div><div class="pz-efectos"><span class="pz-num">${totalUnlocked}</span> de ${ACHIEVEMENTS.length} conseguidos</div></div>
      <button class="pz-btn sec" style="width:auto;padding:7px 12px;margin:0" onclick="G.screen=G._achPrev||'modeSelect';if(G._achPrevTab)G.activeTab=G._achPrevTab;render()">← Volver</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;border-bottom:1px solid var(--line);margin:12px 0">${[['Todos','all'],['Carrera','normal'],['Exprés','expres'],['Entrenador','coach'],['Club','club'],['Canicross','cn'],['Ultra','ut']].map(([l,v])=>tabBtn(l,v)).join('')}</div>
    <div class="pz-tarjeta">
      <div class="pz-label" style="margin-bottom:6px">Rareza</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${chip('Todos','rarity','all')}${chip('Fácil','rarity','easy')}${chip('Medio','rarity','medium')}${chip('Difícil','rarity','hard')}${chip('Legendario','rarity','legendary')}${chip('Secreto','rarity','joke')}</div>
      <div class="pz-label" style="margin-bottom:6px">Estado</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${chip('Todos','status','all')}${chip('Conseguidos','status','unlocked')}${chip('Pendientes','status','pending')}</div>
    </div>
    <div class="pz-efectos" style="margin-bottom:8px">${list.length} logro${list.length!==1?'s':''} encontrado${list.length!==1?'s':''}</div>
    <div class="pz-tarjeta" style="padding:2px 14px">
      ${list.length===0?`<div class="pz-efectos" style="padding:20px;text-align:center">Sin logros con estos filtros</div>`:
      list.map(ach=>{
        const meta=globalAchs[ach.id];
        const unlocked=!!meta;
        const isJoke=ach.rarity==='joke';
        const isHardDiff=unlocked&&(meta.difficulty==='dificil'||meta.difficulty==='hardcore');
        const modeIcon=f.tab==='all'?icono(ACH_ICONO[ach.mode||''])+' ':'';
        return`<div class="pz-fila" style="align-items:flex-start;${!unlocked?'color:var(--ink3)':''}">
          <span style="font-size:18px;margin-top:1px;${unlocked?'':'opacity:.5'}">${icono(unlocked?'trofeo':'candado')}</span>
          <span class="pz-fila-txt">
            <span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${modeIcon}${unlocked||!isJoke?esc(ach.label):'???'}</b>${rb(ach)}${ach.excl?'<span class="pz-chip" style="margin:0;border:1px solid var(--line2)">Exclusivo</span>':''}${isHardDiff?'<span class="pz-chip" style="margin:0;border:1.5px solid var(--acc)">En difícil</span>':''}</span>
            <div class="pz-efectos">${unlocked||!isJoke?esc(ach.desc):'???'}</div>
            ${meta?`<div class="pz-efectos">Conseguido en ${MODE_LABELS[meta.difficulty]?modeLabelFull(meta.difficulty):meta.difficulty} · año ${meta.year}</div>`:''}
          </span>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
// H15-bis (v95): la barra pintaba siempre G.year y el calendario de Clásico. En
// Entrenador —suelto o en Carrera de Vida— y en Canicross ese año no avanza nunca,
// así que el contador se quedaba congelado toda la partida.
function seasonMonthLabel(){
  const M=['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  // v115: en la Carrera de Vida, el año de la partida; en los modos sueltos, la temporada (RC-39 y RC-56)
  if(finVista()==='club')return G.carreraVida?String(G.year):String(G.clubModeData.temporada||1);
  if(coachViewActive()){
    const cr=(G.coachSelectedRaces||[])[G.coachRaceIdx||0];
    return (G.carreraVida?coachYearDe(G):G.coachSeason||1)+' · '+(cr?M[cr.month||1]:'—');
  }
  if(prEnFase())return G.prote.anio+' · '+M[G.prote.mes];
  if(G.canicrossMode)return (G.cnSeason||1)+' · '+(!G.cnEmpezada&&/^canicross(Preseason|CreateDog)$/.test(G.screen)?'Sep':M[cnMonth()]);
  const curRace=G.selectedRaces&&G.selectedRaces[G.currentRaceIdx||0];
  return G.year+' · '+(curRace?M[curRace.month||1]:QUARTERS[(G.currentQuarter||1)-1].months.split(' · ')[0]);
}
// ══════════════════════════════════════
//  CHASIS (v102 · dirección visual)
// ══════════════════════════════════════
// Vault: Diseño/TG-Direccion-Visual § 3-4. Iconos de línea del chasis (trazo 1,9,
// color heredado por currentColor, clase .ico de index.html). Solo trazados: ningún
// color aquí, para que la regla de hex de content.js no tenga nada que contar.
const ICONOS={
  temporada:'<path d="M3 19.5l5.5-9 3.5 5 2.5-3.5 6.5 7.5z"/><path d="M8.5 10.5l1.5-2.5 1.5 2.5"/>',
  calendario:'<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/>',
  finanzas:'<rect x="3.5" y="6.5" width="17" height="12.5" rx="2"/><path d="M3.5 10h17M15.5 14.5h2"/>',
  corredor:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6"/>',
  reputacion:'<path d="M12 3.8l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>',
  perro:'<circle cx="8" cy="8.5" r="1.7"/><circle cx="16" cy="8.5" r="1.7"/><circle cx="4.8" cy="12.8" r="1.5"/><circle cx="19.2" cy="12.8" r="1.5"/><path d="M12 12c-2.8 0-4.8 3-4.8 5.3 0 1.5 1.4 2 2.4 1.6.9-.4 1.5-.6 2.4-.6s1.5.2 2.4.6c1 .4 2.4-.1 2.4-1.6 0-2.3-2-5.3-4.8-5.3z"/>',
  casa:'<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
  adopcion:'<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0112 7.4 4.2 4.2 0 0119.5 10c0 5.4-7.5 10-7.5 10z"/>',
  obra:'<path d="M14.5 6.5l3 3M5 19l8.5-8.5M12 4.5l7.5 7.5-2.5 2.5L9.5 7z"/>',
  equipo:'<path d="M7 9a5 5 0 0110 0v10a1 1 0 01-1 1H8a1 1 0 01-1-1z"/><path d="M10 4.5V3.5h4v1M7 13.5h10M10.5 13.5v3h3v-3"/>',
  entrenador:'<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 3.5h6v2.5H9zM8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  guardar:'<path d="M5.5 4h10.5l3 3v12a1 1 0 01-1 1H6.5a1 1 0 01-1-1z"/><path d="M8.5 4v4.5h6.5V4M8.5 20v-6h7v6"/>',
  aviso:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3v.2"/>',
  candado:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  trofeo:'<path d="M8 4h8v5a4 4 0 01-8 0zM8 5.5H4.5V7A3.5 3.5 0 008 10.5M16 5.5h3.5V7a3.5 3.5 0 01-3.5 3.5M12 13v4M8.5 20h7M10 20c0-2 .5-3 2-3s2 1 2 3"/>',
  medalla:'<circle cx="12" cy="14.5" r="5.5"/><path d="M9 9.8L6 3.5h4l2 4 2-4h4l-3 6.3M12 12v5"/>',
  rayo:'<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5z"/>',
  campana:'<path d="M6 16.5c1.2-1.2 1.5-2.7 1.5-5.5a4.5 4.5 0 019 0c0 2.8.3 4.3 1.5 5.5zM10 19.5a2 2 0 004 0M12 6.5V4"/>',
  personas:'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3.4 2.6-5 5.5-5s4.9 1.6 5.5 5M15.5 5.800a3 3 0 010 5.400M17 14.300c2 .6 3.1 2.2 3.5 4.7"/>',
  acuerdo:'<path d="M6.5 3.500h8l4 4v13h-12zM14 3.500V8h4.500M9.5 12h5M9.5 15h3"/><path d="M12 18.500c1-1 1.5-1 2 0s1 .5 2-.5"/>',
  megafono:'<path d="M4 10v4h3l9 4.500v-13L7 10zM8 14.500l1.2 5h2.300l-1-4M19 10c.8 1.2.8 2.8 0 4"/>',
  cruz:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  charla:'<path d="M4.5 5.500h15v10.500h-8L7 19.500V16H4.500zM8.5 9.500h7M8.5 12.500h4.5"/>',
  pesas:'<path d="M9 12h6M6.5 7.500v9M9 6v12M15 6v12M17.5 7.500v9M4 10.500v3M20 10.500v3"/>',
  bandera:'<path d="M6 21V4M6 5c4-2 7 2 12 0v8.500c-5 2-8-2-12 0"/>',
  camara:'<rect x="3.5" y="7" width="11.5" height="10.5" rx="2"/><path d="M15 11l5.5-3v8.500L15 13.500z"/>',
  microfono:'<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M6 11.500a6 6 0 0012 0M12 17.500V21M9 21h6"/>',
  libro:'<path d="M12 6.500C10 5 7.5 4.8 4 5v13c3.5-.2 6 0 8 1.5 2-1.5 4.5-1.7 8-1.500V5c-3.5-.2-6 0-8 1.500zM12 6.500v13"/>',
  grafica:'<path d="M4 4v16h16M7.5 15.500l4-5 3 2.5 5-6.5"/>',
  ciclo:'<path d="M19 12a7 7 0 01-12.5 4.300M5 12a7 7 0 0112.5-4.300M17.5 4v4h-4M6.5 20v-4h4"/>',
  balanza:'<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6.500a2.8 2.8 0 005 0zM19 7l-2.5 6.500a2.8 2.8 0 005 0z"/>',
  bombilla:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
};
// Piezas de pantalla del sistema (paso 6). El consejo sale abierto; «Entendido» lo pliega a
// «Ver consejo» y se recuerda por consejo en este navegador (preferencia de quien juega, no
// de la partida: no va en G).
function consejoCerrado(id){try{return LS.get('consejo_'+id)==='1';}catch(e){return false;}}
window.toggleConsejo=id=>{try{LS.set('consejo_'+id,consejoCerrado(id)?'0':'1');}catch(e){}render();};
function consejoHTML(id,negrita,resto){
  if(consejoCerrado(id))return `<div class="pz-consejo plegado" onclick="toggleConsejo('${id}')">${icono('bombilla')}Ver consejo</div>`;
  return `<div class="pz-consejo">${icono('bombilla')}<div><span class="pz-label" style="display:block;margin-bottom:2px">Consejo</span><b>${negrita}</b> ${resto||''}<br><button class="pz-consejo-ok" onclick="toggleConsejo('${id}')">Entendido</button></div></div>`;
}
// La ficha de sistema (FICHAS_SISTEMA, constants.js): sale una vez; «Entendido» la guarda como
// vista (LS 'ficha_<id>') y desde entonces vive solo en el Glosario.
function fichaVista(id){try{return LS.get('ficha_'+id)==='1';}catch(e){return false;}}
window.fichaEntendida=id=>{try{LS.set('ficha_'+id,'1');}catch(e){}render();};
function fichaHTML(id){
  const f=FICHAS_SISTEMA[id];if(!f||fichaVista(id))return '';
  return `<div class="pz-consejo ficha-sistema">${icono('bombilla')}<div><span class="pz-label" style="display:block;margin-bottom:2px">Cómo funciona · ${esc(f.titulo)}</span>${f.frases.map(x=>esc(x)).join(' ')}<br>
    <button class="pz-consejo-ok" onclick="fichaEntendida('${id}')">Entendido</button> <span class="pz-efectos">· queda en el Glosario</span></div></div>`;
}
// El Glosario: todas las fichas, por modo (§ 28: «glosario en el menú»).
function renderGlosario(){
  const el=$main();hideChrome();
  const porModo={};Object.entries(FICHAS_SISTEMA).forEach(([id,f])=>{(porModo[f.modo]=porModo[f.modo]||[]).push([id,f]);});
  el.innerHTML=`<div class="pz">
    <div class="pz-titulo">Glosario</div>
    <div class="pz-sub">Cómo funciona cada sistema, en tres frases. Las fichas salen una vez en la partida y se quedan aquí.</div>
    ${Object.entries(porModo).map(([m,l])=>`<div class="pz-label" style="margin:14px 0 6px">${esc(m)}</div>
      <div class="pz-tarjeta ut-filas">${l.map(([id,f])=>`<div class="pz-fila" style="align-items:flex-start"><span class="pz-fila-txt"><b>${esc(f.titulo)}</b><div class="pz-efectos">${f.frases.map(x=>esc(x)).join(' ')}</div></span></div>`).join('')}</div>`).join('')}
    <button class="pz-btn sec" style="margin-top:12px" onclick="G.screen=G._glosPrev||'saveScreen';render();window.scrollTo(0,0)">← Volver</button>
  </div>`;
}
// Nivel de carrera en escala de grises (§ 2 *Terreno*): local con borde, regional claro,
// nacional y élite oscuros. Más prestigio, más oscuro.
function nivelTag(tier,label){
  if(typeof tier==='number')tier=['local','local','regional','nacional','elite'][tier]||'elite';   // tiers 1-4 (sponsors)
  const st={local:'border:1px solid var(--line2);color:var(--ink2)',regional:'background:var(--tier-regional);color:var(--ink)',
    nacional:'background:var(--tier-nacional);color:var(--card)',elite:'background:var(--tier-elite);color:var(--card)'}[tier]||'border:1px solid var(--line2)';
  return `<span class="pz-chip" style="${st};margin:0">${label||TIER_LABEL_RACE[tier]||''}</span>`;
}
// RC-151 (v127): «Mirar el mapa (+35 s, seguro)» se escribe junto, para que las pruebas lean lo que promete, y se
// pinta en dos líneas: la decisión y, debajo, lo que cuesta.
function opcionHTML(txt){
  const m=/^([\s\S]*?) \((.+)\)$/.exec(txt);if(!m)return `<b>${txt}</b>`;
  return `<b>${m[1]}</b><div class="pz-efectos">${m[2].charAt(0).toUpperCase()+m[2].slice(1)}</div>`;
}
function motivoHTML(txt){return `<div class="pz-motivo">${icono('candado')}${txt}</div>`;}
function icono(k){return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k]||''}</svg>`;}
// Cifras del chasis: «€1.800», «−€50». Separador de miles a mano: toLocaleString('es-ES')
// no agrupa los números de cuatro cifras («1800»).
function fmtMiles(n){return String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
function fmtEur(n,signo){return (n<0?'−':signo&&n>0?'+':'')+'€'+fmtMiles(n);}
// Qué acento lleva el chasis (data-modo en <html>, lo lee el CSS de los tokens).
// Solo lee G: pintar no cambia la partida.
function chasisModo(){
  if(typeof G.screen==='string'&&G.screen.startsWith('prote'))return 'protectora';
  if(G.canicrossMode||G.gameMode==='canicross')return 'canicross';
  // Backyard, la ultra suelta y Ultratrail comparten acento (el Backyard entra en Ultratrail, paso 6)
  if(G.gameMode==='backyard'||G.gameMode==='ultra'||G.gameMode==='ultratrail'||(typeof G.screen==='string'&&/^(by|ut)[A-Z]/.test(G.screen)))return 'backyard';
  if(G.carreraVida&&G.lifecyclePhase==='club')return 'club';
  if(typeof G.screen==='string'&&G.screen.startsWith('club')&&G.screen!=='clubSetup')return 'club';
  if(coachViewActive())return 'entrenador';
  if(G.gameMode==='expres')return 'expres';
  return 'clasico';
}
const DIFICULTADES={facil:['Fácil',1],medio:['Medio',2],dificil:['Difícil',3],hardcore:['Hardcore',4]};
function aplicarModoChasis(){
  const root=document.documentElement;
  if(!root)return;   // banco de pruebas: su document no tiene <html>
  const m=chasisModo();
  if(root.dataset.modo!==m)root.dataset.modo=m;
  if(pideCartel())root.dataset.piel='cartel';else if(root.dataset.piel)delete root.dataset.piel;
  // La noche del Backyard oscurece la pantalla redefiniendo los tokens (TG-Orden § Paso 5)
  const noche=(typeof byNocheAhora==='function'&&byNocheAhora())||(typeof ultraNocheAhora==='function'&&ultraNocheAhora())?'1':'';
  if((root.dataset.noche||'')!==noche){if(noche)root.dataset.noche=noche;else delete root.dataset.noche;}
}
// v142: la carrera y el calendario de Clásico y Exprés van de cartel (data-piel; los tokens, en index.html)
const PIEL_CARTEL=['calendar','midSeasonCalendar','expresCalendar','manana','preRace','startStrategy','segment','aid','midRaceEvent','raceResult'];
function pideCartel(){
  if(G.canicrossMode||G.gameMode==='canicross'||coachViewActive())return false;
  if(SCREENS_WITH_TABS.includes(G.screen)&&G.activeTab&&G.activeTab!=='game')return G.activeTab==='calendar'&&['clasico','expres'].includes(chasisModo());
  return PIEL_CARTEL.includes(G.screen)&&['clasico','expres'].includes(chasisModo());
}
// RC-39 (v115): de quién es el dinero de la barra. En Entrenador y Club salía siempre el del corredor de Clásico.
function finVista(){
  if(G.clubModeData&&chasisModo()==='club')return 'club';
  return coachViewActive()?'coach':'corredor';
}
function updateFinBar(){
  const bar=document.getElementById('fin-bar');
  if(!bar)return;
  // paso 6: en carrera la sustituye la cabecera de carrera (TG-Direccion-Visual § 4)
  const screens=['clubCreate','intro','workSetup','canicrossAntigua','modeSelect','saveScreen','segment','aid','midRaceEvent',
    'byMenu','byPre','byBell','byLoop','byCorral','byEvento','byEnd','glosario','achievements'];   // Backyard no tiene dinero   // la mañana de carrera sí lleva la barra (el dinero importa)
  // Ultra y Ultratrail (ut*): la carrera no lleva barra y la carcasa pinta su dinero en el hub
  bar.style.display=screens.includes(G.screen)||(typeof G.screen==='string'&&/^ut[A-Z]/.test(G.screen))?'none':'block';
  aplicarModoChasis();
  // T103 (v88): el saldo se pintaba de Canicross y el neto/mes seguía saliendo de
  // monthlyNet(), que calcula sobre la economía de Clásico. En Canicross el único
  // gasto recurrente es la manutención del perro, cobrada cada 4 semanas.
  const vista=finVista(),club=vista==='club'?G.clubModeData:null;
  const net=club?Math.round(clubPrevision(club).neto/12):vista==='coach'?coachHonorariosMes():prEnFase()?prNeto():G.canicrossMode?-(typeof cnMonthlyDogCost==='function'?cnMonthlyDogCost():0):monthlyNet();
  // T145 (v91): fb-debt sí se comprobaba y estos dos no, en la misma función.
  const mb=document.getElementById('fb-money');
  if(mb){
    const v=club?club.presupuesto||0:vista==='coach'?coachGanancias():G.canicrossMode?(G.cnMoney||0):G.money;
    mb.textContent=fmtEur(v);mb.className='fin-val '+(v<0?'red':'neutral');
  }
  const rotulo=(id,txt)=>{const x=document.getElementById(id+'-top');if(x&&x.textContent!==txt)x.textContent=txt;};
  rotulo('fb-money',club?'Presupuesto':vista==='coach'?'Ganancias':'Dinero');
  rotulo('fb-year',club?(G.carreraVida?'Año':'Temp.'):vista==='coach'&&!G.carreraVida?'Temp. · Mes':'Año · Mes');
  rotulo('fb-rank',vista==='corredor'?'Ranking':'Reputación');
  rotulo('fb-specrank',club?'Socios':vista==='coach'?'Atletas':'Especialidad');
  const nb=document.getElementById('fb-net');
  if(nb){
    nb.textContent=fmtEur(net,true)+'/mes';
    nb.className='fin-sub '+(net>0?'green':net<0?'red':'neutral');
  }
  // v102: etiqueta de dificultad, fija en la barra. Solo en las cuatro dificultades:
  // Exprés, Canicross y los modos sueltos de Entrenador y Club no tienen.
  const df=document.getElementById('fb-diff');
  if(df){
    const d=DIFICULTADES[G.gameMode];
    df.hidden=!d||G.canicrossMode;
    if(d&&df.dataset.d!==G.gameMode){
      df.dataset.d=G.gameMode;
      df.className='dif-tag dif-'+G.gameMode;
      df.title='Dificultad: '+d[0];
      df.innerHTML=`<span class="dif-bars" aria-hidden="true">${[1,2,3,4].map(i=>`<i${i<=d[1]?' class="on"':''}></i>`).join('')}</span><span class="dif-name">${d[0]}</span>`;
    }
  }
  // T29 (v86): la deuda a la vista en todo momento — señal pasiva, sin interrumpir.
  const dc=document.getElementById('fb-debt-cell');
  const dv=document.getElementById('fb-debt');
  if(dc&&dv){
    const debt=vista==='corredor'?G.debt||0:0;   // la deuda es del corredor
    dc.style.display=debt>0?'':'none';
    if(debt>0){
      dv.textContent=fmtEur(-debt);
      const cfg=modeCfg().bankruptcy||{soft:500,hard:null};
      dc.title=G.forcedFullTime
        ?(cfg.hard!=null?`Jornada completa forzosa hasta saldar. Si la deuda llega a ${fmtEur(cfg.hard)}, se acabó.`
                        :'Jornada completa forzosa hasta saldar la deuda.')
        :`Números rojos: −3 mental por temporada. A partir de ${fmtEur(cfg.soft)} vuelves a jornada completa y te quedas sin fisio ni entrenador.`;
    }
  }
  document.getElementById('fb-year').textContent=seasonMonthLabel();   // H15-bis (v95)
  ['fb-rank','fb-specrank'].forEach(id=>{const x=document.getElementById(id)?.parentElement;if(x)x.style.display=G.canicrossMode?'none':'';});
  document.getElementById('fb-rank').textContent=club?club.reputacion||0:vista==='coach'?G.coachReputation||0:G.ranking<900?G.ranking+'.º':'—';
  const sr=document.getElementById('fb-specrank');
  if(sr)sr.textContent=club?fmtMiles(club.socios||0):vista==='coach'?coachAtletasVivos().length:G.specRanking<900?G.specRanking+'.º':'—';
  // T06 (v82): aviso permanente si el guardado está fallando. Un toast se pisa
  // con los otros cinco que se encolan al terminar una carrera; esto se queda.
  const sv=document.getElementById('fb-save');
  const svc=document.getElementById('fb-save-cell');
  if(sv&&svc){
    const failed=!!G._saveFailed;
    const suelta=!failed&&G._saveSlot==null&&hayPartida();   // RC-147 (v114): se juega sin ranura
    // v102: icono de línea; el ⚠ de guardado fallido sigue aquí, en rojo
    const k=failed||suelta?'aviso':'guardar';
    if(sv.dataset.k!==k){sv.dataset.k=k;sv.innerHTML=icono(k);}
    svc.className='fin-save'+(failed?' red':suelta?' ojo':'');
    svc.title=failed?motivoNoGuarda()[1]:suelta?'Esta partida no se está guardando: elige una ranura':'Guardar partida';
    svc.setAttribute('aria-label',failed?'Sin guardar: '+svc.title:svc.title);
  }
  // T10 (v82): durante la carrera la celda 💾 se oculta. Guardar ya estaba
  // bloqueado en saveCurrentToSlot(), pero el onclick cambiaba G.screen igual y
  // la pantalla de guardado solo vuelve a modeSelect: se perdía la carrera.
  if(svc)svc.style.display=RACE_SCREENS.includes(G.screen)?'none':'';
}

// ══════════════════════════════════════
//  HELPERS GENERALES
// ══════════════════════════════════════
// «3 h 51 min 36 s», «1 min 30 s», «45 s» (RC-151, v127)
function fmt(s){s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),ss=s%60;return [h?h+' h':'',h||m?m+' min':'',ss||!(h||m)?ss+' s':''].filter(Boolean).join(' ');}
function masMenos(n){return (n<0?'−':'+')+Math.abs(n);}   // el menos de verdad, no el guion
function pad(n){return String(n).padStart(2,'0');}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
// v102 (chasis): barras con tokens. Energía, hidratación y piernas en azul (Cuerpo);
// ámbar o rojo solo cuando bajan. El segundo parámetro (color) ya no se usa.
function rbar(v){const p=Math.max(0,Math.min(100,Math.round(v)));const c=p>50?'var(--cuerpo)':p>25?'var(--avi-bar)':'var(--neg)';return `<div class="bar-track"><div class="bar-fill" style="width:${p}%;background:${c}"></div></div>`;}
function srow(label,val){const p=Math.max(0,Math.min(100,Math.round(val)));const c=p>=70?'var(--pos)':p>=50?'var(--cuerpo)':p>=35?'var(--avi-bar)':'var(--neg)';return `<div class="bar-row"><span class="bar-label">${label}</span><div class="bar-track"><div class="bar-fill" style="width:${p}%;background:${c}"></div></div><span class="bar-pct">${Math.round(val)}</span></div>`;}
function raceStats(){const r=G.runner;return `<div class="card">${[['Energía',r.energy],['Hidratación',r.hydration],['Piernas',r.legs]].map(([l,v])=>`<div class="bar-row"><span class="bar-label" style="color:${v<25?'var(--neg)':'var(--ink2)'}">${l}${v<25?'':''}</span>${rbar(v)}<span class="bar-pct" style="color:${v<25?'var(--neg)':'var(--ink)'}">${Math.round(v)} %</span></div>`).join('')}</div>`;}
function cuerpo3(){
  const r=G.runner;
  return `<div class="cuerpo3">${[['Energía',r.energy],['Hidratación',r.hydration],['Piernas',r.legs]].map(([l,v])=>{const p=Math.max(0,Math.min(100,Math.round(v)));
    return `<div class="${v<25?'bajo':''}"><p><span>${l}</span><b>${Math.round(v)}</b></p><div class="tira"><i style="width:${p}%;background:${p>50?'var(--cuerpo)':p>25?'var(--avi-bar)':'var(--neg)'}"></i><u data-v="${p}" style="width:0"></u></div></div>`;}).join('')}</div>`;
}
function progBar(){const segs=curSegs();const done=segs.slice(0,G.seg).reduce((a,s)=>a+s.km,0);const total=segs.reduce((a,s)=>a+s.km,0);const pct=total>0?Math.round(done/total*100):0;return `<div class="prog-wrap"><div class="prog-meta"><span>${done} km hechos</span><span>${total-done} km restantes</span></div><div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div></div>`;}
function topBar(){const race=G.selectedRaces[G.currentRaceIdx];return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span style="font-size:12px;color:var(--ink3)">${race?.name||''} · ${G.seg+1}/${curSegs().length}</span><span style="font-size:13px;font-weight:600">${fmt(G.time)}</span></div>`;}
// T102 (v88): sin optional chaining sobre statBonus, un sponsor o club sin ese
// campo lanzaba TypeError en una función que corre en cada tramo de carrera.
function getEffStat(k){let b=0;Object.values(G.sponsors||{}).forEach(sp=>{if(sp?.statBonus?.[k])b+=sp.statBonus[k];});if(G.club?.statBonus?.[k])b+=G.club.statBonus[k];if(G.spending?.suplementos&&k==='nutricion')b+=3;
  // T15 (v89): calentamiento y momentum mental se suman aquí, al vuelo. El
  // suelo de 10 replica el que aplicaba initRace() al hornearlos en el stat.
  b+=G.raceModifiers?.[k]||0;
  return Math.max(10,Math.min(100,(G.runner?.stats?.[k]||0)+b));}

function hbar(val,max,col){const p=Math.round(val/max*100);return `<div class="bar-track" style="height:8px"><div class="bar-fill" style="width:${p}%;background:${col}"></div></div>`;}
function updateTabNav(){
  const nav=document.getElementById('tab-nav');
  if(!nav)return;
  const show=SCREENS_WITH_TABS.includes(G.screen);
  nav.style.display=show?'block':'none';
  const isExpres=G.gameMode==='expres';
  const isCoach=coachViewActive();   // H15-bis (v95) · BUG-08: también el lado Entrenador del solapamiento
  const isCanicross=G.gameMode==='canicross';
  if(isExpres&&(G.activeTab==='fame'||G.activeTab==='finances'))G.activeTab='game';
  aplicarModoChasis();
  // v102: sin Finanzas en carrera (TG-Direccion-Visual § 4). Si ya estaba abierta al
  // entrar, se deja a la vista para no esconder la pestaña en la que estás.
  const enCarrera=RACE_SCREENS.includes(G.screen);
  // v102: [icono, etiqueta] por pestaña y modo. Iconos de línea en lugar de emojis.
  const TABS=prEnFase()
    ?{game:['casa','Protectora'],calendar:['adopcion','Adoptar'],finances:['finanzas','Finanzas'],runner:['perro','Perros'],fame:['obra','Obras']}
    :isCanicross
    ?{game:['corredor','Corredor'],calendar:['calendario','Calendario'],finances:['finanzas','Finanzas'],runner:['perro','Perro'],fame:['equipo','Equipo']}
    :{game:['temporada','Temporada'],calendar:['calendario','Calendario'],finances:['finanzas','Finanzas'],
      runner:['corredor',isCoach?'Atleta':'Corredor'],fame:['reputacion',isCoach?'Reputación':'Seguidores']};
  ['game','calendar','finances','runner','fame'].forEach(t=>{
    const btn=document.getElementById('tab-'+t);
    if(!btn)return;
    btn.className='tab-btn'+(G.activeTab===t?' active':'');
    const oculta=((t==='fame'||t==='finances')&&isExpres)||   // RC-105 (v119): Exprés no tiene trabajo ni alquiler
      (t==='finances'&&enCarrera&&G.activeTab!=='finances');
    btn.style.display=oculta?'none':'';
    const [ico,label]=TABS[t];
    const iconEl=btn.querySelector('.tab-icon');
    const labelEl=btn.querySelector('.tab-label');
    if(iconEl&&iconEl.dataset.k!==ico){iconEl.dataset.k=ico;iconEl.innerHTML=icono(ico);}
    if(labelEl&&labelEl.textContent!==label)labelEl.textContent=label;
  });
}

window.switchTab=t=>{
  G.activeTab=t;
  render();
};

// Modo desarrollador (?dev=1) — implementado en js/devmode.js, no aquí.
// renderDevPanel() y las funciones window.devXxx viven allí para no mezclar
// código de testing con el código real del juego.

// ══════════════════════════════════════
//  FEEDBACK VISUAL — TOAST
// ══════════════════════════════════════
// BUG-04 (v96): un solo aviso a la vez y cada uno pisaba al anterior. Varios logros
// desbloqueados juntos dejaban ver solo el último, y un aviso emitido justo después
// («✅ Decisiones aplicadas» tras «Sin fondos») escondía el que importaba. Ahora van en
// cola, 1,8 s cada uno; un texto igual al que se ve o al último encolado no se repite, y
// la cola no pasa de cuatro para no ir mostrando avisos de hace rato.
const TOAST_QUEUE=[];
// v102 (dirección visual): el aviso es siempre neutro oscuro (#toast-notif en index.html).
// Ya no recibe color: con 200 llamadas pasando su hex, el verde, el rojo y el ámbar
// salían en fondos, justo donde el sistema no los quiere.
function showToast(msg){
  if(ESCENA.aplaza(()=>showToast(msg)))return;   // lo del final, cuando se haya visto el tramo
  const t=document.getElementById('toast-notif');
  if(!t)return;
  const last=TOAST_QUEUE.length?TOAST_QUEUE[TOAST_QUEUE.length-1]:t._cur;
  if(last&&last.msg===msg)return;
  if(TOAST_QUEUE.length>=4)TOAST_QUEUE.shift();
  TOAST_QUEUE.push({msg});
  if(!t._tmr)nextToast(t);
}
function nextToast(t){
  const it=TOAST_QUEUE.shift();
  if(!it){t._tmr=null;t._cur=null;t.classList.remove('show');return;}
  t._cur=it;
  t.textContent=it.msg;
  t.classList.remove('show');
  void t.offsetWidth; // reflow
  t.classList.add('show');
  t._tmr=setTimeout(()=>nextToast(t),1800);
}

// T63 (v90): el despachador de 73 rutas se reconstruía entero en CADA render.
// Ahora se monta en la primera llamada y se reutiliza.
//
// Perezoso a propósito, no una constante de módulo. Corrección de la nota que
// escribí en v90 y estaba mal: index.html carga coach.js, club.js y
// canicross.js ANTES que los render-*, así que una constante SÍ funcionaría hoy
// — lo que la delataba era el banco de pruebas, que los cargaba en otro orden
// (arreglado en T53). Pero atar la tabla al orden de carga es precisamente lo
// que no interesa: cualquier reordenación futura la dejaría llena de undefined
// en silencio, y el síntoma sería que media docena de pantallas dejan de
// existir. Perezosa es independiente del orden y ahorra exactamente lo mismo.
// T146 puede derivar DEV_ALL_SCREENS de aquí en vez de mantener 70 a mano.
let _SCREEN_ROUTES=null;
function screenRoutes(){
  if(_SCREEN_ROUTES)return _SCREEN_ROUTES;
  _SCREEN_ROUTES={
    intro:renderIntro,workSetup:renderWorkSetup,seasonStart:renderSeasonStart,
    modeSelect:renderModeSelect,saveScreen:renderSaveScreen,
    calendar:renderCalendar,sponsors:renderSponsors,training:renderTraining,
    manana:renderManana,preRace:renderPreRace,segment:renderSegment,aid:renderAid,
    betweenRace:renderBetweenRace,seasonBalance:renderSeasonBalance,
    midSeasonCalendar:renderMidSeasonCalendar,circuits:renderCircuits,
    betweenManage:renderBetweenManage,preRacePrep:renderPreRacePrep,
    clubSetup:renderClubSetup,
    midRaceEvent:renderMidRaceEvent,retirement:renderRetirement,
    startStrategy:renderStartStrategy,raceResult:renderRaceResult,
    expresSeasonStart:renderExpresSeasonStart,expresCalendar:renderExpresCalendar,
    expresSponsors:renderExpresSponsors,expresPrep:renderExpresPrep,
    expresPreRacePrep:renderExpresPreRacePrep,expresSeasonBalance:renderExpresSeasonBalance,
    coachSelect:renderCoachSelect,coachStyleSelect:renderCoachStyleSelect,coachHome:renderCoachHome,
    coachTraining:renderCoachTraining,coachCalendar:renderCoachCalendar,
    coachTrainingReaction:renderCoachTrainingReaction,
    coachRace:renderCoachRace,coachPostRace:renderCoachPostRace,coachSeasonEnd:renderCoachSeasonEnd,
    coachEvent:renderCoachEvent,coachPreRace:renderCoachPreRace,
    coachSponsors:renderCoachSponsors,coachHub:renderCoachHub,
    clubCreate:renderClubCreate,clubHub:renderClubHub,
    clubStaff:renderClubStaff,clubSponsors:renderClubSponsors,clubMonthly:renderClubMonthly,
    clubRivals:renderClubRivals,
    clubPlantilla:renderClubPlantilla,clubCalendar:renderClubCalendar,
    clubSimulate:renderClubSimulate,clubParada:renderClubParada,clubSeasonEnd:renderClubSeasonEnd,clubDissolved:renderClubDissolved,
    clubDespedida:renderClubDespedida,clubFinal:renderClubFinal,
    clubEvent:renderClubEvent,
    lifeAthleteOffer:renderLifeAthleteOffer,
    overlapHub:renderOverlapHub,
    lifeRetirement:renderLifeRetirement,
    coachIntro:renderCoachIntro,
    clubOffer:renderClubOffer,
    clubIntro:renderClubIntro,
    achievements:renderAchievements,glosario:renderGlosario,
    debtCrisis:renderDebtCrisis,careerEnd:renderCareerEnd,   // T29 (v86)
  };
  // Patrón de carga de modos: las rutas que registra cada modo (canicross-render.js…)
  Object.values(MODE_ROUTES).forEach(r=>Object.assign(_SCREEN_ROUTES,r));
  return _SCREEN_ROUTES;
}

// T81 (v90): document.getElementById('main') aparecía en 89 sitios.
function $main(){return document.getElementById('main');}
// T129 (v92): siete botones hacían G=freshState() directamente desde el onclick.
// Si la partida nunca se guardó en una ranura (G._saveSlot null), ese clic la
// borraba entera sin preguntar y sin vuelta atrás. Cuando SÍ hay ranura activa
// el autoSave ya ha escrito, así que volver al menú no pierde nada y no se
// molesta al jugador. Desde la v124 pregunta con la ventana del juego (permiso(), ventanas.js).
// v111: hayPartida() es la única que sabe si hay algo que perder. Club guarda lo suyo en
// clubModeData y Ultratrail en G.ut, y al no mirarlos se iban sin avisar. El Backyard y la ultra
// suelta no cuentan: se guardan solos en su propia clave.
function hayPartida(){
  if(['backyard','ultra'].includes(G.gameMode))return false;
  const pant=G.screen==='saveScreen'?G._prevScreen:G.screen;
  if(!pant||['intro','modeSelect','saveScreen'].includes(pant))return false;
  return partidaViva();
}
// Lo mismo, sin mirar en qué pantalla estás
function partidaViva(){
  return !!(G.runner?.name||G.coachAthlete||(G.coachRoster||[]).some(s=>s&&s.coachAthlete)||(G.dogs&&G.dogs.length)||(G.club&&G.club.id!=='none')||G.clubModeData||G.ut||G.prote);
}
// true si se puede seguir: no hay nada que perder o está en una ranura. Si no, pregunta, y con el sí llama a `sigue`
function sueltaPartida(que,sigue){
  return !hayPartida()||G._saveSlot!=null||
    permiso('suelta',{titulo:'¿Seguir sin guardar?',texto:`Esta partida no está guardada en ninguna ranura: si ${que}, se pierde.`,boton:'Seguir y perderla'},sigue);
}
// RC-43, 101, 107 y 147 (v114): empezar un modo pasa siempre por aquí. Si queda una partida viva debajo se
// cierra (la suya está en su ranura) en vez de seguir encima de ella; y la nueva coge la primera ranura
// libre si no tiene: sin ranura se jugaban temporadas enteras que no se guardaban en ningún sitio.
function cierraPartidaViva(sigue){
  if(!partidaViva())return true;
  if(G._saveSlot==null&&!permiso('cierra',{titulo:'¿Empezar otra partida?',texto:'La que tienes abierta no está guardada en ninguna ranura: se pierde.',boton:'Empezar otra'},sigue))return false;
  const modo=G.gameMode;
  Object.assign(G,freshState());G.gameMode=modo;G.screen='modeSelect';
  return true;
}
function pideRanura(sigue){
  if(G._saveSlot!=null)return true;
  for(let i=0;i<NUM_SLOTS;i++)if(!LS.get(SAVE_KEY+i)){G._saveSlot=i;return true;}
  return permiso('ranura',{titulo:'¿Jugar sin guardar?',texto:`Las ${NUM_SLOTS} ranuras están ocupadas: esta partida no se guardará hasta que elijas una.`,
    boton:'Jugar igualmente',vuelve:'Elegir ranura',no:()=>{G.screen='saveScreen';render();}},sigue);
}
window.backToMainMenu=()=>{
  if(!sueltaPartida('vuelves al menú',backToMainMenu))return;
  G=freshState();render();
};
// T82 (v90): esconder la barra de pestañas era la misma pareja de líneas
// repetida. Nada más: la barra de finanzas se gestiona aparte, en updateFinBar.
function hideChrome(){const nav=document.getElementById('tab-nav');if(nav)nav.style.display='none';}

// ══════════════════════════════════════
//  RENDER PRINCIPAL
// ══════════════════════════════════════
// Fisher-Yates unbiased shuffle (replaces sort(()=>Math.random()-0.5))
function shuffle(arr){
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function render(){
  if(ESCENA.retiene())return;   // v142: doPace() ya ha decidido, y primero se ve correr el tramo
  antesDePintar();   // RC-195 (v124): dónde estaba el foco
  // Defensive timer cleanup — prevent orphaned intervals from previous screens
  clearExpressTimer();
  if(typeof _coachRaceTimer!=='undefined'&&_coachRaceTimer&&G.screen!=='coachRace'){clearInterval(_coachRaceTimer);_coachRaceTimer=null;}
  if(G.screen!=='byCorral'&&typeof byPararTenso==='function')byPararTenso();   // v111: el reloj del modo tenso
  updateFinBar();
  updateTabNav();
  // Refresca el panel dev si está abierto, para que sus datos (carrera en
  // curso, placeholders del editor de estado...) sigan en vivo sin importar
  // qué pantalla del juego se acabe de renderizar debajo.
  if(window.DEV_ON&&typeof renderDevOverlay==='function')renderDevOverlay(); // T70 (v90): devmode.js solo se carga con ?dev=1 · v98: DEV_ON lo pone index.html
  renderModeSwitcher();
  const el=$main();
  if(!el)return;
  // T29 (v86): una partida terminada por quiebra se puede cargar, pero no
  // seguir jugando. Cualquier pantalla vuelve al resumen de fin de carrera.
  if(G.careerEnded&&G.screen!=='careerEnd'&&G.screen!=='saveScreen'&&G.screen!=='modeSelect'){
    G.screen='careerEnd';
  }
  // Canicross — tab routing propio. La pestaña «game» no se enruta aquí: el despachador
  // ya lleva canicrossHub a renderCnCorredorTab, y enrutarla pintaba el hub también en
  // canicrossSeasonBalance, así que «Cerrar temporada» no llegaba nunca al balance (BUG-05).
  // La Protectora reparte sus pestañas ella misma (renderPrTab)
  if(G.screen==='proteHub'){screenRoutes().proteHub();triggerFade(el);return;}
  if(G.gameMode==='canicross'&&SCREENS_WITH_TABS.includes(G.screen)){
    if(G.activeTab==='runner'){renderCnPerroTab();triggerFade(el);return;}
    if(G.activeTab==='fame'){renderCnEquipoTab();triggerFade(el);return;}
    if(G.activeTab==='calendar'){renderCnCalendarioTab();triggerFade(el);return;}
    if(G.activeTab==='finances'){renderCnFinanzasTab();triggerFade(el);return;}
  }
  // Si estamos en una pestaña auxiliar
  if(G.activeTab==='calendar'&&SCREENS_WITH_TABS.includes(G.screen)){
    if(coachViewActive()){renderCoachCalendar();triggerFade(el);return;}
    renderCalendarTab();triggerFade(el);return;
  }
  if(G.activeTab==='finances'&&SCREENS_WITH_TABS.includes(G.screen)){
    if(coachViewActive()){renderCoachFinancesTab();triggerFade(el);return;}
    renderFinancesTab();triggerFade(el);return;
  }
  if(G.activeTab==='runner'&&SCREENS_WITH_TABS.includes(G.screen)){
    if(coachViewActive()){renderCoachAthleteTab();triggerFade(el);return;}
    renderRunnerTab();triggerFade(el);return;
  }
  if(G.activeTab==='fame'&&SCREENS_WITH_TABS.includes(G.screen)){
    if(coachViewActive()){renderCoachRepTab();triggerFade(el);return;}
    renderFameTab();triggerFade(el);return;
  }
  // Flujo normal del juego
  (screenRoutes()[G.screen]||renderIntro)();
  triggerFade(el);
}
function triggerFade(el){
  // Canicross (rediseño, paso 7 · § 8.2): la franja del compañero, arriba en sus pantallas
  if(G.canicrossMode&&typeof cnCompanionStrip==='function'){const h=cnCompanionStrip();if(h&&el.insertAdjacentHTML)el.insertAdjacentHTML('afterbegin',h);}
  const sigue=ESCENA.sigue();
  trasPintar(el);ESCENA.monta();
  if(!tocaFundido()||(sigue&&ESCENA.sigue()))return;
  el.classList.remove('fade-in');
  void el.offsetWidth;
  el.classList.add('fade-in');
}

// ── INTRO ──────────────────────────────
// ── MODE SELECT ────────────────────────
// ══════════════════════════════════════
//  SISTEMA DE GUARDADO
// ══════════════════════════════════════

// ── SAVE SCREEN ────────────────────────
function renderSaveScreen(){
  const el=$main();
  const slots=getAllSlots();
  // RC-33 (v126): los de esa partida. Las cinco ranuras enseñaban lo mismo, los del navegador
  const logrosDe=data=>{const n=(data?.state?.unlockedAchievements||[]).filter(id=>ACHIEVEMENTS.some(a=>a.id===id)).length;return n===1?'1 logro':n+' logros';};
  // Paso 6 de la dirección visual (2026-10-30): tipo Lista (§ 2 Comunes): las cinco ranuras como
  // filas y el importar como campo, con el consejo de exportar plegable. Sin hex.
  const B=(txt,click,prim)=>`<button class="pz-btn${prim?'':' sec'}" style="width:auto;padding:7px 12px;margin:0;font-size:14px" onclick="${click}">${txt}</button>`;
  el.innerHTML=`<div class="pz">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div class="pz-titulo" style="margin:0">Trail Game</div>
      <button class="opinar-btn" onclick="abrirOpinion()"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5z"/></svg>Opinar</button>
    </div>
    <div class="pz-efectos" style="margin:2px 0 14px">v${GAME_BUILD} · <button class="enlace-priv" onclick="showPrivacy()">Privacidad</button></div>
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
      <span class="pz-label" style="flex:1">Partidas guardadas</span>
      ${B('Logros','abrirLogros()')}
      ${B('Tutorial','showTutorial()')}
      ${B('Glosario',"G._glosPrev='saveScreen';G.screen='glosario';render()")}
    </div>
    ${slots.map(({slot,data,info})=>{
      const lbl=slotLabel(data);
      // PUB-02 (v99): lo que no se puede abrir ya no se pinta como «vacía».
      if(info&&(info.kind==='future'||info.kind==='broken')) return `<div class="pz-tarjeta" style="border-style:dashed;border-color:var(--line2)">
        <b>Ranura ${slot+1}: no se puede abrir</b>
        <div class="pz-diag ojo">${info.kind==='future'
          ?`La guardó la v${info.build} y esta página es la v${GAME_BUILD}. Recarga la página para abrirla.`
          :`Hay una partida, pero ${esc(info.why)}. Copia sus datos antes de borrarla.`}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
          ${info.kind==='future'?B('Recargar','location.reload()',true):''}${B('Copiar datos',`exportRawSlot(${slot})`)}${B('Borrar',`confirmDeleteSlot(${slot})`)}
        </div>
      </div>`;
      if(!lbl) return `<div class="pz-tarjeta" style="border-style:dashed;border-color:var(--line2);display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span class="pz-efectos">Ranura ${slot+1}, vacía</span>${B('Nueva partida',`startNewInSlot(${slot})`,true)}
      </div>`;
      return `<div class="pz-tarjeta">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-size:16px">${lbl.runName?`«${esc(lbl.runName)}»`:lbl.name}</b><span class="pz-efectos">Ranura ${slot+1}${slot===G._saveSlot&&hayPartida()?' · jugando':''}</span></div>
        ${lbl.ended?`<div class="pz-diag menos">Carrera terminada</div>`:''}
        <div class="pz-efectos">${lbl.runName?esc(lbl.name)+' · ':''}${lbl.linea||`Año ${lbl.year} · ranking ${lbl.ranking} · ${lbl.spec} ${lbl.specRanking}`}</div>
        <div class="pz-efectos">${lbl.mode}${lbl.phase?' · '+lbl.phase:''}${lbl.totalKm?' · '+lbl.totalKm+' km':''} · ${lbl.date}</div>
        <div class="pz-efectos">${logrosDe(data)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          ${B('Cargar',`cargarRanura(${slot})`,true)}${hayPartida()?B(slot===G._saveSlot?'Guardar ahora':'Sobreescribir',`saveCurrentToSlot(${slot})`):''}${B('Exportar',`exportSlotToClipboard(${slot})`)}${B('Borrar',`confirmDeleteSlot(${slot})`)}
        </div>
      </div>`;
    }).join('')}
    <div class="pz-label" style="margin:16px 0 6px">Importar partida</div>
    ${consejoHTML('exportar','Las partidas viven solo en este navegador.','Usa Exportar de vez en cuando y guarda el texto: si borras los datos del navegador o cambias de móvil, lo pegas aquí y sigues donde ibas.')}
    <p class="pz-efectos" style="margin-bottom:6px">Pega aquí el texto exportado y elige en qué ranura guardarla.</p>
    <textarea class="import-area" id="import-txt" aria-label="Texto de la partida que quieres importar" placeholder="Pega aquí el texto TRAIL_SAVE_V2::..."></textarea>
    <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
      ${slots.map(({slot})=>B('→ Ranura '+(slot+1),`doImport(${slot})`)).join('')}
    </div>
    <button class="pz-btn sec" style="margin-top:20px" onclick="closeSaveScreen()">← Volver${G._prevScreen&&G._prevScreen!=='modeSelect'?' a la partida':''}</button>
  </div>`;
}

window.loadSlot=slot=>{
  try{
    const data=loadFromSlot(slot);
    if(!data||!data.state){avisa('No se puede abrir esa ranura','Está vacía o no se ha podido leer.');return;}
    const savedBuild=data.state._build||0;
    Object.assign(G,freshState(),data.state);
    G._saveSlot=slot;
    SLOT_TS[slot]=Number(data.ts)||0;   // RC-148
    sincronizaLogros();
    // v115: la retirada no pasa por el hub, que devolvía a correr (RC-38)
    if(G.carreraVida&&G.lifecyclePhase==='overlap'&&G.lifeAthlete&&!SIN_CAMBIO_DE_LADO.includes(G.screen)){
      // v96: si se guardó en el lado corredor, «Seguir corriendo» vuelve a esa pantalla
      // y no al arranque de temporada (ver overlapRunnerScreen en render-temporada.js)
      const s=G.screen||'';
      if(!s.startsWith('coach')&&s!=='overlapHub')G.overlapRunnerScreen=s;
      G.screen='overlapHub';
    }
    render();reanudaCarreraAtleta();   // v116: guardada en plena carrera de tu atleta
    if(G.canicrossMode&&G.screen!=='canicrossAntigua'&&!LS.get('pr_legado'))prGuardarLegado();   // perros retirados antes de la v113
    if(G.screen==='canicrossAntigua')return;   // no se ha actualizado nada: lo explica la pantalla
    if(savedBuild>0&&savedBuild<GAME_BUILD){
      setTimeout(()=>showToast(`Partida de v${savedBuild} actualizada a v${GAME_BUILD} ✓`),300);
    } else if(savedBuild===0){
      setTimeout(()=>showToast('Partida antigua, puesta al día ✓'),300);
    }
  }catch(err){
    console.error('[loadSlot] Error al cargar ranura',slot,err);
    avisa('No se ha podido cargar la partida','Si tienes una copia en texto, prueba a importarla.');
  }
};
// T10 (v82): entrar y salir de la pantalla de guardado sin perder dónde estabas.
window.openSaveScreen=()=>{
  if(RACE_SCREENS.includes(G.screen))return; // la celda ya está oculta; doble red
  if(G.screen!=='saveScreen')G._prevScreen=G.screen;
  G.screen='saveScreen';render();
};
window.closeSaveScreen=()=>{
  const back=G._prevScreen;
  G._prevScreen=null;
  G.screen=(back&&back!=='saveScreen')?back:'modeSelect';
  render();
};
// v111: «Sobreescribir» no guardaba nunca. Se pulsa desde la pantalla de partidas, y la guarda
// miraba G.screen, que ahí siempre vale saveScreen: hay que mirar de dónde se viene. Se guarda
// esa pantalla, no la de partidas. En otra ranura es una copia: se sigue jugando en la de siempre.
window.saveCurrentToSlot=slot=>{
  const pant=G.screen==='saveScreen'?G._prevScreen:G.screen;
  if(RACE_SCREENS.includes(pant)){avisa('Estás en mitad de una carrera','Para guardar, termínala o abandona primero.');return;}
  if(!hayPartida()){showToast('Aún no hay ninguna partida que guardar');return;}
  const otra=()=>saveCurrentToSlot(slot);
  if(slot!==G._saveSlot&&LS.get(SAVE_KEY+slot)&&!permiso('guarda',{titulo:`¿Guardar en la ranura ${slot+1}?`,texto:'Ya tiene una partida: se sustituye por la que estás jugando.',boton:'Sustituir'},otra))return;
  if(slot===G._saveSlot&&slotDeOtraPestana(slot)&&!permiso('guarda',{titulo:'¿Guardar lo que tienes aquí?',texto:'Esta partida ha seguido en otra pestaña y lo de allí es más nuevo: se perdería.',boton:'Sustituir'},otra))return;
  const aqui=G.screen;let ok=false;
  G.screen=pant;
  try{if(G.gameMode==='coach')saveCoachSlot();ok=saveToSlot(slot,true);}catch(e){ok=false;}finally{G.screen=aqui;}
  if(!ok){avisa('No se ha podido guardar',motivoNoGuarda()[1]);return;}
  if(G._saveSlot==null)G._saveSlot=slot;
  if(slot===G._saveSlot)G._saveFailed=false;
  render();
  if(G._saveSlot===slot)showToast(`Partida guardada en la ranura ${slot+1} ✓`);
  else avisa(`Copia guardada en la ranura ${slot+1}`,`Sigues jugando en la ${G._saveSlot+1}.`);
};
window.cargarRanura=slot=>{if(sueltaPartida('cargas otra',()=>cargarRanura(slot)))loadSlot(slot);};
window.startNewInSlot=slot=>{
  if(!sueltaPartida('empiezas otra',()=>startNewInSlot(slot)))return;
  Object.assign(G,freshState());
  G._saveSlot=slot;
  G.screen='modeSelect';
  render();
};
window.confirmDeleteSlot=slot=>{
  pregunta({titulo:`¿Borrar la partida de la ranura ${slot+1}?`,texto:(slot===G._saveSlot&&hayPartida()?'Es la que estás jugando: dejará de guardarse. ':'')+'No se puede deshacer.',boton:'Borrar'},
    ()=>{deleteSlot(slot);render();});
};
window.doImport=(slot)=>{
  const txt=document.getElementById('import-txt')?.value||'';
  if(!txt.trim()){showToast('Pega antes el texto de la partida');return;}
  // PUB-02 (v99): importar encima de una ranura ocupada la pisaba sin preguntar.
  // v111: si es la ranura que estás jugando, el siguiente autoguardado pisaba la importada con la
  // partida abierta. Se carga la importada en el momento, así que ya no hay otra que la pise.
  const jugando=slot===G._saveSlot&&hayPartida();
  if(LS.get(SAVE_KEY+slot)&&!permiso('importa',{titulo:`¿Importar en la ranura ${slot+1}?`,texto:jugando
    ?'Es la partida que estás jugando: se sustituye por la importada y sigues con esa.'
    :'Ya tiene una partida: se sustituye por la importada.',boton:'Sustituir'},()=>doImport(slot)))return;
  if(importFromText(txt,slot)){
    if(jugando){loadSlot(slot);showToast(`Partida importada en la ranura ${slot+1} ✓`);return;}
    if(slot===G._saveSlot)G._saveSlot=null;
    document.getElementById('import-txt').value='';
    render();showToast(`Partida importada en la ranura ${slot+1} ✓`);
  } else if(importFromText.lastError==='Otra versión'){
    avisa('Esta partida es de otra versión del juego','Recarga la página y vuelve a probar.');
  } else if(importFromText.lastError==='No cabe'){
    avisa('El texto está bien, pero no cabe','El almacenamiento del navegador está lleno o bloqueado. No tires el texto: borra una ranura y vuelve a probar.');
  } else if(importFromText.lastError==='Texto demasiado grande'){
    avisa('El texto es demasiado largo','Ninguna partida ocupa tanto. Mira que no hayas pegado dos seguidas.');
  } else avisa('Ese texto no es una partida','Asegúrate de copiarlo entero, desde TRAIL_SAVE hasta el final.');
};

// Paso 6 de la dirección visual (2026-10-30): tipo Portada (TG-Direccion-Visual § 7, Menú).
// Silueta de montaña, la dificultad en un desplegable con su indicador de barras y los modos
// en orden: jugables → bloqueados con su motivo → próximamente. Sin hex: tokens y piezas.
function renderModeSelect(){
  const el=$main();
  const modes=[
    {id:'facil',    label:'Fácil',    desc:'Para aprender. Los rivales se dejan ganar y casi nada es grave'},
    {id:'medio',    label:'Medio',    desc:'El primer año ganas alguna. El dinero llega justo'},
    {id:'dificil',  label:'Difícil',  desc:'Los errores se pagan, y las marcas aprietan'},
    {id:'hardcore', label:'Hardcore', desc:'Una fractura es un año. A la élite casi no se le gana'},
  ];
  const otherModes=[
    {id:'expres',        icon:'rayo',  label:'Carrera Exprés',  desc:'Tres años de carreras, sin trabajo y sin pagar inscripciones', available:true,  lockable:false},
    {id:'infinite_prog', icon:'grafica',  label:'Modo infinito',   desc:'Cada año, un poco más difícil. Hasta que no puedas',   available:false, lockable:false},
    {id:'coach',         icon:'entrenador',  label:'Entrenador',      desc:'Las piernas las pone otra persona. Lo demás, tú',          available:true,  lockable:true},
    {id:'club',          icon:'bandera', label:'Club',            desc:'Tres corredores, un local prestado y las cuentas',          available:true,  lockable:true},
    {id:'protectora',    icon:'casa',  label:'La Protectora',   desc:prLegadoTxt(), available:true, lockable:true, motivo:'Se abre al retirar a tu primer perro en Canicross'},
    {id:'canicross',     icon:'perro',  label:'Canicross',       desc:'Corres con tu perro. No tiene barra: tiene gestos', available:true, lockable:false},
    {id:'backyard',      icon:'campana',  label:'Backyard',        desc:'Una vuelta cada hora en punto. Gana el último en pie', available:true, lockable:false},
    {id:'ultratrail',    icon:'temporada',  label:'Ultratrail',      desc:'Media vida corriendo de noche, y el lunes a trabajar. En pruebas', available:true, lockable:false},
  ];
  // Leer desbloqueos del localStorage
  let unlocked={coach:false,club:false,protectora:false};
  Object.assign(unlocked,LS.json('unlocked',{}));
  const sel=G.gameMode||'medio';
  const dif=DIFICULTADES[sel];
  const bars=n=>`<span class="dif-bars" aria-hidden="true">${[1,2,3,4].map(i=>`<i${i<=n?' class="on"':''}></i>`).join('')}</span>`;
  // Orden: jugables, bloqueados, próximamente
  const rank=m=>!m.available?2:(m.lockable&&!unlocked[m.id])?1:0;
  const otros=otherModes.slice().sort((a,b)=>rank(a)-rank(b));
  const icono2=t=>`<span style="width:36px;height:36px;border-radius:9px;background:var(--soft);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">${icono(t)}</span>`;
  el.innerHTML=`<div class="pz">
    <div class="pz-franja" style="background:var(--fill-oscuro);padding-top:26px">
      <svg class="pz-franja-fondo" viewBox="0 0 300 90" preserveAspectRatio="none" style="height:75%;opacity:.35"><path d="M0 90 L0 62 L40 40 L70 55 L110 18 L150 50 L180 34 L220 60 L260 28 L300 52 L300 90Z" style="fill:var(--carrera)"/></svg>
      <div class="pz-franja-num" style="font-size:46px;position:relative">Trail Game</div>
      <div class="pz-franja-sub" style="position:relative">Elige cómo quieres correr</div>
    </div>

    <div class="pz-tarjeta" style="padding:0;overflow:hidden">
      <div class="pz-fila navega" data-pliega="modegroup-content" onclick="toggleModeGroup()" style="padding:12px 14px">
        ${icono2('corredor')}
        <span class="pz-fila-txt"><b>Modo carrera</b><div class="pz-efectos">Trabajo, entreno, dinero y carreras. Cuatro dificultades</div></span>
        ${dif?`<span class="dif-tag dif-${sel}">${bars(dif[1])}<span class="dif-name">${dif[0]}</span></span>`:''}
      </div>
      <div class="carrera-group-content" id="modegroup-content" style="background:var(--soft);padding:8px">
        ${modes.map(m=>{const d=DIFICULTADES[m.id];return`<button class="pz-opcion${sel===m.id?' sel':''}" onclick="selectMode('${m.id}')"><span class="dif-tag dif-${m.id}" style="float:right">${bars(d[1])}</span><b>${m.label}</b><div class="pz-efectos">${m.desc}</div></button>`;}).join('')}
      </div>
    </div>

    <div class="pz-label" style="margin:16px 0 8px">Otros modos</div>
    <div class="pz-tarjeta" style="padding:4px 14px">
      ${otros.map(m=>{
        if(!m.available)return `<div class="pz-fila" style="color:var(--ink3)">${icono2(m.icon)}<span class="pz-fila-txt"><b>${m.label}</b><div class="pz-efectos">${m.desc}</div></span><span class="pz-efectos">Próximamente</span></div>`;
        if(m.lockable&&!unlocked[m.id])return `<div class="pz-fila" style="color:var(--ink3)">${icono2(m.icon)}<span class="pz-fila-txt"><b>${m.label}</b><div class="pz-motivo"><svg class="ico" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>${m.motivo||'Se abre jugando el modo carrera'}</div></span></div>`;
        if(m.lockable&&unlocked[m.id]&&m.id!=='protectora')return `<div class="pz-fila" style="flex-wrap:wrap">${icono2(m.icon)}<span class="pz-fila-txt"><b>${m.label}</b> <span class="pz-chip mas">Desbloqueado</span><div class="pz-efectos">${m.desc}</div></span>
          <button class="pz-btn sec" onclick="selectAndConfirm('${m.id}')">Empezar →</button></div>`;
        const isSel=sel===m.id;
        return `<button class="pz-opcion${isSel?' sel':''}" style="display:flex;align-items:center;gap:11px;margin:8px 0" onclick="selectMode('${m.id}')">${icono2(m.icon)}<span class="pz-fila-txt"><b>${m.label}</b><div class="pz-efectos">${m.desc}</div></span></button>`;
      }).join('')}
    </div>

    <button class="pz-btn sec" style="margin-top:12px" onclick="abrirLogros()">Ver todos los logros</button>
    <button class="pz-btn" style="margin-top:16px" onclick="confirmMode()">Continuar →</button>
    <button class="pz-btn sec" onclick="G.screen='saveScreen';render()">← Volver a partidas guardadas</button>
  </div>`;
}

window.toggleModeGroup=()=>pliega('modegroup-content');
window.selectMode=id=>{G.gameMode=id;render();};
// Modo ganado en la Carrera de Vida. Un solo camino (v116): «Continuar historia» no continuaba nada, porque la partida
// abierta se cierra antes, y empezaba con reputación 0 en vez de 5.
window.selectAndConfirm=id=>{
  G.gameMode=id;
  if(!cierraPartidaViva(()=>selectAndConfirm(id))||!pideRanura(()=>selectAndConfirm(id)))return;
  if(id==='coach'){
    G.coachReputation=5;G._coachUnlockedHint=true;
    G.coachActiveIdx=0;G.coachRoster=[];G.coachAthlete=null;
    const sh=shuffle(COACH_ATHLETE_POOL);
    const bon=LIFE_ATHLETE_POOL.filter(a=>a.potential==='talento_oculto'||a.potential==='prometedor');
    let pl=sh.slice(0,3).map(a=>({...a,currentStats:{...a.baseStats}}));
    if(bon.length){const pk=bon[Math.floor(Math.random()*bon.length)];pl=[...pl,{...pk,currentStats:{...pk.baseStats},monthlyFee:200}];}
    G.coachPool=pl;G.screen='coachSelect';render();return;
  }
  if(id==='club'){
    G.clubModeData=null;G._clubUnlockedHint=true;
    G.screen='clubCreate';render();return;
  }
};
window.confirmMode=()=>{
  if(!cierraPartidaViva(confirmMode))return;
  if(!['backyard','ultra'].includes(G.gameMode)&&!pideRanura(confirmMode))return;
  if(G.gameMode==='canicross'){G.screen='intro';render();return;}
  // Trae a tu corredor de Canicross: no hay nada que crear
  if(G.gameMode==='protectora'){prDesdeMenu();return;}
  // El Backyard guarda su tirada en su propia clave, no en una ranura de partida (§ 18)
  if(G.gameMode==='backyard'){G._saveSlot=null;G.screen=byTiradaGuardada()?'byMenu':'byPre';render();return;}
  // La carrera ultra suelta (solo desde el panel de desarrollo) no usa ranura
  if(G.gameMode==='ultra'){G._saveSlot=null;G.screen='utPre';render();return;}
  // Ultratrail sí: es una carrera deportiva entera, con su ranura como Clásico
  if(G.gameMode==='ultratrail'){G.screen=G.ut?'utHub':'utNueva';render();return;}
  if(G.gameMode==='club'){
    // Guiño narrativo si el modo está desbloqueado vía arco narrativo
    const unlocked=LS.json('unlocked',{});
    if(unlocked.club&&!G.carreraVida){
      G._clubUnlockedHint=true; // flag para mostrar texto en clubCreate
    }
    if(G.clubModeData){G.screen='clubHub';render();return;}
    G.screen='clubCreate';render();return;
  }
  if(G.gameMode==='coach'){
    G.coachReputation=G.coachReputation||0;
    // Guiño narrativo si el modo está desbloqueado vía arco narrativo
    const unlocked=LS.json('unlocked',{});
    if(unlocked.coach&&!G.carreraVida){
      G.coachReputation=Math.max(G.coachReputation,5);
      G._coachUnlockedHint=true; // flag para mostrar el texto en coachSelect
    }
    // If roster already has athletes, go to hub
    if((G.coachRoster||[]).some(s=>s&&s.coachAthlete)){
      coachVaAlInicio();render();return;
    }
    // First time — init pool and go to athlete selection for slot 0
    G.coachActiveIdx=0;
    if(!G.coachRoster)G.coachRoster=[];
    const shuffled=shuffle(COACH_ATHLETE_POOL);
    // Pool extra si viene del arco: un atleta de LIFE_ATHLETE_POOL con buen potencial
    let pool=shuffled.slice(0,3).map(a=>({...a,currentStats:{...a.baseStats}}));
    if(unlocked.coach&&!G.carreraVida){
      const bonus=LIFE_ATHLETE_POOL.filter(a=>a.potential==='talento_oculto'||a.potential==='prometedor');
      if(bonus.length){
        const pick=bonus[Math.floor(Math.random()*bonus.length)];
        pool=[...pool,{...pick,currentStats:{...pick.baseStats},monthlyFee:pick.monthlyFee||200}];
      }
    }
    G.coachPool=pool;
    G.screen='coachSelect';render();return;
  }
  // Modos de carrera normal — el arco narrativo corredor→entrenador→club está siempre activo
  if(['facil','medio','dificil','hardcore'].includes(G.gameMode)){
    G.carreraVida=true;
    G.lifecyclePhase=G.lifecyclePhase||'runner';
  }
  G.screen='intro';render();
};

// Cómo se le habla a quien juega (decisión 10). guarda: la variable donde se apunta
function generoHTML(actual,guarda){
  return `<div class="pz-label" style="margin:0 0 6px">¿Cómo te llamamos?</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">${[['f','Corredora'],['m','Corredor']].map(([g,l])=>`<button class="pz-opcion sin-check${actual===g?' sel':''}" style="margin:0;padding:12px;text-align:center" aria-pressed="${actual===g}" onclick="${guarda}='${g}';render()"><b>${l}</b></button>`).join('')}</div>`;
}
function renderIntro(){
  // Preservar focus de inputs (#runname/#rname) tras re-render por cambio edad/especialidad
  const _prevFocusId=document.activeElement&&document.activeElement.id;
  const _prevSelStart=document.activeElement&&document.activeElement.selectionStart;
  const _prevSelEnd=document.activeElement&&document.activeElement.selectionEnd;
  // Persistir valores actuales del DOM en G antes de redibujar
  const _rn=document.getElementById('runname');if(_rn)G.runName=cleanSavedText(_rn.value);   // v111: se limpian al entrar, no solo al cargar
  const _nm=document.getElementById('rname');if(_nm&&G.runner)G.runner.name=cleanSavedText(_nm.value);
  const el=$main();
  const r=G.runner;
  // Paso 6 de la dirección visual (2026-10-30): tipo Formulario (decisión + campos): campos de
  // texto, opciones en tarjeta y el resumen de stats con lo que cambia la edad. Sin hex.
  const _adj=applyAgeToStats(SPEC_STATS[r.specialty],r.age||25);
  const _base=SPEC_STATS[r.specialty];
  el.innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">Nueva partida · v${GAME_BUILD}</div>
    <div class="pz-titulo">¿Quién corre?</div>
    <p class="pz-sub">Todo el mundo empieza sin saber atarse bien las zapatillas.</p>
    ${G.gameMode==='expres'?`<div class="pz-diag" style="margin-bottom:12px"><b>Carrera Exprés.</b> Tres años, sin trabajo y sin inscripciones.</div>`:''}
    ${G.gameMode==='canicross'?`<div class="pz-diag" style="margin-bottom:12px"><b>Canicross.</b> Después de ti, tu perro.</div>`:''}
    <label class="pz-label" for="runname" style="display:block;margin-bottom:6px">Nombre de la partida</label>
    <input id="runname" type="text" placeholder="Por ejemplo: Este año sí" value="${esc(G.runName||'')}" maxlength="30" style="margin-bottom:14px"/>
    <label class="pz-label" for="rname" style="display:block;margin-bottom:6px">Tu nombre</label>
    <input id="rname" type="text" placeholder="Tu nombre" value="${esc(r.name)}" maxlength="22" style="margin-bottom:14px"/>
    ${generoHTML(r.genero,'G.runner.genero')}
    <div class="pz-label" style="margin-bottom:6px">Edad inicial</div>
    <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:18px">
      ${[18,22,25,28,30,35].map(a=>`<button class="pz-opcion sin-check${(r.age||25)===a?' sel':''}" style="padding:10px 0;margin:0;text-align:center" onclick="G.runner.age=${a};G.runner.stats=applyAgeToStats({...SPEC_STATS[G.runner.specialty]},${a});render()"><span class="pz-num" style="font-size:18px">${a}</span></button>`).join('')}
    </div>
    <div class="pz-label" style="margin-bottom:6px">Especialidad</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
      ${[['fondista','Fondista','Fondo y llano rápido'],['montanero',specDe('montanero'),'Subidas y altitud'],['tecnico',specDe('tecnico'),'Descensos difíciles'],['todoterreno','Todoterreno','De todo un poco']].map(([id,l,d])=>`<button class="pz-opcion${r.specialty===id?' sel':''}" style="margin:0" onclick="selSpec('${id}')"><b>${l}</b><div class="pz-efectos">${d}</div></button>`).join('')}
    </div>
    <div class="pz-tarjeta">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><span class="pz-label">Con lo que empiezas</span>${(r.age||25)!==25?'<span class="pz-efectos">frente a los 25 años</span>':''}</div>
      ${Object.entries(_adj).map(([k,v])=>{const d=v-_base[k];
        return `<div class="bar-row"><span class="bar-label">${statTxt(k)}${d?` <span class="${d>0?'pz-mas':'pz-menos'}" style="font-size:12px">${d>0?'+':''}${d}</span>`:''}</span><div class="bar-track" style="flex:1"><div class="bar-fill" style="width:${v}%;background:var(--cuerpo)"></div></div><span class="bar-pct">${v}</span></div>`;}).join('')}
    </div>
    <button class="pz-btn" onclick="${G.gameMode==='canicross'?'doStartCanicross':'doStart'}()">Empezar →</button>
  </div>`;
  setTimeout(()=>{
    const i=document.getElementById('rname');
    if(i)i.oninput=e=>G.runner.name=cleanSavedText(e.target.value);
    const rn=document.getElementById('runname');
    if(rn)rn.oninput=e=>G.runName=cleanSavedText(e.target.value);
    // Restaurar focus tras re-render
    if(_prevFocusId){
      const tgt=document.getElementById(_prevFocusId);
      if(tgt){
        tgt.focus();
        if(_prevSelStart!=null&&tgt.setSelectionRange){
          try{tgt.setSelectionRange(_prevSelStart,_prevSelEnd);}catch(e){}
        }
      }
    }
  },0);
}

// Pestaña lateral para saltar entre Corredor y Entrenador en caliente, sin
// pasar por overlapHub ni recargar la partida (ver Tareas/Instrucciones.md
// § Tanda — Transición Clásico → Entrenador → Club). El modo que no se está
// jugando no avanza nada por sí solo (el juego nunca simula en segundo plano,
// solo con acciones explícitas del jugador), así que "pausarlo" no requiere
// ninguna lógica extra — basta con no tocar sus pantallas.
// Pantallas del solapamiento sin el botón Corredor/Entrenador: ni se corre ni se entrena en ellas
const SIN_CAMBIO_DE_LADO=['lifeRetirement','retirement','lifeAthleteOffer','careerEnd'];
function renderModeSwitcher(){
  const el=document.getElementById('mode-switch-tab');
  if(!el)return;
  const show=!!(G.carreraVida&&G.lifecyclePhase==='overlap'&&G.lifeAthlete&&!['achievements','overlapHub','saveScreen','glosario',...SIN_CAMBIO_DE_LADO].includes(G.screen));   // v114: desde logros se saltaba el abandono
  el.style.display=show?'block':'none';
  if(!show)return;
  // Alineado en vivo con el centro vertical del fin-bar (cuando está visible)
  // en vez de un offset fijo — así sigue encajando aunque cambie su alto.
  const bar=document.getElementById('fin-bar');
  const barVisible=bar&&bar.style.display!=='none'&&bar.offsetHeight>0;
  el.style.top=barVisible?(bar.getBoundingClientRect().top+bar.offsetHeight/2-23)+'px':'16px';
  const onCoachSide=G.screen.startsWith('coach');
  // v102: icono de línea y el acento del modo al que vas
  el.innerHTML=`<button type="button" class="msw-btn ${onCoachSide?'to-clasico':'to-entrenador'}" title="${onCoachSide?'Volver a Corredor':'Ir a Entrenador'}"><span class="msw-icon">${icono(onCoachSide?'corredor':'entrenador')}</span><span>${onCoachSide?'Corredor':'Entrenador'}</span></button>`;
}

// ══════════════════════════════════════
// ══════════════════════════════════════
window.showTip=(title,html)=>{
  document.getElementById('tip-title').textContent=title;
  document.getElementById('tip-body').innerHTML=html;
  document.getElementById('tip-overlay').style.display='flex';
  abreVentana('tip-overlay','tip-x');
};
window.closeTip=()=>{document.getElementById('tip-overlay').style.display='none';cierraVentana('tip-overlay');};

// PUB-07 (v99): el aviso de privacidad, el mismo texto que el apartado «Privacidad»
// del README. smoke.js comprueba que cada frase de PRIVACY_KEY_PHRASES está en los
// dos sitios: si cambias una, cambia la otra.
const PRIVACY_PARAGRAPHS=[
  'Trail Game no tiene servidor, ni cuentas, ni analítica, ni cookies.',
  'Tus partidas (5 ranuras) y tus logros se guardan solo en este navegador; si borras los datos del sitio, se borran.',
  '«Exportar partida» crea un texto que solo sale de tu móvil si tú lo compartes.',
  'Si mandas una opinión, va a un formulario de Google (Google LLC) con la versión del juego, el modo y el momento de la partida. Tu nombre y tu contacto, solo si los escribes. Se guarda mientras sirva para mejorar el juego o hasta que pidas borrarla (desde «Opinar» o en inigo.caraballo.apps@gmail.com).',
  'GitHub, que aloja la página, y Google, si opinas, ven tu dirección IP, como cualquier web.',
];
const PRIVACY_KEY_PHRASES=[
  'no tiene servidor, ni cuentas, ni analítica, ni cookies',
  'se guardan solo en este navegador',
  'solo sale de tu móvil si tú lo compartes',
  'va a un formulario de Google',
  'ven tu dirección IP',
];
window.showPrivacy=()=>{
  showTip('Privacidad',PRIVACY_PARAGRAPHS.map(p=>`<p style="margin-bottom:8px">${p}</p>`).join('')+
    `<button class="main" style="margin-top:8px" onclick="closeTip()">Entendido</button>`);
};

// v101 · Opinar, como en La Colmena (v11.16) y Chromalchemy: una hoja con las preguntas
// del formulario de Google; al enviar, las respuestas van a su `formResponse` por detrás
// (no-cors: Google no contesta nada legible, solo se sabe si no hubo red) y no se sale
// del juego. Se abre desde la pantalla de partidas. Los `entry` salen del enlace
// prerrellenado: si se cambia una pregunta en Google, hay que cambiarla aquí. Lo escrito
// se conserva al cerrar sin enviar. La privacidad (tip-overlay, z 1200) va por encima.
const OPINION_FORM='https://docs.google.com/forms/d/e/1FAIpQLSevoPqHZ2UsKlI0DBl_Jm5ZlEEOXGHcD267H05p1wPLGQZ-gw/formResponse';
const OPINION_PREGUNTAS=[
  {entry:'entry.932365581', texto:'¿Qué te ha gustado?', largo:true},
  {entry:'entry.1764929900',texto:'¿Qué te ha confundido o te ha sobrado?', largo:true},
  {entry:'entry.332127336', texto:'¿Has encontrado algo raro o «roto»?', largo:true},
  {entry:'entry.1198938977',texto:'Cuéntame lo que quieras', ayuda:'Ideas, quejas, lo que se te ocurra', largo:true},
  {entry:'entry.1083438825',texto:'Tu nombre', ayuda:'Opcional, si quieres que te responda'},
  {entry:'entry.1276655054',texto:'Correo u otro contacto', ayuda:'Opcional'},
];
// Los tres que rellena el juego y no se ven (la sección final del formulario).
const OPINION_CAMPOS={version:'entry.1031068515',modo:'entry.1550420656',momento:'entry.1150654629'};
const OPINION_MAX={largo:2000,corto:100};
const OPINION_CLASICO=['facil','medio','dificil','hardcore'];
const OPINION_FASE={runner:'corredor',overlap:'solapamiento',coach:'entrenador',club:'club'};
const OPINION_MES=['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

// El modo y el momento de un estado de partida (G o el de una ranura): «Clásico · Difícil»,
// «Temporada 3 · May · pantalla training».
function opinionModo(s){
  const m=s.gameMode;
  let txt=OPINION_CLASICO.includes(m)?'Clásico · '+modeLabelOf(m):modeLabelOf(m);
  if(s.carreraVida)txt+=' · Carrera de Vida ('+(OPINION_FASE[s.lifecyclePhase]||s.lifecyclePhase)+')';
  return txt;
}
function opinionMomento(s,pantalla){
  const coach=s.gameMode==='coach'||(s.carreraVida&&s.lifecyclePhase==='coach');
  const temp=s.gameMode==='canicross'?s.cnSeason:coach?s.coachSeason:s.year;
  const partes=['Temporada '+(temp||1)];
  const carrera=!coach&&s.gameMode!=='canicross'&&s.selectedRaces&&s.selectedRaces[s.currentRaceIdx||0];
  if(carrera&&carrera.month)partes.push(OPINION_MES[carrera.month]);
  if(s.careerEnded)partes.push('carrera terminada');
  if(pantalla)partes.push('pantalla '+pantalla);
  return partes.join(' · ');
}
// Lo que acompaña a la opinión. Si se ha entrado a partidas desde una partida (💾), esa;
// si no, la última que se guardó de las cinco ranuras; sin ninguna, «Sin partida».
function opinionDatos(){
  const d={version:'v'+GAME_BUILD};
  const enJuego=G._prevScreen&&G._prevScreen!=='modeSelect'&&G._prevScreen!=='saveScreen';
  if(enJuego){
    d.modo=opinionModo(G);
    d.momento='En juego'+(G._saveSlot!=null?' (ranura '+(G._saveSlot+1)+')':'')+' · '+opinionMomento(G,G._prevScreen);
    return d;
  }
  const ultima=getAllSlots().filter(x=>x.data).sort((a,b)=>(b.data.ts||0)-(a.data.ts||0))[0];
  if(!ultima){d.modo='Sin partida';d.momento='Inicio';return d;}
  const s=ultima.data.state;
  const fecha=new Date(ultima.data.ts).toLocaleDateString('es-ES',{day:'numeric',month:'short'});
  d.modo=opinionModo(s);
  d.momento='Última guardada (ranura '+(ultima.slot+1)+', '+fecha+') · '+opinionMomento(s,s.screen);
  return d;
}
// El cuerpo del envío: solo las preguntas con algo escrito, y los datos del juego. null si
// no hay nada escrito. pageHistory: con dos secciones, sin él Google no da la respuesta por
// terminada.
function opinionCuerpo(respuestas,datos){
  const escritas=Object.keys(respuestas).filter(k=>String(respuestas[k]||'').trim());
  if(!escritas.length)return null;
  const par=(k,v)=>encodeURIComponent(k)+'='+encodeURIComponent(v);
  const pares=escritas.map(k=>par(k,String(respuestas[k]).trim()));
  Object.keys(OPINION_CAMPOS).forEach(k=>{if(datos[k]!=null&&datos[k]!=='')pares.push(par(OPINION_CAMPOS[k],datos[k]));});
  pares.push(par('pageHistory','0,1'));
  return pares.join('&');
}
let opinionAbierta=false,opinionCierre=0;
window.abrirOpinion=()=>{
  clearTimeout(opinionCierre);
  opinionAbierta=true;
  const caja=document.getElementById('opinion-preguntas');
  if(!caja.children.length){
    caja.innerHTML=OPINION_PREGUNTAS.map((p,i)=>{
      const ph=p.ayuda?` placeholder="${p.ayuda}"`:'';
      const campo=p.largo?`<textarea name="${p.entry}" rows="2" maxlength="${OPINION_MAX.largo}"${ph}></textarea>`
        :`<input name="${p.entry}" type="text" maxlength="${OPINION_MAX.corto}" autocomplete="${i===OPINION_PREGUNTAS.length-1?'email':'name'}"${ph}>`;
      return `<label>${p.texto}${campo}</label>`;
    }).join('');
  }
  document.getElementById('opinion-form').hidden=false;
  document.getElementById('opinion-gracias').hidden=true;
  document.getElementById('opinion-aviso').textContent='';
  const enviar=document.getElementById('opinion-enviar');
  enviar.disabled=false;enviar.textContent='Enviar';
  const h=document.getElementById('opinion'),velo=document.getElementById('opinion-fondo');
  h.hidden=false;velo.hidden=false;
  h.getBoundingClientRect();   // para que haya transición
  h.classList.add('abierta');velo.classList.add('abierta');
  caja.scrollTop=0;
  abreVentana('opinion','opinion-x');
  ajustarOpinion();
};
window.cerrarOpinion=()=>{
  if(!opinionAbierta)return;
  opinionAbierta=false;
  const h=document.getElementById('opinion'),velo=document.getElementById('opinion-fondo');
  if(document.activeElement&&h.contains(document.activeElement))document.activeElement.blur();
  ajustarOpinion();
  h.classList.remove('abierta');velo.classList.remove('abierta');
  opinionCierre=setTimeout(()=>{h.hidden=true;velo.hidden=true;},250);
  cierraVentana('opinion');
};
// Con el teclado del móvil abierto, la hoja se ajusta a lo que se ve para poder bajar
// hasta «Enviar» (CR-16 de La Colmena). Con la página ampliada no se toca.
function ajustarOpinion(){
  const h=document.getElementById('opinion'),vv=window.visualViewport;
  if(!h)return;
  const suelta=()=>{h.style.top='';h.style.bottom='';h.classList.remove('con-teclado');};
  if(!opinionAbierta||!vv||vv.scale>1.01){suelta();return;}
  const tapado=Math.round(window.innerHeight-vv.offsetTop-vv.height);
  if(tapado<1){suelta();return;}
  h.classList.add('con-teclado');
  h.style.bottom=tapado+'px';
  h.style.top=Math.round(vv.offsetTop+12)+'px';
  const f=document.activeElement;
  if(f&&h.contains(f)&&f.matches('textarea,input'))f.scrollIntoView({block:'nearest'});
}
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',ajustarOpinion);
  window.visualViewport.addEventListener('scroll',ajustarOpinion);
}
window.enviarOpinion=async e=>{
  e.preventDefault();
  const form=document.getElementById('opinion-form'),boton=document.getElementById('opinion-enviar'),aviso=document.getElementById('opinion-aviso');
  const respuestas={};
  OPINION_PREGUNTAS.forEach(p=>{respuestas[p.entry]=form.elements[p.entry].value;});
  const cuerpo=opinionCuerpo(respuestas,opinionDatos());
  if(!cuerpo){aviso.textContent='Escribe algo en alguna pregunta antes de enviar.';return;}
  aviso.textContent='';
  boton.disabled=true;boton.textContent='Enviando…';
  try{
    await window.fetch(OPINION_FORM,{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:cuerpo});
  }catch(err){
    boton.disabled=false;boton.textContent='Enviar';
    aviso.textContent='No se ha podido enviar: parece que no hay conexión. Lo escrito sigue aquí; inténtalo en un rato.';
    return;
  }
  form.reset();
  form.hidden=true;
  document.getElementById('opinion-gracias').hidden=false;
  document.getElementById('opinion-volver').focus({preventScroll:true});
};

const TUTORIAL_CARDS=[
  {
    icon:'ciclo',
    title:'El año',
    text:`<div style="text-align:left;line-height:2">
      <div style="font-size:13px;color:var(--ink3);margin-bottom:10px">Cada temporada, lo mismo:</div>
      <div><strong>Planificar</strong>: jornada, carreras y patrocinadores</div>
      <div><strong>Entrenar</strong>: un bloque por trimestre</div>
      <div><strong>Correr</strong>: un ritmo en cada tramo</div>
      <div><strong>Cerrar el año</strong>: cuentas, y otra vez</div>
    </div>`
  },
  {
    icon:'pesas',
    title:'El entreno y la carga',
    text:`Entrenar sube tus habilidades y suma <strong>carga</strong>. Cada carrera, también. Si pasa de la raya de la barra puedes lesionarte, y cuanto más difícil es el modo, antes llega. Baja con los bloques suaves, con la recuperación entre carreras y en invierno.
    <div style="margin-top:12px;padding:8px 12px;background:var(--avi-t);border-left:3px solid var(--avi-bar);border-radius:4px;font-size:13px;color:var(--ink)">
      Quien entrena duro los cuatro trimestres suele correr dos.
    </div>`
  },
  {
    icon:'corredor',
    title:'En carrera',
    text:`En cada tramo eliges un ritmo. Cuanto más fuerte, más <strong>energía</strong>, <strong>agua</strong> y <strong>piernas</strong> gastas. En los <strong>avituallamientos</strong> recuperas algo.
    <div style="margin-top:12px;padding:8px 12px;background:var(--neg-t);border-left:3px solid var(--neg);border-radius:4px;font-size:13px;color:var(--ink)">
      Si algo llega a <strong>0</strong> antes de la meta, vas mucho más despacio y lo arrastras en los siguientes entrenos.
    </div>`
  },
  {
    icon:'finanzas',
    title:'El dinero',
    text:'Vivir cuesta <strong>€95/mes</strong>. El trabajo paga y quita horas de entreno. Los <strong>patrocinadores</strong> pagan una vez al año y piden un objetivo: si no lo cumples, te descuentan una parte. Los premios se cobran en la meta; el sueldo y los gastos, al cerrar el año.'
  },
  {
    icon:'cruz',
    title:'Lesiones',
    text:`Con mucha carga es más fácil romperse. Hay tres:
    <div style="text-align:left;margin-top:10px;line-height:2.1">
      <div><strong>${INJURY_TYPES.tendinitis.label}</strong>: ${injuryBlockText('tendinitis')}</div>
      <div><strong>${INJURY_TYPES.rotura.label}</strong>: ${injuryBlockText('rotura')}</div>
      <div><strong>${INJURY_TYPES.fractura.label}</strong>: ${injuryBlockText('fractura')}</div>
    </div>
    <div style="margin-top:10px;padding:8px 12px;background:var(--avi-t);border-left:3px solid var(--avi-bar);border-radius:4px;font-size:13px;color:var(--ink)">
      Lo que quita una lesión vuelve poco a poco. Con <strong>fisio</strong>, antes.
    </div>`
  },
  {
    icon:'reputacion',
    title:'Los seguidores',
    text:`<div style="text-align:left;line-height:1.9">
      <div>Llegan corriendo bien y dejándote ver: un vídeo, una entrevista, una clase.</div>
      <div>Con más <strong>seguidores</strong>, las marcas pagan más y te invitan a carreras.</div>
      <div>Cuesta <strong>horas</strong>: las que dejan libres el trabajo y el entreno.</div>
    </div>`
  },
  {
    icon:'balanza',
    title:'Las horas',
    text:`<div style="text-align:left;line-height:1.9">
      <div style="font-size:13px;color:var(--ink3);margin-bottom:10px">
        Las que van al entreno no van a dejarte ver, y al revés.
      </div>
      <div><strong>Solo correr</strong>: más entreno, y vives de los premios</div>
      <div><strong>Que te conozcan</strong>: menos entreno, mejores contratos</div>
      <div><strong>Un poco de cada</strong>: lo decides cada trimestre</div>

    </div>`
  }
];
let _tutPage=0;
window.showTutorial=()=>{_tutPage=0;_renderTutCard();document.getElementById('tut-overlay').style.display='flex';abreVentana('tut-overlay','tut-sigue');};
window.closeTutorial=()=>{document.getElementById('tut-overlay').style.display='none';cierraVentana('tut-overlay');};
window.tutNav=dir=>{_tutPage=Math.max(0,Math.min(TUTORIAL_CARDS.length-1,_tutPage+dir));_renderTutCard();document.getElementById('tut-sigue').focus({preventScroll:true});};
function _renderTutCard(){
  const c=TUTORIAL_CARDS[_tutPage];
  const n=TUTORIAL_CARDS.length;
  const isLast=_tutPage===n-1;
  document.getElementById('tut-content').innerHTML=`
    <div style="text-align:center;margin-bottom:20px">
      <div style="font-size:44px;line-height:1;margin-bottom:10px">${icono(c.icon)}</div>
      <div id="tut-titulo" style="font-size:17px;font-weight:700;margin-bottom:10px">${c.title}</div>
      <div style="font-size:14px;color:var(--ink2);line-height:1.65">${c.text}</div>
    </div>
    <div style="display:flex;justify-content:center;gap:7px;margin-bottom:20px">
      ${TUTORIAL_CARDS.map((_,i)=>`<div style="width:7px;height:7px;border-radius:50%;background:${i===_tutPage?'var(--ink)':'var(--line2)'};transition:background .2s"></div>`).join('')}
    </div>
    <div class="grid-2">
      <button class="main" style="margin-top:0;${_tutPage===0?'visibility:hidden':''}" onclick="tutNav(-1)">← Anterior</button>
      ${isLast
        ?`<button class="main" id="tut-sigue" style="margin-top:0;background:var(--ink);color:var(--card);border-color:var(--ink)" onclick="closeTutorial()">¡Empezar! →</button>`
        :`<button class="main" id="tut-sigue" style="margin-top:0" onclick="tutNav(1)">Siguiente →</button>`
      }
    </div>
    <div style="text-align:center;margin-top:12px">
      <span style="font-size:12px;color:var(--ink3)">${_tutPage+1} / ${n}</span>
    </div>`;
}
