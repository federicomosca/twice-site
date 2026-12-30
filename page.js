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

 // Sul telefono Twice non si installa: il link si manda al PC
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

 // Twice vero, in una cornice. La promessa si compie quando la prima pagina è disegnata.
 const app=$('.app'), largo=matchMedia('(min-width:860px)');
 const monta=dove=>new Promise((pronta,fallita)=>{
  const f=document.createElement('iframe');
  f.title=app.dataset.titolo;f.src=app.dataset.prova;
  f.addEventListener('load',()=>{
   let volte=0;
   const attesa=setInterval(()=>{
    const ok=f.contentDocument?.querySelector('main h1');
    if(!ok&&++volte<=150)return;
    clearInterval(attesa);
    if(ok)pronta(f);else{f.remove();fallita()}
   },100);
  });
  dove.append(f);
 });

 // Sullo schermo largo prende il posto della fotografia; se non parte, resta la fotografia
 const accendi=()=>{
  if(largo.matches&&!$('iframe',app))monta($('.finestra')).then(()=>app.classList.add('pronta'),()=>{});
 };
 largo.addEventListener('change',accendi);
 if(document.readyState==='complete')accendi();else addEventListener('load',accendi);

 // Su quello stretto c'è un video. Parte quando lo si vede e si ferma quando esce dallo schermo.
 // Chi ha chiesto meno animazioni vede la fotografia e lo avvia da sé.
 const ferma=$('.ferma');
 const gira=()=>{
  if(largo.matches||$('video',app))return;
  const v=document.createElement('video');
  v.muted=v.loop=v.playsInline=true;v.preload='none';v.src=app.dataset.video;v.setAttribute('aria-label',app.dataset.descrizione);
  let voluto=!matchMedia('(prefers-reduced-motion:reduce)').matches, inVista=false;
  const segna=()=>{ferma.classList.toggle('fermo',v.paused);ferma.setAttribute('aria-label',v.paused?ferma.dataset.avvia:ferma.dataset.ferma)};
  const aggiorna=()=>{if(voluto&&inVista&&!largo.matches)v.play().catch(segna);else v.pause()};
  for(const e of ['play','pause'])v.addEventListener(e,segna);
  // La fotografia resta sotto finché il video non ha qualcosa da mostrare
  v.addEventListener('playing',()=>app.classList.add('gira'),{once:true});
  ferma.addEventListener('click',()=>{voluto=v.paused;aggiorna()});
  largo.addEventListener('change',aggiorna);
  new IntersectionObserver(([e])=>{inVista=e.isIntersecting;aggiorna()},{threshold:.35}).observe(v);
  $('.finestra').append(v);ferma.hidden=false;segna();
 };
 largo.addEventListener('change',gira);
 gira();
}
