// Buscador: vale para cualquier .qs de la página. Índice /{idioma}/buscar.json, que se carga al enfocar.
// Perdona erratas («artoria», «gigamte») y, en el buscador emergente, propone lo último que abriste y las secciones.
(()=>{
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').toLowerCase(),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const K=(document.body.dataset.g||'ds')+'-busca-'+document.documentElement.lang;
 const rec=()=>{try{const a=JSON.parse(localStorage.getItem(K)||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch{return []}};
 /* letras de diferencia entre lo escrito y el principio de una palabra (cuenta el cambio de orden de dos letras) */
 const dist=(a,b,max)=>{b=b.slice(0,a.length+max);let p2,p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(p2&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],p2[j-2]+1)}p2=p;p=c}
  return Math.min(...p.slice(Math.max(0,a.length-max)))};
 const parecidos=(all,ws)=>all.map(x=>{x.w||=[...new Set(x.k.split(/[^\p{L}\d]+/u).filter(Boolean))];let s=0;
  for(const q of ws){if(x.k.includes(q))continue;const max=q.length>6?2:q.length>3?1:0;if(!max)return null;let m=9;for(const w of x.w)if(Math.abs(w.length-q.length)<=max||w.length>q.length)m=Math.min(m,dist(q,w,max));if(m>max)return null;s+=m}
  return [x,s*10+x.r]}).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,8).map(h=>h[0]);
 let idx=null;
 document.querySelectorAll('.qs').forEach(w=>{
  const f=w.querySelector('input'),box=w.querySelector('.qr'),dlg=w.closest('dialog'),D=f.dataset;let sel=-1,t;
  const load=()=>idx||(idx=fetch(D.src).then(r=>r.json()).then(a=>a.map(x=>({...x,k:norm(x.t+' '+(x.o||'')+' '+(x.a||''))}))).catch(()=>{idx=null;return []}));
  const fila=x=>`<a href="${x.u}" role="option">${x.i?`<img src="${x.i}" alt="" loading="lazy">`:'<i></i>'}<span>${esc(x.t)}<small>${esc(x.c)}${x.e&&x.o?` · ${esc(x.o)}`:''}</small></span></a>`;
  const show=async()=>{
   const q=norm(f.value.trim()),all=q.length>1||dlg?await load():[];if(norm(f.value.trim())!==q)return;sel=-1;
   if(q.length<2){
    if(!dlg||!all.length){box.hidden=true;return}
    const u=rec().map(u=>all.find(x=>x.u===u)).filter(Boolean),p=all.filter(x=>x.p);
    box.innerHTML=(u.length?`<p class="qt">${esc(D.rec)}</p>${u.map(fila).join('')}`:'')+`<p class="qt">${esc(D.ir)}</p><div class="qp">${p.map(x=>`<a href="${x.u}" role="option">${esc(x.c)}</a>`).join('')}</div>`;box.hidden=false;box.scrollTop=0;return}
   const ws=q.split(/\s+/);
   let hits=all.map(x=>{if(!ws.every(w=>x.k.includes(w)))return null;const t=norm(x.t);return [x,(t.startsWith(q)?0:t.includes(q)?1:2)+x.r]}).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,12).map(h=>h[0]);
   const n=hits.length;if(!n)hits=parecidos(all,ws);
   box.hidden=false;box.scrollTop=0;
   box.innerHTML=(n?'':`<p>${esc(hits.length?D.near:D.none)}</p>`)+hits.map(fila).join('');
   if(window.umami){clearTimeout(t);t=setTimeout(()=>umami.track('buscar',{q:f.value.trim().slice(0,40),n}),1200)}
  };
  f.addEventListener('focus',dlg?show:load,dlg?undefined:{once:true});f.addEventListener('input',show);
  w.addEventListener('submit',e=>e.preventDefault());
  box.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const u=a.getAttribute('href');if(!a.closest('.qp'))try{localStorage.setItem(K,JSON.stringify([u,...rec().filter(x=>x!==u)].slice(0,4)))}catch{}dlg?.close()});
  f.addEventListener('keydown',e=>{const o=[...box.querySelectorAll('a')];
   if(e.key==='Escape'){box.hidden=true;return}if(!o.length)return;
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=sel<0?(e.key==='ArrowDown'?0:o.length-1):(sel+(e.key==='ArrowDown'?1:-1)+o.length)%o.length;o.forEach((a,i)=>a.classList.toggle('on',i===sel));o[sel].scrollIntoView({block:'nearest'})}
   else if(e.key==='Enter'){e.preventDefault();if(sel>=0||f.value.trim().length>1)(o[sel]||o[0]).click()}});
  document.addEventListener('click',e=>{if(!dlg&&!w.contains(e.target))box.hidden=true});
 });
})();
