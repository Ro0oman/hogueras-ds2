(()=>{
const $=id=>document.getElementById(id);
const root=$('app');if(!root)return;
const L=JSON.parse(root.dataset.ui);
let ai=0,bi=-1,focus='grid';
const tiles=[...document.querySelectorAll('.tile')];
const strips=[...document.querySelectorAll('.strip')];
const T=i=>tiles[i];

const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>()=>((seed=Math.imul(seed^seed>>>15,seed|1)+0x6D2B79F5|0)>>>0)/4294967296;
/* paisaje generado: cielo, luz, siluetas por capas y niebla; mismo resultado para el mismo nombre */
function thumb(name,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),r=rng(hash(name));
 const pal=[[205,35],[30,70],[45,60],[120,35],[260,25],[15,65],[190,45],[90,40]][Math.floor(r()*8)],hue=pal[0],sat=pal[1],day=r()<.55;
 const sky=x.createLinearGradient(0,0,0,h);sky.addColorStop(0,`hsl(${hue},${sat}%,${day?55:14}%)`);sky.addColorStop(.6,`hsl(${hue+15},${sat}%,${day?72:30}%)`);sky.addColorStop(1,`hsl(${hue},${sat-10}%,${day?40:10}%)`);x.fillStyle=sky;x.fillRect(0,0,w,h);
 const lx=w*(.15+r()*.7),ly=h*(.2+r()*.3),g=x.createRadialGradient(lx,ly,0,lx,ly,w*.5);g.addColorStop(0,`hsla(${hue+30},90%,85%,.9)`);g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let L=0;L<4;L++){const base=h*(.45+L*.13),amp=h*(.18-L*.03),li=(day?45:12)-L*(day?10:3);x.fillStyle=`hsl(${hue+20*L},${sat-5}%,${Math.max(3,li)}%)`;x.beginPath();x.moveTo(0,h);let y=base;
  for(let px=0;px<=w;px+=w/24){y+= (r()-.5)*amp*.6;y=Math.min(h,Math.max(base-amp,y));if(r()<.08){x.lineTo(px,y-amp*1.4);x.lineTo(px+w/60,y-amp*1.4)}x.lineTo(px,y)}x.lineTo(w,h);x.fill()}
 const f=x.createLinearGradient(0,h*.5,0,h);f.addColorStop(0,'transparent');f.addColorStop(1,`hsla(${hue},30%,${day?70:25}%,.35)`);x.fillStyle=f;x.fillRect(0,0,w,h);
 const v=x.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.7);v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=v;x.fillRect(0,0,w,h);
 return c.toDataURL('image/webp',.85)}

const paint=(el,key,w,h,l)=>{if(el.dataset.img)el.style.backgroundImage=`url(${el.dataset.img})`;else el.style.backgroundImage=`url(${thumb(key,w,h,l)})`};
tiles.forEach(t=>paint(t,'A:'+t.dataset.id,320,180,false));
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
 thumb();
}
/* barra de desplazamiento: pista entre las flechas (6% arriba y abajo) */
function thumb(){
 const gw=$('gridwrap'),th=$('thumb'),H=th.parentNode.clientHeight,pad=H*.06,tk=H-2*pad,max=gw.scrollHeight-gw.clientHeight;
 const hh=Math.max(10,tk*gw.clientHeight/gw.scrollHeight);th.style.height=hh+'px';th.style.top=pad+(tk-hh)*(max>0?gw.scrollTop/max:0)+'px';
}
/* la rejilla se desplaza con la rueda, el dedo y las flechas doradas */
$('gridwrap').addEventListener('scroll',thumb,{passive:true});addEventListener('resize',thumb);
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
  if(!$('detail').hidden)$('close')?.focus({preventScroll:true});
 }catch{location.href=url}
}
const closeDetail=()=>{const a=T(ai).href;go(a)};

document.addEventListener('click',e=>{
 const a=e.target.closest('a.tile,a.bf,#detail a.nav');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();go(a.href)}
 if(e.target.closest('#close'))closeDetail();
 const v=e.target.closest('[data-yt]');if(v){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1';f.allow='autoplay;encrypted-media;fullscreen';f.allowFullscreen=true;f.title=v.dataset.title;v.replaceWith(f)}
});
addEventListener('popstate',()=>go(location.href,false));

document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key;let used=true;const open=!$('detail').hidden;
 if(open){if(k==='Escape'||k==='Backspace')closeDetail();else used=false}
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
aud.preload='auto';ui();

/* brasas */
const cv=$('embers'),cx=cv.getContext('2d');let P=[];
const size=()=>{cv.width=innerWidth;cv.height=innerHeight};size();addEventListener('resize',size);
const spawn=()=>({x:Math.random()*cv.width,y:cv.height+10,vx:(Math.random()-.5)*.4,vy:-(.4+Math.random()*1.1),r:.6+Math.random()*2,l:0,m:300+Math.random()*400});
for(let i=0;i<70;i++){const p=spawn();p.y=Math.random()*cv.height;P.push(p)}
(function loop(){cx.clearRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';
 for(const p of P){p.x+=p.vx+Math.sin((p.l+p.x)/40)*.3;p.y+=p.vy;p.l++;const a=Math.max(0,1-p.l/p.m);cx.fillStyle=`rgba(255,${140+Math.random()*60|0},60,${a})`;cx.shadowColor='#ff9a3c';cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();if(p.l>p.m||p.y<-10)Object.assign(p,spawn())}
 requestAnimationFrame(loop)})();
})();
