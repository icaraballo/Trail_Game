// Lo común de las pruebas en Chrome: sirve el juego, abre Chrome sin ventana y da una página nueva, con su
// propio almacenamiento. Lo usan bot.mjs (el jugador automático) y teclado.mjs.
//   CHROME=<ruta> si no está en su sitio de siempre
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import os from 'node:os';import {fileURLToPath} from 'node:url';
export const aqui=path.dirname(fileURLToPath(import.meta.url));
const raiz=path.resolve(aqui,'..','..');
export const espera=ms=>new Promise(r=>setTimeout(r,ms));
const TIPO={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
export async function abreChrome(){
  const CHROME=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/opt/pw-browsers/chromium'].find(f=>fs.existsSync(f));
  if(!CHROME){console.error('No encuentro Chrome: pon su ruta en CHROME');process.exit(1);}
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(raiz,p);
    if(!f.startsWith(path.resolve(raiz))||!fs.existsSync(f)){r.writeHead(404);r.end();return;}
    r.writeHead(200,{'content-type':TIPO[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r);});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const puerto=srv.address().port;
  const perfil=path.join(os.tmpdir(),'trail-bot-'+process.pid);
  const cr=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+perfil,'--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','about:blank'],{stdio:'ignore'});
  let cdp;for(let i=0;i<60&&!cdp;i++){await espera(250);try{cdp=fs.readFileSync(path.join(perfil,'DevToolsActivePort'),'utf8').split('\n')[0].trim();}catch{}}
  if(!cdp)throw new Error('Chrome no arranca');
  // Devuelve {cmd, cierra}: cmd(método, parámetros, tope) habla con esa página
  async function pagina({ancho=360,alto=740,escala=1,medios=[],antes,ruta="/",movil=true}={}){
    const ver=await (await fetch(`http://127.0.0.1:${cdp}/json/version`)).json();
    const ws=new WebSocket(ver.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
    let n=0;const pend=new Map(),oye=[];
    ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend.has(d.id)){const [a,b]=pend.get(d.id);pend.delete(d.id);d.error?b(new Error(JSON.stringify(d.error))):a(d.result);}else if(d.method)oye.forEach(f=>f(d));};
    const manda=(method,params={},sessionId,tope=30000)=>new Promise((a,b)=>{const id=++n;pend.set(id,[a,b]);ws.send(JSON.stringify({id,method,params,sessionId}));setTimeout(()=>{if(pend.has(id)){pend.delete(id);b(new Error('TOPE '+method));}},tope);});
    const {browserContextId}=await manda('Target.createBrowserContext');
    const {targetId}=await manda('Target.createTarget',{url:'about:blank',browserContextId});
    const {sessionId}=await manda('Target.attachToTarget',{targetId,flatten:true});
    const cmd=(method,params,tope)=>manda(method,params,sessionId,tope);
    const cierra=async()=>{try{await manda('Target.closeTarget',{targetId});}catch{}ws.close();};
    try{
      await cmd('Page.enable');
      await cmd('Emulation.setDeviceMetricsOverride',{width:ancho,height:alto,deviceScaleFactor:escala,mobile:movil});
      await cmd('Emulation.setEmulatedMedia',{features:medios});
      if(antes)await antes(cmd,f=>oye.push(f));
      await cmd('Page.navigate',{url:`http://127.0.0.1:${puerto}${ruta}`});
      for(let i=0;i<80;i++){await espera(100);const r=await cmd('Runtime.evaluate',{expression:"document.readyState==='complete'&&typeof render==='function'&&typeof G==='object'"});if(r.result.value===true)break;}
    }catch(e){await cierra();throw e;}
    return {cmd,cierra};
  }
  const cierra=async()=>{cr.kill();srv.close();await espera(800);try{fs.rmSync(perfil,{recursive:true,force:true});}catch{}};
  return {pagina,cierra};
}
