// La carrera dibujada (v142): los datos de cada recorrido y lo que la escena no puede hacer.
// El dibujo en sí se prueba en Chrome: npm run escena (tests/bot/escena.mjs).
const {build,sources,scorer,domStub}=require('./_bundle');
const t=scorer();
const {T,ctx}=build(['freshState','RACES_DB','SPEC_RACES','EXCLUSIVE_CLUB_RACE','RECORRIDOS','recorridoDe','horaTxt','luzDeHora','horaEnCarrera','pocaLuz','ESCENA','CLASSIC_MID_RACE_EVENTS','SUELOS','entornoDeCarrera']);
const pinta=domStub(ctx),src=sources()['escena.js'];
const todas=[...T.RACES_DB,...Object.values(T.SPEC_RACES).flat(),T.EXCLUSIVE_CLUB_RACE],ids=todas.map(r=>r.id);

console.log('\n── Cada carrera tiene su sitio y su hora ──');
{
  const sin=ids.filter(id=>!T.RECORRIDOS[id]),sobra=Object.keys(T.RECORRIDOS).filter(id=>!ids.includes(id));
  t('las '+ids.length+' carreras están en RECORRIDOS',!sin.length,sin.join());
  t('y no hay ninguna de más',!sobra.length,sobra.join());
  const mal=ids.filter(id=>{const r=T.RECORRIDOS[id];return !r||!(r.hora>=5&&r.hora<24)||!(r.alt>=0)||!(r.sitio[0]>-9.6&&r.sitio[0]<4.4&&r.sitio[1]>35&&r.sitio[1]<43.9);});
  t('hora, altura y sitio tienen sentido',!mal.length,mal.join());
  // La altura de la salida, con los desniveles de los tramos: ni bajo el mar ni más alto que el Teide
  const alturas=todas.map(r=>{let e=T.recorridoDe(r).alt,a=e,b=e;for(const s of r.segs){e+=s.gain;a=Math.min(a,e);b=Math.max(b,e);}return [r.id,a,b];}).filter(([,a,b])=>a<0||b>3715);
  t('ningún recorrido pasa bajo el mar ni por encima del Teide',!alturas.length,JSON.stringify(alturas));
  t('una carrera que ya no existe no rompe nada',T.recorridoDe({id:'no_existe'}).hora===9&&T.recorridoDe(null).hora===9);
}

console.log('\n── La luz sale del reloj ──');
{
  let mal=[];for(const e of ['invierno','primavera','verano','otoño'])for(let h=0;h<48;h+=.25){const l=T.luzDeHora(h,e),s=l.am+l.di+l.at+l.no;if(Math.abs(s-1)>1e-9||Object.values(l).some(x=>x<-1e-9||x>1+1e-9))mal.push(e+' '+h);}
  t('a cualquier hora y en cualquier estación suma 1',!mal.length,mal.slice(0,4).join());
  t('a mediodía es de día y a medianoche, de noche',T.luzDeHora(12.5,'invierno').di===1&&T.luzDeHora(24,'verano').no===1);
  t('las horas se escriben bien',[9,17.5,24.25,5.999].map(T.horaTxt).join()==='9:00,17:30,0:15,6:00',[9,17.5,24.25,5.999].map(T.horaTxt).join());
  const en=(id,time)=>{const g=T.freshState();g.selectedRaces=[JSON.parse(JSON.stringify(todas.find(r=>r.id===id)))];g.time=time;g.weather='soleado';g.terrainCondition={...T.SUELOS.bueno};T.setG(g);return g;};
  en('julio',3600);const dia=T.pocaLuz();en('diciembre',3600);
  t('en la San Silvestre atardece; en julio a las ocho, no',!dia&&T.pocaLuz());
  t('y al anochecer no se vuela la gorra del sol',!T.CLASSIC_MID_RACE_EVENTS.hat_blown.conds[0].ok(T.entornoDeCarrera()));
}

console.log('\n── Dibujar no juega ──');
{
  t('la escena no gasta el azar del juego',!/Math\.random/.test(src));
  const toca=[...src.matchAll(/\bG\.[\w.]+\s*(?:=(?!=)|\+\+|--|[-+*/]=)/g)].map(m=>m[0]);
  t('ni escribe en la partida',!toca.length,toca.join(' '));
  const g=T.freshState();g.runner.name='Ane';g.gameMode='medio';g.selectedRaces=[JSON.parse(JSON.stringify(T.RACES_DB[0])),JSON.parse(JSON.stringify(T.RACES_DB[11]))];T.setG(g);
  ctx.initRace();g.screen='preRace';
  const previa=pinta(()=>ctx.render());
  t('la previa dice la hora de salida',/Salida<\/dt><dd>9:00/.test(previa));
  t('y lleva el hueco del mapa',/data-esc="previa"/.test(previa));
  g.screen='segment';const c=pinta(()=>ctx.render());
  t('en carrera están los cuatro ritmos, con su botón',(c.match(/correTramo\('/g)||[]).length===4&&/data-esc="carrera"/.test(c));
  const seg=g.seg;ctx.correTramo('steady');
  t('sin lienzo, el tramo se corre igual',g.seg===seg+1&&!T.ESCENA.corriendo());
}
t.done('LA ESCENA CUADRA');
