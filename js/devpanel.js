// ══════════════════════════════════════════════════════════════════
//  PANEL DE DESARROLLO, LO QUE SE VE (v135) — solo con ?dev=1
//  Cabecera (dónde estás, la copia, deshacer), la casilla de órdenes, siete pestañas y «Qué ha cambiado» abajo.
//  Toda acción pasa por dpHaz(): empieza la copia, foto para deshacer, la acción, qué ha cambiado y repintar. Si falla,
//  la partida vuelve a como estaba y se dice por qué.
//  En «Avanzado» sigue el panel de antes (devmode.js), con su propio cuerpo (#dev-body).
// ══════════════════════════════════════════════════════════════════
const DP={tab:'ahora',hist:[],hi:0,dice:null,sug:[],si:0,comp:null,
  ev:{q:'',modo:'',donde:'',nuevos:false},lg:{q:'',ver:'faltan',modo:''},esc:{modo:'',q:''},ed:{q:''},ses:null,crudo:false,ve:true};
const DP_TABS=[['ahora','Ahora'],['eventos','Eventos'],['editar','Editar'],['llevame','Llévame a'],['logros','Logros'],['pruebas','Pruebas'],['avanzado','Avanzado']];
const DP_CSS=`
#dev-drawer{font:14px/1.45 'Segoe UI',system-ui,-apple-system,sans-serif;color:#1c1c1a}
#dev-drawer button,#dev-drawer input,#dev-drawer select,#dev-drawer textarea{font-family:inherit}
#dev-drawer button:focus-visible,#dev-drawer input:focus-visible,#dev-drawer select:focus-visible{outline:3px solid #d9a916;outline-offset:1px}
.dp-top{background:#22312b;color:#fff;padding:10px 16px 0;flex-shrink:0}
.dp-ctx{display:flex;align-items:center;gap:6px}
.dp-ctx .d{flex:1;min-width:0;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-hb{background:rgba(255,255,255,.14);color:#fff;border:none;border-radius:7px;padding:6px 11px;min-height:34px;font-size:13px;font-weight:600;cursor:pointer}
.dp-hb:hover{background:rgba(255,255,255,.26)}.dp-hb:disabled{opacity:.4;cursor:default}
.dp-copia{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:12.5px;color:#bfe3cd}
.dp-copia .t{flex:1;min-width:130px}.dp-copia input{width:150px;min-height:30px;border:none;border-radius:6px;padding:0 8px;font-size:13px}
.dp-copia .dp-hb{min-height:30px;padding:3px 10px;font-size:12.5px}
.dp-cmd{position:relative;margin-top:9px}
.dp-cmd input{width:100%;min-height:42px;border:none;border-radius:9px;padding:0 12px;font-size:15px;color:#1c1c1a;background:#fff}
.dp-cmd input::placeholder{color:#74746e}
.dp-sug{position:absolute;left:0;right:0;top:46px;z-index:20;background:#fff;color:#1c1c1a;border:1px solid #cfcdc5;border-radius:9px;box-shadow:0 10px 28px rgba(0,0,0,.25);overflow:hidden}
.dp-sug button{display:block;width:100%;text-align:left;border:none;border-bottom:1px solid #efede7;background:#fff;min-height:36px;padding:6px 12px;font-size:14px;cursor:pointer}
.dp-sug button.on,.dp-sug button:hover{background:#e6f0e9}
.dp-dice{min-height:21px;margin-top:6px;font-size:13.5px;font-weight:600;color:#d6f0df}.dp-dice.mal{color:#ffc9bf}
.dp-tabs{display:flex;gap:1px;margin:5px -8px 0;overflow-x:auto;scrollbar-width:none}
.dp-tabs button{white-space:nowrap;padding:8px 9px;border:none;background:none;font-size:13.5px;font-weight:600;color:#c4d2ca;border-radius:8px 8px 0 0;cursor:pointer}
.dp-tabs button.on{background:#fff;color:#1c1c1a}.dp-tabs button:not(.on):hover{color:#fff}
#dp-body{flex:1;overflow:auto;padding:13px 16px 18px}
#dp-viejo{flex:1;display:none;flex-direction:column;min-height:0}
#dp-viejo.si{display:flex}#dp-viejo.si~#dp-pie{display:none}
.dp-sec{margin:0 0 16px}.dp-sec h3{margin:0 0 7px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#63635d;font-weight:700}
.dp-row{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:7px}
.dp-b{border:1px solid #cfcdc5;border-radius:8px;padding:5px 11px;min-height:36px;font-size:13.5px;background:#fff;color:#1c1c1a;font-weight:600;cursor:pointer;text-align:left}
.dp-b:hover{border-color:#2c6e49;background:#f4f9f5}.dp-b.p{background:#2c6e49;border-color:#2c6e49;color:#fff}.dp-b.p:hover{background:#235a3b}
.dp-b.r{color:#a83224;border-color:#e3bdb6}.dp-b.on{background:#22312b;border-color:#22312b;color:#fff}.dp-b.q{border-color:transparent;background:none;color:#63635d;font-weight:500;padding:5px 6px}
.dp-n{min-height:34px;width:78px;text-align:center;border:1px solid #cfcdc5;border-bottom:2px solid #2c6e49;border-radius:7px;padding:0 6px;font-size:14px;font-weight:700;background:#f7faf7;color:#1c1c1a}
select.dp-n{width:auto;max-width:150px}.dp-n.txt{width:130px}.dp-n:hover{background:#e6f0e9}.dp-n.toca{background:#fff2c4;border-color:#d9a916}
.dp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:5px 20px}
.dp-f{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13.5px}
.dp-in{min-height:36px;border:1px solid #cfcdc5;border-radius:8px;padding:0 10px;font-size:14px;background:#fff;color:#1c1c1a;flex:1;min-width:120px}
.dp-chip{border:none;font-size:13px;border-radius:20px;min-height:32px;padding:3px 12px;background:#eceae3;color:#1c1c1a;font-weight:600;cursor:pointer}
.dp-chip:hover{background:#dedbd1}.dp-chip.on{background:#22312b;color:#fff}
.dp-it{border:1px solid #e3e1da;border-radius:9px;padding:7px 12px;margin-bottom:6px;display:flex;gap:8px;align-items:center}
.dp-it .x{flex:1;min-width:0}.dp-it small{display:block;color:#63635d;font-size:12.5px;line-height:1.35}.dp-it.sel{border:2px solid #2c6e49}
.dp-bar{height:6px;background:#eceae3;border-radius:4px;margin-top:5px;overflow:hidden}.dp-bar i{display:block;height:100%;background:#2c6e49}
.dp-nota{font-size:13px;color:#63635d;margin:4px 0 8px}
.dp-caja{background:#f1f6f2;border:1px solid #cfe0d4;border-radius:10px;padding:10px 12px;margin-bottom:14px}
.dp-caja b.t{display:block;margin-bottom:5px}
.dp-l{display:flex;justify-content:space-between;gap:14px;padding:2px 0;font-size:13.5px}.dp-l span:last-child{text-align:right}
.dp-mas{color:#23603e;font-weight:700}.dp-menos{color:#a83224;font-weight:700}
#dp-pie{flex-shrink:0;max-height:31%;overflow:auto;border-top:2px solid #cfe0d4;background:#f1f6f2;padding:9px 16px 11px}
#dp-pie .cab{display:flex;align-items:center;gap:6px;font-weight:700}#dp-pie .cab span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#dp-pie .cab button{border:none;background:#dde9e0;border-radius:6px;min-width:32px;min-height:30px;cursor:pointer;font-size:13px;color:#1c1c1a}#dp-pie .cab button:disabled{opacity:.35;cursor:default}
.dp-logro{background:#fff2c4;border:1px solid #e6c766;border-radius:8px;padding:6px 10px;margin:6px 0 2px;font-size:13.5px}
.dp-crudo{font:12px/1.5 Consolas,ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;color:#4a4a45;margin-top:6px}
.dp-ck{display:flex;gap:9px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #efede7;font-size:13.5px}.dp-ck input{width:20px;height:20px;margin:2px 0 0;flex-shrink:0}.dp-ck label{flex:1;cursor:pointer}.dp-ck.hecha label{color:#74746e;text-decoration:line-through}
.dp-ta{width:100%;min-height:74px;border:1px solid #cfcdc5;border-radius:8px;padding:8px 10px;font-size:14px;margin-top:8px}
@media (min-width:1000px){body.dev-open.dev-lado{padding-right:calc(var(--dev-ancho,500px) + 1rem)}
 body.dev-open.dev-lado #tab-nav,body.dev-open.dev-lado #toast-notif,body.dev-open.dev-lado #mode-switch-tab{left:calc((100vw - var(--dev-ancho,500px))/2)}
 body.dev-open.dev-lado :is(#dialogo-overlay,#tip-overlay,#tut-overlay,#opinion-fondo,#opinion,#fatal-err,#novedades-overlay){right:var(--dev-ancho,500px)}}
`;

// ── Botones y campos: cada zona registra sus funciones y el onclick las llama por número
const DP_F={};let dpZona='body';
window.dpF=(z,i,el,ev)=>{const f=(DP_F[z]||[])[i];if(f)f(el,ev);};
const dpFn=f=>{(DP_F[dpZona]=DP_F[dpZona]||[]).push(f);return `dpF('${dpZona}',${DP_F[dpZona].length-1},this,event)`;};
const dpB=(txt,f,cls='',tit='')=>`<button type="button" class="dp-b ${cls}"${tit?` title="${esc(tit)}"`:''} onclick="${dpFn(f)}">${txt}</button>`;
const dpA=(txt,label,f,cls,tit)=>dpB(txt,()=>dpHaz(label||devPlain(txt),f),cls,tit);
const dpChip=(txt,on,f)=>`<button type="button" class="dp-chip${on?' on':''}" aria-pressed="${!!on}" onclick="${dpFn(f)}">${txt}</button>`;
const dpSec=(t,h)=>`<div class="dp-sec">${t?`<h3>${t}</h3>`:''}${h}</div>`;
const dpBusca=(id,v,ph,f)=>{const h=dpFn(el=>{f(el.value);dpPintaCuerpo(id);});return `<input class="dp-in" id="${id}" value="${esc(v)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" oninput="${h}">`;};
function dpCampo(f){
  const v=devLee(f),toca=DP.toca===f.k?' toca':'',cambia=dpFn(el=>{const x=el.value;dpHaz(`${f.txt}: ${f.tipo==='sel'?el.selectedOptions[0].text:x}`,()=>{DP.toca=f.k;return devEdita(f,x);});});
  let c;
  if(f.tipo==='sel'||f.tipo==='bool'){const o=f.tipo==='bool'?[['true','Sí'],['false','No']]:f.opts();c=`<select class="dp-n${toca}" aria-label="${esc(f.txt)}" onchange="${cambia}">${o.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;}
  else c=`<input class="dp-n${toca}${f.tipo==='txt'?' txt':''}" aria-label="${esc(f.txt)}" value="${esc(f.tipo==='txt'?v??'':devNumTxt(v??0))}" onfocus="this.select()" onkeydown="if(event.key==='Enter')this.blur()" onchange="${cambia}">`;
  return `<div class="dp-f"${f.nota?` title="${esc(f.nota)}"`:''}><span>${esc(f.txt)}</span>${c}</div>`;
}

// ══ LA ACCIÓN ══════════════════════════════════════════════════════
function dpHaz(label,fn){
  devCopiaEmpieza();
  const foto=devFoto(),antes=devFlat(G),n=DEVC.dicho.length,logros=new Set(G.unlockedAchievements||[]);
  DEV.busy++;DEVC.nueva=false;
  try{
    fn();DEV.busy--;
    DEV.undo.push({label,foto});if(DEV.undo.length>15)DEV.undo.shift();
    devTrailNote(label);devLog('dev',label);render();
    dpApunta(label,antes,n,logros);DP.dice={txt:'Hecho. '+label,mal:false};
    dpUltima();
  }catch(e){
    DEV.busy--;devPonFoto(foto);render();
    DP.dice={txt:e.message,mal:true};devLog(/^(Type|Reference|Range)Error$/.test(e.name)?'error':'warn',label+': '+e.message,[e]);
  }
  DP.comp=null;dpPinta(true);
  return !DP.dice.mal;
}
function dpApunta(label,antes,nDicho,logros){
  const crudo=devDiffList(antes,devFlat(G)),x=devLlano(crudo),nuevos=(G.unlockedAchievements||[]).filter(i=>!logros.has(i)).map(i=>gen(ACHIEVEMENTS.find(a=>a.id===i)?.label||i));
  // En otra partida, comparar con la de antes no dice nada
  if(DEVC.nueva){DEVC.nueva=false;x.lista=[];x.internos=0;x.nueva=true;}
  const dicho=x.nueva?[]:[...new Set(DEVC.dicho.slice(nDicho))].filter(t=>!/^Logro: |logros nuevos$/.test(t)).slice(-6);
  DP.hist.unshift({label,donde:devPantallaTxt(G.screen),...x,logros:x.nueva&&nuevos.length>3?[]:nuevos,dicho,crudo});if(DP.hist.length>40)DP.hist.pop();DP.hi=0;
}
let dpT=null;function dpUltima(){clearTimeout(dpT);dpT=setTimeout(()=>{try{devCopiaUltima();}catch(e){devLog('warn','No se ha guardado la última copia: '+e.message);}},800);}
window.dpDeshaz=()=>{
  const u=DEV.undo.pop();if(!u)return;
  devPonFoto(u.foto);render();DP.dice={txt:'Deshecho: '+u.label,mal:false};DP.comp=null;dpPinta(true);dpUltima();
};
// Lo que pulsas en el juego con el panel abierto también se cuenta: así se ve qué hace cada opción
function dpEscucha(ev){
  if(!devIsOpen()||!ev.isTrusted||DEVC.calla)return;
  const b=ev.target.closest&&ev.target.closest('button,[onclick],label');if(!b||b.closest('#dev-drawer,#dev-btn'))return;
  const antes=devFlat(G),n=DEVC.dicho.length,logros=new Set(G.unlockedAchievements||[]),t=devPlain((b.querySelector('b')||b).textContent).slice(0,60),e=G.raceEvent;
  setTimeout(()=>{
    dpApunta('Has pulsado «'+t+'»',antes,n,logros);const h=DP.hist[0];
    if(G.raceEvent&&G.raceEvent!==e&&typeof G.raceEvent==='string')h.dicho.unshift(devPlain(G.raceEvent));
    if(!h.lista.length&&!h.logros.length&&!h.dicho.length){DP.hist.shift();return;}
    if(DEVC.on)dpUltima();dpPintaPie();
  },0);
}

// ══ LA CASILLA ═════════════════════════════════════════════════════
window.dpCmd=v=>{DP.sug=v.trim()?devEntiende(v).slice(0,8):[];DP.si=0;dpPintaSug();};
window.dpCmdKey=(ev,el)=>{
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();if(DP.sug.length)DP.si=(DP.si+(ev.key==='ArrowDown'?1:-1)+DP.sug.length)%DP.sug.length;dpPintaSug();}
  else if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();el.value='';dpCmd('');}
  else if(ev.key==='Enter'){ev.preventDefault();
    if(!el.value.trim())return;
    if(/^(deshaz|deshacer|atras|vuelve)$/.test(devNorm(el.value))){el.value='';dpCmd('');dpDeshaz();return;}
    const g=el.value.match(/^\s*guarda(?:r)?(?: (?:la )?copia)?(?: como)?\s+(.+)$/i);if(g){el.value='';dpCmd('');dpGuarda(g[1]);return;}
    if(!DP.sug.length)dpCmd(el.value);
    if(DP.sug[DP.si])dpElige(DP.si);
    else{DP.dice={txt:partidaViva()?'No te he entendido. Prueba con «subida 90», «tormenta», «lesión» o «pasa 3 años»':'Sin partida abierta. Prueba con «canicross año 5» o «club»',mal:true};dpPintaCab();}}
};
window.dpElige=i=>{const s=DP.sug[i],el=$d('dp-q');if(!s)return;el.value='';DP.sug=[];dpPintaSug();dpHaz(s.txt,s.hace);el.focus();};
function dpPintaSug(){const b=$d('dp-sug');if(!b)return;b.hidden=!DP.sug.length;b.innerHTML=DP.sug.map((s,i)=>`<button type="button" class="${i===DP.si?'on':''}" onclick="dpElige(${i})">${esc(s.txt)}</button>`).join('');}
function dpGuarda(nombre){try{const n=devCopiaGuarda(nombre);DP.dice={txt:'Hecho. Copia guardada: '+n,mal:false};}catch(e){DP.dice={txt:e.message,mal:true};}dpPinta(true);}

// ══ PESTAÑAS ═══════════════════════════════════════════════════════
const dpSinPartida=()=>!partidaViva()&&!G.by&&!G.ut;
function dpEmpieza(){
  DP.nm=DP.nm||{m:'clasico',a:1};const suelta=['ultra','backyard'].includes(DP.nm.m);
  return dpSec('Montar una partida',`<div class="dp-row">${Object.entries(DEV_MODO_TXT).map(([k,t])=>dpChip(t,DP.nm.m===k,()=>{DP.nm.m=k;dpPintaCuerpo();})).join('')}</div>
    <div class="dp-row">${suelta?'<span>Una carrera suelta</span>':`<span>en el año</span><input class="dp-n" id="dp-anio" aria-label="Año" value="${DP.nm.a}" onfocus="this.select()" oninput="${dpFn(el=>{DP.nm.a=Math.max(1,Math.min(40,parseInt(el.value,10)||1));})}">`}
    ${dpB('Montarla',()=>dpHaz(`${DEV_MODO_TXT[DP.nm.m]}${suelta?'':', año '+DP.nm.a}`,()=>{devNuevaDe(DP.nm.m,suelta?1:DP.nm.a);}),'p')}</div>
    <div class="dp-nota">Los años se juegan de verdad, con sus carreras y sus cuentas: no hace falta que empieces tú una partida.</div>`);
}
function devNuevaDe(m,a){for(const k in G)delete G[k];Object.assign(G,freshState());G._saveSlot=0;devAModo(m,a);}
function dpCopias(){
  const l=devCopias(),u=devLSGet('dev_ultima',null);
  const fila=(c,id)=>`<div class="dp-it"><div class="x"><b>${esc(id==='ultima'?'Lo último que hiciste':c.nombre)}</b><small>${esc(c.donde||'')} · ${new Date(c.ts).toLocaleString('es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></div>
    ${dpB('Abrir',()=>dpHaz('Abrir la copia «'+(id==='ultima'?'lo último':c.nombre)+'»',()=>devCopiaAbre(id)),'p')}${id==='ultima'?'':dpB('Cambiar nombre',()=>{DP.ren=DP.ren===id?null:id;dpPintaCuerpo();})+dpB('Borrar',()=>{if(DP.bor!==id){DP.bor=id;DP.dice={txt:'Pulsa «Borrar» otra vez para borrar «'+c.nombre+'»',mal:false};dpPintaCab();return;}devCopiaBorra(id);DP.bor=null;DP.dice={txt:'Borrada: '+c.nombre,mal:false};dpPinta(true);},'r')}</div>
    ${DP.ren===id?`<div class="dp-row"><input class="dp-in" id="dp-ren" aria-label="Nombre nuevo" value="${esc(c.nombre)}">${dpB('Guardar nombre',()=>{devCopiaRenombra(id,$d('dp-ren').value);DP.ren=null;dpPinta(true);},'p')}</div>`:''}`;
  if(!l.length&&!(u&&!DEVC.on))return dpSec('Tus copias','<div class="dp-nota">Aún no has guardado ninguna. Se guardan arriba, con el nombre que quieras.</div>');
  return dpSec('Tus copias',(u&&!DEVC.on?fila(u,'ultima'):'')+l.map(c=>fila(c,c.id)).join('')
    +(DEVC.on&&partidaViva()?`<div class="dp-row">${dpB('Pasar esta copia a una ranura del juego',()=>{try{const n=devCopiaARanura();DP.dice={txt:`Hecho. Está en la ranura ${n} de tus partidas`,mal:false};}catch(e){DP.dice={txt:e.message,mal:true};}dpPinta(true);})}</div>`:''));
}
function dpAhora(){
  if(dpSinPartida())return dpEmpieza()+dpCopias();
  const m=devModo(),p=devPuesto(),carreras=!['club','protectora'].includes(m);let h='';
  const ev=devEventoQueSale();
  if(ev)h+=`<div class="dp-caja"><b class="t">Hay un evento en pantalla</b><div class="dp-row" style="margin:0">${dpB('Probar todas las opciones y comparar',()=>dpCompara(),'p')}</div></div>`+dpComparaHTML();
  if(carreras){
    h+=dpSec('La carrera',(p?`<div class="dp-row"><span>Vas</span><input class="dp-n" style="width:58px" aria-label="Tu puesto" value="${p.pos}.º" onfocus="this.select()" onkeydown="if(event.key==='Enter')this.blur()" onchange="${dpFn(el=>{const v=parseInt(el.value,10);dpHaz('Ponerte '+v+'.º',()=>devPonPuesto(v||p.pos));})}"><span>de ${p.total}</span>
        ${dpA('Ponerme 1.º','Ponerte 1.º',()=>devPonPuesto(1))}${dpA('Ponerme último','Ponerte último',()=>devPonPuesto(999))}</div>`
      :`<div class="dp-row">${dpA('Jugar hasta la próxima carrera','Hasta la próxima carrera',()=>devACarrera(),'p')}</div>`)
      +`<div class="dp-row">${dpA('Ganar','Ganar la carrera',()=>{devACarrera();devAcabaEn(1);},p?'p':'')}${dpA('Perder','Perder la carrera',()=>{devACarrera();devAcabaEn(999);})}
        ${m==='backyard'?'':`${dpB('Acabar en el puesto',()=>dpHaz('Acabar '+(DP.acaba||5)+'.º',()=>{devACarrera();devAcabaEn(DP.acaba||5);}))}<input class="dp-n" style="width:50px" id="dp-acaba" aria-label="Puesto en el que acabar" value="${DP.acaba||5}" onfocus="this.select()" oninput="${dpFn(el=>{DP.acaba=parseInt(el.value,10)||5;})}">`}
        ${dpA('No terminar','No terminar la carrera',()=>devNoTermina(),'r')}</div>`
      +(p?`<div class="dp-row">${dpA('Correr un tramo','Correr un tramo',()=>devCallado(devPaso))}${dpClimaHTML(m)}</div>`:'')
      +(p?'':'<div class="dp-nota">Si no estás en carrera, estos botones juegan hasta la próxima y la acaban así.</div>'));
  }
  const cuerpo=devCampos().filter(f=>dpRapidos(m).includes(f.txt)).filter((f,i,a)=>a.findIndex(x=>x.txt===f.txt)===i);
  h+=dpSec({club:'El club',protectora:'La casa',canicross:'El perro y tú',coach:'Tu atleta y tú'}[m]||'Tu corredor',`<div class="dp-g">${cuerpo.map(dpCampo).join('')}</div><div class="dp-row" style="margin-top:6px">${dpB('Todo lo demás →',()=>dpTab('editar'),'q')}</div>`);
  const les=devLesiones();
  if(les.length){const hay=dpLesion();h+=dpSec('Lesión',`<div class="dp-nota">${hay?'Ahora: '+esc(hay):'Ahora, ninguna'}</div><div class="dp-row">${les.map(l=>dpA(esc(l.txt),'Lesión: '+l.txt,()=>devLesiona(l.id))).join('')}${hay?dpA('Curar','Quitar la lesión',()=>devLesiona(null),'p'):''}</div>`);}
  if(!['ultra','backyard'].includes(m)){
    DP.pasa=DP.pasa||{n:1,fin:'normal'};
    h+=dpSec('Adelantar',(DEV_BALANCE[m]?`<div class="dp-row">${dpA('Hasta el balance del año','Hasta el balance',()=>devAlBalance(DP.pasa.fin))}</div>`:'')
      +`<div class="dp-row"><span>Pasar</span><input class="dp-n" style="width:58px" aria-label="Temporadas que pasar" value="${DP.pasa.n}" onfocus="this.select()" oninput="${dpFn(el=>{DP.pasa.n=Math.max(1,Math.min(30,parseInt(el.value,10)||1));})}"><span>${m==='protectora'?'años':'temporadas'}</span>
        ${m==='club'||m==='protectora'?'':`<select class="dp-n" style="width:auto" aria-label="Cómo van las carreras" onchange="${dpFn(el=>{DP.pasa.fin=el.value;})}">${[['normal','corriendo normal'],['ganar','ganando todo'],['podio','siempre en el podio'],['perder','quedando último']].map(([k,t])=>`<option value="${k}"${DP.pasa.fin===k?' selected':''}>${t}</option>`).join('')}</select>`}
        ${dpB('Pasar',()=>dpHaz(`Pasar ${DP.pasa.n} ${DP.pasa.n===1?'temporada':'temporadas'}`,()=>devPasaTemporadas(DP.pasa.n,DP.pasa.fin)),'p')}</div>`);
  }
  return h+dpCopias()+`<div class="dp-row">${dpB(DP.otra?'Cerrar':'Montar otra partida…',()=>{DP.otra=!DP.otra;dpPintaCuerpo();},'q')}</div>`+(DP.otra?dpEmpieza():'');
}
const dpRapidos=m=>({coach:['Confianza','Carga','Edad','Reputación','Dinero ganado','Resistencia'],club:['Presupuesto','Socios','Reputación','Cohesión'],canicross:['Vínculo','Salud','Humor','Cansancio','Dinero','Seguidores'],protectora:['Dinero','Buen nombre','Seguidores','Horas de más'],
  ultratrail:ultraCarrera()&&!ultraCarrera().fin?['Energía','Hidratación','Piernas','Lucidez','Ampollas']:['Dinero','Carga','Veteranía','Base','Encaje','Semana'],ultra:['Energía','Hidratación','Piernas','Lucidez','Ampollas'],backyard:['Piernas','Energía','Lucidez','Ánimo','Ampollas','Vueltas']}[m]||['Energía','Hidratación','Piernas','Mental','Carga','Dinero']);
function dpClimaHTML(m){
  const l=m==='ultra'||m==='ultratrail'?DEV_CLIMAS.ultra():m==='clasico'||m==='expres'?DEV_CLIMAS.clasico():null;if(!l)return '';
  const ya=m==='ultra'||m==='ultratrail'?ultraCarrera()?.tiempo:G.weather==='extremo'?G.clima:G.weather;
  return `<select class="dp-n" style="width:auto" aria-label="El tiempo" onchange="${dpFn(el=>dpHaz('Tiempo: '+el.selectedOptions[0].text,()=>devClima(el.value)))}">${l.map(([k,t])=>`<option value="${k}"${k===ya?' selected':''}>Tiempo: ${esc(t.toLowerCase())}</option>`).join('')}</select>`;
}
function dpLesion(){
  const m=devModo();
  if(m==='coach')return G.coachInjury?`${G.coachInjury.label||G.coachInjury.name}, ${G.coachInjury.racesLeft} de baja`:'';
  if(m==='canicross'){const d=cnActiveDog();return d?.injury?`${(CN_LESIONES[d.injury]||{}).label||d.injury}, ${cnMesesTxt(d.injuryRaces||0)}`:d?.condition?(cnConditionDef(d)?.name||''):'';}
  if(m==='ultratrail')return G.ut.recuperaHasta>G.ut.semana?`parado hasta la semana ${G.ut.recuperaHasta}`:'';
  if(m==='clasico'||m==='expres')return G.injuryType?`${INJURY_TYPES[G.injuryType]?.label||G.injuryType}, ${G.injuryRacesLeft} carreras de baja`:'';
  return '';
}

// ── Eventos
function dpCompara(){try{DP.comp=devCompara();DP.dice={txt:'Hecho. Probadas las '+DP.comp.length+' opciones: el evento sigue ahí para que elijas',mal:false};}catch(e){DP.comp=null;DP.dice={txt:e.message,mal:true};}render();dpPinta(true);}
const dpLinea=x=>`<div class="dp-l"><span>${esc(x.txt)}</span><span class="${x.bien===true?'dp-mas':x.bien===false?'dp-menos':''}">${esc(x.valor)}</span></div>`;
const dpDicho=l=>l.map(t=>`<div class="dp-nota" style="margin:3px 0">«${esc(t)}»</div>`).join('');
function dpComparaHTML(){
  if(!DP.comp)return '';
  return DP.comp.map((r,i)=>`<div class="dp-caja"><b class="t">${esc(r.txt)}</b>${r.error?`<div class="dp-menos">Falla: ${esc(r.error)}</div>`:r.lista.map(dpLinea).join('')+dpDicho(r.dicho)+(r.lista.length||r.dicho.length?'':'<div class="dp-nota">No cambia nada que se vea.</div>')}
    <div class="dp-row" style="margin:6px 0 0">${dpA('Elegir esta','Elegir «'+r.txt.slice(0,50)+'»',()=>{const e=devEventoQueSale();if(!e)throw new Error('El evento ya no está');DEV_SACA[e.gid].contesta(i);})}</div></div>`).join('');
}
function dpEventos(){
  const s=DP.ev,modo=s.modo||(dpSinPartida()?'clasico':devModo()),todos=devEventos(),hay=[...new Set(todos.map(e=>e.modo))];
  const visto=e=>!!devCovOf(e.gid,e.id),del=todos.filter(e=>e.modo===modo),q=devNorm(s.q),dondes=[...new Set(del.map(e=>e.donde))];
  const l=(q?todos.filter(e=>devNorm(e.titulo).includes(q)):del.filter(e=>!s.donde||e.donde===s.donde)).filter(e=>!s.nuevos||!visto(e));
  const sale=devEventoQueSale();
  return (sale?`<div class="dp-caja"><b class="t">En pantalla ahora</b><div class="dp-row" style="margin:0">${dpB('Probar todas las opciones y comparar',()=>dpCompara(),'p')}</div></div>${dpComparaHTML()}`:'')
    +`<div class="dp-row">${dpBusca('dp-evq',s.q,'Buscar un evento en todos los modos',v=>{s.q=v;})}</div>`
    +(q?'':`<div class="dp-row">${hay.map(m=>dpChip(DEV_MODO_TXT[m],m===modo,()=>{s.modo=m;s.donde='';dpPintaCuerpo();})).join('')}</div>
      ${dondes.length>1?`<div class="dp-row">${dpChip('Todos',!s.donde,()=>{s.donde='';dpPintaCuerpo();})}${dondes.map(d=>dpChip(d,s.donde===d,()=>{s.donde=d;dpPintaCuerpo();})).join('')}</div>`:''}`)
    +`<div class="dp-row">${dpChip('Solo los que no he visto',s.nuevos,()=>{s.nuevos=!s.nuevos;dpPintaCuerpo();})}<span class="dp-nota" style="margin:0">${del.filter(visto).length} de ${del.length} vistos en ${DEV_MODO_TXT[modo]}</span></div>`
    +(hay.includes(modo)||q?'':'<div class="dp-nota">Este modo no tiene eventos con opciones.</div>')
    +l.map(e=>{const g=DEV_EVENT_GROUPS.find(x=>x.id===e.gid),espera=g&&g.armKey&&e.modo===devModo();
      return `<div class="dp-it${DP.evSel===e.gid+e.id?' sel':''}"><div class="x"><b>${esc(e.titulo)}</b><small>${q?DEV_MODO_TXT[e.modo]+' · ':''}${esc(e.donde)}${visto(e)?'':' · sin ver'}</small></div>
        ${espera?dpB('Cuando toque',()=>{dpHaz('Saldrá en cuanto toque: '+e.titulo,()=>devArm(g.armKey,e.id));},'','Saldrá él solo en el próximo momento en que pueda'):''}
        ${dpB('Sacarlo ahora',()=>{DP.evSel=e.gid+e.id;dpHaz('Evento: '+e.titulo,()=>devSacaEvento(e.gid,e.id));},'p')}</div>`;}).join('')
    +(l.length?'':'<div class="dp-nota">Ninguno con ese filtro.</div>');
}

// ── Editar
function dpEditar(){
  if(dpSinPartida())return '<div class="dp-nota">No hay ninguna partida abierta. Monta una primero:</div>'+dpEmpieza();
  const campos=devCampos(),secs=[...new Set(campos.map(f=>f.sec))],hayPerfil=!!devStatsDe();
  let h='<div class="dp-nota">Pincha un número, escribe y pulsa Intro. El juego reacciona al momento: si te da para un logro, salta.</div>';
  secs.forEach((s,i)=>{h+=dpSec(esc(s),`<div class="dp-g">${campos.filter(f=>f.sec===s).map(dpCampo).join('')}</div>${i===0&&hayPerfil&&devModo()!=='club'?dpPerfiles():''}`);});
  return h+dpOtroDato();
}
function dpPerfiles(){
  return `<div class="dp-row" style="margin-top:9px">${devPerfiles().map(p=>dpA(esc(p.nombre),'Perfil: '+p.nombre,()=>{devPonPerfil(p);devReacciona();})+(p.mio?dpB('✕',()=>{devBorraPerfil(p.nombre);dpPintaCuerpo();},'q','Borrar el perfil '+p.nombre):'')).join('')}</div>
    <div class="dp-row"><input class="dp-in" id="dp-perfil" aria-label="Nombre del perfil" placeholder="Nombre para guardar este perfil" maxlength="30">${dpB('Guardar perfil',()=>{try{const n=devGuardaPerfil($d('dp-perfil').value);DP.dice={txt:'Hecho. Perfil guardado: '+n,mal:false};}catch(e){DP.dice={txt:e.message,mal:true};}dpPinta(true);})}</div>`;
}
function dpOtroDato(){
  const q=DP.ed.q.trim().toLowerCase();let l=[];
  if(q)l=Object.entries(devFlat(G)).filter(([k,v])=>k.toLowerCase().includes(q)&&(v===null||typeof v!=='object')&&!/^(Array\(|\{…\}|\[\]|\{\})/.test(String(v))).slice(0,60);
  return dpSec('Cualquier otro dato',`<div class="dp-nota">Todo lo que guarda la partida, con su nombre de dentro. Para lo raro.</div><div class="dp-row">${dpBusca('dp-edq',DP.ed.q,'Buscar: sponsors, rivals, spending…',v=>{DP.ed.q=v;})}</div>
    ${l.map(([k,v])=>`<div class="dp-f" style="margin-bottom:4px"><span style="overflow-wrap:anywhere;font-size:12.5px">${esc(k)}</span><input class="dp-n txt" aria-label="${esc(k)}" value="${esc(v===null?'':String(v))}" onfocus="this.select()" onkeydown="if(event.key==='Enter')this.blur()" onchange="${dpFn(el=>{const x=el.value;dpHaz(k+': '+x,()=>{devSetPath(G,k,typeof v==='number'?devValor({},x):typeof v==='boolean'?devValor({tipo:'bool'},x):x===''&&v===null?null:/^-?\d+([.,]\d+)?$/.test(x)&&typeof v!=='string'?devValor({},x):x==='true'?true:x==='false'?false:cleanSavedText(x));return devReacciona();});})}"></div>`).join('')}${q&&!l.length?'<div class="dp-nota">Nada con ese nombre.</div>':''}`);
}

// ── Llévame a
function dpLlevame(){
  const s=DP.esc,ms=[...new Set(DEV_ESCENAS.map(e=>e.m))],m=s.modo||(dpSinPartida()?'clasico':ms.includes(devModo())?devModo():'clasico'),q=devNorm(s.q);
  const l=DEV_ESCENAS.filter(e=>q?devNorm(e.txt+' '+(e.sub||'')+' '+devEscenaModo(e.m)).includes(q):e.m===m);
  return `<div class="dp-row">${dpBusca('dp-escq',s.q,'Buscar un sitio en todos los modos',v=>{s.q=v;})}</div>
    ${q?'':`<div class="dp-row">${ms.map(k=>dpChip(devEscenaModo(k),k===m,()=>{s.modo=k;dpPintaCuerpo();})).join('')}</div>`}
    <div class="dp-nota">Te monta una partida nueva con esa situación. Con «Deshacer» vuelves a donde estabas.</div>
    ${l.map(e=>`<div class="dp-it"><div class="x"><b>${esc(e.txt)}</b>${e.sub||q?`<small>${esc([q?devEscenaModo(e.m):'',e.sub||''].filter(Boolean).join(' · '))}</small>`:''}</div>${dpA('Llévame',`Llévame a: ${e.txt} · ${devEscenaModo(e.m)}`,()=>devEscena(e.id),'p')}</div>`).join('')||'<div class="dp-nota">Ninguno con ese nombre.</div>'}`;
}

// ── Logros
function dpAvance(a){
  const m=String(a.check).match(/G\.(\w+)(?:\|\|\w+)?\)?(>=|<=)(\d+)/);if(!m||String(a.check).length>70)return null;
  const v=Number(G[m[1]])||0,n=Number(m[3]);if(m[2]==='<=')return {txt:`Ahora, ${devNumTxt(v||999)}; hace falta ${devNumTxt(n)}`,pc:Math.min(100,100*n/(v||999))};
  return {txt:`Llevas ${devNumTxt(v)} de ${devNumTxt(n)}`,pc:Math.min(100,100*v/n)};
}
function dpLogros(){
  const s=DP.lg,tengo=new Set(G.unlockedAchievements||[]),mm=devModo(),m=s.modo||(dpSinPartida()?'clasico':mm==='ultra'||mm==='backyard'?'ultratrail':mm),q=devNorm(s.q);
  const l=ACHIEVEMENTS.filter(a=>(q?devNorm(gen(a.label)+' '+a.desc).includes(q):devLogroModo(a)===m)&&(s.ver==='todos'||(s.ver==='tengo')===tengo.has(a.id)));
  return `<div class="dp-row">${dpBusca('dp-lgq',s.q,'Buscar un logro',v=>{s.q=v;})}</div>
    <div class="dp-row">${[['faltan','Me faltan'],['tengo','Los tengo'],['todos','Todos']].map(([k,t])=>dpChip(t,s.ver===k,()=>{s.ver=k;dpPintaCuerpo();})).join('')}</div>
    ${q?'':`<div class="dp-row">${['clasico','expres','coach','club','canicross','protectora','ultratrail'].map(k=>dpChip(DEV_MODO_TXT[k],k===m,()=>{s.modo=k;dpPintaCuerpo();})).join('')}</div>`}
    <div class="dp-nota"><b>Cumplirlo</b> pone los números que pide y deja que salte solo, como jugando: así ves si funciona. <b>Dármelo</b> lo marca y ya.</div>
    ${l.map(a=>{const t=tengo.has(a.id),v=!t&&devLogroModo(a)===mm?dpAvance(a):null;return `<div class="dp-it"><div class="x"><b>${esc(gen(a.label))}</b><small>${esc(gen(a.desc))}${v?' · '+v.txt:''}</small>${v?`<div class="dp-bar"><i style="width:${v.pc}%"></i></div>`:''}</div>
      ${dpA(t?'Repetirlo':'Cumplirlo','Cumplir el logro: '+gen(a.label),()=>devCumple(a.id),t?'':'p')}${t?dpA('Quitármelo','Quitar el logro: '+gen(a.label),()=>devDaLogro(a.id,false),'r'):dpA('Dármelo','Dar el logro: '+gen(a.label),()=>devDaLogro(a.id,true))}</div>`;}).join('')||'<div class="dp-nota">Ninguno con ese filtro.</div>'}`;
}

// ── Pruebas
const dpHechas=()=>devLSGet('dev_pruebas',{h:{},n:{}});
function dpPruebas(){
  const d=dpHechas(),k=(s,i)=>s.id+'|'+s.items.indexOf(i),abre=DP.ses||DEV_SESIONES[0]?.id,s=DEV_SESIONES.find(x=>x.id===abre);
  const cuenta=x=>x.items.filter(i=>d.h[k(x,i)]).length;
  const marca=(s,i)=>dpFn(el=>{const x=dpHechas();if(el.checked)x.h[k(s,i)]=1;else delete x.h[k(s,i)];devLSSet('dev_pruebas',x);dpPintaCuerpo();});
  return `<div class="dp-nota">Tus sesiones de juego, en el orden recomendado. Marca lo que esté bien y apunta lo que chirríe; con «Copiar mis notas» me lo pegas tal cual.</div>
    <div class="dp-row">${DEV_SESIONES.map(x=>dpChip(`${x.id} ${cuenta(x)}/${x.items.length}`,x.id===abre,()=>{DP.ses=x.id;dpPintaCuerpo();})).join('')}</div>
    ${s?dpSec(esc(s.titulo),`<div class="dp-nota">${esc(s.rato)}</div>${s.items.map((i,n)=>{const h=marca(s,i);return `<div class="dp-ck${d.h[k(s,i)]?' hecha':''}"><input type="checkbox" id="dp-ck${n}" ${d.h[k(s,i)]?'checked':''} onchange="${h}"><label for="dp-ck${n}">${esc(i.t)}</label>${i.e?dpA('Llévame','Llévame a: '+(DEV_ESCENAS.find(e=>e.id===i.e)?.txt||''),()=>devEscena(i.e),'p'):''}</div>`;}).join('')}
      <textarea class="dp-ta" aria-label="Tus notas de esta sesión" placeholder="Lo que has visto en esta sesión…" oninput="${dpFn(el=>{const x=dpHechas();x.n[s.id]=el.value;devLSSet('dev_pruebas',x);})}">${esc(d.n[s.id]||'')}</textarea>
      <div class="dp-row" style="margin-top:7px">${dpB('Copiar mis notas de todas las sesiones',()=>{const x=dpHechas();devCopy(DEV_SESIONES.filter(z=>cuenta(z)||x.n[z.id]).map(z=>`Sesión ${z.id} · ${z.titulo}: ${cuenta(z)} de ${z.items.length} bien\n${x.n[z.id]?x.n[z.id]+'\n':''}Sin marcar:\n${z.items.filter(i=>!x.h[k(z,i)]).map(i=>'- '+i.t+(i.cr?' ('+i.cr+')':'')).join('\n')}`).join('\n\n')||'Sin notas todavía','Notas copiadas');DP.dice={txt:'Hecho. Notas copiadas',mal:false};dpPintaCab();})}</div>`):''}
    ${dpSec('Situaciones de versiones anteriores',DEV_RECIPES.map(r=>`<div class="dp-it"><div class="x"><b>${esc(r.label)}</b><small>${esc(r.luego)}</small></div>${dpA('Preparar','Preparar: '+r.label,()=>{devNuevaDe(/^cn_/.test(r.id)?'canicross':/^co/.test(r.id)?'coach':/^club_(red|elite|15)/.test(r.id)?'club':r.id==='expres3'?'expres':'clasico',1);r.pasos();})}</div>`).join(''))}`;
}

// ══ PINTAR ═════════════════════════════════════════════════════════
const DP_PINTA={ahora:dpAhora,eventos:dpEventos,editar:dpEditar,llevame:dpLlevame,logros:dpLogros,pruebas:dpPruebas};
function dpCarcasa(){
  return `<div class="dev-resize" id="dev-resize"></div><div class="dev-grip" id="dev-grip"><span></span></div>
    <div class="dp-top"><div id="dp-cab"></div>
      <div class="dp-cmd"><input id="dp-q" autocomplete="off" spellcheck="false" aria-label="Escribe lo que quieras hacer" placeholder="Escribe lo que quieras: «lesión», «5000 km», «tormenta»…" oninput="dpCmd(this.value)" onkeydown="dpCmdKey(event,this)"><div class="dp-sug" id="dp-sug" hidden></div></div>
      <div class="dp-dice" id="dp-dice" role="status" aria-live="polite"></div><div class="dp-tabs" id="dp-tabs"></div></div>
    <div id="dp-body"></div>
    <div id="dp-viejo"><div class="dev-top"><div class="dev-status" id="dev-status"></div><div class="dev-strip" id="dev-armed"></div><div class="dev-strip" id="dev-watchrow"></div><div class="dev-tabs" id="dev-tabs"></div></div><div id="dev-body"></div></div>
    <div id="dp-pie"></div>`;
}
window.dpTab=t=>{DP.tab=t;DEV.ui.dp=t;devSaveUI();dpPinta(true);if(t==='avanzado'){devRefreshChrome();devPaintBody(true);}const b=$d('dp-body');if(b)b.scrollTop=0;};
function dpPintaCab(){
  const c=$d('dp-cab');if(!c)return;dpZona='cab';DP_F.cab=[];
  const ae=document.activeElement,escribe=ae&&ae.id==='dp-nom'?ae.value:null,donde=dpSinPartida()?'Sin partida abierta':devDonde(),pan=dpSinPartida()?'':devPantallaTxt(G.screen);
  c.innerHTML=`<div class="dp-ctx"><span class="d" title="${esc(donde+(pan?' · '+pan:''))}">${esc(donde)}${pan?` <span style="font-weight:400;opacity:.8">· ${esc(pan)}</span>`:''}</span>
      <button type="button" class="dp-hb" onclick="dpDeshaz()"${DEV.undo.length?` title="Deshacer: ${esc(DEV.undo[DEV.undo.length-1].label)}"`:' disabled'}>↶ Deshacer</button><button type="button" class="dp-hb" aria-label="Cerrar el panel" title="Cerrar (Esc)" onclick="devToggleDrawer(false)">✕</button></div>
    <div class="dp-copia">${DEVC.on?`<span class="t" title="Tu partida y tus logros de verdad no se tocan">${DEVC.nombre?'Copia guardada':'Es una copia'}</span><input id="dp-nom" aria-label="Nombre de la copia" placeholder="Nombre de la copia" maxlength="60" value="${esc(escribe??DEVC.nombre)}" onkeydown="if(event.key==='Enter')dpNombra()"><button type="button" class="dp-hb" onclick="dpNombra()">Guardar</button>
      <button type="button" class="dp-hb" onclick="dpVuelve()">Volver a la mía</button>`:'<span class="t">En cuanto toques algo aquí, trabajarás sobre una copia</span>'}</div>`;
  if(escribe!=null){const i=$d('dp-nom');if(i)i.focus();}
  const d=$d('dp-dice');d.textContent=DP.dice?DP.dice.txt:'';d.className='dp-dice'+(DP.dice?.mal?' mal':'');
  dpZona='tabs';DP_F.tabs=[];
  $d('dp-tabs').innerHTML=DP_TABS.map(([k,t])=>`<button type="button" class="${DP.tab===k?'on':''}" onclick="dpTab('${k}')">${t}${k==='avanzado'&&DEV.errNew?` <span class="dev-badge">${DEV.errNew}</span>`:''}</button>`).join('');
}
window.dpNombra=()=>dpGuarda($d('dp-nom').value);
window.dpVuelve=()=>{
  if(DP.volver!==true&&!DEVC.nombre){DP.volver=true;DP.dice={txt:'Esta copia no tiene nombre. Pulsa otra vez para dejarla, o guárdala antes',mal:true};dpPintaCab();setTimeout(()=>{DP.volver=false;},6000);return;}
  DP.volver=false;devCopiaUltima();devCopiaVuelve();DP.hist=[];DP.comp=null;render();DP.dice={txt:'Hecho. Estás en tu partida, como la dejaste',mal:false};dpPinta(true);
};
function dpPintaCuerpo(foco){
  const b=$d('dp-body');if(!b)return;
  const viejo=DP.tab==='avanzado';b.style.display=viejo?'none':'';$d('dp-viejo').className=viejo?'si':'';if(viejo)return;
  const sc=b.scrollTop,ae=foco?document.activeElement:null,sel=ae&&ae.id===foco?[ae.selectionStart,ae.selectionEnd]:null;
  dpZona='body';DP_F.body=[];
  let h;try{h=DP_PINTA[DP.tab]();}catch(e){h=`<div class="dp-menos">Esta pestaña ha fallado: ${esc(e.message)}</div>`;devLog('error','Pintando '+DP.tab+': '+e.message,[e]);}
  b.innerHTML=h;b.scrollTop=sc;
  if(sel){const i=$d(foco);if(i){i.focus();i.setSelectionRange(...sel);}}
}
function dpPintaPie(){
  const p=$d('dp-pie');if(!p)return;const h=DP.hist[DP.hi];dpZona='pie';DP_F.pie=[];
  if(!h){p.innerHTML='<div class="cab"><span>Qué ha cambiado</span></div><div class="dp-nota" style="margin:2px 0 0">Aquí sale lo que cambia con cada cosa que hagas, en el panel o en el juego.</div>';return;}
  const nav=(t,l,f,no)=>`<button type="button" aria-label="${l}" title="${l}" ${no?'disabled':''} onclick="${dpFn(f)}">${t}</button>`;
  p.innerHTML=`<div class="cab"><span title="${esc(h.label)}">${esc(h.label)}</span>${nav('◀','Lo de antes',()=>{DP.hi++;dpPintaPie();},DP.hi>=DP.hist.length-1)}${nav('▶','Lo siguiente',()=>{DP.hi--;dpPintaPie();},DP.hi<=0)}${nav(DP.ve?'▾':'▴',DP.ve?'Plegar':'Desplegar',()=>{DP.ve=!DP.ve;dpPintaPie();})}</div>
    ${DP.ve?`${h.logros.length?`<div class="dp-logro"><b>${h.logros.length===1?'Ha saltado un logro':'Han saltado '+h.logros.length+' logros'}</b>: ${esc(h.logros.join(' · '))}</div>`:''}
    ${h.lista.slice(0,24).map(dpLinea).join('')}${dpDicho(h.dicho)}
    ${h.lista.length||h.logros.length||h.dicho.length?'':`<div class="dp-nota" style="margin:2px 0">${h.nueva?'Partida nueva. Estás en «'+esc(h.donde)+'».':h.crudo.length?'Has ido a «'+esc(h.donde)+'». Tus números no cambian.':'No ha cambiado nada.'}</div>`}
    ${h.internos?`<button type="button" class="dp-b q" onclick="${dpFn(()=>{DP.crudo=!DP.crudo;dpPintaPie();})}">${DP.crudo?'Ocultar':'Ver'} también ${h.internos} ${h.internos===1?'dato interno':'datos internos'}</button>${DP.crudo?`<div class="dp-crudo">${esc(devDiffText(h.crudo,null,120))}</div>`:''}`:''}`:''}`;
}
// Mientras escribes en el cuerpo no se repinta (se iría lo escrito), salvo que lo pida una acción
window.dpPinta=fuerza=>{
  if(!DEV.mounted||!devIsOpen())return;
  dpPintaCab();dpPintaPie();
  const ae=document.activeElement,b=$d('dp-body');
  if(!fuerza&&ae&&b.contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
  dpPintaCuerpo();
};
function dpInit(){
  devMotorInit();
  $d('dev-drawer').innerHTML=dpCarcasa();devWireResize();
  if(!DEV.ui.dp&&DEV.ui.width<500)DEV.ui.width=500;devApplyDock();
  const st=document.createElement('style');st.id='dp-css';st.textContent=DP_CSS;document.head.appendChild(st);
  if(DP_TABS.some(t=>t[0]===DEV.ui.dp))DP.tab=DEV.ui.dp;
  document.addEventListener('click',dpEscucha,true);
  window.addEventListener('pagehide',()=>{try{devCopiaUltima();}catch(e){/* no cabía */}});
  if(devIsOpen())dpPinta(true);
}
if(window.DEV_ON===true)dpInit();
