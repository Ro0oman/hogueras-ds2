// Genera el sitio estático en dist/: /{lang}/, /{lang}/{area}/, /{lang}/{area}/{hoguera}/, sitemap.xml, robots.txt
import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync,existsSync} from 'node:fs';
import {join} from 'node:path';

const SITE=(process.env.SITE_URL||'https://ds2bonfires.romandev.app').replace(/\/$/,'');
const LANGS=['es','en'], DEFAULT='es';
const data=JSON.parse(readFileSync('src/hogueras.json','utf8'));
const ui=JSON.parse(readFileSync('src/i18n.json','utf8'));
const det=JSON.parse(readFileSync('src/detalles.json','utf8')); // { "<id hoguera>": {como_llegar:{es,en}, youtube, wiki, imagen, datos:{es:{},en:{}}} }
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
const nm=(o,l,k)=>o[k+'_'+l];
const url=(l,a,h)=>`/${l}/${a?a.slug[l]+'/':''}${h?h.slug[l]+'/':''}`;
const abs=u=>SITE+u;

const wikiUrl=h=>det[h.id]?.wiki||'https://darksouls2.wiki.fextralife.com/'+encodeURIComponent(h.nombre_en).replace(/%20/g,'+').replace(/'/g,"%27");
const ytSearch=h=>'https://www.youtube.com/results?search_query='+encodeURIComponent('Dark Souls 2 '+h.nombre_en+' bonfire');

function head({l,title,desc,path,type='website',extra=''}){
 const T=ui[l];
 const alts=LANGS.map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(path[x])}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${abs(path[DEFAULT])}">`;
 return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path[l])}">${alts}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(T.site)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path[l])}"><meta property="og:locale" content="${T.locale}">${LANGS.filter(x=>x!==l).map(x=>`<meta property="og:locale:alternate" content="${ui[x].locale}">`).join('')}<meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">${extra}`;
}

function detail(l,a,h){
 const T=ui[l],i=all.findIndex(x=>x.h===h),prev=all[i-1],next=all[i+1],d=det[h.id]||{};
 const how=d.como_llegar?.[l];
 const dlc=a.dlc?`<span class="badge">DLC · ${esc(a.dlc)}</span>`:'';
 const rows=[[T.fArea,`<a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a>`],[T.fOrder,`${h.orden} / ${total}`],[T.fContent,a.dlc?esc(a.dlc):T.fBase],
  [T.fNameEn,esc(h.nombre_en)],[T.fNameEs,esc(h.nombre_es)]];
 if(a.nota&&l==='es')rows.push([T.fNote,esc(a.nota)]);
 if(h.duda&&l==='es')rows.push([T.fDoubt,esc(h.duda)]);
 for(const [k,v] of Object.entries(d.datos?.[l]||{}))rows.push([esc(k),esc(v)]);
 const nav=(x,lab)=>x?`<a class="nav" href="${url(l,x.a,x.h)}">${lab}: ${esc(nm(x.h,l,'nombre'))}</a>`:'<span></span>';
 const video=d.youtube?`<div class="video"><button type="button" data-yt="${esc(d.youtube)}" data-title="${esc(nm(h,l,'nombre'))}">▶ ${T.loadVideo}</button></div>`:`<p><a href="${ytSearch(h)}" target="_blank" rel="noopener">${T.videoSearch} ↗</a></p>`;
 return `<button id="close" type="button">${T.close} ✕</button>
<h1>${esc(nm(h,l,'nombre'))}${dlc}</h1><p class="where"><a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a></p>
${d.imagen?`<img src="/${esc(d.imagen)}" alt="${esc(nm(h,l,'nombre'))}" width="480" height="270" style="width:100%;height:auto;margin-top:12px">`:''}
<h2>${T.how}</h2>${how?how.split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join(''):`<p>${T.howPending}</p>`}
<h2>${T.video}</h2>${video}
<h2>${T.data}</h2><dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<p><a href="${esc(wikiUrl(h))}" target="_blank" rel="noopener">${T.wiki} ↗</a></p>
<div class="pn">${nav(prev,'← '+T.prev)}${nav(next,T.next+' →')}</div>
<p class="credit">${T.credits}</p>`;
}

function page(l,a,h){
 const T=ui[l];
 const cur=a||areas.find(x=>x.slug.es==='majula');
 const path=Object.fromEntries(LANGS.map(x=>[x,url(x,a,h)]));
 let title,desc;
 if(h){const n=nm(h,l,'nombre'),an=nm(a,l,'area');title=fmt(T.bonfireTitle,{b:n,a:an});desc=fmt(det[h.id]?.como_llegar?.[l]?T.bonfireDescHow:T.bonfireDesc,{b:n,a:an,n:h.orden,t:total})}
 else if(a){const an=nm(a,l,'area');title=fmt(T.areaTitle,{a:an});desc=fmt(T.areaDesc,{a:an,list:a.hogueras.map(x=>nm(x,l,'nombre')).join(', ')})}
 else{title=T.homeTitle;desc=T.homeDesc}
 const crumbs=[[T.site,url(l)],...(a?[[nm(a,l,'area'),url(l,a)]]:[]),...(h?[[nm(h,l,'nombre'),url(l,a,h)]]:[])];
 const ld=`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c[0],item:abs(c[1])}))})}</script>`;
 const tiles=areas.map(x=>`<a class="tile" href="${url(l,x)}" data-id="${x.id}" data-slug="${x.slug[l]}" data-name="${esc(nm(x,l,'area'))}"><span class="nm">${esc(nm(x,l,'area'))}</span></a>`).join('');
 const strips=areas.map(x=>`<div class="strip" data-area="${x.slug[l]}" role="list" aria-label="${T.bonfiresOf}: ${esc(nm(x,l,'area'))}"${x===cur?'':' hidden'}>${x.hogueras.map((y,i)=>`<a class="bf" role="listitem" href="${url(l,x,y)}" data-id="${y.id}" data-slug="${y.slug[l]}" data-name="${esc(nm(y,l,'nombre'))}"${det[y.id]?.imagen?` data-img="/${esc(det[y.id].imagen)}"`:''}><span class="bn">${esc(nm(y,l,'nombre'))}</span><span class="n">${i+1}</span></a>`).join('')}${'<span class="bf empty" aria-hidden="true"></span>'.repeat(Math.max(0,5-x.hogueras.length))}</div>`).join('');
 const langs=LANGS.map(x=>`<a href="${path[x]}" hreflang="${x}" lang="${x}"${x===l?' aria-current="true"':''}>${x.toUpperCase()}</a>`).join('');
 const barTitle=cur.slug[l]&&nm(cur,l,'area');
 const home=areas[1].hogueras[0];
 const heading=`<div class="title" id="btitle">${esc(nm(h||home,l,'nombre'))}</div>`;
 return `<!DOCTYPE html><html lang="${T.htmlLang}"><head>${head({l,title,desc,path,extra:ld})}</head><body>
<div id="bg"></div><canvas id="embers"></canvas><div class="vignette"></div>
<main id="app" data-ui='${esc(JSON.stringify({home:nm(home,l,'nombre'),unknown:T.unknown,selectArea:T.selectArea,selectBonfire:T.selectBonfire,play:T.play,pause:T.pause,mute:T.mute,unmute:T.unmute,playing:T.playing}))}'>
<section class="panel" aria-label="${T.menu}">
 ${h?'':`<h1 class="sr">${esc(a?barTitle:T.site)}</h1>`}
 <div class="bar" id="bar">${heading}<nav class="langs" aria-label="${T.langLabel}">${langs}</nav></div>
 <div class="sub" id="bonfire">${esc(barTitle)}</div>
 <div class="gridwrap"><nav class="grid" id="grid" aria-label="${T.areas}">${tiles}</nav></div>
 <div id="strips">${strips}</div>
 ${a&&!h?`<p class="areanote">${esc(l==='es'&&a.nota?a.nota:'')}</p>`:''}
 <div class="foot"><div class="hint"><div id="prompt">${T.selectArea}</div><div><b class="kD">✥</b>:${T.select} <b class="kA">A</b>:${T.done} <b class="kB">B</b>:${T.back}</div></div>
  <div class="controls"><button class="ctl" id="play" aria-pressed="false">${T.play}</button><button class="ctl" id="mute" aria-pressed="false">${T.mute}</button><label class="ctl">${T.loadMusic}<input type="file" id="file" accept="audio/*"></label></div></div>
 <div class="note" id="note">${fmt(T.tagline,{n:total,m:areas.length})} ${T.credits}</div>
</section></main>
<aside id="detail" aria-label="${esc(h?nm(h,l,'nombre'):'')}"${h?'':' hidden'}>${h?detail(l,a,h):''}</aside>
<audio id="aud" loop preload="none" src="/majula.mp3"></audio>
<script src="/app.js" defer></script></body></html>`;
}

rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true});
const write=(p,c)=>{const f=join('dist',p);mkdirSync(join(f,'..'),{recursive:true});writeFileSync(f,c)};
const urls=[];
for(const l of LANGS){
 write(url(l)+'index.html',page(l));urls.push(url(l));
 for(const a of areas){write(url(l,a)+'index.html',page(l,a));urls.push(url(l,a));
  for(const h of a.hogueras){write(url(l,a,h)+'index.html',page(l,a,h));urls.push(url(l,a,h))}}
 write(url(l)+'data.json',JSON.stringify(areas.map(a=>({id:a.id,name:nm(a,l,'area'),dlc:a.dlc,url:url(l,a),bonfires:a.hogueras.map(h=>({id:h.id,name:nm(h,l,'nombre'),url:url(l,a,h)}))}))));
}
// equivalentes entre idiomas para el sitemap (mismo orden en cada idioma)
const per=urls.length/LANGS.length;
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map((u,i)=>`<url><loc>${abs(u)}</loc>${LANGS.map((x,j)=>`<xhtml:link rel="alternate" hreflang="${x}" href="${abs(urls[i%per+j*per])}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${abs(urls[i%per])}"/></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('index.html',`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(ui.es.site)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${SITE}/es/">${LANGS.map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(url(x))}">`).join('')}<link rel="alternate" hreflang="x-default" href="${abs(url(DEFAULT))}"><noscript><meta http-equiv="refresh" content="0;url=/es/"></noscript><script>var l=(navigator.language||'es').slice(0,2);location.replace('/'+(${JSON.stringify(LANGS)}.includes(l)?l:'es')+'/')</script></head><body><p>${LANGS.map(x=>`<a href="${url(x)}">${ui[x].name}</a>`).join(' · ')}</p></body></html>`);
write('404.html',`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#1a0f07;color:#e8e2d4;font:22px/1.5 Georgia,serif;display:grid;place-items:center;height:100vh;margin:0;text-align:center}a{color:#f6c77a}</style></head><body><p>404 — ???<br><a href="/es/">Hogueras de Drangleic</a> · <a href="/en/">Bonfires of Drangleic</a></p></body></html>`);
cpSync('public','dist',{recursive:true});
cpSync('src/style.css','dist/style.css');cpSync('src/app.js','dist/app.js');
if(existsSync('majula.mp3'))cpSync('majula.mp3','dist/majula.mp3'); // solo local: tiene derechos y no se versiona
console.log(`OK: ${urls.length} páginas, ${total} hogueras, ${areas.length} áreas, SITE=${SITE}`);
