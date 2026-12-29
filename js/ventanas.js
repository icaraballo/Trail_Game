// ═══════════════════════════════════════════════════════════════════════════
//  VENTANAS, TECLADO Y RELOJES (v124 · tanda 10 de la revisión)
// ═══════════════════════════════════════════════════════════════════════════
// Lo que no se ve de una pantalla y vale para todas:
//   · avisa() y pregunta(): las ventanas del juego, en lugar de alert() y confirm() (RC-193)
//   · qué ventana manda, a dónde va el foco y qué cierra Escape (RC-194)
//   · que lo que se toca se pueda usar con teclado y lector de pantalla (RC-162)
//   · que un repintado no cierre los plegables ni pierda el foco (RC-195)
//   · relojParado(): ningún reloj decide por ti si no estás mirando (RC-155)
// Las pantallas no llaman a casi nada de esto: lo hace render() al pintar.

// ── Ventanas abiertas ──────────────────
// La última manda: lo de debajo queda inerte (ni se toca ni se lee) hasta que se cierra.
const VENTANAS=[];
const CAPAS=['app','tab-nav','opinion','tip-overlay','tut-overlay','recorrido-overlay','dialogo-overlay'];
function hayVentana(){return VENTANAS.length>0;}
function marcaFondo(){
  const arriba=hayVentana()?VENTANAS[VENTANAS.length-1].id:null;
  CAPAS.forEach(id=>{const e=document.getElementById(id);if(e)e.inert=!!arriba&&id!==arriba;});
}
function abreVentana(id,foco){
  if(!VENTANAS.some(v=>v.id===id))VENTANAS.push({id,origen:document.activeElement});
  marcaFondo();
  const f=foco&&document.getElementById(foco);if(f)f.focus({preventScroll:true});
}
function cierraVentana(id){
  const i=VENTANAS.findIndex(v=>v.id===id);if(i<0)return;
  const {origen}=VENTANAS.splice(i,1)[0];
  marcaFondo();
  if(origen&&origen!==document.body&&document.contains&&document.contains(origen))origen.focus({preventScroll:true});
}

// ── Avisar y preguntar ─────────────────
// De una en una: si salta otra con una abierta, espera su turno.
const DIALOGOS=[];
let _dialogo=null;
// o: {titulo, texto (\n separa líneas), html (solo textos del juego), boton, vuelve, bloqueado, no}
// El foco empieza en lo que no cambia nada: «Cancelar».
function pregunta(o,si){DIALOGOS.push({...o,si});if(!_dialogo)siguienteDialogo();}
function avisa(titulo,texto){DIALOGOS.push({titulo,texto,solo:true});if(!_dialogo)siguienteDialogo();}
function siguienteDialogo(){
  const d=_dialogo=DIALOGOS.shift()||null;if(!d)return;
  document.getElementById('dialogo-titulo').textContent=d.titulo;
  const x=document.getElementById('dialogo-texto');
  if(d.html)x.innerHTML=d.html;else x.textContent=d.texto||'';
  x.hidden=!d.html&&!d.texto;
  document.getElementById('dialogo-botones').innerHTML=d.solo
    ?`<button class="pz-btn" id="dialogo-no" onclick="cierraDialogo(false)">Entendido</button>`
    :`<button class="pz-btn sec" id="dialogo-no" onclick="cierraDialogo(false)">${esc(d.vuelve||'Cancelar')}</button><button class="pz-btn" id="dialogo-si" ${d.bloqueado?'disabled':'onclick="cierraDialogo(true)"'}>${esc(d.boton||'Sí')}</button>`;
  document.getElementById('dialogo-overlay').style.display='flex';
  abreVentana('dialogo-overlay','dialogo-no');
}
window.cierraDialogo=si=>{
  const d=_dialogo;if(!d)return;
  _dialogo=null;
  document.getElementById('dialogo-overlay').style.display='none';
  cierraVentana('dialogo-overlay');
  const f=si?d.si:d.no;
  try{if(f)f();}finally{if(!_dialogo)siguienteDialogo();}
};
// Para preguntar en mitad de una función sin partirla en dos:
//   if(!permiso('borrar',{titulo:'¿Borrar?'},()=>borra(x)))return;
// La primera vez pregunta y devuelve false; con el sí se vuelve a llamar y ya devuelve true.
const PERMISOS=new Set();
function permiso(clave,o,sigue){
  if(PERMISOS.has(clave))return true;
  pregunta(o,()=>{PERMISOS.add(clave);try{sigue();}finally{PERMISOS.delete(clave);}});
  return false;
}

// ── Relojes ────────────────────────────
// Los de Exprés, la carrera de Entrenador y el corral tenso miran esto en cada tic: con el juego en
// segundo plano, el móvil bloqueado o una ventana abierta, el tiempo no pasa.
function relojParado(){return document.hidden===true||hayVentana();}
function sinMovimiento(){return typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}

// ── Plegables ──────────────────────────
// Los que se abren sin repintar. Se recuerdan mientras sigas en la misma pantalla. Quien los abre lleva
// data-pliega="<id>" y, si cambia de texto, data-textos="abrir|cerrar".
const PLEGADOS=new Set();
function ponPlegable(id,abierto){
  const e=document.getElementById(id);if(!e)return;
  e.classList.toggle('open',abierto);
  document.querySelectorAll(`[data-pliega="${id}"]`).forEach(b=>{
    b.setAttribute('aria-expanded',String(abierto));
    const flecha=b.querySelector('.spec-arrow');if(flecha)flecha.classList.toggle('open',abierto);
    if(b.dataset.textos)b.textContent=b.dataset.textos.split('|')[abierto?1:0];
  });
}
function pliega(id){
  const abre=!PLEGADOS.has(id);
  if(abre)PLEGADOS.add(id);else PLEGADOS.delete(id);
  ponPlegable(id,abre);
}

// ── Lo que se toca, también con teclado ─
// Hay más de cien zonas que son <div onclick>. En vez de tocar cada plantilla, se convierten al pintar.
const SE_PULSA=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/;
const ABRE_LISTA=/\b(toggle(Q|QTab|QMid|TrainingQ)|cnToggle(Season)?Month)\(/;
function haceAccesible(el){
  el.querySelectorAll('[onclick]').forEach(e=>{
    const hace=e.getAttribute('onclick');
    if(/^\s*event\.stopPropagation\(\);?\s*$/.test(hace))return;
    if(!SE_PULSA.test(e.tagName)){
      e.tabIndex=0;
      const casilla=e.querySelector('input[aria-hidden]');
      e.setAttribute('role',casilla?'checkbox':'button');
      if(casilla)e.setAttribute('aria-checked',String(casilla.checked));
    }
    if(ABRE_LISTA.test(hace))e.setAttribute('aria-expanded',String(!!e.nextElementSibling));
  });
  // La opción elegida solo se distinguía por el borde
  el.querySelectorAll('.sel').forEach(s=>{
    if(!s.parentElement||s.getAttribute('role')==='checkbox')return;
    [...s.parentElement.children].forEach(h=>{
      if(h.classList[0]===s.classList[0]&&(h.tagName==='BUTTON'||h.getAttribute('role')==='button'))h.setAttribute('aria-pressed',String(h.classList.contains('sel')));
    });
  });
  el.querySelectorAll('button.pz-bloqueado:not([onclick])').forEach(b=>b.setAttribute('aria-disabled','true'));
  el.querySelectorAll('[data-pliega]').forEach(b=>b.setAttribute('aria-expanded',String(PLEGADOS.has(b.dataset.pliega))));
}

// ── El foco, a través de un repintado ──
// Pintar cambia la pantalla entera, así que el botón que tenías enfocado desaparece. Si sigues en la misma
// pantalla se busca el mismo botón; si has cambiado, se empieza por arriba.
const CON_FOCO='button,a,input,select,textarea,[tabindex="0"]';
let _vista='',_foco=null,_fundido='';
function vistaActual(){return G.screen+'|'+(G.activeTab||'');}
function huellaFoco(e){return e.tagName+'|'+(e.getAttribute('onclick')||e.getAttribute('onchange')||'');}
function antesDePintar(){
  const m=$main(),a=document.activeElement;
  if(!m||!a||a===m||!m.contains||!m.contains(a))return;
  const todos=[...m.querySelectorAll(CON_FOCO)],h=huellaFoco(a);
  _foco={id:a.id,h,n:todos.filter(x=>huellaFoco(x)===h).indexOf(a),i:todos.indexOf(a),txt:(a.textContent||'').trim().slice(0,30)};
}
function buscaFoco(m,f){
  if(f.id){const e=document.getElementById(f.id);if(e&&m.contains(e))return e;}
  const todos=[...m.querySelectorAll(CON_FOCO)],iguales=f.h.endsWith('|')?[]:todos.filter(x=>huellaFoco(x)===f.h);
  if(iguales.length)return iguales[f.n]||iguales[0];
  // Al elegirla, una opción puede quedarse sin onclick: es la que está en el mismo sitio y dice lo mismo
  const e=todos[f.i];return e&&(e.textContent||'').trim().slice(0,30)===f.txt?e:null;
}
// Lo llama triggerFade(), que es el final de cualquier render()
function trasPintar(m){
  const v=vistaActual(),misma=v===_vista;_vista=v;
  if(!misma)PLEGADOS.clear();
  haceAccesible(m);
  PLEGADOS.forEach(id=>ponPlegable(id,true));
  const f=_foco;_foco=null;
  if(!f||hayVentana())return;
  const a=document.activeElement;
  if(!a||a===document.body)((misma&&buscaFoco(m,f))||m).focus({preventScroll:true});
}
// El fundido de entrada, solo al cambiar de pantalla o de momento: con cada toque, la pantalla parpadeaba
function tocaFundido(){
  const k=[vistaActual(),G.year,G.seg,G.currentRaceIdx,G.coachRaceIdx,G.cnMonthIdx,G.by&&G.by.lap,G.ut&&G.ut.semana,G.prote&&G.prote.anio*12+G.prote.mes,
    G.midRaceEvent&&G.midRaceEvent.id,G.pendingEvent&&G.pendingEvent.id].join('|'),si=k!==_fundido;
  _fundido=k;return si;
}

// ── Teclas ─────────────────────────────
// Escape cierra la ventana de arriba, y en una pregunta es «Cancelar». Enter y espacio pulsan lo que no es
// un botón de verdad.
const CIERRA={'dialogo-overlay':()=>window.cierraDialogo(false),'tip-overlay':()=>window.closeTip(),'tut-overlay':()=>window.closeTutorial(),opinion:()=>window.cerrarOpinion(),'recorrido-overlay':()=>window.cierraRecorrido()};
function teclaPulsada(e){
  if(e.key==='Escape'){if(hayVentana())CIERRA[VENTANAS[VENTANAS.length-1].id]();return;}
  if(e.key!=='Enter'&&e.key!==' ')return;
  const x=e.target;
  if(!x||!x.getAttribute||!x.getAttribute('onclick')||SE_PULSA.test(x.tagName))return;
  e.preventDefault();
  if(!e.repeat)x.click();
}
if(typeof document.addEventListener==='function')document.addEventListener('keydown',teclaPulsada);
