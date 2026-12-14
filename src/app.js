(()=>{
const $=id=>document.getElementById(id);
const root=$('app');if(!root)return;
const L=JSON.parse(root.dataset.ui);
let ai=0,bi=-1,focus='grid';
const tiles=[...document.querySelectorAll('.tile')];
const strips=[...document.querySelectorAll('.strip')];
const T=i=>tiles[i];

/* miniaturas: se piden al acercarse a la zona visible de la rejilla (las 3 primeras filas, al momento) */
const paint=el=>{if(el.dataset.img&&!el.style.backgroundImage)el.style.backgroundImage=`url(${el.dataset.img})`};
/* pinta las filas visibles y media pantalla por arriba y por abajo */
function paintVisible(){const g=$('gridwrap'),t0=g.scrollTop-g.clientHeight*.5,t1=g.scrollTop+g.clientHeight*1.5;tiles.forEach(t=>{if(t.offsetTop+t.offsetHeight>t0&&t.offsetTop<t1)paint(t)})}
document.querySelectorAll('a.bf[data-img]').forEach(b=>b.style.backgroundImage=`url(${b.dataset.img})`);

const curStrip=()=>strips[ai];
const bfs=()=>[...curStrip().querySelectorAll('a.bf')];
function show(){
 const a=T(ai);
 tiles.forEach((t,i)=>{t.classList.toggle('sel',i===ai);t.setAttribute('aria-current',i===ai?'true':'false')});
 strips.forEach((s,i)=>s.hidden=i!==ai);
 
 bfs().forEach((b,i)=>b.classList.toggle('sel',focus==='strip'&&i===bi));
 const bn=focus==='strip'&&bi>=0?bfs()[bi]?.dataset.name:null;
 $('btitle').textContent=bn||L.home;$('bonfire').textContent=a.dataset.name;
 $('prompt').textContent=focus==='strip'?L.selectBonfire:L.selectArea;
 a.scrollIntoView({block:'nearest',inline:'nearest'});
 thumb();paintVisible();
}
/* barra de desplazamiento: pista entre las flechas (6% arriba y abajo) */
function thumb(){
 const gw=$('gridwrap'),th=$('thumb'),H=th.parentNode.clientHeight,pad=H*.06,tk=H-2*pad,max=gw.scrollHeight-gw.clientHeight;
 const hh=Math.max(10,tk*gw.clientHeight/gw.scrollHeight);th.style.height=hh+'px';th.style.top=pad+(tk-hh)*(max>0?gw.scrollTop/max:0)+'px';
}
/* la rejilla se desplaza con la rueda, el dedo y las flechas doradas */
$('gridwrap').addEventListener('scroll',()=>{thumb();paintVisible()},{passive:true});addEventListener('resize',thumb);
document.querySelectorAll('.scroll .up,.scroll .dn').forEach(b=>b.addEventListener('click',()=>{const g=$('gridwrap'),row=tiles[0].offsetHeight+8;g.scrollBy({top:b.classList.contains('up')?-row:row,behavior:'smooth'})}));
function setArea(i){ai=(i+tiles.length)%tiles.length;bi=-1;show()}

/* estado inicial desde la URL (/lang/area/bonfire/) */
function fromPath(){
 const p=location.pathname.split('/').filter(Boolean);
 const i=tiles.findIndex(t=>t.dataset.slug===p[1]);ai=i<0?Math.max(0,tiles.findIndex(t=>t.dataset.slug==='majula')):i;
 const b=p[2]?bfs().findIndex(x=>x.dataset.slug===p[2]):-1;bi=b;focus=b>=0?'strip':'grid';
 const d=$('detail');
 if(d){if(b>=0){d.hidden=false}else if(!d.hidden){d.hidden=true}}
 show();
}

/* navegación sin recarga. Las fichas se precargan (details.json) y abrir una hoguera es instantáneo;
   si aún no han llegado, se pide la página. mode: true = nueva entrada, 'replace' = sustituye la actual, false = solo mostrar */
let details=null,quiet=0;
const lang=document.documentElement.lang;
const swapLang=u=>document.querySelectorAll('.langs a').forEach(a=>{const o=a.hreflang;a.href=u.replace(/^\/[a-z]{2}\//,'/'+o+'/')});
function setMeta(title,desc,url){
 document.title=title;
 const m=document.querySelector('meta[name=description]');if(m)m.content=desc;
 for(const [q,v] of[['meta[property="og:title"]',title],['meta[property="og:description"]',desc],['meta[property="og:url"]',url],['link[rel=canonical]',url]]){const n=document.querySelector(q);if(n)n[n.tagName==='LINK'?'href':'content']=v}
}
async function go(url,mode=true){
 const u=new URL(url,location.href),path=u.pathname;
 try{
  const area=tiles.find(t=>new URL(t.href).pathname===path);
  let c=details?.[path];
  if(area){c={t:area.dataset.title,d:area.dataset.desc,h:null}}
  else if(!c){
   const r=await fetch(path);if(!r.ok)throw 0;
   const doc=new DOMParser().parseFromString(await r.text(),'text/html');
   c={t:doc.title,d:doc.querySelector('meta[name=description]')?.content||'',h:doc.getElementById('detail')?.innerHTML||''};
  }
  const det=$('detail'),was=!det.hidden;
  if(c.h!==null)det.innerHTML=c.h;
  setMeta(c.t,c.d,u.href);swapLang(path);
  if(mode==='replace')history.replaceState(c.h!==null?{d:1}:null,'',u.href);else if(mode)history.pushState(c.h!==null?{d:1}:null,'',u.href);
  fromPath();
  if(c.h!==null){det.scrollTop=0;if(was)det.animate([{opacity:0,transform:'translate(-50%,-50%) translateX(14px)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:200,easing:'ease-out'});gpFocus($('close'))}
 }catch{location.href=url}
}
/* al cerrar la ficha se vuelve a la fila de hogueras, con la misma hoguera elegida (como B en el juego) */
function closeDetail(){
 const keep=bi,t=T(ai);
 if(history.state?.d){quiet=1;history.back()}else history.replaceState(null,'',t.href);
 setMeta(t.dataset.title,t.dataset.desc,t.href);swapLang(new URL(t.href).pathname);
 $('detail').hidden=true;
 if(keep>=0&&bfs()[keep]){focus='strip';bi=keep;show();bfs()[bi].focus({preventScroll:true})}else{focus='grid';bi=-1;show();t.focus({preventScroll:true})}
}
/* móvil: arrastrar la ficha hacia abajo para cerrarla (solo si está arriba del todo; si no, es scroll normal) */
{
 const mq=matchMedia('(max-aspect-ratio:1/1),(max-width:700px)'),d=$('detail'),dim=$('dim');
 let y0=0,dy=0,t0=0,on=false;
 const reset=()=>{d.style.transition=d.style.transform='';dim.style.transition=dim.style.opacity=''};
 d.addEventListener('touchstart',e=>{if(!mq.matches||e.touches.length!==1||d.scrollTop>0||e.target.closest('iframe'))return;y0=e.touches[0].clientY;dy=0;t0=e.timeStamp;on=true},{passive:true});
 d.addEventListener('touchmove',e=>{
  if(!on)return;dy=e.touches[0].clientY-y0;
  if(dy<=0||d.scrollTop>0){if(dy<=0&&d.style.transform)reset();return}
  e.preventDefault();d.style.transition='none';d.style.transform=`translateY(${dy}px)`;dim.style.transition='none';dim.style.opacity=Math.max(0,1-dy/d.clientHeight)},{passive:false});
 const end=e=>{
  if(!on)return;on=false;if(dy<=0){reset();return}
  const fast=dy/(e.timeStamp-t0)>.6;
  if(dy>110||fast){d.style.transition='transform .18s ease-in';d.style.transform='translateY(100%)';dim.style.transition='opacity .18s';dim.style.opacity=0;setTimeout(()=>{closeDetail();reset()},180)}
  else{d.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';d.style.transform='';dim.style.transition='opacity .2s';dim.style.opacity='';setTimeout(reset,220)}
 };
 d.addEventListener('touchend',end);d.addEventListener('touchcancel',end);
}
/* hoguera anterior (0) o siguiente (1) desde la ficha */
const pn=i=>{const a=$('detail').querySelectorAll('.pn > *')[i];if(a?.href)go(a.href,'replace')};

document.addEventListener('click',e=>{
 const a=e.target.closest('a.tile,a.bf,#detail a.nav');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();
  if(a.matches('a.tile')){const i=tiles.indexOf(a);if($('detail').hidden){focus='grid';setArea(i);history.replaceState(null,'',a.href);setMeta(a.dataset.title,a.dataset.desc,a.href);swapLang(new URL(a.href).pathname)}else go(a.href,'replace')}
  else go(a.href,a.matches('a.bf')?true:'replace')}
 if(e.target.closest('#close')||e.target.id==='dim')closeDetail();
 const v=e.target.closest('[data-yt]');if(v){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1';f.allow='autoplay;encrypted-media;fullscreen';f.allowFullscreen=true;f.title=v.dataset.title;v.replaceWith(f)}
});
addEventListener('popstate',()=>{if(quiet){quiet=0;return}go(location.href,false)});

document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key;let used=true;const open=!$('detail').hidden;
 if(open){if(k==='Escape'||k==='Backspace')closeDetail();else if(k==='ArrowLeft'||k==='ArrowRight')pn(k==='ArrowLeft'?0:1);else used=false}
 else if(focus==='grid'){
  if(k==='ArrowRight')setArea(ai+1);else if(k==='ArrowLeft')setArea(ai-1);
  else if(k==='ArrowDown'||k==='ArrowUp'){const c=getComputedStyle(tiles[0].parentNode).gridTemplateColumns.split(' ').length;setArea(k==='ArrowDown'?Math.min(ai+c,tiles.length-1):Math.max(ai-c,0))}
  else if(k==='Enter'||k===' '){focus='strip';bi=0;show();bfs()[0]?.focus({preventScroll:true});e.preventDefault();return}
  else used=false;
  if(used)T(ai).focus({preventScroll:true});
 }else{
  const n=bfs().length;
  if(k==='ArrowRight')bi=(bi+1)%n;else if(k==='ArrowLeft')bi=(bi-1+n)%n;
  else if(k==='Enter'||k===' '){go(bfs()[bi].href);e.preventDefault();return}
  else if(k==='Escape'||k==='Backspace'||k==='ArrowUp'){focus='grid';bi=-1;T(ai).focus({preventScroll:true})}else used=false;
  if(used){show();if(focus==='strip')bfs()[bi]?.focus({preventScroll:true})}
 }
 if(used)e.preventDefault();
});
/* mapa de rutas: árbol de desbloqueo (/{lang}/rutas.json). La rama más grande sigue en la misma columna
   y el resto cuelga sangrado debajo de su hoguera, en el orden de la ruta habitual */
const RO=$('routes');let RD=null,mapFrom=null;
const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mapOpen=()=>!RO.hidden;
function mapTarget(){
 const b=bfs()[bi];if(b&&(focus==='strip'||!$('detail').hidden))return b.dataset.id;
 return strips[ai]?.querySelector('.bf')?.dataset.id;
}
let mapMode='path',mapTgt=null;
function renderMap(target){
 const kids=new Map(),by={};for(const n of RD){by[n.id]=n;if(!kids.has(n.p))kids.set(n.p,[]);kids.get(n.p).push(n)}
 const chain=[];for(let n=by[target];n;n=by[n.p])chain.unshift(n);
 const path=new Set(chain.map(n=>n.id));
 const tags=n=>[n.b&&`<span class="tag boss">${escH(L.boss)}: ${escH(n.b)}</span>`,n.q&&`<span class="tag req">${escH(L.req)}: ${escH(n.q)}</span>`,n.o&&`<span class="tag opt">${escH(L.optional)}</span>`,n.c==='b'&&`<span class="tag opt">${escH(L.toConfirm)}</span>`].filter(Boolean).join('');
 let body;
 if(mapMode==='path'){
  body=`<ol class="tl">${chain.map((n,i)=>`<li><a class="rt${n.id===target?' tg':''}" href="${n.u}" data-id="${n.id}"><i>${i+1}</i><span class="t"><b>${escH(n.n)}</b><small>${escH(n.a)}</small>${tags(n)}</span></a></li>`).join('')}</ol>`;
 }else{
  const size=n=>1+(kids.get(n.id)||[]).reduce((s,c)=>s+size(c),0);
  const rows=[];
  const walk=(n,ind)=>{rows.push([n,ind]);const ch=[...(kids.get(n.id)||[])];if(!ch.length)return;
   const main=ch.reduce((a,b)=>size(b)>size(a)?b:a);ch.splice(ch.indexOf(main),1);ch.sort((a,b)=>a.i-b.i).forEach(c=>walk(c,ind+1));walk(main,ind)};
  (kids.get(null)||[]).forEach(n=>walk(n,0));
  body=`<div class="tree">${rows.map(([n,ind])=>`<a class="rt${path.has(n.id)?' on':''}${n.id===target?' tg':''}${n.o?' opt':''}" href="${n.u}" data-id="${n.id}" style="--i:${ind}"><span class="t"><b>${escH(n.n)}</b><small>${escH(n.a)}</small>${tags(n)}</span></a>`).join('')}</div>`;
 }
 const seg=(m,t)=>`<button type="button" data-m="${m}" aria-pressed="${mapMode===m}">${escH(t)}</button>`;
 RO.innerHTML=`<div class="mhead"><h1>${escH(L.map)}</h1><button id="rclose" type="button">${escH(L.close)} ✕</button></div><div class="seg">${seg('path',L.mapPath)}${seg('all',L.mapAll)}</div><p class="intro">${escH(mapMode==='path'?L.mapIntroPath:L.mapIntro)}</p>${body}`;
 RO.scrollTop=0;
}
async function openMap(target=mapTarget()){
 if(!RD){try{RD=await(await fetch(L.routes)).json()}catch{return}}
 mapTgt=target;mapMode='path';renderMap(target);
 mapFrom=document.activeElement;RO.hidden=false;
 const t=RO.querySelector('.rt.tg')||RO.querySelector('.rt');t.scrollIntoView({block:'center'});gpFocus(t);
}
function closeMap(){RO.hidden=true;document.querySelector('.gpf')?.classList.remove('gpf');(mapFrom&&document.contains(mapFrom)?mapFrom:T(ai)).focus({preventScroll:true})}
document.addEventListener('click',e=>{
 const m=e.target.closest('#mapb,.mapbtn');if(m){e.preventDefault();openMap(m.dataset.map||undefined);return}
 if(e.target.closest('#rclose')){closeMap();return}
 const sg=e.target.closest('#routes [data-m]');if(sg){mapMode=sg.dataset.m;renderMap(mapTgt);const t=RO.querySelector('.rt.tg')||RO.querySelector('.rt');t?.scrollIntoView({block:'center'});gpFocus(RO.querySelector(`[data-m="${mapMode}"]`));return}
 const a=e.target.closest('#routes a.rt');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();RO.hidden=true;go(a.href)}
});
/* teclado: M abre/cierra el mapa; con el mapa abierto, flechas, Enter y Esc actúan dentro de él */
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key;let used=true;
 if(mapOpen()){
  if(k==='Escape'||k==='Backspace'||k==='m'||k==='M')closeMap();
  else if(k==='ArrowUp'||k==='ArrowDown')detailStep(k==='ArrowUp'?-1:1,RO);
  else if(k==='Enter'||k===' ')used=false; /* el enlace con el foco se abre solo */
 }else if(k==='m'||k==='M')openMap();else used=false;
 if(used){e.preventDefault();e.stopImmediatePropagation()}
},true);

/* mando (Gamepad API, distribución estándar: Xbox, PlayStation, Switch Pro...)
   cruceta o stick izquierdo: moverse · A: aceptar · B: atrás · LB/RB: área (o hoguera, en la ficha) anterior/siguiente
   stick derecho: desplazar · Y: cargar el vídeo · Start: música · View/Select: idioma */
const key=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
const gpOn=()=>document.documentElement.classList.add('gp');
addEventListener('pointerdown',()=>document.documentElement.classList.remove('gp'),true);
/* en la ficha, arriba/abajo va de enlace en enlace por lo que se ve y, si no hay más, desplaza el texto */
function detailStep(dir,d=$('detail')){
 const r=d.getBoundingClientRect(),f=[...d.querySelectorAll('a[href],button')].filter(x=>x.offsetParent);
 const vis=f.filter(x=>{const b=x.getBoundingClientRect();return b.top>=r.top-2&&b.bottom<=r.bottom+2});
 const cur=document.activeElement,n=vis.includes(cur)?f[f.indexOf(cur)+dir]:(dir>0?vis[0]:vis[vis.length-1]);
 if(n&&vis.includes(n))gpFocus(n);else d.scrollBy({top:dir*d.clientHeight*.45,behavior:'smooth'});
}
/* el elemento elegido en la ficha se marca con .gpf (no depende de que la ventana tenga el foco) */
const gpFocus=el=>{document.querySelector('.gpf')?.classList.remove('gpf');if(!el)return;el.focus({preventScroll:true});el.classList.add('gpf')};
document.addEventListener('focusin',e=>{if($('detail').contains(e.target)||$('routes').contains(e.target))gpFocus(e.target)});
const GP={a:0,b:1,x:2,y:3,lb:4,rb:5,view:8,start:9,up:12,down:13,left:14,right:15};
let prev={},held={},gpLoop=0;
function press(b){
 gpOn();if(!playing&&!muted)play();
 if(mapOpen()){
  if(b==='up'||b==='down')detailStep(b==='up'?-1:1,RO);
  else if(b==='a'){const x=document.activeElement;if(x&&RO.contains(x))x.click()}
  else if(b==='b'||b==='x')closeMap();
  return;
 }
 if(b==='x'){openMap();return}
 const open=!$('detail').hidden;
 if(b==='up'||b==='down'){if(open)detailStep(b==='up'?-1:1);else key(b==='up'?'ArrowUp':'ArrowDown')}
 else if(b==='left'||b==='right')key(b==='left'?'ArrowLeft':'ArrowRight');
 else if(b==='a'){if(open){const x=document.activeElement;if(x&&$('detail').contains(x))x.click()}else key('Enter')}
 else if(b==='b')key('Escape');
 else if(b==='lb'||b==='rb'){const dir=b==='lb'?-1:1;if(open)pn(dir<0?0:1);else{focus='grid';setArea(ai+dir);T(ai).focus({preventScroll:true})}}
 else if(b==='y'){if(open)$('detail').querySelector('[data-yt]')?.click()}
 else if(b==='start')$('play').click();
 else if(b==='view'){const l=document.querySelector('.langs a:not([aria-current])');if(l)location.href=l.href}
}
function poll(t){
 const g=[...(navigator.getGamepads?.()||[])].find(x=>x&&x.connected);
 if(!g){gpLoop=0;return}
 const ax=g.axes,btn=i=>!!g.buttons[i]?.pressed;
 const now={};for(const[n,i]of Object.entries(GP))now[n]=btn(i);
 now.left||=ax[0]<-.55;now.right||=ax[0]>.55;now.up||=ax[1]<-.55;now.down||=ax[1]>.55;
 for(const n in now){
  if(now[n]&&!prev[n]){press(n);held[n]=t+380}
  else if(now[n]&&['up','down','left','right'].includes(n)&&t>=held[n]){press(n);held[n]=t+120}
 }
 prev=now;
 const ry=ax[3]||0;if(Math.abs(ry)>.2){gpOn();(mapOpen()?RO:$('detail').hidden?$('gridwrap'):$('detail')).scrollBy({top:ry*18})}
 gpLoop=requestAnimationFrame(poll);
}
const startGp=()=>{if(!gpLoop)gpLoop=requestAnimationFrame(poll)};
addEventListener('gamepadconnected',startGp);
if([...(navigator.getGamepads?.()||[])].some(Boolean))startGp();
(window.requestIdleCallback||setTimeout)(()=>fetch(`/${lang}/details.json`).then(r=>r.json()).then(j=>details=j).catch(()=>{}));
tiles.forEach((t,i)=>t.addEventListener('focus',()=>{if(ai!==i&&focus==='grid')setArea(i)}));
bfs; fromPath();

/* música: /majula.mp3 en bucle; los navegadores exigen un gesto del usuario, así que arranca con el primer clic o tecla */
const aud=$('aud');aud.loop=true;aud.volume=.6;let playing=false,muted=false;
try{muted=localStorage.getItem('ds2-muted')==='1'}catch{}
async function play(){try{await aud.play();playing=true}catch{playing=false}ui()}
function stop(){aud.pause();playing=false;ui()}
function ui(){$('play').textContent=playing?L.pause:L.play;$('play').setAttribute('aria-pressed',playing);$('mute').textContent=muted?L.unmute:L.mute;$('mute').setAttribute('aria-pressed',muted);aud.muted=muted}
$('play').onclick=e=>{e.stopPropagation();playing?stop():play()};
$('mute').onclick=()=>{muted=!muted;try{localStorage.setItem('ds2-muted',muted?'1':'0')}catch{}ui()};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;stop();aud.src=URL.createObjectURL(f);$('note').textContent=L.playing+f.name;play()};
const first=e=>{if(e.target.closest?.('#play,#mute,label.ctl'))return;removeEventListener('pointerdown',first,true);removeEventListener('keydown',first,true);if(!playing&&!muted)play()};
addEventListener('pointerdown',first,true);addEventListener('keydown',first,true);
ui();

/* brasas */
const cv=$('embers'),cx=cv.getContext('2d');let P=[];
const size=()=>{cv.width=innerWidth;cv.height=innerHeight};size();addEventListener('resize',size);
const spawn=()=>({x:Math.random()*cv.width,y:cv.height+10,vx:(Math.random()-.5)*.4,vy:-(.4+Math.random()*1.1),r:.6+Math.random()*2,l:0,m:300+Math.random()*400});
for(let i=0;i<70;i++){const p=spawn();p.y=Math.random()*cv.height;P.push(p)}
(function loop(){cx.clearRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';
 for(const p of P){p.x+=p.vx+Math.sin((p.l+p.x)/40)*.3;p.y+=p.vy;p.l++;const a=Math.max(0,1-p.l/p.m);cx.fillStyle=`rgba(255,${140+Math.random()*60|0},60,${a})`;cx.shadowColor='#ff9a3c';cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();if(p.l>p.m||p.y<-10)Object.assign(p,spawn())}
 requestAnimationFrame(loop)})();
})();
