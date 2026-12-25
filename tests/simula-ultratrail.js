// node tests/simula-ultratrail.js [partidas] [bloque] — juega Ultratrail, la ultra y el Backyard cambiando una sola cosa cada
// vez, para calibrar sus números. No entra en npm run check.
//   bloque: vidas · carrera · tiempo · backyard · finales (sin él, todos)
//   TG_JS=<copia de js/> node tests/simula-ultratrail.js   mide otra copia
// Las vidas son carreras deportivas enteras, hasta el epílogo: compra el material, pide el sorteo cada año, entrena lo que más
// le falta para su próxima carrera, recupera y acepta el backyard de otoño.
const {build,domStub,semilla}=require('./_bundle');
const {T,ctx}=build(['freshState','ULTRA_RACES','UT_PLANES','UT_MATERIAL','UT_ZAPAS_VIDA','UT_PREPS','BY_EVENTOS','BY_CORREDORES']);
domStub(ctx);ctx.scrollTo=()=>{};['render','autoSave','showToast','checkAndUnlockAchievements'].forEach(f=>{ctx[f]=()=>{};});
const N=Number(process.argv[2]||60),SOLO=process.argv[3]||'',G=()=>T.getG(),R=()=>ctx.Math.random();
const med=l=>l.reduce((a,b)=>a+b,0)/(l.length||1),pc=(n,d)=>(100*n/(d||1)).toFixed(0)+' %';
const hms=s=>{const m=Math.round(s/60);return `${Math.floor(m/60)}h${String(m%60).padStart(2,'0')}`;};
const race=id=>T.ULTRA_RACES.find(r=>r.id===id),bloque=(n,f)=>{if(!SOLO||n===SOLO){console.log('\n══ '+n);f();}};
function nueva(o={}){
  T.setG(T.freshState());ctx.utNueva({nombre:'Ane',perfil:o.perfil||'veterano',edad:o.edad||30});const g=G(),u=g.ut;
  u.dinero=o.dinero??9999;u.calendario.forEach(x=>{x.cancelada=false;});
  if(o.prep!=null)Object.keys(u.prep).forEach(k=>{u.prep[k]=o.prep;});if(o.preps)Object.assign(u.prep,o.preps);
  if(o.mat!==false)u.material={frontal:true,bastones:true,chaqueta:true,zapatillasKm:0};
  if(o.vet)u.veterania=o.vet;if(o.carga)u.carga=o.carga;
  return g;
}
// Los sucesos (v140): contesta al azar entre lo que se puede. S.eventos=false los quita; S.elige:n, siempre la misma
function contesta(S,m,decide){const L=m.choices.filter(c=>!c.no);return decide((S.elige!=null?L[Math.min(S.elige,L.length-1)]:L[Math.floor(R()*L.length)]).i);}
function pasaUltra(S,salida){if(S.eventos===false||!ctx.ultraPasaAlgo)return;const e=ctx.ultraPasaAlgo(salida);if(e)contesta(S,ctx.montaUltra(e.id),ctx.ultraDecide);}
function pasaBy(S,donde){if(S.eventos===false||!ctx.byPasaAlgo)return;const e=ctx.byPasaAlgo(donde);if(e)return contesta(S,ctx.montaBy(e),ctx.byDecide);}
// ── La carrera ──
const RITMO={
  fijo:()=>'steady',apretar:()=>'push',conservar:()=>'conservar',
  // Lee la carrera: aprieta con cuerpo, afloja sin él
  lee:(c,r)=>{const b=G().selectedRaces[0].bloques[c.bloque],p=Math.min(r.energy,r.legs),larga=c.noches>=2;
    if(b.tipo==='subida')return larga||p<60?'conservar':'steady';if(b.tipo==='llano')return p>35?'push':'steady';
    return !larga&&p>45&&c.lucidez>30?'push':p<20&&b.tipo==='bajada'?'conservar':'steady';},
  // Aprieta donde el terreno ayuda
  terreno:(c,r)=>{const b=G().selectedRaces[0].bloques[c.bloque],p=Math.min(r.energy,r.legs);return p>45&&(b.tipo==='llano'||b.tipo==='subida')?'push':'steady';},
  mezcla:()=>R()<0.4?'push':'steady',
};
function corre(S={}){
  const c=ctx.ultraCarrera(),r=G().runner,fr=RITMO[S.ritmo||'fijo'];let p=0;pasaUltra(S,true);
  while(!c.fin&&p++<90){
    const res=ctx.ultraCorrerBloque(fr(c,r));if(res==='fin'||c.fin)break;pasaUltra(S);
    if(c.enBolsa){if(ctx.ultraBateriaEnBolsa(c))ctx.ultraParar('bateria');if(r.energy<78)ctx.ultraParar('comer');if(c.pies>=2)ctx.ultraParar('pies');else if(c.pies===1)ctx.ultraParar('calcetines');
      if(c.sueno||c.lucidez<25)ctx.ultraParar('dormir');c.enBolsa=false;c.paradaUsada=[];}
    if(S.bebe!==false)ctx.ultraParar('beber');if(S.come!==false&&r.energy<78)ctx.ultraParar('comer');
    if(c.sueno||(c.noches>=2&&c.lucidez<25))ctx.ultraParar('dormir');
    if(c.sueno)c.sueno=false;
  }
  return {ok:c.fin?.kind==='finisher',motivo:c.fin?.motivo||'',km:c.fin?.km,t:G().time,pos:c.fin?.pos,n:c.fin?.finishers,c};
}
function filaCarrera(n,id,o,S={}){
  const L=[];let ctl=0,caidas=0,indices=[];
  for(let i=1;i<=N;i++){
    semilla(ctx,i);const g=nueva(o);if(o.reco)ctx.utSectores(race(id)).forEach(s=>ctx.utSubirReco(id,s,o.reco));
    if(o.tiempo)g.ut.vispera={id,t:1,variante:o.variante||'completo',tiempo:o.tiempo};
    ctx.ultraStart({carrera:id,repuesto:race(id).noches?'bolsa':'sin',bastones:true,chaqueta:o.chaqueta!==false});
    const x=corre(S);L.push(x);if(x.c.controles.length)ctl++;caidas+=x.c.caidas||0;
    if(x.ok){ctx.utCerrarCarrera();indices.push(g.ut.historial[0].indice);}
  }
  const ok=L.filter(x=>x.ok),mot=m=>L.filter(x=>!x.ok&&x.motivo===m).length;
  console.log(n.padEnd(46),'| termina',pc(ok.length,N).padStart(5),'|',hms(med(ok.map(x=>x.t))),'|',med(ok.map(x=>x.pos)).toFixed(0)+'.º de '+med(ok.map(x=>x.n)).toFixed(0),'| índice',med(indices).toFixed(0),'| barrera',mot('barrera'),'lesión',mot('lesion'),'· control',pc(ctl,N),'· caídas',(caidas/N).toFixed(2));
}
// ── El backyard ──
function tirada(S,dif,corredor,ultra){
  ctx.byStart(ultra||{corredor,dificultad:dif});const b=G().by;let p=0,cuela=null;pasaBy(S,'salida');
  while(b.phase!=='end'&&p++<400){
    if(b.lap>0)ctx.byALaLineaLogica();
    if(S.fuerte)ctx.byFarolFuerte();
    const e=S.esf||['suave','medio','vivo'].find(x=>ctx.byTiempoPrevisto(x)<=(S.margen||57))||'vivo';
    if(ctx.bySalir(e)==='end')break;pasaBy(S,'vuelta');ctx.byEntrarCorral();if(pasaBy(S,'corral')==='silla'){ctx.byTerminar();break;}
    if(S.sienta==='siempre'&&ctx.byHacer('sentarse')==='silla'){ctx.byTerminar();break;}
    if(S.come==='gel')while(b.energia<80&&b.corral>=1&&b.corralUsado.filter(x=>x==='gel').length<8)ctx.byHacer('gel');
    else if(S.come!=='nada')while(b.energia<80&&b.corral>=5)ctx.byHacer('comer');
    if(b.pies)ctx.byHacer('pies');
    if(b.lucidez<35&&b.inv.cafeina)ctx.byPalanca('cafeina');
    if(S.animo&&b.animo<55){if(b.inv.musica&&b.musicaHasta<=b.lap)ctx.byPalanca('musica');if(b.animo<45&&b.inv.llamada)ctx.byPalanca('llamada');if(b.animo<45&&b.inv.ropa)ctx.byPalanca('ropa');while(b.animo<55&&b.corral>=2)ctx.byHacer('equipo');}
    if(b.lucidez<55)ctx.byHacer('siesta');
    if(S.pacto&&!b.pacto){const r=ctx.byVivos().find(x=>x.name);if(r)ctx.byPactar(r.id);}
    if(S.sienta==='resto'){let k=0;while(b.corral>=3&&k++<8&&!b.result)if(ctx.byHacer('sentarse')==='silla'){ctx.byTerminar();}if(b.phase==='end')break;}
    if(S.tarde&&ctx.byVivos().length+1>=5&&(S.tarde===1||ctx.byVivos().length+1<=S.tarde))ctx.byFarolTarde();
    if(S.vista&&ctx.byVivos().length===1){let k=0;while(b.corral>=2&&k++<(S.vista==='repite'?9:1)&&!b.farol.sentado?.cuela)if(!ctx.byFarolSentado())break;cuela=!!b.farol.sentado?.cuela;}
  }
  return {gana:b.result?.kind==='gana',laps:b.lap,ultimo:Math.max(0,...b.rivals.map(r=>r.outLap)),circ:b.circ.id,animo:b.animo,cuela,silla:/Te sentaste/.test(b.result?.why||'')};
}
function filaBackyard(n,S,dif='nacional',quien=['liebre','metronomo','veterano','mental']){
  const out=quien.map(q=>{const L=[];for(let i=1;i<=N;i++){semilla(ctx,i);T.setG(T.freshState());L.push(tirada(S,dif,q));}return L;}),L=out.flat();
  console.log(n.padEnd(34),'|',dif.padEnd(13),'| gana',out.map(l=>pc(l.filter(x=>x.gana).length,l.length).padStart(5)).join(' '),'| vueltas',med(L.map(x=>x.laps)).toFixed(0),'· último rival en la',med(L.map(x=>x.ultimo+1)).toFixed(0),'· ánimo final',med(L.map(x=>x.animo)).toFixed(0),'· silla',pc(L.filter(x=>x.silla).length,L.length),
    L.some(x=>x.cuela!=null)?'· cuela '+pc(L.filter(x=>x.cuela).length,L.filter(x=>x.cuela!=null).length):'');
  return L;
}
// ── Una vida entera ──
function vida(sem,S={}){
  semilla(ctx,sem);T.setG(T.freshState());const edad0=[28,29,30,31,32][sem%5];
  ctx.utNueva({nombre:'Bot',perfil:['rodador','montanero','veterano'][sem%3],edad:edad0});const g=G(),u=g.ut,anios=[];let paradas=0,entradas=0;
  for(let y=1;y<=30;y++){
    const m=u.material,compra=id=>{const p=T.UT_MATERIAL.find(x=>x.id===id).precio;if(!ctx.utNoPuedeComprar(id)&&(ctx.utEscalon().materialGratis||u.dinero>p+200))ctx.utComprar(id);};
    ['chaqueta','frontal','bastones'].forEach(id=>{if(!m[id])compra(id);});if(m.zapatillasKm>=T.UT_ZAPAS_VIDA)compra('zapatillas');
    if(S.sorteo!==false)ctx.utSolicitarSorteo();
    ['collado','macizo','branas','tresvalles','leire','hielo','costa'].filter(id=>ctx.utCal(id)).forEach(id=>{const r=race(id),d=ctx.utExigencia(r);
      const listo=r.tipo==='preparacion'||(m.chaqueta&&(S.todo||u.prep.base>=d.base*0.55));if(listo&&ctx.utObjetivos().length<(S.max||5)&&u.dinero>250)ctx.utInscribirse(id);});
    if(S.voluntario&&(S.voluntario==='siempre'||u.temporada%2===0))ctx.utApuntarse('millas','voluntario');
    if(S.backyard!==false)ctx.utAceptarBackyard(S.modesto&&ctx.utBackyardNiveles?ctx.utBackyardNiveles().at(-1):undefined);
    let p=0;
    while(u.semana<=52&&p++<160){
      const ci=ctx.utCiclo();
      if(ci.fase==='backyard'){const dif=ctx.utBackyardDif();ctx.utEmpezarBackyard();const b=g.by;b._d=dif;
        const x=(()=>{const t0=ctx.byStart;ctx.byStart=()=>{};try{return tirada({animo:S.animo},dif);}finally{ctx.byStart=t0;}})();void x;ctx.utCerrarBackyard();continue;}
      if(ctx.utObjetivoHoy()&&u.semana>=(S.respeta?u.recuperaHasta:0)){ctx.utVispera();const d=ctx.utObjetivoHoy();
        if(d.noches&&!m.chaqueta){u.planes=u.planes.filter(x=>x.id!==d.id);continue;}
        if(d.major)entradas++;
        ctx.ultraStart({carrera:d.id,repuesto:d.noches?'bolsa':'sin',bastones:m.bastones,chaqueta:m.chaqueta});corre({ritmo:S.ritmo||'fijo'});ctx.utCerrarCarrera();continue;}
      if(ci.fase==='recuperacion'){const s0=u.semana;ctx.utRecuperar(S.recupera||'cruzado');paradas+=u.semana-s0;continue;}
      if(ci.fase==='libre'){ctx.utAvanzar();continue;}
      const d=ctx.utDef(ci.obj.id),se=ctx.utSemaforo(d),falta=k=>{const z=se.find(q=>q.k===k);return z.pide-z.v;};
      if(S.reco&&u.dinero>700&&u.semana>=u.recuperaHasta){const sec=ctx.utSectores(d).find(x=>ctx.utReco(d.id,x)<2);if(sec)ctx.utReconocerSector(d.id,sec);}
      const plan=S.plan&&ci.fase==='especifico'?S.plan:ci.fase==='afinado'?'afinar':T.UT_PLANES[ci.fase].filter(x=>!x.coste||u.dinero>x.coste+1200).map(x=>[x.id,Object.entries(x.gana).reduce((a,[k,v])=>a+v*Math.max(0.2,falta(k)),0)]).sort((a,b)=>b[1]-a[1])[0][0];
      const t=ctx.utTocaTirada()?['noche','mochila','nutricion','solo'][Math.floor(R()*4)]:null;if(ctx.utHacerFase(plan,S.vol||(u.carga>55?'suave':'normal'),t)==='ok'&&S.eventos!==false&&ctx.utPasaAlgo){const e=ctx.utPasaAlgo();if(e)contesta(S,ctx.montaUt(e.id),ctx.utDecide);}
    }
    const ix=ctx.utIndice();
    anios.push({t:u.temporada,edad:g.runner.age,ix:ix.valido?ix.valor:0,sem:(u.semanasRecupera||{})[u.temporada]||0,st:{...g.runner.stats},prep:med(Object.values(u.prep)),dinero:u.dinero,esc:u.escalon});
    const fin=ctx.utEpilogoDisparado();if(fin)return {u,g,anios,fin,edad0,paradas,entradas};
    const pos=ctx.utEscalonesPosibles();ctx.utNuevaTemporada(['profesional','material',S.escalon||'completa','completa'].find(e=>pos.includes(e)));
  }
  return {u,g,anios,fin:'nunca',edad0,paradas,entradas};
}
function filaVida(n,S){
  const L=[];for(let i=1;i<=N;i++)L.push(vida(i,S));
  const H=L.map(x=>x.u.historial),ed=x=>x.g.runner.age,en=(t,k)=>med(L.map(x=>{const a=x.anios[Math.min(t,x.anios.length)-1];return typeof k==='function'?k(a):a[k];}));
  const by=H.flat().filter(h=>h.id==='backyard'),difs={};by.forEach(h=>{const d=difs[h.dif]=difs[h.dif]||[0,0];d[1]++;if(h.kind==='gana')d[0]++;});
  const ix=(id)=>med(H.flat().filter(h=>h.id===id&&h.indice).map(h=>h.indice)).toFixed(0);
  console.log('\n· '+n);
  console.log('  final a los',med(L.map(ed)).toFixed(1),`(de ${Math.min(...L.map(ed))} a ${Math.max(...L.map(ed))}; antes de los 42, ${L.filter(x=>ed(x)<42).length})`,'· temporadas',med(L.map(x=>x.u.temporada)).toFixed(1),'· por edad',pc(L.filter(x=>x.fin==='edad').length,N));
  console.log('  la grande: entra',med(L.map(x=>x.entradas)).toFixed(1),'· termina',med(H.map(h=>h.filter(x=>x.id==='millas'&&x.kind==='finisher').length)).toFixed(1),'· (en 15 años: entra',med(L.map(x=>x.u.historial.filter(h=>h.id==='millas'&&h.t<=15).length)).toFixed(1)+')','· por vía',['sorteo','espera','indice','voluntario'].map(v=>v+' '+med(L.map(x=>x.u.sorteos.filter(s=>s.via===v).length)).toFixed(1)).join(', '));
  console.log('  T5/T10/T15: dinero',[5,10,15].map(t=>en(t,'dinero').toFixed(0)).join('/'),'· preparación',[5,10,15].map(t=>en(t,'prep').toFixed(0)).join('/'),'· índice',[5,10,15].map(t=>en(t,'ix').toFixed(0)).join('/'),'· vel+sub+baj',[1,5,10,15].map(t=>en(t,a=>a.st.velocidad+a.st.subida+a.st.bajada).toFixed(0)).join('/'));
  console.log('  índice por carrera: Collado',ix('collado'),'Macizo',ix('macizo'),'la grande',ix('millas'),'Costa',ix('costa'),'· máx. de la vida',med(L.map(x=>Math.max(...x.anios.map(a=>a.ix)))).toFixed(0),'· sponsor',pc(L.filter(x=>x.anios.some(a=>a.esc==='material')).length,N),'profesional',pc(L.filter(x=>x.anios.some(a=>a.esc==='profesional')).length,N));
  console.log('  backyard: gana',pc(by.filter(h=>h.kind==='gana').length,by.length),'·',Object.entries(difs).map(([k,[a,b]])=>`${k} ${a}/${b}`).join(' · '),'· vueltas',med(by.map(h=>h.laps)).toFixed(0),'· secuelas',med(L.map(x=>x.u.secuelas.length)).toFixed(1),'· veteranía',med(L.map(x=>x.u.veterania)).toFixed(0),'· semanas parado al año',(med(L.map(x=>x.paradas/x.u.temporada))).toFixed(1),'· podios',med(H.map(h=>h.filter(x=>x.pos&&x.pos<=3).length)).toFixed(1));
  return L;
}

module.exports={T,ctx,vida,tirada,corre,nueva,race};
if(require.main===module){
bloque('carrera',()=>{
  ['tresvalles','collado','leire','macizo','branas','hielo','costa','millas'].forEach(id=>filaCarrera(`${id} · preparación 75`,id,{prep:75}));
  Object.keys(RITMO).forEach(r=>filaCarrera(`macizo · ritmo ${r}`,'macizo',{prep:60},{ritmo:r}));
  Object.keys(RITMO).forEach(r=>filaCarrera(`collado · ritmo ${r}`,'collado',{prep:60},{ritmo:r}));
  ['fijo','apretar','lee'].forEach(r=>filaCarrera(`millas · ritmo ${r}`,'millas',{prep:80},{ritmo:r}));
  filaCarrera('macizo · sin chaqueta','macizo',{prep:60,chaqueta:false});filaCarrera('macizo · recorrido conocido','macizo',{prep:60,reco:2});
  filaCarrera('macizo · carga 90','macizo',{prep:60,carga:90});filaCarrera('macizo · veteranía 100','macizo',{prep:60,vet:100});
  filaCarrera('macizo · sin comer','macizo',{prep:60},{come:false});filaCarrera('macizo · sin beber','macizo',{prep:60},{bebe:false});
});
bloque('tiempo',()=>{
  if(ctx.ultraPasaAlgo)['macizo','millas','collado'].forEach(id=>{filaCarrera(`${id} · sin sucesos`,id,{prep:60},{eventos:false});[0,1,2].forEach(n=>filaCarrera(`${id} · siempre la opción ${n+1}`,id,{prep:60},{elige:n}));});
  ['nublado','calor','lluvia','tormenta','frio'].forEach(t=>filaCarrera(`macizo · ${t}`,'macizo',{prep:60,tiempo:t}));
  [['base',95],['encaje',95],['estomago',95],['nocturna',95],['termica',95]].forEach(([k,v])=>['nublado','calor'].forEach(t=>filaCarrera(`macizo · ${t} · ${k} ${v}, lo demás 45`,'macizo',{prep:45,preps:{[k]:v},tiempo:t})));
  filaCarrera('macizo · calor · todo 45','macizo',{prep:45,tiempo:'calor'});filaCarrera('macizo · nublado · todo 45','macizo',{prep:45,tiempo:'nublado'});
});
bloque('backyard',()=>{
  Object.keys(T.BY_EVENTOS).forEach(d=>{filaBackyard('sensato',{},d);filaBackyard('sensato y cuida el ánimo',{animo:1},d);filaBackyard('se sienta con lo que sobra',{sienta:'resto'},d);});
  filaBackyard('se sienta una vez',{sienta:'siempre'});filaBackyard('solo geles',{come:'gel'});filaBackyard('sin comer',{come:'nada'});filaBackyard('siempre suave',{esf:'suave'});filaBackyard('siempre vivo',{esf:'vivo'});
  filaBackyard('entra tarde siempre',{tarde:1,animo:1});filaBackyard('entra tarde cuando quedan 9',{tarde:9,animo:1});filaBackyard('sale fuerte siempre',{fuerte:1});filaBackyard('pacta',{pacto:1,animo:1});filaBackyard('se sienta a la vista',{vista:1,animo:1});filaBackyard('a la vista, repite',{vista:'repite'});
  if(ctx.byPasaAlgo){filaBackyard('sin sucesos',{eventos:false});[0,1,2].forEach(n=>filaBackyard(`siempre la opción ${n+1}`,{elige:n}));}
  const L=filaBackyard('sensato (por circuito)',{animo:1},'nacional',['metronomo']);['corrible','mixto','tecnico'].forEach(c=>{const l=L.filter(x=>x.circ===c);console.log('   ',c,pc(l.filter(x=>x.gana).length,l.length),'de',l.length);});
});
bloque('finales',()=>{
  const ops=[];['corta','normal','larga'].forEach(e=>['refugio','vivac'].forEach(d=>ops.push([e,d])));
  const mejor=pr=>{const sobra=pr.km-pr.hechoKm,dias=pr.dias-pr.dia,hace=sobra/Math.max(1,dias);return hace>38&&pr.piernas>60&&pr.energia>60&&pr.animo>=30?'larga':hace<24&&pr.piernas<45?'corta':pr.piernas<33?'corta':'normal';};
  [['final normal',{prep:80,vet:95,sec:4}],['sin prepararse',{prep:45,vet:40,sec:0}]].forEach(([n,o])=>['cordillera','cimas','grande'].forEach(id=>['refugio','vivac','según'].forEach(d=>{let ok=0,an=0,k=0;for(let i=1;i<=N*4;i++){semilla(ctx,i);const g=nueva(o),u=g.ut;u.secuelas=Array.from({length:o.sec},()=>({t:1,txt:'x'}));u.sorteos=[{t:1,id:'millas',entro:false}];ctx.utElegirEpilogo('proyecto');ctx.utEmpezarProyecto(id);const pr=u.final.proyecto;let st='sigue';while(st==='sigue'){st=ctx.utEtapa(mejor(pr),d==='según'?(pr.piernas>70&&pr.animo>50?'vivac':'refugio'):d);an+=pr.animo;k++;}if(st==='hecho')ok++;}
    console.log(`${n} · ${id} · ${d}`.padEnd(40),'| lo hace',pc(ok,N*4),'· ánimo',(an/k).toFixed(0));})));
});
bloque('vidas',()=>{
  filaVida('normal: siempre a ritmo fijo',{});filaVida('lee la carrera',{ritmo:'lee',animo:1});filaVida('pide la reducida',{escalon:'reducida'});
  filaVida('voluntario un año sí y otro no',{voluntario:1});filaVida('voluntario siempre',{voluntario:'siempre'});
  filaVida('vuelve siempre antes de tiempo',{recupera:'volver'});filaVida('dos carreras al año, sin backyard',{max:2,backyard:false});filaVida('se apunta a todo',{todo:1,max:9});filaVida('reconoce los recorridos',{reco:1});filaVida('cuida el ánimo y va al backyard de debajo',{animo:1,modesto:1});
});
}
