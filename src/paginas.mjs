// Páginas «Ruta» y «Jefes» (en todos los idiomas), 404 y RSS. Este archivo es igual en hogueras-ds1 y hogueras-ds2.
import {readFileSync} from 'node:fs';
/* debilidades y cifras de las fichas (en español) → inglés */
const EN={sangrado:'bleed',magia:'magic',oscuridad:'dark',veneno:'poison',contundente:'strike','golpes contundentes':'strike',rayo:'lightning',fuego:'fire',cortante:'slash',perforante:'thrust',estocadas:'thrust','físico':'physical'};
const dmg=(v,l)=>l==='es'?v:v.split(/,\s*/).map(x=>{if(!EN[x])throw new Error('daño sin traducir: '+x);return EN[x]}).join(', ');
const num=(v,l)=>l==='es'?v:v.replace(/(\d)\.(\d{3})/g,'$1,$2').replace(/ y /g,' and ').replace('en total','in total').replace(/cada un[oa]/,'each');

export function crear(c){
 const {ui,areas,all,byId,RT,LI,url,abs,esc,img,shell,crumbsLd,wById,wImg,wUrl,wl,howOf,gate,fmt,cap,GAME,WIKI_HOST}=c;
 const J=JSON.parse(readFileSync('src/jefes.json','utf8')).jefes.map(j=>{const w=wById[j.id];if(!w)throw new Error('jefe sin ficha '+j.id);if(!byId[j.h])throw new Error('hoguera desconocida '+j.h);
  const d=j.sinDatos?{}:Object.fromEntries(w.datos);return {...j,w,key:j.clave||j.id,name:j.nom||[w.es,w.en],d}});
 const SEG={es:['ruta','jefes'],en:['route','bosses']};
 const L2=Object.keys(SEG);
 const rPath=l=>`/${l}/${SEG[l][0]}/`,jPath=l=>`/${l}/${SEG[l][1]}/`;
 const paths=f=>Object.fromEntries(L2.map(l=>[l,f(l)]));
 const byH={};for(const j of J)(byH[j.h]||=[]).push(j);
 const nm=(o,l,k)=>o[k+'_'+l];
 const tag=(j,l)=>j.dlc&&j.t==='m'?ui[l].boss_md:ui[l]['boss_'+j.t];
 const jUrl=(j,l)=>jPath(l)+'#'+j.key;
 const check=(k,id,name,l)=>`<label class="ck"><input type="checkbox" data-k="${k}" value="${id}"><span class="sr">${esc(k==='lit'?ui[l].ckLit:ui[l].ckBoss)}: ${esc(name)}</span></label>`;
 const bar=(k,total,l)=>`<div class="pbar" data-k="${k}" data-total="${total}"><p><b class="pn0">0</b> / ${total} ${esc(k==='lit'?ui[l].mapBonfires:ui[l].mapBosses)}</p><i><s></s></i></div>`;
 const tools=l=>{const T=ui[l];return `<div class="ptools"><p>${T.saveNote}</p><p><button type="button" id="pexp">${T.saveExport}</button><label class="fbtn">${T.saveImport}<input type="file" id="pimp" accept="application/json,.json"></label></p><p id="pmsg" role="status"></p></div>`};
 const data=l=>`<script type="application/json" id="ptxt">${JSON.stringify({ok:ui[l].saveOk,bad:ui[l].saveBad,ask:ui[l].saveAsk}).replace(/</g,'\\u003c')}</script>`;

 /* ---------- ruta: todas las hogueras en orden, por zonas ---------- */
 function ruta(l){
  const T=ui[l],path=paths(rPath),title=T.routeTitle,desc=fmt(T.routeDesc,{n:all.length,m:areas.length});
  const seen=new Set();
  const li=(a,h)=>{const r=RT[h.id],g=gate(h.id,l),name=nm(h,l,'nombre'),bs=byH[h.id]||[],how=esc(howOf(h,l));
   return `<li id="${h.id}">${check('lit',h.id,name,l)}<div><h3><a href="${url(l,a,h)}">${esc(name)}</a>${r.opt?` <small class="tg">${T.optional}</small>`:''}${h.viaje?` <small class="tg tv">${T.travelBadge}</small>`:''}</h3>${g?`<p class="rq">${esc(g)}</p>`:''}<p>${l==='es'?wl(how,seen):how}</p>${bs.length?`<p class="nb"><b>${T.bossesNext}:</b> ${bs.map(j=>`<a href="${jUrl(j,l)}">${esc(j.name[LI[l]])}</a>`).join(', ')}</p>`:''}</div></li>`};
  const im=a=>img('areas',a.id)||img('hogueras',a.hogueras[0].id);
  const ld={'@context':'https://schema.org','@graph':[{'@type':'Article',headline:title,description:desc,url:abs(path[l]),inLanguage:l,datePublished:'2026-12-27',dateModified:c.MOD,image:abs('/og.png'),author:{'@type':'Person',name:'Roman Myziuk',url:'https://romandev.app/'},about:{'@type':'VideoGame',name:GAME}},{'@type':'ItemList',name:title,numberOfItems:areas.length,itemListElement:areas.map((a,i)=>({'@type':'ListItem',position:i+1,name:nm(a,l,'area'),url:abs(url(l,a))}))},crumbsLd([[T.site,url(l)],[T.routeLink,path[l]]])]};
  return shell({l,title,desc,path,ld,sec:'r',scripts:['partida'],body:`<main class="bm">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.routeLink}</p><h1>${T.routeH1}</h1><p class="lead">${fmt(T.routeLead,{n:all.length,m:areas.length})}</p></section>
${T.routeNote.map(p=>`<p class="rnote">${p}</p>`).join('')}
<div class="pwrap">${bar('lit',all.length,l)}${tools(l)}</div>
<nav class="jump rj" aria-label="${T.areas}">${areas.map((a,i)=>`<a href="#${a.id}"><small>${i+1}</small> ${esc(nm(a,l,'area'))}</a>`).join('')}</nav>
${areas.map((a,i)=>`<section class="rz" id="${a.id}"><header>${im(a)?`<img src="${im(a)}" alt="" width="160" height="90" loading="lazy" decoding="async">`:''}<div><p class="kick">${T.fArea} ${i+1}${a.dlc?' · DLC '+esc(a.dlc):''}</p><h2><a href="${url(l,a)}">${esc(nm(a,l,'area'))}</a></h2></div></header>${a.nota&&l==='es'?`<p class="rn">${esc(a.nota)}</p>`:''}<ol class="rl">${a.hogueras.map(h=>li(a,h)).join('')}</ol></section>`).join('\n')}
${data(l)}</main>`});
 }

 /* ---------- jefes ---------- */
 const groups=l=>{const base=J.filter(j=>!j.dlc),out=[[ui[l].bossBase,'base',base]];ui[l].bossDlcs.forEach((n,i)=>{const g=J.filter(j=>j.dlc===i+1);if(g.length)out.push([n,'dlc'+(i+1),g])});return out};
 function jefes(l){
  const T=ui[l],i0=LI[l],path=paths(jPath),title=fmt(T.bossTitle,{n:J.length}),desc=fmt(T.bossDesc,{n:J.length});let n=0;
  const card=j=>{n++;const x=byId[j.h],name=j.name[i0],pv=j.d.PV,row=(k,v)=>v?`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`:'';
   return `<li class="jf" id="${j.key}" data-t="${j.t}">${check('boss',j.key,name,l)}<div class="ji">${j.w.img?`<img src="${wImg(j.w)}" alt="" width="${j.w.img[0]}" height="${j.w.img[1]}" loading="lazy" decoding="async">`:''}</div><div class="jb"><h3><span>${n}.</span> ${l==='es'?`<a href="${wUrl(j.w)}">${esc(name)}</a>`:esc(name)} <small class="tg ${j.t}">${tag(j,l)}</small></h3>
<p class="nb">${T.bossNear}: <a href="${url(l,x.a,x.h)}">${esc(nm(x.h,l,'nombre'))}</a> <small>${esc(nm(x.a,l,'area'))}</small></p>
<dl>${row(T.hp,pv&&num(pv,l))}${row(T.souls,j.d.Almas&&num(j.d.Almas,l))}${row(T.weak,j.d['Débil a']&&dmg(j.d['Débil a'],l))}${row(T.immune,j.d['Inmune']&&dmg(j.d['Inmune'],l))}</dl><p>${esc(j.tip[i0])}</p></div></li>`};
  const gs=groups(l);
  const ld={'@context':'https://schema.org','@graph':[{'@type':'Article',headline:title,description:desc,url:abs(path[l]),inLanguage:l,datePublished:'2026-12-27',dateModified:c.MOD,image:abs('/og.png'),author:{'@type':'Person',name:'Roman Myziuk',url:'https://romandev.app/'},about:{'@type':'VideoGame',name:GAME}},{'@type':'ItemList',name:title,numberOfItems:J.length,itemListElement:J.map((j,i)=>({'@type':'ListItem',position:i+1,name:j.name[i0],url:abs(jUrl(j,l))}))},crumbsLd([[T.site,url(l)],[T.bossLink,path[l]]])]};
  const kinds=['m','a','o'].filter(k=>J.some(j=>j.t===k));
  return shell({l,title,desc,path,ld,sec:'j',scripts:['partida'],body:`<main class="bm">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.bossLink}</p><h1>${T.bossH1}</h1><p class="lead">${fmt(T.bossLead,{n:J.length,o:J.filter(j=>j.t==='m'&&!j.dlc).length})}</p></section>
<div class="pwrap">${bar('boss',J.length,l)}${tools(l)}</div>
<div class="jfil" role="group" aria-label="${T.bossFilter}"><button type="button" data-f="" aria-pressed="true">${T.bossAll}</button>${kinds.map(k=>`<button type="button" data-f="${k}" aria-pressed="false">${T['boss_'+k]}</button>`).join('')}<button type="button" data-f="left" aria-pressed="false">${T.bossLeft}</button></div>
${gs.map(([t,id,g])=>`<section class="wg" id="${id}"><h2>${esc(t)}</h2><ol class="jl">${g.map(card).join('')}</ol></section>`).join('\n')}
<p class="src">${T.bossSrc} <a href="https://${WIKI_HOST}/Bosses" rel="noopener" target="_blank">Fextralife ↗</a>.</p>
${data(l)}</main>`});
 }
 /* jefes que se combaten desde una hoguera (para su ficha) */
 const near=(id,l)=>{const T=ui[l],b=byH[id]||[];return b.length?`<section class="card quests"><h2>${T.bossesNext}</h2><ul>${b.map(j=>`<li><a href="${jUrl(j,l)}">${esc(j.name[LI[l]])}</a> <span>${esc(cap(j.tip[LI[l]],120))}</span></li>`).join('')}</ul><p><a class="more" href="${jPath(l)}">${T.allBosses} →</a></p></section>`:''};
 /* bloque «Cómo vencerlo» de la ficha de la wiki */
 const tipOf=e=>{const js=J.filter(j=>j.id===e.id);if(!js.length)return '';const T=ui.es;return `<h2>${T.bossHow}</h2>${js.map(j=>{const x=byId[j.h];return `<p>${j.clave?`<b>${esc(j.name[0])}.</b> `:''}${esc(j.tip[0])}</p><p class="nb">${T.bossNear}: <a href="${url('es',x.a,x.h)}">${esc(x.h.nombre_es)}</a> <small>${esc(x.a.area_es)}</small> · ${tag(j,'es')}</p>`}).join('')}<p><a href="${jUrl(js[0],'es')}">${T.bossInList} →</a></p>`};
 return {J,rPath,jPath,ruta,jefes,near,tipOf,jUrl};
}

/* ---------- 404 con buscador y enlaces, en los dos idiomas ---------- */
export function e404({ui,css,qs,q,links}){
 return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 · ${ui.es.site}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1209"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/blog.css?v=${css}"></head><body class="blog"><main class="bm e404"><img src="/favicon.svg" alt="" width="96" height="96"><h1>${ui.es.nfH1}</h1><p class="lead">${ui.es.nfP}</p><form class="qs" role="search" onsubmit="return false"><input id="q" type="search" placeholder="${ui.es.searchPh}" aria-label="${ui.es.searchPh}" autocomplete="off" data-src="/es/buscar.json?v=${q}" data-none="${ui.es.searchNone}"><div id="qr" role="listbox" hidden></div></form><p class="jump">${links.es.map(([u,t])=>`<a href="${u}">${t}</a>`).join('')}</p><section lang="en"><h2>${ui.en.nfH1}</h2><p>${ui.en.nfP}</p><p class="jump">${links.en.map(([u,t])=>`<a href="${u}">${t}</a>`).join('')}</p></section></main><script src="/buscar.js?v=${qs}" defer></script></body></html>`;
}
export function rss({SITE,esc,title,desc,path,items}){
 const d=f=>new Date(f+'T09:00:00Z').toUTCString();
 return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(title)}</title><link>${SITE}${path}</link><description>${esc(desc)}</description><language>es</language><atom:link href="${SITE}${path}rss.xml" rel="self" type="application/rss+xml"/>\n${items.map(p=>`<item><title>${esc(p.t)}</title><link>${SITE}${p.u}</link><guid>${SITE}${p.u}</guid><pubDate>${d(p.f)}</pubDate><description>${esc(p.d)}</description></item>`).join('\n')}\n</channel></rss>\n`;
}
