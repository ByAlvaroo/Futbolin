// Cambios a mitad de partida: mover gente entre parejas, meter o quitar parejas y corregir o borrar resultados.
{
const F=self.__fut,{V,A,esc,nm,team,P,toast,clone,fuera,nextM,rname}=F,$=s=>document.querySelector(s);
let abierto=false,sel=null,seg='',tm;
const vivas=g=>g.pairs.map((p,i)=>i).filter(i=>!fuera(g,i)),jugado=m=>m.w!=null&&!m.bye;
const pide=(k,f)=>{clearTimeout(tm);if(seg===k){seg='';f()}else{seg=k;tm=setTimeout(()=>{seg='';F.draw()},3000)}}; // lo que borra pide confirmar

/* ---------- por debajo ---------- */
// cada partido lleva la misma marca en el juego y en los partidos de hoy; a los antiguos se la pone
function marca(g){const S=F.S,j=p=>g.pairs[p].join();if(g.mode==='rey')g.log=F.deRey(g);
  const L=g.mode==='rey'?g.log.map(m=>({a:m[1],b:m[2],sa:m[3],sb:m[4],id:m[5],pon:i=>m[5]=i})):g.rounds.flat().filter(jugado).map(m=>({...m,pon:i=>m.id=i}));
  for(const m of L)if(!m.id){const x=S.matches.find(x=>!x.id&&x.sa===m.sa&&x.sb===m.sb&&x.a.join()===j(m.a)&&x.b.join()===j(m.b)),i=Math.random().toString(36).slice(2,7);m.pon(i);if(x)x.id=i}}
// hace un cambio: guarda cómo estaba para deshacer, y si el juego había acabado vuelve a mirar quién gana
function cambia(f){const S=F.S,g=S.game,fin=g.done;marca(g);
  S.undo.push(clone({game:g,c:S.cups.length,n:S.matches.length,ms:S.matches,...(fin?{c0:S.cups[0]}:{})}));S.undo=S.undo.slice(-6);
  if(fin){if(S.cups[0]?.t.join()===g.pairs[g.champ].join())S.cups.shift();g.done=false;g.champ=null}
  const M=S.match,vivo=M&&g.rounds?.[M.r]?.[M.i];f(g,S);
  if(g.mode==='rey'){if(fin||vivas(g).length<2)F.gana(g)}
  else{if(g.fmt==='liga')g.rounds=g.rounds.map(R=>R.filter(m=>m.w!=null||!fuera(g,m.a)&&!fuera(g,m.b)));else F.retira(g);if(!nextM(g))F.gana(g)}
  if(S.match&&(g.done||fuera(g,S.match.a)||fuera(g,S.match.b)))S.match=null;
  if(S.match&&vivo){const i=g.rounds[M.r].indexOf(vivo);if(i<0||vivo.w!=null)S.match=null;else M.i=i}}
// pone al ganador en la ronda siguiente; si ahí había otro, lo que dependía de él queda por jugar
function sube(g,S,r,i,w){const n=g.rounds[r+1]?.[i>>1],k=i%2?'b':'a';if(!n||n[k]===w)return;n[k]=w;
  if(n.w!=null){if(n.id)S.matches=S.matches.filter(x=>x.id!==n.id);n.sa=n.sb=n.w=null;n.bye=false;delete n.id;sube(g,S,r+1,i>>1,null)}}
function cuenta(g){g.wins.fill(0);g.best.fill(0);let k=null,n=0;for(const[,a,b,x,y]of g.log){const w=x>y?a:b;n=w===k?n+1:1;k=w;g.wins[w]++;g.best[w]=Math.max(g.best[w],n)}
  const si=k!=null&&g.court.includes(k);g.king=si?k:null;g.streak=si?n:0}
F.arregla=()=>{const M=F.S.match;F.S.match=null;cambia((g,S)=>{const w=M.sa>M.sb?M.a:M.b;let id,m;
  if(g.mode==='rey'){m=g.log[M.i];id=m[5];const v=m[3]>m[4]?m[1]:m[2],gira=m[1]!==M.a;m[3]=gira?M.sb:M.sa;m[4]=gira?M.sa:M.sb;
    if(w!==v&&M.i===g.log.length-1&&!fuera(g,w)&&!fuera(g,v)){const c=x=>x===v?w:x===w?v:x;g.court=g.court.map(c);g.queue=g.queue.map(c)}cuenta(g)}
  else{m=g.rounds[M.r][M.i];id=m.id;const gira=m.a!==M.a;m.sa=gira?M.sb:M.sa;m.sb=gira?M.sa:M.sb;m.w=w;if(g.fmt==='ko')sube(g,S,M.r,M.i,w)}
  S.matches=S.matches.map(x=>x.id===id?{...x,sa:g.mode==='rey'?m[3]:m.sa,sb:g.mode==='rey'?m[4]:m.sb}:x)});toast('Resultado corregido')};

/* ---------- pantalla ---------- */
const j0=V.juego;V.juego=()=>{const c=j0(),S=F.S,g=S.game,G=$('#game');if(!g){abierto=false;return c}
  if(!abierto){const f=G.querySelector('.row [data-a=foto]')?.parentNode,b='<button class="btn line" data-a="editar">Cambiar parejas o resultados</button>';
    if(f)f.insertAdjacentHTML('afterbegin',b);else(G.querySelector('.champ~[data-a=foto]')||G.querySelector('.vs').closest('#game>*')).insertAdjacentHTML('afterend',`<div class="row">${b}</div>`);return c}
  const L=vivas(g),dentro=new Set(L.flatMap(i=>g.pairs[i])),otros=S.players.filter(p=>!p.gone&&!dentro.has(p.id)).sort((a,b)=>a.name.localeCompare(b.name));
  const paso=(a,t,v)=>`<div class="opt"><span>${t}</span><div class="step"><button data-a="${a}" data-k="-1" aria-label="Menos">−</button><b>${v}</b><button data-a="${a}" data-k="1" aria-label="Más">+</button></div></div>`;
  const res=(a,b,x,y,d,k)=>`<div class="m"><div class="${x>y?'w':'l'}"><span>${esc(team(g.pairs[a]))}</span><b>${x}</b></div><div class="${y>x?'w':'l'}"><span>${esc(team(g.pairs[b]))}</span><b>${y}</b></div><div style="justify-content:flex-start;margin-top:6px"><button class="btn" data-a="corrige" ${d}>Corregir</button><button class="btn" data-a="quitares" ${d}>${seg===k?'¿Seguro?':'Borrar'}</button></div></div>`;
  const hechos=g.mode==='rey'?F.deRey(g).map((m,i)=>res(m[1],m[2],m[3],m[4],`data-i="${i}"`,'r'+i)).reverse().join(''):g.rounds.map((R,r)=>{const h=R.map((m,i)=>jugado(m)?res(m.a,m.b,m.sa,m.sb,`data-r="${r}" data-i="${i}"`,'r'+r+'-'+i):'').join('');return h&&`<p class="sub" style="margin-top:10px">${rname(g,r)}</p>${h}`}).join('');
  G.innerHTML=`<div class="row" style="justify-content:space-between"><h1>Cambios</h1><button class="btn" data-a="editar">Listo</button></div>
  <p class="sub">${sel?`Ahora toca con quién cambias a ${esc(nm(sel))}.`:'Toca dos nombres para cambiarlos. Si tocas a dos de fuera, entran como pareja nueva.'}</p>
  <div class="card">${L.map((i,n)=>`<div class="pr"><b>${n+1}</b>${g.pairs[i].map(id=>`<button data-a="mueve" data-id="${id}" aria-pressed="${sel===id}">${esc(nm(id))}</button>`).join('')}<button data-a="echa" data-i="${i}" aria-label="Quitar a ${esc(team(g.pairs[i]))}" style="font-size:14px;font-weight:500;padding:6px 8px;min-width:62px">${seg==='p'+i?'¿Seguro?':'Quitar'}</button></div>`).join('')}</div>
  <div style="display:grid;gap:10px"><h2>Fuera</h2>${otros.length?`<div class="chips">${otros.map(p=>`<button class="chip" data-a="mueve" data-id="${p.id}" aria-pressed="${sel===p.id}">${esc(p.name)}</button>`).join('')}</div>`:'<p class="sub">Todos los nombres guardados están jugando.</p>'}<div class="row"><button class="btn line" data-a="go" data-v="jugadores">Apuntar a alguien nuevo</button></div></div>
  ${g.mode==='rey'&&g.queue.length>1?`<div class="card"><h3 style="margin-bottom:6px">Orden de la cola</h3>${g.queue.map((i,n)=>`<div class="opt"><span>${n+1}. ${esc(team(g.pairs[i]))}</span>${n?`<button class="btn" data-a="antes" data-i="${i}">Adelantar</button>`:''}</div>`).join('')}</div>`:''}
  <div class="card">${paso('egoles','Goles para ganar',g.goals)}${g.mode==='rey'?paso('elimite','Se acaba a las',g.limit?g.limit+' ganadas':'Sin límite'):''}</div>
  <div><h2>Resultados</h2>${hechos||'<p class="sub" style="margin-top:8px">Aún no hay ninguno.</p>'}</div>
  ${S.undo.length?'<div class="row"><button class="btn line" data-a="undo">Deshacer lo último</button></div>':''}`;
  return'<button class="btn go" data-a="editar">Listo</button>'};

/* ---------- acciones ---------- */
function mete(g,S,x,y){const i=g.pairs.length;
  if(g.mode==='rey'){g.pairs.push([x,y]);g.wins.push(0);g.best.push(0);g.queue.push(i)}
  else if(g.fmt==='liga'){g.rounds.push(vivas(g).map(k=>({a:k,b:i,sa:null,sb:null,w:null})));g.pairs.push([x,y])}
  else{const n=hueco(g,S),m=g.rounds[0][n];g.pairs.push([x,y]);Object.assign(m,{b:i,w:null,bye:false});sube(g,S,0,n,null)}}
// en eliminatoria solo cabe donde alguien pasaba directa y todavía no ha jugado
const hueco=(g,S)=>g.rounds[0].findIndex((m,i)=>m.bye&&m.b<0&&g.rounds[1]?.[i>>1].w==null&&!(S.match&&S.match.r===1&&S.match.i===i>>1));
Object.assign(A,{
editar(){abierto=!abierto;sel=null;seg='';F.draw(1);return true},
mueve(d){const S=F.S,g=S.game;if(!sel||sel===d.id){sel=sel?null:d.id;return}
  const x=sel,y=d.id,en=id=>vivas(g).find(i=>g.pairs[i].includes(id)),i=en(x),j=en(y);sel=null;
  if(i!==undefined&&i===j){toast('Ya son pareja');return}
  if(i===undefined&&j===undefined){if(g.done){toast('Ya ha acabado. Empieza otro desde Parejas');return}if(g.fmt==='ko'&&hueco(g,S)<0){toast('En esta eliminatoria ya no caben más parejas');return}
    cambia((g,S)=>mete(g,S,x,y));P(x).on=P(y).on=true;toast(`Entran ${nm(x)} y ${nm(y)}`);return}
  cambia(g=>{g.pairs=g.pairs.map((p,k)=>fuera(g,k)?p:p.map(id=>id===x?y:id===y?x:id))});
  if(i===undefined||j===undefined){const[ent,sal]=i===undefined?[x,y]:[y,x];P(ent).on=true;P(sal).on=false;toast(`Entra ${nm(ent)} por ${nm(sal)}`)}else toast('Cambiados')},
echa(d){const S=F.S,i=+d.i;if(S.game.done){toast('Ya ha acabado: aquí solo se corrigen resultados y nombres');return}
  if(vivas(S.game).length<3&&!F.deRey(S.game).length&&!S.game.rounds?.flat().some(jugado)){toast('Tienen que quedar dos parejas');return}
  pide('p'+i,()=>{cambia(g=>{g.out=[...(g.out||[]),i];if(g.mode==='rey'){g.queue=g.queue.filter(x=>x!==i);if(g.court.includes(i)&&g.queue.length)g.court=g.court.map(x=>x===i?g.queue.shift():x);if(g.king===i){g.king=null;g.streak=0}}});
    for(const id of S.game.pairs[i])P(id).on=false;toast('Pareja quitada')})},
antes(d){cambia(g=>{g.queue=[+d.i,...g.queue.filter(x=>x!==+d.i)]})},
egoles(d){const g=F.S.game;g.goals=Math.max(1,Math.min(21,g.goals+ +d.k))},elimite(d){const g=F.S.game;g.limit=Math.max(0,Math.min(30,g.limit+ +d.k))},
corrige(d){const S=F.S,g=S.game;if(S.match){toast('Acaba antes el partido que se está jugando');return}
  if(g.mode==='rey'){const m=F.deRey(g)[+d.i];S.match={ed:1,i:+d.i,a:m[1],b:m[2],sa:m[3],sb:m[4]}}else{const m=g.rounds[d.r][d.i];S.match={ed:1,r:+d.r,i:+d.i,a:m.a,b:m.b,sa:m.sa,sb:m.sb}}A.abrir()},
quitares(d){pide('r'+(d.r===undefined?'':d.r+'-')+d.i,()=>{cambia((g,S)=>{let id;if(g.mode==='rey'){id=g.log[+d.i][5];g.log=g.log.filter((m,k)=>k!==+d.i);cuenta(g)}
  else{const m=g.rounds[d.r][d.i];id=m.id;m.sa=m.sb=m.w=null;delete m.id;if(g.fmt==='ko')sube(g,S,+d.r,+d.i,null)}S.matches=S.matches.filter(x=>x.id!==id)});toast('Resultado borrado')})}});
}
