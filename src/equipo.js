// «Qué puedo usar»: compara tus atributos con los requisitos de cada arma, escudo y hechizo. Se guardan en este navegador (…-stats)
(()=>{
 const K=document.body.dataset.g+'-stats',f=document.getElementById('eqf');if(!f)return;
 const T=JSON.parse(document.getElementById('eqt').textContent),li=[...document.querySelectorAll('.eqi')].map(e=>({e,r:JSON.parse(e.dataset.r),c:e.dataset.c,n:e.dataset.n})),out=document.getElementById('eqn'),ul=document.getElementById('eql');
 const A=['f','d','i','e'],campo=k=>f.elements[k];let cat='',t;
 try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s){for(const k of A)if(Number.isInteger(s[k]))campo(k).value=s[k];campo('dos').checked=!!s.dos}}catch{}
 const val=k=>Math.min(99,Math.max(1,Math.floor(+campo(k).value)||1));
 function pinta(){
  const v={};for(const k of A)v[k]=val(k);const dos=campo('dos').checked;let n=0,tot=0;
  for(const x of li){
   const falta=A.map(k=>{const mio=k==='f'&&dos&&x.c==='arma'?Math.floor(v.f*1.5):v[k];return [k,(x.r[k]||0)-mio]}).filter(y=>y[1]>0);
   /* con las dos manos, lo que falta se cuenta en puntos reales de Fuerza */
   const pts=falta.map(([k,m])=>k==='f'&&dos&&x.c==='arma'?[k,Math.ceil(x.r.f/1.5)-v.f]:[k,m]);
   x.p=pts.reduce((a,y)=>a+y[1],0);x.e.classList.toggle('no',x.p>0);
   x.e.querySelector('.eqs').textContent=x.p?T.falta[x.p===1?0:1]+' '+pts.map(([k,m])=>T.falta[2].replace('{n}',m).replace('{x}',T[k])).join(', '):'✓ '+T.si;
   x.e.hidden=!!cat&&x.c!==cat;if(!x.e.hidden){tot++;if(!x.p)n++}
  }
  [...li].sort((a,b)=>a.p-b.p||a.n.localeCompare(b.n)).forEach(x=>ul.append(x.e));
  out.textContent=T.puedes.replace('{n}',n).replace('{t}',tot);
 }
 f.addEventListener('input',()=>{pinta();try{localStorage.setItem(K,JSON.stringify({f:val('f'),d:val('d'),i:val('i'),e:val('e'),dos:campo('dos').checked}))}catch{}clearTimeout(t);t=setTimeout(()=>{try{window.umami?.track('gear-calc')}catch{}},2000)});
 f.addEventListener('submit',e=>e.preventDefault());
 document.querySelectorAll('.jfil button').forEach(b=>b.addEventListener('click',()=>{cat=b.dataset.f;document.querySelectorAll('.jfil button').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()}));
 pinta();
})();
