// Un narrador y una palabra por cosa (v127): RC-151, RC-152 y RC-197, la tanda 9b de la revisión de la v113.
//   node tests/textos.js                 el juego del repo
//   TG_JS=<copia de js/> node tests/textos.js   otra copia (para ver que lo viejo falla)
//
// Lee los textos de js/ como los leería quien juega: las cadenas y los trozos de plantilla, sin las etiquetas HTML. Lo que
// no es texto (claves, clases, colores) no se mira. El panel de desarrollo no entra: no lo ve nadie más.
const espree=require('espree');
const {build,scorer,domStub,semilla,sources}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','FICHAS_SISTEMA','ICONOS','CLASSIC_MID_RACE_EVENTS','EXPRESS_TIMED_EVENTS','EXPRESS_NARRATIVE_EVENTS','RACES_DB','PERSONALITY_LABEL','EMOTIONAL_STATES','FAME_ACTIONS',
  'CLUB_STAFF_TYPES','CLUB_OBRAS','CLUB_LEVELS','QUARTERS','MODE_LABELS']);
const t=scorer();semilla(ctx,127);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx);
const G=()=>T.getG(),copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),texto=()=>html().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,ok?'':extra);};

// ── Los textos ──────────────────────────────────────────────────────────────
// novedades.js cuenta versiones viejas con las palabras de entonces; en save.js, la tabla de nombres reales retirados
const FUERA=/^(dev[a-z]+|novedades)\.js$/;
const TEXTOS=[];
for(const [f,src] of Object.entries(sources())){
  if(FUERA.test(f)||!src)continue;
  const apunta=(l,crudo)=>{
    // el texto de dentro de una ayuda (showTip) también se lee
    const tips=[...crudo.matchAll(/showTip\('([^']*)','([^']*)'/g)].map(m=>m[1]+' '+m[2]).join(' ');
    const x=(crudo.replace(/<[a-zA-Z/][^>]*>/g,' ').replace(/^[^<]*?"[^<]*?>/,' ').replace(/<[a-zA-Z/][^>]*$/,' ')+' '+tips).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
    if(x&&!/render\(\)|';G\.raceEvent/.test(x))TEXTOS.push({f,l,x});};   // lo que hace un botón no se lee
  (function v(n){
    if(!n||typeof n!=='object')return;if(Array.isArray(n))return n.forEach(v);
    if(n.type==='Property'&&!n.computed&&n.key.type==='Literal'){v(n.value);return;}   // una clave no se lee
    if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='console')return;
    if(n.type==='Literal'&&typeof n.value==='string'&&!/render\(\)|^'\w+';G\.|^G\.\w/.test(n.value)&&/[a-záéíóúñ]{2,}[^a-z]*[ ]|^[A-ZÁÉÍÓÚ]|[^\x00-\xFF]/.test(n.value))apunta(n.loc.start.line,n.value);
    if(n.type==='TemplateLiteral'){apunta(n.loc.start.line,n.quasis.map(q=>q.value.cooked).join('§'));n.expressions.forEach(v);return;}
    for(const k in n)if(k!=='loc'&&k!=='range')v(n[k]);
  })(espree.parse(src,{ecmaVersion:'latest',loc:true}).body);
}
const busca=(re,salvo)=>TEXTOS.filter(o=>re.test(o.x)&&!(salvo&&salvo.test(o.x)));
const di=l=>l.slice(0,6).map(o=>`${o.f}:${o.l} «${o.x.slice(0,70)}»`).join(' · ')+(l.length>6?` … y ${l.length-6} más`:'');
const ninguno=(nombre,re,salvo)=>{const l=busca(re,salvo);t(nombre,!l.length,di(l));};

console.log('\n── RC-151 · Un solo narrador ──');
t('se leen los textos de verdad',TEXTOS.length>4000&&TEXTOS.some(o=>/Vuelta atrás/.test(o.x)),TEXTOS.length+' textos');
// ▶ ◀ y las flechas son letra, no dibujo; las banderas dicen de dónde es cada cual
{const l=TEXTOS.filter(o=>/\p{Extended_Pictographic}/u.test(o.x.replace(/[▶◀↗↘©]/g,'')));t('ni un emoji',!l.length,di(l));}
ninguno('ni inglés',/\b([Ss]ponsors?|[Tt]apering|[Tt]aper|[Ss]lots?|[Dd]ropbag|DNF|[Ff]inisher|[Cc]oach|[Ss]afety|[Ww]arming|[Ff]lash sale|[Ff]eedback|[Bb]onus|[Ss]tats?|[Hh]ub|[Ss]taff|[Tt]ip:|[Tt]iers?|[Gg]ym|[Ss]tretching|[Pp]lateau|[Mm]omentum|[Ii]nfluencer|[Ss]print|[Vv]log|[Rr]eel|briefing|[Ii]tems?)\b/,/^(stat|sponsor|slot)\b/);
ninguno('ni nombres del código',/\b(bodyLoad|G\.\w+|undefined|injury|legs<)\b/);
ninguno('nada de sermones',/no te engañaste|próximo capítulo|nueva era|cree en sí mismo|El monte te enseñó|la cabeza manda|Los números no mienten|llenarse de lava/);
caso('el efecto va en su línea, debajo de la decisión', ()=>{
  const r=ctx.opcionHTML('Mirar el mapa (+35 s, seguro)');
  return [r==='<b>Mirar el mapa</b><div class="pz-efectos">+35 s, seguro</div>'&&ctx.opcionHTML('Seguir')==='<b>Seguir</b>',r];});
caso('también en carrera', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'medio',selectedRaces:[copia(T.RACES_DB.find(r=>r.id==='sierra'))],currentRaceIdx:0,seg:2,screen:'midRaceEvent'});
  T.setG(g);g.midRaceEvent=T.CLASSIC_MID_RACE_EVENTS.confusing_fork.build({pct:.5});const h=html();return [/<b>Sacar el GPS y confirmar<\/b><div class="pz-efectos">\+30 s, seguro/.test(h)&&!/\(\+/.test(h.replace(/onclick="[^"]*"/g,'')),h.slice(-900)];});
caso('una frase no va entre comillas dobles y angulares a la vez', ()=>{const l=TEXTOS.filter(o=>/««|»»|«"|"»/.test(o.x));return [!l.length,di(l)];});

console.log('\n── RC-151 · Las cifras, siempre igual ──');
const CSS=/^(width|height|left|top|border|background|color|flex|margin|padding|display|font|grid)[\w-]*:|:\s*[\d.]+%|translate|cubic-bezier|polyline/;
ninguno('«60 %», con su espacio',/\d%/,CSS);
ninguno('«42 km», «45 s», «4 h»',/(^|[^\w#.\\-])\d+(km|s|h|min|seg)\b|\d ?seg\b/,CSS);
ninguno('«1 min 30 s», no «1:30 min»',/\d:\d\d ?min/);
ninguno('«3.º», ni «3º» ni «#3»',/\dº|§º|#\d+\b|#§/,/^#[0-9a-f]{3,8}$|url\(|&#\d/);
ninguno('el menos es «−»',/(^|[\s(>·])-(€|\d|§|$)/,CSS);
caso('un tiempo se lee: 3 h 51 min 36 s', ()=>[ctx.fmt(13896)==='3 h 51 min 36 s'&&ctx.fmt(605)==='10 min 5 s'&&ctx.ultraDur(123240)==='34 h 14 min',ctx.fmt(13896)+' '+ctx.ultraDur(123240)]);

caso('la barra de arriba y las pestañas también', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'medio',screen:'seasonStart',ranking:84,specRanking:31,year:3});T.setG(g);
  const nodos={},antes=ctx.document.getElementById;ctx.document.getElementById=id=>nodos[id]||(nodos[id]={dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},textContent:'',innerHTML:'',className:'',querySelectorAll:()=>[]});
  try{ctx.updateFinBar();}finally{ctx.document.getElementById=antes;}
  const v=['fb-rank','fb-specrank','fb-year'].map(k=>nodos[k].textContent);return [v[0]==='84.º'&&v[1]==='31.º'&&!/[A-Z]\d/.test(v[2])&&/'Seguidores'\]/.test(sources()['render-core.js']),v.join()];});
caso('un hueco de cero segundos no se dice', ()=>[ctx.fmt(45)==='45 s'&&ctx.fmt(5400)==='1 h 30 min'&&ctx.fmt(3605)==='1 h 0 min 5 s'&&ctx.fmt(0)==='0 s',[45,5400,3605,0].map(ctx.fmt).join()]);
console.log('\n── RC-152 · Una palabra por cosa ──');
ninguno('Carga, sin «corporal» ni «cuerpo cargado»',/[Cc]arga corporal|[Cc]uerpo (muy )?cargado|CUERPO/);
ninguno('Seguidores: ni fama, ni presencia, ni popularidad',/\b(fama|popularidad|[Pp]resencia en redes|[Mm]ediátic[oa])\b/);
ninguno('No terminó: ni «no clasificado» ni «no participó»',/[Nn]o clasificad|[Nn]o participó|[Aa]bandono forzado/);
ninguno('«Retirarse» es dejar el deporte, no una carrera',/[Rr]etirarse (aquí|en este)|Te retiras (en|con)/);
ninguno('Bolsa de vida',/bolsa de avituallamiento/i);
ninguno('Descarga: ni «afinado»',/\b[Aa]finado\b/);
ninguno('Orden: ni comando ni adiestramiento',/[Cc]omando|[Aa]diestra/);
ninguno('trimestres y temporadas, sin abreviar',/\bQ[1-4]\b|\bT§|\bA§/);
ninguno('Cencerro, no campana',/\bcampana\b/);
caso('los trimestres dicen su nombre', ()=>[T.QUARTERS.map(q=>q.label).join()==='1.er trimestre,2.º trimestre,3.er trimestre,4.º trimestre',T.QUARTERS.map(q=>q.label).join()]);
caso('nadie es «Quemado · Fresco»: la personalidad es Escéptico', ()=>{const p=Object.values(T.PERSONALITY_LABEL).map(x=>x.label),e=Object.values(T.EMOTIONAL_STATES).map(x=>x.label);
  return [T.PERSONALITY_LABEL.quemado.label==='Escéptic{o|a}'&&!p.some(x=>e.includes(x)),p.join()+' / '+e.join()];});

console.log('\n── Los iconos, de línea ──');
caso('cada icono que pide un dato está dibujado', ()=>{const pide=[...T.FAME_ACTIONS,...Object.values(T.CLUB_STAFF_TYPES),...Object.values(T.CLUB_OBRAS),...T.CLUB_LEVELS].map(x=>x.icon);
  const enCodigo=Object.entries(sources()).filter(([f])=>!FUERA.test(f)).flatMap(([,s])=>[...s.matchAll(/\bicono2?\('(\w+)'\)|\bnav\('(\w+)'|\bicon:'(\w+)'/g)].map(m=>m[1]||m[2]||m[3]));
  const mal=[...new Set([...pide,...enCodigo])].filter(k=>!T.ICONOS[k]);return [pide.every(Boolean)&&enCodigo.length>30&&!mal.length,mal.join()];});
caso('y se pinta como dibujo, no como palabra', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'medio',activeTab:'fame',screen:'seasonStart'});T.setG(g);const x=texto();return [!/\b(camara|microfono|megafono|adopcion)\b/.test(x)&&/<svg class="ico"/.test(html()),x.slice(0,300)];});

console.log('\n── RC-197 · Fichas de ayuda en todos los modos ──');
{
  const modos=[...new Set(Object.values(T.FICHAS_SISTEMA).map(f=>f.modo))];
  t('las hay de Clásico, Exprés, Canicross, Entrenador y Club',['Clásico','Exprés','Canicross','Entrenador','Club'].every(m=>modos.includes(m)),modos.join());
  caso('salen una vez, y «Entendido» las guarda en el Glosario', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'expres',screen:'expresSeasonStart'});T.setG(g);
    const a=/Cómo funciona · Tres temporadas/.test(texto());ctx.fichaEntendida('xp_preparar');const b=/Cómo funciona · Tres temporadas/.test(texto());G().screen='glosario';const c=/Tres temporadas/.test(texto());return [a&&!b&&c,[a,b,c].join()];});
  caso('el Glosario las enseña todas, por modo', ()=>{const g=T.freshState();g.screen='glosario';T.setG(g);const x=texto();const faltan=Object.values(T.FICHAS_SISTEMA).filter(f=>!x.includes(f.titulo));return [!faltan.length&&modos.every(m=>x.includes(m)),faltan.map(f=>f.titulo).join()];});
}
t.done('UN NARRADOR Y UNA PALABRA POR COSA');
