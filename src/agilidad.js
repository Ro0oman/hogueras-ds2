// Calculadora de Agilidad (Dark Souls II): inversión = ⌊0,75·ADP + 0,25·APR⌋ y sus escalones de invulnerabilidad al rodar
(()=>{
 const en=document.documentElement.lang==='en';
 const S=[[1,'85',6],[2,'85',7],[5,'85',8],[8,'88',9],[12,'92',10],[16,'96',11],[19,'99',12],[25,'105',13],[33,'110',14],[53,'113',15],[72,'116',16],[99,'120',17]];
 const a=document.getElementById('adp'),b=document.getElementById('atn'),o=document.getElementById('agr');if(!a)return;
 const v=x=>Math.min(99,Math.max(1,Math.floor(+x.value)||1)),inv=(x,y)=>Math.floor(x*.75+y*.25);
 function calc(){
  const x=v(a),y=v(b),n=inv(x,y);let i=S.findLastIndex(s=>s[0]<=n);if(i<0)i=0;
  const s=(S[i][2]/30).toFixed(2);let t=en?`Your roll has <b>${S[i][2]} invincibility frames</b> (${s} s). Agility step: ${S[i][1]}.`:`Ruedas con <b>${S[i][2]} fotogramas</b> de invulnerabilidad (${s.replace('.',',')} s). Escalón de Agilidad: ${S[i][1]}.`;
  const nx=S[i+1];if(nx){let k=x;while(k<=99&&inv(k,y)<nx[0])k++;t+=en?(k<=99?` For the next step (${nx[2]} frames) raise Adaptability to <b>${k}</b>: ${k-x} more ${k-x===1?'level':'levels'}.`:' The next step is out of reach with Adaptability alone.'):k<=99?` Para el siguiente escalón (${nx[2]} fotogramas) sube la Adaptabilidad a <b>${k}</b>: ${k-x} ${k-x===1?'nivel':'niveles'} más.`:' El siguiente escalón ya no se alcanza solo con Adaptabilidad.'}
  o.innerHTML=t;
 }
 a.addEventListener('input',calc);b.addEventListener('input',calc);calc();
})();
