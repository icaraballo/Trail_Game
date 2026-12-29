// El jugador automático (lo lanza bot.mjs). Se evalúa DENTRO de la página. Las const/let globales del juego se ven por su nombre.
(async (cfg)=>{
  const rep={modo:cfg.modo,semilla:cfg.semilla,pasos:0,pantallas:{},fallos:{},partidas:0,maxYear:0,fin:null};
  // aleatorio con semilla
  let s=cfg.semilla>>>0;
  Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  let sb=(cfg.semilla*7919+13)>>>0;
  const rnd=()=>{sb=(sb+0x6D2B79F5)|0;let t=Math.imul(sb^(sb>>>15),1|sb);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  const traza=[];
  const fallo=(tipo,clave,det)=>{const k=tipo+' | '+clave;const f=rep.fallos[k]||(rep.fallos[k]={n:0,det:String(det||'').slice(0,700),traza:traza.slice(-6)});f.n++;};
  let alertas=0;
  // v124: las ventanas son del juego y se pulsan como todo lo demás; una del navegador es un fallo
  window.alert=m=>{alertas++;fallo('VENTANA DEL NAVEGADOR','alert',m);};window.confirm=m=>{fallo('VENTANA DEL NAVEGADOR','confirm',m);return true;};window.prompt=()=>null;
  window.addEventListener('error',e=>fallo('EXCEPCION',G.screen+' · '+e.message,(e.error&&e.error.stack)||''));
  window.addEventListener('unhandledrejection',e=>fallo('PROMESA',G.screen,String(e.reason&&e.reason.stack||e.reason)));
  window.scrollTo=()=>{};
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  const nav=document.getElementById('tab-nav');

  function arranca(){
    rep.partidas++;
    LS.del('save_slot_0');LS.del('by_run');LS.del('ultra_run');
    LS.set('unlocked',JSON.stringify({coach:true,club:true}));
    window.startNewInSlot(0);
    if(cfg.modo==='protectora'){G.gameMode='canicross';G.canicrossMode=true;G.cnRev=CN_REV;G.runner.name='Botín';G.runner.age=47;G.followers=[800,5000,20000][cfg.semilla%3];G.cnMoney=700;G.cnSeason=9;const a=cnAddDog(cnInitDog('Txuri','husky'));Object.assign(a,{retired:true,status:'casa',destiny:'casa',retiredSeason:8,birthSeason:1});['orejas_atras','pre_lame_pata','tira_sin_mirar'].forEach(id=>{for(let i=0;i<4;i++)cnNoteSeen({id,temp:6,terrain:'climb'});});G.screen='canicrossEpilogo';render();return;}
    // Carrera de Vida (v115): empieza en el solapamiento, con uno o dos atletas y cerca de retirarse y del club
    if(cfg.modo==='vida'){const n=x=>({...x,currentStats:{...x.baseStats}});Object.assign(G,{gameMode:'medio',carreraVida:true,lifecyclePhase:'overlap',year:12,money:[300,9000,60000][cfg.semilla%3],coachReputation:[0,45,72][cfg.semilla%3],screen:'overlapHub',lifeAthlete:n(LIFE_ATHLETE_POOL[cfg.semilla%6])});G.runner.name='Botín';G.runner.age=[41,42,58][cfg.semilla%3];render();return;}
    G.gameMode=cfg.modo;window.confirmMode();
    if(G.runner&&!G.runner.name)G.runner.name='Botín';
    const nm=document.getElementById('rname');if(nm)nm.value='Botín';
  }
  function visibles(){
    const L=[];
    const raices=[document.getElementById('main'),nav];
    // una ventana propia abierta encima (romper contrato…) manda sobre la pantalla
    const ven=[...document.body.children].filter(e=>/-overlay$/.test(e.id)&&e.id!=='tip-overlay'&&getComputedStyle(e).display!=='none').pop();
    if(ven){const b=[...ven.querySelectorAll('[onclick],button')].filter(e=>!e.disabled);if(b.length)return b;}
    const tip=document.getElementById('tip-overlay');
    if(tip&&getComputedStyle(tip).display!=='none')return [...tip.querySelectorAll('[onclick],button')].filter(e=>!e.disabled&&e.offsetParent!==null);
    for(const r of raices){if(!r||getComputedStyle(r).display==='none')continue;
      r.querySelectorAll('[onclick],button,input[type=checkbox],rect[data-seg]').forEach(e=>{
        if(e.classList.contains('pz-bloqueado')&&!e.hasAttribute('onclick'))return;   // con candado: una persona no lo pulsaría 60 veces
        if(e.disabled)return;const b=e.getBoundingClientRect();if(b.width<1||b.height<1)return;L.push(e);});}
    return L;
  }
  const SALIR=/Men[uú] principal|partidas guardadas|Borrar|Exportar|Importar|Empezar de cero|location\.reload|openSaveScreen|abrirOpinion|showPrivacy|backToMainMenu/i;
  const peso=e=>{
    const t=(e.textContent||'')+' '+(e.getAttribute('onclick')||'');
    if(SALIR.test(t))return 0;
    if(/retir|abandon|dimit|No salgo|Dejar|colgar/i.test(t))return 0.04;
    if(e.closest('#tab-nav'))return 0.12;
    if(/^\s*←/.test(e.textContent||''))return 0.25;
    if(/ⓘ|showTip|verRecorrido|ESCENA./.test(t))return 0.05;   // solo sirven para mirar
    if(/achievements|abrirLogros|glosario|showTutorial/i.test(t)&&!/←/.test(t))return 0.01;
    if(/achievements|glosario/.test(G.screen))return /←|Volver/.test(t)?5:0.1;
    if(e.classList.contains('pz-btn')&&!e.classList.contains('sec'))return 5;
    if(e.classList.contains('btn-primary'))return 5;
    if(e.classList.contains('pz-opcion'))return 1.4;
    return 1;
  };
  const RAROS=/\{[^{}]{0,24}\|[^{}]{0,24}\}|\bNaN\b|\bundefined\b|\[object |\bInfinity\b|\bnull\b|\{\{|\$\{/;
  function buscaNaN(o,ruta,prof,out){
    if(prof>6||out.length>5)return;
    for(const k in o){const v=o[k];
      if(typeof v==='number'&&!Number.isFinite(v))out.push(ruta+k);
      else if(v&&typeof v==='object')buscaNaN(v,ruta+(Array.isArray(o)?'[]':k)+'.',prof+1,out);}
  }
  function difer(a,b,ruta,out,prof){
    if(out.length>6||prof>5)return;
    if(typeof a==='string'&&typeof b==='string'){if(cleanSavedText(a)!==cleanSavedText(b))out.push(`${ruta}: «${a.slice(0,30)}»→«${b.slice(0,30)}»`);return;}
    if(a===b||(a==null&&!b))return;   // vacío → 0, false o '' es un valor por defecto, no una pérdida
    if(typeof a!=='object'||typeof b!=='object'||!a||!b){out.push(`${ruta}: ${JSON.stringify(a)?.slice(0,40)}→${JSON.stringify(b)?.slice(0,40)}`);return;}
    for(const k of new Set([...Object.keys(a),...Object.keys(b)]))difer(a[k],b[cleanSavedText(k)]===undefined?b[k]:b[cleanSavedText(k)],ruta+'.'+(Array.isArray(a)?'[]':k),out,prof+1);
  }
  let ultFirma='',quieto=0;
  function mira(){
    const el=document.getElementById('main');
    const sc=G.screen+(G.activeTab&&G.activeTab!=='game'?'/'+G.activeTab:'');
    rep.pantallas[sc]=(rep.pantallas[sc]||0)+1;
    const txt=el.innerText||'';
    const m=txt.match(RAROS);
    if(m){const i=txt.indexOf(m[0]);fallo('TEXTO',sc+' · '+m[0],txt.slice(Math.max(0,i-120),i+80).replace(/\n/g,' / '));}
    if(!txt.trim())fallo('VACIA',sc,'');
    if(document.documentElement.scrollWidth>window.innerWidth+1){
      let cul='';for(const e of el.querySelectorAll('*')){const b=e.getBoundingClientRect();if(b.right>window.innerWidth+1&&!e.closest('svg')){let p=e.parentElement,ok=true;while(p&&p!==el){if(/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)){ok=false;break;}p=p.parentElement;}if(ok)cul=e.outerHTML.slice(0,200);}}
      fallo('DESBORDA',sc,`${document.documentElement.scrollWidth}px de ${window.innerWidth} · ${cul}`);}
    const f=document.getElementById('fatal-err');if(f&&getComputedStyle(f).display!=='none'){fallo('FATAL',sc,f.textContent);f.style.display='none';}
    const nn=[];buscaNaN(serializableStateSeguro(),'G.',0,nn);if(nn.length)fallo('ESTADO NaN',nn.slice(0,3).join(', '),sc);
    if(typeof G.money==='number'&&G.money<0)fallo('DINERO<0','G.money en '+G.gameMode,`${G.money} en ${sc}`);
    rep.maxYear=Math.max(rep.maxYear,G.year||0,G.coachSeason||0,G.cnSeason||0,G.clubModeData?.temporada||0,G.ut?.temporada||0,G.prote?.anio||0);
  }
  function serializableStateSeguro(){const o={};for(const k in G)if(!k.startsWith('_')||PERSISTENT_UNDERSCORE_KEYS.includes(k))o[k]=G[k];return o;}
  function miraPintar(){
    // pintar dos veces no debe cambiar la partida
    if(/coachRace$|byCorral/.test(G.screen))return;
    const a=JSON.stringify(serializableState());const sc=G.screen+(G.activeTab!=='game'?'/'+G.activeTab:'');
    const sem=s;render();s=sem;
    const b=JSON.stringify(serializableState());
    if(a!==b){const out=[];difer(JSON.parse(a),JSON.parse(b),'G',out,0);fallo('PINTAR CAMBIA',sc,out.join(' ; '));}
  }
  function miraGuardar(){
    if(G._saveSlot==null)return;
    const a=serializableState();if(!saveToSlot(0)){fallo('GUARDAR','no guarda',G.screen);return;}
    const d=loadFromSlot(0);if(!d){fallo('CARGAR','no abre lo guardado',G.screen);return;}
    const b=d.state;delete b._build;const base=freshState();for(const k in base)if(k[0]==='_'&&!PERSISTENT_UNDERSCORE_KEYS.includes(k)){delete b[k];if(JSON.stringify(G[k])!==JSON.stringify(base[k]))fallo('MEMORIA NO GUARDADA',k,JSON.stringify(G[k])?.slice(0,120)+' · '+G.screen);}const out=[];difer(a,b,'G',out,0);
    out.forEach(x=>fallo('SE PIERDE AL CARGAR',x.split(':')[0].replace(/\d+/g,'N'),x+' · '+G.screen));
  }
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const rgba=t=>{const m=(t||'').match(/[\d.]+/g);if(!m||!/^rgb/.test(t))return null;return [+m[0],+m[1],+m[2],m[3]===undefined?1:+m[3]];};
  const mez=(a,f)=>[0,1,2].map(i=>a[i]*a[3]+f[i]*(1-a[3]));
  const vistas={};
  function miraVista(){
    const sc=G.screen+(G.activeTab!=='game'?'/'+G.activeTab:'');vistas[sc]=(vistas[sc]||0)+1;if(vistas[sc]>3)return;
    const el=document.getElementById('main');
    el.querySelectorAll('*').forEach(e=>{
      if(e.closest('svg')||e.closest('.pz-bloqueado')||e.closest('[disabled]'))return;
      const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();if(!/[a-zA-Z0-9]/.test(t))return;
      const b=e.getBoundingClientRect();if(!b.width)return;
      const capas=[];let p=e,op=1,img=false;while(p){const cs=getComputedStyle(p);op*=+cs.opacity;if(cs.backgroundImage!=='none')img=true;const c=rgba(cs.backgroundColor);if(c&&c[3]>0){capas.push(c);if(c[3]===1)break;}p=p.parentElement;}
      if(img||op<.99)return;
      let fon=[255,255,255];for(const c of capas.reverse())fon=mez(c,fon);
      const cs=getComputedStyle(e),co=rgba(cs.color);if(!co)return;const tx=mez(co,fon);
      const a=lum(tx),z=lum(fon),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);const px=parseFloat(cs.fontSize),gr=px>=24||(px>=18.6&&+cs.fontWeight>=600);
      if(r<(gr?3:4.5))fallo('CONTRASTE '+cfg.tema,`${cs.color} sobre rgb(${fon.map(Math.round)}) = ${r.toFixed(2)}`,sc+' · «'+t.slice(0,50)+'» .'+e.className);
    });
    // v124: lo que se toca se puede enfocar y dice qué es, y un campo tiene nombre
    el.querySelectorAll('[onclick]').forEach(e=>{
      if(/^\s*event\.stopPropagation\(\);?\s*$/.test(e.getAttribute('onclick')))return;
      const deVerdad=/^(BUTTON|LABEL|A|INPUT)$/.test(e.tagName);
      if(!deVerdad&&(e.tabIndex<0||!e.getAttribute('role')))fallo('SIN TECLADO',sc,e.outerHTML.slice(0,160));
      if(e.querySelector('button,a,[onclick],input:not([aria-hidden])')&&e.tagName!=='LABEL')fallo('BOTON DENTRO DE BOTON',sc,e.outerHTML.slice(0,260));
    });
    el.querySelectorAll('input:not([aria-hidden]),textarea,select').forEach(e=>{if(!(e.labels&&e.labels.length)&&!e.getAttribute('aria-label'))fallo('CAMPO SIN NOMBRE',sc,e.outerHTML.slice(0,160));});
    el.querySelectorAll('button').forEach(e=>{if(!e.textContent.trim()&&!e.getAttribute('aria-label'))fallo('BOTON MUDO',sc,e.outerHTML.slice(0,160));});
    el.querySelectorAll('button,[onclick]').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.height<36||b.width<30)&&!e.closest('svg'))fallo('BOTON PEQUEÑO',`.${(e.className.baseVal??e.className)||e.tagName} alto ${Math.round(b.height/4)*4}`,sc+' · «'+e.textContent.trim().slice(0,30)+'» '+Math.round(b.width)+'×'+Math.round(b.height));});
  }
  arranca();
  const t0=Date.now();
  while(rep.pasos<cfg.pasos&&Date.now()-t0<cfg.ms){
    rep.pasos++;
    try{
      mira();if(cfg.vista)miraVista();
      if(rep.pasos%7===0)miraPintar();
      if(rep.pasos%23===0)miraGuardar();
    }catch(e){fallo('BOT mira',G.screen+' · '+e.message,e.stack);}
    if(cfg.recarga&&rep.pasos%37===0&&G._saveSlot!=null&&!RACE_SCREENS.includes(G.screen)&&!/^coachRace$|Result$/.test(G.screen)){const sc0=G.screen;try{autoSave();G=freshState();window.loadSlot(0);rep.recargas=(rep.recargas||0)+1;if(G.screen!==sc0&&G.screen!=='overlapHub')fallo('RECARGA CAMBIA PANTALLA',sc0+' > '+G.screen,'');mira();}catch(e){fallo('EXCEPCION RECARGA',sc0+' · '+e.message,e.stack);}}
    if(['modeSelect','saveScreen'].includes(G.screen)){arranca();await espera(0);continue;}
    document.querySelectorAll('#main input[type=text]').forEach(i=>{if(!i.value){i.value='Txispa';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));}});
    let L=visibles().map(e=>[e,peso(e)]).filter(x=>x[1]>0);
    const firma=G.screen+(document.getElementById('main').innerText||'').slice(0,400)
      +[...document.querySelectorAll('#main .sel')].map(e=>e.textContent.trim().slice(0,30)).join('|');   // marcar otra opción también es avanzar
    if(firma===ultFirma)quieto++;else{quieto=0;ultFirma=firma;}
    if(!L.length){
      if(quieto>25){if(!/^(careerEnd|clubDissolved|clubFinal|proteFin|utFinal)$/.test(G.screen))fallo('SIN SALIDA',G.screen,(document.getElementById('main').innerText||'').slice(0,300));arranca();quieto=0;}
      await espera(40);continue;
    }
    if(quieto>60){fallo('ATASCO',G.screen,L.slice(0,6).map(x=>x[0].textContent.trim().slice(0,40)).join(' | '));quieto=0;arranca();continue;}
    let tot=L.reduce((a,x)=>a+x[1],0),r=rnd()*tot,el=L[0][0];
    for(const x of L){r-=x[1];if(r<=0){el=x[0];break;}}
    traza.push(G.screen+' → '+(el.textContent||el.tagName).trim().replace(/\s+/g,' ').slice(0,60));if(traza.length>12)traza.shift();
    try{if(el.tagName==='rect')el.dispatchEvent(new MouseEvent('click',{bubbles:true}));else el.click();}catch(e){fallo('EXCEPCION',G.screen+' · '+e.message,e.stack);}
    await espera(G.screen==='coachRace'?60:0);
  }
  if(G._saveSlot!=null&&!RACE_SCREENS.includes(G.screen))saveToSlot(0);rep.guardado=LS.get('save_slot_0');rep.fin=G.screen;rep.seg=Math.round((Date.now()-t0)/1000);rep.alertas=alertas;
  return JSON.stringify(rep);
})
