// Jugar sin ratón (v124, tanda 10): en Chrome de verdad y con teclas de verdad. Comprueba lo que un DOM de mentira
// no puede: a dónde va el foco, qué queda inerte, que nada se cierre al repintar y que la página solo pueda
// escribir a un formulario.
//   npm run teclado            FOTOS=<carpeta> guarda capturas
import fs from 'node:fs';import path from 'node:path';import {abreChrome,espera} from './chrome.mjs';
let bien=0,mal=0;const t=(n,ok,x='')=>{ok?bien++:mal++;console.log(`  ${ok?'✓':'✗'} ${n}${ok||x===''?'':'  → '+x}`);};
const chrome=await abreChrome();
const TECLA={Tab:9,Enter:13,Escape:27,' ':32};
async function abre(o){
  const p=await chrome.pagina(o);
  const ev=async x=>{const r=await p.cmd('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text)+' · '+x.slice(0,120));return r.result.value;};
  const tecla=async(k,shift)=>{const b={key:k,code:k===' '?'Space':k,windowsVirtualKeyCode:TECLA[k],modifiers:shift?8:0};
    await p.cmd('Input.dispatchKeyEvent',{type:'keyDown',...b,...(k==='Enter'?{text:'\r'}:k===' '?{text:' '}:{})});await p.cmd('Input.dispatchKeyEvent',{type:'keyUp',...b});await espera(30);};
  const foto=async n=>{if(!process.env.FOTOS)return;await espera(500);const r=await p.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.FOTOS,n+'.png'),Buffer.from(r.data,'base64'));};
  // Tabula hasta que el foco cumpla la condición, como haría una persona
  const hasta=async(cond,tope=60)=>{for(let i=0;i<tope;i++){if(await ev(`(()=>{const e=document.activeElement;return !!(${cond});})()`))return true;await tecla('Tab');}return false;};
  return {...p,ev,tecla,foto,hasta};
}
const JUEGO=`G=freshState();G._saveSlot=0;G.gameMode='medio';G.carreraVida=true;G.lifecyclePhase='runner';G.runner.name='Ane';G.money=5000;G.year=2;`;

console.log('\n── Una partida nueva, solo con teclado ──');
{
  const p=await abre();const {ev,tecla,hasta}=p;
  t('se llega a «Nueva partida» y Enter la abre',await hasta(`/Nueva partida/.test(e.textContent)&&e.tagName==='BUTTON'`)&&(await tecla('Enter'),await ev('G.screen'))==='modeSelect');
  t('al cambiar de pantalla se empieza por arriba',await ev(`document.activeElement.id`)==='main');
  t('«Modo carrera» no es un botón de verdad, pero se enfoca y se anuncia plegado',await hasta(`/Modo carrera/.test(e.textContent)&&e.getAttribute('role')==='button'&&e.getAttribute('aria-expanded')==='false'`));
  await tecla(' ');
  t('espacio lo abre',await ev(`document.getElementById('modegroup-content').classList.contains('open')&&document.activeElement.getAttribute('aria-expanded')==='true'`));
  t('se elige Difícil',await hasta(`/selectMode\\('dificil'\\)/.test(e.getAttribute('onclick')||'')`)&&(await tecla('Enter'),await ev('G.gameMode'))==='dificil');
  t('el foco sigue en Difícil, el plegable sigue abierto y se dice que está elegida',await ev(`/dificil/.test(document.activeElement.getAttribute('onclick'))&&document.activeElement.getAttribute('aria-pressed')==='true'&&document.getElementById('modegroup-content').classList.contains('open')`));
  await hasta(`/confirmMode/.test(e.getAttribute('onclick')||'')`);await tecla('Enter');
  await hasta(`e.id==='rname'`);await p.cmd('Input.insertText',{text:'Ane'});
  await hasta(`/doStart/.test(e.getAttribute('onclick')||'')`);await tecla('Enter');
  t('y empieza la partida, guardada',await ev(`G.runner.name==='Ane'&&!!LS.get('save_slot_0')&&!['intro','modeSelect','saveScreen'].includes(G.screen)`),await ev('G.screen'));
  await p.cierra();
}

console.log('\n── Elegir carreras y entrenos ──');
{
  const p=await abre();const {ev,tecla,hasta,foto}=p;
  await ev(JUEGO+`G.screen='calendar';render()`);
  t('un trimestre se abre con Enter y el foco no se pierde',await hasta(`/toggleQ\\(1\\)/.test(e.getAttribute('onclick')||'')`)&&(await tecla('Enter'),await ev(`/toggleQ\\(1\\)/.test(document.activeElement.getAttribute('onclick'))&&document.activeElement.getAttribute('aria-expanded')==='true'`)));
  t('una carrera es una casilla sin marcar',await hasta(`/toggleRace\\(/.test(e.getAttribute('onclick')||'')&&e.getAttribute('role')==='checkbox'&&e.getAttribute('aria-checked')==='false'`));
  await foto('foco');
  const una=await ev(`document.activeElement.getAttribute('onclick')`);await tecla(' ');
  t('espacio la marca, y el foco sigue en ella',await ev(`G.selectedRaces.length===1&&document.activeElement.getAttribute('onclick')===${JSON.stringify(una)}&&document.activeElement.getAttribute('aria-checked')==='true'`),await ev('G.selectedRaces.length'));
  t('la lista de tu especialidad sigue abierta al marcar otra carrera',await ev(`(()=>{G.runner.specialty='montanero';[2,3,4].forEach(toggleQ);const b=document.querySelector('[data-pliega^="spec-races-"]');if(!b)return 'no hay';b.click();render();return document.getElementById(b.dataset.pliega).classList.contains('open');})()`)===true);
  await ev(`G.screen='training';render()`);
  t('un entreno se elige con Enter',await hasta(`/selectTraining\\(/.test(e.getAttribute('onclick')||'')`)&&(await tecla('Enter'),await ev(`Object.values(G.trainingPlan).filter(Boolean).length`))===1);
  t('«Ver próxima carrera» sigue abierto al repintar, con su texto',await ev(`(()=>{toggleNR();render();const b=document.querySelector('[data-pliega="nr-panel"]');return document.getElementById('nr-panel').offsetHeight>0&&/Ocultar/.test(b.textContent)&&b.getAttribute('aria-expanded')==='true';})()`));
  t('y se cierra al cambiar de pantalla',await ev(`(()=>{G.screen='calendar';render();G.screen='training';render();return document.getElementById('nr-panel').offsetHeight===0;})()`));
  await p.cierra();
}

console.log('\n── Las ventanas ──');
{
  const p=await abre({escala:2});const {ev,tecla,hasta,foto}=p;
  await ev(JUEGO+`G.screen='seasonStart';autoSave();openSaveScreen()`);
  t('Tutorial: el foco entra y lo de debajo queda inerte',await hasta(`/showTutorial/.test(e.getAttribute('onclick')||'')`)&&(await tecla('Enter'),await ev(`document.activeElement.id==='tut-sigue'&&document.getElementById('app').inert&&document.getElementById('tab-nav').inert`)));
  for(let i=0;i<4;i++)await tecla('Tab');
  t('tabulando no se sale de ella',await ev(`!document.getElementById('app').contains(document.activeElement)`));
  await ev(`document.getElementById('tut-sigue').focus()`);await tecla('Enter');
  t('al pasar de hoja el foco sigue en «Siguiente»',await ev(`_tutPage===1&&document.activeElement.id==='tut-sigue'`));
  await tecla('Escape');
  t('Escape la cierra y devuelve el foco a su botón',await ev(`getComputedStyle(document.getElementById('tut-overlay')).display==='none'&&/showTutorial/.test(document.activeElement.getAttribute('onclick'))&&!document.getElementById('app').inert`));
  await hasta(`/abrirOpinion/.test(e.getAttribute('onclick')||'')`);await tecla('Enter');await ev(`showPrivacy()`);
  t('Privacidad encima de Opinar: manda la de arriba',await ev(`document.activeElement.id==='tip-x'&&document.getElementById('opinion').inert`));
  await tecla('Escape');
  t('Escape cierra solo Privacidad',await ev(`!document.getElementById('opinion').inert&&opinionAbierta&&document.getElementById('opinion').contains(document.activeElement)`));
  await tecla('Escape');t('y otra vez, Opinar',await ev(`!opinionAbierta&&!hayVentana()`));
  t('Borrar pregunta con la ventana del juego y el foco en «Cancelar»',await hasta(`/confirmDeleteSlot/.test(e.getAttribute('onclick')||'')`)&&(await tecla('Enter'),await ev(`document.activeElement.id==='dialogo-no'&&/¿Borrar la partida/.test(document.getElementById('dialogo-titulo').textContent)`)));
  await foto('pregunta');
  await tecla('Enter');t('Enter sin mirar no borra nada',await ev(`!hayVentana()&&!!LS.get('save_slot_0')&&/confirmDeleteSlot/.test(document.activeElement.getAttribute('onclick'))`));
  await tecla('Enter');await tecla('Escape');t('Escape tampoco',await ev(`!hayVentana()&&!!LS.get('save_slot_0')`));
  await tecla('Enter');await hasta(`e.id==='dialogo-si'`);await tecla('Enter');
  t('con «Borrar», sí',await ev(`!hayVentana()&&!LS.get('save_slot_0')`));
  t('dos seguidas salen de una en una',await ev(`(()=>{avisa('Uno');avisa('Dos');const a=document.getElementById('dialogo-titulo').textContent;cierraDialogo(false);const b=document.getElementById('dialogo-titulo').textContent;cierraDialogo(false);return a+b+hayVentana();})()`)==='UnoDosfalse');
  await ev(JUEGO+`G.sponsors={ropa:{...SPONSORS_DB.find(s=>s.cat==='ropa'),duration:2,salary:300}};G.activeTab='finances';G.screen='seasonStart';render();breakSponsorContract('ropa')`);
  t('romper un contrato usa la misma ventana',await ev(`/Penalización/.test(document.getElementById('dialogo-texto').textContent)&&document.getElementById('dialogo-si').textContent==='Romper: €240'`),await ev(`document.getElementById('dialogo-si')?.textContent`));
  await foto('contrato');await ev(`cierraDialogo(false);G.money=0;breakSponsorContract('ropa')`);
  t('y sin dinero no deja',await ev(`document.getElementById('dialogo-si').disabled`));await ev(`cierraDialogo(false);G.money=6000;G.activeTab='game';doLaunchBrand()`);
  await foto('marca');await ev(`cierraDialogo(true)`);t('lanzar la marca, con su sí, la lanza una vez',await ev(`G.money===3500&&!!G.ownBrand&&!hayVentana()`),await ev('G.money'));
  t('los avisos cortos se leen en voz alta',await ev(`document.getElementById('toast-notif').getAttribute('role')`)==='status');
  await p.cierra();
}

{
  // En el móvil todo esto pasa también, pero no se ve ningún marco
  const p=await abre({antes:c=>c('Emulation.setTouchEmulationEnabled',{enabled:true})});const {ev}=p;
  const toca=async q=>{const [x,y]=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(q)});e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];})()`);
    await p.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await espera(350);};
  const marco=()=>ev(`document.activeElement.matches(':focus-visible')`);
  await ev(JUEGO+`G.screen='seasonStart';autoSave();openSaveScreen()`);await toca('[onclick^="confirmDeleteSlot"]');
  t('tocando con el dedo sale la pregunta, sin marco de foco',await ev('hayVentana()')&&!await marco());
  await toca('#dialogo-no');t('ni al cancelar',!await ev('hayVentana()')&&!await marco());
  await ev(`G.screen='calendar';render()`);await toca('[onclick^="toggleQ(1"]');await toca('[onclick^="toggleRace"]');
  t('ni al marcar una carrera',await ev('G.selectedRaces.length')===1&&!await marco());
  await p.cierra();
}

console.log('\n── Los relojes ──');
{
  const p=await abre();const {ev}=p;
  const oculta=v=>ev(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>${v}})&&0`);
  await ev(JUEGO+`Object.assign(G,{gameMode:'expres',carreraVida:false,screen:'midRaceEvent',selectedRaces:[{...RACES_DB[0]}],currentRaceIdx:0,seg:1});G.midRaceEvent={id:'prueba',title:'X',desc:'Y',timed:true,defaultChoice:0,choices:[{id:'a',text:'A'},{id:'b',text:'B'}]};render()`);
  await espera(1300);const a=await ev('G._xpTimerVal');await oculta(true);await espera(2300);const b=await ev('G._xpTimerVal');
  t('Exprés: en segundo plano la cuenta no baja',a===6&&b===6,a+' '+b);
  await oculta(false);await ev(`avisa('Hola')`);await espera(1300);t('ni con una ventana abierta',await ev('G._xpTimerVal')===6);
  await ev(`cierraDialogo(false)`);await espera(1500);t('y al volver sigue',await ev('G._xpTimerVal')<=5);
  await ev(`G=freshState();G.gameMode='backyard';byStart({corredor:'metronomo',dificultad:'local',tenso:true});bySalir('medio');byEntrarCorral();G.screen='byCorral';render()`);
  await oculta(true);const c=await ev('G.by.corral');await espera(2300);t('Backyard tenso: el corral espera',await ev('G.by.corral')===c&&await ev('G.screen')==='byCorral');
  await oculta(false);await espera(1300);t('y al volver, corre',await ev('G.by.corral')<c);
  await p.cierra();
}

console.log('\n── Todas las pantallas que se tocan ──');
{
  const p=await abre();const {ev}=p;
  // Lo que se pulsa tiene que poder enfocarse y decir qué es; y un campo, para qué sirve
  const mira=`(()=>{const m=document.getElementById('main'),mal=[];
    m.querySelectorAll('[onclick]').forEach(e=>{if(/^\\s*event\\.stopPropagation\\(\\);?\\s*$/.test(e.getAttribute('onclick')))return;if(e.tabIndex<0&&!e.disabled||!/^(BUTTON|LABEL|A|INPUT)$/.test(e.tagName)&&!e.getAttribute('role'))mal.push('no se enfoca: '+e.outerHTML.slice(0,90));
      if(e.getAttribute('role')&&e.querySelector('button,a,[onclick],input:not([aria-hidden])'))mal.push('botón dentro de botón: '+e.outerHTML.slice(0,140));});
    m.querySelectorAll('input:not([aria-hidden]),textarea,select').forEach(e=>{if(!e.labels?.length&&!e.getAttribute('aria-label'))mal.push('campo sin nombre: '+e.outerHTML.slice(0,90));});
    m.querySelectorAll('button').forEach(e=>{if(!e.textContent.trim()&&!e.getAttribute('aria-label'))mal.push('botón mudo: '+e.outerHTML.slice(0,90));});return mal;})()`;
  const n=`const at=i=>({...COACH_ATHLETE_POOL[i],currentStats:{...COACH_ATHLETE_POOL[i].baseStats}});`;
  const casos={partidas:JUEGO+`autoSave();openSaveScreen()`,portada:`G=freshState();G.screen='modeSelect'`,crear:`G=freshState();G.screen='intro'`,logros:JUEGO+`G.screen='achievements'`,glosario:`G=freshState();G.screen='glosario'`,
    jornada:JUEGO+`G.screen='workSetup'`,temporada:JUEGO+`G.screen='seasonStart'`,calendario:JUEGO+`G.screen='calendar';toggleQ(1);toggleQ(2)`,patrocinios:JUEGO+`G.screen='sponsors'`,entreno:JUEGO+`G.screen='training'`,circuitos:JUEGO+`G.screen='circuits'`,club:JUEGO+`G.screen='clubSetup'`,
    corredor:JUEGO+`G.screen='seasonStart';G.activeTab='runner'`,finanzas:JUEGO+`G.screen='seasonStart';G.activeTab='finances'`,reputacion:JUEGO+`G.screen='seasonStart';G.activeTab='fame'`,tabCalendario:JUEGO+`G.screen='seasonStart';G.activeTab='calendar';toggleQTab(1)`,
    prepara:JUEGO+`Object.assign(G,{selectedRaces:[RACES_DB.find(r=>r.km>=42)],currentRaceIdx:0,screen:'preRacePrep'})`,
    canicross:`G=freshState();G.gameMode='canicross';G.canicrossMode=true;G.screen='canicrossCreateDog'`,backyard:`G=freshState();G.gameMode='backyard';G.screen='byPre'`,ultratrail:`G=freshState();G.gameMode='ultratrail';G.screen='utNueva'`,
    ultraHub:`G=freshState();G.gameMode='ultratrail';utNueva({nombre:'Ane',perfil:'veterano',edad:30});G.screen='utHub'`,montar:`G=freshState();G.gameMode='ultratrail';utNueva({nombre:'Ane',perfil:'veterano',edad:30});['el circo','el glaciar','el collado'].forEach(s=>utSubirReco('macizo',s,2));G.screen='utMontar'`,
    clubNuevo:`G=freshState();G.gameMode='club';G.screen='clubCreate'`,atletas:`${n}G=freshState();G.gameMode='coach';G.coachPool=[at(0),at(1),at(2)];G.screen='coachSelect'`};
  for(const [k,x] of Object.entries(casos)){const r=await ev(`(()=>{${x};render();return ${mira};})()`);t(k,r.length===0,[...new Set(r)].slice(0,3).join('\n      '));}
  await p.cierra();
}

console.log('\n── Menos movimiento, y a dónde puede escribir ──');
{
  const salidas=[];
  const p=await abre({medios:[{name:'prefers-reduced-motion',value:'reduce'}],antes:async(cmd,oye)=>{
    // Nada sale de aquí: lo que vaya a Google se corta y se contesta en local
    await cmd('Fetch.enable',{patterns:[{urlPattern:'https://*'}]});
    oye(d=>{if(d.method==='Fetch.requestPaused'){salidas.push(d.params.request.url);cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200}).catch(()=>{});}});}});
  const {ev}=p;
  t('con menos movimiento, el fundido no se ve',await ev(`(()=>{G.screen='modeSelect';render();return parseFloat(getComputedStyle(document.getElementById('main')).animationDuration)<0.001&&sinMovimiento();})()`));
  const manda=u=>ev(`fetch(${JSON.stringify(u)},{method:'POST',mode:'no-cors',body:'x=1'}).then(()=>'sale',()=>'cortado')`);
  t('Opinar puede escribir a su formulario',await manda(await ev('OPINION_FORM'))==='sale');
  t('y a otro formulario de Google, no',await manda('https://docs.google.com/forms/d/e/OTRO/formResponse')==='cortado'&&salidas.length===1,salidas.join());
  await p.cierra();
}
await chrome.cierra();
console.log(`\n${mal?'❌ FALLOS: '+mal:'✅ SE JUEGA SIN RATÓN'}  (${bien} comprobaciones pasadas)`);process.exit(mal?1:0);
