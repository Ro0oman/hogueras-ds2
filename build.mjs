// Genera el sitio estático en dist/: /{lang}/, /{lang}/{area}/, /{lang}/{area}/{hoguera}/, sitemap.xml, robots.txt
import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync,existsSync} from 'node:fs';
import {join} from 'node:path';

import {createHash} from 'node:crypto';
const ver=f=>createHash('sha1').update(readFileSync(f)).digest('hex').slice(0,8); // evita cachés viejas
const V={css:ver('src/style.css'),js:ver('src/app.js'),rt:ver('src/rutas.json')};
const SITE=(process.env.SITE_URL||'https://ds2bonfires.romandev.app').replace(/\/$/,'');
const LANGS=['es','en'], DEFAULT='es';
const data=JSON.parse(readFileSync('src/hogueras.json','utf8'));
const ui=JSON.parse(readFileSync('src/i18n.json','utf8'));
const det=JSON.parse(readFileSync('src/detalles.json','utf8'));
// Estadísticas sin cookies (Umami propio, https://stats.romandev.app). Solo cuenta en el dominio real y respeta «no rastrear».
const UMAMI_ID=process.env.UMAMI_ID??'caa2a1c6-e18e-4914-baaf-a9ed3cbb3c91',UMAMI_SRC=process.env.UMAMI_SRC||'https://stats.romandev.app/script.js';
const STATS=UMAMI_ID?`<script defer src="${UMAMI_SRC}" data-website-id="${UMAMI_ID}" data-domains="${new URL(SITE).hostname}" data-do-not-track="true"></script>`:'';
const VID=JSON.parse(readFileSync('src/videos.json','utf8')); // un vídeo completo por idioma con el segundo de cada hoguera
const hms=n=>{const h=Math.floor(n/3600),m=Math.floor(n%3600/60),x=n%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const RT=JSON.parse(readFileSync('src/rutas.json','utf8')); // árbol de desbloqueo: from, req, jefe, ruta, opt, conf // { "<id hoguera>": {como_llegar:{es,en}, youtube, wiki, imagen, datos:{es:{},en:{}}} }
const MOD=data.generado||new Date().toISOString().slice(0,10); // fecha de los datos (lastmod / dateModified)
/* primera frase del texto (o hasta max caracteres cortando en palabra) para la meta description */
const snip=(t,max)=>{t=String(t).replace(/\s+/g,' ').trim();const m=t.match(/^.{20,}?[.!?](\s|$)/);let o=m&&m[0].trim().length<=max?m[0].trim():t;if(o.length>max){o=o.slice(0,max-1).replace(/\s+\S*$/,'')+'…'}return o};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fmt=(s,v)=>s.replace(/\{(\w+)\}/g,(_,k)=>v[k]);

// modelo con slugs por idioma (únicos dentro de su ámbito)
const areas=data.areas.map(a=>({...a,slug:{},hogueras:a.hogueras.map(h=>({...h,slug:{}}))}));
for(const l of LANGS){
 const seen=new Set();
 for(const a of areas){let s=slug(a['area_'+l]),n=2;while(seen.has(s))s=slug(a['area_'+l])+'-'+n++;seen.add(s);a.slug[l]=s;
  const hs=new Set();for(const h of a.hogueras){let t=slug(h['nombre_'+l]),k=2;while(hs.has(t))t=slug(h['nombre_'+l])+'-'+k++;hs.add(t);h.slug[l]=t}}
}
const all=areas.flatMap(a=>a.hogueras.map(h=>({a,h})));
const total=all.length;
const byId=Object.fromEntries(all.map(x=>[x.h.id,x]));
const LI={es:0,en:1};
/* hogueras desde el inicio hasta id, en orden */
const chain=id=>{const c=[];for(let n=id;n;n=RT[n]?.from)c.unshift(n);return c};
const howOf=(h,l)=>det[h.id]?.como_llegar?.[l]||RT[h.id]?.ruta?.[LI[l]]||'';
/* requisito y jefe de una hoguera, en una línea */
const gate=(id,l)=>{const r=RT[id],T=ui[l];if(!r)return '';return [r.jefe[LI[l]]&&`${T.boss}: ${r.jefe[LI[l]]}`,r.req[LI[l]]&&`${T.req}: ${r.req[LI[l]]}`].filter(Boolean).join(' · ')};
// imágenes de Fextralife alojadas en public/img (scripts/imagenes.mjs)
const img=(dir,id)=>{for(const e of ['webp','png','jpg'])if(existsSync(`public/img/${dir}/${id}.${e}`))return `/img/${dir}/${id}.${e}`;return ''};
const nm=(o,l,k)=>o[k+'_'+l];
const url=(l,a,h)=>`/${l}/${a?a.slug[l]+'/':''}${h?h.slug[l]+'/':''}`;
const abs=u=>SITE+u;

const wikiUrl=h=>det[h.id]?.wiki||'https://darksouls2.wiki.fextralife.com/'+encodeURIComponent(h.nombre_en).replace(/%20/g,'+').replace(/'/g,"%27");
const ytSearch=h=>'https://www.youtube.com/results?search_query='+encodeURIComponent('Dark Souls 2 '+h.nombre_en+' bonfire');

function head({l,title,desc,path,type='website',extra='',image=''}){
 const T=ui[l];
 const alts=LANGS.map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(path[x])}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${abs(path[DEFAULT])}">`;
 return `<meta charset="utf-8"><meta name="msvalidate.01" content="759065AFB6F41281738379F2C6B9E1FA"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path[l])}">${alts}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(T.site)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path[l])}"><meta property="og:locale" content="${T.locale}">${LANGS.filter(x=>x!==l).map(x=>`<meta property="og:locale:alternate" content="${ui[x].locale}">`).join('')}<meta property="og:image" content="${SITE}${image||'/og.png'}"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="${image?'summary':'summary_large_image'}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#1b1209"><link rel="icon" href="/favicon.ico" sizes="any">
${STATS}<link rel="preload" href="/img/fondo-menu.webp" as="image" type="image/webp" fetchpriority="high"><link rel="preload" href="/fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css?v=${V.css}">${extra}`;
}

function detail(l,a,h){
 const T=ui[l],i=all.findIndex(x=>x.h===h),prev=all[i-1],next=all[i+1],d=det[h.id]||{};
 const how=howOf(h,l),r=RT[h.id],g=gate(h.id,l);
 const other=l==='es'?h.nombre_en:h.nombre_es;
 const chips=`<span class="chip">${T.fOrder} ${h.orden}/${total}</span><span class="chip${a.dlc?' dlc':''}">${a.dlc?'DLC · '+esc(a.dlc):T.fBase}</span>`;
 const rows=[[T.fArea,`<a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a>`],[T.fNameEn,esc(h.nombre_en)],[T.fNameEs,esc(h.nombre_es)]];
 if(a.nota&&l==='es')rows.push([T.fNote,esc(a.nota)]);
 if(h.duda&&l==='es')rows.push([T.fDoubt,esc(h.duda)]);
 for(const [k,v] of Object.entries(d.datos?.[l]||{}))rows.push([esc(k),esc(v)]);
 const nav=(x,cls,lab)=>x?`<a class="nav ${cls}" href="${url(l,x.a,x.h)}"><small>${lab}</small><span>${esc(nm(x.h,l,'nombre'))}</span></a>`:`<span class="${cls} off"></span>`;
 const shot=img('hogueras',h.id)||img('areas',a.id);
 const vm=VID[l]?.marks[h.id],vi=vm&&VID[l].videos[vm[0]];
 const video=d.youtube?`<div class="video"><button type="button" data-yt="${esc(d.youtube)}" data-title="${esc(nm(h,l,'nombre'))}"><span>▶</span>${T.loadVideo}</button></div>`:vm?`<div class="video vp"><button type="button" data-yt="${vm[0]}" data-t="${vm[1]}" data-title="${esc(nm(h,l,'nombre'))}">${shot?`<img src="${shot}" alt="" width="352" height="191" loading="lazy" decoding="async">`:''}<span>▶ ${T.watchAt} ${hms(vm[1])}</span></button></div><p class="vcredit">${T.videoBy} <a href="https://youtu.be/${vm[0]}?t=${vm[1]}" target="_blank" rel="noopener">${esc(vi.by)} ↗</a></p>`:`<a class="vthumb" href="${ytSearch(h)}" target="_blank" rel="noopener">${shot?`<img src="${shot}" alt="${esc(nm(h,l,'nombre'))}" width="352" height="191" loading="lazy" decoding="async">`:''}<span>▶ ${T.videoSearch} ↗</span></a>`;
 const chain_=`<ol class="chain">${chain(h.id).map((id,i)=>{const x=byId[id],gg=i?gate(id,l):'';return `<li data-id="${id}"${id===h.id?' class="here"':''}><a class="nav" href="${url(l,x.a,x.h)}">${esc(nm(x.h,l,'nombre'))}</a> <small>${esc(nm(x.a,l,'area'))}</small>${gg?`<span class="cr">${esc(gg)}</span>`:''}</li>`}).join('')}</ol>`;
 return `<button id="close" type="button" aria-label="${T.close}">✕</button>
<header class="dhead"><p class="crumb"><a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a></p>
<h1>${esc(nm(h,l,'nombre'))}</h1><p class="alt" lang="${l==='es'?'en':'es'}">${esc(other)}</p><div class="chips">${chips}<button type="button" class="litbtn" data-lit="${h.id}" aria-pressed="false">${T.markLit}</button></div></header>
${d.imagen?`<img class="shot" src="/${esc(d.imagen)}" alt="${esc(nm(h,l,'nombre'))}" width="480" height="270">`:''}
<div class="dbody"><section class="card"><h2>${T.how}</h2>${how?how.split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join(''):`<p class="muted">${T.howPending}</p>`}${g?`<p class="req">${esc(g)}</p>`:''}${r?.conf==='b'?`<p class="unsure">${T.unsure}</p>`:''}
<h3>${T.unlock}</h3><p class="req">${T.unlockIntro}</p>${chain_}<p><button type="button" class="mapbtn" data-map="${h.id}">${T.seeMap}</button></p></section>
<section class="card"><h2>${T.video}</h2>${video}</section>
<section class="card"><h2>${T.data}</h2><dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>
<a class="btn wiki" href="${esc(wikiUrl(h))}" target="_blank" rel="noopener">${T.wiki} ↗</a></div>
<p class="credit">${T.credits}</p>
<footer class="dnav pn">${nav(prev,'prev','← '+T.prev)}${nav(next,'next',T.next+' →')}</footer>`;
}
const cap=(t,max)=>t.length<=max?t:t.slice(0,max-1).replace(/\s+\S*$/,'')+'…';
const short=t=>{if(t.length>66)t=t.replace(/Dark Souls II/,'DS2');if(t.length>66)t=t.replace(/ \([^)]*\)/,'');return t}; // títulos de ≤ ~65 caracteres
function meta(l,a,h){
 const T=ui[l];
 if(h){const n=nm(h,l,'nombre'),an=nm(a,l,'area');return{title:short(fmt(T.bonfireTitle,{b:n,a:an})),desc:howOf(h,l)?cap(`${n} · ${an}. ${snip(howOf(h,l),160-n.length-an.length-6)}`,160):fmt(T.bonfireDesc,{b:n,a:an,n:h.orden,t:total})}}
 if(a){const an=nm(a,l,'area');return{title:short(fmt(T.areaTitle,{a:an})),desc:cap(fmt(T.areaDesc,{a:an,list:a.hogueras.map(x=>nm(x,l,'nombre')).join(', ')}),158)}}
 return{title:T.homeTitle,desc:T.homeDesc};
}

// orden de las áreas en el menú de viaje del juego (difiere del orden de la ruta)
const swap=(arr,a,b)=>{const i=arr.findIndex(x=>x.id===a),j=arr.findIndex(x=>x.id===b);[arr[i],arr[j]]=[arr[j],arr[i]];return arr};
const menu=swap(swap([...areas],'things-betwixt','majula'),'belfry-luna','sinner-s-rise');
// adorno dorado del centro del marco
const ORN=`<svg class="orn" viewBox="0 0 130 18" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.3"><path d="M2 9h40M88 9h40"/><path d="M42 9c6-7 14-7 18 0M88 9c-6-7-14-7-18 0"/><path d="M60 9c2 4 8 4 10 0M42 9c6 6 12 6 16 2M88 9c-6 6-12 6-16 2"/><circle cx="65" cy="6" r="2.4" fill="#b39556"/></g></svg>`;
function page(l,a,h){
 const T=ui[l];
 const cur=a||areas.find(x=>x.slug.es==='majula');
 const path=Object.fromEntries(LANGS.map(x=>[x,url(x,a,h)]));
 const {title,desc}=meta(l,a,h);
 const intro=h?'':`<p class="seo-intro">${esc(a?fmt(T.areaIntro,{a:nm(a,l,'area'),n:a.hogueras.length,list:a.hogueras.map(x=>nm(x,l,'nombre')).join(', ')}).replace(/^(.*?)\b1 hogueras\b/,'$11 hoguera').replace(/\b1 travel bonfires\b/,'1 travel bonfire')+(a.dlc?' '+fmt(T.areaDlc,{d:a.dlc}):'')+(l==='es'&&a.nota?' '+a.nota:''):fmt(T.homeIntro,{n:total,m:areas.length}))}</p>`;
 const crumbs=[[T.site,url(l)],...(a?[[nm(a,l,'area'),url(l,a)]]:[]),...(h?[[nm(h,l,'nombre'),url(l,a,h)]]:[])];
 const bc={'@type':'BreadcrumbList',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c[0],item:abs(c[1])}))};
 const site={'@type':'WebSite',name:T.site,url:abs(url(l)),inLanguage:l};
 const about={'@type':'VideoGame',name:'Dark Souls II'};
 const image=h?img('hogueras',h.id):a?img('areas',a.id):'';
 const node=h?{'@type':'WebPage',name:title,description:desc,url:abs(path[l]),inLanguage:l,dateModified:MOD,about,isPartOf:site,breadcrumb:bc,...(image?{primaryImageOfPage:{'@type':'ImageObject',url:SITE+image}}:{})}
  :a?{'@type':'CollectionPage',name:title,description:desc,url:abs(path[l]),inLanguage:l,dateModified:MOD,about,isPartOf:site,breadcrumb:bc,mainEntity:{'@type':'ItemList',numberOfItems:a.hogueras.length,itemListElement:a.hogueras.map((y,i)=>({'@type':'ListItem',position:i+1,name:nm(y,l,'nombre'),url:abs(url(l,a,y))}))}}
  :{...site,description:desc,about,dateModified:MOD};
 const ld=`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':h||a?[node]:[node,bc]})}</script>`;
 const tiles=menu.map(x=>`<a class="tile" href="${url(l,x)}" data-id="${x.id}" data-slug="${x.slug[l]}" data-x="${esc(JSON.stringify(Object.fromEntries(LANGS.map(y=>[y,url(y,x)]))))}" data-name="${esc(nm(x,l,'area'))}" data-title="${esc(meta(l,x).title)}" data-desc="${esc(meta(l,x).desc)}"${img('areas',x.id)?` data-img="${img('areas',x.id)}"`:''}><span class="nm">${esc(nm(x,l,'area'))}</span></a>`).join('');
 const strips=menu.map(x=>`<div class="strip" data-area="${x.slug[l]}" role="list" aria-label="${T.bonfiresOf}: ${esc(nm(x,l,'area'))}"${x===cur?'':' hidden'}>${x.hogueras.map((y,i)=>`<a class="bf" role="listitem" href="${url(l,x,y)}" data-id="${y.id}" data-slug="${y.slug[l]}" data-name="${esc(nm(y,l,'nombre'))}"${(det[y.id]?.imagen?'/'+det[y.id].imagen:img('hogueras',y.id))?` data-img="${esc(det[y.id]?.imagen?'/'+det[y.id].imagen:img('hogueras',y.id))}"`:''}><span class="bn">${esc(nm(y,l,'nombre'))}</span><span class="n" title="Intensidad">1</span></a>`).join('')}${'<span class="bf empty" aria-hidden="true"></span>'.repeat(Math.max(0,5-x.hogueras.length))}</div>`).join('');
 const langs=LANGS.map(x=>`<a href="${path[x]}" hreflang="${x}" lang="${x}"${x===l?' aria-current="true"':''}>${x.toUpperCase()}</a>`).join('');
 const barTitle=cur.slug[l]&&nm(cur,l,'area');
 const home=areas[1].hogueras[0];
 const heading=`<div class="title" id="btitle">${esc(nm(h||home,l,'nombre'))}</div>`;
 return `<!DOCTYPE html><html lang="${T.htmlLang}"><head>${head({l,title,desc,path,extra:ld,image:h?img('hogueras',h.id):a?img('areas',a.id):'',type:h?'article':'website'})}</head><body>
<div id="bg"></div><div class="vignette"></div>
<main id="app" data-ui='${esc(JSON.stringify({markLit:T.markLit,lit:T.lit,resetConfirm:T.resetConfirm,home:nm(home,l,'nombre'),unknown:T.unknown,selectArea:T.selectArea,selectBonfire:T.selectBonfire,play:T.play,pause:T.pause,mute:T.mute,unmute:T.unmute,playing:T.playing,close:T.close,map:T.map,mapIntro:T.mapIntro,optional:T.optional,toConfirm:T.toConfirm,boss:T.boss,req:T.req,mapPath:T.mapPath,mapBonfires:T.mapBonfires,mapBonfire:T.mapBonfire,mapBosses:T.mapBosses,mapSearch:T.mapSearch,mapNone:T.mapNone,mapAll:T.mapAll,mapIntroPath:T.mapIntroPath,routes:`/${l}/rutas.json?v=${V.rt}`}))}'>
<section class="panel" aria-label="${T.menu}">
 ${h?'':`<h1 class="sr">${esc(a?barTitle:T.site)}</h1>`}
 ${ORN}${ORN.replace('class="orn"','class="orn b"')}<svg class="cor tl" viewBox="0 0 44 22" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.4"><path d="M3 19V7c0-3 2-4 5-4h33"/><path d="M8 3c4 0 6 3 4 6s-6 1-5-2"/><path d="M15 3c3 2 6 2 8 0"/></g><circle cx="6" cy="6" r="1.6" fill="#d2b46a"/></svg><svg class="cor tr" viewBox="0 0 44 22" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.4"><path d="M3 19V7c0-3 2-4 5-4h33"/><path d="M8 3c4 0 6 3 4 6s-6 1-5-2"/><path d="M15 3c3 2 6 2 8 0"/></g><circle cx="6" cy="6" r="1.6" fill="#d2b46a"/></svg><svg class="cor bl" viewBox="0 0 44 22" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.4"><path d="M3 19V7c0-3 2-4 5-4h33"/><path d="M8 3c4 0 6 3 4 6s-6 1-5-2"/><path d="M15 3c3 2 6 2 8 0"/></g><circle cx="6" cy="6" r="1.6" fill="#d2b46a"/></svg><svg class="cor br" viewBox="0 0 44 22" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.4"><path d="M3 19V7c0-3 2-4 5-4h33"/><path d="M8 3c4 0 6 3 4 6s-6 1-5-2"/><path d="M15 3c3 2 6 2 8 0"/></g><circle cx="6" cy="6" r="1.6" fill="#d2b46a"/></svg>
 <div class="bar" id="bar">${heading}</div>
 <div class="sub" id="bonfire">${esc(barTitle)}</div>
 <div class="gridwrap" id="gridwrap"><nav class="grid" id="grid" aria-label="${T.areas}">${tiles}</nav></div>
 <div class="scroll" aria-hidden="true"><span class="up"></span><span class="th" id="thumb"></span><span class="dn"></span></div>
 <div id="strips">${strips}</div>
</section>
${intro}
<div class="hint"><div id="prompt">${T.selectArea}</div><div><i class="ki d" role="img" aria-label="✥"></i>: ${T.select} <i class="ki a" role="img" aria-label="A"></i>: ${T.done} <i class="ki b" role="img" aria-label="B"></i>: ${T.back} <i class="ki x" role="img" aria-label="X">X</i>: ${T.mapShort}</div></div>
<div class="souls" id="souls" title="${T.litTitle}"><i>S</i><span id="litn">${total}</span></div>
</main>
<div class="top" id="top"><button class="ctl" id="menub" type="button" aria-expanded="false" aria-controls="tmenu">☰ ${T.menuLbl}</button><button class="ctl" id="mapb" type="button">${T.map}</button><div class="tmenu" id="tmenu"><nav class="langs" aria-label="${T.langLabel}">${langs}</nav><button class="ctl" id="play" aria-pressed="false">${T.play}</button><button class="ctl" id="mute" aria-pressed="false">${T.mute}</button><label class="vol"><span aria-hidden="true">♪</span><input type="range" id="vol" min="0" max="100" step="1" value="25" aria-label="${T.volume}"></label><label class="ctl">${T.loadMusic}<input type="file" id="file" accept="audio/*"></label><button class="ctl" id="resetp" type="button" hidden>${T.resetProgress}</button></div></div>
<nav class="sites" aria-label="${T.moreSites}"><span>${T.moreSites}:</span><a href="https://ds1bonfires.romandev.app/${l}/" rel="noopener">${T.siteDs1}</a><a href="https://romandev.app/${l==='en'?'en/':''}" rel="noopener">${T.myWeb}</a></nav>
<div class="note" id="note">${fmt(T.tagline,{n:total,m:areas.length})} ${T.credits}</div>
<div id="dim"></div><aside id="detail" role="dialog" aria-label="${esc(h?nm(h,l,'nombre'):'')}"${h?' data-initial':' hidden'}>${h?detail(l,a,h):''}</aside>
<aside id="routes" aria-label="${T.map}" hidden></aside>
<audio id="aud" loop preload="none" src="/majula.mp3"></audio>
<script src="/app.js?v=${V.js}" defer></script></body></html>`;
}

rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true});
const write=(p,c)=>{const f=join('dist',p);mkdirSync(join(f,'..'),{recursive:true});writeFileSync(f,c)};
const urls=[];
for(const l of LANGS){
 write(url(l)+'index.html',page(l));urls.push(url(l));
 for(const a of areas){write(url(l,a)+'index.html',page(l,a));urls.push(url(l,a));
  for(const h of a.hogueras){write(url(l,a,h)+'index.html',page(l,a,h));urls.push(url(l,a,h))}}
 /* árbol para el mapa de rutas: i = orden en la ruta, p = hoguera anterior */
 write(url(l)+'rutas.json',JSON.stringify(all.map(({a,h},i)=>({id:h.id,i,n:nm(h,l,'nombre'),a:nm(a,l,'area'),u:url(l,a,h),p:RT[h.id].from,b:RT[h.id].jefe[LI[l]]||'',q:RT[h.id].req[LI[l]]||'',o:RT[h.id].opt,c:RT[h.id].conf,g:img('hogueras',h.id)?1:0}))));
 write(url(l)+'details.json',JSON.stringify(Object.fromEntries(all.map(({a,h})=>[url(l,a,h),{t:meta(l,a,h).title,d:meta(l,a,h).desc,h:detail(l,a,h),x:Object.fromEntries(LANGS.map(y=>[y,url(y,a,h)]))}]))));
 write(url(l)+'data.json',JSON.stringify(areas.map(a=>({id:a.id,name:nm(a,l,'area'),dlc:a.dlc,url:url(l,a),bonfires:a.hogueras.map(h=>({id:h.id,name:nm(h,l,'nombre'),url:url(l,a,h)}))}))));
}
// equivalentes entre idiomas para el sitemap (mismo orden en cada idioma)
const per=urls.length/LANGS.length;
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map((u,i)=>`<url><loc>${abs(u)}</loc><lastmod>${MOD}</lastmod>${LANGS.map((x,j)=>`<xhtml:link rel="alternate" hreflang="${x}" href="${abs(urls[i%per+j*per])}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${abs(urls[i%per])}"/></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('index.html',`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(ui.es.site)}</title><meta name="msvalidate.01" content="759065AFB6F41281738379F2C6B9E1FA"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${SITE}/es/">${LANGS.map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(url(x))}">`).join('')}<link rel="alternate" hreflang="x-default" href="${abs(url(DEFAULT))}"><noscript><meta http-equiv="refresh" content="0;url=/es/"></noscript><script>var l=(navigator.language||'es').slice(0,2);location.replace('/'+(${JSON.stringify(LANGS)}.includes(l)?l:'es')+'/')</script></head><body><p>${LANGS.map(x=>`<a href="${url(x)}">${ui[x].name}</a>`).join(' · ')}</p></body></html>`);
write('404.html',`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#1a0f07;color:#e8e2d4;font:22px/1.5 Georgia,serif;display:grid;place-items:center;height:100vh;margin:0;text-align:center}a{color:#f6c77a}</style></head><body><p>404 — ???<br><a href="/es/">Hogueras de Drangleic</a> · <a href="/en/">Bonfires of Drangleic</a></p></body></html>`);
cpSync('public','dist',{recursive:true});
cpSync('src/style.css','dist/style.css');cpSync('src/app.js','dist/app.js');
if(existsSync('majula.mp3'))cpSync('majula.mp3','dist/majula.mp3')
console.log(`OK: ${urls.length} páginas, ${total} hogueras, ${areas.length} áreas, SITE=${SITE}`);
