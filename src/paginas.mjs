// Páginas «Ruta» y «Jefes» (en todos los idiomas), 404 y RSS. Este archivo es igual en hogueras-ds1 y hogueras-ds2.
import {readFileSync} from 'node:fs';
/* debilidades y cifras de las fichas (en español) → inglés */
const EN={sangrado:'bleed',magia:'magic',oscuridad:'dark',veneno:'poison',contundente:'strike','golpes contundentes':'strike',rayo:'lightning',fuego:'fire',cortante:'slash',perforante:'thrust',estocadas:'thrust','físico':'physical'};
const dmg=(v,l)=>l==='es'?v:v.split(/,\s*/).map(x=>{if(!EN[x])throw new Error('daño sin traducir: '+x);return EN[x]}).join(', ');
const num=(v,l)=>l==='es'?v:v.replace(/(\d)\.(\d{3})/g,'$1,$2').replace(/ y /g,' and ').replace('en total','in total').replace(/cada un[oa]/,'each');

export function crear(c){
 const {ui,areas,all,byId,RT,LI,url,abs,esc,img,shell,crumbsLd,wById,wImg,wUrl,wl,howOf,gate,fmt,cap,GAME,WIKI_HOST}=c;
 const J=JSON.parse(readFileSync('src/jefes.json','utf8')).jefes.map(j=>{const w=wById[j.id];if(!w)throw new Error('jefe sin ficha '+j.id);if(!byId[j.h])throw new Error('hoguera desconocida '+j.h);
  const d=j.sinDatos?{}:Object.fromEntries(w.datos0||w.datos);return {...j,w,key:j.clave||j.id,name:j.nom||[w.es0||w.es,w.en],d}});
 const SEG={es:['ruta','jefes','partida','equipo','online'],en:['route','bosses','progress','gear','online']};
 const COL=JSON.parse(readFileSync('src/coleccionables.json','utf8')).listas;for(const x of COL)for(const y of x.items)if(!byId[y.h])throw new Error('hoguera desconocida '+y.h+' en '+y.id);
 const L2=Object.keys(SEG);
 const rPath=l=>`/${l}/${SEG[l][0]}/`,jPath=l=>`/${l}/${SEG[l][1]}/`,pPath=l=>`/${l}/${SEG[l][2]}/`,ePath=l=>`/${l}/${SEG[l][3]}/`,oPath=l=>`/${l}/${SEG[l][4]}/`;
 const paths=f=>Object.fromEntries(L2.map(l=>[l,f(l)]));
 const byH={};for(const j of J)(byH[j.h]||=[]).push(j);
 const nm=(o,l,k)=>o[k+'_'+l];
 const tag=(j,l)=>j.dlc&&j.t==='m'?ui[l].boss_md:ui[l]['boss_'+j.t];
 const jUrl=(j,l)=>jPath(l)+'#'+j.key;
 const check=(k,id,name,l)=>`<label class="ck"><input type="checkbox" data-k="${k}" value="${id}"><span class="sr">${esc({lit:ui[l].ckLit,boss:ui[l].ckBoss,col:ui[l].ckCol,mis:ui[l].ckMis}[k])}: ${esc(name)}</span></label>`;
 const mue=(id,name,l)=>`<div class="mu" data-mu="${id}"><span>${ui[l].deaths}: <b>0</b></span><button type="button" data-d="-1" aria-label="${esc(ui[l].deathLess)}: ${esc(name)}">−</button><button type="button" data-d="1" aria-label="${esc(ui[l].deathMore)}: ${esc(name)}">+</button></div>`;
 const bar=(k,total,l)=>`<div class="pbar" data-k="${k}" data-total="${total}"><p><b class="pn0">0</b> / ${total} ${esc({lit:ui[l].mapBonfires,boss:ui[l].mapBosses,col:ui[l].nCol}[k])}</p><i><s></s></i></div>`;
 const tools=l=>{const T=ui[l];return `<div class="ptools"><p>${T.saveNote}</p><p><a class="pbtn" href="${pPath(l)}">${T.progLink} →</a></p></div>`};
 const copia=l=>{const T=ui[l];return `<div class="ptools"><p><button type="button" id="pexp">${T.saveExport}</button><label class="fbtn">${T.saveImport}<input type="file" id="pimp" accept="application/json,.json"></label></p><p id="pmsg" role="status"></p></div>`};
 const data=l=>`<script type="application/json" id="ptxt">${JSON.stringify(Object.assign({url:abs(pPath(l)),ok:ui[l].saveOk,bad:ui[l].saveBad,ask:ui[l].saveAsk},ui[l].ptxt)).replace(/</g,'\\u003c')}</script>`;

 /* ---------- ruta: todas las hogueras en orden, por zonas ---------- */
 function ruta(l){
  const T=ui[l],path=paths(rPath),title=T.routeTitle,desc=fmt(T.routeDesc,{n:all.length,m:areas.length});
  const seen=new Set();
  const li=(a,h)=>{const r=RT[h.id],g=gate(h.id,l),name=nm(h,l,'nombre'),bs=byH[h.id]||[],how=esc(howOf(h,l));
   return `<li id="${h.id}"${r.opt?' data-opt="1"':''}>${check('lit',h.id,name,l)}<div><h3><a href="${url(l,a,h)}">${esc(name)}</a>${r.opt?` <small class="tg">${T.optional}</small>`:''}${h.viaje?` <small class="tg tv">${T.travelBadge}</small>`:''}</h3>${g?`<p class="rq">${esc(g)}</p>`:''}<p>${wl(how,seen)}</p>${bs.length?`<p class="nb"><b>${T.bossesNext}:</b> ${bs.map(j=>`<a href="${jUrl(j,l)}">${esc(j.name[LI[l]])}</a>`).join(', ')}</p>`:''}</div></li>`};
  const im=a=>img('areas',a.id)||img('hogueras',a.hogueras[0].id);
  const ld={'@context':'https://schema.org','@graph':[{'@type':'Article',headline:title,description:desc,url:abs(path[l]),inLanguage:l,datePublished:'2026-12-27',dateModified:c.MOD,image:abs('/og.png'),author:{'@type':'Person',name:'Roman Myziuk',url:'https://romandev.app/'},about:{'@type':'VideoGame',name:GAME}},{'@type':'ItemList',name:title,numberOfItems:areas.length,itemListElement:areas.map((a,i)=>({'@type':'ListItem',position:i+1,name:nm(a,l,'area'),url:abs(url(l,a))}))},crumbsLd([[T.site,url(l)],[T.routeLink,path[l]]])]};
  return shell({l,title,desc,path,ld,sec:'r',scripts:['partida'],body:`<main class="bm">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.routeLink}</p><h1>${T.routeH1}</h1><p class="lead">${fmt(T.routeLead,{n:all.length,m:areas.length})}</p></section>
${T.routeNote.map(p=>`<p class="rnote">${p}</p>`).join('')}
<div class="pwrap">${bar('lit',all.length,l)}${tools(l)}</div>
<nav class="jump rj" aria-label="${T.areas}">${areas.map((a,i)=>`<a href="#${a.id}"><small>${i+1}</small> ${esc(nm(a,l,'area'))}</a>`).join('')}</nav>
${areas.map((a,i)=>`<section class="rz" id="${a.id}"><header>${im(a)?`<img src="${im(a)}" alt="" width="250" height="150" loading="lazy" decoding="async">`:''}<div><p class="kick">${T.fArea} ${i+1}${a.dlc?' · DLC '+esc(a.dlc):''}</p><h2><a href="${url(l,a)}">${esc(nm(a,l,'area'))}</a></h2></div></header>${a.nota&&l==='es'?`<p class="rn">${esc(a.nota)}</p>`:''}<ol class="rl">${a.hogueras.map(h=>li(a,h)).join('')}</ol></section>`).join('\n')}
<a class="pnext" id="pnext" href="#" hidden>${T.goNext} ↓</a>
${data(l)}</main>`});
 }

 /* ---------- jefes ---------- */
 const groups=l=>{const base=J.filter(j=>!j.dlc),out=[[ui[l].bossBase,'base',base]];ui[l].bossDlcs.forEach((n,i)=>{const g=J.filter(j=>j.dlc===i+1);if(g.length)out.push([n,'dlc'+(i+1),g])});return out};
 function jefes(l){
  const T=ui[l],i0=LI[l],path=paths(jPath),title=fmt(T.bossTitle,{n:J.length}),desc=fmt(T.bossDesc,{n:J.length});let n=0;
  const card=j=>{n++;const x=byId[j.h],name=j.name[i0],pv=j.d.PV,row=(k,v)=>v?`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`:'';
   return `<li class="jf" id="${j.key}" data-t="${j.t}">${check('boss',j.key,name,l)}<div class="ji">${j.w.img?`<img src="${wImg(j.w)}" alt="" width="${j.w.img[0]}" height="${j.w.img[1]}" loading="lazy" decoding="async">`:''}</div><div class="jb"><h3><span>${n}.</span> <a href="${wUrl(j.w)}">${esc(name)}</a> <small class="tg ${j.t}">${tag(j,l)}</small></h3>
<p class="nb">${T.bossNear}: <a href="${url(l,x.a,x.h)}">${esc(nm(x.h,l,'nombre'))}</a> <small>${esc(nm(x.a,l,'area'))}</small></p>
<dl>${row(T.hp,pv&&num(pv,l))}${row(T.souls,j.d.Almas&&num(j.d.Almas,l))}${row(T.weak,j.d['Débil a']&&dmg(j.d['Débil a'],l))}${row(T.immune,j.d['Inmune']&&dmg(j.d['Inmune'],l))}</dl><p>${esc(j.tip[i0])}</p>${mue(j.key,name,l)}</div></li>`};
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
 const tipOf=e=>{const js=J.filter(j=>j.id===e.id);if(!js.length)return '';const T=ui[c.LN];return `<h2>${T.bossHow}</h2>${js.map(j=>{const x=byId[j.h];return `<p>${j.clave?`<b>${esc(j.name[LI[c.LN]])}.</b> `:''}${esc(j.tip[LI[c.LN]])}</p><p class="nb">${T.bossNear}: <a href="${url(c.LN,x.a,x.h)}">${esc(nm(x.h,c.LN,'nombre'))}</a> <small>${esc(nm(x.a,c.LN,'area'))}</small> · ${tag(j,c.LN)}</p>`}).join('')}<p><a href="${jUrl(js[0],c.LN)}">${T.bossInList} →</a></p>`};
 /* ---------- mi partida: resumen, qué toca ahora, objetos, misiones y notas ---------- */
 function partida(l){
  const T=ui[l],i=LI[l],path=paths(pPath),title=T.progTitle,desc=T.progDesc,{BLOG,bUrl,blUrl}=c;
  const im=(a,h)=>img('hogueras',h.id)||img('areas',a.id);
  const D={ids:{lit:all.map(x=>x.h.id),boss:J.map(j=>j.key),col:COL.flatMap(x=>x.items.map(y=>y.id))},
   b:all.map(({a,h})=>({id:h.id,n:nm(h,l,'nombre'),z:nm(a,l,'area'),u:url(l,a,h),i:im(a,h),o:RT[h.id].opt?1:0,t:cap(howOf(h,l),190)})),
   j:J.map(j=>({id:j.key,n:j.name[i],z:nm(byId[j.h].a,l,'area'),u:jUrl(j,l),i:wImg(j.w),o:j.t!=='m'||j.dlc?1:0,t:cap(j.tip[i],190)}))};
  const nc=(id,k,kick,bt)=>`<article class="ncard" id="${id}"><img alt="" hidden><div><p class="kick">${kick}</p><h3></h3><p class="nz"></p><p class="nt"></p><p class="na"><button type="button" data-k="${k}">${bt} ✓</button><a href="#">${T.howGo} →</a></p>${k==='boss'?mue('',kick,l):''}</div></article>`;
  const ld={'@context':'https://schema.org','@graph':[{'@type':'WebApplication',name:title,description:desc,url:abs(path[l]),inLanguage:l,applicationCategory:'GameApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'EUR'},about:{'@type':'VideoGame',name:GAME}},crumbsLd([[T.site,url(l)],[T.progLink,path[l]]])]};
  return shell({l,title,desc,path,ld,sec:'p',scripts:['partida'],body:`<main class="bm mp">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.progLink}</p><h1>${T.progH1}</h1><p class="lead">${T.progLead}</p></section>
<div class="perf"><label for="psel">${T.profile}</label><select id="psel"></select><button type="button" id="pnew">${T.profileNew}</button><button type="button" id="pdel" hidden>${T.profileDel}</button></div>
<h2 class="sr">${T.progNow}</h2><div class="ahora">${nc('nb','lit',T.nextBonfire,T.gotBonfire)}${nc('nj','boss',T.nextBoss,T.gotBoss)}</div>
<h2 class="sr">${T.progSum}</h2><div class="tres">${bar('lit',all.length,l)}${bar('boss',J.length,l)}${bar('col',D.ids.col.length,l)}</div>
<div class="extra"><p id="mtot" hidden>${T.deathsTotal}: <b>0</b><span></span></p><button type="button" id="pshare">${T.share}</button><button type="button" id="pwake" aria-pressed="false" hidden>${T.wake}</button><a class="pbtn" href="${ePath(l)}">${T.gearLink} →</a><span id="smsg" role="status"></span></div>
<section class="wg" id="zonas"><h2>${T.areas}</h2><div class="zg">${areas.map(a=>`<a class="zc" href="${rPath(l)}#${a.id}" data-ids="${a.hogueras.map(h=>h.id).join(' ')}"><img src="${img('areas',a.id)||img('hogueras/t',a.hogueras[0].id)||im(a,a.hogueras[0])}" alt="" width="250" height="150" loading="lazy" decoding="async"><span>${esc(nm(a,l,'area'))}<small></small></span><i><s></s></i></a>`).join('')}</div></section>
<section class="wg" id="objetos"><h2>${T.itemsH2}</h2><div class="cols3">${COL.map(x=>`<div class="lst"><h3>${esc(x[l])}</h3><p class="nb">${esc(x.nota[i])}${x.guia?` <a href="${blUrl(c.POSTS.find(p=>p.slug===x.guia))}">${T.seeGuide} →</a>`:''}</p><ul>${x.items.map(y=>{const z=byId[y.h];return `<li>${check('col',y.id,y.n||x[l],l)}<div>${y.n?`<b>${esc(y.n)}</b> `:''}${esc(y.t[i])} <small><a href="${url(l,z.a,z.h)}">${esc(nm(z.a,l,'area'))}</a></small></div></li>`}).join('')}</ul></div>`).join('')}</div></section>
${BLOG.length?`<section class="wg" id="misiones"><h2>${T.blogLink}</h2><div class="mq">${BLOG.map(p=>`<a href="${bUrl(p)}" data-q="${p.slug}" data-n="${p.pasos.length}"><span>${esc(p.npc)}<small class="qn"></small></span><i><s></s></i></a>`).join('')}</div></section>`:''}
<section class="wg" id="apuntes"><h2><label for="notas">${T.notesH2}</label></h2><textarea id="notas" rows="6" maxlength="20000" placeholder="${esc(T.notesPh)}"></textarea><p class="nb" id="nmsg" role="status"></p></section>
<section class="wg"><h2>${T.backupH2}</h2><p class="rnote">${T.backupP}</p>${copia(l)}</section>
<script type="application/json" id="pdat">${JSON.stringify(D).replace(/</g,'\\u003c')}</script>
${data(l)}</main>`});
 }

 /* ---------- contenido bajo el menú: portada y zonas ---------- */
 function land(l,a){
  const T=ui[l],i=LI[l],{BLOG,POSTS,bUrl,blUrl,bgImg}=c;
  if(!a){
   const card=(u,im,h,p)=>`<a class="lcard" href="${u}"><img src="${im}" alt="" loading="lazy" decoding="async"><h3>${esc(h)}</h3><p>${esc(p)}</p></a>`;
   const pic=T.landPics.map(id=>id[0]==='/'?id:id.startsWith('w:')?wImg(wById[id.slice(2)]):img('areas',id)||img('hogueras',byId[id]?id:areas.find(z=>z.id===id).hogueras[0].id));
   const L=[rPath(l),jPath(l),pPath(l),bUrl(),ePath(l),oPath(l)];
   return `<section class="land" id="land"><div class="in"><h2>${T.landH2}</h2><div class="lcards seis">${L.map((u,k)=>card(u,pic[k],T.landCards[k][0],T.landCards[k][1])).join('')}</div>
${T.landPosts?`<h2>${T.landGuides}</h2><div class="lcards">${T.landPosts.map(s=>{const p=POSTS.find(q=>q.slug===s);if(!p)throw new Error('guía desconocida '+s);return card(blUrl(p),T.landPostPics?.[s]||bgImg(p).src,p.titulo,'')}).join('')}</div>`:''}
<h2>${T.landFaq}</h2>${T.faq.map(([q,r],k)=>`<details${k?'':' open'}><summary>${esc(q)}</summary><p>${fmt(r,{n:all.length,m:areas.length,j:J.length,o:J.filter(j=>j.t==='m'&&!j.dlc).length})}</p></details>`).join('')}</div></section>`;
  }
  const k=areas.indexOf(a),bs=a.hogueras.flatMap(h=>byH[h.id]||[]),z=areas[k-1],y=areas[k+1],seen=new Set(),w=s=>wl(esc(s),seen);
  const qs=BLOG.filter(p=>p.pasos.some(s=>s.h&&byId[s.h].a===a));
  return `<section class="land" id="land" data-zona="${url(l,a)}"><div class="in"><h2>${esc(fmt(T.landArea,{a:nm(a,l,'area')}))}</h2>${a.nota&&l==='es'?`<p>${esc(a.nota)}</p>`:''}<ol class="lbf">${a.hogueras.map(h=>{const g=gate(h.id,l),s=img('hogueras',h.id);return `<li>${s?`<img src="${s}" alt="${esc(nm(h,l,'nombre'))}" width="352" height="191" loading="lazy" decoding="async">`:'<span></span>'}<div><h3><a href="${url(l,a,h)}">${esc(nm(h,l,'nombre'))}</a></h3>${g?`<p class="rq">${esc(g)}</p>`:''}<p>${w(howOf(h,l))}</p></div></li>`}).join('')}</ol>
${bs.length?`<h2>${esc(fmt(T.landBosses,{a:nm(a,l,'area')}))}</h2>${bs.map(j=>`<h3><a href="${jUrl(j,l)}">${esc(j.name[i])}</a></h3><p>${esc(j.tip[i])}</p>`).join('')}`:''}
${qs.length?`<h2>${T.quests}</h2><p>${qs.map(p=>`<a href="${bUrl(p)}">${esc(p.npc)}</a>`).join(' · ')}</p>`:''}
<nav class="lpn">${z?`<a href="${url(l,z)}">← ${esc(nm(z,l,'area'))}</a>`:'<span></span>'}${y?`<a href="${url(l,y)}">${esc(nm(y,l,'area'))} →</a>`:''}</nav></div></section>`;
 }
 /* barra inferior del móvil y buscador emergente */
 const ICO={v:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 1 3 2 3 0-3 0-5 1-8z"/>',r:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h7"/>',j:'<path d="M5 11a7 7 0 0 1 14 0c0 3-1 4-2.500 5v3h-9v-3C6 15 5 14 5 11z"/><path d="M10.500 19v-2M13.500 19v-2"/><circle cx="9.500" cy="11.500" r="1.200"/><circle cx="14.500" cy="11.500" r="1.200"/>',p:'<path d="M6 4h12v16l-6-4-6 4z"/><path d="M9 9.500l2 2 4-4"/>',q:'<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>'};
 const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
 const mnav=(l,sec)=>{const T=ui[l],a=(u,k,n)=>`<a href="${u}"${sec===k?' aria-current="page"':''}>${svg(k)}${n}</a>`;return `<nav class="mnav" aria-label="${T.sections}">${a(url(l),'v',T.navTravel)}${a(rPath(l),'r',T.routeLink)}${a(jPath(l),'j',T.bossLink)}${a(pPath(l),'p',T.navProg)}<button type="button" data-buscar>${svg('q')}${T.navSearch}</button></nav>
<dialog class="sd" id="sd" aria-label="${T.navSearch}"><form class="qs" role="search"><input type="search" placeholder="${T.searchPh}" aria-label="${T.searchPh}" autocomplete="off" data-src="/${l}/buscar.json?v=${c.V.q}" data-none="${T.searchNone}" data-near="${T.searchNear}" data-rec="${T.searchRec}" data-ir="${T.searchGo}"><button type="button" class="sdx" aria-label="${T.close}">✕</button><div class="qr" role="listbox" aria-label="${T.searchRes}" hidden></div></form></dialog>`};
 /* ---------- equipo: qué puedes usar con tus atributos ---------- */
 const ATR={Fuerza:'f',Destreza:'d',Inteligencia:'i',Fe:'e'},CEQ=['arma','escudo','catalizador','hechiceria','milagro','piromancia','maleficio'];
 const req=e=>{const d=(e.datos0||e.datos).find(x=>x[0]==='Requisitos');if(!d)return null;if(d[1]==='ninguno')return {};return Object.fromEntries(d[1].split(', ').map(s=>{const m=s.match(/^(\S+) (\d+)$/);if(!m||!ATR[m[1]])throw new Error('requisito no válido en '+e.id+': '+s);return [ATR[m[1]],+m[2]]}))};
 function equipo(l){
  const T=ui[l],path=paths(ePath),L=CEQ.flatMap(k=>c.WIKI.filter(e=>e.cat===k).map(e=>[e,req(e)]).filter(x=>x[1])),cats=CEQ.filter(k=>L.some(x=>x[0].cat===k)),title=T.gearTitle,desc=fmt(T.gearDesc,{n:L.length});
  const AT=[['f',T.aF],['d',T.aD],['i',T.aI],['e',T.aE]],ini={f:12,d:12,i:9,e:9};
  const li=([e,q])=>{const d=Object.fromEntries(e.datos),w=T.kWhere.map(k=>d[k]).find(Boolean);return `<li class="eqi" data-c="${e.cat}" data-n="${esc(e.es)}" data-r="${esc(JSON.stringify(q))}"><a href="${wUrl(e)}">${e.img?`<img src="${wImg(e)}" alt="" width="${e.img[0]}" height="${e.img[1]}" loading="lazy" decoding="async">`:'<i></i>'}<span><b>${esc(e.es)}</b><small>${esc(T.wikiCat1[e.cat])}${l==='es'&&e.en!==e.es?` · <span lang="en">${esc(e.en)}</span>`:''}</small><small>${Object.keys(q).length?AT.filter(a=>q[a[0]]).map(a=>`${a[1]} ${q[a[0]]}`).join(', '):T.noReq}</small><em class="eqs"></em>${w?`<small class="eqw">${esc(cap(w,95))}</small>`:''}</span></a></li>`};
  const ld={'@context':'https://schema.org','@graph':[{'@type':'WebApplication',name:title,description:desc,url:abs(path[l]),inLanguage:l,applicationCategory:'GameApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'EUR'},about:{'@type':'VideoGame',name:GAME}},crumbsLd([[T.site,url(l)],[T.gearLink,path[l]]])]};
  return shell({l,title,desc,path,ld,sec:'e',scripts:['equipo'],body:`<main class="bm">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.gearLink}</p><h1>${T.gearH1}</h1><p class="lead">${fmt(T.gearLead,{n:L.length})}</p></section>
<form id="eqf" class="calc">${AT.map(([k,n])=>`<label>${n} <input name="${k}" type="number" inputmode="numeric" min="1" max="99" value="${ini[k]}"></label>`).join('')}<label class="dos"><input name="dos" type="checkbox"> ${T.gearTwo}</label><p id="eqn" role="status"></p></form>
<div class="jfil" role="group" aria-label="${T.gearFilter}"><button type="button" data-f="" aria-pressed="true">${T.gearAll}</button>${cats.map(k=>`<button type="button" data-f="${k}" aria-pressed="false">${T.wikiCats[k]}</button>`).join('')}</div>
<h2 class="sr">${T.gearList}</h2><ul id="eql" class="eqg">${L.map(li).join('')}</ul>
<p class="rnote">${T.gearNote}</p>
<script type="application/json" id="eqt">${JSON.stringify({f:T.aF,d:T.aD,i:T.aI,e:T.aE,falta:T.gearMiss,si:T.gearOk,puedes:T.gearCount})}</script></main>`});
 }
 /* ---------- online: ¿puedo jugar con mi amigo? (DS1 por nivel y arma, DS2 por memoria de almas) ---------- */
 const DS1=c.GAME==='Dark Souls';
 /* DS Remastered: nivel de emparejamiento → niveles con los que conecta; y el que da cada tipo de arma en cada mejora (darksouls.wikidot.com/online-matchmaking) */
 const ARMA=[[0,5],[0,6],[0,7],[0,8],[0,10],[0,11],[1,12],[2,13],[3,14],[4,15],[4,15],[5,15],[6,15],[7,15],[8,15],[9,15]];
 const TIPOS={normal:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],tosca:[5,6,7,8,9,10],fuego:[5,6,7,8,9,10,11,12,13,14,15],unica:[5,7,9,11,13,15],caos:[10,11,12,13,14,15],escudo:[0,3,6,9,12,15]};
 ARMA.forEach(([a,b],i)=>{for(let j=0;j<16;j++)if((j>=a&&j<=b)!==(i>=ARMA[j][0]&&i<=ARMA[j][1]))throw new Error('tabla de armas asimétrica '+i+'-'+j)});
 /* DS2: inicio de cada tramo de memoria de almas y tramos que alcanza cada objeto, hacia abajo y hacia arriba (Fextralife, wikidot y Fandom) */
 const TRAMOS=[0,10,20,30,40,50,70,90,110,130,150,180,210,240,270,300,350,400,450,500,600,700,800,900,1000,1100,1200,1300,1400,1500,1750,2000,2250,2500,2750,3000,5000,7000,9000,12000,15000,20000,30000,45000,360000].map(x=>x*1000);
 const OBJ={p:[4,2],pr:[7,5],b:[3,1],br:[6,4],roja:[5,2],ojo:[5,5],orbe:[0,4],azul:[3,3],guarda:[5,4],campana:[1,3],rata:[1,3]};
 function online(l){
  const T=ui[l],O=T.online,path=paths(oPath),n=x=>x.toLocaleString(l==='es'?'es-ES':'en-US',{useGrouping:'always'}),cel=(k,v)=>`<tr><th scope="row">${k}</th><td id="${v}"></td></tr>`;
  const ld={'@context':'https://schema.org','@graph':[{'@type':'WebApplication',name:O.title,description:O.desc,url:abs(path[l]),inLanguage:l,applicationCategory:'GameApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'EUR'},about:{'@type':'VideoGame',name:GAME}},crumbsLd([[T.site,url(l)],[T.onlineLink,path[l]]])]};
  const quien=q=>DS1?`<fieldset><legend>${O.quien[q-1]}</legend><label>${O.nivel} <input name="n${q}" type="number" inputmode="numeric" min="1" max="713" value="${q===1?30:45}"></label><label>${O.arma} <select name="t${q}">${Object.keys(TIPOS).map(k=>`<option value="${k}">${O.tipos[k]}</option>`).join('')}</select></label><label>${O.mejora} <select name="m${q}">${TIPOS.normal.map(i=>`<option value="${i}"${i===5?' selected':''}>${i?'+'+i:O.t.sin}</option>`).join('')}</select></label></fieldset>`
   :`<fieldset><legend>${O.quien[q-1]}</legend><label>${O.memoria} <input name="a${q}" type="number" inputmode="numeric" min="0" max="999999999" step="1000" value="${q===1?150000:320000}"></label></fieldset>`;
  const r1=x=>10+Math.floor(x/10),lv=[10,20,30,40,50,60,70,80,90,100,120,150];
  const cuerpo=DS1?`<h2>${O.tuyoH}</h2><div class="tw"><table><tbody>${O.filas.map((k,i)=>cel(k,'r'+i)).join('')}</tbody></table></div>
<h2>${O.nivelesH}</h2><p>${O.nivelesP}</p><div class="tw"><table><thead><tr>${O.nivelesCab.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${lv.map(x=>`<tr><th scope="row">${x}</th><td>${Math.max(1,x-r1(x))}–${x+r1(x)}</td><td>${x-Math.floor(x/10)}–${x+20+Math.floor(x/10)}</td></tr>`).join('')}</tbody></table></div>
<h2>${O.armasH}</h2><p>${O.armasP}</p><div class="tw"><table><thead><tr>${O.armasCab.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${ARMA.map(([a,b],i)=>`<tr><th scope="row">+${i}</th><td>+${a} – +${b}</td>${['tosca','fuego','unica','caos','escudo'].map(k=>{const m=TIPOS[k].indexOf(i);return `<td>${m<0?'·':m?'+'+m:O.t.sin}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`
  :`<h2>${O.senalH}</h2><div class="tw"><table id="onc"><thead><tr>${O.senalCab.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${['p','pr','b','br'].map(k=>`<tr><th scope="row">${O.obj[k]}</th><td data-k="${k}" data-q="1"></td><td data-k="${k}" data-q="2"></td></tr>`).join('')}</tbody></table></div>
<h2>${O.tuyoH}</h2><p>${O.tuyoP}</p><div class="tw"><table><thead><tr>${O.tuyoCab.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${Object.entries(OBJ).map(([k,[d,u]])=>`<tr><th scope="row">${O.obj[k]}</th><td data-r="${k}"></td><td>−${d} / +${u}</td></tr>`).join('')}</tbody></table></div>
<h2>${O.tramosH}</h2><p>${O.tramosP}</p><ol class="tramos">${TRAMOS.map((x,i)=>`<li>${n(x)} – ${n(i+1<TRAMOS.length?TRAMOS[i+1]-1:999999999)}</li>`).join('')}</ol>`;
  const post=O.guias.map(s=>{const p=c.POSTS.find(q=>q.slug===s);if(!p)throw new Error('guía desconocida '+s);return `<li><a href="${c.blUrl(p)}">${esc(p.titulo)}</a></li>`}).join('');
  return shell({l,title:O.title,desc:O.desc,path,ld,sec:'o',scripts:['online'],body:`<main class="bm">
<section class="bhero"><p class="kick">${esc(T.site)} · ${T.onlineLink}</p><h1>${O.h1}</h1><p class="lead">${O.lead}</p></section>
<form id="onf" class="calc on2">${quien(1)}${quien(2)}</form>
<div id="onv" class="onv" role="status"><b></b><p></p></div>${DS1?'':'<p id="ontr" class="rnote"></p>'}
<div class="body wide">${cuerpo}
<h2>${T.landFaq}</h2>${O.faq.map(([q,r])=>`<h3>${esc(q)}</h3><p>${r}</p>`).join('')}
<h2>${O.guiasH}</h2><ul>${post}</ul><p class="src">${O.fuente}</p></div>
<script type="application/json" id="ont">${JSON.stringify(DS1?{arma:ARMA,tipos:TIPOS,t:O.t}:{tramos:TRAMOS,obj:OBJ,t:O.t}).replace(/</g,'\\u003c')}</script></main>`});
 }
 return {J,rPath,jPath,pPath,ePath,oPath,ruta,jefes,partida,equipo,online,land,mnav,check,near,tipOf,jUrl};
}

/* ---------- 404 con buscador y enlaces, en los dos idiomas ---------- */
export function e404({ui,css,qs,q,links}){
 return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 · ${ui.es.site}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1209"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/blog.css?v=${css}"></head><body class="blog"><main class="bm e404"><img src="/favicon.svg" alt="" width="96" height="96"><h1>${ui.es.nfH1}</h1><p class="lead">${ui.es.nfP}</p><form class="qs" role="search"><input type="search" placeholder="${ui.es.searchPh}" aria-label="${ui.es.searchPh}" autocomplete="off" data-src="/es/buscar.json?v=${q}" data-none="${ui.es.searchNone}" data-near="${ui.es.searchNear}"><div class="qr" role="listbox" hidden></div></form><p class="jump">${links.es.map(([u,t])=>`<a href="${u}">${t}</a>`).join('')}</p><section lang="en"><h2>${ui.en.nfH1}</h2><p>${ui.en.nfP}</p><p class="jump">${links.en.map(([u,t])=>`<a href="${u}">${t}</a>`).join('')}</p></section></main><script src="/buscar.js?v=${qs}" defer></script></body></html>`;
}
export function rss({SITE,esc,l,title,desc,path,items}){
 const d=f=>new Date(f+'T09:00:00Z').toUTCString();
 return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(title)}</title><link>${SITE}${path}</link><description>${esc(desc)}</description><language>${l}</language><atom:link href="${SITE}${path}rss.xml" rel="self" type="application/rss+xml"/>\n${items.map(p=>`<item><title>${esc(p.t)}</title><link>${SITE}${p.u}</link><guid>${SITE}${p.u}</guid><pubDate>${d(p.f)}</pubDate><description>${esc(p.d)}</description></item>`).join('\n')}\n</channel></rss>\n`;
}
