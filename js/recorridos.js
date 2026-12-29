// ══════════════════════════════════════════════════════════════════
//  EL SITIO Y LA HORA DE CADA CARRERA (v142)
//
//  Lo que las tablas de carreras no dicen y hace falta para dibujarlas: a qué hora se sale, a qué altura está la salida,
//  dónde cae en el mapa de España y si hay agua en el paisaje. Va aquí, por id, y no en la carrera: la partida guarda una
//  copia de cada carrera elegida, y así una partida de antes también lo tiene.
//  La forma del recorrido no se escribe: sale de los tramos y del id (escena.js), y es siempre la misma.
//  Una carrera nueva lleva su línea: lo mira tests/escena.js.
// ══════════════════════════════════════════════════════════════════

// hora: de salida, en horas (17.5 = 17:30) · alt: metros de la salida · sitio: [longitud, latitud], más o menos
const RECORRIDOS={
  pinar:       {hora:9,    alt:1000, sitio:[-4.95,41.45]},
  febrero:     {hora:9,    alt:900,  sitio:[-3.75,40.55]},
  copa:        {hora:8.5,  alt:600,  sitio:[-1.7,42.5]},
  abril:       {hora:8.5,  alt:800,  sitio:[-2.6,42.05]},
  mayo:        {hora:8,    alt:300,  sitio:[-2.6,43.03]},
  junio:       {hora:8.5,  alt:1300, sitio:[-0.2,42.25], agua:true},
  julio:       {hora:7,    alt:800,  sitio:[-5.2,42.55]},
  agosto:      {hora:10,   alt:1400, sitio:[-0.95,42.95]},
  sierra:      {hora:5.5,  alt:500,  sitio:[1.45,42.3], agua:true},
  octubre:     {hora:16,   alt:700,  sitio:[-3.5,37.1]},
  monteperdido:{hora:7.5,  alt:1300, sitio:[0.5,42.82]},
  diciembre:   {hora:17.5, alt:250,  sitio:[-4.05,43.2]},
  copa_clubes: {hora:8,    alt:500,  sitio:[-2,43.25]},
  // Fondista
  sf1:{hora:6,   alt:100,  sitio:[2.1,36.5]},   // Canarias, en su recuadro
  sf2:{hora:7,   alt:500,  sitio:[-5.1,37.3]},
  sf3:{hora:6,   alt:250,  sitio:[0.2,42.55]},
  // Montañero
  sm1:{hora:9,   alt:300,  sitio:[-2.3,43.2]},
  sm2:{hora:7,   alt:600,  sitio:[1.9,41.9]},
  sm3:{hora:6.5, alt:900,  sitio:[0.1,42.65], agua:true},
  // Técnico
  st1:{hora:10,  alt:700,  sitio:[-6.1,43.15]},
  st2:{hora:9,   alt:800,  sitio:[-3.9,43.05]},
  st3:{hora:8.5, alt:900,  sitio:[-5.4,43.2]},
  // Todoterreno
  stt1:{hora:9,  alt:900,  sitio:[-2.2,40.1]},
  stt2:{hora:8,  alt:600,  sitio:[-0.7,39.9]},
  stt3:{hora:7.5,alt:700,  sitio:[-3,37.95]},
};
const RECORRIDO_DE_MAS={hora:9,alt:800,sitio:[-4,40.4]};   // por si una partida trae una carrera que ya no existe
function recorridoDe(race){return (race&&RECORRIDOS[race.id])||RECORRIDO_DE_MAS;}

// «9:00», «17:30». Pasada la medianoche, vuelve a empezar
function horaTxt(h){const m=Math.round(h*60)%1440;return Math.floor(m/60)+':'+pad(m%60);}
// La hora que es en carrera: la de salida y lo que llevas corriendo
function horaEnCarrera(race,segundos){return recorridoDe(race).hora+(segundos||0)/3600;}

// Cuándo sale y se pone el sol en cada estación
const SOL_DEL_DIA={invierno:[8.3,18.1],primavera:[7.2,20.3],verano:[6.6,21.6],otoño:[7.9,19.3]};
// Cuánto hay de cada luz a esa hora (amanecer, día, atardecer y noche): suman 1
function luzDeHora(h,estacion){
  h=((h%24)+24)%24;
  const [sale,pone]=SOL_DEL_DIA[estacion]||SOL_DEL_DIA.verano,entre=(a,b)=>Math.max(0,Math.min(1,(h-a)/(b-a)));
  const noche=1-entre(sale-0.7,sale)+entre(pone+0.1,pone+0.9),tarde=entre(pone-1.9,pone-0.8)*(1-entre(pone+0.1,pone+0.9)),alba=entre(sale-0.7,sale)*(1-entre(sale+0.9,sale+2.2));
  return {am:alba,di:Math.max(0,1-noche-tarde-alba),at:tarde,no:noche};
}
// Cómo se llama el tiempo de hoy en la previa
function climaTxt(){return {soleado:'Soleado',nublado:'Nublado',extremo:CLIMA_EXTREMO[G.clima||'calor'].label,tormenta:'Tormenta'}[G.weather]||'';}
// Atardece o es de noche donde vas: nada de gorras que vuelan al sol en la San Silvestre
function pocaLuz(){const race=G.selectedRaces[G.currentRaceIdx];if(!race)return false;const l=luzDeHora(horaEnCarrera(race,G.time),getSeason(race.month));return l.at+l.no>0.6;}
