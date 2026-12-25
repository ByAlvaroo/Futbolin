{
const $=s=>document.querySelector(s),KEY='futbolin.v1',H12=432e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const clone=o=>JSON.parse(JSON.stringify(o)),num=n=>String(Math.round(n*10)/10).replace('.',',');
const base={players:[],crit:{nivel:true,mixto:false,ninos:false},goals:5,mode:'torneo',fmt:'',limit:0,pairs:[],game:null,match:null,matches:[],last:0,cups:[],view:'jugadores',undo:[]};
let S=clone(base),sel=null,del=false,sure=null,tmr;
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const P=id=>S.players.find(p=>p.id===id)||{name:'?',st:3},nm=id=>P(id).name;
const on=()=>S.players.filter(p=>p.on&&!p.gone);
const team=pr=>pr.map(nm).join(' y ');
const toast=t=>{$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(tmr);tmr=setTimeout(()=>$('#toast').hidden=true,2600)};
// una sesión se cierra sola a las 12 h sin partidas (al pintar solo se deja de enseñar; se borra al hacer parejas nuevas)
const vieja=()=>S.last&&Date.now()-S.last>H12&&(!S.game||S.game.done),hoy=()=>vieja()?[]:S.matches,fresh=()=>{if(vieja()&&!self.__fut?.espera){suma();S.matches=[];S.undo=[];S.last=0;S.game=null}};
// al cerrar la sesión, lo que ha subido o bajado cada uno se suma a lo que ya llevaba (la marca ajs evita sumarlo dos veces)
const suma=()=>{const f=form();for(const id in f){const p=S.players.find(p=>p.id===id);if(!p||(p.ajs||0)>=S.last)continue;p.aj=Math.round(Math.max(-3,Math.min(3,(p.aj||0)+f[id]))*100)/100;p.ajs=S.last}};
const nivel=id=>P(id).st+(P(id).aj||0);

/* ---------- nivel: estrellas + lo acumulado otros días + lo de esta sesión ---------- */
function form(){const a={},l=id=>nivel(id)+(a[id]||0);
  for(const m of S.matches){const x=(l(m.a[0])+l(m.a[1]))/2,y=(l(m.b[0])+l(m.b[1]))/2;
    const esp=1/(1+10**((y-x)/3)),dif=(m.sa-m.sb)/Math.max(m.sa,m.sb,1),real=.5+Math.sign(dif)*.25+dif*.25,d=(real-esp)*.9;
    for(const i of m.a)a[i]=Math.max(-1.5,Math.min(1.5,(a[i]||0)+d));for(const i of m.b)a[i]=Math.max(-1.5,Math.min(1.5,(a[i]||0)-d))}
  return a}

/* ---------- emparejar ---------- */
const kp=(a,b)=>a<b?a+b:b+a;
const bad=prs=>{let mix=0,kid=0;for(const[a,b]of prs){const x=P(a),y=P(b);if(x.sex&&x.sex===y.sex)mix++;if(!!x.kid===!!y.kid)kid++}return{mix,kid}};
function makePairs(ids){
  const C=S.crit,f=form(),lv=Object.fromEntries(ids.map(i=>[i,nivel(i)+(f[i]||0)])),old={};
  for(const m of S.matches)for(const t of[m.a,m.b])old[kp(...t)]=2;
  for(const t of S.pairs)old[kp(...t)]=Math.max(1,old[kp(...t)]||0);
  const mean=ids.reduce((s,i)=>s+lv[i],0)/ids.length*2;
  const cost=pr=>{let c=0,v=0;const b=bad(pr);if(C.mixto)c+=1000*b.mix;if(C.ninos)c+=1000*b.kid;
    for(const[x,y]of pr){c+=old[kp(x,y)]||0;v+=(lv[x]+lv[y]-mean)**2}
    // margen: con diferencias pequeñas entre parejas se da por bueno, no busca «el mejor con el peor»
    if(C.nivel)c+=10*Math.max(0,v/pr.length-1.7);return c};
  let best=null,bc=1/0;
  for(let r=0;r<50;r++){const o=shuffle(ids),pr=[];for(let i=0;i<o.length;i+=2)pr.push([o[i],o[i+1]]);
    let c=cost(pr),go=true;
    while(go){go=false;for(let i=0;i<pr.length;i++)for(let j=i+1;j<pr.length;j++)for(const k of[0,1]){
      [pr[i][1],pr[j][k]]=[pr[j][k],pr[i][1]];const n=cost(pr);
      if(n<c-1e-9){c=n;go=true}else[pr[i][1],pr[j][k]]=[pr[j][k],pr[i][1]]}}
    if(c<bc-1e-9){bc=c;best=pr}}
  return shuffle(best)}
const okN=()=>{const n=on().length;return n>=4&&n%2===0};
const stale=()=>{const a=on().map(p=>p.id).sort().join(),b=S.pairs.flat().sort().join();return a!==b};
const remake=()=>{S.pairs=okN()?makePairs(on().map(p=>p.id)):[];sel=null};

/* ---------- torneo ---------- */
const autoFmt=n=>n===3?'liga':'ko',fmt=()=>S.pairs.length===2?'ko':S.fmt||autoFmt(S.pairs.length);
function seeds(n){let a=[1];while(a.length<n){const L=a.length*2+1;a=a.flatMap(x=>[x,L-x])}return a}
const mt=(a,b)=>({a,b,sa:null,sb:null,w:null});
function start(){
  const n=S.pairs.length,g={mode:S.mode,pairs:clone(S.pairs),goals:S.goals,done:false,champ:null};
  if(S.mode==='rey'){const o=shuffle([...Array(n).keys()]);Object.assign(g,{court:[o[0],o[1]],queue:o.slice(2),king:null,streak:0,wins:Array(n).fill(0),best:Array(n).fill(0),limit:S.limit,log:[]})}
  else if((g.fmt=fmt())==='liga'){let o=shuffle([...Array(n).keys()]);if(n%2)o.push(-1);g.rounds=[];
    for(let r=0;r<o.length-1;r++){const R=[];for(let i=0;i<o.length/2;i++){const a=o[i],b=o[o.length-1-i];if(a>=0&&b>=0)R.push(r%2?mt(b,a):mt(a,b))}g.rounds.push(R);o=[o[0],o.at(-1),...o.slice(1,-1)]}}
  else{let z=2;while(z<n)z*=2;const o=shuffle([...Array(n).keys()]),s=seeds(z).map(k=>k<=n?o[k-1]:-1);g.rounds=[[]];
    for(let i=0;i<z;i+=2){const m=mt(s[i],s[i+1]);if(m.b<0){m.w=m.a;m.bye=true}g.rounds[0].push(m)}
    for(let k=z/4;k>=1;k/=2)g.rounds.push(Array.from({length:k},()=>mt(null,null)));spread(g)}
  S.game=g;S.match=null;S.undo=[];S.view='juego'}
function spread(g){g.rounds.forEach((R,r)=>R.forEach((m,i)=>{if(m.w!=null&&g.rounds[r+1])g.rounds[r+1][i>>1][i%2?'b':'a']=m.w}))}
// parejas que se han ido a mitad: en eliminatoria pasa directa la otra
const fuera=(g,i)=>!!g.out?.includes(i);
function retira(g){for(const R of g.rounds){for(const m of R)if(m.w==null&&m.a!=null&&m.b!=null&&(fuera(g,m.a)||fuera(g,m.b))){m.w=fuera(g,m.a)?m.b:m.a;m.bye=true}spread(g)}}
const ready=m=>m.w==null&&m.a!=null&&m.b!=null;
const nextM=g=>{for(let r=0;r<g.rounds.length;r++)for(let i=0;i<g.rounds[r].length;i++)if(ready(g.rounds[r][i]))return[r,i];return null};
const rname=(g,r)=>g.fmt==='liga'?'Jornada '+(r+1):({1:'Final',2:'Semifinales',4:'Cuartos de final',8:'Octavos de final'})[g.rounds[r].length]||'Ronda '+(r+1);
function league(g){const t=g.pairs.map((p,i)=>({i,j:0,g:0,d:0,f:0}));for(const m of g.rounds.flat())if(m.w!=null){for(const[k,x,y]of[[m.a,m.sa,m.sb],[m.b,m.sb,m.sa]]){t[k].j++;t[k].d+=x-y;t[k].f+=x;if(k===m.w)t[k].g++}}return t.filter(x=>x.j||!fuera(g,x.i)).sort((a,b)=>fuera(g,a.i)-fuera(g,b.i)||b.g-a.g||b.d-a.d||b.f-a.f)}
const kings=g=>g.pairs.map((p,i)=>i).filter(i=>g.wins[i]||!fuera(g,i)).sort((a,b)=>fuera(g,a)-fuera(g,b)||g.wins[b]-g.wins[a]||g.best[b]-g.best[a]||(b===g.king)-(a===g.king));
const gana=g=>crown(g,g.mode==='rey'?kings(g)[0]:g.fmt==='liga'?league(g)[0].i:g.rounds.at(-1)[0].w);
function crown(g,w){g.done=true;g.champ=w;const d=new Date();S.cups.unshift({d:d.getDate()+'/'+(d.getMonth()+1),mode:g.mode,t:g.pairs[w]})}
// partidas de un rey de la pista: las lleva apuntadas el propio juego (las de antes se sacan de las de hoy)
const deRey=g=>{const n=Object.fromEntries(g.pairs.map((p,i)=>[p.join(),i]));return g.log||S.matches.filter(m=>m.a.join()in n&&m.b.join()in n).map(m=>[0,n[m.a.join()],n[m.b.join()],m.sa,m.sb,m.id])};
function result(){
  const g=S.game,M=S.match,aw=M.sa>M.sb,w=aw?M.a:M.b,l=aw?M.b:M.a;
  S.undo.push(clone({game:g,c:S.cups.length,n:S.matches.length}));S.undo=S.undo.slice(-20);
  const id=Math.random().toString(36).slice(2,7);if(g.mode==='rey')g.log=[...deRey(g),[0,M.a,M.b,M.sa,M.sb,id]];
  S.matches.push({a:g.pairs[M.a],b:g.pairs[M.b],sa:M.sa,sb:M.sb,id});S.last=Date.now();
  if(g.mode==='rey'){g.wins[w]++;g.streak=g.king===w?g.streak+1:1;g.king=w;g.best[w]=Math.max(g.best[w],g.streak);
    g.queue.push(l);const c=g.queue.shift();g.court=aw?[w,c]:[c,w];if(g.limit&&g.wins[w]>=g.limit)crown(g,w)}
  else{const m=g.rounds[M.r][M.i];const gira=m.a!==M.a;Object.assign(m,{sa:gira?M.sb:M.sa,sb:gira?M.sa:M.sb,w,id});
    if(g.fmt==='ko'){spread(g);retira(g)}if(!nextM(g))gana(g)}
  S.match=null}

/* ---------- pintar ---------- */
const STAR='<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z"/></svg>';
const CUP='<svg viewBox="0 0 92 92" aria-hidden="true"><path d="M20 16H7q0 24 20 27M72 16h13q0 24-20 27" fill="none" stroke="#7a4d00" stroke-width="7"/><path d="M19 9h54q0 44-27 47Q19 53 19 9z" fill="#fff6cf"/><path d="M52 9h21q0 44-27 47 13-12 6-47z" fill="#e3a200"/><path d="M41 55h10v14H41z" fill="#b97c00"/><path d="M27 69h38v14H27z" fill="#7a4d00"/></svg>';
const ROD=(c)=>`<svg viewBox="0 0 400 82" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect y="31" width="400" height="7" fill="url(#chrome)"/><g color="${c}">${[26,122,218,314].map(x=>`<use href="#man" x="${x}" y="2" width="42" height="78"/>`).join('')}</g></svg>`;
const two=(a,t,cls='')=>`<button class="btn ${cls}" data-a="${a}" data-sure="1">${sure===a?'¿Seguro? Toca otra vez':t}</button>`;
const V={
jugadores(){const L=on(),f=form(),lleva=id=>Math.round(((P(id).aj||0)+(f[id]||0))*10)/10,all=S.players.filter(p=>!p.gone).sort((a,b)=>a.name.localeCompare(b.name)),off=all.filter(p=>!p.on);
  $('#today').innerHTML=(all.length?`<div style="display:grid;gap:12px;margin-bottom:16px"><h2>¿Quién juega?</h2><p class="sub">Toca un nombre para que juegue o descanse. En amarillo, los ${L.length} que juegan.</p><div class="chips">${all.map(p=>`<button class="chip" data-a="${p.on?'off':'on'}" data-id="${p.id}" aria-pressed="${!!p.on}">${esc(p.name)}</button>`).join('')}</div><div class="row"><button class="btn line" data-a="todos" data-k="1">Todos</button><button class="btn line" data-a="todos" data-k="0">Ninguno</button></div></div>`:'')+(L.length?`<div style="display:grid;gap:6px;margin-bottom:12px"><h2>Nivel de cada uno</h2>${L.some(p=>lleva(p.id))?'<p class="sub" style="font-size:14px">El número es lo que ha subido o bajado jugando. Se va sumando de un día a otro.</p>':''}</div><div class="card">${L.map(p=>`<div class="pl"><input id="n-${p.id}" data-ren="${p.id}" value="${esc(p.name)}" aria-label="Nombre" autocomplete="off"><button class="x" data-a="off" data-id="${p.id}" aria-label="Quitar a ${esc(p.name)} de hoy">Quitar</button>
  <div class="tr"><div class="stars" role="group" aria-label="Nivel de ${esc(p.name)}">${[1,2,3,4,5].map(k=>`<button class="${k<=p.st?'on':''}" data-a="star" data-id="${p.id}" data-k="${k}" aria-label="${k} de 5">${STAR}</button>`).join('')}</div>${lleva(p.id)?`<span class="adj">${lleva(p.id)>0?'+':'−'}${num(Math.abs(lleva(p.id)))}</span>`:''}
  <div class="tg"><button data-a="sex" data-id="${p.id}" class="${p.sex?'':'no'}">${p.sex==='m'?'Chica':p.sex==='h'?'Chico':'Chico/a'}</button><button data-a="kid" data-id="${p.id}">${p.kid?'Niño/a':'Adulto'}</button></div></div></div>`).join('')}</div>`
  :all.length?'':'<div class="card" style="display:grid;gap:12px"><h3>Todavía no juega nadie hoy</h3><p class="mut">Escribe los nombres arriba. Hacen falta 4 como mínimo y que seáis pares.</p><button class="btn" data-a="demo">Probar con 8 nombres inventados</button></div>');
  $('#saved').innerHTML=off.length||del?`<button class="btn line" data-a="delmode">${del?'Listo':'Borrar nombres guardados'}</button>${del?`<div class="sv del" style="margin-top:10px">${off.map(p=>`<button data-a="gone" data-id="${p.id}">Borrar ${esc(p.name)}</button>`).join('')}</div>`:''}`:'';
  const n=L.length;return`<button class="btn go" data-a="mk" ${okN()?'':'disabled'}>${n<4?(n?`Faltan ${4-n} para empezar`:'Apunta al menos a 4'):n%2?`Sois ${n}: falta o sobra uno`:`Hacer ${n/2} parejas`}</button>`},
parejas(){if(!okN()){$('#pairs').innerHTML='<div class="card" style="display:grid;gap:12px"><h3>Tenéis que ser pares</h3><p class="mut">Con 4, 6, 8, 10… jugadores se hacen las parejas solas.</p><button class="btn" data-a="go" data-v="jugadores">Ir a jugadores</button></div>';return''}
  if(stale())remake();
  const C=S.crit,f=form(),b=bad(S.pairs),n=S.pairs.length,none=!C.nivel&&!C.mixto&&!C.ninos,notes=[];
  if(C.mixto){const u=on().filter(p=>!p.sex);if(u.length)notes.push('Falta marcar chico o chica en Jugadores: '+u.map(p=>p.name).join(', ')+'.');else if(b.mix)notes.push(b.mix===1?'Una pareja no es mixta porque no salen las cuentas.':b.mix+' parejas no son mixtas porque no salen las cuentas.')}
  if(C.ninos){const k=on().filter(p=>p.kid).length;if(!k)notes.push('No hay ningún niño marcado en Jugadores.');else if(b.kid)notes.push(b.kid===1?'Una pareja no es de adulto con niño porque no salen las cuentas.':b.kid+' parejas no son de adulto con niño porque no salen las cuentas.')}
  const F=fmt(),tot=F==='liga'?n*(n-1)/2:n-1,bt=(a,v,t,p)=>`<button data-a="${a}" data-k="${v}" aria-pressed="${p}">${t}</button>`;
  $('#pairs').innerHTML=`<div style="display:grid;gap:16px"><div class="row"><p class="sub" style="flex:1">Juegan ${n*2} de ${S.players.filter(p=>!p.gone).length}</p><button class="btn line" data-a="go" data-v="jugadores">Elegir quién juega</button></div><div class="chips" role="group" aria-label="Cómo hacer las parejas">${[['azar','Aleatorio',none],['nivel','Por nivel',C.nivel],['mixto','Mixto',C.mixto],['ninos','Adulto con niño',C.ninos]].map(([k,t,p])=>`<button class="chip" data-a="crit" data-k="${k}" aria-pressed="${p}">${t}</button>`).join('')}</div>
  ${notes.map(t=>`<p class="sub">${esc(t)}</p>`).join('')}
  <div class="card">${S.pairs.map((p,i)=>`<div class="pr"><b>${i+1}</b>${p.map(id=>`<button data-a="swap" data-id="${id}" aria-pressed="${sel===id}">${esc(nm(id))}</button>`).join('')}<span>${C.nivel?'★ '+num(p.reduce((s,id)=>s+nivel(id)+(f[id]||0),0)):''}</span></div>`).join('')}</div>
  <div class="row"><button class="btn line" data-a="mk">Mezclar otra vez</button><p class="sub" style="flex:1;font-size:14px">Toca dos nombres para cambiarlos de pareja.</p></div>
  <h2>¿A qué jugáis?</h2>
  <div class="modes"><button class="mode" data-a="mode" data-k="torneo" aria-pressed="${S.mode==='torneo'}"><h3>Torneo</h3><small>Hasta que quede una pareja campeona</small></button><button class="mode" data-a="mode" data-k="rey" aria-pressed="${S.mode==='rey'}"><h3>Rey de la pista</h3><small>Quien gana se queda y entra la siguiente</small></button></div>
  <div class="card"><div class="opt"><span>Goles para ganar</span><div class="step"><button data-a="goals" data-k="-1" aria-label="Menos goles">−</button><b>${S.goals}</b><button data-a="goals" data-k="1" aria-label="Más goles">+</button></div></div>
  ${S.mode==='torneo'?(n>2?`<div class="opt"><span>Formato</span><div class="seg">${bt('fmt','ko','Eliminatoria',F==='ko')}${bt('fmt','liga','Liga',F==='liga')}</div></div>`:'')+`<p class="mut">${n===2?'Dos parejas: final directa.':F==='liga'?`Todas contra todas: ${tot} partidas.`:`${tot} partidas. ${Math.log2(n)%1?'Alguna pareja pasa directa la primera ronda, por sorteo.':'Quien pierde queda fuera.'}`}</p>`
  :`<div class="opt"><span>Se acaba a las</span><div class="step"><button data-a="limit" data-k="-1" aria-label="Menos victorias">−</button><b>${S.limit?S.limit+' ganadas':'Sin límite'}</b><button data-a="limit" data-k="1" aria-label="Más victorias">+</button></div></div>`}</div></div>`;
  return`<button class="btn go" data-a="start">${S.game&&!S.game.done?'Empezar de nuevo (deja lo que hay a medias)':S.mode==='rey'?'Empezar rey de la pista':'Empezar torneo'}</button>`},
juego(){const g=S.game,E=$('#game');
  if(!g){E.innerHTML='<h1>Juego</h1><div class="card" style="display:grid;gap:12px"><h3>No hay nada empezado</h3><p class="mut">Haz las parejas y elige torneo o rey de la pista.</p><button class="btn" data-a="go" data-v="parejas">Ir a parejas</button></div>';return''}
  const vs=(a,b,x='',y='')=>`<div class="vs"><div>${g.pairs[a].map(i=>`<span>${esc(nm(i))}</span>`).join('')}${x}</div><div>${g.pairs[b].map(i=>`<span>${esc(nm(i))}</span>`).join('')}${y}</div><i>vs</i></div>`;
  const undo=S.undo.length?'<button class="btn line" data-a="undo">Deshacer lo último</button>':'';
  const champ=g.done?`<div class="champ">${CUP}<p>${g.mode==='rey'?'Reyes de la pista':'Campeones del torneo'}</p><h2>${esc(team(g.pairs[g.champ]))}</h2></div><button class="btn go" data-a="again">${g.mode==='rey'?'Otra vez con parejas nuevas':'Nuevo torneo con parejas nuevas'}</button><p class="sub">Las parejas nuevas tienen en cuenta cómo le va a cada uno${S.crit.nivel?'':' si activas «Por nivel»'}.</p>`:'';
  let h='',cta='';
  if(g.mode==='rey'){const[a,b]=g.court,tag=i=>i===g.king?`<small>Rey, ${g.streak} seguida${g.streak>1?'s':''}</small>`:'';
    h=`<h1>Rey de la pista</h1>${champ||vs(a,b,tag(a),tag(b))}`;
    if(!g.done){cta='<button class="btn go" data-a="play">Jugar esta partida</button>';if(g.queue.length)h+=`<div class="card" style="display:grid;gap:8px"><h3>En la cola</h3><ol>${g.queue.map(i=>`<li>${esc(team(g.pairs[i]))}</li>`).join('')}</ol></div>`}
    h+=`<div class="card"><table><tr><th>Pareja</th><th>Ganadas</th><th>Racha</th></tr>${kings(g).map((i,k)=>`<tr class="${k?'':'top'}"><td>${esc(team(g.pairs[i]))}</td><td>${g.wins[i]}</td><td>${g.best[i]}</td></tr>`).join('')}</table></div>`;
    h+=`<div class="row">${undo}${g.done?'':two('mix','Mezclar parejas','line')+two('finish','Terminar','line')}</div>`}
  else{const nx=nextM(g);h=`<h1>${g.fmt==='liga'?'Liga':'Torneo'}</h1>${champ}`;
    if(nx){const m=g.rounds[nx[0]][nx[1]];h+=`<div style="display:grid;gap:8px"><p class="sub">Ahora juegan · ${rname(g,nx[0])}</p>${vs(m.a,m.b)}</div>`;cta=`<button class="btn go" data-a="play" data-r="${nx[0]}" data-i="${nx[1]}">Jugar esta partida</button>`}
    if(g.fmt==='liga')h+=`<div class="card"><table><tr><th>Pareja</th><th>Jug.</th><th>Gan.</th><th>Dif.</th></tr>${league(g).map((t,k)=>`<tr class="${k?'':'top'}"><td>${esc(team(g.pairs[t.i]))}</td><td>${t.j}</td><td>${t.g}</td><td>${t.d>0?'+':''}${t.d}</td></tr>`).join('')}</table></div>`;
    const ln=(m,k,s)=>`<div class="${m.w==null||m.bye?'':m.w===m[k]?'w':'l'}"><span>${m[k]==null?'Por decidir':esc(team(g.pairs[m[k]]))}</span>${s==null?'':`<b>${s}</b>`}</div>`;
    h+=g.rounds.map((R,r)=>!R.length?'':`<div><h2>${rname(g,r)}</h2>${R.map((m,i)=>m.bye?`<div class="m">${ln(m,m.w===m.b?'b':'a')}<span class="mut">Pasa directa</span></div>`:`<${ready(m)?`button data-a="play" data-r="${r}" data-i="${i}"`:'div'} class="m ${nx&&nx[0]===r&&nx[1]===i?'next':''}">${ln(m,'a',m.sa)}${ln(m,'b',m.sb)}</${ready(m)?'button':'div'}>`).join('')}</div>`).join('');
    h+=`<div class="row">${undo}${g.done?'':two('finish','Dejar el torneo','line')}</div>`}
  E.innerHTML=h;return cta},
puntos(){const t={},H=hoy();for(const m of H)for(const[T,x,y]of[[m.a,m.sa,m.sb],[m.b,m.sb,m.sa]])for(const i of T){const k=t[i]??={i,j:0,g:0,d:0};k.j++;k.d+=x-y;if(x>y)k.g++}
  const L=Object.values(t).sort((a,b)=>b.g-a.g||b.d-a.d||a.j-b.j);
  $('#points').innerHTML=(L.length?`<div class="card"><table><tr><th>Jugador</th><th>Jug.</th><th>Gan.</th><th>Goles</th></tr>${L.map((k,n)=>`<tr class="${n?'':'top'}"><td>${esc(nm(k.i))}</td><td>${k.j}</td><td>${k.g}</td><td>${k.d>0?'+':''}${k.d}</td></tr>`).join('')}</table></div><p class="sub">Cada partido sube o baja el nivel de cada uno, y se va sumando de un día a otro. Las estrellas no cambian.</p>
  <h2>Partidos de hoy</h2><div>${H.slice().reverse().map(m=>`<div class="m"><div class="${m.sa>m.sb?'w':'l'}"><span>${esc(team(m.a))}</span><b>${m.sa}</b></div><div class="${m.sb>m.sa?'w':'l'}"><span>${esc(team(m.b))}</span><b>${m.sb}</b></div></div>`).join('')}</div><div class="row">${two('reset','Poner los puntos a cero','line')}</div>`:'<div class="card"><h3>Aún no hay partidas hoy</h3><p class="mut">Aquí saldrá quién va ganando, jugador a jugador.</p></div>')
  ;return''}
};
function board(kick){const M=S.match,E=$('#play');E.hidden=!M;if(!M)return;const g=S.game,top=Math.max(M.sa,M.sb),end=M.end&&M.sa!==M.sb;
  const half=(k,s,i,c)=>`<div class="half ${k} ${kick===k?'kick':''}"><button class="tap" data-a="goal" data-k="${k}" aria-label="Gol de ${esc(team(g.pairs[i]))}">${k==='a'?`<span>${esc(team(g.pairs[i]))}</span><b>${s}</b>`:`<b>${s}</b><span>${esc(team(g.pairs[i]))}</span>`}</button>${ROD(c)}<button class="minus" data-a="minus" data-k="${k}" aria-label="Quitar un gol">−</button></div>`;
  E.innerHTML=half('a',M.sa,M.a,'#7d0f0a')+`<div class="mid"><button class="btn" data-a="leave">Volver</button><p>Toca un lado para sumar gol. A ${g.goals}.</p><button class="btn" data-a="lados" aria-label="Cambiar de lado: rojo por blanco" title="Cambiar de lado"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4"/></svg></button><button class="btn" data-a="endm">Acabar</button></div>`+half('b',M.sb,M.b,'#0b2c70')
  +(end?`<div class="end"><div role="dialog" aria-label="Fin de la partida"><p class="mut">Ganan</p><h2>${esc(team(g.pairs[M.sa>M.sb?M.a:M.b]))}</h2><p class="sc">${M.sa} – ${M.sb}</p><button class="btn go" data-a="ok">Guardar resultado</button><button class="btn" data-a="back">Corregir</button></div></div>`:'')}
function draw(top){save();for(const v in V)$('#v-'+v).hidden=v!==S.view;$('#cta').innerHTML=V[S.view]()||'';for(const b of $('#nav').children)b.dataset.v===S.view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');board();save();if(top)scrollTo(0,0)}

/* ---------- acciones ---------- */
function add(txt){let n=0;for(let t of txt.split(/[,;\n]+/)){t=t.trim().replace(/\s+/g,' ').slice(0,24);if(!t)continue;
  const low=t.toLocaleLowerCase('es'),p=S.players.find(p=>p.name.toLocaleLowerCase('es')===low);
  if(p){if(p.on&&!p.gone)toast(p.name+' ya está apuntado');p.on=true;p.gone=false}else S.players.push({id:Math.random().toString(36).slice(2,8),name:t[0].toLocaleUpperCase('es')+t.slice(1),st:3,sex:null,kid:false,on:true});n++}return n}
const A={
go(d){S.view=d.v;draw(1)},
star(d){P(d.id).st=+d.k},sex(d){const p=P(d.id);p.sex=p.sex==='h'?'m':'h'},kid(d){const p=P(d.id);p.kid=!p.kid},
off(d){P(d.id).on=false},on(d){P(d.id).on=true},gone(d){P(d.id).gone=true},delmode(){del=!del},todos(d){for(const p of S.players)if(!p.gone)p.on=d.k==='1'},
demo(){[['Leo',5,'h',0],['Nora',4,'m',0],['Hugo',4,'h',0],['Vera',3,'m',0],['Iker',2,'h',1],['Alba',2,'m',1],['Dani',3,'h',1],['Emma',1,'m',1]].forEach(([n,st,sex,k])=>{add(n);Object.assign(S.players.at(-1),{st,sex,kid:!!k})})},
mk(){const n=S.view!=='parejas';fresh();remake();S.view='parejas';draw(n)},
crit(d){const C=S.crit;if(d.k==='azar')C.nivel=C.mixto=C.ninos=false;else C[d.k]=!C[d.k];fresh();remake()},
swap(d){if(!sel){sel=d.id;return}if(sel!==d.id){const f=id=>{for(const p of S.pairs)for(const k of[0,1])if(p[k]===id)return[p,k]},[p,i]=f(sel),[q,j]=f(d.id);[p[i],q[j]]=[q[j],p[i]]}sel=null},
mode(d){S.mode=d.k},fmt(d){S.fmt=d.k},goals(d){S.goals=Math.max(1,Math.min(21,S.goals+ +d.k))},limit(d){S.limit=Math.max(0,Math.min(30,S.limit+ +d.k))},
start(){fresh();start();draw(1)},
play(d){const g=S.game;S.match=g.mode==='rey'?{a:g.court[0],b:g.court[1],sa:0,sb:0}:{r:+d.r,i:+d.i,a:g.rounds[d.r][d.i].a,b:g.rounds[d.r][d.i].b,sa:0,sb:0}},
goal(d){const M=S.match,k='s'+d.k;M[k]++;try{navigator.vibrate?.(25)}catch(e){}if(M[k]>=S.game.goals)M.end=true;save();board(d.k);return true},
minus(d){const M=S.match,k='s'+d.k;M[k]=Math.max(0,M[k]-1);M.end=false},
endm(){const M=S.match;if(M.sa===M.sb)toast('Van empatados: marca un gol más');else M.end=true},
back(){S.match.end=false},leave(){S.match=null},ok(){(S.match.ed?self.__fut.arregla:result)();draw(1)},
lados(){const M=S.match;[M.a,M.b,M.sa,M.sb]=[M.b,M.a,M.sb,M.sa]},
undo(){const u=S.undo.pop();if(u){S.game=u.game;S.cups=u.cups||[...(u.c0?[u.c0]:[]),...S.cups.slice(Math.max(0,S.cups.length-u.c+(u.c0?1:0)))];S.matches=u.ms||S.matches.slice(0,u.n);toast('Deshecho')}},
mix(){if(!okN()){toast('Tenéis que ser pares en Jugadores');return}remake();const m=S.mode,l=S.limit,go=S.goals;S.mode='rey';S.limit=S.game.limit;S.goals=S.game.goals;start();S.mode=m;S.limit=l;S.goals=go;toast('Parejas nuevas')},
finish(){const g=S.game;if(g.mode==='rey'&&g.wins.some(x=>x))crown(g,kings(g)[0]);else{S.game=null;S.view='parejas'}S.undo=[]},
again(){S.mode=S.game.mode;fresh();remake();S.view='parejas';draw(1)},
reset(){suma();S.matches=[];S.undo=[];S.last=0}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(b.dataset.sure&&sure!==a){sure=a;draw();setTimeout(()=>{if(sure===a){sure=null;draw()}},3000);return}
  sure=null;if(!A[a](b.dataset))draw()});
$('#f-add').addEventListener('submit',e=>{e.preventDefault();if(add($('#name').value)){$('#name').value='';draw()}$('#name').focus()});
document.addEventListener('change',e=>{const id=e.target.dataset?.ren;if(!id)return;const t=e.target.value.trim().slice(0,24),p=P(id);
  if(t&&!S.players.some(q=>q.id!==id&&!q.gone&&q.name.toLowerCase()===t.toLowerCase()))p.name=t;else if(t)toast('Ya hay alguien con ese nombre');draw()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.ren)e.target.blur()});
/* ---------- instalar como app ---------- */
let promo=null;
const isApp=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,inst=document.createElement('div');
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),droid=/Android/.test(navigator.userAgent);
inst.className='card';inst.id='inst';inst.style.cssText='display:grid;gap:10px';
function showInst(){inst.hidden=isApp||!(ios||droid||promo);
  inst.innerHTML='<h3>Instálala como app</h3>'+(ios?'<p class="mut">En Safari, toca Compartir y luego «Añadir a pantalla de inicio».</p>':promo?'<button class="btn" data-a="install">Instalar</button>':'<p class="mut">En Chrome, toca los tres puntos y luego «Añadir a pantalla de inicio».</p>')}
A.install=()=>{promo?.prompt();promo=null;showInst()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promo=e;showInst()});
addEventListener('appinstalled',()=>{inst.hidden=true});
if(S.players.length)$('#saved').after(inst);else $('#f-add').before(inst);
showInst();
navigator.storage?.persist?.().catch(()=>{});
draw();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
self.__fut={get S(){return S},V,A,esc,team,get draw(){return draw},set draw(f){draw=f},makePairs,start,result,form,league,nm,toast,deRey,CUP,P,fuera,spread,retira,nextM,rname,gana,clone};
}
