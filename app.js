'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const hover = matchMedia('(hover: hover) and (pointer: fine)');
const theme = getComputedStyle(document.documentElement);
const ease = theme.getPropertyValue('--out').trim();
const cross = theme.getPropertyValue('--cross').trim();
const portrait = $('.portrait'), slider = $('#split');
const print = $('.print'), pixels = $('.pixels'), ruler = $('.ruler');

// Use the actual tonal values of the engraving to typeset the code portrait.
async function typeset(){
 const img = $('#bust');
 await img.decode();
 const canvas = $('#typeface');
 const cols = 88, rows = 88;
 const probe = document.createElement('canvas');
 probe.width=cols;probe.height=rows;
 const scale = 12;
 canvas.width=cols*scale;canvas.height=rows*15;
 const tone=probe.getContext('2d',{willReadFrequently:true});
 const ink=canvas.getContext('2d');
 tone.imageSmoothingQuality='high';
 tone.drawImage(img,0,0,cols,rows);
 const sample=tone.getImageData(0,0,cols,rows).data;
 let seed=414;
 const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const glyphs=['.',':.',':;+','1><','/{}+','if01','x=<>','xyAX','x#8@','W#@'];
 ink.textAlign='center';ink.textBaseline='middle';
 for(let y=0;y<rows;y++){
   for(let x=0;x<cols;x++){
    const i=4*(cols*y+x), a=sample[i+3]/255;
    if(a<.14)continue;
    const k=1-sample[i]/255;
    const count=Math.floor(k*9.99);
    const pool=glyphs[count], glyph=pool[Math.floor(rand()*pool.length)];
    ink.globalAlpha=a*(.17+.83*k);
    ink.fillStyle='#102ef8';
    ink.fillRect(x*scale,y*15,scale,15);
    ink.globalAlpha=a*(.25+.75*Math.sqrt(k));
    ink.fillStyle=k>.82?'#6a8bff':'#041db5';
    ink.font=(k>.6?'bold ':'')+'16px monospace';
    ink.fillText(glyph,x*scale+6,y*15+7.5);
   }
 }
 const fragment=$('#fragment');
 for(let i=0;i<78;i++){
   const y=rand(), size=rand()**3*1.85+.36;
   const side=rand()<.5?1:-1;
   const edge = y<.22?.23+y: y>.58?.44-(y-.58)*.44:.48;
   const b=document.createElement('b');
   b.style.cssText='left:'+(50+side*(edge+.20*rand()**1.8)*100)+'%;top:'+(y*96+2)+'%;width:'+size+'%;opacity:'+(.28+.7*rand());
   fragment.append(b);
 }
}
typeset().catch(()=>{pixels.classList.add('fallback');pixels.prepend($('#bust').cloneNode());pixels.querySelector('img').removeAttribute('id')});

let ratio=.5, wanted=.5, ticking=false, mouseInside=false, held=null;
function setSplit(t){
 ratio=t;
 const pos = t<.05?t-(.05-t)*5:t>.95?t+(t-.95)*5:t;
 print.style.clipPath='inset(-25% '+((1-pos)*100).toFixed(2)+'% -25% -25%)';
 pixels.style.clipPath='inset(-25% -25% -25% '+(pos*100).toFixed(2)+'%)';
 ruler.style.transform='translateX('+((t-.5)*portrait.clientWidth)+'px)';
}
function moveSplit(){
 ticking=false;
 const delta=wanted-ratio;
 if(Math.abs(delta)<.001||reduce.matches){setSplit(wanted);return}
 setSplit(ratio+delta*.22);
 ticking=true;requestAnimationFrame(moveSplit);
}
function aim(t,instant=false){
 wanted=Math.max(0,Math.min(1,t));
 slider.value=Math.round(wanted*100);
 slider.setAttribute('aria-valuetext','Гравюра '+slider.value+'%, код '+(100-slider.value)+'%');
 if(instant||reduce.matches)setSplit(wanted);
 else if(!ticking)moveSplit();
}
function point(e){
 const r=portrait.getBoundingClientRect();
 return (e.clientX-r.left)/r.width;
}
slider.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 e.preventDefault();
 slider.setPointerCapture(e.pointerId);
 held=e.pointerId;
 portrait.classList.add('dragging');
 aim(point(e),true);
});
slider.addEventListener('pointermove',e=>{
 if(e.pointerId===held)aim(point(e),true);
 else if(e.pointerType==='mouse'&&hover.matches&&!reduce.matches&&held===null){
   mouseInside=true;
   aim(.04+.92*point(e));
 }
});
function endDrag(e){
 if(held!==e.pointerId)return;
 held=null;mouseInside=false;portrait.classList.remove('dragging');
 if(e.type==='pointercancel')aim(.5);
}
slider.addEventListener('lostpointercapture',endDrag);
slider.addEventListener('pointerup',endDrag);
slider.addEventListener('pointercancel',endDrag);
slider.addEventListener('pointerleave',()=>{if(mouseInside&&held===null){mouseInside=false;aim(.5)}});
slider.addEventListener('input',()=>aim(Number(slider.value)/100,true));
new ResizeObserver(()=>setSplit(ratio)).observe(portrait);
slider.addEventListener('keydown',e=>{
 const key={ArrowLeft:-.05,ArrowDown:-.05,ArrowRight:.05,ArrowUp:.05,Home:-1,End:1};
 if(e.key in key){e.preventDefault();aim(wanted+key[e.key],true)}
});

// The page keeps native scrolling. Distinct depth planes move only inside the cover.
const gallery=$('.projects'), hero=$('.hero'), seal=$('.seal svg');
const roles=$$('.role'), ring=$('.orbit'), dust=$('#fragment');
const frames=$$('.cover').map(cover=>({
 cover, computer:cover.querySelector('.monitor'), mobile:cover.querySelector('.pocket'),
 surface:cover.querySelector('.scenery'), clip:cover.querySelector('video')
}));
const limit=x=>Math.min(1,Math.max(0,x));
let painting=false;
const shift=(el,y)=>{el.style.transform='translate3d(0,'+y.toFixed(2)+'px,0)'};
function scrollArt(){
 painting=false;
 const wh=innerHeight, motion=!reduce.matches;
 const list=gallery.classList.contains('list');
 const rects=frames.map(f=>f.cover.getBoundingClientRect());
 const hr=hero.getBoundingClientRect(), sr=seal.parentElement.getBoundingClientRect();
 const small=innerWidth<=740;
 const travel=motion?limit(scrollY/hr.height):0;
 if(hr.bottom>=-30||!motion){
   // Translation and scale leave the pointer coordinates of the split in sync.
   portrait.style.translate='0 '+(travel*(small?5:12))+'%';
   portrait.style.scale=1-travel*(small?.25:.31);
   ring.style.transform='rotate('+(-travel*29)+'deg) translateY('+(-travel*9)+'%)';
   dust.style.transform='translate3d('+travel*18+'%,'+(-travel*15)+'%,0)';
   roles.forEach((role,i)=>{
    role.style.translate=(i?1:-1)*travel*(small?9:31)+'% '+(-travel*(small?10:29))+'%';
    role.style.opacity=small?1:1-limit((travel-.23)*1.6);
   });
 }
 frames.forEach(({computer,mobile,surface,clip},i)=>{
   const r=rects[i];
   if(!motion||list){
     computer.style.transform=mobile.style.transform=surface.style.transform='';
     if(!clip.paused)clip.pause();
     return;
   }
   if(r.bottom<0||r.top>wh){
     if(!clip.paused)clip.pause();
     return;
   }
   const progress=limit((wh-r.top)/(wh+r.height))*2-1;
   shift(computer,progress*r.height*.108);
   shift(mobile,-progress*r.height*.123);
   shift(surface,progress*r.height*.168);
 });
 if(!motion||sr.bottom>0&&sr.top<wh){
  const pos=motion?(wh-sr.top)/(wh+sr.height)-.5:0;
  seal.style.transform='translateY('+pos*27+'%) rotate('+pos*154+'deg)';
 }
}
function schedule(){if(!painting){painting=true;requestAnimationFrame(scrollArt)}}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);reduce.addEventListener('change',schedule);
document.fonts.ready.then(schedule);schedule();
new ResizeObserver(schedule).observe(document.body);
const unveil=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  entry.target.classList.add('seen');
  unveil.unobserve(entry.target);
 }
},{rootMargin:'0px 0px -5% 0px'});
for(const el of $$('.work-bar h2,.services h2,.about .statement,.contact h2')){
 if(!reduce.matches && el.getBoundingClientRect().top>innerHeight*.9){
  el.classList.add('draw-in');unveil.observe(el);
 }
}
$$('.view button').forEach(button=>{
 button.setAttribute('aria-label',button.textContent);
 button.onclick=e=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  $$('.view button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  gallery.classList.toggle('list',button.dataset.view==='list');
  if(!reduce.matches&&e.detail)gallery.animate([{opacity:.55},{opacity:1}],{duration:200,easing:ease});
  scrollArt();
 };
});

// No video bytes requested until the user previews or opens that site.
const filmSources=new WeakMap();
function filmURL(clip){
 if(filmSources.has(clip))return filmSources.get(clip);
 let url=clip.dataset.film;
 if(url.startsWith('data:')){
  const binary=atob(url.slice(url.indexOf(',')+1));
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
 }
 filmSources.set(clip,url);
 return url;
}
for(const {cover,clip} of frames){
 let timer;
 cover.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='mouse'||!hover.matches||reduce.matches||gallery.classList.contains('list')||navigator.connection?.saveData)return;
  timer=setTimeout(()=>{
   if(dialog.open||!cover.matches(':hover')||reduce.matches)return;
   if(!clip.hasAttribute('src'))clip.src=filmURL(clip);
   clip.currentTime=cover.hash==='#avelune'?1.85:1.25;
   clip.muted=true;
   clip.play().catch(()=>{});
  },200);
 });
 cover.addEventListener('pointerleave',()=>{
  clearTimeout(timer);
  clip.pause();
  if(clip.readyState>0)clip.currentTime=0;
 });
}


const menu=$('.menu'),nav=$('#nav');
function menuState(open){
 menu.setAttribute('aria-expanded',String(open));
 nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>menuState(!nav.classList.contains('open')));
document.addEventListener('focusin',e=>{if(!e.target.closest('.head'))menuState(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menuState(false);menu.focus()}});

const cases={
 avelune:{name:'AVELUNE Paris',type:'Парфюмерия · Демо-витрина',goal:'Передать характер аромата через свет, цвет и фактуру. Помочь выбрать флакон, даже если человек ещё не знает названий композиций.',feature:'Пройдите подбор из трёх вопросов, откройте предложенный аромат и смените объём. Свою подборку можно сохранить в PDF. Оплата и оформление заказа в демоверсии отключены.'},
 road:{name:'На ходу',type:'Автоуслуги · Демо-сайт',goal:'Сократить путь от поломки до выбора услуги. Вместо технических терминов на первом шаге водитель видит знакомые ситуации.',feature:'Выберите «Спустило колесо» и перейдите к заявке. В ней уже проставлен шиномонтаж и видна примерная цена. В 3D-гараже можно поворачивать модель. Заявки остаются в браузере.'},
 orbit:{name:'Орбита',type:'Образование · Интерактивный атлас',goal:'Показать, как устроена Солнечная система. Связать обзор орбит, модели планет и сравнение их размеров в одном интерфейсе.',feature:'Поверните Сатурн, откройте схему орбит, а затем сравните Землю и Юпитер. В настройках можно включить цвет и остановить вращение.'}
};
const dialog=$('#case'), curtain=$('#curtain'), homeTitle=document.title;
history.scrollRestoration='manual';
let returnY=0, closingByClick=false;
const ids=Object.keys(cases);
const player=$('#screen'), steps=$('.chapters'), errorCopy=$('.play-error');
const chapters={
 avelune:[[0,'Обложка'],[4,'Коллекция'],[8,'Подбор аромата'],[12,'О доме']],
 road:[[0,'День и ночь'],[6,'Услуги и цены'],[11,'Как работаем'],[16,'Заявка']],
 orbit:[[0,'Сатурн'],[6,'Земля'],[10,'Орбиты'],[14,'Сравнение']]
};
let cuePoints=[];
function highlight(){
 const active=cuePoints.reduce((selected,[time],i)=>player.currentTime+.03>=time?i:selected,0);
 [...steps.children].forEach((btn,i)=>{
   if(i===active)btn.setAttribute('aria-current','true');
   else btn.removeAttribute('aria-current');
 });
}
function playFilm(id){
 frames.forEach(f=>f.clip.pause());
 const clip=$('[data-id="'+id+'"] video');
 player.pause();
 player.poster=clip.poster;
 player.setAttribute('aria-label','Видеообзор сайта «'+cases[id].name+'»');
 errorCopy.hidden=true;
 player.src=filmURL(clip);
 errorCopy.querySelector('a').href=player.src;
 errorCopy.querySelector('a').download=id+'.mp4';
 cuePoints=chapters[id];
 steps.replaceChildren(...cuePoints.map(([time,label])=>{
  const btn=document.createElement('button'),stamp=document.createElement('span');
  btn.type='button';
  stamp.textContent='0:'+String(Math.round(time)).padStart(2,'0');
  btn.append(stamp,' '+label);
  btn.onclick=()=>{
   if(dialog.scrollTop>0)dialog.scrollTo({top:0,behavior:'instant'});
   player.currentTime=time;
   player.play().catch(()=>{});
   highlight();
  };
  return btn;
 }));
 highlight();
 player.muted=true;
 if(!reduce.matches)player.play().catch(()=>{});
}
function stopFilm(){
 player.pause();
 player.removeAttribute('src');player.load();
}
player.addEventListener('timeupdate',highlight);
player.addEventListener('error',()=>{if(player.hasAttribute('src'))errorCopy.hidden=false});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){player.pause();frames.forEach(f=>f.clip.pause())}
});
$('.visit').addEventListener('click',()=>player.pause());


function renderCase(id){
 const project=cases[id];
 $('#case-name').textContent=project.name;
 $('#case-type').textContent=project.type;
 $('#goal').textContent=project.goal;
 $('#feature').textContent=project.feature;
 $('#credit').hidden=id!=='orbit';
 $('.visit').href=$('[data-id="'+id+'"] .external').href;
 const next=ids[(ids.indexOf(id)+1)%ids.length];
 $('.next').href='#'+next;
 $('.next').dataset.title=cases[next].name;
 $('.next strong').textContent=cases[next].name;
 document.title=project.name+' — ASTRYXAS';
 if(!dialog.open)dialog.showModal();
 playFilm(id);
 dialog.scrollTop=0;$('.back').focus({preventScroll:true});
}
function show(hash,keep=false){
 const id=hash.slice(1);
 if(ids.includes(id)){renderCase(id);return}
 if(dialog.open){stopFilm();dialog.close()}
 document.title=homeTitle;
 const dest=document.getElementById(id)||$('#top');
 if(keep){
  window.scrollTo({top:returnY,behavior:'instant'});
 }else{
  window.scrollTo({top:dest.getBoundingClientRect().top+window.scrollY,behavior:'instant'});
  dest.focus({preventScroll:true});
 }
 schedule();
}
let transit=0;
async function navigate(hash,label,mode='push',fast=false){
 const task=++transit;
 menuState(false);
 const finish=()=>{
  const wasOpen=dialog.open;
  const isProject=ids.includes(hash.slice(1));
  if(isProject&&!wasOpen)returnY=window.scrollY;
  if(mode==='push'&&location.hash!==hash){
   if(wasOpen&&isProject)history.replaceState(history.state,'',hash);
   else history.pushState(isProject?{fromPortfolio:true}:null,'',hash);
  }
  if(mode==='close')history.replaceState(null,'',hash);
  show(hash,wasOpen&&!isProject);
 };
 const phrase=curtain.firstElementChild;
 curtain.getAnimations({subtree:true}).forEach(a=>a.cancel());
 if(fast||reduce.matches||!label){
  curtain.style.display='none';finish();return;
 }
 const mount=()=> (dialog.open?dialog:document.body).append(curtain);
 mount();
 curtain.querySelector('span').textContent=label;
 curtain.style.display='grid';
 const lift=curtain.animate([{transform:'translateY(101%)'},{transform:'translateY(0)'}],{duration:280,easing:cross});
 phrase.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],{duration:200,delay:80,easing:ease,fill:'backwards'});
 await lift.finished.catch(()=>{});
 if(task!==transit)return;
 finish();
 mount();
 if(!dialog.open)scrollArt();
 const exit=curtain.animate([{transform:'translateY(0)'},{transform:'translateY(-101%)'}],{duration:280,delay:200,easing:cross,fill:'forwards'});
 await exit.finished.catch(()=>{});
 if(task!==transit)return;
 curtain.style.display='none';
 exit.cancel();
}
document.addEventListener('click',e=>{
 if(!menu.contains(e.target))menuState(false);
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button>0)return;
 e.preventDefault();
 if(a.dataset.service){$('#kind').value=a.dataset.service;updateDraft()}
 navigate(a.hash,a.dataset.title||'ASTRYXAS','push',e.detail===0);
});
function backToGallery(animate){
 if(history.state?.fromPortfolio){
  closingByClick=animate;
  history.back();
 }else navigate('#work','Портфолио','close',!animate);
}
$('.back').onclick=e=>backToGallery(e.detail!==0);
dialog.addEventListener('cancel',e=>{e.preventDefault();backToGallery(false)});
window.addEventListener('popstate',()=>{
 const animate=closingByClick;
 closingByClick=false;
 navigate(location.hash||'#top',animate?'Портфолио':null,'pop',!animate);
});
if(ids.includes(location.hash.slice(1))){
 show('#work');
 returnY=window.scrollY;
 renderCase(location.hash.slice(1));
}

const kind=$('#kind'), notes=$('#notes'), statusMsg=$('#result');
function draft(){
 const intro=kind.selectedIndex?'Хочу обсудить проект «'+kind.value+'».':'Хочу обсудить создание сайта.';
 return 'Здравствуйте! '+intro+(notes.value.trim()?'\n\n'+notes.value.trim():'');
}
function updateDraft(){
 $('#contactBot').href='https://t.me/AstryxasFinderBot?start=site_'+Math.max(0,kind.selectedIndex);

 statusMsg.textContent='Скопируйте описание, откройте бота и вставьте текст после запуска. Подтвердите заявку в Telegram.';
 $('#fallback').hidden=true;
}
$('#brief').addEventListener('submit',e=>e.preventDefault());
$('#brief').addEventListener('input',updateDraft);
$('.copy').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(draft());
  statusMsg.textContent='Теперь откройте бота, нажмите «Запустить» и вставьте текст.';
 }catch{
  const fallback=$('#fallback');fallback.value=draft();fallback.hidden=false;fallback.select();
  statusMsg.textContent='Текст выделен. Выберите «Копировать» на телефоне или нажмите Ctrl+C.';
 }
};
updateDraft();


