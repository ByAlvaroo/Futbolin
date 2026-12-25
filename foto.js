// Guarda cada torneo o rey de la pista con todos sus partidos y hace la foto de los resultados.
{
const F=self.__fut,{V,A,esc,team,nm}=F,$=s=>document.querySelector(s);

/* ---------- historial (va dentro de S.cups, que ya se comparte) ---------- */
// partidos jugados: [ronda, pareja a, pareja b, goles a, goles b]
const jug=g=>g.mode==='rey'?F.deRey(g).map(m=>m.slice(0,5)):g.rounds.flatMap((R,r)=>R.filter(m=>m.w!=null&&!m.bye).map(m=>[r,m.a,m.b,m.sa,m.sb]));
const mete=(g,at)=>({at,f:g.fmt||'',p:g.pairs,m:jug(g),c:g.champ,...(g.out?.length?{o:g.out}:{})});
function sella(){const S=F.S,g=S.game,c=S.cups[0];
  if(g?.done&&c&&!c.m&&c.t.join()===g.pairs[g.champ].join())Object.assign(c,mete(g,S.last));
  while(JSON.stringify(S.cups).length>140000)S.cups.pop()} // tope de lo que cabe en la nube: unos 300 torneos
F.deja=g=>{if(!g||g.done||!jug(g).length)return;const d=new Date(),c={d:d.getDate()+'/'+(d.getMonth()+1),mode:g.mode,t:[],...mete(g,+d)};
  if(g.mode==='rey'){c.c=tabla(c)[0].i;c.t=c.p[c.c]}F.S.cups.unshift(c)}; // en el rey de la pista cuenta quien va primero
for(const k of['start','mix','finish']){const f=A[k];A[k]=d=>{const g=F.S.game;f(d);if(F.S.game!==g)F.deja(g)}}
const d0=F.draw;F.draw=t=>{sella();d0(t)};

const tipo=c=>c.mode==='rey'?'Rey de la pista':c.f==='liga'?'Liga':'Torneo',cuantos=n=>n===1?'1 partido':n+' partidos';
const p0=V.puntos;V.puntos=()=>{const r=p0(),L=F.S.cups;
  if(L.length)($('#points h2')||$('#points').lastElementChild).insertAdjacentHTML($('#points h2')?'beforebegin':'afterend',`<h2>Historial</h2><div>${L.map((c,i)=>`<button class="m" data-a="foto" data-k="${i}"><b>${c.t.length?esc(team(c.t)):'Sin terminar'}</b><span class="mut">${tipo(c)}, ${esc(c.d)}${c.m?', '+cuantos(c.m.length):''}. Ver la foto</span></button>`).join('')}</div>`);return r};
const j0=V.juego;V.juego=()=>{const c=j0(),g=F.S.game;if(!g)return c;
  if(g.done)$('#game .champ').insertAdjacentHTML('afterend','<button class="btn" data-a="foto">Descargar foto de los resultados</button>');
  else if(jug(g).length)$('#game .vs').closest('#game>*').insertAdjacentHTML('afterend','<div class="row"><button class="btn line" data-a="foto">Foto de cómo va</button></div>');return c};

/* ---------- cuentas ---------- */
function tabla(c){const t=c.p.map((p,i)=>({i,j:0,g:0,d:0,f:0,r:0}));let k=null,n=0;
  for(const[,a,b,x,y]of c.m){const w=x>y?a:b;n=w===k?n+1:1;k=w;t[w].g++;t[w].r=Math.max(t[w].r,n);t[a].j++;t[b].j++;t[a].d+=x-y;t[b].d+=y-x;t[a].f+=x;t[b].f+=y}
  const o=x=>!!c.o?.includes(x.i);return t.filter(x=>x.j||!o(x)).sort((a,b)=>(b.i===c.c)-(a.i===c.c)||o(a)-o(b)||b.g-a.g||(c.mode==='rey'?b.r-a.r:b.d-a.d||b.f-a.f))}
function rondas(c){if(c.mode==='rey')return[['Partidos',c.m]];const R=Math.ceil(Math.log2(c.p.length)),o=new Map;for(const m of c.m)o.set(m[0],[...(o.get(m[0])||[]),m]);
  const L=[...o].sort((a,b)=>a[0]-b[0]).map(([r,m])=>[c.f==='liga'?'Jornada '+(r+1):['Final','Semifinales','Cuartos de final','Octavos de final'][R-1-r]||'Ronda '+(r+1),m]);return c.f==='liga'?L:L.reverse()}

/* ---------- dibujar la foto ---------- */
const PO='"Passion One",Impact,sans-serif',RU='Rubik,system-ui,sans-serif',W=1080,X=40;
const imagen=svg=>new Promise((ok,mal)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=mal;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
async function pinta(c){
  await Promise.all(['700 90px "Passion One"','500 34px Rubik','700 34px Rubik'].map(f=>document.fonts.load(f,'Añé 1').catch(()=>{})));
  const defs=$('body>svg defs').innerHTML,h=$('.hero'),copa=(document.createElement('div'));copa.innerHTML=F.CUP;
  const campo=await imagen(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 16 400 184" width="1080" height="497"><defs>${defs}</defs>${h.innerHTML.replaceAll('#1c55c4','#fff')}</svg>`);
  const cup=await imagen(copa.innerHTML.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="184" height="184"'));
  const T=tabla(c),R=rondas(c),ko=c.mode!=='rey'&&c.f!=='liga',fin=c.c!=null,n=T.length,H0=430,CH=232;
  const alto=H0+CH-60+92+(ko?0:40+86+n*66+20)+R.reduce((s,r)=>s+98+r[1].length*66+24,0)+96;
  const cv=document.createElement('canvas');cv.width=W;cv.height=alto;const x=cv.getContext('2d');
  const txt=(t,px,y,font,s,col,al='left',max=1e4)=>{let z=s;do x.font=font.replace('$',z);while(x.measureText(t).width>max&&(z-=1)>s*.6);while(x.measureText(t).width>max&&t.length>2)t=t.replace(/.…?$/u,'…');x.fillStyle=col;x.textAlign=al;x.fillText(t,px,y)};
  const caja=(px,y,w,h,r,col)=>{x.fillStyle=col;x.beginPath();x.roundRect?x.roundRect(px,y,w,h,r):x.rect(px,y,w,h);x.fill()};
  const B='700 $px '+RU,M='500 $px '+RU,D='700 $px '+PO,par=i=>c.p[i].map(nm).join(' y ');
  x.fillStyle='#1a6f4a';x.fillRect(0,0,W,alto);x.drawImage(campo,0,0,W,497);x.fillStyle='#1a6f4a';x.fillRect(0,H0,W,80);
  let y=H0-60;
  caja(X,y,W-2*X,CH,34,'#ffce2e');x.drawImage(cup,X+26,y+24,184,184);
  txt(fin?(c.mode==='rey'?'Reyes de la pista':'Campeones del torneo'):ko?'Torneo sin terminar':'De momento van primeros',X+236,y+82,M,40,'#4a3a00','left',W-2*X-270);
  txt(fin?par(c.c):ko?'Aún no hay campeones':par(T[0].i),X+236,y+176,D,104,'#221a00','left',W-2*X-270);
  y+=CH;const f=new Date(c.at||Date.now()).toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'});
  txt(`${tipo(c)} de ${n} parejas, ${cuantos(c.m.length)}. ${f}`,W/2,y+62,M,32,'#d3ecdd','center',W-2*X);y+=92;
  const raya=y=>{x.fillStyle='#dbe5de';x.fillRect(X+30,y,W-2*X-60,2)};
  if(!ko){const rey=c.mode==='rey',cols=rey?[['Ganados',t=>t.g,790],['Racha',t=>t.r,1000]]:[['Jug.',t=>t.j,730],['Gan.',t=>t.g,860],['Dif.',t=>(t.d>0?'+':'')+t.d,1000]];
    caja(X,y,W-2*X,86+n*66+20,30,'#fff');txt('Clasificación',X+30,y+62,D,50,'#13211a');for(const[t,,px]of cols)txt(t,px,y+60,M,28,'#4f6358','right');y+=86;
    T.forEach((t,k)=>{raya(y);const b=k?M:B;txt(k+1+'',X+54,y+46,D,38,k?'#4f6358':'#a87400','center');txt(par(t.i),X+94,y+46,b,35,'#13211a','left',rey?530:480);for(const[,v,px]of cols)txt(v(t)+'',px,y+46,b,35,'#13211a','right');y+=66});y+=60}
  for(const[t,L]of R){const h=98+L.length*66;caja(X,y,W-2*X,h,30,'#fff');txt(t,X+30,y+62,D,50,'#13211a');y+=86;
    for(const[,a,b,sa,sb]of L){raya(y);const g=sa>sb;txt(par(a),452,y+46,g?B:M,34,g?'#13211a':'#5d7065','right',382);txt(par(b),628,y+46,g?M:B,34,g?'#5d7065':'#13211a','left',382);
      caja(472,y+9,66,50,[12,0,0,12],'#cf2a22');caja(542,y+9,66,50,[0,12,12,0],'#e6ede8');txt(sa+'',505,y+48,D,42,'#fff','center');txt(sb+'',575,y+48,D,42,'#13211a','center');y+=66}y+=36}
  txt('HECHO POR @BYALVARO__',W/2,y+42,M,26,'#d3ecdd','center');
  return new Promise(ok=>cv.toBlob(ok,'image/png'))}

/* ---------- verla, descargarla y mandarla ---------- */
const E=document.createElement('div');E.id='foto';E.hidden=true;document.body.append(E);
const css=document.createElement('style');css.textContent='#foto{position:fixed;inset:0;z-index:40;background:#07140df5;display:grid;grid-template-rows:minmax(0,1fr) auto}#foto>div{overflow:auto;padding:16px 16px 0;text-align:center}#foto img{width:100%;max-width:520px;height:auto;border-radius:12px}#foto footer{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));max-width:552px;width:100%;margin:auto}#foto .go,#foto p{grid-column:1/-1}#foto p{color:#d3ecdd;font-size:14px;text-align:center}';document.head.append(css);
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let file=null,url='';
A.foto=d=>{const S=F.S,g=S.game,c=d.k!==undefined?S.cups[+d.k]:g&&{mode:g.mode,...mete(g,g.done?S.last:Date.now())};if(!c)return true;
  const e=c.m?c:{...c,f:'',p:[c.t],m:[],c:0};F.toast('Haciendo la foto…');
  pinta(e).then(b=>{const h=new Date(e.at||Date.now()),z=n=>String(n).padStart(2,'0');file=new File([b],`futbolin-${h.getFullYear()}-${z(h.getMonth()+1)}-${z(h.getDate())}-${z(h.getHours())}${z(h.getMinutes())}.png`,{type:'image/png'});
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);let m=false;try{m=!!navigator.canShare?.({files:[file]})}catch(x){}
    const comp=ios&&m;$('#toast').hidden=true;
    E.innerHTML=`<div><img alt="Resultados: ${esc(e.c!=null?team(e.p[e.c]):'sin terminar')}" src="${url}"></div><footer>${comp?'<p>Toca «Guardar imagen» para que vaya a Fotos.</p>':''}<button class="btn go" data-a="${comp?'mandar':'bajar'}">Descargar foto</button>${m&&!comp?'<button class="btn" data-a="mandar">Compartir</button>':''}<button class="btn" data-a="cerrar"${m&&!comp?'':' style="grid-column:1/-1"'}>Cerrar</button>${d.k===undefined?'':`<button class="btn line" style="grid-column:1/-1" data-a="olvida" data-at="${esc(clave(c))}">Borrar del historial</button>`}</footer>`;E.hidden=false}).catch(x=>{console.warn('foto',x);F.toast('No se ha podido hacer la foto')});return true};
A.bajar=()=>{const a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();F.toast('Foto descargada');return true};
A.mandar=()=>{navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')A.bajar()});return true};
const clave=c=>String(c.at||c.d+c.t);
A.olvida=d=>{const b=E.querySelector('[data-a=olvida]');if(!b.dataset.ya){b.dataset.ya=1;b.textContent='¿Seguro? Toca otra vez para borrarlo';return true}
  F.S.cups=F.S.cups.filter(c=>clave(c)!==d.at);E.hidden=true;F.toast('Borrado del historial')};
A.cerrar=()=>{E.hidden=true;return true};
F.draw();
}
