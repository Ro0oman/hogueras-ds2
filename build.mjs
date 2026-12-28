// Genera el sitio estático en dist/: /{lang}/, /{lang}/{area}/, /{lang}/{area}/{hoguera}/, sitemap.xml, robots.txt
import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync,existsSync} from 'node:fs';
import {join} from 'node:path';

import {createHash} from 'node:crypto';
import {crear,e404,rss} from './src/paginas.mjs';
const ver=f=>createHash('sha1').update(readFileSync(f)).digest('hex').slice(0,8); // evita cachés viejas
const V={css:ver('src/style.css'),js:ver('src/app.js'),rt:ver('src/rutas.json'),blog:ver('src/blog.css'),q:ver('src/en.json').slice(0,4)+ver('src/jefes.json').slice(0,4)+ver('build.mjs').slice(0,3)+ver('src/wiki.json')+ver('src/misiones.json').slice(0,4)+ver('src/blog.json').slice(0,4),qs:ver('src/buscar.js'),partida:ver('src/partida.js'),equipo:ver('src/equipo.js'),online:ver('src/online.js'),comun:ver('src/comun.js'),comc:ver('src/comun.css'),agilidad:ver('src/agilidad.js')};
const SITE=(process.env.SITE_URL||'https://ds2bonfires.romandev.app').replace(/\/$/,'');
const LANGS=['es','en'], DEFAULT='en';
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

/* imagen para compartir: public/img/og/<idioma>-<página>.jpg (scripts/og-paginas.mjs); si no hay, la de la ficha o la general */
const ogDe=u=>{const p=u.split('/').filter(Boolean),f=`/img/og/${p[0]}-${p.slice(1).join('-')||'inicio'}.jpg`;return existsSync('public'+f)?f:''};
function head({l,title,desc,path,type='website',extra='',image='',blog=false}){
 const T=ui[l],og=ogDe(path[l]);if(og)image=og;
 const alts=LANGS.filter(x=>path[x]).map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(path[x])}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${abs(path[DEFAULT])}">`;
 return `<meta charset="utf-8"><meta name="msvalidate.01" content="759065AFB6F41281738379F2C6B9E1FA"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(path[l])}">${alts}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(T.site)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(path[l])}"><meta property="og:locale" content="${T.locale}">${LANGS.filter(x=>x!==l).map(x=>`<meta property="og:locale:alternate" content="${ui[x].locale}">`).join('')}<meta property="og:image" content="${SITE}${image||'/og.png'}">${og||!image?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">':''}<meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="${og||!image?'summary_large_image':'summary'}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#1b1209"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest-${l}.webmanifest">${blog?`<link rel="alternate" type="application/rss+xml" title="${esc(T.bgTitle)}" href="/${l}/blog/rss.xml">`:''}
${STATS}${blog?'':'<link rel="preload" href="/img/fondo-menu.webp" as="image" type="image/webp" fetchpriority="high">'}<link rel="preload" href="/fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${blog?'/blog.css?v='+V.blog:'/style.css?v='+V.css}"><link rel="stylesheet" href="/comun.css?v=${V.comc}">${extra}`;
}

function detail(l,a,h){
 const {PG,QB,bUrl,wl}=CT[l],T=ui[l],i=all.findIndex(x=>x.h===h),prev=all[i-1],next=all[i+1],d=det[h.id]||{};
 const how=howOf(h,l),r=RT[h.id],g=gate(h.id,l),ws=new Set(),W=t=>wl(esc(t),ws);
 const other=l==='es'?h.nombre_en:h.nombre_es;
 const chips=`<span class="chip">${T.fOrder} ${h.orden}/${total}</span><span class="chip${a.dlc?' dlc':''}">${a.dlc?'DLC · '+esc(a.dlc):T.fBase}</span>`;
 const rows=[[T.fArea,`<a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a>`],[T.fNameEn,esc(h.nombre_en)],[T.fNameEs,esc(h.nombre_es)]];
 if(a.nota&&l==='es')rows.push([T.fNote,esc(a.nota)]);
 if(h.duda&&l==='es')rows.push([T.fDoubt,esc(h.duda)]);
 for(const [k,v] of Object.entries(d.datos?.[l]||{}))rows.push([esc(k),esc(v)]);
 const nav=(x,cls,lab)=>x?`<a class="nav ${cls}" href="${url(l,x.a,x.h)}"><small>${lab}</small><span>${esc(nm(x.h,l,'nombre'))}</span></a>`:`<span class="${cls} off"></span>`;
 const shot=img('hogueras',h.id)||img('areas',a.id);
 const vl=VID[l]?.marks[h.id]?l:LANGS.find(x=>VID[x]?.marks[h.id]),vm=vl&&VID[vl].marks[h.id],vi=vm&&VID[vl].videos[vm[0]]; // sin vídeo en este idioma: el del otro, avisando
 const video=d.youtube?`<div class="video"><button type="button" data-yt="${esc(d.youtube)}" data-title="${esc(nm(h,l,'nombre'))}"><span>▶</span>${T.loadVideo}</button></div>`:vm?`<div class="video vp"><button type="button" data-yt="${vm[0]}" data-t="${vm[1]}" data-title="${esc(nm(h,l,'nombre'))}">${shot?`<img src="${shot}" alt="" width="352" height="191" loading="lazy" decoding="async">`:''}<span>▶ ${T.watchAt} ${hms(vm[1])}</span></button></div><p class="vcredit">${T.videoBy} <a href="https://youtu.be/${vm[0]}?t=${vm[1]}" target="_blank" rel="noopener">${esc(vi.by)} ↗</a>${vl===l?'':' · '+T.videoOther}</p>`:`<a class="vthumb" href="${ytSearch(h)}" target="_blank" rel="noopener">${shot?`<img src="${shot}" alt="${esc(nm(h,l,'nombre'))}" width="352" height="191" loading="lazy" decoding="async">`:''}<span>▶ ${T.videoSearch} ↗</span></a>`;
 const qs=QB[h.id]||[];
 const quests=qs.length?`<section class="card quests"><h2>${T.quests}</h2><ul>${qs.map(q=>`<li><a href="${bUrl(q.p)}#paso-${q.n}">${esc(q.p.npc)}</a> <span>${esc(q.a)}</span></li>`).join('')}</ul><p><a class="more" href="${bUrl()}">${T.allQuests} →</a></p></section>`:'';
 const chain_=`<ol class="chain">${chain(h.id).map((id,i)=>{const x=byId[id],gg=i?gate(id,l):'';return `<li data-id="${id}"${id===h.id?' class="here"':''}><a class="nav" href="${url(l,x.a,x.h)}">${esc(nm(x.h,l,'nombre'))}</a> <small>${esc(nm(x.a,l,'area'))}</small>${gg?`<span class="cr">${esc(gg)}</span>`:''}</li>`}).join('')}</ol>`;
 return `<button id="close" type="button" aria-label="${T.close}">✕</button>
<header class="dhead"><p class="crumb"><a class="nav" href="${url(l,a)}">${esc(nm(a,l,'area'))}</a></p>
<h1>${esc(nm(h,l,'nombre'))}</h1><p class="alt" lang="${l==='es'?'en':'es'}">${esc(other)}</p><div class="chips">${chips}<button type="button" class="litbtn" data-lit="${h.id}" aria-pressed="false">${T.markLit}</button></div></header>
${d.imagen?`<img class="shot" src="/${esc(d.imagen)}" alt="${esc(nm(h,l,'nombre'))}" width="480" height="270">`:''}
<div class="dbody"><section class="card"><h2>${T.how}</h2>${how?how.split(/\n+/).map(p=>`<p>${W(p)}</p>`).join(''):`<p class="muted">${T.howPending}</p>`}${g?`<p class="req">${W(g)}</p>`:''}${r?.conf==='b'?`<p class="unsure">${T.unsure}</p>`:''}
<h3>${T.unlock}</h3><p class="req">${T.unlockIntro}</p>${chain_}<p><button type="button" class="mapbtn" data-map="${h.id}">${T.seeMap}</button></p></section>
${PG.near(h.id,l)}${quests}<section class="card"><h2>${T.video}</h2>${video}</section>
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

// ---------- misiones, wiki y blog, en los dos idiomas ----------
const leer=f=>JSON.parse(readFileSync('src/'+f,'utf8')),EN=leer('en.json');
const ORI={BLOG:leer('misiones.json').posts,POSTS:leer('blog.json').posts,WIKI:leer('wiki.json').entradas};
/* inglés: cada texto se busca en src/en.json; si falta, el build se para y dice cuál */
const faltan=new Set();
const tr=(k,s)=>{if(typeof s!=='string'||!s)return s;const v=EN[k][s];if(v!==undefined)return v;if(!/\p{L}/u.test(s))return s.replace(/(\d)\.(?=\d{3})/g,'$1,');faltan.add(k+': '+s);return s};
const trs=(k,a)=>Array.isArray(a)?a.map(s=>tr(k,s)):a;
const trad={
 BLOG:p=>({...p,npc:tr('m',p.npc),titulo:tr('m',p.titulo),resumen:tr('m',p.resumen),intro:tr('m',p.intro),dificultad:tr('m',p.dificultad),pasos:p.pasos.map(s=>({...s,a:tr('m',s.a),t:tr('m',s.t)})),recompensas:trs('m',p.recompensas),fallos:trs('m',p.fallos),versiones:trs('m',p.versiones)}),
 POSTS:p=>({...p,titulo:tr('b',p.titulo),resumen:tr('b',p.resumen),intro:tr('b',p.intro),credito:p.credito?.map(c=>({...c,que:tr('b',c.que)})),secciones:p.secciones.map(x=>({...x,h:tr('b',x.h),p:trs('b',x.p),lista:trs('b',x.lista),pasos:x.pasos?.map(s=>({...s,t:tr('b',s.t)})),tabla:x.tabla&&{cab:trs('b',x.tabla.cab),filas:x.tabla.filas.map(f=>trs('b',f))}}))}),
 WIKI:e=>({...e,es:e.en,es0:e.es,desc:tr('w',e.desc),datos0:e.datos,datos:e.datos.map(([a,b])=>[tr('w',a),tr('w',b)])})};
const areaById=Object.fromEntries(areas.map(a=>[a.id,a]));
/* ancho y alto de un .webp leyendo su cabecera (VP8, VP8L o VP8X) */
const webpSize=p=>{const b=readFileSync(p),t=b.toString('ascii',12,16);if(t==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];if(t==='VP8L'){const n=b.readUInt32LE(21);return [(n&0x3fff)+1,((n>>14)&0x3fff)+1]}return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]};
for(const e of ORI.WIKI){const p=`public/img/wiki/${e.id}.webp`;if(existsSync(p))e.img=webpSize(p);e.sl={es:e.id,en:slug(e.en)}}
{const v=new Set();for(const e of ORI.WIKI){if(v.has(e.sl.en))e.sl.en=slug(e.en)+'-'+e.cat;v.add(e.sl.en)}}
for(const p of [...ORI.BLOG,...ORI.POSTS]){if(!EN.slugs[p.slug])throw new Error('falta la URL en inglés de '+p.slug+' en src/en.json');p.sl={es:p.slug,en:EN.slugs[p.slug]}}
const SEC={es:['misiones','wiki','blog'],en:['quests','wiki','blog']};
const uDe=(l,k,x)=>`/${l}/${SEC[l][k]}/${x?x.sl[l]+'/':''}`;
/* ruta de una página → la misma en los dos idiomas */
const DOS={};for(const [k,L] of [[0,ORI.BLOG],[1,ORI.WIKI],[2,ORI.POSTS]])for(const x of [null,...L]){const p={es:uDe('es',k,x),en:uDe('en',k,x)};DOS[p.es]=DOS[p.en]=p}
function contenido(LN){
const BLOG=LN==='es'?ORI.BLOG:ORI.BLOG.map(trad.BLOG),POSTS=LN==='es'?ORI.POSTS:ORI.POSTS.map(trad.POSTS),WIKI=LN==='es'?ORI.WIKI:ORI.WIKI.map(trad.WIKI);
const bUrl=p=>uDe(LN,0,p),wUrl=e=>uDe(LN,1,e),blUrl=p=>uDe(LN,2,p);
/* enlaces escritos en los textos (siempre con la ruta en español) → idioma de la página */
const loc=u=>{const [p,h]=u.split('#');let v=DOS[p]?.[LN];if(!v)v={'/es/':url(LN),'/es/ruta/':PG.rPath(LN),'/es/jefes/':PG.jPath(LN),'/es/partida/':PG.pPath(LN)}[p];if(!v)throw new Error('enlace desconocido '+u);return v+(h?'#'+h:'')};
const wById=Object.fromEntries(WIKI.map(e=>[e.id,e]));
const wImg=e=>e&&e.img?`/img/wiki/${e.id}.webp`:'';
/* alias (ya escapados para HTML) → entrada; el más largo primero para que «Pate's Spear» gane a «Pate» */
const AL=WIKI.flatMap(e=>e.alias.map(x=>[esc(x),e])).sort((a,b)=>b[0].length-a[0].length);
const aMap=Object.fromEntries(AL);
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const AL_RE=new RegExp(`(?<![\\p{L}\\d])(${AL.map(x=>reEsc(x[0])).join('|')})(?![\\p{L}\\d])`,'gu');
/* enlaza en HTML ya escapado la primera mención de cada entrada (no dentro de otros enlaces ni etiquetas) */
const wl=(html,seen=new Set(),self)=>html.split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/).map((s,i)=>i%2?s:s.replace(AL_RE,m=>{const e=aMap[m];if(!e||e.id===self||seen.has(e.id))return m;seen.add(e.id);return `<a class="wl" href="${wUrl(e)}">${m}</a>`})).join('');
/* qué entradas se mencionan en un texto (para «aparece en») */
const mentions=t=>new Set([...esc(t).matchAll(AL_RE)].map(m=>aMap[m[1]]?.id).filter(Boolean));
/* texto de una misión: [[id]] enlaza a la hoguera, [[a:id]] a la zona, [texto](slug) a otra misión, *x* en cursiva */
const rt=(t,seen)=>wl(esc(t).replace(/\[\[a:([\w-]+)\]\]/g,(_,id)=>{const a=areaById[id];if(!a)throw new Error('zona desconocida '+id);return `<a href="${url(LN,a)}">${esc(a['area_'+LN])}</a>`})
 .replace(/\[\[([\w-]+)\]\]/g,(_,id)=>{const x=byId[id];if(!x)throw new Error('hoguera desconocida '+id);return `<a class="bfl" href="${url(LN,x.a,x.h)}">${esc(x.h['nombre_'+LN])}</a>`})
 .replace(/\[([^\]]+)\]\((\/[\w\/#-]*)\)/g,(_,t,u)=>`<a href="${loc(u)}">${t}</a>`)
 .replace(/\[([^\]]+)\]\(([\w-]+)\)/g,(_,t,sl)=>{if(!BLOG.some(p=>p.slug===sl))throw new Error('misión desconocida '+sl);return `<a href="${bUrl(BLOG.find(p=>p.slug===sl))}">${t}</a>`})
 .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<em>$1</em>'),seen);
/* misiones por hoguera: qué se hace en cada una */
const QB={};
for(const p of BLOG){if(!wById[p.wiki])throw new Error('ficha desconocida '+p.wiki);p.pasos.forEach((s,i)=>{if(!s.h)return;if(!byId[s.h])throw new Error('hoguera desconocida '+s.h);(QB[s.h]||=[]).push({p,n:i+1,a:s.a})})}
const postImg=p=>wImg(wById[p.wiki])||img('hogueras',p.empieza)||'/og.png';
const zonesOf=p=>[...new Set(p.pasos.filter(s=>s.h).map(s=>byId[s.h].a['area_'+LN]))];
const questText=p=>[p.npc,p.titulo,p.resumen,p.intro,...p.pasos.flatMap(s=>[s.a,s.t]),...p.recompensas,...p.fallos,...p.versiones].join('\n');
/* «aparece en»: misiones y hogueras que nombran cada entrada */
const SEEN={};const addSeen=(id,k,v)=>{const s=(SEEN[id]||={q:new Set(),h:new Set(),b:new Set()});s[k].add(v)};
for(const p of BLOG){for(const id of mentions(questText(p)))addSeen(id,'q',p);addSeen(p.wiki,'q',p)}
const postText=p=>[p.titulo,p.resumen,p.intro,...p.secciones.flatMap(x=>[x.h,...(x.p||[]),...(Array.isArray(x.lista)?x.lista:[]),...(x.pasos||[]).map(y=>y.t)])].join('\n');
for(const p of POSTS){for(const id of (p.secciones.flatMap(x=>x.equipo||[])))if(!wById[id])throw new Error('ficha desconocida '+id+' en '+p.slug);for(const id of new Set([...mentions(postText(p)),...p.secciones.flatMap(x=>x.equipo||[])]))addSeen(id,'b',p)}
for(const {h} of all)for(const id of mentions(howOf(h,LN)+'\n'+gate(h.id,LN)))addSeen(id,'h',h.id);
const NAV=l=>[[url(l),ui[l].blogBack,''],[PG.rPath(l),ui[l].routeLink,'r'],[PG.jPath(l),ui[l].bossLink,'j'],[PG.pPath(l),ui[l].navProg,'p'],[bUrl(),ui[l].blogLink,'q'],[wUrl(),ui[l].wikiLink,'w'],[blUrl(),ui[l].bgLink,'b'],[PG.ePath(l),ui[l].gearLink,'e'],[PG.oPath(l),ui[l].onlineLink,'o']];
/* página de lectura. path: ruta en español, o {es,en} si existe en los dos idiomas */
function shell({l=LN,title,desc,path,ld,body,image,sec,scripts=[]}){
 const T=ui[l],P=typeof path==='string'?{[l]:path}:path,other=LANGS.find(x=>x!==l&&P[x]);
 return `<!DOCTYPE html><html lang="${T.htmlLang}"><head>${head({l,title,desc,path:P,extra:`<script type="application/ld+json">${JSON.stringify(ld)}</script>`,image,type:'article',blog:true})}</head><body class="blog" data-g="ds2"><a class="skip" href="#cont">${T.skip}</a>
<header class="bh"><a class="brand" href="${url(l)}"><img src="/favicon.svg" alt="" width="26" height="26"> ${esc(T.site)}</a><nav aria-label="${T.sections}">${NAV(l).map(([u,n,k])=>`<a href="${u}"${'rjp'.includes(k)?' class="mm"':''}${k&&sec===k?' aria-current="page"':''}>${n}</a>`).join('')}${other?`<a class="lgs" href="${P[other]}" hreflang="${other}" lang="${other}" title="${ui[other].name}">${other.toUpperCase()}</a>`:''}</nav><form class="qs" role="search" action="${url(l)}"><input type="search" placeholder="${T.searchPh}" aria-label="${T.searchPh}" autocomplete="off" data-src="/${l}/buscar.json?v=${V.q}" data-none="${T.searchNone}" data-near="${T.searchNear}"><div class="qr" role="listbox" aria-label="${T.searchRes}" hidden></div></form></header>
<div id="cont" tabindex="-1">${body}</div>
<footer class="bf"><p>${T.blogFoot}</p><p><a href="${url(l)}">${esc(T.site)}</a>${NAV(l).slice(1).map(([u,n])=>` · <a href="${u}">${n}</a>`).join('')} · <a href="${blUrl()}rss.xml">RSS</a> · <a href="https://ds1bonfires.romandev.app/${l}/">${T.siteDs1}</a> · <a href="https://romandev.app/${l==='en'?'en/':''}">${T.myWeb}</a></p></footer>
${PG.mnav(l,sec)}
<script src="/buscar.js?v=${V.qs}" defer></script><script src="/comun.js?v=${V.comun}" defer></script>${scripts.map(s=>`<script src="/${s}.js?v=${V[s]}" defer></script>`).join('')}
</body></html>`;
}
const crumbsLd=list=>({'@type':'BreadcrumbList',itemListElement:list.map((c,i)=>({'@type':'ListItem',position:i+1,name:c[0],item:abs(c[1])}))});
const PG=crear({LN,ui,areas,all,byId,RT,LI,url,abs,esc,img,shell,crumbsLd,wById,wImg,wUrl,wl,howOf,gate,fmt,cap,MOD,V,BLOG,POSTS,WIKI,bUrl,blUrl,bgImg:p=>bgImg(p),GAME:'Dark Souls II',WIKI_HOST:'darksouls2.wiki.fextralife.com'});
const portrait=(src,alt,w,h,eager)=>`<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}" loading="${eager?'eager':'lazy'}" decoding="async">`;
const pImg=(p,eager)=>{const e=wById[p.wiki];return e.img?portrait(wImg(e),'',e.img[0],e.img[1],eager):portrait(postImg(p),'',352,191,eager)};
function questIndex(){
 const T=ui[LN],path=bUrl(),title=T.blogTitle,desc=T.blogDesc;
 const card=(p,big)=>`<article class="post${big?' big':''}"><a href="${bUrl(p)}"><div class="pi">${pImg(p,big)}</div><div class="pc"><p class="kick">${esc(p.npc)}</p><h2>${esc(p.titulo)}</h2><p>${esc(p.resumen)}</p><p class="meta">${p.pasos.length} ${ui[LN].nSteps} · ${esc(zonesOf(p).slice(0,3).join(', '))}${zonesOf(p).length>3?'…':''}</p></div></a></article>`;
 const Q=BLOG.filter(p=>p.tipo!=='dlc'),DLC=BLOG.filter(p=>p.tipo==='dlc');const [f,...rest]=[...Q.filter(p=>p.destacada),...Q.filter(p=>!p.destacada)];
 const ld={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage',name:title,description:desc,url:abs(path),inLanguage:LN,about:{'@type':'VideoGame',name:'Dark Souls II'},hasPart:BLOG.map(p=>({'@type':'Article',headline:p.titulo,url:abs(bUrl(p)),datePublished:p.fecha}))},crumbsLd([[T.site,url(LN)],[T.blogLink,path]])]};
 return shell({title,desc,path:DOS[path]||path,ld,image:postImg(f),sec:'q',body:`<main class="bm">
<section class="bhero"><p class="kick">${T.blogKick}</p><h1>${T.blogH1}</h1><p class="lead">${T.blogLead}</p></section>
${card(f,true)}
${DLC.length?`<section class="dlcs" id="dlc"><h2>${T.dlcH2}</h2><p>${T.dlcLead}</p><div class="posts">${DLC.map(p=>card(p)).join('')}</div></section><h2 class="qh">${T.questsH2}</h2>`:''}
<div class="posts">${rest.map(p=>card(p)).join('')}</div>
</main>`});
}
/* nombre en inglés de los objetos, al lado del español: es el que usan las guías y muchos jugadores */
const enN=e=>LN==='es'&&e.en!==e.es&&!['npc','jefe','lugar'].includes(e.cat)?` · <span lang="en">${esc(e.en)}</span>`:'';
const chipW=e=>`<li><a href="${wUrl(e)}">${e.img?`<img src="${wImg(e)}" alt="" width="${e.img[0]}" height="${e.img[1]}" loading="lazy" decoding="async">`:'<i></i>'}<span>${esc(e.es)}<small>${esc(ui[LN].wikiCat1[e.cat])}${enN(e)}</small></span></a></li>`;
function questPost(p){
 const T=ui[LN],path=bUrl(p),i=BLOG.indexOf(p),npc=wById[p.wiki],seen=new Set();
 const title=p.titulo.length>58?p.titulo:`${p.titulo} · DS2`,desc=cap(p.resumen,158);
 const start=byId[p.empieza];
 const step=(s,n)=>{const x=s.h&&byId[s.h],im=x&&img('hogueras',s.h);return `<li id="paso-${n}">${PG.check('mis',p.slug+'-'+n,s.a,LN)}${x?`<a class="where" href="${url(LN,x.a,x.h)}">${im?`<img src="${im}" alt="" width="132" height="72" loading="lazy" decoding="async">`:''}<span><small>${esc(x.a['area_'+LN])}</small>${esc(x.h['nombre_'+LN])}</span></a>`:''}<div class="st"><h3>${esc(s.a)}</h3><p>${rt(s.t,seen)}</p></div></li>`};
 const list=a=>`<ul>${a.map(x=>`<li>${rt(x,seen)}</li>`).join('')}</ul>`;
 const rel=(p.relacionadas||[]).map(sl=>BLOG.find(q=>q.slug===sl)).filter(Boolean);
 const who=[npc,...WIKI.filter(e=>e!==npc&&mentions(questText(p)).has(e.id))];
 const ld={'@context':'https://schema.org','@graph':[{'@type':'Article',headline:p.titulo,description:desc,url:abs(path),inLanguage:LN,datePublished:p.fecha,dateModified:p.actualizado||p.fecha,image:SITE+postImg(p),author:{'@type':'Person',name:'Roman Myziuk',url:'https://romandev.app/'},about:{'@type':'VideoGame',name:'Dark Souls II'},mainEntityOfPage:abs(path)},crumbsLd([[T.site,url(LN)],[T.blogLink,bUrl()],[p.titulo,path]])]};
 const body=`<p>${rt(p.intro,seen)}</p>
<h2>${T.blogSteps}</h2><ol class="steps">${p.pasos.map((s,n)=>step(s,n+1)).join('')}</ol>
<h2>${T.blogRewards}</h2>${list(p.recompensas)}
<h2>${p.tipo==='dlc'?T.dlcFail:T.blogFail}</h2>${list(p.fallos)}
<h2>${T.blogVersions}</h2>${list(p.versiones)}`;
 return shell({title,desc,path:DOS[path]||path,ld,image:postImg(p),sec:'q',scripts:['partida'],body:`<main class="bm art">
<nav class="crumb" aria-label="${ui[LN].crumb}"><a href="${url(LN)}">${esc(T.site)}</a> › <a href="${bUrl()}">${T.blogLink}</a> › <span>${esc(p.npc)}</span></nav>
<header class="ah"><div><p class="kick">${p.tipo==='dlc'?T.dlcKick:T.blogQuest}</p><h1>${esc(p.titulo)}</h1><p class="lead">${esc(p.resumen)}</p><p class="meta"><time datetime="${p.fecha}">${new Date(p.fecha).toLocaleDateString(ui[LN].dateLoc,{day:'numeric',month:'long',year:'numeric'})}</time> · ${p.pasos.length} ${ui[LN].nSteps} · <a href="${wUrl(npc)}">${esc(fmt(p.tipo==='dlc'?T.about:T.whoIs,{x:p.tipo==='dlc'?npc.es:p.npc}))}</a></p></div><figure class="hero${npc.img?' por':''}">${npc.img?portrait(wImg(npc),npc.es,npc.img[0],npc.img[1],true):`<img src="${postImg(p)}" alt="${esc(start.h['nombre_'+LN])}" width="250" height="150">`}<figcaption>${npc.img?T.blogShot:''}</figcaption></figure></header>
<div class="cols"><div class="body">
${body}
<p class="src">${T.blogSource} <a href="https://darksouls2.wiki.fextralife.com/" rel="noopener" target="_blank">Fextralife ↗</a>.</p>
</div><aside class="side"><div class="box"><h2>${T.blogSummary}</h2><dl><dt>${T.blogStart}</dt><dd><a href="${url(LN,start.a,start.h)}">${esc(start.h['nombre_'+LN])}</a><br><small>${esc(start.a['area_'+LN])}</small></dd><dt>${T.blogDiff}</dt><dd>${esc(p.dificultad)}</dd><dt>${T.blogZones}</dt><dd>${esc(zonesOf(p).join(' · '))}</dd><dt>${T.blogRewards}</dt><dd>${p.recompensas.length}</dd></dl></div>
<div class="box"><h2>${T.blogBonfires}</h2><ul class="bfs">${[...new Set(p.pasos.filter(s=>s.h).map(s=>s.h))].map(id=>{const x=byId[id];return `<li><a href="${url(LN,x.a,x.h)}">${esc(x.h['nombre_'+LN])}</a></li>`}).join('')}</ul></div>
<div class="box"><h2>${T.wikiInQuest}</h2><ul class="who">${who.map(chipW).join('')}</ul></div></aside></div>
${rel.length?`<section class="rel"><h2>${T.blogRelated}</h2><div class="posts">${rel.map(q=>`<article class="post"><a href="${bUrl(q)}"><div class="pi">${pImg(q)}</div><div class="pc"><p class="kick">${esc(q.npc)}</p><h2>${esc(q.titulo)}</h2></div></a></article>`).join('')}</div></section>`:''}
<nav class="pn">${i>0?`<a href="${bUrl(BLOG[i-1])}">← ${esc(BLOG[i-1].npc)}</a>`:'<span></span>'}${i<BLOG.length-1?`<a href="${bUrl(BLOG[i+1])}">${esc(BLOG[i+1].npc)} →</a>`:''}</nav>
</main>`});
}
const CATS=Object.keys(ui[LN].wikiCats);
function wikiIndex(){
 const T=ui[LN],path=wUrl(),title=T.wikiTitle,desc=T.wikiDesc;
 const ld={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage',name:title,description:desc,url:abs(path),inLanguage:LN,about:{'@type':'VideoGame',name:'Dark Souls II'}},crumbsLd([[T.site,url(LN)],[T.wikiLink,path]])]};
 const groups=CATS.map(c=>[c,WIKI.filter(e=>e.cat===c).sort((a,b)=>a.es.localeCompare(b.es,LN))]).filter(g=>g[1].length);
 return shell({title,desc,path:DOS[path]||path,ld,sec:'w',body:`<main class="bm wk">
<section class="bhero"><p class="kick">${T.wikiKick}</p><h1>${T.wikiH1}</h1><p class="lead">${T.wikiLead}</p>
<p class="jump">${groups.map(([c,l])=>`<a href="#${c}">${T.wikiCats[c]} <small>${l.length}</small></a>`).join('')}</p></section>
${groups.map(([c,l])=>`<section class="wg" id="${c}"><h2>${T.wikiCats[c]}</h2><ul class="who grid">${l.map(chipW).join('')}</ul></section>`).join('\n')}
</main>`});
}
function wikiPage(e){
 const T=ui[LN],path=wUrl(e),seen=new Set(),s=SEEN[e.id]||{q:new Set(),h:new Set(),b:new Set()};
 const tl=`${e.es} (${e.en}) · Dark Souls II`,title=enN(e)&&tl.length<=66?tl:cap(fmt(T.wikiPageTitle,{e:e.es,c:T.wikiCat1[e.cat]}),66),d0=`${e.es}${e.en!==e.es?` (${e.en})`:''}: ${e.desc}`,desc=cap(d0.length<100?d0+' '+e.datos.map(([k,v])=>`${k}: ${v}.`).join(' '):d0,158);
 const src='https://darksouls2.wiki.fextralife.com/'+encodeURIComponent(e.pagina).replace(/%2C/g,',');
 const rows=[[T.wikiCat,T.wikiCat1[e.cat]],...(e.en!==e.es?[[T.wikiNameEn,esc(e.en)]]:[]),...e.datos.map(([k,v])=>[esc(k),wl(esc(v),seen,e.id)])];
 const qs=[...s.q],hs=[...s.h].map(id=>byId[id]);
 const same=WIKI.filter(x=>x.cat===e.cat&&x!==e);
 const ld={'@context':'https://schema.org','@graph':[{'@type':'WebPage',name:title,description:desc,url:abs(path),inLanguage:LN,about:{'@type':'Thing',name:e.en,alternateName:e.es,description:desc},...(e.img?{primaryImageOfPage:{'@type':'ImageObject',url:SITE+wImg(e)}}:{}),isPartOf:{'@type':'WebSite',name:T.site,url:abs(url(LN))}},crumbsLd([[T.site,url(LN)],[T.wikiLink,wUrl()],[e.es,path]])]};
 return shell({title,desc,path:DOS[path]||path,ld,image:wImg(e),sec:'w',body:`<main class="bm art wk">
<nav class="crumb" aria-label="${ui[LN].crumb}"><a href="${url(LN)}">${esc(T.site)}</a> › <a href="${wUrl()}">${T.wikiLink}</a> › <a href="${wUrl()}#${e.cat}">${T.wikiCats[e.cat]}</a> › <span>${esc(e.es)}</span></nav>
<header class="ah"><div><p class="kick">${T.wikiCat1[e.cat]}</p><h1>${esc(e.es)}</h1>${e.en!==e.es?`<p class="alt" lang="en">${esc(e.en)}</p>`:''}<p class="lead">${wl(esc(e.desc),seen,e.id)}</p></div>${e.img?`<figure class="hero ${e.img[1]>e.img[0]?'por':e.img[0]<200?'ico':''}">${portrait(wImg(e),e.es,e.img[0],e.img[1],true)}</figure>`:''}</header>
<div class="cols"><div class="body">
<dl class="facts">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
${PG.tipOf(e)}${qs.length||hs.length||s.b.size?`<h2>${T.wikiSeen}</h2>`:''}
${s.b.size?`<h3>${T.bgLink}</h3><ul>${[...s.b].map(p=>`<li><a href="${blUrl(p)}">${esc(p.titulo)}</a></li>`).join('')}</ul>`:''}
${qs.length?`<h3>${T.wikiQuests}</h3><ul>${qs.map(p=>`<li><a href="${bUrl(p)}">${esc(p.titulo)}</a></li>`).join('')}</ul>`:''}
${hs.length?`<h3>${T.wikiBonfires}</h3><ul>${hs.map(x=>`<li><a href="${url(LN,x.a,x.h)}">${esc(x.h['nombre_'+LN])}</a> <small>${esc(x.a['area_'+LN])}</small></li>`).join('')}</ul>`:''}
<p class="src">${T.wikiSource} <a href="${src}" rel="noopener" target="_blank">Fextralife ↗</a>.</p>
</div><aside class="side"><div class="box"><h2>${T.wikiCats[e.cat]}</h2><ul class="who">${same.slice(0,12).map(chipW).join('')}</ul>${same.length>12?`<p><a href="${wUrl()}#${e.cat}">${fmt(T.seeMore,{n:same.length})} →</a></p>`:''}</div></aside></div>
</main>`});
}
/* ---------- blog ---------- */
const bgImg=p=>{const [k,id]=p.img.split(':');if(k==='wiki'){const e=wById[id];if(!e)throw new Error('img '+p.img);return {src:wImg(e),w:e.img[0],h:e.img[1],por:e.img[1]>e.img[0]}}const im=img('hogueras',id);if(!im)throw new Error('img '+p.img);return {src:im,w:352,h:191}};
const kOf=p=>ui[LN].bgTipo1[p.tipo];
const equipCard=e=>{const T1=ui[LN];const d=Object.fromEntries(e.datos);const req=d[T1.kReq],where=T1.kWhere.map(k=>d[k]).find(Boolean);return `<li><a href="${wUrl(e)}">${e.img?`<img src="${wImg(e)}" alt="" width="${e.img[0]}" height="${e.img[1]}" loading="lazy" decoding="async">`:'<i></i>'}<span><b>${esc(e.es)}</b><small>${esc(ui[LN].wikiCat1[e.cat])}${enN(e)}${req?' · '+(req===T1.reqNone?T1.noReq:esc(req)):''}</small>${where?`<em>${esc(cap(where,120))}</em>`:''}</span></a></li>`};
function blogIndex(){
 const T=ui[LN],path=blUrl(),title=T.bgTitle,desc=T.bgDesc;
 const card=p=>{const m=bgImg(p);return `<article class="post"><a href="${blUrl(p)}"><div class="pi${m.por?'':' wide'}">${portrait(m.src,'',m.w,m.h)}</div><div class="pc"><p class="kick">${esc(kOf(p))}${p.sinSpoilers?' · '+T.bgNoSpoil:''}</p><h2>${esc(p.titulo)}</h2><p>${esc(p.resumen)}</p></div></a></article>`};
 const groups=Object.keys(T.bgTipos).map(t=>[t,POSTS.filter(p=>p.tipo===t)]).filter(g=>g[1].length);
 const ld={'@context':'https://schema.org','@graph':[{'@type':'Blog',name:title,description:desc,url:abs(path),inLanguage:LN,about:{'@type':'VideoGame',name:'Dark Souls II'},blogPost:POSTS.map(p=>({'@type':'BlogPosting',headline:p.titulo,url:abs(blUrl(p)),datePublished:p.fecha}))},crumbsLd([[T.site,url(LN)],[T.bgLink,path]])]};
 return shell({title,desc,path:DOS[path]||path,ld,sec:'b',image:bgImg(POSTS[0]).src,body:`<main class="bm">
<section class="bhero"><p class="kick">${T.bgKick}</p><h1>${T.bgH1}</h1><p class="lead">${T.bgLead}</p><p class="jump">${groups.map(([t,l])=>`<a href="#${t}">${T.bgTipos[t]} <small>${l.length}</small></a>`).join('')}</p></section>
${groups.map(([t,l])=>`<section class="wg" id="${t}"><h2>${T.bgTipos[t]}</h2><div class="posts">${l.map(card).join('')}</div></section>`).join('\n')}
</main>`});
}
function blogPost(p){
 const T=ui[LN],path=blUrl(p),i=POSTS.indexOf(p),seen=new Set(),m=bgImg(p);
 const title=p.titulo.length>58?p.titulo:`${p.titulo} · DS2`,desc=cap(p.resumen,158);
 const sid=x=>slug(x.h||''),wide=p.secciones.filter(x=>x.h),toc=wide.length>3?`<nav class="toc" aria-label="${T.toc}"><b>${T.toc}</b><ol>${wide.map(x=>`<li><a href="#${sid(x)}">${esc(x.h)}</a></li>`).join('')}</ol></nav>`:'';
 const lista=x=>(x.lista==='@viaje'?all.filter(y=>y.h.viaje).map(y=>`[[${y.h.id}]] (${y.a['area_'+LN]})`):x.lista||[]);
 const tabla=x=>x.tabla?`<div class="tw"><table><thead><tr>${x.tabla.cab.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${x.tabla.filas.map(f=>`<tr>${f.map((c,i)=>i?`<td>${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
 const widget=x=>x.widget==='agilidad'?`<div class="calc"><label>${T.lAdp} <input id="adp" type="number" inputmode="numeric" min="1" max="99" value="10"></label><label>${T.lAtn} <input id="atn" type="number" inputmode="numeric" min="1" max="99" value="10"></label><p id="agr" role="status"></p></div>`:'';
 const rel=[...POSTS.filter(q=>q!==p&&q.tipo===p.tipo),...POSTS.filter(q=>q.tipo!==p.tipo)],k0=rel.findIndex(q=>POSTS.indexOf(q)>i),rel3=[...rel.slice(Math.max(0,k0)),...rel].slice(0,3);
 const sec=x=>{const eq=(x.equipo||[]).map(id=>wById[id]),li=lista(x);return `<section class="bsec"${x.h?` id="${sid(x)}"`:''}>${x.h?`<h2>${esc(x.h)}</h2>`:''}${(x.p||[]).map(t=>`<p>${rt(t,seen)}</p>`).join('')}${li.length?`<ul${x.lista==='@viaje'?' class="two"':''}>${li.map(t=>`<li>${rt(t,seen)}</li>`).join('')}</ul>`:''}${tabla(x)}${widget(x)}${x.pasos?`<ol class="steps">${x.pasos.map((s,n)=>{const y=byId[s.h];if(!y)throw new Error('hoguera desconocida '+s.h);const im=img('hogueras',s.h);return `<li><a class="where" href="${url(LN,y.a,y.h)}">${im?`<img src="${im}" alt="" width="132" height="72" loading="lazy" decoding="async">`:''}<span><small>${esc(y.a['area_'+LN])}</small>${esc(y.h['nombre_'+LN])}</span></a><div class="st"><p>${rt(s.t,seen)}</p></div></li>`}).join('')}</ol>`:''}${eq.length?`<ul class="eq">${eq.map(equipCard).join('')}</ul>`:''}</section>`};
 const cred=p.credito?`<aside class="cred"><h2>${T.bgCredit}</h2>${p.credito.map(c=>`<p><a href="${esc(c.url)}" rel="noopener" target="_blank"><b>${esc(c.nombre)}</b> ↗</a> ${esc(c.que)} <small>Fuente: <a href="${esc(c.fuente)}" rel="noopener" target="_blank">${esc(c.fuenteNombre)} ↗</a></small></p>`).join('')}</aside>`:'';
 const ld={'@context':'https://schema.org','@graph':[{'@type':'BlogPosting',headline:p.titulo,description:desc,url:abs(path),inLanguage:LN,datePublished:p.fecha,dateModified:p.actualizado||p.fecha,image:SITE+m.src,author:{'@type':'Person',name:'Roman Myziuk',url:'https://romandev.app/'},about:{'@type':'VideoGame',name:'Dark Souls II'},mainEntityOfPage:abs(path)},crumbsLd([[T.site,url(LN)],[T.bgLink,blUrl()],[p.titulo,path]])]};
 return shell({title,desc,path:DOS[path]||path,ld,image:m.src,sec:'b',scripts:p.secciones.map(x=>x.widget).filter(Boolean),body:`<main class="bm art bg">
<nav class="crumb" aria-label="${ui[LN].crumb}"><a href="${url(LN)}">${esc(T.site)}</a> › <a href="${blUrl()}">${T.bgLink}</a> › <a href="${blUrl()}#${p.tipo}">${T.bgTipos[p.tipo]}</a></nav>
<header class="ah"><div><p class="kick">${esc(kOf(p))}${p.sinSpoilers?` · <span class="nosp">${T.bgNoSpoil}</span>`:''}</p><h1>${esc(p.titulo)}</h1><p class="lead">${esc(p.resumen)}</p><p class="meta"><time datetime="${p.fecha}">${new Date(p.fecha).toLocaleDateString(ui[LN].dateLoc,{day:'numeric',month:'long',year:'numeric'})}</time></p></div><figure class="hero${m.por?' por':m.w<200?' ico':''}">${portrait(m.src,'',m.w,m.h,true)}</figure></header>
<div class="body wide"><p class="intro">${rt(p.intro,seen)}</p>${toc}${cred}
${p.secciones.map(sec).join('\n')}
<p class="src">${T.bgSource} <a href="https://darksouls2.wiki.fextralife.com/" rel="noopener" target="_blank">Fextralife ↗</a>.</p></div>
<section class="rel"><h2>${T.bgMore}</h2><div class="posts">${rel3.map(q=>{const y=bgImg(q);return `<article class="post"><a href="${blUrl(q)}"><div class="pi${y.por?'':' wide'}">${portrait(y.src,'',y.w,y.h)}</div><div class="pc"><p class="kick">${esc(kOf(q))}</p><h2>${esc(q.titulo)}</h2></div></a></article>`}).join('')}</div></section>
<nav class="pn">${i>0?`<a href="${blUrl(POSTS[i-1])}">← ${esc(cap(POSTS[i-1].titulo,48))}</a>`:'<span></span>'}${i<POSTS.length-1?`<a href="${blUrl(POSTS[i+1])}">${esc(cap(POSTS[i+1].titulo,48))} →</a>`:''}</nav>
</main>`});
}
function writeExtra(){
 /* índice del buscador: t título, o otro nombre, a alias, c tipo, u url, i imagen, r prioridad */
 const C=ui[LN].wikiCat1,T=ui[LN],o=LN==='es'?'en':'es',pag=[[T.routeH1,T.routeLink,PG.rPath(LN)],[T.bossH1,T.bossLink,PG.jPath(LN)],[T.progH1,T.progLink,PG.pPath(LN)],[T.gearH1,T.gearLink,PG.ePath(LN)],[T.online.h1,T.onlineLink,PG.oPath(LN),T.online.title],[T.blogH1||T.blogTitle,T.blogLink,bUrl()],[T.wikiH1,T.wikiLink,wUrl()],[T.bgH1||T.bgTitle,T.bgLink,blUrl()]].map(([t,c,u,a])=>({t,c,u,...(a?{a}:{}),r:0,p:1}));
 write(`/${LN}/buscar.json`,JSON.stringify([...pag,...WIKI.map(e=>({t:e.es,o:LN==='es'?e.en:e.es0,a:e.alias.join(' '),...(LN==='es'&&e.en!==e.es?{e:1}:{}),c:C[e.cat],u:wUrl(e),i:wImg(e),r:0})),...BLOG.map(p=>({t:p.titulo,o:p.npc,c:p.tipo==='dlc'?T.dlcKick:T.blogQuest,u:bUrl(p),i:postImg(p),r:1})),...all.map(({a,h})=>({t:h['nombre_'+LN],o:h['nombre_'+o],c:T.bonfireW+' · '+a['area_'+LN],u:url(LN,a,h),i:img('hogueras',h.id),r:2})),...POSTS.map(p=>({t:p.titulo,c:T.bgLink+' · '+kOf(p),u:blUrl(p),i:bgImg(p).src,r:1})),...areas.map(a=>({t:a['area_'+LN],o:a['area_'+o],c:T.fArea,u:url(LN,a),i:img('areas',a.id),r:2}))].map(x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v!=='')))));
 write(blUrl()+'rss.xml',rss({SITE,esc,l:LN,title:T.bgTitle,desc:T.bgDesc,path:blUrl(),items:[...POSTS.map(p=>({t:p.titulo,u:blUrl(p),f:p.fecha,d:p.resumen})),...BLOG.map(p=>({t:p.titulo,u:bUrl(p),f:p.fecha,d:p.resumen}))].sort((a,b)=>a.f<b.f?1:a.f>b.f?-1:0)}));
 const out=[bUrl(),wUrl()];write(bUrl()+'index.html',questIndex());write(wUrl()+'index.html',wikiIndex());
 for(const p of BLOG){write(bUrl(p)+'index.html',questPost(p));out.push(bUrl(p))}
 for(const e of WIKI){write(wUrl(e)+'index.html',wikiPage(e));out.push(wUrl(e))}
 write(blUrl()+'index.html',blogIndex());out.push(blUrl());for(const p of POSTS){write(blUrl(p)+'index.html',blogPost(p));out.push(blUrl(p))}
 return out;
}
return {PG,NAV,QB,wl,bUrl,wUrl,blUrl,BLOG,POSTS,writeExtra};
}
const CT=Object.fromEntries(LANGS.map(l=>[l,contenido(l)]));
if(faltan.size){console.error('Sin traducir al inglés (src/en.json):\n'+[...faltan].join('\n'));process.exit(1)}

// orden de las áreas en el menú de viaje del juego (difiere del orden de la ruta)
const swap=(arr,a,b)=>{const i=arr.findIndex(x=>x.id===a),j=arr.findIndex(x=>x.id===b);[arr[i],arr[j]]=[arr[j],arr[i]];return arr};
const menu=swap(swap([...areas],'things-betwixt','majula'),'belfry-luna','sinner-s-rise');
// adorno dorado del centro del marco
const ORN=`<svg class="orn" viewBox="0 0 130 18" aria-hidden="true"><g fill="none" stroke="#b39556" stroke-width="1.3"><path d="M2 9h40M88 9h40"/><path d="M42 9c6-7 14-7 18 0M88 9c-6-7-14-7-18 0"/><path d="M60 9c2 4 8 4 10 0M42 9c6 6 12 6 16 2M88 9c-6 6-12 6-16 2"/><circle cx="65" cy="6" r="2.4" fill="#b39556"/></g></svg>`;
function page(l,a,h){
 const T=ui[l],{PG,NAV}=CT[l];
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
 const strips=menu.map(x=>`<div class="strip" data-area="${x.slug[l]}" role="list" aria-label="${T.bonfiresOf}: ${esc(nm(x,l,'area'))}"${x===cur?'':' hidden'}>${x.hogueras.map((y,i)=>`<a class="bf" role="listitem" href="${url(l,x,y)}" data-id="${y.id}" data-slug="${y.slug[l]}" data-name="${esc(nm(y,l,'nombre'))}"${(det[y.id]?.imagen?'/'+det[y.id].imagen:img('hogueras',y.id))?` data-img="${esc(det[y.id]?.imagen?'/'+det[y.id].imagen:img('hogueras',y.id))}"`:''}><span class="bn">${esc(nm(y,l,'nombre'))}</span><span class="n" title="${T.intensity}">1</span></a>`).join('')}${'<span class="bf empty" aria-hidden="true"></span>'.repeat(Math.max(0,5-x.hogueras.length))}</div>`).join('');
 const langs=LANGS.map(x=>`<a href="${path[x]}" hreflang="${x}" lang="${x}"${x===l?' aria-current="true"':''}>${x.toUpperCase()}</a>`).join('');
 const barTitle=cur.slug[l]&&nm(cur,l,'area');
 const home=areas[1].hogueras[0];
 const heading=`<div class="title" id="btitle">${esc(nm(h||home,l,'nombre'))}</div>`;
 return `<!DOCTYPE html><html lang="${T.htmlLang}"><head>${head({l,title,desc,path,extra:ld,image:h?img('hogueras',h.id):a?img('areas',a.id):'',type:h?'article':'website'})}</head><body data-g="ds2"${h?'':' class="conportada"'}>
<div id="bg"></div><div class="vignette"></div>
<main id="app" data-ui='${esc(JSON.stringify({markLit:T.markLit,lit:T.lit,resetConfirm:T.resetConfirm,home:nm(home,l,'nombre'),unknown:T.unknown,selectArea:T.selectArea,selectBonfire:T.selectBonfire,play:T.play,pause:T.pause,mute:T.mute,unmute:T.unmute,playing:T.playing,close:T.close,map:T.map,mapIntro:T.mapIntro,optional:T.optional,toConfirm:T.toConfirm,boss:T.boss,req:T.req,mapPath:T.mapPath,mapBonfires:T.mapBonfires,mapBonfire:T.mapBonfire,mapBosses:T.mapBosses,mapSearch:T.mapSearch,mapNone:T.mapNone,mapAll:T.mapAll,mapIntroPath:T.mapIntroPath,routes:`/${l}/rutas.json?v=${V.rt}`}))}'>
<a class="sigue" id="sigue" href="#" hidden><img alt="" width="58" height="38"><span><small>${T.keepGoing}</small><b></b></span></a>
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
<div class="top" id="top"><button class="ctl" id="menub" type="button" aria-expanded="false" aria-controls="tmenu">☰ ${T.menuLbl}</button><button class="ctl" id="srcb" type="button" data-buscar>${T.navSearch}</button><button class="ctl" id="mapb" type="button">${T.map}</button><div class="tmenu" id="tmenu"><nav class="langs" aria-label="${T.langLabel}">${langs}</nav><button class="ctl" id="play" aria-pressed="false">${T.play}</button><button class="ctl" id="mute" aria-pressed="false">${T.mute}</button><label class="vol"><span aria-hidden="true">♪</span><input type="range" id="vol" min="0" max="100" step="1" value="25" aria-label="${T.volume}"></label><label class="ctl">${T.loadMusic}<input type="file" id="file" accept="audio/*"></label><button class="ctl" id="resetp" type="button" hidden>${T.resetProgress}</button></div></div>
<nav class="sites" aria-label="${T.sections}">${h?'':`<a class="lmore" href="#land">${a?T.moreArea:T.moreHome} ↓</a>`}${NAV(l).slice(1).map(([u,n])=>`<a class="blogl" href="${u}">${n}</a>`).join('')}<span>${T.moreSites}:</span><a href="https://ds1bonfires.romandev.app/${l}/" rel="noopener">${T.siteDs1}</a><a href="https://romandev.app/${l==='en'?'en/':''}" rel="noopener">${T.myWeb}</a></nav>
<div class="note" id="note">${fmt(T.tagline,{n:total,m:areas.length})} ${T.credits}</div>
<div id="dim"></div><aside id="detail" role="dialog" aria-label="${esc(h?nm(h,l,'nombre'):'')}"${h?' data-initial':' hidden'}>${h?detail(l,a,h):''}</aside>
<aside id="routes" aria-label="${T.map}" hidden></aside>
<audio id="aud" loop preload="none" src="/majula.mp3"></audio>
${h?'':PG.land(l,a)}
${PG.mnav(l,'v')}
<script src="/app.js?v=${V.js}" defer></script><script src="/buscar.js?v=${V.qs}" defer></script><script src="/comun.js?v=${V.comun}" defer></script></body></html>`;
}

rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true});
const write=(p,c)=>{const f=join('dist',p);mkdirSync(join(f,'..'),{recursive:true});writeFileSync(f,c)};
const urls=[];
for(const l of LANGS){
 const {PG}=CT[l];
 write(url(l)+'index.html',page(l));urls.push(url(l));
 for(const a of areas){write(url(l,a)+'index.html',page(l,a));urls.push(url(l,a));
  for(const h of a.hogueras){write(url(l,a,h)+'index.html',page(l,a,h));urls.push(url(l,a,h))}}
 /* árbol para el mapa de rutas: i = orden en la ruta, p = hoguera anterior */
 write(url(l)+'rutas.json',JSON.stringify(all.map(({a,h},i)=>({id:h.id,i,n:nm(h,l,'nombre'),a:nm(a,l,'area'),u:url(l,a,h),p:RT[h.id].from,b:RT[h.id].jefe[LI[l]]||'',q:RT[h.id].req[LI[l]]||'',o:RT[h.id].opt,c:RT[h.id].conf,g:img('hogueras',h.id)?1:0}))));
 write(PG.rPath(l)+'index.html',PG.ruta(l));urls.push(PG.rPath(l));write(PG.jPath(l)+'index.html',PG.jefes(l));urls.push(PG.jPath(l));write(PG.pPath(l)+'index.html',PG.partida(l));urls.push(PG.pPath(l));write(PG.ePath(l)+'index.html',PG.equipo(l));urls.push(PG.ePath(l));write(PG.oPath(l)+'index.html',PG.online(l));urls.push(PG.oPath(l));
 write(url(l)+'details.json',JSON.stringify(Object.fromEntries(all.map(({a,h})=>[url(l,a,h),{t:meta(l,a,h).title,d:meta(l,a,h).desc,h:detail(l,a,h),x:Object.fromEntries(LANGS.map(y=>[y,url(y,a,h)]))}]))));
 write(url(l)+'data.json',JSON.stringify(areas.map(a=>({id:a.id,name:nm(a,l,'area'),dlc:a.dlc,url:url(l,a),bonfires:a.hogueras.map(h=>({id:h.id,name:nm(h,l,'nombre'),url:url(l,a,h),img:img('hogueras/t',h.id)||img('hogueras',h.id)||img('areas',a.id),opt:RT[h.id].opt?1:0}))}))));
}
const bls=LANGS.map(l=>CT[l].writeExtra()),bl=bls.flat();
const LM=Object.fromEntries([...ORI.BLOG,...ORI.POSTS].flatMap((p,i)=>LANGS.map(l=>[uDe(l,i<ORI.BLOG.length?0:2,p),p.actualizado||p.fecha])));
// equivalentes entre idiomas para el sitemap (mismo orden en cada idioma)
const per=urls.length/LANGS.length;
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map((u,i)=>`<url><loc>${abs(u)}</loc><lastmod>${MOD}</lastmod>${LANGS.map((x,j)=>`<xhtml:link rel="alternate" hreflang="${x}" href="${abs(urls[i%per+j*per])}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${abs(urls[i%per+LANGS.indexOf(DEFAULT)*per])}"/></url>`).join('\n')}\n${bl.map(u=>`<url><loc>${abs(u)}</loc><lastmod>${LM[u]||MOD}</lastmod>${LANGS.map(x=>`<xhtml:link rel="alternate" hreflang="${x}" href="${abs(DOS[u][x])}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${abs(DOS[u][DEFAULT])}"/></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('index.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(ui.en.site)}</title><meta name="msvalidate.01" content="759065AFB6F41281738379F2C6B9E1FA"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${SITE}/en/">${LANGS.map(x=>`<link rel="alternate" hreflang="${x}" href="${abs(url(x))}">`).join('')}<link rel="alternate" hreflang="x-default" href="${abs(url(DEFAULT))}"><noscript><meta http-equiv="refresh" content="0;url=/en/"></noscript><script>var l=(navigator.language||'en').slice(0,2);location.replace('/'+(${JSON.stringify(LANGS)}.includes(l)?l:'en')+'/')</script></head><body><p>${LANGS.map(x=>`<a href="${url(x)}">${ui[x].name}</a>`).join(' · ')}</p></body></html>`);
const lk=l=>CT[l].NAV(l).map(([u,n])=>[u,n]);
write('404.html',e404({ui,css:V.blog,qs:V.qs,q:V.q,links:{es:lk('es'),en:lk('en')}}));
for(const l of LANGS)write(`manifest-${l}.webmanifest`,JSON.stringify({name:ui[l].site,short_name:ui[l].site,description:ui[l].homeDesc,lang:l,start_url:url(l),scope:'/',display:'standalone',background_color:'#141619',theme_color:'#1b1209',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/icon-512.png',sizes:'512x512',type:'image/png'},{src:'/favicon.svg',sizes:'any',type:'image/svg+xml'}]}));
cpSync('public','dist',{recursive:true});
cpSync('src/style.css','dist/style.css');cpSync('src/blog.css','dist/blog.css');cpSync('src/app.js','dist/app.js');cpSync('src/buscar.js','dist/buscar.js');for(const f of ['partida.js','equipo.js','online.js','comun.js','comun.css'])cpSync('src/'+f,'dist/'+f);
write('sw.js',readFileSync('src/sw.js','utf8').replace('__V__',createHash('sha1').update(JSON.stringify(V)+MOD+ver('src/rutas.json')+ver('src/hogueras.json')+ver('src/i18n.json')+ver('src/paginas.mjs')).digest('hex').slice(0,10)));cpSync('src/agilidad.js','dist/agilidad.js');
if(existsSync('majula.mp3'))cpSync('majula.mp3','dist/majula.mp3')
console.log(`OK: ${urls.length+bl.length} páginas (${bl.length} de misiones y wiki), ${total} hogueras, ${areas.length} áreas, SITE=${SITE}`);
