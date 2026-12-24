// Lo que no se ve (v124, tanda 10 de la revisión): las ventanas del juego, los relojes, lo que ocupa una partida y
// lo que cuentan los documentos. Lo que pide un navegador de verdad —foco, teclas, repintados— está en
// tests/bot/teclado.mjs (npm run teclado).
//   node tests/ventanas.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/ventanas.js   otra copia (para ver que lo viejo falla)
const fs=require('fs'),path=require('path');
const {build,scorer,domStub,semilla,sources,FILES}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','SAVE_KEY','SAVE_VERSION','NUM_SLOTS','MAX_IMPORT_CHARS','OPINION_FORM','CN_REV','PR_PROGRAMAS','serializableState','screenRoutes']);
const t=scorer();semilla(ctx,124);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const vacia=()=>{for(const k in mem)delete mem[k];};
const pinta=domStub(ctx),G=()=>T.getG(),avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.alert=x=>avisos.push(String(x));ctx.confirm=()=>true;
const caso=(n,f)=>{let ok=false,x='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;x=Array.isArray(r)?r[1]:'';}catch(e){x=e.message;}t(n,ok,ok?'':x);};
const src=sources(),leer=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/\r\n/g,'\n');
const juego=o=>{T.setG(Object.assign(T.freshState(),{gameMode:'medio',screen:'seasonStart',money:5000},o));G().runner.name='Ane';avisos.length=0;return G();};

console.log('\n── RC-193 · Las ventanas son del juego ──');
{
  const quedan=FILES.filter(f=>f!=='devmode.js').map(f=>[f,(src[f].replace(/\/\/.*$/gm,'').match(/(?<![\w.])(alert|confirm|prompt)\(/g)||[]).length]).filter(x=>x[1]);
  caso('ningún alert() ni confirm() del navegador',()=>[!quedan.length,quedan.map(x=>x.join(' ')).join(', ')]);
  caso('romper un contrato ya no lleva su propia ventana',()=>!/break-confirm-overlay/.test(src['render-clasico.js']));
  // Con la de verdad: nada pasa hasta que contestas
  const real=ctx.dialogosReales||{},banco=ctx.pregunta;ctx.pregunta=real.pregunta;
  caso('preguntar no hace nada todavía, «Cancelar» tampoco, y el sí vale para una vez',()=>{let n=0;const f=()=>{if(!ctx.permiso('x',{titulo:'¿Sí?'},f))return;n++;},v=[];
    f();v.push(n);ctx.cierraDialogo(false);v.push(n);f();ctx.cierraDialogo(true);v.push(n);f();ctx.cierraDialogo(false);v.push(n);return [v.join()==='0,0,1,1',v.join()];});
  caso('lanzar la marca: se paga al decir que sí',()=>{const g=juego({year:4});ctx.doLaunchBrand();const a=g.money;ctx.cierraDialogo(true);return [a===5000&&g.money===2500&&!!g.ownBrand,a+' '+g.money];});
  caso('volver al menú sin ranura: con «Cancelar» sigues donde estabas',()=>{juego({_saveSlot:null});ctx.backToMainMenu();ctx.cierraDialogo(false);return G().runner.name==='Ane';});
  caso('y con el sí, sales',()=>{juego({_saveSlot:null});ctx.backToMainMenu();ctx.cierraDialogo(true);return !G().runner.name;});
  caso('sin ranura libre, «Elegir ranura» te lleva a las partidas',()=>{for(let i=0;i<T.NUM_SLOTS;i++)mem[T.SAVE_KEY+i]='{"v":"x"}';T.setG(T.freshState());G().gameMode='medio';G().screen='modeSelect';
    ctx.confirmMode();const a=G().screen;ctx.cierraDialogo(false);vacia();return [a==='modeSelect'&&G().screen==='saveScreen',a+' '+G().screen];});
  ctx.pregunta=banco;
}

console.log('\n── RC-155 · Los relojes te esperan ──');
{
  let tic=null;const viejo={si:ctx.setInterval,ci:ctx.clearInterval};ctx.setInterval=f=>{tic=f;return 1;};ctx.clearInterval=()=>{tic=null;};
  const segundos=n=>{for(let i=0;i<n&&tic;i++)tic();};
  let resuelto=0;const res=ctx.resolveMidRaceEvent;ctx.resolveMidRaceEvent=()=>{resuelto++;};
  const evento=()=>{juego({gameMode:'expres',screen:'midRaceEvent',midRaceEvent:{id:'x',choices:[{id:'a'}]}});ctx.document.hidden=false;resuelto=0;ctx.startExpressTimer(0);};
  caso('Exprés no contesta por ti con el móvil a un lado',()=>{evento();ctx.document.hidden=true;segundos(30);return [resuelto===0&&G()._xpTimerVal===7,resuelto+' '+G()._xpTimerVal];});
  caso('y al volver, sigue donde iba',()=>{evento();segundos(1);ctx.document.hidden=true;segundos(30);ctx.document.hidden=false;segundos(2);const a=G()._xpTimerVal;segundos(4);return [a===4&&resuelto===1,a+' '+resuelto];});
  caso('empezar otra partida con el reloj en marcha no lo deja suelto',()=>{evento();for(const k of Object.keys(G()))delete G()[k];Object.assign(G(),T.freshState());ctx.clearExpressTimer();return tic===null;});
  ctx.resolveMidRaceEvent=res;
  caso('Backyard tenso: el corral no se acaba solo',()=>{T.setG(T.freshState());G().gameMode='backyard';ctx.byStart({corredor:'metronomo',dificultad:'local',tenso:true});ctx.bySalir('medio');ctx.byEntrarCorral();
    G().screen='byCorral';pinta(()=>T.screenRoutes().byCorral());const a=G().by.corral;ctx.document.hidden=true;segundos(60);const b=G().by.corral;ctx.document.hidden=false;segundos(1);return [a===b&&G().by.corral===a-1&&G().screen==='byCorral',a+' '+b+' '+G().screen];});
  caso('Entrenador: la carrera y la radio de tu atleta también esperan',()=>(src['coach.js'].match(/relojParado\(\)/g)||[]).length===2);
  ctx.setInterval=viejo.si;ctx.clearInterval=viejo.ci;ctx.document.hidden=false;
}

console.log('\n── RC-182 · Sesenta años de La Protectora ──');
{
  T.setG(T.freshState());const g=G();Object.assign(g,{gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,cnMoney:9999,cnSeason:9,followers:8000});g.runner.name='Ane';g.runner.age=46;
  const mio=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));Object.assign(mio,{retired:true,status:'casa',destiny:'casa'});ctx.prAbrir();
  const p=g.prote,mide=()=>JSON.stringify(T.serializableState()).length,peso={};let vuelven=0,perdido='';
  for(let m=0;m<59*12&&!p.fin;m++){
    g.cnMoney=9999;p.puerta.slice().forEach(d=>ctx.prAceptar(d.id));
    ctx.prAcogidos().forEach(d=>{const x=T.PR_PROGRAMAS.find(k=>k.cura===((d.avance[d.causa]||0)<60?d.causa:d.causa2||d.causa));if(x)ctx.prPrograma(d.id,x.id);});
    p.ofertas.slice().forEach(o=>ctx.prAdoptar(o.id));
    const pend=p.perros.filter(d=>d.vuelve).map(d=>d.id),antes=p.cont.devueltos;
    ctx.prCerrarMes();vuelven+=p.cont.devueltos-antes;
    pend.forEach(id=>{if(!p.perros.some(d=>d.id===id))perdido='podía volver '+id;});
    Object.values(g.cnRivals).forEach(r=>{if(r.prote&&!p.perros.some(d=>d.id===r.prote))perdido='corre '+r.dog;});
    ctx.prSeguir();if(p.evento){ctx.prEventoElegir(0);if(p.evento)ctx.prEventoElegir(1);}
    if(p.mes===4)peso[p.anio]=mide();
  }
  const ult=Number(Object.keys(peso).pop()),kb=n=>Math.round(n/1024)+' KB',colocados=p.cont.familia+p.cont.deporte;
  console.log(`    año 5: ${kb(peso[5])} · año 20: ${kb(peso[20])} · año 40: ${kb(peso[40])} · año ${ult}: ${kb(peso[ult])} · colocados ${colocados}, en la partida ${p.perros.length}`);
  caso('deja de crecer: al final ocupa poco más que en el año 20',()=>[ult>=58&&peso[ult]<peso[20]*1.35,ult+': '+kb(peso[ult])+' / '+kb(peso[20])]);
  caso('nadie que aún corra o pueda volver se borra',()=>[perdido===''&&vuelven>0,perdido+' '+vuelven]);
  caso('«Se fueron» sigue enseñando a los doce últimos',()=>p.perros.filter(d=>['familia','deporte'].includes(d.estado)).length>=12);
  caso('y las cuentas de siempre no cambian',()=>[colocados>300,colocados]);
  const txt=T.SAVE_VERSION+'::'+Buffer.from(JSON.stringify(T.serializableState())).toString('base64');
  caso('su copia se puede importar',()=>[ctx.importFromText(txt,2)===true,ctx.importFromText.lastError+' · '+kb(txt.length)]);
  caso('si un texto es demasiado largo, lo dice',()=>{const el=ctx.document.getElementById;ctx.document.getElementById=id=>id==='import-txt'?{value:'x'.repeat(T.MAX_IMPORT_CHARS+1)}:el(id);avisos.length=0;ctx.doImport(3);ctx.document.getElementById=el;return [/demasiado largo/.test(avisos.join()),avisos.join()];});
}

console.log('\n── RC-195 · La lista de partidas ──');
{
  vacia();juego({_saveSlot:0});ctx.saveToSlot(0,true);G().money=77;ctx.saveToSlot(1,true);
  let abre=0;const vieja=ctx.migrateState;ctx.migrateState=s=>{abre++;return vieja(s);};
  ctx.getAllSlots();const a=abre;for(let i=0;i<20;i++)ctx.getAllSlots();
  caso('repintarla no vuelve a abrir las partidas',()=>[a>0&&abre===a,a+' y luego '+abre]);
  caso('al guardar otra cosa, se entera',()=>{G().money=1234;ctx.saveToSlot(1,true);return ctx.getAllSlots()[1].data.state.money===1234;});
  caso('al borrar, también',()=>{ctx.deleteSlot(1);return ctx.getAllSlots()[1].info.kind==='empty';});
  caso('jugar con una no cambia lo que enseña la lista',()=>{ctx.loadSlot(0);G().money=1;G().runner.name='Otra';return ctx.getAllSlots()[0].data.state.runner.name==='Ane';});
  ctx.migrateState=vieja;
}

console.log('\n── RC-162, 185, 186 y 194 · La página y los documentos ──');
{
  const html=leer('index.html'),seg=leer('SECURITY.md'),readme=leer('README.md');
  const csp=(html.match(/connect-src ([^;]*);/)||[])[1]||'';
  caso('la página solo puede escribir al formulario de Opinar',()=>[csp===`'self' ${T.OPINION_FORM}`,csp]);
  caso('SECURITY.md cuenta lo de Opinar',()=>/Opinar/.test(seg)&&/formulario de Google/.test(seg.replace(/\s+/g,' '))&&!/no envía\s+nada/.test(seg));
  const faltan=['Clásico','Exprés','Entrenador','Club','Canicross','La Protectora','Ultratrail','Backyard'].filter(m=>!readme.includes(`| **${m}** |`));
  caso('el README nombra todos los modos, y ninguno en obras',()=>[!faltan.length&&!/En obras/i.test(readme),faltan.join()]);
  caso('las cuatro ventanas se anuncian como tales y están fuera de #app',()=>['tip-overlay','tut-overlay','dialogo-overlay','opinion'].every(id=>{const i=html.indexOf(`id="${id}"`);return i>html.indexOf('<div id="main"')&&/role="(alert)?dialog"/.test(html.slice(i,i+260));}));
  caso('los avisos cortos se leen en voz alta',()=>/id="toast-notif" role="status"/.test(html));
  caso('hay marco de foco, y se respeta el menos movimiento',()=>/\n:focus-visible\{outline:3px/.test(html)&&/prefers-reduced-motion:reduce/.test(html));
}
t.done('LO QUE NO SE VE, CUADRA');
