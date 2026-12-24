// Jugador automático: pulsa botones al azar en Chrome (360 px) en todos los modos y avisa de errores,
// textos rotos (undefined, NaN, {{…}}), pantallas que se salen o que cambian la partida al pintarse y
// lo que se pierde al guardar y cargar. No juzga si el juego es divertido ni si está equilibrado.
//   npm run bot                                  todos los modos, 40 s cada uno (unos 5 min)
//   npm run bot -- 60 club,protectora 1,2,3      segundos · modos (- = todos) · semillas
// Variables: RECARGA=0 no recarga cada poco · VISTA=1 mide contraste y altura de botones · TEMA=dark
//            CHROME=<ruta> si no está en su sitio de siempre
// ATASCO: 60 pasos sin que cambie nada, con botones a la vista. SIN SALIDA: ni un botón que pulsar. Los dos
// son fallos: el de Club que se dio por falso hasta la v113 era RC-66 (con €1 de deuda no se podía decidir).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import os from 'node:os';import {fileURLToPath} from 'node:url';
const aqui=path.dirname(fileURLToPath(import.meta.url));
const raiz=path.resolve(aqui,'..','..');
const [segs='40',modosTxt='-',semTxt='1,2']=process.argv.slice(2);
const CHROME=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/opt/pw-browsers/chromium'].find(f=>fs.existsSync(f));
if(!CHROME){console.error('No encuentro Chrome: pon su ruta en CHROME');process.exit(1);}
const modos=modosTxt&&modosTxt!=='-'?modosTxt.split(','):['facil','medio','dificil','hardcore','expres','coach','club','canicross','backyard','ultratrail','ultra','protectora','vida'];
const TIPO={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(raiz,p);
  if(!f.startsWith(path.resolve(raiz))||!fs.existsSync(f)){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'content-type':TIPO[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const puerto=srv.address().port;
const perfil=path.join(os.tmpdir(),'trail-bot-'+process.pid);
const cr=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+perfil,'--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','about:blank'],{stdio:'ignore'});
const espera=ms=>new Promise(r=>setTimeout(r,ms));
let cdp;for(let i=0;i<60&&!cdp;i++){await espera(250);try{cdp=fs.readFileSync(path.join(perfil,'DevToolsActivePort'),'utf8').split('\n')[0].trim();}catch{}}
if(!cdp)throw new Error('Chrome no arranca');
const bot=fs.readFileSync(path.join(aqui,'jugador.js'),'utf8').trim().replace(/;$/,'');
async function corre(modo,semilla){
  // cada tanda en su propio contexto: localStorage limpio
  const ver=await (await fetch(`http://127.0.0.1:${cdp}/json/version`)).json();
  const ws=new WebSocket(ver.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let n=0;const pend=new Map();
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend.has(d.id)){const [a,b]=pend.get(d.id);pend.delete(d.id);d.error?b(new Error(JSON.stringify(d.error))):a(d.result);}};
  const cmd=(method,params={},sessionId,tope=30000)=>new Promise((a,b)=>{const id=++n;pend.set(id,[a,b]);ws.send(JSON.stringify({id,method,params,sessionId}));setTimeout(()=>{if(pend.has(id)){pend.delete(id);b(new Error('TOPE '+method));}},tope);});
  const {browserContextId}=await cmd('Target.createBrowserContext');
  const {targetId}=await cmd('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cmd('Target.attachToTarget',{targetId,flatten:true});
  try{
    await cmd('Page.enable',{},sessionId);
    await cmd('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true},sessionId);
    await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:process.env.TEMA||'light'}]},sessionId);await cmd('Page.navigate',{url:`http://127.0.0.1:${puerto}/`},sessionId);
    for(let i=0;i<80;i++){await espera(100);const r=await cmd('Runtime.evaluate',{expression:"document.readyState==='complete'&&typeof render==='function'&&typeof G==='object'"},sessionId);if(r.result.value===true)break;}
    const r=await cmd('Runtime.evaluate',{expression:`${bot}(${JSON.stringify({recarga:process.env.RECARGA!=='0',vista:!!process.env.VISTA,tema:process.env.TEMA||'light',modo,semilla,pasos:1e9,ms:Number(segs)*1000})})`,awaitPromise:true,returnByValue:true},sessionId,Number(segs)*1000+60000);
    if(r.exceptionDetails)return {modo,semilla,error:JSON.stringify(r.exceptionDetails).slice(0,800)};
    return JSON.parse(r.result.value);
  }catch(e){return {modo,semilla,error:String(e)};}
  finally{try{await cmd('Target.closeTarget',{targetId});}catch{}ws.close();}
}
const cola=[];for(const s of semTxt.split(',').map(Number))for(const m of modos)cola.push([m,s]);
const res=[];
await Promise.all([1,2,3,4].map(async()=>{while(cola.length){const [m,s]=cola.shift();const r=await corre(m,s);res.push(r);console.log(`${m}/${s}: ${r.error||`${r.pasos} pasos · ${r.partidas} partidas · año máx ${r.maxYear} · ${Object.keys(r.pantallas).length} pantallas · ${Object.keys(r.fallos).length} avisos`}`);}}));
const j={};for(const r of res)for(const [k,f] of Object.entries(r.fallos||{})){if(/^(MEMORIA NO GUARDADA|RECARGA CAMBIA)/.test(k)&&!process.env.TODO)continue;const x=j[k]||(j[k]={n:0,modos:new Set(),det:f.det,traza:f.traza});x.n+=f.n;x.modos.add(r.modo);}
console.log('\n=== AVISOS');for(const [k,x] of Object.entries(j).sort())console.log(`[${x.n}] ${k}  {${[...x.modos]}}\n      ${x.det.replace(/\n/g,' ⏎ ').slice(0,420)}\n      traza: ${x.traza.slice(-3).join('  ⇒  ')}`);
cr.kill();srv.close();await espera(800);try{fs.rmSync(perfil,{recursive:true,force:true});}catch{}
const grave=res.some(r=>r.error)||Object.keys(j).some(k=>/^(EXCEPCION|PROMESA|FATAL|TEXTO|VACIA|DESBORDA|ESTADO NaN|DINERO|PINTAR|GUARDAR|CARGAR|SE PIERDE|ATASCO|SIN SALIDA)/.test(k));
console.log(grave?'❌ HAY FALLOS':'✅ BOT OK');process.exit(grave?1:0);
