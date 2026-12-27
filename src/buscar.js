// Buscador: vale para cualquier .qs de la página. Índice /{idioma}/buscar.json, que se carga al enfocar
(()=>{
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let idx=null;
 document.querySelectorAll('.qs').forEach(w=>{
  const f=w.querySelector('input'),box=w.querySelector('.qr');let sel=-1,t;
  const load=()=>idx||(idx=fetch(f.dataset.src).then(r=>r.json()).then(a=>a.map(x=>({...x,k:norm(x.t+' '+(x.o||'')+' '+(x.a||''))}))).catch(()=>{idx=null;return []}));
  const show=async()=>{
   const q=norm(f.value.trim());if(q.length<2){box.hidden=true;return}
   const ws=q.split(/\s+/),all=await load();if(norm(f.value.trim())!==q)return;
   const hits=all.map(x=>{if(!ws.every(w=>x.k.includes(w)))return null;const t=norm(x.t);return [x,(t.startsWith(q)?0:t.includes(q)?1:2)+x.r]}).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,12).map(h=>h[0]);
   sel=-1;box.hidden=false;
   box.innerHTML=hits.length?hits.map(x=>`<a href="${x.u}" role="option">${x.i?`<img src="${x.i}" alt="" loading="lazy">`:'<i></i>'}<span>${esc(x.t)}<small>${esc(x.c)}</small></span></a>`).join(''):`<p>${esc(f.dataset.none)}</p>`;
   if(window.umami){clearTimeout(t);t=setTimeout(()=>umami.track('buscar',{q:f.value.trim().slice(0,40),n:hits.length}),1200)}
  };
  f.addEventListener('focus',load,{once:true});f.addEventListener('input',show);
  w.addEventListener('submit',e=>e.preventDefault());
  box.addEventListener('click',e=>{if(e.target.closest('a'))w.closest('dialog')?.close()});
  f.addEventListener('keydown',e=>{const o=[...box.querySelectorAll('a')];
   if(e.key==='Escape'){box.hidden=true;return}if(!o.length)return;
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+o.length)%o.length;o.forEach((a,i)=>a.classList.toggle('on',i===sel));o[sel].scrollIntoView({block:'nearest'})}
   else if(e.key==='Enter'){e.preventDefault();(o[sel]||o[0]).click()}});
  document.addEventListener('click',e=>{if(!w.closest('dialog')&&!w.contains(e.target))box.hidden=true});
 });
})();
