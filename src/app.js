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
 const d=$('detail');if(d)d.hidden=b<0;
 show();
}

/* navegación sin recarga: se pide la página de destino y se cambia solo el detalle */
async function go(url,push=true){
 try{
  const r=await fetch(url);if(!r.ok)throw 0;
  const doc=new DOMParser().parseFromString(await r.text(),'text/html');
  document.title=doc.title;
  for(const s of['meta[name=description]','link[rel=canonical]','meta[property="og:title"]','meta[property="og:description"]','meta[property="og:url"]']){const n=document.querySelector(s),m=doc.querySelector(s);if(n&&m)n.replaceWith(m.cloneNode(true))}
  $('detail').innerHTML=doc.getElementById('detail').innerHTML;
  document.querySelectorAll('.langs a').forEach((a,i)=>a.href=doc.querySelectorAll('.langs a')[i].href);
  if(push)history.pushState(null,'',url);
  fromPath();
  if(!$('detail').hidden)gpFocus($('close'));
 }catch{location.href=url}
}
/* al cerrar la ficha se vuelve a la fila de hogueras, con la misma hoguera elegida (como B en el juego) */
const closeDetail=async()=>{const keep=bi;await go(T(ai).href);if(keep>=0&&bfs()[keep]){focus='strip';bi=keep;show();bfs()[bi].focus({preventScroll:true})}else T(ai).focus({preventScroll:true})};
/* hoguera anterior (0) o siguiente (1) desde la ficha */
const pn=i=>{const a=$('detail').querySelectorAll('.pn > *')[i];if(a?.href)go(a.href)};

document.addEventListener('click',e=>{
 const a=e.target.closest('a.tile,a.bf,#detail a.nav');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();go(a.href)}
 if(e.target.closest('#close'))closeDetail();
 const v=e.target.closest('[data-yt]');if(v){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1';f.allow='autoplay;encrypted-media;fullscreen';f.allowFullscreen=true;f.title=v.dataset.title;v.replaceWith(f)}
});
addEventListener('popstate',()=>go(location.href,false));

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
/* mando (Gamepad API, distribución estándar: Xbox, PlayStation, Switch Pro...)
   cruceta o stick izquierdo: moverse · A: aceptar · B: atrás · LB/RB: área (o hoguera, en la ficha) anterior/siguiente
   stick derecho: desplazar · Y: cargar el vídeo · Start: música · View/Select: idioma */
const key=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
const gpOn=()=>document.documentElement.classList.add('gp');
addEventListener('pointerdown',()=>document.documentElement.classList.remove('gp'),true);
/* en la ficha, arriba/abajo va de enlace en enlace por lo que se ve y, si no hay más, desplaza el texto */
function detailStep(dir){
 const d=$('detail'),r=d.getBoundingClientRect(),f=[...d.querySelectorAll('a[href],button')].filter(x=>x.offsetParent);
 const vis=f.filter(x=>{const b=x.getBoundingClientRect();return b.top>=r.top-2&&b.bottom<=r.bottom+2});
 const cur=document.activeElement,n=vis.includes(cur)?f[f.indexOf(cur)+dir]:(dir>0?vis[0]:vis[vis.length-1]);
 if(n&&vis.includes(n))gpFocus(n);else d.scrollBy({top:dir*d.clientHeight*.45,behavior:'smooth'});
}
/* el elemento elegido en la ficha se marca con .gpf (no depende de que la ventana tenga el foco) */
const gpFocus=el=>{document.querySelector('.gpf')?.classList.remove('gpf');if(!el)return;el.focus({preventScroll:true});el.classList.add('gpf')};
document.addEventListener('focusin',e=>{if($('detail').contains(e.target))gpFocus(e.target)});
const GP={a:0,b:1,y:3,lb:4,rb:5,view:8,start:9,up:12,down:13,left:14,right:15};
let prev={},held={},gpLoop=0;
function press(b){
 gpOn();if(!playing&&!muted)play();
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
 const ry=ax[3]||0;if(Math.abs(ry)>.2){gpOn();($('detail').hidden?$('gridwrap'):$('detail')).scrollBy({top:ry*18})}
 gpLoop=requestAnimationFrame(poll);
}
const startGp=()=>{if(!gpLoop)gpLoop=requestAnimationFrame(poll)};
addEventListener('gamepadconnected',startGp);
if([...(navigator.getGamepads?.()||[])].some(Boolean))startGp();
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
