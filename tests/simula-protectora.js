// node tests/simula-protectora.js [partidas] — juega La Protectora con dos criterios (al azar y leyendo los gestos)
// y cuatro bases de seguidores, para calibrar sus números. No entra en npm run check.
const path=require('path');const raiz=path.join(__dirname,'..'),N=Number(process.argv[2]||150);
const {build}=require(path.join(raiz,'tests','_bundle.js'));
const {T,ctx}=build(['freshState','cnAddDog','cnInitDog','CN_REV','PR_GESTOS','PR_PROGRAMAS','PR_CAUSAS','PR_FAMILIAS','PR_EVENTOS','prAcogidos','prPlazas','prHoras','prHorasUsadas','prProg','prNeto','prPerro','PR_OBRAS','serializableState','sanitizeState'].filter(Boolean));
ctx.confirm=()=>true;ctx.scrollTo=()=>{};ctx.render=()=>{};
const {domStub}=require(path.join(raiz,'tests','_bundle.js'));domStub(ctx);
const bien={miedo:'calma',dolor:'clinica',energia:'trabajo',duelo:'casa',perros:'grupo',educacion:'escuela'};
// Lo que deduce quien lee los gestos: puntos por causa (1 si es de una sola, 0,5 si es ambiguo)
function lee(d){const p={};d.gestos.forEach(g=>{const x=T.PR_GESTOS.find(y=>y.id===g.id);x.causas.forEach(c=>{p[c]=(p[c]||0)+1/x.causas.length;});});return Object.entries(p).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);}
function juega(modo,seg,meses){
  T.setG(T.freshState());const G=T.getG();G.gameMode='canicross';G.runner.name='X';G.followers=seg;G.runner.age=46;G.cnMoney=500;G.cnRev=T.CN_REV;
  const p0=T.cnAddDog(T.cnInitDog('Txuri','mestizo'));p0.retired=true;p0.status='casa';p0.destiny='casa';
  ctx.prAbrir();const p=G.prote;let minimo=1e9;const espera=[];
  for(let m=0;m<meses&&!p.fin;m++){
    // Adopciones
    p.ofertas.slice().forEach(o=>{const of=p.ofertas.find(x=>x.id===o.id);if(!of)return;const d=T.prPerro(of.perro);
      if(modo!=='azar'&&of.tipo==='familia'){const f=T.PR_FAMILIAS.find(x=>x.id===of.fam),l=lee(d).slice(0,1);if(f.mal.includes(l[0])&&d.suelto<85)return;}
      ctx.prAdoptar(of.id);espera.push(d.meses);});
    // Entradas: el prudente guarda hueco segÃºn horas
    p.puerta.slice().forEach(d=>{const tope=modo==='lector'?Math.min(T.prPlazas(),Math.floor(T.prHoras()/10)):T.prPlazas();if(T.prAcogidos().length<tope)ctx.prAceptar(d.id);});
    // Obras cuando hay colchÃ³n
    if(modo!=='azar')for(const o of T.PR_OBRAS)if(!p.obras.includes(o.id)&&(!o.antes||p.obras.includes(o.antes))&&G.cnMoney>o.coste+350&&(o.id!=='cheniles1'||T.prHoras()>=48)&&(o.id!=='cheniles2'||T.prHoras()>=56)){ctx.prObra(o.id);break;}
    // Programas
    const ac=T.prAcogidos();ac.forEach(d=>{d.programa='basico';});
    ac.slice().sort((a,b)=>b.suelto-a.suelto).forEach(d=>{
      let pr='basico';
      if(modo==='azar')pr=T.PR_PROGRAMAS[2+Math.floor(Math.random()*6)].id;
      else{const l=lee(d);pr=bien[l[0]];
        // si dos meses con lo mismo y la lÃ­nea no sube, prueba lo segundo
        const L=d.linea;if(d._ult===pr&&L.length>2&&L[L.length-1]-L[L.length-2]<5&&l[1])pr=bien[l[1]];d._ult=pr;}
      ctx.prPrograma(d.id,pr);
    });
    ctx.prCerrarMes();minimo=Math.min(minimo,G.cnMoney);if(p.fin)break;ctx.prSeguir();
    if(p.evento){const e=T.PR_EVENTOS.find(x=>x.id===p.evento);let i=modo==='azar'?Math.floor(Math.random()*2):(G.cnMoney>250?0:e.op.findIndex(o=>!(o.d<0)));if(i<0)i=0;ctx.prEventoElegir(i);if(p.evento)ctx.prEventoElegir(1-i);}
    if(p.rojo>0&&modo!=='azar'){ctx.prCrisis('campania');if(p.rojo>0)ctx.prCrisis('federacion');if(p.rojo>0)ctx.prCrisis('pausa');}
    if(!isFinite(G.cnMoney)||!isFinite(p.repu))throw new Error('NaN');
  }
  const mes=p.anio*12+p.mes-16;
  return {cerro:!!p.fin,mes,dinero:G.cnMoney,repu:p.repu,...p.cont,obras:p.obras.length,espera:espera.reduce((a,b)=>a+b,0)/Math.max(1,espera.length),minimo,plazas:T.prPlazas(),seg:G.followers};
}
const med=(l,k)=>l.reduce((a,x)=>a+Number(x[k]),0)/l.length;
console.log('criterio  seguid. | cerrÃ³  mes  dinero repu | familia dep. casa vuelven acierto podios | espera obras plazas seg.');
for(const modo of ['azar','lector'])for(const seg of [500,3000,10000,30000]){
  const l=Array.from({length:N},()=>juega(modo,seg,60));
  console.log(modo.padEnd(9),String(seg).padStart(6),' |',(med(l,'cerro')*100).toFixed(0).padStart(3)+'%',med(l,'mes').toFixed(0).padStart(4),med(l,'dinero').toFixed(0).padStart(7),med(l,'repu').toFixed(0).padStart(4),' |',
    ['familia','deporte','casa','devueltos','aciertos','podios'].map(k=>med(l,k).toFixed(1).padStart(6)).join(''),' |',med(l,'espera').toFixed(1),med(l,'obras').toFixed(1),med(l,'plazas').toFixed(1),med(l,'seg').toFixed(0));
}

