// Comparte los jugadores y la partida entre todos los móviles (Firestore, proyecto «A que jugamos»).
{
const F=self.__fut,{V,A,esc,team}=F,$=s=>document.querySelector(s),KEY='futbolin.nube',OTRA='futbolin.otra';
const CFG={projectId:'a-que-jugamos-b562a'},SDK='https://www.gstatic.com/firebasejs/13.4.0/';
const COM=['crit','goals','mode','fmt','limit','pairs','game','match','matches','last','cups','undo'];
const DEMO='Alba,Dani,Emma,Hugo,Iker,Leo,Nora,Vera';
let fs,dj,dp,listo=false,abierto=false,luego=false,red='con',tm,env=null,visto=false,mano=false;F.espera=true; // hasta ver lo que hay en la nube no se cierra la sesión de otro día
const lee=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}},pon=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
try{env=JSON.parse(lee(KEY)||'null')}catch(e){}
const norm=p=>({name:p.name,st:p.st,sex:p.sex||null,kid:!!p.kid,on:!!p.on,gone:!!p.gone,o:p.o||0,...(p.aj!=null?{aj:p.aj,ajs:p.ajs||0}:{})}),firma=p=>JSON.stringify(norm(p));
const lista=r=>Object.entries(r).map(([id,p])=>({id,...norm(p)})).sort((a,b)=>a.o-b.o);
const parte=()=>JSON.stringify(Object.fromEntries(COM.map(k=>[k,F.S[k]])));
const aplica=j=>{const r=JSON.parse(j);for(const k of COM)if(k in r)F.S[k]=r[k]};
const apunta=()=>pon(KEY,JSON.stringify(env));
// junta dos historiales sin repetir
const une=(a,b)=>{const k=c=>c.at||c.d+c.t,s=new Set(b.map(k));return[...b,...a.filter(c=>!s.has(k(c)))].sort((x,y)=>(y.at||0)-(x.at||0))};
mano=!!env&&parte()!==env.j;for(const e of['click','submit'])document.addEventListener(e,x=>{if(e==='submit'||x.target.closest('[data-a]:not([data-a=go])'))mano=true},true);

/* ---------- enviar y recibir ---------- */
function enviar(){clearTimeout(tm);if(listo&&visto)tm=setTimeout(async()=>{
  const ch={},ps=[],j=parte();F.S.players.forEach((p,i)=>{p.o=p.o||Date.now()+i;const s=firma(p);if(env.p[p.id]!==s){env.p[p.id]=s;ch[p.id]=norm(p)}});
  if(Object.keys(ch).length)ps.push(fs.setDoc(dj,{p:ch},{merge:true}));
  if(j!==env.j){env.j=j;ps.push(fs.setDoc(dp,{j,t:Date.now()}))}
  if(ps.length)try{await Promise.all(ps);apunta()}catch(e){for(const i in ch)delete env.p[i];env.j='';estado('mal')}},150)}
function pinta(){if(document.activeElement?.dataset?.ren)luego=true;else F.draw()}
function escucha(){const mal=()=>estado('mal'),ok=s=>{if(!s.metadata.fromCache)estado('ok');return s.exists()};
  fs.onSnapshot(dj,s=>{if(!ok(s))return;const r=s.data().p||{},m=new Map(F.S.players.map(p=>[p.id,p]));let c=false;
    for(const n of lista(r)){const l=m.get(n.id),f=firma(n);if(l&&firma(l)!==env.p[n.id])continue;env.p[n.id]=f;if(!l||firma(l)!==f){m.set(n.id,n);c=true}}
    if(c){F.S.players=[...m.values()].sort((a,b)=>(a.o||9e15)-(b.o||9e15));pinta()}apunta()},mal);
  fs.onSnapshot(dp,s=>{const hay=ok(s);if(s.metadata.fromCache)return;const j=hay?s.data().j:env.j,otro=parte()!==env.j,antes=visto;visto=true;F.espera=false;
    if(j===env.j){if(!antes)enviar();return}
    // al abrir manda la nube, salvo que aquí se haya jugado algo después sin conexión
    if(otro&&(antes||(mano&&F.S.last>(JSON.parse(j).last||0)))){if(!antes){F.S.cups=une(JSON.parse(j).cups||[],F.S.cups);pinta()}return}
    env.j=j;aplica(j);apunta();pinta()},mal)}
// la primera vez, este móvil junta lo suyo con lo que ya hay en la nube
async function unir(){const S=F.S,t0=parte(),demo=S.players.length&&S.players.filter(p=>!p.gone).map(p=>p.name).sort().join()===DEMO;
  const mios=demo?[]:S.players.filter(p=>!p.gone||t0.includes('"'+p.id+'"')),tengo=!demo&&!!(S.game||S.matches.length);
  const R=await fs.runTransaction(F.db,async x=>{const a=await x.get(dj),b=await x.get(dp),r=a.exists()?a.data().p||{}:{},j=b.exists()?b.data().j:'',q=j?JSON.parse(j):{};
    const hay=Object.values(r).some(p=>!p.gone),llena=!!(q.game||q.matches?.length),por=new Map(Object.entries(r).map(([k,p])=>[p.name.toLowerCase(),k])),nue={};let t=t0;
    mios.forEach((p,i)=>{const k=por.get(p.name.toLowerCase());if(k)t=t.replaceAll('"'+p.id+'"','"'+k+'"');else nue[p.id]=norm({...p,on:p.on&&(!hay||!llena),o:p.o||Date.now()+i})});
    if(Object.keys(nue).length)x.set(dj,{p:nue},{merge:true});
    const sube=!llena&&!demo&&(tengo||!j);if(sube)x.set(dp,{j:t,t:Date.now()});
    return{p:{...r,...nue},j:sube?t:j,otra:llena&&tengo?t:''}});
  S.players=lista(R.p);if(R.j)aplica(R.j);else if(demo)Object.assign(S,{pairs:[],game:null,match:null,matches:[],cups:[],undo:[]});
  pon(OTRA,R.otra);env={p:Object.fromEntries(S.players.map(p=>[p.id,firma(p)])),j:R.j};apunta()}
async function arranca(){try{
  if('serviceWorker'in navigator&&navigator.serviceWorker.controller){const g=await navigator.serviceWorker.getRegistration();await g?.update().catch(()=>{});
    if(g?.installing||g?.waiting)await new Promise(r=>{navigator.serviceWorker.addEventListener('controllerchange',r,{once:true});setTimeout(r,4000)})}
  const[a,f]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-firestore.js')]);
  if(!fs){fs=f;F.db=f.getFirestore(a.initializeApp(CFG));dj=f.doc(F.db,'futbolin','jugadores');dp=f.doc(F.db,'futbolin','partida')}
  if(!env)await unir();listo=true;escucha();F.draw()}catch(e){console.warn('nube',e);estado(navigator.onLine?'mal':'off');setTimeout(arranca,12000)}}

/* ---------- pantalla ---------- */
const TXT={con:'Conectando con los demás móviles…',ok:'Compartido: lo que cambies sale en todos los móviles.',off:'Sin conexión. Se guarda aquí y se comparte al volver.',mal:'No se puede compartir ahora. Se guarda en este móvil.'};
function estado(r){red=r;const e=$('#v-jugadores .sub');if(e)e.textContent=TXT[red]}
const d0=F.draw;F.draw=t=>{if(!F.S.match||!F.S.game)abierto=false;if(!F.S.game)F.S.match=null;d0(t);if(!abierto)$('#play').hidden=true;estado(red);enviar()};
document.addEventListener('focusout',()=>{if(luego){luego=false;setTimeout(()=>F.draw())}});
const j0=V.juego;V.juego=()=>{const c=j0(),{match:M,game:g}=F.S,G=$('#game');
  if(lee(OTRA))G.insertAdjacentHTML('afterbegin','<div class="card" style="display:grid;gap:10px"><h3>En este móvil había otra partida</h3><p class="mut">Puedes ponerla para todos en lugar de la que hay ahora.</p><div class="row"><button class="btn" data-a="traer">Ponerla para todos</button><button class="btn" data-a="tirar">Quitarla</button></div></div>');
  if(!M||!g)return c;const f=(i,s)=>`<div><span>${esc(team(g.pairs[i]))}</span><b>${s}</b></div>`;
  G.insertAdjacentHTML('afterbegin',`<div class="m next"><span class="mut">Jugándose ahora</span>${f(M.a,M.sa)}${f(M.b,M.sb)}</div>`);
  return'<button class="btn go" data-a="abrir">Abrir el marcador</button>'};
const{play,goal,ok,finish,undo}=A;
Object.assign(A,{abrir(){abierto=true},
  play(d){const M=F.S.match;abierto=true;if(!M||(d.r!==undefined&&(M.r!==+d.r||M.i!==+d.i)))play(d)},
  leave(){const M=F.S.match;abierto=false;if(M&&(M.ed||!M.sa&&!M.sb))F.S.match=null},
  goal(d){if(!F.S.match)return;const r=goal(d);enviar();return r},
  ok(){if(!F.S.match)return;ok();F.S.undo=F.S.undo.slice(-6)},
  finish(){F.S.match=null;finish()},undo(){F.S.match=null;undo()},
  traer(){const c=F.S.cups,g=F.S.game;aplica(lee(OTRA));F.S.cups=une(c,F.S.cups);F.deja(g);pon(OTRA,'');const s=new Set(F.S.pairs.flat());for(const p of F.S.players)p.on=s.has(p.id)},tirar(){pon(OTRA,'')}});
addEventListener('offline',()=>estado('off'));addEventListener('online',()=>{if(listo)estado('ok')});
estado('con');arranca();
}
