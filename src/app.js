(()=>{
const $=id=>document.getElementById(id);
const root=$('app');if(!root)return;
const L=JSON.parse(root.dataset.ui);
let ai=0,bi=-1,focus='grid';
const tiles=[...document.querySelectorAll('.tile')];
const strips=[...document.querySelectorAll('.strip')];
const T=i=>tiles[i];

/* miniaturas procedurales (losas oscuras con motas) mientras no haya capturas propias */
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>()=>((seed=Math.imul(seed^seed>>>15,seed|1)+0x6D2B79F5|0)>>>0)/4294967296;
function thumb(name,w,h,light){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),r=rng(hash(name)),hue=Math.floor(r()*360);
 x.fillStyle=light?`hsl(${hue},12%,26%)`:'#0d0e10';x.fillRect(0,0,w,h);
 for(let i=0;i<w*h/6;i++){const v=r()*(light?40:22);x.fillStyle=`rgba(${v},${v},${v+3},.5)`;x.fillRect(r()*w,r()*h,1.5,1.5)}
 if(light){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,`hsla(${hue},20%,70%,.35)`);g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.fillRect(0,0,w,h)}
 const n=light?0:60+r()*120;for(let i=0;i<n;i++){const s=r()*2.2;x.fillStyle=`hsla(${r()<.6?40:hue},${30+r()*50}%,${50+r()*45}%,${.3+r()*.7})`;x.fillRect(w*(.2+r()*.6)+(r()-.5)*w*.3,h*(.25+r()*.5),s,s)}
 const v=x.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.7);v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(0,0,0,.75)');x.fillStyle=v;x.fillRect(0,0,w,h);
 return c.toDataURL('image/webp',.8)}
const paint=(el,key,w,h,l)=>{if(el.dataset.img)el.style.backgroundImage=`url(${el.dataset.img})`;else el.style.backgroundImage=`url(${thumb(key,w,h,l)})`};
tiles.forEach(t=>paint(t,'A:'+t.dataset.id,320,180,false));
document.querySelectorAll('a.bf').forEach(b=>paint(b,'B:'+b.dataset.id,260,130,true));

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
 const el=focus==='strip'?bfs()[bi]:a;el?.scrollIntoView({block:'nearest',inline:'nearest'});
}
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
  else if(k==='ArrowDown')setArea(Math.min(ai+(innerWidth>700?4:2),tiles.length-1));else if(k==='ArrowUp')setArea(Math.max(ai-(innerWidth>700?4:2),0));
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

/* brasas */
const cv=$('embers'),cx=cv.getContext('2d');let P=[];
const size=()=>{cv.width=innerWidth;cv.height=innerHeight};size();addEventListener('resize',size);
const spawn=()=>({x:Math.random()*cv.width,y:cv.height+10,vx:(Math.random()-.5)*.4,vy:-(.4+Math.random()*1.1),r:.6+Math.random()*2,l:0,m:300+Math.random()*400});
for(let i=0;i<70;i++){const p=spawn();p.y=Math.random()*cv.height;P.push(p)}
(function loop(){cx.clearRect(0,0,cv.width,cv.height);cx.globalCompositeOperation='lighter';
 for(const p of P){p.x+=p.vx+Math.sin((p.l+p.x)/40)*.3;p.y+=p.vy;p.l++;const a=Math.max(0,1-p.l/p.m);cx.fillStyle=`rgba(255,${140+Math.random()*60|0},60,${a})`;cx.shadowColor='#ff9a3c';cx.shadowBlur=8;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();if(p.l>p.m||p.y<-10)Object.assign(p,spawn())}
 requestAnimationFrame(loop)})();
})();
