{
 const $=(s,r=document)=>r.querySelector(s), html=document.documentElement, lingua=html.lang;
 const CM=96/2.54, numero=(n,cifre=1)=>n.toLocaleString(lingua,{minimumFractionDigits:cifre,maximumFractionDigits:cifre});

 // I righelli e le linee stampate sul tappetino, lunghi quanto la pagina
 const righelli=$('.righelli');
 const stampa=()=>{
  const w=document.body.clientWidth,h=document.body.scrollHeight,lati=Math.ceil(Math.max(w,h)/CM*10);
  let tacche='',numeri='';
  for(let i=0;i<=lati;i++){
   const p=(i*CM/10).toFixed(1),l=i%10?i%5?7:12:19;
   if(p<w)tacche+=`M${p} 0V${l}`;
   if(p<h)tacche+=`M0 ${p}H${l}`;
   if(i&&i%10===0){const x=i*CM/10+3;if(x<w-14)numeri+=`<text x="${x}" y="31">${i/10}</text>`;if(x<h&&w>560)numeri+=`<text x="22" y="${x+10}">${i/10}</text>`}
  }
  const cx=Math.round(w*.66/CM)*CM,cy=Math.round(h*.72/CM)*CM;
  righelli.innerHTML=`<path opacity=".75" d="${tacche}"/><g opacity=".2"><path d="M0 ${h}L${h} 0M${13*CM} ${h}l${h/Math.sqrt(3)} ${-h}"/>${[6,9,12].map(r=>`<circle cx="${cx}" cy="${cy}" r="${r*CM}"/>`).join('')}</g>${numeri}`;
 };
 let prima='';
 const osserva=new ResizeObserver(()=>{const ora=document.body.clientWidth+'x'+document.body.scrollHeight;if(ora!==prima){prima=ora;stampa()}});
 osserva.observe(document.body);

 // Il taglio: il foglio di sotto spiega come si installa
 const uno=$('.uno'), due=$('.due'), titolo=$('h2',due), nome=titolo.textContent, chiudi=$('.chiudi'), come=$('.come');
 let ritorno=come;
 const apri=scaricato=>{
  if(scaricato)titolo.textContent=titolo.dataset.scarica;
  if(!due.classList.contains('aperto')){
   ritorno=document.activeElement?.closest('a')||come;
   uno.classList.add('taglia','tagliato');html.classList.add('taglio');due.classList.add('aperto');
  }
  titolo.focus({preventScroll:true});
  due.scrollIntoView({block:'nearest'});
 };
 // Chiudere rimette tutto com'era, e si torna al link da cui si era partiti
 chiudi.hidden=false;
 chiudi.addEventListener('click',()=>{
  uno.classList.remove('taglia','tagliato');html.classList.remove('taglio');due.classList.remove('aperto');
  titolo.textContent=nome;
  if(location.hash==='#installa')history.replaceState(null,'',location.pathname+location.search);
  ritorno.focus();
 });
 come.addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'','#installa');apri(false)});
 if(location.hash==='#installa')apri(false);

 // Il pulsante punta all'installer dell'ultima versione. Se GitHub non risponde apre la pagina delle versioni.
 const scarica=document.querySelectorAll('[data-download]'), passo=$('[data-altrove]');
 let diretto=false;
 for(const a of scarica){
  a.target='_blank';
  a.addEventListener('click',()=>{if(!diretto)passo.textContent=passo.dataset.altrove;apri(diretto)});
 }
 fetch('https://api.github.com/repos/federicomosca/twice/releases/latest').then(r=>r.ok?r.json():Promise.reject()).then(rel=>{
  const f=(rel.assets||[]).find(a=>/_x64-setup\.exe$/i.test(a.name));
  if(!f)return;
  diretto=true;
  for(const a of scarica){a.href=f.browser_download_url;a.removeAttribute('target')}
  const v=$('#versione'),peso=numero(f.size/1e6)+' MB';
  v.textContent=v.dataset.testo.replace('{}',String(rel.tag_name).replace(/^v/,''));
  $('#peso').textContent=peso;$('#lato').removeAttribute('visibility');$('#file').textContent=f.name;
  $('.quote').setAttribute('aria-label',`${v.textContent}, Windows 64 bit, ${peso}`);
 }).catch(()=>{});

 // Sul telefono Twice non si installa: si condivide il link
 const indirizzo=$('link[rel=canonical]').href;
 if(matchMedia('(pointer:coarse) and (max-width:859px)').matches&&(navigator.share||navigator.clipboard)){
  for(const a of scarica)a.hidden=true;
  for(const manda of document.querySelectorAll('[data-manda]')){
   manda.hidden=false;
   manda.addEventListener('click',async()=>{
    try{
     if(navigator.share)await navigator.share({title:'Twice',url:indirizzo});
     else{await navigator.clipboard.writeText(indirizzo);manda.textContent=manda.dataset.fatto}
    }catch{}
   });
  }
 }

 // Gli oggetti sul tappetino si muovono la prima volta che li si vede, insieme a quelli dello stesso foglio
 const guarda=new IntersectionObserver(visti=>{for(const v of visti)if(v.isIntersecting){guarda.unobserve(v.target);for(const c of v.target.parentNode.querySelectorAll(':scope>.cosa'))c.classList.add('via')}},{rootMargin:'0px 0px -18% 0px',threshold:.15});
 for(const c of document.querySelectorAll('.cosa'))guarda.observe(c);

 // Gli attrezzi che lavorano sui fogli: ognuno lo fa una volta, quando si vede il suo foglio.
 // Le misure si prendono dal testo com'è andato a capo, quindi valgono a ogni larghezza e in ogni lingua.
 const fermi=matchMedia('(prefers-reduced-motion:reduce)');
 const sposta=(x,y,g)=>`translate(${x}px,${y}px) rotate(${g}deg)`;
 // Le righe del testo tra due punti, in pixel dall'angolo del foglio
 const righe=(foglio,da,a)=>{
  const giro=foglio.style.rotate;foglio.style.rotate='none';
  const f=foglio.getBoundingClientRect(),r=document.createRange(),testo=$('p',foglio).firstChild;
  r.setStart(testo,da);r.setEnd(testo,a??testo.length);
  const trovate=[...r.getClientRects()].filter(q=>q.width>2).map(q=>({x:q.left-f.left,y:q.top-f.top,w:q.width,h:q.height}));
  foglio.style.rotate=giro;return trovate;
 };
 const segni=(foglio,classe,quali)=>quali.map(q=>{const i=document.createElement('i');i.className='segno '+classe;i.style.cssText=`left:${q.x}px;top:${q.y}px;width:${q.w}px`+(q.h?`;height:${q.h}px`:'');foglio.append(i);return i});
 // Un movimento: tappe [millisecondi, trasformazione, opacità]. Il tempo è lo stesso per tutta la scena
 const muovi=(cosa,tappe)=>{const fine=tappe.at(-1)[0];cosa.style.visibility='visible';return cosa.animate(tappe.map(([t,transform,opacity=1])=>({offset:t/fine,transform,opacity,easing:'cubic-bezier(.4,0,.3,1)'})),{duration:fine,fill:'both'})};
 const scene={
  // Il righello si appoggia sotto la prima frase, la matita la sottolinea, riga per riga. Poi il righello scende in fondo al foglio, dove non copre il testo
  sottolinea(foglio,H,W,stretto){
   const qq=righe(foglio,0,$('p',foglio).textContent.indexOf('. ')),sotto=q=>q.y+q.h-1,r=qq[0].x-.5*CM;
   const tratti=segni(foglio,'riga',qq.map(q=>({x:q.x,y:sotto(q),w:q.w}))),fine=900+qq.length*2500+900,fondo=sotto(righe(foglio,0).at(-1))+5;
   const righello=[[0,sposta(r-2*CM,H+3*CM,16),0],[150,sposta(r-1.8*CM,H+2.6*CM,14)]],matita=[[0,sposta(qq[0].x+5*CM,-4*CM,-30),0],[600,sposta(qq[0].x+5*CM,-4*CM,-30),0]];
   let t=900;
   const mosse=qq.map((q,i)=>{
    const y=sotto(q)+1,a=t+600,b=a+1100;
    righello.push([t,sposta(r,y+3,0)],[b+100,sposta(r,y+3,0)]);
    matita.push([t,sposta(q.x+2*CM,y-2*CM,-42)],[a-80,sposta(q.x,y,-52)],[a,sposta(q.x,y,-52)],[b,sposta(q.x+q.w,y,-48)],[b+200,sposta(q.x+q.w+8,y-18,-46)]);
    t=b+800;return muovi(tratti[i],[[0,'scaleX(0)'],[a,'scaleX(0)'],[b,'scaleX(1)'],[fine,'scaleX(1)']]);
   });
   righello.push([fine-400,sposta(r,fondo,0)],[fine,sposta(r,fondo,0)]);
   matita.push([fine,stretto?sposta(W+CM,H-CM,-70):sposta(-3.2*CM,H+8.6*CM,-62)]);
   return [...mosse,muovi($('.righello',foglio),righello),muovi($('.matita',foglio),matita)];
  },
  // L'evidenziatore passa sull'ultima frase, riga per riga
  evidenzia(foglio,H,W,stretto){
   const testo=$('p',foglio).textContent,qq=righe(foglio,testo.trimEnd().slice(0,-1).lastIndexOf('. ')+2);
   const tratti=segni(foglio,'evidenza',qq.map(q=>({x:q.x-3,y:q.y+2,w:q.w+6,h:q.h-2})));
   const tappe=[[0,sposta(W,-3*CM,-30),0],[250,sposta(W*.8,-2*CM,-34)]],fine=1000+qq.length*950+1100;let t=800;
   const mosse=qq.map((q,i)=>{const y=q.y+q.h/2+2,a=t,b=t+700;tappe.push([a,sposta(q.x,y,-50)],[b,sposta(q.x+q.w,y,-46)]);t=b+250;return muovi(tratti[i],[[0,'scaleX(0)'],[a,'scaleX(0)'],[b,'scaleX(1)'],[fine,'scaleX(1)']])});
   tappe.push([fine,stretto?sposta(W+CM,H-CM,-60):sposta(2.6*CM,H+5.4*CM,-28)]);
   return [...mosse,muovi($('.evidenziatore',foglio),tappe)];
  },
  // Il taglierino segue il tratteggio da destra a sinistra; il lembo con la fine della frase si piega, si stacca e resta indietro
  taglia(foglio,H,W,stretto){
   const s=$('.coda',foglio);
   return [
    muovi($('.lama',foglio),[[0,sposta(W+3*CM,H-2*CM,-6),0],[200,sposta(W+2*CM,H-1.4*CM,-4)],[700,sposta(W,H,0)],[2500,sposta(0,H,0)],[2800,sposta(-.6*CM,H-.2*CM,3)],[3900,stretto?sposta(-9*CM,H-CM,10):sposta(-9.5*CM,H-2.2*CM,5)]]),
    muovi(s,[[0,'none'],[1300,'none'],[2450,'rotate(1.6deg)'],[2900,`translate(${.15*CM}px,${.9*CM}px) rotate(5.5deg)`],[3150,`translate(${.3*CM}px,${.75*CM}px) rotate(3.2deg)`],[3500,`translate(${.35*CM}px,${.85*CM}px) rotate(4deg)`],[3900,`translate(${.35*CM}px,${.85*CM}px) rotate(4deg)`]]),
    s.animate([{borderTopColor:'transparent'},{borderTopColor:'transparent'}],{delay:2500,duration:1,fill:'forwards'})];
  },
  // La graffetta si infila sul bordo del foglio
  attacca(foglio){
   return [muovi($('.graffetta',foglio),[[0,`translate(${CM}px,${-2.4*CM}px) rotate(34deg)`,0],[250,`translate(${.8*CM}px,${-2*CM}px) rotate(30deg)`],[900,`translate(0,${-.75*CM}px) rotate(7deg)`],[1150,`translate(0,${-.75*CM}px) rotate(7deg)`],[1700,'translate(0,0) rotate(5deg)']])];
  }
 };
 const recita=(foglio,subito)=>{
  for(const a of foglio.mosse??[])a.cancel();
  for(const i of foglio.querySelectorAll('.segno'))i.remove();
  foglio.mosse=scene[foglio.dataset.scena](foglio,foglio.offsetHeight,foglio.offsetWidth,innerWidth<860);
  if(subito||fermi.matches)for(const a of foglio.mosse)a.finish();
 };
 const platea=new IntersectionObserver(visti=>{for(const v of visti)if(v.isIntersecting){platea.unobserve(v.target);document.fonts.ready.then(()=>{recita(v.target);cambia.observe(v.target)})}},{rootMargin:'0px 0px -22% 0px',threshold:.7});
 // Se la finestra cambia, il testo va a capo altrove: i segni si rifanno al loro posto
 const cambia=new ResizeObserver(e=>{for(const {target:f} of e){const ora=f.offsetWidth+'x'+f.offsetHeight;if(f.misura&&f.misura!==ora)recita(f,true);f.misura=ora}});
 for(const f of document.querySelectorAll('[data-scena]'))platea.observe(f);
}
