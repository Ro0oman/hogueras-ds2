// Común a todas las páginas: buscador emergente, «Sigue por aquí», portada bajo el menú y uso sin conexión
(()=>{
 const $=id=>document.getElementById(id),lang=document.documentElement.lang,G=document.body.dataset.g;
 const sd=$('sd');
 const abrir=()=>{if(!sd||sd.open)return;sd.showModal();sd.querySelector('input').focus();try{window.umami?.track('search-open')}catch{}};
 /* alto realmente visible: con el teclado del móvil abierto, la lista de resultados no queda debajo */
 const vv=window.visualViewport,alto=()=>sd.style.setProperty('--vis',Math.round(vv.height)+'px');if(sd&&vv){alto();vv.addEventListener('resize',alto)}
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-buscar]')){e.preventDefault();abrir()}
  else if(e.target===sd||e.target.closest('.sdx'))sd.close();
 });
 /* mientras el buscador está abierto, el menú de debajo no recibe teclas; «/» lo abre */
 addEventListener('keydown',e=>{
  if(sd?.open){if(e.target.tagName!=='INPUT'&&e.key!=='Escape'&&e.key!=='Tab'&&e.key!=='Enter')e.stopImmediatePropagation();return}
  if(e.key==='/'&&!/input|textarea/i.test(e.target.tagName||'')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();abrir()}
 },true);
 /* primera hoguera sin marcar de la ruta, con las opcionales al final */
 const sg=$('sigue');
 if(sg){
  let datos=null;
  const pinta=async()=>{
   let lit;try{lit=new Set(JSON.parse(localStorage.getItem(G+'-lit')||'[]'))}catch{return}
   if(!lit.size){sg.hidden=true;return}
   datos||=await fetch(`/${lang}/data.json`).then(r=>r.json()).catch(()=>null);if(!datos)return;
   const f=datos.flatMap(a=>a.bonfires.map(b=>({...b,a:a.name}))).filter(b=>!lit.has(b.id)),n=f.find(b=>!b.opt)||f[0];
   sg.hidden=!n;if(!n)return;
   sg.href=n.url;sg.querySelector('b').textContent=n.name;const im=sg.querySelector('img');im.hidden=!n.img;if(n.img)im.src=n.img;
  };
  pinta();addEventListener('pageshow',pinta);document.addEventListener('partida',pinta);
 }
 /* la portada de una zona solo vale para la zona con la que se cargó la página */
 const land=$('land');
 if(land&&land.dataset.zona){const p0=land.dataset.zona,ver=()=>{const on=location.pathname===p0;land.hidden=!on;const m=document.querySelector('.lmore');if(m)m.hidden=!on;document.body.classList.toggle('conportada',on)};
  for(const k of ['pushState','replaceState']){const o=history[k];history[k]=function(...a){const r=o.apply(this,a);ver();return r}}addEventListener('popstate',()=>setTimeout(ver))}
 if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(r=>r.active?.postMessage({lang})).catch(()=>{}));
})();
