// Progreso en «Ruta» y «Jefes»: las mismas claves de localStorage que el menú (…-lit) y una nueva para jefes (…-boss). Nada sale del navegador.
(()=>{
 const G=document.body.dataset.g,K={lit:G+'-lit',boss:G+'-boss'},$=id=>document.getElementById(id);
 const txt=JSON.parse($('ptxt').textContent),tr=(n,d)=>{try{window.umami?.track(n,d)}catch{}};
 const get=k=>{try{const a=JSON.parse(localStorage.getItem(K[k])||'[]');return new Set(Array.isArray(a)?a:[])}catch{return new Set()}};
 const put=(k,s)=>{try{localStorage.setItem(K[k],JSON.stringify([...s]))}catch{}};
 const boxes=[...document.querySelectorAll('.ck input')];
 let filter='';
 function sync(){
  const S={lit:get('lit'),boss:get('boss')};
  boxes.forEach(b=>{const on=S[b.dataset.k].has(b.value);b.checked=on;b.closest('li').classList.toggle('done',on)});
  document.querySelectorAll('.pbar').forEach(p=>{const n=boxes.filter(b=>b.dataset.k===p.dataset.k&&b.checked).length,t=+p.dataset.total;p.querySelector('.pn0').textContent=n;p.querySelector('s').style.width=100*n/t+'%'});
  apply();
 }
 function apply(){
  document.querySelectorAll('.jf').forEach(l=>{l.hidden=filter==='left'?l.classList.contains('done'):!!filter&&l.dataset.t!==filter});
  document.querySelectorAll('.jl').forEach(o=>{o.closest('section').hidden=![...o.children].some(l=>!l.hidden)});
 }
 document.addEventListener('change',e=>{
  const b=e.target;if(!b.matches('.ck input'))return;
  const k=b.dataset.k,s=get(k);b.checked?s.add(b.value):s.delete(b.value);put(k,s);sync();
  tr(k==='lit'?(b.checked?'bonfire-lit':'bonfire-unlit'):(b.checked?'boss-done':'boss-undone'),{[k==='lit'?'bonfire':'boss']:b.value,count:s.size,via:'list'});
 });
 document.querySelectorAll('.jfil button').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.f;document.querySelectorAll('.jfil button').forEach(x=>x.setAttribute('aria-pressed',x===b));apply()}));
 /* copia de seguridad: un archivo .json con las dos listas */
 $('pexp').addEventListener('click',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({juego:G,hogueras:[...get('lit')],jefes:[...get('boss')]},null,1)],{type:'application/json'}));
  a.download=G+'-partida.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);tr('progress-export');
 });
 $('pimp').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>2e5)throw 0;
   const d=JSON.parse(await f.text()),ok=a=>Array.isArray(a)&&a.length<500&&a.every(x=>typeof x==='string'&&/^[\w-]{1,120}$/.test(x));
   if(d.juego!==G||!ok(d.hogueras)||!ok(d.jefes))throw 0;
   if((get('lit').size||get('boss').size)&&!confirm(txt.ask))return;
   put('lit',new Set(d.hogueras));put('boss',new Set(d.jefes));sync();$('pmsg').textContent=txt.ok;tr('progress-import');
  }catch{$('pmsg').textContent=txt.bad}
 });
 addEventListener('storage',e=>{if(e.key===K.lit||e.key===K.boss)sync()});
 addEventListener('pageshow',sync);
 sync();
})();
