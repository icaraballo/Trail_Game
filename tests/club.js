// Club (v118): una comprobación por cada RC de la tanda 5 de la revisión de la v113, con las funciones del juego y pulsando los
// botones que pinta cada pantalla.
//   node tests/club.js                 el juego del repo
//   TG_JS=<carpeta> node tests/club.js otra copia de js/ (para ver que lo viejo falla)
// El equilibrio (dinero, reputación y cuándo se llega a Élite) se mide aparte: tests/simula-club.js
const {build,scorer,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','LS','CLUB_RACES','CLUB_EVENTS','CLUB_OBJECTIVES','CLUB_RUNNER_POOL','CLUB_YOUTH_POOL','CLUB_ROLES','CLUB_STAFF_TYPES','CLUB_SPONSORS_POOL','CLUB_FILOSOFIAS','CLUB_LEVELS','CLUB_TIER_FIELD',
  'LIFE_ATHLETE_POOL','ACHIEVEMENTS','PERSONALITY_LABEL','simClubRace','clubSeasonClosing','initClubModeData','generateClubEvent','generateClubObjective','slotLabel',
  ...['CLUB_CARACTER','CLUB_TACTICAS','CLUB_COHESION','CLUB_FORMA'].map(x=>`${x}:typeof ${x}==='undefined'?{}:${x}`)]);   // v128: con TG_JS, una copia de antes no los tiene
const t=scorer();semilla(ctx,118);ctx.scrollTo=()=>{};
const mem={};T.LS.get=k=>k in mem?mem[k]:null;T.LS.set=(k,v)=>{mem[k]=String(v);return true;};T.LS.del=k=>{delete mem[k];};
const pinta=domStub(ctx),G=()=>T.getG(),D=()=>G().clubModeData,copia=x=>JSON.parse(JSON.stringify(x));
const html=()=>pinta(()=>ctx.render()),texto=()=>html().replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
ctx.clubPasaAlgo=()=>false;   // v141: lo que pasa en las carreras se mira en tests/eventos-equipo.js
const avisos=[];ctx.showToast=x=>avisos.push(String(x));ctx.confirm=()=>true;
const botones=()=>[...html().matchAll(/<(button|div)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(m=>({on:(m[2].match(/onclick="([^"]*)"/)||[])[1],t:m[3].replace(/<[^>]*>/g,' ')}));
const pulsa=re=>{const b=botones().find(b=>b.on&&re.test(b.t));if(!b)return false;require('vm').runInContext(b.on,ctx);return true;};
const caso=(nombre,f)=>{let ok=false,extra='';try{const r=f();ok=Array.isArray(r)?!!r[0]:!!r;extra=Array.isArray(r)?r[1]:'';}catch(e){extra=e.message;}t(nombre,ok,extra);};
const med=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),STATS=['resistencia','velocidad','subida','bajada'];

const corredor=(id,v,o={})=>({id,name:o.name||'Corredor '+id,flag:'🇪🇸',spec:'todoterreno',age:27,potential:'medio',salary:100,currentSalary:100,role:'normal',bio:'',stats:Object.fromEntries(STATS.map(k=>[k,v])),...o});
// Un club a medida, con todas las carreras abiertas si no se dice otra cosa y sin nada pendiente
const club=(o={},v=70)=>{for(const k in mem)delete mem[k];avisos.length=0;const g=T.freshState();Object.assign(g,{gameMode:'club',_saveSlot:0,screen:'clubHub'});T.setG(g);
  const d=g.clubModeData=T.initClubModeData('Mi club','montanero','comercial','equilibrado');
  Object.assign(d,{reputacion:85,socios:90,presupuesto:20000,plantilla:['a','b','c','d'].map(x=>corredor(x,v)),pendingEvent:null},o);return d;};
const todas=(d,ids)=>T.CLUB_RACES.forEach(r=>d.calAssignments[r.id]=[...(ids||d.plantilla.slice(0,4).map(x=>x.id))]);
const entera=()=>{ctx.doClubSimulateSeason();ctx.doClubHastaElFinal?.();};   // v128: sin pararse a decidir
const corre=()=>{D().pendingEvent=null;entera();return D().seasonResults;};
const cierra=()=>{const d=D(),c=T.clubSeasonClosing(d);d.pendingEvent=null;ctx.doClubNextSeason(c.socioGain,c.socioLoss,c.closing);return D();};
const recarga=()=>{ctx.autoSave();ctx.loadSlot(0);return D();};
const evento=(id,d=D())=>{if(!ctx.clubPreparaEvento)return copia(T.CLUB_EVENTS.find(e=>e.id===id));for(let i=0;i<40;i++){const ev=ctx.clubPreparaEvento(T.CLUB_EVENTS.find(e=>e.id===id),d);if(ev)return ev;}return null;};

console.log('\n── RC-07 · Un club, una carrera, un premio ──');
{
  let repes=0,premios=0,mal=0,carreras=0;
  for(let i=1;i<=40;i++){semilla(ctx,i);const d=club({},92);todas(d);const R=corre();
    for(const r of T.CLUB_RACES){const x=R.filter(z=>z.race.id===r.id&&!z.dnf);if(!x.length)continue;carreras++;
      if(new Set(x.map(z=>z.pos)).size!==x.length)repes++;const con=x.filter(z=>z.prize>0);if(con.length>1)premios++;
      const m=x.sort((a,b)=>a.pos-b.pos)[0],toca=Math.round(r.prize*(m.pos===1?1:m.pos===2?0.6:m.pos===3?0.4:0));if(m.prize!==toca)mal++;}}
  t('nadie del club comparte puesto', repes===0, repes+' de '+carreras);
  t('cada carrera paga un premio como mucho', premios===0, premios);
  t('y es el del mejor puesto', mal===0, mal);
  // cansancio
  const perf=n=>{let s=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({});todas(d,['a']);s+=corre()[n].perf;}return s/60;};
  t('correrlo todo cansa: la última cuesta más que la primera', perf(0)-perf(9)>8, `${perf(0).toFixed(0)} y ${perf(9).toFixed(0)}`);
  caso('y el calendario lo dice', ()=>{const d=club({});todas(d,['a']);G().screen='clubCalendar';const x=texto();return [/Cargados de más/.test(x)&&/Con cansancio: Corredor/.test(x),x.slice(0,300)];});
  // el dinero, a lo largo
  const {partida}=process.env.TG_JS?{}:require('./simula-club');
  if(partida){const L=[];for(let i=1;i<=40;i++)L.push(partida(i,{}));const m=(y,k)=>med(L.map(x=>x.c[y-1]).filter(Boolean).map(z=>z[k]));
    t('el primer año se pierde dinero', L.filter(x=>x.c[0].neto<0).length>30, L.filter(x=>x.c[0].neto<0).length+' de 40');
    t('en la 8.ª se gana, sin que sobre', m(8,'neto')>10000&&m(8,'neto')<24000, Math.round(m(8,'neto')));
    t('Élite no llega antes de la 6.ª', L.every(x=>!x.elite||x.elite>=6), Math.min(...L.map(x=>x.elite||99)));}
}

console.log('\n── RC-24 · Se abandona, y evitarlo sirve ──');
{
  const riesgo=(o={},fil='comercial')=>{let n=0,k=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({filosofia:fil,...o});todas(d);const R=corre();n+=R.length;k+=R.filter(r=>r.dnf).length;}return k/n;};
  const base=riesgo(),fisio=riesgo({staff:{fisio:true}}),cli=riesgo({instalaciones:{gimnasio:false,clinica:true,residencia:false,marketingHQ:false}}),est=riesgo({},'estrategico');
  t('hay abandonos', base>0.05&&base<0.3, (base*100).toFixed(1)+' %');
  t('el fisio los baja', fisio<base*0.75, (fisio*100).toFixed(1)+' %');t('la clínica también', cli<base*0.85, (cli*100).toFixed(1)+' %');t('y la filosofía Estratégica', est<base*0.75, (est*100).toFixed(1)+' %');
  caso('«sin abandonos» no se regala sin correr', ()=>{const d=club({});d.seasonObjective=copia(T.CLUB_OBJECTIVES.find(o=>o.id==='no_abandono'));corre();return D().seasonObjectiveMet===false;});
  caso('un abandono sale como «No terminó», no como 99.º', ()=>{const d=club({});todas(d);semilla(ctx,4);corre();G().screen='clubSimulate';let x='';for(let i=0;i<10;i++){G()._clubSimIdx=i;x+=texto();}return [D().seasonResults.some(r=>r.dnf)&&/No terminó/.test(x)&&!/99\.º/.test(x)];});
}

console.log('\n── RC-25 y RC-124 · Socios y balance ──');
{
  const mkt=s=>{const d=club({socios:s,reputacion:10,instalaciones:{gimnasio:false,clinica:false,residencia:false,marketingHQ:true}});d.seasonObjective=null;entera();cierra();return D().socios-s;};
  t('la prensa trae menos socios cuanto más grande es el club', mkt(20)>15&&mkt(200)<=0, `${mkt(20)} con 20, ${mkt(200)} con 200`);
  // lo que enseña el balance es lo que queda
  let bien=0,n=0,ej='';
  for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({presupuesto:i%3?6000:-4000,socios:20+i,reputacion:30+i%60,cohesion:40,staff:{marketing:true},instalaciones:{gimnasio:false,clinica:false,residencia:false,marketingHQ:true},clubSponsors:[{...T.CLUB_SPONSORS_POOL[i%6],seasonsLeft:1}]});
    T.generateClubObjective();todas(d);corre();G().screen='clubSeasonEnd';const x=texto();cierra();const q=D().historial.at(-1),eu=(q.presupuesto<0?'−':'')+'€'+String(Math.abs(q.presupuesto)).replace(/\B(?=(\d{3})+$)/g,'.');
    n++;const ok=x.includes('→ '+q.socios+' ')&&x.includes('→ '+q.reputacion+' ')&&x.includes(q.cohesion+'/100')&&x.includes('Presupuesto '+eu)&&D().socios===q.socios;if(ok)bien++;else if(!ej)ej=JSON.stringify(q)+x.slice(-500);}
  t('el balance enseña cómo queda el club, y así queda', bien===n, `${bien} de ${n} ${ej}`);
}

console.log('\n── RC-32 · El 0 es 0 ──');
{
  const p=c=>{let s=0;for(let i=1;i<=80;i++){semilla(ctx,i);const d=club({cohesion:c});s+=T.simClubRace(d.plantilla[0],T.CLUB_RACES[0],d).perf;}return s/80;};
  t('con cohesión 0 se rinde menos que con 25', p(0)<p(25)-2, `${p(0).toFixed(1)} y ${p(25).toFixed(1)}`);
  caso('y no salta a 50 al correr', ()=>{const d=club({cohesion:0});d.plantilla.forEach(r=>r.role='normal');entera();return [D().cohesion<10,D().cohesion];});
  caso('los conflictos de cohesión baja salen también con 0', ()=>{let n=0;for(let i=0;i<400;i++){semilla(ctx,i);const d=club({cohesion:0,reputacion:10});T.generateClubEvent();if(/^cle_tension/.test(D().pendingEvent?.id||''))n++;}return [n>20,n];});
}

console.log('\n── RC-64 · Con la temporada corrida, solo queda cerrar ──');
{
  let d=club({staff:{entrenador:true,psicologo:true,marketing:true}});todas(d);corre();const antes=T.clubSeasonClosing(D()).closing;
  d=recarga();ctx.doClubFireStaff('entrenador');ctx.doClubFireStaff('psicologo');ctx.doClubFireStaff('marketing');ctx.doClubRelease(0);
  t('despedir después no ahorra el año', T.clubSeasonClosing(D()).closing===antes&&D().plantilla.length===4&&Object.keys(D().staff).length===3);
  G().screen='clubHub';const x=texto();t('el hub solo lleva al balance', /Ver balance/.test(x)&&!/Plantilla \(/.test(x)&&!/Staff técnico/.test(x), x.slice(0,200));
  const n=D().presupuesto;entera();ctx.doClubSign(T.CLUB_RUNNER_POOL[5].id);ctx.doClubBuyInstalacion('gimnasio',500);t('ni se corre ni se compra otra vez', D().presupuesto===n);
}

console.log('\n── RC-65, 69 y 175 · Los eventos ──');
{
  let otro=0,n=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({});d.pendingEvent=evento('cle8');if(!d.pendingEvent)break;n++;const quien=d.plantilla.find(r=>d.pendingEvent.title.startsWith(r.name));todas(d);
    if(i%2){ctx.doClubEvent(1);if(!quien||D().plantilla.some(r=>r.id===quien.id)||D().plantilla.length!==3||Object.values(D().calAssignments).some(l=>l.includes(quien.id)))otro++;}
    else{ctx.doClubEvent(0);if(!quien||D().plantilla.find(r=>r.id===quien.id).currentSalary!==150||D().plantilla.filter(r=>r.currentSalary!==100).length!==1)otro++;}}
  t('le pasa a quien dice el evento, y deja de estar apuntado', n===60&&otro===0, `${otro} de ${n}`);
  otro=0;n=0;for(let i=1;i<=400&&n<25;i++){semilla(ctx,i);const d=club({reputacion:20,seasonSimulated:true,cuentas:{sueldos:0,staff:0}});d.plantilla.forEach(r=>r.potential='alto');D().seasonResults=[];const c=T.clubSeasonClosing(d);ctx.doClubNextSeason(c.socioGain,c.socioLoss,c.closing);
    const ev=D().pendingEvent;if(!ev||!/quiere (llevarse|ficharte) a/.test(ev.title))continue;n++;const q=D().plantilla.find(r=>ev.title.includes(r.name));ctx.doClubEvent(ev.options.length-1);if(D().plantilla.some(r=>r.id===q.id))otro++;}
  t('y al que quiere un rival, también', n>5&&otro===0, `${otro} de ${n}`);
  // todo efecto está escrito en la pantalla
  const falta=[];for(const def of T.CLUB_EVENTS){semilla(ctx,9);const d=club({staff:{fisio:true},reputacion:55,socios:40,clubSponsors:[{...T.CLUB_SPONSORS_POOL[0],seasonsLeft:1}]});let ev=null;try{ev=evento(def.id);}catch(e){}
    if(!ev){falta.push(def.id+' no sale');continue;}
    for(let i=0;i<ev.options.length;i++){const d2=club({staff:{fisio:true},reputacion:55,socios:40,cohesion:50,clubSponsors:[{...T.CLUB_SPONSORS_POOL[0],seasonsLeft:1}]});d2.pendingEvent=copia(ev);G().screen='clubEvent';const o=ev.options[i];
      const bloque=(html().match(/<button class="pz-opcion[\s\S]*?<\/button>/g)||[])[i]||'',x=bloque.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
      const a={rep:d2.reputacion,soc:d2.socios,coh:d2.cohesion,din:d2.presupuesto,n:d2.plantilla.length,sue:d2.plantilla.reduce((s,r)=>s+r.currentSalary,0),pat:d2.clubSponsors.length};ctx.doClubEvent(i);const e=D();
      const dice=(v,re)=>!v||re.test(x);const num=v=>(v>0?'\\+':'−')+Math.abs(v);
      if(!dice(e.reputacion-a.rep,new RegExp(num(e.reputacion-a.rep)+' de reputación'))||!dice(e.socios-a.soc,new RegExp(num(e.socios-a.soc)+' socio'))||!dice(e.cohesion-a.coh,new RegExp(num(e.cohesion-a.coh)+' de cohesión'))
        ||!dice(e.presupuesto-a.din,new RegExp((e.presupuesto>a.din?'\\+':'−')+'€'+Math.abs(e.presupuesto-a.din)))||!dice(e.plantilla.length<a.n,/se va/)||!dice(e.plantilla.length>a.n,/entra en la plantilla/)
        ||!dice(e.plantilla.length===a.n&&e.plantilla.reduce((s,r)=>s+r.currentSalary,0)!==a.sue,/\/mes a /)||!dice(e.clubSponsors.length<a.pat,/pierdes €/)||!dice(!!o.recorte,/equipo técnico cuesta/)||!dice(!!o.abre,/se abre/))falta.push(def.id+'/'+i+': '+x);}}
  t('cada opción dice todo lo que hace', falta.length===0, falta.slice(0,3).join(' · '));
  t('ningún evento enseña una llave sin rellenar', T.CLUB_EVENTS.every(e=>{club({staff:{fisio:true},reputacion:55,socios:40,clubSponsors:[{...T.CLUB_SPONSORS_POOL[0]}]});const v=ctx.clubPreparaEvento?evento(e.id):null;return v&&!/[{}]/.test(JSON.stringify([v.title,v.options.map(o=>o.text)]));}));
  caso('no se puede correr sin contestar', ()=>{const d=club({});todas(d);d.pendingEvent=evento('cle4')||{title:'x',options:[]};ctx.doClubSimulateSeason();return !D().seasonSimulated&&G().screen==='clubEvent';});
  caso('la invitación de la federación abre la carrera ese año', ()=>{const d=club({reputacion:55,socios:20});d.pendingEvent=evento('cle_rep1');ctx.doClubEvent(0);d.calAssignments.clr9=['a'];const R=corre();const si=R.some(r=>r.race.id==='clr9');cierra();return si&&!D().abreExtra;});
  caso('recortar el staff se nota en el cierre', ()=>{let d=club({staff:{fisio:true}});const a=T.clubSeasonClosing(d).staffCost;d.presupuesto=100;d.pendingEvent=evento('cle_crisis1');ctx.doClubEvent(2);return T.clubSeasonClosing(D()).staffCost<a*0.7;});
  caso('con Residencia caben 8 también por un evento', ()=>{const d=club({instalaciones:{gimnasio:false,clinica:false,residencia:true,marketingHQ:false}});d.plantilla=['a','b','c','d','e','f'].map(x=>corredor(x,60));d.pendingEvent=evento('cle3');ctx.doClubEvent(0);return [D().plantilla.length===7,D().plantilla.length];});
  t('sin sitio no viene nadie a preguntar', (()=>{const d=club({});d.plantilla=['a','b','c','d','e','f'].map(x=>corredor(x,60));try{return ctx.clubPreparaEvento(T.CLUB_EVENTS.find(e=>e.id==='cle3'),d)===null;}catch(e){return false;}})());
  caso('el talento local no es siempre la misma persona', ()=>{const s=new Set();for(let i=0;i<30;i++){semilla(ctx,i);club({});s.add(evento('cle3').title);}return [s.size>15,s.size];});
  const sale=(o,re)=>{let n=0;for(let i=0;i<1500;i++){semilla(ctx,i);const d=club({cohesion:80,...o});T.generateClubEvent();const id=D().pendingEvent?.id;if(re.test(id||''))n++;}return n;};
  const c0=sale({},/^(cle4|cle8)$/),c1=sale({staff:{psicologo:true}},/^(cle4|cle8)$/),m0=sale({},/^(cle7|cle_buena2)$/),m1=sale({filosofia:'tecnico'},/^(cle7|cle_buena2)$/);
  t('el psicólogo reduce los conflictos', c1<c0*0.75, `${c0} y ${c1}`);t('la filosofía Técnica atrae más prensa', m1>m0*1.4, `${m0} y ${m1}`);
}

console.log('\n── RC-67 · Objetivos ──');
{
  const obj=(id,o,f)=>{const d=club(o);d.seasonObjective=copia(T.CLUB_OBJECTIVES.find(x=>x.id===id));f&&f(d);d.pendingEvent=null;entera();return D();};
  caso('«Cerrar en positivo» falla si cierras en rojo', ()=>{const d=obj('presupuesto',{presupuesto:500,socios:5});const m=d.seasonObjectiveMet;cierra();return [m===false&&D().presupuesto<0,m+' '+D().presupuesto];});
  caso('«30 socios» cuenta los que llegan este año', ()=>{semilla(ctx,5);const d=obj('socios_30',{socios:24,reputacion:60},x=>{x.plantilla.forEach(r=>STATS.forEach(k=>r.stats[k]=92));todas(x);});return d.seasonObjectiveMet===true;});
  let malos=[];for(let i=0;i<1200;i++){semilla(ctx,i);const d=club({reputacion:i%101,socios:3+i%200,presupuesto:(i%40)*500});T.generateClubObjective();const id=D().seasonObjective.id;
    if(id==='subir_nivel'&&(d.reputacion>=90&&d.socios>=100||d.reputacion<20)||id==='socios_30'&&(d.socios>=30||d.socios<15)||id==='socios_80'&&(d.socios>=80||d.socios<40))malos.push(id+' con rep '+d.reputacion+' y '+d.socios);}
  t('no se pide lo imposible ni lo que ya tienes', malos.length===0, malos.length+' · '+malos.slice(0,3).join(' · '));
  caso('subir de nivel sube de nivel', ()=>{const d=obj('subir_nivel',{reputacion:69,socios:75},x=>{x.nivelInicio=1;x.plantilla.forEach(r=>STATS.forEach(k=>r.stats[k]=94));todas(x);});return [d.seasonObjectiveMet===true&&T.CLUB_LEVELS[2].label==='Club Nacional'];});
}

console.log('\n── RC-68 · Retirarse ──');
{
  let max=0,avisa=0,adios=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({presupuesto:90000});d.plantilla[0].age=36;for(let y=0;y<9;y++){const v=D().plantilla.find(r=>r.id==='a');if(v)max=Math.max(max,v.age);corre();const iba=v&&v.ultima;cierra();if(iba)avisa++;adios+=(D().despedidas||[]).filter(r=>r.name==='Corredor a').length;if(D().finOferta)ctx.doClubTrasElite(false);D().plantilla.filter(r=>r.id!=='a').forEach(r=>r.age=25);}}
  t('nadie corre con más de 42', max<=42&&max>=39, max);t('todos se despiden, y habiéndolo avisado', adios===60&&avisa===60, `${adios} despedidas, ${avisa} avisos`);
  caso('la despedida tiene su pantalla y se sigue', ()=>{const d=club({});d.plantilla[0].ultima=true;d.plantilla[0].age=39;corre();cierra();const x=texto();return [G().screen==='clubDespedida'&&/Cuelga las zapatillas/.test(x)&&/Corredor a/.test(x)&&pulsa(/Seguir/)&&G().screen==='clubHub',x.slice(0,200)];});
  const cae=e=>{let s=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({presupuesto:90000});d.plantilla[0].age=e;corre();cierra();const r=D().plantilla.find(x=>x.id==='a');if(r)s+=med(Object.values(r.stats))-70;}return s/60;};
  t('el cuerpo pesa más cada año', cae(34)<0.2&&cae(37)<cae(34)-0.5, `${cae(34).toFixed(2)} a los 34, ${cae(37).toFixed(2)} a los 37`);
  caso('quien se va no vuelve al mercado', ()=>{semilla(ctx,2);const d=club({presupuesto:90000});const r=T.CLUB_RUNNER_POOL[0];d.plantilla.push({...copia(r),currentSalary:150,role:'normal'});ctx.doClubRelease(4);let vuelve=0;for(let y=0;y<6;y++){corre();cierra();if(D().finOferta)ctx.doClubTrasElite(false);if((D().mercado||[]).some(x=>x.id===r.id))vuelve++;}return [D().mercado.length===4&&vuelve===0,vuelve];});
  caso('sin gente, siempre queda quien corra', ()=>{const d=club({presupuesto:-3000});d.plantilla.forEach(r=>{r.age=42;r.ultima=true;});corre();cierra();return [D().plantilla.length>=2,D().plantilla.length];});
}

console.log('\n── RC-70 · Roles y cantera ──');
{
  let d=club({});G().screen='clubPlantilla';let x=texto();const def=id=>T.CLUB_ROLES[id];
  t('cada botón de rol lleva su nombre', ['capitan','promesa','especialista','gregario','normal'].filter(k=>k!=='promesa').every(k=>new RegExp(def(k).label.replace(/\{(.*)\|(.*)\}/,'($1|$2)')).test(x)));
  caso('y el elegido dice lo que hace', ()=>{ctx.doClubSetRole('plantilla',0,'especialista');return texto().includes(def('especialista').desc);});
  caso('Promesa, solo hasta los 25', ()=>{ctx.doClubSetRole('plantilla',1,'promesa');const no=D().plantilla[1].role;D().plantilla[1].age=24;ctx.doClubSetRole('plantilla',1,'promesa');return no==='normal'&&D().plantilla[1].role==='promesa';});
  caso('los canteranos cobran lo que dice su tarjeta', ()=>{club({});const a=ctx.clubMonthlyWage();D().cantera.push(corredor('z',45,{age:18,currentSalary:60}));return ctx.clubMonthlyWage()===a+60;});
  caso('y se les puede dejar marchar', ()=>{G().screen='clubPlantilla';const n=D().cantera.length;ctx.doClubRelease(0,'cantera');return n===1&&D().cantera.length===0&&D().plantilla.length===4;});
  caso('suben sea cual sea su rol, y no por encima del tope', ()=>{club({});D().cantera=[corredor('y',70,{age:22,role:'especialista'})];corre();cierra();const sube=D().plantilla.some(r=>r.id==='y');club({});D().plantilla=['a','b','c','d','e','f'].map(z=>corredor(z,60));D().cantera=[corredor('y',70,{age:21,role:'promesa'})];corre();cierra();return [sube&&D().plantilla.length===6&&D().cantera.length===1,sube+' '+D().plantilla.length];});
  const esp=(spec,id)=>{const r=T.CLUB_RACES.find(q=>q.id===id);let a=0,b=0;for(let i=1;i<=60;i++){semilla(ctx,i);const e=club({specialty:'mixto'},55);a+=T.simClubRace(corredor('s',55,{spec,role:'especialista'}),r,e).perf;semilla(ctx,i);b+=T.simClubRace(corredor('s',55,{spec}),r,e).perf;}return (a-b)/60;};
  t('el Especialista lo es en lo suyo, también en un club mixto', esp('montanero','clr3')>12&&esp('montanero','clr6')<1, `${esp('montanero','clr3').toFixed(1)} y ${esp('montanero','clr6').toFixed(1)}`);
}

console.log('\n── RC-119 a RC-123 ──');
{
  t('RC-119 · las carreras van por fecha', T.CLUB_RACES.every((r,i,a)=>!i||r.month>=a[i-1].month), T.CLUB_RACES.map(r=>r.month).join());
  const v=T.CLUB_RACES.find(r=>r.id==='clr3'),p=(spec,st)=>{let s=0;for(let i=1;i<=80;i++){semilla(ctx,i);const d=club({specialty:'mixto'});s+=T.simClubRace(corredor('p',55,{spec,stats:{resistencia:55,velocidad:55,subida:55,bajada:55,...st}}),v,d).perf;}return s/80;};
  t('RC-119 · en un vertical gana quien sube', p('montanero',{subida:70})>p('tecnico',{bajada:70})+5, `${p('montanero',{subida:70}).toFixed(0)} y ${p('tecnico',{bajada:70}).toFixed(0)}`);
  caso('RC-120 · los rivales salen con sus cifras de verdad', ()=>{const d=club({temporada:10});G().screen='clubRivals';const x=texto();return [d.rivalClubs.every(r=>new RegExp(`${r.name} .*?${r.rep}/100 · ${r.socios} socios`).test(x))];});
  caso('RC-120 · y al nacional se le puede superar', ()=>{const d=club({presupuesto:9e5});d.historial=[];for(let y=0;y<12;y++){corre();cierra();if(D().finOferta)ctx.doClubTrasElite(false);D().dissolved=false;}return [Math.max(...D().rivalClubs.map(r=>r.rep))<95,D().rivalClubs.map(r=>r.rep).join()];});
  const plan=(o,sel)=>{const d=club(o);G()._monthlySelections=sel;ctx.doClubApplyMonthlyFull();return D();};
  caso('RC-121 · «Resultados» sube el rendimiento, y ganas cobrando como primero', ()=>{let a=0,b=0;for(let i=1;i<=60;i++){semilla(ctx,i);let d=plan({},{training:'conservador',focus:'marketing',budget:'ahorrar'});d.cohesion=50;b+=T.simClubRace(d.plantilla[0],T.CLUB_RACES[0],d).perf;semilla(ctx,i);d=plan({},{training:'conservador',focus:'resultados',budget:'ahorrar'});d.cohesion=50;a+=T.simClubRace(d.plantilla[0],T.CLUB_RACES[0],d).perf;}return [(a-b)/60>3&&!/r\.pos-1/.test(String(ctx.doClubSimulateSeason)),(a-b)/60];});
  const firma=(ids,o)=>{const d=club({clubSponsors:[],...o});ids.forEach(id=>ctx.doClubAddSponsor(id));return D().clubSponsors.map(s=>s.id);};
  t('RC-122 · caben los mismos se firme en el orden que se firme', firma(['cs4','cs5','cs1','cs2','cs3'],{filosofia:'montanero'}).length===2&&firma(['cs1','cs2','cs3','cs4','cs5'],{filosofia:'montanero'}).length===2);
  t('RC-122 · con Comercial, tres', firma(['cs1','cs2','cs3','cs4','cs5'],{filosofia:'comercial'}).length===3);
  caso('RC-122 · el que rescinde tarda un año en volver', ()=>{club({clubSponsors:[],socios:10,reputacion:60});ctx.doClubAddSponsor('cs6');corre();cierra();ctx.doClubAddSponsor('cs6');const no=D().clubSponsors.length;corre();cierra();ctx.doClubAddSponsor('cs6');return [no===0&&D().clubSponsors.length===1,no+' '+D().clubSponsors.length];});
  caso('RC-122 · lo que cuesta fallar está escrito', ()=>{club({});G().screen='clubSponsors';return /pierdes 3 de reputación/.test(texto());});
  caso('RC-123 · el entreno específico mejora a cada uno en lo suyo', ()=>['estrategico','comercial','montanero'].every(f=>{const d=plan({filosofia:f,plantilla:[corredor('a',50,{spec:'montanero'}),corredor('b',50,{spec:'fondista'}),corredor('c',50,{spec:'tecnico'})]},{training:'tecnico',focus:'marketing',budget:'ahorrar'});return d.plantilla[0].stats.subida===55&&d.plantilla[1].stats.resistencia===55&&d.plantilla[2].stats.bajada===55;}));
  const aguanta=f=>{const d=club({filosofia:f});todas(d,['a']);let n=0;for(let i=0;i<40;i++){}return ctx.clubAguante?ctx.clubAguante(d):0;};
  t('RC-123 · la Estratégica aguanta más carreras', aguanta('estrategico')===aguanta('montanero')+2);
}

console.log('\n── RC-125 a RC-127 y los menores ──');
{
  const vistos=new Set();for(let i=1;i<=60;i++){semilla(ctx,i);club({});D().plantilla=[];D().seasonSimulated=true;D().cuentas={sueldos:0,staff:0};const c=T.clubSeasonClosing(D());ctx.doClubNextSeason(c.socioGain,c.socioLoss,c.closing);G().screen='clubPlantilla';const x=texto();T.CLUB_RUNNER_POOL.forEach(r=>{if(x.includes(r.name))vistos.add(r.id);});}
  t('RC-125 · en el mercado acaban saliendo casi todos', vistos.size>=24, vistos.size+' de 30');
  caso('RC-125 · recargar no cambia el mercado', ()=>{semilla(ctx,3);club({});corre();cierra();const a=JSON.stringify(D().mercado);return a.length>50&&JSON.stringify(recarga().mercado)===a;});
  caso('RC-125 · siguen llegando jóvenes al cabo de los años', ()=>{club({presupuesto:9e5});for(let y=0;y<12;y++){corre();cierra();if(D().finOferta)ctx.doClubTrasElite(false);}return [D().juveniles.length===3&&D().juveniles.every(r=>r.age<=20),JSON.stringify(D().juveniles.map(r=>r.age))];});
  caso('RC-125 · dos clubes de Veteranos no son el mismo', ()=>{const s=new Set();for(let i=1;i<=40;i++){semilla(ctx,i);T.initClubModeData('x','montanero','montanero','veteranos').plantilla.map(r=>r.name).sort().join().split('|').forEach(z=>s.add(z));}return [s.size>10,s.size];});
  let pasa=0;for(let i=1;i<=60;i++){semilla(ctx,i);const d=club({},30);todas(d);corre().forEach(r=>{if(!r.dnf&&r.pos>(r.de||r.rivals))pasa++;});}
  t('RC-126 · nadie queda «19.º de 18»', pasa===0, pasa);
  caso('RC-126 · la crónica cuenta los podios que son', ()=>{const d=club({});d.seasonSimulated=true;d.seasonResults=T.CLUB_RACES.slice(0,9).map(race=>({race,runner:d.plantilla[0],pos:3,perf:80,prize:0,rivals:18,dnf:false}));G().screen='clubSeasonEnd';const x=texto();return [/9 podios/.test(x)&&!/Tres podios/.test(x),x.slice(0,250)];});
  caso('RC-126 · lo que sube entrenando no se recorta al cerrar', ()=>{const d=club({});d.plantilla=[corredor('a',82,{potential:'bajo',age:27}),corredor('b',60)];G()._monthlySelections={training:'intensivo',focus:'marketing',budget:'invertir'};ctx.doClubApplyMonthlyFull();const s=D().plantilla[0].stats.subida;corre();cierra();return [s===82&&D().plantilla[0].stats.subida===82,s];});
  caso('RC-127 · cada club sale con su nombre en la lista de partidas', ()=>{club({temporada:7});const l=T.slotLabel({ts:1,state:copia(G())});return [/Mi club · temporada 7 · reputación 85/.test(l.linea||''),l.linea];});
  caso('D-30 · un solo sitio para el plan del año', ()=>{club({});return !/mes\b[^·]*\?|Foco del mes/.test(texto())&&pulsa(/plan de la temporada/i)&&G().screen==='clubMonthly';});
  caso('D-33 · «Tres temporadas» pide tres', ()=>{club({presupuesto:9e5});const a=T.ACHIEVEMENTS.find(x=>x.id==='cm_season_3');const v=[];for(let y=0;y<3;y++){corre();cierra();v.push(a.check());}return [v.join()==='false,false,true',v.join()];});
  caso('D-34 · dos Ander se distinguen en el calendario', ()=>{const d=club({});d.plantilla[0].name='Ander Uno';d.plantilla[1].name='Ander Dos';G().screen='clubCalendar';const x=texto();return /Ander U\./.test(x)&&/Ander D\./.test(x);});
  caso('D-34 · la fundación dice el dinero de verdad', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'club',screen:'clubCreate',_clubUnlockedHint:true});T.setG(g);const x=texto();ctx.document.getElementById('x');ctx.doClubCreate();return [x.includes('€'+D().presupuesto+' de presupuesto'),D().presupuesto];});
}

console.log('\n── RC-74 · El final ──');
{
  const historia=n=>Array.from({length:n},(_,i)=>({temporada:i+1,socios:20+i,reputacion:20+i,presupuesto:100*i,cohesion:50,wins:1,podiums:2}));
  caso('al acabar la 15.ª, el club se despide', ()=>{const d=club({temporada:15,historial:historia(14),reputacion:50,socios:40});d.plantilla.forEach(r=>r.age=25);corre();cierra();const x=texto();return [G().screen==='clubFinal'&&D().fin==='quince'&&/15 temporadas/.test(x)&&!/Seguir hasta/.test(x),G().screen+' '+x.slice(0,200)];});
  caso('y no hay 16.ª: ni recargando ni desde el hub', ()=>{recarga();G().screen='clubHub';html();const n=D().historial.length;ctx.doClubNextSeason(0,0,0);return G().screen==='clubFinal'&&D().historial.length===n&&n===15;});
  const aElite=()=>{semilla(ctx,6);const d=club({temporada:8,historial:historia(7),reputacion:89,socios:115},95);d.plantilla.forEach(r=>r.age=25);todas(d);corre();cierra();return D();};
  caso('al llegar a Élite se ofrece dejarlo', ()=>{aElite();const x=texto();return [G().screen==='clubFinal'&&!D().fin&&/Club Élite/.test(x)&&/lo más alto/.test(x)&&/Seguir hasta la temporada 15/.test(x),G().screen+' '+D().reputacion+' '+D().socios];});
  caso('dejarlo cierra la historia', ()=>pulsa(/lo más alto/)&&D().fin==='elite'&&G().screen==='clubFinal'&&recarga().fin==='elite'&&/historia cerrada/.test(T.slotLabel({ts:1,state:copia(G())}).linea));
  caso('seguir es seguir, y no se vuelve a ofrecer', ()=>{aElite();pulsa(/Seguir hasta/);const h=G().screen;D().plantilla.forEach(r=>r.age=25);corre();cierra();return h==='clubHub'&&!D().finOferta&&G().screen==='clubHub';});
  caso('en la Carrera de Vida cuenta quién fuiste', ()=>{aElite();Object.assign(G(),{carreraVida:true,lifecyclePhase:'club',careerHistory:[{pos:1,time:1},{pos:5,time:1}]});G().runner.name='Ane';G().runner.age=63;D()._coachingHistory={years:9,coachReputation:74};const x=texto();return [/Corriste\. 2 carreras terminadas, 1 victoria/.test(x)&&/Entrenaste\. 9 años/.test(x),x.slice(0,700)];});
  caso('Élite pide también socios: no basta la reputación heredada', ()=>{club({reputacion:95,socios:30});G().screen='clubHub';const x=texto();return [/Para ser Club Nacional: 60 socios/.test(x),x.slice(0,300)];});
}

// ══ Tanda 5b (v128) ══
console.log('\n── RC-203 · El Gregario y el carácter ──');
{
  const race=T.CLUB_RACES.find(r=>r.id==='clr4'),riesgo=(rol,p,mio)=>{const d=club({});d.plantilla[1].role=rol;d.plantilla[1].personality=p;return ctx.clubRiesgo(d.plantilla[mio?1:0],race,d,0,d.plantilla.slice(0,3));};
  caso('con un Gregario al lado se abandona menos', ()=>[riesgo('gregario','obediente')<riesgo('normal','obediente')*0.6,riesgo('gregario','obediente')+' y '+riesgo('normal','obediente')]);
  caso('a él no le protege nadie', ()=>riesgo('gregario','obediente',true)===riesgo('normal','obediente',true));
  caso('y cuánto, según su carácter', ()=>riesgo('gregario','obediente')<riesgo('gregario','motivado')&&riesgo('gregario','motivado')<riesgo('gregario','rebelde'));
  caso('abandonan menos de verdad, corriendo', ()=>{const n=rol=>{let k=0;for(let i=1;i<=250;i++){semilla(ctx,i);const d=club({});d.plantilla[3].role=rol;d.plantilla[3].personality='obediente';todas(d);k+=corre().filter(r=>r.dnf&&r.runner.id!=='d').length;}return k;};const a=n('gregario'),b=n('normal');return [a<b*0.65,a+' y '+b];});
  t('todos los corredores tienen carácter', [...T.CLUB_RUNNER_POOL,...T.CLUB_YOUTH_POOL].every(r=>T.CLUB_CARACTER?.[r.personality]&&T.PERSONALITY_LABEL[r.personality]));
  t('son los mismos cinco que en Entrenador', Object.keys(T.CLUB_CARACTER||{}).sort().join()===Object.keys(T.PERSONALITY_LABEL).sort().join());
  caso('los que llegan nuevos, también', ()=>{const d=club({});const s=new Set();for(let i=0;i<80;i++)s.add(ctx.clubGenera(d,{min:20,max:30}).personality);return [s.size===5,[...s].join()];});
  const une=(p,wins,dnfs,anios)=>{const d=club({});Object.assign(d.plantilla[0],{role:'capitan',personality:p,seasonsInClub:anios||0});return ctx.clubCapitanUne(d,wins,dnfs);};
  caso('cada capitán une a su manera', ()=>une('rebelde',1,0)>0&&une('rebelde',0,0)<0&&une('perfeccionista',0,3)<une('perfeccionista',0,0)&&une('quemado',1,0,0)===0&&une('quemado',1,0,2)>0&&une('obediente',0,3)===une('obediente',2,0));
  caso('con un capitán motivado rinden todos más', ()=>{const p=x=>{const d=club({});Object.assign(d.plantilla[0],{role:'capitan',personality:x});return ctx.clubRendimiento(d.plantilla[2],race,d,0);};return p('motivado')>p('obediente')+1;});
  caso('la ficha dice lo que hace cada carácter', ()=>Object.keys(T.CLUB_CARACTER).every(p=>{const d=club({});d.plantilla.forEach(r=>r.personality=p);G().screen='clubPlantilla';const x=texto(),c=T.CLUB_CARACTER[p];
    return x.includes(ctx.gen(T.PERSONALITY_LABEL[p].label,d.plantilla[0]))&&Object.entries(c.capitan).every(([k,v])=>x.includes((v<0?'−':'+')+Math.abs(v)))&&x.includes(Math.round(c.protege*100)+' % menos de abandonos')&&x.includes('−'+c.banquillo);}));
  caso('en la Carrera de Vida, tu atleta entra con el suyo', ()=>{const f=String(ctx.applyLifeClubFounding);return /personality:a\.personality/.test(f);});
}

console.log('\n── RC-204 · Lo que gasta la cohesión ──');
{
  // Una temporada sin azar: nadie gana ni abandona, y se mira lo que queda
  const cierraCoh=(o,f)=>{const d=club({cohesion:60,filosofia:'comercial',...o});d.plantilla.forEach(r=>{r.personality='obediente';});todas(d,d.plantilla.map(r=>r.id));f&&f(d);return ctx.clubCohesionDelAnio(d,0,0);};
  const nada=ctx.clubCohesionDelAnio?cierraCoh():{partes:[1]};
  t('con todos corriendo y cobrando parecido, no duele nada', nada.partes.length===0&&nada.fin===60, JSON.stringify(nada));
  caso('dejar a alguien sin correr, sí, y a unos más que a otros', ()=>{const deja=p=>cierraCoh({},d=>{d.plantilla[3].personality=p;todas(d,['a','b','c']);}).fin;return [deja('motivado')<deja('obediente')&&deja('obediente')<60,deja('motivado')+' y '+deja('obediente')];});
  caso('que uno cobre menos de la mitad que otro, también', ()=>cierraCoh({},d=>{d.plantilla[0].currentSalary=300;}).fin===60-3*T.CLUB_COHESION.sueldo);
  caso('y se arregla subiéndole el sueldo', ()=>{const d=club({});d.plantilla[0].currentSalary=310;G().screen='clubPlantilla';const n=()=>ctx.clubGrietas(d).filter(g=>g.tipo==='sueldo').length,a=n(),si=pulsa(/Subirle a €160\/mes/);return [a===3&&si&&n()===2,a+' '+n()];});
  caso('fichar a uno no; a tres de golpe, sí', ()=>{const con=n=>cierraCoh({fichajes:n}).fin;return con(1)===60&&con(3)===60-2*T.CLUB_COHESION.fichaje;});
  caso('y se cuentan al fichar, solo ese año', ()=>{semilla(ctx,3);const d=club({presupuesto:90000});ctx.clubAbreTemporada(d);d.pendingEvent=null;ctx.doClubSign(d.mercado[0].id);ctx.doClubSign(d.mercado[0].id);const n=d.fichajes;todas(d);corre();cierra();return [n===2&&D().fichajes===0,n+' '+D().fichajes];});
  caso('el psicólogo lo deja en la mitad', ()=>{const v=s=>{const d=club({staff:s});d.plantilla[3].personality='motivado';todas(d,['a','b','c']);return ctx.clubGrietas(d)[0].v;};return [v({})===-9&&v({psicologo:true})>=-5,v({})+' '+v({psicologo:true})];});
  caso('cuanto más alta, más cuesta subirla', ()=>{const s=c=>{const d=club({cohesion:c});todas(d);return ctx.clubCohesionDelAnio(d,3,0).fin-c;};return [s(40)===12&&s(75)===6&&s(98)<=1,[s(40),s(75),s(98)].join()];});
  caso('se avisa antes de correr, en el hub y en el calendario', ()=>{const d=club({});d.plantilla[3].name='Uxue Lizaso';todas(d,['a','b','c']);const re=/Uxue, sin correr en todo el año/;const h=texto();G().screen='clubCalendar';return re.test(h)&&re.test(texto());});
  caso('y el balance dice de dónde sale', ()=>{let ok=0;for(let i=1;i<=30;i++){semilla(ctx,i);const d=club({cohesion:60,seasonObjective:null});d.plantilla[3].name='Uxue Lizaso';todas(d,['a','b','c']);corre();G().screen='clubSeasonEnd';const x=texto(),c=D().cuentas.cohesion;
    if(/· Uxue, sin correr/.test(x)&&x.includes('60 → '+D().cohesion+'/100')&&c.partes.every(p=>x.includes((p.v<0?'−':'+')+Math.abs(p.v)+' ')))ok++;}return [ok===30,ok];});
}

console.log('\n── RC-205 y RC-206 · Lo que se compra y lo que se hereda ──');
{
  const obra=o=>({instalaciones:{gimnasio:false,clinica:false,residencia:false,marketingHQ:false,...o}});
  const perf=o=>{const d=club(o);return ctx.clubRendimiento(d.plantilla[0],T.CLUB_RACES[0],d,0);},ries=o=>{const d=club(o);return ctx.clubRiesgo(d.plantilla[0],T.CLUB_RACES[5],d,0);};
  caso('el gimnasio, +4', ()=>Math.round(perf(obra({gimnasio:true}))-perf(obra({})))===4);
  caso('la clínica, un 60 % menos de abandonos', ()=>Math.abs(ries(obra({clinica:true}))/ries(obra({}))-0.4)<0.01);
  caso('y nadie arrastra molestias', ()=>{const R=[{runner:{id:'a'},dnf:true,pos:99},{runner:{id:'b'},dnf:false,pos:2}],sin=ctx.clubFormaDe(R,club(obra({}))),con=ctx.clubFormaDe(R,club(obra({clinica:true})));return sin.a<0&&sin.b>0&&!con.a&&con.b>0;});
  caso('el club hereda la mitad de tu reputación', ()=>{const g=T.freshState();Object.assign(g,{gameMode:'medio',carreraVida:true,lifecyclePhase:'coach',coachReputation:80,money:0,screen:'clubCreate',_clubFromLife:true,_saveSlot:0});T.setG(g);ctx.doClubCreate();return [D().reputacion===50,D().reputacion];});
}

console.log('\n── RC-198 · Decidir mientras corren ──');
{
  const parada=()=>D().curso&&D().curso.parada;
  const hasta=tipo=>{let n=0;while(D().curso&&parada().tipo!==tipo&&n++<20){if(parada().tipo==='grande')ctx.doClubTactica('ritmo');else ctx.doClubSigueTemporada();}return parada();};
  caso('para antes de cada carrera grande, y a mitad de año', ()=>{const d=club({});todas(d);ctx.doClubSimulateSeason();const v=[];let n=0;while(D().curso&&n++<20){const p=parada();v.push(p.tipo==='mitad'?'mitad':p.race);if(p.tipo==='mitad')ctx.doClubSigueTemporada();else ctx.doClubTactica('ritmo');}
    return [v.join()==='clr10,clr9,clr4,mitad,clr7'&&D().seasonSimulated&&D().seasonResults.length===40,v.join()];});
  caso('un club de pueblo no se para antes de las suyas', ()=>{const d=club({reputacion:10,socios:10});todas(d);ctx.doClubSimulateSeason();return [parada().tipo==='mitad',JSON.stringify(parada())];});
  caso('se enseña lo corrido y luego se decide, pulsando', ()=>{const d=club({});todas(d);ctx.doClubSimulateSeason();const a=G().screen,x=texto(),si=pulsa(/Seguir →/),b=G().screen,y=texto();return [a==='clubSimulate'&&/Carrera 1 de 10/.test(x)&&si&&b==='clubParada'&&/Maratón de Harrigorri/.test(y)&&/A por todas/.test(y)&&pulsa(/A por todas/)&&D().seasonResults.filter(r=>r.race.id==='clr10').every(r=>r.tactica==='arriesgar'),a+' '+b+' '+y.slice(0,200)];});
  const med2=(tac,k)=>{let s=0;for(let i=1;i<=120;i++){semilla(ctx,i);const d=club({}),R=ctx.clubCorre(T.CLUB_RACES.find(r=>r.id==='clr4'),d.plantilla,d,{},tac);s+=k(R);}return s;};
  caso('arriesgar rinde más y rompe más; asegurar, al revés', ()=>{const p=t=>med2(t,R=>med(R.map(r=>r.perf))),c=t=>med2(t,R=>R.filter(r=>r.dnf).length);return [p('arriesgar')>p('ritmo')&&p('ritmo')>p('asegurar')&&c('arriesgar')>c('ritmo')*1.5&&c('asegurar')<c('ritmo'),[c('asegurar'),c('ritmo'),c('arriesgar')].join()];});
  caso('el riesgo que enseña cada botón es el que se corre', ()=>{const d=club({});d.plantilla=d.plantilla.slice(0,2);todas(d);ctx.doClubSimulateSeason();hasta('grande');G().screen='clubParada';const b=botones().filter(x=>/doClubTactica/.test(x.on||'')),race=T.CLUB_RACES.find(r=>r.id===parada().race);
    return b.length===3&&Object.keys(T.CLUB_TACTICAS).every((k,i)=>b[i].t.includes(Math.round(ctx.clubRiesgo(d.plantilla[0],race,d,d.curso.llevan.a||0,d.plantilla,k)*100)+' %'));});
  caso('a mitad de año se cambia lo que queda, no lo corrido', ()=>{const d=club({});todas(d,['a','b']);ctx.doClubSimulateSeason();hasta('mitad');const e=D();ctx.doClubToggleAssign('clr1','c');ctx.doClubToggleAssign('clr8','c');ctx.doClubSign(T.CLUB_RUNNER_POOL[3].id);const ok=!e.calAssignments.clr1.includes('c')&&e.calAssignments.clr8.includes('c')&&e.plantilla.length===4;ctx.doClubHastaElFinal();return ok&&D().seasonResults.some(r=>r.race.id==='clr8'&&r.runner.id==='c');});
  caso('y antes de una grande no se cambia a nadie', ()=>{const d=club({});todas(d,['a','b']);ctx.doClubSimulateSeason();hasta('grande');ctx.doClubToggleAssign('clr8','c');return !D().calAssignments.clr8.includes('c');});
  caso('quien no terminó llega con molestias, y se ve', ()=>{let v=0,n=0;for(let i=1;i<=40;i++){semilla(ctx,i);const d=club({});todas(d);ctx.doClubSimulateSeason();hasta('mitad');G().screen='clubParada';const caen=new Set(D().seasonResults.filter(r=>r.dnf).map(r=>r.runner.id));if(!caen.size)continue;n++;if([...caen].every(id=>D().curso.forma[id]===T.CLUB_FORMA.tocado)&&/Con molestias \(−8\)/.test(texto()))v++;}return [n>10&&v===n,v+' de '+n];});
  caso('recargar a mitad deja la temporada donde estaba', ()=>{const d=club({});todas(d);ctx.doClubSimulateSeason();hasta('mitad');G().screen='clubParada';const a=JSON.stringify([D().curso,D().seasonResults.length,D().presupuesto]);recarga();const b=JSON.stringify([D().curso,D().seasonResults.length,D().presupuesto]);return [a===b&&G().screen==='clubParada'&&pulsa(/Seguir la temporada/)&&!D().curso?.parada?.tipo?.includes('mitad'),a.slice(0,200)];});
  caso('desde el hub se vuelve, y con la temporada en marcha no se toca nada', ()=>{const d=club({});todas(d);ctx.doClubSimulateSeason();G().screen='clubHub';const x=texto(),n=D().presupuesto;ctx.doClubBuyInstalacion('gimnasio');ctx.doClubSimulateSeason();ctx.doClubNextSeason();const quieto=D().presupuesto===n&&!!D().curso;G().screen='clubHub';return [quieto&&/Temporada en marcha/.test(x)&&!/Plantilla \(/.test(x)&&pulsa(/Seguir la temporada/)&&G().screen==='clubSimulate',x.slice(0,300)];});
  caso('quien no quiera decidir, que sigan solos', ()=>{const d=club({});todas(d);ctx.doClubSimulateSeason();hasta('mitad');G().screen='clubParada';return pulsa(/Que sigan sin mí/)&&D().seasonSimulated&&!D().curso;});
  caso('una temporada sin carreras acaba', ()=>{club({});ctx.doClubSimulateSeason();return D().seasonSimulated&&!D().curso;});
}
t.done('EL CLUB CUADRA');
