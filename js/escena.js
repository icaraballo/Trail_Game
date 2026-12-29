// ══════════════════════════════════════════════════════════════════
//  LA ESCENA (v142): la carrera dibujada
//
//  Un cartel antiguo de montaña que se mueve contigo, el mapa topográfico del recorrido y el mapa de España del
//  calendario. Todo sale de los datos: los tramos, el mes, el tiempo, el suelo y la hora de cada carrera (recorridos.js).
//  Solo lee G: dibujar no cambia la partida, y el azar es suyo (al(), con semilla), así que no gasta el del juego.
//
//   §1 Azar, cuentas y color        §5 El cartel
//   §2 La carrera cargada           §6 El mapa del recorrido
//   §3 El día: luz, tiempo y suelo  §7 El mapa de España
//   §4 Los corredores               §8 En la pantalla: montar, mover, correr
//
//  Las pantallas usan ESCENA.html(), ESCENA.espana() y correTramo(). render() la monta al acabar de pintar.
//  Se dibuja en un lienzo de 390 de ancho; TOPE es la altura a la que se corta el cielo si la pantalla es baja.
//  Es el único fichero con colores escritos (tests/content.js): son las tintas de los dibujos, no las de la interfaz.
// ══════════════════════════════════════════════════════════════════
const ESCENA=(()=>{
  // ══ §1 AZAR, CUENTAS Y COLOR ══
  const al=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const h1=n=>{let t=Math.imul((n|0)^0x9E3779B9,0x85EBCA6B);t^=t>>>13;t=Math.imul(t,0xC2B2AE35);return((t^t>>>16)>>>0)/4294967296;};
  const lerp=(a,b,t)=>a+(b-a)*t,lim=(v,a=0,b=1)=>v<a?a:v>b?b:v,suave=t=>t*t*(3-2*t);
  const ru=(x,s=0)=>{const i=Math.floor(x);return lerp(h1(i*7919+s*131),h1((i+1)*7919+s*131),suave(x-i));};
  const fbm=(x,s=0)=>ru(x,s)*.55+ru(x*2.1,s+1)*.28+ru(x*4.3,s+2)*.17;
  const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`,mez=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  const mil=n=>fmtMiles(n);
  let QUIETO=false,TOPE=10,MARCO='#EFE4C9';
  // El papel: el fondo de la página alrededor y el dibujo dentro
  function papel(c){c.fillStyle=MARCO;c.fillRect(0,0,390,440);c.save();c.beginPath();c.rect(10,TOPE,370,384-TOPE);c.clip();}

  // ══ §2 LA CARRERA CARGADA ══
  // R es la carrera; TRAMOS, sus tramos con el km y la altura de cada punta; PICOS y RUTA salen de su id, siempre iguales
  let R=null,TRAMOS=[],TOTAL=1,ALT=[],EMIN=0,EMAX=1,PICOS=[],RUTA=[],CAJA=[0,0,1,1],MAPA=null,trazando=null,sem=0;
  const MW=1240,MH=1020,MAPAS=new Map();
  const semillaDe=id=>{let h=7;for(const l of String(id))h=(h*31+l.charCodeAt(0))%9973;return h;};
  function carga(race){
    if(R&&R.id===race.id)return;
    const rec=recorridoDe(race);R={id:race.id,name:race.name,month:race.month,agua:!!rec.agua};sem=semillaDe(race.id);
    let k=0,e=rec.alt;TRAMOS=race.segs.map(q=>{const o={n:q.name,km:q.km,tipo:q.type,gan:q.gain,base:q.base,av:!!q.aid,k0:k,e0:e};k+=q.km;e+=q.gain;o.k1=k;o.e1=e;return o;});TOTAL=k;
    ALT=[];for(let i=-80;i<=(TOTAL+4)*20;i++){let a=0;for(let j=-8;j<=8;j++)a+=cruda(i/20+j*.07);ALT.push(a/17);}
    EMIN=Math.min(...TRAMOS.map(q=>Math.min(q.e0,q.e1)));EMAX=Math.max(...TRAMOS.map(q=>Math.max(q.e0,q.e1)),EMIN+500);
    const r=al(sem+3);PICOS=[[30+r()*60,150+r()*60,130+r()*50],[305+r()*60,165+r()*55,140+r()*50],[165+r()*80,225+r()*50,165+r()*55]].map(([x,hh,w])=>{const n=9,izq=[],der=[],cen=[];for(let i=0;i<=n;i++){const p=i/n,j=i&&i<n?1:0;izq.push([-w*Math.pow(p,1.12)+(r()-.5)*26*j,hh*p]);der.push([w*Math.pow(p,1.05)+(r()-.5)*28*j,hh*p]);cen.push([(i%2?1:-1)*w*.1*p*j*(1+r())+w*.1*p,hh*p]);}return{x,h:hh,w,izq,der,cen,r:Array.from({length:12},r)};});
    haceRuta(r);MAPA=MAPAS.get(R.id)||null;trazando=null;
  }
  function cruda(k){k=lim(k,0,TOTAL);const s=TRAMOS.find(s=>k<=s.k1)||TRAMOS[TRAMOS.length-1];return lerp(s.e0,s.e1,(k-s.k0)/s.km);}
  const alt=k=>{const i=lim((k+4)*20,0,ALT.length-1.001),j=Math.floor(i);return lerp(ALT[j],ALT[j+1],i-j);};
  const rug=k=>(fbm(k*1.6+sem,40)-.5)*46+(fbm(k*7+sem,41)-.5)*12;
  // Cómo va la carrera ahora mismo. fase: elige, corre, meta, avitu, suceso o previa · riv: a cuánto va cada rival, antes (g0) y después (g1) del tramo
  let S={fase:'previa',i:0,p:0,km:0,t:0,seg:0,riv:[],zanc:0,espera:0,cual:'',ritmo:null,fin:1};
  const gapDe=v=>lerp(v.g0,v.g1,S.p),puesto=()=>1+S.riv.filter(v=>gapDe(v)<0).length;
  const enSalida=()=>S.t===0&&S.fase==='elige';

  // ══ §3 EL DÍA: LUZ, TIEMPO Y SUELO ══
  const luz={am:0,di:1,at:0,no:0},est={inv:0,pri:0,ver:1,oto:0},cielo={to:0,ll:0,sn:0,nu:0,ca:0,ba:0,se:0,ns:0},cam={k:null,e:800},ver={mapa:0,va:0,pz:0,dk:0};
  let dia={t:'sol',s:'bueno',est:'verano',hora:9};
  const CORTO={invierno:'inv',primavera:'pri',verano:'ver',otoño:'oto'};
  const TIEMPO={sol:{},nub:{nu:1},cal:{ca:1},temp:{ll:1,nu:.8},nev:{sn:1,nu:.6},tor:{to:1,nu:.9,ba:.45}},SUELO={seco:'se',barro:'ba',nieve:'ns'};
  const col=k=>{let r=[0,0,0];for(const h in luz){const c=k[h];r[0]+=c[0]*luz[h];r[1]+=c[1]*luz[h];r[2]+=c[2]*luz[h];}return r;};
  const paleta=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Object.fromEntries(['am','di','at','no'].map((h,i)=>[h,hx(v[i])]))]));
  const lejosDeTi=()=>!enc.todo&&(Math.abs(ver.dk)>.15||Math.hypot(enc.dx,enc.dy)>12),vuelve=()=>{ver.dk=enc.dx=enc.dy=0;};
  function elDia(race,conTiempo){
    const e=getSeason(race.month);
    dia={est:e,hora:recorridoDe(race).hora,t:e==='invierno'?'nub':'sol',s:'bueno'};
    if(conTiempo){dia.t={soleado:'sol',nublado:'nub',tormenta:'tor',extremo:{calor:'cal',temporal:'temp',nevada:'nev'}[G.clima||'calor']}[G.weather]||'sol';dia.s=G.terrainCondition?.id||'bueno';}
  }
  function laHora(){const t=S.fase==='previa'?TRAMOS.slice(0,S.i).reduce((a,s)=>a+s.base,0)+(TRAMOS[S.i]?.base||0)*.45:S.t+S.seg*S.p;return dia.hora+t/3600;}
  function ambiente(dt){
    const q=QUIETO||dt>9?1:1-Math.exp(-dt*2.6),l=luzDeHora(laHora(),dia.est),z={...TIEMPO[dia.t]};
    if(SUELO[dia.s])z[SUELO[dia.s]]=1;
    for(const k in luz)luz[k]=lerp(luz[k],l[k],q);for(const k in cielo)cielo[k]=lerp(cielo[k],z[k]||0,q);for(const k in est)est[k]=lerp(est[k],k===CORTO[dia.est]?1:0,q);
  }
  const rayo=t=>{if(QUIETO||cielo.to<.5)return 0;const c=t%6.5;return c<.12?c/.12:c<.7?1-(c-.12)/.58:0;};

  // ══ §4 LOS CORREDORES ══
  // Articulado, mira a la derecha y el pie de apoyo toca el suelo
  function corredor(c,x,y,h,fase,pend,k,o={}){
    const L=h*.255,lean=(o.quieto?.02:.17)+lim(pend,-.5,.9)*.28,am=o.quieto?.08:o.amp||1;
    const pierna=f=>{const a=.12*am+Math.sin(f)*.78*am,b=.18*am+1.25*Math.max(0,Math.cos(f))*am;return[[L*Math.sin(a),L*Math.cos(a)],[L*Math.sin(a)+L*Math.sin(a-b),L*Math.cos(a)+L*Math.cos(a-b)]];};
    const p1=pierna(fase),p2=pierna(fase+Math.PI),suelo=Math.max(p1[1][1],p2[1][1]),hx0=x,hy=y-suelo-(o.quieto?0:Math.abs(Math.sin(fase))*h*.035*am);
    const sx=hx0+Math.sin(lean)*h*.3,sy=hy-Math.cos(lean)*h*.3;
    c.lineCap='round';c.lineJoin='round';
    const tr=(pts,w,cl)=>{c.strokeStyle=cl;c.lineWidth=w;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.stroke();};
    const pie=(p,piel,som)=>{const r=[hx0+p[0][0],hy+p[0][1]],f=[hx0+p[1][0],hy+p[1][1]];tr([[hx0,hy],r,f],h*.075,piel);tr([[hx0,hy],[lerp(hx0,r[0],.72),lerp(hy,r[1],.72)]],h*.115,som);if(k.barro)tr([[lerp(r[0],f[0],.45),lerp(r[1],f[1],.45)],f],h*.08,"#6B4A30");tr([[f[0]-h*.02,f[1]-h*.01],[f[0]+h*.07,f[1]-h*.012]],h*.06,k.barro?"#4A3322":k.zap);};
    const brazo=(f,piel)=>{const a=o.senas?Math.PI*.86+Math.sin(f)*.35:-Math.sin(f)*.95*am+.1,b=o.senas?a+.2:a+1.45*am+.1,A=h*.15,e=[sx+Math.sin(a)*A,sy+h*.03+Math.cos(a)*A];tr([[sx,sy+h*.03],e,[e[0]+Math.sin(b)*A,e[1]+Math.cos(b)*A]],h*.055,piel);};
    brazo(fase+Math.PI,k.manga||k.piel2);pie(p2,k.pier2||k.piel2,k.pant2);pie(p1,k.pier||k.piel,k.pant);
    tr([[hx0,hy-h*.02],[sx,sy+h*.03]],h*.15,k.cam);
    if(k.moch)tr([[hx0-h*.055,hy-h*.12],[sx-h*.07,sy+h*.06]],h*.085,k.moch);
    const cx=sx+Math.sin(lean)*h*.12+h*.015,cy=sy-h*.115;
    c.fillStyle=k.piel;c.beginPath();c.arc(cx,cy,h*.072,0,7);c.fill();
    c.fillStyle=k.gorra;c.beginPath();c.arc(cx,cy-h*.012,h*.078,Math.PI,0);c.fill();c.fillRect(cx,cy-h*.03,h*.13,h*.024);
    brazo(fase,k.manga||k.piel);
    return [cx,cy];
  }
  const CAMIS=['#2F6D8C','#6C8F3C','#8A5A9E','#D09A2C','#3E4F8A','#4F9187','#99475E'];
  const ropa=i=>({cam:CAMIS[i%7],moch:null,pant:'#2A2E33',pant2:'#1E2226',piel:['#D9A27C','#B97F58','#E3B592','#8C5A3C'][i%4],piel2:['#B98360','#966443','#C39673','#6E452D'][i%4],gorra:i%3?'#33302B':'#E8E2D2',zap:'#E8E2D2'});
  const TU={cam:'#D9481F',moch:'#1F221D',pant:'#1F221D',pant2:'#14160F',piel:'#D9A27C',piel2:'#B07D5B',gorra:'#FFF4DC',zap:'#FFC93C'};
  // Quién se ve: px por segundo de distancia. En la salida, el pelotón
  function cercanos(px,margen){if(enSalida())return S.riv.map((v,i)=>({v,g:0,dx:(i<4?26+i*17:-16-(i-4)*14)*(px>1?1.5:1)})).filter(o=>Math.abs(o.dx)<margen).sort((a,b)=>a.dx-b.dx);return S.riv.map(v=>({v,g:gapDe(v)})).filter(o=>Math.abs(o.g)*px<margen).map(o=>({...o,dx:-o.g*px})).sort((a,b)=>a.dx-b.dx);}
  function etiquetas(c,l,h,fnt,fondo,tinta,radio,tapa=[]){
    c.font=fnt;c.textBaseline='middle';const hay=[...tapa];
    for(const o of l){const s=Math.abs(o.g),t=`${o.v.ap} ${s<60?Math.round(s)+' s':Math.round(s/60)+' min'}`,w=c.measureText(t).width+12;let x=o.x-w/2;if(x<6||x+w>384)continue;
      let y=o.y-h-16,n=0;const pisa=()=>hay.some(r=>x<r[2]+4&&x+w>r[0]-4&&y-9<r[3]+3&&y+9>r[1]-3);while(pisa()&&n++<7)y-=11;if(pisa()||y<TOPE+14)continue;hay.push([x,y-9,x+w,y+9]);c.strokeStyle=fondo;c.lineWidth=1;c.beginPath();c.moveTo(o.x,y+9);c.lineTo(o.x,o.y-h-2);c.stroke();
      c.fillStyle=fondo;c.beginPath();c.roundRect(x,y-9,w,18,radio);c.fill();c.fillStyle=tinta;c.fillText(t,x+6,y+1);}
  }
  function lluvia(c,t,a,color,viento=.35){if(a<.02)return;c.strokeStyle=color;c.lineWidth=1.2;c.globalAlpha=a;c.beginPath();for(let i=0;i<110;i++){const v=620+h1(i)*380,y=((h1(i+500)*520+(QUIETO?0:t*v))%520)-40,x=((h1(i+900)*560-(y*viento))%560+560)%560-60,l=9+h1(i+70)*12;c.moveTo(x,y);c.lineTo(x-l*viento,y+l);}c.stroke();c.globalAlpha=1;}
  function nieve(c,t,a){if(a<.02)return;c.fillStyle='#fff';c.globalAlpha=a*.92;for(let i=0;i<120;i++){const v=36+h1(i)*60,y=((h1(i+500)*470+(QUIETO?0:t*v))%470)-15,x=((h1(i+900)*430+Math.sin(t*.8+i)*14-(QUIETO?0:t*26))%430+430)%430-20;c.beginPath();c.arc(x,y,1+h1(i+30)*2,0,7);c.fill();}c.globalAlpha=1;}
  function relampago(c,t,f,cl){if(f<=.02)return;const n=Math.floor(t/6.5);c.strokeStyle=cl;c.globalAlpha=f;c.lineWidth=2.5;c.lineJoin='miter';c.beginPath();let x=210+h1(n)*120,y=0;c.moveTo(x,y);for(let i=0;i<7;i++){x+=(h1(n*9+i)-.5)*46;y+=26+h1(n+i)*8;c.lineTo(x,y);}c.stroke();c.globalAlpha=1;}
  // Avituallamientos, salida y meta en su km; y quienes corren
  function puestos(c,k0,PX,Y,o){
    for(const s of TRAMOS)if(s.av){const x=(s.k1-k0)*PX+34;if(x>-70&&x<450){const y=Y(x)+3;c.fillStyle=o.palo;c.fillRect(x-27,y-40,3,40);c.fillRect(x+25,y-40,3,40);c.fillStyle=o.tela;c.beginPath();c.moveTo(x-34,y-38);c.lineTo(x,y-58);c.lineTo(x+34,y-38);c.fill();c.fillStyle='#F4ECD8';c.fillRect(x-22,y-17,44,17);c.fillStyle=o.palo;for(let i=0;i<5;i++)c.fillRect(x-18+i*8,y-23,4,6);}}
    for(const [k,txt] of [[0,'SALIDA'],[TOTAL,'META']]){const x=(k-k0)*PX+(k?6:40),A=o.alto||92,B=A*.55;if(x>-120&&x<510){const y=Y(x)+3;c.fillStyle=o.palo;c.fillRect(x-B+4,y-A+4,5,A);c.fillRect(x+B-9,y-A+4,5,A);c.fillStyle=o.tela;c.fillRect(x-B,y-A,B*2,24);c.fillStyle='#FFF4DC';c.font='600 15px "Barlow Condensed", sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(txt,x,y-A+13);c.textAlign='left';}}
  }
  function gente(c,t,X0,Y,h,px,fnt,fo,ti,ra,vest,yo){
    if(S.fase==='previa')return;
    const pend=x=>(Y(x-9)-Y(x+9))/18,l=cercanos(px,230).map(o=>({...o,x:X0+o.dx})).filter(o=>o.x>-20&&o.x<410).map(o=>({...o,y:Y(o.x)+1})),fin=S.fase==='meta',par=S.fase==='avitu'||S.fase==='suceso'||fin;
    const foco=(x,y,L)=>{c.globalAlpha=(L>200?.5:.28)*luz.no;L*=h/82;c.fillStyle='#F6E3A6';c.beginPath();c.moveTo(x+h*.2,y-h*.86);c.lineTo(x+L,y-h*.86-L*.1);c.lineTo(x+L,y-h*.86+L*.36);c.fill();c.globalAlpha=1;};
    if(luz.no>.3){for(const o of l)foco(o.x,o.y,86);foco(X0,Y(X0),260);}
    // Lo que levantan los pies: barro, polvo o nieve
    const lev=(x,y,f,n)=>{const a=Math.max(cielo.ba,cielo.se*.7,cielo.ns);if(a<.2||par||S.fase!=='corre'||h<60)return;const cl=cielo.ns>.5?[250,250,248]:cielo.ba>.5?[92,64,40]:[214,178,120];for(let i=0;i<n;i++){const u=((f*.16+i/n)%1+1)%1;c.fillStyle=css(cl,a*(1-u)*(cielo.ba>.5?1:.7));c.beginPath();c.arc(x-6-u*(18+h1(i)*20),y-u*(1-u)*(40+h1(i+3)*40)-2,cielo.ba>.5?1.6+h1(i+7)*1.6:2+u*6,0,7);c.fill();}};
    for(const o of l){lev(o.x,o.y,S.zanc+o.v.i,4);corredor(c,o.x,o.y,h*.94,S.zanc*1.03+o.v.i*1.9,pend(o.x),vest(o.v.i),{amp:.9});}
    if(h<45){const v=S.riv.map(v=>({v,g:gapDe(v)})).sort((a,b)=>a.g-b.g)[0],caja=(tx,x,y,fo,ti)=>{c.font=fnt;c.textBaseline='middle';const w=c.measureText(tx).width+12,q=lim(x-w/2,14,376-w);c.fillStyle=fo;c.fillRect(q,y-9,w,18);c.fillRect(x-.7,y,1.4,h*.6);c.fillStyle=ti;c.fillText(tx,q+6,y+1);};if(!enSalida()&&!fin&&v.g<-20)caja('1.º '+v.v.ap,X0-v.g*px,Math.abs(v.g*px)<95?Y(X0)-h-34:Y(X0-v.g*px)-h-13,'#1D2B3A','#F8EFD9');caja('Tú',X0,Y(X0)-h-13,'#B8371F','#F8EFD9');}
    if(!enSalida()&&!fin&&h>60)etiquetas(c,l,h,fnt,fo,ti,ra,[[X0-h*.22,Y(X0)-h*1.05,X0+h*.3,Y(X0)],[10,TOPE,122,TOPE+112],[225,TOPE+60,380,TOPE+(TOPE>84?58:190)]]);
    if(S.fase==='suceso'&&S.cual==='tormenta')for(const d of [92,122])corredor(c,X0+d,Y(X0+d)+1,h*.94,(QUIETO?0:t*7)+d,0,{...vest(3),cam:'#F2C218',gorra:'#F2C218'},{quieto:1,senas:1});
    lev(X0,Y(X0),S.zanc,9);corredor(c,X0,Y(X0)+1,h,par?.4:S.zanc,pend(X0),yo,par?{quieto:1,senas:fin}:{amp:S.ritmo==='allout'?1.12:S.ritmo==='conservar'?.8:1});
  }

  // ══ §5 EL CARTEL ══
  const PB=paleta({s1:['#E9A15B','#7FB0A8','#C9472B','#16243A'],s2:['#F6D9A0','#F0E0B4','#F2B155','#34506B'],l1:['#D98A5C','#C9B98C','#D9743F','#4A6480'],o1:['#6F4A54','#58737A','#6B2B3A','#22344C'],l2:['#C46A45','#D7A65A','#B8371F','#3A516C'],o2:['#3B3248','#2F4F5A','#3A1F33','#14202F'],pr:['#5C6B3C','#7C8A3E','#7A5A2A','#1F3A40'],prs:['#2F3F33','#3C552F','#40302A','#101E28'],sen:['#F0D9A4','#F5E6BE','#F3C77A','#8EA3AE'],sol:['#F8EFD9','#F8EFD9','#F6D28A','#F0E8D0'],nv:['#F8E6CF','#FBF4E2','#F6C99A','#B9CAD6']});
  let GRANO=null;   // la trama del papel
  function grano(c0){
    if(!GRANO){const g=document.createElement('canvas');g.width=g.height=200;const c=g.getContext('2d'),d=c.createImageData(200,200),r=al(5);for(let i=0;i<d.data.length;i+=4){const v=r()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=r()*30;}c.putImageData(d,0,0);GRANO=g;}
    for(let x=0;x<390;x+=200)for(let y=0;y<440;y+=200)c0.drawImage(GRANO,x,y);
  }
  const OTONO=[[206,128,44],[190,84,38],[222,170,70]];
  function nube(c,x,y,s,a,b){for(const [d,cl] of [[0,b],[-5*s,a]]){c.fillStyle=cl;c.beginPath();for(const [u,v,r] of [[-32,0,13],[-12,-9,19],[13,-13,23],[35,-2,14]]){c.moveTo(x+u*s+r*s,y+v*s+d);c.arc(x+u*s,y+v*s+d,r*s,0,7);}c.roundRect(x-50*s,y-4*s+d,104*s,17*s,8*s);c.fill();}}
  // Dónde mira la cámara: tu km más lo que hayas arrastrado
  const dondeMira=()=>lim(S.km+ver.dk,0,TOTAL);
  // Con la ruta entera: lo corrido (o el tramo elegido) en rojo, avituallamientos, cumbres y km
  function rotulosRuta(c,k0,PX,Y,a){
    const X=k=>(k-k0)*PX,pre=S.fase==='previa',s=TRAMOS[S.i],NAVY='#1D2B3A',NU='600 13px "Barlow Condensed", sans-serif';c.globalAlpha=a;c.lineCap='round';c.lineJoin='round';
    const lin=(p,q)=>{c.beginPath();for(let x=X(p);x<X(q);x+=3)c.lineTo(x,Y(x)+2);c.lineTo(X(q),Y(X(q))+2);};
    c.strokeStyle='#B8371F';c.lineWidth=6;lin(pre?s.k0:0,pre?s.k1:Math.max(S.km,.01));c.stroke();
    c.textAlign='center';c.textBaseline='middle';const caja=(tx,x,y)=>{c.font=NU;const w=c.measureText(tx).width+10;x=lim(x,14+w/2,376-w/2);c.fillStyle='#F8EFD9';c.fillRect(x-w/2,y-9,w,18);c.fillStyle=NAVY;c.fillText(tx,x,y+.5);};
    for(const q of TRAMOS){const x=X(q.k1),y=Y(x);if(q.gan>0&&!(TRAMOS[TRAMOS.indexOf(q)+1]?.gan>0)){const av=TRAMOS.find(z=>z.av&&Math.abs(X(z.k1)-x)<38);caja(mil(q.e1)+' m',x,av?Math.min(y,Y(X(av.k1)))-36:y-20);}if(q.av){c.fillStyle='#2B6A97';c.fillRect(x-8,y-24,16,16);c.fillStyle='#fff';c.beginPath();c.moveTo(x,y-22);c.quadraticCurveTo(x+6,y-13.5,x,y-10.5);c.quadraticCurveTo(x-6,y-13.5,x,y-22);c.fill();}}
    const paso=TOTAL>25?10:5;c.font=NU;for(let k=0;k<=TOTAL;k+=paso){const x=X(k),y=Y(x)+20;if(k&&TOTAL-k<paso*.4)continue;c.fillStyle='#F8EFD9';c.fillText(k?k:'km 0',Math.max(x,28),Math.min(y+6,374));}
    c.textAlign='left';c.globalAlpha=1;
  }
  function escenaB(c,t){
    // pz: 0, pegada a ti; 1, la carrera entera en el cuadro
    const VK=dondeMira(),pz=suave(lim(ver.pz)),PP=350/TOTAL,PX=Math.exp(lerp(Math.log(150),Math.log(PP),pz)),W=390/PX+.5,cabe=n=>pz<.01||h1(n+500)<lerp(1,Math.min(1,PP/22),pz),es=lerp(1,.42,pz);
    const K=cielo,g=lim(K.to*.62+K.ll*.6+K.sn*.32+K.nu*.18,0,.85),ap=k=>mez(k,mez([88,104,112],[28,38,52],luz.no),g*.72),P={};for(const k in PB)P[k]=k==='sol'?col(PB[k]):ap(col(PB[k]));
    const fr=K.ca*(1-luz.no);P.s1=mez(P.s1,[226,130,62],fr*.6);P.s2=mez(P.s2,[248,206,120],fr*.6);
    // La estación tiñe la hierba y los árboles
    const osc=.75*luz.no,tin=(k,cl,a)=>mez(k,mez(cl,[24,40,52],osc),a);P.pr=tin(tin(tin(tin(P.pr,[118,122,108],est.inv*.4),[112,160,66],est.pri*.45),[196,164,84],est.ver*.38),[186,116,46],est.oto*.5);P.prs=tin(tin(P.prs,[84,104,50],est.pri*.3),[96,58,36],est.oto*.4);
    const f=rayo(t),e=cam.e,HB=(384-TOPE)*.133,VP=lim(352-TOPE-(TOPE>84?118:206),70,140)/(EMAX-EMIN),VS=lerp(.72*lim(1500/(EMAX-EMIN),.55,1.5),VP,pz),XA=lerp(140,20+VK*PP,pz),Y0=lerp(322,352-(e-EMIN)*VP,pz),k0=VK-XA/PX,X0=XA+(S.km-VK)*PX,hh=lerp(lim((e-EMIN)/(EMAX-EMIN)),.35,pz),bos=1750,MO=t2=>QUIETO?0:t2;
    papel(c);
    for(let i=0;i<6;i++){c.fillStyle=css(mez(mez(P.s1,P.s2,i/5),[250,244,225],f*.6));c.fillRect(0,TOPE+i*HB,390,i===5?440:HB+1);}
    const sx=lerp(212,262,S.km/TOTAL),sy=Math.max(TOPE+58,luz.am*150+luz.di*84+luz.at*165+luz.no*88),sr=lerp(44,28,luz.no)+K.ca*20;
    c.globalAlpha=(1-g)*lerp(.3,.1,luz.no);c.fillStyle=css(P.sol);for(let i=0;i<18;i++){const a=i/18*Math.PI*2+MO(t*.012);c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*520,sy+Math.sin(a)*520);c.lineTo(sx+Math.cos(a+.17)*520,sy+Math.sin(a+.17)*520);c.fill();}
    if(luz.no>.05){c.fillStyle='#F4EBCF';for(let i=0;i<44;i++){const x=h1(i+60)*380,y=TOPE+4+h1(i+90)*200,r=1.2+h1(i)*2.6;c.globalAlpha=luz.no*lim(1-g*1.3)*(.55+.45*Math.sin(MO(t)*1.3+i));c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.4,y);c.lineTo(x,y+r);c.lineTo(x-r*.4,y);c.fill();}}
    c.globalAlpha=lim(1-g*1.25);c.fillStyle=css(P.sol);c.beginPath();c.arc(sx,sy,sr,0,7);c.fill();if(luz.no>.1){c.globalAlpha*=luz.no;c.fillStyle='#CFC6A8';for(const [a,b,r] of [[-9,-6,6],[8,4,8],[-4,12,4]]){c.beginPath();c.arc(sx+a,sy+b,r,0,7);c.fill();}}c.globalAlpha=1;
    const nubes=(n,y0,s,a)=>{if(K.nu<.03&&est.ver+est.pri<.5)return;const q=Math.max(K.nu,(est.pri*.35+est.ver*.2)*(1-luz.no)*(1-K.ca));if(q<.05)return;c.globalAlpha=lim(q*1.3)*a;for(let i=0;i<n;i++){if(h1(i+n*7)>q+.25)continue;const x=((i*131+h1(i+n)*60-MO(t)*(3+s*5))%560+560)%560-80;nube(c,x,TOPE*.7+y0+h1(i+n*3)*70,s*(.8+h1(i+5)*.5),css(mez(mez(P.nv,P.s2,.3),[74,86,98],g*.75)),css(mez(P.o1,P.s2,.45)));}c.globalAlpha=1;};
    nubes(5,44,.9,.95);
    // Montañas. La nieve de las cumbres depende de la estación, la altura y el día
    const base=est.inv*6.4+est.pri*4+est.ver*2.2+est.oto*2.8+K.sn*2+K.ns-K.ca*1.4+(EMAX>2200?.8:EMAX<900?-1.4:0);
    PICOS.forEach((m,i)=>{const cerca=i===2,x=m.x-VK*(cerca?1.6:.9)*(42/TOTAL)+(cerca?34:20),y=(cerca?96:118)+hh*(cerca?44:26)+TOPE*.3,L=cerca?P.l2:mez(P.l1,P.s2,.25),O=cerca?P.o2:mez(P.o1,P.s2,.22),pol=(pts,cl)=>{c.fillStyle=cl;c.beginPath();pts.forEach(p=>c.lineTo(x+p[0],y+p[1]));c.fill();};
      pol([...m.izq,...[...m.cen].reverse()],css(L));pol([...m.cen,...[...m.der].reverse()],css(O));
      for(let j=2;j<8;j+=2){const a=m.izq[j],b=m.cen[j],w=m.r[j];pol([[lerp(a[0],b[0],.35),a[1]-4],[lerp(a[0],b[0],.62),a[1]+10],[lerp(a[0],b[0],.3),a[1]+m.h*(.16+w*.12)]],css(mez(L,O,.72)));const d=m.der[j];pol([[lerp(b[0],d[0],.45),b[1]],[lerp(b[0],d[0],.72),b[1]+14],[lerp(b[0],d[0],.6),b[1]+m.h*(.15+w*.1)]],css(mez(O,L,.42)));}
      const q=Math.round(lim(base-(cerca?0:.8),0,8));if(q>0){const pic=(o,cl)=>{const pt=[m.cen[0]];for(let j=1;j<=q;j++)pt.push(o[j]);const fin=o[q],ce=m.cen[q];for(let j=1;j<4;j++)pt.push([lerp(fin[0],ce[0],j/4),fin[1]+(j%2?-m.h*.09:m.h*.05)]);for(let j=q;j>0;j--)pt.push(m.cen[j]);pol(pt,cl);};
        pic(m.izq,css(P.nv));pic(m.der,css(mez(P.nv,O,.45)));}});
    nubes(3,150,.75,.8);
    if(fr>.05){c.strokeStyle=css(P.sol,fr*.4);c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();for(let x=0;x<=390;x+=8)c.lineTo(x,196+i*15+Math.sin(x*.05+MO(t)*2.2+i*2)*3);c.stroke();}}
    // Lomas, lago, pueblo y pinos
    const nv=Math.max(K.ns,K.sn*.6),VL=20*lim(42/TOTAL,.8,2.4),lom=x=>262+hh*66-fbm((x+VK*VL)*.011+sem,71)*46;c.fillStyle=css(mez(mez(P.prs,P.o2,.35),P.nv,nv*.55));c.beginPath();c.moveTo(0,440);for(let x=0;x<=390;x+=10)c.lineTo(x,lom(x));c.lineTo(390,440);c.fill();
    const helado=nv*.5;
    const pino=(x,y,h,j)=>{const cad=est.oto>.3&&h1(j+19)<.5*est.oto,ho=OTONO[Math.floor(h1(j+23)*3)];
      if(cad){for(const [s,k] of [[-1,0],[1,.38]]){c.fillStyle=css(mez(mez(ho,[30,24,40],k+osc*.6),[88,104,112],g*.4));c.beginPath();c.ellipse(x,y-h*.58,h*.27,h*.4,0,s<0?Math.PI/2:-Math.PI/2,s<0?Math.PI*1.5:Math.PI/2);c.fill();}c.fillStyle=css(P.o2);c.fillRect(x-1.5,y-h*.3,3,h*.32);return;}
      for(const [s,cl] of [[-1,mez(P.pr,P.prs,.45)],[1,mez(P.prs,[10,18,24],.35)]]){c.fillStyle=css(mez(cl,[235,238,236],helado*(s<0?1.1:.6)));c.beginPath();for(let q=0;q<3;q++){const a=y-h+q*h*.25,w=h*(.17+q*.055);c.moveTo(x,a);c.lineTo(x+s*w,a+h*.44);c.lineTo(x,a+h*.36);}c.fill();}c.fillRect(x-2,y-h*.2,4,h*.22);};
    for(let j=Math.floor(VK*VL/19)-1;j<VK*VL/19+22;j++){const x=j*19-VK*VL;if(EMAX>bos&&h1(j+44)<lim((e-bos+300)/700))continue;pino(x,lom(x)+7,20+h1(j)*13,j);}
    if(R.agua){const lx=235-VK*2.4,ly=292+hh*60;c.fillStyle=css(mez(P.s1,[60,120,140],.4));c.beginPath();c.ellipse(lx,ly,176,19,0,0,7);c.fill();c.fillStyle=css(P.nv,.55);for(let i=0;i<8;i++)c.fillRect(lx-130+h1(i+2)*230+Math.sin(MO(t)+i)*4,ly-11+i*3,16+h1(i)*30,1.6);}
    for(const [kk,des] of [[0,215],[TOTAL,150]]){const bx=(kk-VK)*VL*1.6+des;if(bx<-120||bx>480)continue;for(let i=0;i<7;i++){const x=bx+i*21-60,w=19,h=i===3?44:15+h1(i+sem)*10,y=lom(x+9)+12;c.fillStyle=css(mez(P.sen,P.nv,.5));c.fillRect(x,y-h,w,h);c.fillStyle=css(mez(P.sen,P.o2,.4));c.fillRect(x+w*.62,y-h,w*.38,h);c.fillStyle=css(mez(mez([184,55,31],P.o2,luz.no*.5),P.nv,nv*.75));c.beginPath();c.moveTo(x-2,y-h);c.lineTo(x+w/2,y-h-(i===3?17:9));c.lineTo(x+w+2,y-h);c.fill();c.fillStyle=luz.no>.4?'#F9D877':css(P.o2);c.fillRect(x+4,y-h+5,4,5);}}
    const Y=x=>{const k=k0+x/PX,q=.16,i=Math.floor(k/q);return Y0-(lerp(alt(i*q)+rug(i*q)*.7,alt((i+1)*q)+rug((i+1)*q)*.7,k/q-i)-e)*VS;};
    for(let j=Math.floor(k0*6)-2;j<(k0+W)*6;j++){if(!cabe(j))continue;const k=(j+h1(j+77)*.7)/6,x=(k-k0)*PX;if(k>-1.5&&k<TOTAL+1.5||pz<.5)if(h1(j+3)<lim((bos-alt(k))/420)*.8)pino(x,Y(x)+8*es,(62+h1(j)*48)*es,j+300);}
    const ban=(d,cl)=>{c.fillStyle=css(cl);c.beginPath();c.moveTo(-4,450);for(let x=-4;x<=396;x+=5)c.lineTo(x,Y(x)+d);c.lineTo(396,450);c.fill();},lodo=mez([112,80,52],[34,32,38],luz.no*.7);
    const alta=lim((e-1500)/500),luzS=mez(mez(mez(P.pr,P.l2,alta),lodo,K.ba*.4),P.nv,K.ns*.92),somS=mez(mez(P.prs,P.o2,alta),mez(P.nv,P.o1,.35),K.ns*.8);
    ban(-1,mez(mez(P.sen,lodo,K.ba*.85),mez(P.nv,P.o1,.22),K.ns*.8));ban((11+K.ba*3)*lerp(1,.45,pz),luzS);ban(lerp(58,34,pz),somS);
    if(K.ba>.15&&pz<.3)for(let j=Math.floor(k0*4)-1;j<(k0+W)*4;j++){const x=((j+h1(j+12)*.6)/4-k0)*PX,p=(Y(x+6)-Y(x-6))/12;if(Math.abs(p)>.75)continue;c.fillStyle=css(mez(P.s2,P.s1,.3),K.ba*.85);c.beginPath();c.ellipse(x,Y(x)+7,12+h1(j)*13,2.8,Math.atan(p),0,7);c.fill();}
    c.fillStyle=css(somS);for(let j=Math.floor(k0*3)-1;j<(k0+W)*3;j++){if(!cabe(j+40))continue;const x=((j+h1(j)*.5)/3-k0)*PX,w=16+h1(j+4)*26,d=lerp(60,35,pz);c.beginPath();c.moveTo(x,Y(x)+d);c.lineTo(x+w*.4,Y(x+w*.4)+lerp(22,12,pz)+h1(j+6)*14*es);c.lineTo(x+w,Y(x+w)+d);c.fill();}
    if(est.pri>.3&&K.ns<.3&&alta<.5&&pz<.3)for(let j=Math.floor(k0*22);j<(k0+W)*22;j++){const x=((j+h1(j+2)*.8)/22-k0)*PX;c.fillStyle=['#F8EFD9','#D9482B','#F2C23E'][j%3<0?0:j%3];c.globalAlpha=est.pri*(1-luz.no*.6);c.beginPath();c.arc(x,Y(x)+17+h1(j+9)*34,1.9,0,7);c.fill();}c.globalAlpha=1;
    if(pz<.45){c.globalAlpha=1-pz/.45;puestos(c,k0,PX,Y,{palo:css(P.o2),tela:'#B8371F',alto:128});c.globalAlpha=1;}
    if(pz>.3)rotulosRuta(c,k0,PX,Y,(pz-.3)/.7);
    const frio=K.ns+K.sn>.5,sucio=K.ba>.5,abr=K.ll+K.to>.6||K.sn>.5;
    const plano=i=>{const k=ropa(i),n=['#1D2B3A','#4E6B45','#C98A2B','#6B2B3A'][i%4];return{...k,cam:n,pant:'#F0E4C8',pant2:'#CDBB92',gorra:n,zap:'#1D2B3A',barro:sucio,...(frio?{pier:'#2B3442',pier2:'#1D2530'}:{}),...(abr?{manga:n}:{})};};
    gente(c,t,X0,Y,lerp(82,30,pz),lerp(1.05,PP/(TRAMOS[S.i].base/TRAMOS[S.i].km),pz),'600 12.5px Barlow, sans-serif','#1D2B3A','#F8EFD9',0,plano,{...TU,cam:'#B8371F',moch:'#1D2B3A',gorra:'#B8371F',pant:'#F8EFD9',pant2:'#D5C49B',zap:'#1D2B3A',barro:sucio,...(frio?{pier:'#2B3442',pier2:'#1D2530'}:{}),...(abr?{manga:'#B8371F'}:{})});
    if(est.oto>.3&&K.sn<.3)for(let i=0;i<16;i++){const x=((h1(i)*430-MO(t)*(20+h1(i+4)*26))%430+430)%430-20,y=(h1(i+8)*430+MO(t)*(16+h1(i)*14))%430,a=MO(t)*2+i;c.fillStyle=css(OTONO[i%3],est.oto*.9*(1-pz*.6));c.beginPath();c.ellipse(x,y,4,1.8+Math.abs(Math.sin(a)),a,0,7);c.fill();}
    lluvia(c,t,K.to*.75,'#F0E4C8',.55);lluvia(c,t+3,K.ll*.7,'#F0E4C8',.95);nieve(c,t,K.sn);relampago(c,t,f,'#F8EFD9');
    c.globalCompositeOperation='overlay';grano(c);c.restore();
  }

  // ══ §6 EL MAPA DEL RECORRIDO ══
  // El relieve se calcula para que pase por las alturas de los tramos. Tarda, así que se traza a ratos (un poco por cuadro)
  const enRuta=k=>{const i=lim(k/TOTAL,0,1)*419.99,j=Math.floor(i);return[lerp(RUTA[j][0],RUTA[j+1][0],i-j),lerp(RUTA[j][1],RUTA[j+1][1],i-j)];};
  function haceRuta(r){
    const net=TRAMOS[TRAMOS.length-1].e1-TRAMOS[0].e0,giro=(Math.abs(net)>150?200:332)*Math.PI/180,a0=r()*6.28,sen=r()<.5?1:-1,N=17,p=[],o=[],ph=[r()*6,r()*6,r()*6];
    for(let i=0;i<N;i++){const a=a0+sen*giro*i/(N-1),q=.72+.13*Math.sin(a*2+ph[0])+.1*Math.sin(a*3+ph[1])+.09*Math.sin(a*5+ph[2])+(r()-.5)*.09;p.push([620+Math.cos(a)*385*q,500+Math.sin(a)*318*q]);}
    const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
    for(let i=0;i<N-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(N-1,i+2)];for(let j=0;j<30;j++){const t=j/30,x=cr(a[0],b[0],c[0],d[0],t),y=cr(a[1],b[1],c[1],d[1],t),u=i*30+j;o.push([x+(fbm(u*.09+sem,90)-.5)*44,y+(fbm(u*.09+sem,95)-.5)*44]);}}
    let L=[0];for(let i=1;i<o.length;i++)L.push(L[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));const T=L[L.length-1];RUTA=[];let j=0;
    for(let i=0;i<=420;i++){const d=T*i/420;while(j<L.length-2&&L[j+1]<d)j++;const u=(d-L[j])/((L[j+1]-L[j])||1);RUTA.push([lerp(o[j][0],o[j+1][0],u),lerp(o[j][1],o[j+1][1],u)]);}
    const xs=RUTA.map(q=>q[0]),ys=RUTA.map(q=>q[1]);CAJA=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
  function* haceMapa(){
    const D=5,nx=MW/D+1|0,ny=MH/D+1|0,z=new Float32Array(nx*ny),r2=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=suave(x-i),v=suave(y-j),q=(a,b)=>h1(a*374761+b*668265+s*97);return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v);};
    const M=[];for(let i=0;i<=420;i+=3)M.push([...RUTA[i],alt(i/420*TOTAL)]);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!i&&j%3===0)yield;const x=i*D,y=j*D;let w=0,s=0,m=1e9;for(const [a,b,h] of M){const d=(a-x)*(a-x)+(b-y)*(b-y),q=1/((d+260)*(d+260));w+=q;s+=q*h;if(d<m)m=d;}
      const lej=1-Math.exp(-m/9000),cre=1-Math.abs(r2(x/150,y/150,3)*2-1);z[j*nx+i]=s/w+lej*((cre-.45)*620+(r2(x/60,y/60,5)-.5)*260)+(r2(x/34,y/34,6)-.5)*70*lim(m/1600);}
    const Z=(x,y)=>{const u=lim(x/D,0,nx-1.01),v=lim(y/D,0,ny-1.01),i=u|0,j=v|0;return lerp(lerp(z[j*nx+i],z[j*nx+i+1],u-i),lerp(z[(j+1)*nx+i],z[(j+1)*nx+i+1],u-i),v-j);};
    // Color por altura, bosque a manchas y sombra desde el noroeste
    const b=document.createElement('canvas');b.width=MW/2;b.height=MH/2;const bc=b.getContext('2d'),im=bc.createImageData(b.width,b.height),T=[[600,[206,224,184]],[1000,[222,232,196]],[1500,[240,236,208]],[2000,[234,220,192]],[2600,[232,226,220]],[3200,[250,250,250]]];
    for(let j=0;j<b.height;j++)for(let i=0;i<b.width;i++){if(!i&&j%6===0)yield;const x=i*2,y=j*2,h=Z(x,y);let k=0;while(k<T.length-2&&h>T[k+1][0])k++;let cl=mez(T[k][1],T[k+1][1],lim((h-T[k][0])/(T[k+1][0]-T[k][0])));if(h<1750&&r2(x/46,y/46,21)*.7+r2(x/13,y/13,22)*.3>.5)cl=mez(cl,[150,190,132],.62);
      const s=lim(1+((Z(x+4,y)-Z(x-4,y))+(Z(x,y+4)-Z(x,y-4)))*.0021,.66,1.14),o=(j*b.width+i)*4;im.data[o]=Math.min(255,cl[0]*s);im.data[o+1]=Math.min(255,cl[1]*s);im.data[o+2]=Math.min(255,cl[2]*(s*.8+.2));im.data[o+3]=255;}
    bc.putImageData(im,0,0);
    const E=1.6,m=document.createElement('canvas');m.width=MW*E;m.height=MH*E;const c=m.getContext('2d');c.scale(E,E);c.imageSmoothingQuality='high';c.drawImage(b,0,0,MW,MH);
    // Ríos: agua cuesta abajo
    c.lineCap='round';c.lineJoin='round';const rr=al(8);for(let n=0;n<26;n++){let x=rr()*MW,y=rr()*MH;const pt=[[x,y]];for(let i=0;i<260;i++){const gx=Z(x+6,y)-Z(x-6,y),gy=Z(x,y+6)-Z(x,y-6),g=Math.hypot(gx,gy);if(g<1.2)break;x-=gx/g*4;y-=gy/g*4;if(x<0||y<0||x>MW||y>MH)break;pt.push([x,y]);}if(pt.length<34)continue;for(let i=1;i<pt.length;i++){c.strokeStyle='#5BA3C7';c.lineWidth=.7+i/pt.length*1.6;c.beginPath();c.moveTo(...pt[i-1]);c.lineTo(...pt[i]);c.stroke();}}
    // Curvas de nivel cada 25 m; cada 100, gruesa
    const fina=new Path2D(),gorda=new Path2D();for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){if(!i&&j%12===0)yield;const a=z[j*nx+i],bb=z[j*nx+i+1],d=z[(j+1)*nx+i],e=z[(j+1)*nx+i+1],mn=Math.min(a,bb,d,e),mx=Math.max(a,bb,d,e),x=i*D,y=j*D;
      for(let l=Math.ceil(mn/25)*25;l<mx;l+=25){const p=[];if((a<l)!==(bb<l))p.push([x+D*(l-a)/(bb-a),y]);if((bb<l)!==(e<l))p.push([x+D,y+D*(l-bb)/(e-bb)]);if((d<l)!==(e<l))p.push([x+D*(l-d)/(e-d),y+D]);if((a<l)!==(d<l))p.push([x,y+D*(l-a)/(d-a)]);const P=l%100?fina:gorda;for(let q=0;q+1<p.length;q+=2){P.moveTo(...p[q]);P.lineTo(...p[q+1]);}}}
    c.strokeStyle='rgba(168,104,58,.42)';c.lineWidth=.55;c.stroke(fina);c.strokeStyle='rgba(150,84,42,.72)';c.lineWidth=1.05;c.stroke(gorda);
    c.strokeStyle='rgba(60,90,130,.22)';c.lineWidth=.8;for(let x=0;x<MW;x+=155){c.beginPath();c.moveTo(x,0);c.lineTo(x,MH);c.stroke();}for(let y=0;y<MH;y+=155){c.beginPath();c.moveTo(0,y);c.lineTo(MW,y);c.stroke();}
    return m;
  }
  // Un poco cada cuadro, sin parar el dibujo. Se guardan los dos últimos
  function traza(){
    if(MAPA)return;if(!trazando)trazando=haceMapa();
    const t=performance.now();let r;do r=trazando.next();while(!r.done&&(QUIETO||performance.now()-t<11));
    if(!r.done)return;
    MAPA=r.value;trazando=null;MAPAS.set(R.id,MAPA);if(MAPAS.size>2)MAPAS.delete(MAPAS.keys().next().value);
  }
  // Encuadre: toda la ruta, el tramo elegido o tú. Lo arrastrado se suma
  const enc={x:0,y:0,z:0,todo:true,dx:0,dy:0};
  function encuadra(){
    let x,y,z;if(enc.todo){x=(CAJA[0]+CAJA[2])/2;y=(CAJA[1]+CAJA[3])/2;z=lim(Math.min(330/(CAJA[2]-CAJA[0]),(384-TOPE-84)/(CAJA[3]-CAJA[1])),.36,1);}
    else if(S.fase==='previa'&&!ver.dk){const s=TRAMOS[S.i];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let k=s.k0;k<=s.k1;k+=.2){const q=enRuta(k);a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1]);}x=(a+c)/2;y=(b+d)/2;z=lim(Math.min(270/(c-a+1),(384-TOPE-130)/(d-b+1)),.7,1.45);}
    else{const m=dondeMira(),p=enRuta(m),q=enRuta(Math.min(TOTAL,m+TOTAL*.035));x=lerp(p[0],q[0],.7);y=lerp(p[1],q[1],.7);z=1.45;if(modo==='carrera'){x+=28/z;y-=(TOPE>84?-14:38)/z;}}   // tú, donde no te tapan los letreros
    x+=enc.dx;y+=enc.dy;const f=!enc.z||cam.k===null||QUIETO?1:.1;enc.x=lerp(enc.x,x,f);enc.y=lerp(enc.y,y,f);enc.z=enc.z?lerp(enc.z,z,f):z;
  }
  function escenaC(c,t){
    traza();
    encuadra();const Z=enc.z,lejos=Z<.7,pre=S.fase==='previa',ox=lim(enc.x-195/Z,0,MW-390/Z),oy=lim(enc.y-(TOPE+384)/2/Z,-(TOPE-10)/Z,Math.max(0,MH-440/Z)),X=q=>[(q[0]-ox)*Z,(q[1]-oy)*Z],ROJO='#B8371F',NAVY='#1D2B3A';
    papel(c);
    c.imageSmoothingQuality='high';if(MAPA)c.drawImage(MAPA,ox*1.6,oy*1.6,390/Z*1.6,440/Z*1.6,0,0,390,440);else{c.fillStyle='#DDE0BC';c.fillRect(0,0,390,440);}
    const nv=Math.max(cielo.ns*.42,cielo.sn*.4,est.inv*.16);if(nv>.02){c.fillStyle=`rgba(250,250,248,${nv})`;c.fillRect(0,0,390,440);}
    if(est.oto>.05||est.ver>.05){c.save();c.globalCompositeOperation='multiply';c.fillStyle=css(mez([255,255,255],est.oto>est.ver?[246,206,150]:[255,240,200],Math.max(est.oto,est.ver)*.6));c.fillRect(0,0,390,440);c.restore();}
    const lin=(a,b)=>{c.beginPath();for(let k=a;k<b;k+=TOTAL/420)c.lineTo(...X(enRuta(k)));c.lineTo(...X(enRuta(b)));},s=TRAMOS[S.i];
    c.lineCap='round';c.lineJoin='round';c.strokeStyle='rgba(255,252,240,.92)';c.lineWidth=lejos?6.5:8;lin(0,TOTAL);c.stroke();
    c.strokeStyle=ROJO;c.lineWidth=3;if(pre){lin(0,TOTAL);c.lineWidth=lejos?2:3;c.stroke();c.lineWidth=lejos?6:7;lin(s.k0,s.k1);c.stroke();}
    else{c.setLineDash([1,lejos?5:7]);lin(S.km,TOTAL);c.stroke();c.setLineDash([8,6]);lin(S.km,Math.max(S.km,s.k1));c.stroke();c.setLineDash([]);c.lineWidth=4.5;lin(0,S.km);c.stroke();}
    c.textAlign='center';c.textBaseline='middle';const paso=lejos?(TOTAL>25?10:5):TOTAL>14?5:2;
    for(let k=paso;k<TOTAL-1;k+=paso){const [x,y]=X(enRuta(k));c.fillStyle='#FFFCF0';c.strokeStyle=ROJO;c.lineWidth=1.5;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.stroke();c.fillStyle=NAVY;c.font='600 12px "Barlow Condensed", sans-serif';c.fillText(k,x,y+.5);}
    const letra=(txt,x,y,f,cl=NAVY)=>{c.font=f;const w=c.measureText(txt).width/2;x=lim(x,18+w,372-w);c.lineJoin='round';c.strokeStyle='rgba(255,252,240,.92)';c.lineWidth=4;c.strokeText(txt,x,y);c.fillStyle=cl;c.fillText(txt,x,y);};
    const fuera=(k,d)=>{const a=enRuta(k),l=Math.hypot(a[0]-620,a[1]-500)||1;return X([a[0]+(a[0]-620)/l*d/Z,a[1]+(a[1]-500)/l*d*.8/Z]);},IT='italic 600 17px "Crimson Pro", Georgia, serif',NU='600 13px "Barlow Condensed", sans-serif';
    for(const q of TRAMOS){const [u,v]=X(enRuta(q.k1));
      if(q.av){c.fillStyle='#2B6A97';c.fillRect(u-9,v-9,18,18);c.fillStyle='#fff';c.beginPath();c.moveTo(u,v-6);c.quadraticCurveTo(u+7,v+3,u,v+6);c.quadraticCurveTo(u-7,v+3,u,v-6);c.fill();}
      if(q.gan>0&&!(TRAMOS[TRAMOS.indexOf(q)+1]?.gan>0)&&u>0&&u<390){c.fillStyle=NAVY;c.beginPath();c.moveTo(u,v-24);c.lineTo(u+6,v-14);c.lineTo(u-6,v-14);c.fill();letra(mil(q.e1)+' m',u+30,v-19,NU);}
      const [x,y]=fuera(q.k0+q.km/2,pre?34:44);if(q===s&&pre||!lejos&&!pre&&x>10&&x<380&&y>TOPE&&y<375)letra(q.n,x,y,IT);}
    const cierra=Math.hypot(RUTA[0][0]-RUTA[420][0],RUTA[0][1]-RUTA[420][1])*Z<70;for(const [k,tx] of cierra?[[0,'Salida y meta']]:[[0,'Salida'],[TOTAL,'Meta']]){const [x,y]=X(enRuta(k));c.fillStyle=NAVY;for(const [a,b] of [[-14,-6],[-4,-12],[7,-7],[-9,4],[3,3]])c.fillRect(x+a,y+b,7,6);if(x>0&&x<390)letra(tx,x,y+22,'600 14px "Barlow Condensed", sans-serif');}
    if(luz.am+luz.at>.05){c.save();c.globalCompositeOperation='multiply';c.fillStyle=css(mez([255,255,255],[255,206,160],luz.am*.35+luz.at*.8));c.fillRect(0,0,390,440);c.restore();}
    const yo=X(enRuta(S.km));
    if(luz.no>.03){if(pre){c.fillStyle=`rgba(12,20,44,${.42*luz.no})`;c.fillRect(0,0,390,440);}else{const q=c.createRadialGradient(...yo,16,...yo,130);q.addColorStop(0,`rgba(12,20,44,${.05*luz.no})`);q.addColorStop(1,`rgba(12,20,44,${.7*luz.no})`);c.fillStyle=q;c.fillRect(0,0,390,440);}}
    for(let i=0;i<9;i++){const a=Math.max(cielo.to*.5,cielo.ll*.36,cielo.nu*.14);if(a<.02)break;const os=cielo.to+cielo.ll>.1,x=((i*137+(QUIETO?0:t*(8+i%3*5)))%620)-110,y=(i*97)%470-10,r=74+h1(i)*64,q=c.createRadialGradient(x,y,8,x,y,r);q.addColorStop(0,os?`rgba(44,54,72,${a})`:`rgba(255,255,255,${a*1.3})`);q.addColorStop(1,os?'rgba(44,54,72,0)':'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);}
    lluvia(c,t,Math.max(cielo.to,cielo.ll)*.4,NAVY,.7);nieve(c,t,cielo.sn*.8);const f=rayo(t);if(f){c.fillStyle=`rgba(255,255,255,${f*.35})`;c.fillRect(0,0,390,440);}
    if(!pre){
      const l=enSalida()?[]:cercanos(1,900).map(o=>({...o,q:X(enRuta(S.km-o.g/(s.base/s.km)))}));c.font=NU;const usados=[[10,TOPE,122,TOPE+112],[225,TOPE,380,TOPE+(TOPE>84?58:162)]];
      for(const o of l){c.fillStyle=CAMIS[o.v.i%7];c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(...o.q,lejos?4.5:6,0,7);c.fill();c.stroke();}
      l.sort((a,b)=>Math.abs(a.g)-Math.abs(b.g));for(const o of l.slice(0,lejos?3:6)){const w=c.measureText(o.v.ap).width+10;let ok=null;for(const [a,b] of [[1,-1],[-1,1],[1,1],[-1,-1],[1,-2.3],[-1,2.3],[1,2.3],[-1,-2.3]]){const x=o.q[0]+a*(w/2+10),y=o.q[1]+b*11,r=[x-w/2,y-9,x+w/2,y+9];if(r[0]<12||r[2]>378||r[3]>378||Math.abs(x-yo[0])<w/2+15&&Math.abs(y-yo[1])<23)continue;if(usados.every(u=>r[2]<u[0]||r[0]>u[2]||r[3]<u[1]||r[1]>u[3])){ok=[x,y,r];break;}}if(!ok)continue;usados.push(ok[2]);c.fillStyle='#F8EFD9';c.fillRect(ok[2][0],ok[2][1],w,18);c.fillStyle=CAMIS[o.v.i%7];c.fillRect(ok[2][0],ok[2][1],3,18);c.fillStyle=NAVY;c.fillText(o.v.ap,ok[0]+1,ok[1]+.5);}
      const pu=QUIETO?.4:(t*.7)%1;c.strokeStyle=`rgba(184,55,31,${1-pu})`;c.lineWidth=3;c.beginPath();c.arc(...yo,12+pu*18,0,7);c.stroke();
      c.fillStyle=ROJO;c.strokeStyle='#fff';c.lineWidth=3.5;c.beginPath();c.arc(...yo,11,0,7);c.fill();c.stroke();const p=enRuta(S.km),ad=enRuta(Math.min(TOTAL,S.km+TOTAL*.02));c.save();c.translate(...yo);c.rotate(Math.atan2(ad[1]-p[1],ad[0]-p[0]));c.fillStyle='#fff';c.beginPath();c.moveTo(6,0);c.lineTo(-4,-5);c.lineTo(-1.5,0);c.lineTo(-4,5);c.fill();c.restore();
    }
    c.textAlign='left';c.globalCompositeOperation='overlay';c.globalAlpha=.5;grano(c);c.restore();
  }

  // ══ §7 EL MAPA DE ESPAÑA ══
  const GEO=(lo,la)=>[16+(lo+9.6)*.766*33.5,72+(43.9-la)*33.5];
  const ESP=[-9.27,42.88,-9.2,43.17,-8.4,43.38,-7.9,43.77,-7.04,43.54,-5.85,43.66,-4.5,43.4,-3.8,43.49,-3,43.38,-2.2,43.32,-1.79,43.37,-1.4,43.05,-.75,42.95,-.3,42.83,.65,42.7,.7,42.85,1.45,42.6,1.75,42.49,2.5,42.35,3.17,42.43,3.32,42.32,3.1,42.1,3.2,41.9,2.8,41.69,2.2,41.38,1.3,41.1,.88,41.03,.86,40.72,.5,40.5,.05,40.03,-.33,39.45,-.2,39.1,.23,38.73,-.05,38.55,-.48,38.33,-.65,38,-.75,37.6,-1.4,37.5,-1.85,37.15,-2.19,36.72,-2.8,36.72,-3.6,36.73,-4.4,36.72,-5,36.45,-5.6,36.01,-6.1,36.25,-6.4,36.75,-6.9,37.12,-7.4,37.18,-7.45,37.6,-7,38.1,-7.25,38.7,-7,39.1,-7.5,39.6,-6.9,39.9,-6.85,40.4,-6.8,41,-6.2,41.6,-6.55,41.95,-7.2,41.85,-8.15,41.83,-8.2,42.1,-8.87,41.87,-8.85,42.3,-9,42.55];
  const POR=[-7.4,37.18,-7.45,37.6,-7,38.1,-7.25,38.7,-7,39.1,-7.5,39.6,-6.9,39.9,-6.85,40.4,-6.8,41,-6.2,41.6,-6.55,41.95,-7.2,41.85,-8.15,41.83,-8.2,42.1,-8.87,41.87,-8.7,41.2,-8.9,40.2,-9.5,38.75,-8.8,38.4,-8.85,37,-7.9,37],FRA=[-1.79,43.37,-1.4,43.05,-.75,42.95,-.3,42.83,.65,42.7,.7,42.85,1.45,42.6,1.75,42.49,2.5,42.35,3.17,42.43,3.05,43.1,4.2,43.5,6,43.2,6,47,-1.2,47,-1.25,44.5],MAR=[-5.9,35.8,-5.3,35.9,-5.2,35.4,-4,35.2,-2.9,35.3,-1,35.6,1,36.4,6,37,6,33,-9,33,-6.9,34.1];
  const SIERRAS=[-6.3,43,9,-5.75,43.05,12,-4.75,43.12,15,-4.35,43,10,-1.35,42.92,10,-.55,42.72,14,.05,42.62,18,.75,42.5,16,1.75,42.32,12,2.2,42.28,9,-5.6,40.3,12,-5.1,40.32,13,-4.2,40.82,10,-3.45,41.05,9,-2.85,42.02,10,-1.85,41.7,10,-1.1,40.4,10,-2.7,37.95,10,-3.15,37.02,17,-2.75,37.1,11,-4.6,38.45,7,-5.9,37.95,6,-6.8,42.35,9];
  function dibujaEspana(c,pins,abiertos){
    const e=['inv','pri','ver','oto'][(abiertos.length===1?abiertos[0]:G.currentQuarter||1)-1],mar={inv:'#6F93A0',pri:'#6FA6A6',ver:'#5C9FA8',oto:'#7C9A98'}[e],tie={inv:[222,214,192],pri:[190,196,128],ver:[226,190,112],oto:[214,160,92]}[e];
    papel(c);c.fillStyle=mar;c.fillRect(0,0,390,440);
    c.strokeStyle='rgba(248,239,217,.28)';c.lineWidth=1.5;for(let i=0;i<42;i++){const x=h1(i)*400,y=16+h1(i+50)*410;c.beginPath();c.moveTo(x-8,y);c.quadraticCurveTo(x-4,y-3,x,y);c.quadraticCurveTo(x+4,y+3,x+8,y);c.stroke();}
    const pol=(p,cl,dx=0,dy=0)=>{c.fillStyle=cl;c.beginPath();for(let i=0;i<p.length;i+=2){const [x,y]=GEO(p[i],p[i+1]);c.lineTo(x+dx,y+dy);}c.closePath();c.fill();};
    for(const p of [FRA,POR,MAR])pol(p,'#B9B08F');pol(ESP,'#1D2B3A',4,5);pol(ESP,css(tie));c.strokeStyle='#F8EFD9';c.lineWidth=1.5;c.stroke();
    for(const [a,b,r,q] of [[2.95,39.62,17,9],[4.1,39.95,8,4],[1.42,38.98,7,4]]){const [x,y]=GEO(a,b);c.fillStyle='#1D2B3A';c.beginPath();c.ellipse(x+3,y+4,r,q,-.3,0,7);c.fill();c.fillStyle=css(tie);c.beginPath();c.ellipse(x,y,r,q,-.3,0,7);c.fill();}
    const nq={inv:.62,pri:.4,ver:0,oto:.22}[e];for(let i=0;i<SIERRAS.length;i+=3){const [x,y]=GEO(SIERRAS[i],SIERRAS[i+1]),h=SIERRAS[i+2]*1.35,tri=(a,cl)=>{c.fillStyle=cl;c.beginPath();a.forEach(q=>c.lineTo(x+q[0]*h,y+q[1]*h));c.fill();};tri([[0,-1],[-.85,.2],[.1,.2]],'#C46A45');tri([[0,-1],[.1,.2],[.85,.2]],'#3B3248');const n=SIERRAS[i+2]>16?Math.max(nq,.2):SIERRAS[i+2]>8?nq:nq-.3;if(n>0){tri([[0,-1],[-.85*n,-1+1.2*n],[-.35*n,-1+.95*n],[.1*n,-1+1.3*n]],'#FBF4E2');tri([[0,-1],[.1*n,-1+1.3*n],[.4*n,-1+.95*n],[.85*n,-1+1.2*n]],'#B9CAD6');}}
    // Canarias, en su recuadro
    c.fillStyle=mar;c.strokeStyle='#F8EFD9';c.beginPath();c.rect(262,290,112,54);c.fill();c.stroke();for(const [x,y,r,q] of [[28,350,3,4],[37,343,5,5],[45,356,5,3],[60,352,9,6],[78,357,7,7],[97,344,6,11],[108,331,6,4]]){c.fillStyle=css(tie);c.beginPath();c.ellipse(x+246,y-32,r,q,.5,0,7);c.fill();}
    const mias=pins.filter(p=>p.mia);
    c.strokeStyle='#B8371F';c.lineWidth=2.5;c.setLineDash([2,6]);c.lineCap='round';c.beginPath();mias.forEach(p=>c.lineTo(...p.q));c.stroke();c.setLineDash([]);
    c.textAlign='center';c.textBaseline='middle';const de=p=>!abiertos.length||abiertos.includes(p.r.quarter);
    for(const p of [...pins.filter(p=>!de(p)),...pins.filter(de)]){const v=de(p),m=p.mia,R0=v?13:8.5,[x,y]=p.q;c.fillStyle='#1D2B3A';c.beginPath();c.arc(x+2,y+2,R0,0,7);c.fill();c.fillStyle=m?'#B8371F':v?'#F8EFD9':'#D8C9A2';c.strokeStyle=m?'#F8EFD9':'#1D2B3A';c.lineWidth=2;c.beginPath();c.arc(x,y,R0,0,7);c.fill();c.stroke();c.fillStyle=m?'#F8EFD9':'#1D2B3A';c.font=`600 ${v?16:11}px "Barlow Condensed", sans-serif`;c.fillText(p.r.month,x,y+1);}
    c.textAlign='left';c.globalCompositeOperation='overlay';grano(c);c.restore();
  }
  // Los números que caen encima unos de otros se apartan
  function pintaEspana(h){
    const l=h.querySelector('canvas'),c=l&&l.getContext&&l.getContext('2d');if(!c)return;
    const mias=G.selectedRaces.map(r=>r.id),abiertos=(h.dataset.q||'').split(',').filter(Boolean).map(Number),w=h.clientWidth||360,k=w/390,dpr=Math.min(2,window.devicePixelRatio||1);
    const pins=[...carrerasDelAnio()].sort((a,b)=>a.month-b.month).map(r=>({r,q:GEO(...recorridoDe(r).sitio),mia:mias.includes(r.id)}));
    for(let n=0;n<60;n++)for(let i=0;i<pins.length;i++)for(let j=0;j<i;j++){const a=pins[i].q,b=pins[j].q,x=a[0]-b[0]||.1,y=a[1]-b[1]||.1,d=Math.hypot(x,y);if(d<24){const f=(24-d)/d/4;a[0]+=x*f;a[1]+=y*f;b[0]-=x*f;b[1]-=y*f;}}
    const antes=TOPE;TOPE=54;MARCO=getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()||MARCO;
    l.width=Math.round(w*dpr);l.height=Math.round(304*k*dpr);l.style.height=304*k+'px';c.setTransform(dpr*k,0,0,dpr*k,0,-48*k*dpr);dibujaEspana(c,pins,abiertos);TOPE=antes;
    l.onclick=e=>{const b=l.getBoundingClientRect(),x=(e.clientX-b.left)/k,y=(e.clientY-b.top)/k+48,p=pins.map(p=>[Math.hypot(p.q[0]-x,p.q[1]-y),p.r]).sort((a,b)=>a[0]-b[0])[0];if(p&&p[0]<20)window.verRecorrido(p[1].id);};
  }

  // ══ §8 EN LA PANTALLA ══
  let cv=null,C=null,caja=null,modo='',clave='',raf=0,ult=0,T=0,hasta=0,reten=false,corriendo=null,arr=null,fuera0=null,ha='',hb='',reAviso=0,fuera=0;
  const espera=[];   // avisos que esperan a que acabe el tramo, para no contar el final antes de tiempo
  const I=p=>`<svg viewBox="0 0 18 18" aria-hidden="true"><path d="${p}"/></svg>`,IMAPA=I('M2 4l5-2 4 2 5-2v12l-5 2-4-2-5 2zM7 2v12M11 4v12'),IVISTA=I('M1 15 7 4l3.5 6L12.5 7 17 15z'),ITODO=I('M2 6V2h4M12 2h4v4M16 12v4h-4M6 16H2v-4');
  const desnivel=s=>`${s.km} km`+(s.gan>0?` · +${mil(s.gan)} m`:s.gan<0?` · −${mil(s.gan)} m`:'');
  const el=q=>caja?caja.querySelector(q):null;

  // Lo que ponen las pantallas: el hueco del lienzo, sus letreros, el nombre y el perfil. m: carrera, previa o ficha
  function html(m,race,rotulo){
    const previa=m!=='carrera',largo=String(rotulo).length;
    return `<div class="esc-caja" data-esc="${m}" data-id="${esc(race.id)}">
      <div class="esc" tabindex="-1"><div class="esc-hud">${previa?'':'<div class="esc-puesto"></div><div class="esc-reloj"></div>'}<div class="esc-botones"></div><div class="esc-aviso" role="status"></div></div></div>
      <div class="esc-rotulo${largo>27?' muy-largo':largo>19?' largo':''}">${esc(rotulo)}</div>
      <svg class="esc-perfil" viewBox="0 0 390 46" aria-hidden="true"></svg>
      ${previa?`<div class="esc-elige"><button type="button" onclick="ESCENA.tramo(-1)" aria-label="Tramo anterior">${I('M11.5 3 5.5 9l6 6')}</button><div class="esc-tramo" aria-live="polite"><b></b><span></span></div><button type="button" onclick="ESCENA.tramo(1)" aria-label="Tramo siguiente">${I('M6.5 3l6 6-6 6')}</button></div>`:''}
    </div>`;
  }
  function botones(){
    const l=lejosDeTi(),pre=modo!=='carrera',h=el('.esc-botones');fuera0=l;if(!h)return;
    h.innerHTML=`<button type="button" onclick="ESCENA.cambia()">${ver.mapa?IVISTA+'Vista':IMAPA+'Mapa'}</button><button type="button" onclick="ESCENA.entera()">${ITODO}${enc.todo?(pre?'Este tramo':'Donde vas'):'Toda la ruta'}</button>${l?`<button type="button" onclick="ESCENA.vuelve()">${pre?'Volver al tramo':'Volver a ti'}</button>`:''}`;
    const donde=ver.mapa?'Mapa':'Vista';cv.setAttribute('aria-label',`${donde} de ${R.name}${enc.todo?', la ruta entera':': '+TRAMOS[S.i].n}`);
    el('.esc').classList.toggle('mueve',!enc.todo);el('.esc').classList.toggle('en-mapa',!!ver.mapa&&!enc.todo);
  }
  const px=k=>8+k/TOTAL*374,py=k=>40-(alt(k)-EMIN)/(EMAX-EMIN)*31;
  function perfil(){const tr=(a,b)=>{let d='';for(let k=a;k<b;k+=TOTAL/90)d+=`L${px(k).toFixed(1)} ${py(k).toFixed(1)}`;return 'M'+(d+`L${px(b).toFixed(1)} ${py(b).toFixed(1)}`).slice(1);},d=tr(0,TOTAL),s=TRAMOS[S.i],pre=modo!=='carrera';
    return `<clipPath id="rec"><rect x="0" y="0" height="46" width="0"/></clipPath><path d="${d}L382 46L8 46Z" fill="var(--trk)"/>${pre?`<path d="${tr(s.k0,s.k1)}L${px(s.k1)} 46L${px(s.k0)} 46Z" fill="var(--acc)"/>`:`<path d="${d}L382 46L8 46Z" fill="var(--acc)" opacity=".45" clip-path="url(#rec)"/>`}<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>${TRAMOS.filter(s=>s.av).map(s=>`<circle cx="${px(s.k1)}" cy="${py(s.k1)}" r="3.2" fill="var(--card)" stroke="var(--ink)" stroke-width="1.5"/>`).join('')}${pre?'':'<rect class="ojo" y="1" width="26" height="44" fill="none" stroke="var(--ink)" stroke-width="2" visibility="hidden"/><circle class="yo" r="5.5" fill="var(--acc)" stroke="var(--card)" stroke-width="2"/>'}`;}
  function letreros(){
    if(modo==='carrera'){
      const t=S.t+S.seg*S.p,a=enSalida()?`<b>${S.riv.length+1}</b><small>en la salida</small>`:`<b>${puesto()}.º</b><small>de ${S.riv.length+1}</small>`,b=`<b>${fmt(t)}</b>km ${Math.floor(S.km)} de ${TOTAL} · ${horaTxt(laHora())}`;
      if(a!==ha)el('.esc-puesto').innerHTML=ha=a;if(b!==hb)el('.esc-reloj').innerHTML=hb=b;
      const p=el('.esc-perfil'),yo=p.querySelector('.yo'),ojo=p.querySelector('.ojo');if(!yo)return;
      yo.setAttribute('cx',px(S.km));yo.setAttribute('cy',py(S.km));p.querySelector('clipPath rect').setAttribute('width',px(S.km));
      ojo.setAttribute('x',px(dondeMira())-13);ojo.setAttribute('visibility',ver.dk&&!enc.todo?'visible':'hidden');
    }
  }
  function nombraTramo(){const s=TRAMOS[S.i],h=el('.esc-tramo');if(h){h.children[0].textContent=s.n;h.children[1].textContent=`tramo ${S.i+1} de ${TRAMOS.length} · ${desnivel(s)}${s.av?' · avituallamiento':''}`;}el('.esc-perfil').innerHTML=perfil();}
  function dice(t){const e=el('.esc-aviso');if(!e)return;e.textContent=t;e.classList.add('si');clearTimeout(reAviso);reAviso=setTimeout(()=>e.classList.remove('si'),1700);}

  // De G al dibujo
  function modelo(race){
    const nueva=clave!==(clave=[modo,race.id,G.year,G.currentRaceIdx].join('|')),vivo=modo==='carrera',antes=S;
    carga(race);elDia(race,modo!=='ficha');
    if(nueva){ver.mapa=ver.va=vivo?0:1;enc.todo=!vivo;enc.z=0;ver.pz=vivo?0:1;vuelve();cam.k=null;}
    if(vivo){
      const i=Math.min(G.seg,TRAMOS.length-1),fase={aid:'avitu',midRaceEvent:'suceso'}[G.screen]||'elige',sigue=!nueva&&antes.i===i&&antes.fase===fase;
      S={fase,i,p:0,km:TRAMOS[i].k0,t:G.time,seg:0,zanc:antes.zanc,espera:sigue?antes.espera:0,cual:G.midRaceEvent?.id==='storm'?'tormenta':'',ritmo:null,
        riv:(G.rivals||[]).map((r,n)=>({ap:r.name.split(' ').slice(1).join(' ')||r.name,i:n,g0:r.time-G.time,g1:r.time-G.time}))};
      if(S.cual==='tormenta')dia.t='tor';   // ya se ha cerrado el cielo, elijas lo que elijas
    }else{
      S={fase:'previa',i:nueva?Math.max(0,TRAMOS.findIndex(s=>s.tipo==='climb')):antes.i,p:0,km:0,t:0,seg:0,riv:[],zanc:0,espera:0,cual:'',ritmo:null};
      S.km=TRAMOS[S.i].k0+TRAMOS[S.i].km*.45;
    }
    if(nueva)ambiente(99);
  }
  // render() la llama al acabar de pintar: mete el lienzo en su hueco, si la pantalla lo tiene
  function monta(){
    const zona=document.getElementById('recorrido-overlay'),donde=zona&&zona.dataset&&zona.dataset.abierta?zona:$main();
    QUIETO=sinMovimiento();
    if(!donde||!donde.querySelector)return;
    $main().querySelectorAll('.esp').forEach(pintaEspana);
    const h=donde.querySelector('.esc-caja');if(!h){caja=null;return;}
    if(!cv){
      cv=document.createElement('canvas');if(!cv.getContext)return;
      cv.setAttribute('role','img');C=cv.getContext('2d');escucha();
      if(document.fonts&&document.fonts.load){document.fonts.load('italic 600 17px "Crimson Pro"');document.fonts.load('700 17px "Josefin Sans"');}
    }
    caja=h;modo=h.dataset.esc;ha=hb='';
    const race=modo==='ficha'?buscaCarrera(h.dataset.id):G.selectedRaces[G.currentRaceIdx];if(!race){caja=null;return;}
    el('.esc').prepend(cv);modelo(race);mide();botones();nombraTramo();letreros();
    el('.esc-perfil').addEventListener('pointerdown',mandoPerfil);el('.esc-perfil').addEventListener('pointermove',e=>{if(e.buttons)mandoPerfil(e);});
    despierta();
  }
  // El alto: lo que deja la pantalla, para que los cuatro ritmos se vean sin bajar
  function mide(){
    const w=el('.esc').clientWidth||360,k=w/390,reja=modo==='carrera'&&$main().querySelector('.pace-grid');
    if(reja){const n=Math.ceil(reja.getBoundingClientRect().bottom-el('.esc').getBoundingClientRect().bottom)+72;if(!fuera||Math.abs(n-fuera)>30)fuera=n;}   // de un tramo a otro, el mismo alto
    const alto=lim((window.innerHeight-(modo==='carrera'?fuera||420:modo==='previa'?400:360))/k-10,224,374),dpr=Math.min(2,window.devicePixelRatio||1);
    TOPE=Math.round(384-alto);const css=Math.round((alto+10)*k);
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(css*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(css*dpr);}
    cv.style.height=css+'px';C.setTransform(dpr*k,0,0,dpr*k,0,-(TOPE-10)*k*dpr);
    caja.classList.toggle('baja',alto<300);
    MARCO=getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()||MARCO;
  }
  // Un rato sin tocar nada y se queda quieta: no gasta batería
  function despierta(){hasta=performance.now()+45000;if(!raf)raf=requestAnimationFrame(cuadro);}
  function cuadro(ms){
    raf=0;if(!caja||!cv.isConnected){if(corriendo)acaba();return;}
    // Mientras eliges, a la mitad de cuadros
    if(!corriendo&&ms-ult<30){raf=requestAnimationFrame(cuadro);return;}
    const dt=Math.min(.06,(ms-ult)/1000||0);ult=ms;T+=dt;
    if(corriendo)avanza(dt);
    else if(S.fase==='elige'&&!QUIETO){S.espera+=dt;S.km=TRAMOS[S.i].k0+Math.min(.22,TRAMOS[S.i].km*.1)*(1-Math.exp(-S.espera/9));S.zanc+=dt*2.6;}
    if(!caja)return;   // acaba de llegar, y la pantalla ya es otra
    dibuja(dt);
    const falta=(ver.mapa||ver.va>0)&&!MAPA,quieta=Math.abs(ver.pz-(enc.todo?1:0))<.02&&ver.va===ver.mapa;
    if(corriendo||falta||(QUIETO?!quieta:ms<hasta))raf=requestAnimationFrame(cuadro);
  }
  function dibuja(dt){
    const vk=dondeMira(),e=alt(vk)+rug(vk),de=enc.todo?1:0;
    ver.pz=QUIETO?de:lerp(ver.pz,enc.todo?1.01:-.01,1-Math.exp(-dt*3.6));
    if(lejosDeTi()!==fuera0)botones();
    cam.e=cam.k===null||QUIETO?e:lerp(cam.e,e,1-Math.exp(-dt*7));ambiente(dt);
    ver.va=QUIETO?ver.mapa:lim(ver.va+Math.sign(ver.mapa-ver.va)*Math.min(Math.abs(ver.mapa-ver.va),dt*2.4));
    if(ver.va<1){C.save();escenaB(C,T);C.restore();}
    if(ver.va>0){C.save();if(ver.va<1){C.beginPath();C.arc(330,TOPE+(modo==='carrera'?92:28),suave(ver.va)*520,0,7);C.clip();}escenaC(C,T);C.restore();}
    cam.k=S.km;letreros();
  }

  // ── Correr un tramo ──
  // doPace() decide y guarda en el momento; aquí se enseña cómo ha sido, y después se pinta lo que toque.
  function foto(){return {i:G.seg,t:G.time,riv:G.rivals||[],g:(G.rivals||[]).map(r=>r.time-G.time)};}
  function corre(a,p){
    const fin=G._raceResult&&G.screen==='raceResult'&&G._raceResult.kind==='abandono'?.6:1,s=TRAMOS[a.i];
    Object.assign(S,{fase:'corre',i:a.i,p:0,t:a.t,seg:(G.time-a.t)/fin,ritmo:p,fin});
    S.riv.forEach((v,n)=>{const r=a.riv[n];v.g0=a.g[n];v.g1=v.g0+(r.time-G.time-v.g0)/fin;});
    vuelve();botones();
    corriendo={dura:lim(1.2+s.km*.2,1.4,3.4),del:S.riv.map(v=>v.g0<0),km0:S.km};
    const m=$main();m.querySelectorAll('button').forEach(b=>{if(!caja.contains(b))b.disabled=true;});
    const b=m.querySelector(`[data-p="${p}"]`);if(b)b.classList.add('va');
    el('.esc').focus({preventScroll:true});despierta();
  }
  const ZANCADA={conservar:8.5,steady:10.5,push:12.5,allout:14.5};
  function avanza(dt){
    const s=TRAMOS[S.i];S.zanc+=dt*(ZANCADA[S.ritmo]||10);
    if(S.fase==='meta'){corriendo.meta-=dt;if(corriendo.meta<=0)acaba();return;}
    S.p=Math.min(S.fin,S.p+dt/corriendo.dura);S.km=Math.max(corriendo.km0,s.k0+s.km*S.p);
    S.riv.forEach((v,n)=>{const d=gapDe(v)<0;if(d!==corriendo.del[n]&&Math.abs(v.g0)>.5){corriendo.del[n]=d;dice(d?`Te pasa ${v.ap}`:`Adelantas a ${v.ap}`);}});
    if(S.p<S.fin)return;
    if(S.i===TRAMOS.length-1&&S.fin===1){S.fase='meta';corriendo.meta=.9;}else acaba();
  }
  function suelta(){corriendo=null;while(espera.length)espera.shift()();}
  function acaba(){suelta();render();}

  // ── Lo que se toca ──
  function escucha(){
    cv.addEventListener('pointerdown',e=>{despierta();if(corriendo){acaba();return;}arr=[e.clientX,e.clientY];try{cv.setPointerCapture(e.pointerId);}catch{arr=null;}});
    cv.addEventListener('pointermove',e=>{
      if(!arr||enc.todo)return;const k=cv.clientWidth/390,x=(e.clientX-arr[0])/k,y=(e.clientY-arr[1])/k;arr=[e.clientX,e.clientY];despierta();
      if(ver.mapa){enc.dx=lim(enc.dx-x/enc.z,-900,900);enc.dy=lim(enc.dy-y/enc.z,-800,800);}else ver.dk=lim(S.km+ver.dk-x/150*2.2,0,TOTAL)-S.km;
    });
    for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>{arr=null;});
    window.addEventListener('resize',()=>{if(caja&&cv.isConnected){mide();despierta();}$main().querySelectorAll('.esp').forEach(pintaEspana);});
    document.addEventListener('keydown',e=>{if(corriendo&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();acaba();}},true);
    // Al pasar por un ritmo, las barras enseñan lo que te costaría
    const previo=e=>{const b=e.target.closest&&e.target.closest('.pace'),c=b&&!b.disabled&&b.dataset.gasto?b.dataset.gasto.split(','):null;$main().querySelectorAll('.cuerpo3 u').forEach((u,i)=>{const v=+u.dataset.v,n=c?Math.min(v,+c[i]):0;u.style.left=v-n+'%';u.style.width=n+'%';});};
    document.addEventListener('pointerover',previo);document.addEventListener('focusin',previo);
  }
  // En la previa, tocar el perfil elige tramo; en carrera, lleva la cámara a ese km
  function mandoPerfil(e){
    if(corriendo)return;const r=el('.esc-perfil').getBoundingClientRect(),k=lim(((e.clientX-r.left)/r.width*390-8)/374)*TOTAL;despierta();
    if(modo!=='carrera'){const i=TRAMOS.findIndex(s=>k<=s.k1);if(i>=0&&(i!==S.i||enc.todo))ponTramo(i);return;}
    enc.dx=enc.dy=0;if(enc.todo){enc.todo=false;botones();}ver.dk=Math.abs(k-S.km)<TOTAL*.012?0:k-S.km;
  }
  function ponTramo(i){const s=TRAMOS[S.i=(i+TRAMOS.length)%TRAMOS.length];S.km=s.k0+s.km*.45;vuelve();enc.todo=false;botones();nombraTramo();despierta();}

  const api={html,monta,
    espana:(abiertos)=>`<div class="esp" data-q="${abiertos.join(',')}"><canvas role="img" aria-label="Mapa de España con las carreras del año. El recorrido de cada una se abre desde su fila."></canvas></div>`,
    cambia(){ver.mapa=ver.mapa?0:1;enc.dx=enc.dy=0;botones();el('.esc-botones').firstChild.focus({preventScroll:true});despierta();},
    entera(){enc.todo=!enc.todo;vuelve();botones();el('.esc-botones').children[1].focus({preventScroll:true});despierta();},
    vuelve(){vuelve();botones();el('.esc-botones').firstChild.focus({preventScroll:true});despierta();},
    tramo:d=>ponTramo(S.i+d),
    // render() pregunta antes de pintar: mientras doPace() decide, no; si la carrera se estaba enseñando y pintas otra cosa, se corta
    retiene(){if(reten)return true;if(corriendo)suelta();return false;},
    aplaza(f){if(!reten&&!corriendo)return false;espera.push(f);return true;},
    // El lienzo pasa de una pantalla a la siguiente: sin fundido, que parpadearía
    sigue:()=>!!(caja&&modo==='carrera'&&$main().querySelector('.esc-caja[data-esc="carrera"]')),
    tramoCorrido(p){
      if(corriendo){acaba();return;}
      if(!caja||modo!=='carrera'||!cv||!cv.isConnected||sinMovimiento()){window.doPace(p);return;}
      const a=foto();reten=true;try{window.doPace(p);}finally{reten=false;}
      corre(a,p);
    },
    corriendo:()=>!!corriendo,
  };
  return api;
})();

// Una carrera por su id, también las de otra especialidad
function buscaCarrera(id){return [...carrerasDelAnio(),EXCLUSIVE_CLUB_RACE,...G.selectedRaces,...Object.values(SPEC_RACES).flat()].find(r=>r.id===id);}
// Lo que pulsa cada ritmo
window.correTramo=p=>ESCENA.tramoCorrido(p);

// ── El recorrido de una carrera, desde el calendario ──
function botonRecorrido(r){return `<button type="button" class="ver-recorrido" onclick="verRecorrido('${r.id}')" aria-label="Ver el recorrido de ${esc(r.name)}">Ver recorrido</button>`;}
window.verRecorrido=id=>{
  const r=buscaCarrera(id),z=document.getElementById('recorrido-overlay');if(!r||!z)return;
  document.getElementById('recorrido-dentro').innerHTML=`${ESCENA.html('ficha',r,r.name)}
    <dl class="datos4"><div><dt>Recorrido</dt><dd>${r.km} km</dd></div><div><dt>Subida</dt><dd>${raceDesnivel(r)}</dd></div><div><dt>Salida</dt><dd>${horaTxt(recorridoDe(r).hora)}</dd></div><div><dt>Mes</dt><dd>${r.monthName}</dd></div></dl>
    <p class="pz-efectos" style="margin:0 0 12px">${dondeEs(r)}${r.type}. El tiempo no se sabe hasta la víspera.</p>`;
  z.dataset.abierta='1';z.style.display='flex';
  abreVentana('recorrido-overlay','recorrido-x');ESCENA.monta();
};
window.cierraRecorrido=()=>{
  const z=document.getElementById('recorrido-overlay');if(!z.dataset.abierta)return;
  delete z.dataset.abierta;z.style.display='none';document.getElementById('recorrido-dentro').innerHTML='';
  cierraVentana('recorrido-overlay');ESCENA.monta();
};
