// npm run escena — la carrera dibujada, en Chrome de verdad (un par de minutos): corre enteras las carreras del juego viendo cada tramo,
// en la vista, en el mapa y con la ruta entera, y mira que dibujar no cambie la partida, que lo que se ve acabe donde
// dice el juego y que nada se quede a medias al tocar otra cosa.     FOTOS=<carpeta> guarda capturas
import fs from 'node:fs';import path from 'node:path';import {abreChrome,espera} from './chrome.mjs';
let bien=0,mal=0;const t=(n,ok,x='')=>{ok?bien++:mal++;console.log(`  ${ok?'✓':'✗'} ${n}${ok||x===''?'':'  → '+x}`);};
const chrome=await abreChrome(),errores=[];
async function abre(o){
  const p=await chrome.pagina({antes:async(cmd,on)=>{await cmd('Runtime.enable');on(d=>{if(d.method==='Runtime.exceptionThrown')errores.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);});},...o});
  const ev=async js=>{const r=await p.cmd('Runtime.evaluate',{expression:`(async()=>{${js}})()`,awaitPromise:true,returnByValue:true},120000);if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const foto=async n=>{if(!process.env.FOTOS)return;const s=await p.cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(process.env.FOTOS,n+'.png'),Buffer.from(s.data,'base64'));};
  await ev(`window.duerme=ms=>new Promise(r=>setTimeout(r,ms));window.b=q=>document.querySelector(q);
    window.sale=(id,o={})=>{G=freshState();G._saveSlot=0;G.gameMode='medio';G.runner.name='Ane';G.money=5000;const r=buscaCarrera(id);G.runner.specialty=Object.keys(SPEC_RACES).find(k=>SPEC_RACES[k].some(x=>x.id===id))||'todoterreno';G.selectedRaces=[{...r},{...RACES_DB[11]}];Object.assign(G,o);initRace();G.startStrategy='equilibrado';G.screen='segment';render();};
    window.sinSucesos=()=>{window._chk=window._chk||checkMidRaceEvents;checkMidRaceEvents=()=>null;checkSegInjury=()=>({descentFall:false,midRaceInjury:null});};
    window.serie=()=>JSON.stringify(serializableState());window.acabe=async()=>{for(let i=0;i<120&&ESCENA.corriendo();i++)await duerme(50);};`);
  return {...p,ev,foto};
}

console.log('\n── Las carreras del juego, dibujadas ──');
{
  const {ev,foto,cierra}=await abre({alto:780});
  const ids=JSON.parse(await ev(`return JSON.stringify([...RACES_DB,...Object.values(SPEC_RACES).flat(),EXCLUSIVE_CLUB_RACE].map(r=>r.id))`)),fallos=[];
  for(const id of ids){
    const r=await ev(`sinSucesos();sale('${id}');const a=serie();const m=[];
      for(const f of ['cambia','entera','cambia','entera']){ESCENA[f]();await duerme(260);}
      const h=b('.esc canvas').getContext('2d').getImageData(200,200,1,1).data;if(!h[3])m.push('lienzo vacío');
      if(serie()!==a)m.push('dibujar cambia la partida');
      if(document.documentElement.scrollWidth>innerWidth)m.push('se sale de ancho');
      const g=b('.pace-grid').getBoundingClientRect().bottom,n=b('#tab-nav').getBoundingClientRect().top;if(g>n+1)m.push('los ritmos quedan tapados '+Math.round(g-n));
      return m.join(' · ');`);
    if(r)fallos.push(id+': '+r);await foto('carrera-'+id);
  }
  t(`las ${ids.length} se ven, no cambian la partida y dejan los cuatro ritmos a la vista`,!fallos.length,fallos.join('\n      '));

  const r=JSON.parse(await ev(`sinSucesos();sale('diciembre');const m=[],pos=[];let n=0;
    while(G.screen!=='raceResult'&&n++<20){
      if(G.screen==='aid'){confirmAid();continue;}
      const seg=G.seg;b('.pace[data-p=push]').click();
      if(!ESCENA.corriendo())m.push('no corre en '+seg);if(G.seg!==seg+1)m.push('no avanza');
      if([...document.querySelectorAll('.pace')].some(x=>!x.disabled))m.push('se puede pulsar mientras corre');
      await duerme(400);if(b('.finish-time,.pz-franja'))m.push('enseña el final antes de tiempo');
      await acabe();if(ESCENA.corriendo())m.push('no acaba');
      if(G.screen!=='raceResult'){const p=parseInt(b('.esc-puesto').textContent),c=computeLiveClass().findIndex(x=>x.me)+1;if(p!==c)m.push('puesto '+p+' y es '+c);}
    }
    return JSON.stringify({m,fin:G.screen,franja:!!b('.pz-franja')});`));
  t('una entera, tramo a tramo: corre, no cuenta el final antes y el puesto es el del juego',!r.m.length&&r.fin==='raceResult'&&r.franja,JSON.stringify(r));

  t('tocar el dibujo salta al final del tramo',await ev(`sinSucesos();sale('julio');b('.pace[data-p=steady]').click();await duerme(150);const c=ESCENA.corriendo();b('.esc canvas').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:100,clientY:100,pointerId:1}));return c&&!ESCENA.corriendo()&&!b('.pace').disabled`));
  t('cambiar de pestaña a mitad de tramo no se queda a medias',await ev(`sale('julio');b('.pace[data-p=steady]').click();await duerme(150);switchTab('calendar');await duerme(300);const a=!ESCENA.corriendo()&&/Calendario/.test(b('#main').textContent);switchTab('game');await duerme(200);return a&&G.seg===1&&!!b('.esc canvas')&&!b('.pace').disabled`));
  t('los avisos del final esperan a que se vea',await ev(`sale('julio');b('.pace[data-p=steady]').click();const hay=()=>TOAST_QUEUE.some(x=>x.msg==='prueba')||b('#toast-notif')._cur?.msg==='prueba';showToast('prueba');const a=!hay();await acabe();return a&&hay()`));
  t('quien corre mirando el mapa sigue en el mapa en el tramo siguiente',await ev(`sinSucesos();sale('julio');ESCENA.cambia();b('.pace[data-p=steady]').click();await acabe();return /Vista/.test(b('.esc-botones').textContent)`));
  t('en la previa, el recorrido se mira tramo a tramo',await ev(`sale('julio');G.screen='preRace';render();const a=b('.esc-tramo b').textContent;ESCENA.tramo(1);const z=b('.esc-tramo b').textContent;return a==='Subida a los Siete Dientes'&&z==='Collado'`));
  t('desde el calendario se abre el recorrido, y Escape lo cierra',await ev(`G=freshState();G.gameMode='medio';G.runner.name='Ane';G.runner.specialty='fondista';G.screen='calendar';G.openQuarters={cal:[1],mid:[],tab:[]};render();b('.ver-recorrido').click();await duerme(300);const a=!!b('#recorrido-dentro canvas')&&document.getElementById('app').inert;document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return a&&!b('#recorrido-dentro canvas')&&!document.getElementById('app').inert`));
  t('y el mapa de España lleva todas las del año',await ev(`const c=b('.esp canvas');return c.width>300&&c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]===255`));
  await cierra();
}
console.log('\n── Con menos movimiento ──');
{
  const {ev,cierra}=await abre({alto:640,medios:[{name:'prefers-reduced-motion',value:'reduce'}]});
  t('el tramo se resuelve al momento',await ev(`sinSucesos();sale('julio');b('.pace[data-p=steady]').click();return !ESCENA.corriendo()&&G.seg===1&&!!b('.esc canvas')`));
  t('y el mapa sale entero a la primera',await ev(`ESCENA.cambia();await duerme(700);const d=b('.esc canvas').getContext('2d').getImageData(150,150,40,40).data,s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]);return s.size>6`));
  await cierra();
}
t('sin errores en la página',!errores.length,errores.slice(0,3).join('\n'));
await chrome.cierra();
console.log(`\n${mal?'❌ FALLOS: '+mal:'✅ LA ESCENA VA'}  (${bien} comprobaciones pasadas)`);process.exit(mal?1:0);
