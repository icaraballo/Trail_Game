// npm run panel — el panel de desarrollo (?dev=1), entero, en Chrome (unos 40 s):
//   · toda pantalla del juego tiene su escena, y cada escena acaba donde promete, sin errores ni textos rotos, y aguanta una recarga
//   · los logros se cumplen poniendo lo que piden, y los eventos salen y se contestan con todas sus opciones
//   · cada modo pasa temporadas ganando y perdiendo; las órdenes escritas se entienden; cada campo se edita
//   · con la copia abierta no se escribe NADA en las partidas ni en los logros de verdad
// Una pantalla nueva sin escena, o un evento nuevo que el panel no sepa sacar, hacen fallar esta prueba.
import {abreChrome,espera} from './chrome.mjs';
const ch=await abreChrome();let mal=0,p;const errores=[];
const di=(ok,t,extra)=>{console.log((ok?'  ✓ ':'  ✗ ')+t+(!ok&&extra?'\n      '+String(extra).slice(0,1800):''));if(!ok)mal++;};
const ev=async(js,tope=120000)=>{const r=await p.cmd('Runtime.evaluate',{expression:`(async()=>{${js}})()`,awaitPromise:true,returnByValue:true},tope);
  if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
const tecla=async k=>{for(const type of ['keyDown','keyUp'])await p.cmd('Input.dispatchKeyEvent',{type,key:k,code:k,windowsVirtualKeyCode:{Enter:13,Escape:27}[k],...(k==='Enter'&&type==='keyDown'?{text:'\r'}:{})});};
try{
  p=await ch.pagina({ancho:1440,alto:860,ruta:'/?dev=1',movil:false,antes:async(cmd,on)=>{await cmd('Runtime.enable');on(d=>{if(d.method==='Runtime.exceptionThrown')errores.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);});}});
  for(let i=0;i<50&&!await ev("return typeof dpInit==='function'&&DEV.mounted");i++)await espera(100);

  console.log('\nLa copia');
  const antes=await ev(`startNewInSlot(1);G.gameMode='medio';confirmMode();G.runner.name='De verdad';doStart();setWorkQ(1,60);autoSave();LS.set('globalAchs',JSON.stringify({win_1:{difficulty:'medio',year:1}}));
    const f=()=>JSON.stringify(Object.keys(localStorage).filter(k=>!k.startsWith('mpt_dev_')).sort().map(k=>[k,localStorage.getItem(k)]));window.__f=f;devToggleDrawer(true);return f();`);

  console.log('\nEscenas');
  di(!(await ev('return devSinEscena().join(" ")')),'toda pantalla del juego tiene su escena',await ev('return devSinEscena().join(" ")'));
  const esc=await ev(`const mal=[];for(const e of DEV_ESCENAS){const t=Date.now();
    if(!dpHaz(e.txt,()=>devEscena(e.id))){mal.push(e.id+': '+DP.dice.txt);continue;}
    const m=document.getElementById('main').innerText;
    if(G.screen!==e.va)mal.push(e.id+': acaba en '+G.screen);if(e.tab&&G.activeTab!==e.tab)mal.push(e.id+': pestaña '+G.activeTab);
    if(!m.trim())mal.push(e.id+': vacía');const r=m.match(/.{0,30}(\\bundefined\\b|\\bNaN\\b|\\[object |\\{\\{|\\$\\{).{0,20}/);if(r)mal.push(e.id+': texto roto «'+r[0]+'»');
    if(Date.now()-t>6000)mal.push(e.id+': tarda '+(Date.now()-t)+' ms');
    // Lo que se guarda y se vuelve a abrir es lo mismo
    if(!RACE_SCREENS.includes(G.screen)&&!/^(coachRace|modeSelect|byMenu)$/.test(G.screen)&&partidaViva()){const a=JSON.stringify(serializableState());devParaRelojes();if(!sanitizeState(migrateState(sanitizeState(JSON.parse(a)))))mal.push(e.id+': no se puede guardar y abrir');}
    devParaRelojes();}
    return JSON.stringify({n:DEV_ESCENAS.length,mal});`);
  {const x=JSON.parse(esc);di(!x.mal.length,`las ${x.n} escenas acaban donde prometen`,x.mal.join('\n      '));}
  const rec=await ev(`const d=DEV_RECIPES.filter(r=>{devNuevaDe(/^cn_/.test(r.id)?'canicross':/^co/.test(r.id)?'coach':/^club_(red|elite|15)/.test(r.id)?'club':r.id==='expres3'?'expres':'clasico',1);DEV.storageFull=false;try{r.pasos();render();return /^(modeSelect|intro)$/.test(G.screen);}catch(e){r.err=e.message;return true;}finally{DEV.storageFull=false;devParaRelojes();}});return d.map(r=>r.id+' '+(r.err||'en la portada')).join(' · ');`);
  di(!rec,'las situaciones de versiones anteriores se preparan',rec);
  di(!(await ev(`return DEV_SESIONES.flatMap(s=>s.items).filter(i=>i.e&&!DEV_ESCENAS.some(e=>e.id===i.e)).map(i=>i.e).join(' ')`)),'cada «Llévame» de las sesiones lleva a una escena que existe');

  console.log('\nLogros y eventos');
  const lo=await ev(`const mal=[];for(const a of ACHIEVEMENTS){try{devCallado(()=>{devNueva('medio');devCumple(a.id);});}catch(e){mal.push(a.id+': '+e.message);}}return mal.join('\\n      ');`);
  di(!lo,'los logros se cumplen y saltan solos',lo);
  const evs=await ev(`const mal=[];for(const e of devEventos()){try{devCallado(()=>{devSacaEvento(e.gid,e.id);render();});if(!DEV_SACA[e.gid].contesta)continue;const q=devEventoQueSale();
    if(!q){const x=devCnPool().find(y=>y.id===e.id);if(e.gid!=='cn'||x.decision)mal.push(e.gid+' '+e.id+': no se ve');continue;}
    devCompara().forEach((r,i)=>{if(r.error)mal.push(e.gid+' '+e.id+', opción '+(i+1)+': '+r.error);});}catch(x){mal.push(e.gid+' '+e.id+': '+x.message);}}return JSON.stringify([devEventos().length,mal]);`);
  {const [n,m]=JSON.parse(evs);di(!m.length,`los ${n} eventos salen y se contestan`,m.join('\n      '));}

  console.log('\nMandos');
  for(const m of ['clasico','expres','coach','club','canicross','ultratrail','protectora'])for(const fin of ['ganar','perder']){
    const r=await ev(`try{devCallado(()=>{devAModo('${m}',1);devPasaTemporadas(2,'${fin}');});return devAnio()>=3?'':'año '+devAnio();}catch(e){return e.message;}`);di(!r,`${m}: dos temporadas (${fin})`,r);}
  const man=await ev(`const mal=[];for(const m of Object.keys(DEV_MODO_NUEVO)){if(m==='club'||m==='protectora')continue;const va=(t,f,ok)=>{devParaRelojes();devCallado(()=>devAModo(m,1));for(const k in G)delete G[k];Object.assign(G,freshState());devAModo(m,1);
      if(!dpHaz(t,f))mal.push(m+' · '+t+': '+DP.dice.txt);else if(!ok())mal.push(m+' · '+t+': no lo ha hecho ('+G.screen+')');};
    const gana={clasico:()=>G._raceResult?.pos===1,expres:()=>G._raceResult?.pos===1,coach:()=>G.coachRaceResults.at(-1)?.pos===1,canicross:()=>G.cnRaceResults.at(-1)?.pos===1,ultratrail:()=>ultraCarrera().fin.pos===1,ultra:()=>ultraCarrera().fin.pos===1,backyard:()=>G.by.result?.kind==='gana'}[m];
    va('ganar',()=>{devACarrera();devAcabaEn(1);},gana);
    va('no terminar',()=>devNoTermina(),()=>/Result|PostRace|utFin|byEnd/.test(G.screen));
    if(m!=='backyard'){va('acabar 5.º',()=>{devACarrera();devAcabaEn(5);},()=>[G._raceResult?.pos,G.coachRaceResults?.at(-1)?.pos,G.cnRaceResults?.at(-1)?.pos,ultraCarrera()?.fin?.pos].includes(5));
      va('ponerse 1.º y luego último',()=>{devACarrera();while(devPuesto()&&!(G.seg>0||G.coachRaceAnimIdx>1||G.cnRaceState?.currentSeg>0||ultraCarrera()?.bloque>0)){if(m==='coach'){G.coachRaceAnimIdx=2;break;}devCallado(devPaso);if(!devPuesto())devACarrera();}
        devPonPuesto(1);const a=devPuesto().pos;devPonPuesto(999);const b=devPuesto();if(a!==1||b.pos!==b.total)throw new Error('se queda '+a+'.º y '+b.pos+'.º de '+b.total);},()=>true);}
    for(const l of (devAModo(m,1),devLesiones()))va('lesión '+l.txt,()=>devLesiona(l.id),()=>true);}
    devParaRelojes();return mal.join('\\n      ');`);
  di(!man,'ganar, no terminar, acabar 5.º, cambiar de puesto y lesionarse, en todos los modos',man);
  const cam=await ev(`const mal=[];let n=0;for(const m of Object.keys(DEV_MODO_NUEVO)){devAModo(m,1);if(m!=='protectora'&&m!=='club')try{devCallado(()=>devACarrera());}catch(e){mal.push(m+' '+e.message);}
    for(const f of devCampos()){n++;const v=f.tipo==='sel'?f.opts().at(-1)[0]:f.tipo==='bool'?true:f.tipo==='txt'?'Nuevo':Math.max(f.min??-50,Math.min(f.max??5000,37));
      if(!dpHaz(f.k,()=>devEdita(f,String(v))))mal.push(m+' '+f.k+': '+DP.dice.txt);else if(String(devLee(f))!==String(v)&&f.k!=='gameMode'&&!devCampos().every(x=>x.k!==f.k))mal.push(m+' '+f.k+': queda '+devLee(f)+', no '+v);if(f.k==='gameMode')G.gameMode='medio';}devParaRelojes();}
    return JSON.stringify([n,mal]);`);
  {const [n,m]=JSON.parse(cam);di(!m.length,`los ${n} campos se editan y se quedan`,m.join('\n      '));}

  console.log('\nÓrdenes escritas');
  await ev("devAModo('clasico',1);devCallado(()=>devACarrera());devCallado(()=>devAvanza(()=>G.screen==='segment'&&G.seg>=1));render();dpTab('ahora')");
  const orden=async(t,ok)=>{await ev("document.getElementById('dp-q').focus()");await p.cmd('Input.insertText',{text:t});await tecla('Enter');await espera(120);di(await ev(`return !DP.dice.mal&&!!(${ok})`),`«${t}»`,await ev("return DP.dice.txt+' · '+G.screen"));};
  await orden('5.000 km',"G.totalCareerKm===5000&&G.unlockedAchievements.includes('distance_5000')&&DP.hist[0].logros.length>=6");
  await orden('subida 90','G.runner.stats.subida===90');
  await orden('sube 5 la bajada',"DP.hist[0].lista.some(x=>x.txt==='Bajada')");
  await orden('ponme primero','devPuesto().pos===1');
  await orden('tormenta',"G.midRaceEvent?.id==='storm'");
  await orden('tendinitis',"G.injuryType==='tendinitis'");
  await orden('cúrame','!G.injuryType');
  await orden('dinero 3000','G.money===3000');
  await orden('ganar','G._raceResult?.pos===1');
  await orden('pasa 2 temporadas','G.year===3');
  await orden('canicross temporada 5',"devModo()==='canicross'&&G.cnSeason===5");
  await orden('vínculo 20','cnActiveDog().bond===20');
  await orden('la crisis de deuda',"G.screen==='debtCrisis'");
  await orden('logro fair play',"G.unlockedAchievements.includes('fair_play')");
  await orden('deshaz','DP.dice.txt.startsWith("Deshecho")');
  await ev("document.getElementById('dp-q').focus()");await p.cmd('Input.insertText',{text:'xqzt 12'});await tecla('Enter');di(await ev('return DP.dice.mal'),'lo que no entiende, lo dice');

  console.log('\nGuardar, volver y pintar');
  const pin=await ev(`const mal=[];for(const m of ['medio','coach','club','canicross','ultratrail','backyard'].concat('')){if(m)devNueva(m);else{for(const k in G)delete G[k];Object.assign(G,freshState());}if(m==='protectora')devPrNueva();render();
    for(const [t] of DP_TABS){dpTab(t);const b=document.getElementById(t==='avanzado'?'dev-body':'dp-body').innerText;if(!b.trim()||/ha fallado|Error al pintar|\\bundefined\\b|\\bNaN\\b|\\[object /.test(b))mal.push((m||'portada')+' '+t+': '+(b.match(/.{0,40}(ha fallado|Error al pintar|undefined|NaN|\\[object).{0,80}/)||['vacía'])[0]);}
    if(m==='medio')for(const x of DEV_TABS){dpTab('avanzado');devSetTab(x.id);if(/Error al pintar/.test(document.getElementById('dev-body').innerText))mal.push('avanzado '+x.id);}}
    dpTab('ahora');return mal.join('\\n      ');`);
  di(!pin,'todas las pestañas se pintan en todos los modos',pin);
  const cop=await ev(`devAModo('coach',2);G.coachReputation=77;const n=devCopiaGuarda('Mi prueba');devNueva('club');devCopiaAbre(devCopias()[0].id);if(devModo()!=='coach'||G.coachReputation!==77)return 'no se abre igual';devCopiaRenombra(devCopias()[0].id,'Otra');if(devCopias()[0].nombre!=='Otra')return 'no cambia el nombre';
    const antes=devFlat(G);if(dpHaz('fallo',()=>{G.coachReputation=1;throw new Error('a propósito');}))return 'un fallo pasa por bueno';if(devDiffList(antes,devFlat(G)).length)return 'un fallo deja la partida a medias';return '';`);
  di(!cop,'una copia con nombre se guarda, se abre y se renombra; un fallo no deja nada a medias',cop);
  const des=await ev('return __f()');di(des===antes,'con la copia abierta no se ha escrito nada en tus partidas ni en tus logros',`antes ${antes.length} caracteres, ahora ${des.length}`);
  const vu=await ev("devCopiaVuelve();render();return G.runner.name+' '+G._saveSlot+' '+G.workByQuarter[1]+' '+devCopias().length+' '+DEVC.on");di(vu==='De verdad 1 60 1 false','«Volver a la mía» deja tu partida como estaba',vu);
  await ev("dpHaz('x',()=>devAModo('clasico',1));const n=devCopiaARanura();if(!LS.get('save_slot_0'))throw new Error('no está');");di(await ev("devCopiaVuelve();return !!LS.get('save_slot_0')&&loadFromSlot(1)?.state?.runner?.name==='De verdad'"),'pasar la copia a una ranura no pisa ninguna');
  // Recargar con una copia abierta: la última se puede recuperar
  await ev("dpHaz('x',()=>devAModo('canicross',1));G.cnMoney=1234;devCopiaUltima();");await p.cmd('Page.reload',{});await espera(1500);
  for(let i=0;i<50&&!await ev("return typeof dpInit==='function'&&typeof DEV==='object'&&DEV.mounted");i++)await espera(100);
  di(await ev("const sin=!DEVC.on;devCopiaAbre('ultima');render();return sin&&G.cnMoney===1234&&devModo()==='canicross'"),'al recargar, «Lo último que hiciste» sigue ahí');
  di(!errores.length,'sin errores de JavaScript',[...new Set(errores)].slice(0,6).join('\n      '));
}catch(e){di(false,'la prueba no ha podido acabar',e.stack);}
await ch.cierra();console.log(mal?`\n❌ FALLOS: ${mal}`:'\n✅ PANEL OK');process.exit(mal?1:0);
