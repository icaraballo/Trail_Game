// Contrato de datos (v114, RC-173): todo lo que se escribe, alguien lo lee; y todo lo que se lee, alguien
// lo escribe. Es la familia de fallo más repetida del juego: un botón o una tabla promete algo y no hay
// código detrás («patrocinio garantizado», «protección si empeora el tiempo»…).
//   node tests/contrato.js
// Mira tres cosas, con el código ya interpretado (acorn), no con búsquedas de texto:
//   1 · campos de la partida (G.x) que se escriben y nadie lee
//   2 · campos de la partida que se leen y nadie escribe
//   3 · claves de las tablas de datos (constants.js y demás) que nadie lee por su nombre
// Lo que ya se sabe está en PENDIENTE con su RC: no rompe. Lo nuevo, sí. Y si uno de la lista se
// arregla, la prueba pide quitarlo: así la lista nunca miente.
const acorn=require('acorn');
const {sources,scorer,FILES}=require('./_bundle');
const t=scorer();

const PENDIENTE={
  escritos:{
    cnRev:'bien: lo lee save.js para saber si la partida es del Canicross de antes',
    debtSeasons:'resto, se puede borrar',_xpTimerDefault:'resto',_xpTimerExpiredCareer:'resto',
    trainingHoursPerWeek:'resto',lifeAthleteOfferCount:'resto',
  },
  leidos:{
    vacDaysTotal:'bien: es un tope fijo',cnHoursTotal:'bien: es un tope fijo',
    _sponsorRenewals:'RC-33',_xpAllTimedInARace:'RC-33',_xpPerfectTimedRace:'RC-33',_xpNoAnswerRace:'RC-33',
  },
  claves:{
    'CIRCUITS_DB.unlockElite':'RC-35','CIRCUITS_DB.followerBonus':'RC-35',
    'MONTHLY_EVENTS_POOL.unlockRace':'RC-85','COACH_MID_RACE_EVENTS.energyBoost':'RC-114',
    'CLUB_ROLES.crewBonus':'idea: roles con personalidad','CLUB_ROLES.dnfShield':'idea: roles con personalidad',
    'CLUB_LEVELS.sociosMin':'resto (RC-67)','CLUB_LEVELS.presupuestoBase':'resto (RC-67)',
    'COACH_SEASON_OBJECTIVES.checkAll':'resto: copia vieja','PRE_RACE_NUTRITION.reqNutSponsor':'resto','AID_OPTIONS.col':'resto',
    'CLASSIC_MID_RACE_EVENTS.val':'bien: lo pinta el panel de desarrollo',
  },
};
// Tablas cuyas claves de dentro son ids que se leen con una variable (PESOS[causa], FRASES[persona]…)
const POR_VARIABLE=['COACH_POST_RACE_DIALOGUES','CN_BEHAVIOURS','PR_CASOS','UT_MONTAR'];

const JUEGO=FILES.filter(f=>f!=='devmode.js'),src=sources(),ast={};
for(const f of JUEGO){src[f]=src[f].replace(/\r\n/g,'\n');ast[f]=acorn.parse(src[f],{ecmaVersion:2022,sourceType:'script',locations:true});}
function walk(n,cb,p=null,k=null,anc=[]){
  if(!n||typeof n.type!=='string'||cb(n,p,k,anc)===false)return;
  const a=[...anc,n];
  for(const q of Object.keys(n)){if(q==='loc'||q==='type')continue;const v=n[q];
    if(Array.isArray(v))v.forEach(c=>c&&typeof c.type==='string'&&walk(c,cb,n,q,a));
    else if(v&&typeof v.type==='string')walk(v,cb,n,q,a);}
}
const mete=(M,k,v)=>{(M.get(k)||M.set(k,[]).get(k)).push(v);};
const nombre=n=>!n.computed?n.property.name:n.property.type==='Literal'?String(n.property.value):null;

// ── Lecturas y escrituras de G.x ───────
const lee=new Map(),escribe=new Map(),declarados=new Set();
// save.js y freshState() nombran todos los campos: guardarlos o declararlos no es usarlos
let fs0=null;for(const s of ast['state.js'].body)if(s.type==='FunctionDeclaration'&&s.id.name==='freshState')fs0=s;
walk(fs0,n=>{if(n.type==='Property'&&!n.computed)declarados.add(n.key.name||String(n.key.value));});
const CREA=/^(push|unshift|splice)$/;
for(const f of JUEGO){if(f==='save.js')continue;
  walk(ast[f],(n,p,k,anc)=>{
    const en=()=>f+':'+n.loc.start.line;
    if(n.type==='MemberExpression'&&n.object.type==='Identifier'&&n.object.name==='G'){
      const c=nombre(n);if(c==null)return;
      if(p.type==='AssignmentExpression'&&k==='left'||p.type==='UpdateExpression'){mete(escribe,c,en());return;}
      // G.x=(G.x||0)+1 se lee a sí mismo: no cuenta como lectura
      if(anc.some(a=>a.type==='AssignmentExpression'&&a.left.type==='MemberExpression'&&a.left.object.name==='G'&&nombre(a.left)===c)){mete(escribe,c,en());return;}
      const abuelo=anc[anc.length-2];
      if(p.type==='MemberExpression'&&k==='object'){
        if(abuelo?.type==='AssignmentExpression'&&abuelo.left===p){mete(escribe,c,en());return;}
        if(abuelo?.type==='CallExpression'&&abuelo.callee===p&&CREA.test(p.property.name||'')){mete(escribe,c,en());return;}
      }
      // if(!G.x)G.x=[] tampoco
      if(p.type==='UnaryExpression'&&abuelo?.type==='IfStatement'&&new RegExp('^\{?\s*G\.'+c.replace('$','\$')+'=').test(src[f].slice(abuelo.consequent.start,abuelo.consequent.end)))return;
      mete(lee,c,en());return;
    }
    // Los onclick son texto: G.x= escribe y G.x lee
    const s=n.type==='TemplateElement'?n.value.cooked:n.type==='Literal'&&typeof n.value==='string'?n.value:null;
    if(s)for(const m of s.matchAll(/\bG\.([A-Za-z_]\w*)(\s*=(?!=))?/g))mete(m[2]?escribe:lee,m[1],en());
    // ['a','b'].forEach(k=>G[k]=…): los nombres sueltos en una lista cuentan como las dos cosas
    if(s&&p.type==='ArrayExpression'&&declarados.has(s)){mete(lee,s,en());mete(escribe,s,en());}
    // Object.assign(G,{x:…})
    if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.property.name==='assign'&&n.arguments[0]?.name==='G')
      n.arguments.slice(1).forEach(a=>a.type==='ObjectExpression'&&a.properties.forEach(q=>q.key&&mete(escribe,q.key.name||String(q.key.value),en())));
  });}

// ── Claves de las tablas ───────────────
const leidas=new Set(),claves=new Map();
for(const f of JUEGO)walk(ast[f],(n,p,k)=>{
  if(n.type==='MemberExpression'){const c=nombre(n);if(c!=null&&!(p.type==='AssignmentExpression'&&k==='left'&&p.operator==='='))leidas.add(c);}
  if(n.type==='ObjectPattern')n.properties.forEach(q=>q.key&&leidas.add(q.key.name||String(q.key.value)));
  if(n.type==='TemplateElement')for(const m of n.value.cooked.matchAll(/\.([A-Za-z_]\w*)/g))leidas.add(m[1]);
});
// Tabla: una constante de nivel raíz cuyos elementos comparten claves. Lo que se recorre por clave
// (Object.keys, TABLA[id]) son ids, no campos: se miran solo los objetos que están dentro de otro.
for(const f of JUEGO)for(const s of ast[f].body){if(s.type!=='VariableDeclaration')continue;
  for(const d of s.declarations){if(!d.init||d.id.type!=='Identifier'||!/^[A-Z][A-Z0-9_]+$/.test(d.id.name))continue;
    walk(d.init,(n,p,k,anc)=>{
      if(/Function/.test(n.type))return false;
      if(n.type!=='ObjectExpression'||!anc.some(a=>a.type==='ArrayExpression'||a.type==='ObjectExpression'))return;
      n.properties.forEach(q=>{if(q.type==='Property'&&!q.computed){const c=q.key.name||String(q.key.value),id=d.id.name+'.'+c;if(!claves.has(id))claves.set(id,{c,en:f+':'+q.loc.start.line});}});
    });}}

// ── Comparar con la lista ──────────────
function compara(titulo,hallados,lista){
  console.log('\n── '+titulo+' ──');
  const nuevos=[...hallados].filter(([k])=>!(k in lista)),caducos=Object.keys(lista).filter(k=>!hallados.has(k));
  t('ninguno nuevo ('+Object.keys(lista).length+' conocidos)',nuevos.length===0,nuevos.map(([k,v])=>k+' ('+v+')').join(' · '));
  t('la lista de conocidos está al día',caducos.length===0,'ya están arreglados, quítalos: '+caducos.join(', '));
}
const todos=new Set([...lee.keys(),...escribe.keys()]);
compara('Se escriben y nadie los lee',new Map([...todos].filter(k=>escribe.has(k)&&!lee.has(k)).map(k=>[k,escribe.get(k)[0]])),PENDIENTE.escritos);
compara('Se leen y nadie los escribe',new Map([...todos].filter(k=>lee.has(k)&&!escribe.has(k)).map(k=>[k,lee.get(k)[0]])),PENDIENTE.leidos);
compara('Claves de tablas que nadie lee',new Map([...claves].filter(([k,v])=>!leidas.has(v.c)&&!POR_VARIABLE.includes(k.split('.')[0])&&isNaN(v.c)).map(([k,v])=>[k,v.en])),PENDIENTE.claves);
t.done('CONTRATO OK');
