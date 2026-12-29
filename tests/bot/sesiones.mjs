// npm run sesiones — pasa las sesiones de juego del vault (QA/TG-Bugs-Corregidos-Sin-Verificar) a js/devsesiones.js, que es
// lo que enseña la pestaña «Pruebas» del panel. Se lanza al añadir o quitar una sesión. ESCENA dice a qué situación lleva
// cada casilla: [parte del texto, id de DEV_ESCENAS]; la primera que case, y si ninguna casa, la casilla va sin botón.
import fs from 'node:fs';import path from 'node:path';import {aqui} from './chrome.mjs';
const VAULT=process.env.VAULT||path.resolve(aqui,'..','..','..','Vault_Proyectos'),nota=path.join(VAULT,'Trail_Game','QA','TG-Bugs-Corregidos-Sin-Verificar.md');
const ORDEN=['D','CT','DF','JO','MA','SU','EC','CA','AN','EV','HN','TX','CV','CN','AG','E2','E3','C5','C6','EQ','UB','UE','NV','CP','CR','CD','V','G2','PR'];
const ESCENA={
  D:[['perfil tuyo','cl_previa'],['Eventos','cl_evento'],['Lesiónate','cl_prep']],
  DF:[['Primer año','cl_jornada'],['Hardcore','cl_hardcore'],['12.º o peor','cl_ultimo'],['42 km','cl_prep_larga'],['pasta','cl_prep'],['lesionas','cl_previa_tocado'],['Cierra el año','cl_balance'],['marca de ropa','cl_marcas'],['Exprés','xp_prep'],['jornada','cl_jornada']],
  CT:[['carrera entera','cl_carrera'],['mal tiempo','cl_nevada'],['mapa en carrera','cl_carrera'],['previa','cl_previa'],['calendario','cl_calendario'],['móvil','cl_carrera'],['Exprés','xp_carrera']],
  JO:[['jornada','cl_jornada'],['carga','cl_jornada']],MA:[['Patrocinadores','cl_marcas_grandes']],
  EC:[['año entero','cl_carrera'],['avituallamiento','cl_avitu'],['barro','cl_nevada'],['Exprés','xp_reloj'],['La mañana','cl_manana'],['previa','cl_previa']],
  CA:[['temporada','cn_carrera'],['botones','cn_carrera'],['cojea','cn_carrera'],['Deja','cn_carrera'],['Valle Alto','cn_mes']],
  AN:[['frase','cl_entre'],['malas','cl_entre'],['pasa entre','cl_entre_evento'],['se nota','cl_prep'],['Exprés','xp_prep']],
  EV:[['año entero','cl_carrera'],['venido','cl_evento'],['Canicross','cn_carrera'],['de más','cl_carrera']],
  SU:[['siete carreras','cl_calendario'],['partida larga','cl_larga'],['Carrera de Vida','vi_coach']],
  HN:[['Corredora','cl_intro'],['atleta','co_lesion'],['Logros','to_logros'],['invierno','cl_nevada'],['nevada','cl_nevada'],['eventos','cl_evento'],['rival','cl_carrera'],['calendario','cl_calendario'],['perfil de una ultra','cl_prep_larga']],
  TX:[['La voz','cl_evento'],['eventos de carrera','cl_evento'],['iconos','cl_corredor'],['palabras','cl_fama'],['tiempos','cl_gana'],['fichas','to_glosario']],
  CV:[['Crear perro','cn_perro'],['Pestaña Corredor','cn_mes'],['En carrera','cn_carrera'],['mes que no','cn_tab_cal'],['Cómo está','cn_tab_perro']],
  CN:[['horas','cn_horas'],['lesión','cn_baja'],['9 km','cn_carrera'],['eventos','cn_carrera'],['12 km','cn_carrera'],['No corras','cn_mes'],['Retira','cn_retiro'],['mirándole','cn_tab_perro'],['Tu nombre','cn_tab_fin'],['llaves','pr_llaves'],['quinta','cn_quinta']],
  AG:[['primer atleta','co_casa'],['40 de reputación','co_40']],
  E2:[['dirigiendo','co_previa'],['temporada entera','co_casa'],['vacío','co_carrera'],['Delega','co_previa'],['Entrena','co_entreno'],['lesión','co_lesion'],['patrocinador','co_marcas'],['balance','co_balance'],['atleta','co_elegir']],
  E3:[['a tu manera','co_balance'],['Reputación','co_tab'],['choca','co_elegir'],['Quiere más','co_casa'],['Sin ti','co_previa'],['Buscar atleta','co_elegir']],
  C5:[['tres primeros','cb_casa'],['Calendario','cb_cal'],['Correr la temporada','cb_corre'],['Balance','cb_balance'],['Roles','cb_plantilla'],['retira','cb_despedida'],['oferta','cb_evento'],['Plan','cb_plan'],['El final','cb_elite'],['Vida','vi_club']],
  C6:[['grande','cb_parada'],['mitad de año','cb_parada'],['ritmo','cb_parada'],['capitán','cb_plantilla'],['Gregario','cb_plantilla'],['doler','cb_cal'],['psicólogo','cb_equipo'],['Vida','vi_club']],
  EQ:[['temporada entera de Entrenador','co_suceso'],['botones','co_suceso'],['Antes de la salida','co_antes'],['Entre carreras','co_evento'],['frase','cb_corre'],['decidir','cb_despues'],['atajó','cb_despues'],['balance','cb_balance']],
  UB:[['El ritmo','ut_carrera'],['por debajo de 25','ut_vacio'],['calor','ut_carrera'],['La chaqueta','ut_salida'],['Compra la chaqueta','ut_salida'],['Un final','ut_epilogo'],['plan de la fase','ut_fase'],['voluntario','ut_objetivos'],['recuperado','ut_salida'],['Backyard','by_campana'],['Siéntate','by_corral'],['otoño','ut_backyard'],['grande','ut_piedras']],
  UE:[['ultra de noche','ut_suceso'],['De tres a cuatro','ut_suceso'],['Antes de la salida','ut_antes'],['Entre semanas','ut_entre'],['Backyard','by_suceso'],['quedáis dos','by_duelo']],
  NV:[['pregunta','to_ranuras'],['Exprés','xp_reloj'],['Entrenador','co_carrera'],['varias carreras','cl_calendario'],['dificultad','to_portada'],['Exporta','to_ranuras'],['Opinar','to_portada']],
  CP:[['Ligas','cl_ligas'],['Liga Local','cl_ligas'],['Reputación','cl_fama'],['2.500','cl_fama'],['Abandona','cl_carrera'],['Patrocinios','cl_marcas_grandes'],['Club Élite','cl_club'],['Entrenamiento interrumpido','cl_entreno'],['Corredor','cl_corredor'],['Exprés','xp_balance']],
  CR:[['ritmo','cl_carrera'],['El puesto','cl_carrera'],['especialidad','cl_previa'],['bolsa','cl_prep_larga'],['previa','cl_previa'],['radio','cl_carrera'],['botones','cl_evento'],['Lesiónate','cl_baja'],['némesis','cl_corredor'],['Exprés','xp_carrera']],
  CD:[['Empezar','cl_jornada'],['jornada','cl_entre'],['El balance','cl_balance'],['primer año','cl_jornada'],['Entre carreras','cl_entre'],['Sin dinero','cl_prep'],['objetivo','cl_temporada'],['extremas','cl_entre'],['Copa','cl_calendario'],['Exprés','xp_inicio']],
  V:[['club','vi_club'],['retir','vi_retiro'],['entrenador','vi_coach'],['atleta','vi_doble'],['a la vez','vi_doble']],
  G2:[['ranura','to_ranuras'],['logro','to_logros'],['Entrenador','co_agencia'],['menú','to_portada']],
  PR:[['ficha','pr_ficha'],['cuaderno','pr_ficha'],['familia','pr_casa8'],['adop','pr_casa8'],['rojo','pr_crisis'],['llaves','pr_llaves'],['evento','pr_evento'],['mes','pr_casa'],['casa','pr_casa']],
};
const limpia=t=>t.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/\[\[#?([^\]]*)\]\]/g,'$1').replace(/\\/g,'').replace(/\*\*|`/g,'').replace(/(^|\s)\*([^*]+)\*/g,'$1$2').trim();
const txt=fs.readFileSync(nota,'utf8').replace(/\r\n/g,'\n'),ses=[];
for(const bloque of txt.split(/\n(?=### Sesión )/).slice(1)){
  const b=bloque.split(/\n(?=#{2,3} )/)[0];
  const cab=b.split('\n')[0].match(/^### Sesión (\S+) · (.+)$/);if(!cab||!ORDEN.includes(cab[1])||ses.some(s=>s.id===cab[1]))continue;
  const [titulo,...resto]=cab[2].split(' — '),items=[];
  for(const l of b.split(/\n(?=- \[)/).slice(1)){
    const m=l.split(/\n(?!\s)/)[0].replace(/\n\s+/g,' ').match(/^- \[( |x)\] (.+)$/);if(!m||m[1]==='x')continue;
    const cr=(m[2].match(/CR-\d+/)||[''])[0],t=limpia(m[2].replace(/\s+—\s+(CR-\d+[, y]*)+\s*$/,'')),e=(ESCENA[cab[1]]||[]).find(([p])=>t.toLowerCase().includes(p.toLowerCase()));
    items.push({t,cr,...(e?{e:e[1]}:{})});
  }
  if(items.length)ses.push({id:cab[1],titulo:limpia(titulo),rato:limpia(resto.join(' — ')),items});
}
ses.sort((a,b)=>ORDEN.indexOf(a.id)-ORDEN.indexOf(b.id));
fs.writeFileSync(path.resolve(aqui,'..','..','js','devsesiones.js'),`// Las sesiones de juego de la pestaña «Pruebas» del panel. Lo escribe \`npm run sesiones\` desde el vault: no se edita a mano.\nconst DEV_SESIONES=${JSON.stringify(ses,null,0).replace(/\},\{"id"/g,'},\n{"id"').replace(/^\[/,'[\n').replace(/\]$/,'\n]')};\n`);
const n=ses.reduce((a,s)=>a+s.items.length,0),c=ses.reduce((a,s)=>a+s.items.filter(i=>i.e).length,0);
console.log(`${ses.length} sesiones, ${n} casillas, ${c} con «Llévame»`);
for(const s of ses)for(const i of s.items)if(!i.e)console.log('  sin escena ·',s.id,'·',i.t.slice(0,90));
