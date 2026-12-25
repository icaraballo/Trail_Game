// Lo que pasa en una ultra, en un backyard, antes de salir y entre semanas (v140, RC-216 tanda 5).
//   node tests/eventos-ultra.js
// Cada opción se ejecuta y se compara con lo que decía su botón. Las cifras de repetición las enseña tests/simula-eventos.js.
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','ULTRA_RACES','EVENTOS_ULTRA','SALIDA_ULTRA','EVENTOS_BY','SALIDA_BY','EVENTOS_UT','SALIDA_TXT','MANANA','BY_EVENTOS','UT_PREPS']);
const t=scorer();semilla(ctx,140);ctx.scrollTo=()=>{};ctx.showToast=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),render=ctx.render,G=()=>T.getG();
const limpio=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '),html=()=>pinta(render),texto=()=>limpio(html());
const pulsa=re=>{const b=[...html().matchAll(/<button\b([^>]*)onclick="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)].find(m=>re.test(limpio(m[3]))&&!/\bdisabled\b/.test(m[1]));if(!b)return false;require('vm').runInContext(b[2],ctx);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.stack.split('\n').slice(0,3).join(' ');}t(nombre,ok,ok?'':extra);};
const conDado=(v,f)=>{const r=ctx.Math.random;ctx.Math.random=()=>v;try{return f();}finally{ctx.Math.random=r;}};
const conPasa=(n,v,f)=>{const a=ctx[n];ctx[n]=v;try{return f();}finally{ctx[n]=a;}};
const r1=x=>Math.round(x*1000)/1000;

// En carrera, con todo a medias para que se note cualquier cambio
function ultra(id='macizo',o={},bloque=3){
  T.setG(T.freshState());ctx.utNueva({nombre:'Ane',perfil:'veterano',edad:30,genero:o.genero});const g=G(),u=g.ut;g._saveSlot=0;u.dinero=o.dinero??500;u.material={frontal:true,bastones:true,chaqueta:o.chaqueta!==false,zapatillasKm:0};
  u.vispera={id,t:1,variante:'completo',tiempo:o.tiempo||'nublado'};ctx.ultraStart({carrera:id,repuesto:'bolsa',bastones:true,chaqueta:o.chaqueta!==false,sinRivales:o.solo,objetivo:o.solo?30*3600:undefined});
  const c=u.carrera;c.bloque=bloque;g.seg=g.selectedRaces[0].segs.findIndex(s=>s.bloque===bloque);if(g.seg<0)g.seg=0;
  Object.assign(g.runner,{energy:50,hydration:50,legs:50});Object.assign(c,{lucidez:o.lucidez??50,estomago:o.estomago??1,pies:o.pies??1});
  g.time=(o.horas??6)*3600;c.rivales.forEach((x,i)=>{x.time=g.time-3000+i*100;});g.screen='utBloque';return g;
}
function by(o={}){
  T.setG(T.freshState());G().gameMode='backyard';if(o.ut){ctx.utNueva({nombre:'Ane',perfil:'veterano',edad:30});G().ut.dinero=500;ctx.byStart({dificultad:'local',ultra:{name:'Ane',st:{res:60,vel:60,est:60,mente:60},base:60}});}
  else ctx.byStart({corredor:'metronomo',dificultad:'local'});
  const b=G().by;Object.assign(b,{lap:o.lap??12,piernas:50,energia:50,lucidez:50,animo:50,pies:1,lastLap:50,corral:o.corral??10,phase:'corral'},o.b||{});
  if(o.quedan){ctx.byVivos().slice(o.quedan-1).forEach(r=>{r.out=true;r.outLap=1;});ctx.byMaterializar();}
  return G();
}
const ramas=o=>o.azar?[[0,o.azar.si,'si'],[0.9999,o.azar.no,'no']]:o.segun?[[0.5,o.segun.si,'si'],[0.5,o.segun.no,'no']]:[[0.5,{},'']];
const num=(b,v)=>new RegExp('(^|\\D)'+Math.abs(v)+'(\\D|$)').test(b);
const ULT=[...Object.entries(T.EVENTOS_ULTRA).map(([id,e])=>[id,e[3]]),...Object.entries(T.SALIDA_ULTRA)];
const BY=[...Object.entries(T.EVENTOS_BY).map(([id,e])=>[id,e[4],e[2]]),...Object.entries(T.SALIDA_BY).map(([id,ops])=>[id,ops,'salida'])];

console.log('\n── El botón dice lo que hace ──');
caso('46 en la ultra, 44 en el backyard, 6 entre semanas y 17 antes de salir', ()=>{const v=[T.EVENTOS_ULTRA,T.EVENTOS_BY,T.EVENTOS_UT,T.SALIDA_ULTRA,T.SALIDA_BY].map(x=>Object.keys(x).length);return [v.join()==='46,44,6,9,8',v.join()];});
caso('en la ultra, cada opción hace lo que dice y nada más', ()=>{const mal=[];let n=0;
  for(const [id,ops] of ULT)(ops||[]).forEach(([,o],i)=>{for(const [d,x] of ramas(o)){n++;
    const g=ultra(),c=g.ut.carrera;c.evento={id};const foto=()=>({tiempo:g.time,energia:g.runner.energy,agua:g.runner.hydration,piernas:g.runner.legs,lucidez:c.lucidez,estomago:c.estomago,pies:c.pies,luz:c.frontal.horas,cost:-g.ut.dinero,mental:g.runner.stats.mental,mediobaston:c.material.bastones===0.5?1:0,sinBolsa:c.sinBolsa?1:0,puesto:-c.rivales.filter(y=>y.time<g.time).length});
    const m=ctx.montaUltra(id),b=m.choices.find(y=>y.i===i).text,a=foto();if(!conDado(d,()=>ctx.ultraDecide(i))){mal.push(id+'/'+i+' no se puede');continue;}
    const z=foto(),p=[];for(const k in a)if(k!=='puesto'||o.puesto){if(r1(z[k]-a[k])!==(o[k]||0)+(x[k]||0))p.push(k+' '+(z[k]-a[k]));}
    for(const y of [o,x]){for(const k of ['energia','agua','piernas','lucidez','cost'])if(y[k]&&!num(b,y[k]))p.push('no dice '+k);if(y.tiempo&&!b.includes(ctx.fmt(Math.abs(y.tiempo))))p.push('no dice el tiempo');
      for(const [k,re] of [['pies',/los pies/],['estomago',/el estómago/],['luz',/de luz/],['mediobaston',/bastones/],['puesto',/un puesto/],['mental',/Mental/],['sinBolsa',/bolsa de vida/]])if(y[k]&&!re.test(b))p.push('no dice '+k);}
    if(/undefined|NaN|[{}]|\(\)/.test(b+m.title+m.desc))p.push('texto');if(c.evento)p.push('sigue pendiente');
    if(p.length)mal.push(id+'/'+i+' '+p.join('+')+': '+b);}});
  return [!mal.length&&n>90,n+' '+mal.slice(0,5).join(' · ')];});
caso('en el backyard, también', ()=>{const mal=[];let n=0;
  for(const [id,ops,donde] of BY)(ops||[]).forEach(([,o],i)=>{for(const [d,x,cual] of ramas(o)){n++;
    const g=by({ut:1,quedan:id==='b_cinco'?5:3,b:o.segun?{lucidez:cual==='si'?30:50}:{}}),b=g.by;b.phase=donde==='vuelta'?'loop':'corral';const ev=b.evento=ctx.bySuceso(id,donde),riv=()=>b.rivals.find(r=>r.id===ev.rival);
    b.rivals.forEach(r=>{r.animo=50;});const suma=()=>ctx.byVivos().reduce((s,r)=>s+r.animo,0);
    const foto=()=>({min:donde==='vuelta'?b.lastLap:-b.corral,energia:b.energia,piernas:b.piernas,lucidez:b.lucidez,animo:b.animo,pies:b.pies,cost:-g.ut.dinero,todos:0,cafeina:b.inv.cafeina,ropa:b.inv.ropa});
    const m=ctx.montaBy(ev),txt=m.choices.find(y=>y.i===i).text,a=foto(),s0=suma();
    if(!conPasa('bySeQueda',()=>false,()=>conDado(d,()=>ctx.byDecide(i)))){mal.push(id+'/'+i+' no se puede');continue;}
    const z=foto(),p=[],esp=k=>(o[k]||0)+(x[k]||0);
    if(donde==='salida')z.min=a.min;
    for(const k of ['energia','piernas','lucidez','animo','pies','cost'])if(r1(z[k]-a[k])!==esp(k))p.push(k+' '+(z[k]-a[k]));
    if(o.descanso?b.corral!==0:r1(z.min-a.min)!==esp('min'))p.push('min '+(z.min-a.min));
    if(suma()-s0!==esp('todos')*ctx.byVivos().length+esp('rival')+esp('uno'))p.push('ánimo ajeno '+(suma()-s0));
    for(const k of ['cafeina','ropa'])if(a[k]-z[k]!==(o.quita===k?1:0))p.push(k);
    if(!!b.luego.length!==!!o.luego||!!b.sitio!==!!o.sitio||(b.piesQuietos===b.lap+1)!==!!o.quieto)p.push('después');
    if(!!riv()?.noSale!==!!x.noSale||!!riv()?.sale!==!!o.sale)p.push('sale');
    for(const y of [o,x,o.luego||{}])for(const k of ['min','energia','piernas','lucidez','animo','cost','todos','rival','uno','masDe'])if(y[k]&&!num(txt,y[k]))p.push('no dice '+k);
    for(const [k,re] of [['pies',/los pies/],['quieto',/no empeoran/],['quita',/menos/],['descanso',/pierdes el descanso/],['silla',/no te levantes/],['sitio',/cada cinco vueltas/],['sale',/sale seguro/],['oye',/cuánto le queda/]])if(o[k]&&!re.test(txt))p.push('no dice '+k);
    if(x.noSale&&!/no sale/.test(txt))p.push('no dice que no sale');
    if(/undefined|NaN|[{}]|\(\)/.test(txt+m.title+m.desc))p.push('texto');if(b.evento)p.push('sigue pendiente');
    if(p.length)mal.push(id+'/'+i+' '+p.join('+')+': '+txt);}});
  return [!mal.length&&n>85,n+' '+mal.slice(0,5).join(' · ')];});
caso('entre semanas, los puntos son los que dice', ()=>{const mal=[];
  for(const [id,[,,,ops]] of Object.entries(T.EVENTOS_UT))ops.forEach(([,o],i)=>{const g=ultra(),u=g.ut;u.carga=50;Object.keys(u.prep).forEach(k=>{u.prep[k]=50;});u.evento={id};const b=ctx.montaUt(id).choices[i].text,m0=g.runner.stats.mental;ctx.utDecide(i);
    const p=T.UT_PREPS.map(x=>x[0]).filter(k=>u.prep[k]-50!==(o[k]||0));if(u.carga-50!==(o.carga||0))p.push('carga');if(500-u.dinero!==(o.cost||0))p.push('dinero');if(g.runner.stats.mental-m0!==(o.mental||0))p.push('mental');
    for(const k in o)if(!num(b,o[k]))p.push('no dice '+k);if(u.evento||/undefined|[{}]/.test(b))p.push('texto');if(p.length)mal.push(id+'/'+i+' '+p.join('+')+': '+b);});return [!mal.length,mal.join(' · ')];});
{
  // De media: lo que cuesta, en negativo; lo que se gana, en positivo
  const MALO=['tiempo','min','pies','estomago','cost','sinBolsa','mediobaston','carga','descanso','silla'];
  const vale=o=>{const s={},suma=(x,p)=>{for(const k in x)if(typeof x[k]==='number')s[k]=(s[k]||0)+x[k]*p*(MALO.includes(k)?-1:1);if(typeof x.quita==='string')s[x.quita]=-1;if(x.luego){suma(x.luego.masDe?{animo:x.luego.animo/2}:{min:x.luego.min||0,piernas:x.luego.piernas||0,animo:x.luego.animo||0},p);}};suma(o,1);
    if(o.azar){suma(o.azar.si,o.azar.p);suma(o.azar.no,1-o.azar.p);}if(o.segun){suma(o.segun.si,0.5);suma(o.segun.no,0.5);}if(s.todos)s.todos*=-1;if(s.rival)s.rival*=-1;if(s.uno)s.uno*=-1;if(s.sale)s.sale*=-1;return s;};
  caso('ninguna opción es peor en todo que otra', ()=>{const mal=[];for(const [id,ops] of [...ULT,...BY,...Object.entries(T.EVENTOS_UT).map(([k,e])=>[k,e[3]])])(ops||[]).forEach(([l,o],i)=>ops.forEach(([,q],j)=>{if(i===j)return;const a=vale(o),b=vale(q);if([...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>(a[k]||0)<=(b[k]||0)))mal.push(id+': '+l);}));return [!mal.length,mal.join(' · ')];});
}
caso('sin un euro siempre queda algo que elegir, y lo que no se puede dice por qué', ()=>{const mal=[];
  for(const [id] of ULT){ultra('macizo',{dinero:0});const m=ctx.montaUltra(id);if(!m.choices.some(c=>!c.no)||m.choices.some(c=>c.cost&&c.no!=='No te llega'))mal.push(id);}
  for(const [id] of Object.entries(T.EVENTOS_UT)){ultra('macizo',{dinero:0});if(!ctx.montaUt(id).choices.some(c=>!c.no))mal.push(id);}
  const g=ultra('macizo',{dinero:0});g.ut.carrera.evento={id:'u_bar'};g.screen='utEvento';const x=texto(),a=ctx.ultraDecide(0);return [!mal.length&&/No te llega/.test(x)&&a===false&&!!g.ut.carrera.evento,mal.join()];});

console.log('\n── Dónde y cuándo ──');
caso('en la ultra, todos pueden salir', ()=>{const vis=new Set();
  for(const r of T.ULTRA_RACES)for(const tiempo of ['nublado','calor','frio','lluvia','tormenta'])for(let b=1;b<r.bloques.length;b++)for(const h of [3,7,10,14,20,23,27,31])for(const [lucidez,chaqueta] of [[40,true],[80,false]]){if(h>r.cierre)continue;ultra(r.id,{tiempo,horas:h,lucidez,chaqueta},b);ctx.candidatosUltra().forEach(e=>vis.add(e.id));}
  const f=Object.keys(T.EVENTOS_ULTRA).filter(id=>!vis.has(id));return [!f.length,f.join()];});
caso('y en el backyard', ()=>{const vis=new Set();
  for(const quedan of [2,3,5,9,25])for(let lap=2;lap<44;lap++)for(const llueve of [0,1])for(const lucidez of [35,70]){const g=by({lap,quedan,b:{lucidez}});Object.assign(g.by.meteo,{llueve:!!llueve,rainFrom:1,rainTo:99});for(const d of ['vuelta','corral'])ctx.candidatosBy(d).forEach(e=>vis.add(e.id));}
  const f=Object.keys(T.EVENTOS_BY).filter(id=>!vis.has(id));return [!f.length,f.join()];});
caso('de día no hay búhos, y con sol no hay niebla', ()=>{const f=(h,tiempo)=>{ultra('macizo',{horas:h,tiempo});return ctx.candidatosUltra().map(e=>e.id);};const dia=f(14,'calor'),noche=f(3,'calor'),gris=f(3,'nublado');
  return [!dia.some(x=>/buho|ojos|venus|estrellas|niebla|luz$/.test(x))&&noche.includes('u_buho')&&noche.includes('u_estrellas')&&!noche.includes('u_niebla')&&gris.includes('u_niebla')&&!gris.includes('u_estrellas')&&!noche.includes('u_fuente'),dia.join()+' / '+noche.join()];});
caso('sin dorsal no hay puestos, ni grupo, ni escoba', ()=>{const vis=new Set();for(let b=1;b<14;b++)for(const h of [3,14,27]){ultra('macizo',{solo:1,horas:h},b);ctx.candidatosUltra().forEach(e=>vis.add(e.id));}const g=ultra('macizo',{solo:1},0);g.screen='utPre';return [vis.size>8&&![...vis].some(x=>/grupo|gente|escoba|llegais|hoguera|olla|altura|coche/.test(x))&&conDado(0,()=>ctx.ultraPasaAlgo(true))===null,[...vis].join()];});
caso('lo que ganas te cabe: con la cabeza entera no te ofrecen lucidez', ()=>{ultra('macizo',{lucidez:100,horas:3});const x=ctx.candidatosUltra().map(e=>e.id);return [x.length>0&&!x.includes('u_cuatro')&&!x.includes('u_hoguera'),x.join()];});
caso('ningún suceso te deja fuera de la hora', ()=>{let peor=0;const lleva=o=>(o.min||0)+(o.azar?Math.max(o.azar.si.min||0,o.azar.no.min||0):0);for(let v=50;v<60;v+=0.25)for(const quedan of [2,4,20]){by({quedan,b:{lastLap:v,lucidez:35}});G().by.meteo={llueve:true,rainFrom:1,rainTo:99};ctx.candidatosBy('vuelta').forEach(e=>T.EVENTOS_BY[e.id][4]?.forEach(([,o])=>{peor=Math.max(peor,v+lleva(o));}));}
  const g=by({b:{lastLap:58.8}}),x=ctx.candidatosBy('vuelta').map(e=>e.id);void g;return [peor>58&&peor<59.5&&!x.includes('b_raiz'),peor+' '+x.join()];});
caso('en el corral, lo que no da tiempo se ve y no se pulsa', ()=>{const g=by({corral:4});g.by.evento=ctx.bySuceso('b_discuten','corral');g.screen='byEvento';const x=texto(),a=ctx.byDecide(1);return [/No te da tiempo/.test(x)&&a===false&&ctx.byDecide(0)===true,x.slice(0,400)];});

console.log('\n── Jugándolo ──');
caso('«Seguir» lleva al suceso, y de ahí al avituallamiento, con lo que pasó escrito', ()=>{const g=ultra('macizo',{},2);conPasa('ultraPasaAlgo',()=>{g.ut.carrera.evento={id:'u_fuente'};return g.ut.carrera.evento;},()=>pulsa(/^ ?Seguir/));const a=g.screen,x=texto();const ok=pulsa(/Mojarte la nuca/);const y=texto();
  return [a==='utEvento'&&/Una fuente/.test(x)&&/margen/.test(x)&&ok&&g.screen==='utBloque'&&/Mojarte la nuca\. \+1 min, \+4 lucidez\./.test(y),a+' '+g.screen+' '+y.slice(0,400)];});
caso('y a la bolsa de vida, donde también se lee', ()=>{const g=ultra('macizo',{},5);conPasa('ultraPasaAlgo',()=>{g.ut.carrera.evento={id:'u_pastor'};return g.ut.carrera.evento;},()=>pulsa(/^ ?Seguir/));const a=g.ut.carrera.enBolsa;pulsa(/Quedarte a escucharle/);const x=texto();return [a&&g.screen==='utBolsa'&&/hace cuarenta años/.test(x),g.screen+' '+x.slice(0,300)];});
caso('la bolsa con el número de otro: se dice al llegar, y no antes', ()=>{const g=ultra('macizo',{},0);const c=g.ut.carrera;c.frontal.repuesto='bolsa';c.frontal.repuestoCogido=false;c.evento={id:'su_bolsa'};conDado(0.99,()=>ctx.ultraDecide(1));const antes=c.log.map(x=>x.t).join(' ');c.bloque=5;g.seg=g.selectedRaces[0].segs.findIndex(s=>s.bloque===5);ctx.ultraCorrerBloque('steady');g.screen='utBolsa';const x=texto();
  return [c.sinBolsa&&!/no está/.test(antes)&&/Llevaba el número de otro/.test(c.log.map(y=>y.t).join(' '))&&/tu bolsa no ha llegado/.test(x)&&!ctx.ultraParar('calcetines')&&!ctx.ultraParar('bateria')&&ctx.ultraParar('comer'),antes+x.slice(0,300)];});
caso('con un solo bastón se sube la mitad de bien', ()=>{const g=ultra(),c=g.ut.carrera,s=g.selectedRaces[0].segs.find(x=>x.type==='climb'),f=v=>{c.material.bastones=v;return ctx.ultraCosteTramo(c,s,2,'steady',['steady'],0,true).seg;};const [a,b,d]=[f(true),f(0.5),f(false)];return [a<b&&b<d&&Math.abs((a+d)/2-b)<=2,[a,b,d].join()];});
caso('a los rivales también les pasan cosas', ()=>{const f=v=>conPasa('ultraSucesoRival',v,()=>{const g=ultra('collado',{},1);g.ut.carrera.rivales.forEach(x=>{x.mult=1;x.aguante=1;});const a=g.ut.carrera.rivales.reduce((s,x)=>s+x.time,0);conDado(0.5,()=>ctx.ultraRivalesBloque(0));return g.ut.carrera.rivales.reduce((s,x)=>s+x.time,0)-a;});const con=f(ctx.ultraSucesoRival),sin=f(()=>0);return [con-sin===60*50,(con-sin)/60];});
caso('un minuto más en la vuelta es un minuto menos de descanso', ()=>{const g=by({quedan:9});const b=g.by;b.phase='loop';b.lap=11;ctx.byCorrerVuelta('medio');b.lastLap=52.2;b.log[b.log.length-1].t='Vuelta 12 en 52:12.';b.evento=ctx.bySuceso('b_raiz','vuelta');g.screen='byEvento';pulsa(/Ponerle una cinta/);const x=texto();pulsa(/Al corral/);
  return [Math.abs(b.lastLap-53.2)<1e-9&&/Vuelta 12 en 53:12/.test(x)&&!/52:12/.test(x),x.slice(0,300)];});
caso('lo que dejas para la vuelta siguiente lo dice la salida, y se paga una vez', ()=>{const g=by({quedan:9}),b=g.by;const a=ctx.byTiempoPrevisto('medio');b.evento=ctx.bySuceso('b_tortilla','corral');b.energia=50;ctx.byDecide(1);b.energia=50;const z=ctx.byTiempoPrevisto('medio');ctx.byCorrerVuelta('medio');return [r1(z-a)===1&&!b.luego.length,(z-a)+' '+b.luego.length];});
caso('la apuesta: solo si pasas de 57', ()=>{const f=t0=>{const g=by({quedan:9}),b=g.by;b.luego=[{min:0,piernas:0,animo:-10,masDe:57}];return conPasa('byTiempoPrevisto',()=>t0,()=>conDado(0.5,()=>{const n=b.log.length;ctx.byCorrerVuelta('medio');return b.log.slice(n).some(x=>/En la barra/.test(x.t));}));};return [f(58.5)&&!f(50),''];});
caso('«Despertarle» y sale; mirar el cencerro, y a veces no', ()=>{const f=(i,d)=>{const g=by({quedan:3}),b=g.by;b.rivals.forEach(r=>{r.cap=i?999:-99;r.terq=0;});b.evento=ctx.bySuceso('b_dormido','corral');const id=b.evento.rival;conDado(d,()=>ctx.byDecide(i));const seCuenta=b.log[b.log.length-1].t;const caen=conDado(0.3,()=>ctx.byCampanaRivales()).map(r=>r.id);return [caen.includes(id),seCuenta];};const a=f(0,0.5),b=f(1,0),c=f(1,0.99);return [!a[0]&&b[0]&&!c[0]&&!/no sale/i.test(b[1]),JSON.stringify([a,b,c])];});
caso('quien se sienta en el prado no vuelve a salir', ()=>{const g=by({quedan:9});const n=ctx.byVivos().length;g.by.evento=ctx.bySuceso('b_sentado','vuelta');const caen=conDado(0.999,()=>ctx.byCampanaRivales());return [caen.length===1&&ctx.byVivos().length===n-1,caen.length];});
caso('oír sus pasos dice lo que le queda de verdad', ()=>{const f=q=>{const g=by({quedan:2});const r=ctx.byVivos()[0];r.cap=12+q;g.by.evento=ctx.bySuceso('b_musica','corral');ctx.byDecide(1);return g.by.log[g.by.log.length-1].t;};const v=[f(1),f(6),f(20)];return [/No le quedan muchas/.test(v[0])&&/unas cuantas/.test(v[1])&&/primera vuelta/.test(v[2]),v.join(' · ')];});
caso('la butaca puede acabar con tu tirada', ()=>{const g=by({quedan:9,b:{energia:3}});g.by.evento=ctx.bySuceso('b_butaca','corral');g.screen='byEvento';conDado(0,()=>pulsa(/Un minuto/));return [g.screen==='byEnd'&&/Te sentaste/.test(g.by.result.why),g.screen];});
caso('la rutina se para cuando pasa algo', ()=>{const g=by({quedan:25,b:{piernas:95,energia:95,lucidez:95}}),b=g.by;b.rivals.forEach(r=>{r.cap=999;});b.phase='bell';b.rutina={esfuerzo:'medio',acciones:[]};let n=0;const r=conPasa('byPasaAlgo',d=>{if(d!=='corral'||++n<2)return null;b.evento=ctx.bySuceso('b_pepinillos','corral');return b.evento;},()=>ctx.byEncadenar());return [r==='evento'&&/Ha pasado algo/.test(b.aviso)&&b.phase==='corral',r+' '+b.aviso];});
caso('lo de antes de salir: en una de cada tres, y vuelve a la línea', ()=>{let n=0;for(let i=0;i<600;i++){by({lap:0});if(ctx.byPasaAlgo('salida'))n++;}const g=by({lap:0,b:{phase:'bell',animo:60}});g.by.evento=ctx.bySuceso('sb_sitio','salida');g.screen='byEvento';const x=texto();pulsa(/El de los baños/);const y=g.screen;g.by.lap=5;g.by.lastLap=50;ctx.byEntrarCorral();const c=g.by.corral;return [n>150&&n<270&&/Antes de la salida/.test(x)&&y==='byBell'&&c===11,n+' '+y+' '+c];});
caso('la línea, después: lo que elegiste se lee', ()=>{const g=by({lap:0,b:{phase:'bell'}});g.by.evento=ctx.bySuceso('sb_sitio','salida');g.screen='byEvento';pulsa(/La cuesta/);const x=texto();return [/La cuesta\. Se ve todo el valle/.test(x),x.slice(0,400)];});
caso('entre semanas: como mucho uno al año, y vuelve al plan', ()=>{const g=ultra();g.ut.carrera=null;let n=0;for(let i=0;i<50;i++)if(ctx.utPasaAlgo()){n++;g.ut.evento=null;}g.ut.temporada=2;g.ut.evento={id:'w_perro'};g.screen='utEntre';const x=texto();pulsa(/Una tarde en casa/);return [n===1&&/No te reconoce el perro/.test(x)&&g.screen==='utHub'&&/No te reconoce el perro\. Una tarde en casa/.test(g.ut.diario.at(-1).txt),n+' '+g.screen];});
caso('en femenino', ()=>{const g=ultra('macizo',{genero:'f',tiempo:'calor',horas:1});const a=ctx.montaUltra('u_venus').choices[0].text,b=(g.ut.carrera.evento={id:'s_bano'},ctx.ultraDecide(0),g.ut.carrera.log.at(-1).t);return [/Reírte sola/.test(a)&&/Y ligera/.test(b),a+' '+b];});
caso('un momento se lee y no toca nada', ()=>{const g=ultra();const a=JSON.stringify([g.runner,g.time,g.ut.dinero]);g.ut.carrera.evento={id:'u_panadero'};const m=ctx.montaUltra('u_panadero');ctx.ultraDecide(0);return m.choices.length===1&&m.choices[0].text==='Seguir'&&JSON.stringify([g.runner,g.time,g.ut.dinero])===a;});

console.log('\n── Guardar, y que no se repitan ──');
caso('con uno a medias, la partida se guarda y se abre igual', ()=>{const g=ultra();g.ut.carrera.evento={id:'u_buho'};g.screen='utEvento';const a=texto();ctx.autoSave();T.setG(T.freshState());ctx.loadSlot(0);return [G().ut?.carrera?.evento?.id==='u_buho'&&texto()===a,texto().slice(0,200)];});
caso('el backyard suelto, también, en la vuelta y en el corral', ()=>{const f=d=>{const g=by({quedan:3});g.by.phase=d==='vuelta'?'loop':'corral';g.by.evento=ctx.bySuceso(d==='vuelta'?'b_rodilla':'b_una_mas',d);g.screen='byEvento';const a=texto();ctx.byGuardar();T.setG(T.freshState());G().gameMode='backyard';ctx.byContinuar();const b=texto(),s=G().screen;ctx.byElige(0);const z=G().screen;T.setG(T.freshState());G().gameMode='backyard';ctx.byContinuar();return [a===b&&s==='byEvento'&&G().screen===z,s,z,G().screen];};const v=[f('vuelta'),f('corral')];return [v.every(x=>x[0])&&v[0][2]==='byLoop'&&v[1][2]==='byCorral',JSON.stringify(v)];});
caso('una tirada guardada antes de la v140 se sigue jugando', ()=>{const g=by({quedan:9});for(const k of ['evento','luego','sitio','piesQuietos'])delete g.by[k];g.by.phase='bell';ctx.byCorrerVuelta('medio');ctx.byEntrarCorral();g.screen='byCorral';const x=texto();return [Number.isFinite(g.by.corral)&&!/undefined|NaN/.test(x),x.slice(0,200)];});
caso('el backyard suelto recuerda la tirada anterior, aunque cierres el juego', ()=>{for(const k in mem)delete mem[k];T.setG(T.freshState());G().gameMode='backyard';ctx.byStart({corredor:'metronomo',dificultad:'local'});G().by.lap=6;G().by.lastLap=50;const v=[];for(let i=0;i<400&&v.length<4;i++){const e=ctx.byPasaAlgo('vuelta');if(e){v.push(e.id);G().by.evento=null;}}
  T.setG(T.freshState());G().gameMode='backyard';ctx.byStart({corredor:'metronomo',dificultad:'local'});G().by.lap=6;G().by.lastLap=50;const w=[];for(let i=0;i<200;i++){const e=ctx.byPasaAlgo('vuelta');if(e){w.push(e.id);G().by.evento=null;}}return [v.length===4&&w.length>0&&!w.some(x=>v.includes(x)),v.join()+' / '+w.join()];});
{
  const S=require('./simula-eventos.js'),U=S.JUEGA.ultra(6),B=S.JUEGA.backyard(12),m=S.mide(U.carrera,3),s=S.mide(U.salida,3),e=S.mide(U.entre,1),b=S.mide(B.L,1),pc=x=>Math.round(x*100)+' %';
  caso(`en la ultra, tres o cuatro por carrera (${m.porCarrera.toFixed(1)}), y ninguno de las tres anteriores`, ()=>[m.porCarrera>2.8&&m.porCarrera<4.4&&m.repite===0&&m.top[0].parte<0.2,m.porCarrera+' '+m.repite+' '+m.top[0].id+' '+pc(m.top[0].parte)]);
  caso('antes de salir, en una de cada tres', ()=>[s.porCarrera>0.26&&s.porCarrera<0.44&&s.repite<0.02,s.porCarrera+' '+s.repite]);
  caso('entre semanas, casi todos los años', ()=>[e.porCarrera>0.55&&e.porCarrera<=1&&e.repite===0,e.porCarrera+' '+e.repite]);
  caso('en el backyard, uno cada cuatro o cinco vueltas, y nada de la tirada anterior', ()=>{const n=B.vueltas.reduce((a,x)=>a+x,0)/(b.porCarrera*b.carreras);return [n>3.8&&n<5.6&&b.repite===0&&b.top[0].parte<0.45,n+' '+b.repite+' '+b.top[0].id+' '+pc(b.top[0].parte)];});
}
t.done('LO QUE PASA EN LA ULTRA Y EN EL BACKYARD');
