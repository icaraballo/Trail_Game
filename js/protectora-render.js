// ══════════════════════════════════════
//  LA PROTECTORA — pantallas (la lógica, en protectora.js)
// ══════════════════════════════════════
// Interior, madera y luz de tarde: el cambio lo pone data-modo="protectora", que redefine los
// tokens (index.html). Aquí, piezas pz-* y ni un hex. Pintar no cambia la partida.

// La línea del perro: antes medía si ibais juntos; ahora, si se está soltando. Empieza tensa y
// a tirones y se va ondulando. Un punto por mes. `ancho`: 1 pequeña, 2 la de su ficha.
function prLinea(d,grande){
  const v=(d.linea||[]).slice(-12);if(!v.length)return '';
  const W=300,H=grande?64:30,mid=H/2,paso=W/Math.max(6,v.length),pts=[];
  let x=0;
  v.forEach((s,i)=>{
    const k=s/100,n=8;
    for(let j=0;j<n;j++){
      const t=i*n+j,semilla=Math.sin((d.id*37+t*12.9898))*43758.5453,ruido=(semilla-Math.floor(semilla))*2-1;
      const amp=H*0.36,suave=Math.sin(t/n*Math.PI*1.15)*amp*k,tenso=ruido*amp*(1-k);
      pts.push([x+paso*j/n,mid+suave+tenso]);
    }
    x+=paso;
  });
  const ult=v[v.length-1],col=ult>=PR_LISTO?'var(--pos)':ult>=32?'var(--acc)':'var(--ink2)';
  // Suelto: curva; tenso: segmentos rectos
  let p='M'+pts[0].map(n=>n.toFixed(1)).join(' ');
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],k=v[Math.min(v.length-1,Math.floor(i/8))];
    p+=k>=45?` Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0]+b[0])/2).toFixed(1)} ${((a[1]+b[1])/2).toFixed(1)}`:` L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;}
  return `<svg class="pr-linea" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img" aria-label="${prEstadoTxt(d)}"><path d="${p}" style="stroke:${col};stroke-width:${ult>=PR_LISTO?2:1.6}"/></svg>`;
}
// Cómo está, con palabras y sin número
function prEstadoTxt(d){const s=d.suelto;return s<22?'Encogido, sin fiarse':s<38?'Mira desde lejos':s<PR_LISTO?'Se acerca':s<PR_LISTO_DEPORTE?'Suelto a ratos':'Suelto';}
function prEstado(d){const t=prEstadoTxt(d);return d.sexo==='hembra'?t.replace('Encogido','Encogida').replace(/^Suelto/,'Suelta'):t;}
function prEdadTxt(d){return d.edad<=1?'1 año':d.edad>=15?'muy mayor':d.edad+' años';}
function prQuien(d){return `${gen(PR_RAZA_LABEL[d.raza]||'',d)} · ${prEdadTxt(d)}`;}
function prHist(d){return prTxt((PR_CASOS.find(c=>c.id===d.caso)||{}).hist||'',d);}
const prFicha=id=>`G._prFicha=${id};G.screen='proteFicha';render();window.scrollTo(0,0)`;

// Con quién corrías la temporada en que lo apuntaste
function prPerroDe(temporada){const l=cnDogs();return l.find(d=>temporada>=(d.birthSeason||1)&&temporada<=(d.retiredSeason||999))||l[0]||null;}
// Lo que sabes de un gesto: tu cuaderno de corredor y los perros que ya se han ido. Datos, no
// conclusiones: el cuaderno sigue sin decir qué hacer.
function prPista(id){
  const out=[],n=(G.cnNotebook||{})[id],a=G.prote.aprendido[id],g=prGesto(id);
  if(n&&n.seen>0){
    const c=(n.ctx||[])[0]||{},d=prPerroDe(c.season||1);
    out.push(`Se lo viste a ${esc(d?d.name:'tu perro')}${n.seen>1?`, ${n.seen} veces`:''}.${n.seen>=4?' De tanto verlo, sabes de qué suele ser: '+g.causas.map(k=>PR_CAUSAS[k].label).join(' o ')+'.':''}`);
    if(n.note)out.push(`Apuntaste: «${esc(n.note)}»`);
  }
  if(a){const t=Object.values(a).reduce((x,y)=>x+y,0);
    out.push(`${t===1?'Un perro que ya se fue lo hacía':`${t} perros que ya se fueron lo hacían`}: ${Object.entries(a).sort((x,y)=>y[1]-x[1]).map(([k,v])=>(t>1?v+' ':'')+PR_CAUSAS[k].label).join(', ')}.`);}
  return out.join(' ');
}

// Tu nombre (RC-141): decide socios, familias y voluntarios, y no se veía en ningún sitio
function prNombreHTML(){
  const r=G.prote.repu,sig=r<35?35:r<65?65:0;
  return `<div class="pz-tarjeta"><div class="pr-cab"><span class="pz-label">Tu nombre en la comarca</span><span><span class="pz-num">${Math.floor(r)}</span> <span class="pz-efectos">de 100</span></span></div>
    <div class="pz-barra" style="margin:6px 0"><div class="pz-relleno" style="width:${Math.min(100,r)}%;background:var(--acc)"></div>${sig?`<div class="pz-umbral" style="left:${sig}%"></div>`:''}</div>
    <div class="pz-efectos">Trae socios y familias. ${sig?`Con ${sig}, ${sig===35?'llegan voluntarios':'llegan más voluntarios'}: 8 horas más al mes.`:'Tienes todos los voluntarios que caben.'} Sube con cada adopción; baja si mandas perros a otra parte, si te los devuelven y, un poco, cada mes.</div></div>`;
}
// ── Cabecera común de las pestañas ──
function prCabecera(titulo){
  const p=G.prote;
  return `<div class="ut-top"><span><b>La protectora</b> · año ${p.anio}</span><span>${PR_MESES[p.mes]}</span></div>
    ${titulo?`<div class="pz-titulo">${titulo}</div>`:''}`;
}

// ── PESTAÑA: Protectora ──
function renderPrHub(){
  const p=G.prote,ac=prAcogidos(),pl=prPlazas(),h=prHoras(),us=prHorasUsadas(),tuyo=prTuPerro();
  const sin=ac.filter(d=>d.programa==='basico').length;
  $main().innerHTML=`<div class="pz">${prCabecera()}
    ${p.rojo>0?`<div class="pz-tarjeta" style="border-color:var(--neg)"><span class="pz-diag menos"><b>${p.rojo===1?'Primer mes':'Segundo mes'} en números rojos.</b> Al tercero seguido hay que cerrar.</span><button class="pz-btn sec" style="margin-top:8px" onclick="G.screen='proteCrisis';render()">Ver qué se puede hacer</button></div>`:''}
    ${fichaHTML('pr_gestos')}${fichaVista('pr_gestos')?fichaHTML('pr_horas'):''}
    ${tuyo?`<div class="cn-franja">${icono('perro')}<b>${esc(tuyo.name)}</b><span class="pz-efectos">· en la oficina</span>${prCasa().length?`<span class="pz-efectos" style="margin-left:auto">y ${prCasa().length} más en casa</span>`:''}</div>`:''}
    <div class="pr-dos">
      <div class="pz-tarjeta"><div class="pz-label">Plazas</div><div><span class="pz-num pr-grande">${ac.length}</span> <span class="pz-efectos">de ${pl}</span></div></div>
      <div class="pz-tarjeta"><div class="pz-label">Horas del mes</div><div><span class="pz-num pr-grande">${us}</span> <span class="pz-efectos">de ${h}</span></div>
        <div class="pz-barra" style="margin-top:6px"><div class="pz-relleno" style="width:${Math.min(100,us/h*100)}%;background:var(--acc)"></div></div></div>
    </div>
    ${p.puerta.length?`<div class="pz-label" style="margin:6px 0">En la puerta</div>${p.puerta.map(d=>{const lleno=ac.length>=pl;
      return `<div class="pz-tarjeta"><div class="pr-cab"><b>${esc(d.name)}</b><span class="pz-efectos">${prQuien(d)}</span></div>
        <p class="pr-hist">${prHist(d)}</p>
        ${d.gestos.map(g=>`<div class="pz-diag">${prTxt(prGesto(g.id).text,d)}</div>`).join('')}
        ${lleno?motivoHTML('No queda sitio. Si alguien se va este mes, aún puede entrar.'):''}
        <div class="pr-dosbtn"><button class="pz-btn" ${lleno?'disabled':`onclick="prAceptar(${d.id})"`}>Hacerle sitio</button><button class="pz-btn sec" onclick="prRechazar(${d.id})">Buscarle otra</button></div></div>`;}).join('')}
        <div class="pz-diag" style="margin-bottom:12px">Quien no entre este mes se irá a otra protectora: <span class="pz-menos">−1</span> de nombre.</div>`
      :p.pausa>0?`<div class="pz-diag" style="margin-bottom:12px">Cerrado a nuevas entradas: ${p.pausa===1?'este mes':p.pausa+' meses más'}.</div>`:''}
    <div class="pz-label" style="margin:6px 0">Los que están</div>
    ${ac.length?ac.map(d=>{const o=p.ofertas.filter(x=>x.perro===d.id).length,g=prVisto(d);
      return `<button class="pz-tarjeta pr-perro" onclick="${prFicha(d.id)}"><span class="pr-cab"><b>${esc(d.name)}</b><span class="pz-efectos">${prQuien(d)}</span></span>
        ${prLinea(d)}
        ${g?`<span class="pz-efectos pr-gesto">${g}</span>`:''}
        <span class="pr-pie"><span class="pz-chip" style="margin:0;background:${d.programa==='basico'?'var(--avi-t)':'var(--acc-t)'};color:var(--ink)">${prProg(d.programa).label} · ${prProg(d.programa).h} h</span>${o?`<span class="pz-chip mas" style="margin:0">${o===1?'Alguien pregunta':o+' preguntan'}</span>`:''}</span></button>`;}).join('')
      :`<div class="pz-tarjeta"><span class="pz-efectos">No hay nadie. El silencio se hace raro.</span></div>`}
    ${sin&&us+5<=h?`<div class="pz-diag ojo" style="margin-bottom:8px">${sin===1?'Uno está':sin+' están'} solo con cuidados y te quedan ${h-us} h.</div>`:''}
    <button class="pz-btn" onclick="prCerrarMes()">Cerrar ${PR_MESES[p.mes].toLowerCase()} →</button>
    ${p.diario.length?`<div class="pz-label" style="margin:16px 0 6px">Lo último</div><div class="pz-tarjeta">${p.diario.slice(-4).reverse().map(l=>`<div class="pz-efectos" style="margin-bottom:4px">${l.t}</div>`).join('')}</div>`:''}
    ${prPuedeLlaves()?`<button class="pz-btn sec" onclick="prLlaves()">Pasar las llaves</button>`:''}
  </div>`;
}

// ── La ficha de un perro ──
function renderPrFicha(){
  hideChrome();
  const d=prPerro(G._prFicha);if(!d||!prEnFase()){G.screen='proteHub';render();return;}
  const p=G.prote,libres=prHoras()-prHorasUsadas()+prProg(d.programa).h,ofs=p.ofertas.filter(o=>o.perro===d.id);
  const vistos=[];d.gestos.slice().reverse().forEach(g=>{const x=vistos.find(v=>v.id===g.id);if(x)x.n++;else vistos.push({id:g.id,n:1});});
  $main().innerHTML=`<div class="pz">
    <div class="pr-cab"><div class="pz-titulo" style="margin:0;font-size:30px">${esc(d.name)}</div><span class="pz-efectos">${prQuien(d)}</span></div>
    <p class="pz-sub" style="font-size:16px;color:var(--ink);margin-top:4px">${prHist(d)}${d.devuelto?' '+prTxt(d.devuelto>1||d.caso==='devuelto'?'L{o|a} devolvieron una vez más.':'Una familia l{o|a} devolvió.',d):''}</p>
    <div class="pz-tarjeta">${prLinea(d,true)}<div class="pz-efectos" style="display:flex;justify-content:space-between"><span>${prEstado(d)}</span><span>${d.meses?`${d.meses} ${d.meses===1?'mes':'meses'} aquí`:'Recién llegad'+(d.sexo==='hembra'?'a':'o')}</span></div>
      ${d.senal!=null?`<div class="pz-diag mas" style="margin-top:6px">${prVisto(d)}</div>`:''}
      ${d.estado==='acogido'&&d.edad<=6&&d.caso!=='trespatas'?`<div class="pz-efectos" style="margin-top:4px">${d.fis>=PR_FORMA?'Está en forma: suelt{o|a}, podría competir.'.replace('{o|a}',d.sexo==='hembra'?'a':'o'):'Le falta forma para competir. Se coge corriendo.'}</div>`:''}</div>
    <div class="pz-label" style="margin:12px 0 6px">Lo que le has visto</div>
    <div class="cn-cuaderno pr-cuaderno">${vistos.map(g=>{const pi=prPista(g.id);return `<div class="cn-cuaderno-entrada"><div>${prTxt(prGesto(g.id).text,d)}${g.n>1?` <span class="cn-cuaderno-ctx">(${g.n} veces)</span>`:''}</div>${pi?`<div class="cn-cuaderno-ctx">${pi}</div>`:''}</div>`;}).join('')||'<div class="cn-cuaderno-ctx">Aún nada.</div>'}
      <textarea class="cn-cuaderno-nota" maxlength="200" placeholder="Tu nota…" aria-label="Tu nota sobre ${esc(d.name)}" onchange="prNota(${d.id},this.value)">${esc(d.nota||'')}</textarea></div>
    ${d.estado==='acogido'?`
    ${ofs.length?`<button class="pz-btn" style="margin-top:12px" onclick="G.screen='proteHub';G.activeTab='calendar';render();window.scrollTo(0,0)">${ofs.length===1?'Hay alguien que quiere conocerle':'Hay '+ofs.length+' interesados'} →</button>`:''}
    <div class="pz-label" style="margin:16px 0 6px">Qué hacer con ${d.sexo==='hembra'?'ella':'él'} en ${PR_MESES[p.mes].toLowerCase()} · te quedan ${libres-prProg(d.programa).h} h</div>
    ${PR_PROGRAMAS.map(x=>{const sel=d.programa===x.id,cabe=x.h<=libres,c=prProgCoste(x);
      return `<button class="pz-opcion${sel?' sel':cabe?'':' pz-bloqueado'}" ${cabe&&!sel?`onclick="prPrograma(${d.id},'${x.id}')"`:''}><span style="float:right" class="pz-num">${x.h} h${c?' · €'+c:''}</span><b>${x.label}</b><div class="pz-efectos">${x.desc}</div>${cabe||sel?'':motivoHTML('No te dan las horas')}</button>`;}).join('')}
    <button class="pz-btn sec" style="margin-top:12px" onclick="prQuedarse(${d.id})">Se queda contigo</button>`:''}
    <button class="pz-btn sec" onclick="G.screen='proteHub';render()">← Volver</button>
  </div>`;
}

// ── PESTAÑA: Perros ──
function renderPrPerros(){
  const p=G.prote,casa=prCasa(),tuyo=prTuPerro(),fuera=p.perros.filter(d=>['familia','deporte'].includes(d.estado)).slice(-PR_FUERA_A_LA_VISTA).reverse();
  const fila=(d,t)=>`<div class="pz-fila navega" onclick="${prFicha(d.id)}"><span class="pz-fila-txt"><b>${esc(d.name)}</b><div class="pz-efectos">${t}</div></span></div>`;
  $main().innerHTML=`<div class="pz">${prCabecera('Perros')}
    ${tuyo?`<div class="pz-tarjeta"><div class="pr-cab"><b style="font-size:17px">${esc(tuyo.name)}</b><span class="pz-efectos">corrió contigo</span></div>
      <div class="pz-efectos" style="margin:4px 0">${tuyo.races||0} carreras · ${tuyo.kmTogether||0} km. Ahora vigila la oficina.</div>
      <button class="pr-enlace" onclick="prTuPerroFamilia()">Buscarle una familia</button></div>`:`<div class="pz-diag" style="margin-bottom:12px">${(x=>x?`${esc(x.name)} vive con una pareja mayor. Su silla de la oficina sigue donde estaba.`:'Has venido sin perro. Dura poco.')(cnDogs().find(x=>x.desdeOficina))}</div>`}
    <div class="pz-label" style="margin:6px 0">Se quedaron contigo</div>
    <div class="pz-tarjeta ut-filas">${casa.length?casa.map(d=>fila(d,`${prQuien(d)} · ${prHist(d)}`)).join(''):`<div class="pz-fila"><span class="pz-efectos">Nadie todavía. A alguno no lo va a querer nadie más.</span></div>`}</div>
    <div class="pz-label" style="margin:6px 0">Esperando</div>
    <div class="pz-tarjeta ut-filas">${prAcogidos().map(d=>fila(d,`${prEstado(d)} · ${prProg(d.programa).label.toLowerCase()}`)).join('')||'<div class="pz-fila"><span class="pz-efectos">Nadie.</span></div>'}</div>
    <div class="pz-label" style="margin:6px 0">Se fueron</div>
    <div class="pz-tarjeta ut-filas">${fuera.length?fuera.map(d=>fila(d,`${d.estado==='deporte'?(d.yaNoCorre?'Corrió':'Corre')+' con '+esc(d.con||'')+'.':esc(d.con||'')} ${PR_CAUSAS[d.causa].era}`)).join(''):'<div class="pz-fila"><span class="pz-efectos">Aún ninguno.</span></div>'}</div>
  </div>`;
}

// ── PESTAÑA: Adopciones ──
function prOfertaHTML(o){
  const d=prPerro(o.perro);if(!d)return '';
  const f=PR_FAMILIAS.find(x=>x.id===o.fam);
  return `<div class="pz-tarjeta"><div class="pr-cab"><b style="font-size:17px">${esc(d.name)}</b><span class="pz-efectos">${prQuien(d)}</span></div>
    <p class="pr-hist">${o.tipo==='deporte'?`${esc(o.quien)} corre canicross y busca perro. Lo ha visto en el campo.`:f?f.text:''}</p>
    <div class="pz-efectos" style="margin-bottom:8px">${o.tipo==='deporte'?`Colocación: <span class="pz-mas">+€${o.dinero}</span>. Te cruzarás con ${d.sexo==='hembra'?'ella':'él'} en los resultados.`:'Una adopción no da dinero.'}</div>
    <div class="pr-dosbtn"><button class="pz-btn" onclick="prAdoptar(${o.id})">Que se ${d.sexo==='hembra'?'la':'lo'} lleven</button><button class="pz-btn sec" onclick="${prFicha(d.id)}">Ver su ficha</button></div></div>`;
}
function renderPrAdopciones(){
  const p=G.prote,c=p.cont,res=p.resultados.slice(-8).reverse();
  const corren=p.perros.filter(d=>d.estado==='deporte');
  $main().innerHTML=`<div class="pz">${prCabecera('Adopciones')}
    <p class="pz-sub">Quién ha venido a mirar este mes. Nadie te dirá si encajan: eso lo sabes tú.</p>
    ${p.ofertas.length?p.ofertas.map(prOfertaHTML).join(''):`<div class="pz-tarjeta"><span class="pz-efectos">Este mes no ha venido nadie. Vienen cuando un perro ya se deja ver suelto.</span></div>`}
    <div class="pr-tres">
      <div><span class="pz-num pr-grande">${c.familia}</span><div class="pz-efectos">en familia</div></div>
      <div><span class="pz-num pr-grande">${c.deporte}</span><div class="pz-efectos">corriendo</div></div>
      <div><span class="pz-num pr-grande">${c.casa}</span><div class="pz-efectos">contigo</div></div></div>
    <div class="pz-label" style="margin:14px 0 6px">Las carreras, desde la oficina</div>
    <div class="pz-tarjeta ut-filas">${res.length?res.map(prResultado).join(''):`<div class="pz-fila"><span class="pz-efectos">${corren.length?'La temporada va de octubre a marzo.':'Cuando un perro tuyo corra con alguien, sus resultados saldrán aquí.'}</span></div>`}</div>
  </div>`;
}
function prResultado(r){return `<div class="pz-fila"><span class="pz-num" style="width:42px;font-size:18px">${r.pos?r.pos+'.º':'—'}</span><span class="pz-fila-txt"><b>${esc(r.perro)}</b> <span class="pz-efectos">con ${esc(r.con)}</span><div class="pz-efectos">${esc(r.race)} · ${r.pos?'de '+r.de:'no acabó'}</div></span>${r.pos&&r.pos<=3?'<span class="pz-chip mas" style="margin:0">Podio</span>':''}</div>`;}

// ── PESTAÑA: Instalaciones ──
function renderPrObras(){
  const p=G.prote;
  $main().innerHTML=`<div class="pz">${prCabecera('Instalaciones')}
    <p class="pz-sub">Tienes <span class="pz-num">${fmtEur(G.cnMoney||0)}</span>. Cada obra cuesta después €${PR_OBRA_MES} al mes de mantenimiento.</p>
    ${PR_OBRAS.map(o=>{const ya=p.obras.includes(o.id),falta=o.antes&&!p.obras.includes(o.antes),ok=(G.cnMoney||0)>=o.coste&&!falta;
      return `<div class="pz-tarjeta${ya||ok?'':' pz-bloqueado'}"><div class="pr-cab"><b>${o.label}</b>${ya?'<span class="pz-chip mas" style="margin:0">Hecho</span>':`<span class="pz-num">€${o.coste}</span>`}</div>
        <div class="pz-efectos">${o.desc}</div>
        ${ya?'':ok?`<button class="pz-btn sec" style="margin-top:8px" onclick="prObra('${o.id}')">Hacerlo</button>`:motivoHTML(falta?'Antes, «'+PR_OBRAS.find(x=>x.id===o.antes).label+'»':'Te faltan €'+fmtMiles(o.coste-(G.cnMoney||0)))}</div>`;}).join('')}
  </div>`;
}

// ── PESTAÑA: Finanzas ──
function renderPrFinanzas(){
  const p=G.prote,g=prGastos(),n=prNeto(),f=(t,v)=>`<div class="pz-fila"><span class="pz-fila-txt">${t}</span><span class="pz-fila-dato ${v>0?'pz-mas':v<0?'pz-menos':''}">${fmtEur(v,true)}</span></div>`;
  $main().innerHTML=`<div class="pz">${prCabecera('Finanzas')}
    <div class="pz-tarjeta ut-filas">
      ${f('Subvención',PR_SUBVENCION)}${f(`Socios <div class="pz-efectos">${fmtMiles(G.followers||0)} personas te siguieron corriendo${(G.followers||0)>PR_SOCIOS_TOPE?`. A partir de ${fmtMiles(PR_SOCIOS_TOPE)} ya no se apuntan más`:''}</div>`,prSocios())}
      ${f('Comida y cuidados',-g.comida)}${f('Programas de este mes',-g.programas)}${f('Mantenimiento',-g.obras)}
      <div class="pz-fila"><span class="pz-fila-txt"><b>Al mes</b></span><span class="pz-fila-dato ${n<0?'pz-menos':'pz-mas'}">${fmtEur(n,true)}</span></div></div>
    ${prNombreHTML()}
    ${consejoHTML('pr_nombre','Tu nombre abre puertas.','Las adopciones no dan dinero, pero hacen que la gente confíe.')}
    <div class="pz-label" style="margin:12px 0 6px">Últimos movimientos</div>
    <div class="pz-tarjeta ut-filas">${p.movs.slice(-14).reverse().map(m=>f(`${esc(m.t)} <span class="pz-efectos">· ${PR_MESES[m.m].slice(0,3).toLowerCase()}</span>`,m.n)).join('')||'<div class="pz-fila"><span class="pz-efectos">Todavía nada.</span></div>'}</div>
  </div>`;
}

// ── El parte del mes ──
function renderPrMes(){
  hideChrome();
  const p=G.prote,x=p.parte;if(!x){G.screen='proteHub';render();return;}
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja transicion" style="padding:16px 18px"><div class="pz-franja-num" style="font-size:36px">${PR_MESES[x.m]}</div><div class="pz-franja-sub">Año ${x.a} · ${fmtEur(x.neto,true)} este mes</div></div>
    ${x.perros.map(l=>{const d=prPerro(l.id);return d?`<div class="pz-tarjeta"><div class="pr-cab"><b>${esc(d.name)}</b></div>${prLinea(d)}<div class="pz-efectos" style="color:var(--ink)">${l.txt}</div></div>`:'';}).join('')}
    ${x.lineas.map(l=>`<div class="pz-diag" style="margin-bottom:8px">${l}</div>`).join('')}
    ${x.resultados.length?`<div class="pz-label" style="margin:12px 0 6px">Las carreras, desde la oficina</div><div class="pz-tarjeta ut-filas">${x.resultados.map(prResultado).join('')}</div>`:''}
    <button class="pz-btn" style="margin-top:8px" onclick="prSeguir()">${PR_MESES[p.mes]} →</button>
  </div>`;
}
function renderPrEvento(){
  hideChrome();
  const e=PR_EVENTOS.find(x=>x.id===G.prote.evento);if(!e){G.screen='proteHub';render();return;}
  const ef=o=>[o.d?`<span class="${o.d>0?'pz-mas':'pz-menos'}">${fmtEur(o.d,true)}</span>`:'',o.h?`<span class="pz-menos">${o.h<0?'−':'+'}${Math.abs(o.h)} h</span> este mes`:'',
    o.r?`<span class="${o.r>0?'pz-mas':'pz-menos'}">${o.r>0?'+':'−'}${Math.abs(o.r)}</span> de nombre`:'',o.s?`<span class="${o.s>0?'pz-mas':'pz-menos'}">${o.s>0?'a los perros les viene bien':'a los perros les sienta mal'}</span>`:'',
    o.una&&e.id!=='voluntario'?'no se repite':''].filter(Boolean).join(' · ');
  $main().innerHTML=`<div class="pz">
    <div class="pz-etiqueta acento">${icono('casa')}${PR_MESES[G.prote.mes]}</div>
    <div class="pz-titulo">${e.titulo}</div><p class="pz-sub" style="font-size:16px;color:var(--ink)">${e.text}</p>
    ${e.op.map((o,i)=>{const ok=!(o.d<0)||(G.cnMoney||0)>=-o.d,t=ef(o);
      return `<button class="pz-opcion sin-check${ok?'':' pz-bloqueado'}" ${ok?`onclick="prEventoElegir(${i})"`:''}><b>${o.l}</b>${t?`<div class="pz-efectos">${t}</div>`:''}${ok?'':motivoHTML('No te llega el dinero')}</button>`;}).join('')}
  </div>`;
}
// Un perro que se va: el momento del modo
function renderPrAdios(){
  hideChrome();
  const d=prPerro(G._prFicha);if(!d){G.screen='proteHub';render();return;}
  const dep=d.estado==='deporte',ella=d.sexo==='hembra';
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja transicion"><div class="pz-franja-num" style="font-size:44px">${esc(d.name)}</div><div class="pz-franja-sub">${dep?'Vuelve a correr':'Se va a casa'} · ${d.meses||1} ${d.meses>1?'meses':'mes'} contigo</div></div>
    <p class="pz-sub" style="font-size:16px;color:var(--ink)">${dep?`${esc(d.con)} le ajusta el arnés dos veces. ${esc(d.name)} no te mira: mira el camino.`:`${esc(d.con||'')} ${esc(d.name)} sube al coche sin que nadie se lo pida.`}</p>
    <div class="pz-tarjeta">${prLinea(d,true)}<div class="pz-efectos">Desde que llegó hasta hoy.</div></div>
    <div class="pz-tarjeta"><div class="pz-label">Se cierra su ficha</div><div style="margin-top:4px">${PR_CAUSAS[d.causa].era}${d.causa2?` Y también: ${PR_CAUSAS[d.causa2].label}.`:''}</div><div class="pz-efectos" style="margin-top:4px">Lo que hacía queda en el cuaderno, para ${ella?'la siguiente':'el siguiente'}.</div></div>
    <button class="pz-btn" onclick="G.screen='proteHub';G.activeTab='game';render();window.scrollTo(0,0)">Su plaza ya está libre →</button>
  </div>`;
}
function renderPrCrisis(){
  hideChrome();
  const p=G.prote,op=(k,l,t,ok,mot)=>`<button class="pz-opcion sin-check${ok?'':' pz-bloqueado'}" ${ok?`onclick="prCrisis('${k}')"`:''}><b>${l}</b><div class="pz-efectos">${t}</div>${ok?'':motivoHTML(mot)}</button>`;
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja negativo"><div class="pz-franja-num">${fmtEur(G.cnMoney||0)}</div><div class="pz-franja-sub">${p.rojo>=2?'Segundo mes en rojo. El que viene sería el último.':'Un mes en rojo. Quedan dos.'}</div></div>
    <p class="pz-sub">Esto no es una empresa. Pero el pienso se paga igual.</p>
    ${op('campania','Campaña de donaciones',`Una mesa en la plaza: <span class="pz-mas">+€${prCampaniaDa()}</span> y 12 horas menos este mes.`,!p.campania,'Ya hubo una hace poco: una al año')}
    ${op('federacion','Pedir ayuda a la federación',`<span class="pz-mas">+€500</span>. Se acuerdan de ti. Solo se puede pedir una vez.`,!p.federacion,'Ya ayudaron una vez')}
    ${op('pausa','No admitir a nadie tres meses','Los que están, están. Los demás, a otra parte. <span class="pz-menos">−3</span> de nombre.',!p.pausa,'Ya está cerrada la puerta')}
    <button class="pz-btn sec" onclick="G.screen='proteHub';G.activeTab='game';render()">Seguir así</button>
  </div>`;
}
function renderPrFin(){
  hideChrome();
  const p=G.prote,f=p.fin||{tipo:'llaves',recolocados:[]},c=p.cont,rec=p.perros.filter(d=>(f.recolocados||[]).includes(d.id)),tuyo=prTuPerro();
  const total=c.familia+c.deporte+c.casa+rec.length;
  // RC-76: hablaba de la chica de dieciséis años aunque le hubieras dicho que no
  const texto=f.tipo==='llaves'?((p.hechos||[]).includes('voluntario')?'La que vino con dieciséis años sin haber tenido perro abre ahora todas las mañanas. Le has enseñado a mirar las orejas.'
    :'Se las queda la veterinaria, la que venía los jueves. Te ha pedido el cuaderno. Se lo dejas abierto por la primera página.')
    :rec.length?'No daban las cuentas. Pero nadie se ha quedado fuera: han venido de cuatro protectoras y cada uno tiene sitio.':'No daban las cuentas. Dentro no quedaba nadie: el último se fue antes que tú.';
  $main().innerHTML=`<div class="pz">
    <div class="pz-franja cierre"><div class="pz-franja-num" style="font-size:38px">${f.tipo==='llaves'?'Las llaves':'La puerta'}</div><div class="pz-franja-sub">${p.anio} ${p.anio===1?'año':'años'} · ${total} perros</div></div>
    <p class="pz-sub" style="font-size:16px;color:var(--ink)">${texto}</p>
    ${rec.length?`<div class="pz-label" style="margin:10px 0 6px">${f.tipo==='llaves'?'Se quedan, con otra gente':'Dónde están ahora'}</div><div class="pz-tarjeta ut-filas">${rec.map((d,i)=>`<div class="pz-fila"><span class="pz-fila-txt"><b>${esc(d.name)}</b><div class="pz-efectos">${f.tipo==='llaves'?prEstado(d):['En la de la costa, en el chenil del sol.','Con una casa de acogida del pueblo.','En la de la capital. Tienen veterinaria.','Con una voluntaria, «solo unos días».'][i%4]}</div></span></div>`).join('')}</div>`:''}
    <div class="pr-tres"><div><span class="pz-num pr-grande">${c.familia}</span><div class="pz-efectos">en familia</div></div><div><span class="pz-num pr-grande">${c.deporte}</span><div class="pz-efectos">corriendo</div></div><div><span class="pz-num pr-grande">${c.casa}</span><div class="pz-efectos">contigo</div></div></div>
    ${c.podios?`<div class="pz-diag mas" style="margin-top:12px">Perros que llegaron rotos han subido ${c.podios} ${c.podios===1?'vez':'veces'} al podio.</div>`:''}
    <div class="pz-tarjeta" style="margin-top:12px">${tuyo?`${esc(tuyo.name)} baja contigo la cuesta. Va suelt${tuyo.sex==='hembra'?'a':'o'}. Va a tu lado.`:prCasa().length?`${esc(prCasa()[0].name)} baja contigo la cuesta. Va a tu lado.`:'Bajas la cuesta. Detrás se oye ladrar.'}</div>
    <button class="pz-btn" onclick="backToMainMenu()">Volver al menú</button>
  </div>`;
}
function renderPrTab(){({game:renderPrHub,runner:renderPrPerros,calendar:renderPrAdopciones,fame:renderPrObras,finances:renderPrFinanzas}[G.activeTab]||renderPrHub)();}

// Rutas (las junta screenRoutes() en render-core.js). Si la partida no tiene protectora, al epílogo.
const prRuta=f=>()=>{if(!G.prote){G.screen='canicrossEpilogo';render();return;}if(G.prote.fin&&G.screen!=='proteFin'){G.screen='proteFin';render();return;}
  // un evento a medias (tras recargar) se resuelve antes de seguir con el mes
  if(G.screen==='proteHub'&&G.prote.evento){G.screen=G.prote.parte?'proteMes':'proteEvento';render();return;}
  f();};
MODE_ROUTES.protectora={
  proteHub:prRuta(renderPrTab), proteFicha:prRuta(renderPrFicha), proteMes:prRuta(renderPrMes), proteEvento:prRuta(renderPrEvento),
  proteAdios:prRuta(renderPrAdios), proteCrisis:prRuta(renderPrCrisis), proteFin:prRuta(renderPrFin),
};
