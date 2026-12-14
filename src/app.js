(()=>{
const $=id=>document.getElementById(id);
const root=$('app');if(!root)return;
const L=JSON.parse(root.dataset.ui),lang=document.documentElement.lang;
const touch=matchMedia('(hover:none)').matches,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const tiles=[...document.querySelectorAll('.tile')],strips=[...document.querySelectorAll('.strip')];
const det=$('detail'),sheet=$('sheet');
let ai=0,bi=-1,focus='grid',details=null,opener=null;
const bfs=()=>[...strips[ai].querySelectorAll('a.bf')];
tiles.forEach(t=>{if(t.dataset.img)t.style.backgroundImage=`url(${t.dataset.img})`});
document.querySelectorAll('a.bf[data-img]').forEach(b=>b.style.backgroundImage=`url(${b.dataset.img})`);
const cols=()=>getComputedStyle($('grid')).gridTemplateColumns.split(' ').length;

function setMeta(title,desc,url){
 document.title=title;
 const m=document.querySelector('meta[name=description]');if(m)m.content=desc;
 for(const [s,v] of[['meta[property="og:title"]',title],['meta[property="og:description"]',desc],['meta[property="og:url"]',url],['link[rel=canonical]',url]]){const n=document.querySelector(s);if(n)n[n.tagName==='LINK'?'href':'content']=v}
 document.querySelectorAll('.langs a').forEach(a=>{const o=a.hreflang;a.href=a.href.replace(/^(https?:\/\/[^/]+)?\/[a-z]{2}\//,(_,h)=>(h||'')+'/'+o+'/')});
}
function show(){
 const a=tiles[ai];
 tiles.forEach((t,i)=>{t.classList.toggle('sel',i===ai);t.setAttribute('aria-current',i===ai)});
 strips.forEach((s,i)=>s.hidden=i!==ai);
 bfs().forEach((b,i)=>b.classList.toggle('sel',focus==='strip'&&i===bi));
 $('btitle').textContent=(focus==='strip'&&bfs()[bi]?.dataset.name)||L.home;
 $('bonfire').textContent=a.dataset.name;
 $('prompt').textContent=focus==='strip'?(touch?L.tapBonfire:L.selectBonfire):(touch?L.tapArea:L.selectArea);
}
const reveal=el=>el?.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduce?'auto':'smooth'});
function pickArea(i,{url=false}={}){
 ai=(i+tiles.length)%tiles.length;bi=-1;focus='grid';show();reveal(tiles[ai]);
 if(url){const t=tiles[ai];history.replaceState(null,'',t.href);setMeta(t.dataset.title,t.dataset.desc,t.href)}
}

/* ficha de hoguera: panel que entra/sale; el contenido sale de details.json (instantáneo) o de la propia página */
async function html(path){
 if(details?.[path])return details[path];
 try{const doc=new DOMParser().parseFromString(await(await fetch(path)).text(),'text/html');
  return{t:doc.title,d:doc.querySelector('meta[name=description]')?.content||'',h:doc.getElementById('sheet').innerHTML}}catch{return null}
}
function lock(on){document.documentElement.classList.toggle('locked',on)}
async function openBonfire(path,mode){
 const d=await html(path);if(!d){location.href=path;return}
 const was=det.classList.contains('open');
 sheet.innerHTML=d.h;det.setAttribute('aria-label',(sheet.querySelector('h1')||{}).textContent||'');
 det.inert=false;det.classList.add('open');lock(true);sheet.scrollTop=0;
 if(was&&!reduce)sheet.animate([{opacity:0,transform:'translateX(14px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
 const url=new URL(path,location.href).href;
 if(mode==='push')history.pushState({d:1},'',url);else if(mode==='replace')history.replaceState({d:1},'',url);
 setMeta(d.t,d.d,url);
 sheet.querySelector('#close').focus({preventScroll:true});
}
function hide(){
 det.classList.remove('open');lock(false);
 setTimeout(()=>{if(!det.classList.contains('open'))det.inert=true},260);
 const t=tiles[ai];setMeta(t.dataset.title,t.dataset.desc,t.href);
 (bfs()[bi]||tiles[ai])?.focus({preventScroll:true});
}
function closeDetail(){
 if(history.state?.d){history.back();return}
 history.replaceState(null,'',tiles[ai].href);hide();
}
/* estado desde la URL (inicio y atrás/adelante) */
async function sync(){
 const p=location.pathname.split('/').filter(Boolean);
 const i=tiles.findIndex(t=>t.dataset.slug===p[1]);ai=i<0?Math.max(0,tiles.findIndex(t=>t.dataset.slug==='majula')):i;
 bi=p[2]?bfs().findIndex(x=>x.dataset.slug===p[2]):-1;focus=bi>=0?'strip':'grid';show();
 if(bi>=0)await openBonfire(location.pathname,'none');else if(det.classList.contains('open'))hide();
}
addEventListener('popstate',sync);

document.addEventListener('click',e=>{
 const m=e.metaKey||e.ctrlKey||e.shiftKey||e.button;
 const t=e.target.closest('a.tile');if(t&&!m){e.preventDefault();pickArea(tiles.indexOf(t),{url:true});return}
 const b=e.target.closest('a.bf');if(b&&!m){e.preventDefault();focus='strip';bi=bfs().indexOf(b);show();openBonfire(b.getAttribute('href'),'push');return}
 const n=e.target.closest('#sheet a.nav');if(n&&!m){e.preventDefault();const h=n.getAttribute('href');
  if(h.split('/').filter(Boolean).length>=3){const p=h.split('/').filter(Boolean);ai=tiles.findIndex(x=>x.dataset.slug===p[1]);bi=bfs().findIndex(x=>x.dataset.slug===p[2]);focus='strip';show();reveal(bfs()[bi]);openBonfire(h,'replace')}
  else{const i=tiles.findIndex(x=>x.getAttribute('href')===h);if(i>=0){ai=i;bi=-1;focus='grid';show()}history.replaceState(null,'',h);hide()}return}
 if(e.target.closest('#close')||e.target===det)closeDetail();
 const k=e.target.closest('[data-act]');if(k)key(k.dataset.act==='ok'?'Enter':'Escape');
 const v=e.target.closest('[data-yt]');if(v){const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1';f.allow='autoplay;encrypted-media;fullscreen';f.allowFullscreen=true;f.title=v.dataset.title;v.replaceWith(f)}
});
/* nombre de la hoguera en la barra al pasar el ratón */
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('a.bf');if(b)$('btitle').textContent=b.dataset.name});
document.addEventListener('pointerout',e=>{if(e.target.closest('a.bf'))show()});

/* teclado: flechas, Enter, Esc; dentro de la ficha ←/→ cambian de hoguera */
function key(k){
 if(det.classList.contains('open')){
  if(k==='Escape'||k==='Backspace')closeDetail();
  else if(k==='ArrowLeft'||k==='ArrowRight'){const a=sheet.querySelector('.dnav .'+(k==='ArrowLeft'?'prev':'next')+'[href]');a?.click()}
  else return false;return true}
 if(focus==='grid'){const c=cols(),n=tiles.length;
  if(k==='ArrowRight')pickArea(ai+1);else if(k==='ArrowLeft')pickArea(ai-1);
  else if(k==='ArrowDown')pickArea(Math.min(ai+c,n-1));else if(k==='ArrowUp')pickArea(Math.max(ai-c,0));
  else if(k==='Enter'||k===' '){if(!bfs().length)return true;focus='strip';bi=0;show();bfs()[0].focus({preventScroll:true});reveal(bfs()[0]);return true}
  else return false;
  tiles[ai].focus({preventScroll:true});return true}
 const n=bfs().length;
 if(k==='ArrowRight')bi=(bi+1)%n;else if(k==='ArrowLeft')bi=(bi-1+n)%n;
 else if(k==='Enter'||k===' '){bfs()[bi].click();return true}
 else if(k==='Escape'||k==='Backspace'||k==='ArrowUp'){focus='grid';bi=-1;show();tiles[ai].focus({preventScroll:true});return true}
 else return false;
 show();bfs()[bi].focus({preventScroll:true});reveal(bfs()[bi]);return true;
}
document.addEventListener('keydown',e=>{
 if(['INPUT','IFRAME'].includes(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.closest('button,a')&&(e.key==='Enter'||e.key===' ')&&!e.target.closest('.tile,.bf'))return;
 if(key(e.key))e.preventDefault();
});
tiles.forEach((t,i)=>t.addEventListener('focus',()=>{if(ai!==i&&focus==='grid'&&!det.classList.contains('open'))pickArea(i)}));
if(det.classList.contains('open')){lock(true);sheet.querySelector('#close')?.focus({preventScroll:true})}
sync();
/* precarga las fichas cuando el navegador está libre */
(window.requestIdleCallback||setTimeout)(()=>fetch(`/${lang}/details.json`).then(r=>r.json()).then(j=>details=j).catch(()=>{}));

/* música: /majula.mp3 si existe; si no, melodía provisional */
const aud=$('aud');let ctx=null,master=null,timer=null,playing=false,muted=false,useFile=true;
try{muted=localStorage.getItem('ds2-muted')==='1'}catch{}
function synthStart(){
 ctx??=new(window.AudioContext||window.webkitAudioContext)();master??=ctx.createGain();master.gain.value=muted?0:.18;master.connect(ctx.destination);ctx.resume();
 const prog=[[57,60,64,69],[53,57,60,65],[55,59,62,67],[52,56,59,64]];let step=0;
 const note=(m,t,d,v)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=440*2**((m-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.05)};
 const tick=()=>{const t=ctx.currentTime+.05,ch=prog[Math.floor(step/8)%4],i=step%8;note(ch[[0,1,2,3,2,1,2,3][i]]+12,t,2.2,.35);if(i===0)note(ch[0]-12,t,4,.4);step++};
 tick();timer=setInterval(tick,420)}
const synthStop=()=>{clearInterval(timer);timer=null};
async function play(){if(useFile){try{await aud.play()}catch{useFile=false}}if(!useFile&&!timer)synthStart();playing=true;ui()}
function stop(){aud.pause();synthStop();playing=false;ui()}
function ui(){$('play').textContent=playing?L.pause:L.play;$('play').setAttribute('aria-pressed',playing);$('mute').textContent=muted?L.unmute:L.mute;$('mute').setAttribute('aria-pressed',muted);aud.muted=muted;if(master)master.gain.value=muted?0:.18}
$('play').onclick=()=>playing?stop():play();
$('mute').onclick=()=>{muted=!muted;try{localStorage.setItem('ds2-muted',muted?'1':'0')}catch{}ui()};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;stop();aud.src=URL.createObjectURL(f);useFile=true;$('note').textContent=L.playing+f.name;play()};
aud.addEventListener('error',()=>{if(!aud.src.startsWith('blob:'))useFile=false});ui();

/* brasas: sprite precalculado, pocas partículas y en pausa si la pestaña no se ve */
if(!reduce){
 const cv=$('embers'),cx=cv.getContext('2d'),N=touch?22:45;
 const sp=document.createElement('canvas');sp.width=sp.height=24;const sx=sp.getContext('2d'),g=sx.createRadialGradient(12,12,0,12,12,12);g.addColorStop(0,'rgba(255,190,90,1)');g.addColorStop(.35,'rgba(255,130,40,.55)');g.addColorStop(1,'rgba(255,100,20,0)');sx.fillStyle=g;sx.fillRect(0,0,24,24);
 const size=()=>{cv.width=innerWidth;cv.height=innerHeight};size();addEventListener('resize',size);
 const sp0=()=>({x:Math.random()*cv.width,y:cv.height+10,vx:(Math.random()-.5)*.4,vy:-(.4+Math.random()*1.1),r:4+Math.random()*7,l:0,m:300+Math.random()*400});
 const P=Array.from({length:N},()=>{const p=sp0();p.y=Math.random()*cv.height;return p});
 (function loop(){if(!document.hidden){cx.clearRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';
  for(const p of P){p.x+=p.vx+Math.sin((p.l+p.x)/40)*.3;p.y+=p.vy;p.l++;cx.globalAlpha=Math.max(0,1-p.l/p.m);cx.drawImage(sp,p.x-p.r,p.y-p.r,p.r*2,p.r*2);if(p.l>p.m||p.y<-10)Object.assign(p,sp0())}}
  requestAnimationFrame(loop)})();
}
})();
