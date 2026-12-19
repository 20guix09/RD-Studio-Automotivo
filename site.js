'use strict';
// A tela é descartada mesmo quando a página é aberta sem animações.
const introLayer=document.querySelector('.splash');
if(introLayer){
  const dismissIntro=()=>{
    introLayer.remove();
    window.removeEventListener('keydown',dismissIntro);
    window.removeEventListener('wheel',dismissIntro);
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || location.hash) dismissIntro();
  else{
    introLayer.addEventListener('animationend',e=>{if(e.animationName==='finish')dismissIntro()});
    introLayer.addEventListener('click',dismissIntro,{once:true});
    window.addEventListener('keydown',dismissIntro);
    window.addEventListener('wheel',dismissIntro,{passive:true});
    setTimeout(dismissIntro,1700);
  }
}

const $ = (q,root=document) => root.querySelector(q);
const all = (q,root=document) => [...root.querySelectorAll(q)];
const header = $('header'), menu = $('.toggle'), nav = $('#nav');
const links = all('#nav a[href^="#"]');
const anchors = links.map(link=>$(link.hash));
function setMenu(open) {
  header.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
}
menu.addEventListener('click',e=>{
  const open=!header.classList.contains('open');
  setMenu(open);
  if(open && e.detail===0)links[0].focus({preventScroll:true});
});
document.addEventListener('click',e=>{
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout',e=>{
  if(e.relatedTarget && !header.contains(e.relatedTarget)) setMenu(false);
});
const narrow=matchMedia('(max-width:960px)');
narrow.addEventListener('change',()=>setMenu(false));
const compact=matchMedia('(max-width:760px)');
let lastSection;
function followPage(){
  header.classList.toggle('solid',window.scrollY>30);
  const line=window.innerHeight*.36;
  let index=0;
  anchors.forEach((a,i)=>{if(a.getBoundingClientRect().top<=line) index=i});
  if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-4) index=anchors.length-1;
  if(index===lastSection)return;
  links.forEach((link,i)=>i===index?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
  lastSection=index;
}
window.addEventListener('scroll',followPage,{passive:true});
window.addEventListener('resize',followPage);
followPage();

const previews=all('.thumbs button'), scenes=all('.photo');
function selectCover(index) {
  previews.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(i===index));
    scenes[i].classList.toggle('active',i===index);
  });
}
previews.forEach((btn,i)=>btn.addEventListener('click',()=>selectCover(i)));
function swipe(el,callback){
  let from;
  el.addEventListener('touchstart',e=>{from=e.touches.length===1?e.touches[0]:null},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!from || !e.changedTouches.length)return;
    const dx=from.clientX-e.changedTouches[0].clientX;
    const dy=from.clientY-e.changedTouches[0].clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.8) callback(Math.sign(dx));
    from=null;
  },{passive:true});
}
swipe($('.hero'),step=>selectCover((scenes.findIndex(p=>p.classList.contains('active'))+step+scenes.length)%scenes.length));

const choices=all('details');
choices.forEach(row=>{
  const label=$('summary',row);
  label.addEventListener('click',e=>{
    e.preventDefault();
    if(row.open){row.open=false;return;}
    for(const item of choices) item.open=(row===item);
    if(compact.matches && row.getBoundingClientRect().top<header.offsetHeight) row.scrollIntoView({block:'start'});
  });
});
all('dialog').forEach(dialog=>{
  $('.dismiss',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();
  });
});
const book=$('#appointment'), form=$('#request'), treatment=$('#treatment');
const send=$('#send'), vehicle=$('#vehicle'), notes=$('#notes');
function makeMessage(service,auto,extra){
  const parts=['Olá, RD! Gostaria de agendar uma avaliação.'];
  parts.push(service?'Tenho interesse em '+service+' e gostaria de um orçamento.':'Preciso de orientação para escolher o serviço.');
  if(auto.trim())parts.push('Meu carro é um '+auto.trim()+'.');
  if(extra.trim())parts.push(extra.trim());
  parts.push('Quais horários vocês têm disponíveis?');
  return 'https://wa.me/5541998181108?text='+encodeURIComponent(parts.join('\n'));
}
function refreshLink(){send.href=makeMessage(treatment.value,vehicle.value,notes.value)}
all('[data-book]').forEach(btn=>btn.addEventListener('click',()=>{
  treatment.value=btn.dataset.book;
  refreshLink();
  book.showModal();
}));
form.addEventListener('input',refreshLink);
form.addEventListener('change',refreshLink);
send.addEventListener('click',refreshLink);
form.addEventListener('submit',e=>{e.preventDefault();send.click()});

const viewer=$('#viewer'), pictures=all('.gallery img');
let current=0;
function viewImage(n){
  current=(n+pictures.length)%pictures.length;
  const selected=pictures[current];
  $('img',viewer).src=selected.src;
  $('img',viewer).alt=selected.alt;
  $('figcaption',viewer).textContent=selected.alt;
  $('output',viewer).textContent=(current+1)+' / '+pictures.length;
}
pictures.forEach((img,i)=>img.parentElement.addEventListener('click',()=>{
  viewImage(i);
  viewer.showModal();
}));
all('[data-step]').forEach(btn=>btn.addEventListener('click',()=>viewImage(current+Number(btn.dataset.step))));
viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')viewImage(current-1);
  if(e.key==='ArrowRight')viewImage(current+1);
});
swipe(viewer,step=>viewImage(current+step));

const copyButton=$('#copy'), address=$('#address-text');
let restore;
copyButton.addEventListener('click',async()=>{
  let copied=false;
  try {
    await navigator.clipboard.writeText(address.value);
    copied=true;
  }catch{
    address.hidden=false;
    address.focus();
    address.select();
    try{copied=document.execCommand('copy')}catch{}
    if(copied) {address.hidden=true;copyButton.focus()}
  }
  copyButton.textContent=copied?'Endereço copiado':'Selecione e copie o endereço';
  clearTimeout(restore);
  if(copied)restore=setTimeout(()=>{copyButton.textContent='Copiar endereço'},2600);
});
function schedule(date) {
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hourCycle:'h23',hour:'2-digit'});
  const parts=Object.fromEntries(clock.formatToParts(date).map(p=>[p.type,p.value]));
  const close=parts.weekday==='Sat'?13:18;
  if(parts.weekday==='Sun')return 'Fechado aos domingos';
  if(+parts.hour<8)return 'Hoje, das 8h às '+close+'h';
  if(+parts.hour>=close)return 'Expediente encerrado por hoje';
  return 'Hoje até as '+close+'h';
}
function showTime(){$('#hours').textContent=schedule(new Date())}
showTime();
setInterval(showTime,60000);
const point=[-25.3418768,-49.1922752];
function kilometers(lat,lon){
  const rad=Math.PI/180;
  const a=Math.sin((point[0]-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(point[0]*rad)*Math.sin((point[1]-lon)*rad/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(a)));
}
const geo=$('#distance'), km=$('#km');
geo.addEventListener('click',()=>{
  function fail(){
    km.textContent='Sem acesso à localização. Use “Traçar rota” para consultar a distância no Google Maps.';
    geo.disabled=false;
  }
  if(!navigator.geolocation)return fail();
  geo.disabled=true;
  km.textContent='Consultando sua localização…';
  try {
    navigator.geolocation.getCurrentPosition(pos=>{
      const n=kilometers(pos.coords.latitude,pos.coords.longitude);
      const amount=n<1?Math.round(n*1000)+' m':n.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km';
      km.textContent=amount+' em linha reta até a RD.';
      geo.disabled=false;
    },fail,{timeout:10000,maximumAge:90000});
  } catch {fail()}
});
function startMap(){
  if(!window.L)return;
  const bounds=L.latLngBounds([-25.3508768,-49.2062752],[-25.3328768,-49.1782752]);
  const map=L.map('mapa',{minZoom:16,maxZoom:18,maxBounds:bounds,maxBoundsViscosity:1,scrollWheelZoom:false,attributionControl:true,zoomControl:false}).setView(point,16);
  L.control.zoom({zoomInTitle:'Aproximar',zoomOutTitle:'Afastar'}).addTo(map);
  map.attributionControl.setPrefix(false);
  const streets=L.imageOverlay('media/colombo.svg',bounds,{
    alt:'Ruas próximas à RD em São Gabriel',
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a>'
  });
  streets.once('load',()=>{$('.fallback').hidden=true});
  streets.addTo(map);
  L.marker(point,{title:'RD Studio Automotivo',icon:L.divIcon({className:'rd-marker',html:'<span class="pin"></span>',iconSize:[32,32],iconAnchor:[16,37],popupAnchor:[0,-33]})}).addTo(map).bindPopup('<strong>RD Studio Automotivo</strong><br>Rua Alfredo Miguel Baduy, 269');
}
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(items=>{
    if(items.some(i=>i.isIntersecting)){
      observer.disconnect();
      startMap();
    }
  },{rootMargin:'300px'});
  observer.observe($('#mapa'));
}else startMap();
