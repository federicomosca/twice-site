{
 const $=(s,r=document)=>r.querySelector(s), lingua=document.documentElement.lang;

 // Il pulsante punta all'installer dell'ultima versione e porta alle istruzioni.
 // Se GitHub non risponde apre la pagina delle versioni.
 const scarica=document.querySelectorAll('[data-download]'), titolo=$('#installa h2'), passo=$('[data-altrove]');
 let diretto=false;
 for(const a of scarica){
  a.target='_blank';
  a.addEventListener('click',()=>{
   if(diretto)titolo.textContent=titolo.dataset.scarica;else passo.textContent=passo.dataset.altrove;
   titolo.focus({preventScroll:true});titolo.scrollIntoView();
  });
 }
 fetch('https://api.github.com/repos/federicomosca/twice/releases/latest').then(r=>r.ok?r.json():Promise.reject()).then(rel=>{
  const f=(rel.assets||[]).find(a=>/_x64-setup\.exe$/i.test(a.name));
  if(!f)return;
  diretto=true;
  for(const a of scarica){a.href=f.browser_download_url;a.removeAttribute('target')}
  const v=$('#versione'),peso=(f.size/1e6).toLocaleString(lingua,{minimumFractionDigits:1,maximumFractionDigits:1})+' MB';
  v.textContent=`, ${v.dataset.testo.replace('{}',String(rel.tag_name).replace(/^v/,''))}, ${peso}`;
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

 // Sul telefono, al posto della schermata grande, c'è un video. Parte quando lo si vede e si ferma quando esce dallo schermo.
 // Chi ha chiesto meno animazioni vede la fotografia e lo avvia da sé.
 const app=$('.app'), largo=matchMedia('(min-width:860px)'), ferma=$('.ferma');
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
  app.append(v);ferma.hidden=false;segna();
 };
 largo.addEventListener('change',gira);
 gira();
}
