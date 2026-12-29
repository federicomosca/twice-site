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
 const uno=$('.uno'), due=$('.due'), titolo=$('h2',due);
 const apri=scaricato=>{
  if(scaricato)titolo.textContent=titolo.dataset.scarica;
  if(!due.classList.contains('aperto')){
   uno.classList.add('taglia','tagliato');html.classList.add('taglio');due.classList.add('aperto');
  }
  titolo.focus({preventScroll:true});
  due.scrollIntoView({block:'nearest'});
 };
 $('.come').addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'','#installa');apri(false)});
 if(location.hash==='#installa')apri(false);

 // Il pulsante punta all'installer dell'ultima versione. Se GitHub non risponde apre la pagina delle versioni.
 const scarica=$('[data-download]'), passo=$('[data-altrove]');
 let diretto=false;
 scarica.target='_blank';
 scarica.addEventListener('click',()=>{if(!diretto)passo.textContent=passo.dataset.altrove;apri(diretto)});
 fetch('https://api.github.com/repos/federicomosca/twice/releases/latest').then(r=>r.ok?r.json():Promise.reject()).then(rel=>{
  const f=(rel.assets||[]).find(a=>/_x64-setup\.exe$/i.test(a.name));
  if(!f)return;
  diretto=true;scarica.href=f.browser_download_url;scarica.removeAttribute('target');
  const v=$('#versione'),peso=numero(f.size/1e6)+' MB';
  v.textContent=v.dataset.testo.replace('{}',String(rel.tag_name).replace(/^v/,''));
  $('#peso').textContent=peso;$('#lato').removeAttribute('visibility');$('#file').textContent=f.name;
  $('.quote').setAttribute('aria-label',`${v.textContent}, Windows 64 bit, ${peso}`);
 }).catch(()=>{});

 // Sul telefono Twice non si installa: il link si manda al PC
 const manda=$('#manda'), indirizzo=$('link[rel=canonical]').href;
 if(matchMedia('(pointer:coarse) and (max-width:859px)').matches&&(navigator.share||navigator.clipboard)){
  scarica.hidden=true;manda.hidden=false;
  manda.addEventListener('click',async()=>{
   try{
    if(navigator.share)await navigator.share({title:'Twice',url:indirizzo});
    else{await navigator.clipboard.writeText(indirizzo);manda.textContent=manda.dataset.fatto}
   }catch{}
  });
 }

 // Twice vero prende il posto della fotografia appena è pronto; se non parte, resta la fotografia
 const app=$('.app'), largo=matchMedia('(min-width:860px)');
 const accendi=()=>{
  if(!largo.matches||$('iframe',app))return;
  const f=document.createElement('iframe');
  f.title=app.dataset.titolo;f.src=app.dataset.prova;
  f.addEventListener('load',()=>{
   let volte=0;
   const attesa=setInterval(()=>{
    const pronta=f.contentDocument?.querySelector('main h1');
    if(pronta)app.classList.add('pronta');
    if(pronta||++volte>150)clearInterval(attesa);
   },100);
  });
  $('.finestra').append(f);
 };
 largo.addEventListener('change',accendi);
 if(document.readyState==='complete')accendi();else addEventListener('load',accendi);

 // Il gioco nascosto: si trascina sul tappetino e si misura. Due volte.
 const misure=$('.misure');
 let da=null,lunga=0,ultima=-1;
 const disegna=(a,b,testo)=>{
  const d=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/d,ny=(b.x-a.x)/d,t=p=>`M${p.x+nx*12} ${p.y+ny*12}L${p.x-nx*12} ${p.y-ny*12}`;
  const x=Math.min(Math.max((a.x+b.x)/2,150),document.body.clientWidth-150),y=(a.y+b.y)/2,su=ny>0?-1:1;
  const px=x+nx*su*28,py=y+ny*su*28;
  misure.innerHTML=`<path d="M${a.x} ${a.y}L${b.x} ${b.y}${t(a)}${t(b)}"/><text x="${px}" y="${py+7}">${numero(d/CM)} cm</text>${testo?`<text x="${x-nx*su*30}" y="${y-ny*su*30+7}"></text>`:''}`;
  if(testo)misure.lastChild.textContent=testo;
  return d/CM;
 };
 const smetti=()=>{if(da)misure.replaceChildren();da=null};
 const punto=e=>({x:e.pageX,y:e.pageY});
 addEventListener('pointerdown',e=>{
  // un secondo dito vuole ingrandire la pagina, non misurare
  if(!e.isPrimary){smetti();return}
  if(e.button||e.target.closest('a,button,p,small,figcaption,.uno,.due,.finestra'))return;
  e.preventDefault();da=punto(e);lunga=0;misure.replaceChildren();
 });
 addEventListener('pointermove',e=>{if(da&&e.isPrimary)lunga=disegna(da,punto(e))});
 // il browser ha preso il gesto per scorrere
 addEventListener('pointercancel',()=>smetti());
 addEventListener('pointerup',e=>{
  if(!da||!e.isPrimary)return;
  if(lunga<.3){misure.replaceChildren();da=null;return}
  const uguale=Math.abs(lunga-ultima)<=(e.pointerType==='touch'?.3:.2); // il dito è meno preciso
  disegna(da,punto(e),uguale?misure.dataset.due:'');
  ultima=uguale?-1:lunga;da=null;
 });
}
