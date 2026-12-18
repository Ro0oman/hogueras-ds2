// Buscador de las páginas de misiones y wiki: busca en fichas, misiones y hogueras (índice /es/buscar.json, se carga al enfocar)
(()=>{
 const f=document.getElementById('q'),box=document.getElementById('qr');if(!f||!box)return;
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 let idx=null,sel=-1;
 const load=()=>idx||(idx=fetch(f.dataset.src).then(r=>r.json()).then(a=>a.map(x=>({...x,k:norm(x.t+' '+(x.o||'')+' '+(x.a||''))}))));
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const show=async()=>{
  const q=norm(f.value.trim());if(q.length<2){box.hidden=true;return}
  const ws=q.split(/\s+/),all=await load();
  const hits=all.map(x=>{if(!ws.every(w=>x.k.includes(w)))return null;const t=norm(x.t);return [x,(t.startsWith(q)?0:t.includes(q)?1:2)+x.r]}).filter(Boolean).sort((a,b)=>a[1]-b[1]).slice(0,12).map(h=>h[0]);
  sel=-1;box.hidden=false;
  box.innerHTML=hits.length?hits.map(x=>`<a href="${x.u}" role="option">${x.i?`<img src="${x.i}" alt="" loading="lazy">`:'<i></i>'}<span>${esc(x.t)}<small>${esc(x.c)}</small></span></a>`).join(''):`<p>${esc(f.dataset.none)}</p>`;
  if(window.umami)clearTimeout(show.t),show.t=setTimeout(()=>umami.track('buscar',{q:f.value.trim().slice(0,40),n:hits.length}),1200);
 };
 f.addEventListener('focus',load,{once:true});
 f.addEventListener('input',show);
 f.addEventListener('keydown',e=>{const o=[...box.querySelectorAll('a')];if(!o.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+o.length)%o.length;o.forEach((a,i)=>a.classList.toggle('on',i===sel))}
  else if(e.key==='Enter'){e.preventDefault();location.href=(o[sel]||o[0]).href}
  else if(e.key==='Escape'){box.hidden=true}});
 document.addEventListener('click',e=>{if(!e.target.closest('.qs'))box.hidden=true});
 document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==f&&!/input|textarea/i.test(document.activeElement.tagName)){e.preventDefault();f.focus()}});
})();
