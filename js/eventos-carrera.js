// ══════════════════════════════════════
//  LO QUE PASA EN CARRERA Y ANTES DE SALIR (v139, RC-216 tanda 4)
// ══════════════════════════════════════
// Va detrás de race.js y mete estos sucesos en sus listas (CLASSIC_MID_RACE_EVENTS, EXPRESS_*): salen por el mismo sorteo,
// con la misma memoria. Lo que hace cada opción va en campos, y con ellos se escriben el botón y el desenlace, así que no
// pueden callarse nada (efectosCarrera). Una opción: [decisión, efectos, cómo acaba].
//   tiempo (segundos; en negativo, los ganas) · energia · agua · piernas · mental, velocidad, subida, bajada (hasta la meta)
//   seg (seguidores) · gel (geles menos) · club (tu nombre en él) · gesto (ayudar a otro: Mental, y +1 se queda para siempre)
//   azar:{p, cuando, si, no}: a suertes · segun:{ok, cuando, si, no}: depende de lo que viene, y el botón lo dice
// Solo la mañana de la carrera: animo · cost · nocorre · luego:{desde, …efectos, txt | evento}: pasa más tarde, en carrera

// ── Dónde y cuándo encajan ─────────────
const carreraHoy=()=>G.selectedRaces[G.currentRaceIdx]||{};
const hasta=x=>({propio:1,label:'Antes del '+Math.round(x*100)+' % de la carrera',ok:e=>e.pct<x,val:e=>Math.round(e.pct*100)+' %'});
const desde=x=>classicPct(x,1);
const kmMin=n=>({label:'Carrera de '+n+' km o más',ok:e=>e.totalKm>=n,val:e=>e.totalKm+' km'});
const conDesnivel=n=>({label:'Carrera con '+(n===1000?'1.000':'1.500')+' m de desnivel o más',ok:()=>raceGainTotal(carreraHoy())>=n,val:()=>raceGainTotal(carreraHoy())+' m'});
const enRegion=re=>({propio:1,label:'Solo en '+re.source.replace(/\|/g,', '),ok:()=>re.test(carreraHoy().location||''),val:()=>carreraHoy().location||'—'});
const conSol=()=>G.weather==='soleado'||climaHoy('calor');
const siHoy=(label,ok,val)=>({propio:1,label,ok,val:val||(()=>G.clima||G.weather)});
const conCalor=siHoy('Sol o calor extremo',()=>conSol()&&!pocaLuz()),conFrio=siHoy('Frío',()=>haceFrio());
const conBarro=siHoy('Barro, nieve pisada o tormenta',()=>['barro','nieve'].includes(G.terrainCondition.id)||!!G.stormActive,()=>G.terrainCondition.id);
const alSalirDelPuesto={propio:1,puesto:1,label:'Al salir de un avituallamiento',ok:e=>!!e.puesto,val:e=>e.puesto?'sí':'no'};
const llevasGel={label:'Llevas geles en el bolsillo',ok:()=>gelesQuedan()>0,val:()=>gelesQuedan()+' geles'};
const enClub={propio:1,label:'En un club',ok:()=>!!G.club&&G.club.id!=='none',val:()=>G.club?.name||'sin club'};
const rivalHoy=()=>G.nemesis&&G.nemesis.wins>=2&&(G.rivals||[]).some(r=>r.name===G.nemesis.name)?G.nemesis.name:null;
const conRival={propio:1,label:'Corre el rival que más te gana',ok:()=>!!rivalHoy(),val:()=>rivalHoy()||'no está'};
const deOtroAnio=(L,f)=>(L||[]).some(x=>x.year<G.year&&f(x));
const teRompiste={propio:1,label:'Te lesionaste aquí otro año',ok:()=>deOtroAnio(G.injuryHistory,x=>x.race===carreraHoy().name),val:()=>'—'};
const yaGanaste={propio:1,label:'La ganaste otro año',ok:()=>deOtroAnio(G.careerHistory,x=>x.name===carreraHoy().name&&x.pos===1),val:()=>'—'};
const alguienDetras=conDetras(1),alguienDelante=conDelante(14);

// ── Clásico y Exprés: [título, lo que se lee, familia, condiciones, opciones] ───
const SEGUIR=[['Seguir',{}]];   // un momento: se lee y se sigue
const EVENTOS_CARRERA={
  // Los primeros kilómetros
  c_deprisa:['Demasiado deprisa','Miras el reloj: ritmo de diez mil. No conoces a ninguno de los que llevas al lado.','fatiga',[hasta(0.25)],[
    ['Aflojar',{tiempo:30,piernas:3},'Se van. Alguno volverá.'],['Aguantar con ellos',{tiempo:-40,energia:-12}]]],
  c_reloj_cero:['El reloj marca cero','Dos kilómetros, y no le habías dado al botón.','social',[hasta(0.25)],[
    ['Ponerlo en marcha y olvidarte',{}],['Correr hoy sin mirarlo',{mental:3,energia:-4},'Vas más deprisa de lo que crees.']]],
  c_bano:['La cola del baño','En la salida había veinte delante y pensaste que aguantabas. No aguantas.','fatiga',[hasta(0.3)],[
    ['Detrás de aquel muro',{tiempo:75}],['Aguantar hasta meta',{mental:-3,energia:-4}]]],
  c_cordon:['El cordón','Se ha soltado y la zapatilla baila.','fatiga',[classicPct(0,0.5)],[
    ['Parar y hacer doble nudo',{tiempo:20}],['Meterlo por dentro y seguir',{piernas:-4}]]],
  c_dorsal:['El dorsal da palmadas','Se han ido dos imperdibles.','social',[classicPct(0.05,0.6)],[
    ['Parar a sujetarlo',{tiempo:25,mental:1}],['Al bolsillo',{azar:{p:1/4,cuando:'te paran en un control',si:{tiempo:90,txt:'Tardas en encontrarlo. Estaba en el otro bolsillo.'},no:{txt:'No te lo pide nadie.'}}}]]],
  c_habla:['Alguien se te pega y habla','Te cuenta su lesión, la de su cuñado y lo que desayunó.','social',[hasta(0.35)],[
    ['Darle conversación',{tiempo:15,mental:3},'El cuñado va mejor.'],['Subir un punto hasta dejar de oírle',{tiempo:-15,energia:-5}]]],
  c_novato:['El novato','Va a tu lado, muy rojo, con el dorsal al revés. «¿Tú sabes si queda mucho?».','social',[hasta(0.25)],[
    ['Decirle que afloje, y aflojar con él un rato',{tiempo:25,gesto:2,seg:60}],['«Poco»',{},'Te da las gracias.']]],
  c_ropa:['Te sobra ropa','Saliste con frío. A los diez minutos llevas un horno puesto.','clima',[enMeses('De octubre a abril',10,11,12,1,2,3,4),{label:'Sin nieve',ok:()=>G.terrainCondition.id!=='nieve',val:()=>G.terrainCondition.id},hasta(0.25)],[
    ['Parar a quitártela',{tiempo:30}],['Aguantar',{agua:-7}]]],

  // Animales y gente del monte
  c_vacas:['Vacas en la pista','Una tiene ternero y no te quita ojo.','terreno',[enMeses('De mayo a octubre',5,6,7,8,9,10),conDesnivel(1000)],[
    ['Rodear por arriba, despacio',{tiempo:50,piernas:-2}],['Pasar pegado a la valla',{tiempo:10,azar:{p:1/5,cuando:'arranca hacia ti',si:{energia:-8,txt:'Corres como en la salida.'},no:{txt:'Mastica. Te mira. Mastica.'}}}]]],
  c_mastin:['El mastín','Está en medio del camino. No ladra.','terreno',[classicPct(0.1,0.7)],[
    ['Parar y andar hasta que se aparte',{tiempo:40}],['Hablarle y pasar',{azar:{p:1/2,cuando:'no pasa nada',si:{txt:'Mueve una oreja.'},no:{tiempo:75,mental:-2,txt:'Se levanta. Es más grande de lo que parecía.'}}}]]],
  c_avispas:['Avispas','El de delante ha pisado el nido. Las que salen son para ti.','terreno',[enMeses('De junio a septiembre',6,7,8,9)],[
    ['Correr',{tiempo:-10,energia:-7}],['Volver atrás y dar la vuelta',{tiempo:80}]]],
  c_picadura:['Una picadura','En el cuello. Se hincha.','fatiga',[enMeses('De junio a septiembre',6,7,8,9),alSalirDelPuesto],[
    ['Volver a que te la miren',{tiempo:60}],['Barro encima y seguir',{mental:-3,energia:-3}]]],
  c_portilla:['Una portilla cerrada','Es de las que se atan con cuerda. Detrás hay ganado.','terreno',[classicPct(0.1,0.8)],[
    ['Abrir, pasar y volver a atarla',{tiempo:25,mental:1}],['Saltarla',{piernas:-4}]]],
  c_caballos:['Caballos sueltos','Bajan al trote por la misma senda, y no van a parar.','terreno',[enRegion(/País Vasco|Navarra|navarro|Asturias|Cantabria/)],[
    ['Apartarte y verlos pasar',{tiempo:30,mental:4},'El último es un potro.'],['Bajar delante de ellos',{tiempo:-25,piernas:-7}]]],
  c_batida:['Batida de jabalí','Un hombre con chaleco naranja te dice que esperes, que están acabando.','terreno',[enMeses('De octubre a febrero',10,11,12,1,2)],[
    ['Esperar',{tiempo:90,piernas:4}],['Dar el rodeo que te señala',{tiempo:30,piernas:-6}]]],
  c_setas:['Setas','Tres, enormes, al lado del camino. Quien viene detrás también las ha visto.','social',[enMeses('Octubre y noviembre',10,11)],[
    ['Cogerlas',{tiempo:30,mental:4},'Van en la gorra, con cuidado.'],['Señalárselas y seguir',{}]]],
  c_moras:['Moras','El zarzal está negro.','social',[enMeses('Agosto y septiembre',8,9)],[
    ['Un puñado',{tiempo:15,energia:5}],['No parar',{}]]],
  c_buitres:['Buitres','Dan vueltas justo encima. Prefieres no pensarlo.','terreno',[trasUn('climb')],SEGUIR],

  // El camino
  c_cintas:['Han quitado las cintas','Medio kilómetro sin una marca, y el hilo cortado colgando de una rama.','terreno',[kmMin(15),classicPct(0.1,0.9)],[
    ['Volver a la última que viste',{tiempo:100},'Seguro.'],['Seguir la huella de los de delante',{azar:{p:2/3,cuando:'aciertas',si:{txt:'En la curva hay otra cinta.'},no:{tiempo:180,energia:-5,txt:'La huella era de un paseante, y se acaba en su coche.'}}}]]],
  c_rio:['El río baja crecido','Hay una cuerda de lado a lado y un voluntario hasta la cintura.','terreno',[enMeses('De noviembre a mayo',11,12,1,2,3,4,5),{label:'Sin sol',ok:()=>!conSol(),val:()=>G.weather}],[
    ['Cruzar con la cuerda',{tiempo:20,piernas:-5},'Sales con los pies helados.'],['Bajar hasta el puente',{tiempo:75}]]],
  c_tronco:['El puente es un tronco','Está mojado.','terreno',[conBarro],[
    ['A caballito',{tiempo:35}],['De pie',{azar:{p:3/4,cuando:'pasas',si:{txt:'Cuatro pasos, sin mirar abajo.'},no:{piernas:-7,tiempo:20,txt:'El agua no cubre. Las piedras, sí.'}}}]]],
  c_arbol:['Un árbol en la senda','Ha caído esta noche.','terreno',[enMeses('De noviembre a marzo',11,12,1,2,3)],[
    ['Por debajo, a gatas',{tiempo:15,piernas:-3}],['Alrededor',{tiempo:40}]]],
  c_pedrera:['La pedrera se mueve','Bajas tú y bajan las piedras.','terreno',[trasUn('descent'),conDesnivel(1500)],[
    ['Dejarte llevar',{tiempo:-45,piernas:-10}],['Ir apoyo a apoyo',{tiempo:20,piernas:-2}]]],
  c_piedra_cae:['«¡Piedra!»','Lo gritan desde arriba.','terreno',[trasUn('climb')],[
    ['Pegarte a la pared y esperar',{tiempo:30}],['Cruzar corriendo',{energia:-6}]]],
  c_nevero:['Un nevero','Queda una lengua de nieve dura, y la huella es de los primeros.','terreno',[enRegion(/Pirineo/),enMeses('De abril a julio',4,5,6,7)],[
    ['Seguir la huella, despacio',{tiempo:35}],['Bajarlo sentado',{tiempo:-20,piernas:-5}]]],
  c_cadena:['La cadena','Doce metros de roca con una cadena, y un voluntario que da ánimos.','terreno',[trasUn('climb'),conDesnivel(1500)],[
    ['Esperar turno para la cadena',{tiempo:40,piernas:2}],['Subir por la roca',{tiempo:-10,energia:-6}]]],
  c_asfalto:['Asfalto','Tres kilómetros de carretera con zapatillas de tacos.','terreno',[trasUn('flat')],[
    ['Ir por la hierba del arcén',{tiempo:20}],['Apretar, que es llano',{tiempo:-35,piernas:-8}]]],
  c_tunel:['El túnel','Cien metros a oscuras y con agua en el suelo. No llevas luz.','terreno',[classicPct(0.2,0.8)],[
    ['Con la mano en la pared',{tiempo:25}],['Detrás de uno que sí lleva luz',{energia:-5},'Corre más que tú.']]],
  c_obra:['Una obra','La pista del año pasado ahora es una zanja. Nadie avisó.','terreno',[classicPct(0.15,0.75)],[
    ['El desvío de las cintas',{tiempo:45}],['Saltar la zanja',{piernas:-6}]]],
  c_balizas:['El reloj y las balizas no están de acuerdo','Llevas 1.200 metros más de los que deberías.','fatiga',[desde(0.55)],[
    ['Olvidarte del reloj',{}],['Echar cuentas: vas a llegar más tarde',{mental:-2,energia:4},'Mejor saberlo. Dosificas.']]],

  // Barro
  c_de_culo:['De culo','La cuesta es un tobogán, y delante la gente se sienta y se deja caer.','terreno',[conBarro,trasUn('descent')],[
    ['De culo, como todos',{tiempo:35},'Llegas abajo con medio monte en el pantalón.'],['Corriendo',{azar:{p:1/2,cuando:'bajas de pie',si:{tiempo:-40,txt:'Pasas entre dos que van sentados.'},no:{piernas:-9,tiempo:20,txt:'Los de abajo se apartan.'}}}]]],
  c_te_lleva:['El de delante se cae y te lleva','Bajáis los dos, abrazados a un desconocido.','lesiones',[conBarro,trasUn('descent'),alguienDelante],[
    ['Reíros y levantaros',{tiempo:25,mental:3}],['Salir rodando y seguir',{piernas:-6}]]],
  c_dos_atras:['Un paso adelante, dos atrás','La subida es de barro y no agarra nada.','terreno',[conBarro,trasUn('climb')],[
    ['A cuatro patas, por las raíces',{tiempo:20,energia:-4}],['Por la hierba del borde',{tiempo:50}],['Clavando las puntas',{piernas:-9}]]],
  c_kilo:['Un kilo en cada pie','El barro se pega y no se suelta.','terreno',[conBarro,trasUn('flat')],[
    ['Parar a quitarlo con un palo',{tiempo:35}],['Correr con ello',{piernas:-8}]]],
  c_charco:['No era un charco','Te ha cubierto hasta la rodilla.','terreno',[conBarro,trasUn('flat')],[
    ['Salir despacio, sin perder la zapatilla',{tiempo:30}],['Tirar fuerte',{piernas:-3,azar:{p:1/3,cuando:'se queda dentro',si:{tiempo:60,txt:'Metes el brazo hasta el codo. Ahí estaba.'},no:{txt:'Sale con un ruido.'}}}]]],
  c_espalda:['La espalda en el suelo','Mirabas el cielo antes de saber que te habías caído.','lesiones',[conBarro,classicPct(0.2,0.9)],[
    ['Quedarte dos segundos a respirar',{tiempo:20,piernas:-2}],['Arriba, que viene gente',{piernas:-6,mental:1}]]],
  c_manos:['Manos de barro','Has parado el golpe con ellas y ahora no puedes ni abrir un gel.','fatiga',[conBarro,llevasGel,classicPct(0.2,0.9)],[
    ['Lavarlas en un charco',{tiempo:25}],['Abrirlo con los dientes',{gel:1,energia:6,agua:-3},'Sabe a campo.']]],
  c_espino:['La valla','Un sitio resbala y todos se agarran al mismo alambre. Es de espino.','lesiones',[conBarro],[
    ['Buscar otro apoyo',{tiempo:25}],['Agarrarte',{mental:-3},'Pasas sin perder tiempo.']]],
  c_curva:['La curva del público','Se han puesto justo donde todo el mundo se cae. Tienen sillas.','social',[conBarro,trasUn('descent')],[
    ['Andarla',{tiempo:20,seg:60},'Te abuchean con cariño.'],['Correrla',{azar:{p:1/2,cuando:'sale bien',si:{tiempo:-15,seg:200,txt:'Ovación. Alguien se levanta de la silla.'},no:{piernas:-7,seg:120,txt:'Al suelo. Te puntúan.'}}}]]],
  c_dorsal_barro:['El dorsal ya no se lee','Ni la camiseta. Un voluntario te pregunta quién eres.','social',[conBarro,classicPct(0.3,1)],SEGUIR],

  // El cuerpo y el material
  c_flato:['Flato','Un cuchillo debajo de la costilla.','fatiga',[classicPct(0.1,0.6)],[
    ['Andar y respirar hondo',{tiempo:40}],['Correr doblado hasta que se pase',{energia:-7}]]],
  c_suela:['La suela','Se ha despegado por la punta, y se dobla en cada paso.','fatiga',[desde(0.35)],[
    ['Atarla con el cordón y una brida',{tiempo:60}],['Levantar más el pie',{piernas:-9}]]],
  c_piedra:['Una piedra en la zapatilla','Pequeña, y está justo donde pisas.','fatiga',[classicPct(0.1,0.85)],[
    ['Quitarla',{tiempo:25},'Era más pequeña todavía.'],['Esperar a que se mueva',{azar:{p:1/2,cuando:'se mueve',si:{txt:'Se va a un sitio donde no molesta.'},no:{piernas:-7,txt:'Se queda.'}}}]]],
  c_unas:['Las uñas','En la bajada el dedo gordo golpea contra la puntera.','fatiga',[trasUn('descent')],[
    ['Apretar el cordón de arriba',{tiempo:30}],['Bajar de lado',{piernas:-6}]]],
  c_sal:['Sal en la cara','Te pasas la mano y rasca.','fatiga',[conCalor,classicPct(0.25,1)],[
    ['Pedir una pastilla de sales al que va contigo',{tiempo:10,agua:6},'Le debes una.'],['Más agua, a sorbos cortos',{agua:3}]]],
  c_tubo:['El tubo de la mochila','Muerdes y no sale nada.','fatiga',[classicPct(0.15,0.7)],[
    ['Quitártela y mirarlo',{tiempo:35},'Estaba doblado.'],['Beber solo en los puestos',{agua:-8}]]],
  c_roce:['El roce de la mochila','Notas la espalda mojada, y no es sudor.','fatiga',[kmMin(30),classicPct(0.35,1),alSalirDelPuesto],[
    ['Volver a pedir vaselina',{tiempo:35}],['Aflojar las cintas y seguir',{mental:-4}]]],
  c_baston:['Un bastón partido','Se ha quedado entre dos piedras.','fatiga',[kmMin(30),trasUn('climb')],[
    ['Seguir con uno',{subida:-3}],['Parar a hacerle una férula con cinta',{tiempo:75}]]],
  c_estomago:['Estómago','Lo último que has comido no quiere quedarse.','fatiga',[kmMin(30),desde(0.4)],[
    ['Dejarlo salir y empezar de cero',{tiempo:45,energia:-8,mental:3}],['Trotar despacio hasta que se calme',{tiempo:90}]]],
  c_nariz:['Sangre en la nariz','No es nada, pero la gente te mira con cara rara.','fatiga',[siHoy('Frío o altura',()=>haceFrio()||!!carreraHoy().altitude)],[
    ['Parar a taponarla',{tiempo:40}],['Seguir y asustar a los del puesto',{agua:-3,seg:80},'Hay foto.']]],
  c_cancion:['La canción','Llevas una hora con el mismo estribillo. Ni siquiera te gusta.','fatiga',[kmMin(30),desde(0.4)],SEGUIR],

  // Los puestos y los voluntarios
  c_jamon:['Jamón','Hay geles, plátano y una señora cortando jamón.','social',[alSalirDelPuesto],[
    ['Quedarte un minuto',{tiempo:60,energia:9,mental:2}],['Un plátano y fuera',{energia:4}]]],
  c_caldo:['Caldo','Sale humo del vaso.','clima',[alSalirDelPuesto,conFrio],[
    ['Bebértelo como se debe',{tiempo:50,agua:7,energia:4}],['De un trago',{tiempo:10,agua:4,mental:-1},'Te quemas.']]],
  c_sin_agua:['No queda agua','Los de delante se la han echado por encima. Queda refresco.','fatiga',[alSalirDelPuesto,conCalor],[
    ['Un vaso de refresco',{energia:8,agua:-3}],['Esperar a la garrafa que sube en el coche',{tiempo:75,agua:10}]]],
  c_nina:['La niña del vaso','Tiene seis años y lleva toda la mañana con el brazo estirado. Nadie coge el suyo.','social',[alSalirDelPuesto],[
    ['Coger el suyo',{tiempo:10,mental:3},'Se gira a contárselo a alguien.'],['Seguir: no te hace falta',{}]]],
  c_vas_doce:['«Vas el doce»','Lo dice un voluntario muy seguro. En el puesto anterior ibas el nueve.','social',[alSalirDelPuesto,{label:'Del 5.º puesto en adelante',ok:()=>delante()>=4,val:()=>(delante()+1)+'.º'}],[
    ['Creerle y apretar',{tiempo:-25,energia:-8}],['No hacer cuentas',{mental:2}]]],
  c_es_bajar:['«Lo que queda es bajar»','Lo dice en serio. Tú has visto el perfil.','social',[desde(0.6)],[
    ['Creerle',{segun:{ok:()=>curSegs()[G.seg]?.type!=='climb',cuando:'si lo que viene no sube',si:{mental:4,txt:'Tenía razón.'},no:{mental:-3,txt:'Lo que viene es una cuesta.'}}}],['Darle las gracias y pedirle un trago',{agua:2}]]],
  c_control:['Control de material','Te piden la manta y el silbato.','social',[kmMin(30),alSalirDelPuesto],[
    ['Sacarlo con calma',{tiempo:35}],['Vaciar la mochila en el suelo',{tiempo:20,azar:{p:1/4,cuando:'te dejas algo',si:{energia:-4,txt:'La barrita. La echas de menos al kilómetro.'},no:{txt:'Lo recoges a puñados.'}}}]]],
  c_envoltorio:['Se te ha caído un envoltorio','Lo ves volar hacia atrás.','social',[{label:'Has tomado un gel',ok:()=>(G.gelsUsed||0)>0,val:()=>(G.gelsUsed||0)+' tomados'},classicPct(0.2,0.8)],[
    ['Volver a por él',{tiempo:20,mental:1}],['Coger dos que veas en el suelo más adelante',{piernas:-2},'Eran tres.']]],

  // Los demás corredores
  c_ataja:['Uno que ataja','Ha cortado la curva y sale delante de ti como si nada.','social',[classicPct(0.2,0.8),alguienDelante],[
    ['Decírselo',{energia:-2,azar:{p:1/2,cuando:'se para y te deja pasar',si:{tiempo:-20,txt:'«No la había visto.» La había visto.'},no:{txt:'Se encoge de hombros, de espaldas.'}}}],['Dar su dorsal en el puesto',{tiempo:15,mental:1}]]],
  c_pareja:['La pareja','Corren juntos, y él quiere que ella le deje. Ella no quiere.','social',[kmMin(20),classicPct(0.2,0.9)],[
    ['Tirar de los dos un rato',{tiempo:30,gesto:3}],['Pasar sin mirar',{}]]],
  c_setenta:['El de setenta años','Te adelanta subiendo, con las manos a la espalda.','social',[trasUn('climb')],[
    ['Ponerte detrás y copiarle el paso',{tiempo:20,piernas:4}],['Pasarle, que para eso estás',{tiempo:-15,energia:-7},'Arriba te alcanza.']]],
  c_sin_geles:['Sin geles','Te pregunta si te sobra uno. Está blanco.','social',[llevasGel,classicPct(0.3,0.9)],[
    ['Darle uno',{gel:1,gesto:2,mental:1,seg:100}],['Acompañarle hasta el puesto',{tiempo:60,gesto:2}],['Decirle que no te queda',{mental:-2}]]],
  c_resopla:['Resopla','El de detrás hace ruido en cada paso. Van cuatro kilómetros.','social',[alguienDetras,classicPct(0.15,0.9)],[
    ['Dejarle pasar',{tiempo:15}],['Tirar hasta no oírle',{tiempo:-20,energia:-7}]]],
  c_disfraz:['Disfrazado','Va vestido de vaca, y te está ganando.','social',[{propio:1,label:'Carrera local o regional',ok:()=>['local','regional'].includes(carreraHoy().tier),val:()=>carreraHoy().tier},alguienDelante],[
    ['Reírte y seguirle el paso',{mental:3,energia:-4}],['Pasarle antes de que haya una foto',{tiempo:-20,energia:-8}]]],
  c_rival_sentado:['{rival} no se mueve','Está en una piedra, quitándose la zapatilla. Te ve venir.','social',[conRival,classicPct(0.2,0.9)],[
    ['Preguntarle si necesita algo',{tiempo:25,mental:3},'Dice que no. Te da las gracias.'],['Pasar sin decir nada',{tiempo:-20,mental:-2}]]],
  c_ultimos:['La cinta de los últimos','Os cruzáis en el tramo de ida y vuelta. Los últimos aplauden a todos.','social',[classicPct(0.4,0.8)],[
    ['Aplaudirles tú',{tiempo:10,mental:4}],['Guardar el aire',{energia:2}]]],

  // El sitio, tu casa y tu club
  c_calima:['Calima','El cielo está amarillo y se mastica.','clima',[enRegion(/Canarias/)],[
    ['Pañuelo en la boca',{velocidad:-3}],['Respirarlo',{agua:-8}]]],
  c_lava:['La lava','Corta como un cristal, y te has apoyado con la mano.','lesiones',[enRegion(/Canarias/)],[
    ['Vendarla',{tiempo:45}],['Cerrar el puño',{mental:-4}]]],
  c_siesta:['La siesta','Las tres de la tarde y no hay una sombra. Un hombre riega su huerta.','clima',[enRegion(/Andalucía|Comunidad Valenciana|Castilla-La Mancha/),enMeses('De mayo a septiembre',5,6,7,8,9)],[
    ['Pedirle que te moje',{tiempo:20,agua:10}],['Seguir',{agua:-3}]]],
  c_agua_fina:['Agua fina','No llueve. Tampoco deja de llover.','clima',[enRegion(/País Vasco|Navarra|navarro|Cantabria|Asturias/),{label:'Sin sol',ok:()=>!conSol(),val:()=>G.weather}],[
    ['Ponerte el chubasquero',{tiempo:20,agua:-3},'Sudas.'],['Mojarte',{energia:-4}]]],
  c_marmotas:['Marmotas','Silban de lado a lado del valle. Se están avisando de que vienes.','terreno',[enRegion(/Pirineo/),enMeses('De mayo a septiembre',5,6,7,8,9)],[
    ['Pararte a mirar',{tiempo:15,mental:4}],['No parar',{}]]],
  c_campanas:['Las campanas','Tocan a misa, y la procesión cruza la calle por donde va la carrera.','social',[classicPct(0.3,0.9)],[
    ['Esperar con la gorra en la mano',{tiempo:50,seg:100}],['Buscar otra calle',{tiempo:20,energia:-3}]]],
  c_companero:['{compa} va delante','Es de tu club, y se ha quedado sin piernas.','social',[enClub,classicPct(0.3,0.95)],[
    ['Tirar un kilómetro',{tiempo:45,gesto:2,mental:1,club:4}],['Una palmada y seguir',{mental:1}]]],
  c_equipos:['Por equipos','Te cantan que falta un puesto para que el club suba al podio.','social',[enClub,desde(0.65),alguienDelante],[
    ['Ir a por él',{tiempo:-35,energia:-12}],['Asegurar el tuyo',{energia:3}]]],
  c_camiseta:['La camiseta de tu patrocinador','La lleva un chaval en la cuneta. Te la enseña.','social',[{propio:1,label:'Con patrocinador de ropa',ok:()=>!!G.sponsors.ropa,val:()=>G.sponsors.ropa?.name||'sin él'}],[
    ['Firmársela',{tiempo:30,seg:200}],['Señalarle con el dedo',{seg:60}]]],
  c_mensaje:['Un mensaje de casa','El móvil vibra dos veces. Nunca te escriben en carrera.','social',[classicPct(0.3,0.7)],[
    ['Mirarlo',{tiempo:20,mental:4},'Es una foto del sofá.'],['Dejarlo para la meta',{mental:-2,tiempo:-10}]]],
  c_aqui_rompiste:['Aquí te rompiste','Es la misma curva de la otra vez.','lesiones',[teRompiste],[
    ['Andarla',{tiempo:20,mental:3}],['Correrla sin mirar abajo',{tiempo:-10,energia:-4}]]],
  c_aqui_ganaste:['Aquí ganaste','Un hombre te lo recuerda desde una puerta. Tú no te acordabas de él.','social',[yaGanaste],[
    ['Darle la mano',{tiempo:15,mental:4}],['Subir el ritmo',{tiempo:-20,energia:-6}]]],
  c_recta:['La última recta','El de delante mira atrás. Eso es que no puede más.','social',[desde(0.85),alguienDelante],[
    ['A por él',{energia:-12,azar:{p:2/3,cuando:'le coges',si:{tiempo:-30,txt:'Le pasas en la última valla.'},no:{txt:'Sí que podía más.'}}}],['Entrar con calma',{mental:3}]]],
};
// Lo raro sale menos; lo que cuenta casi lo mismo que otro se recuerda junto con él (MISMO_TEMA, race.js)
const PESO_CARRERA={c_buitres:0.6,c_cancion:0.6,c_dorsal_barro:0.6};
Object.assign(MISMO_TEMA,{c_piedra:'sock_adjust',c_kilo:'ankle_mud',c_charco:'ankle_mud',c_espalda:'mud_fall',c_resopla:'rival_pass',c_vacas:'trail_blocked',c_cintas:'confusing_fork',c_tubo:'empty_aid',c_sin_geles:'injured_runner'});

// ── Solo Exprés: [título, lo que se lee, condiciones, opciones, la que se elige sola si se acaba el tiempo] ───
const EVENTOS_EXPRES={
  xp_pie:['Se te va el pie','Hay una rama a mano.',[trasUn('descent')],[['Agarrarte a la rama',{piernas:-4}],['Dejarte caer y rodar',{tiempo:15}]],0],
  xp_trazadas:['Dos trazadas','Una es corta y tiene piedra suelta.',[haciaUn('descent')],[['Corta',{tiempo:-25,piernas:-7}],['Larga',{tiempo:10}]],1],
  xp_hueco:['El hueco','Se abre entre dos corredores, y se está cerrando.',[alguienDelante],[['Meterte',{tiempo:-20,energia:-6}],['Esperar otro',{}]],1],
  xp_vaso:['El vaso','El voluntario estira el brazo y tú vas lanzad{o|a}.',[alSalirDelPuesto],[['Cogerlo sin frenar',{azar:{p:1/2,cuando:'llega lleno',si:{agua:8,txt:'Ni una gota fuera.'},no:{agua:-3,txt:'Te lo bebes con la camiseta.'}}}],['Frenar un segundo',{tiempo:8,agua:8}]],1],
  xp_talon:['Te tocan el talón','Quien viene detrás ha pisado tu zapatilla.',[alguienDetras],[['Parar y calzarte',{tiempo:15}],['Correr con ella a medio poner',{piernas:-6}]],0],
  xp_escaleras:['Escaleras','Cuarenta, de piedra, en mitad del pueblo.',[haciaUn('climb')],[['De dos en dos',{tiempo:-15,piernas:-7}],['De una en una',{}]],1],
  xp_nino:['Un niño cruza','Va detrás de un balón.',[classicPct(0.55,0.95)],[['Frenar en seco',{piernas:-4}],['Abrirte por el barro',{tiempo:8,energia:-2}]],0],
  xp_codo:['Codo con codo','Quedan trescientos metros y vais a la par.',[desde(0.85),conDelante(14)],[['Ahora',{tiempo:-20,energia:-10}],['Esperar a la última curva',{energia:-6,azar:{p:1/2,cuando:'le sorprendes',si:{tiempo:-30,txt:'No te ha oído llegar.'},no:{txt:'Él también esperaba la curva.'}}}]],1],
  xn_megafonia:['La megafonía','Se oye la meta, pero el camino se aleja de ella.',[classicPct(0.65,0.95)],[['No escuchar',{mental:2}],['Apretar por si acaso',{tiempo:-15,energia:-7}]]],
  xn_cuenta:['La cuenta atrás de otro','El que va contigo cuenta los pasos en alto.',[classicPct(0.3,0.8)],[['Contar con él',{tiempo:5,mental:3}],['Pasarle',{tiempo:-10,energia:-4}]]],
  xn_todo_nada:['Todo o nada','Con este puesto el año vale. Con uno más, vale mucho.',[{propio:1,label:'La última carrera del año',ok:()=>G.currentRaceIdx===G.selectedRaces.length-1,val:()=>(G.currentRaceIdx+1)+' de '+G.selectedRaces.length},desde(0.6),alguienDelante],[['Buscarlo',{tiempo:-30,energia:-14}],['Guardarlo',{energia:4}]]],
  xn_bici:['El de la bicicleta','Va a tu lado, grabando con el móvil. No mira al frente. Hay un árbol.',[trasUn('flat')],SEGUIR],
};

// ── Lo que hace una opción, en palabras ─
const VECES_DE=[[1/2,'la mitad de las veces'],[1/3,'1 de cada 3 veces'],[2/3,'2 de cada 3 veces'],[1/4,'1 de cada 4 veces'],[3/4,'3 de cada 4 veces'],[1/5,'1 de cada 5 veces'],[2/5,'2 de cada 5 veces']];
function vecesDe(p){return VECES_DE.reduce((a,b)=>Math.abs(b[0]-p)<Math.abs(a[0]-p)?b:a)[1];}
const mentalDe=o=>(o.mental||0)+(o.gesto||0);
function efectosCarrera(o){
  const n=(v,que)=>v?masMenos(v)+' '+que:'',dos=(x,cuando)=>{const si=efectosCarrera(x.si||{}),no=efectosCarrera(x.no||{});return cuando+(si?': '+si:'')+(no?'; si no, '+no:'');};
  const L=[o.animo?animoTxt(o.animo):'',o.cost?'−'+fmtEur(o.cost):'',o.tiempo?(o.tiempo>0?'+':'ganas ')+fmt(Math.abs(o.tiempo)):'',n(o.energia,'energía'),n(o.agua,'hidratación'),n(o.piernas,'piernas'),n(mentalDe(o),'Mental'),
    ...['velocidad','subida','bajada'].map(k=>o[k]?n(o[k],statTxt(k))+' hasta la meta':''),n(o.seg,'seguidores'),o.gel?'un gel menos':'',o.club?'en el club se sabe':'',o.nocorre?'no corres, y pierdes la inscripción':''].filter(Boolean);
  if(o.luego){const l=o.luego;L.push(l.evento?'te pilla en carrera':(l.cuando?l.cuando+', ':'')+efectosCarrera(l));}
  if(o.azar)L.push(dos(o.azar,vecesDe(o.azar.p)+' '+o.azar.cuando));
  if(o.segun)L.push(dos(o.segun,o.segun.cuando));
  return L.join(', ');
}
// Quién es {rival} y {compa} hoy, y tu género
function nombraEvento(t){
  const c=G.club?.companions||[];
  return yo(t).replace('{rival}',esc(rivalHoy()||'Tu rival')).replace('{compa}',esc(c.length?c[((G.year||1)+(G.currentRaceIdx||0))%c.length]:'Alguien'));
}
const LETRAS=['a','b','c'];
function montaOpciones(ops){return ops.map(([l,o],i)=>{const t=nombraEvento(l),ef=efectosCarrera(o);return {id:LETRAS[i],text:ops.length>1?`${t} (${ef||'sin coste'})`:t,...(o.cost?{cost:o.cost}:{})};});}

// ── Lo que hace, de verdad ──────────────
// Devuelve lo que ha pasado: {txt, ef}. Lo de `luego` espera en G.luego hasta su kilómetro
function aplicaOpcion(o){
  const r=G.runner,suma=(k,v)=>{if(v<0)drain(r,k,-v);else if(v>0){if(k==='energy')sumaEnergia(r,v);else if(k==='legs')sumaPiernas(r,v);else r[k]=Math.max(r[k],Math.min(100,r[k]+v));}};
  if(o.animo)cambiaAnimo(o.animo);
  if(o.cost)G.money=Math.max(Math.min(0,G.money),G.money-o.cost);   // una multa no te deja en números rojos
  if(o.tiempo)G.time=Math.max(0,G.time+o.tiempo);
  suma('energy',o.energia);suma('hydration',o.agua);suma('legs',o.piernas);
  if(o.gesto){fairPlayMental(o.gesto);G.fairPlayCount=(G.fairPlayCount||0)+1;G._helpingCount=(G._helpingCount||0)+1;}
  if(o.mental)raceMental(o.mental);
  for(const k of ['velocidad','subida','bajada'])if(o[k])raceStat(k,o[k]);
  if(o.seg)addFollowers(o.seg);
  if(o.gel)G.gelsUsed=(G.gelsUsed||0)+o.gel;
  if(o.club)changeClubRep(o.club);
  if(o.luego)G.luego=[...(G.luego||[]),{...o.luego}];
  const rama=o.azar?(Math.random()<o.azar.p?o.azar.si:o.azar.no):o.segun?(o.segun.ok()?o.segun.si:o.segun.no):null;
  const {azar,segun,luego,...solo}=o;void azar;void segun;void luego;
  const y=rama?aplicaOpcion(rama):{txt:'',ef:''};
  return {txt:[o.txt,y.txt].filter(Boolean).join(' '),ef:[efectosCarrera(solo),y.ef].filter(Boolean).join(', '),nocorre:!!(o.nocorre||y.nocorre)};
}
const enFrase=ef=>ef?ef.charAt(0).toUpperCase()+ef.slice(1)+'.':'';
function opcionesDeCampos(id){return (EVENTOS_CARRERA[id]||[])[4]||(EVENTOS_EXPRES[id]||[])[3]||null;}
function resuelveCampos(id,choiceId){
  const ops=opcionesDeCampos(id),x=ops&&ops[Math.max(0,LETRAS.indexOf(choiceId))];if(!x)return;
  const [l,o,fin]=x,{txt,ef}=aplicaOpcion(o);
  const dice=nombraEvento(l);
  G.raceEvent=ops.length>1?[/[.»?!]$/.test(dice)?dice:dice+'.',fin,txt,enFrase(ef)].filter(Boolean).join(' '):'';
}

// ── A las listas de race.js ─────────────
for(const [id,[title,desc,system,conds,ops]] of Object.entries(EVENTOS_CARRERA)){
  CLASSIC_MID_RACE_EVENTS[id]={key:id,system,conds,momento:ops===SEGUIR,...(PESO_CARRERA[id]?{peso:()=>PESO_CARRERA[id]}:{}),
    build:()=>({id,title:nombraEvento(title),desc:nombraEvento(desc),choices:montaOpciones(ops)})};
  MID_RACE_RESOLVERS[id]=(r,m,choiceId)=>resuelveCampos(id,choiceId);
}
for(const [id,[title,desc,conds,ops,solo]] of Object.entries(EVENTOS_EXPRES)){
  const reloj=id.startsWith('xp_');
  EXPRESS_CUANDO[id]={conds};
  (reloj?EXPRESS_TIMED_EVENTS:EXPRESS_NARRATIVE_EVENTS).push({id,title,momento:ops===SEGUIR,...(reloj?{timed:true,defaultChoice:solo}:{}),get desc(){return nombraEvento(desc);},get choices(){return montaOpciones(ops);}});
  MID_RACE_RESOLVERS[id]=(r,m,choiceId)=>resuelveCampos(id,choiceId);
}

// ══ LA MAÑANA DE LA CARRERA ═════════════
// Entre la preparación y la previa, en una de cada tres carreras, y nunca si estas semanas ya ha pasado algo.
// si: cuándo encaja. Las que cuestan dinero tienen siempre otra que no.
const MANANA=[
  {id:'s_calcetines',title:'Los calcetines',desc:'Están en casa, encima de la cama. Llevas puestos los de la calle.',ops:[
    ['Correr con ellos',{luego:{cuando:'desde la mitad',desde:0.5,piernas:-8,txt:'Los calcetines de la calle ya no son calcetines.'}}],['Comprar unos',{cost:18,azar:{p:1/3,cuando:'rozan',si:{piernas:-5,txt:'Tienen una costura donde no debe haberla.'},no:{txt:'Son los mejores que has tenido.'}}}],['Pedir unos por la salida',{animo:5,energia:-3},'Con la hora justa.']]},
  {id:'s_aparcar',title:'No hay sitio para aparcar',desc:'Ni en el pueblo ni en el siguiente.',ops:[
    ['Dejarlo a dos kilómetros y bajar trotando',{energia:-5,velocidad:2}],['Dejarlo donde no se puede',{azar:{p:2/5,cuando:'hay multa',si:{cost:60,txt:'Está en el parabrisas, doblada con cariño.'},no:{txt:'Nadie ha dicho nada.'}}}]]},
  {id:'s_perdido',title:'Te has perdido de camino',desc:'El GPS dice que has llegado. Es una granja.',ops:[
    ['Preguntarle al de la granja',{tiempo:60},'Sales con el pelotón ya en marcha.'],['Correr con el coche',{mental:-4},'Llegas, con el corazón a mil.']]},
  {id:'s_guantes',title:'El dorsal y los guantes',desc:'Con guantes no hay quien abra un imperdible.',si:()=>haceFrio(),ops:[
    ['Quitártelos',{energia:-4},'Sales con las manos heladas.'],['Con ellos puestos',{azar:{p:1/3,cuando:'se suelta en carrera',callado:1,si:{luego:{desde:0.3,tiempo:45,txt:'El dorsal cuelga de un solo imperdible. Paras a arreglarlo.'}},no:{}}}],['Pedírselo a alguien',{tiempo:20,animo:3}]]},
  {id:'s_bano',title:'Tienes que ir al baño',desc:'Faltan seis minutos, y hay veinte delante.',ops:[
    ['Hacer cola',{tiempo:60,mental:2},'Sales por detrás de todos. Y liger{o|a}.'],['Detrás de la ermita',{azar:{p:1/4,cuando:'te ven',si:{seg:-80,txt:'Había una excursión.'},no:{txt:'No había nadie.'}}}],['Aguantar',{azar:{p:1/2,cuando:'se pasa',callado:1,si:{},no:{luego:{desde:0,evento:'c_bano'}}}}]]},
  {id:'s_camiseta',title:'La camiseta que no es',desc:'Has traído la fina, y hay escarcha en los coches.',si:()=>haceFrio(),ops:[
    ['Salir así',{energia:-7}],['Con la sudadera de la calle debajo',{agua:-6,velocidad:-1}],['Comprar una térmica',{cost:35}]]},
  {id:'s_material',title:'Te revisan el material',desc:'Piden chubasquero. El tuyo está colgado detrás de la puerta. Sin él no sales.',si:()=>!(G.dropbagItems||[]).includes('ropa')&&(carreraHoy().km>=30||raceGainTotal(carreraHoy())>=1000&&climaHoy('temporal','nevada')),ops:[
    ['Comprar uno en el puesto',{cost:70}],['Correr hasta el coche, por si hay algo',{tiempo:150,energia:-3},'Había uno, de cuando no corrías.'],['Pedirlo prestado',{azar:{p:3/4,cuando:'lo consigues',si:{animo:6,txt:'Te lo deja un voluntario. Te llega por las rodillas.'},no:{nocorre:1,txt:'Nadie lleva dos.'}}}]]},
  {id:'s_documento',title:'El documento',desc:'Para darte el dorsal te lo piden, y está en el otro pantalón.',ops:[
    ['Buscar a alguien que te conozca',{animo:4,energia:-3}],['Volver al hotel',{tiempo:75}]]},
  {id:'s_izquierdos',title:'Dos pies izquierdos',desc:'Has metido una zapatilla de cada par.',ops:[
    ['Las de conducir, que son viejas',{bajada:-4}],['Comprar unas',{cost:95,piernas:-4},'Estrenar se paga.']]},
  {id:'s_desayuno',title:'El desayuno es a las ocho',desc:'La salida, a las siete.',ops:[
    ['Lo que haya en la máquina',{cost:3,energia:-3}],['Despertar al de recepción',{energia:3,animo:-3},'Te hace tostadas. Su cara, no la olvidas.']]},
  {id:'s_no_suena',title:'No ha sonado',desc:'Te despierta el ruido de los coches de los demás.',ops:[
    ['Vestirte por el pasillo, sin desayunar',{energia:-8}],['Desayunar igual',{tiempo:75},'Sales por detrás de todos.']]},
  {id:'s_retraso',title:'Retrasan la salida',desc:'Media hora, por niebla. Ya estabas en pantalón corto.',si:()=>!conSol(),ops:[
    ['Trotar',{energia:-4,velocidad:2}],['Meterte en el coche con la calefacción',{piernas:-3},'Sales con ellas frías.'],['Hacer corro con los demás',{energia:-2,animo:5}]]},
  {id:'s_reloj',title:'El reloj, al 9 %',desc:'Estaba cargando. El enchufe, no.',ops:[
    ['Usarlo solo en los cruces',{mental:-2}],['Dejarlo en el coche y correr por sensaciones',{animo:4,energia:-3}]]},
  {id:'s_mojadas',title:'Siguen mojadas',desc:'Las zapatillas del jueves.',si:()=>['barro','nieve'].includes(G.terrainCondition.id),ops:[
    ['Papel de periódico y secador',{energia:-2},'Has madrugado para eso.'],['Total, se van a mojar',{piernas:-4}],]},
  {id:'s_discurso',title:'El discurso',desc:'El alcalde lleva doce minutos. Nadie se atreve a calentar.',ops:[
    ['Escuchar',{piernas:-3},'Te quedas helad{o|a}. Aplaudes.'],['Calentar por detrás',{energia:-2,mental:-1},'Te miran mal.']]},
  {id:'s_donde',title:'¿Dónde te pones?',desc:'Se está formando la salida.',ops:[
    ['En primera fila',{energia:-6,luego:{desde:0,tiempo:-25,txt:'Has salido delante, y se nota.'}},'Te arrastran.'],['En medio',{}],['Atrás',{tiempo:30,piernas:4}]]},
  {id:'s_recorrido',title:'Cambian el recorrido',desc:'Lo dicen por megafonía, y solo se entiende «cuidado».',ops:[
    ['Preguntar a la organización',{piernas:-2},'Te pierdes el calentamiento.'],['Seguir a los demás',{azar:{p:1/4,cuando:'te equivocas',callado:1,si:{luego:{desde:0.2,tiempo:60,txt:'Era a la izquierda. Era eso lo del «cuidado».'}},no:{}}}]]},
  {id:'s_silencio',title:'Un minuto de silencio',desc:'Por el que ponía las balizas. Cuarenta años haciéndolo.',ops:SEGUIR},
  {id:'s_tiembla',title:'Alguien tiembla a tu lado',desc:'Es su primera carrera. Te acuerdas de la tuya.',ops:SEGUIR},
];
// Canicross: con los campos de sus sucesos (cnEfectos y cnAplica), más `cost`
const MANANA_CN=[
  {id:'sc_cartilla',title:'La cartilla',desc:'Sin las vacunas selladas no entra ningún perro, y la tuya se ha quedado en casa.',options:[
    {l:'Que te la manden por foto',timeLoss:20},{l:'Llamar al veterinario',cost:15}]},
  {id:'sc_desayuno',title:'Ha desayunado',desc:'El bocadillo del coche ya no está. El papel, tampoco.',options:[
    {l:'Salir con calma',timeLoss:25,bondMod:3},{l:'Salir como siempre',azar:{p:1/2,cuando:'os paráis a los dos kilómetros',si:{timeLoss:40,dice:'El bocadillo era de chorizo.'},no:{dice:'[DOG] corre como si nada.'}}}]},
  {id:'sc_aparcar',title:'No hay sitio para aparcar',desc:'Ni en el pueblo ni en el siguiente. [DOG] ya ha oído a los otros perros.',options:[
    {l:'Dejarlo a dos kilómetros y bajar trotando',piernas:-5,syncMod:4},{l:'Dejarlo donde no se puede',azar:{p:2/5,cuando:'hay multa',si:{cost:60,dice:'Está en el parabrisas, doblada con cariño.'},no:{dice:'Nadie ha dicho nada.'}}}]},
  {id:'sc_retraso',title:'Retrasan la salida',desc:'Media hora, por niebla. Cuarenta perros ladran a la vez.',options:[
    {l:'Dar vueltas al aparcamiento',piernas:-4,syncMod:5},{l:'Esperar los dos en el coche',bondMod:3,syncMod:-3}]},
  {id:'sc_discurso',title:'El discurso',desc:'El alcalde lleva doce minutos. [DOG] contesta a cada frase.',options:[
    {l:'Pedirle que se siente, y escuchar',piernas:-3,bondMod:2},{l:'Alejaros a calentar',piernas:-2,syncMod:2}]},
  {id:'sc_recorrido',title:'Cambian el recorrido',desc:'Lo dicen por megafonía, y con los ladridos solo se entiende «cuidado».',options:[
    {l:'Preguntar a la organización',piernas:-2},{l:'Seguir a los demás',azar:{p:1/4,cuando:'os equivocáis',si:{timeLoss:60,dice:'[DOG] tiraba hacia el otro lado.'},no:{dice:'Era por ahí.'}}}]},
  {id:'sc_silencio',title:'Un minuto de silencio',desc:'Por el que ponía las balizas. Ladra un perro, y nadie se gira.',options:[{l:'Seguir'}]},
  {id:'sc_tiembla',title:'Alguien tiembla a tu lado',desc:'Es la primera carrera de los dos. Te acuerdas de la vuestra.',options:[{l:'Seguir'}]},
];
// De las carreras en las que cabe (sin suceso entre carreras), en cuántas pasa algo: medido para que sea una de cada tres
const MANANA_PROB={clasico:0.62,expres:0.45,canicross:0.33};
const esMananaCn=id=>id.startsWith('sc_');
function candidatosManana(){return MANANA.filter(e=>!e.si||e.si()).map(e=>({id:e.id,peso:e.si?2:1}));}
function montaManana(id){
  if(esMananaCn(id)){const e=MANANA_CN.find(x=>x.id===id);return e?{id,title:e.title,desc:cnReplaceVars(e.desc),choices:e.options.length>1?cnMontaOpciones(e.options,G.cnRaceState).map(o=>({text:cnReplaceVars(o.label),...(o.cost?{cost:o.cost}:{})})):[{text:e.options[0].l}]}:null;}
  const e=MANANA.find(x=>x.id===id);return e?{id,title:e.title,desc:e.desc,choices:montaOpciones(e.ops)}:null;
}
// ¿Pasa algo esta mañana? Lo llama el botón que confirma la preparación, una vez por carrera
function sorteaManana(modo){
  const f=window.devTake?.('manana');   // DEV: armado desde el panel
  if(f)return montaManana(f);
  const cn=modo==='canicross',lista=cn?'manana_cn':'manana',hubo=!cn&&G.huboEntre;
  if(!cn)G.huboEntre=false;
  pasaVez(lista);
  if(hubo||Math.random()>=MANANA_PROB[modo])return null;
  const e=sorteaEvento(lista,cn?MANANA_CN.map(x=>({id:x.id,peso:1})):candidatosManana());
  return e&&montaManana(e.id);
}
function renderManana(){
  const el=$main(),ev=G.manana;
  if(!ev){G.screen=G.canicrossMode?'canicrossPreRace':'preRace';render();return;}
  const race=G.canicrossMode?(G.cnSelectedRaces||[])[G.cnCurrentRaceIdx]:carreraHoy(),dinero=G.canicrossMode?G.cnMoney:G.money;
  el.innerHTML=`<div class="pz"><div class="pz-tarjeta">
    <div class="pz-etiqueta acento">La mañana de la carrera</div>
    <div class="pz-efectos">${esc(race?.name||'')}</div>
    <div class="pz-titulo" style="font-size:22px;margin-top:8px">${ev.title}</div>
    <p class="pz-sub" style="color:var(--ink);line-height:1.6">${ev.desc}</p>
    ${ev.choices.map((c,i)=>{const caro=!!c.cost&&(dinero||0)<c.cost;return `<button class="pz-opcion${caro?' pz-bloqueado':''}" ${caro?'disabled':''} onclick="eligeManana(${i})">${opcionHTML(c.text)}${caro?motivoHTML('No te llega'):''}</button>`;}).join('')}
  </div></div>`;
}
window.eligeManana=i=>{
  const ev=G.manana,c=ev&&ev.choices[i];if(!c)return;
  const cn=esMananaCn(ev.id);
  if(c.cost&&((cn?G.cnMoney:G.money)||0)<c.cost){showToast('No te llega');return;}
  G.manana=null;
  if(cn){
    const o=MANANA_CN.find(x=>x.id===ev.id).options[i],{hecho,dice}=cnAplica(o,G.cnRaceState);
    G.screen='canicrossPreRace';autoSave();render();
    if(o.azar)avisa(ev.title,[cnReplaceVars(dice),enFrase(hecho)].filter(Boolean).join(' '));
    return;
  }
  const ops=MANANA.find(x=>x.id===ev.id).ops,[l,o,fin]=ops[i],{txt,ef,nocorre}=aplicaOpcion(o);
  // Lo que ya se sabe se lee en la previa; lo que está por ver (callado), no
  const pend=o.luego&&!o.azar?efectosCarrera({luego:o.luego}):'';
  G.mananaHoy=ops.length>1?[nombraEvento(l)+'.',fin?nombraEvento(fin):'',enFrase([ef,pend].filter(Boolean).join(', '))].filter(Boolean).join(' '):'';
  if(nocorre){noSales(ev.title,txt);return;}
  G.screen='preRace';autoSave();render();
  if(o.azar&&!o.azar.callado)avisa(ev.title,[txt,enFrase(ef)].filter(Boolean).join(' '));
};
// Sin chubasquero no se sale: cuenta como una carrera que pasa, sin lesión ni descanso
function noSales(titulo,txt){
  const race=carreraHoy();
  recordDNF(race,'lesion',{injured:true,injuryLabel:'No te dejaron salir'});endRaceCleanup();G.luego=[];
  G._raceResult={kind:'baja',raceName:race.name,inj:{label:'No te dejaron salir'},fisio:false,remaining:0,cost:race.cost||0,prize:premioMax(race),sinLesion:true};
  G.screen='raceResult';autoSave();render();
  avisa(titulo,txt+' No corres, y pierdes la inscripción.');
}
// Lo de esta mañana que se paga (o se cobra) en carrera. Devuelve un suceso si lo que toca es decidir
function loDeEstaManana(){
  const ctx=raceProgressCtx(),L=G.luego||[],i=ctx?L.findIndex(x=>ctx.pct>=x.desde):-1;
  if(i<0)return null;
  const [x]=L.splice(i,1);
  if(x.evento){if((G.midRaceEventTriggered||{})[x.evento])return null;recuerdaEvento('carrera',x.evento);return montaEvento(x.evento,entornoDeCarrera());}
  const {ef,txt}=aplicaOpcion(x);
  G.raceEvent=[txt,enFrase(ef),G.raceEvent].filter(Boolean).join(' ');
  return null;
}
