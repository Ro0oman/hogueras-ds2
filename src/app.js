(()=>{
const $=id=>document.getElementById(id);
const root=$('app');if(!root)return;
const L=JSON.parse(root.dataset.ui);
let ai=0,bi=-1,focus='grid';
const tiles=[...document.querySelectorAll('.tile')];
const strips=[...document.querySelectorAll('.strip')];
const T=i=>tiles[i];
/* ===== estadísticas sin cookies (Umami propio): eventos con propiedades, nada personal =====
   input = cómo se usa (mouse, touch, keyboard, gamepad); via = de dónde viene la acción */
let inp='',via='';const seenInp={};
/* ids neutros al idioma (los mismos en /es/ y /en/), para poder cruzar y sumar */
const pathInfo=()=>{const p=location.pathname.split('/').filter(Boolean);const b=p[2]&&document.querySelector(`a.bf[href="${location.pathname}"]`)?.dataset.id;const t=p[1]&&document.querySelector(`a.tile[href="/${p[0]}/${p[1]}/"]`)?.dataset.id;return{lang:p[0]||'',area:b?b.split('--')[0]:(t||''),bonfire:b||''}};
const tr=(n,d)=>{try{window.umami?.track(n,{input:inp||'unknown',...d})}catch{}};
const setInp=v=>{inp=v;via=v;if(!seenInp[v]){seenInp[v]=1;tr('input-first',{type:v})}};
addEventListener('pointerdown',e=>{inp=e.pointerType==='touch'?'touch':'mouse'},true);
addEventListener('keydown',e=>{if(e.isTrusted)setInp('keyboard')},true);
document.addEventListener('click',e=>{
 const t=e.target;if(!t.closest)return;
 via=t.closest('#mapb')?'topbar':t.closest('#routes')?'map':t.closest('.pn')?'prev-next':t.closest('.chain')?'route':t.closest('.bf')?'strip':t.closest('.tile')?'grid':t.closest('#detail')?'detail':'other';
 const a=t.closest('a[href]');
 if(a&&/^https?:/.test(a.href)&&a.host!==location.host){const h=a.host;tr('outbound',{kind:/youtu/.test(h)?(a.classList.contains('vthumb')?'youtube-search':'youtube'):/fextralife/.test(h)?'wiki':'other',host:h,...pathInfo()})}
 const lg=t.closest('.langs a');if(lg&&!lg.hasAttribute('aria-current'))tr('lang-switch',{to:lg.hreflang||lg.textContent.trim().toLowerCase()});
 if(t.closest('#menub')&&!$('top').classList.contains('open'))tr('menu-open');
},true);
/* calidad real que ven los visitantes y errores de JavaScript */
{
 let lcp=0,cls=0,sent=0,errN=0;
 try{new PerformanceObserver(l=>{const x=l.getEntries();lcp=x[x.length-1].startTime}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(l=>{for(const x of l.getEntries())if(!x.hadRecentInput)cls+=x.value}).observe({type:'layout-shift',buffered:true})}catch{}
 const send=()=>{if(sent||!lcp)return;sent=1;const n=performance.getEntriesByType('navigation')[0];tr('web-vitals',{lcp:Math.round(lcp),cls:+cls.toFixed(3),ttfb:Math.round(n?.responseStart||0),load:Math.round(n?.loadEventEnd||0),kind:$('detail').hidden?'list':'bonfire'})};
 addEventListener('load',()=>setTimeout(send,4000));addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')send()});
 addEventListener('error',e=>{if(errN++<3)tr('js-error',{msg:String(e.message).slice(0,80),src:String(e.filename||'').split('/').pop().slice(0,40),line:e.lineno})});
 addEventListener('unhandledrejection',e=>{if(errN++<3)tr('js-error',{msg:String(e.reason?.message||e.reason).slice(0,80),src:'promise'})});
}
/* Mi partida: hogueras encendidas, guardadas solo en este navegador (localStorage ds2-lit).
   Sin nada marcado todo se ve normal; con alguna marcada, las áreas sin hogueras encendidas
   se oscurecen como en el juego y el contador pasa a «encendidas/77» */
let LIT=new Set();try{LIT=new Set(JSON.parse(localStorage.getItem('ds2-lit')||'[]'))}catch{}
const TOTAL=document.querySelectorAll('a.bf').length;
const saveLit=()=>{try{localStorage.setItem('ds2-lit',JSON.stringify([...LIT]))}catch{}};
function syncLit(){
 const on=LIT.size>0;document.documentElement.classList.toggle('prog',on);
 document.querySelectorAll('a.bf').forEach(b=>b.classList.toggle('lit',LIT.has(b.dataset.id)));
 tiles.forEach((t,i)=>t.classList.toggle('dark',on&&![...(strips[i]?.querySelectorAll('.bf')||[])].some(b=>LIT.has(b.dataset.id))));
 const n=$('litn');if(n)n.textContent=on?`${LIT.size}/${TOTAL}`:TOTAL;
 document.querySelectorAll('.litbtn').forEach(b=>{const v=LIT.has(b.dataset.lit);b.setAttribute('aria-pressed',v);b.textContent=v?L.lit:L.markLit});
 document.querySelectorAll('#detail .chain li[data-id],#routes .rt[data-id]').forEach(x=>x.classList.toggle('lit',LIT.has(x.dataset.id)));
 const rp=$('resetp');if(rp)rp.hidden=!on;
}
addEventListener('load',()=>{
 let ref='direct';try{if(document.referrer){const h=new URL(document.referrer).host;ref=h===location.host?'internal':h.replace(/^www\./,'')}}catch{}
 if(!$('detail').hidden)tr('landing',{...pathInfo(),ref,kind:'bonfire'});else if(pathInfo().area)tr('landing',{...pathInfo(),ref,kind:'area'});
 if(LIT.size)tr('progress-loaded',{count:LIT.size});
});
function toggleLit(id){if(!id)return;const on=!LIT.has(id);on?LIT.add(id):LIT.delete(id);saveLit();syncLit();document.dispatchEvent(new Event('partida'));tr(on?'bonfire-lit':'bonfire-unlit',{bonfire:id,count:LIT.size});if(on&&(LIT.size%10===0||LIT.size===TOTAL))tr('progress-milestone',{count:LIT.size})}
addEventListener('storage',e=>{if(e.key==='ds2-lit'){try{LIT=new Set(JSON.parse(e.newValue||'[]'))}catch{}syncLit()}});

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
 thumb();paintVisible();syncLit();
}
/* barra de desplazamiento: pista entre las flechas (6% arriba y abajo) */
function thumb(){
 const gw=$('gridwrap'),th=$('thumb'),H=th.parentNode.clientHeight,pad=H*.06,tk=H-2*pad,max=gw.scrollHeight-gw.clientHeight;
 const hh=Math.max(10,tk*gw.clientHeight/gw.scrollHeight);th.style.height=hh+'px';th.style.top=pad+(tk-hh)*(max>0?gw.scrollTop/max:0)+'px';
}
/* la rejilla se desplaza con la rueda, el dedo y las flechas doradas */
$('gridwrap').addEventListener('scroll',()=>{thumb();paintVisible()},{passive:true});addEventListener('resize',thumb);
document.querySelectorAll('.scroll .up,.scroll .dn').forEach(b=>b.addEventListener('click',()=>{const g=$('gridwrap'),row=tiles[0].offsetHeight+8;g.scrollBy({top:b.classList.contains('up')?-row:row,behavior:'smooth'})}));
function setArea(i){const n=(i+tiles.length)%tiles.length;if(n!==ai)tr('area-select',{area:T(n).dataset.id,via});ai=n;bi=-1;show()}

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
const swapLang=x=>{if(x)document.querySelectorAll('.langs a').forEach(a=>{if(x[a.hreflang])a.href=x[a.hreflang]})};
function setMeta(title,desc,url){
 document.title=title;
 const m=document.querySelector('meta[name=description]');if(m)m.content=desc;
 for(const [q,v] of[['meta[property="og:title"]',title],['meta[property="og:description"]',desc],['meta[property="og:url"]',url],['link[rel=canonical]',url]]){const n=document.querySelector(q);if(n)n[n.tagName==='LINK'?'href':'content']=v}
}
async function go(url,mode=true){
 $('detail').removeAttribute('data-initial');
 const u=new URL(url,location.href),path=u.pathname;
 try{
  const area=tiles.find(t=>new URL(t.href).pathname===path);
  let c=details?.[path];
  if(area){c={t:area.dataset.title,d:area.dataset.desc,h:null}}
  else if(!c){
   const r=await fetch(path);if(!r.ok)throw 0;
   const doc=new DOMParser().parseFromString(await r.text(),'text/html');
   c={x:Object.fromEntries([...doc.querySelectorAll('link[rel=alternate][hreflang]')].filter(k=>k.hreflang.length===2).map(k=>[k.hreflang,new URL(k.href).pathname])),t:doc.title,d:doc.querySelector('meta[name=description]')?.content||'',h:doc.getElementById('detail')?.innerHTML||''};
  }
  const det=$('detail'),was=!det.hidden;
  if(c.h!==null)det.innerHTML=c.h;
  setMeta(c.t,c.d,u.href);swapLang(c.x);
  if(mode==='replace')history.replaceState(c.h!==null?{d:1}:null,'',u.href);else if(mode)history.pushState(c.h!==null?{d:1}:null,'',u.href);
  fromPath();
  if(c.h!==null)tr('bonfire-open',{...pathInfo(),via});else if(area)tr('area-open',{...pathInfo(),via});
  if(c.h!==null){det.scrollTop=0;if(was)det.animate([{opacity:0,transform:'translate(-50%,-50%) translateX(14px)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:200,easing:'ease-out'});gpFocus($('close'))}
 }catch{location.href=url}
}
/* al cerrar la ficha se vuelve a la fila de hogueras, con la misma hoguera elegida (como B en el juego) */
function closeDetail(){
 tr('detail-close',{bonfire:pathInfo().bonfire,via});
 const keep=bi,t=T(ai);
 if(history.state?.d){quiet=1;history.back()}else history.replaceState(null,'',t.href);
 setMeta(t.dataset.title,t.dataset.desc,t.href);swapLang(JSON.parse(t.dataset.x));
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
  if(dy>110||fast){d.style.transition='transform .18s ease-in';d.style.transform='translateY(100%)';dim.style.transition='opacity .18s';dim.style.opacity=0;setTimeout(()=>{via='swipe';closeDetail();reset()},180)}
  else{d.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';d.style.transform='';dim.style.transition='opacity .2s';dim.style.opacity='';setTimeout(reset,220)}
 };
 d.addEventListener('touchend',end);d.addEventListener('touchcancel',end);
}
/* hoguera anterior (0) o siguiente (1) desde la ficha */
const pn=i=>{const a=$('detail').querySelectorAll('.pn > *')[i];if(a?.href)go(a.href,'replace')};

let mst;document.addEventListener('input',e=>{if(e.target.id==='msearch'){mapQ=e.target.value;renderBody();clearTimeout(mst);mst=setTimeout(()=>{const q=mapQ.trim().toLowerCase().slice(0,30);if(q.length>1)tr('map-search',{q,results:RO.querySelectorAll('a.rt').length})},1200)}});
/* Mi partida y menú superior (en móvil, desplegable) */
document.addEventListener('click',e=>{
 const lb=e.target.closest('.litbtn');if(lb){toggleLit(lb.dataset.lit);return}
 if(e.target.closest('#resetp')){if(confirm(L.resetConfirm)){const n=LIT.size;LIT.clear();saveLit();syncLit();tr('progress-reset',{count:n})}return}
 const top=$('top'),mb=e.target.closest('#menub');
 if(mb){const o=top.classList.toggle('open');mb.setAttribute('aria-expanded',o);return}
 if(top.classList.contains('open')&&!e.target.closest('#tmenu')){top.classList.remove('open');$('menub').setAttribute('aria-expanded','false')}
});
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'&&$('top').classList.contains('open')){$('top').classList.remove('open');$('menub').setAttribute('aria-expanded','false');e.stopImmediatePropagation();return}
 if((e.key==='e'||e.key==='E')&&!$('detail').hidden){toggleLit($('detail').querySelector('.litbtn')?.dataset.lit);e.preventDefault()}
},true);
document.addEventListener('click',e=>{
 const a=e.target.closest('a.tile,a.bf,#detail a.nav');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();
  if(a.matches('a.tile')){const i=tiles.indexOf(a);if($('detail').hidden){focus='grid';setArea(i);history.replaceState(null,'',a.href);setMeta(a.dataset.title,a.dataset.desc,a.href);swapLang(JSON.parse(a.dataset.x))}else go(a.href,'replace')}
  else go(a.href,a.matches('a.bf')?true:'replace')}
 if(e.target.closest('#close')||e.target.id==='dim')closeDetail();
 const v=e.target.closest('[data-yt]');if(v){tr('video-play',{...pathInfo(),t:+v.dataset.t||0});if(playing)stop();const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.yt+'?autoplay=1&rel=0'+(v.dataset.t?'&start='+v.dataset.t:'');f.allow='autoplay;encrypted-media;fullscreen';f.allowFullscreen=true;f.title=v.dataset.title;(v.closest('.video')||v).classList.add('on');v.replaceWith(f)}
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
let mapMode='path',mapTgt=null,mapQ='',mapG=new Set();
const imgB=id=>`/img/hogueras/${id}.webp`,imgA=id=>`/img/areas/${id.split('--')[0]}.webp`,areaOf=id=>id.split('--')[0];
const nrm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const mtags=n=>[n.b&&`<span class="tag boss"><em>${escH(L.boss)}</em> ${escH(n.b)}</span>`,n.q&&`<span class="tag req"><em>${escH(L.req)}</em> ${escH(n.q)}</span>`,n.o&&`<span class="tag opt">${escH(L.optional)}</span>`,n.c==='b'&&`<span class="tag opt">${escH(L.toConfirm)}</span>`].filter(Boolean).join('');
const mrow=(n,cls)=>`<a class="rt${cls}" href="${n.u}" data-id="${n.id}"><img src="${n.g?imgB(n.id):imgA(n.id)}" alt="" width="72" height="44" loading="lazy" decoding="async"><span class="t"><b>${escH(n.n)}</b>${mtags(n)}</span></a>`;
const nb=n=>n+' '+(n===1?L.mapBonfire:L.mapBonfires);
const mgroups=list=>{const g=[];for(const n of list){const k=areaOf(n.id),l=g[g.length-1];if(l&&l.k===k)l.items.push(n);else g.push({k,name:n.a,items:[n]})}return g};
const mbanner=(g,extra)=>`<span class="ag" style="--bg:url(${imgA(g.items[0].id)})"><b>${escH(g.name)}</b><small>${extra}</small></span>`;
function renderBody(){
 const T=mapTgt,by={};for(const n of RD)by[n.id]=n;
 const chain=[];for(let n=by[T];n;n=by[n.p])chain.unshift(n);
 const path=new Set(chain.map(n=>n.id));let html;
 if(mapMode==='path'){
  const gs=mgroups(chain);let c=0;
  const chips=gs.map((g,i)=>`<button type="button" class="chip" data-go="g${i}"><i>${i+1}</i>${escH(g.name)}</button>`).join('');
  const boss=chain.filter(n=>n.b).length;
  html=`<p class="sum"><b>${chain.length}</b> ${escH(L.mapBonfires)} · <b>${boss}</b> ${escH(L.mapBosses)}</p><div class="chips2">${chips}</div>`+gs.map((g,i)=>`<section class="grpp" id="g${i}">${mbanner(g,nb(g.items.length))}<ol class="tl">${g.items.map(n=>{c++;return `<li><i>${c}</i>${mrow(n,n.id===T?' tg':'')}</li>`}).join('')}</ol></section>`).join('');
 }else{
  const q=nrm(mapQ.trim());const all=[...RD].sort((x,y)=>x.i-y.i);
  const gs=mgroups(all.slice().sort((x,y)=>areaOf(x.id)<areaOf(y.id)?-1:areaOf(x.id)>areaOf(y.id)?1:x.i-y.i));
  gs.sort((x,y)=>x.items[0].i-y.items[0].i);
  const out=[];
  for(const g of gs){const it=q?g.items.filter(n=>nrm(n.n+' '+n.a).includes(q)):g.items;if(!it.length)continue;
   const on=g.items.filter(n=>path.has(n.id)).length,open=q||mapG.has(g.k);
   out.push(`<section class="grpp${on?' on':''}"><button type="button" class="grp" data-g="${g.k}" aria-expanded="${!!open}">${mbanner(g,(on?on+' / ':'')+nb(g.items.length))}<s aria-hidden="true">${open?'−':'+'}</s></button>${open?`<div class="gl">${it.map(n=>mrow(n,(path.has(n.id)?' on':'')+(n.id===T?' tg':'')+(n.o?' opt':''))).join('')}</div>`:''}</section>`)}
  html=out.join('')||`<p class="sum">${escH(L.mapNone)}</p>`;
 }
 $('mbody').innerHTML=html;syncLit();
}
function renderMap(target){
 mapTgt=target;
 const seg=(m,t)=>`<button type="button" data-m="${m}" aria-pressed="${mapMode===m}">${escH(t)}</button>`;
 RO.innerHTML=`<div class="mhead"><h1>${escH(L.map)}</h1><button id="rclose" type="button">${escH(L.close)} ✕</button></div><div class="seg">${seg('path',L.mapPath)}${seg('all',L.mapAll)}</div><p class="intro">${escH(mapMode==='path'?L.mapIntroPath:L.mapIntro)}</p>${mapMode==='all'?`<input id="msearch" type="search" placeholder="${escH(L.mapSearch)}" aria-label="${escH(L.mapSearch)}" value="${escH(mapQ)}" autocomplete="off">`:''}<div id="mbody"></div>`;
 renderBody();RO.scrollTop=0;
}
async function openMap(target=mapTarget()){
 tr('map-open',{from:via,bonfire:typeof target==='string'?target:''});
 if(!RD){try{RD=await(await fetch(L.routes)).json()}catch{return}}
 mapMode='path';mapQ='';renderMap(target);
 mapFrom=document.activeElement;RO.hidden=false;
 const t=RO.querySelector('.rt.tg')||RO.querySelector('.rt');t.scrollIntoView({block:'center'});gpFocus(t);
}
function closeMap(){RO.hidden=true;document.querySelector('.gpf')?.classList.remove('gpf');(mapFrom&&document.contains(mapFrom)?mapFrom:T(ai)).focus({preventScroll:true})}
document.addEventListener('click',e=>{
 const m=e.target.closest('#mapb,.mapbtn');if(m){e.preventDefault();openMap(m.dataset.map||undefined);return}
 if(e.target.closest('#rclose')){closeMap();return}
 const sg=e.target.closest('#routes [data-m]');if(sg){mapMode=sg.dataset.m;tr('map-tab',{mode:mapMode});mapQ='';if(mapMode==='all'){const by={};for(const n of RD)by[n.id]=n;mapG=new Set();for(let n=by[mapTgt];n;n=by[n.p])mapG.add(areaOf(n.id))}renderMap(mapTgt);const t=RO.querySelector('.rt.tg')||RO.querySelector('.rt');t?.scrollIntoView({block:'center'});gpFocus(RO.querySelector(`[data-m="${mapMode}"]`));return}
 const gp=e.target.closest('#routes .grp');if(gp){const k=gp.dataset.g,y=RO.scrollTop;mapG.has(k)?mapG.delete(k):mapG.add(k);renderBody();RO.scrollTop=y;gpFocus(RO.querySelector(`.grp[data-g="${k}"]`));return}
 const ch=e.target.closest('#routes [data-go]');if(ch){const s=$(ch.dataset.go);if(s)RO.scrollTo({top:s.offsetTop-RO.querySelector('.mhead').offsetHeight-8,behavior:'smooth'});return}
 const a=e.target.closest('#routes a.rt');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.button===0){e.preventDefault();tr('map-jump',{bonfire:a.dataset.id,mode:mapMode});RO.hidden=true;go(a.href)}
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
const gpOn=()=>{document.documentElement.classList.add('gp');if(inp!=='gamepad')setInp('gamepad')};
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
 gpOn();if(auto&&!playing&&!muted)play();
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
 else if(b==='y'){if(open)toggleLit($('detail').querySelector('.litbtn')?.dataset.lit)}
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
const aud=$('aud');aud.loop=true;let vol=25;try{const s=localStorage.getItem('ds2-vol');if(s!==null)vol=Math.min(100,Math.max(0,+s||0))}catch{}const vi=$('vol');vi.value=vol;const setVol=()=>{aud.volume=Math.pow(vi.value/100,2);vi.style.setProperty('--p',vi.value+'%')};setVol();let vt;vi.oninput=()=>{setVol();clearTimeout(vt);vt=setTimeout(()=>tr('music-volume',{vol:+vi.value}),1000);try{localStorage.setItem('ds2-vol',vi.value)}catch{}};let playing=false,muted=false;
try{muted=localStorage.getItem('ds2-muted')==='1'}catch{}
async function play(){try{await aud.play();playing=true;tr('music-play')}catch{playing=false}ui()}
function stop(){aud.pause();playing=false;ui()}
function ui(){$('play').textContent=playing?L.pause:L.play;$('play').setAttribute('aria-pressed',playing);$('mute').textContent=muted?L.unmute:L.mute;$('mute').setAttribute('aria-pressed',muted);aud.muted=muted}
$('play').onclick=e=>{e.stopPropagation();try{localStorage.setItem('ds2-musica',playing?'0':'1')}catch{}if(playing){stop();tr('music-pause')}else play()};
$('mute').onclick=()=>{muted=!muted;tr('music-mute',{on:muted});try{localStorage.setItem('ds2-muted',muted?'1':'0')}catch{}ui()};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;tr('music-upload');stop();aud.src=URL.createObjectURL(f);$('note').textContent=L.playing+f.name;play()};
let auto=!matchMedia('(pointer:coarse)').matches;try{const m=localStorage.getItem('ds2-musica');if(m!==null)auto=m==='1'}catch{}
const first=e=>{if(e.target.closest?.('#play,#mute,label.ctl,.vol'))return;removeEventListener('pointerdown',first,true);removeEventListener('keydown',first,true);if(auto&&!playing&&!muted)play()};
addEventListener('pointerdown',first,true);addEventListener('keydown',first,true);
ui();
})();
