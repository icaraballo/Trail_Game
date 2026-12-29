// Jugador automático: pulsa botones al azar en Chrome (360 px) en todos los modos y avisa de errores,
// textos rotos (undefined, NaN, {{…}}), pantallas que se salen o que cambian la partida al pintarse y
// lo que se pierde al guardar y cargar. No juzga si el juego es divertido ni si está equilibrado.
//   npm run bot                                  todos los modos, 40 s cada uno (unos 5 min)
//   npm run bot -- 60 club,protectora 1,2,3      segundos · modos (- = todos) · semillas
// Variables: RECARGA=0 no recarga cada poco · VISTA=1 mide contraste y altura de botones · TEMA=dark
//            CHROME=<ruta> si no está en su sitio de siempre
// ATASCO: 60 pasos sin que cambie nada, con botones a la vista. SIN SALIDA: ni un botón que pulsar. Los dos
// son fallos: el de Club que se dio por falso hasta la v113 era RC-66 (con €1 de deuda no se podía decidir).
import fs from 'node:fs';import path from 'node:path';import {abreChrome,aqui} from './chrome.mjs';
const [segs='40',modosTxt='-',semTxt='1,2']=process.argv.slice(2);
const modos=modosTxt&&modosTxt!=='-'?modosTxt.split(','):['facil','medio','dificil','hardcore','expres','coach','club','canicross','backyard','ultratrail','ultra','protectora','vida'];
const chrome=await abreChrome();
const bot=fs.readFileSync(path.join(aqui,'jugador.js'),'utf8').trim().replace(/;$/,'');
async function corre(modo,semilla){
  let p;
  try{
    p=await chrome.pagina({medios:[{name:'prefers-color-scheme',value:process.env.TEMA||'light'},{name:'prefers-reduced-motion',value:'reduce'}]});
    const r=await p.cmd('Runtime.evaluate',{expression:`${bot}(${JSON.stringify({recarga:process.env.RECARGA!=='0',vista:!!process.env.VISTA,tema:process.env.TEMA||'light',modo,semilla,pasos:1e9,ms:Number(segs)*1000})})`,awaitPromise:true,returnByValue:true},Number(segs)*1000+60000);
    if(r.exceptionDetails)return {modo,semilla,error:JSON.stringify(r.exceptionDetails).slice(0,800)};
    return JSON.parse(r.result.value);
  }catch(e){return {modo,semilla,error:String(e)};}
  finally{if(p)await p.cierra();}
}
const cola=[];for(const s of semTxt.split(',').map(Number))for(const m of modos)cola.push([m,s]);
const res=[];
await Promise.all([1,2,3,4].map(async()=>{while(cola.length){const [m,s]=cola.shift();const r=await corre(m,s);res.push(r);console.log(`${m}/${s}: ${r.error||`${r.pasos} pasos · ${r.partidas} partidas · año máx ${r.maxYear} · ${Object.keys(r.pantallas).length} pantallas · ${Object.keys(r.fallos).length} avisos`}`);}}));
const j={};for(const r of res)for(const [k,f] of Object.entries(r.fallos||{})){if(/^(MEMORIA NO GUARDADA|RECARGA CAMBIA)/.test(k)&&!process.env.TODO)continue;const x=j[k]||(j[k]={n:0,modos:new Set(),det:f.det,traza:f.traza});x.n+=f.n;x.modos.add(r.modo);}
console.log('\n=== AVISOS');for(const [k,x] of Object.entries(j).sort())console.log(`[${x.n}] ${k}  {${[...x.modos]}}\n      ${x.det.replace(/\n/g,' ⏎ ').slice(0,420)}\n      traza: ${x.traza.slice(-3).join('  ⇒  ')}`);
await chrome.cierra();
const grave=res.some(r=>r.error)||Object.keys(j).some(k=>/^(EXCEPCION|PROMESA|FATAL|TEXTO|VACIA|DESBORDA|ESTADO NaN|DINERO|PINTAR|GUARDAR|CARGAR|SE PIERDE|ATASCO|SIN SALIDA|VENTANA DEL)/.test(k));
console.log(grave?'❌ HAY FALLOS':'✅ BOT OK');process.exit(grave?1:0);
