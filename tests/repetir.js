// Pulsar diez veces, irse y volver, guardar y recargar (v129): las dos pruebas que faltaban de RC-173.
// Pasea por los modos pulsando lo que pinta cada pantalla y, en cada una que pisa, prueba sobre una copia:
//   1 · REPETIR: pulsar el mismo botón diez veces. Si cada toque de más mejora algo y no cuesta nada, es una trampa.
//   2 · IRSE Y VOLVER: pulsar, salir de la pantalla, volver y pulsar otra vez. La misma regla (así era RC-51: descanso infinito).
//   3 · RECARGAR: guardar y abrir la partida deja la misma pantalla, con el mismo texto y las mismas cifras.
//   node tests/repetir.js [pasos] [semillas]
//   TG_JS=<copia de js/> node tests/repetir.js   otra copia (para ver que lo viejo falla)
// Es Node, sin relojes ni ratón: los modos que corren solos los cubre el jugador automático (npm run bot).
const vm=require('vm');
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','SAVE_KEY','RACE_SCREENS','PERSISTENT_UNDERSCORE_KEYS','LIFE_ATHLETE_POOL','CN_REV','serializableState']);
const t=scorer();ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const G=()=>T.getG(),pinta=domStub(ctx);
ctx.showToast=()=>{};ctx.alert=()=>{};ctx.confirm=()=>true;
const PASOS=+process.argv[2]||260,SEM=(process.argv[3]||'1,2').split(',').map(Number);

// Pantallas de paso: al abrir la partida se vuelve a la de antes, sin perder nada (las cifras se miran igual)
const DE_PASO={utReco:'utObjetivos',utFase:'utHub',utTirada:'utHub',proteFicha:'proteHub'};
// Un formulario a medio rellenar puede volver en blanco
const BORRADOR=/^canicrossCreateDog$/;

// ── La partida, copiada y devuelta ─────
const copia=v=>{if(v===null||typeof v!=='object')return v;if(Array.isArray(v))return v.map(copia);const o={};for(const k in v)o[k]=copia(v[k]);return o;};
const foto=()=>({g:copia(G()),m:{...mem}});
const vuelve=f=>{T.setG(copia(f.g));for(const k in mem)delete mem[k];Object.assign(mem,f.m);};
const html=()=>pinta(()=>ctx.render());
const sano=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const plano=h=>h.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
// Lo que se puede pulsar: qué hace y qué pone
const botones=h=>[...h.matchAll(/<(\w+)\b([^>]*?)\sonclick="([^"]*)"([^>]*)>/g)].filter(m=>!/\bdisabled\b/.test(m[2]+m[4])).map(m=>({haz:sano(m[3]),txt:plano(h.slice(m.index+m[0].length,m.index+m[0].length+400)).slice(0,60)}));
const NO=/this\.|event|document\.|location|openSaveScreen|abrirOpinion|showPrivacy|backToMainMenu|confirmDelete|copyExport|doImport|startNewInSlot|showTip|showTutorial|dev[A-Z]/;
const pulsa=b=>{try{vm.runInContext(b.haz,ctx);return true;}catch(e){return false;}};

// ── Lo que vale algo ───────────────────
// Más es mejor en unas y menos en otras. Se suman por nombre en toda la partida.
const BUENO=/^(money|presupuesto|cnMoney|coachMoney|coachEarnings|dinero|followers|coachReputation|reputacion|coachTrust|trust|bond|health|energy|hydration|legs|energia|piernas|animo|corral|socios|cohesion|resistencia|velocidad|subida|bajada|nutricion|mental|vel|est|res|fuerza|obediencia)$/;
const MALO=/^(bodyLoad|coachBodyLoad|fatigue|fatiga|carga|debt|deuda|ranking|semanasRecuperacion)$/;
// No es un recurso: tablas de previsión y lo que ya pasó
const FUERA=/^(raceResults|careerHistory|careerRaceHistory|seasonDiary|rivalFichas|rivals|selectedRaces|nemesisLog|achievementMeta|coachRoster|coachPool|cost|statBonus|sponsors|clubSponsors|rivalClubs|_raceResult|raceModifiers|pendingEvent|pendingSponsorEvent|monthlyEvents|coachAthleteHistory|baseStats)$/;
function valores(o,ruta='',out={},prof=0){
  if(!o||typeof o!=='object'||prof>7)return out;
  for(const k in o){if(FUERA.test(k))continue;const v=o[k];
    if(typeof v==='number'){if(BUENO.test(k))out[ruta+k]=v;else if(MALO.test(k))out[ruta+k]=-v;}
    else if(v&&typeof v==='object')valores(v,ruta+k+'.',out,prof+1);}
  return out;
}
// Lo que se gasta aunque no sea dinero: horas, días, plazas, avance del calendario
const avance=()=>{const g=G();return [g.screen,g.year,g.seg,g.currentRaceIdx,g.currentQuarter,g.coachSeason,g.cnSeason,g.clubModeData?.temporada,g.ut?.temporada,g.ut?.semana,g.prote?.mes,g.prote?.anio,g.prote?.semana].join('|');};
const mejora=(a,b)=>{let sube=[],baja=false;for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=(b[k]??0)-(a[k]??0);if(!(k in a)||!(k in b))continue;if(d>1e-9)sube.push(k);else if(d<-1e-9)baja=true;}return sube.length&&!baja?sube:null;};

const trampas=new Map(),recargas=new Map(),rotos=new Map(),pisadas=new Set();let probados=0,idas=0,recs=0;
const apunta=(M,k,x)=>{if(!M.has(k))M.set(k,x);};

function repite(b,f){
  vuelve(f);if(!pulsa(b))return;const donde=avance();html();
  if(!botones(html()).some(x=>x.haz===b.haz))return;   // ya no está: se gasta
  probados++;let gratis=0,que=null,pasos=0;
  for(let i=0;i<9;i++){const a=valores(G());if(!pulsa(b)||avance()!==donde)break;pasos++;const m=mejora(a,valores(G()));if(m){gratis++;que=m;}
    if(!botones(html()).some(x=>x.haz===b.haz))break;}
  // un interruptor mejora y empeora por turnos; una trampa mejora casi siempre
  if(pasos>=4&&gratis>=pasos-1)apunta(trampas,`${f.g.screen} · «${b.txt.slice(0,40)}» repetido`,que.slice(0,3).join(', '));
}
function vayVuelve(b,f){
  vuelve(f);const sc=G().screen;if(!pulsa(b)||G().screen!==sc)return;
  let v0=valores(G()),gratis=0,vueltas=0,que=null;
  for(let i=0;i<3;i++){
    const h=html(),sal=botones(h).find(x=>/^←/.test(x.txt)&&!NO.test(x.haz));if(!sal)return;
    if(!pulsa(sal)||G().screen===sc)return;
    const f2=foto();let dentro=false;
    for(const x of botones(html()).filter(x=>!NO.test(x.haz)).slice(0,25)){vuelve(f2);if(pulsa(x)&&G().screen===sc){dentro=true;break;}}
    if(!dentro)return;
    const otra=botones(html()).find(x=>x.haz===b.haz);if(!otra)return;
    pulsa(otra);vueltas++;const v1=valores(G()),m=mejora(v0,v1);if(m){gratis++;que=m;}v0=v1;
  }
  idas++;if(gratis>=3)apunta(trampas,`${sc} · «${b.txt.slice(0,40)}» yéndose y volviendo`,que.slice(0,3).join(', '));
}
function recarga(f){
  vuelve(f);if(G()._saveSlot==null)return;const sc=G().screen;
  if(T.RACE_SCREENS.includes(sc)||/^coachRace$|Result$/.test(sc)||sc==='saveScreen')return;
  recs++;
  try{const antes=plano(html());ctx.autoSave();const v0=valores(T.serializableState());T.setG(T.freshState());ctx.loadSlot(0);
    const v1=valores(T.serializableState()),otras=Object.keys(v0).filter(k=>Math.abs((v1[k]??0)-v0[k])>1e-9);
    if(otras.length)apunta(recargas,`${sc}: cambian cifras`,otras.slice(0,4).join(', '));
    if(G().screen!==sc){if(G().screen!=='overlapHub'&&DE_PASO[sc]!==G().screen)apunta(recargas,`${sc} → ${G().screen}`,'');return;}
    const desp=plano(html());if(DE_PASO[sc]===G().screen||BORRADOR.test(sc))return;if(antes!==desp){let i=0;while(antes[i]===desp[i])i++;apunta(recargas,`${sc}: cambia el texto`,`«${antes.slice(Math.max(0,i-30),i+50)}» → «${desp.slice(Math.max(0,i-30),i+50)}»`);}
  }catch(e){apunta(rotos,sc+' al recargar',e.message);}
}

// ── El paseo ───────────────────────────
const MODOS=['facil','medio','hardcore','expres','coach','club','canicross','ultratrail','backyard','protectora','vida'];
function arranca(modo,s){
  for(const k in mem)delete mem[k];mem.unlocked=JSON.stringify({coach:true,club:true});
  T.setG(T.freshState());const g=G();g._saveSlot=0;g.gameMode=modo;
  if(modo==='protectora'){Object.assign(g,{gameMode:'canicross',canicrossMode:true,cnRev:T.CN_REV,followers:5000,cnMoney:700,cnSeason:9});g.runner.name='Bot';g.runner.age=47;
    const a=ctx.cnAddDog(ctx.cnInitDog('Txuri','husky'));Object.assign(a,{retired:true,status:'casa',destiny:'casa',retiredSeason:8,birthSeason:1});g.screen='canicrossEpilogo';return;}
  if(modo==='vida'){const n=x=>({...x,currentStats:{...x.baseStats}});Object.assign(g,{gameMode:'medio',carreraVida:true,lifecyclePhase:'overlap',year:12,money:9000,coachReputation:45,screen:'overlapHub',lifeAthlete:n(T.LIFE_ATHLETE_POOL[s%6])});g.runner.name='Bot';g.runner.age=42;return;}
  g.runner.name='Bot';ctx.confirmMode();if(!G().runner.name)G().runner.name='Bot';
}
const veces={};
for(const s of SEM)for(const modo of MODOS){
  semilla(ctx,s*100+MODOS.indexOf(modo));let r=s*7919+13;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff;};
  arranca(modo,s);let quieto=0,ult='';
  for(let p=0;p<PASOS;p++){
    let h;try{h=html();}catch(e){apunta(rotos,G().screen,e.message);arranca(modo,s);continue;}
    const sc=G().screen+(G().activeTab&&G().activeTab!=='game'?'/'+G().activeTab:''),k=modo+sc;pisadas.add(sc);veces[k]=(veces[k]||0)+1;
    const L=botones(h).filter(b=>!NO.test(b.haz));
    if(veces[k]<=3){const f=foto();recarga(f);
      const vistos=new Set();for(const b of L){const clase=b.haz.replace(/['"][^'"]*['"]|\d+/g,'#');if(vistos.has(clase)&&vistos.size>14||vistos.has(b.haz))continue;vistos.add(clase);vistos.add(b.haz);
        try{repite(b,f);vayVuelve(b,f);}catch(e){apunta(rotos,`${sc} · «${b.txt}»`,e.message);}}
      vuelve(f);}
    if(!L.length||quieto>25){arranca(modo,s+p);quieto=0;continue;}
    const w=L.map(b=>/retir|abandon|Dejar|colgar/i.test(b.txt)?0.05:/^←/.test(b.txt)?0.2:/→|Continuar|Empezar|Salir|Correr/.test(b.txt)?3:1);let x=rnd()*w.reduce((a,c)=>a+c,0),i=0;while((x-=w[i])>0&&i<L.length-1)i++;
    pulsa(L[i]);if(['modeSelect','saveScreen'].includes(G().screen)&&modo!=='protectora')arranca(modo,s+p);
    const firma=G().screen+h.length;quieto=firma===ult?quieto+1:0;ult=firma;
  }
}
const lista=M=>[...M].map(([k,v])=>'\n      '+k+(v?' → '+v:'')).join('');
console.log(`\n── ${pisadas.size} pantallas · ${probados} botones repetidos · ${idas} idas y vueltas · ${recs} recargas ──`);
t('se pasea de verdad: 60 pantallas o más', pisadas.size>=60&&probados>300&&recs>200, `${pisadas.size} · ${probados} · ${recs}`);
t('pulsar diez veces, o irse y volver, no regala nada', !trampas.size, lista(trampas));
t('guardar y recargar deja la pantalla como estaba', !recargas.size, lista(recargas));
t('ninguna pantalla se rompe por el camino', !rotos.size, lista(rotos));
t.done('REPETIR Y RECARGAR NO CAMBIAN NADA');
